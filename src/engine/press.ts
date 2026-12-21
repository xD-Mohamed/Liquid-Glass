/**
 * Pointer highlight, elevation and pressure share a continuous spring state.
 * Keep the first highlight immediate even when the surface has a slow settle.
 */
import { useEffect } from 'react';
import { SPRINGS, clamp, createSpring, rubberband, springFrom, type Spring, type SpringConfig } from './spring';
import { guardSelection } from './selection';

export type GlassHoverEffect = 'automatic' | 'highlight' | 'lift' | 'none';

export interface PressOptions {
  /** Fractional lift. The default varies with the area of the control. */
  grow?: number;
  hoverEffect?: GlassHoverEffect;
  /** How far (px) the shape may lean toward a drag. */
  lean?: number;
  /** Maximum directional flex while dragging. */
  stretch?: number;
  /** Slower, heavier settling at 1. */
  viscosity?: number;
  /** Keep scrolling, text selection, and descendant controls native. */
  passive?: boolean;
  /** Publish spring values as --lg-press-sx/sy and --lg-press-x/y.
   * The host stylesheet determines which box receives the transform. */
  materialOnly?: boolean;
  disabled?: boolean;
}

/** Give a press an initial velocity so a down/up pair in the same frame
 * still travels. Only supply the missing velocity on a repeated press. */
export function pressSpring(spring: Spring, target: number, feel: SpringConfig) {
  spring.tune(feel);
  spring.set(target);
  const velocity = (target - spring.value) * Math.sqrt(feel.stiffness) * .78;
  if (velocity > 0 && velocity > spring.velocity) spring.impulse(velocity - spring.velocity);
}

export function usePress(ref: React.RefObject<HTMLElement | null>, options: PressOptions = {}) {
  const {
    grow, lean = 10, stretch = .2, disabled = false, passive = false, materialOnly = false,
    viscosity = .8, hoverEffect = 'automatic',
  } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;

    const weight = clamp(viscosity, 0, 1);
    const follow = springFrom(.14 + weight * .12, .76);
    const press = springFrom(.19 + weight * .12, .74);
    const release = springFrom(.39 + weight * .17, .47 + weight * .055);
    const hoverKind = hoverEffect === 'automatic' ? (passive ? 'highlight' : 'lift') : hoverEffect;
    let inside = false;
    const v = { sx: 1, sy: 1, tx: 0, ty: 0 };
    let pending = false, disposed = false;
    const paint = () => {
      pending = false;
      if (disposed) return;
      if (materialOnly) {
        const moving = v.sx !== 1 || v.sy !== 1 || v.tx !== 0 || v.ty !== 0;
        if (moving !== el.hasAttribute('data-lg-moving')) el.toggleAttribute('data-lg-moving', moving);
        for (const [key, value] of [['sx', v.sx], ['sy', v.sy], ['x', v.tx], ['y', v.ty]] as const) {
          const scale = key === 'sx' || key === 'sy';
          const name = '--lg-press-' + key;
          if (value === (scale ? 1 : 0)) el.style.removeProperty(name);
          else el.style.setProperty(name, scale ? value.toFixed(5) : value.toFixed(3) + 'px');
        }
        return;
      }
      if (v.sx === 1 && v.sy === 1) el.style.removeProperty('scale');
      else el.style.scale = `${v.sx.toFixed(5)} ${v.sy.toFixed(5)}`;
      if (v.tx === 0 && v.ty === 0) el.style.removeProperty('translate');
      else el.style.translate = `${v.tx.toFixed(3)}px ${v.ty.toFixed(3)}px`;
    };
    const springs = (['sx', 'sy', 'tx', 'ty'] as const).map((key) =>
      createSpring(key[0] === 's' ? 1 : 0, SPRINGS.release, (value) => {
        v[key] = value;
        if (!pending) {
          pending = true;
          queueMicrotask(paint);
        }
      }),
    );
    const to = (targets: number[], feel: typeof SPRINGS.press) =>
      springs.forEach((s, i) => {
        s.tune(feel);
        s.set(targets[i]);
      });

    let pointer: { id: number; x: number; y: number; box: DOMRect; base: number; w: number; h: number } | null = null;

    const lightSpring = (axis: string, origin: number) =>
      createSpring(origin, follow, value => el.style.setProperty('--lg-' + axis, value.toFixed(2) + '%'));
    const x = lightSpring('x', 30), y = lightSpring('y', 14);
    const light = (event: PointerEvent, box: DOMRect, instant = false) => {
      x.set(clamp((event.clientX - box.left) / (box.width || 1), 0, 1) * 100, instant);
      y.set(clamp((event.clientY - box.top) / (box.height || 1), 0, 1) * 100, instant);
    };
    const hover = (event: PointerEvent, feel = follow) => {
      if (pointer || hoverKind === 'none' || event.pointerType === 'touch' || event.buttons ||
          el.matches(':disabled,[aria-disabled="true"]')) return;
      inside = true;
      if (el.dataset.lgHover !== hoverKind) el.dataset.lgHover = hoverKind;
      const box = el.getBoundingClientRect();
      light(event, box);
      if (hoverKind === 'lift' || (materialOnly && el.hasAttribute('data-lg-flex'))) {
        const px = clamp((event.clientX - box.left) / (box.width || 1), 0, 1) - .5;
        const py = clamp((event.clientY - box.top) / (box.height || 1), 0, 1) - .5;
        const rise = hoverKind === 'lift' ? 1.035 : 1.017;
        to([rise, rise, px * 4, py * 3 - 1], feel);
      }
    };
    const leave = () => {
      inside = false;
      delete el.dataset.lgHover;
      if (pointer) return;
      x.set(30);
      y.set(14);
      to([1, 1, 0, 0], release);
    };

    const track = (event: PointerEvent) => {
      if (!pointer) return;
      const { box, base, w, h } = pointer;
      light(event, box);
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      const dist = Math.hypot(dx, dy);
      // Bound the strain along each axis while preserving area in the other.
      const cx = dist ? (dx / dist) ** 2 : 0;
      const cy = dist ? (dy / dist) ** 2 : 0;
      const span = Math.min(w * cx + h * cy, 90);
      const reach = rubberband(dist, span * stretch * 1.7, .62);
      const ex = (reach * cx) / w;
      const ey = (reach * cy) / h;
      // Half the added length shifts the centre, pinning the trailing edge;
      // a small lean on top lets the whole drop give a little.
      const tx = Math.sign(dx) * (reach * cx * base) / 2 + rubberband(dx, lean * 0.6, 0.4);
      const ty = Math.sign(dy) * (reach * cy * base) / 2 + rubberband(dy, lean * 0.6, 0.4);
      to([base * (1 + ex - ey * .43), base * (1 + ey - ex * .43), tx, ty], follow);
    };

    const move = (event: PointerEvent) => {
      if (event.pointerId === pointer?.id) track(event);
    };

    const up = (event?: PointerEvent) => {
      if (!pointer || (event && event.pointerId !== pointer.id)) return;
      pointer = null;
      delete el.dataset.pressed;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', blur);
      if (inside && event?.type === 'pointerup' && event.pointerType !== 'touch' && el.matches(':hover')) {
        // A highlight-only hover doesn't set a scale target. Always release
        // the press first, then let a lifting hover retarget the same spring.
        to([1, 1, 0, 0], release);
        hover(event, release);
      } else leave();
    };

    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || pointer) return;
      if (passive && event.target instanceof Element) {
        // A slider receives the pointer on its custom rail, not the input.
        // A nested control owns its gesture. Plain toolbar items belong to
        // the shared capsule and therefore move with the other members.
        if (event.defaultPrevented) return;
        const control = event.target.closest(materialOnly
          ? '[data-liquid-glass],[data-lg-press],.lg-slider,.lg-switch,.lg-track,.lg-menu-surface,.lg-picker-popup'
          : 'input,button,a,select,textarea,[contenteditable],[data-lg-press],[data-liquid-glass]');
        if (control && control !== el && el.contains(control)) return;
      }
      if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return;
      const box = el.getBoundingClientRect();
      const w = el.offsetWidth || 1;
      const h = el.offsetHeight || 1;
      const natural = clamp(9 / Math.sqrt(w * h), .065, .2);
      const amount = (grow ?? natural) * (event.pointerType === 'mouse' ? .84 : 1);
      const base = 1 + amount;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, box, base, w, h };
      el.dataset.pressed = '';
      light(event, box, true);
      pressSpring(springs[0], base, press);
      pressSpring(springs[1], base, press);
      for (let i = 2; i < 4; i++) {
        springs[i].tune(press);
        springs[i].set(0);
      }
      window.addEventListener('blur', blur);
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    };

    const blur = () => up();
    // Older iOS ignores touch-action on some elements; a held press owns the gesture.
    const hold = (event: TouchEvent) => {
      if (pointer && event.cancelable) event.preventDefault();
    };
    // A link or image inside the glass would otherwise be picked up by the
    // browser's own drag (Safari shows a floating link and steals the
    // pointer), so the glass stops following until the drag is pulled
    // further. Pressed glass is held, never dragged out.
    const noDrag = (event: DragEvent) => event.preventDefault();
    if (!passive) {
      el.setAttribute('data-lg-press', '');
      el.addEventListener('dragstart', noDrag);
      el.addEventListener('touchmove', hold, { passive: false });
    }
    const unguard = passive ? undefined : guardSelection(el);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerenter', hover, { passive: true });
    el.addEventListener('pointermove', hover, { passive: true });
    el.addEventListener('pointerleave', leave);
    return () => {
      disposed = true;
      up();
      [...springs, x, y].forEach((s) => s.stop());
      unguard?.();
      delete el.dataset.lgHover;
      el.removeEventListener('pointerenter', hover);
      el.removeEventListener('pointermove', hover);
      el.removeEventListener('pointerleave', leave);
      el.style.removeProperty('--lg-x');
      el.style.removeProperty('--lg-y');
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('touchmove', hold);
      el.removeEventListener('dragstart', noDrag);
      if (!passive) el.removeAttribute('data-lg-press');
      window.removeEventListener('blur', blur);
      if (materialOnly) {
        el.removeAttribute('data-lg-moving');
        for (const key of ['sx', 'sy', 'x', 'y']) el.style.removeProperty('--lg-press-' + key);
      } else {
        el.style.removeProperty('scale');
        el.style.removeProperty('translate');
      }
    };
  }, [ref, grow, lean, stretch, disabled, viscosity, passive, materialOnly, hoverEffect]);
}
