export type GlassEffectTransition = 'matchedGeometry' | 'materialize' | 'identity';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Member extends Box {
  id: string;
  union?: string;
  transition: GlassEffectTransition;
}

export interface Region extends Box {
  ids: string[];
  transition: GlassEffectTransition;
  path?: string;
}

function enclose(a: Box, b: Box) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

const round = (x: number) => Math.round(x * 100) / 100;

function outline(rect: Box, radius: number, origin: Box) {
  const r = Math.min(rect.w / 2, rect.h / 2, radius);
  const x = rect.x - origin.x, y = rect.y - origin.y;
  const edge = (a: number, b: number) => `A${r} ${r} 0 0 1 ${a} ${b}`;
  return `M${x + r} ${y}H${x + rect.w - r}${edge(x + rect.w, y + r)}` +
    `V${y + rect.h - r}${edge(x + rect.w - r, y + rect.h)}` +
    `H${x + r}${edge(x, y + rect.h - r)}V${y + r}${edge(x + r, y)}Z`;
}

// A rounded box is a rectangle of circle centers expanded by r. Find the
// closest pair of centers, including diagonally-offset and vertical pills.
function nearest(a: number, b: number, c: number, d: number) {
  if (b < c) return [b, c];
  if (d < a) return [a, d];
  const middle = (Math.max(a, c) + Math.min(b, d)) / 2;
  return [middle, middle];
}

function neck(a: Box, b: Box, radius: number, spacing: number) {
  const ra = Math.min(a.w / 2, a.h / 2, radius || Infinity);
  const rb = Math.min(b.w / 2, b.h / 2, radius || Infinity);
  const [ax, bx] = nearest(a.x + ra, a.x + a.w - ra, b.x + rb, b.x + b.w - rb);
  const [ay, by] = nearest(a.y + ra, a.y + a.h - ra, b.y + rb, b.y + b.h - rb);
  const length = Math.hypot(bx - ax, by - ay);
  const gap = Math.max(0, length - ra - rb);
  if (gap > spacing) return;
  if (!length) return () => '';

  // Attach two cubic curves tangentially to the circles. At the threshold
  // they meet at a point and under compression they become a single hull.
  const nx = (bx - ax) / length, ny = (by - ay) / length;
  const angle = Math.PI / 2 * Math.sqrt(1 - gap / (spacing || 1));
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const reach = Math.min((length - (ra + rb) * cos) / 2, Math.min(ra, rb) * sin * 1.24);
  return (origin: Box) => {
    const point = (x: number, y: number, u: number, v: number) =>
      `${round(x - origin.x + nx * u + ny * v)} ${round(y - origin.y + ny * u - nx * v)}`;
    const side = (top: number, handle = 0) => point(ax, ay, ra * cos + handle * sin, top * (ra * sin - handle * cos));
    const end = (top: number, handle = 0) => point(bx, by, -rb * cos - handle * sin, top * (rb * sin - handle * cos));
    return `M${side(1)}C${side(1, reach)} ${end(1, reach)} ${end(1)}L${end(-1)}` +
      `C${end(-1, reach)} ${side(-1, reach)} ${side(-1)}Z`;
  };
}

/** Aligned controls use a continuous surface. Only offset silhouettes
 * need a custom clip to keep otherwise empty corners clear. */
export function regions(items: Member[], spacing: number, radius = Infinity): Region[] {
  const unions = new Map<string, Region>();
  const bodies: Region[] = [];
  for (const { x, y, w, h, id, union, transition } of items) {
    const item = { x, y, w, h, ids: [id], transition };
    if (union == null) bodies.push(item);
    else {
      const prev = unions.get(union);
      if (prev) {
        Object.assign(prev, enclose(prev, item));
        prev.ids.push(id);
      } else {
        item.ids.push('union:' + union);
        unions.set(union, item);
      }
    }
  }

  // Sweep the x-axis and join connected components; distant toolbar items
  // never need a pairwise distance check.
  bodies.sort((a, b) => a.x - b.x);
  const sets = bodies.map((_, i) => i);
  const root = (i: number) => {
    while (sets[i] !== i) i = sets[i] = sets[sets[i]];
    return i;
  };
  const links: { index: number; draw: (origin: Box) => string }[] = [];
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (b.x > a.x + a.w + spacing) break;
      if (b.y > a.y + a.h + spacing || a.y > b.y + b.h + spacing) continue;
      const draw = neck(a, b, radius, spacing);
      if (!draw) continue;
      sets[root(j)] = root(i);
      links.push({ index: i, draw });
    }
  }
  const clusters = new Map<number, Region[]>();
  bodies.forEach((body, i) => {
    const key = root(i);
    if (!clusters.has(key)) clusters.set(key, []);
    clusters.get(key)!.push(body);
  });
  const bridges = new Map<number, typeof links>();
  for (const link of links) {
    const key = root(link.index);
    if (!bridges.has(key)) bridges.set(key, []);
    bridges.get(key)!.push(link);
  }
  const result = [...unions.values()];
  clusters.forEach((group, key) => {
    const first = group[0];
    if (group.length === 1) {
      result.push(first);
      return;
    }
    const rect = group.reduce<Box>(enclose, first);
    const ids = group.flatMap(body => body.ids);
    if (group.every(b => rect.h - b.h < 1) || group.every(b => rect.w - b.w < 1)) {
      result.push({ ...rect, ids, transition: first.transition });
      return;
    }
    const outlines = group.map(body => outline(body, radius, rect));
    for (const link of bridges.get(key)!) outlines.push(link.draw(rect));
    result.push({ ...rect, ids, transition: first.transition, path: outlines.join('') });
  });
  return result;
}
