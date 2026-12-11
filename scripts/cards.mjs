import { readFileSync } from "node:fs";

const font = (name) => readFileSync(new URL(`./fonts/${name}.woff2`, import.meta.url)).toString("base64");
const MONO = font("JetBrainsMono-400");
const MONO_BOLD = font("JetBrainsMono-700");

export const THEMES = {
  dark: {
    bg: "#0b0d10", fg: "#e8eaed", dim: "#7d8590", grid: "#21262d",
    accent: "#3dff9a", ok: "#3dff9a", cell: "#3dff9a",
  },
  light: {
    bg: "#ffffff", fg: "#141414", dim: "#7c7c7c", grid: "#e6e6e6",
    accent: "#141414", ok: "#1a7f37", cell: "#141414",
  },
};

const W = 840;
const PAD = 32;
const CW = 0.6; // JetBrains Mono advance, in em

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n));
const num = (n) => n.toLocaleString("en-US");
const ln = (i, cls = "") => `class="ln ${cls}" style="animation-delay:${(0.15 + i * 0.09).toFixed(2)}s"`;

const check = (t, x, y) =>
  `<path d="M${x},${y - 5} l3.5,3.5 l6.5,-8" fill="none" stroke="${t.ok}" stroke-width="1.8" stroke-linecap="square"/>`;
const caret = (t, x, y) => `<path d="M${x},${y - 10} l7,5 l-7,5z" fill="${t.accent}"/>`;

function open(t, h, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs>
<style>
@font-face{font-family:JB;font-weight:400;src:url(data:font/woff2;base64,${MONO}) format("woff2")}
@font-face{font-family:JB;font-weight:700;src:url(data:font/woff2;base64,${MONO_BOLD}) format("woff2")}
text{font-family:JB,ui-monospace,Menlo,monospace;fill:${t.fg}}
.b{font-weight:700}
.dim{fill:${t.dim}}
.acc{fill:${t.accent}}
.cap{letter-spacing:.08em}
.ln{animation:in .3s ease-out both}
@keyframes in{from{opacity:0}}
.cur{animation:blink 1.1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
</defs>
<rect width="${W}" height="${h}" fill="${t.bg}"/>`;
}

function frame(t, { h, title, call, args, status, body }) {
  const argX = PAD + 16 + call.length * 15 * CW + 9;
  const statusW = status.length * 13 * CW;
  return `${open(t, h, title)}
<g ${ln(0)}>
${caret(t, PAD, 42)}
<text x="${PAD + 16}" y="42" font-size="15" class="b">${esc(call)}</text>
<text x="${argX.toFixed(1)}" y="42" font-size="15" class="dim">${esc(args)}</text>
${check(t, W - PAD - statusW - 18, 42)}
<text x="${W - PAD}" y="42" font-size="13" text-anchor="end" class="dim">${esc(status)}</text>
<line x1="${PAD}" y1="60.5" x2="${W - PAD}" y2="60.5" stroke="${t.grid}"/>
</g>
${body}
</svg>
`;
}

export function heroCard(t, { name, tagline, date }) {
  const h = 210;
  const mon = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase();
  const stamp = `${String(date.getUTCDate()).padStart(2, "0")} ${mon} ${date.getUTCFullYear()}`;
  const steps = ["github.activity", "analyze.commits", "scan.languages", "detect.deploys"];
  let x = PAD;
  const stepRow = steps
    .map((s, i) => {
      const out = `<g ${ln(3 + i)}>${check(t, x, 180)}<text x="${x + 16}" y="180" font-size="13" class="dim">${s}</text></g>`;
      x += 16 + s.length * 13 * CW + 24;
      return out;
    })
    .join("\n");

  return `${open(t, h, name)}
<g ${ln(0)}>
<text x="${PAD}" y="42" font-size="14" class="dim">~/profile <tspan class="acc">›</tspan> <tspan fill="${t.fg}">agent run --user ${esc(name.toLowerCase().replace(/\s+/g, "-"))}</tspan></text>
<text x="${W - PAD}" y="42" font-size="13" text-anchor="end" class="dim">${stamp}</text>
<line x1="${PAD}" y1="60.5" x2="${W - PAD}" y2="60.5" stroke="${t.grid}"/>
</g>
<text ${ln(1, "b")} x="${PAD - 3}" y="118" font-size="48">${esc(name)}</text>
<text ${ln(2, "dim cap")} x="${PAD}" y="146" font-size="13">${esc(tagline)}</text>
${stepRow}
<rect class="cur" x="${x}" y="168" width="8" height="15" fill="${t.accent}"/>
</svg>
`;
}

export function statsCard(t, s) {
  const h = 300;
  const items = [
    ["CONTRIBUTIONS", fmt(s.contributions)],
    [`IN ${s.year}`, fmt(s.thisYear)],
    ["REPOSITORIES", fmt(s.repoTotal)],
    ["CONTRIBUTED TO", fmt(s.contributedTo)],
    ["LANGUAGES", fmt(s.languageCount)],
  ];
  const colW = (W - 2 * PAD) / items.length;
  const metrics = items
    .map(
      ([label, value], i) => `<g ${ln(1 + i)}>
<text x="${PAD + i * colW}" y="116" font-size="36" class="b">${esc(value)}</text>
<text x="${PAD + i * colW + 1}" y="138" font-size="11" class="dim cap">${esc(label)}</text>
</g>`,
    )
    .join("\n");

  const top = 196;
  const base = 268;
  const max = Math.max(...s.weekly, 1);
  const peak = s.weekly.indexOf(max);
  const pitch = (W - 2 * PAD) / s.weekly.length;
  const bw = Math.max(2, pitch - 5);
  const bars = s.weekly
    .map((v, i) => {
      const x = (PAD + i * pitch).toFixed(1);
      if (!v) return `<rect x="${x}" y="${base - 1}" width="${bw.toFixed(1)}" height="1" fill="${t.grid}"/>`;
      const bh = Math.max(2, (v / max) * (base - top));
      return `<rect x="${x}" y="${(base - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${i === peak ? t.accent : t.fg}" opacity="${i === peak ? 1 : 0.55}"/>`;
    })
    .join("");

  return frame(t, {
    h,
    title: "GitHub activity",
    call: "github.activity",
    args: `{ since: ${s.since} }`,
    status: "done",
    body: `${metrics}
<g ${ln(6)}>
<text x="${PAD}" y="180" font-size="12" class="dim">weekly · last 52 wk · <tspan fill="${t.fg}">${num(s.lastYear)}</tspan> events</text>
<text x="${W - PAD}" y="180" font-size="12" text-anchor="end" class="dim">peak <tspan fill="${t.fg}">${max}</tspan>/wk</text>
</g>
<g ${ln(7)}>${bars}
<line x1="${PAD}" y1="${base + 0.5}" x2="${W - PAD}" y2="${base + 0.5}" stroke="${t.grid}"/></g>`,
  });
}

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const hh = (h) => `${String(h).padStart(2, "0")}:00`;

export function timeCard(t, { grid, timeZone }) {
  const hours = Array.from({ length: 24 }, (_, i) => grid.reduce((s, row) => s + row[i], 0));
  const days = grid.map((row) => row.reduce((s, v) => s + v, 0));
  const total = days.reduce((s, v) => s + v, 0) || 1;
  const maxCell = Math.max(...grid.flat(), 1);
  const peakHour = hours.indexOf(Math.max(...hours));
  const busiest = days.indexOf(Math.max(...days));
  const after = grid.reduce(
    (s, row, d) => s + row.reduce((a, v, hr) => a + (d >= 5 || hr < 9 || hr >= 18 ? v : 0), 0),
    0,
  );
  const tz = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
    .formatToParts(new Date())
    .find((p) => p.type === "timeZoneName").value;

  const gx = PAD + 44;
  const gy = 86;
  const px = (W - PAD - gx) / 24;
  const py = 22;
  const cw = px - 4;
  const ch = py - 4;
  const rows = grid
    .map((row, d) => {
      const cells = row
        .map((v, hr) => {
          const x = (gx + hr * px).toFixed(1);
          const y = gy + d * py;
          return v
            ? `<rect x="${x}" y="${y}" width="${cw.toFixed(1)}" height="${ch}" rx="1" fill="${t.cell}" opacity="${(0.15 + 0.85 * Math.pow(v / maxCell, 0.6)).toFixed(2)}"/>`
            : `<rect x="${(gx + hr * px + 0.5).toFixed(1)}" y="${y + 0.5}" width="${(cw - 1).toFixed(1)}" height="${ch - 1}" rx="1" fill="none" stroke="${t.grid}"/>`;
        })
        .join("");
      return `<g ${ln(1 + d)}><text x="${PAD}" y="${gy + d * py + 13}" font-size="11" class="dim">${DAYS[d]}</text>${cells}</g>`;
    })
    .join("\n");
  const axisY = gy + 7 * py + 12;
  const axis = Array.from({ length: 8 }, (_, i) => i * 3)
    .map((hr) => `<text x="${(gx + hr * px).toFixed(1)}" y="${axisY}" font-size="11" class="dim">${String(hr).padStart(2, "0")}</text>`)
    .join("");
  const sumY = axisY + 44;
  const h = sumY + 30;

  return frame(t, {
    h,
    title: "Commits by time of day",
    call: "analyze.commits",
    args: `{ by: [weekday, hour], tz: ${tz} }`,
    status: `${num(total)} commits`,
    body: `${rows}
<g ${ln(8)}>${axis}</g>
<line ${ln(9)} x1="${PAD}" y1="${sumY - 24.5}" x2="${W - PAD}" y2="${sumY - 24.5}" stroke="${t.grid}"/>
<text ${ln(9, "dim")} x="${PAD}" y="${sumY}" font-size="14"><tspan class="acc">→</tspan> peak <tspan class="b" fill="${t.fg}">${hh(peakHour)}</tspan>  ·  busiest <tspan class="b" fill="${t.fg}">${DAYS[busiest]}</tspan>  ·  <tspan class="b" fill="${t.fg}">${Math.round((after / total) * 100)}%</tspan> after hours</text>`,
  });
}

const DEST = {
  Cloudflare: { kind: "edge", color: ["#f38020", "#e06a00"] },
  Vercel: { kind: "edge", color: [null, null] },
  Netlify: { kind: "edge", color: ["#00c7b7", "#00968a"] },
  Firebase: { kind: "cloud", color: ["#ffca28", "#e09400"] },
  "GitHub Pages": { kind: "static", color: [null, null] },
  "Fly.io": { kind: "cloud", color: ["#a78bfa", "#7c3aed"] },
  Kubernetes: { kind: "cluster", color: ["#5b8def", "#326ce5"] },
  Docker: { kind: "container", color: ["#2496ed", "#1d7fc4"] },
  iOS: { kind: "mobile", color: [null, null] },
  Android: { kind: "mobile", color: ["#3ddc84", "#1ea362"] },
};

export function uplinkCard(t, { targets, repoTotal }) {
  const top = 98;
  const pitch = 30;
  const h = top + (targets.length - 1) * pitch + 34;
  const max = Math.max(...targets.map(([, c]) => c), 1);
  const segs = 10;
  const mx = 470;

  const rows = targets
    .map(([name, count], i) => {
      const y = top + i * pitch;
      const d = DEST[name] ?? { kind: "", color: [null, null] };
      const color = d.color[t === THEMES.dark ? 0 : 1] ?? t.fg;
      const lit = Math.max(1, Math.round((count / max) * segs));
      const meter = Array.from(
        { length: segs },
        (_, k) => `<rect x="${mx + k * 16}" y="${y - 10}" width="12" height="10" fill="${k < lit ? t.fg : t.grid}" opacity="${k < lit ? 0.8 : 1}"/>`,
      ).join("");
      return `<g ${ln(1 + i)}>
${check(t, PAD, y)}
<rect x="${PAD + 20}" y="${y - 9}" width="8" height="8" fill="${color}"/>
<text x="${PAD + 38}" y="${y}" font-size="15">${esc(name)}</text>
<text x="300" y="${y}" font-size="12" class="dim">${d.kind}</text>
${meter}
<text x="${W - PAD}" y="${y}" font-size="14" text-anchor="end" class="b">${count}<tspan class="dim" font-weight="400"> repo${count > 1 ? "s" : ""}</tspan></text>
</g>`;
    })
    .join("\n");

  return frame(t, {
    h,
    title: "Deploy targets",
    call: "detect.deploys",
    args: `{ repos: ${repoTotal} }`,
    status: `${targets.length} targets`,
    body: rows,
  });
}

const SHORT = { "Objective-C": "Obj-C", "Jupyter Notebook": "Jupyter", "Vim Script": "Vim" };

export function languagesCard(t, { entries, colors, repoCount, repoTotal }) {
  const top = 98;
  const pitch = 30;
  const h = top + (entries.length - 1) * pitch + 34;
  const total = entries.reduce((sum, [, v]) => sum + v, 0);
  const max = Math.max(...entries.map(([, v]) => v));
  const bx = 220;
  const bw = 400;

  const rows = entries
    .map(([name, v], i) => {
      const y = top + i * pitch;
      const color = name === "Other" ? t.grid : colors.get(name) ?? t.grid;
      const pct = ((v / total) * 100).toFixed(1);
      const repos = repoCount.get(name);
      const fill = Math.max(2, (v / max) * bw);
      return `<g ${ln(1 + i)}>
<rect x="${PAD}" y="${y - 9}" width="8" height="8" fill="${color}"/>
<text x="${PAD + 18}" y="${y}" font-size="15">${esc(SHORT[name] ?? name)}</text>
<rect x="${bx}" y="${y - 8}" width="${bw}" height="6" fill="${t.grid}"/>
<rect x="${bx}" y="${y - 8}" width="${fill.toFixed(1)}" height="6" fill="${i === 0 ? t.accent : t.fg}" opacity="${i === 0 ? 1 : 0.7}"/>
<text x="700" y="${y}" font-size="14" text-anchor="end" class="b">${pct}<tspan class="dim" font-weight="400">%</tspan></text>
<text x="${W - PAD}" y="${y}" font-size="12" text-anchor="end" class="dim">${repos ? `${repos} repo${repos > 1 ? "s" : ""}` : "—"}</text>
</g>`;
    })
    .join("\n");

  return frame(t, {
    h,
    title: "Most used languages",
    call: "scan.languages",
    args: `{ repos: ${repoTotal}, by: bytes }`,
    status: "done",
    body: rows,
  });
}
