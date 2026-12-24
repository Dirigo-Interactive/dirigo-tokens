# Dirigo design tokens

Color, type, spacing and component styles for Dirigo tools (pdffer first), built for
React Aria Components and plain CSS. One web codebase covers browser, Electron and
Capacitor, so one stylesheet covers all three.

- [Figma](https://www.figma.com/design/MHLUsIdASaOZJ0o24tFynL/DI-color-palettes-v2?node-id=0-1&t=WQON4LJDJ543ZU35-1)
- [PDF](DI_color_palettes.pdf)


![Color palette](DI_color_palettes.jpg)

## What's here

| Path | What it is |
|---|---|
| `tokens/primitives.json` | Raw palette, type, spacing, radius, sizes, motion (W3C design tokens format) |
| `tokens/theme.light.json`, `theme.dark.json`, `theme.high-contrast.json` | Semantic tokens. Same names in every theme, pointing at different primitives |
| `tokens/surface.brand.json`, `surface.blue.json` | Overrides for the dark navy and blue bands, applied inside `[data-surface]` in every theme |
| `tokens/contrast-pairs.json` | Every foreground and background pairing the components use, checked on each build |
| `scripts/build.mjs` | Builds `dist/tokens.css` and resolved JSON per theme. No dependencies |
| `scripts/check-contrast.mjs` | Fails if any pair misses WCAG contrast in any theme |
| `css/base.css` | Fonts, body type, links, focus fallback, skip link, reduced motion, forced colors |
| `css/components.css` | Styles for React Aria Components, keyed to their data attributes |
| `css/content.css` | Optional. Sections, cards and patterns for websites and service pages |
| `fonts/` | Open Sans (OFL), the same files as the print collateral system |
| `preview.html` | Contrast table, palette, overlays on a sample PDF page, and components in all three themes. Rebuilt by `npm run build` |
| `dist/contrast-table.json` | The contrast table's numbers: lowest ratio and rating for every pair of steps |
| `preview/template.html`, `scripts/build-preview.mjs` | Static demo markup and the script that fills in styles, swatches and contrast |

## Use it

```bash
npm run build                    # writes dist/tokens.css and preview.html
npm run check                    # exits 1 on any failure; run it in CI
```

```js
import "dirigo-tokens/dist/tokens.css";
import "dirigo-tokens/css/base.css";
import "dirigo-tokens/css/components.css";
```

```jsx
import { Button, TextField, Label, Input, FieldError, Text } from "react-aria-components";

<Button data-variant="primary" onPress={runCheck}>Run check</Button>

<TextField isRequired>
  <Label>Document title</Label>
  <Input />
  <Text slot="description">Shown as the PDF title in assistive tech.</Text>
  <FieldError />
</TextField>
```

Button variants: none (secondary), `primary`, `danger`, `quiet`. Notices and badges take
`data-tone="success" | "warning" | "danger"` (no tone means info).

Checkbox and Switch need a small inner element, as in the React Aria docs:

```jsx
<Checkbox>
  <div className="checkbox" aria-hidden="true">
    <svg viewBox="0 0 18 18"><polyline points="1 9 7 14 15 4" /></svg>
  </div>
  Tagged
</Checkbox>

<Switch><div className="indicator" />Auto-save</Switch>
```

## Content components

`css/content.css` styles page content rather than app controls, so it's a separate file.
Load it after `components.css`:

```js
import "dirigo-tokens/css/content.css";
```

This package is CSS only. React wrappers that produce the right markup, with live examples and
guidance, are in the `dirigo-react-aria-demo` repo (`src/ui/` and `patterns.html`).

| Class | Use it for |
|---|---|
| `.di-hero`, `.di-section`, `.di-container`, `.di-split`, `.di-prose` | Page structure. Set `data-surface`, `data-align="center"` or `data-layout="aside"` on a section |
| `.di-btn`, `.di-actions` | Links that look like buttons: `data-variant="gold"`, `"outline"` or `"white"` |
| `.di-card`, `.di-card-grid` | Cards: `data-variant="outline"`, `"raised"`, `"tint"` or `"brand"` (add `data-surface="brand"` too). Add `data-link` and a `.di-card-link` title for a whole-card link |
| `.di-choices`, `.di-choice` | Radio and checkbox options shown as cards |
| `.di-link-grid`, `.di-onpage` | Related links and jump links |
| `.di-facts`, `.di-checklist`, `.di-steps`, `.di-buildup`, `.di-roadmap`, `.di-compare` | Explaining a service |
| `.di-testimonial`, `.di-callout`, `.di-panel`, `.di-faq`, `.di-severity`, `.di-chips` | Proof and detail |

### Surfaces

Set `data-surface` to `canvas`, `subtle`, `tint`, `brand` (navy) or `blue`. Brand and blue stay
dark in every theme and replace the semantic tokens for whatever is inside, so cards, links,
form controls and notices work on them without special variants. The contrast check covers
every pair again on both bands. Set overlays such as dialogs outside a band, not in it.

## Overlays on PDF pages

pdffer draws on top of pages it doesn't control, so these tokens and classes handle unknown
backgrounds:

* **Categories:** eight hues (blue, purple, teal, green, yellow, orange, red, gray) for tag types,
  reading order and, later, charts. Each has a `stroke` (step 60), a `label` background and an
  `on-label` text color. Suggested mapping: heading blue, paragraph gray, figure purple,
  table teal, list green, link orange, form field yellow, artifact or error red.
* **Never color alone:** every category has its own line style (solid, dashed, dotted, double),
  and boxes always carry a text label. Equal-lightness colors merge for people with color
  blindness, so the label and line style are what make them distinguishable (WCAG 1.4.1).
* **Halo edges:** strokes sit between a white outer halo and a dark inner halo. One of the two
  always has at least 3:1 against whatever is on the page, and the stroke has 3:1 against both.
* **Two-tone focus:** `.di-focus-on-content` (and focused `.di-overlay`) uses a light ring plus a
  dark ring, so focus shows on thumbnails, photos and dark pages (WCAG 2.4.11 and 2.4.13).
* **Search and selection:** `.di-search-hit` for matches, `[data-current]` for the current one,
  and `::selection` in pdf.js's `.textLayer`. Black page text keeps 4.5:1 under all of them.
* **Scrim:** modal backdrops use `--di-color-overlay-scrim`.

```html
<div class="di-overlay" data-category="purple" style="left:22px;top:84px;width:316px;height:116px">
  <span class="di-overlay-label">Figure: aerial photo</span>
  <span class="di-overlay-order">2</span>
</div>
```

Add `data-selected` for the selected box and `data-line="dashed"` (etc.) to override a
category's default line style.

## Themes

The app follows the OS by default: dark mode, and "Increase contrast" on macOS and iOS.
To let people choose in settings, set the theme on `<html>`:

```js
document.documentElement.dataset.theme = "dark"; // "light" | "dark" | "high-contrast"
```

Windows High Contrast (forced colors) is handled separately in both stylesheets, so
the system palette wins there.

Dense desktop panels can set `data-density="compact"` on a container to drop controls
from 44px to 32px tall. Keep at least 24px between targets (WCAG 2.5.8).

## Contrast rules the check enforces

* Text pairs: 4.5:1 in light and dark, 7:1 in high contrast. Translucent highlights are
  composited onto white page paper before measuring.
* UI pairs (borders, focus ring, control boundaries): 3:1 in light and dark, 4.5:1 in high contrast.
* Halo pairs: overlay strokes need 3:1 against both halos, and the halo pair needs 3:1 against
  sample page colors (white, mid gray, black, navy, yellow, green).
* Brand and blue surfaces: the same pairs and thresholds, in all three themes.
* Disabled states are not checked (WCAG exempts them) but are kept readable.

If you add a component that puts text on a new background, add the pair to
`contrast-pairs.json` first. The build won't catch a pairing it doesn't know about.

## Contrast table

The table compares every color, not just grays. Each row and column is a step, standing for all
eight colors at that step, so each cell covers 64 color pairs: the 70 and 10 cell includes Blue 70
on Red 10, Teal 70 on Yellow 10, and so on. Because every ramp shares one lightness ladder, the
pairs in a cell differ by about 0.2:1 at most and always get the same rating. Each cell shows the
lowest ratio. The preview build fails if a color change ever splits a cell across two ratings.

Quick reads: steps 70 to 100 are AA text on steps 0 to 20; steps 80 to 100 are AA text on steps
0 to 40; step 60 on light backgrounds is for icons, borders and large text only.

## Palette notes (v2)

* Source: the "DI color palettes" Figma file. Blue 80 (`#0a3d86`) and Blue 90 (`#002253`) are
  the brand colors and are unchanged. Blue 10 to 70 are the Figma values too.
* Every other ramp is rebuilt to match blue's lightness at each step. The same step number has
  the same contrast in every color (step 60 is 4.4:1 on white in blue, green, yellow, red and gray),
  so swapping hues never breaks contrast.
* Red and yellow are less saturated than v1, to sit closer to blue. Green holds one hue instead of
  drifting toward teal. Grays are tinted slightly toward the navy hue.
* Blue 100 is a little darker than in Figma so there is a real step after Blue 90.
* Purple, teal and orange were added for overlay categories, on the same lightness ladder.
* Translucent colors (scrim, search highlights, selection) live under `color.alpha` as 8-digit hex.
* Gold (`#fcb700`) and cream (`#f5efe6`) are separate tokens taken from the print collateral system.
  The harmonized yellow ramp can't hold bright gold at a mid step, so gold lives on its own.
* v1 values are kept in git history.

## Brand rules carried over from print

* Gold is a fill or accent only. Never text, never a link color. Dark text on a gold fill is
  fine (10.2:1 with Gray 100).
* Yellow below 60 is never text on white.
* Status is never color alone: notices start with a word ("Error:", "Saved."), field
  errors have an icon, selected rows have an edge bar, selected options have a check mark.

## What this does not cover

The contrast check is static. It does not replace testing the built app with a keyboard,
VoiceOver, TalkBack, NVDA, 200% zoom, large system text, and Windows High Contrast. The
PDF viewing and tagging surface (pdf.js layers, canvas overlays) needs its own work; these
styles only cover the controls around it.

The tightest margin is the dark theme input border on `bg.subtle` (3.54:1).
