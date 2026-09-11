# Architecture

For whoever works on this code next.

---

## Shape of the thing

A Next.js App Router site with two faces: a public bilingual catalogue and an
authenticated admin panel. No checkout — Indian law does not permit selling
firecrackers through e-commerce, so the site collects an enquiry and the shop
closes the sale by phone. That constraint explains most of the design: there is
no payment integration, no stock decrementing, no shipping logic, and orders are
called *enquiries* in the interface.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind v4
· Mongoose · next-intl · Zustand · Zod · jose · ImageKit · Resend · Vitest.

There is no separate webpack config — Next owns bundling, and hand-rolling one
would fight the framework.

---

## Layout

```
src/
├─ app/
│  ├─ layout.tsx                 passthrough; the real shell is per-locale
│  ├─ [locale]/
│  │  ├─ layout.tsx              <html>, fonts, providers — no navigation
│  │  ├─ (shop)/                 header + footer chrome
│  │  │  layout.tsx  page.tsx (hero + catalogue)  crackers/[slug]/  order/
│  │  └─ admin/
│  │     ├─ login/               standalone, no admin chrome
│  │     └─ (panel)/             guarded shell: dashboard, products, categories,
│  │                             orders, settings
│  ├─ api/
│  │  ├─ orders/                 the only public write endpoint
│  │  ├─ products/               public, paginated catalogue reads
│  │  └─ admin/                  login, logout, products, categories, orders,
│  │                             settings, upload
│  ├─ icon.svg  manifest.ts  robots.ts  sitemap.ts
├─ components/{ui, shop, admin, layout, home, brand}/
├─ lib/
│  ├─ db/          connection + shared types
│  ├─ models/      six Mongoose models
│  ├─ auth/        password, session, guard
│  ├─ imagekit/    server auth, browser upload, next/image loader
│  ├─ notify/      email, telegram, whatsapp
│  ├─ validation/  Zod schemas
│  └─ money.ts  queries.ts  admin-queries.ts  serialize.ts  rate-limit.ts  …
├─ i18n/           routing, navigation, request, messages/{en,ta}.json
├─ store/cart.ts   Zustand, persisted
├─ hooks/          useIsMounted, useCloseOnNavigate, useDebounced, useOverflow
├─ styles/         theme.css (tokens), globals.css (Tailwind mapping)
└─ proxy.ts        locale routing + admin gate (Next 16 renamed this
                   from middleware.ts)
```

`proxy.ts` lives in `src/`, not the repository root. With a `src` directory Next
only looks there — a copy at the root silently never runs, and every route 404s.
Next 16 renamed this convention from `middleware.ts`; the behaviour is the same.

### Why the route groups

`(shop)` and `admin/(panel)` exist so the two sides can have completely
different chrome. The locale layout deliberately renders no navigation at all;
each group supplies its own. `admin/login` sits outside `(panel)` because a
login page inside the guarded shell would render the signed-in sidebar to a
signed-out visitor.

---

## Conventions

Carried over from the sibling `camu-case` projects so the codebase feels
familiar:

- **Named exports.** The exceptions are `page.tsx`, `layout.tsx`, `error.tsx`
  and route handlers, where Next requires a default.
- **Function declarations** for components and utilities; arrow functions only
  for inline callbacks.
- `cn()` from `lib/utils.ts` — `clsx` through an extended `tailwind-merge` that
  knows the custom `shadow-card` / `shadow-float` group.
- Variants in a sibling `*Variants.ts` file using `cva`.
- **PascalCase** component files, **camelCase** for everything else.
- Prettier config is identical to the sibling projects: single quotes, semicolons,
  100 columns, ES5 trailing commas.
- **Every user-facing string is a translation key.** No exceptions in
  components. API errors return keys too, and the client translates them.

---

## Money

**Every amount is an integer number of paise.** Rupees exist only at the edges —
admin input and rendered output. A thirty-item cart of float rupees accumulates
rounding error; integers do not. `lib/money.ts` holds the conversions and
`formatINR`, which drops decimals on whole amounts because a cracker price list
reads `₹250`, never `₹250.00`.

### The optional-price rule

`sellingPrice` is required. `factoryPrice` and `discountPercent` are both
optional. That produces two very different cards, and the discipline that keeps
them consistent is a single function:

```ts
getPriceDisplay(product):
  | { kind: 'plain'; selling }
  | { kind: 'discounted'; selling, factory, discountPercent, savings }
```

The card, the detail page, the price-list row, the cart line, the admin list and
the WhatsApp message all branch on that union. Adding a seventh surface means
branching on it too — never re-deriving the rule locally, which is how the two
would drift apart.

A factory price equal to or below the selling price degrades to `plain` rather
than rendering a `0% OFF` badge beside an identical struck-through number. Zod
rejects it at the form as well, so it should not reach the display in the first
place; the display handles it anyway because data outlives validation rules.

---

## Data model

Six models in `lib/models/`. All strict schemas — `req.body` is never spread
into a document.

| Model | Notes |
|---|---|
| **Category** | `name: Localized`, unique slug, `sortOrder`, `isActive` |
| **Product** | Bilingual name/description/content, category ref, three price fields, up to four images, `inStock` / `isFeatured` / `isActive` |
| **Order** | Snapshot line items, customer, status, `accessToken`, hashed IP |
| **Admin** | Email, bcrypt hash (`select: false`) |
| **Settings** | Singleton `_id: 'settings'` |
| **RateLimit** | `_id` key + TTL index |

`Localized = { en: string; ta: string }` and **both are required**. A
half-translated catalogue drops a Tamil visitor into English mid-page with no
explanation, which is worse than being monolingual.

**Orders store price snapshots**, not just product references. When the shop
re-prices next season, last season's enquiries must still show what was quoted.

**Indexes.** `{ category, isActive, sortOrder }` covers the catalogue's hot
query; `{ isActive, isFeatured, sortOrder }` covers the home page; a text index
spans both name locales so a Tamil search finds a Tamil name.

### Serialisation

Mongoose documents carry ObjectIds and Dates that cannot cross into a client
component. Everything goes through `lib/serialize.ts` into the plain shapes in
`types/catalog.ts`. Query helpers (`lib/queries.ts`, `lib/admin-queries.ts`)
return already-serialised data, so pages stay thin.

`getSettings` and `getCategories` are wrapped in React's `cache` — the layout,
header, footer and page all read settings in one render, and without it that is
four identical queries.

---

## Authentication

Deliberately small: bcrypt (cost 12) → a signed JWT in an httpOnly,
`sameSite=strict`, `secure` cookie, eight hour expiry.

**There is no sign-up route anywhere.** The only way an admin exists is someone
with database credentials running `npm run create:admin`. That script prompts
interactively, or reads `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` when
nothing is attached to stdin.

Three gates, deliberately:

1. `proxy.ts` verifies the **signature only** and redirects. It runs on the
   Edge runtime, where Mongoose cannot connect — so it cannot check whether the
   account still exists.
2. `admin/(panel)/layout.tsx` re-checks in a server component.
3. Every admin route handler calls `requireAdmin()`.

`jose` rather than Node crypto specifically because `proxy.ts` needs it and Edge
has no `node:crypto`.

Login failures are rate-limited 5 per 15 minutes per IP+email, and the error is
identical for "no such account" and "wrong password" so the endpoint cannot be
used to enumerate emails.

---

## Image upload — browser straight to ImageKit

Bytes never touch the Next.js server.

1. `lib/imagekit/client.ts` validates the file, decodes it, downscales to 1600px
   on a `<canvas>` and re-encodes to WebP. ImageKit resizes on delivery anyway,
   so this is not about display size — it is about the upload itself: a 6MB
   photo off a phone takes close to a minute on rural 4G. Drawing through a
   canvas also discards EXIF, so camera GPS tags never leave the device.
2. `POST /api/admin/upload/auth` — session-guarded. The server signs a token with
   the private key, valid for five minutes and for one upload.
3. The browser `POST`s the file straight to `upload.imagekit.io` with a progress
   bar, and gets back a `fileId`, `filePath` and `url`.
4. The product stores all three. `fileId` is what deletion needs.

This sidesteps the platform's request body limit entirely, which matters because
a photo straight off a phone is routinely larger than it.

**Delivery.** `lib/imagekit/next-loader.ts` is registered as `images.loaderFile`,
so every `next/image` builds an ImageKit URL with `w-<width>,q-auto,f-auto`
instead of going through the Next optimiser. ImageKit negotiates AVIF or WebP
from the request headers and picks a quality per image — the biggest single win
available on a page that is mostly photographs — and no image processing runs on
our own server at all.

**No CORS step.** Unlike an S3-style presigned PUT, ImageKit's upload endpoint
accepts browser uploads without an allowed-origin list; the signed token is the
authorisation. That removes the single most common setup mistake.

**Orphan cleanup.** Removing a photo in the form deletes it immediately. Editing
a product deletes any `fileId` no longer referenced. Deleting a product deletes
all of its images. A failed cleanup is logged, never fatal — a few orphaned bytes
must not fail an edit.

## The enquiry flow

`POST /api/orders` is the only public write endpoint.

```
rate limit (5/hr/IP) → Zod → honeypot
  → re-read live prices from the DB
  → save order with an access token
  → email the admin + build the WhatsApp message
  → return { orderNumber, token }
```

Spam is handled without a third-party challenge widget: an off-screen honeypot
field that only a bot fills in, plus the rate limit below. That keeps the page
free of an external script and of the consent question one would raise.

**The request has no price field at all.** The schema does not accept one; the
server reads `sellingPrice` for each product id itself. A tampered payload
claiming ₹1 is simply ignored — there is a test asserting exactly that.

Items deleted or hidden since the list was built are skipped rather than
rejecting the whole enquiry over one stale line.

**Three channels, all optional and all independent.** Email (Resend), Telegram
and WhatsApp each send on their own and each record their own outcome, so one
being misconfigured never suppresses the others. Telegram is the only one with
no message-shape restriction, so it carries the full itemised order; a WhatsApp
template forbids line breaks in parameters and is limited to a summary.

**Notifications never fail the enquiry.** It is already saved and visible in the
admin panel. Their outcome is recorded on the order (`emailSent`) so a silent
failure shows up in the UI instead of disappearing.

### Order numbers and the access token

`KTC-260911-A7K3` — shop initials, date, four random characters from an alphabet
with no `O`/`0` or `I`/`1`, because the shop owner reads these aloud.

Short enough to read aloud is also short enough to guess, and the confirmation
page shows a customer's name and mobile number. So every order carries an
unguessable `accessToken`, and `/order/[orderNumber]` 404s without it.

### WhatsApp

`lib/notify/whatsapp.ts` exposes one `sendOrderNotification()` with two
implementations behind `WHATSAPP_MODE`:

- **`deeplink`** (default) — returns a `wa.me` link. No Meta account, no cost,
  works on day one.
- **`cloud-api`** — the server posts a template message. Needs Meta Business
  verification and an approved template.

A misconfigured Cloud API falls back to the deep link rather than losing the
enquiry.

`buildOrderMessage` is pure and tested. It packs in as many line items as fit
under ~1800 characters and then emits `…and N more, see KTC-…`, because some
Android browsers refuse to open an over-long WhatsApp intent at all — the
failure is a button that does nothing, which is why there is a test asserting
the length bound.

---

## Rate limiting

A Mongo collection with a TTL index (`lib/rate-limit.ts`).

Serverless instances share no memory, so an in-process counter resets on every
cold start and an attacker just keeps reconnecting. Mongo is already a
dependency; adding Redis for two counters was not worth another service to
operate.

Orders: 5/hour/IP. Login: 5/15min per IP+email.

IPs are **hashed with the server secret** before storage — the shop has no use
for the raw address, only for telling two submissions apart.

---

## Internationalisation

`next-intl` with a `[locale]` segment and `localePrefix: 'as-needed'`, so English
is `/crackers` and Tamil is `/ta/crackers`. Most links from this shop get pasted
into WhatsApp, where a shorter URL previews better.

- **UI strings** live in `i18n/messages/{en,ta}.json`. The two files must have
  identical key sets.
- **Content** (product and category names) is bilingual in the database.
  `pickLocalized(value, locale)` reads it, falling back to English if a Tamil
  string is somehow empty.
- Always import `Link`, `useRouter` and `usePathname` from `@/i18n/navigation`,
  never from `next/navigation`, or Tamil visitors bounce back to English on the
  first click.

### Adding a third language

1. Add the code to `LOCALES` in `lib/constants.ts`.
2. Add `i18n/messages/<code>.json` with every key.
3. Add the field to `Localized` in `lib/db/types.ts` and to the Mongoose and Zod
   schemas.
4. `BilingualField` becomes a three-column component.

Steps 3 and 4 are the real work — content is bilingual in the database, not just
the interface.

---

## Design system

A Diwali celebration palette: deep festive maroon, warm gold, and a saffron
accent reserved for the actions that complete a journey, all on warm cream.

**Tokens** live in `src/styles/theme.css` as `:root` and `.dark` blocks, mapped
into Tailwind by `@theme inline` in `globals.css`.

| Token | Role |
|---|---|
| `--paper` / `--surface` | Warm cream ground; night sky in dark |
| `--ink` | Warm near-black text |
| `--maroon` | Brand — header, hero, prices, active states |
| `--gold` | Festive highlight — featured badges, hero CTA |
| `--saffron` | The primary action, and only that |
| `--green` | In stock, confirmation |

Each has `-subtle` / `-border` / `-foreground` companions.

**Two rules:** never hardcode a colour in a component, and never write a `dark:`
conditional. Both themes come from the token blocks. Light is the default.

**Type.** Playfair Display for display headings, Plus Jakarta Sans for body, and
Noto Sans Tamil for the Tamil script, which neither of the others covers.

The serif is deliberately narrow in scope: headings, the wordmark, section
titles. **Product names, prices, amounts and reference codes are all set in the
sans**, because a serif numeral beside a sans label reads as two different
websites rather than one. `font-sans` is applied explicitly on those, since the
base layer gives every `h1`–`h3` the serif.

**Bilingual cards.** Both names show at once — the chosen language leads, the
other sits beneath in muted italic. A shop serving Thuraiyur has customers who
read one or the other, and a single name leaves half of them guessing.

**Motion is one moment, not a habit.** The cart badge pops when an item is
added; nothing else animates unasked. `prefers-reduced-motion` is honoured
globally in `globals.css`.

**The category rail.** Labels are `whitespace-nowrap` and the scrollbar is
hidden by the `.rail` utility. `useOverflow` measures the row and shows the fade
and arrow buttons only on a side that actually has more content — a permanent
fade over three chips reads as a rendering bug.

---

## Catalogue paging

The first page is rendered on the server, so the grid is in the HTML for search
engines and paints before JavaScript arrives. Everything after that —
filtering, searching, sorting, paging — goes to `/api/products` and updates in
place.

- 12 per page. `getProductPage` does one `find` with `skip`/`limit` plus a
  `countDocuments`, both covered by the compound index.
- Search is debounced 300ms (`useDebounced`), so typing a word is one request.
- An `IntersectionObserver` 600px from the bottom loads the next page. The
  **Load more** button below it stays for keyboard and screen-reader users, who
  never scroll a sentinel into range with a pointer.
- Filter state is mirrored into the URL with `history.replaceState`, so a view
  is shareable and survives a reload without a navigation.

**Selection counts.** The header badge and the drawer title count *distinct
products*; the total number of units appears inside the drawer. Adding three of
one cracker is one thing chosen, not three — `useCartTotals` returns both
`lineCount` and `unitCount` so neither surface has to derive it.

---

## Time

`SHOP_TIME_ZONE` (`Asia/Kolkata`) is the shop's clock, and every date a human
reads goes through it — the enquiry timestamps in the admin panel, via
next-intl's `timeZone`, and the `yymmdd` inside an order number, via an
`Intl.DateTimeFormat` in `lib/id.ts`.

Hosts run in UTC. Using the server's clock meant an order placed at 2am in
Thuraiyur was stamped with the previous day and displayed five and a half hours
early — and worse, the *same* night could produce two different dates depending
on whether the code ran locally or on Vercel. `id.test.ts` pins the IST midnight
and new-year boundaries.

---

## Security

- Zod on every API input; strict Mongoose schemas; `req.body` never spread.
- Prices always re-read server-side.
- httpOnly / `secure` / `sameSite=strict` cookie, 8h expiry, bcrypt cost 12.
- CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy` in `next.config.ts`.
- Uploads: server-minted keys, pinned content type, 60s signature, browser
  re-encode.
- `deleteObjectSchema` only matches keys this app generates, so an authenticated
  but careless request cannot delete outside the `products/` prefix.
- Customer IPs hashed, never stored raw.
- `robots.ts` disallows `/admin`, `/order/` and `/cart`; those pages also set
  `robots: { index: false }`.

**On the CSP.** It permits `'unsafe-inline'` for scripts rather than using a
nonce. A nonce requires generating one per request in the proxy, which forces
every page to render dynamically and gives up static optimisation on a catalogue
that barely changes. The realistic XSS surface here is admin-entered text
rendered by React, which escapes by default — `dangerouslySetInnerHTML` appears
nowhere in the codebase. The CSP still blocks loading script from any other
origin and restricts `connect-src`, which is where the real value is.
`'unsafe-eval'` is added in development only, because React's dev build needs it.

---

## Testing

`npm test` — Vitest over the pure logic, no database required:

- `money.test.ts` — paise arithmetic, formatting, every branch of
  `getPriceDisplay` including all the degenerate factory-price cases
- `slug.test.ts` — slugs, uniqueness, Tamil-only names
- `id.test.ts` — order-number format, no lookalike characters, no collisions
- `whatsapp.test.ts` — message shape, section spacing, long-cart truncation and
  the length bound
- `schemas.test.ts` — phone normalisation, the optional-price refinement, that
  the order schema has no price field, key-prefix escaping

Anything requiring a database is verified by hand against a real deployment —
the checklist is in DEPLOYMENT.md.

---

## Gotchas worth knowing

- **`proxy.ts` belongs in `src/`.** At the repository root it never runs and
  every route 404s. (Next 16 renamed this file from `middleware.ts`.)
- **`NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` is read at build time.** Changing it
  needs a rebuild, not a restart, or every product photo breaks.
- **Never import from `next/navigation`** for links or routing — use
  `@/i18n/navigation`.
- **The cart store has a `hydrated` flag.** Read it before rendering counts or
  empty states, or the server HTML and the restored localStorage disagree and
  React reports a hydration mismatch.
- **Mongoose cannot run in `proxy.ts`.** Edge runtime, no `node:` modules.
- **Admin writes call `revalidateCatalogue()`.** Without it the shop owner saves
  a change, sees the cached page, assumes it failed, and saves again.
