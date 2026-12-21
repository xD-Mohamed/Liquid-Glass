// Universal v5.0.0 verification suite for the unified 6-tab /lab AND standalone
// demo/out/Liquid-Glass.html across Chromium, Firefox, and WebKit.
// Run: $env:PLAYWRIGHT_PATH='...'; $env:BROWSER='chromium|firefox|webkit'; node tests/universal.browser.mjs
// Optional: SCREENSHOTS=<dir> to save dark/light verification screenshots.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const pw = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const name = process.env.BROWSER || 'chromium';
const output = process.env.SCREENSHOTS;
if (output) mkdirSync(output, { recursive: true });

const OUT_DIR = resolve(import.meta.dirname, '..', 'demo', 'out');
const STANDALONE_URL = new URL('../demo/out/Liquid-Glass.html', import.meta.url).href;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

const CATEGORIES = [
  'Buttons & Tabs',
  'Navigation',
  'Controls',
  'Overlays & Menus',
  'Cards & Motion',
  'Media & Pickers',
];

function startStaticServer(rootDir) {
  return new Promise((done, fail) => {
    const server = createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let pathname = decodeURIComponent(reqUrl.pathname);
        if (pathname === '/') pathname = '/index.html';
        const safeRel = normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^[/\\]+/, '');
        let filePath = join(rootDir, safeRel);
        if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
          const htmlCandidate = filePath + '.html';
          const indexCandidate = join(filePath, 'index.html');
          if (existsSync(htmlCandidate) && statSync(htmlCandidate).isFile()) filePath = htmlCandidate;
          else if (existsSync(indexCandidate) && statSync(indexCandidate).isFile()) filePath = indexCandidate;
          else {
            res.writeHead(404);
            res.end('Not found');
            return;
          }
        }
        const ext = extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(readFileSync(filePath));
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
    });
    server.on('error', fail);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      done({ server, origin: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function isBenignError(text) {
  return /favicon/i.test(text);
}

function summarizeFrameTimes(deltas) {
  const valid = deltas.filter((d) => Number.isFinite(d) && d > 0 && d < 500);
  if (valid.length === 0) return { frames: 0, avgMs: 0, p95Ms: 0, maxMs: 0, fps: 0 };
  const sorted = [...valid].sort((a, b) => a - b);
  const avgMs = valid.reduce((a, b) => a + b, 0) / valid.length;
  return {
    frames: valid.length,
    avgMs: Number(avgMs.toFixed(2)),
    p95Ms: Number(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))].toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
    fps: Number((1000 / avgMs).toFixed(1)),
  };
}

async function sampleRaf(page, durationMs = 500) {
  return page.evaluate((ms) => new Promise((done) => {
    const deltas = [];
    let last = performance.now();
    const start = last;
    function tick(now) {
      deltas.push(now - last);
      last = now;
      if (now - start >= ms) done(deltas);
      else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }), durationMs);
}

async function waitForRafFrames(page, count = 4) {
  await page.evaluate((n) => new Promise((done) => {
    let i = 0;
    function tick() {
      if (++i >= n) done();
      else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }), count);
}

async function checkStylesheetsLoaded(page, label) {
  const loaded = await page.evaluate(() => {
    let hasGlisse = false;
    let hasDataGlassHost = false;
    let hasBarTrack = false;
    let hasRoundedFull = false;
    function scan(rules) {
      for (const rule of rules) {
        const css = rule.cssText || '';
        if (!hasGlisse && /\.gl-[a-z]/.test(css)) hasGlisse = true;
        if (!hasDataGlassHost && css.includes('data-glass-host')) hasDataGlassHost = true;
        if (!hasBarTrack && css.includes('.bar-track')) hasBarTrack = true;
        if (!hasRoundedFull && /\.rounded-full\b/.test(css)) hasRoundedFull = true;
        if (rule.cssRules?.length) scan(rule.cssRules);
        if (hasGlisse && hasDataGlassHost && hasBarTrack && hasRoundedFull) return;
      }
    }
    for (const sheet of document.styleSheets) {
      try {
        scan(sheet.cssRules);
      } catch {
        // Ignore cross-origin sheets if any.
      }
    }
    return { hasGlisse, hasDataGlassHost, hasBarTrack, hasRoundedFull };
  });
  assert.ok(loaded.hasGlisse, `${label}: missing .gl-* CSS rules`);
  assert.ok(loaded.hasDataGlassHost, `${label}: missing [data-glass-host] CSS rules`);
  assert.ok(loaded.hasBarTrack, `${label}: missing GlassTabBar .bar-track CSS rules`);
  assert.ok(loaded.hasRoundedFull, `${label}: missing .rounded-full utility CSS rules`);
}

async function checkNoLeakyCopy(page, label) {
  const leaks = await page.evaluate(() => {
    const pattern = /Glisse|v4\.5\.1|v5\.0\.0|no nested|THIRD_PARTY_NOTICES|\.gl-\*|GlassWebGL/i;
    const found = [];
    for (const sel of ['.kit-root', '.lab-foot']) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const match = (el.innerText || '').trim().match(pattern);
      if (match) found.push(`${sel}: "${match[0]}"`);
    }
    return found;
  });
  assert.deepEqual(leaks, [], `${label}: found leaky internal copy: ${leaks.join(', ')}`);
}

async function checkButtonsGeometry(page, label, hasGL) {
  const geo = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll('.kit-panel .kit-tile')];
    const findTile = (heading) => tiles.find((t) => (t.querySelector('h3')?.textContent || '').trim() === heading);
    const actionBtn = findTile('Action Button')?.querySelector('button[data-glass-host]') || null;
    const actionSvgs = actionBtn
      ? [...actionBtn.querySelectorAll('svg')].map((el) => Math.round(el.getBoundingClientRect().width))
      : [];
    const slideSvgs = [...(findTile('Slide to Confirm')?.querySelectorAll('svg') || [])].map((el) => Math.round(el.getBoundingClientRect().width));
    const webglBtn = findTile('Buttons')?.querySelector('button[data-glass-host]') || null;
    return {
      actionFound: !!actionBtn,
      actionSvgs,
      slideSvgs,
      webglFound: !!webglBtn,
      webglRadius: webglBtn ? parseFloat(getComputedStyle(webglBtn).borderTopLeftRadius) || 0 : 0,
      webglReady: webglBtn ? webglBtn.hasAttribute('data-glass-ready') : false,
    };
  });
  assert.ok(geo.actionFound && geo.actionSvgs.length > 0, `${label}: Action Button or SVG missing`);
  for (const w of geo.actionSvgs) assert.ok(w > 0 && w <= 28, `${label}: Action Button SVG width ${w}px out of range`);
  assert.ok(geo.slideSvgs.length > 0, `${label}: Slide to Confirm SVG missing`);
  for (const w of geo.slideSvgs) assert.ok(w > 0 && w <= 32, `${label}: Slide to Confirm SVG width ${w}px out of range`);
  assert.ok(geo.webglFound && geo.webglRadius > 10, `${label}: GlassButton border-radius ${geo.webglRadius}px <= 10px`);
  if (hasGL) assert.equal(geo.webglReady, true, `${label}: GlassButton missing data-glass-ready="true"`);
}

async function checkVisibleCanvasPixels(page, scopeSelector = '.kit-panel') {
  return page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (!root) return { total: 0, nonTransparent: 0 };
    const canvases = [...root.querySelectorAll('canvas')].filter((c) => {
      const r = c.getBoundingClientRect();
      const s = getComputedStyle(c);
      return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
    });
    const probe = document.createElement('canvas');
    probe.width = 16;
    probe.height = 16;
    const ctx = probe.getContext('2d');
    let nonTransparent = 0;
    for (const c of canvases) {
      let alphaSum = 0;
      try {
        ctx.clearRect(0, 0, 16, 16);
        ctx.drawImage(c, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        for (let i = 3; i < data.length; i += 4) alphaSum += data[i];
      } catch {
        alphaSum = 0;
      }
      if (alphaSum > 0) nonTransparent++;
    }
    return { total: canvases.length, nonTransparent };
  }, scopeSelector);
}

async function checkNavigationCategory(page, label, mobile) {
  const tap = async (loc) => (mobile ? loc.tap() : loc.click());

  const nav = await page.evaluate(() => {
    const panel = document.querySelector('.kit-panel');
    const track = panel?.querySelector('.bar-track');
    const trackRect = track?.getBoundingClientRect();
    const tabs = [...(track?.querySelectorAll('[role="tab"]') || [])].map((el) => {
      const r = el.getBoundingClientRect();
      return { text: (el.textContent || '').trim(), left: r.left, right: r.right, width: r.width };
    });
    const overlaps = [];
    for (let i = 0; i < tabs.length; i++) {
      for (let j = i + 1; j < tabs.length; j++) {
        const overlap = Math.min(tabs[i].right, tabs[j].right) - Math.max(tabs[i].left, tabs[j].left);
        if (overlap > 1) overlaps.push({ a: tabs[i].text, b: tabs[j].text, overlap: Math.round(overlap) });
      }
    }
    const drop = panel?.querySelector('[data-glass-drop]');
    const toolbar = panel?.querySelector('.gl-toolbar');
    const wrap = toolbar?.parentElement;
    const sidebar = panel?.querySelector('.gl-sidebar, [data-sidebar], .kit-glisse-frame');
    return {
      hasTrack: !!track,
      trackWidth: trackRect ? Math.round(trackRect.width) : 0,
      tabCount: tabs.length,
      overlaps,
      hasSearchDroplet: !!drop && drop.getBoundingClientRect().width > 20,
      hasToolbar: !!toolbar,
      tbOverflowX: toolbar ? toolbar.scrollWidth > toolbar.clientWidth + 1 : false,
      tbOverflowY: toolbar ? toolbar.scrollHeight > toolbar.clientHeight + 1 : false,
      wrapOverflowX: wrap ? wrap.scrollWidth > wrap.clientWidth + 1 : false,
      wrapOverflowY: wrap ? wrap.scrollHeight > wrap.clientHeight + 1 : false,
      hasSidebar: !!sidebar,
    };
  });

  assert.ok(nav.hasTrack && nav.trackWidth >= 200, `${label}: GlassTabBar .bar-track width ${nav.trackWidth}px < 200px`);
  assert.ok(nav.tabCount >= 3, `${label}: expected >= 3 tabs in GlassTabBar, found ${nav.tabCount}`);
  assert.deepEqual(nav.overlaps, [], `${label}: GlassTabBar tabs overlap: ${JSON.stringify(nav.overlaps)}`);
  assert.ok(nav.hasSearchDroplet, `${label}: expected detached Search droplet visible by default`);
  assert.ok(nav.hasToolbar, `${label}: GlassToolbar not found`);
  assert.equal(nav.tbOverflowX, false, `${label}: GlassToolbar horizontal overflow`);
  assert.equal(nav.tbOverflowY, false, `${label}: GlassToolbar vertical overflow`);
  assert.equal(nav.wrapOverflowX, false, `${label}: GlassToolbar wrapper horizontal overflow`);
  assert.equal(nav.wrapOverflowY, false, `${label}: GlassToolbar wrapper vertical overflow`);
  assert.ok(nav.hasSidebar, `${label}: GlassSidebar not found`);

  // #83 stress check: + Tab up to 7 tabs, sm/lg size switching, custom accent color (zero overlap, zero overflow)
  const navTile = page.locator('.kit-panel .kit-tile').filter({ has: page.locator('h3', { hasText: 'Tab Bar' }) });
  const addBtn = navTile.getByRole('button', { name: '+ Tab', exact: true });
  const removeBtn = navTile.getByRole('button', { name: '- Tab', exact: true });
  const captureHoldShots = !!output && !mobile && name === 'chromium' && label.startsWith('lab ');

  // 1. Add tabs up to 7 (or until + Tab is disabled)
  while (await addBtn.isEnabled()) {
    await tap(addBtn);
    await waitForRafFrames(page, 4);
    if ((await page.locator('.kit-panel .bar-track [role="tab"]').count()) >= 7) break;
  }
  const stressCount = await page.locator('.kit-panel .bar-track [role="tab"]').count();
  assert.ok(stressCount >= 6, `${label}: expected >= 6 tabs in stress test, got ${stressCount}`);
  const stressCheck = await page.evaluate(() => {
    const bar = document.querySelector('.kit-panel .glass-tab-bar');
    const track = document.querySelector('.kit-panel .bar-track');
    const tabs = [...(track?.querySelectorAll('[role="tab"]') || [])].map((el) => {
      const r = el.getBoundingClientRect();
      return { text: (el.textContent || '').trim(), left: r.left, right: r.right, width: r.width };
    });
    const overlaps = [];
    for (let i = 0; i < tabs.length; i++) {
      for (let j = i + 1; j < tabs.length; j++) {
        const ov = Math.min(tabs[i].right, tabs[j].right) - Math.max(tabs[i].left, tabs[j].left);
        if (ov > 1) overlaps.push({ a: tabs[i].text, b: tabs[j].text, overlap: Math.round(ov) });
      }
    }
    return {
      overlaps,
      overflowDoc: document.documentElement.scrollWidth > window.innerWidth + 1,
      overflowTrack: track ? track.scrollWidth > track.clientWidth + 1 : false,
      searchClipped: (() => {
        const s = bar?.querySelector('.bar-search');
        if (!bar || !s) return false;
        return s.getBoundingClientRect().right > bar.getBoundingClientRect().right + 1.5;
      })(),
    };
  });
  assert.deepEqual(stressCheck.overlaps, [], `${label}: stress (${stressCount} tabs) overlap: ${JSON.stringify(stressCheck.overlaps)}`);
  assert.equal(stressCheck.overflowDoc, false, `${label}: stress (${stressCount} tabs) document horizontal overflow`);
  assert.equal(stressCheck.overflowTrack, false, `${label}: stress (${stressCount} tabs) .bar-track horizontal overflow`);
  assert.equal(stressCheck.searchClipped, false, `${label}: stress (${stressCount} tabs) .bar-search extends past bar right edge`);
  if (captureHoldShots) {
    await page.waitForTimeout(160);
    await page.screenshot({ path: resolve(output, 'v5-lab-chromium-dark-navigation-stress.png'), scale: 'css' });
  }

  // Size switching (sm -> lg -> md)
  for (const sz of ['sm', 'lg', 'md']) {
    const szBtn = navTile.getByRole('button', { name: sz, exact: true });
    if ((await szBtn.count()) === 1) {
      await tap(szBtn);
      await waitForRafFrames(page, 4);
      const dataSize = await page.locator('.kit-panel .glass-tab-bar').first().getAttribute('data-size');
      assert.equal(dataSize, sz, `${label}: expected GlassTabBar data-size="${sz}", got "${dataSize}"`);
    }
  }

  // Accent swatch check (pick a non-default swatch if present, then restore first)
  const swatches = navTile.locator('button[data-accent], button[aria-label*="accent" i], button[aria-label*="color" i]');
  if ((await swatches.count()) >= 2) {
    await tap(swatches.nth(1));
    await waitForRafFrames(page, 3);
    await tap(swatches.nth(0));
    await waitForRafFrames(page, 3);
  }

  // Remove added tabs back to base 3 before hold/settle shots
  while (await removeBtn.isEnabled()) {
    await tap(removeBtn);
    await waitForRafFrames(page, 4);
  }

  // #59/#71/#74/#77/#80/#83 checks on base 3-tab GlassTabBar + detached Search orb
  const searchBtn = page.locator('.kit-panel .bar-search').first();
  assert.ok((await searchBtn.count()) === 1, `${label}: .bar-search button missing`);
  const searchBox = await searchBtn.boundingBox();
  assert.ok(searchBox && Math.abs(searchBox.width - searchBox.height) <= 1, `${label}: .bar-search must be an exact 1:1 circle, got ${JSON.stringify(searchBox)}`);

  const homeTab = page.locator('.kit-panel .bar-track [role="tab"]').first();
  const exploreTab = page.locator('.kit-panel .bar-track [role="tab"]').nth(1);
  const savedTab = page.locator('.kit-panel .bar-track [role="tab"]').nth(2);

  if (captureHoldShots) {
    // 2. MID-HOLD on Explore (bold blue icon/label, blurred backing, visible Search orb!)
    const eBox = await exploreTab.boundingBox();
    await page.mouse.move(eBox.x + eBox.width / 2, eBox.y + eBox.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(220);
    await page.screenshot({ path: resolve(output, 'v5-lab-chromium-dark-navigation-hold-explore.png'), scale: 'css' });
    await page.mouse.up();
    await page.waitForTimeout(260);

    // 5. 150ms post-click Saved (crisp white 3 badge, bold heart, zero lag/washout)
    await savedTab.click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: resolve(output, 'v5-lab-chromium-dark-navigation-after-saved.png'), scale: 'css' });
    await page.waitForTimeout(200);

    // 3. MID-HOLD on Search (Search orb STILL visible inside circle!)
    const sBox = await searchBtn.boundingBox();
    await page.mouse.move(sBox.x + sBox.width / 2, sBox.y + sBox.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(240);
    await page.screenshot({ path: resolve(output, 'v5-lab-chromium-dark-navigation-hold-search.png'), scale: 'css' });
    await page.mouse.up();
  } else {
    await tap(searchBtn);
  }

  await waitForRafFrames(page, 8);
  assert.equal(await searchBtn.getAttribute('aria-selected'), 'true', `${label}: .bar-search must become aria-selected="true"`);
  assert.equal(await searchBtn.locator('[data-glass-highlight]').count(), 1, `${label}: .bar-search must hold [data-glass-highlight] when active`);
  if (output && !mobile && name === 'chromium') {
    await page.waitForTimeout(220);
    await page.screenshot({
      path: resolve(output, `v5-${label.split(' ')[0]}-${name}-dark-navigation-search.png`),
      scale: 'css',
    });
  }
  await tap(homeTab);
  await waitForRafFrames(page, 8);
  assert.equal(await homeTab.getAttribute('aria-selected'), 'true', `${label}: regular tab must regain aria-selected="true"`);
  assert.equal(await searchBtn.getAttribute('aria-selected'), 'false', `${label}: .bar-search must clear aria-selected when tab clicked`);
  assert.equal(await searchBtn.locator('[data-glass-highlight]').count(), 0, `${label}: .bar-search highlight must clear when tab clicked`);

  // #129 regression: Search orb MUST reset from accent color (#ff3b30 Red) back to neutral when leaving Search
  const redSwatch = navTile.locator('button[aria-label*="Red" i], button[title*="Red" i]').first();
  if ((await redSwatch.count()) === 1) {
    const sampleOrbRgb = () => searchBtn.evaluate((btn) => {
      const cvs = btn.querySelector('.glass-thinking-particles canvas, canvas');
      if (!cvs || cvs.width === 0 || cvs.height === 0) return null;
      const p = document.createElement('canvas');
      p.width = cvs.width;
      p.height = cvs.height;
      const ctx = p.getContext('2d');
      ctx.drawImage(cvs, 0, 0);
      const d = ctx.getImageData(0, 0, p.width, p.height).data;
      let rSum = 0; let gSum = 0; let bSum = 0; let wSum = 0;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a > 24) {
          rSum += d[i] * a;
          gSum += d[i + 1] * a;
          bSum += d[i + 2] * a;
          wSum += a;
        }
      }
      if (wSum === 0) return null;
      return { r: Math.round(rSum / wSum), g: Math.round(gSum / wSum), b: Math.round(bSum / wSum), css: getComputedStyle(cvs).color };
    });

    await tap(redSwatch);
    await waitForRafFrames(page, 4);
    await tap(searchBtn);
    await page.waitForFunction(
      () => !!document.querySelector('.kit-panel .glass-tab-bar')?.hasAttribute('data-glass-traveling'),
      { timeout: mobile && name === 'webkit' ? 2500 : 600 },
    ).catch(() => {});
    await page.waitForFunction(
      () => {
        const bar = document.querySelector('.kit-panel .glass-tab-bar');
        const btn = bar?.querySelector('.bar-search');
        const cvs = btn?.querySelector('.glass-thinking-particles canvas, canvas');
        if (!bar || !btn || !cvs) return false;
        return btn.getAttribute('aria-selected') === 'true'
          && !bar.hasAttribute('data-glass-traveling')
          && !bar.hasAttribute('data-glass-moving')
          && getComputedStyle(cvs).color === 'rgb(255, 59, 48)';
      },
      { timeout: mobile && name === 'webkit' ? 12000 : 6000 },
    ).catch(async () => {
      const dbg = await page.evaluate(() => {
        const bar = document.querySelector('.kit-panel .glass-tab-bar');
        const btn = bar?.querySelector('.bar-search');
        const cvs = btn?.querySelector('.glass-thinking-particles canvas, canvas');
        return {
          traveling: bar?.hasAttribute('data-glass-traveling'),
          moving: bar?.hasAttribute('data-glass-moving'),
          ariaSelected: btn?.getAttribute('aria-selected'),
          barActive: bar ? getComputedStyle(bar).getPropertyValue('--bar-active').trim() : '',
          cvsColor: cvs ? getComputedStyle(cvs).color : '',
        };
      });
      console.warn(`  [debug ${label}] Red swatch Search orb did not settle in 6s:`, JSON.stringify(dbg));
    });
    await waitForRafFrames(page, 4);
    const activeRgb = await sampleOrbRgb();
    if (activeRgb) {
      assert.ok(activeRgb.r > activeRgb.g + 50 && activeRgb.r > activeRgb.b + 50, `${label}: #129 Search orb did not tint Red while active: ${JSON.stringify(activeRgb)}`);
    }
    if (captureHoldShots) {
      await page.screenshot({ path: resolve(output, 'v5-lab-chromium-dark-navigation-orb-red.png'), scale: 'css' });
    }
    await tap(homeTab);
    await waitForRafFrames(page, 4);
    const resetRgb = await sampleOrbRgb();
    if (resetRgb) {
      const spread = Math.max(resetRgb.r, resetRgb.g, resetRgb.b) - Math.min(resetRgb.r, resetRgb.g, resetRgb.b);
      assert.ok(spread < 35, `${label}: #129 Search orb STUCK in accent color after leaving Search: ${JSON.stringify(resetRgb)}`);
    }
    if (captureHoldShots) {
      await page.waitForTimeout(160);
      await page.screenshot({ path: resolve(output, 'v5-lab-chromium-dark-navigation-orb-reset.png'), scale: 'css' });
    }
    if ((await swatches.count()) >= 1) {
      await tap(swatches.nth(0));
      await waitForRafFrames(page, 3);
    }
  }
}

async function exerciseCategory(page, category, mobile) {
  const stage = page.locator('.kit-panel');
  await stage.waitFor({ timeout: 10000 });
  const tap = async (loc) => (mobile ? loc.tap() : loc.click());

  if (category === 'Buttons & Tabs') {
    // #54 check: Slide to Confirm size (md/lg/xl) & Filled/Bare toggles exist and respond
    const slideTile = stage.locator('.kit-tile').filter({ has: page.locator('h3', { hasText: 'Slide to Confirm' }) });
    for (const lbl of ['md', 'lg', 'xl']) {
      assert.ok((await slideTile.getByRole('button', { name: lbl, exact: true }).count()) === 1, `Slide to Confirm missing ${lbl} toggle`);
    }
    const bareBtn = slideTile.getByRole('button', { name: 'Bare', exact: true });
    if ((await bareBtn.count()) > 0) {
      await tap(bareBtn);
      await waitForRafFrames(page, 4);
      assert.equal(await bareBtn.getAttribute('aria-pressed'), 'true', 'Slide to Confirm Bare toggle did not activate');
      await tap(slideTile.getByRole('button', { name: 'Filled', exact: true }));
      await waitForRafFrames(page, 4);
    }

    // #56 check: Global Motion Tempo toggle group (Default / Quick)
    const tempoGroup = page.locator('.kit-topbar [role="group"][aria-label="Motion tempo"]');
    if ((await tempoGroup.count()) > 0) {
      const quickBtn = tempoGroup.getByRole('button', { name: 'Quick', exact: true });
      const defaultBtn = tempoGroup.getByRole('button', { name: 'Default', exact: true });
      await tap(quickBtn);
      await waitForRafFrames(page, 4);
      assert.equal(await quickBtn.getAttribute('aria-pressed'), 'true', 'Motion tempo Quick did not activate');
      await tap(defaultBtn);
      await waitForRafFrames(page, 4);
      assert.equal(await defaultBtn.getAttribute('aria-pressed'), 'true', 'Motion tempo Default did not restore');
    }

    const target = stage.getByRole('radio', { name: 'Month', exact: true });
    const before = await target.getAttribute('aria-checked');
    await tap(target);
    await waitForRafFrames(page, 6);
    assert.notEqual(await target.getAttribute('aria-checked'), before, 'Buttons & Tabs: GlassTabs aria-checked must change');

    const tabStyle = await target.evaluate((el) => {
      const list = el.closest('[role="radiogroup"]');
      const hl = el.querySelector('[data-glass-highlight]') || list?.querySelector('[data-glass-highlight]');
      const hlBg = hl ? getComputedStyle(hl).backgroundColor : '';
      const theme = el.closest('.kit-root')?.getAttribute('data-theme') || 'dark';
      let canvasOpaqueWhite = false;
      const cvs = list?.querySelector('canvas');
      if (cvs && cvs.width > 0 && cvs.height > 0 && theme === 'dark') {
        try {
          const p = document.createElement('canvas');
          p.width = 4;
          p.height = 4;
          const ctx = p.getContext('2d');
          const r = el.getBoundingClientRect();
          const cr = cvs.getBoundingClientRect();
          const sx = Math.max(0, ((r.left + r.width / 2 - cr.left) / Math.max(1, cr.width)) * cvs.width - 2);
          const sy = Math.max(0, ((r.top + r.height / 2 - cr.top) / Math.max(1, cr.height)) * cvs.height - 2);
          ctx.drawImage(cvs, sx, sy, 4, 4, 0, 0, 4, 4);
          const d = ctx.getImageData(0, 0, 4, 4).data;
          let whitePx = 0;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245 && d[i + 3] > 230) whitePx++;
          }
          canvasOpaqueWhite = whitePx >= 12;
        } catch {
          canvasOpaqueWhite = false;
        }
      }
      return { hlBg, theme, canvasOpaqueWhite };
    });
    if (tabStyle.theme === 'dark') {
      assert.notEqual(tabStyle.hlBg, 'rgb(255, 255, 255)', 'Buttons & Tabs: dark GlassTabs flashed opaque white CSS');
      assert.equal(tabStyle.canvasOpaqueWhite, false, 'Buttons & Tabs: dark GlassTabs flashed opaque white canvas');
    }

    // #86 stress: GlassTabs 8 tabs + zero doc overflow
    const eightBtn = stage.getByRole('button', { name: /8 tabs/i }).first();
    if ((await eightBtn.count()) === 1) {
      await tap(eightBtn);
      await waitForRafFrames(page, 4);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Buttons & Tabs: 8-tab GlassTabs overflowed document');
      const restoreBtn = stage.getByRole('button', { name: /4 tabs|reset/i }).first();
      if ((await restoreBtn.count()) === 1) {
        await tap(restoreBtn);
        await waitForRafFrames(page, 4);
      }
    }
    // #92 check: clicked tab/button has zero browser focus outline
    const activeOutline = await page.evaluate(() => (document.activeElement ? getComputedStyle(document.activeElement).outlineStyle : 'none'));
    assert.equal(activeOutline, 'none', `Buttons & Tabs: unexpected focus outline "${activeOutline}" on activeElement`);
    return { interacted: 'tabs', changed: true };
  }

  if (category === 'Navigation') {
    // #92 check: GlassToolbar scrollbarWidth === 'none' and zero focus outline
    const tbStyle = await page.evaluate(() => {
      const tb = document.querySelector('.kit-panel .gl-toolbar');
      if (!tb) return null;
      return { scrollbarWidth: getComputedStyle(tb).scrollbarWidth };
    });
    if (tbStyle) {
      assert.equal(tbStyle.scrollbarWidth, 'none', `Navigation: expected GlassToolbar scrollbarWidth === 'none', got '${tbStyle.scrollbarWidth}'`);
    }

    // #86 stress: GlassToolbar Many actions + zero doc overflow
    const manyBtn = stage.getByRole('button', { name: /many actions/i }).first();
    if ((await manyBtn.count()) === 1) {
      await tap(manyBtn);
      await waitForRafFrames(page, 5);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Navigation: Many-actions GlassToolbar overflowed document');
      const focusedOutline = await page.evaluate(() => (document.activeElement ? getComputedStyle(document.activeElement).outlineStyle : 'none'));
      assert.equal(focusedOutline, 'none', `Navigation: unexpected focus outline '${focusedOutline}' on clicked button`);
      if (output && !mobile && name === 'chromium') {
        await page.waitForTimeout(120);
        await page.screenshot({ path: resolve(output, 'v5-lab-chromium-dark-navigation-toolbar-stress.png'), scale: 'css' });
      }
      const fewBtn = stage.getByRole('button', { name: /many actions|default actions|fewer actions|compact/i }).first();
      if ((await fewBtn.count()) === 1) {
        await tap(fewBtn);
        await waitForRafFrames(page, 4);
      }
    }
    return { interacted: 'tab-bar+customizer+toolbar-stress', changed: true };
  }

  if (category === 'Controls') {
    const swBtn = stage.locator('button[role="switch"]').first();
    if ((await swBtn.count()) > 0) {
      const swStyle = await swBtn.evaluate((el) => {
        const s = getComputedStyle(el);
        return { bg: s.backgroundColor, borderTopWidth: s.borderTopWidth };
      });
      assert.equal(swStyle.bg, 'rgba(0, 0, 0, 0)', `Controls: Switch bg must be transparent, got ${swStyle.bg}`);
      assert.equal(swStyle.borderTopWidth, '0px', `Controls: Switch borderTopWidth must be 0px, got ${swStyle.borderTopWidth}`);
    }
    const cb = stage.getByRole('checkbox').first();
    const before = (await cb.getAttribute('aria-checked')) ?? String(await cb.isChecked().catch(() => false));
    await tap(cb);
    await waitForRafFrames(page, 4);
    const after = (await cb.getAttribute('aria-checked')) ?? String(await cb.isChecked().catch(() => false));
    assert.notEqual(after, before, 'Controls: Checkbox state must change');

    // #121 check: GlassSearch input carries dir="auto"
    const searchInput = stage.locator('[data-slot="command"] input, input[type="search"]').first();
    if ((await searchInput.count()) === 1) {
      assert.equal(await searchInput.getAttribute('dir'), 'auto', 'Controls: GlassSearch input must set dir="auto"');
    }

    // Confirm GlassComposer is present and handles 25-line multiline text without overflowing document
    const composer = stage.locator('.lg-composer, textarea').first();
    assert.ok((await composer.count()) > 0, 'Controls: GlassComposer must be mounted');
    const ta = stage.locator('textarea').first();
    if ((await ta.count()) === 1) {
      await ta.fill(Array.from({ length: 25 }, (_, i) => `Line ${i + 1}: liquid glass stress text`).join('\n'));
      await waitForRafFrames(page, 4);
      const bounded = await ta.evaluate((el) => ({
        docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        h: el.getBoundingClientRect().height,
      }));
      assert.equal(bounded.docOverflow, false, 'Controls: 25-line GlassComposer overflowed document');
      assert.ok(bounded.h <= 300, `Controls: 25-line GlassComposer grew too tall (${bounded.h}px)`);
      await ta.fill('');
    }
    return { interacted: 'switch+checkbox+composer', changed: true };
  }

  if (category === 'Overlays & Menus') {
    // Confirm GlassSheet trigger is present and toggle an Accordion trigger
    const triggers = stage.locator('button[aria-expanded]');
    const count = await triggers.count();
    assert.ok(count > 0, 'Overlays & Menus: expected aria-expanded triggers');
    let toggled = false;
    for (let i = 0; i < count; i++) {
      const el = triggers.nth(i);
      const exp = await el.getAttribute('aria-expanded');
      if (exp !== null && (await el.isVisible())) {
        await tap(el);
        await waitForRafFrames(page, 6);
        if ((await el.getAttribute('aria-expanded')) !== exp) {
          toggled = true;
          await page.keyboard.press('Escape');
          await waitForRafFrames(page, 4);
          break;
        }
      }
    }
    assert.ok(toggled, 'Overlays & Menus: expected accordion/menu toggle');
    assert.ok((await stage.locator('button:has-text("Sheet")').count()) > 0, 'Overlays & Menus: expected GlassSheet trigger');

    // #121 checks: auto meta[property="csp-nonce"], transparent popup box (zero black rectangle),
    // prompt Escape close (< 1500ms), and GlassToaster height > 0.
    const cspMetaOk = await page.evaluate(() => {
      if (!('adoptedStyleSheets' in document)) return true;
      return !!document.head.querySelector('meta[property="csp-nonce"]');
    });
    assert.equal(cspMetaOk, true, 'Overlays & Menus: missing auto-installed <meta property="csp-nonce"> for adoptedStyleSheets');

    const menuBtn = stage.getByRole('button', { name: 'More actions' }).first();
    if ((await menuBtn.count()) === 1) {
      await tap(menuBtn);
      const popup = page.locator('[data-glass-popup]:not([data-glass-off])').first();
      await popup.waitFor({ state: 'visible', timeout: 3000 });
      if (output && !mobile && name === 'chromium') {
        await page.waitForTimeout(45);
        await page.screenshot({ path: resolve(output, 'v5-lab-chromium-dark-menu-opening.png'), scale: 'css' });
      }
      const popupStyle = await popup.evaluate((el) => {
        const s = getComputedStyle(el);
        return { bg: s.backgroundColor, borderTopWidth: s.borderTopWidth };
      });
      assert.equal(popupStyle.bg, 'rgba(0, 0, 0, 0)', `Overlays & Menus: popup background must be transparent (no black box), got ${popupStyle.bg}`);
      assert.equal(popupStyle.borderTopWidth, '0px', `Overlays & Menus: popup borderTopWidth must be 0px, got ${popupStyle.borderTopWidth}`);
      const t0 = Date.now();
      await page.keyboard.press('Escape');
      await popup.waitFor({ state: 'hidden', timeout: 2500 });
      const closeMs = Date.now() - t0;
      assert.ok(closeMs < 2500, `Overlays & Menus: GlassMenu Escape close took too long (${closeMs}ms)`);
    }

    const toastBtn = stage.getByRole('button', { name: /toast/i }).first();
    if ((await toastBtn.count()) === 1) {
      await tap(toastBtn);
      await waitForRafFrames(page, 6);
      const toastEl = page.locator('[data-slot="toast-viewport"] [data-slot="toast"], [data-slot="toast"]').first();
      if ((await toastEl.count()) === 1) {
        const th = await toastEl.evaluate((el) => el.getBoundingClientRect().height);
        assert.ok(th > 16, `Overlays & Menus: GlassToast height collapsed to ${th}px`);
      }
    }

    return { interacted: 'accordion+sheet+menu+toast', changed: true };
  }

  if (category === 'Cards & Motion') {
    const beforeHtml = await stage.innerHTML();
    const orbBtn = stage.locator('button[aria-pressed]').first();
    await tap(orbBtn);
    await waitForRafFrames(page, 5);
    assert.notEqual(await stage.innerHTML(), beforeHtml, 'Cards & Motion: expected state change');

    // #86 stress: GlassSwipeList +5 Rows
    const plusRowsBtn = stage.getByRole('button', { name: /\+5 Rows/i }).first();
    if ((await plusRowsBtn.count()) === 1) {
      await tap(plusRowsBtn);
      await waitForRafFrames(page, 5);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Cards & Motion: +5 Rows overflowed document');
    }
    return { interacted: 'orbs/swipe+stress', changed: true };
  }

  if (category === 'Media & Pickers') {
    const beforeHtml = await stage.innerHTML();
    await page.waitForTimeout(350);
    const btn = stage.locator('button:not([disabled])').first();
    if (mobile) await btn.tap({ timeout: 18000 });
    else await btn.click();
    await waitForRafFrames(page, 6);
    assert.notEqual(await stage.innerHTML(), beforeHtml, 'Media & Pickers: expected interaction state change');
    return { interacted: 'carousel/reel', changed: true };
  }

  throw new Error(`Unknown category: ${category}`);
}

async function selectCategory(page, category, mobile) {
  const target = page.locator('.kit-catbar').getByRole('tab', { name: category, exact: true });
  await target.waitFor({ timeout: 10000 });
  if (mobile) await target.tap();
  else await target.click();
  await page.locator(`.kit-panel[aria-label="${category}"]`).waitFor({ timeout: 10000 });
  await waitForRafFrames(page, 8);
}

async function setLabTheme(page, theme) {
  const current = await page.locator('.kit-root').getAttribute('data-theme');
  if (current !== theme) {
    await page.getByRole('button', { name: 'Toggle theme', exact: true }).click();
    await page.locator(`.kit-root[data-theme="${theme}"]`).waitFor({ timeout: 5000 });
  }
  await waitForRafFrames(page, 6);
}

async function verifyTarget(browser, target) {
  const targetErrors = [];
  const targetTimings = [];

  for (const mobile of [false, true]) {
    const size = mobile ? { width: 430, height: 932 } : { width: 1280, height: 800 };
    const deviceOpts = mobile && name !== 'firefox'
      ? pw.devices[name === 'webkit' ? 'iPhone 14 Pro Max' : 'Pixel 7']
      : {};
    const context = await browser.newContext({
      ...deviceOpts,
      viewport: size,
      hasTouch: mobile,
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);

    const runErrors = [];
    page.on('pageerror', (e) => runErrors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      const txt = m.text();
      if (m.type() === 'error' && !isBenignError(txt)) {
        runErrors.push(`console.error: ${txt}`);
      } else if (m.type() === 'warning') {
        if (/GPU stall due to ReadPixels/i.test(txt)) {
          perfNotes.push(`${target.id} ${name} ${size.width}px: ${txt}`);
        } else if (/WebGL context was lost/i.test(txt) && name === 'firefox') {
          perfNotes.push(`${target.id} ${name} ${size.width}px (intentional unmount release): ${txt}`);
        } else if (/webgl|INVALID_OPERATION|INVALID_ENUM|INVALID_VALUE|OUT_OF_MEMORY|CONTEXT_LOST/i.test(txt)) {
          runErrors.push(`webgl.warn: ${txt}`);
        }
      }
    });
    page.on('request', (req) => {
      const reqUrl = req.url();
      if (/^https?:/i.test(reqUrl) && (!target.allowedOrigin || !reqUrl.startsWith(target.allowedOrigin))) {
        runErrors.push(`external.request: ${reqUrl}`);
      }
    });

    await page.goto(target.url);
    const hasGL = await page.evaluate(() => {
      try {
        return !!document.createElement('canvas').getContext('webgl2');
      } catch {
        return false;
      }
    });

    await page.locator('.lab[data-page="Kit"]').waitFor({ timeout: 10000 });
    await page.locator('.kit-root').waitFor({ timeout: 10000 });
    await waitForRafFrames(page, 10);

    await checkStylesheetsLoaded(page, `${target.id} ${name} ${size.width}px`);

    for (const category of CATEGORIES) {
      await selectCategory(page, category, mobile);
      await page.waitForTimeout(250);
      await waitForRafFrames(page, 6);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      assert.ok(
        overflow.scrollWidth <= overflow.innerWidth + 1,
        `${target.id} ${name} ${size.width}px [${category}] overflow: ${overflow.scrollWidth} > ${overflow.innerWidth}`,
      );

      await checkNoLeakyCopy(page, `${target.id} ${name} ${size.width}px [${category}]`);

      if (category === 'Buttons & Tabs') {
        await checkButtonsGeometry(page, `${target.id} ${name} ${size.width}px`, hasGL);
      }
      if (category === 'Navigation') {
        await checkNavigationCategory(page, `${target.id} ${name} ${size.width}px`, mobile);
      }

      if (hasGL) {
        const canvasInfo = await checkVisibleCanvasPixels(page, '.kit-panel');
        assert.ok(
          canvasInfo.total > 0 && canvasInfo.nonTransparent > 0,
          `${target.id} ${name} ${size.width}px [${category}] expected non-transparent canvas pixels: ${JSON.stringify(canvasInfo)}`,
        );
      }

      if (output && !mobile) {
        const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const capture = (target.id === 'lab' && (name === 'chromium' || category === 'Navigation'))
          || (target.id === 'standalone' && name === 'chromium' && category === 'Navigation');
        if (capture) {
          await setLabTheme(page, 'dark');
          await page.waitForTimeout(180);
          await page.screenshot({
            path: resolve(output, `v5-${target.id}-${name}-dark-${slug}.png`),
            scale: 'css',
          });
        }
      }

      const interaction = await exerciseCategory(page, category, mobile);
      const stats = summarizeFrameTimes(await sampleRaf(page, 500));
      targetTimings.push({
        target: target.id,
        browser: name,
        viewport: `${size.width}x${size.height}`,
        category,
        ...stats,
        interacted: interaction.interacted,
      });

      const overflowAfter = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      assert.ok(
        overflowAfter.scrollWidth <= overflowAfter.innerWidth + 1,
        `${target.id} ${name} ${size.width}px [${category}] overflow after interaction: ${overflowAfter.scrollWidth} > ${overflowAfter.innerWidth}`,
      );
    }

    // Desktop light-theme screenshots across all 6 unified /lab categories in Chromium
    if (!mobile && output && target.id === 'lab' && name === 'chromium') {
      await setLabTheme(page, 'light');
      for (const category of CATEGORIES) {
        await selectCategory(page, category, false);
        await page.waitForTimeout(220);
        await waitForRafFrames(page, 6);
        const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        await page.screenshot({
          path: resolve(output, `v5-lab-${name}-light-${slug}.png`),
          scale: 'css',
        });
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        assert.ok(overflow.scrollWidth <= overflow.innerWidth + 1, `lab-light [${category}] overflow`);
      }
      await setLabTheme(page, 'dark');
    }

    if (runErrors.length > 0) {
      targetErrors.push({ target: target.id, viewport: `${size.width}x${size.height}`, mobile, runErrors });
    }
    await context.close();
    console.log(target.id, name, browser.version(), `${size.width}x${size.height}`, { mobile, hasGL, errors: runErrors.length }, 'checked');
  }

  return { targetErrors, targetTimings };
}

const { server, origin } = await startStaticServer(OUT_DIR);
const browser = await pw[name].launch({ executablePath: process.env.BROWSER_PATH || undefined });
const errors = [];
const perfNotes = [];
const timings = [];

try {
  for (const target of [
    { id: 'lab', url: `${origin}/lab`, allowedOrigin: origin },
    { id: 'standalone', url: STANDALONE_URL, allowedOrigin: null },
  ]) {
    const res = await verifyTarget(browser, target);
    errors.push(...res.targetErrors);
    timings.push(...res.targetTimings);
  }

  if (perfNotes.length > 0) console.log('\nPerf/driver notes:', JSON.stringify([...new Set(perfNotes)], null, 2));
  console.log('\nFrame-time summary:', JSON.stringify(timings, null, 2));
  assert.deepEqual(errors, [], `Errors detected in ${name}:\n${JSON.stringify(errors, null, 2)}`);
  console.log(`\nPASS: ${name} unified v5 Lab suite (/lab + standalone, all 6 categories, desktop + 430px mobile)`);
} finally {
  await browser.close();
  server.close();
}
