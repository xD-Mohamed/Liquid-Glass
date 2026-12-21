/**
 * The refraction engine.
 *
 * For every glass shape we ray-trace a displacement field through a convex
 * squircle bevel using Snell's law, bake it to an image, and hand it to an SVG
 * `feDisplacementMap`. Chromium can run that filter on the live backdrop
 * (`backdrop-filter: url(#…)`), which bends whatever sits behind the glass.
 * Elsewhere (Safari, Firefox) lenses refract a live copy of what's beneath
 * with the same field, as a normal filter in box units. Every engine also
 * gets a baked specular rim.
 */
import { useEffect, useRef } from 'react';
// Components reach the material through this module, so the tokens always load
// even when a bundler skips the barrel's side effects.
import '../styles/base.css';
import { trace, traceRows, rasterSize, resolve, type Optics, type BakeMode } from './optics';
import { mirrorBackdrop } from './mirror';
import { governRefraction } from './quality';

export type GlassKind = 'surface' | 'lens';

export interface GlassShape {
  /** @internal Surface, navigation carrier or lifted selection geometry. */
  profile?: 'standard' | 'carrier' | 'selection';
  /** Opt out of all optical work (also respects useRefraction's third argument). */
  enabled?: boolean;
  /** Refresh a changed outline even when the element's size did not change. */
  geometryKey?: string;
  /** Surface depth, 0 (thin bevel) to 1 (thick bevel). Default 0. */
  depth?: number;
  /** `surface` bends the backdrop inward at the rim (bars, buttons, cards).
   *  `lens` magnifies a selection, optionally splitting colour near its rim. */
  kind?: GlassKind;
  /** Width of the curved rim in px. */
  bezel?: number;
  /** Optical depth of the glass in px; deeper bends more. */
  thickness?: number;
  /** Index of refraction. Glass ≈ 1.5. */
  ior?: number;
  /** Interior magnification (lens only). 1 = none, below 1 minifies. */
  zoom?: number;
  /** Horizontal magnification of a copied lens, when it differs from `zoom`
   *  (e.g. a switch knob thins the track without shortening it). */
  zoomX?: number;
  /** Chromatic split strength, 0–1. */
  dispersion?: number;
  /** Overall displacement multiplier. */
  strength?: number;
  /**
   * Rim stretch, 0–1 (lens only). Positive values sample inside the
   * selection at the edge to keep adjacent labels outside the lens.
   */
  stretch?: number;
  /**
   * Margin (px) along the top and bottom of a lens that stays clear and
   * unbent, e.g. where a tab-bar lens rises past its bar: only the part over
   * the bar refracts, so the bar's edge isn't pulled into a second outline.
   */
  inset?: number;
  /**
   * Draw the lens from a live copy of `mirror` in every browser, not only
   * where backdrop refraction is missing. Needed for a minifying lens: a
   * backdrop filter can't see past the element's own edge. `'refract'` also
   * bends the copy at the rim where SVG filters run on elements (Chromium),
   * so content the rim draws in is styled like the rest of the copy.
   */
  copy?: boolean | 'refract';
  /**
   * With a copied lens, never refract the live backdrop too (Chromium would):
   * the glass behind the copy stays clear in every browser, so the lens looks
   * the same everywhere.
   */
  copyOnly?: boolean;
}

interface Baked {
  node?: SVGFilterElement;
  filter: string;
  rim: string;
  /** Exact shape alpha (CSS mask for non-filter lenses): a crisp rim, like real glass. */
  inner: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * PNG-encodes the canvas off the main thread. toDataURL encodes in place and
 * held up the page for tens of ms per shape, enough to stutter a sheet rising
 * over glass. toBlob copies the pixels now (so the canvas can be redrawn at
 * once) and encodes in the background; the result is the same data URL.
 */
function encode(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((done, reject) => {
    if (typeof canvas.toBlob !== 'function' || typeof FileReader !== 'function') return done(canvas.toDataURL());
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('Unable to encode glass map'));
      const reader = new FileReader();
      reader.onload = () => done(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.onabort = () => reject(new Error('Glass map read aborted'));
      reader.readAsDataURL(blob);
    });
  });
}
let defs: SVGDefsElement | null = null;
let counter = 0;

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>) {
  const node = document.createElementNS(SVG_NS, name);
  for (const key in attrs) node.setAttribute(key, String(attrs[key]));
  return node;
}

function container(): SVGDefsElement {
  if (defs?.isConnected) return defs;
  const root = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', 'data-liquid-glass-defs': '' });
  root.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  defs = el('defs', {});
  root.append(defs);
  document.body.append(root);
  return defs;
}

// Use the same measured, rounded geometry and quadratic bevel as the
// selection itself. The PNG holds coordinates and a diffusion weight,
// never foreground colors. SourceGraphic is the actual live tab content.
const inkFields = new Map<string, { href: string; scale: number }>();
function inkField(width: number, height: number, bezel: number) {
  const key = [width, height, bezel].join('/');
  const cached = inkFields.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  // Only geometry is encoded. The source text stays at device resolution.
  const density = Math.min(2, 320 / Math.max(width, height));
  const w = canvas.width = Math.max(1, Math.round(width * density));
  const h = canvas.height = Math.max(1, Math.round(height * density));
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const shape = resolve({kind: 'lens', profile: 'selection', zoom: 1, bezel, stretch: 1}, width, height);
  const {field, mask, smooth, scale} = trace(width, height, Math.min(width, height) / 2, shape, w, h, 'filter');
  if (!field || !mask || !smooth) return;
  for (let o = 0; o < field.length; o += 4) {
    const bend = smooth[o + 3] / 255;
    // Feather only the outermost samples of the real glyph. A step from
    // full displacement to zero at the silhouette can tear a letter in two.
    const edge = Math.min(1, Math.max(0, (1 - bend) * 4));
    field[o] = 127.5 + (field[o] - 127.5) * (.38 + .62 * edge * edge * (3 - 2 * edge));
    // The original field is preserved horizontally. Limit vertical
    // displacement to the steep part of the bevel to keep baselines intact.
    field[o + 1] = 127.5 + (field[o + 1] - 127.5) * .63 * Math.sqrt(bend);
    field[o + 2] = smooth[o + 3];
    field[o + 3] = mask[o + 3];
  }
  ctx.putImageData(new ImageData(field, w, h), 0, 0);
  const map = {href: canvas.toDataURL(), scale};
  inkFields.set(key, map);
  if (inkFields.size > 12) inkFields.delete(inkFields.keys().next().value!);
  return map;
}

/** The real glyph is the input to both paths. Preserve the unselected
 * pixels outside the measured lens and refract only those inside it. */
export function createInkLens(button: HTMLElement, detail = false) {
  let filter: SVGFilterElement | undefined;
  let image: SVGFEImageElement;
  let bend: SVGFEDisplacementMapElement;
  let red: SVGFEDisplacementMapElement | undefined;
  let blue: SVGFEDisplacementMapElement | undefined;
  let color: SVGFEFloodElement | undefined;
  let mapped: ReturnType<typeof inkField>;
  let sizing = '';
  const property = detail ? '--lg-detail-filter' : '--lg-ink-filter';
  const clear = () => {
    if (filter) button.style.removeProperty(property);
    if (!detail) button.removeAttribute('data-lg-ray');
  };
  return {
    paint(center: number, width: number, amount: number, cy: number, height: number,
      baseWidth: number, baseHeight: number, bezel: number, accent?: string) {
      if (amount < .02 || !width) { clear(); return; }
      const key = [baseWidth, baseHeight, bezel].join('/');
      if (key !== sizing) {
        sizing = key;
        try { mapped = inkField(baseWidth, baseHeight, bezel); }
        catch { mapped = undefined; }
        if (filter && mapped) image.setAttribute('href', mapped.href);
      }
      if (!mapped) { clear(); return; }
      if (!filter) {
        let id;
        do id = 'lg-ink-' + ++counter; while (document.getElementById(id));
        filter = el('filter', { id, x: '-20%', width: '140%', y: '-50%', height: '200%',
          primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
        image = el('feImage', { href: mapped.href, preserveAspectRatio: 'none', result: 'lip' });
        if (accent && !detail) {
          color = el('feFlood', {'flood-color':accent, result:'accent'});
          filter.append(color, el('feComposite',{in:'accent',in2:'SourceGraphic',operator:'in',result:'tinted'}));
        }
        const ray = (result: string) => el('feDisplacementMap', {
          in: color ? 'tinted' : 'SourceGraphic', in2:'rays', xChannelSelector:'R', yChannelSelector:'G', result,
        });
        bend = ray('ink');
        filter.append(
          el('feFlood', {'flood-color':'#808080', result:'flat'}), image,
          el('feComposite',{in:'lip', in2:'flat', operator:'over', result:'rays'}), bend,
          el('feColorMatrix', { in:'lip', type:'matrix', values:'0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1.25 0 0', result:'cap' }),
        );
        // Only disperse real foreground light near the lip. On lower quality
        // devices keep the single ray. Nothing paints the empty glass.
        if (color && document.documentElement.dataset.lgQuality !== 'low') {
          red = ray('redRay');
          blue = ray('blueRay');
          filter.append(red, blue,
            el('feColorMatrix', { in:'redRay', values:'1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', result:'red' }),
            el('feColorMatrix', { in:'ink', values:'0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', result:'green' }),
            el('feColorMatrix', { in:'blueRay', values:'0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', result:'blue' }),
            el('feBlend', {in:'red', in2:'green', mode:'lighten', result:'rg'}),
            el('feBlend', {in:'rg', in2:'blue', mode:'lighten', result:'spectral'}),
          );
        }
        filter.append(
          el('feGaussianBlur', { in:red ? 'spectral' : 'ink', stdDeviation:.72, result:'diffuse' }),
          el('feComposite', { in:'ink', in2:'cap', operator:'out', result:'sharp' }),
          el('feComposite', { in:'diffuse', in2:'cap', operator:'in', result:'reflection' }),
          el('feComposite', { in:'reflection', in2:'sharp', operator:'arithmetic', k2:1, k3:1, result:'bent' }),
          el('feComposite',{in:'bent',in2:'lip',operator:'in',result:'inside'}),
          el('feComposite',{in:'SourceGraphic',in2:'lip',operator:'out',result:'outside'}),
          el('feComposite',{in:'inside',in2:'outside',operator:'arithmetic',k2:1,k3:1}),
        );
        container().append(filter);
      }
      if (color && accent && color.getAttribute('flood-color') !== accent) color.setAttribute('flood-color', accent);
      image.setAttribute('x', (center - width / 2).toFixed(2));
      image.setAttribute('width', width.toFixed(2));
      image.setAttribute('y', (cy - height / 2).toFixed(2));
      image.setAttribute('height', height.toFixed(2));
      const scale = mapped.scale * amount;
      bend.setAttribute('scale', scale.toFixed(2));
      red?.setAttribute('scale', (scale * .86).toFixed(2));
      blue?.setAttribute('scale', (scale * 1.14).toFixed(2));
      if (!button.style.getPropertyValue(property)) {
        button.style.setProperty(property, 'url(#' + filter.id + ')');
        if (color) button.setAttribute('data-lg-ray','');
      }
    },
    clear,
    dispose() {
      clear();
      filter?.remove();
      if (defs && !defs.childElementCount) {
        defs.parentElement?.remove();
        defs = null;
      }
    },
  };
}
/** Only Chromium runs SVG filters inside `backdrop-filter`. */
export function canRefractBackdrop(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /Chrom(e|ium)\/|Edg\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

/**
 * WebKit before Safari 26 (iOS 18 and older, every iOS browser there) paints
 * an SVG filter over a lens's live copy from stale tiles: as the lens moves,
 * glyphs inside it tear into fragments. CSS anchor positioning arrived in
 * Safari 26, so its absence tells those engines apart.
 */
function filtersTearWhileMoving(): boolean {
  if (typeof navigator === 'undefined' || typeof CSS === 'undefined') return false;
  const ua = navigator.userAgent;
  const webkit = /AppleWebKit\//.test(ua) && !/Chrom(e|ium)\/|Edg\//.test(ua);
  return webkit && !CSS.supports('anchor-name', '--lg');
}

/** Generate only the planes this consumer can show. A browser without SVG
 * backdrop filters needs just the rim for a panel, and live-copy lenses
 * use one filter on the padded copy instead of two identical full bakes. */
async function bake(
  width: number, height: number, radius: number, shape: Optics, cw: number, ch: number,
  mode: BakeMode, pad: number, simple: boolean, fringe: boolean, box: boolean, ellipse: boolean,
  cancelled: () => boolean,
): Promise<Baked> {
  // Small controls finish in the first task. Larger panels share a bounded
  // work queue so input and paints can run between strips of ~8k pixels.
  const rows = traceRows(width, height, radius, shape, cw, ch, mode, pad, simple, box, ellipse,
    Math.max(1, Math.floor(8192 / cw)));
  let until = performance.now() + 1.5;
  let step = rows.next();
  while (!step.done) {
    if (performance.now() >= until) {
      await new Promise<void>(resume => enqueue(resume));
      if (cancelled()) throw new Error('Glass surface unmounted');
      until = performance.now() + 2;
    }
    step = rows.next();
  }
  const planes = step.value;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No 2D canvas for glass maps');
  const png = (data: typeof planes.field) => {
    if (!data) return '';
    ctx.putImageData(new ImageData(data, cw, ch), 0, 0);
    return encode(canvas);
  };
  const images = Promise.all([
    png(planes.field), png(planes.zoom), png(planes.rim), png(planes.mask), png(planes.smooth),
  ]);
  // A browser may drop a canvas callback during memory pressure. Release
  // that cache slot and let the surface's bounded retry recover.
  let timer = 0;
  const watchdog = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error('Glass map encoding stalled')), 1200);
  });
  const [map, zoom, rim, mask, smooth] = await Promise.race([images, watchdog])
    .finally(() => clearTimeout(timer));
  const node = map ? assemble(width + pad * 2, height + pad * 2, box, planes.magnify, planes.reach, planes.scale,
    shape, simple, fringe, map, zoom, mask, smooth) : undefined;
  return {
    node,
    filter: node ? `url(#${node.id})` : '',
    rim: rim ? `url("${rim}")` : '',
    inner: mask ? `url("${mask}")` : '',
  };
}

function assemble(
  W: number,
  H: number,
  box: boolean,
  magnify: number,
  reach: number,
  scale: number,
  shape: Optics,
  simple: boolean,
  fringe: boolean,
  map: string,
  zoomMap: string,
  mask: string,
  smooth: string,
): SVGFilterElement {
  let id: string;
  do id = `lg-refract-${++counter}`; while (document.getElementById(id));
  // Chromium (backdrop filters): primitive units in px, so displacement
  // scales are real pixels and maps get explicit px sizes.
  // Everywhere else (`box`): the filter and every primitive in the element's
  // own box, the only form WebKit and Gecko draw correctly.
  const area = box ? { x: 0, y: 0, width: 1, height: 1 } : { x: 0, y: 0, width: W, height: H };
  const filter = el(
    'filter',
    box
      ? { id, filterUnits: 'objectBoundingBox', primitiveUnits: 'objectBoundingBox', x: 0, y: 0, width: 1, height: 1, 'color-interpolation-filters': 'sRGB' }
      : {
          id,
          // Generous region: the rim samples content from beyond the glass edge.
          x: -0.25,
          y: -0.25,
          width: 1.5,
          height: 1.5,
          'color-interpolation-filters': 'sRGB',
        },
  );
  filter.append(el('feImage', { href: map, ...area, preserveAspectRatio: 'none', result: 'field' }));
  let source = 'SourceGraphic';
  if (zoomMap) {
    filter.append(
      el('feImage', { href: zoomMap, ...area, preserveAspectRatio: 'none', result: 'zoom' }),
      el('feDisplacementMap', {
        in: 'SourceGraphic',
        in2: 'zoom',
        scale: box ? magnify : 2 * reach * magnify,
        xChannelSelector: 'R',
        yChannelSelector: 'G',
        result: 'magnified',
      }),
    );
    source = 'magnified';
  }

  if (shape.dispersion > 0 && !simple && fringe) {
    // A transparent copy needs the positive difference in coverage. "out"
    // leaves a second contour on antialiased glyphs even for identical rays.
    const spread = 0.055 * shape.dispersion;
    for (const [name, factor] of [['r', 1 + spread], ['g', 1], ['b', 1 - spread]] as const) {
      filter.append(
        el('feDisplacementMap', {
          in: source,
          in2: 'field',
          scale: scale * factor,
          xChannelSelector: 'R',
          yChannelSelector: 'G',
          result: `${name}-ray`,
        }),
      );
    }
    filter.append(
      el('feComposite', { in: 'r-ray', in2: 'g-ray', operator: 'arithmetic', k2: 1, k3: -1, result: 'r-edge' }),
      el('feColorMatrix', { in: 'r-edge', type: 'matrix', values: '0.75 0 0 0 0.25  0 0.75 0 0 0.19  0 0 0.75 0 0.15  0 0 0 0.35 0', result: 'warm' }),
      el('feComposite', { in: 'b-ray', in2: 'g-ray', operator: 'arithmetic', k2: 1, k3: -1, result: 'b-edge' }),
      el('feColorMatrix', { in: 'b-edge', type: 'matrix', values: '0.75 0 0 0 0.14  0 0.75 0 0 0.21  0 0 0.75 0 0.25  0 0 0 0.35 0', result: 'cool' }),
      el('feMerge', {}),
    );
    const merge = filter.lastElementChild!;
    for (const name of ['warm', 'cool', 'g-ray']) merge.append(el('feMergeNode', { in: name }));
    merge.setAttribute('result', 'bent');
  } else if (shape.dispersion > 0 && !simple) {
    // Bound the red/blue split to a fraction of a CSS pixel per side.
    const spread = 0.055 * shape.dispersion;
    const channels: Array<[string, number, string]> = [
      ['r', 1 + spread, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
      ['g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
      ['b', 1 - spread, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'],
    ];
    for (const [name, factor, matrix] of channels) {
      filter.append(
        el('feDisplacementMap', {
          in: source,
          in2: 'field',
          scale: scale * factor,
          xChannelSelector: 'R',
          yChannelSelector: 'G',
          result: `${name}-ray`,
        }),
        el('feColorMatrix', { in: `${name}-ray`, type: 'matrix', values: matrix, result: name }),
      );
    }
    filter.append(
      el('feComposite', { in: 'r', in2: 'g', operator: 'arithmetic', k2: 1, k3: 1, result: 'rg' }),
      el('feComposite', { in: 'rg', in2: 'b', operator: 'arithmetic', k2: 1, k3: 1, result: 'bent' }),
    );
  } else {
    filter.append(
      el('feDisplacementMap', {
        in: source,
        in2: 'field',
        scale,
        xChannelSelector: 'R',
        yChannelSelector: 'G',
        result: 'bent',
      }),
    );
  }
  let out = 'bent';
  const soften = shape.stretch > 0 ? 0.55 : 0.45;
  if (smooth) {
    // Blend a slightly softened copy in across the rim only.
    filter.append(
      // A stretched rim magnifies the pixel steps of whatever edge it smears,
      // so it gets a little more softening.
      el('feGaussianBlur', { in: 'bent', stdDeviation: box ? `${soften / W} ${soften / H}` : soften, result: 'bent-soft' }),
      el('feImage', { href: smooth, ...area, preserveAspectRatio: 'none', result: 'rim-zone' }),
      el('feComposite', { in: 'bent-soft', in2: 'rim-zone', operator: 'in', result: 'rim-soft' }),
      el('feComposite', { in: 'bent', in2: 'rim-zone', operator: 'out', result: 'core' }),
      el('feComposite', { in: 'rim-soft', in2: 'core', operator: 'arithmetic', k2: 1, k3: 1, result: 'smoothed' }),
    );
    out = 'smoothed';
  }
  filter.append(
    el('feImage', { href: mask, ...area, preserveAspectRatio: 'none', result: 'shape' }),
    el('feComposite', { in: out, in2: 'shape', operator: 'in' }),
  );

  return filter;
}

interface Entry {
  key: string;
  result: Promise<Baked>;
  owners: number;
  pixels: number;
  baked?: Baked;
}

// Keep recent PNGs warm without keeping a DOM tree alive for every resize.
// Never evict a map another mounted component still uses.
const cache = new Map<string, Entry>();
const unused = new Set<Entry>();
let unusedPixels = 0;
function forget(entry: Entry) {
  if (unused.delete(entry)) unusedPixels -= entry.pixels;
}

function park(entry: Entry, detach: boolean) {
  if (entry.owners || !entry.baked || unused.has(entry)) return;
  if (detach) {
    entry.baked.node?.remove();
    if (defs && !defs.childElementCount) {
      defs.parentElement?.remove();
      defs = null;
    }
  }
  unused.add(entry);
  unusedPixels += entry.pixels;
  while (unused.size > 32 || unusedPixels > 2_500_000) {
    const oldest = unused.values().next().value!;
    forget(oldest);
    cache.delete(oldest.key);
    oldest.baked?.node?.remove();
  }
}

function release(entries: Set<Entry>) {
  for (const entry of entries) {
    entry.owners--;
    // A stalled canvas callback from an abandoned mount must not hold
    // the next owner of the same geometry hostage.
    if (!entry.owners && !entry.baked && cache.get(entry.key) === entry) cache.delete(entry.key);
    park(entry, true);
  }
  entries.clear();
}

export function glassFor(
  width: number, height: number, radius: number, shape: GlassShape = {},
  pad = 0, simple = false, fringe = false, box = false, mode: BakeMode = 'all', owners?: Set<Entry>, ellipse = false,
): Promise<Baked> {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const r = Math.min(w / 2, h / 2, Math.max(0, Math.round(radius * 2) / 2));
  const { cw, ch } = rasterSize(w + pad * 2, h + pad * 2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
  const full = resolve(shape, w, h);
  const key = [w, h, r, cw, ch, mode, ellipse, full.kind, full.profile, full.depth, full.bezel, full.thickness, full.ior,
    full.zoom, full.zoomX, full.dispersion, full.strength, full.inset, full.stretch, pad, simple, fringe, box].join('|');
  let entry = cache.get(key);
  if (!entry) {
    const result = bake(w, h, r, full, cw, ch, mode, pad, simple, fringe, box, ellipse,
      () => !!owners && entry?.owners === 0);
    const created: Entry = { key, result, owners: 0, pixels: cw * ch };
    cache.set(key, created);
    result.then((baked) => {
      created.baked = baked;
      if (cache.get(key) === created) park(created, !!owners);
    }, () => {
      if (cache.get(key) === created) cache.delete(key);
    });
    entry = created;
  }
  forget(entry);
  if (owners && !owners.has(entry)) {
    owners.add(entry);
    entry.owners++;
  }
  return entry.result.then((baked) => {
    if (baked.node && !baked.node.isConnected && (!owners || owners.has(entry))) container().append(baked.node);
    if (!owners) park(entry, false);
    return baked;
  });
}

/** Visible fits use short tasks independent of idle time. Under continuous
 * pointer input requestIdleCallback may never receive an idle deadline. */
type Work = () => void;
const controls = new Set<Work>();
const foreground = new Set<Work>();
const background = new Set<Work>();
let cancelForeground: Work | undefined;
let cancelBackground: Work | undefined;

function enqueue(job: Work, urgent = true, firstControl = false) {
  const queue = !urgent ? background : firstControl ? controls : foreground;
  queue.add(job);
  scheduleQueue(urgent);
  return () => {
    if (!queue.delete(job) || queue.size) return;
    if (urgent) {
      if (controls.size || foreground.size) return;
      cancelForeground?.();
      cancelForeground = undefined;
    } else {
      cancelBackground?.();
      cancelBackground = undefined;
    }
  };
}

function scheduleQueue(urgent: boolean) {
  if (urgent ? cancelForeground : cancelBackground) return;
  const hasWork = () => urgent ? controls.size || foreground.size : background.size;
  const run = (deadline?: IdleDeadline) => {
    const end = performance.now() + (urgent ? 3.5 : 2);
    while (hasWork()) {
      const queue = !urgent ? background : controls.size ? controls : foreground;
      const job = queue.values().next().value!;
      queue.delete(job);
      job();
      if (performance.now() >= end || (deadline && deadline.timeRemaining() < 2)) break;
    }
    if (urgent) cancelForeground = undefined;
    else cancelBackground = undefined;
    if (hasWork()) scheduleQueue(urgent);
  };
  if (!urgent && typeof requestIdleCallback === 'function') {
    const handle = requestIdleCallback(run, { timeout: 160 });
    cancelBackground = () => window.cancelIdleCallback?.(handle);
  } else {
    const timer = setTimeout(run, urgent ? 0 : 24);
    const cancel = () => clearTimeout(timer);
    if (urgent) cancelForeground = cancel;
    else cancelBackground = cancel;
  }
}

interface Pending {
  element: HTMLElement;
  near: boolean;
  promote: () => void;
  waiting: Set<Work>;
}
const pending = new Set<Pending>();

function settled(task: Pending) {
  pending.delete(task);
  for (const notify of task.waiting) notify();
  task.waiting.clear();
}

/**
 * Wait only for work already requested by the opening surface. A page's
 * unrelated offscreen cache fills and later animation frames cannot hold
 * up the presentation. A sheet can explicitly promote its own children.
 */
export function whenBaked(timeout = 160, within?: HTMLElement): Promise<void> {
  const jobs = new Set([...pending].filter(task => within ? within.contains(task.element) : task.near));
  if (!jobs.size) return Promise.resolve();
  return new Promise(resolve => {
    const unsubscribe: Work[] = [];
    const finish = () => {
      clearTimeout(timer);
      for (const remove of unsubscribe) remove();
      resolve();
    };
    const timer = setTimeout(finish, timeout);
    for (const job of jobs) {
      const done = () => {
        jobs.delete(job);
        if (!jobs.size) finish();
      };
      job.waiting.add(done);
      if (within) job.promote();
      unsubscribe.push(() => job.waiting.delete(done));
    }
  });
}

function outline(element: HTMLElement, width: number, height: number) {
  const value = getComputedStyle(element).borderTopLeftRadius;
  const n = parseFloat(value);
  const radius = value.endsWith('%') ? (Math.min(width, height) * n) / 100 : n;
  const ellipse = width !== height && value.endsWith('%') && n >= 50;
  return { radius: Number.isFinite(radius) ? radius : 0, ellipse };
}

/**
 * Bakes refraction for `ref`'s current box (untransformed) and keeps it fresh
 * on resize. Writes `--lg-refraction` (Chromium) and `--lg-rim` on the element;
 * CSS maps the first to `--lg-filter` unless the page is scrolling, the glass
 * is off screen, or a weak device rests it (see quality.ts).
 *
 * `mirror` names the content that sits beneath the glass. Where the browser
 * can't refract the live backdrop (Safari, Firefox), a live copy of it is
 * refracted inside the glass instead, so lenses still bend light everywhere.
 */
export function useRefraction(
  ref: React.RefObject<HTMLElement | null>,
  shape: GlassShape = {},
  enabled = true,
  mirror?: React.RefObject<HTMLElement | null>,
  /** While false the mirror sleeps (Safari/Firefox only). */
  mirrorActive?: () => boolean,
) {
  const signature = JSON.stringify(shape);
  const active = useRef(mirrorActive);
  active.current = mirrorActive;
  const on = enabled && shape.enabled !== false;
  const binding = useRef<{
    element: HTMLElement;
    source?: HTMLElement | null;
    mode: string;
    signature: string;
    update: (shape: GlassShape) => void;
    stop: () => void;
  } | null>(null);

  // A ref object can survive the DOM node it points at. Reconcile the
  // actual hosts after each commit, including a conditional first mount.
  useEffect(() => {
    const element = on ? ref.current : null;
    const source = mirror?.current;
    const mode = [shape.kind, shape.copy, shape.copyOnly].join('|');
    const existing = binding.current;
    if (existing && existing.element === element && existing.source === source && existing.mode === mode) {
      if (existing.signature !== signature) {
        existing.signature = signature;
        existing.update(shape);
      }
      return;
    }
    existing?.stop();
    binding.current = null;
    if (!element) return;
    let settings = shape;
    let mounted: ReturnType<typeof mountRefraction> | undefined;
    const stop = governRefraction(element, quality => {
      mounted = mountRefraction(element, settings, quality, source, () => active.current?.() ?? true);
      return () => {
        mounted?.stop();
        mounted = undefined;
      };
    }, {
      near: value => mounted?.near(value),
      quality: value => mounted?.quality(value),
    });
    binding.current = {
      element, source, mode, signature, stop,
      update(next) {
        settings = next;
        mounted?.update(next);
      },
    };
  });
  useEffect(() => () => {
    binding.current?.stop();
    binding.current = null;
  }, []);
}

function mountRefraction(
  element: HTMLElement,
  shape: GlassShape,
  quality: 'low' | 'high',
  source: HTMLElement | null | undefined,
  active: () => boolean,
) {
  const chromium = canRefractBackdrop();
  const live = chromium && !(shape.copy && source);
  const mirrored = !live && !!source;
  const tears = filtersTearWhileMoving();
  const bendCopy = mirrored && (shape.copy === 'refract' || !chromium) && !tears;
  let pad = 0;
  let zoom = 1;
  let zoomX = 1;
  let current = new Set<Entry>();
  let incoming: Set<Entry> | undefined;
  let lastSize = '';
  let nextUpdate = 0;
  let gone = false;
  let dirty = false;
  let retries = 0;
  let measuredWidth = 0;
  let measuredHeight = 0;
  let timer = 0;
  let cancel: Work | undefined;

  const fit = async () => {
    const width = measuredWidth = element.offsetWidth;
    const height = measuredHeight = element.offsetHeight;
    if (!width || !height) return;
    const { radius, ellipse } = outline(element, width, height);
    const size = [width, height, radius, ellipse, window.devicePixelRatio].join('|');
    if (lastSize === size) return;
    lastSize = size;
    const refractBackdrop = (quality === 'high' || shape.kind === 'lens') &&
      (live || (bendCopy && chromium && !shape.copyOnly));
    const mode: BakeMode = live && refractBackdrop ? 'all' : mirrored ? 'rim-mask' : 'rim';
    nextUpdate = performance.now() + (width * height > 100_000 ? 65 : 32);
    const pending = incoming = new Set<Entry>();
    if (mirrored) {
      pad = Math.ceil(Math.min(width, height) * 0.45 + 6);
      ({ zoom, zoomX } = resolve(shape, width, height));
      // Without a bent rim on older WebKit, zooming in loses glyph edges.
      if (tears) {
        zoom = Math.min(zoom, 1);
        zoomX = Math.min(zoomX, 1);
      }
    }
    try {
      const [baked, copy, behind] = await Promise.all([
        glassFor(width, height, radius, shape, 0, false, false, false, mode, pending, ellipse),
        // The copy is already magnified by CSS. Only refract the rim.
        bendCopy ? glassFor(width, height, radius, { ...shape, zoom: 1, zoomX: 1 },
          pad, false, true, !chromium, 'filter', pending, ellipse) : null,
        // Bend the bar behind it more gently to avoid a second ring.
        refractBackdrop && !live ? glassFor(width, height, radius, {
          ...shape, zoom: 1, zoomX: 1, strength: (shape.strength ?? 1) * 0.45,
        }, 0, false, false, false, 'filter', pending, ellipse) : null,
      ]);
      if (gone || element.hasAttribute('data-lg-water')) return;
      if (mirrored) {
        element.style.setProperty('--lg-inner-mask', baked.inner);
        const viewport = element.querySelector<HTMLElement>(':scope > .lg-mirror > .lg-mirror__viewport');
        if (viewport && copy) viewport.style.filter = copy.filter;
      }
      if (refractBackdrop) {
        element.style.setProperty('--lg-refraction', behind?.filter ?? baked.filter);
        element.setAttribute('data-lg-refract', shape.kind ?? 'surface');
      } else {
        element.style.removeProperty('--lg-refraction');
        element.removeAttribute('data-lg-refract');
      }
      element.style.setProperty('--lg-rim', baked.rim);
      element.setAttribute('data-lg-rim', '');
      retries = 0;
      release(current);
      current = pending;
    } catch {
      // Retry one transient allocation/encode failure. Never spin on a
      // disabled canvas or discard a working map before its replacement.
      lastSize = '';
      if (!gone && retries++ === 0) dirty = true;
    } finally {
      if (pending !== current) release(pending);
      incoming = undefined;
    }
  };

  const rect = element.getBoundingClientRect();
  const control = shape.kind === 'lens' || rect.width * rect.height <= 32_768;
  const task: Pending = {
    element,
    near: typeof IntersectionObserver !== 'function' ||
      (rect.bottom >= -innerHeight / 4 && rect.top <= innerHeight * 1.25 && rect.right >= 0 && rect.left <= innerWidth),
    promote: () => near(true),
    waiting: new Set(),
  };

  // One in-flight fit per element. A live resize or optical slider may
  // request another size before encoding finishes. Commit the first map
  // instead of starving it, then coalesce directly to the newest settings.
  const run = () => {
    cancel = undefined;
    if (gone) return;
    dirty = false;
    void fit().then(() => {
      if (gone) return;
      if (dirty) request(nextUpdate - performance.now());
      else settled(task);
    });
  };
  const request = (delay = 0) => {
    if (gone) return;
    pending.add(task);
    if (incoming) {
      dirty = true;
      return;
    }
    if (cancel || (timer && delay > 0)) return;
    clearTimeout(timer);
    timer = 0;
    if (delay > 0) {
      timer = window.setTimeout(() => request(), delay);
    } else {
      cancel = enqueue(run, task.near, control && !current.size);
    }
  };
  const near = (value: boolean) => {
    if (gone || task.near === value || (!value && task.waiting.size)) return;
    task.near = value;
    if (cancel) {
      cancel();
      cancel = enqueue(run, value, control && !current.size);
    } else if (value && !incoming) {
      request();
    }
  };
  const resized = () => {
    if (element.offsetWidth === measuredWidth && element.offsetHeight === measuredHeight) return;
    request(current.size ? nextUpdate - performance.now() : 0);
  };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resized) : null;
  observer?.observe(element, { box: 'border-box' });
  if (!observer) window.addEventListener('resize', resized);
  request();
  const unmirror = mirrored ? mirrorBackdrop(element, source!, () => pad, () => [zoomX, zoom], active) : undefined;

  const update = (next: GlassShape) => {
    shape = next;
    lastSize = '';
    request(current.size ? nextUpdate - performance.now() : 0);
  };
  const changeQuality = (next: 'low' | 'high') => {
    if (quality === next) return;
    quality = next;
    if (chromium && shape.kind !== 'lens') update(shape);
  };
  const stop = () => {
    gone = true;
    cancel?.();
    clearTimeout(timer);
    unmirror?.();
    observer?.disconnect();
    if (!observer) window.removeEventListener('resize', resized);
    element.style.removeProperty('--lg-refraction');
    element.style.removeProperty('--lg-rim');
    element.removeAttribute('data-lg-rim');
    element.style.removeProperty('--lg-inner-mask');
    element.removeAttribute('data-lg-refract');
    if (incoming) release(incoming);
    release(current);
    settled(task);
  };
  return { update, stop, near, quality: changeQuality };
}
