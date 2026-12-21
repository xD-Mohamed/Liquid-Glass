import assert from 'node:assert/strict';
import test from 'node:test';
import { regions } from '../src/components/GlassEffectContainer/geometry.ts';
import { animateSurface, arrange } from '../src/components/GlassEffectContainer/motion.ts';

const item = (id, x, y = 0, options = {}) =>
  ({ id, x, y, w: 40, h: 40, transition: 'matchedGeometry', ...options });

test('aligned controls share one clean capsule without repeated circular contours', () => {
  const row = [item('a', 0), item('b', 52), item('c', 104)];
  const [cluster] = regions(row, 16);
  assert.equal(cluster.w, 144);
  assert.equal(cluster.h, 40);
  assert.equal(cluster.path, undefined);
  assert.equal(regions(row, 24)[0].path, undefined);
  assert.equal(regions([item('a', 0), item('b', 0, 52)], 16)[0].path, undefined);
  assert.equal(regions(row, 12).length, 1);
  assert.equal(regions(row, 11).length, 3);
  assert.equal(regions([], 16).length, 0);
});

test('vertical and diagonal proximity uses the rounded silhouette and avoids zero-length division', () => {
  const a = item('a', 0);
  assert.equal(regions([a, item('b', 0, 44)], 4).length, 1);
  assert.equal(regions([a, item('b', 44, 44)], 8).length, 2);
  const [diagonal] = regions([a, item('b', 44, 44)], 24);
  assert.match(diagonal.path, /C/);
  const [stacked] = regions([a, item('b', 0)], 0);
  assert.equal(stacked.path, undefined);
});

test('union IDs share one fixed surface even across spaces, independently of neighboring unions', () => {
  const items = [item('a', -10, 4, { union: 'tools' }), item('b', 154, 4, { union: 'tools' }),
    item('c', 195, 4, { union: 'modes' })];
  const [tools, modes] = regions(items, 20);
  assert.equal(tools.w, 204);
  assert.equal(tools.x, -10);
  assert.equal(tools.path, undefined);
  assert.equal(modes.w, 40);
  const before = arrange([], [tools], 20, true);
  const after = arrange(before, regions([item('d', 0, 0, { union: 'tools' })], 20), 20, false);
  assert.equal(after[0].key, before[0].key);
});

test('matched geometry keeps IDs scoped, survives reordering, and leaves no chain of prior frames', () => {
  const frame = (x, y) => regions([item('a', x), item('b', y)], 10);
  const first = arrange([], frame(0, 100), 10, true);
  assert.notEqual(arrange([], frame(0, 100), 10, true)[0].key, first[0].key);
  const second = arrange(first, frame(150, 0), 10, false);
  assert.equal(second[1].key, first[0].key);
  assert.equal(second[1].target.x, 0);
  const third = arrange(second, frame(170, 0), 10, false);
  assert.equal(third[1].target.x, 150);
  assert.ok(!('target' in third[1].target));
  assert.equal(arrange(third, frame(170, 0), 10, false)[0], third[0]);
});

test('nearby inserts morph, distant ones materialize, and reduced motion drops exits immediately', () => {
  const a = item('a', 0);
  const first = arrange([], regions([a], 16), 16, true);
  const next = arrange(first, regions([item('b', 48), item('c', 162)], 16), 16, false);
  assert.equal(next[0].target.x, 0);
  assert.equal(next[1].target, null);
  assert.equal(next[2].exit, true);
  assert.equal(next[2].target.x, 48);
  assert.deepEqual(arrange(next, [], 16, true), []);
  const plain = arrange([], regions([item('p', 0, 0, { transition: 'identity' })], 16), 16, false);
  assert.equal(plain[0].target, undefined);
  assert.deepEqual(arrange(plain, [], 16, false), []);
  const fade = arrange(first, regions([item('x', 0, 0, { transition: 'materialize' })], 16), 16, false);
  assert.equal(fade[0].target, null);
});

test('exiting material retires without Web Animations, and interruptions cancel stale completion handlers', () => {
  const first = arrange([], regions([item('a', 0)], 16), 16, true);
  const [exit] = arrange(first, [], 16, false);
  let retired = 0;
  animateSurface({}, exit, () => retired++);
  assert.equal(retired, 1);
  let cancelled = false;
  const anim = { cancel: () => { cancelled = true; } };
  const stop = animateSurface({ animate: () => anim }, exit, () => retired++);
  assert.equal(typeof anim.onfinish, 'function');
  stop();
  assert.equal(anim.onfinish, null);
  assert.ok(cancelled);
});
