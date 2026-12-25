"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "gazette-"));
const app = require("../server.js");
let server, base;
before(() => new Promise((r) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); }); }));
after(() => { server.close(); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); });

// 1x1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const j = (r) => r.json();

test("full host + guest flow", async () => {
  const created = await fetch(`${base}/api/events`, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ details: { names: "A & B", theme: "garden", leadPhoto: "https://evil/x.png", bogus: 1 } }) }).then(j);
  assert.ok(created.id && created.key);
  const H = { "X-Admin-Key": created.key };

  // Host view requires the key
  assert.strictEqual((await fetch(`${base}/api/events/${created.id}`)).status, 403);
  assert.strictEqual((await fetch(`${base}/api/events/${created.id}`, { headers: { "X-Admin-Key": "wrong" } })).status, 403);
  const ev = await fetch(`${base}/api/events/${created.id}`, { headers: H }).then(j);
  assert.strictEqual(ev.details.names, "A & B");
  assert.strictEqual(ev.details.leadPhoto, "", "external photo URLs are dropped");
  assert.ok(!("bogus" in ev.details));
  assert.ok(!("keyHash" in ev));

  // Public view shows only safe fields
  const pub = await fetch(`${base}/api/events/${created.id}/public`).then(j);
  assert.deepStrictEqual(Object.keys(pub).sort(), ["date", "id", "names", "paper", "theme", "type"]);

  // Guest contributes text + photo (non-image is silently dropped)
  const fd = new FormData();
  fd.append("name", "Aunt Meera"); fd.append("wish", "Congrats!"); fd.append("highlight", "Great dancing");
  fd.append("photos", new Blob([PNG], { type: "image/png" }), "a.png");
  fd.append("photos", new Blob(["<script>"], { type: "text/html" }), "x.html");
  const c = await fetch(`${base}/api/events/${created.id}/contributions`, { method: "POST", body: fd });
  assert.strictEqual(c.status, 201);

  const ev2 = await fetch(`${base}/api/events/${created.id}`, { headers: H }).then(j);
  assert.strictEqual(ev2.contributions.length, 1);
  const contrib = ev2.contributions[0];
  assert.strictEqual(contrib.photos.length, 1);
  assert.match(contrib.photos[0], new RegExp(`^/uploads/${created.id}/[\\w-]+\\.png$`));
  const img = await fetch(base + contrib.photos[0]);
  assert.strictEqual(img.status, 200);
  assert.strictEqual(img.headers.get("content-type"), "image/png");

  // Empty contribution rejected
  const empty = new FormData(); empty.append("name", "x");
  assert.strictEqual((await fetch(`${base}/api/events/${created.id}/contributions`, { method: "POST", body: empty })).status, 400);

  // Host sets a guest photo as lead, hides, then deletes the contribution
  const put = await fetch(`${base}/api/events/${created.id}`, { method: "PUT", headers: { ...H, "Content-Type": "application/json" },
    body: JSON.stringify({ details: { ...ev2.details, leadPhoto: contrib.photos[0] } }) });
  assert.strictEqual(put.status, 200);
  await fetch(`${base}/api/events/${created.id}/contributions/${contrib.id}`, { method: "PATCH", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ hidden: true }) });
  assert.strictEqual((await fetch(`${base}/api/events/${created.id}`, { headers: H }).then(j)).contributions[0].hidden, true);
  assert.strictEqual((await fetch(`${base}/api/events/${created.id}/contributions/${contrib.id}`, { method: "DELETE" })).status, 403);
  assert.strictEqual((await fetch(`${base}/api/events/${created.id}/contributions/${contrib.id}`, { method: "DELETE", headers: H })).status, 200);
  const ev3 = await fetch(`${base}/api/events/${created.id}`, { headers: H }).then(j);
  assert.strictEqual(ev3.contributions.length, 0);
  assert.strictEqual(ev3.details.leadPhoto, "", "lead photo cleared when its contribution is deleted");
  assert.strictEqual((await fetch(base + contrib.photos[0])).status, 404, "photo file removed");
});

test("host lead photo upload needs the key", async () => {
  const { id, key } = await fetch(`${base}/api/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).then(j);
  const fd = () => { const f = new FormData(); f.append("photo", new Blob([PNG], { type: "image/png" }), "l.png"); return f; };
  assert.strictEqual((await fetch(`${base}/api/events/${id}/lead`, { method: "POST", body: fd() })).status, 403);
  const r = await fetch(`${base}/api/events/${id}/lead`, { method: "POST", body: fd(), headers: { "X-Admin-Key": key } }).then(j);
  assert.match(r.url, new RegExp(`^/uploads/${id}/`));
  assert.strictEqual(fs.readdirSync(path.join(process.env.DATA_DIR, "uploads", id)).length, 1, "rejected upload left no file");
});

test("concurrent guest posts are all kept", async () => {
  const { id, key } = await fetch(`${base}/api/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).then(j);
  await Promise.all(Array.from({ length: 15 }, (_, i) => { const f = new FormData(); f.append("wish", "w" + i); return fetch(`${base}/api/events/${id}/contributions`, { method: "POST", body: f }); }));
  const ev = await fetch(`${base}/api/events/${id}`, { headers: { "X-Admin-Key": key } }).then(j);
  assert.strictEqual(ev.contributions.length, 15);
});

test("unknown event and guest page", async () => {
  assert.strictEqual((await fetch(`${base}/api/events/nope-nope/public`)).status, 404);
  const f = new FormData(); f.append("wish", "x");
  assert.strictEqual((await fetch(`${base}/api/events/doesnotexist/contributions`, { method: "POST", body: f })).status, 404);
  const g = await fetch(`${base}/e/anything`);
  assert.match(await g.text(), /Add to the Paper/);
});

test("qr code svg", async () => {
  const { id } = await fetch(`${base}/api/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).then(j);
  const r = await fetch(`${base}/api/events/${id}/qr.svg`);
  assert.strictEqual(r.headers.get("content-type"), "image/svg+xml; charset=utf-8");
  assert.match(await r.text(), /<svg/);
});

test("owner-only mode", async () => {
  const { spawn } = require("node:child_process");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gazette-owner-"));
  const child = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], { env: { ...process.env, PORT: "3987", DATA_DIR: dir, OWNER_PASSWORD: "s3cret", SHOP_URL: "https://etsy.com/x" } });
  try {
    await new Promise((r) => child.stdout.on("data", r));
    const b = "http://127.0.0.1:3987";
    assert.deepStrictEqual(await fetch(`${b}/api/config`).then(j), { ownerOnly: true, shopUrl: "https://etsy.com/x" });
    const post = (pw) => fetch(`${b}/api/events`, { method: "POST", headers: { "Content-Type": "application/json", ...(pw ? { "X-Owner-Password": pw } : {}) }, body: JSON.stringify({ order: "123", details: { names: "C & D" } }) });
    assert.strictEqual((await post()).status, 403);
    assert.strictEqual((await post("wrong")).status, 403);
    const ok = await post("s3cret"); assert.strictEqual(ok.status, 201);
    const { id } = await ok.json();
    assert.strictEqual((await fetch(`${b}/api/owner/events`)).status, 403);
    const list = await fetch(`${b}/api/owner/events`, { headers: { "X-Owner-Password": "s3cret" } }).then(j);
    assert.strictEqual(list.length, 1); assert.strictEqual(list[0].order, "123"); assert.strictEqual(list[0].id, id);
    // Guests can still contribute without any password
    const f = new FormData(); f.append("wish", "yay");
    assert.strictEqual((await fetch(`${b}/api/events/${id}/contributions`, { method: "POST", body: f })).status, 201);
  } finally { child.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
});

test("health check, security headers and retention clean-up", async () => {
  const h = await fetch(`${base}/healthz`);
  assert.strictEqual(h.status, 200);
  assert.strictEqual(h.headers.get("referrer-policy"), "same-origin");
  assert.strictEqual(h.headers.get("x-content-type-options"), "nosniff");

  const { spawn } = require("node:child_process");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gazette-ret-"));
  // Seed an old event + photo on disk, then start a server with RETENTION_DAYS and confirm it is removed.
  fs.mkdirSync(path.join(dir, "events"), { recursive: true });
  fs.mkdirSync(path.join(dir, "uploads", "oldevent1"), { recursive: true });
  fs.writeFileSync(path.join(dir, "uploads", "oldevent1", "a.png"), PNG);
  const old = { id: "oldevent1", keyHash: "x".repeat(64), createdAt: new Date(Date.now() - 100 * 86400000).toISOString(), details: {}, contributions: [] };
  const fresh = { ...old, id: "newevent1", createdAt: new Date().toISOString() };
  fs.writeFileSync(path.join(dir, "events", "oldevent1.json"), JSON.stringify(old));
  fs.writeFileSync(path.join(dir, "events", "newevent1.json"), JSON.stringify(fresh));
  const child = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], { env: { ...process.env, PORT: "3988", DATA_DIR: dir, RETENTION_DAYS: "90" } });
  try {
    await new Promise((r) => child.stdout.on("data", (d) => { if (/Removed/.test(String(d))) r(); }));
    assert.ok(!fs.existsSync(path.join(dir, "events", "oldevent1.json")));
    assert.ok(!fs.existsSync(path.join(dir, "uploads", "oldevent1")));
    assert.ok(fs.existsSync(path.join(dir, "events", "newevent1.json")));
  } finally { child.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
});
