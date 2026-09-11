# Deployment guide

Putting the site online, on Vercel.

This assumes you have already been through **[SETUP.md](./SETUP.md)** and have
it running locally. Everything here builds on those same accounts.

**Time needed:** about 30 minutes, plus DNS propagation.

---

## Before you start

One decision to make first.

Vercel's free **Hobby** plan forbids commercial use, and a shop taking orders is
commercial. For a real launch you need **Pro at $20/month**. You can deploy on
Hobby to test, but move to Pro before you advertise the site.

If $20 a month is not workable, the same code runs on a $5 VPS
(Hetzner, DigitalOcean) behind Nginx — see *Self-hosting* at the end.

---

## Step 1 — Get the code into Git

Vercel deploys from a Git repository.

```bash
cd ecommerce-v1
git init
git add .
git commit -m "Kavi Thuraiyur Crackers"
```

Before you push, confirm no secrets are going with it:

```bash
git status --porcelain | grep -i env
```

That should print nothing at all. `.env.local` is in `.gitignore`; only
`.env.example`, which holds no real values, belongs in the repository.

Create an empty repository on GitHub — **private** — and push:

```bash
git remote add origin https://github.com/yourname/ktc.git
git branch -M main
git push -u origin main
```

---

## Step 2 — Import into Vercel

1. Sign in at [vercel.com](https://vercel.com) with your GitHub account.
2. **Add New** → **Project**, and pick the repository.
3. Framework preset: **Next.js** (detected automatically).
4. **Root Directory:** if your repository root *is* `ecommerce-v1`, leave it
   alone. If `ecommerce-v1` sits inside a larger repository, click **Edit** and
   select it.
5. **Do not deploy yet.** Open **Environment Variables** first.

---

## Step 3 — Environment variables

Add every variable from your `.env.local`, with these changes:

| Variable | Value in production |
|---|---|
| `AUTH_SECRET` | **A new one.** Run `openssl rand -base64 48` again — never reuse the development secret. |
| `NEXT_PUBLIC_SITE_URL` | `https://yourdomain.com` — your real address, no trailing slash. |
| `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` | Same as development. Copy it exactly, including `https://` and with no trailing slash. |
| `MONGODB_URI` | Same cluster is fine, or a separate one if you want production data kept apart. |
| Everything else | Same as development. |

Tick **Production**, **Preview** and **Development** for each unless you have a
reason not to.

> **Two of these are read at build time, not when a page loads:**
> `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT`. Change either
> and you must **redeploy**, not just restart — otherwise every product photo
> turns into a broken image.

Now click **Deploy**. The first build takes two to three minutes.

---

## Step 4 — Custom domain

1. Vercel project → **Settings** → **Domains** → add `yourdomain.com`.
2. Vercel shows the DNS records to create. If your domain is on Cloudflare, add
   them there:
   - `A` record on `@` → `76.76.21.21`
   - `CNAME` on `www` → `cname.vercel-dns.com`
3. Set those records' proxy status to **DNS only** (grey cloud), not proxied.
   Two CDNs in front of each other cause redirect loops.
4. HTTPS is issued automatically once DNS resolves. Usually minutes, sometimes
   an hour.

---

## Step 5 — Point the services at production

Two things still refer to `localhost`. Fix them now or the site will half-work.

### ImageKit

Nothing to change. The same three keys work in production — there is no bucket
policy or allowed-origin list to update, because uploads are authorised by the
signed token your server issues rather than by the origin they come from.

If you would like production and development photos kept apart, create a second
ImageKit instance and use its keys for the production environment only.

### Resend

Confirm your sending domain shows **Verified**. Emails from an unverified domain
are rejected outright.

---

## Step 6 — Create the production admin

Your production database is empty. Point the scripts at it from your own
machine:

```bash
export MONGODB_URI="your-production-connection-string"

npm run seed:categories
npm run create:admin
```

Use a **different password** from your development account.

If you would rather not type at a prompt — in a CI job, for instance — the same
script reads environment variables:

```bash
ADMIN_NAME="Your Name" \
ADMIN_EMAIL="you@yourdomain.com" \
ADMIN_PASSWORD="a-long-strong-password" \
npm run create:admin
```

Then open `https://yourdomain.com/admin`, sign in, and fill in **Settings** —
your WhatsApp number and notification emails especially. Until the WhatsApp
number is set, customers cannot send you their lists.

---

## Step 7 — Pre-launch checklist

Go through this on the live site, on a phone as well as a laptop.

**It works**

- [ ] Home page loads over `https://` with the padlock
- [ ] `www.yourdomain.com` redirects to the bare domain
- [ ] Categories show in the filter bar
- [ ] A product photo loads (not a broken image)
- [ ] Tamil toggle switches the whole page
- [ ] Dark mode toggle works and is readable
- [ ] Add to list → cart → submit gives a reference number
- [ ] The WhatsApp button opens with the order written out
- [ ] The email arrives
- [ ] The enquiry appears in **Admin → Enquiries**

**It is secure**

- [ ] `https://yourdomain.com/admin` while signed out redirects to the login page
- [ ] A wrong password is rejected and does not say whether the email exists
- [ ] Six wrong passwords in a row gives "too many attempts"
- [ ] `https://yourdomain.com/robots.txt` disallows `/admin`
- [ ] An order confirmation link without its `?t=` token returns 404
- [ ] `.env.local` is not in the GitHub repository

**It is ready for customers**

- [ ] Settings has your real WhatsApp number, phone, address and hours
- [ ] Notification emails are set, and you have received one
- [ ] Every cracker has a photo and both language names
- [ ] Prices are right — spot-check three against your printed list
- [ ] The footer's no-online-payment notice is visible

---

## Backups

Atlas M0 has no automatic backups. Take one before each season:

```bash
mongodump --uri="your-production-connection-string" --out=./backup-$(date +%F)
```

Restore with:

```bash
mongorestore --uri="your-production-connection-string" ./backup-2026-09-11
```

Photos in ImageKit are not covered by that. They are already durable, but you
can download the whole media library from the ImageKit dashboard if you want
your own copy.

Keep at least one backup off your laptop.

---

## Rolling back

If a deploy breaks something, you do not need to fix it under pressure:

1. Vercel → **Deployments**
2. Find the last one that worked
3. **⋯** → **Promote to Production**

Live again in about thirty seconds. Then fix the problem calmly.

Note that a rollback only reverts *code*. Data changes — a deleted product, an
edited price — are not undone by it.

---

## Watching it

- **Vercel → Logs** — server errors as they happen
- **Vercel → Analytics** — traffic (Pro plan)
- **Atlas → Metrics** — watch storage against the 512 MB limit
- **ImageKit → Usage** — watch storage and bandwidth against the 20 GB limits

Neither free limit is realistically reachable for one shop. A thousand products
with photos is a few hundred megabytes of ImageKit storage and a handful of
database.

### During Diwali week

Traffic will spike hard in the last ten days. Two things worth doing:

- Check **Admin → Enquiries** morning and evening, not just when email arrives
- Mark items out of stock rather than deleting them, so customers stop ordering
  what you cannot supply

---

## Self-hosting instead

If Vercel Pro is not for you, any VPS with Node 20+ works.

```bash
npm ci
npm run build
npm start          # listens on port 3000
```

Put Nginx in front for TLS, and use `pm2` or a systemd unit to keep it running
and restart it on boot:

```bash
npm install -g pm2
pm2 start npm --name ktc -- start
pm2 startup && pm2 save
```

You will be responsible for certificates (Certbot handles this), security
updates, and restarting after a crash — which is exactly what the $20 buys you
on Vercel. Everything else, including ImageKit and Atlas, is unchanged.
