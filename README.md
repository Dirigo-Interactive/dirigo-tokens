# Dirigo design tokens

Colour, type, spacing and component styles for Dirigo tools, built for
React Aria Components and plain CSS. One web codebase covers browser, Electron and
Capacitor, so one stylesheet covers all three.

- Figma - https://www.figma.com/design/MHLUsIdASaOZJ0o24tFynL/DI-color-palettes-v2?node-id=0-1&t=WQON4LJDJ543ZU35-1
- Blue80 is primary brand color

## What's here

| Path | What it is |
|---|---|
| `tokens/primitives.json` | Raw palette, type, spacing, radius, sizes, motion (W3C design tokens format) |
| `tokens/theme.light.json`, `theme.dark.json`, `theme.high-contrast.json` | Semantic tokens. Same names in every theme, pointing at different primitives |
| `tokens/contrast-pairs.json` | Every foreground and background pairing the components use, checked on each build |
| `scripts/build.mjs` | Builds `dist/tokens.css` and resolved JSON per theme. No dependencies |
| `scripts/check-contrast.mjs` | Fails if any pair misses WCAG contrast in any theme |
| `css/base.css` | Fonts, body type, links, focus fallback, skip link, reduced motion, forced colors |
| `css/components.css` | Styles for React Aria Components, keyed to their data attributes |
| `fonts/` | Open Sans (OFL), the same files as the print collateral system |
| `preview.html` | Palette with contrast ratios, and the components in all three themes |

## Use it

```bash
node scripts/build.mjs           # writes dist/tokens.css
node scripts/check-contrast.mjs  # exits 1 on any failure; run it in CI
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

* Text pairs: 4.5:1 in light and dark, 7:1 in high contrast.
* UI pairs (borders, focus ring, control boundaries): 3:1 in light and dark, 4.5:1 in high contrast.
* Disabled states are not checked (WCAG exempts them) but are kept readable.

If you add a component that puts text on a new background, add the pair to
`contrast-pairs.json` first. The build won't catch a pairing it doesn't know about.

## Palette notes (v2)

* Source: the "DI color palettes" Figma file. Blue 80 (`#0a3d86`) and Blue 90 (`#002253`) are
  the brand colors and are unchanged. Blue 10 to 70 are the Figma values too.
* Every other ramp is rebuilt to match blue's lightness at each step. The same step number has
  the same contrast in every color (step 60 is 4.4:1 on white in blue, green, yellow, red and gray),
  so swapping hues never breaks contrast.
* Red and yellow are less saturated than v1, to sit closer to blue. Green holds one hue instead of
  drifting toward teal. Grays are tinted slightly toward the navy hue.
* Blue 100 is a little darker than in Figma so there is a real step after Blue 90.
* Gold (`#fcb700`) and cream (`#f5efe6`) are separate tokens taken from the print collateral system.
  The harmonized yellow ramp can't hold bright gold at a mid step, so gold lives on its own.
* v1 values are recorded in git history and in the before/after table in `preview.html`.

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
