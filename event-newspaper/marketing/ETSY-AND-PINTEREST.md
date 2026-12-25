# Etsy and Pinterest launch kit

Everything to paste in or upload. The images are in `marketing/out/` (rebuild them with `node marketing/build.js`).

> **Do this first:** put the site online with its own web address. Etsy buyers get links to it, and every pin
> links to it. Then run the server in selling mode (`OWNER_PASSWORD` and `SHOP_URL`, see the README) and rebuild
> the images with `SITE_URL=https://your-address node marketing/build.js`, so the thank-you PDF shows your address.

---

## Part 1: Etsy

### How an order works
1. A customer buys the listing and types the names and event date in the personalisation box.
2. Etsy instantly gives them `thank-you.pdf`, which explains what happens next.
3. You open `https://your-address/owner`, enter your owner password, the order number, names, event type and design,
   and press **Create event**.
4. Copy the ready-made message it shows you into Etsy Messages. It has their private host link and guest link.
   The host link is only shown once, so send it straight away.

That's about 2 minutes per order. Anyone can still design and print a paper on your site for free; buying unlocks guest photo collection.

### Listing setup
| Field | What to enter |
|---|---|
| Type | Digital files |
| Category | Paper & Party Supplies → Paper → Stationery → Design & Templates (or the closest wedding stationery category Etsy suggests) |
| Who made it / what is it | I did / A finished product |
| Price | **$29** to start (guest photo apps charge $29–99; see GO-TO-MARKET.md) |
| Variations | **Design**: all 12 design names (same price). This is a starting choice; customers can switch later. |
| Personalisation | On, required: "Names of the guest(s) of honour, event type and date (e.g. Priya & James, wedding, 17 Oct 2026)" |
| Digital file | `marketing/out/etsy/thank-you.pdf` |
| Photos | `marketing/out/etsy/01-hero.jpg` first, then 02 to 11 in order (11 shows all 12 designs) |

### Title (Etsy allows up to 140 characters)
```
Wedding Newspaper with Guest Photo QR Code, Personalised Keepsake, Digital Wedding Guest Book, Printable Wedding Program
```

### Tags (Etsy allows 13 tags, each up to 20 characters)
```
wedding newspaper
guest book qr code
wedding keepsake
newspaper program
wedding photo qr
personalized gift
digital guest book
wedding gazette
reception activity
printable newspaper
custom newspaper
anniversary gift
bridal shower idea
```

### Description
```
YOUR WEDDING, ON THE FRONT PAGE 📰

Turn your big day into a keepsake newspaper, with photos and memories added by your guests.

HOW IT WORKS
1. After you order, you'll receive your private host link and a guest link with a QR code (sent via Etsy Messages within 24 hours).
2. Put the QR code on your tables or welcome sign. Guests scan it with their phone camera. No app or sign-up needed.
3. Guests upload photos, their favourite moments, funny quotes and messages.
4. It all appears in your newspaper automatically, with headlines and stories written for you. You choose what's included.
5. Print at home or at a print shop, or save it as a PDF.

WHAT YOU GET
✦ Your own private host page
✦ A guest link + printable QR code
✦ Guest photo and memory uploads (up to 500 contributions)
✦ 12 designs: Classic Broadsheet, Garden Romance, Art Deco Gala, Fiesta Pop, Tropical Sunset, Modern Magazine, Boho Terracotta, Winter Wonderland, Marigold Festive, Rustic Kraft, Tabloid Scoop, Rainbow Party
✦ 3 writing styles: Classic, Playful or Tabloid Drama
✦ Switch designs any time, even after the event
✦ Print-ready: looks best in colour on A3 or tabloid (11x17 in) paper

PERFECT FOR
Weddings, receptions, anniversaries, birthdays, retirements, graduations and baby showers.

PLEASE NOTE
• This is a digital product. Nothing physical will be shipped.
• Headlines and articles are generated automatically from the details you and your guests enter. You can rewrite them with one click or edit the details.
• Photos in the listing are illustrations. Your paper will show your own photos.
• Guest photos are stored securely and deleted after 6 months. Download your PDF to keep it forever.

Questions? Send us a message. We're happy to help!
```
The 6 months matches the hosting setting `RETENTION_DAYS=180`. If you change one, change the other, and say the same in your privacy policy.

### Etsy checklist
- Etsy charges $0.20 per listing plus a 6.5% transaction fee and about 3% + $0.25 for payment processing.
  Offsite Ads can add 12–15% on sales they bring in.
- Read Etsy's current rules on what counts as "made by you" and how to describe automatically generated content.
  The description above is upfront that the articles are auto-written, but check the policy wording yourself.
- After your first sales, add listings aimed at other searches using the same images:
  "Birthday Party Newspaper", "Retirement Party Keepsake", "50th Anniversary Newspaper".

---

## Part 2: Pinterest

### Setup
1. Create a free **Pinterest business account**.
2. **Claim your website** in settings, so pins show your logo and you get analytics. This needs your own web address.
3. Create these boards:
   - *Wedding Newspaper Ideas*
   - *Wedding Guest Book Alternatives*
   - *Wedding Reception Activities*
   - *Party Newspaper Ideas* (birthdays, retirements, anniversaries)

### The 8 pins
Each pin links to a page that shows that design straight away. Replace `https://your-address` with your web address.

| Image | Board | Title | Link |
|---|---|---|---|
| `01-garden.jpg` | Wedding Newspaper Ideas | Garden Wedding Newspaper with Guest Photo QR Code | `https://your-address/?example=1&theme=garden` |
| `02-deco.jpg` | Wedding Newspaper Ideas | Art Deco Wedding Newspaper: Black and Gold Keepsake | `https://your-address/?example=1&theme=deco` |
| `03-fiesta.jpg` | Wedding Reception Activities | Colourful Wedding Newspaper Guests Help Write | `https://your-address/?example=1&theme=fiesta` |
| `04-tropical.jpg` | Wedding Newspaper Ideas | Beach and Tropical Wedding Newspaper Keepsake | `https://your-address/?example=1&theme=tropical` |
| `05-modern.jpg` | Wedding Newspaper Ideas | Modern Wedding Newspaper Program | `https://your-address/?example=1&theme=modern` |
| `06-classic.jpg` | Wedding Guest Book Alternatives | Vintage Newspaper Wedding Keepsake | `https://your-address/?example=1&theme=classic` |
| `07-how-it-works.jpg` | Wedding Guest Book Alternatives | QR Code Wedding Guest Book That Becomes a Newspaper | `https://your-address/?example=1&theme=garden` |
| `08-birthday.jpg` | Party Newspaper Ideas | Birthday Party Newspaper: Fun Keepsake Idea | `https://your-address/?theme=fiesta` |

You can also link pins straight to the Etsy listing. Linking to your site lets people try it first; linking to Etsy
skips a step. Try both and compare clicks after a month.

### Description template (Pinterest allows up to 500 characters)
```
Turn your wedding into a keepsake newspaper! Guests scan a QR code at the reception and add their photos, favourite moments and messages, and it all lands in a personalised newspaper with headlines written for you. 12 designs, from garden romance to art deco glam. A fun wedding guest book alternative and reception activity. Print it or save it as a PDF. #weddingideas #weddingguestbook #weddingnewspaper #weddingkeepsake #receptionideas
```
Swap the design name for each pin. Add **alt text** describing the image, e.g.
"Pink and sage garden-themed wedding newspaper with a couple's photo, timeline and guest photos".

### Keep it going
- Pin consistently (a few new pins a week) rather than all at once. Re-pin the same images to different boards with new titles.
- Once you have real customer papers, with permission, they'll beat the illustrated mockups. Real photos sell.
- Check Pinterest Analytics monthly and make more pins in the styles that get saved and clicked most.
