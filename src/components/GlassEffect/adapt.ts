import { useEffect } from 'react';

export type GlassBackdrop = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;

export function mediaCrop(source: GlassBackdrop, host: HTMLElement) {
  const sw = source instanceof HTMLImageElement ? source.naturalWidth :
    source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const sh = source instanceof HTMLImageElement ? source.naturalHeight :
    source instanceof HTMLVideoElement ? source.videoHeight : source.height;
  if (!sw || !sh) return;
  const rect = source.getBoundingClientRect();
  const glass = host.getBoundingClientRect();
  const fit = getComputedStyle(source).objectFit;
  let sx = rect.width / sw, sy = rect.height / sh;
  if (fit === 'cover') sx = sy = Math.max(sx, sy);
  if (fit === 'contain') sx = sy = Math.min(sx, sy);
  if (!sx || !sy || !glass.width || !glass.height) return;
  const x = (glass.left - rect.left - (rect.width - sw * sx) / 2) / sx;
  const y = (glass.top - rect.top - (rect.height - sh * sy) / 2) / sy;
  return { x, y, w: glass.width / sx, h: glass.height / sy, sw, sh, glass };
}

/** Explicit opt-in. Browsers don't expose the compositor's arbitrary DOM pixels. */
export function useGlassBackdrop(
  ref: React.RefObject<HTMLElement | null>,
  backdrop?: React.RefObject<GlassBackdrop | null>,
) {
  useEffect(() => {
    const source = backdrop?.current;
    const host = ref.current;
    if (!source || !host) return;
    const sample = document.createElement('canvas');
    sample.width = sample.height = 4;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    let frame = 0;
    let blocked = false;
    let visible = true;
    let timer = 0;

    const read = () => {
      frame = 0;
      if (blocked || !visible || document.hidden) return;
      const view = mediaCrop(source, host);
      if (!view) return;
      const { x, y, w, h } = view;
      try {
        ctx.clearRect(0, 0, 4, 4);
        ctx.drawImage(source, x, y, w, h, 0, 0, 4, 4);
        const pixels = ctx.getImageData(0, 0, 4, 4).data;
        let sum = 0, alpha = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const a = pixels[i + 3];
          sum += a * (pixels[i] * .2126 + pixels[i + 1] * .7152 + pixels[i + 2] * .0722);
          alpha += a;
        }
        if (!alpha) {
          delete host.dataset.lgBackdrop;
          return;
        }
        // Hysteresis keeps the text stable as detail passes beneath the view.
        const tone = sum / alpha > (host.dataset.lgBackdrop === 'light' ? 134 : 154) ? 'light' : 'dark';
        if (host.dataset.lgBackdrop !== tone) host.dataset.lgBackdrop = tone;
      } catch {
        // Cross-origin media without CORS can never be sampled. Keep the app theme.
        blocked = true;
        delete host.dataset.lgBackdrop;
        window.clearInterval(timer);
      }
    };
    const schedule = () => {
      if (!blocked && visible && !frame) frame = requestAnimationFrame(read);
    };
    const refresh = () => {
      window.clearInterval(timer);
      if (visible && !document.hidden && !blocked && source instanceof HTMLVideoElement && !source.paused)
        timer = window.setInterval(schedule, 180);
      schedule();
    };
    const reset = () => {
      blocked = false;
      sample.width = 4;
      refresh();
    };
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    size?.observe(source);
    size?.observe(host);
    const viewport = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    }) : null;
    viewport?.observe(host);
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('resize', schedule);
    for (const event of ['load', 'loadeddata']) source.addEventListener(event, reset);
    for (const event of ['play', 'pause', 'seeked', 'lg-refresh']) source.addEventListener(event, refresh);
    refresh();
    return () => {
      window.clearInterval(timer);
      cancelAnimationFrame(frame);
      size?.disconnect();
      viewport?.disconnect();
      document.removeEventListener('scroll', schedule, true);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('resize', schedule);
      for (const event of ['load', 'loadeddata']) source.removeEventListener(event, reset);
      for (const event of ['play', 'pause', 'seeked', 'lg-refresh']) source.removeEventListener(event, refresh);
      delete host.dataset.lgBackdrop;
    };
  }, [ref, backdrop]);
}
