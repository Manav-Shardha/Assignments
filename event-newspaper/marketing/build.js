/* Renders Etsy listing images and Pinterest pins from the real newspaper templates.
   Usage: node marketing/build.js    (needs Playwright: npm i -D playwright && npx playwright install chromium)
   Output: marketing/out/etsy/*.jpg (2700x2026) and marketing/out/pinterest/*.jpg (1000x1500). */
"use strict";
const path = require("path");
const fs = require("fs");
const os = require("os");
const { chromium } = require("playwright");
const art = require("./art");

const ROOT = path.join(__dirname, "..");
const PUB = path.join(ROOT, "public");
const OUT = path.join(__dirname, "out");
const fileUrl = (p) => "file://" + p;
const FONTS = "https://fonts.googleapis.com/css2?family=Bungee&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,600;1,700&family=DM+Serif+Display&family=Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,900;1,9..144,900&family=Great+Vibes&family=Inter:wght@400;500;600;700;800&family=Josefin+Sans:wght@300;400;600&family=Limelight&family=Lora:ital@0;1&family=Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=Pacifico&family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Poiret+One&family=Rubik:wght@400;600;800&family=UnifrakturMaguntia&family=Anton&family=Archivo:wght@400;600;800&family=Baloo+2:wght@400;600;800&family=Cinzel:wght@500;700;900&family=Fredoka:wght@500;700&family=Italiana&family=Marcellus&family=Poppins:wght@400;500;700&family=Rozha+One&family=Special+Elite&family=Amatic+SC:wght@700&family=EB+Garamond:ital@0;1&display=swap";

const WEDDING = {
  type: "wedding", tone: "classic", names: "Priya Sharma & James Carter", date: "2026-10-17", guests: "180",
  venue: "Rosewood Gardens", city: "Austin, Texas", weather: "Sunny, 72\u00b0F with a light breeze",
  highlights: "James teared up before Priya was even halfway down the aisle\nthe flower girl stole the show by throwing petals directly at the officiant\nGrandma Kamala won the dance-off against three groomsmen\nthe best man's toast included a surprise PowerPoint presentation",
  timeline: "4:00 PM - Ceremony begins\n4:40 PM - Pronounced husband and wife\n6:30 PM - First dance\n8:15 PM - Cake cutting\n10:30 PM - Sparkler send-off",
  quotes: "I knew it on our very first date - Priya\nShe laughed at my jokes. That was it for me - James",
  menu: "Butter chicken and garlic naan\nTexas brisket sliders\nThree-tier lemon raspberry cake",
  wishes: "Wishing you a lifetime of laughter - The Patels\nWelcome to the family, Priya! - Uncle Rob",
  caption: "The newlyweds under the floral arch at sunset"
};
const WEDDING_GUESTS = [
  { name: "Aunt Meera", caption: "Dance floor chaos", photos: [art.toData(art.dance())], highlight: "Uncle Raj attempted the worm on the dance floor", wish: "So proud of you both!" },
  { name: "Sam", caption: "That cake!", photos: [art.toData(art.cake())], quote: "Best. Wedding. Ever.", quoteBy: "The DJ", wish: "Told you she was the one!" },
  { name: "Lena", caption: "Cheers to the couple", photos: [art.toData(art.toast())] },
  { name: "Marcus", caption: "Sparkler send-off", photos: [art.toData(art.sparklers())] }
];
const OCCASIONS = {
  birthday: { details: { type: "birthday", tone: "playful", names: "Maya Lopez", date: "2026-06-13", guests: "60", venue: "The Rooftop", city: "Denver", highlights: "Maya blew out all 30 candles in one breath\nthe karaoke machine never recovered", quotes: "Thirty is the new twenty - Maya", wishes: "Happy birthday, legend! - The Book Club", caption: "Thirty and thriving" }, photo: art.balloons(), guests: [{ name: "Jo", photos: [art.toData(art.cake())] }] },
  retirement: { details: { type: "retirement", tone: "playful", names: "Linda Park", date: "2026-05-29", guests: "85", venue: "Harbor Hall", city: "Seattle", highlights: "Linda's farewell speech got a standing ovation\nthe office plant was formally handed over", quotes: "I'll miss the people, not the meetings - Linda", wishes: "Enjoy every Monday off! - Accounts Team", caption: "Thirty-two years, one great send-off" }, photo: art.toast(), guests: [] },
  anniversary: { details: { type: "anniversary", tone: "classic", names: "Rose & Henry", date: "2026-09-05", guests: "70", venue: "The Grand Ballroom", city: "Chicago", highlights: "Henry recreated their first dance from 1976\nthe grandchildren performed a surprise skit", quotes: "Fifty years and she still laughs at my jokes - Henry", caption: "Fifty golden years" }, photo: art.dance(), guests: [] },
  graduation: { details: { type: "graduation", tone: "playful", names: "Jordan Lee", date: "2026-06-01", guests: "40", venue: "Sunset Park", city: "San Diego", highlights: "Jordan's cap flew higher than anyone else's\nthe whole family wore matching shirts", quotes: "Hire me - Jordan", caption: "Class of 2026" }, photo: art.balloons(), guests: [] }
};
const THEME_TAG = {
  classic: "Timeless black & white broadsheet", garden: "Blush, sage & gold florals", deco: "Midnight & champagne gold glamour",
  fiesta: "Bright, bold & full of confetti", tropical: "Sunset coral & lagoon teal", modern: "Clean, bold magazine style"
};

const shell = (w, h, body, css = "") => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${FONTS}"><link rel="stylesheet" href="${fileUrl(path.join(PUB, "css/style.css"))}">
<style>
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:none}
  body{font-family:Inter,sans-serif;color:#221f2b}
  .stage{position:relative;width:${w}px;height:${h}px;overflow:hidden}
  .paper-wrap{position:absolute;transform-origin:top left}
  .paper-wrap .newspaper{width:1000px;max-width:none;margin:0}
  .kicker{text-transform:uppercase;letter-spacing:.16em;font-weight:700;font-size:15px}
  .title{font-family:"Playfair Display",serif;font-weight:900;line-height:1.02;letter-spacing:-.01em;margin:0}
  .pill{display:inline-block;padding:10px 18px;border-radius:99px;font-weight:700}
  ${css}
</style></head><body>${body}
<script src="${fileUrl(path.join(PUB, "js/generator.js"))}"></script>
<script>
  document.querySelectorAll("[data-paper]").forEach((el) => {
    const cfg = JSON.parse(el.dataset.paper);
    const out = Gazette.build(cfg.details, { seed: cfg.seed || 7, photo: cfg.photo, guests: cfg.guests });
    el.className = "newspaper " + out.themeClass; el.innerHTML = out.html;
  });
</script></body></html>`;

// A paper scaled to `width` px, placed at (x, y), optionally rotated.
const paper = (cfg, { x, y, width, rotate = 0, shadow = true }) =>
  `<div class="paper-wrap" style="left:${x}px;top:${y}px;transform:rotate(${rotate}deg) scale(${width / 1000});${shadow ? "filter:drop-shadow(0 30px 40px rgba(0,0,0,.25))" : ""}"><article data-paper='${JSON.stringify(cfg).replace(/'/g, "&#39;")}'></article></div>`;

// Same, but cropped to a fixed height (the top of the front page), for tight layouts.
const croppedPaper = (cfg, { x, y, width, height, rotate = 0 }) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;overflow:hidden;transform:rotate(${rotate}deg);border-radius:6px;box-shadow:0 30px 50px rgba(0,0,0,.22)">${paper(cfg, { x: 0, y: 0, width, shadow: false })}</div>`;

const wed = (theme, extra = {}) => Object.assign({ details: Object.assign({}, WEDDING, { theme }), photo: art.toData(art.ceremony()), guests: WEDDING_GUESTS, seed: 11 }, extra);
const occ = (k, theme) => ({ details: Object.assign({}, OCCASIONS[k].details, { theme }), photo: art.toData(OCCASIONS[k].photo), guests: OCCASIONS[k].guests, seed: 5 });

async function main() {
  fs.mkdirSync(path.join(OUT, "etsy"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "pinterest"), { recursive: true });

  // Start the real server to capture the guest page and a QR code.
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "gazette-mk-"));
  const app = require(path.join(ROOT, "server.js"));
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const ev = await fetch(`${base}/api/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ details: { names: "Priya & James", theme: "garden", type: "wedding" } }) }).then((r) => r.json());
  const qrSvg = await fetch(`${base}/api/events/${ev.id}/qr.svg`).then((r) => r.text());
  const qrData = "data:image/svg+xml;base64," + Buffer.from(qrSvg).toString("base64");

  const browser = await chromium.launch();
  const phonePage = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await phonePage.goto(`${base}/e/${ev.id}`); await phonePage.waitForTimeout(800);
  await phonePage.fill("input[name=name]", "Aunt Meera");
  await phonePage.fill("textarea[name=highlight]", "Uncle Raj attempted the worm on the dance floor");
  const phonePng = "data:image/png;base64," + (await phonePage.screenshot()).toString("base64");
  await phonePage.close();

  async function shot(file, w, h, html, scale) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    // Load from a real file so the page can read the local stylesheet and scripts.
    const tmp = path.join(OUT, ".page.html");
    fs.writeFileSync(tmp, html);
    await page.goto(fileUrl(tmp), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 90 });
    await page.close();
    console.log("wrote", file);
  }

  const phone = (x, y, w) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;padding:${w * 0.04}px;background:#111;border-radius:${w * 0.14}px;box-shadow:0 30px 60px rgba(0,0,0,.3)"><img src="${phonePng}" style="width:100%;display:block;border-radius:${w * 0.1}px"></div>`;
  const tableCard = (x, y, w, rot = -4) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;transform:rotate(${rot}deg);background:#fff7f5;border:2px solid #d9b6a3;border-radius:14px;padding:${w * 0.08}px;text-align:center;box-shadow:0 24px 40px rgba(0,0,0,.18)">
      <div style="font-family:'Great Vibes',cursive;font-size:${w * 0.16}px;color:#c2577a;line-height:1">Priya & James</div>
      <div style="font-family:'Cormorant Garamond',serif;font-size:${w * 0.07}px;color:#7f9a6e;font-weight:700;margin:6px 0 10px">Scan to add your photos to our wedding newspaper</div>
      <img src="${qrData}" style="width:70%;background:#fff;padding:8px;border-radius:8px"></div>`;

  /* ---------------- Etsy: 1350x1013 CSS @2x = 2700x2026 ---------------- */
  const EW = 1350, EH = 1013, ES = 2;

  await shot("etsy/01-hero.jpg", EW, EH, shell(EW, EH, `<div class="stage" style="background:linear-gradient(135deg,#ffe3ec,#f3f0ff 55%,#e3f4f2)">
    ${paper(wed("deco"), { x: 40, y: 330, width: 430, rotate: -7 })}
    ${paper(wed("fiesta"), { x: 860, y: 320, width: 430, rotate: 7 })}
    ${paper(wed("garden"), { x: 430, y: 270, width: 490 })}
    <div style="position:absolute;left:0;right:0;top:48px;text-align:center">
      <div class="kicker" style="color:#c2577a">Personalised keepsake · 12 designs</div>
      <h1 class="title" style="font-size:78px;margin-top:10px">Your Wedding, on the Front Page</h1>
      <div style="margin-top:18px"><span class="pill" style="background:#221f2b;color:#fff;font-size:22px">📸 Guests add their photos with a QR code</span></div>
    </div></div>`), ES);

  await shot("etsy/02-how-it-works.jpg", EW, EH, shell(EW, EH, `<div class="stage" style="background:#fff7f5">
    <h1 class="title" style="position:absolute;top:44px;width:100%;text-align:center;font-size:62px">How it works</h1>
    ${tableCard(70, 230, 330)}
    ${phone(525, 190, 300)}
    ${croppedPaper(wed("garden"), { x: 935, y: 200, width: 370, height: 600, rotate: 3 })}
    ${[["1", "Guests scan the QR code", 90], ["2", "They upload photos & memories", 500], ["3", "It all lands in your newspaper", 920]].map(([n, t, x]) =>
      `<div style="position:absolute;left:${x}px;top:860px;width:360px;text-align:center"><span class="pill" style="background:#c2577a;color:#fff;font-size:24px;padding:6px 18px">${n}</span><div style="font-size:27px;font-weight:700;margin-top:10px">${t}</div></div>`).join("")}
    </div>`), ES);

  const themes = [["classic", "#efe6d2"], ["garden", "#fbe4e8"], ["deco", "#0b0d12"], ["fiesta", "#ffe8a3"], ["tropical", "#ffd9c7"], ["modern", "#dfe6f7"]];
  const names = { classic: "Classic Broadsheet", garden: "Garden Romance", deco: "Art Deco Gala", fiesta: "Fiesta Pop", tropical: "Tropical Sunset", modern: "Modern Magazine",
    boho: "Boho Terracotta", winter: "Winter Wonderland", marigold: "Marigold Festive", rustic: "Rustic Kraft", tabloid: "Tabloid Scoop", rainbow: "Rainbow Party" };
  for (const [i, [t, bg]] of themes.entries()) {
    const dark = t === "deco";
    await shot(`etsy/${String(i + 3).padStart(2, "0")}-theme-${t}.jpg`, EW, EH, shell(EW, EH, `<div class="stage" style="background:${bg}">
      ${paper(wed(t), { x: 600, y: 60, width: 700, rotate: 2 })}
      <div style="position:absolute;left:70px;top:300px;width:470px;color:${dark ? "#efe8d8" : "#221f2b"}">
        <div class="kicker" style="color:${dark ? "#d8b25a" : "#c2577a"}">Design ${i + 1} of 12</div>
        <h2 class="title" style="font-size:66px;margin:12px 0">${names[t]}</h2>
        <p style="font-size:26px;line-height:1.4;margin:0">${THEME_TAG[t]}</p>
        <p style="font-size:21px;line-height:1.5;margin-top:26px;opacity:.85">Your names, story, timeline, menu, quotes and guests' photos, written up as a real front page.</p>
      </div></div>`), ES);
  }

  await shot("etsy/09-whats-included.jpg", EW, EH, shell(EW, EH, `<div class="stage" style="background:linear-gradient(135deg,#221f2b,#3c2a5e)">
    ${paper(wed("modern"), { x: 820, y: 90, width: 470, rotate: 4 })}
    <div style="position:absolute;left:80px;top:90px;width:690px;color:#fff">
      <h2 class="title" style="font-size:62px">What you get</h2>
      <ul style="font-size:27px;line-height:1.55;padding-left:0;list-style:none;margin-top:26px">
        ${["Your own private host page", "A guest link + printable QR code", "Guest photo & memory uploads", "12 designs, 3 writing styles, switch any time", "Headlines and stories written for you", "Print at home or save as a PDF"].map((t) => `<li style="margin:8px 0"><span style="color:#ffc93c">✦</span> ${t}</li>`).join("")}
      </ul>
      <p style="font-size:21px;opacity:.8">Links sent via Etsy Messages within 24 hours of your order.</p>
    </div></div>`), ES);

  await shot("etsy/10-every-occasion.jpg", EW, EH, shell(EW, EH, `<div class="stage" style="background:#fff8e7">
    <h1 class="title" style="position:absolute;top:40px;width:100%;text-align:center;font-size:60px">Not just weddings</h1>
    ${paper(occ("birthday", "fiesta"), { x: 60, y: 170, width: 290, rotate: -4 })}
    ${paper(occ("retirement", "modern"), { x: 375, y: 190, width: 290, rotate: 2 })}
    ${paper(occ("anniversary", "deco"), { x: 690, y: 170, width: 290, rotate: -2 })}
    ${paper(occ("graduation", "tropical"), { x: 1000, y: 190, width: 290, rotate: 4 })}
    <div style="position:absolute;bottom:46px;width:100%;text-align:center;font-size:30px;font-weight:700">Birthdays · Anniversaries · Retirements · Graduations · Baby showers</div>
    </div>`), ES);

  const all12 = Object.keys(names);
  await shot("etsy/11-all-designs.jpg", EW, EH, shell(EW, EH, `<div class="stage" style="background:linear-gradient(135deg,#fff7f5,#f3f0ff)">
    <h1 class="title" style="position:absolute;top:30px;width:100%;text-align:center;font-size:54px">12 designs to choose from</h1>
    ${all12.map((t, i) => {
      const x = 40 + (i % 6) * 215, y = 130 + Math.floor(i / 6) * 435;
      return croppedPaper(wed(t, t === "tabloid" ? { details: Object.assign({}, WEDDING, { theme: t, tone: "tabloid" }) } : {}), { x, y, width: 195, height: 360 }) +
        `<div style="position:absolute;left:${x}px;top:${y + 368}px;width:195px;text-align:center;font-weight:700;font-size:18px">${names[t]}</div>`;
    }).join("")}
    </div>`), ES);

  /* ---------------- Pinterest: 1000x1500 ---------------- */
  const PW = 1000, PH = 1500;
  const pinThemes = [["garden", "#fbe4e8", "#c2577a"], ["deco", "#0b0d12", "#d8b25a"], ["fiesta", "#ffe8a3", "#e6337a"], ["tropical", "#ffd9c7", "#0f8b8d"], ["modern", "#dfe6f7", "#ff5a4e"], ["classic", "#efe6d2", "#8a2b1f"]];
  for (const [i, [t, bg, accent]] of pinThemes.entries()) {
    const dark = t === "deco";
    await shot(`pinterest/0${i + 1}-${t}.jpg`, PW, PH, shell(PW, PH, `<div class="stage" style="background:${bg}">
      <div style="position:absolute;top:56px;width:100%;text-align:center;color:${dark ? "#efe8d8" : "#221f2b"}">
        <div class="kicker" style="color:${accent}">${names[t]} wedding newspaper</div>
        <h1 class="title" style="font-size:76px;margin:14px 60px 0">Turn your wedding into a newspaper</h1>
      </div>
      ${paper(wed(t), { x: 110, y: 380, width: 780 })}
      <div style="position:absolute;left:0;right:0;bottom:0;height:170px;background:${dark ? "#d8b25a" : "#221f2b"};color:${dark ? "#12151c" : "#fff"};display:flex;align-items:center;justify-content:center;text-align:center;font-size:34px;font-weight:800;padding:0 40px">
        📸 Guests add photos with a QR code</div>
      </div>`), 1);
  }
  await shot("pinterest/07-how-it-works.jpg", PW, PH, shell(PW, PH, `<div class="stage" style="background:linear-gradient(180deg,#fff7f5,#f3f0ff)">
    <h1 class="title" style="position:absolute;top:50px;width:100%;text-align:center;font-size:70px">The wedding guest book,<br>reinvented</h1>
    ${tableCard(70, 330, 360, -5)}
    ${phone(560, 300, 340)}
    ${paper(wed("garden"), { x: 170, y: 1010, width: 660, shadow: true })}
    <div style="position:absolute;top:900px;left:40px;right:40px;text-align:center;font-size:30px;font-weight:800;color:#c2577a">Scan → upload → printed in your keepsake paper</div>
    </div>`), 1);
  await shot("pinterest/08-birthday.jpg", PW, PH, shell(PW, PH, `<div class="stage" style="background:#fff3c4">
    <div style="position:absolute;top:56px;width:100%;text-align:center"><div class="kicker" style="color:#e6337a">Birthday party idea</div>
    <h1 class="title" style="font-size:76px;margin:14px 60px 0">Make the birthday front-page news</h1></div>
    ${paper(occ("birthday", "fiesta"), { x: 110, y: 400, width: 780 })}
    <div style="position:absolute;left:0;right:0;bottom:0;height:170px;background:#e6337a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800">🎉 Personalised party newspaper</div>
    </div>`), 1);

  /* ---------------- Etsy download: the PDF buyers get instantly ---------------- */
  const site = process.env.SITE_URL || "our website";
  const pdfPage = await browser.newPage();
  const pdfHtml = shell(794, 1123, `<div style="padding:60px 70px;font-size:17px;line-height:1.6;color:#221f2b">
    <div class="kicker" style="color:#c2577a">Event Gazette</div>
    <h1 class="title" style="font-size:46px;margin:10px 0 6px">Thank you for your order! 🎉</h1>
    <p style="font-size:19px;margin:0 0 26px;color:#6d6878">Your personalised newspaper is being set up.</p>
    <h2 style="font-size:20px;margin:24px 0 8px">What happens next</h2>
    <ol style="padding-left:22px;margin:0">
      <li><b>Within 24 hours</b> we'll send you two links through <b>Etsy Messages</b>:
        <ul><li><b>Your private host link:</b> where you fill in the details, pick your design and print. Bookmark it and don't share it.</li>
        <li><b>Your guest link and QR code:</b> share it with guests, or print the QR code on table cards or a welcome sign.</li></ul></li>
      <li>Guests scan the code and add photos, favourite moments, quotes and messages from their phones. No app or sign-up needed.</li>
      <li>Everything appears in your newspaper automatically. You choose what's included.</li>
      <li>When you're happy, press <b>Print / Save PDF</b>. Print at home, at a print shop, or keep it digital.</li>
    </ol>
    <h2 style="font-size:20px;margin:28px 0 8px">Tips</h2>
    <ul style="padding-left:22px;margin:0">
      <li>Put the QR code on every table and mention it in a speech; that's when most photos arrive.</li>
      <li>Try all 12 designs and the 3 writing styles. You can switch any time, even after the event.</li>
      <li>The paper looks best printed in colour on A3 or tabloid (11×17 in) paper.</li>
    </ul>
    <p style="margin-top:34px;padding:16px 18px;background:#fff0f6;border-radius:12px">Questions? Message us on Etsy any time. Website: ${site}</p>
  </div>`);
  fs.writeFileSync(path.join(OUT, ".page.html"), pdfHtml);
  await pdfPage.goto(fileUrl(path.join(OUT, ".page.html")), { waitUntil: "networkidle" });
  await pdfPage.evaluate(() => document.fonts.ready);
  await pdfPage.pdf({ path: path.join(OUT, "etsy", "thank-you.pdf"), format: "A4", printBackground: true });
  console.log("wrote etsy/thank-you.pdf");

  await browser.close();
  server.close();
  fs.rmSync(path.join(OUT, ".page.html"), { force: true });
  fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
}

main().catch((e) => { console.error(e); process.exit(1); });
