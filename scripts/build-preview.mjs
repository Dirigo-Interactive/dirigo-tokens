// Builds preview.html from preview/template.html, the built CSS and the tokens.
// Run after build.mjs: `node scripts/build-preview.mjs` (npm run build does both).
// Output is a single self-contained file (fonts inlined) you can open or share.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root, load, contrast } from "./lib.mjs";

const read = (p) => readFileSync(join(root, p), "utf8");
const prim = load("primitives.json").color;

// Styles: tokens, base (with fonts inlined as data URLs) and components.
let base = read("css/base.css");
base = base.replace(/url\("\.\.\/fonts\/([^"]+)\.woff"\)/g, (_, name) => {
  const b64 = readFileSync(join(root, "fonts", `${name}.woff`)).toString("base64");
  return `url(data:font/woff;base64,${b64})`;
});
const styles = [read("dist/tokens.css"), base, read("css/components.css"), read("css/content.css")].join("\n");

const NAMES = { blue: "Blue", purple: "Purple", teal: "Teal", green: "Green", yellow: "Yellow", orange: "Orange", red: "Red", gray: "Gray", gold: "Gold", cream: "Cream" };
const CATEGORY = ["blue", "purple", "teal", "green", "yellow", "orange", "red", "gray"];
const grade = (r) => (r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA large / UI" : "under 3:1");
const ink = (h) => (contrast(h, "#000000") > contrast(h, "#ffffff") ? "#000000" : "#ffffff");
const gray100 = prim.gray["100"].$value;
const fmt = (n) => (Math.round(n * 100) / 100).toString();

// Contrast table by step. Each step stands for all eight colors at that step, so each cell
// covers 64 color pairs (fewer for white, near-white, gold and cream). Every ramp shares one
// lightness ladder, so the pairs in a cell differ by about 0.2:1 at most; the cell shows the
// lowest. The build fails if the pairs in any cell ever land in different ratings.
const STEPS = ["0", "5", "10", "20", "30", "40", "50", "60", "70", "80", "90", "100"];
const colorsAt = (s) => (s === "0" || s === "5" ? [prim.gray[s].$value] : CATEGORY.map((f) => prim[f][s].$value));
const rowsDef = [
  ...STEPS.map((s) => ({ key: s, label: s === "0" ? "0 (white)" : s === "5" ? "5 (near-white)" : s, colors: colorsAt(s) })),
  { key: "gold", label: "Gold", colors: [prim.gold.default.$value] },
  { key: "cream", label: "Cream", colors: [prim.cream.default.$value] },
];
const rating = (r) => (r >= 7 ? ["aaa", "AAA"] : r >= 4.5 ? ["aa", "AA"] : r >= 3 ? ["large", "Large/UI"] : ["fail", "Fail"]);
const matrixData = rowsDef.map((row) => ({
  key: row.key, label: row.label, colors: row.colors,
  cells: rowsDef.map((col) => {
    if (row.key === col.key) return null;
    const rs = row.colors.flatMap((x) => col.colors.map((y) => contrast(x, y)));
    const min = Math.min(...rs), max = Math.max(...rs);
    if (rating(min)[0] !== rating(max)[0]) throw new Error(`Step ${row.key} vs ${col.key}: color pairs land in different ratings`);
    return { pairs: rs.length, min: Math.round(min * 100) / 100, max: Math.round(max * 100) / 100, grade: rating(min)[0] };
  }),
}));
writeFileSync(join(root, "dist", "contrast-table.json"), JSON.stringify({ note: "Each cell covers every color pair at the two steps; min is the lowest ratio among them.", columns: rowsDef.map((r) => ({ key: r.key, colors: r.colors })), rows: matrixData.map(({ colors, ...r }) => r) }, null, 2));
const hues = (colors) => `<span class="hues" aria-hidden="true">${colors.map((h) => `<span class="sw" style="background:${h}"></span>`).join("")}</span>`;
const head = rowsDef.map((r) => `<th scope="col">${r.label}${hues(r.colors)}</th>`).join("");
const body = matrixData
  .map(
    (r) =>
      `<tr><th scope="row">${r.label}${hues(r.colors)}</th>` +
      r.cells
        .map((c) => {
          if (!c) return `<td class="self">same step</td>`;
          const [g, label] = rating(c.min);
          return `<td data-grade="${g}"><strong>${c.min.toFixed(2)}</strong>${label}</td>`;
        })
        .join("") +
      `</tr>`
  )
  .join("");
const matrix = `<div class="matrix-wrap" tabindex="0" role="region" aria-labelledby="contrast-table"><table class="matrix"><caption class="di-sr-only">Lowest contrast ratio between any color at one step and any color at another. Each step includes all eight colors; gold and cream are listed at the end.</caption><thead><tr><th scope="col">Step</th>${head}</tr></thead><tbody>${body}</tbody></table></div>`;

// Swatches for every primitive family except translucent ones.
const TAG = { "figma (brand)": "brand", "print collateral": "print accent" };
const swatches = Object.entries(prim)
  .filter(([fam]) => fam !== "alpha")
  .map(([fam, stepsObj]) => {
    const cells = Object.entries(stepsObj)
      .map(([k, t]) => {
        const h = t.$value;
        const w = contrast(h, "#ffffff");
        const d = contrast(h, gray100);
        const tag = TAG[t.$extensions?.["com.dirigo"]?.source];
        const name = k === "default" ? NAMES[fam] : `${NAMES[fam]} ${k}`;
        return `<li><span class="chip" style="background:${h};color:${ink(h)}" aria-hidden="true">Aa</span><span class="meta"><strong>${name}</strong>${tag ? ` <span class="new">${tag}</span>` : ""}<br><code>${h}</code><br>White ${fmt(w)}:1 (${grade(w)})<br>Gray 100 ${fmt(d)}:1 (${grade(d)})</span></li>`;
      })
      .join("");
    return `<section aria-labelledby="h-${fam}"><h3 id="h-${fam}">${NAMES[fam]}</h3><ul class="swatches">${cells}</ul></section>`;
  })
  .join("");

// Overlay legend: suggested pdffer mapping, matching the CSS defaults.
const LEGEND = [
  ["blue", "Heading", "solid"], ["gray", "Paragraph", "double"], ["purple", "Figure", "dashed"], ["teal", "Table", "dotted"],
  ["green", "List", "double"], ["orange", "Link", "dotted"], ["yellow", "Form field", "solid"], ["red", "Artifact or error", "dashed"],
];
const legend =
  `<ul class="legend">` +
  LEGEND.map(
    ([c, label, line]) =>
      `<li><span class="di-overlay" data-category="${c}" style="position:relative;display:inline-block;width:2.5rem;height:1.25rem" aria-hidden="true"></span> ${label} <span class="muted">(${c}, ${line} line)</span></li>`
  ).join("") +
  `</ul>`;

// Content components in each theme, on the page and on both dark bands.
const contentDemo = (theme, name) => {
  const block = (surface) => {
    const id = `c-${theme}-${surface}`;
    return `<div data-surface="${surface}" class="surface"><p class="di-eyebrow">Small label</p><h4 class="di-section-title" id="${id}">${surface[0].toUpperCase()}${surface.slice(1)} surface</h4>
<p class="di-section-lead">Lead text with a <a href="#${id}">plain link</a>.</p>
<div class="di-actions"><a class="di-btn" data-variant="gold" href="#${id}">Main action</a><a class="di-btn" data-variant="outline" href="#${id}">Second action</a></div>
<ul class="di-card-grid"><li class="di-card"><div class="di-card-body"><div class="di-card-text"><h5 class="di-card-title">Card</h5><p>Text on a card.</p></div></div></li></ul>
<ol class="di-steps"><li><span class="di-step-num" aria-hidden="true">1</span><div class="di-step-body"><h5 class="di-item-title">First step</h5><p>What happens.</p></div></li><li><span class="di-step-num" aria-hidden="true">2</span><div class="di-step-body"><h5 class="di-item-title">Second step</h5><p>What happens next.</p></div></li></ol>
<div class="di-notice" data-tone="success"><strong>Saved.</strong> Status colors work here too.</div></div>`;
  };
  return `<section class="demo" data-theme="${theme}" aria-labelledby="ct-${theme}"><h3 id="ct-${theme}">${name}</h3>${["canvas", "tint", "brand", "blue"].map(block).join("")}</section>`;
};
const content = `<div class="themes">${contentDemo("light", "Light")}${contentDemo("dark", "Dark")}${contentDemo("high-contrast", "High contrast")}</div>`;

const html = read("preview/template.html")
  .replace("{{STYLES}}", () => styles)
  .replace("{{SWATCHES}}", () => swatches)
  .replace("{{CONTENT}}", () => content)
  .replace("{{LEGEND}}", () => legend)
  .replace("{{MATRIX}}", () => matrix);
if (/\{\{[A-Z]+\}\}/.test(html)) throw new Error("Unfilled placeholder in preview template");
writeFileSync(join(root, "preview.html"), html);
console.log("Built preview.html");
