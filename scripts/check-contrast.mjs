// Fails (exit 1) if any declared pair misses its WCAG threshold in any theme.
// Text pairs: 4.5:1 (SC 1.4.3). UI pairs: 3:1 (SC 1.4.11).
// High-contrast theme is held to 7:1 text (SC 1.4.6) and 4.5:1 UI.
// Halo: overlay strokes on PDF pages sit between a light and dark halo; the stroke needs 3:1 against each.
import { THEMES, SURFACES, load, get, resolve, contrast } from "./lib.mjs";

// Translucent colors (8-digit hex) are composited onto `over` before measuring.
function composite(top, under) {
  const n = top.replace("#", "");
  if (n.length !== 8) return top;
  const a = parseInt(n.slice(6, 8), 16) / 255;
  const u = under.replace("#", "");
  const ch = (i) => Math.round(parseInt(n.slice(i, i + 2), 16) * a + parseInt(u.slice(i, i + 2), 16) * (1 - a));
  return "#" + [0, 2, 4].map((i) => ch(i).toString(16).padStart(2, "0")).join("");
}
// Sample page content for overlays: white paper, mid gray, black, a navy header, a yellow highlight, a photo-ish green.
const PAGE_SAMPLES = ["#ffffff", "#777777", "#000000", "#0a3d86", "#fbc958", "#3a6b35"];

const primitives = load("primitives.json");
const { pairs } = load("contrast-pairs.json");
const MIN = {
  default: { text: 4.5, ui: 3, halo: 3 },
  "high-contrast": { text: 7, ui: 4.5, halo: 3 },
};

let failures = 0;
for (const theme of THEMES) {
  const tree = load(`theme.${theme}.json`);
  const min = MIN[theme] ?? MIN.default;
  const rows = [];
  for (const p of pairs) {
    if (p.themes && !p.themes.includes(theme)) continue;
    const look = (v) => (v.startsWith("#") ? v : resolve(`{color.${v}}`, [tree, primitives]));
    let fg = look(p.fg);
    let bg = look(p.bg);
    if (p.over) bg = composite(bg, p.over);
    const ratio = contrast(fg, bg);
    const need = min[p.kind];
    const ok = ratio >= need;
    if (!ok) failures++;
    rows.push(`${ok ? "pass" : "FAIL"}  ${ratio.toFixed(2).padStart(5)} / ${need}  ${p.fg} (${fg}) on ${p.bg} (${bg})`);
  }
  // Inside a surface, recheck every pair where the surface changes at least one color.
  for (const [surface, files] of Object.entries(SURFACES)) {
    const layers = files.map((f) => load(f)).reverse();
    const changed = (v) => !v.startsWith("#") && layers.some((l) => get(l, `color.${v}`));
    const look = (v) => (v.startsWith("#") ? v : resolve(`{color.${v}}`, [...layers, tree, primitives]));
    for (const p of pairs) {
      if (p.surfaces === false || p.over || !(changed(p.fg) || changed(p.bg))) continue;
      const fg = look(p.fg), bg = look(p.bg);
      const ratio = contrast(fg, bg);
      const need = min[p.kind];
      const ok = ratio >= need;
      if (!ok) failures++;
      rows.push(`${ok ? "pass" : "FAIL"}  ${ratio.toFixed(2).padStart(5)} / ${need}  [${surface}] ${p.fg} (${fg}) on ${p.bg} (${bg})`);
    }
  }
  // The light/dark halo pair must give 3:1 against any page content.
  const hl = resolve("{color.focus.haloLight}", [tree, primitives]);
  const hd = resolve("{color.focus.haloDark}", [tree, primitives]);
  for (const sample of PAGE_SAMPLES) {
    const best = Math.max(contrast(hl, sample), contrast(hd, sample));
    const ok = best >= 3;
    if (!ok) failures++;
    rows.push(`${ok ? "pass" : "FAIL"}  ${best.toFixed(2).padStart(5)} / 3  halo pair on page content ${sample}`);
  }
  console.log(`\n${theme}\n${"-".repeat(theme.length)}\n${rows.join("\n")}`);
}
console.log(failures ? `\n${failures} pair(s) failed.` : "\nAll pairs pass.");
process.exit(failures ? 1 : 0);
