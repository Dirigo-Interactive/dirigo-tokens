// Shared helpers: load DTCG token files, resolve {references}, flatten to CSS names.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const THEMES = ["light", "dark", "high-contrast"];

// Dark bands that override the theme for whatever is on them. blue builds on brand.
export const SURFACES = { brand: ["surface.brand.json"], blue: ["surface.brand.json", "surface.blue.json"] };

export const load = (name) =>
  JSON.parse(readFileSync(join(root, "tokens", name), "utf8"));

// Flatten a DTCG tree into [{ path: ["color","blue","80"], token }].
export function flatten(tree, path = []) {
  const out = [];
  for (const [key, val] of Object.entries(tree)) {
    if (key.startsWith("$")) continue;
    if (val && typeof val === "object" && "$value" in val) out.push({ path: [...path, key], token: val });
    else if (val && typeof val === "object") out.push(...flatten(val, [...path, key]));
  }
  return out;
}

export function get(tree, dotted) {
  return dotted.split(".").reduce((node, k) => node?.[k], tree);
}

// Resolve "{color.blue.80}" against one or more trees (first match wins).
export function resolve(value, trees, seen = new Set()) {
  if (typeof value !== "string" || !/^\{.+\}$/.test(value)) return value;
  const ref = value.slice(1, -1);
  if (seen.has(ref)) throw new Error(`Circular reference: ${ref}`);
  seen.add(ref);
  for (const t of trees) {
    const hit = get(t, ref);
    if (hit && "$value" in hit) return resolve(hit.$value, trees, seen);
  }
  throw new Error(`Unresolved reference: ${value}`);
}

export const cssName = (path) => "--di-" + path.map((p) => p.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()).join("-");
export const refToVar = (value) => `var(${cssName(value.slice(1, -1).split("."))})`;

export function cssValue(token) {
  const v = token.$value;
  if (token.$type === "fontFamily" && Array.isArray(v))
    return v.map((f) => (/\s/.test(f) && !f.includes("-") ? `"${f}"` : f)).join(", ");
  if (token.$type === "cubicBezier") return `cubic-bezier(${v.join(", ")})`;
  return String(v);
}

// WCAG 2.x relative luminance and contrast ratio.
const channel = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function luminance(hex) {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(n.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
