# Kavi Thuraiyur Crackers

A bilingual catalogue and enquiry site for a Sivakasi cracker shop in Thuraiyur,
Tamil Nadu.

Customers browse the price list in English or Tamil, filter by category, build a
list and send it to the shop over WhatsApp and email. The shop owner manages
everything — categories, crackers, prices, photos, enquiries — from an
authenticated admin panel.

**There is no online checkout, by design.** Selling firecrackers through
e-commerce is not permitted in India, so the site is a catalogue and enquiry
service. Every order is confirmed by phone and paid for offline, which is how
licensed shops in this trade already work.

---

## Documentation

| Guide | For |
|---|---|
| **[SETUP.md](./docs/SETUP.md)** | Getting it running from nothing |
| **[DEPLOYMENT.md](./docs/DEPLOYMENT.md)** | Putting it online and keeping it there |
| **[USAGE.md](./docs/USAGE.md)** | Running the shop day to day — no technical knowledge needed |
| **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** | Working on the code |

Start with **SETUP.md**.

---

## Quick start

```bash
npm install
cp .env.example .env.local     # then fill it in — see SETUP.md
npm run gen:icons
npm run seed:categories
npm run create:admin
npm run dev
```

Shop at `http://localhost:3000`, admin at `http://localhost:3000/admin`.

---

## What it does

**For customers**

- Browse in English or Tamil, light or dark, on any size of screen
- Filter by category, search by name, sort by price
- Two views of the same catalogue: photo grid, or the dense price list this
  trade actually shops from
- Factory price struck through with a discount rosette where there is one, a
  clean single price where there is not
- A list that survives closing the browser
- Submit with a name and mobile number; get a reference, an email, and a
  WhatsApp message already written out

**For the shop**

- Add crackers with names in both languages, three price fields (only one
  required), contents, and up to four photos
- Photos upload from the browser straight to storage — no resizing first
- Mark items out of stock without deleting them
- Get every enquiry as a Telegram alert on your phone, with the full itemised
  order and a one-tap link to reply to the customer
- Read every enquiry with the customer's details, and move it through
  new → contacted → confirmed → completed
- Change the phone number, address, minimum order and announcement banner
  without a developer

---

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind v4 · MongoDB Atlas · ImageKit
· Resend · next-intl · Zustand · Zod · Vitest

Hosted free at the scale one shop needs: Atlas M0, ImageKit's 20 GB, Resend's
3,000 emails a month.

---

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm test` | Unit tests |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output |
| `npm run create:admin` | Create or reset an admin account |
| `npm run seed:categories` | Load the standard cracker categories |
| `npm run gen:icons` | Rebuild app icons from `src/app/icon.svg` |
| `npm run test:telegram` | Set up and verify Telegram order alerts |
| `npm run test:whatsapp` | Verify a WhatsApp Cloud API setup |
| `npm run check:i18n` | Check both locales for missing, extra or unused keys |
