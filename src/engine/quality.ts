/**
 * Auto pauses backdrop refraction while scrolling and lowers the resting
 * quality if the device drops frames. Explicit high quality keeps live
 * refraction even during scroll. Forced system colors suspend optical work.
 */
export type GlassQuality = 'auto' | 'high' | 'low';
/** Explicit low disables media rendering. An automatic downgrade still permits a 1x lens. */
export const allowWater = () => pinned !== 'low';
type Level = Exclude<GlassQuality, 'auto'>;

let pinned: GlassQuality = 'auto';
let level: Level = 'high';
let offscreen: IntersectionObserver | null = null;
let opaque: MediaQueryList | null = null;
const subscribers = new Set<() => void>();
interface Lifecycle {
  near?: (value: boolean) => void;
  quality?: (level: Level) => void;
}
const observed = new Map<Element, Lifecycle>();
const root = () => document.documentElement;

function refresh() {
  for (const subscriber of subscribers) subscriber();
}

function apply(next: Level) {
  if (root().getAttribute('data-lg-quality') !== next) root().setAttribute('data-lg-quality', next);
  if (level === next) return;
  level = next;
  refresh();
}

function guess(): Level {
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return 'low';
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) return 'low';
  return 'high';
}

let frame = 0;
let probes = 0;
let timer = 0;

function probe() {
  if (frame || probes >= 2 || pinned !== 'auto' || level === 'low') return;
  probes++;
  let count = 0;
  let slow = 0;
  let last = 0;
  const end = performance.now() + 2000;
  const step = (now: number) => {
    if (last) {
      count++;
      if (now - last > 26) slow++;
    }
    last = now;
    if (now < end && count < 120) {
      frame = requestAnimationFrame(step);
      return;
    }
    frame = 0;
    if (count >= 20 && slow / count > 0.2) apply('low');
  };
  frame = requestAnimationFrame(step);
}

function settle() {
  timer = 0;
  root().removeAttribute('data-lg-scrolling');
}

function stopScroll() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  clearTimeout(timer);
  settle();
}

function onScroll() {
  if (pinned === 'high' || opaque?.matches) return;
  if (!timer) {
    root().setAttribute('data-lg-scrolling', '');
    probe();
  } else clearTimeout(timer);
  timer = window.setTimeout(settle, 140);
}

function start() {
  apply(pinned === 'auto' ? (probes ? level : guess()) : pinned);
  // Motion and transparency are app decisions. Keep forced system colors intact.
  opaque = window.matchMedia?.('(forced-colors: active)') ?? null;
  if (opaque?.addEventListener) opaque.addEventListener('change', refresh);
  else opaque?.addListener?.(refresh);
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  if (typeof IntersectionObserver === 'function') {
    offscreen = new IntersectionObserver(
      (entries, observer) => {
        if (observer !== offscreen) return;
        for (const entry of entries) {
          const lifecycle = observed.get(entry.target);
          if (!lifecycle) continue;
          entry.target.toggleAttribute('data-lg-offscreen', !entry.isIntersecting);
          lifecycle.near?.(entry.isIntersecting);
        }
      },
      { rootMargin: '25% 0px' },
    );
  }
}

function stop() {
  stopScroll();
  document.removeEventListener('scroll', onScroll, { capture: true });
  if (opaque?.removeEventListener) opaque.removeEventListener('change', refresh);
  else opaque?.removeListener?.(refresh);
  opaque = null;
  offscreen?.disconnect();
  offscreen = null;
}

/** Run the optical effect only while glass is visible to the user. */
export function governRefraction(
  element: HTMLElement, mount: (quality: Level) => () => void, lifecycle: Lifecycle = {},
): () => void {
  if (!subscribers.size) start();
  let clean: (() => void) | undefined;
  const sync = () => {
    // An optical surface can keep using its current rim until the new
    // quality map arrives. Media renderers still recreate the GPU context.
    if (clean && !opaque?.matches && lifecycle.quality) return lifecycle.quality(level);
    clean?.();
    clean = opaque?.matches ? undefined : mount(level);
  };
  subscribers.add(sync);
  observed.set(element, lifecycle);
  offscreen?.observe(element);
  sync();
  return () => {
    if (!subscribers.delete(sync)) return;
    clean?.();
    if (observed.get(element) === lifecycle) {
      observed.delete(element);
      offscreen?.unobserve(element);
      element.removeAttribute('data-lg-offscreen');
    }
    if (!subscribers.size) stop();
  };
}

/** Auto uses device hints and frame timings. High keeps live refraction
 * during scroll. Low leaves surfaces with blur and rim only. */
export function setGlassQuality(quality: GlassQuality) {
  const previous = pinned;
  pinned = quality;
  if (typeof window === 'undefined') return;
  stopScroll();
  probes = 0;
  const next = quality === 'auto' ? guess() : quality;
  if (level === 'low' && next === 'low' && previous !== pinned) refresh();
  apply(next);
}
