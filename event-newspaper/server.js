/* Event Gazette server: serves the site and stores events, guest contributions and photos.
   Storage is plain files under DATA_DIR (default ./data): one JSON file per event plus its uploads. */
"use strict";
const express = require("express");
const multer = require("multer");
const QRCode = require("qrcode");
const crypto = require("crypto");
const fs = require("fs");
const fsp = fs.promises;
const path = require("path");

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "data"));
const EVENTS_DIR = path.join(DATA_DIR, "events");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const MAX_CONTRIBUTIONS = 500;
// Selling mode: when OWNER_PASSWORD is set, only the shop owner can start guest collection
// (e.g. after an Etsy order). Everyone can still design and print a paper for free.
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || "";
const SHOP_URL = process.env.SHOP_URL || "";
fs.mkdirSync(EVENTS_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const app = express();
app.disable("x-powered-by");
// Behind a host like Render/Fly, trust its proxy so links use the public https address.
// Trust exactly one proxy hop (the host's load balancer) so req.ip can't be spoofed with X-Forwarded-For.
if (process.env.TRUST_PROXY) app.set("trust proxy", 1);
// Host pages carry the private key in their URL: never leak it to other sites via the Referer header.
app.use((req, res, next) => {
  res.set({ "Referrer-Policy": "same-origin", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN" });
  next();
});
app.get("/healthz", (req, res) => res.json({ ok: true }));
app.use(express.json({ limit: "200kb" }));

/* ---------- helpers ---------- */
const newId = (bytes) => crypto.randomBytes(bytes).toString("base64url");
const hashKey = (k) => crypto.createHash("sha256").update(String(k)).digest("hex");
const validId = (id) => typeof id === "string" && /^[\w-]{6,40}$/.test(id);
const eventFile = (id) => path.join(EVENTS_DIR, id + ".json");
const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

const DETAIL_FIELDS = {
  type: 30, tone: 30, theme: 30, paper: 120, names: 200, date: 20, guests: 10, venue: 160, city: 120, weather: 160,
  highlights: 4000, timeline: 3000, quotes: 3000, menu: 2000, wishes: 4000, caption: 240
};
function cleanDetails(input, id) {
  const out = {};
  const d = input && typeof input === "object" ? input : {};
  for (const [k, max] of Object.entries(DETAIL_FIELDS)) out[k] = str(d[k], max);
  out.seed = Number.isFinite(d.seed) ? Math.floor(d.seed) % 1e9 : 1;
  // The front-page photo may only point at this event's own uploads.
  out.leadPhoto = typeof d.leadPhoto === "string" && d.leadPhoto.startsWith(`/uploads/${id}/`) && /^[\w/.-]+$/.test(d.leadPhoto) ? d.leadPhoto : "";
  return out;
}

// Serialise writes per event so concurrent guest uploads don't clobber each other.
const locks = new Map();
function withLock(id, fn) {
  const prev = locks.get(id) || Promise.resolve();
  const next = prev.then(fn, fn);
  locks.set(id, next.catch(() => {}));
  return next;
}
async function readEvent(id) {
  if (!validId(id)) return null;
  try { return JSON.parse(await fsp.readFile(eventFile(id), "utf8")); } catch (_) { return null; }
}
async function writeEvent(ev) {
  const tmp = eventFile(ev.id) + "." + process.pid + ".tmp";
  await fsp.writeFile(tmp, JSON.stringify(ev));
  await fsp.rename(tmp, eventFile(ev.id));
}
function isAdmin(req, ev) {
  const k = req.get("X-Admin-Key") || "";
  const a = Buffer.from(hashKey(k)), b = Buffer.from(ev.keyHash);
  return k.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}
const hostView = (ev) => ({ id: ev.id, createdAt: ev.createdAt, details: ev.details, contributions: ev.contributions });

/* ---------- uploads ---------- */
const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(UPLOADS_DIR, req.params.id);
      fs.mkdir(dir, { recursive: true }, (err) => cb(err, dir));
    },
    filename: (req, file, cb) => cb(null, newId(12) + EXT[file.mimetype])
  }),
  limits: { fileSize: 12 * 1024 * 1024, files: 6, fields: 20 },
  fileFilter: (req, file, cb) => cb(null, Boolean(EXT[file.mimetype]))
});
// Make sure the event exists before multer writes anything to disk.
const requireEvent = async (req, res, next) => {
  const ev = await readEvent(req.params.id);
  if (!ev) return res.status(404).json({ error: "Event not found" });
  req.ev = ev;
  next();
};
const removeFiles = (files) => Promise.all((files || []).map((f) => fsp.unlink(f.path).catch(() => {})));
const urlFor = (id, file) => `/uploads/${id}/${path.basename(file.path)}`;
function removeUrls(id, urls) {
  return Promise.all((urls || []).map((u) => {
    const name = path.basename(String(u));
    if (!String(u).startsWith(`/uploads/${id}/`)) return null;
    return fsp.unlink(path.join(UPLOADS_DIR, id, name)).catch(() => {});
  }));
}

/* ---------- very small rate limit for guest posts (per IP, per event) ---------- */
const hits = new Map();
function rateLimit(req, res, next) {
  const key = req.ip + "|" + req.params.id;
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (list.length >= 30) return res.status(429).json({ error: "Too many uploads, please try again in a few minutes" });
  list.push(now); hits.set(key, list);
  next();
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some((t) => now - t < 600000)) hits.delete(k); }, 600000).unref();

/* ---------- API ---------- */
function isOwner(req) {
  if (!OWNER_PASSWORD) return true;
  const a = Buffer.from(hashKey(req.get("X-Owner-Password") || "")), b = Buffer.from(hashKey(OWNER_PASSWORD));
  return crypto.timingSafeEqual(a, b);
}

app.get("/api/config", (req, res) => res.json({ ownerOnly: Boolean(OWNER_PASSWORD), shopUrl: SHOP_URL }));

app.post("/api/events", async (req, res) => {
  if (!isOwner(req)) return res.status(403).json({ error: "Guest photo collection is available with a purchase", shopUrl: SHOP_URL });
  const id = newId(8), key = newId(18);
  const ev = { id, keyHash: hashKey(key), createdAt: new Date().toISOString(), details: cleanDetails(req.body && req.body.details, id), contributions: [],
    order: str(req.body && req.body.order, 80) };
  await writeEvent(ev);
  res.status(201).json({ id, key });
});

app.get("/api/events/:id", async (req, res) => {
  const ev = await readEvent(req.params.id);
  if (!ev) return res.status(404).json({ error: "Event not found" });
  if (!isAdmin(req, ev)) return res.status(403).json({ error: "Host key required" });
  res.json(hostView(ev));
});

app.put("/api/events/:id", (req, res) => withLock(req.params.id, async () => {
  const ev = await readEvent(req.params.id);
  if (!ev) return res.status(404).json({ error: "Event not found" });
  if (!isAdmin(req, ev)) return res.status(403).json({ error: "Host key required" });
  ev.details = cleanDetails(req.body && req.body.details, ev.id);
  await writeEvent(ev);
  res.json({ ok: true });
}));

// Shop owner: list events (no host keys; those are only shown once, when created).
app.get("/api/owner/events", async (req, res) => {
  if (!OWNER_PASSWORD || !isOwner(req)) return res.status(403).json({ error: "Owner password required" });
  const files = (await fsp.readdir(EVENTS_DIR)).filter((f) => f.endsWith(".json"));
  const list = [];
  for (const f of files) {
    const ev = await readEvent(f.slice(0, -5));
    if (ev) list.push({ id: ev.id, createdAt: ev.createdAt, names: ev.details.names, order: ev.order || "", contributions: ev.contributions.length });
  }
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(list);
});

// What guests see: just enough to personalise the upload page.
app.get("/api/events/:id/public", async (req, res) => {
  const ev = await readEvent(req.params.id);
  if (!ev) return res.status(404).json({ error: "Event not found" });
  const d = ev.details;
  res.json({ id: ev.id, names: d.names, paper: d.paper, type: d.type, theme: d.theme, date: d.date });
});

app.post("/api/events/:id/lead", requireEvent, (req, res, next) => {
  if (!isAdmin(req, req.ev)) return res.status(403).json({ error: "Host key required" });
  next();
}, upload.single("photo"), (req, res) => withLock(req.params.id, async () => {
  if (!req.file) return res.status(400).json({ error: "Please choose a JPEG, PNG, WebP or GIF image" });
  const ev = await readEvent(req.params.id);
  const old = ev.details.leadPhoto;
  ev.details.leadPhoto = urlFor(ev.id, req.file);
  await writeEvent(ev);
  // Delete the previous host photo unless a guest contributed it.
  if (old && !ev.contributions.some((c) => (c.photos || []).includes(old))) await removeUrls(ev.id, [old]);
  res.json({ url: ev.details.leadPhoto });
}));

app.post("/api/events/:id/contributions", rateLimit, requireEvent, upload.array("photos", 6), (req, res) => withLock(req.params.id, async () => {
  const b = req.body || {};
  const c = {
    id: newId(6), createdAt: new Date().toISOString(), hidden: false,
    name: str(b.name, 80).trim(), caption: str(b.caption, 140).trim(),
    highlight: str(b.highlight, 300).trim(), quote: str(b.quote, 200).trim(), quoteBy: str(b.quoteBy, 80).trim(), wish: str(b.wish, 300).trim(),
    photos: (req.files || []).map((f) => urlFor(req.params.id, f))
  };
  if (!c.photos.length && !c.highlight && !c.quote && !c.wish) {
    return res.status(400).json({ error: "Add a photo, a moment, a quote or a message" });
  }
  const ev = await readEvent(req.params.id);
  if (ev.contributions.length >= MAX_CONTRIBUTIONS) {
    await removeFiles(req.files);
    return res.status(409).json({ error: "This event has reached its limit of contributions" });
  }
  ev.contributions.push(c);
  await writeEvent(ev);
  res.status(201).json({ ok: true, id: c.id });
}).catch(async (err) => { await removeFiles(req.files); throw err; }));

app.patch("/api/events/:id/contributions/:cid", (req, res) => withLock(req.params.id, async () => {
  const ev = await readEvent(req.params.id);
  if (!ev) return res.status(404).json({ error: "Event not found" });
  if (!isAdmin(req, ev)) return res.status(403).json({ error: "Host key required" });
  const c = ev.contributions.find((x) => x.id === req.params.cid);
  if (!c) return res.status(404).json({ error: "Contribution not found" });
  c.hidden = Boolean(req.body && req.body.hidden);
  await writeEvent(ev);
  res.json({ ok: true });
}));

app.delete("/api/events/:id/contributions/:cid", (req, res) => withLock(req.params.id, async () => {
  const ev = await readEvent(req.params.id);
  if (!ev) return res.status(404).json({ error: "Event not found" });
  if (!isAdmin(req, ev)) return res.status(403).json({ error: "Host key required" });
  const c = ev.contributions.find((x) => x.id === req.params.cid);
  if (!c) return res.status(404).json({ error: "Contribution not found" });
  ev.contributions = ev.contributions.filter((x) => x !== c);
  if (c.photos.includes(ev.details.leadPhoto)) ev.details.leadPhoto = "";
  await writeEvent(ev);
  await removeUrls(ev.id, c.photos);
  res.json({ ok: true });
}));

// QR code (SVG) pointing at the guest page; PUBLIC_URL overrides the detected address.
app.get("/api/events/:id/qr.svg", async (req, res) => {
  const ev = await readEvent(req.params.id);
  if (!ev) return res.status(404).json({ error: "Event not found" });
  const origin = (process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  const svg = await QRCode.toString(`${origin}/e/${ev.id}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  res.type("image/svg+xml").set("Cache-Control", "public, max-age=86400").send(svg);
});

/* ---------- static ---------- */
app.use("/uploads", express.static(UPLOADS_DIR, { maxAge: "30d", immutable: true, index: false, dotfiles: "deny" }));
app.get("/e/:id", (req, res) => res.sendFile(path.join(__dirname, "public", "guest.html")));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "Each photo must be under 12 MB" : err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE" ? "Up to 6 photos at a time" : err.message;
    return res.status(400).json({ error: msg });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

/* ---------- optional clean-up: delete events (and their photos) after RETENTION_DAYS ---------- */
const RETENTION_DAYS = Number(process.env.RETENTION_DAYS) || 0;
async function purgeOldEvents(now = Date.now()) {
  if (!RETENTION_DAYS) return 0;
  const cutoff = now - RETENTION_DAYS * 86400000;
  let removed = 0;
  for (const f of await fsp.readdir(EVENTS_DIR)) {
    if (!f.endsWith(".json")) continue;
    const id = f.slice(0, -5);
    await withLock(id, async () => {
      const ev = await readEvent(id);
      if (!ev || Date.parse(ev.createdAt) > cutoff) return;
      await fsp.rm(path.join(UPLOADS_DIR, id), { recursive: true, force: true });
      await fsp.unlink(eventFile(id)).catch(() => {});
      removed++;
    });
  }
  if (removed) console.log(`Removed ${removed} event(s) older than ${RETENTION_DAYS} days`);
  return removed;
}
app.purgeOldEvents = purgeOldEvents;

if (require.main === module) {
  if (RETENTION_DAYS) {
    purgeOldEvents().catch(console.error);
    setInterval(() => purgeOldEvents().catch(console.error), 6 * 3600000).unref();
  }
  app.listen(PORT, () => console.log(`Event Gazette running at http://localhost:${PORT}`));
}
module.exports = app;
