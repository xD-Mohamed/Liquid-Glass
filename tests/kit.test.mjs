// Run with Node 24+ via node --test tests/kit.test.mjs.
// Verifies canonical v5.0.0 exports, zero duplicates/retired exports, CSS namespacing,
// AI docs (llms.txt + docs/AI-GUIDE.md), attributions, standalone branding, and
// network-free standalone demo/out/Liquid-Glass.html.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function walkFiles(dir, predicate, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, predicate, out);
    else if (predicate(full)) out.push(full);
  }
  return out;
}

const CANONICAL_EXPORTS = [
  // Buttons & Actions
  'GlassButton',
  'GlassActionButton',
  'GlassButtonGroup',
  'GlassButtonGroupItem',
  'GlassButtonGroupSeparator',
  'GlassButtonGroupText',
  'GlassSlideToConfirm',
  // Navigation & Bars
  'GlassTabBar',
  'GlassToolbar',
  'GlassToolbarTitle',
  'GlassSidebar',
  'GlassSidebarProvider',
  'useGlassSidebar',
  // Tabs & Counters
  'GlassTabs',
  'GlassCounter',
  'GlassLens',
  // Form Controls
  'GlassCheckbox',
  'GlassSwitch',
  'GlassSlider',
  'GlassSelect',
  'GlassInput',
  'GlassInputError',
  'GlassSearch',
  'GlassComposer',
  'GlassIcon',
  // Overlays & Menus
  'GlassDialog',
  'GlassPopover',
  'GlassMenu',
  'GlassDropdownMenu',
  'GlassContextMenu',
  'GlassSheet',
  'GlassToaster',
  'GlassToast',
  'createToaster',
  'toast',
  'GlassAccordion',
  // Cards, Lists & Status
  'GlassCard',
  'GlassBadge',
  'GlassSwipeList',
  'GlassThinkingOrbs',
  'GlassProgress',
  'GlassSpinner',
  // Media & Pickers
  'GlassCarousel',
  'GlassDateReel',
  // Primitives & Engine
  'GlassLayer',
  'GlassStyles',
  'GlassSwap',
  'GlassReveal',
  'GlassPopupAnchor',
  'GlassPopupSurface',
  'GlassPopupText',
  'useGlassPopup',
  'GlassEffect',
  'GlassProvider',
  'GlassEffectContainer',
  'GlassEffectItem',
  'GlassEffectUnion',
  'GlassBackgroundExtension',
  'useGlassTempo',
  'setGlassTempo',
  'glassTempo',
  'setGlassQuality',
  'followGlass',
  'lightGlass',
  'whenSettled',
  'getGlassEngine',
  'sweepPage',
  'gatherPage',
  'leanPage',
  'useRefraction',
  'canRefractBackdrop',
  'usePress',
  'createSpring',
  'SPRINGS',
  'haptic',
];

const RETIRED_EXPORTS = [
  'GlassWebGLButton',
  'GlassWebGLCard',
  'GlassWebGLInput',
  'GlassWebGLMenu',
  'GlassWebGLMenuItem',
  'GlassWebGLSwitch',
  'GlassCombobox',
  'GlassStepper',
  'GlassRadioGroup',
  'GlassScrollArea',
  'GlassSearchField',
  'GlassModal',
  'GlassNav',
  'GlassSegmented',
  'GlassPicker',
  'bilal',
  'glisse',
  'kit',
  'ui',
];

test('dist/index.mjs exports canonical v5.0.0 Glass* API with zero duplicates or retired names', async () => {
  const distPath = join(ROOT, 'dist', 'index.mjs');
  assert.ok(existsSync(distPath), 'dist/index.mjs must exist (run npm run build)');
  const mod = await import(new URL(`file:///${distPath.replace(/\\/g, '/')}`).href);

  for (const name of CANONICAL_EXPORTS) {
    assert.ok(name in mod && mod[name] !== undefined, `missing canonical v5 export: ${name}`);
  }
  for (const name of RETIRED_EXPORTS) {
    assert.equal(name in mod, false, `retired/duplicate export must not exist: ${name}`);
  }
});

test('Glisse source and CSS bundles contain zero un-namespaced .lg- collisions', () => {
  const glisseDir = join(ROOT, 'src', 'glisse');
  const glisseFiles = walkFiles(glisseDir, (p) => /\.(css|ts|tsx|js|jsx|mjs)$/.test(p));
  assert.ok(glisseFiles.length > 0, 'src/glisse files must exist');

  for (const file of glisseFiles) {
    const text = readFileSync(file, 'utf8');
    const matches = text.match(/(?:^|[^a-zA-Z0-9_-])(?:\.|--)?lg-[a-zA-Z0-9_-]+/g) || [];
    const realCollisions = matches.filter((m) =>
      /\.(lg-[a-zA-Z0-9_-]+)/.test(m) || /--lg-[a-zA-Z0-9_-]+/.test(m) || /["'`]lg-[a-zA-Z0-9_-]+/.test(m),
    );
    assert.deepEqual(
      realCollisions,
      [],
      `Found un-namespaced lg- token(s) in ${file}: ${realCollisions.join(', ')}`,
    );
  }

  const glisseCss = readFileSync(join(glisseDir, 'styles.css'), 'utf8');
  assert.match(glisseCss, /\.gl-/, 'src/glisse/styles.css must define .gl- classes');
  assert.match(glisseCss, /data-theme=["']?dark["']?|\.dark/, 'src/glisse/styles.css must support dark theme');

  const distCssPath = join(ROOT, 'dist', 'index.css');
  assert.ok(existsSync(distCssPath), 'dist/index.css must exist (run npm run build)');
  const distCss = readFileSync(distCssPath, 'utf8');
  assert.ok(distCss.length > 1000, 'dist/index.css should be non-empty');
  assert.match(
    distCss,
    /^\s*(?:\/\*[\s\S]*?\*\/\s*)*@layer\s+ui-sdk,\s*properties,\s*theme,\s*base,\s*components,\s*utilities;/,
    'dist/index.css must declare @layer ui-sdk, properties, theme, base, components, utilities; as its first CSS statement',
  );
  assert.match(
    distCss,
    /\[data-glass-popup\]:not\(\[data-glass-off\]\)\s*\{[^}]*background:\s*transparent/,
    'dist/index.css must clear UA popover background on [data-glass-popup]:not([data-glass-off])',
  );
  assert.match(
    distCss,
    /::-webkit-search-cancel-button/,
    'dist/index.css must hide native ::-webkit-search-cancel-button inside glass inputs',
  );
  assert.match(distCss, /\.lg-/, 'dist/index.css must include core .lg- rules');
  assert.match(distCss, /\.gl-/, 'dist/index.css must include .gl- rules');
  assert.match(distCss, /\.bar-track/, 'dist/index.css must include GlassTabBar .bar-track rules');
  assert.match(distCss, /data-glass-host/, 'dist/index.css must include kit [data-glass-host] rules');
  assert.doesNotMatch(
    distCss,
    /@layer\s+base\s*\{\s*(?:\*|html|body|:before|:after)[^{]*\{[^}]*margin:\s*0/,
    'dist/index.css should not bundle a global unscoped preflight reset',
  );
  for (const glisseOnly of ['context-menu', 'sidebar', 'spinner', 'progress']) {
    assert.doesNotMatch(
      distCss,
      new RegExp(`\\.lg-${glisseOnly}\\b`),
      `dist/index.css contains un-namespaced selector .lg-${glisseOnly}`,
    );
  }
});

test('llms.txt, docs/AI-GUIDE.md, and THIRD_PARTY_NOTICES.md exist and are valid', () => {
  const llmsPath = join(ROOT, 'llms.txt');
  const aiGuidePath = join(ROOT, 'docs', 'AI-GUIDE.md');
  assert.ok(existsSync(llmsPath), 'llms.txt must exist');
  assert.ok(existsSync(aiGuidePath), 'docs/AI-GUIDE.md must exist');
  assert.ok(readFileSync(llmsPath, 'utf8').includes('GlassTabBar'), 'llms.txt must document GlassTabBar');
  assert.ok(readFileSync(aiGuidePath, 'utf8').includes('GlassTabBar'), 'docs/AI-GUIDE.md must document GlassTabBar');

  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.ok(pkg.files.includes('llms.txt'), 'package.json files must include llms.txt');

  const noticesPath = join(ROOT, 'THIRD_PARTY_NOTICES.md');
  assert.ok(existsSync(noticesPath), 'THIRD_PARTY_NOTICES.md must exist');
  const notices = readFileSync(noticesPath, 'utf8');
  for (const name of ['Phosphor Icons', 'bilalgursen', '0kzh', 'TuDouPn', '@ui-sdk/core', '@ui-sdk/react']) {
    assert.ok(notices.toLowerCase().includes(name.toLowerCase()), `THIRD_PARTY_NOTICES.md missing ${name}`);
  }
  const mitMatches = notices.match(/MIT License/gi) || [];
  assert.ok(mitMatches.length >= 4, `Expected >= 4 MIT License notices, found ${mitMatches.length}`);
});

test('demo/out/Liquid-Glass.html has zero external HTTP(S) resource requests', () => {
  const htmlPath = join(ROOT, 'demo', 'out', 'Liquid-Glass.html');
  assert.ok(existsSync(htmlPath), 'demo/out/Liquid-Glass.html must exist (run npm run lab)');
  const html = readFileSync(htmlPath, 'utf8');
  const withoutScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');

  const attrUrls = [...withoutScripts.matchAll(/\b(?:src|href|action|poster|data-src)\s*=\s*["']?(https?:\/\/[^"'\s>]+)/gi)].map((m) => m[1]);
  assert.deepEqual(attrUrls, [], `External resource attributes in Liquid-Glass.html: ${attrUrls.join(', ')}`);

  const cssUrls = [...withoutScripts.matchAll(/url\(\s*["']?(https?:\/\/[^"')]+)["']?\s*\)/gi)].map((m) => m[1]);
  assert.deepEqual(cssUrls, [], `External CSS url() references in Liquid-Glass.html: ${cssUrls.join(', ')}`);

  const cssImports = [...withoutScripts.matchAll(/@import\s+(?:url\()?["']?(https?:\/\/[^"');\s]+)/gi)].map((m) => m[1]);
  assert.deepEqual(cssImports, [], `External CSS @import references in Liquid-Glass.html: ${cssImports.join(', ')}`);

  const scriptSrcs = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?(https?:\/\/[^"'\s>]+)/gi)].map((m) => m[1]);
  assert.deepEqual(scriptSrcs, [], `External <script src> in Liquid-Glass.html: ${scriptSrcs.join(', ')}`);

  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const scriptUrls = [...scripts.matchAll(/https?:\/\/[^\s"'`)\\<>]+/g)].map((m) => m[0]);
  const allowedPrefixes = [
    'http://www.w3.org/',
    'https://www.w3.org/',
    'https://react.dev/errors',
    'https://reactjs.org/docs/error-decoder',
    'http://fb.me/',
    'https://fb.me/',
    'https://github.com/',
  ];
  const forbidden = scriptUrls.filter((u) => !allowedPrefixes.some((p) => u.startsWith(p)));
  assert.deepEqual(
    forbidden,
    [],
    `Unexpected external HTTP(S) URLs in inline script of Liquid-Glass.html: ${[...new Set(forbidden)].join(', ')}`,
  );
});

test('dist ESM files contain zero runtime <style href="liquid-glass*"> tags and src/kit has zero <style> JSX', () => {
  const distMjsFiles = walkFiles(join(ROOT, 'dist'), (p) => p.endsWith('.mjs'));
  assert.ok(distMjsFiles.length > 10, 'dist must emit preserved ESM modules alongside dist/index.mjs');
  for (const file of distMjsFiles) {
    const code = readFileSync(file, 'utf8');
    const liquidStyleHrefs = code.match(/href:\s*["']liquid-glass[^"']*["']/g) || [];
    assert.deepEqual(liquidStyleHrefs, [], `Found runtime <style href="liquid-glass*"> in ${file}: ${liquidStyleHrefs.join(', ')}`);
    const jsxStyleTags = code.match(/jsx\w*\(\s*["']style["']/g) || [];
    assert.deepEqual(jsxStyleTags, [], `Found runtime JSX <style> tag in ${file}: ${jsxStyleTags.join(', ')}`);
  }

  const kitFiles = walkFiles(join(ROOT, 'src', 'kit'), (p) => /\.(ts|tsx)$/.test(p));
  for (const file of kitFiles) {
    const content = readFileSync(file, 'utf8');
    assert.doesNotMatch(content, /<style\b/, `Found inline <style> tag in ${file}`);
  }
});

test('preserved-module ESM tree-shakes cleanly and dist/kit.css ships lightweight kit styles', async () => {
  const { build } = await import('esbuild');
  const distKitCssPath = join(ROOT, 'dist', 'kit.css');
  assert.ok(existsSync(distKitCssPath), 'dist/kit.css must exist (run npm run build)');
  const kitCss = readFileSync(distKitCssPath, 'utf8');
  const fullCss = readFileSync(join(ROOT, 'dist', 'index.css'), 'utf8');
  assert.match(
    kitCss,
    /^\s*(?:\/\*[\s\S]*?\*\/\s*)*@layer\s+ui-sdk,\s*properties,\s*theme,\s*base,\s*components,\s*utilities;/,
    'dist/kit.css must declare @layer ui-sdk, properties, theme, base, components, utilities; first',
  );
  for (const token of ['.lg-sheet', '.bar-track', 'data-glass-host', '.gl-spinner', '.gl-progress']) {
    assert.ok(kitCss.includes(token), `dist/kit.css missing ${token}`);
  }
  assert.ok(kitCss.length < fullCss.length, 'dist/kit.css must be lighter than dist/index.css');

  const btnRes = await build({
    stdin: { contents: 'import { GlassButton } from "./dist/index.mjs"; console.log(GlassButton);', resolveDir: ROOT, loader: 'js' },
    bundle: true, minify: true, format: 'esm', write: false, metafile: true, external: ['react', 'react-dom'],
  });
  const btnOut = Object.values(btnRes.metafile.outputs)[0];
  const btnInputs = Object.keys(btnOut.inputs).join('\n');
  assert.ok(btnOut.bytes < 160 * 1024, `GlassButton bundle too large: ${(btnOut.bytes / 1024).toFixed(1)} KB`);
  for (const excluded of ['glass-carousel', 'glass-dialog', 'glass-popup', 'glass-search', 'GlassSheet', 'GlassComposer', 'glisse/']) {
    assert.ok(!btnInputs.includes(excluded), `GlassButton unexpectedly pulled in ${excluded}`);
  }

  const spinRes = await build({
    stdin: { contents: 'import { GlassSpinner } from "./dist/index.mjs"; console.log(GlassSpinner);', resolveDir: ROOT, loader: 'js' },
    bundle: true, minify: true, format: 'esm', write: false, metafile: true, external: ['react', 'react-dom'],
  });
  const spinOut = Object.values(spinRes.metafile.outputs)[0];
  assert.ok(spinOut.bytes < 5 * 1024, `GlassSpinner bundle too large: ${(spinOut.bytes / 1024).toFixed(1)} KB`);
});

test('README.md, package.json, and demo/lib/site.ts carry clean standalone branding', () => {
  const forbidden = /zakisheriff|zaki sheriff|theatom|buymeacoffee|theoneatom|install the fork|independent fork|original npm package/i;
  for (const rel of ['README.md', 'package.json', 'demo/lib/site.ts']) {
    const filePath = join(ROOT, rel);
    assert.ok(existsSync(filePath), `${rel} must exist`);
    const content = readFileSync(filePath, 'utf8');
    const match = content.match(forbidden);
    assert.equal(match, null, `Found leftover branding "${match?.[0]}" in ${rel}`);
  }
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.name, '@xd-mohamed/liquid-glass');
  assert.equal(pkg.author, 'xD-Mohamed');
  assert.equal(existsSync(join(ROOT, '.github', 'FUNDING.yml')), false, '.github/FUNDING.yml must be removed');
});
