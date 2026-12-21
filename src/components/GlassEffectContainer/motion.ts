import type { Box, Region } from './geometry';

function distance(a: Box, b: Box) {
  return Math.hypot(Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w),
    Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h));
}

/** Null materializes/dissolves. Undefined removes motion. */
export interface Surface extends Region {
  key: number;
  exit?: boolean;
  target?: Box | null;
}

function closest(box: Region, others: Region[], spacing: number) {
  let nearest: Region | null = null;
  if (box.transition !== 'matchedGeometry') return nearest;
  for (const other of others) {
    if (other.transition !== 'matchedGeometry') continue;
    const gap = distance(box, other);
    if (gap <= spacing) {
      spacing = gap;
      nearest = other;
    }
  }
  return nearest;
}

function unchanged(a: Surface, b: Region) {
  return !a.exit && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h &&
    a.path === b.path && a.transition === b.transition &&
    a.ids.length === b.ids.length && a.ids.every((id, i) => b.ids[i] === id);
}

let serial = 0;

/** Only the optical layer survives an exit. Never clone interactive content
 * or delay a native button unmount. Each old surface can move just once. */
export function arrange(old: Surface[], next: Region[], spacing: number, instant: boolean): Surface[] {
  const available = new Set(old);
  const byID = new Map<string, Surface>();
  for (const surface of old) for (const id of surface.ids) byID.set(id, surface);
  const current = old.filter(surface => !surface.exit);
  const result: Surface[] = [];
  const claimed = new Set<string>();
  for (const region of next) {
    let match: Surface | undefined;
    for (const id of region.ids) {
      claimed.add(id);
      const prior = byID.get(id);
      if (prior && available.has(prior)) match ??= prior;
    }
    if (match) available.delete(match);
    if (match && unchanged(match, region) && (!instant || match.target === undefined)) {
      result.push(match);
      continue;
    }
    // Copy only the old box. Retaining the previous Surface would keep
    // every past clip path alive for the lifetime of a moving control.
    let target: Box | null | undefined;
    if (!instant && region.transition !== 'identity') {
      target = match ? { x: match.x, y: match.y, w: match.w, h: match.h } : closest(region, current, spacing);
    }
    result.push({ ...region, key: match?.key ?? ++serial, target });
  }
  if (!instant) for (const surface of available) {
    if (surface.transition === 'identity' || surface.ids.some(id => claimed.has(id))) continue;
    result.push(surface.exit ? surface : { ...surface, exit: true, target: closest(surface, next, spacing) });
  }
  return result;
}

export function animateSurface(element: HTMLElement, surface: Surface, finish: () => void) {
  const { target, exit, x, y, w, h } = surface;
  if (target === undefined || typeof element.animate !== 'function') {
    if (exit) finish();
    return;
  }
  const start = target ? {
    transform: `translate(${target.x - x + (target.w - w) / 2}px,${target.y - y + (target.h - h) / 2}px) scale(${target.w / w},${target.h / h})`,
    opacity: exit ? 0 : 1,
  } : { transform: 'translate(0,4px) scale(.94)', opacity: 0 };
  const end = { transform: 'none', opacity: 1 };
  const animation = element.animate(exit ? [end, start] : [start, end], {
    duration: exit ? 190 : target ? 350 : 240,
    easing: exit ? 'cubic-bezier(.4,0,.9,.7)' : 'cubic-bezier(.22,1.13,.33,1)',
    fill: exit ? 'forwards' : 'none',
  });
  if (exit) animation.onfinish = finish;
  return () => {
    animation.onfinish = null;
    animation.cancel();
  };
}
