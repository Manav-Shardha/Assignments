/* Illustrated stand-in "photos" for marketing mockups (SVG, no stock images needed).
   Swap these for real event photos (with permission) when you have them. */
"use strict";

const person = (x, y, s, dress, color) => dress
  ? `<g transform="translate(${x} ${y}) scale(${s})" fill="${color}"><circle cx="0" cy="-118" r="17"/><path d="M-11 -100 L11 -100 L16 -70 L48 0 L-48 0 L-16 -70 Z"/><path d="M-12 -96 Q-30 -60 -22 -40" stroke="${color}" stroke-width="7" fill="none"/></g>`
  : `<g transform="translate(${x} ${y}) scale(${s})" fill="${color}"><circle cx="0" cy="-122" r="17"/><path d="M-20 -102 L20 -102 L24 -40 L14 -40 L12 0 L2 0 L0 -40 L-2 -40 L-4 0 L-14 0 L-16 -40 L-24 -40 Z"/></g>`;

const flowers = (pts, palette) => pts.map(([x, y, r], i) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${palette[i % palette.length]}"/><circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="#fff6" />`).join("");

function ceremony() {
  const arch = [];
  for (let a = 0; a <= 180; a += 9) {
    const t = (a * Math.PI) / 180;
    arch.push([600 - Math.cos(t) * 230 + (a % 18 ? 8 : -8), 560 - Math.sin(t) * 300 + (a % 27 ? 6 : -4), 22 + (a % 4) * 3]);
  }
  for (let y = 560; y <= 860; y += 34) { arch.push([370, y, 20], [830, y, 20]); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4c93"/><stop offset=".45" stop-color="#ff7aa2"/><stop offset=".8" stop-color="#ffc09f"/></linearGradient></defs>
  <rect width="1200" height="900" fill="url(#sky)"/>
  <circle cx="600" cy="610" r="170" fill="#ffe29a" opacity=".85"/>
  <path d="M0 700 Q300 600 600 690 T1200 660 V900 H0Z" fill="#7f9a6e"/>
  <path d="M0 780 Q350 700 700 790 T1200 760 V900 H0Z" fill="#5e7a52"/>
  <path d="M370 860 V560 A230 300 0 0 1 830 560 V860" fill="none" stroke="#f6ede5" stroke-width="16"/>
  ${flowers(arch, ["#f7c5d5", "#fff", "#e98aa8", "#f9e0a8"])}
  ${person(560, 840, 2.2, true, "#3d2b31")}${person(650, 840, 2.25, false, "#3d2b31")}
  <path d="M582 700 Q605 690 628 700" stroke="#3d2b31" stroke-width="10" fill="none"/>
  </svg>`;
}

function dance() {
  const lights = [];
  const cols = ["#ffd166", "#ef476f", "#06d6a0", "#118ab2", "#fff"];
  [[0, 120, 1200, 120, 230], [0, 60, 1200, 260, 330]].forEach(([x1, y1, x2, y2, sag], k) => {
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + Math.sin(Math.PI * t) * sag * 0.5;
      lights.push(`<circle cx="${x}" cy="${y}" r="9" fill="${cols[(i + k) % 5]}"/><circle cx="${x}" cy="${y}" r="26" fill="${cols[(i + k) % 5]}" opacity=".18"/>`);
    }
  });
  const crowd = [];
  for (let i = 0; i < 11; i++) {
    const x = 70 + i * 106 + (i % 2) * 20, s = 1.6 + (i % 3) * 0.25;
    crowd.push(person(x, 880, s, i % 2 === 0, i % 3 ? "#1b1035" : "#2a1850"));
    crowd.push(`<path d="M${x - 10} ${880 - 95 * s} L${x - 45} ${880 - 150 * s}" stroke="${i % 3 ? "#1b1035" : "#2a1850"}" stroke-width="${7 * s}" stroke-linecap="round"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
  <defs><radialGradient id="g" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#ff5fa2"/><stop offset=".5" stop-color="#7b2cbf"/><stop offset="1" stop-color="#240046"/></radialGradient></defs>
  <rect width="1200" height="900" fill="url(#g)"/>
  <circle cx="600" cy="330" r="60" fill="#e0e0ff"/><circle cx="600" cy="330" r="160" fill="#fff" opacity=".08"/>
  <path d="M600 330 L250 900 L420 900Z M600 330 L950 900 L780 900Z" fill="#fff" opacity=".07"/>
  ${lights.join("")}${crowd.join("")}
  </svg>`;
}

function cake() {
  const drips = (x, w, y, c) => Array.from({ length: Math.floor(w / 28) }, (_, i) => `<ellipse cx="${x + 14 + i * 28}" cy="${y + 8 + (i % 2) * 8}" rx="12" ry="${14 + (i % 3) * 5}" fill="${c}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
  <rect width="1200" height="900" fill="#fde2e4"/>
  <circle cx="200" cy="150" r="120" fill="#fad2e1"/><circle cx="1040" cy="200" r="160" fill="#e2ece9"/>
  <rect x="0" y="760" width="1200" height="140" fill="#cdb4db"/>
  <ellipse cx="600" cy="770" rx="330" ry="40" fill="#fff"/>
  <rect x="330" y="560" width="540" height="200" rx="16" fill="#fff8f0"/>${drips(330, 540, 560, "#f4acb7")}
  <rect x="400" y="400" width="400" height="170" rx="16" fill="#fff8f0"/>${drips(400, 400, 400, "#f4acb7")}
  <rect x="470" y="270" width="260" height="140" rx="16" fill="#fff8f0"/>${drips(470, 260, 270, "#f4acb7")}
  ${flowers([[560, 262, 26], [600, 245, 30], [642, 262, 26], [440, 560, 18], [760, 560, 18], [600, 400, 20]], ["#e5989b", "#b5838d", "#ffb4a2"])}
  ${[...Array(18)].map((_, i) => `<circle cx="${(i * 137) % 1200}" cy="${(i * 263) % 700}" r="${6 + (i % 3) * 3}" fill="${["#ffb703", "#e5989b", "#8ecae6"][i % 3]}" opacity=".7"/>`).join("")}
  </svg>`;
}

function toast() {
  const glass = (x, rot) => `<g transform="translate(${x} 520) rotate(${rot})"><path d="M-70 -260 L70 -260 L40 -60 Q0 -30 -40 -60 Z" fill="#ffe8a3" opacity=".9"/><path d="M-62 -200 L62 -200 L40 -60 Q0 -30 -40 -60 Z" fill="#f6c453"/><rect x="-6" y="-48" width="12" height="230" fill="#fff" opacity=".9"/><ellipse cx="0" cy="185" rx="70" ry="16" fill="#fff" opacity=".9"/>${[...Array(7)].map((_, i) => `<circle cx="${-30 + (i * 13) % 60}" cy="${-80 - i * 18}" r="${4 + (i % 2) * 2}" fill="#fff" opacity=".8"/>`).join("")}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
  <defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14213d"/><stop offset="1" stop-color="#3a0ca3"/></linearGradient></defs>
  <rect width="1200" height="900" fill="url(#b)"/>
  ${[...Array(40)].map((_, i) => `<circle cx="${(i * 97) % 1200}" cy="${(i * 173) % 900}" r="${2 + (i % 4)}" fill="#ffd166" opacity="${0.3 + (i % 5) / 8}"/>`).join("")}
  ${glass(500, 16)}${glass(700, -16)}
  <g fill="#ffd166"><path d="M600 170 l14 40 40 14 -40 14 -14 40 -14 -40 -40 -14 40 -14z"/><path d="M520 230 l7 18 18 7 -18 7 -7 18 -7 -18 -18 -7 18 -7z"/><path d="M690 215 l7 18 18 7 -18 7 -7 18 -7 -18 -18 -7 18 -7z"/></g>
  </svg>`;
}

function sparklers() {
  const spark = (x, y) => `<g transform="translate(${x} ${y})">${[...Array(16)].map((_, i) => `<line x1="0" y1="0" x2="${Math.cos(i / 16 * 6.283) * (40 + (i % 3) * 18)}" y2="${Math.sin(i / 16 * 6.283) * (40 + (i % 3) * 18)}" stroke="#ffe066" stroke-width="3" opacity=".9"/>`).join("")}<circle r="14" fill="#fff"/></g>`;
  const row = [];
  for (let i = 0; i < 6; i++) { row.push(person(110 + i * 70, 900, 1.5, i % 2 === 0, "#0b0c2a"), spark(130 + i * 70, 640 - (i % 2) * 30)); }
  for (let i = 0; i < 6; i++) { row.push(person(740 + i * 70, 900, 1.5, i % 2 === 1, "#0b0c2a"), spark(720 + i * 70, 640 - (i % 2) * 30)); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
  <defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0c2a"/><stop offset="1" stop-color="#3c1d5c"/></linearGradient></defs>
  <rect width="1200" height="900" fill="url(#n)"/>
  ${[...Array(60)].map((_, i) => `<circle cx="${(i * 211) % 1200}" cy="${(i * 89) % 500}" r="${1 + (i % 3)}" fill="#fff" opacity=".7"/>`).join("")}
  ${row.join("")}
  ${person(560, 900, 2.3, true, "#f7f1e3")}${person(645, 900, 2.35, false, "#1b1b3a")}
  </svg>`;
}

function balloons(text = "HAPPY 30TH!") {
  const b = (x, y, c) => `<g><path d="M${x} ${y + 95} Q${x + 15} ${y + 200} ${x - 10} ${y + 320}" stroke="#555" stroke-width="2" fill="none"/><ellipse cx="${x}" cy="${y}" rx="70" ry="90" fill="${c}"/><ellipse cx="${x - 25}" cy="${y - 35}" rx="14" ry="24" fill="#fff" opacity=".45"/><path d="M${x - 10} ${y + 88} L${x + 10} ${y + 88} L${x} ${y + 102}Z" fill="${c}"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
  <rect width="1200" height="900" fill="#fff3c4"/>
  ${[...Array(50)].map((_, i) => `<rect x="${(i * 131) % 1200}" y="${(i * 197) % 900}" width="14" height="8" rx="2" fill="${["#e6337a", "#13a3a3", "#ffb703", "#7048e8"][i % 4]}" transform="rotate(${i * 37} ${(i * 131) % 1200} ${(i * 197) % 900})"/>`).join("")}
  ${b(300, 260, "#e6337a")}${b(470, 200, "#13a3a3")}${b(640, 250, "#ffb703")}${b(810, 190, "#7048e8")}${b(950, 280, "#fb5607")}
  <text x="600" y="760" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="120" fill="#2b1d3a">${text}</text>
  </svg>`;
}

const toData = (svg) => "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
module.exports = { ceremony, dance, cake, toast, sparklers, balloons, toData };
