# Event Gazette

Turn a wedding, birthday, anniversary, graduation, baby shower, retirement or any celebration
into a keepsake newspaper front page. Guests can scan a QR code and add their own photos,
favourite moments, quotes and messages from their phones, and those appear in the paper.

## Features
- **Twelve themes:** Classic Broadsheet, Garden Romance, Art Deco Gala, Fiesta Pop, Tropical Sunset, Modern Magazine, Boho Terracotta, Winter Wonderland, Marigold Festive, Rustic Kraft, Tabloid Scoop, Rainbow Party.
- **Three writing styles** (classic, playful, tabloid) and a **New headlines** button that rewrites the wording.
- **Guest collection:** the host gets a guest link and QR code. Guests upload up to 6 photos and write a moment, a quote and a message.
  The host can hide or delete any contribution and pick any guest photo as the front-page picture.
- Guest photos fill a "Snapshots from the Guests" section, and their words feed the story, "Overheard" and "Well-Wishes".
- **Print / Save PDF** prints only the newspaper, in colour.
- Works on phones; photos are shrunk in the browser before upload.

## Run it

Needs Node.js 18 or newer.

```bash
cd event-newspaper
npm install
npm start          # http://localhost:3000
npm test           # API tests
```

- Open `http://localhost:3000`, fill in the details or click **Load example**, and pick a theme.
- Click **📸 Collect guest photos**. You're taken to your private host page: **bookmark it**, because its address is the host key.
- Share the guest link or QR code. New contributions show up on the host page automatically, about every 15 seconds.

Without the server you can still open `public/index.html` directly in a browser to design and print a paper; only guest collection needs the server.

### Settings (environment variables)
| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `DATA_DIR` | `./data` | Where events (JSON) and uploaded photos are stored |
| `PUBLIC_URL` | detected | Public address used in QR codes, e.g. `https://gazette.example.com` |
| `TRUST_PROXY` | off | Set to `1` when running behind a hosting proxy (Render, Fly, Railway) so links use https |
| `OWNER_PASSWORD` | off | **Selling mode.** Only you can start guest collection, from `/owner` (the order desk). Visitors can still design and print for free |
| `SHOP_URL` | none | In selling mode, the "Get guest photo collection" button links here (e.g. your Etsy listing) |
| `RETENTION_DAYS` | off | Delete events and their photos this many days after they were created |

Shareable sample links: `/?example=1&theme=garden` opens the example in a given theme (useful for ads and Pinterest pins).

## Selling on Etsy
Set `OWNER_PASSWORD` and `SHOP_URL`. For each order, open `/owner`, create the customer's event, and paste the
message it gives you into Etsy Messages. The listing text, tags, pin titles and a step-by-step guide are in
`marketing/ETSY-AND-PINTEREST.md`. The listing images, pins and the buyer's thank-you PDF are in `marketing/out/`.
Rebuild them with `SITE_URL=https://your-address node marketing/build.js` (needs Playwright).

## Putting it online
See **[DEPLOY.md](DEPLOY.md)**. The repository includes a Render blueprint (`render.yaml` at the repository root), so
it's a few clicks plus about $8–9 a month. There's also a `Dockerfile` for other hosts. Whatever you use needs a
**persistent disk**; without one, uploads are lost on every restart.

## Before charging customers
This is a working product, not yet a business. Still missing:
- **Payments on your own site** (e.g. Stripe Checkout). Etsy handles payment for Etsy orders, using selling mode above.
- **Host accounts / email login**. Right now the host link *is* the password, and if it's lost it can't be recovered.
- **Photo storage that scales** (S3 or Cloudflare R2) once one disk isn't enough. Old events can already be deleted automatically (`RETENTION_DAYS`).
- **A privacy policy and terms**, since you'd be storing guests' photos.
- Stronger abuse protection. There's a basic per-IP upload limit and a cap of 500 contributions per event.

## Files
```
server.js              Express server: API, uploads, QR codes
public/index.html      Host page (designer + live dashboard)
public/guest.html      Guest upload page (/e/<event-id>)
public/css/style.css   App styles and the twelve newspaper themes
public/js/generator.js Writes the newspaper (templates, themes)
public/js/app.js       Host page logic
public/js/guest.js     Guest page logic
public/js/util.js      Shared helpers (image shrinking, API calls)
test/api.test.js       API tests (node --test)
public/owner.html      Order desk for setting up customers' events (selling mode)
marketing/             Etsy and Pinterest kit: images, thank-you PDF, listing text
GO-TO-MARKET.md        Where to sell and advertise it
```
