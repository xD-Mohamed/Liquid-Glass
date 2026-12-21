import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { buildSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const compiled = buildSync({
  entryPoints: ['src/index.ts'], outdir: 'dist', write: false, platform: 'node',
  bundle: true, format: 'cjs', external: ['react', 'react-dom'],
});
const module = { exports: {} };
new Function('require', 'module', compiled.outputFiles.find(f => f.path.endsWith('.js')).text)(require, module);
const {
  GlassEffect, GlassProvider, GlassCard, GlassButton, GlassBackgroundExtension,
  GlassInput, GlassTabBar, GlassEffectContainer, GlassEffectItem,
  GlassCheckbox, GlassSwitch, GlassSlider, GlassToolbar,
} = module.exports;
const h = React.createElement;
const render = (type, props, ...children) => renderToStaticMarkup(h(type, props, ...children));

test('nested providers inherit, override and clamp without adding wrapper markup', () => {
  const out = render(GlassProvider, { depth: 0.38, motion: 'still' },
    h(GlassProvider, { viscosity: 0.1 }, h(GlassEffect, { tint: 'red', tintStrength: 17 }, 'Water')));
  assert.match(out, /--lg-depth:0\.38/);
  assert.match(out, /red 100%/);
  assert.match(out, /data-lg-motion="still"/);
  assert.equal(out.match(/<div/g).length, 1);
});

test('identity removes only material while keeping native content and semantics', () => {
  const out = render(GlassEffect, { variant: 'identity' }, h('button', null, 'Back'));
  assert(!out.includes('lg-glass'));
  assert(out.includes('<button>Back</button>'));
});

test('static markup for canonical v5 components is safe without a document or GPU', () => {
  const out = render(
    GlassCard,
    null,
    h(GlassEffectContainer, null, h(GlassEffectItem, { glassEffectID: 'a' }, 'A')),
    h(GlassButton, { material: 'tinted' }, 'Follow'),
    h(GlassInput, { placeholder: 'Find' }),
    h(GlassTabBar, {
      items: [{ value: 'home', label: 'Home' }, { value: 'saved', label: 'Saved', badge: 3 }],
      defaultValue: 'home',
      searchLabel: 'Search',
    }),
    h(GlassCheckbox, { label: 'Remember', checked: true, onChange() {} }),
    h(GlassSwitch, { label: 'Alerts', checked: false, onChange() {} }),
    h(GlassSlider, { label: 'Level', value: 50, onChange() {} }),
    h(GlassToolbar, { items: [[{ label: 'Share' }]] }),
    h(GlassBackgroundExtension, { src: 'photo.jpg', alt: 'Sea', edge: 'bottom' }),
  );
  for (const part of [
    'data-glass-host',
    'data-lg-effect-id="a"',
    'bar-track',
    'data-glass-control',
    'gl-toolbar',
    'aria-label="Search"',
    'scaleY(-1)',
    'alt="Sea"',
  ]) {
    assert(out.includes(part), `expected SSR markup to contain ${part}`);
  }
  assert(!/NaN|Infinity/.test(out));
});
