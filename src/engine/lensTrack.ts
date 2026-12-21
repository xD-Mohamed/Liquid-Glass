/**
 * The track has one row of real controls. The lower glass layer and the
 * moving lens have different optical limits for the background and ink.
 */
import { useEffect, useRef } from 'react';
import { guardSelection } from './selection';
import { createInkLens } from './refraction';
import { clamp, createSpring, rubberband, springFrom } from './spring';
import { haptic } from './haptics';

export interface LensTrackRefs {
  bar: React.RefObject<HTMLElement | null>;
  lens: React.RefObject<HTMLElement | null>;
  select: React.RefObject<HTMLElement | null>;
  glass: React.RefObject<HTMLElement | null>;
}

export interface LensTrackOptions {
  count: number;
  index: number;
  onSelect: (index: number) => void;
  /** How far past the bar's height the lifted lens reaches (px). */
  overhang: number;
  /** Extra width (as a fraction of a slot) the lifted lens gains. */
  spread: number;
  viscosity: number;
  still: boolean;
}

function response(weight: number) {
  return {
    lift: springFrom(.23 + weight * .23, .76 - weight * .08),
    follow: springFrom(.115 + weight * .094, .91 - weight * .08),
    snap: springFrom(.235 + weight * .16, .81 - weight * .085),
    release: springFrom(.22 + weight * .13, .78),
    strain: springFrom(.19 + weight * .14, .38),
  };
}

export function useLensTrack(refs: LensTrackRefs, options: LensTrackOptions) {
  const latest = useRef(options);
  latest.current = options;
  const api = useRef<{ setIndex: (index: number, instant?: boolean) => void } | null>(null);

  useEffect(() => {
    const bar = refs.bar.current;
    const lens = refs.lens.current;
    const glass = refs.glass.current;
    const select = refs.select.current;
    if (!bar || !lens || !glass || !select || !latest.current.count) return;

    const still = () => latest.current.still;
    let feel = response(latest.current.viscosity);
    let width = 0;
    let slot = 0;
    let rtl = false;
    // Content, aria-selected, Home and End use source order. The spring,
    // optical masks and pointer motion all use physical pixels from the left.
    const mirror = (index: number) => rtl ? latest.current.count - 1 - index : index;
    const xFor = (index: number) => mirror(index) * slot;
    const itemFor = (position: number) => mirror(clamp(Math.round(position / slot), 0, latest.current.count - 1));
    let height = 0;
    let pad = 0;
    let padY = 0;
    // The lens is laid out at its full lifted size (W×H) and only scaled
    // *down* toward the resting pill. At full lift it renders 1:1: true pill
    // curves and a pixel-sharp baked rim, never a stretched bitmap.
    let W = 0;
    let H = 0;
    let current = latest.current.index;
    let gesture: {
      id: number;
      startX: number;
      startY: number;
      anchor: number;
      moved: boolean;
      box: DOMRect;
      hovered: number;
      startedAt: number;
    } | null = null;
    let dropTimer = 0;
    let suppressClick = false;
    const buttons = Array.from(bar.querySelectorAll<HTMLElement>(':scope > [data-lg-item]'));
    const tabbar = bar.classList.contains('lg-track--tabbar');
    const inkLenses = buttons.map(button => createInkLens(button));
    const details = buttons.map(button => createInkLens(button, true));
    let hasDetail: boolean[] = [];
    let accent: string | undefined;
    const ink = buttons.map(() => -1);
    // Tint the real foreground as the curved lens passes. Never sample a
    // duplicate of the glyphs into the distortion map. Center positions come
    // from the measured slots, so no layout reads are needed during a drag.
    const tint = (at: number, half: number, lift: number, shift: number, lensHeight: number) => {
      for (let i = 0; i < buttons.length; i++) {
        const delta = at - xFor(i);
        if (lift > 0 && Math.abs(delta) < half + slot / 2) {
          inkLenses[i].paint(slot / 2 + delta, half * 2, lift, height / 2 + shift, lensHeight, W, H, tabbar ? 24 : 16, accent);
          if (hasDetail[i]) details[i].paint(slot / 2 + delta, half * 2, lift, height / 2 + shift, lensHeight, W, H, 24);
        } else {
          inkLenses[i].clear();
          details[i].clear();
        }
        if (!tabbar) continue;
        const feather = Math.min(24, slot * .32);
        const covered = clamp(.5 + (half - Math.abs(delta)) / (feather * 2), 0, 1);
        const coverage = covered * covered * (3 - 2 * covered);
        const percent = Math.round(100 * coverage);
        // Treat icon, count and label as one optical face. Grow about the
        // slot center, with no separate vertical displacement of letters.
        const zoom = 1 + .13 * lift * coverage;
        if (percent || ink[i] > 0) {
          buttons[i].style.setProperty('--lg-ink-zoom', zoom.toFixed(4));
          buttons[i].style.setProperty('--lg-ink-y', (shift * coverage).toFixed(2) + 'px');
        }
        if (ink[i] !== percent) {
          ink[i] = percent;
          buttons[i].style.setProperty('--lg-coverage', percent + '%');
        }
        if (percent === 0 || percent === 100 || !lift) {
          if (buttons[i].hasAttribute('data-lg-edge')) {
            buttons[i].removeAttribute('data-lg-edge');
            buttons[i].style.removeProperty('--lg-ink-start');
            buttons[i].style.removeProperty('--lg-ink-end');
          }
          continue;
        }
        const edge = delta < 0 ? 'left' : 'right';
        if (buttons[i].dataset.lgEdge !== edge) buttons[i].dataset.lgEdge = edge;
        buttons[i].style.setProperty('--lg-ink-start', ((delta - half) / zoom).toFixed(2) + 'px');
        buttons[i].style.setProperty('--lg-ink-end', ((delta + half) / zoom).toFixed(2) + 'px');
      }
    };
    const resetInk = () => {
      buttons.forEach((item,i) => {
        inkLenses[i].clear();
        details[i].clear();
        ink[i] = -1;
        item.removeAttribute('data-lg-edge');
        for (const key of ['--lg-coverage','--lg-ink-start','--lg-ink-end','--lg-ink-zoom','--lg-ink-y']) item.style.removeProperty(key);
      });
    };
    let shown = -1;
    const preview = (index = -1) => {
      if (shown === index) return;
      buttons[shown]?.removeAttribute('data-lg-preview');
      shown = index;
      bar.toggleAttribute('data-previewing', index !== -1);
      buttons[index]?.setAttribute('data-lg-preview', '');
    };

    const measure = () => {
      const style = getComputedStyle(bar);
      if (tabbar) {
        accent = style.getPropertyValue('--lg-track-active').trim() || style.getPropertyValue('--lg-accent').trim();
        hasDetail = buttons.map(button => !!button.querySelector('.lg-nav__detail'));
      }
      rtl = style.direction === 'rtl';
      width = bar.offsetWidth;
      pad = parseFloat(style.paddingLeft) || 0;
      padY = parseFloat(style.paddingTop) || 0;
      slot = Math.max(0, bar.clientWidth - pad - (parseFloat(style.paddingRight) || 0)) / latest.current.count;
      height = bar.clientHeight - padY - (parseFloat(style.paddingBottom) || 0);
      const { overhang, spread } = latest.current;
      H = Math.round(bar.offsetHeight + overhang);
      // Give narrow segments the same lifted clearance at their sides as
      // above/below. A percentage alone leaves short labels tightly boxed.
      W = Math.round(Math.max(slot * (1 + spread), slot + H - height));
      lens.style.width = `${W}px`;
      lens.style.height = `${H}px`;
      lens.style.left = `${pad + (slot - W) / 2}px`;
      lens.style.top = `${padY + (height - H) / 2}px`;
      const extra = tabbar ? Math.min(4, pad / 2) : 0;
      select.style.width = `${slot + 2 * extra}px`;
      select.style.left = `${pad - extra}px`;
    };

    let pending = false;
    let disposed = false;
    let pointer = 0;
    // Coalesce spring updates, with no layout reads during flight.
    const paint = () => {
      pending = false;
      if (disposed || !slot || !height) return;
      const at = x.value;
      if (!gesture && lift.target === 0 && lift.value < .01) delete bar.dataset.lifted;
      const lifted = bar.hasAttribute('data-lifted');
      const amount = lifted ? clamp(lift.value, 0, 1) : 0;
      const motion = !still();
      const rise = motion && lifted ? clamp(lift.value, 0, 1.07) : 0;
      // Travel and strain settle independently. The long axis rebounds
      // through neutral once after the finger brakes or changes direction.
      const stretch = motion ? clamp(strain.value, -.085, .255) * rise : 0;
      const pull = motion ? Math.abs(y.value) / H * rise : 0;
      const sx = (slot + (W - slot) * rise) / W * (1 + stretch - pull * .45);
      const sy = (height + (H - height) * rise) / H * (1 - stretch * .52 + pull);
      const shiftY = motion ? y.value * rise : 0;
      lens.style.transform = `translate(${at}px, ${shiftY}px) scale(${sx}, ${sy})`;
      if (lifted && lens.hasAttribute('data-lg-water')) lens.dispatchEvent(new Event('lg-fit'));
      select.style.transform = `translateX(${at}px)`;
      lens.style.opacity = lifted ? String(Math.min(1, .32 + amount * 1.35)) : '0';
      if (lifted) {
        // The carrier, its rim and its children lift as a single body. Keep
        // the original grid coordinates for hit testing. Keep the entire rail visible beneath the lens.
        const grow = 1 + rise * Math.min(.05, 14 / width);
        bar.style.setProperty('--lg-carrier-scale', grow.toFixed(5));
        preview(itemFor(at));
        tint(at, W * sx / 2, motion ? amount : 0, shiftY, H * sy);
      } else {
        bar.style.removeProperty('--lg-carrier-scale');
        if (shown >= 0) { preview(); resetInk(); }
      }
      // Keep the highlight inside the meniscus even past the last tab.
      if (gesture) {
        const offset = (pointer - pad - at - slot / 2) / slot;
        lens.style.setProperty('--lg-x', `${50 + 43 * Math.tanh(offset * 1.55)}%`);
      }
    };
    const schedule = () => {
      if (pending || disposed) return;
      pending = true;
      queueMicrotask(paint);
    };
    const strain = createSpring(0, feel.strain, schedule);
    const x = createSpring(0, feel.snap, (_, velocity) => {
      const speed = Math.abs(velocity);
      if (!still() && (gesture || lift.value > .01)) {
        const reach = gesture?.moved ? .135 : .105;
        const target = speed < 3 ? 0 : reach * Math.tanh(speed / Math.max(380, slot * 5));
        if (Math.abs(target - strain.target) > .001 || (!target && strain.target)) strain.set(target);
      }
      schedule();
    });
    const y = createSpring(0, feel.follow, schedule);
    const lift = createSpring(0, feel.lift, schedule);

    const place = (index: number, instant = false) => {
      current = index;
      if (!gesture) {
        x.tune(response(latest.current.viscosity).snap);
        x.set(xFor(index), instant || still());
      }
    };

    const position = (clientX: number) => {
      if (!gesture) return 0;
      const raw = gesture.anchor + (clientX - gesture.startX) * width / Math.max(1, gesture.box.width);
      const max = slot * (latest.current.count - 1);
      const give = still() ? 0 : Math.min(13, slot * .14);
      if (raw < 0) return rubberband(raw, give, .48);
      if (raw > max) return max + rubberband(raw - max, give, .48);
      return raw;
    };

    const light = (clientX: number, box: DOMRect) => {
      const fraction = clamp((clientX - box.left) / Math.max(1, box.width), 0, 1);
      pointer = fraction * width;
      glass.style.setProperty('--lg-x', `${fraction * 100}%`);
      schedule();
    };

    const onDown = (event: PointerEvent) => {
      delete bar.dataset.keyboard;
      if (!event.isPrimary || event.button !== 0 || gesture) return;
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-lg-item]');
      if (!target || target.parentElement !== bar) return;
      const index = Number(target.dataset.lgItem);
      measure();
      if (!slot) return;
      clearTimeout(dropTimer);
      feel = response(latest.current.viscosity);
      const box = bar.getBoundingClientRect();
      gesture = { id: event.pointerId, startX: event.clientX, startY: event.clientY, anchor: xFor(index), moved: false, box, hovered: index, startedAt: performance.now() };
      suppressClick = false;
      bar.dataset.lifted = '';
      strain.tune(feel.strain);
      if (!still()) strain.impulse(.92);
      lens.dataset.pressed = '';
      light(event.clientX, box);
      haptic();
      lift.tune(feel.lift);
      lift.set(1, still());
      y.tune(feel.follow);
      y.set(0, still());
      x.tune(feel.snap);
      x.set(xFor(index), still());
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('blur', onBlur);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.id) return;
      const dx = event.clientX - gesture.startX;
      if (!gesture.moved && Math.abs(dx) > 5) {
        gesture.moved = true;
        x.tune(feel.follow);
        try {
          bar.setPointerCapture(event.pointerId);
        } catch {
          /* already released */
        }
      }
      light(event.clientX, gesture.box);
      const dy = event.clientY - gesture.startY;
      if (!still()) y.set(rubberband(dy, tabbar ? .45 : Math.min(10, height * .18), .35));
      if (!gesture.moved) return;
      const at = position(event.clientX);
      x.set(at, still());
      const hovered = itemFor(at);
      if (hovered !== gesture.hovered) {
        gesture.hovered = hovered;
        haptic();
      }
    };

    const unbind = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onBlur);
    };
    const finish = (event?: PointerEvent) => {
      if (!gesture || (event && gesture.id !== event.pointerId)) return;
      const { moved, box, id, startedAt, anchor } = gesture;
      const index = itemFor(moved && event ? position(event.clientX) : anchor);
      const commit = event && (moved || (event.clientY >= box.top - 30 && event.clientY <= box.bottom + 30));
      gesture = null;
      unbind();
      suppressClick = true;
      delete lens.dataset.pressed;
      if (bar.hasPointerCapture?.(id)) bar.releasePointerCapture(id);
      const drop = () => {
        strain.set(0, still());
        lift.tune(feel.release);
        lift.set(0, still());
      };
      // Sustain a quick tap just long enough to see the lift. A deliberate
      // hold or cancelled gesture starts settling immediately on release.
      const hold = commit && !moved && !still()
        ? Math.max(0, 140 + latest.current.viscosity * 82 - (performance.now() - startedAt)) : 0;
      if (hold) dropTimer = window.setTimeout(drop, hold);
      else drop();
      y.tune(feel.release);
      y.set(0, still());
      if (commit) current = index;
      x.tune(feel.snap);
      x.set(xFor(current), still());
      if (commit && index !== latest.current.index) latest.current.onSelect(index);
    };

    const onUp = (event: PointerEvent) => finish(event);
    const onCancel = (event: PointerEvent) => {
      if (gesture?.id === event.pointerId && (event.type !== 'lostpointercapture' || event.target === bar)) finish();
    };
    const onBlur = () => finish();

    const onClick = (event: MouseEvent) => {
      if (suppressClick && event.detail !== 0) {
        suppressClick = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-lg-item]');
      if (!target) return;
      const index = Number(target.dataset.lgItem);
      if (index !== latest.current.index) latest.current.onSelect(index);
    };

    const onFocus = (event: FocusEvent) => {
      if (!gesture && event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
        bar.dataset.keyboard = '';
      }
    };
    const onKey = (event: KeyboardEvent) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
      if (!keys.includes(event.key)) return;
      bar.dataset.keyboard = '';
      event.preventDefault();
      const { count, index } = latest.current;
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? count - 1
            : (index + ((event.key === 'ArrowRight') !== rtl ? 1 : count - 1)) % count;
      latest.current.onSelect(next);
      buttons[next]?.focus();
    };

    const onTouchMove = (event: TouchEvent) => {
      // Holding the lens owns the gesture: the page must not scroll under it.
      if (gesture && event.cancelable) event.preventDefault();
    };

    const align = () => {
      measure();
      if (gesture && slot <= 0) onBlur();
      if (!gesture) x.set(xFor(current), true);
    };

    align();
    bar.dataset.ready = '';
    const observer = new ResizeObserver(align);
    observer.observe(bar);
    // Switching locale needn't resize the bar. Watch dir only, never the
    // animated styles on the rail or the moving lens.
    const direction = new MutationObserver(() => {
      if ((getComputedStyle(bar).direction === 'rtl') === rtl) return;
      if (gesture) onBlur();
      align();
    });
    for (let node: HTMLElement | null = bar; node; node = node.parentElement) {
      direction.observe(node, { attributes: true, attributeFilter: ['dir'] });
    }
    const unguard = guardSelection(bar);
    bar.addEventListener('pointerdown', onDown);
    bar.addEventListener('lostpointercapture', onCancel);
    bar.addEventListener('click', onClick, true);
    bar.addEventListener('focusin', onFocus);
    bar.addEventListener('keydown', onKey);
    bar.addEventListener('touchmove', onTouchMove, { passive: false });

    api.current = { setIndex: place };

    return () => {
      clearTimeout(dropTimer);
      api.current = null;
      disposed = true;
      unbind();
      [x, lift, y, strain].forEach((spring) => spring.stop());
      bar.style.removeProperty('--lg-carrier-scale');
      resetInk();
      inkLenses.forEach(optics => optics.dispose());
      details.forEach(optics => optics.dispose());
      unguard();
      observer.disconnect();
      direction.disconnect();
      bar.removeEventListener('pointerdown', onDown);
      bar.removeEventListener('lostpointercapture', onCancel);
      bar.removeEventListener('click', onClick, true);
      bar.removeEventListener('focusin', onFocus);
      bar.removeEventListener('keydown', onKey);
      bar.removeEventListener('touchmove', onTouchMove);
      delete bar.dataset.ready;
      delete bar.dataset.lifted;
      delete lens.dataset.pressed;
      lens.style.removeProperty('opacity');
      preview();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.count, options.still]);

  useEffect(() => {
    api.current?.setIndex(options.index);
  }, [options.index]);
}
