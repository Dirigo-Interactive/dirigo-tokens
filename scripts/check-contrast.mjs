// Fails (exit 1) if any declared pair misses its WCAG threshold in any theme.
// Text pairs: 4.5:1 (SC 1.4.3). UI pairs: 3:1 (SC 1.4.11).
// High-contrast theme is held to 7:1 text (SC 1.4.6) and 4.5:1 UI.
import { THEMES, load, resolve, contrast } from "./lib.mjs";

const primitives = load("primitives.json");
const { pairs } = load("contrast-pairs.json");
const MIN = {
  default: { text: 4.5, ui: 3 },
  "high-contrast": { text: 7, ui: 4.5 },
};

let failures = 0;
for (const theme of THEMES) {
  const tree = load(`theme.${theme}.json`);
  const min = MIN[theme] ?? MIN.default;
  const rows = [];
  for (const p of pairs) {
    if (p.themes && !p.themes.includes(theme)) continue;
    const fg = resolve(`{color.${p.fg}}`, [tree, primitives]);
    const bg = resolve(`{color.${p.bg}}`, [tree, primitives]);
    const ratio = contrast(fg, bg);
    const need = min[p.kind];
    const ok = ratio >= need;
    if (!ok) failures++;
    rows.push(`${ok ? "pass" : "FAIL"}  ${ratio.toFixed(2).padStart(5)} / ${need}  ${p.fg} (${fg}) on ${p.bg} (${bg})`);
  }
  console.log(`\n${theme}\n${"-".repeat(theme.length)}\n${rows.join("\n")}`);
}
console.log(failures ? `\n${failures} pair(s) failed.` : "\nAll pairs pass.");
process.exit(failures ? 1 : 0);
