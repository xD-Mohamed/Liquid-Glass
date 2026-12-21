# Controls and messages in 4.5

The [lab](../demo/app/lab/page.tsx) runs the real library with its default optical quality. Open `/lab#chat` for the composer. The downloadable HTML built by `npm run lab` works offline. In the lab, messages and attachment objects remain in memory for the tab session. A host application supplies its own delivery function.

## Message composer

```tsx
'use client';

import { useState } from 'react';
import { GlassComposer, GlassMenu, GlassPicker } from '@xd-mohamed/liquid-glass';
import '@xd-mohamed/liquid-glass/styles.css';

export function MessageBar({ deliver, chooseFile }: {
  deliver: (message: string, format: string) => Promise<void>;
  chooseFile: () => void;
}) {
  const [format, setFormat] = useState('text');
  return <GlassComposer
    aria-label="Message"
    placeholder="Message"
    onSend={text => deliver(text, format)}
    leading={<GlassMenu triggerVariant="plain" align="start" placement="above"
      icon={<span aria-hidden>+</span>} aria-label="Attach"
      items={[{ label: 'Files', onSelect: chooseFile }]} />}
    tools={<GlassPicker label="Format" variant="plain" value={format} onChange={setFormat}
      options={[{ value: 'text', label: 'Text' }, { value: 'quote', label: 'Quote' }]} />}
  />;
}
```

- The compact field expands on focus, input or an attachment. The same textarea retains its selection. It grows up to six lines by default, then scrolls. `lineLimit` controls the cap. See the vertical [SwiftUI TextField](https://developer.apple.com/documentation/swiftui/view/linelimit(_:)) and the [bottom keyboard transition at 3m24s](https://developer.apple.com/videos/play/wwdc2026/292/?time=204). The chat layout is a web composition of these patterns. SwiftUI has no single built-in chat composer.
- `leading` and `trailing` accept compact controls. `tools` appears on the expanded row. `attachments` accepts app-rendered previews. Prefer plain triggers inside a shared surface. Customize the arrow with `sendIcon` or its accessible name with `sendLabel`. The forwarded ref targets the textarea.
- Use `defaultValue` or supply `value` and `onChange(text)`. The callback `onSend(text)` receives the original text including line breaks. Whitespace alone disables sending. To allow a file without text, use `canSend={files.length > 0 || !!value.trim()}`. The host owns file selection and transport. [Chat.tsx](../demo/app/lab/Chat.tsx) demonstrates local file previews and removal.
- Desktop Enter sends. Shift+Enter inserts a newline. Coarse pointers keep Enter for newlines and Ctrl/Command+Enter sends. Composition events are ignored. `submitOnEnter` can override the plain Enter policy.
- Return a promise to prevent repeated sends while it is pending. Returning false or rejecting retains the draft. `onSendError` receives rejections. Success clears the submitted draft only if it hasn't changed. The application must update controlled state in `onChange`. Never place secrets in a component demo.

## Menus and choice fields

A [menu picker](https://developer.apple.com/documentation/swiftui/pickerstyle/menu) chooses a single value. A [menu](https://developer.apple.com/design/human-interface-guidelines/menus) runs actions. See [Meet Liquid Glass at 5m04s](https://developer.apple.com/videos/play/wwdc2025/219/?time=304) for the transition from a small button into a menu and [WWDC25 at 16m38s](https://developer.apple.com/videos/play/wwdc2025/323/?time=998) for grouping.

```tsx
<GlassPicker label="Sort by" name="sort" defaultValue="recent" options={[
  { value: 'recent', label: 'Recent' },
  { value: 'title', label: 'Title' },
  { value: 'size', label: 'File size', disabled: true },
]} />

<GlassMenu icon={<span>···</span>} aria-label="Actions" items={[
  { section: 'Edit', label: 'Undo', onSelect: undo },
  { label: 'Redo', onSelect: redo },
  { separatorBefore: true, label: 'Grid', checked: grid, keepOpen: true,
    onSelect: () => setGrid(!grid) },
]} />
```

`GlassPicker` accepts `value` or `defaultValue`, `onChange`, `label`, `showLabel`, `placeholder`, `name` and optional item icons. Keyboard arrows, Home, End, typeahead, Enter, Escape and focus restoration are supported. Both menus expose `onOpenChange` and `placement` (automatic, above or below). They check the visible viewport, including keyboard changes, before opening and on resize. The trigger anchors a reversible spring transition. The surface and complete list share the same transform. Browsers without the popover top layer use a portal.

## Apple interaction patterns

| Reference | Web behavior |
| --- | --- |
| [Input and pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices) | Buttons use a subtle lift. Groups lift together. A tab selection responds only to a press, drag or keyboard action. `hoverEffect` accepts `automatic`, `lift`, `highlight` and `none`. The pointer remains native. |
| [Temporary lift at 4m10s](https://developer.apple.com/videos/play/wwdc2025/219/?time=250) and [touch light at 12m13s](https://developer.apple.com/videos/play/wwdc2025/219/?time=733) | The selection rises during contact and springs back. The shadow and bend follow the glass. The icon, badge and label share a single optical face with a shallow, baseline-preserving refraction profile. Static glass has no idle waves. |
| [Slider](https://developer.apple.com/documentation/swiftui/slider) and [its new controls](https://developer.apple.com/videos/play/wwdc2025/323/?time=944) | `neutralValue` anchors the fill, `enabledBounds` narrows selectable values, `ticks` supplies custom marks and `onEditingChanged` brackets a gesture. Steps with up to 21 evenly spaced values show automatic ticks. This cap is a web readability choice. |
| [Sheet transitions](https://developer.apple.com/videos/play/wwdc2025/323/?time=425) and [detents](https://developer.apple.com/documentation/swiftui/presentationdetent) | Detents support `medium`, `large`, `{height: 240}` and `{fraction: .75}`. Use `selection` with `onDetentChange` for controlled sizing. Full-height sheets become opaque. `interactiveDismissDisabled`, `presentationCornerRadius`, `presentationDragIndicator` and `presentationBackgroundInteraction` control presentation. |
| [Toolbar prioritization](https://developer.apple.com/videos/play/wwdc2026/269/?time=359) and [restoration](https://developer.apple.com/documentation/swiftui/toolbarminimizationrestoration) | Toolbar actions and tabs accept `badge` and `badgeLabel`. `minimizationRestoration="atScrollEdge"` waits until the edge. `minimizationSafeAreaAdjustment` sets the toolbar's in-flow footprint. The app owns device insets. |
| [Bottom accessory](https://developer.apple.com/documentation/swiftui/view/tabviewbottomaccessory(isenabled:content:)) | `accessoryEnabled` toggles visibility while preserving accessory state. Scroll edges also accept `leading`/`trailing` in RTL. |

```tsx
<GlassSlider min={-100} max={100} value={bias} onChange={setBias}
  neutralValue={0} enabledBounds={[-75, 75]} ticks={[-75, -25, 0, 25, 75]}
  onEditingChanged={setEditing} aria-label="Exposure" />

<GlassSheet open={open} onClose={() => setOpen(false)}
  detents={[{height: 220}, 'medium', {fraction: .75}, 'large']}
  selection={selected} onDetentChange={setSelected} aria-label="Details">
  {children}
</GlassSheet>
```

The sheet starts moving on its first render, even if the glass maps are still being prepared. During travel, native blur and tint keep the background visible. The full displacement filter returns at a translucent resting height. A fully docked sheet uses a solid fill and skips the hidden backdrop blur. No extra configuration is needed.

## Validation

Run `npm test` for pure logic and server rendering. With the Playwright library and browsers installed, run `node tests/lab.browser.mjs` after `npm run lab`. The sibling `lens`, `controls`, `menu`, `picker`, `composer` and `bars` scripts isolate individual gestures. Set `BROWSER` to chromium, firefox or webkit. The lens script compares text and icon positions relative to the moving surface at 60, 200 and 700 ms and after drag, cancellation and release. Browser engines on Windows do not establish the behavior of native iOS keyboards, real device thermals or an Android WebView.

## Navigation and attached content in 4.5

[Try the three-tab example](../demo/app/lab/Navigation.tsx) in **Styles** or run `npm run lab` and open `demo/out/GlassNav.html`. The preview uses the same public GlassNav as the controls view. The avatar is the existing demo image.

Hold **Chats** and press **B** to switch between three pieces of artwork, white and black under the same lens. On mobile, tap the photo button to change scenes. Slide halfway towards **News** to see the tint follow the curved boundary.

![Navigation at rest, on a drag and held over two different backgrounds](navigation.png)

```tsx
const image = useRef<HTMLImageElement>(null);
const [tab, setTab] = useState(1);
return (
  <div style={{ display: 'grid', placeItems: 'center' }}>
    <img ref={image} src="/scene.jpg" alt="" style={{ gridArea: '1/1', width: '100%' }} />
    <GlassNav backdrop={image} style={{ gridArea: '1/1' }}
      items={items} activeIndex={tab} onChange={setTab} />
  </div>
);
```

The bar uses the [squircle and Snell profile](../src/engine/refraction.ts) with a quadratic pull at the edge of the selection. The media renderer projects each ray onto the bar or surrounding scene using their current positions. It reads the bar's blur, saturation, contrast and fill. Badges and photos retain their own colors while the tint follows the live glyphs.

Use same-origin media or allow cross-origin reads on the server. For a canvas, dispatch `canvas.dispatchEvent(new Event('lg-refresh'))` after drawing. The renderer cannot read arbitrary HTML stacked above a supplied image. Omit the ref for DOM content. Chromium supports SVG backdrop displacement and other engines retain their supported blur, rim, motion and foreground effects.

* The selection stays flat on hover. A hold raises the lens and briefly expands the carrier by up to five percent. Moving over another tab previews that destination. Release commits the selection, and pointer cancellation returns to the previous tab.
* The icon, badge and caption magnify together. A separate displacement profile bends foreground pixels near the lip without duplicating the text or pulling its baseline downward. A supplied media ref enables the lens on engines without SVG backdrop displacement. The programmatic selection and keyboard controls still work without a pointer.
* Cards and toolbars move their hit targets and contents with the glass. A switch, slider or nested glass button owns its gesture. Search fields and composers retain their text selection. Pointer activation has no focus outline. Keyboard navigation retains a visible indicator.
* The overflow menu uses the same source-based spring as GlassMenu, in both directions. The outer surface moves and an inner list scrolls vertically. The ordinary horizontal scrollbar is absent. Menus and pickers retain focus handling when an animation reverses.
* GlassEffectItem now places its contents in a `.lg-effect-face` element. If an app used a direct-child rule such as `.lg-effect-item > button`, use `.lg-effect-item > .lg-effect-face > button`. This separates the measured layout from the visual motion of a union.

The interaction draws on the supplied iOS reference and Apple's [floating tab bar](https://developer.apple.com/videos/play/wwdc2025/323/?time=300), [selection geometry](https://developer.apple.com/videos/play/wwdc2025/356/?time=1032) and [SwiftUI tint](https://developer.apple.com/documentation/swiftui/shapestyle/tint). These are independent web optics and spring constants.
