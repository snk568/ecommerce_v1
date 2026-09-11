# Using the admin panel

A guide for whoever runs the shop. No technical knowledge assumed.

Everything you need is at **yourdomain.com/admin**. Bookmark it on your phone —
most of this works perfectly well from a phone, and during the season that is
where you will do it from.

---

## Contents

- [Signing in](#signing-in)
- [The dashboard](#the-dashboard)
- [Categories](#categories)
- [Adding a cracker](#adding-a-cracker)
- [Prices, and why two of them are optional](#prices-and-why-two-of-them-are-optional)
- [Photos](#photos)
- [Out of stock, hidden, and featured](#out-of-stock-hidden-and-featured)
- [Enquiries](#enquiries)
- [Shop settings](#shop-settings)
- [Diwali week](#diwali-week)
- [Common questions](#common-questions)

---

## Signing in

Go to **yourdomain.com/admin** and enter your email and password.

You stay signed in for eight hours, then it asks again. That is deliberate — if
you leave the shop phone on the counter, the admin panel is not sitting open on
it all week.

**Wrong password five times in a row** locks sign-in for fifteen minutes. That
protects you from someone guessing; it also means a genuine typo streak costs
you a quarter of an hour. Wait it out.

**Forgotten the password?** There is no reset email — the account is deliberately
not recoverable from the website. Whoever set the site up runs one command
(`npm run create:admin`) to set a new one.

---

## The dashboard

The first page after signing in.

Four counts along the top: crackers listed, categories, new enquiries, and
enquiries in total. Tap any of them to go straight there.

**New enquiries** is the number that matters during the season. It counts
enquiries nobody has touched yet.

Below that, the five most recent enquiries.

When the shop is new you will also see a short checklist — add a category, add a
cracker, add your WhatsApp number. It disappears on its own once all three are
done.

---

## Categories

Categories are the row of buttons customers use to filter: *Sparklers*,
*Flower Pots*, *Rockets*, and so on. Every cracker belongs to exactly one.

Fourteen standard ones were loaded when the site was set up, already named in
both languages. Most shops never need to change them.

### Adding one

**Categories** → **Add category**. Type the name in English and in Tamil, then
save.

### Position

**Position** controls the order of the buttons. Lower numbers come first. Put
your best sellers at 0, 1, 2 so they are the first thing anyone sees.

### Hiding one

Turn **Visible in the shop** off. The category and everything in it disappears
from the website, but nothing is deleted. Turn it back on next season.

### Deleting one

You can only delete a category that has no crackers in it. If you try, the site
tells you how many are in the way. Move those crackers to another category
first, or delete them.

This is on purpose — deleting a category with products in it would leave them
stranded and unreachable.

---

## Adding a cracker

**Crackers** → **Add cracker**.

### Name — both languages required

Two boxes side by side, English and Tamil. Both must be filled.

Customers see whichever language they have chosen. If Tamil were left blank, a
Tamil customer would hit an English name in the middle of an otherwise Tamil
page with no explanation — so the site simply will not let you save a half
translated product.

### Category

Pick from the list. Required.

### Contents

What one unit actually contains: *1 box (10 pieces)*, *1 packet*, *5 pieces*.
Also both languages, but you can leave it blank entirely.

This shows under the name on the card and in its own column in the price list.
Customers rely on it — "₹100" means nothing until they know whether that is one
sparkler or a box of fifty.

### Prices

See the next section. Only one of the three is required.

### Photos

See [Photos](#photos).

### Description

Optional, both languages. A sentence or two. Only shows on the cracker's own
page, not on the card.

---

## Prices, and why two of them are optional

There are three price boxes, and only the first one must be filled.

### Selling price — required

What the customer actually pays. Enter it in rupees: `100`, not `10000`.

### Factory price — optional

The higher price you show struck through, so the discount is visible. If you
fill it in, the card shows:

> ~~₹500~~ **₹100**  with an **80% OFF** rosette

Leave it blank and the card shows:

> **₹100**

Nothing struck through, no badge, no "0% OFF". Both look deliberate — that is
the point of it being optional. Use the factory price on items where the
discount is your selling point, and leave it off for items priced flat.

The factory price must be **higher** than the selling price. The form refuses to
save a factory price below it, because struck-through-and-smaller reads as a
mistake to a customer.

### Discount % — optional

Leave this blank and the site works it out for you. Factory ₹500 and selling
₹100 gives 80% automatically.

Only fill it in if you want to advertise a different number from the one the
arithmetic gives. It is greyed out until a factory price is entered, because a
discount off nothing is meaningless.

### Check before you save

Under the three boxes, a yellow strip tells you exactly what customers will see:

> Customers will see 80% off

or

> Customers will see just ₹100, with no discount badge.

It updates as you type. Read it before saving and you will never be surprised by
how a card turns out.

---

## Photos

Up to **four per cracker**. The first one is used on the card and in the price
list; the rest appear on the cracker's own page.

Tap the dashed box and choose photos, or drag them in.

Photos are shrunk in your own phone or browser before being sent, so a large
camera photo is fine — you do not need to resize anything first. It also means
the location tag your camera attaches is stripped off and never uploaded.

### Reordering

The small **‹** and **›** buttons under each photo move it. Whichever is first
is labelled **Card photo** and is the one customers see in the list.

### Removing

The **✕** in the corner. It is deleted from storage straight away.

### Advice

- Shoot on a plain background — a white sheet or a plain wall
- Daylight, not flash. Flash on a shiny cracker wrapper glares badly
- Square-ish photos crop best
- One good photo beats four bad ones

---

## Out of stock, hidden, and featured

Three switches near the bottom of the cracker form. They do different things.

| Switch | Off means |
|---|---|
| **In stock** | Customers see the cracker with an **Out of stock** label and cannot add it to their list. |
| **Visible in the shop** | The cracker disappears from the site completely. |
| **Show on the home page** | Not featured. Doesn't affect whether it's in the catalogue. |

**Use "In stock" when you have run out.** The item stays listed so customers can
see you carry it, they just cannot order it. Turn it back on when stock arrives.

**Use "Visible in the shop" for items you no longer sell**, or ones you are still
setting up. Off-season, turn off the whole lot rather than deleting them.

**Never delete a cracker just because it sold out.** Deleting is permanent. Past
enquiries keep their record of what was ordered and at what price, but the
cracker itself is gone and you would have to enter it again from scratch.

### Position

Same as categories — lower numbers first. Use it to put your best sellers at the
top of each category.

---

## Enquiries

This is the part you will live in during the season.

Each enquiry is one customer's list, with their contact details. Nothing has
been paid — the whole point is that you ring them to confirm.

### What you get

- A reference like **KTC-260911-A7K3** — read it out over the phone, it has no
  letters that sound alike
- Their name, mobile number and town
- What they picked, how many, and the total
- Their address and any note they left

Tap **Items** to expand the full list.

### How an enquiry reaches you

Every enquiry lands in this page and your email, and — if they are set up — as a
**Telegram alert** on your phone and a **WhatsApp** message.

The Telegram alert is the useful one during a rush: it arrives by itself the
moment a customer submits, and it carries the whole order, every item and
quantity, with a *Reply on WhatsApp* link that opens a chat with that customer.

WhatsApp works one of two ways, depending on how the site was set up:

- **The customer presses send.** They see a thank-you page with a *Send on
  WhatsApp* button that opens their app with the order already written out.
- **It arrives by itself.** The customer sees only the thank-you page; the
  message reaches you with no action from them.

The second needs a Meta Business account and a separate sender number — your
developer can switch it on by following Step 5 of the setup guide. Either way
the enquiry is saved here first, so nothing is ever lost if WhatsApp fails.

### Getting in touch

Two buttons on every enquiry:

- **WhatsApp** — opens a chat with that customer
- **Call** — dials them

### Statuses

Change the status from the dropdown as you work through it:

| Status | Means |
|---|---|
| **New** | Nobody has looked at it yet |
| **Contacted** | You have called or messaged them |
| **Confirmed** | They confirmed the order and you are packing it |
| **Completed** | Delivered or collected, paid |
| **Cancelled** | They changed their mind, or you could not supply it |

Use the filter buttons at the top to see just one status. **New** first thing
each morning is the habit worth forming.

### If you see "Email notification failed"

The enquiry is safe — it is right there on your screen. Only the email failed to
send, and **the reason is printed underneath it**. The two common ones:

- *"You can only send testing emails to your own email address…"* — the site is
  still using Resend's test sender, which only delivers to the address you
  signed up to Resend with. Either put that same address in **Settings →
  Notification emails**, or verify your own domain in Resend so any address
  works.
- *"No notification emails set in Settings"* — **Settings → Notification
  emails** is empty.

A failed **Telegram** alert shows its reason the same way. *"chat not found"*
nearly always means nobody has pressed START on the bot.

---

## Shop settings

**Settings**. These appear all over the site and take effect immediately — no
waiting, no developer.

| Setting | What it does |
|---|---|
| **Shop name** | Header, footer, browser tab, emails |
| **Tagline** | The line under your name on the home page |
| **WhatsApp number** | **Where customers' lists are sent.** Digits with country code: `919876543210` — no `+`, no spaces |
| **Phone number** | Shown on the contact page, tap to dial |
| **Notification emails** | Who gets emailed each enquiry. Separate several with commas |
| **Address** | Contact page and footer |
| **Opening hours** | Contact page |
| **Minimum order** | Below this, customers see how much more to add. `0` means no minimum |
| **Announcement banner** | The red strip across the top of every page |
| **Show the announcement** | Turns that strip on and off |
| **Instagram / Facebook / Maps** | Links in the footer. Leave blank to hide |

The announcement banner is the most useful one during the season. Turn it on for
*"Diwali orders close 5 November"* and off again afterwards.

**Get the WhatsApp number right.** If it is wrong, customers' lists go nowhere.
Test it yourself: place an enquiry on the live site and check it arrives.

---

## Diwali week

What actually matters when it gets busy:

**Every morning**

- Filter enquiries by **New** and work down the list
- Move each to **Contacted** as you call, so nobody is rung twice

**Through the day**

- Turn **In stock** off the moment something runs out. It stops the calls you
  cannot fulfil
- Keep the announcement banner current — a cut-off date saves a lot of
  explaining

**Before the rush**

- Check every price against your printed list
- Make sure every cracker has a photo
- Place a test enquiry yourself, end to end
- Set the minimum order if you use one

**Things that will not bite you**

- The site handles many people at once
- Nothing is lost if you close the browser mid-way
- A customer's list survives them closing the page and coming back

---

## Common questions

**Can a customer pay on the website?**
No, and that is deliberate. Selling firecrackers through an online checkout is
not permitted in India. Customers send you a list; you confirm and take payment
offline. The footer explains this so nobody is confused.

**Can I have a second admin account?**
Yes — whoever set up the site runs `npm run create:admin` again with a different
email. Everyone has the same access.

**I edited a price but the site shows the old one.**
Refresh the page. If it persists past a minute, something is wrong — tell
whoever maintains the site.

**Can I change the categories the site came with?**
All of them. Rename, reorder, hide or delete. They are a starting point.

**A customer says the WhatsApp button did nothing.**
On a computer it needs WhatsApp Web signed in; on a phone it needs the app
installed. Either way, the enquiry is already saved and in your list — ring them.

**What happens with a very large order?**
The WhatsApp message shows as many items as fit and then says how many more
there are, with the reference number. The full list is always in the admin panel
and in your email.

**Can I export enquiries to a spreadsheet?**
Not from the panel. Whoever maintains the site can pull them from the database.

**Do I have to fill in Tamil for everything?**
For names, yes — a half-translated catalogue is worse than an English-only one.
For optional fields like the description, either fill both or leave both blank.
