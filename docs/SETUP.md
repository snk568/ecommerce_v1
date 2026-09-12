# Setup guide

Getting Kavi Thuraiyur Crackers running from nothing, on your own machine.

Work through it in order. Everything here is free at the scale a single shop
needs.

**Time needed:** about 40 minutes, most of it waiting for accounts to verify.

---

## What you are building

A catalogue site with two sides:

- **The shop** — anyone can browse, filter and build a list. No login.
- **The admin panel** — you sign in to add crackers, set prices and read enquiries.

No payment is ever taken on the site. A customer sends you their list, you ring
them back, and money changes hands offline. That is not a shortcut: online sale
of firecrackers is not permitted in India, and this is how every licensed shop
works.

Four outside services do the heavy lifting:

| Service | Job | Free allowance |
|---|---|---|
| MongoDB Atlas | Stores crackers, categories and enquiries | 512 MB |
| ImageKit | Stores, resizes and delivers product photos | 20 GB storage + 20 GB bandwidth |
| Resend | Emails you each enquiry | 3,000/month |
| Telegram | Pushes each enquiry to your phone | Free, unlimited |
| Vercel | Runs the site | Hobby tier |

---

## Step 0 — Prerequisites

You need **Node.js 20.9 or newer**. Check what you have:

```bash
node --version
```

If that prints anything below v20.9, install the current LTS from
[nodejs.org](https://nodejs.org). Then install the project's packages:

```bash
cd ecommerce-v1
npm install
```

Create your own environment file from the template:

```bash
cp .env.example .env.local
```

Keep that file open — the next steps fill it in. It is already in `.gitignore`,
so your keys will never be committed.

---

## Step 1 — Database (MongoDB Atlas)

1. Sign up at [mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register).
2. Create a cluster. Choose the **M0 Free** tier and a region near your
   customers — **Mumbai (ap-south-1)** is the closest to Tamil Nadu.
3. When it asks how you will connect, choose **Drivers**.
4. **Database user** — create one. Use the *Autogenerate Secure Password*
   button and copy the password somewhere safe.
5. **Network access** — add `0.0.0.0/0` (allow from anywhere). Vercel does not
   publish a fixed set of IP addresses, so there is nothing narrower to allow.
   Your database is still protected by the username and password.
6. Copy the connection string. It looks like:

   ```
   mongodb+srv://ktc:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
   ```

Paste it into `.env.local`, replacing `<db_password>` with the real password:

```ini
MONGODB_URI="mongodb+srv://ktc:YourPassword@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority"
MONGODB_DB="kavi_thuraiyur_crackers"
```

> **If your password contains `@`, `#`, `/`, `:` or `?`** it must be
> percent-encoded or the connection string will not parse. `@` becomes `%40`,
> `#` becomes `%23`, `/` becomes `%2F`. The simplest fix is to regenerate a
> password without those characters.

---

## Step 2 — Session secret

This signs the cookie that keeps you logged in to the admin panel. Generate one:

```bash
openssl rand -base64 48
```

Paste the output:

```ini
AUTH_SECRET="the-long-string-you-just-generated"
```

It must be at least 32 characters. Never reuse it anywhere else, and use a
different one in production.

---

## Step 3 — Photo storage (ImageKit)

ImageKit stores your product photos and also resizes them on the way out, so one
upload serves every size the site needs — a thumbnail on a card, a large image
on the product page — without you doing anything.

Photos go from the browser **straight to ImageKit**. They never pass through the
website's server, which is what keeps uploads quick even on a phone connection.

### 3a. Create the account

1. Sign up at [imagekit.io](https://imagekit.io). The free **Forever Free** plan
   gives 20 GB of storage and 20 GB of delivery a month — around 20,000 product
   photos and far more traffic than one shop will use.
2. It asks you to pick an **ImageKit ID** during sign-up. Anything works;
   `kavithuraiyur` is a sensible choice. This becomes part of your image URLs.

### 3b. Copy the three values

Go to the dashboard, then **Developer options** → **API keys**.

You need three things:

| From the dashboard | Goes in `.env.local` as |
|---|---|
| **URL endpoint** (`https://ik.imagekit.io/your_id`) | `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` |
| **Public key** (`public_xxxxx`) | `IMAGEKIT_PUBLIC_KEY` |
| **Private key** (`private_xxxxx`) | `IMAGEKIT_PRIVATE_KEY` |

```ini
IMAGEKIT_PUBLIC_KEY="public_xxxxxxxxxxxxxxxxxxxxx"
IMAGEKIT_PRIVATE_KEY="private_xxxxxxxxxxxxxxxxxxxxx"
NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT="https://ik.imagekit.io/your_imagekit_id"
```

The URL endpoint **keeps** its `https://`, unlike most host settings. Copy it
exactly as the dashboard shows it, with no trailing slash.

> **Keep the private key private.** It is the only one of the three that can
> delete your images. It is read on the server and never sent to a browser,
> which is why it has no `NEXT_PUBLIC_` prefix. Never add one.

### 3c. That is the whole setup

There is no bucket to create, no CORS policy to write and no public-access
setting to switch on. ImageKit's upload endpoint accepts browser uploads
already, and the signed token your server issues is what authorises each one.

Uploads are restricted to signed-in admins, expire after five minutes, and land
in a `/products` folder in your ImageKit media library, where you can browse
them if you ever need to.

---

## Step 4 — Email notifications (recommended)

Without this the site still works: enquiries are saved and appear in the admin
panel. You simply will not be emailed when one arrives, which during Diwali week
is the difference between answering in five minutes and five hours.

1. Sign up at [resend.com](https://resend.com).
2. **Domains** → **Add Domain**, enter your domain, and add the DNS records it
   gives you. Verification usually takes a few minutes.
3. **API Keys** → **Create API Key**, permission *Sending access*.

```ini
RESEND_API_KEY="re_xxxxxxxxxxxx"
RESEND_FROM="Kavi Thuraiyur Crackers <orders@yourdomain.com>"
```

Two things about `RESEND_FROM` cause almost every failure here:

- **The angle brackets are part of the format.** `Name <address@domain>` or a
  bare `address@domain`. `Kavi Thuraiyur Crackers orders@example.com` — the same
  thing with the brackets missing — looks right in a text editor and is rejected
  outright by Resend.
- **The domain must be one you verified.** You cannot send from `@gmail.com`,
  `@outlook.com` or any address you do not own the domain of, because you cannot
  verify a domain you do not control. This is a Resend rule, not a setting.

> **No domain yet?** Use `RESEND_FROM="Kavi Thuraiyur Crackers <onboarding@resend.dev>"`.
> Resend's test sender works immediately, but only delivers to the email address
> you signed up to Resend with — so put that same address in the admin
> Settings page as your notification email. Enough to prove the setup works.

If an email does not arrive, open **Admin → Enquiries**. A failed notification
now shows the reason underneath the enquiry rather than just saying it failed.

Who actually receives the emails is set later, in the admin Settings page — not
here.

---

## Step 5 — Order alerts on your phone (Telegram)

The fastest way to get an enquiry onto your phone the moment it arrives. Two
minutes, free, and unlike a WhatsApp template it carries the **whole order** —
every item, quantity and line total — not a five-field summary.

No Meta account, no business verification, no template approval, no second
phone number.

1. Open Telegram and search for **@BotFather**.
2. Send `/newbot`.
3. Give it a name — `Kavi Thuraiyur Orders`.
4. Give it a username ending in `bot` — `kavi_thuraiyur_orders_bot`.
5. BotFather replies with a token. Put it in `.env.local`:

   ```ini
   TELEGRAM_BOT_TOKEN="8123456789:AAH1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6P"
   ```

6. **Open your new bot in Telegram and press START.** Telegram does not let a
   bot message you until you have done this once.
7. Find your chat id — the script reads it off the bot for you:

   ```bash
   npm run test:telegram
   ```

   It prints the line to paste:

   ```ini
   TELEGRAM_CHAT_ID="123456789"
   ```

8. Run it once more. It sends a sample order, so you can see exactly what a real
   one will look like before any customer places one.

That is the whole setup. Real enquiries arrive the same way with nothing else to
switch on.

> **Want the whole family to see orders?** Make a Telegram group, add the bot to
> it, send one message in the group, and run `npm run test:telegram` again — the
> group's id appears in the list. Group ids are negative; that is normal.

If an alert does not arrive, open **Admin → Enquiries**. A failed alert shows
Telegram's own reason under the enquiry. The enquiry itself is never lost — it is
saved and emailed regardless.

---

## Step 6 — WhatsApp

There are two modes. The site works either way; the difference is who presses
send.

### Mode A — `deeplink` (the default, no setup)

```ini
WHATSAPP_MODE="deeplink"
```

The customer finishes their order, sees a thank-you page, and taps **Send on
WhatsApp**. Their own WhatsApp opens with the whole order already typed out and
they press send. It arrives on your phone as a normal message.

No account, no cost, no approval, and it works the day you launch. This is what
most cracker shops run on. The drawback is the one tap — if a customer closes
the page without pressing send, you have the order in your email and in the
admin panel, but not on WhatsApp.

### Mode B — `cloud-api` (automatic, no GST or documents needed)

The order arrives on your WhatsApp by itself. The customer sees only the
thank-you page, and the *Send on WhatsApp* button disappears once the server
starts delivering.

**You do not need Business Verification, GST papers, or a second SIM.** Meta
asks for documents only when you want a *branded sender name* or high volume.
Neither applies when the only person you are messaging is yourself.

> **Two similarly named things, easy to confuse:**
>
> | | Needed? | What it is |
> |---|---|---|
> | **Business portfolio** | **Yes** | Free, instant, no documents. Meta creates one as you make the app. |
> | **Business verification** | **No** | Document review — GST or incorporation papers. Only for a branded sender name or higher volume. |
>
> If a screen asks you to "verify your business", you can dismiss it and carry
> on. Nothing in this setup depends on it.

The route with no paperwork is Meta's **free test number** as the sender:

| | |
|---|---|
| **Sender** | Meta's free test number, issued the moment you add the WhatsApp product. No SIM, no cost. |
| **Recipient** | Your everyday WhatsApp, OTP-verified in the dashboard. Up to 5 recipients. |

Two limits, neither of which you will hit: messages go only to those ≤5 verified
numbers, and unverified businesses may send 250 business-initiated conversations
per rolling 24 hours.

#### The steps

1. **Create the app** — at [developers.facebook.com](https://developers.facebook.com)
   → *My Apps* → *Create App* → type **Business**. Add the **WhatsApp** product.
2. **Copy the sender details** — *WhatsApp → API Setup* shows a test number and a
   **Phone number ID**. Copy the ID.
3. **Add yourself as recipient** — on the same page, under *Recipient phone
   number*, add your WhatsApp and confirm the OTP. This must be the same number
   you put in **Admin → Settings → WhatsApp number**.
4. **Try Meta's sample template first** — the API Setup page has a *Send message*
   button using `hello_world`. If that reaches your phone, the sender, the
   recipient and the token all work, and anything that fails later is your own
   template.
5. **Create your template** — *WhatsApp Manager → Message templates → Create*.
   - Category: **Utility**
   - Name: `new_enquiry`
   - **Language: note which one you choose.** "English (US)" is `en_US`; plain
     "English" is `en`. Getting this wrong is the single most common failure, and
     the error it produces says "template does not exist" without ever
     mentioning language.
   - Body — exactly five `{{n}}` placeholders, in this order:

     ```
     New enquiry {{1}}
     Customer: {{2}}
     Phone: {{3}}
     Items: {{4}}
     Total: {{5}}
     ```

   Approval usually takes an hour or two.

   > A template parameter **cannot contain a line break**, which is why this is a
   > summary rather than the full itemised list. The complete order is in your
   > email and in the admin panel under the same reference.

6. **Get a permanent token.** The one on the API Setup page **expires in 24
   hours** — stop here and your alerts die overnight.

   Go to [business.facebook.com/settings](https://business.facebook.com/settings),
   and check the business portfolio selector at the top left is showing the right
   one. Then:

   a. **Users → System users → Add**
   b. Name it `ktc-server`, role **Admin**, then Create.
   c. Select it → **Assign assets**. You must assign **two** things, and missing
      the second is the usual cause of a token that works for some calls and
      returns 403 on others:
      - **Apps** → your app → *Full control*
      - **WhatsApp accounts** → your WABA → *Full control*
   d. **Generate new token** → choose your app.
   e. **Token expiration: Never.**
   f. Tick **`whatsapp_business_messaging`** and **`whatsapp_business_management`**.
   g. Generate, then **copy it immediately** — Meta shows it once and never again.

   Confirm it really is permanent before trusting it:

   ```bash
   npm run test:whatsapp hello_world
   ```

   The script reports the expiry; a permanent token shows *never*.

7. **Fill in the environment:**

   ```ini
   WHATSAPP_MODE="deeplink"                      # leave this until step 8 passes
   WHATSAPP_TOKEN="your-permanent-system-user-token"
   WHATSAPP_PHONE_NUMBER_ID="the-id-from-step-2"
   WHATSAPP_TEMPLATE_NAME="new_enquiry"
   WHATSAPP_TEMPLATE_LANGUAGE="en_US"            # must match step 5 exactly
   ```

8. **Check it before trusting it:**

   ```bash
   npm run test:whatsapp hello_world   # proves sender, recipient and token
   npm run test:whatsapp               # proves your own template
   ```

   This sends the exact request the site sends, to the number saved in Settings,
   and explains whatever Meta says back.

   It also looks your template up first, because Meta returns the **same error
   code (132001) for "not approved yet" and "wrong language"** — impossible to
   tell apart from the response alone. The script says which it actually is.

   > **A newly created template is `PENDING` for an hour or two.** Sending one
   > before it is `APPROVED` fails exactly like a misconfiguration. Use
   > `npm run test:whatsapp hello_world` in the meantime — Meta's sample is
   > always approved, so it proves the sender, recipient and token independently
   > of your own template.

9. **Switch it on** — only once step 8 passes:

   ```ini
   WHATSAPP_MODE="cloud-api"
   ```

   Redeploy, then place a real test order.

#### Webhooks — you can skip this

Meta's *Configuration* tab asks for a **Callback URL** and a **Verify token**.
Webhooks are only for **receiving** messages. Sending alerts to yourself uses
neither, so leave them blank unless the form insists.

If you do want it configured, the endpoint already exists:

| Meta's field | Value |
|---|---|
| Callback URL | `https://your-site.vercel.app/api/webhooks/whatsapp` |
| Verify token | Anything you like — **you invent this, Meta does not issue it** |

1. Generate a token and put it in your environment (and in Vercel):

   ```bash
   openssl rand -hex 24
   ```

   ```ini
   WHATSAPP_VERIFY_TOKEN="the-value-you-just-generated"
   ```

2. Type the **same** value into Meta's Verify token box, with the callback URL
   above, and click Verify and Save. Meta calls the URL once, the endpoint
   echoes its challenge back, and the webhook is saved.
3. Optionally add the app secret so deliveries are cryptographically verified —
   *App dashboard → Settings → Basic → App secret → Show*:

   ```ini
   WHATSAPP_APP_SECRET="the-app-secret"
   ```

   Without it the endpoint accepts deliveries and logs a warning, because a
   rejected delivery makes Meta retry and eventually disable the webhook.

The URL must be your **deployed** site — Meta cannot reach `localhost`.

#### If a real order still does not arrive

Open **Admin → Enquiries**. A failed send shows Meta's own reason under the
enquiry. The enquiry is never lost: it is saved, emailed, and the customer keeps
the manual send button as a fallback.

#### Before the season

The test number is a **development** facility — Meta can rotate or reclaim it,
and it cannot message customers. For notifying yourself that is fine, but if
alerts matter during Diwali week, move the sender to a cheap prepaid SIM.
Registering a number to the Cloud API **removes it from the normal WhatsApp
app**, so use a spare, never your shop number.

Cost is roughly ₹0.12 per utility message in India — a thousand orders is a
little over ₹100.

### If WhatsApp specifically is not the point

If what you want is the alert on your phone instantly, rather than on WhatsApp
in particular, two channels need none of the above — no Meta account, no
template, no token expiry, no second number:

- **A Telegram bot** — a couple of minutes with `@BotFather`, and with no
  template rule it carries the **full itemised order** instead of a summary.
- **ntfy.sh** — a plain phone push, no account at all.

Both slot into `lib/notify/` beside the existing email and WhatsApp senders,
which is written as a set of interchangeable channels.

---

## Step 7 — First run

Generate the logo and app icons from the source SVG:

```bash
npm run gen:icons
```

Load the standard Sivakasi categories — Sparklers, Flower Pots, Ground Chakkar,
Rockets and ten more, each already named in English and Tamil:

```bash
npm run seed:categories
```

Rename, reorder, delete or add to any of them afterwards in the admin panel.
Running the script twice is safe; it never touches a category that already
exists.

Create your admin account:

```bash
npm run create:admin
```

It asks for a name, an email and a password. The password must be at least 12
characters with an uppercase letter, a lowercase letter and a number.

Start the site:

```bash
npm run dev
```

Open **http://localhost:3000**. Sign in at **http://localhost:3000/admin**.

---

## Step 8 — Check it actually works

Walk the whole path once before you trust it:

1. **Admin → Categories.** Fourteen categories are listed.
2. **Admin → Crackers → Add cracker.** Fill in an English and a Tamil name, pick
   a category, set a selling price, and **upload a photo**. The progress bar
   should reach 100%. If it does not, re-check the three ImageKit keys in Step 3b.
3. **Open the shop.** Your cracker appears with its photo.
4. **Add a second cracker with a factory price** (say factory ₹500, selling
   ₹100). Its card shows ₹500 struck through and an 80% OFF rosette. The first
   one, with no factory price, shows a single clean price and no badge. Both are
   correct — the factory price is optional per item.
5. **Switch to Tamil** with the EN/தமிழ் toggle. Names change language.
6. **Add both to your list, go to the cart, send an enquiry.** You should get a
   reference number, a WhatsApp button with the order already written out, and
   an email.
7. **Admin → Enquiries.** It is there. Change its status.

---

## Troubleshooting

| What you see | What is wrong |
|---|---|
| `MONGODB_URI is not set` | `.env.local` does not exist, or you edited `.env.example` by mistake. |
| `querySrv ENOTFOUND` | The connection string is mistyped, or your network blocks DNS SRV lookups — try a mobile hotspot. |
| Login page loads but never signs in | Atlas **Network Access** does not include `0.0.0.0/0`. |
| `AUTH_SECRET must be set to at least 32 characters` | Generate one properly with the `openssl` command in Step 2. |
| Photo upload fails immediately | `IMAGEKIT_PRIVATE_KEY` is wrong or missing. Check Developer options → API keys. |
| Photos upload but show as broken images | `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` is wrong or has a trailing slash. Restart `npm run dev` after changing it. |
| `Invalid src prop … hostname is not configured` | Same cause. This value is read when the server starts, so a restart is required. |
| No email arrives | Open **Admin → Enquiries** — the reason is shown under the enquiry. |
| "RESEND_FROM is not a valid address" | The angle brackets are missing. It must read `Shop Name <orders@yourdomain.com>`. |
| "Cannot send from gmail.com" | Resend only sends from a domain you verified. Use `onboarding@resend.dev` until you have one. |
| "No notification emails set in Settings" | Admin → Settings → Notification emails is empty. |
| Resend rejects the recipient | Resend refuses `example.com` addresses. Use a real one. |
| `Too many attempts` when signing in | Five failed logins in fifteen minutes. Wait it out, or delete the `ratelimits` collection in Atlas. |
| Tamil text shows as boxes | The font is still downloading. It self-hosts after the first load. |

---

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output |
| `npm test` | Unit tests |
| `npm run create:admin` | Create or reset an admin account |
| `npm run seed:categories` | Load the standard cracker categories |
| `npm run gen:icons` | Rebuild app icons from `src/app/icon.svg` |

---

Next: **[DEPLOYMENT.md](./DEPLOYMENT.md)** to put it online, or
**[USAGE.md](./USAGE.md)** to learn the admin panel.
