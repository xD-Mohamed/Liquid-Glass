# Liquid Glass — Repository Guide

- Package root is `src/index.ts`: **one canonical `Glass*` export per UI type** with JSDoc group comments compiled into `dist/index.d.ts`. Do NOT re-add `GlassWebGL*` aliases, `kit`/`ui` duplicate namespaces, or retired v4.5.1 components.
- `src/kit/` is the primary WebGL2 component suite (including `glass-tab-bar.tsx` built on `GlassLayer` + `GlassLens` with optional detached Search droplet, `glass-swipe-list.tsx`, `glass-thinking-orbs.tsx`, and optical `Checkbox`/`Switch`/`RangeSlider`). Utilities compile without preflight via `npm run build:kit-css`.
- `src/glisse/` holds ONLY `toolbar.tsx`, `sidebar.tsx`, `context-menu.tsx`, `progress.tsx`, `spinner.tsx`, internal `button.tsx`, `glass.tsx`, `status.css`, `styles.css`, and active `internal/*`.
- `src/components/` keeps ONLY `GlassComposer`, `GlassSheet`, `GlassEffect`, `GlassEffectContainer`, and `internal/`.
- `src/styles/all.css` and `src/index.ts` directly import all 7 CSS files so Next.js Turbopack/Webpack never tree-shake styles. `src/styles/kit.css` builds the optional lighter `@xd-mohamed/liquid-glass/styles/kit.css` (`dist/kit.css`) for kit + `GlassSheet` + `GlassProgress`/`GlassSpinner` consumers.
- `npm run build` runs `tsup` (CJS + DTS + `dist/index.css`) followed by `scripts/build-esm.mjs` (preserved-module ESM in `dist/esm/**/*.mjs` + `dist/index.mjs` barrel + GLSL comment stripping + `dist/kit.css`) so bundlers tree-shake unused components and `@ui-sdk` subpackages cleanly.
- Unified 6-tab Lab lives in `demo/app/lab/{page,Kit}.tsx` (`Buttons & Tabs`, `Navigation`, `Controls`, `Overlays & Menus`, `Cards & Motion`, `Media & Pickers`). `scripts/lab.mjs` outputs `demo/out/Liquid-Glass.html`.
- Keep `llms.txt` and `docs/AI-GUIDE.md` aligned with `src/index.ts`. Keep `LICENSE` and `THIRD_PARTY_NOTICES.md` intact.
- Keep `"jsx": "react"` in root `tsconfig.json` for React 17 ESM compatibility.
- Build order: `npm run build:kit-css && npm run typecheck && npm run build && npm run site:build && npm run lab` (`lab` runs last because `site:build` overwrites `demo/out/`).
- Verification: `npm test` + Playwright (`tests/universal.browser.mjs`, `tests/composer.browser.mjs`) across `chromium`, `firefox`, and `webkit`.
