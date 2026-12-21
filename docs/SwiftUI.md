# Liquid Glass on the web

This is an independent React implementation. The optical model, timing curves and component names in this library are design choices. Apple publishes behavior and APIs, not its compositor or shader source.

![Before and after. Capsule, pressed tab and circular glass with the same background.](comparison.png)

Open the [controls guide](Controls.md) for the composer, menu, picker, hover effects, badges, sliders and detents. Run `npm run lab` and open `demo/out/Liquid-Glass.html` for the network-free preview.

## SwiftUI feature map


| Apple reference | React usage | Behavior and limits |
| --- | --- | --- |
| [Glass](https://developer.apple.com/documentation/swiftui/glass) and [glassEffect](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views) | `<GlassEffect variant="regular">` | Defaults to an interactive capsule. The glass variant aliases regular. Tinted uses the accent unless a tint is supplied. `clear` reduces frosting. `identity` removes paint and disables the optical hooks while retaining the content. |
| Shape | `shape="rounded" radius={26}` | Also `circle`, `ellipse`, `rectangle` and `capsule`. Give a circle one dimension. `clip` accepts a CSS clip path for the painted layers. An arbitrary clip still bends rays as a rounded box. |
| Tint and [interactive material](https://developer.apple.com/videos/play/wwdc2025/219/) | `tint="#188cff" tintStrength={.4} interactive` | A spot of light tracks the pointer. The outline stretches on drag and settles on release. Use semantic controls for actions. |
| Glass and prominent button styles | `<GlassButton variant="glassProminent" tint="#075bd8">Save</GlassButton>` | `glass`, `clear`, `glassProminent`, `identity` and the original tinted, filled and destructive variants. |
| [Container spacing and union](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views) | `GlassEffectContainer`, `GlassEffectItem`, `GlassEffectUnion` | Nearby aligned items share a smooth capsule. Named unions use one enclosing surface, including at rest. Different union IDs remain separate. |
| [Transitions](https://developer.apple.com/documentation/swiftui/glasseffecttransition) | `glassEffectID`, `transition="matchedGeometry"` | Each container scopes IDs. Use `materialize` to appear in place and `identity` for immediate insertion or removal. Items are measured after hydration. Only paint survives an exit. |
| [Toolbar grouping and overflow](https://developer.apple.com/videos/play/wwdc2026/269/) | `GlassToolbar` | Actions accept `group`, `sharedBackground`, `priority`, `overflow` and `pinned`. Add fixed or flexible spacers. Focused controls stay available. |
| [Navigation and search](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) | `GlassTabBar`, `GlassInput type="search" minimize` | Shrink on scroll, move the accessory inline, add search or a separate trailing action. Empty minimized search expands on focus. Escape clears the query, then blurs. |
| Scroll edges and background extension | `GlassScrollEdge`, `GlassBackgroundExtension` | Soft, hard or automatic edge on any side. A second clipped copy mirrors and blurs the edge of an image. Leave room for the extension outside its wrapper. |
| [Adjustable appearance and inactive windows](https://developer.apple.com/videos/play/wwdc2026/269/) | `GlassProvider`, `useGlassWindowActive()` | Set frosting, tint strength and opacity in your app. The hook tracks document focus and visibility. Native system tint settings are unavailable in a page. |
| System controls, presentation and selection | `GlassSwitch`, `GlassSlider`, `GlassSegmented`, `GlassNav`, `GlassMenu`, `GlassSheet` | Drag lenses, directional keyboard selection, menus and sheet detents. Native haptics and system-level presentation depend on the OS. |
| Contrast, transparency and motion | `opaque`, `motion="still"`, `backdrop` | Motion and transparency remain enabled regardless of OS reduction preferences. Forced colors and increased contrast remain supported. For legibility, prefer regular glass for text, and clear glass over rich media with high-contrast foregrounds. |

## A moving lens over a photo

```tsx
'use client';
import { useRef } from 'react';
import { GlassEffect, GlassProvider } from '@xd-mohamed/liquid-glass';
import '@xd-mohamed/liquid-glass/styles.css';

export function PhotoLens({ src }: { src: string }) {
  const image = useRef<HTMLImageElement>(null);
  return (
    <GlassProvider depth={0.86} viscosity={0.72}>
      <div style={{ position: 'relative', height: 360, display: 'grid', placeItems: 'center' }}>
        <img ref={image} src={src} alt="" style={{
          position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
        }} />
        <GlassEffect backdrop={image} renderer="webgl" shape="circle" variant="clear"
          interactive style={{ width: 176 }} />
      </div>
    </GlassProvider>
  );
}
```

`backdrop` also accepts a video or canvas ref, or the hints `"light"` and `"dark"`. Use same-origin media or a CORS-enabled image or video with `crossOrigin="anonymous"` set before loading. Use a centered `object-fit` of `cover`, `contain` or `fill`, with no border, padding or rotation. The shader samples only the supplied media, so it cannot include unrelated DOM painted above it. For a canvas, dispatch `canvas.dispatchEvent(new Event('lg-refresh'))` after redrawing its pixels. For programmatic movement, send the same event once it settles. The 4×4 brightness sample updates on load, scroll, resize, video playback and refresh. A cross-origin read failure leaves the app theme in charge.

| Setting | Range | Default |
| --- | --- | --- |
| `depth` | 0–1, from the original DOM profile to a deep curved rim | 0.76 on GlassEffect |
| `viscosity` | 0–1, higher values give a longer settle | 0.72 |
| `ior` | 1–2.5, optical index | 1.5 |
| `dispersion` | 0–1, increases RGB separation at the rim | 0 |
| `tintStrength` | 0–1, opacity of a tint wash | 0.36, or 1 for legacy GlassCard tints |
| `frosting` | 0–1, extra diffusion and opacity | 0 |
| `motion` | `interactive` or `still`. Legacy `ambient` acts like `interactive` | `interactive` |
| `opaque` | solid surface | false |
| `intensity`, `thickness`, `blur` | local strength 1–10, bevel multiplier 0.5–4, CSS pixels 0–56 | 5, 1, variant-dependent |

`GlassProvider` supplies the first eight properties. Nested providers override individual values. `useGlassMaterial()` reads the resolved values. Buttons, inputs, bars, sheet and menu surfaces consume relevant properties. Specialized lenses retain their own magnification, spring timings and selection behavior. Apps can pass motion="still" or opaque explicitly. Use `useGlassWindowActive()` once above a toolbar and pass `style={{opacity: active ? 1 : .76}}` to its text or icons for inactive feedback.

## Join, split and morph

```tsx
import { GlassEffectContainer, GlassEffectItem, GlassEffectUnion } from '@xd-mohamed/liquid-glass';

<GlassEffectContainer spacing={28} style={{ gap: 12 }} glass={{ interactive: true }}>
  <GlassEffectItem glassEffectID="toggle">
    <button className="tool" aria-expanded={open} onClick={() => setOpen(!open)}>Edit</button>
  </GlassEffectItem>
  {open && <GlassEffectItem glassEffectID="undo" transition="matchedGeometry">
    <button className="tool" onClick={undo}>Undo</button>
  </GlassEffectItem>}
</GlassEffectContainer>
```

Give `.tool` a transparent background, inherited color, no border and at least a 44 px target. CSS gap places the controls. Container spacing sets the threshold at which glass connects. To lock items into a single capsule, give them the same `unionID` or wrap them in `<GlassEffectUnion unionID="edit">` inside the container. A connected group shares a single displacement field across its bounding box. Rows and columns share one rounded outline. Offset groups use a clipped contour. The renderer does not ray trace a separate normal field for every neck.

## Adaptive bars

```tsx
<GlassToolbar aria-label="Editor" scrollRef={list} minimizeBehavior="onScrollDown" items={[
  { id: 'undo', label: 'Undo', group: 'history', priority: 'high', onSelect: undo },
  { id: 'redo', label: 'Redo', group: 'history', onSelect: redo },
  { spacer: 'flexible' },
  { id: 'export', label: 'Export', overflow: true, onSelect: share },
  { id: 'save', label: 'Save', pinned: 'trailing', onSelect: save },
]} />
<div style={{ position: 'relative' }}>
  <div ref={list} style={{ overflow: 'auto', maxHeight: 400 }}>{content}</div>
  <GlassScrollEdge scrollRef={list} edge="top" effect="soft" />
</div>
<GlassTabBar items={tabs} activeIndex={tab} onChange={setTab} scrollRef={list}
  minimizeBehavior="onScrollDown"
  accessory={({ placement }) => placement === 'inline' ? shortTitle : title}
  search={{ label: 'Search', onSelect: openSearch }} />
```

Use `automatic`, `never`, `onScrollUp` or `onScrollDown`. Without `scrollRef`, the window drives the bars. A separate `trailingAction={{label, icon, onSelect, selected}}` supports a pinned destination. The application owns positioning, safe-area insets and content padding. See the [working lab](../demo/app/lab/page.tsx).

## Renderer tradeoffs

* DOM is the default. Chromium bends page pixels through SVG backdrop filters. WebKit and Firefox use frosted surfaces, light and rims. Switch and slider lenses can mirror their tracks. [GlassNav](Controls.md#navigation-and-attached-content-in-45) bends the actual glyphs and tints the part within the selection. With a readable media ref it projects through the measured bar and scene using WebGL 2 where available. It cannot capture other DOM layers over that media.
* `setGlassQuality('auto')` starts with device hints and samples scroll timing. Auto can lower resolution, pause SVG effects during scroll and cap the media renderer on smaller devices. `high` retains refraction during scroll. `low` disables the media shader and keeps basic surfaces and active control lenses. Forced system colors suspend refraction.
* Static maps are cached by geometry and material. Unused maps are capped at 32 entries and 2.5 million raster pixels in total. A WebGL surface uses at most 750,000 output pixels, or 180,000 in compact mode. There are at most four such contexts per library instance. Use these for featured elements, keeping everyday controls on the shared DOM path.
* WebGL initialization failures, oversized media, context loss or unreadable pixels fall back to DOM rendering. Shader blur uses a small sample kernel, so its softness differs from the CSS path. See [MDN WebGL performance guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices).
* All tests here run on Windows. Desktop browser engines and emulation cover interaction and layouts. Native Safari, Android WebView, thermal behavior, battery cost, system haptics and device-specific GPU limits require hardware checks. No native SwiftUI linkage is included.

## v5.0.0 unified kit (`src/kit` + `src/glisse`)

v5.0.0 keeps 100% of the v4.5.1 API, CSS classes (`.lg-*`), and default DOM/SVG/WebGL2 behavior intact while adding two opt-in component families:

1. **WebGL2 optical kit (`src/kit/`, namespace `kit`)** — shared WebGL2 refraction engine, interactive components, liquid/particle swipe lists, and animated thinking orbs. Uses `@ui-sdk/core` + `@ui-sdk/react` primitives and Tailwind v4 utilities compiled without preflight (`src/kit/kit-utilities.css`), plus scoped base styles (`src/kit/kit-base.css`).
2. **Apple-inspired controls (`src/glisse/`, namespace `ui`)** — pure CSS/SVG macOS & iOS 26 controls. All CSS classes are namespaced to `.gl-*` to avoid collisions with core `.lg-*` styles.

### Exported aliases and namespaces

Overlapping component names are aliased at the package root so existing core imports stay unchanged:

| Source | Root exports | Namespace |
| --- | --- | --- |
| `src/kit/` (overlapping) | `GlassWebGLButton`, `GlassWebGLCard`, `GlassWebGLInput`, `GlassWebGLMenu`, `GlassWebGLSwitch` | `import { kit } from '@xd-mohamed/liquid-glass'` |
| `src/kit/` (unique) | `GlassAccordion*`, `GlassActionButton`, `GlassBadge`, `GlassButtonGroup*`, `GlassCarousel*`, `GlassCounter`, `GlassDateReel`, `GlassDialog*`, `GlassDropdownMenu*`, `GlassLens`, `GlassPopover*`, `GlassSearch`, `GlassSelect`, `GlassSlideToConfirm`, `GlassSwipeList`, `GlassTabs`, `GlassThinkingOrbs`, `GlassToast*`, `GlassToaster`, `Checkbox`, `RangeSlider`, `Switch` (plus `createToaster`, `followGlass`, `glassSweep`, `glassGather`, etc.) | `kit.*` |
| `src/glisse/` (unique) | `GlassCombobox`, `GlassContextMenu`, `GlassModal`, `GlassModalAction`, `GlassModalBody`, `GlassModalClose`, `GlassModalFooter`, `GlassModalHeader`, `GlassModalTitle`, `GlassProgress`, `GlassSpinner`, `GlassRadioGroup`, `GlassScrollArea`, `GlassSearchField`, `GlassStepper`, `GlassSidebar*`, `useGlassSidebar` | `import { ui } from '@xd-mohamed/liquid-glass'` |

### `GlassTabBar` content mode

`GlassTabBar` accepts an optional `mode` prop:

```tsx
<GlassTabBar
  mode={{ expanded: 'both', collapsed: 'icon' }} // or 'both' | 'icon' | 'text'
  items={tabs}
  activeIndex={index}
  onChange={setIndex}
/>
```

### Lab preview

Open the **Kit** tab (`#kit`) in `demo/out/Liquid-Glass.html` (built via `npm run lab` after `npm run site:build`) for a network-free, 6-category interactive preview (`Buttons & Tabs`, `Controls`, `Popups & Menus`, `Cards & Lists`, `Carousel & Reel`, `Bars & Extras`). Only one category mounts at a time to keep GPU/WebGL2 usage lean on desktop and mobile viewports.
