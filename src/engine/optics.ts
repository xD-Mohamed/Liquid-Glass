import type { GlassShape } from './refraction';

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const finite = (n: number | undefined, fallback: number) => Number.isFinite(n) ? n! : fallback;

export type Optics = Required<Omit<GlassShape, 'enabled' | 'geometryKey' | 'copy' | 'copyOnly'>>;

export function resolve(shape: GlassShape, width: number, height: number): Optics {
  const kind = shape.kind ?? 'surface';
  const short = Math.min(width, height);
  const lens = kind === 'lens';
  const track = shape.profile === 'carrier' || shape.profile === 'selection';
  const zoom = clamp(finite(shape.zoom, lens ? 1.16 : 1), 0.5, 8);
  const depth = lens ? 0 : clamp(finite(shape.depth, 0), 0, 1);
  const bezel = finite(shape.bezel, lens ? short * 0.39 : clamp(short * 0.26, 6, 20));
  return {
    kind,
    profile: shape.profile ?? 'standard',
    depth: track ? 0 : depth,
    // Keep a flat optical core on small controls. A thicker bevel broadens
    // the polished edge without turning the whole surface into a lens.
    bezel: track ? clamp(finite(shape.bezel, clamp(short * .2, 5, 16)), .1, short / 2)
      : clamp(bezel * (lens ? 1 : 1.14 + 0.48 * depth), 0.1, Math.min(short * 0.41, 36)),
    thickness: clamp(finite(shape.thickness, lens ? short * 0.55 : clamp(short * 0.32, 8, 26)), 0, 1024),
    ior: clamp(finite(shape.ior, 1.5), 1, 4),
    zoom,
    zoomX: clamp(finite(shape.zoomX, zoom), 0.5, 8),
    dispersion: clamp(finite(shape.dispersion, 0), 0, 1),
    strength: clamp(finite(shape.strength, 1), 0, 12),
    inset: clamp(finite(shape.inset, 0), 0, short / 2),
    stretch: clamp(finite(shape.stretch, 0), 0, 1),
  };
}

export type BakeMode = 'all' | 'rim' | 'rim-mask' | 'filter';

export function rasterSize(width: number, height: number, dpr: number) {
  // Cap both area and the long side (e.g. tall scrolling panels). CSS pixels
  // and SVG primitive sizes stay in the original coordinate system.
  const density = Math.min(clamp(finite(dpr, 1), 0.5, 2), Math.sqrt(1_000_000 / (width * height)), 4096 / Math.max(width, height));
  return { cw: Math.max(1, Math.round(width * density)), ch: Math.max(1, Math.round(height * density)) };
}

/**
 * The angle at the polished edge sets the lateral shift by Snell's law.
 * The crest approaches grazing incidence. Leave enough room along the
 * bevel to spread the displaced pixels into a broad, convex shoulder.
 */
export function opticalShift(shape: Optics) {
  const { bezel, thickness, ior, depth } = shape;
  const lens = shape.kind === 'lens';
  const sine = 0.91;
  const eta = 1 / ior;
  const ray = sine * (Math.sqrt(1 - (eta * sine) ** 2) - eta * Math.sqrt(1 - sine ** 2));
  const travel = thickness * (lens ? 0.82 : 1.03 + 1.28 * depth);
  // Low stretch preserves the switch track. A high stretch, used for a
  // selection over an unfiltered backdrop, pulls in substantially more light.
  const stretch = bezel * shape.stretch * (0.74 + 2.12 * shape.stretch * shape.stretch);
  const raw = (lens && shape.stretch ? stretch : travel) * ray * shape.strength;
  const limit = bezel * 0.68;
  return raw / Math.sqrt(1 + (raw / limit) ** 2);
}

/** Keep straight lines coherent through the central face. A featured media
 * lens has enough resolution to magnify more than an 8-bit SVG map. */
export function bodySlope(shape: Optics, reach: number, media = false) {
  const gain = media ? Math.min(0.21 * shape.strength, 0.24, 46 / reach)
    : Math.min(0.079 * shape.strength, 0.096, 10 / reach);
  return shape.depth * gain
    * Math.min(1, (shape.ior - 1) * 2, shape.thickness / 8);
}

// Upstream 3d6fd4e bevelProfile: Snell refraction through the convex
// squircle h(u) = (1 - (1 - u)^4)^(1/4). Compute once per profile sample,
// not per pixel. The resting rail and the lifted glass have different faces.
function squircleShift(u: number, thickness: number, ior: number) {
  const q = 1 - Math.max(.002, u);
  const base = 1 - q ** 4;
  const height = base ** .25;
  const slope = q ** 3 / Math.max(.0001, base ** .75);
  const incident = Math.atan(slope);
  const refracted = Math.asin(Math.sin(incident) / ior);
  return Math.tan(incident - refracted) * thickness * (.35 + .65 * height);
}

/** Displacement along the local surface normal, in CSS pixels. */
export function selectionShift(distance: number, bezel: number, stretch: number) {
  if (distance < 0 || distance >= bezel) return 0;
  return -.5 * bezel * stretch * (1 - distance / bezel) ** 2;
}

function profile(shape: Optics, px: number, bend: boolean, shine: boolean) {
  const { bezel } = shape;
  const lens = shape.kind === 'lens';
  const track = shape.profile !== 'standard';
  const bent = bend && shape.ior > 1;
  const nominal = bent && !track ? opticalShift(shape) : 0;
  let peak = nominal;
  const direction = lens && !shape.stretch ? 1 : -1;
  const hair = track ? Math.max(.55, px * .75) : Math.max(.54, px * .67);
  const extent = Math.max(bezel, hair * 4);
  const samples = clamp(Math.ceil((extent + px) * 32), 256, 1024);
  const rate = samples / (extent + px);
  const shift = new Float32Array(samples + 1);
  const glow = new Float32Array(samples + 1);
  const zone = new Float32Array(samples + 1);
  for (let i = 0; i <= samples; i++) {
    const d = i / rate - px;
    const u = clamp(d / bezel, 0, 1);
    if (bent && u < 1) {
      if (track) {
        const ray = lens && shape.stretch > 0
          ? selectionShift(Math.max(d, 0), bezel, shape.stretch)
          : direction * squircleShift(u, shape.thickness, shape.ior);
        shift[i] = ray * shape.strength;
        peak = Math.max(peak, Math.abs(shift[i]));
        if (lens) zone[i] = (1 - u) ** 1.3;
      } else {
        const u3 = u * u * u;
        const arc = 1 - u * (7 - u3 * u3) / 6;
        shift[i] = direction * nominal * arc;
        if (lens) zone[i] = arc;
      }
    }
    // One antialiased contour. Vary the light around it, never repeat it
    // deeper in the face, even for high depth or a tiny circular control.
    if (shine) {
      const line = Math.exp(-(((d - hair) / hair) ** 2));
      // A broad reflection rides the same crest as the hairline. Its
      // envelope only decays inward, never forming another glint.
      const reflection = track
        ? line * (lens ? .95 : .7) + .14 * Math.exp(-((u / .55) ** 2))
        : line + (1 - line) * .54 * Math.exp(-((u * 3.1) ** 2));
      glow[i] = reflection * clamp(d / px + 1, 0, 1);
    }
  }
  return { extent, rate, shift, glow, zone, peak };
}

function pixels(count: number, enabled: boolean) {
  return enabled ? new Uint8ClampedArray(count * 4) : undefined;
}

/** Trace a rounded rectangle, writing directly into the PNG input planes.
 * No full-frame float buffers, no second scan for displacement normalization. */
export function* traceRows(
  width: number, height: number, radius: number, shape: Optics, cw: number, ch: number,
  mode: BakeMode, pad = 0, simple = false, box = false, ellipse = false, rowsPerYield = Infinity,
) {
  const W = width + pad * 2;
  const H = height + pad * 2;
  const hw = width * 0.5;
  const hh = height * 0.5;
  const xStep = W / cw;
  const yStep = H / ch;
  const px = Math.max(xStep, yStep);
  const lens = shape.kind === 'lens';
  const bend = mode === 'all' || mode === 'filter';
  const count = cw * ch;
  const field = pixels(count, bend);
  const rim = pixels(count, mode !== 'filter');
  const mask = pixels(count, mode !== 'rim');
  const smooth = pixels(count, lens && bend && !simple);
  const magnify = lens ? 1 - 1 / shape.zoom : 0;
  const zoom = pixels(count, !!magnify && bend && !simple);
  const reach = Math.max(W, H) / 2;
  const edge = profile(shape, px, bend, !!rim);

  // Bake gentle body magnification into the same map as surface refraction.
  const slope = simple && lens ? magnify : bodySlope(shape, reach);
  const span = Math.max(0.0001, edge.peak + reach * Math.abs(slope));
  // Keep the largest possible step of the compressed 8-bit ramp below
  // one physical pixel, even on a high-DPI, high-strength control.
  const sample = Math.min(xStep, yStep) * 0.98;
  const steps = Math.floor(127.5 * sample / span);
  const pixelScale = steps > 0 ? 255 * sample / steps : 2 * span;
  const scale = box ? 2 * span / Math.min(W, H) : pixelScale;
  const sx = 255 / (box ? scale * W : scale);
  const sy = 255 / (box ? scale * H : scale);
  const radialX = 127.5 / (box ? W / 2 : reach);
  const radialY = 127.5 / (box ? H / 2 : reach);
  const halfX = hw - radius;
  const halfY = hh - radius;
  const first = Math.ceil((pad + Math.max(radius, edge.extent)) / xStep);
  const ax = 1 / (hw * hw);
  const ay = 1 / (hh * hh);
  const ellipseCore = Math.max(0, 1 - edge.extent / Math.min(hw, hh)) ** 2;
  const xValues = new Float64Array(cw);
  for (let x = 0; x < cw; x++) xValues[x] = (x + 0.5) * xStep - W / 2;

  // Initialize constant channels once. Only rim pixels need the SDF and
  // specular calculation. Most of a large panel is a flat, affine field.
  if (mask) mask.fill(255);
  if (field) {
    const word = new Uint32Array(new Uint8ClampedArray([128, 128, 128, 255]).buffer)[0];
    new Uint32Array(field.buffer).fill(word);
  }
  for (let y = 0; y < ch; y++) {
    if (y && rowsPerYield < ch && y % rowsPerYield === 0) yield;
    const py = (y + 0.5) * yStep - H / 2;
    const absY = Math.abs(py);
    const qy = absY - halfY;
    const t = shape.inset ? clamp((absY - (hh - shape.inset - 2)) / 3, 0, 1) : 0;
    const band = 1 - t * t * (3 - 2 * t);
    const row = y * cw;
    if (zoom) {
      const gy = 127.5 - py * radialY * band;
      for (let x = 0; x < cw; x++) {
        const o = (row + x) * 4;
        zoom[o] = 127.5 - xValues[x] * radialX * band;
        zoom[o + 1] = gy;
        zoom[o + 2] = 128;
        zoom[o + 3] = 255;
      }
    }
    if (field && slope) {
      const gy = 127.5 - py * slope * sy * band;
      for (let x = 0; x < cw; x++) {
        const o = (row + x) * 4;
        field[o] = 127.5 - xValues[x] * slope * sx * band;
        field[o + 1] = gy;
      }
    }
    const skipMiddle = !ellipse && absY < hh - edge.extent && first * 2 < cw;
    for (let x = 0; x < cw; x++) {
      if (skipMiddle && x === first) x = cw - first;
      const o = (row + x) * 4;
      const pxLocal = xValues[x];
      const qx = Math.abs(pxLocal) - halfX;
      let d: number;
      let nx = 0;
      let ny = 0;
      if (ellipse) {
        // A 50% CSS radius describes an ellipse, not a pill. Normalize the
        // implicit gradient to measure the narrow rim in CSS pixels.
        const gx = pxLocal * ax;
        const gy = py * ay;
        const norm = pxLocal * gx + py * gy;
        if (norm < ellipseCore || norm === 0) continue;
        const r = Math.sqrt(norm);
        const length = Math.sqrt(gx * gx + gy * gy);
        d = (1 - r) * r / length;
        nx = gx / length;
        ny = gy / length;
      } else if (qx > 0 && qy > 0) {
        const len = Math.sqrt(qx * qx + qy * qy);
        d = radius - len;
        nx = qx / len * Math.sign(pxLocal);
        ny = qy / len * Math.sign(py);
      } else if (qx > qy) {
        d = radius - qx;
        nx = Math.sign(pxLocal);
      } else {
        d = radius - qy;
        ny = Math.sign(py);
      }
      if (d >= edge.extent) continue;
      if (mask) mask[o + 3] = (d / px + 0.5) * 255;
      if (d < -px) continue;
      const j = Math.round((d + px) * edge.rate);
      if (field) {
        const move = edge.shift[j];
        // On a tightly rounded corner the bevel may be wider than the
        // corner radius. Smooth its two inward normals to avoid a diagonal
        // tear where the nearest side switches from horizontal to vertical.
        let bx = nx, by = ny;
        if (!ellipse && radius < shape.bezel && move && Math.abs(pxLocal) > hw - shape.bezel && absY > hh - shape.bezel) {
          const gx = Math.abs(pxLocal) - hw + shape.bezel;
          const gy = absY - hh + shape.bezel;
          const norm = Math.sqrt(gx * gx + gy * gy);
          bx = gx / norm * Math.sign(pxLocal);
          by = gy / norm * Math.sign(py);
        }
        field[o] = 127.5 + (bx * move - pxLocal * slope) * sx * band;
        field[o + 1] = 127.5 + (by * move - py * slope) * sy * band;
      }
      if (smooth) smooth[o + 3] = edge.zone[j] * band * 255;
      if (rim) {
        if (shape.profile !== 'standard') {
          // The same directional response as the original polished edge.
          // Dispersion belongs to sampled scene rays, never the rim texture.
          const facing = -(nx + ny) * Math.SQRT1_2;
          const light = .22 + .78 * Math.abs(facing) ** 2.2 * (facing > 0 ? 1 : .62);
          rim[o] = rim[o + 1] = rim[o + 2] = 255;
          rim[o + 3] = edge.glow[j] * light * 255;
          continue;
        }
        // Bright facets under the key light, cooler dark facets at grazing
        // angles. Both live on the same narrow edge.
        const facing = -0.43 * nx - 0.9028 * ny;
        const spec = facing * facing;
        const lit = Math.min(1, 0.16 + 4.4 * spec);
        rim[o] = 15 + 240 * lit;
        rim[o + 1] = 25 + 230 * lit;
        rim[o + 2] = 39 + 216 * lit;
        const alpha = 0.23 + 0.27 * spec + 0.5 * spec * spec;
        rim[o + 3] = edge.glow[j] * alpha * (facing > 0 ? 1 : 0.91) * 255;
      }
    }
  }
  return { field, zoom, rim, mask, smooth, magnify, reach, scale };
}

/** Synchronous path for small controls and the pixel-generation benchmark. */
export function trace(
  width: number, height: number, radius: number, shape: Optics, cw: number, ch: number,
  mode: BakeMode, pad = 0, simple = false, box = false, ellipse = false,
) {
  const result = traceRows(width, height, radius, shape, cw, ch, mode, pad, simple, box, ellipse).next();
  if (!result.done) throw new Error('Unexpected yield in synchronous glass trace');
  return result.value;
}
