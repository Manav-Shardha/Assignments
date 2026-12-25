/* Event Gazette — host page: form, theme picker, live preview, and (with the server) guest collection. */
(() => {
  "use strict";
  const { esc, downscale, toDataURL, api, store } = window.GazetteUtil;
  const { build, THEMES } = window.Gazette;

  const form = document.getElementById("form");
  const paper = document.getElementById("paper");
  const liveEl = document.getElementById("live");
  const LOCAL_KEY = "event-gazette-v2";

  const params = new URLSearchParams(location.search);
  const live = params.get("event") && params.get("key") ? { id: params.get("event"), key: params.get("key") } : null;

  let seed = Math.floor(Math.random() * 1e9);
  let photo = "";            // data URL (offline) or /uploads/... path (live)
  let contributions = [];    // live mode only

  /* ---------- theme picker ---------- */
  document.getElementById("themes").innerHTML = THEMES.map((t, i) => `
    <label class="theme-opt">
      <input type="radio" name="theme" value="${t.id}" ${i === 0 ? "checked" : ""}>
      <span class="theme-card"><span class="sw">${t.swatch.map((c) => `<i style="background:${c}"></i>`).join("")}</span>${esc(t.name)}</span>
    </label>`).join("");

  /* ---------- form state ---------- */
  const readForm = () => Object.fromEntries(new FormData(form).entries());
  function setForm(data) {
    for (const el of form.elements) {
      if (!el.name || el.type === "file" || !(el.name in data)) continue;
      if (el.type === "radio") el.checked = el.value === data[el.name];
      else el.value = data[el.name];
    }
  }
  const details = () => Object.assign(readForm(), { seed, leadPhoto: live ? photo : undefined });

  /* ---------- render ---------- */
  function render() {
    const d = readForm();
    const guests = contributions.filter((c) => !c.hidden);
    const has = ["names", "venue", "city", "date", "highlights"].some((k) => (d[k] || "").trim()) || photo || guests.length;
    const out = build(d, { seed, photo, guests });
    paper.className = "newspaper " + out.themeClass;
    paper.innerHTML = has ? out.html
      : `<div class="empty"><p class="big">Stop the Presses!</p><p>Fill in the details (or click <b>Load example</b>) and your front page appears here.</p></div>`;
    const t = THEMES.find((x) => "theme-" + x.id === out.themeClass);
    document.getElementById("theme-name").textContent = t ? `Theme: ${t.name}` : "";
  }

  /* ---------- saving ---------- */
  let saveTimer = null;
  function save() {
    if (!live) { store.set(LOCAL_KEY, Object.assign(readForm(), { seed })); return; }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { await api(`/api/events/${live.id}`, { method: "PUT", key: live.key, body: { details: details() } }); setStatus(""); }
      catch (e) { setStatus("Couldn't save: " + e.message); }
    }, 700);
  }
  const changed = () => { render(); save(); };

  /* ---------- events ---------- */
  form.addEventListener("input", (e) => { if (e.target.type !== "file") changed(); });
  form.addEventListener("change", (e) => { if (e.target.type === "radio") changed(); });

  document.getElementById("photo").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const small = await downscale(file);
    if (live) {
      const fd = new FormData();
      fd.append("photo", small);
      try { const r = await api(`/api/events/${live.id}/lead`, { method: "POST", key: live.key, form: fd }); photo = r.url; }
      catch (err) { alert("Upload failed: " + err.message); return; }
    } else {
      photo = await toDataURL(small);
    }
    changed();
  });
  document.getElementById("regen").addEventListener("click", () => { seed = Math.floor(Math.random() * 1e9); changed(); });
  document.getElementById("print").addEventListener("click", () => window.print());
  document.getElementById("clear").addEventListener("click", () => {
    if (!confirm("Clear all the details?")) return;
    const theme = readForm().theme;
    form.reset(); setForm({ theme }); photo = ""; document.getElementById("photo").value = ""; changed();
  });
  document.getElementById("example").addEventListener("click", () => {
    const theme = readForm().theme;
    form.reset(); setForm(Object.assign({}, EXAMPLE, { theme })); changed();
  });

  /* ---------- live mode: collect guest contributions ---------- */
  const goLive = document.getElementById("golive");
  if (live) { goLive.hidden = true; document.getElementById("golive-note").hidden = true; }
  // In selling mode the server only lets the shop owner start guest collection: point visitors to the shop.
  else api("/api/config").then((cfg) => {
    if (!cfg || !cfg.ownerOnly) return;
    const note = document.getElementById("golive-note");
    if (cfg.shopUrl && /^https:\/\//.test(cfg.shopUrl)) {
      const a = document.createElement("a");
      a.className = goLive.className; a.href = cfg.shopUrl; a.target = "_blank"; a.rel = "noopener";
      a.textContent = "📸 Get guest photo collection";
      goLive.replaceWith(a);
    } else goLive.hidden = true;
    note.textContent = "Designing and printing is free. Guest photo collection (link, QR code and live uploads) comes with a purchase.";
  }).catch(() => { /* opened without the server: offline designer */ });
  goLive.addEventListener("click", async () => {
    goLive.disabled = true;
    try {
      const body = { details: Object.assign(readForm(), { seed }) };
      const r = await api("/api/events", { method: "POST", body });
      // Carry an offline photo over to the live event.
      if (photo && photo.startsWith("data:")) {
        const blob = await (await fetch(photo)).blob();
        const fd = new FormData(); fd.append("photo", blob, "lead.jpg");
        await api(`/api/events/${r.id}/lead`, { method: "POST", key: r.key, form: fd }).catch(() => {});
      }
      const mine = store.get("event-gazette-hosted") || [];
      mine.unshift({ id: r.id, key: r.key, names: body.details.names || "", at: Date.now() });
      store.set("event-gazette-hosted", mine.slice(0, 20));
      location.href = `./?event=${encodeURIComponent(r.id)}&key=${encodeURIComponent(r.key)}`;
    } catch (e) {
      goLive.disabled = false;
      document.getElementById("golive-note").innerHTML =
        `<span class="warn" style="display:block">Guest collection needs the Event Gazette server running (see README: <code>npm start</code>). ${esc(e.message)}</span>`;
    }
  });

  let statusText = "";
  function setStatus(t) { statusText = t; const s = document.getElementById("live-status"); if (s) s.textContent = t; }

  function renderLive(ev) {
    const guestUrl = `${location.origin}/e/${ev.id}`;
    const hostUrl = location.href;
    liveEl.hidden = false;
    liveEl.innerHTML = `
      <div class="live">
        <h2 style="margin:0;font-size:15px">🎉 Your event is live</h2>
        <p>Share this link or QR code with guests. Anything they add shows up below, and in your paper.</p>
        <div class="link-row"><input readonly value="${esc(guestUrl)}" id="guest-url"><button class="btn small" id="copy-guest" type="button">Copy</button></div>
        <div class="qr"><a id="qrcode" href="/api/events/${esc(ev.id)}/qr.svg" download="guest-qr.svg" title="Download QR code"><img src="/api/events/${esc(ev.id)}/qr.svg" alt="QR code for the guest page" width="96" height="96"></a><div class="notice">Print the QR code on table cards or the welcome sign (click it to download). <a href="${esc(guestUrl)}" target="_blank" rel="noopener">Open guest page ↗</a></div></div>
        <p class="warn"><b>Bookmark this page.</b> Its address is your private host key. Anyone with it can edit the paper.
          <button class="btn ghost small" id="copy-host" type="button">Copy host link</button></p>
        <p class="notice" id="live-status">${esc(statusText)}</p>
      </div>
      <h2 style="display:flex;justify-content:space-between;align-items:center">Guest contributions <span class="notice" id="contrib-count"></span></h2>
      <div class="contribs" id="contribs"></div>`;
    const copy = (txt, btn) => navigator.clipboard.writeText(txt).then(() => { btn.textContent = "Copied!"; setTimeout(() => (btn.textContent = btn.id === "copy-host" ? "Copy host link" : "Copy"), 1500); });
    document.getElementById("copy-guest").onclick = (e) => copy(guestUrl, e.target);
    document.getElementById("copy-host").onclick = (e) => copy(hostUrl, e.target);
    renderContribs();
  }

  function renderContribs() {
    const box = document.getElementById("contribs");
    if (!box) return;
    document.getElementById("contrib-count").textContent = contributions.length ? `${contributions.length} so far` : "";
    if (!contributions.length) { box.innerHTML = `<p class="notice">Nothing yet. Share the link and contributions will appear here automatically.</p>`; return; }
    box.innerHTML = contributions.slice().reverse().map((c) => `
      <div class="contrib ${c.hidden ? "off" : ""}" data-id="${esc(c.id)}">
        <header><b>${esc(c.name || "A guest")}</b>
          <span class="tools">
            <label class="inc"><input type="checkbox" data-act="toggle" ${c.hidden ? "" : "checked"}> In paper</label>
            <button type="button" class="btn ghost small" data-act="delete" title="Delete">🗑</button>
          </span>
        </header>
        ${c.highlight ? `<p>⭐ ${esc(c.highlight)}</p>` : ""}
        ${c.quote ? `<p>💬 “${esc(c.quote)}”${c.quoteBy ? ` — ${esc(c.quoteBy)}` : ""}</p>` : ""}
        ${c.wish ? `<p>💌 ${esc(c.wish)}</p>` : ""}
        ${c.photos && c.photos.length ? `<div class="thumbs">${c.photos.map((p) => `<button type="button" data-act="lead" data-src="${esc(p)}" class="${p === photo ? "is-lead" : ""}" title="Use as front-page photo"><img src="${esc(p)}" alt=""></button>`).join("")}</div>` : ""}
      </div>`).join("");
  }

  liveEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn || !live) return;
    const id = btn.closest(".contrib") && btn.closest(".contrib").dataset.id;
    const act = btn.dataset.act;
    try {
      if (act === "toggle") {
        const c = contributions.find((x) => x.id === id);
        c.hidden = !btn.checked;
        await api(`/api/events/${live.id}/contributions/${id}`, { method: "PATCH", key: live.key, body: { hidden: c.hidden } });
      } else if (act === "delete") {
        if (!confirm("Delete this contribution and its photos?")) return;
        await api(`/api/events/${live.id}/contributions/${id}`, { method: "DELETE", key: live.key });
        contributions = contributions.filter((x) => x.id !== id);
      } else if (act === "lead") {
        photo = btn.dataset.src === photo ? "" : btn.dataset.src;
        save();
      }
      renderContribs(); render();
    } catch (err) { alert(err.message); }
  });

  async function refresh(first) {
    try {
      const ev = await api(`/api/events/${live.id}`, { key: live.key });
      const before = JSON.stringify(contributions);
      contributions = ev.contributions || [];
      if (first) {
        setForm(ev.details || {});
        if (ev.details && ev.details.seed) seed = ev.details.seed;
        photo = (ev.details && ev.details.leadPhoto) || "";
        renderLive(ev);
        render();
      } else if (JSON.stringify(contributions) !== before) {
        renderContribs(); render();
      }
    } catch (e) {
      if (first) {
        liveEl.hidden = false;
        liveEl.innerHTML = `<p class="warn">Couldn't open this event: ${esc(e.message)}. Check the link, or <a href="./">start a new paper</a>.</p>`;
      }
    }
  }

  const EXAMPLE = {
    type: "wedding", tone: "classic", paper: "",
    names: "Priya Sharma & James Carter",
    date: "2026-10-17", guests: "180",
    venue: "Rosewood Gardens", city: "Austin, Texas",
    weather: "Sunny, 72\u00b0F with a light breeze",
    highlights: "James teared up before Priya was even halfway down the aisle\nthe flower girl stole the show by throwing petals directly at the officiant\nGrandma Kamala won the dance-off against three groomsmen\nthe best man's toast included a surprise PowerPoint presentation\nA sudden breeze carried the veil into the oak tree for a perfect photo",
    timeline: "4:00 PM - Ceremony begins\n4:40 PM - Pronounced husband and wife\n6:00 PM - Grand entrance\n6:30 PM - First dance\n8:15 PM - Cake cutting\n10:30 PM - Sparkler send-off",
    quotes: "I knew it on our very first date - Priya\nShe laughed at my jokes. That was it for me - James\nI've never seen my son smile this much - Mrs. Carter",
    menu: "Butter chicken and garlic naan\nTexas brisket sliders\nMango lassi bar\nThree-tier lemon raspberry cake",
    wishes: "Wishing you a lifetime of laughter - The Patels\nWelcome to the family, Priya! - Uncle Rob\nNow go clean your apartment - Your roommates",
    caption: "The newlyweds share a quiet moment under the old oak tree"
  };

  /* ---------- start ---------- */
  if (live) {
    refresh(true);
    setInterval(() => { if (!document.hidden) refresh(false); }, 15000);
  } else {
    const saved = store.get(LOCAL_KEY);
    if (saved) { if (saved.seed) seed = saved.seed; setForm(saved); }
    // ?theme=garden&example=1 lets marketing links open a ready-made sample.
    if (params.get("example")) setForm(Object.assign({}, EXAMPLE, { theme: readForm().theme }));
    if (params.get("theme")) setForm({ theme: params.get("theme") });
    render();
  }
})();
