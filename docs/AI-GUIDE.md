# Liquid Glass v5.0.0 — AI Developer Guide

Reference guide for building React 17–19 and Next.js interfaces with `@xd-mohamed/liquid-glass`. Every UI type maps to **one canonical `Glass*` component**.

## Setup

```bash
npm install git+https://github.com/xD-Mohamed/Liquid-Glass.git
```

Import the stylesheet once at the root of your application:

```tsx
// app/layout.tsx (Next.js App Router) or src/main.tsx (Vite)
import '@xd-mohamed/liquid-glass/styles.css';
```

## Golden Rules

1. Import only from `@xd-mohamed/liquid-glass` (plus `@ui-sdk/react/field` or `@ui-sdk/react/date-input` when using `GlassInput` validation or `GlassDateReel` controllers).
2. Add `'use client';` at the top of interactive components in Next.js App Router.
3. Never nest a WebGL2 `GlassCard` inside another WebGL2 `GlassCard`.
4. Control theming with `data-theme="dark" | "light"` (or `.dark` / `.light`) on `<html>` or your root wrapper.
5. Pass `aria-label` on icon-only buttons, tab bars, toolbars, sliders, and menus.
6. Set `setGlassTempo('quick')` for snappier transitions or `setGlassQuality('auto' | 'high' | 'low')` for adaptive performance.

---

## 1. Buttons & Actions

```tsx
import {
  GlassButton,
  GlassActionButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassSlideToConfirm,
} from '@xd-mohamed/liquid-glass';

<GlassButton size="md" material="tinted" className="bg-blue-600 text-white">
  Save
</GlassButton>

<GlassActionButton
  size="md"
  material="tinted"
  className="bg-[#0a6cff] text-white"
  pendingLabel="Deploying"
  successLabel="Deployed"
  onAction={() => fetch('/api/deploy', { method: 'POST' })}
>
  Deploy
</GlassActionButton>

<GlassButtonGroup aria-label="Actions">
  <GlassButtonGroup material="clear">
    <GlassButtonGroupItem reveal="Back" onClick={goBack}><BackIcon /></GlassButtonGroupItem>
  </GlassButtonGroup>
  <GlassButtonGroup material="clear">
    <GlassButtonGroupItem reveal="Save" onClick={save}><HeartIcon /></GlassButtonGroupItem>
    <GlassButtonGroupItem reveal="Star" onClick={star}><StarIcon /></GlassButtonGroupItem>
  </GlassButtonGroup>
</GlassButtonGroup>

<GlassSlideToConfirm
  size="md"
  fillClassName="bg-emerald-600 text-white"
  successLabel="Confirmed"
  resetAfter={2200}
  onConfirm={confirmOrder}
>
  Slide to confirm
</GlassSlideToConfirm>
```

| Component | Key Props |
| --- | --- |
| `GlassButton` | `size` (`'sm' \| 'md' \| 'lg' \| 'xl'`), `material` (`'clear' \| 'tinted'`), `tint`, `pull`, `icon`, `iconPosition`, `href` |
| `GlassActionButton` | `onAction`, `pendingLabel`, `successLabel`, `errorLabel`, `resetKey`, `resetAfter`, `sweep` |
| `GlassButtonGroup` | `material`, `size`, `orientation`, `disabled`, `loop`, `tempo`; items accept `reveal` |
| `GlassSlideToConfirm` | `onConfirm`, `pendingLabel`, `successLabel`, `errorLabel`, `resetAfter`, `fill`, `mirror`, `size` |

---

## 2. Navigation & Bars

```tsx
import { useState } from 'react';
import {
  GlassTabBar,
  GlassToolbar,
  GlassToolbarTitle,
  GlassSidebarProvider,
  GlassSidebar,
  GlassSidebarContent,
  GlassSidebarGroup,
  GlassSidebarGroupLabel,
  GlassSidebarGroupContent,
  GlassSidebarMenu,
  GlassSidebarMenuItem,
  GlassSidebarMenuButton,
  GlassSidebarInset,
  GlassSidebarTrigger,
} from '@xd-mohamed/liquid-glass';

const [tab, setTab] = useState('home');

<GlassTabBar
  label="App navigation"
  value={tab}
  onValueChange={setTab}
  mode="both"
  searchLabel="Search"
  onSearch={() => setSearchOpen(true)}
  items={[
    { value: 'home', label: 'Home', icon: <HomeIcon /> },
    { value: 'explore', label: 'Explore', icon: <CompassIcon /> },
    { value: 'saved', label: 'Saved', icon: <HeartIcon />, badge: 3 },
  ]}
/>

<GlassToolbar
  aria-label="Document toolbar"
  items={[
    [
      { label: 'Back', icon: <UndoIcon />, onSelect: undo },
      { label: 'Redo', icon: <RedoIcon />, onSelect: redo },
    ],
    <GlassToolbarTitle key="t" title="Projects" subtitle="12 items" />,
    'spacer',
    [{ label: 'Share', onSelect: share }],
  ]}
/>
```

| Component | Key Props |
| --- | --- |
| `GlassTabBar` | `items` (`{ value, label, icon?, badge?, disabled? }[]`, scales cleanly up to 7+ tabs), `value`, `defaultValue`, `onValueChange`, `label`, `size` (`'sm' \| 'md' \| 'lg'`), `activeColor`, `highlightColor`, `mode` (`'both' \| 'icon' \| 'text' \| { expanded?, collapsed? }`), `inline`, `collapseOnScroll`, `scrollTarget`, `searchLabel`, `searchActive`, `searchIcon`, `searchOrbColor`, `searchOrbState`, `onSearch`, `tint`, `blur`, `live` |
| `GlassToolbar` | `items` (`(ToolbarItem[] \| ReactNode \| 'spacer')[]`), `aria-label` |
| `GlassSidebarProvider` | `defaultOpen`, `open`, `onOpenChange`, `shortcut` (default `'b'`), `breakpoint` (default `768`) |

---

## 3. Tabs & Counters

```tsx
import { GlassTabs, GlassCounter } from '@xd-mohamed/liquid-glass';

<GlassCounter value={distance} locales="en-US" />
<GlassTabs
  aria-label="Range"
  size="sm"
  highlightClassName="bg-white/90 dark:bg-white/20"
  value={range}
  onValueChange={setRange}
  options={[
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ]}
/>
```

---

## 4. Form Controls

```tsx
import { Field, FieldLabel } from '@ui-sdk/react/field';
import {
  GlassCheckbox,
  GlassSwitch,
  GlassSlider,
  GlassSelect,
  GlassInput,
  GlassInputError,
  GlassSearch,
  GlassComposer,
} from '@xd-mohamed/liquid-glass';

<GlassCheckbox label="Remember device" checked={remember} onChange={setRemember} />
<GlassCheckbox label="Circle" shape="circle" checked={alt} onChange={setAlt} />
<GlassSwitch label="Notifications" description="Banners and sounds" checked={on} onChange={setOn} />
<GlassSlider label="Brightness" value={level} onChange={setLevel} startIcon="moon" endIcon="sun" />
<GlassSelect label="Speed" value={speed} onValueChange={setSpeed} options={[{ value: 'fast', label: 'Fast' }]} />

<Field name="email">
  <FieldLabel>Email</FieldLabel>
  <GlassInput type="email" required value={email} onValueChange={setEmail} />
  <GlassInputError match="valueMissing">Required.</GlassInputError>
</Field>

<GlassSearch
  label="Search"
  layers={layers}
  value={query}
  onValueChange={setQuery}
  layer={activeLayer}
  onLayerChange={setActiveLayer}
  onSubmit={(q, layer) => runSearch(q, layer)}
  renderItem={(item, layer) => <span>{item.label}</span>}
  showResults={false}
  suggestions={recentItems}
  layersAfter={0}
  debounceMs={150}
  limit={4}
/>
// Input, layer chips, suggestions, and labels set dir="auto" for natural RTL/LTR alignment.
<GlassComposer aria-label="Message" placeholder="Write a message…" onSend={sendMessage} />
```

---

## 5. Overlays & Menus

```tsx
import { useState } from 'react';
import {
  GlassDialog, GlassDialogTrigger, GlassDialogContent, GlassDialogTitle, GlassDialogDescription, GlassDialogFooter, GlassDialogClose,
  GlassPopover, GlassPopoverTrigger, GlassPopoverContent, GlassPopoverTitle, GlassPopoverClose,
  GlassMenu, GlassMenuTrigger, GlassMenuContent, GlassMenuItem,
  GlassDropdownMenu, GlassDropdownMenuTrigger, GlassDropdownMenuContent, GlassDropdownMenuItem,
  GlassContextMenu,
  GlassSheet,
  GlassToaster, createToaster,
  GlassAccordion, GlassAccordionList, GlassAccordionItem, GlassAccordionTrigger, GlassAccordionContent,
} from '@xd-mohamed/liquid-glass';

const [toaster] = useState(() => createToaster());
// toaster.success('Saved'), toaster.info(...), toaster.warning(...), toaster.error(...), toaster.promise(...)
<GlassToaster toaster={toaster} side="bottom" align="end" />

<GlassSheet open={sheetOpen} onClose={() => setSheetOpen(false)} detents={['medium', 'large']} aria-label="Details">
  {content}
</GlassSheet>
```

---

## 6. Cards, Lists & Status

```tsx
import {
  GlassCard,
  GlassBadge,
  GlassSwipeList,
  GlassThinkingOrbs,
  GlassProgress,
  GlassSpinner,
} from '@xd-mohamed/liquid-glass';

<GlassCard live className="p-4">Content over animated backdrop</GlassCard>
<GlassBadge className="absolute -top-2.5 -right-2.5 bg-orange-600">New</GlassBadge>

<GlassSwipeList
  items={items}
  exitAnimation="liquid" // 'liquid' | 'particles' | 'slide' | 'scale' | 'fold'
  actions={[{ id: 'delete', label: 'Delete', color: '#cc3648' }]}
  onAction={(_, item) => remove(item.id)}
/>

<GlassThinkingOrbs state="thinking" size={48} color="#5485fa" label="Thinking…" />
<GlassProgress value={0.68} aria-label="Upload progress" />
<GlassSpinner size="md" />
```

---

## 7. Media & Pickers

```tsx
import { createDateInputController } from '@ui-sdk/react/date-input';
import {
  GlassCarousel, GlassCarouselSlides, GlassCarouselItem, GlassCarouselControls, GlassCarouselPlay, GlassCarouselIndicators,
  GlassDateReel,
} from '@xd-mohamed/liquid-glass';

<GlassCarousel aria-label="Gallery" interval={3200} slideSize="min(68cqw, 260px)">
  <GlassCarouselSlides bend>
    {slides.map((s) => <GlassCarouselItem key={s.id}>{s.node}</GlassCarouselItem>)}
  </GlassCarouselSlides>
  <GlassCarouselControls className="justify-center">
    <GlassCarouselPlay />
    <GlassCarouselIndicators />
  </GlassCarouselControls>
</GlassCarousel>

const [controller] = useState(createDateInputController);
<GlassDateReel aria-label="Schedule" controller={controller} minuteStep={5} onValueChange={setValue} />
```

---

## 8. Global Quality, Tempo, Sizing & Stress Resilience

- **Consistent sizing**: Interactive controls accept `size?: 'sm' | 'md' | 'lg'` (plus `'xl'` on `GlassButton` and `GlassSlideToConfirm`).
- **Consistent accent colors**: Pass `accentColor` (or `activeColor` on `GlassTabBar`, `color` on `GlassCheckbox`/`GlassSwitch`/`GlassSlider`) to override the rich Apple blue default (`#007aff` dark / `#0055ff` light). On `GlassTabs`, `accentColor` tints the active label/icon while the sliding glass lens stays pure neutral crystal glass (`dispersion: 0`, `mirror: 0`, `caustic: 0`, zero surrounding-color bleed); use `highlightClassName` if you explicitly want to recolor the pill.
- **Heavy-load & long-label resilience**: Horizontal bars (`GlassTabBar`, `GlassTabs`, `GlassButtonGroup`, `GlassToolbar`) support 7–15+ items with truncation or smooth hidden horizontal scrolling (zero native scrollbars); menus/popovers/selects/sidebars (`GlassSelect`, `GlassMenu`, `GlassDropdownMenu`, `GlassPopover`, `GlassContextMenu`, `GlassSearch`, `GlassSidebar`) cap `max-height` with `overflow-y: auto` + `overscroll-behavior: contain`; `GlassComposer` caps textarea height (`min(40vh, 260px)`); `GlassSwipeList` supports `maxHeight` and cleans up timers/RAFs on rapid dismissals; `GlassToaster` stays bounded under rapid bursts.
- **Standalone `asChild`, `size` & `iconOnly` triggers**: `GlassMenuTrigger` (default `'lg'`), `GlassDropdownMenuTrigger` (default `'md'`), and `GlassPopoverTrigger` (default `'lg'`) support `asChild` both inside `GlassButtonGroup` (no double anchor) and standalone on custom triggers (automatically anchoring the glass popup with transparent `[popover]` backdrop and immediate `Escape` cleanup), plus `size?: 'sm' | 'md' | 'lg'` (`GlassMenuTriggerSize`) and `iconOnly?: boolean` (`size="sm" iconOnly` renders a crisp `32×32` circle).
- **Dark-mode crystal balance**: Clear `GlassLayer` surfaces automatically use a gentler graphite glass fill (`tint: 0.38`, `#1c1f26`) and muted neighbor `mirror` (`0.25x`, also scaling `uBounce` in WebGL2) on dark backgrounds so adjacent bright accents never stain the outer bevel neon orange around a dark core. Light mode and explicit `tint`/`dark` overrides are preserved.
- **Settings rows (`GlassSwitch` / `GlassCheckbox`) & `GlassInput` focus ring**: Both `GlassSwitch` and `GlassCheckbox` accept `className` and `fullWidth` (`justify-between` flush trailing alignment). `GlassInput` omits the sharp inner input outline and displays a rounded keyboard-only `:focus-visible` ring on the glass host (`data-glass-input`).
- **Mobile iOS Safari `GlassTabBar` safety**: Floating `GlassTabBar` reserves `>= 16px` horizontal margin (`calc(100% - 32px)`), clamps non-swelling horizontal canvas overhangs to `0..100vw`, and always re-measures on `ResizeObserver` + throttled `window`/`visualViewport` `resize` even when `inline={true}` and `collapseOnScroll={false}`.
- **Strict CSP (`style-src 'self'`)**: Zero inline `<style>` tags exist in runtime JS. `dist/index.css` starts with `@layer ui-sdk, properties, theme, base, components, utilities;` so Tailwind utilities always outrank `@ui-sdk` base rules (including `GlassToaster`), and `ensureUiSdkAdoptedStyles()` automatically enables `document.adoptedStyleSheets` unless your app already provides `<meta property="csp-nonce" nonce="...">`.
- **Disabled tabs**: `GlassTabOption` accepts `disabled?: boolean` on `GlassTabs`.
- `setGlassQuality('auto' | 'high' | 'low')` — adapts SVG/WebGL2 quality globally.
- `setGlassTempo('default' | 'quick')` — switches motion curves globally.
- `followGlass(el)` — notifies nearby glass surfaces after programmatic layout shifts.
- `GlassEffect`, `GlassProvider`, `GlassEffectContainer`, `GlassEffectItem`, `GlassEffectUnion`, `GlassBackgroundExtension` — core composable optical primitives.
