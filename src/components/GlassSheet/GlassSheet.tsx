import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clamp, createSpring, rubberband, springFrom } from '../../engine/spring';
import { useRefraction } from '../../engine/refraction';
import { useGlassMaterial } from '../GlassEffect/material';
import './GlassSheet.css';

export type GlassSheetDetent = 'medium' | 'large' | { height: number } | { fraction: number };
const detentID = (d: GlassSheetDetent) => typeof d === 'string' ? d :
  'height' in d ? 'h' + d.height : 'f' + d.fraction;

export interface GlassSheetProps {
  /** Whether the sheet is open. */
  open: boolean;
  /** Called when the user dismisses the sheet (scrim, Escape, or swipe down). */
  onClose?: () => void;
  /** Refraction strength from 1 (subtle) to 10 (heavy). Default 5. */
  intensity?: number;
  /** CSS colour washed over the glass. */
  tint?: string;
  /** Custom accent colour inside the sheet (`--lg-accent`). */
  accentColor?: string;
  /** Optional portal host for a sheet contained within an app preview. */
  container?: HTMLElement | null;
  /**
   * Resting heights, like iOS `.presentationDetents`. `['medium', 'large']`
   * opens at half height; drag or flick up for full screen, down to settle or
   * dismiss. Leave unset for a sheet that fits its content.
   */
  detents?: GlassSheetDetent[];
  selection?: GlassSheetDetent;
  onDetentChange?: (selection: GlassSheetDetent) => void;
  interactiveDismissDisabled?: boolean;
  presentationDragIndicator?: 'automatic' | 'visible' | 'hidden';
  presentationCornerRadius?: number;
  /** Allow the page beneath the sheet to remain interactive. */
  presentationBackgroundInteraction?: 'enabled' | 'disabled';
  /** Accessible name for the dialog. */
  'aria-label'?: string;
  children?: React.ReactNode;
}

const OPEN = /* @__PURE__ */ springFrom(0.42, 0.86);
const CLOSE = /* @__PURE__ */ springFrom(0.34, 1);
/** Settling onto a detent after a drag. */
const SNAP = /* @__PURE__ */ springFrom(0.4, 0.84);
const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * iOS 26 floating sheet. Rises on a spring, can be flicked or dragged down to
 * dismiss, and rubber-bands when pulled up. With `detents` it rests at half
 * height and expands to full screen.
 */
export const GlassSheet: React.FC<GlassSheetProps> = /* @__PURE__ */ Object.assign(function GlassSheet({
  open, onClose, intensity = 5, tint, accentColor, container, detents, children, 'aria-label': ariaLabel,
  selection, onDetentChange, interactiveDismissDisabled, presentationDragIndicator = 'automatic',
  presentationCornerRadius = 38, presentationBackgroundInteraction = 'disabled',
}: GlassSheetProps) {
  // Render the portal on the opening commit. Retain it through the exit.
  const [retained, setRetained] = useState(open);
  const mounted = open || retained;
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ close: () => void; select: (value?: GlassSheetDetent) => void } | null>(null);
  const stopsKey = detents?.map(detentID).join(',') ?? '';
  const nonmodal = presentationBackgroundInteraction === 'enabled';
  const state = useRef({ selection, onDetentChange, interactiveDismissDisabled });
  state.current = { selection, onDetentChange, interactiveDismissDisabled };
  const selectionKey = selection && detentID(selection);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useLayout(() => {
    if (!open) api.current?.close();
    else {
      setRetained(true);
      api.current?.select(state.current.selection);
    }
  }, [open, selectionKey]);

  const m = useGlassMaterial();
  useRefraction(sheetRef, { kind: 'surface', depth: m.depth, ior: m.ior, dispersion: m.dispersion, strength: Math.max(1, Math.min(10, intensity)) / 5, bezel: 20, thickness: 28, geometryKey: String(presentationCornerRadius) }, mounted && !m.opaque);

  useLayout(() => {
    if (!mounted) return;
    const sheet = sheetRef.current!;
    const scrim = scrimRef.current!;
    const layer = sheet.parentElement!;
    const wanted = detents ?? [];
    let choices = new Map<number, GlassSheetDetent>();
    const stopFor = (d?: GlassSheetDetent) => d == null ? undefined :
      stops.find(s => choices.has(s) && detentID(choices.get(s)!) === detentID(d));

    // Positions are the sheet's translateY in px: 0 is fully raised.
    let height = 0;
    let hidden = 0;
    let stops: number[] = [0];
    let rest = 0;
    let medium = 0;
    const measure = () => {
      height = sheet.offsetHeight || 400;
      // Measured from the sheet's top edge: a detent sheet runs on past the
      // bottom of the screen, so its own height isn't what's on show.
      const top = sheet.offsetTop;
      hidden = layer.clientHeight - top + 24;
      // Medium shows the sheet's top half of the screen's height.
      medium = Math.max(0, layer.clientHeight * 0.5 - top);
      choices = new Map();
      for (const d of wanted) {
        const amount = d === 'large' ? layer.clientHeight : d === 'medium' ? layer.clientHeight * .5 :
          'height' in d ? d.height : d.fraction * layer.clientHeight;
        if (!Number.isFinite(amount)) continue;
        const offset = Math.max(0, layer.clientHeight - top - Math.max(44, amount));
        choices.set(offset, d);
      }
      stops = choices.size ? [...choices.keys()].sort((a, b) => a - b) : [0];
      rest = stopFor(state.current.selection) ?? stops[stops.length - 1];
    };
    measure();

    let lastDock = -1;
    let lastDim = -1;
    const paint = (y: number) => {
      // Pulling beyond the top stretches into the overrun, keeping the lower
      // edge anchored instead of lifting a gap under the sheet.
      const amount = y < 0 && m.motion !== 'still'
        ? Math.min(.095, -y / Math.max(1,height)) : 0;
      sheet.style.transform = amount
        ? `translate3d(0,${y}px,0) scale(${1 - amount * .12}, ${1 + amount})`
        : `translate3d(0,${y}px,0)`;
      // iOS leaves the page undimmed at the medium detent and dims it as the
      // sheet rises to full height.
      const dim = wanted.includes('medium') && medium > 0
        ? clamp(1 - y / medium, 0, 1)
        : clamp(1 - y / Math.max(1, height), 0, 1);
      if (!nonmodal && lastDim !== dim) {
        scrim.style.opacity = String(dim);
        lastDim = dim;
      }
      // A floating sheet becomes opaque as it docks at full height.
      if (wanted.length) {
        const dock = clamp(1 - y / Math.max(1, Math.min(180, medium)), 0, 1);
        if (dock !== lastDock) {
          sheet.style.setProperty('--lg-dock', String(dock));
          lastDock = dock;
        }
      }
      const raised = y <= 1;
      if (wanted.length && sheet.hasAttribute('data-raised') !== raised) sheet.toggleAttribute('data-raised', raised);
    };
    let closing = false;
    let gesture: { id: number; y: number; from: number; t: number; v: number; last: number } | null = null;
    const notifyGlass = () => {
      sheet.querySelectorAll('[data-glass-host]').forEach((el) => {
        el.dispatchEvent(new Event('glass-measure'));
      });
    };
    const position = createSpring(hidden, OPEN, (y, velocity) => {
      if (closing && y >= hidden - 1) {
        position.stop();
        setRetained(false);
        return;
      }
      // End the subpixel tail locally. A grabbed sheet follows the pointer
      // exactly and must keep its lightweight path until release.
      if (!gesture && Math.abs(y - position.target) < .2 && Math.abs(velocity) < 5) {
        if (velocity || y !== position.target) {
          position.set(position.target, true);
          return;
        }
        sheet.removeAttribute('data-in-motion');
        notifyGlass();
      }
      paint(y);
    });
    const go = (y: number, feel: typeof OPEN) => {
      if (m.motion !== 'still') sheet.setAttribute('data-in-motion', '');
      position.tune(feel);
      position.set(y, m.motion === 'still');
      if (m.motion === 'still') notifyGlass();
    };
    api.current = {
      select(d) {
        if (closing) closing = false;
        const next = stopFor(d);
        if (next !== undefined && position.target !== next) go(next, SNAP);
        else if (position.target === hidden) go(rest, OPEN);
      },
      close() {
        closing = true;
        go(hidden, CLOSE);
      },
    };
    paint(hidden);
    // The first frame can use native blur while the optical maps prepare.
    // Never reset to hidden after a focus, drag or dismissal interrupts it.
    if (open) go(rest, OPEN);
    else setRetained(false);

    const down = (event: PointerEvent) => {
      if (event.defaultPrevented || closing || !event.isPrimary || event.button !== 0) return;
      const target = event.target as HTMLElement;
      // Fully raised, the content scrolls; drag from the grabber or the top.
      const raised = position.value <= 1;
      if (raised && !target.closest('.lg-sheet__grabber-zone') && sheet.scrollTop > 0) return;
      if (target.closest('input, textarea, button, a, .lg-input, .lg-composer, .lg-slider, .lg-picker-popup, .lg-menu-surface, [role="slider"], [role="switch"]')) return;
      if (event.cancelable) event.preventDefault();
      position.stop();
      sheet.setAttribute('data-in-motion', '');
      gesture = { id: event.pointerId, y: event.clientY, from: position.value, t: event.timeStamp, v: 0, last: position.value };
      sheet.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.id) return;
      const raw = gesture.from + event.clientY - gesture.y;
      // Past full height the sheet only gives a little.
      const y = raw < 0 ? rubberband(raw, height, 0.3) : raw;
      const dt = Math.max(1, event.timeStamp - gesture.t);
      gesture.v = gesture.v * 0.2 + ((y - gesture.last) / dt) * 0.8;
      gesture.t = event.timeStamp;
      gesture.last = y;
      position.set(y, true);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.id) return;
      const { v, last, from, t: gestureTime } = gesture;
      gesture = null;
      // Where the throw would carry it, then the nearest resting place.
      const projected = last + (event.timeStamp - gestureTime < 90 ? v * 180 : 0);
      const lowest = stops[stops.length - 1];
      if (!state.current.interactiveDismissDisabled && (projected > lowest + (hidden - lowest) * 0.45 ||
          (v > .9 && event.timeStamp - gestureTime < 90 && last >= lowest - 4))) {
        closing = true;
        go(hidden, CLOSE);
        closeRef.current?.();
        return;
      }
      const target = stops.reduce((best, stop) => (Math.abs(stop - projected) < Math.abs(best - projected) ? stop : best), stops[0]);
      const selected = choices.get(target);
      const start = stops.reduce((a,b) => Math.abs(b - from) < Math.abs(a - from) ? b : a);
      if (selected && target !== start) state.current.onDetentChange?.(selected);
      go(stopFor(state.current.selection) ?? target, SNAP);
    };
    const cancel = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.id) return;
      const start = gesture.from;
      gesture = null;
      go(stops.reduce((a,b) => Math.abs(b - start) < Math.abs(a - start) ? b : a), SNAP);
    };
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !sheet.contains(document.activeElement)) return;
      if (event.key === 'Escape' && !state.current.interactiveDismissDisabled) closeRef.current?.();
      if (event.key !== 'Tab' || nonmodal) return;
      const controls = Array.from(sheet.querySelectorAll<HTMLElement>(
        'button, [href], input, textarea, select, [tabindex]',
      )).filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey ? (document.activeElement === first || document.activeElement === sheet) : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    const resize = () => {
      const prior = choices.get(position.target);
      measure();
      const next = stopFor(state.current.selection) ?? stopFor(prior) ?? rest;
      if (!closing && !gesture && position.target !== next) go(next, SNAP);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(layer);
    sheet.addEventListener('pointerdown', down);
    sheet.addEventListener('pointermove', move);
    sheet.addEventListener('pointerup', up);
    sheet.addEventListener('pointercancel', cancel);
    sheet.addEventListener('lostpointercapture', cancel);
    window.addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    if (!container && !nonmodal) document.body.style.overflow = 'hidden';
    const previous = document.activeElement;
    sheet.focus({ preventScroll: true });
    return () => {
      position.stop();
      api.current = null;
      observer.disconnect();
      sheet.removeEventListener('pointerdown', down);
      sheet.removeEventListener('pointermove', move);
      sheet.removeEventListener('pointerup', up);
      sheet.removeEventListener('pointercancel', cancel);
      sheet.removeEventListener('lostpointercapture', cancel);
      window.removeEventListener('keydown', key);
      if (!container && !nonmodal) document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected &&
          (document.activeElement === document.body || sheet.contains(document.activeElement)))
        previous.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, container, stopsKey, nonmodal, m.motion]);

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div className="lg-sheet-layer" data-liquid-glass="" style={container ? { position: 'absolute' } : undefined}>
      <div ref={scrimRef} className="lg-sheet__scrim" style={nonmodal ? { pointerEvents: 'none' } : undefined}
        onClick={() => { if (!interactiveDismissDisabled && !nonmodal) onClose?.(); }} aria-hidden="true" />
      <div
        ref={sheetRef}
        role="dialog"
        data-lg-opaque={m.opaque ? '' : undefined}
        aria-modal={!nonmodal}
        aria-label={ariaLabel}
        tabIndex={-1}
        className={['lg-glass', 'lg-glass--host', 'lg-sheet', detents?.length ? 'lg-sheet--detents' : ''].filter(Boolean).join(' ')}
        style={{ '--lg-host-tint': tint, '--lg-accent': accentColor, '--lg-sheet-corner': Math.max(0, presentationCornerRadius) + 'px' } as React.CSSProperties}
      >
        <div className="lg-sheet__surface">
          <div className="lg-sheet__grabber-zone" aria-hidden="true">
            <span className="lg-sheet__grabber" style={presentationDragIndicator === 'hidden' ? { visibility: 'hidden' } : undefined} />
          </div>
          <div className="lg-sheet__content">{children}</div>
        </div>
      </div>
    </div>,
    container ?? document.body,
  );
}, { displayName: 'GlassSheet' });
