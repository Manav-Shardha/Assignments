/* Event Gazette — newspaper generator.
   Pure rendering: Gazette.build(details, options) returns the newspaper's HTML.
   Used by the host page (app.js); no network or DOM access here. */
(() => {
  "use strict";

  /* ---------- seeded random so wording only changes on "New headlines" ---------- */
  function rng(s) {
    return () => {
      s |= 0; s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let rand = rng(1);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };


  /* ---------- templates ----------
     Tokens: {N} all names, {A} first honoree's first name, {B} second honoree's first name,
     {AT} " at Venue", {IN} " in City", {V} venue, {D} long date, {WD} weekday, {G} guest count, {X} event noun */
  const T = {
    wedding: {
      noun: "wedding",
      papers: ["The Daily Vows", "The Wedding Chronicle", "The Matrimonial Times", "The Happily Ever Herald"],
      headlines: {
        classic: ["{A} and {B} Wed", "{A} and {B} Say “I Do”", "A Union Is Forged{IN}", "Two Hearts, One Future"],
        playful: ["Officially Off the Market!", "{A} + {B} = Forever", "They Actually Did It!", "Love Wins (Again)"],
        tabloid: ["Shock Vows{AT}!", "{A} & {B}: It's Official!", "Love Bombshell Rocks{IN}", "Tears, Toasts & Total Chaos!"]
      },
      subheads: [
        "Couple exchanges vows before {G} guests{AT} in a ceremony witnesses call “unforgettable”",
        "After years of anticipation, the pair makes it official on {WD}",
        "Friends and family gather{IN} to celebrate the start of a new chapter",
        "Dancing, happy tears, and at least one questionable toast mark a historic day"
      ],
      ledes: [
        "In a ceremony that left scarcely a dry eye in the house, {A} and {B} were united in marriage on {D}{AT}{IN}.",
        "{IN_CAP}, history was made on {WD} as {A} and {B} pledged their lives to one another before {G} cheering guests{AT}.",
        "It was, by every account, the event of the season. On {D}, {N} exchanged vows{AT}, ending a courtship that friends describe as “inevitable from day one.”"
      ],
      middle: [
        "Guests began arriving well before the appointed hour, many remarking on the decor and the unmistakable sense that something special was about to unfold.",
        "Observers noted that the couple could not stop smiling for the duration of the vows, a condition medical experts describe as “perfectly normal under the circumstances.”",
        "The reception that followed quickly became a celebration for the ages, with the dance floor reaching capacity long before the cake was cut."
      ],
      closers: [
        "The newlyweds are expected to begin their next adventure together shortly. This newspaper wishes them a lifetime of happiness.",
        "As the night drew to a close, one thing was clear: this is a love story only just beginning.",
        "Sources confirm the couple departed to applause, sparklers, and the unanimous approval of all present."
      ],
      price: "One Slice of Cake"
    },
    birthday: {
      noun: "birthday",
      papers: ["The Birthday Bugle", "The Candle Courier", "The Party Post", "The Celebration Times"],
      headlines: {
        classic: ["{A} Celebrates Another Year", "A Milestone for {A}", "{A} Marks Birthday in Style"],
        playful: ["{A} Levels Up!", "Older, Wiser, Still Fabulous", "Cake Consumed, Wishes Made"],
        tabloid: ["{A} Turns a Year Older — And Nobody Can Believe It!", "Birthday Bash Rocks{IN}!", "Candle Count Stuns Guests!"]
      },
      subheads: [
        "{G} friends and family gather{AT} to honour the guest of the hour",
        "Celebration features cake, candles, and suspiciously enthusiastic singing",
        "Witnesses report the birthday wish was made with “extreme focus”"
      ],
      ledes: [
        "On {D}, {A} officially completed another trip around the sun, celebrating{AT}{IN} surrounded by loved ones.",
        "{IN_CAP}, the candles were lit and the cake was ready as {A} marked a birthday that guests are already calling legendary.",
        "It began with a single candle and ended with {G} people singing slightly off-key. {A}'s birthday celebration on {WD} was, by all accounts, a triumph."
      ],
      middle: [
        "Attendees described the atmosphere as warm, loud, and generously supplied with snacks.",
        "When asked for comment on the passage of time, the guest of honour declined, citing a mouthful of cake.",
        "Gifts were opened with great ceremony, and at least one present was declared “exactly what I wanted.”"
      ],
      closers: [
        "This newspaper extends its warmest wishes for the year ahead.",
        "Officials confirm the next celebration is already scheduled for exactly one year from today.",
        "Here's to many more."
      ],
      price: "One Wish"
    },
    anniversary: {
      noun: "anniversary",
      papers: ["The Anniversary Annals", "The Devoted Daily", "The Forever Gazette"],
      headlines: {
        classic: ["{A} and {B} Celebrate Enduring Love", "A Love That Lasts", "Years Together, Hearts Still Full"],
        playful: ["Still Not Sick of Each Other!", "{A} & {B}: The Sequel Continues", "Love, Renewed and Improved"],
        tabloid: ["They're STILL Together!", "Anniversary Shocker: Love Actually Lasts!", "Romance Rekindled{IN}!"]
      },
      subheads: [
        "Family and friends gather{AT} to honour a partnership that has stood the test of time",
        "Couple credits laughter, patience, and a shared love of good food",
        "Celebration on {WD} draws {G} well-wishers"
      ],
      ledes: [
        "On {D}, {A} and {B} marked their anniversary{AT}{IN}, surrounded by the people who have watched their story unfold.",
        "{IN_CAP}, {N} proved once again that true love doesn't fade — it simply collects better stories.",
        "Their love story has had many chapters. On {WD}, {A} and {B} added another, celebrating with {G} guests, their closest friends and family."
      ],
      middle: [
        "Guests shared memories spanning the years, from the earliest days to the present.",
        "Asked for the secret to their success, the couple exchanged a knowing glance and laughed.",
        "Old photographs were passed around to considerable delight and some good-natured teasing about past hairstyles."
      ],
      closers: [
        "Here's to many more years of devotion.",
        "The couple's love, sources confirm, remains as strong as ever.",
        "This newspaper raises a glass to the happy pair."
      ],
      price: "Priceless"
    },
    graduation: {
      noun: "graduation",
      papers: ["The Graduate Gazette", "The Commencement Chronicle", "The Tassel Times"],
      headlines: {
        classic: ["{A} Graduates With Honour", "A Scholar Takes the Stage", "Class Dismissed: {A} Graduates"],
        playful: ["{A} Is Officially Done With Homework!", "Caps Off to {A}!", "Degree: Acquired"],
        tabloid: ["{A} Finally Graduates — Family Stunned With Pride!", "Tassel Turned, Future Unleashed!", "Diploma Drama{IN}!"]
      },
      subheads: [
        "Years of late nights and hard work culminate in a proud walk across the stage",
        "{G} supporters cheer as the newest graduate steps into the future",
        "Family members report “uncontrollable” levels of pride"
      ],
      ledes: [
        "On {D}, {A} crossed the stage{AT}{IN} and into a bright new future, diploma in hand.",
        "{IN_CAP}, the caps flew high on {WD} as {A} officially joined the ranks of graduates.",
        "After countless study sessions, deadlines, and cups of coffee, {A} graduated on {D} before a crowd of {G} beaming supporters."
      ],
      middle: [
        "The ceremony was followed by a celebration where the graduate was showered with congratulations and advice, solicited and otherwise.",
        "Witnesses report the loudest cheer of the day came when {A}'s name was called.",
        "Relatives were seen taking an estimated several hundred photographs."
      ],
      closers: [
        "The world, experts agree, should prepare itself.",
        "This newspaper congratulates the graduate and eagerly awaits what comes next.",
        "The future, sources confirm, looks very bright indeed."
      ],
      price: "One Student Loan Payment"
    },
    babyshower: {
      noun: "baby shower",
      papers: ["The Stork Report", "The Bundle of Joy Bulletin", "The Little One Ledger"],
      headlines: {
        classic: ["A New Arrival Awaits", "Family Celebrates Coming Baby", "Joyful Anticipation for {A}"],
        playful: ["Tiny Human Incoming!", "Ready or Not, Here Baby Comes!", "Diaper Supply Reaches Record High"],
        tabloid: ["Baby Fever Grips{IN}!", "Shower of Gifts Overwhelms Parents-To-Be!", "Little Bundle, Big News!"]
      },
      subheads: [
        "Loved ones gather{AT} to shower the parents-to-be with gifts and good wishes",
        "{G} guests attend; onesie supply now considered “more than sufficient”",
        "Games, gifts, and plenty of advice mark a joyful afternoon"
      ],
      ledes: [
        "On {D}, friends and family gathered{AT}{IN} to celebrate {N} and the little one on the way.",
        "{IN_CAP}, excitement reached a fever pitch on {WD} as {G} guests celebrated the upcoming arrival.",
        "The countdown is officially on. At a baby shower held {D}{AT}, {N} were surrounded by love, laughter, and a truly staggering number of tiny socks."
      ],
      middle: [
        "Games were played with surprising competitiveness, and gifts were unwrapped to a chorus of “aww.”",
        "Parenting advice flowed freely, much of it contradictory.",
        "Guests agreed the baby is already very loved, despite not yet having made an official appearance."
      ],
      closers: [
        "This newspaper eagerly awaits the birth announcement.",
        "The new arrival, sources say, is in for a very warm welcome.",
        "Congratulations to the growing family."
      ],
      price: "One Diaper"
    },
    retirement: {
      noun: "retirement",
      papers: ["The Retirement Record", "The Golden Years Gazette", "The Day Off Daily"],
      headlines: {
        classic: ["{A} Retires After Distinguished Career", "A Well-Earned Farewell", "{A} Closes a Remarkable Chapter"],
        playful: ["{A}'s Alarm Clock Officially Fired!", "Out of Office — Permanently", "{A} Clocks Out for Good!"],
        tabloid: ["{A} QUITS! (Retires, Actually)", "Office in Mourning as {A} Departs!", "Endless Weekend Begins{IN}!"]
      },
      subheads: [
        "Colleagues, friends, and family gather{AT} to honour a career well spent",
        "{G} guests attend celebration; productivity at former workplace expected to plummet",
        "Future plans reportedly include “absolutely nothing” and “everything”"
      ],
      ledes: [
        "On {D}, {A} officially retired, celebrating{AT}{IN} with the people who made the journey memorable.",
        "{IN_CAP}, {A} bid farewell to the working world on {WD} before {G} admirers.",
        "After years of dedication, {A} has finally earned the ultimate promotion: retirement. The celebration, held {D}{AT}, was a fitting tribute."
      ],
      middle: [
        "Speeches recounted achievements, inside jokes, and at least one legendary story that cannot be printed here.",
        "Colleagues admitted they had no idea how things would run without {A}.",
        "Asked about plans for Monday morning, {A} simply smiled."
      ],
      closers: [
        "This newspaper wishes {A} a long, joyful, and gloriously unscheduled retirement.",
        "The next chapter, all agree, will be the best one yet.",
        "Enjoy the free time — you've earned it."
      ],
      price: "Free (Like Your Schedule)"
    },
    other: {
      noun: "celebration",
      papers: ["The Celebration Chronicle", "The Special Occasion Times", "The Festive Herald"],
      headlines: {
        classic: ["A Day to Remember", "{A} Honoured in Grand Celebration", "Community Gathers to Celebrate"],
        playful: ["Best. Party. Ever.", "Fun Levels Exceed All Forecasts", "Good Times Officially Had"],
        tabloid: ["Party of the Century{IN}!", "You Won't BELIEVE This Celebration!", "Guests Still Talking About It!"]
      },
      subheads: [
        "{G} guests gather{AT} for a day of joy and festivity",
        "Celebration on {WD} described as “exactly what everyone needed”",
        "Laughter, food, and good company define a memorable occasion"
      ],
      ledes: [
        "On {D}, {N} and loved ones gathered{AT}{IN} for a celebration that will be talked about for years.",
        "{IN_CAP}, spirits were high on {WD} as {G} guests came together to celebrate.",
        "Some days are ordinary. {D} was not. {AT_CAP}, a celebration unfolded that guests are calling one for the history books."
      ],
      middle: [
        "Guests mingled, laughed, and enjoyed a generous spread of food and drink.",
        "The atmosphere was described by one attendee as “pure joy, with snacks.”",
        "As the celebration continued, the stories grew taller and the laughter louder."
      ],
      closers: [
        "This newspaper is proud to have been there to record it.",
        "Until the next celebration — cheers!",
        "A good time was had by all."
      ],
      price: "Priceless"
    }
  };

  const highlightIntros = [
    "Among the most talked-about moments of the day: ",
    "Witnesses were quick to point out that ",
    "In a development few saw coming, ",
    "Perhaps the defining moment came when ",
    "This reporter can also confirm that ",
    "Not to be overlooked: "
  ];
  const sideTitles = ["Also Making News", "From the Floor", "Eyewitness Report", "In Other News"];
  const fillerAds = [
    ["Lost", "One shoe, last seen on the dance floor. Reward: gratitude."],
    ["Wanted", "The recipe for whatever was served at dinner. Will pay in compliments."],
    ["Found", "Several hearts, thoroughly warmed. Owner unknown."],
    ["For Hire", "Experienced dancer. Specialty: the Electric Slide. References available."],
    ["Notice", "Leftover cake may be claimed in the kitchen. First come, first served."]
  ];


  /* ---------- themes ---------- */
  const THEMES = [
    { id: "classic",  name: "Classic Broadsheet", swatch: ["#f6f0e1", "#1a1712", "#8a2b1f"], ornament: "",   photo: "mono" },
    { id: "garden",   name: "Garden Romance",     swatch: ["#fff5f3", "#c2577a", "#7f9a6e"], ornament: "\u2766", photo: "color" },
    { id: "deco",     name: "Art Deco Gala",      swatch: ["#12151c", "#d8b25a", "#1f6f5c"], ornament: "\u25C6", photo: "color" },
    { id: "fiesta",   name: "Fiesta Pop",         swatch: ["#fff8e7", "#e6337a", "#13a3a3"], ornament: "\u2605", photo: "color" },
    { id: "tropical", name: "Tropical Sunset",    swatch: ["#fff4e4", "#0f8b8d", "#f26b4f"], ornament: "\u2600", photo: "color" },
    { id: "modern",   name: "Modern Magazine",    swatch: ["#ffffff", "#1d2b53", "#ff5a4e"], ornament: "",   photo: "color" },
    { id: "boho",     name: "Boho Terracotta",    swatch: ["#f5ebe0", "#c0654a", "#7d8450"], ornament: "\u273F", photo: "color" },
    { id: "winter",   name: "Winter Wonderland",  swatch: ["#eef5fb", "#1f3a5f", "#9fc3e6"], ornament: "\u2744", photo: "color" },
    { id: "marigold", name: "Marigold Festive",   swatch: ["#fff4dc", "#c2185b", "#f59e0b"], ornament: "\u2741", photo: "color" },
    { id: "rustic",   name: "Rustic Kraft",       swatch: ["#c8a97e", "#3b2a1a", "#fdf8ef"], ornament: "\u2767", photo: "warm" },
    { id: "tabloid",  name: "Tabloid Scoop",      swatch: ["#ffffff", "#e10600", "#ffe600"], ornament: "",   photo: "color" },
    { id: "rainbow",  name: "Rainbow Party",      swatch: ["#fff9f0", "#ff8fab", "#7bdff2"], ornament: "\u2601", photo: "color" }
  ];

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lines = (s) => (s || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const splitPair = (line) => {
    const m = line.match(/^(.*?)\s+[-\u2013\u2014]\s+(.*)$/);
    return m ? [m[1].trim(), m[2].trim()] : [line, ""];
  };
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  // Lowercase a leading word only if it's a common word (keeps names like "James" capitalized).
  const COMMON = /^(the|a|an|my|our|his|her|their|its|everyone|every|all|some|guests?|nobody|someone|we|they|it|there|this|that)\b/i;
  const lower = (s) => (COMMON.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
  const sentence = (s) => (/[.!?\u201d"]$/.test(s) ? s : s + ".");
  const unquote = (q) => q.replace(/^["\u201c]|["\u201d]$/g, "");
  // Only allow image sources we produced: data URLs from the file picker or our own /uploads/ paths.
  const safeSrc = (u) => (typeof u === "string" && (/^data:image\//.test(u) || /^\/uploads\/[\w-]+\/[\w.-]+$/.test(u)) ? u : "");

  const parseNames = (raw) => (raw || "").split(/\s*(?:&|\+|\band\b|,)\s*/i).map((p) => p.trim()).filter(Boolean);

  function buildTokens(d, cfg) {
    const names = parseNames(d.names);
    const first = (n) => (n || "").split(/\s+/)[0];
    const A = first(names[0]) || "The Guest of Honour";
    const B = first(names[1]) || (names.length ? "their beloved" : "Partner");
    const N = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0] || A;
    let D = "a day to remember", WD = "a memorable day", short = "";
    if (d.date) {
      const dt = new Date(d.date + "T12:00:00");
      if (!isNaN(dt)) {
        D = dt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
        WD = dt.toLocaleDateString("en-US", { weekday: "long" });
        short = dt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
      }
    }
    const V = d.venue || "", C = d.city || "";
    return {
      A, B, N, D, WD, V, C, short,
      AT: V ? " at " + V : "", AT_CAP: V ? "At " + V : "Here",
      IN: C ? " in " + C : "", IN_CAP: C ? "In " + C : "Here",
      G: d.guests ? Number(d.guests).toLocaleString() : "dozens of",
      X: cfg.noun
    };
  }
  const fill = (tpl, tk) => tpl.replace(/\{(\w+)\}/g, (_, k) => (k in tk ? tk[k] : "")).replace(/\s{2,}/g, " ");

  /* ---------- build ----------
     d: form fields (strings). opts: { seed, photo, guests: [{name, highlight, quote, quoteBy, wish, caption, photos: []}] } */
  function build(d, opts = {}) {
    d = Object.assign({ type: "wedding", tone: "classic", theme: "classic", paper: "" }, d);
    const cfg = T[d.type] || T.other;
    const tone = cfg.headlines[d.tone] ? d.tone : "classic";
    const theme = THEMES.find((t) => t.id === d.theme) || THEMES[0];
    rand = rng((opts.seed || 1) + d.type.length * 7919 + tone.length * 104729);
    const tk = buildTokens(d, cfg);
    const f = (t) => esc(fill(t, tk));
    const guests = (opts.guests || []).filter(Boolean);

    // Merge guest contributions into the host's lists.
    const highlights = lines(d.highlights).concat(guests.filter((g) => g.highlight).map((g) => g.highlight.trim()));
    const quotes = lines(d.quotes).map(splitPair).concat(guests.filter((g) => g.quote).map((g) => [g.quote.trim(), (g.quoteBy || g.name || "").trim()]));
    const timeline = lines(d.timeline).map(splitPair);
    const menu = lines(d.menu);
    const wishes = lines(d.wishes).map(splitPair).concat(guests.filter((g) => g.wish).map((g) => [g.wish.trim(), (g.name || "A guest").trim()]));
    const gallery = [];
    guests.forEach((g) => (g.photos || []).forEach((p) => { const src = safeSrc(p); if (src) gallery.push({ src, caption: g.caption, by: g.name }); }));

    const paperName = (d.paper || "").trim() || pick(cfg.papers);
    const headline = f(pick(cfg.headlines[tone]));
    const subhead = f(pick(cfg.subheads));

    // Lead story
    const main = highlights.slice(0, 4), extra = highlights.slice(4);
    const intros = shuffle(highlightIntros);
    const middles = shuffle(cfg.middle);
    const paras = [f(pick(cfg.ledes)), f(middles[0])];
    main.forEach((h, i) => {
      const intro = intros[i % intros.length];
      paras.push(esc(intro + sentence(intro.endsWith(": ") ? cap(h) : lower(h))));
    });
    if (quotes[0]) {
      const [q, who] = quotes[0];
      paras.push(esc(`\u201c${unquote(q)},\u201d ${who ? "said " + who : "one guest remarked"}.`));
    }
    if (main.length < 2) paras.push(f(middles[1]));
    paras.push(f(pick(cfg.closers)));

    let pull = "";
    if (quotes[1] || (quotes[0] && highlights.length > 2)) {
      const [q, who] = quotes[1] || quotes[0];
      pull = `<blockquote class="pullquote">\u201c${esc(unquote(q))}\u201d${who ? `<cite>\u2014 ${esc(who)}</cite>` : ""}</blockquote>`;
    }
    const bodyHtml = paras.map((p, i) => `<p>${p}</p>${i === 1 ? pull : ""}`).join("");

    const lead = safeSrc(opts.photo) || (gallery[0] && gallery[0].src) || "";
    const photo = lead
      ? `<img src="${lead}" alt="${esc(d.caption || "Front-page photo")}">`
      : `<div class="placeholder"><span>${theme.ornament || "\u2726"}</span>Add a photo to see it printed here</div>`;
    const caption = d.caption ? `<figcaption>${esc(d.caption)}</figcaption>` : (lead ? `<figcaption>${esc(tk.N)}${esc(tk.AT)}.</figcaption>` : "");

    // Sidebar
    const stats = [];
    if (d.guests) stats.push([tk.G, "Guests"]);
    if (timeline.length) stats.push([timeline.length, "Big moments"]);
    if (menu.length) stats.push([menu.length, "Dishes served"]);
    if (gallery.length) stats.push([gallery.length, "Photos shared"]);
    if (guests.length) stats.push([guests.length, "Guest reporters"]);
    stats.push(["\u221e", "Memories made"]);
    if (stats.length % 2) stats.push(["100%", "Joy reported"]);
    const box = (title, inner, cls = "") => `<div class="box ${cls}"><h3>${title}</h3>${inner}</div>`;
    const statsHtml = box("By the Numbers", `<div class="stats">${stats.slice(0, 6).map(([n, l]) => `<div><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join("")}</div>`, "box-stats");
    const timelineHtml = timeline.length ? box("Order of the Day", `<ul class="timeline">${timeline.map(([t, m]) => `<li><b>${esc(m ? t : "")}</b><span>${esc(m || t)}</span></li>`).join("")}</ul>`, "box-timeline") : "";
    const quotesHtml = quotes.length ? box("Overheard", `<ul class="quotes">${quotes.slice(0, 6).map(([q, w]) => `<li>\u201c${esc(unquote(q))}\u201d${w ? `<span>\u2014 ${esc(w)}</span>` : ""}</li>`).join("")}</ul>`, "box-quotes") : "";
    const couple = d.type === "wedding" || d.type === "anniversary";
    const weatherHtml = d.weather ? box("Weather Report", `<p>${esc(d.weather)}. Forecast for ${couple ? "the couple's" : "the"} future: ${esc(pick(["bright and sunny", "warm with zero chance of gloom", "clear skies ahead"]))}.</p>`, "box-weather") : "";

    // Guest photo gallery
    const galleryHtml = gallery.length > (lead === (gallery[0] && gallery[0].src) ? 1 : 0)
      ? `<section class="gallery"><h3 class="section-title">Snapshots from the Guests</h3><div class="gallery-grid">${gallery
          .filter((g) => g.src !== lead).slice(0, 9)
          .map((g) => `<figure><img src="${g.src}" alt="${esc(g.caption || "Guest photo")}"><figcaption>${esc(g.caption || "")}${g.by ? ` <i>\u2014 ${esc(g.by)}</i>` : ""}</figcaption></figure>`).join("")}</div></section>`
      : "";

    // Lower section
    const second = extra[0] || highlights[highlights.length - 1];
    const secondHtml = second
      ? box(esc(pick(sideTitles)), `<h4>${esc(cap(second.replace(/[.!]$/, "")))}</h4>
         <p>${esc(pick(["Reports from the scene confirm", "Multiple sources have verified", "It has come to our attention"]))} that ${esc(lower(second).replace(/[.!]$/, ""))}. ${esc(pick(["Further investigation is ongoing.", "Reactions were overwhelmingly positive.", "Nobody present will soon forget it."]))}</p>
         ${extra.slice(1, 6).map((h) => `<p class="bullet">${esc(sentence(cap(h)))}</p>`).join("")}`)
      : box("Editor's Note", `<p>${f(pick(cfg.middle))}</p>`);
    const menuHtml = menu.length
      ? box("On the Menu", `<p class="critic">Our food critic awards \u2605\u2605\u2605\u2605\u2605</p><ul class="menu">${menu.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`, "box-menu")
      : box("Society Notes", `<p>${f(pick(cfg.middle))}</p>`);
    const ads = wishes.map(([m, w]) => ["Notice", m + (w ? " \u2014 " + w : "")]).concat(shuffle(fillerAds)).slice(0, Math.max(4, Math.min(wishes.length, 10)));
    const adsHtml = box("Notices &amp; Well-Wishes", `<div class="classifieds">${ads.map(([h, t]) => `<p><b>${esc(h)}</b>${esc(t)}</p>`).join("")}</div>`, "box-ads");

    const vol = d.date && !isNaN(new Date(d.date)) ? new Date(d.date + "T12:00:00").getFullYear() : new Date().getFullYear();
    const orn = theme.ornament ? `<span class="orn">${theme.ornament}</span>` : "";

    return {
      themeClass: "theme-" + theme.id,
      html: `
      <header class="masthead">
        <div class="ears">
          <div class="ear">${d.weather ? "Weather: " + esc(d.weather) : "All the News Fit to Celebrate"}</div>
          <h1>${orn}${esc(paperName)}${orn}</h1>
          <div class="ear">Special ${esc(cap(cfg.noun))} Edition</div>
        </div>
        <div class="dateline">
          <span>Vol. ${vol} \u00b7 No. 1</span>
          <span>${esc(tk.short || "Commemorative Edition")}${tk.C ? " \u00b7 " + esc(tk.C) : ""}</span>
          <span>Price: ${esc(cfg.price)}</span>
        </div>
      </header>
      <h2 class="headline"><span>${headline}</span></h2>
      <p class="subhead">${subhead}</p>
      <div class="front">
        <div class="main">
          <figure class="lead">${photo}${caption}</figure>
          <div class="byline">By Our Special Correspondent${tk.C ? " \u00b7 " + esc(tk.C.toUpperCase()) : ""}</div>
          <div class="columns">${bodyHtml}</div>
        </div>
        <aside class="side">${statsHtml}${timelineHtml}${quotesHtml}${weatherHtml}</aside>
      </div>
      ${galleryHtml}
      <section class="lower">${secondHtml}${menuHtml}${adsHtml}</section>
      <p class="footer-note">Printed with love \u00b7 A keepsake edition \u00b7 ${esc(tk.D)}</p>`
    };
  }

  window.Gazette = { build, THEMES, TYPES: Object.keys(T) };
})();
