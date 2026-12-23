# Liquid Glass for React

Universal Liquid Glass UI library for React & Next.js (`@xd-mohamed/liquid-glass` v5.1.0) — **one canonical `Glass*` component per UI type**, powered by a shared WebGL2 refraction engine with clean fallbacks for Chrome, Safari, Firefox, and Android.

[AI Developer Guide](docs/AI-GUIDE.md) · [llms.txt](llms.txt) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Development](#development)

## Quick Start

```bash
npm install git+https://github.com/xD-Mohamed/Liquid-Glass.git
```

Import the single stylesheet once at your app root (works with Next.js Turbopack, Vite, Webpack, and React 17–19):

```tsx
import {
  GlassButton,
  GlassTabBar,
  GlassSwitch,
  GlassCard,
  GlassSwipeList,
} from '@xd-mohamed/liquid-glass';
import '@xd-mohamed/liquid-glass/styles.css';
```

## Component Library (One Canonical Export Per Type)

| Role | Exports |
| --- | --- |
| **Buttons & Actions** | `GlassButton`, `GlassActionButton`, `GlassButtonGroup` (`*Item`, `*Separator`, `*Text`), `GlassSlideToConfirm` |
| **Navigation & Bars** | `GlassTabBar` (heavy liquid `GlassLens` + optional detached morphing Search droplet), `GlassToolbar`, `GlassToolbarTitle`, `GlassSidebar*`, `useGlassSidebar` |
| **Tabs & Counters** | `GlassTabs`, `GlassCounter`, `GlassLens` |
| **Form Controls** | `GlassCheckbox`, `GlassSwitch`, `GlassSlider`, `GlassSelect`, `GlassInput`, `GlassInputError`, `GlassSearch`, `GlassComposer`, `GlassIcon` |
| **Overlays & Menus** | `GlassDialog*`, `GlassPopover*`, `GlassMenu*`, `GlassDropdownMenu*`, `GlassContextMenu`, `GlassSheet`, `GlassToaster`, `GlassToast*`, `createToaster`, `toast`, `GlassAccordion*` |
| **Cards, Lists & Status** | `GlassCard`, `GlassBadge`, `GlassSwipeList` (5 exits: `liquid`, `particles`, `slide`, `scale`, `fold`), `GlassThinkingOrbs` (9 states), `GlassProgress`, `GlassSpinner` |
| **Media & Pickers** | `GlassCarousel*`, `GlassDateReel` |
| **Primitives & Engine** | `GlassLayer`, `GlassEffect`, `GlassProvider`, `GlassEffectContainer`, `GlassEffectItem`, `GlassEffectUnion`, `GlassBackgroundExtension`, `followGlass`, `sweepPage`, `gatherPage`, `setGlassQuality`, `setGlassTempo` |

## Interactive Lab

```bash
npm ci
npm run site   # http://localhost:3000/lab
npm run lab    # network-free single-file preview → demo/out/Liquid-Glass.html
```

Six focused tabs mount one category at a time:

1. **Buttons & Tabs** — `GlassButton`, `GlassActionButton`, `GlassButtonGroup`, `GlassTabs` + `GlassCounter`, `GlassBadge`, `GlassSlideToConfirm`
2. **Navigation** — `GlassTabBar` (live Search ON/OFF droplet, `+ Tab` / `- Tab` customizer, `both`/`icon`/`text` modes), `GlassToolbar`, `GlassSidebar`
3. **Controls** — `GlassCheckbox`, `GlassSwitch`, `GlassSlider`, `GlassSelect`, `GlassInput`, `GlassSearch`, `GlassComposer`
4. **Overlays & Menus** — `GlassDialog`, `GlassPopover`, `GlassMenu`, `GlassDropdownMenu`, `GlassContextMenu`, `GlassSheet`, `GlassToaster`, `GlassAccordion`
5. **Cards & Motion** — `GlassCard`, `GlassSwipeList`, `GlassThinkingOrbs`, `GlassProgress`, `GlassSpinner`
6. **Media & Pickers** — `GlassCarousel`, `GlassDateReel`

## AI Tooling

- [`llms.txt`](llms.txt) — concise package index shipped in npm `"files"`.
- [`docs/AI-GUIDE.md`](docs/AI-GUIDE.md) — copy-paste TSX examples, prop tables, and golden rules.
- Full JSDoc comments across `src/index.ts` → compiled directly into `dist/index.d.ts`.

## Architecture & Performance

- **Shared WebGL2 engine (`src/kit/engine.ts`)** — one offscreen context renders SDF refraction, dispersion, and rim lighting across mounted `GlassLayer` surfaces, with `webglcontextlost`/`webglcontextrestored` recovery.
- **Responsive lifecycle** — DPR capped at `<= 2`, `IntersectionObserver` + `document.hidden` + `prefers-reduced-motion` pausing.
- **Cross-browser rendering** — clean optics across Chrome, Safari, Firefox, and Android without broken SVG filters.
- **Preserved-module ESM tree-shaking (`dist/esm/` + `dist/index.mjs`)** — every component and `@ui-sdk` dependency stays in its own side-effect-free ES module so bundlers (esbuild, Vite, Rollup, Webpack, Turbopack) ship only the components you actually import and split lazy pages cleanly.
- **Scoped CSS (`src/styles/all.css` & `src/styles/kit.css`)** — Tailwind v4 utilities compiled without preflight plus `.gl-*` isolation. Use `@xd-mohamed/liquid-glass/styles.css` for the full suite, or `@xd-mohamed/liquid-glass/styles/kit.css` for the lighter kit + `GlassSheet` + `GlassProgress`/`GlassSpinner` stylesheet.
- **Theming** — supports both `data-theme="dark" | "light"` and `.dark` / `.light` selectors.

> Automated checks run on headless Chromium, Firefox, and WebKit (including 430px mobile touch emulation). Physical iPhone and Android devices should be checked for hardware GPU, thermal, and touch characteristics.

## Development

```text
src/
  index.ts        Canonical v5.0.0 public API (one Glass* per UI type + JSDoc)
  kit/            WebGL2 optical engine, components, GlassTabBar, SwipeList & ThinkingOrbs
  glisse/         Pruned macOS/iOS 26 extras (Toolbar, Sidebar, ContextMenu, Progress, Spinner)
  components/     Core GlassComposer, GlassSheet, GlassEffect & GlassEffectContainer
  engine/         CPU/SVG refraction engine, springs, quality & haptics
  styles/         base.css + combined all.css entry
demo/             Next.js docs site and unified 6-tab Lab
docs/             AI-GUIDE.md, SwiftUI.md, Controls.md
tests/            Unit tests and 3-browser Playwright suites
```

```bash
npm run build:kit-css   # compile src/kit/utilities.input.css → src/kit/kit-utilities.css
npm run typecheck       # tsc across src/ and demo/
npm run build           # library bundle (ESM, CJS, DTS, CSS) → dist/
npm run site:build      # static export → demo/out/
npm run lab             # network-free lab → demo/out/Liquid-Glass.html
npm test                # Node unit tests
```

## License

MIT © 2026 xD-Mohamed. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for MIT and Apache-2.0 attributions. Not affiliated with Apple Inc.
