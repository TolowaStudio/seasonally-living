# Post a pre-owned tub (one page)

**Target: on the site within one business day of the shop finishing reconditioning.** Used tubs carry 80 to 90 points of margin, and an empty floor reads as a dead store, so speed matters more than polish. Price policy: **every price is posted** (TS-4996, TS-4998).

## 1. Photos (10 minutes, phone is fine)

Shoot in daylight, cover off, tub clean and full if possible. Landscape, no people, no customer's house numbers.

1. Whole tub, three-quarter angle from a corner (this is the card photo)
2. Straight down into the seats, lights on if it has them
3. The control panel, close
4. Cabinet side, showing condition honestly
5. The cover, on and closed
6. Any wear a buyer would notice (a scuff, a faded corner). Showing it builds trust.

Upload to Cloudinary under `seasonally-living/pre-owned/<year>-<brand>-<model>/` (e.g. `seasonally-living/pre-owned/2019-cal-spas-escape/1`). The public ID is what goes in Sanity.

## 2. Sanity (Studio: https://seasonally-living.sanity.studio/ > Pre-owned spa > Create)

Fill the **Listing (public)** tab. Everything here is on the website.

| Field | What to put |
| --- | --- |
| Title | `2019 Cal Spas Escape` (year, brand, model) |
| Slug | Click Generate |
| Stage | `3. Listed` when it's ready to sell (stages 1 and 2 are never shown) |
| Brand, Model, Year, Seats | From the tag or the old owner. Leave blank rather than guess |
| Size, Electrical | e.g. `84" x 84" x 36"`, `240V / 50A` |
| Features | Tick only what it really has; they drive the gallery filters |
| Highlights | 2 to 4 short bullets a buyer cares about |
| What our shop did | Plain words: what was tested, replaced, cleaned |
| Warranty terms | Exactly what we stand behind for this unit, or "Sold as is" |
| **Price** | Whole dollars, e.g. `4995`. Required to list: no price, no listing |
| Listed date | Today. Gives it the "Just arrived" badge |
| Photos | The Cloudinary public IDs from step 1, card photo first, each with a one-line description |

Then the **certified checklist**: tick only what was actually done on this unit. Ticked items show on the page.

**Do not fill** Acquisition cost or Reconditioning cost while the dataset is public: those fields can be read from the Sanity API even though the site never shows them. Keep them in Lightspeed until intake moves to a private dataset.

Publish. The page is live within about a minute at `/pre-owned/<slug>`. Then work the arrival-alert leads in Twenty (form type `PRE_OWNED_ALERT`) that asked for that size: a call or email from us is the alert.

## 3. When it sells

Set Stage to `5. Sold` and fill Sold date. It moves to "Recently found homes" (social proof) and leaves the floor. Set `4. Reserved` while a deposit is pending.

## 4. Check

- `/pre-owned` shows the card with price, seats and photo.
- The card opens, and the phone link works on a phone.
- Nothing on the page says "call for price".

## When the floor is empty

The page shows the arrival-alert signup and the sell/trade-in form side by side, plus the line in **Site settings > Pre-owned: how often trade-ins arrive**. Keep that line true (e.g. "two or three a month in spring and fall"). Both forms are saved in Twenty as `PRE_OWNED_ALERT` and `SELL_TRADE` leads.
