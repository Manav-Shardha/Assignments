/* Event Gazette — generates a front page from event details, entirely in the browser. */
(() => {
  "use strict";

  const form = document.getElementById("form");
  const paper = document.getElementById("paper");
  const STORE_KEY = "event-gazette-v1";
  let photoData = "";
  let seed = Math.floor(Math.random() * 1e9);

  /* ---------- seeded random so the paper only changes on "New headlines" ---------- */
  function rng(s) {
    return () => {
      s |= 0; s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let rand = rng(seed);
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

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lines = (s) => (s || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const splitPair = (line) => {
    const m = line.match(/^(.*?)\s+[-–—]\s+(.*)$/);
    return m ? [m[1].trim(), m[2].trim()] : [line, ""];
  };
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  // Lowercase a leading word only if it's a common word (keeps names like "James" capitalized).
  const COMMON = /^(the|a|an|my|our|his|her|their|its|everyone|every|all|some|guests?|nobody|someone|we|they|it|there|this|that)\b/i;
  const lower = (s) => (COMMON.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
  const sentence = (s) => (/[.!?”"]$/.test(s) ? s : s + ".");

  function parseNames(raw) {
    const parts = (raw || "").split(/\s*(?:&|\+|\band\b|,)\s*/i).map((p) => p.trim()).filter(Boolean);
    return parts;
  }

  function readForm() {
    const d = Object.fromEntries(new FormData(form).entries());
    delete d.photo;
    return d;
  }

  function buildTokens(d, cfg) {
    const names = parseNames(d.names);
    const first = (n) => (n || "").split(/\s+/)[0];
    const A = first(names[0]) || "The Guest of Honour";
    const B = first(names[1]) || (names.length ? "their beloved" : "Partner");
    const N = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0] || A;
    let D = "a day to remember", WD = "a memorable day", short = "";
    if (d.date) {
      const dt = new Date(d.date + "T12:00:00");
      D = dt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      WD = dt.toLocaleDateString("en-US", { weekday: "long" });
      short = dt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    }
    const V = d.venue || "";
    const C = d.city || "";
    return {
      A, B, N, D, WD, V, C, short,
      AT: V ? " at " + V : "",
      AT_CAP: V ? "At " + V : "Here",
      IN: C ? " in " + C : "",
      IN_CAP: C ? "In " + C : "Here",
      G: d.guests ? Number(d.guests).toLocaleString() : "dozens of",
      X: cfg.noun
    };
  }

  const fill = (tpl, tk) => tpl.replace(/\{(\w+)\}/g, (_, k) => (k in tk ? tk[k] : ""))
    .replace(/\s{2,}/g, " ");

  /* ---------- render ---------- */
  function render() {
    const d = readForm();
    const cfg = T[d.type] || T.other;
    const tone = d.tone || "classic";
    rand = rng(seed + d.type.length * 7919 + tone.length * 104729);
    const tk = buildTokens(d, cfg);
    const f = (t) => esc(fill(t, tk));

    const anyInput = ["names", "venue", "city", "date", "highlights"].some((k) => (d[k] || "").trim());
    if (!anyInput && !photoData) {
      paper.innerHTML = `<div class="empty"><p style="font-family:'UnifrakturMaguntia',serif;font-size:42px;margin:0;font-style:normal">Stop the Presses!</p>
        <p>Fill in the details on the left (or click <b>Load example</b>) and your front page will appear here.</p></div>`;
      return;
    }

    const paperName = d.paper.trim() || pick(cfg.papers);
    const headline = f(pick(cfg.headlines[tone]));
    const subhead = f(pick(cfg.subheads));
    const highlights = lines(d.highlights);
    const quotes = lines(d.quotes).map(splitPair);
    const timeline = lines(d.timeline).map(splitPair);
    const menu = lines(d.menu);
    const wishes = lines(d.wishes).map(splitPair);

    // Lead story: lede, highlight paragraphs, a stock middle paragraph, a quote, closer.
    const main = highlights.slice(0, 4);
    const extra = highlights.slice(4);
    const intros = shuffle(highlightIntros);
    const paras = [f(pick(cfg.ledes))];
    const middles = shuffle(cfg.middle);
    paras.push(f(middles[0]));
    main.forEach((h, i) => {
      const intro = intros[i % intros.length];
      const body = intro.endsWith(": ") ? cap(h) : lower(h);
      paras.push(esc(intro + sentence(body)));
    });
    if (quotes[0]) {
      const [q, who] = quotes[0];
      paras.push(esc(`“${q.replace(/^["“]|["”]$/g, "")},” ${who ? "said " + who : "one guest remarked"}.`));
    }
    if (main.length < 2) paras.push(f(middles[1]));
    paras.push(f(pick(cfg.closers)));

    let pull = "";
    if (quotes[1] || (quotes[0] && highlights.length > 2)) {
      const [q, who] = quotes[1] || quotes[0];
      pull = `<blockquote class="pullquote">“${esc(q.replace(/^["“]|["”]$/g, ""))}”${who ? `<cite>— ${esc(who)}</cite>` : ""}</blockquote>`;
    }
    const bodyHtml = paras.map((p, i) => `<p>${p}</p>${i === 1 ? pull : ""}`).join("");

    const photo = photoData
      ? `<img src="${photoData}" alt="${esc(d.caption || "Front-page photo")}">`
      : `<div class="placeholder">Add a photo in the form to see it printed here</div>`;
    const caption = d.caption ? `<figcaption>${esc(d.caption)}</figcaption>` : (photoData ? `<figcaption>${esc(tk.N)}${esc(tk.AT)}.</figcaption>` : "");

    // Sidebar
    const stats = [];
    if (d.guests) stats.push([tk.G, "Guests"]);
    if (timeline.length) stats.push([timeline.length, "Big moments"]);
    if (menu.length) stats.push([menu.length, "Dishes served"]);
    stats.push(["∞", "Memories made"]);
    if (stats.length % 2) stats.push(["100%", "Joy reported"]);
    const statsHtml = `<div class="box"><h3>By the Numbers</h3><div class="stats">${stats
      .map(([n, l]) => `<div><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join("")}</div></div>`;

    const timelineHtml = timeline.length
      ? `<div class="box"><h3>Order of the Day</h3><ul class="timeline">${timeline
          .map(([t, m]) => `<li><b>${esc(m ? t : "")}</b><span>${esc(m || t)}</span></li>`).join("")}</ul></div>`
      : "";
    const quotesHtml = quotes.length
      ? `<div class="box"><h3>Overheard</h3><ul class="quotes">${quotes
          .map(([q, w]) => `<li>“${esc(q.replace(/^["“]|["”]$/g, ""))}”${w ? `<span>— ${esc(w)}</span>` : ""}</li>`).join("")}</ul></div>`
      : "";
    const weatherHtml = d.weather
      ? `<div class="box"><h3>Weather Report</h3><p>${esc(d.weather)}. Forecast for the couple's future: ${esc(pick(["bright and sunny", "warm with zero chance of gloom", "clear skies ahead"]))}.</p></div>`.replace("the couple's", d.type === "wedding" || d.type === "anniversary" ? "the couple's" : "the")
      : "";

    // Lower section
    const second = extra[0] || highlights[highlights.length - 1];
    const secondHtml = second
      ? `<div class="box"><h3>${esc(pick(sideTitles))}</h3><h4>${esc(cap(second.replace(/[.!]$/, "")))}</h4>
         <p>${esc(pick(["Reports from the scene confirm", "Multiple sources have verified", "It has come to our attention"]))} that ${esc(lower(second).replace(/[.!]$/, ""))}. ${esc(pick(["Further investigation is ongoing.", "Reactions were overwhelmingly positive.", "Nobody present will soon forget it."]))}</p>
         ${extra.slice(1).map((h) => `<p>• ${esc(sentence(cap(h)))}</p>`).join("")}</div>`
      : `<div class="box"><h3>Editor's Note</h3><p>${f(pick(cfg.middle))}</p></div>`;
    const menuHtml = menu.length
      ? `<div class="box"><h3>On the Menu</h3><p><i>Our food critic awards ${"★".repeat(5)}</i></p><ul>${menu.map((m) => `<li>❦ ${esc(m)}</li>`).join("")}</ul></div>`
      : `<div class="box"><h3>Society Notes</h3><p>${f(pick(cfg.middle))}</p></div>`;
    const ads = wishes.map(([m, w]) => ["Notice", m + (w ? " — " + w : "")]).concat(shuffle(fillerAds)).slice(0, Math.max(4, wishes.length));
    const adsHtml = `<div class="box"><h3>Notices &amp; Well-Wishes</h3><div class="classifieds">${ads
      .map(([h, t]) => `<p><b>${esc(h)}</b>${esc(t)}</p>`).join("")}</div></div>`;

    const vol = d.date ? new Date(d.date + "T12:00:00").getFullYear() : new Date().getFullYear();

    paper.innerHTML = `
      <header class="masthead">
        <div class="ears">
          <div class="ear">${d.weather ? "Weather: " + esc(d.weather) : "All the News Fit to Celebrate"}</div>
          <h1>${esc(paperName)}</h1>
          <div class="ear">Special ${esc(cap(cfg.noun))} Edition</div>
        </div>
        <div class="dateline">
          <span>Vol. ${vol} · No. 1</span>
          <span>${esc(tk.short || "Commemorative Edition")}${tk.C ? " · " + esc(tk.C) : ""}</span>
          <span>Price: ${esc(cfg.price)}</span>
        </div>
      </header>
      <h2 class="headline">${headline}</h2>
      <p class="subhead">${subhead}</p>
      <div class="front">
        <div class="main">
          <figure class="lead">${photo}${caption}</figure>
          <div class="byline">By Our Special Correspondent${tk.C ? " · " + esc(tk.C.toUpperCase()) : ""}</div>
          <div class="columns">${bodyHtml}</div>
        </div>
        <aside class="side">${statsHtml}${timelineHtml}${quotesHtml}${weatherHtml}</aside>
      </div>
      <section class="lower">${secondHtml}${menuHtml}${adsHtml}</section>
      <p class="footer-note">Printed with love · A keepsake edition · ${esc(tk.D)}</p>`;
  }

  /* ---------- persistence (best effort) ---------- */
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ ...readForm(), seed })); } catch (_) { /* ignore */ }
  }
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (!data) return;
      if (data.seed) seed = data.seed;
      setForm(data);
    } catch (_) { /* ignore */ }
  }
  function setForm(data) {
    for (const el of form.elements) {
      if (el.name && el.type !== "file" && el.name in data) el.value = data[el.name];
    }
  }

  const example = {
    type: "wedding", tone: "classic", paper: "",
    names: "Priya Sharma & James Carter",
    date: "2026-10-17", guests: "180",
    venue: "Rosewood Gardens", city: "Austin, Texas",
    weather: "Sunny, 72°F with a light breeze",
    highlights: [
      "James teared up before Priya was even halfway down the aisle",
      "the flower girl stole the show by throwing petals directly at the officiant",
      "Grandma Kamala won the dance-off against three groomsmen",
      "the best man's toast included a surprise PowerPoint presentation",
      "A sudden breeze carried the veil into the oak tree for a perfect photo"
    ].join("\n"),
    timeline: "4:00 PM - Ceremony begins\n4:40 PM - Pronounced husband and wife\n6:00 PM - Grand entrance\n6:30 PM - First dance\n8:15 PM - Cake cutting\n10:30 PM - Sparkler send-off",
    quotes: "I knew it on our very first date - Priya\nShe laughed at my jokes. That was it for me - James\nI've never seen my son smile this much - Mrs. Carter",
    menu: "Butter chicken and garlic naan\nTexas brisket sliders\nMango lassi bar\nThree-tier lemon raspberry cake",
    wishes: "Wishing you a lifetime of laughter - The Patels\nWelcome to the family, Priya! - Uncle Rob\nNow go clean your apartment - Your roommates",
    caption: "The newlyweds share a quiet moment under the old oak tree"
  };

  /* ---------- events ---------- */
  form.addEventListener("input", (e) => {
    if (e.target.type === "file") return;
    render(); save();
  });
  document.getElementById("photo").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) { photoData = ""; render(); return; }
    const reader = new FileReader();
    reader.onload = () => { photoData = reader.result; render(); };
    reader.readAsDataURL(file);
  });
  document.getElementById("regen").addEventListener("click", () => {
    seed = Math.floor(Math.random() * 1e9); render(); save();
  });
  document.getElementById("example").addEventListener("click", () => {
    form.reset(); setForm(example); render(); save();
  });
  document.getElementById("clear").addEventListener("click", () => {
    form.reset(); photoData = ""; render(); save();
  });
  document.getElementById("print").addEventListener("click", () => window.print());

  load();
  render();
})();
