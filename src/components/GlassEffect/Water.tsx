import React, { useEffect, useRef } from 'react';
import { createWater, type RailGeometry, type WaterConfig } from '../../engine/water';
import { allowWater, governRefraction } from '../../engine/quality';
import { mediaCrop, type GlassBackdrop } from './adapt';

let activeContexts = 0;

// Read the composited rail's CSS inputs, not its pixels. The animated lens
// may extend well beyond the rail, so its rect cannot substitute for this one.
function railGeometry(node: HTMLElement, lens: DOMRect): RailGeometry {
  const rail = node.getBoundingClientRect();
  const css = getComputedStyle(node);
  const value = css.backgroundColor;
  const components: string[] = value.slice(value.indexOf('(') + 1).replace(/^display-p3\s*/, '').match(/(?:\d*\.)?\d+%?/g) ?? [];
  const channel = (part: string, scale: number) => parseFloat(part) / (part.endsWith('%') ? 100 : scale);
  const scale = value.startsWith('rgb') ? 255 : 1;
  const fill: RailGeometry['fill'] = components.length >= 3
    ? [channel(components[0], scale), channel(components[1], scale), channel(components[2], scale),
      components[3] ? channel(components[3], 1) : 1]
    : [0, 0, 0, 0];
  const filters = css.backdropFilter || css.getPropertyValue('-webkit-backdrop-filter');
  const amount = (name: string, fallback: number) => {
    const part = filters.split(name + '(')[1]?.split(')')[0];
    return part ? channel(part, 1) : fallback;
  };
  const corner = css.borderTopLeftRadius;
  const renderScale = rail.width / Math.max(1, node.offsetWidth);
  const radius = (parseFloat(corner) || 0) * (corner.endsWith('%') ? Math.min(rail.width, rail.height) / 100 : renderScale);
  return {
    lens, rail, fill, radius, renderScale,
    blur: amount('blur', 0),
    saturation: amount('saturate', 1),
    brightness: amount('brightness', 1),
    contrast: amount('contrast', 1),
  };
}

function observeRail(rail: HTMLElement, source: HTMLElement, notify: () => void) {
  const track = rail.parentElement!;
  const mode = matchMedia('(prefers-color-scheme: dark)');
  // Only authored optical styles on the animated nodes should invalidate
  // the lens. Ignore the per-frame spring transforms and pointer variables.
  const signature = () => [track, rail].map(node =>
    ['background', 'background-color', 'backdrop-filter', '--lg-navigation-fill', '--lg-tab-fill',
      '--lg-glass-fill', '--lg-glass-blur', '--lg-saturate', '--lg-brightness']
      .map(name => node.style.getPropertyValue(name)).join('|')).join('/');
  let previous = signature();
  const observer = new MutationObserver(records => {
    const next = signature();
    if (next !== previous || records.some(record => record.attributeName !== 'style' ||
      (record.target !== rail && record.target !== track))) notify();
    previous = next;
  });
  const watch = (node: HTMLElement) => observer.observe(node, {
    attributes: true, attributeFilter: ['class', 'style', 'data-theme'],
  });
  for (let node: HTMLElement | null = rail; node; node = node.parentElement) watch(node);
  watch(source);
  mode.addEventListener?.('change', notify);
  rail.addEventListener('transitionend', notify);
  source.addEventListener('transitionend', notify);
  return () => {
    observer.disconnect();
    mode.removeEventListener?.('change', notify);
    rail.removeEventListener('transitionend', notify);
    source.removeEventListener('transitionend', notify);
  };
}

/** Reserved for a few featured surfaces. Other controls share cached CSS optics. */
export function Water({ backdrop, config, onActive, trackMotion = false }: {
  trackMotion?: boolean;
  onActive: (active: boolean) => void;
  backdrop: React.RefObject<GlassBackdrop | null>;
  config: WaterConfig;
}) {
  const layer = useRef<HTMLSpanElement>(null);
  const options = useRef(config);
  const invalidate = useRef<() => void>(undefined);
  useEffect(() => {
    options.current = config;
    invalidate.current?.();
  });

  useEffect(() => {
    const mount = layer.current;
    const host = mount?.parentElement;
    const source = backdrop.current;
    if (!mount || !host || !source) return;
    const rail = trackMotion ? host.parentElement?.querySelector<HTMLElement>(':scope > .lg-track__glass') : null;
    if (trackMotion && !rail) return;
    return governRefraction(mount, level => {
      if (!allowWater() || activeContexts >= 4) return () => {};
      const compact = level === 'low';
      const canvas = document.createElement('canvas');
      const gpu = createWater(canvas, compact, trackMotion);
      let geometry: RailGeometry | undefined;
      if (!gpu) return () => {};
      activeContexts++;
      mount.appendChild(canvas);
      const video = source instanceof HTMLVideoElement ? source : null;
      let visible = true, dirty = true, resized = true, lost = false, touched = false;
      let frame = 0, timer = 0, last = 0, movieTime = -1, settle = 0;
      // WebKit can present a canvas upload one draw late. Re-present the
      // last settled frame once without uploading the source a second time.
      const webkit = trackMotion && /AppleWebKit/.test(navigator.userAgent) && !/Chrom(e|ium)/.test(navigator.userAgent);
      let impulse = -10000, pressure = 0, x = .3, y = .14;
      const clear = () => {
        if (host.hasAttribute('data-lg-water')) onActive(false);
        delete host.dataset.lgWater;
        cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        window.clearTimeout(settle);
        frame = timer = settle = 0;
      };
      const queue = () => {
        window.clearTimeout(timer);
        if (!frame && visible && !document.hidden && !lost) frame = requestAnimationFrame(paint);
      };
      function paint(now: number) {
        if (!host || !source || !gpu) return;
        frame = 0;
        if (lost || !visible || document.hidden) return;
        const m = options.current;
        const still = m.motion === 'still';
        const playing = video && !video.paused && !video.ended &&
          (!trackMotion || host.parentElement?.hasAttribute('data-lifted'));
        const age = still ? 10 : Math.max(0, (now - impulse) / 1000);
        const moving = !trackMotion && age < .72;
        if (resized || dirty || moving) {
          const view = mediaCrop(source, host);
          if (!view || view.sw > gpu.max || view.sh > gpu.max || view.sw * view.sh > 16777216 ||
              view.x + view.w < 0 || view.y + view.h < 0 || view.x > view.sw || view.y > view.sh) {
            clear();
            return;
          }
          const { x, y, w, h, sw, sh } = view;
          const radius = getComputedStyle(host).borderTopLeftRadius;
          const ellipse = radius === '50%';
          // Transform changes affect the sampled coordinates, not the texture
          // allocation. Reallocating the drawing buffer per spring frame stutters.
          const width = host.offsetWidth, height = host.offsetHeight;
          const corner = (parseFloat(radius) || 0) * (radius.endsWith('%') ? Math.min(width, height) / 100 : 1);
          if (rail) {
            geometry = railGeometry(rail, view.glass);
            const filter = getComputedStyle(source).filter;
            if (canvas.style.filter !== filter) canvas.style.filter = filter;
          }
          gpu.fit(width, height, corner, ellipse, [x / sw, y / sh, w / sw, h / sh], geometry?.renderScale);
          resized = false;
        }
        if (dirty || (video && movieTime !== video.currentTime)) {
          try {
            if (video && video.readyState < 2) return;
            gpu.upload(source);
            movieTime = video?.currentTime ?? -1;
            dirty = false;
          } catch {
            // A cross-origin source may be displayable but unavailable as a texture.
            clear();
            return;
          }
        }
        const dt = Math.min(64, now - last);
        last = now;
        const target = host.hasAttribute('data-pressed') && !still ? 1 : 0;
        pressure = moving ? pressure + (target - pressure) * (1 - Math.exp(-dt / (40 + m.viscosity * 65))) : target;
        if (trackMotion) x = (parseFloat(host.style.getPropertyValue('--lg-x')) || 50) / 100;
        gpu.paint(m, x, y, pressure, geometry);
        if (!host.hasAttribute('data-lg-water')) {
          // Exchange the fallback for the first complete GPU frame. React
          // releases the previous optical map on the next commit.
          host.removeAttribute('data-lg-rim');
          host.removeAttribute('data-lg-refract');
          host.dataset.lgWater = '';
          onActive(true);
        }
        if (moving || playing) {
          if (compact) timer = window.setTimeout(queue, 24);
          else queue();
        }
      }
      const resize = () => { resized = true; queue(); };
      const update = () => {
        resize();
        if (webkit && !video) {
          window.clearTimeout(settle);
          settle = window.setTimeout(resize, 72);
        }
      };
      const refresh = () => { dirty = true; update(); };
      invalidate.current = update;
      const point = (event: PointerEvent) => {
        if (!options.current.interactive || !event.isPrimary || options.current.motion === 'still') return;
        const r = host!.getBoundingClientRect();
        if (!r.width || !r.height) return;
        x = (event.clientX - r.left) / r.width;
        y = (event.clientY - r.top) / r.height;
        resized = true;
        if (event.type === 'pointerdown') {
          touched = true;
          impulse = performance.now();
        }
        queue();
      };
      const release = () => {
        if (!touched) return;
        touched = false;
        impulse = performance.now();
        queue();
      };
      const loss = () => { lost = true; clear(); };
      const size = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      size?.observe(host);
      size?.observe(source);
      if (rail) size?.observe(rail);
      const unwatch = rail ? observeRail(rail, source, update) : undefined;
      const intersect = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) resize();
        else clear();
      }) : null;
      intersect?.observe(host);
      const visibility = () => document.hidden ? clear() : resize();
      canvas.addEventListener('webglcontextlost', loss);
      host.addEventListener('pointerdown', point);
      host.addEventListener('pointermove', point, { passive: true });
      host.addEventListener('lg-fit', resize);
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      window.addEventListener('blur', release);
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', visibility);
      document.addEventListener('scroll', resize, { capture: true, passive: true });
      for (const key of ['loadeddata', 'play', 'seeked', 'load', 'lg-refresh']) source.addEventListener(key, refresh);
      queue();
      return () => {
        clear();
        invalidate.current = undefined;
        unwatch?.();
        size?.disconnect();
        intersect?.disconnect();
        canvas.removeEventListener('webglcontextlost', loss);
        host.removeEventListener('pointerdown', point);
        host.removeEventListener('pointermove', point);
        host.removeEventListener('lg-fit', resize);
        window.removeEventListener('pointerup', release);
        window.removeEventListener('pointercancel', release);
        window.removeEventListener('blur', release);
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', visibility);
        document.removeEventListener('scroll', resize, true);
        for (const key of ['loadeddata', 'play', 'seeked', 'load', 'lg-refresh']) source.removeEventListener(key, refresh);
        canvas.remove();
        gpu.dispose();
        activeContexts--;
      };
    });
  }, [backdrop, onActive, trackMotion]);
  return <span ref={layer} aria-hidden="true" className="lg-water" />;
}
