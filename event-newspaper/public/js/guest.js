/* Guest page: lets a guest send photos and memories to an event. */
(() => {
  "use strict";
  const { esc, downscale, api } = window.GazetteUtil;
  const id = (location.pathname.match(/\/e\/([\w-]+)/) || [])[1] || new URLSearchParams(location.search).get("event");
  const form = document.getElementById("gform");
  const status = document.getElementById("gstatus");
  const previews = document.getElementById("previews");
  const input = document.getElementById("gphotos");
  let files = [];

  const THEME_COLORS = {
    classic: ["#8a2b1f", "#3b2a1f"], garden: ["#c2577a", "#7f9a6e"], deco: ["#1f6f5c", "#12151c"],
    fiesta: ["#e6337a", "#13a3a3"], tropical: ["#f26b4f", "#0f8b8d"], modern: ["#ff5a4e", "#1d2b53"],
    boho: ["#c0654a", "#7d8450"], winter: ["#3d6a9e", "#1f3a5f"], marigold: ["#c2185b", "#f59e0b"],
    rustic: ["#8b5e34", "#3b2a1a"], tabloid: ["#e10600", "#111111"], rainbow: ["#ff8fab", "#7b8cf2"]
  };

  async function load() {
    if (!id) { form.innerHTML = `<p class="warn">This link is missing its event code. Ask the host for the guest link.</p>`; return; }
    try {
      const ev = await api(`/api/events/${encodeURIComponent(id)}/public`);
      document.title = `Add to ${ev.paper || "the paper"}`;
      document.getElementById("title").textContent = ev.names || "Add to the Paper";
      document.getElementById("kicker").textContent = ev.paper ? `Reporting for ${ev.paper}` : "You're a reporter today";
      const c = THEME_COLORS[ev.theme];
      if (c) {
        document.documentElement.style.setProperty("--brand", c[0]);
        document.documentElement.style.setProperty("--brand-2", c[1]);
      }
    } catch (e) {
      form.innerHTML = `<p class="warn">We couldn't find this event (${esc(e.message)}). Ask the host for the guest link.</p>`;
    }
  }

  input.addEventListener("change", async () => {
    const picked = Array.from(input.files || []).slice(0, 6 - files.length);
    status.textContent = picked.length ? "Preparing photos…" : "";
    for (const f of picked) files.push(await downscale(f));
    input.value = "";
    status.textContent = files.length >= 6 ? "That's the maximum of 6 photos." : "";
    previews.innerHTML = files.map((f) => `<img src="${URL.createObjectURL(f)}" alt="">`).join("");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const hasContent = files.length || ["highlight", "quote", "wish"].some((k) => (data.get(k) || "").trim());
    if (!hasContent) { status.textContent = "Add a photo, a moment, a quote or a message first."; return; }
    files.forEach((f, i) => data.append("photos", f, f.name || `photo-${i}.jpg`));
    const btn = document.getElementById("gsubmit");
    btn.disabled = true; status.textContent = "Sending…";
    try {
      await api(`/api/events/${encodeURIComponent(id)}/contributions`, { method: "POST", form: data });
      form.innerHTML = `<div class="success"><div class="big">🗞️</div><h2>Thank you!</h2><p>Your contribution is on its way to the front page.</p>
        <button class="btn primary" type="button" onclick="location.reload()">Add more</button></div>`;
    } catch (err) {
      btn.disabled = false; status.textContent = "Couldn't send: " + err.message;
    }
  });

  load();
})();
