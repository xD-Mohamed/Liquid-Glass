// Run with Node 24+ via node --test tests/optics.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { bodySlope, rasterSize, resolve, trace, traceRows } from '../src/engine/optics.ts';
import { governRefraction, setGlassQuality } from '../src/engine/quality.ts';

const width = 200;
const height = 80;
const offset = (x, y = height / 2) => (y * width + x) * 4;
const sample = (options, mode = 'all', ellipse = false) =>
  trace(width, height, 40, resolve(options, width, height), width, height, mode, 0, false, false, ellipse);
const displacement = (planes, x) => (planes.field[offset(x)] / 255 - 0.5) * planes.scale;

test('depth increases shoulder bend, magnifies the interior gently and preserves optical symmetry', () => {
  const classic = sample({});
  assert.deepEqual(sample({ depth: 0 }), classic);
  const deep = sample({ depth: 0.75 });
  assert.ok(displacement(deep, 8) > displacement(classic, 8) + 1);
  assert.ok(displacement(deep, 0) > 16 && displacement(deep, 0) < 26, 'substantial refraction at the rim');
  assert.ok(Math.abs(displacement(classic, 55)) < 0.1);
  assert.ok(displacement(deep, 55) > 2 && displacement(deep, 55) < 4);
  assert.ok(Math.abs(displacement(deep, 99)) < 0.15);
  assert.ok(deep.rim[offset(7) + 3] < deep.rim[offset(1) + 3], 'single edge with decreasing shine');
  for (let x = 0; x < 100; x++) {
    const sum = displacement(deep, x) + displacement(deep, 199 - x);
    assert.ok(Math.abs(sum) <= deep.scale / 255);
  }
  assert.equal(deep.zoom, undefined, 'body magnification does not require an extra pass');
});

test('the polished edge stays single and never folds letters in a circle or capsule', () => {
  for (const w of [80, 200]) for (const dpr of [1, 2]) {
    const cw = w * dpr, ch = height * dpr;
    for (const depth of [0, 0.75, 1]) {
      const options = resolve({ depth, ior: 2.5, thickness: 112, bezel: 80, strength: 2 }, w, height);
      const image = trace(w, height, 40, options, cw, ch, 'all');
      const row = Math.floor(ch / 2) * cw;
      let previous = -Infinity;
      let previousLight = 255;
      for (let x = 0; x < cw / 2; x++) {
        const i = 4 * (row + x);
        const sourceX = (x + .5) / dpr + (image.field[i] / 255 - .5) * image.scale;
        // The ray at x+1 must always sample further right than the ray at x.
        assert.ok(sourceX > previous, 'fold in the sampling field');
        previous = sourceX;
        const light = image.rim[i + 3];
        if (x >= 2 * dpr) assert.ok(light <= previousLight + 1, 'secondary specular contour');
        if (x > options.bezel * 0.7 * dpr) assert.ok(light < 3, 'interior should be clear');
        previousLight = light;
      }
    }
  }
});

test('buttons, selection lenses and featured media retain visible refraction', () => {
  const button = resolve({depth:.76, bezel:15.84}, 120, 44);
  const pill = trace(120, 44, 22, button, 120, 44, 'all');
  const lens = resolve({kind:'lens', bezel:25, zoom:1.18, stretch:.93}, 64, 60);
  const nav = trace(64, 60, 30, lens, 64, 60, 'all');
  const edge = (image, w, h) => (image.field[4 * w * (h / 2)] / 255 - 0.5) * image.scale;
  assert.ok(edge(pill, 120, 44) > 9);
  assert.ok(edge(nav, 64, 60) > 12);
  assert.ok(nav.zoom && nav.magnify > .14);
  const matched = resolve({ kind: 'lens', stretch: 1, ior: 1 }, 64, 60);
  assert.ok(trace(64, 60, 30, matched, 64, 60, 'all').scale < .001);
  const glass = resolve({depth:.76}, 460, 114);
  const zoom = 1 / (1 - bodySlope(glass, 230, true));
  assert.ok(zoom > 1.15 && zoom < 1.22);
  const top = d => pill.rim[4 * (d * 120 + 60) + 3];
  assert.ok(top(0) > top(3) && top(3) > 45 && top(3) > top(8));
});

test('navigation keeps the upstream Snell shoulder and quadratic selection pull', () => {
  const width = 280, height = 62;
  const at = (planes, x) =>
    (planes.field[(31 * width + x) * 4] / 255 - .5) * planes.scale;
  const rail = trace(width, height, 31, resolve({ profile: 'carrier' }, width, height), width, height, 'filter');
  const lens = trace(width, height, 31, resolve({
    profile: 'selection', kind: 'lens', bezel: 24, zoom: 1.04, stretch: 1,
  }, width, height), width, height, 'filter');
  for (const x of [0, 3, 7, 12, 18, 24, 139]) {
    const d = x + .5;
    const q = Math.max(0, 1 - d / 12.4);
    const h = (1 - q ** 4) ** .25;
    const angle = Math.atan((q / h) ** 3);
    const shift = 19.84 * (.35 + .65 * h) * Math.tan(angle - Math.asin(Math.sin(angle) / 1.5));
    assert.ok(Math.abs(at(rail, x) - shift) < .2, 'carrier ray at ' + x);
    const pull = 12 * Math.max(0, 1 - d / 24) ** 2;
    assert.ok(Math.abs(at(lens, x) - pull) < .2, 'lens ray at ' + x);
    assert.ok(Math.abs(at(lens, width - x - 1) + pull) < .2, 'opposite ray at ' + x);
  }
  assert.equal(lens.magnify, 1 - 1 / 1.04);
});

test('cooperative and synchronous rasterization produce equal optical planes', () => {
  const options = resolve({kind:'lens', stretch:.93, zoom:1.18}, 88, 64);
  const args = [88, 64, 32, options, 176, 128, 'all', 0, false, false, false];
  const rows = traceRows(...args, 16);
  for (let i = 0; i < 7; i++) assert.equal(rows.next().done, false);
  const complete = rows.next();
  assert.ok(complete.done);
  assert.deepEqual(complete.value, trace(...args));
});

test('surface optics clamp malformed settings and never bend rays at equal refractive index', () => {
  const invalid = resolve({ depth: 10, strength: NaN, bezel: -1, ior: 0, dispersion: -2 }, 48, 48);
  assert.equal(invalid.depth, 1);
  assert.equal(invalid.strength, 1);
  assert.ok(invalid.bezel > 0);
  assert.equal(invalid.ior, 1);
  assert.equal(invalid.dispersion, 0);
  for (const overrides of [{ ior: 1 }, { thickness: 0 }, { strength: 0 }]) {
    const planes = sample({ depth: 1, ...overrides });
    assert.ok(planes.scale < 0.001);
  }
});

test('fallback and mirrored-copy bakes only allocate the planes they render', () => {
  const shape = { depth: 0.8, dispersion: 0.3 };
  const all = sample(shape);
  const rimOnly = sample(shape, 'rim');
  assert.deepEqual(rimOnly.rim, all.rim);
  assert.equal(rimOnly.field, undefined);
  assert.equal(rimOnly.mask, undefined);
  const lens = { kind: 'lens', stretch: 1 };
  const mirror = sample(lens, 'rim-mask');
  assert.equal(mirror.field, undefined);
  assert.equal(mirror.smooth, undefined);
  assert.ok(mirror.mask && mirror.rim);
  const filter = sample(lens, 'filter');
  assert.ok(filter.field && filter.zoom && filter.smooth && filter.mask);
  assert.equal(filter.rim, undefined);
  assert.ok(displacement(filter, 0) > 0);
  assert.ok(displacement(sample({ kind: 'lens' }), 0) < 0);
});

test('elliptical and capsule masks differ at the shoulder and clip their corners', () => {
  const pill = sample({});
  const ellipse = sample({}, 'all', true);
  assert.equal(pill.mask[offset(38, 3) + 3], 255);
  assert.equal(ellipse.mask[offset(38, 3) + 3], 0);
  for (const shape of [pill, ellipse]) {
    assert.equal(shape.mask[offset(0, 0) + 3], 0);
    assert.equal(shape.mask[offset(100, 40) + 3], 255);
    assert.equal(shape.rim[offset(100, 40) + 3], 0);
  }
});

test('raster dimensions are capped for high DPI and extreme aspect ratios', () => {
  assert.deepEqual(rasterSize(160, 40, 4), { cw: 320, ch: 80 });
  for (const [width, height] of [[4000, 7200], [100000, 30], [1, 9000]]) {
    const { cw, ch } = rasterSize(width, height, 2);
    assert.ok(cw >= 1 && ch >= 1 && Math.max(cw, ch) <= 4096);
    assert.ok(cw * ch <= 1_005_000);
  }
});

test('high quality keeps live scroll, accessibility suspends optical work, last unmount removes listeners', (t) => {
  const attrs = new Map();
  const doc = new EventTarget();
  doc.documentElement = {
    setAttribute: (key, value) => attrs.set(key, value),
    getAttribute: (key) => attrs.get(key),
    removeAttribute: (key) => attrs.delete(key),
  };
  const media = Object.assign(new EventTarget(), { matches: false });
  globalThis.document = doc;
  globalThis.window = { matchMedia: () => media, setTimeout };
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
    setGlassQuality('auto');
  });
  const events = [];
  setGlassQuality('high');
  const stop = governRefraction(doc.documentElement, (quality) => {
    events.push(quality);
    return () => events.push('clean');
  });
  doc.dispatchEvent(new Event('scroll'));
  assert.equal(attrs.has('data-lg-scrolling'), false);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  setGlassQuality('low');
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  doc.dispatchEvent(new Event('scroll'));
  assert.equal(attrs.has('data-lg-scrolling'), true);
  stop();
  doc.dispatchEvent(new Event('scroll'));
  media.dispatchEvent(new Event('change'));
  assert.equal(attrs.has('data-lg-scrolling'), false);
  assert.deepEqual(events, ['high', 'clean', 'low', 'clean']);
});
