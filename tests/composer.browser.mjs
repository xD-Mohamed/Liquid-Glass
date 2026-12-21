// Optional isolated browser checks. Run node tests/composer.browser.mjs
// with Playwright installed. Uses BROWSER, BROWSER_PATH and PLAYWRIGHT_PATH.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildSync } from 'esbuild';

const require = createRequire(import.meta.url);
const pw = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assets = buildSync({
  stdin: {
    loader: 'tsx', resolveDir: process.cwd(), contents: `
      import React, { useState } from 'react';
      import { createRoot } from 'react-dom/client';
      import { GlassComposer } from './src/components/GlassComposer';

      window.log = { messages: [], errors: [], actions: [] };
      window.field = React.createRef();
      function Example({ controlled, attachment, ...props }) {
        const [text, setText] = useState('');
        const action = name => <button type="button" id={name} style={{width:38,height:38}}
          onClick={() => window.log.actions.push(name)}>{name}</button>;
        return <GlassComposer ref={window.field} aria-label="Draft" lineLimit={3}
          value={controlled ? text : undefined} onChange={setText}
          leading={action('add')} trailing={action('mic')} tools={action('tool')}
          attachments={attachment && <span>Photo</span>}
          sendLabel="Deliver" sendIcon={<span id="icon">↑</span>}
          onSendError={e => window.log.errors.push(e.message)}
          onSend={message => {
            window.log.messages.push(message);
            return new Promise((resolve,reject) => {
              window.finish = ok => ok === 'reject' ? reject(new Error('offline')) : resolve(ok);
            });
          }} {...props} />;
      }
      const root = createRoot(document.querySelector('main'));
      window.show = props => root.render(<React.StrictMode><Example key={props.mode} {...props}/></React.StrictMode>);
      window.cleanup = () => root.unmount();
      window.show({mode:'first',controlled:true});
    `,
  },
  outdir: 'in-memory', write: false, jsx: 'automatic', bundle: true,
}).outputFiles;
const browser = await pw[process.env.BROWSER || 'chromium'].launch({
  executablePath: process.env.BROWSER_PATH || undefined,
});
try {
  const page = await browser.newPage({ viewport: { width: 404, height: 560 }, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.setDefaultTimeout(4000);
  await page.setContent('<!doctype html><button id="out">Outside</button><main style="margin:16px"></main>');
  await page.addStyleTag({ content: assets.find(f => f.path.endsWith('.css')).text });
  await page.addScriptTag({ content: assets.find(f => f.path.endsWith('.js')).text });

  const draft = page.getByRole('textbox', {name:'Draft'});
  const deliver = page.getByRole('button', {name:'Deliver'});
  const tool = page.locator('#tool');
  const log = () => page.evaluate(() => window.log);
  const show = props => page.evaluate(props => window.show(props), props);
  const settled = expanded => page.waitForFunction(expanded => {
    const box = document.querySelector('.lg-composer');
    return box.hasAttribute('data-expanded') === expanded &&
      parseFloat(getComputedStyle(box.querySelector('.lg-composer__actions')).marginTop) === (expanded ? 0 : -50);
  }, expanded);
  const positions = () => page.evaluate(() => ['add', 'tool', 'mic', 'icon'].map(id => {
    const r = document.getElementById(id).closest('button').getBoundingClientRect();
    return {x:r.x + r.width / 2, y:r.y + r.height / 2};
  }));
  const busy = () => page.waitForSelector('.lg-composer[aria-busy=true]');
  const finish = async result => {
    await page.evaluate(result => { window.finish(result); }, result);
    await page.waitForSelector('.lg-composer:not([aria-busy=true])');
  };

  await draft.waitFor();
  await settled(false);
  assert.equal(await tool.isVisible(), false);
  assert.ok(await deliver.isDisabled());
  const compact = await positions();
  const initial = await draft.elementHandle();
  await draft.click();
  await settled(true);
  const expanded = await positions();
  assert.ok(expanded[0].y > compact[0].y + 20);
  for (const i of [0, 2, 3]) {
    assert.ok(Math.abs(compact[i].x - expanded[i].x) < 1, 'Action moved sideways on focus');
  }
  for (const { y } of expanded) assert.ok(Math.abs(y - expanded[0].y) < 1, 'Action centers are misaligned');
  await page.locator('#out').focus();
  await settled(false);
  assert.ok(await initial.evaluate(el => el.isConnected && window.field.current === el));

  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Keep the target under a held pointer throughout focus and blur. Without
  // this, expanding or collapsing between down and up can lose the click.
  for (const id of ['add', 'mic']) {
    await page.locator('#' + id).click({ delay: 70 });
    await page.locator('#out').focus();
    await settled(false);
  }
  assert.deepEqual((await log()).actions, ['add', 'mic']);
  await draft.focus();
  await tool.click();
  await page.locator('#add').click();
  await page.locator('#mic').click();
  assert.deepEqual((await log()).actions, ['add', 'mic', 'tool', 'add', 'mic']);

  const checkRows = async (rows, overflow) => {
    const [height, line, scroll, css] = await draft.evaluate(el =>
      [el.clientHeight,parseFloat(getComputedStyle(el).lineHeight),el.scrollHeight,getComputedStyle(el).overflowY]);
    assert.ok(Math.abs(height - rows * line) < 1.5, 'Textarea should fit ' + rows + ' lines');
    assert.equal(scroll > height + 1, overflow);
    assert.equal(css, overflow ? 'auto' : 'hidden');
  };
  await draft.fill('first');
  await checkRows(1, false);
  await draft.press('Shift+Enter');
  await draft.pressSequentially('second');
  assert.equal(await draft.inputValue(), 'first\nsecond');
  await checkRows(2, false);
  await draft.fill('one\ntwo\nthree\nfour\nfive');
  await checkRows(3, true);
  await draft.fill('select this message');
  await checkRows(1, false);
  assert.equal(await draft.evaluate(el => getComputedStyle(el).direction), 'ltr');
  const field = await draft.boundingBox();
  await page.mouse.move(field.x + 1, field.y + 12);
  await page.mouse.down();
  await page.mouse.move(field.x + 72, field.y + 12, {steps:5});
  await page.mouse.up();
  const selected = () => draft.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd));
  const part = await selected();
  assert.ok(part.length > 1 && part.length < 19, 'Text must be selectable with a pointer');
  await page.setViewportSize({ width: 340, height: 560 });
  assert.equal(await selected(), part);

  const arabic = 'أهلاً بالعالم';
  await draft.fill(arabic);
  assert.equal(await draft.evaluate(el => getComputedStyle(el).direction), 'rtl');
  // Simulate both composing Enter forms without requiring an installed IME.
  for (const flag of ['isComposing', 'keyCode']) {
    const unhandled = await draft.evaluate((el, flag) => {
      const event = new KeyboardEvent('keydown', {key:'Enter', bubbles:true, cancelable:true});
      Object.defineProperty(event, flag, { value: flag === 'isComposing' ? true : 229 });
      return el.dispatchEvent(event);
    }, flag);
    assert.ok(unhandled, 'The IME must receive Enter');
  }
  assert.deepEqual((await log()).messages, []);
  await draft.press('Enter');
  await busy();
  assert.ok(await deliver.isDisabled());
  await draft.press('Enter');
  assert.deepEqual((await log()).messages, [arabic]);
  await draft.fill('next draft');
  await finish(true);
  assert.equal(await draft.inputValue(), 'next draft', 'Finishing an earlier send must preserve new edits');
  await deliver.click();
  await busy();
  await finish('reject');
  await page.getByRole('alert').waitFor();
  assert.deepEqual((await log()).errors, ['offline']);
  assert.equal(await draft.inputValue(), 'next draft');
  await draft.fill('retry');
  assert.equal(await page.getByRole('alert').count(), 0);
  await draft.press('Enter');
  await busy();
  await finish(false);
  assert.equal(await draft.inputValue(), 'retry');
  await draft.press('Enter');
  await busy();
  await finish(true);
  assert.equal(await draft.inputValue(), '');
  await page.locator('#out').focus();
  await settled(false);

  await show({mode:'locked', disabled:true, defaultValue:'locked'});
  await page.waitForSelector('textarea:disabled');
  assert.ok(await deliver.isDisabled());
  await show({mode:'readonly', readOnly:true, defaultValue:'preview'});
  await page.waitForSelector('textarea[readonly]');
  assert.ok(await deliver.isDisabled());
  await show({mode:'rtl', dir:'rtl', defaultValue:arabic, submitOnEnter:false});
  await page.waitForSelector('textarea[dir=rtl]');
  await settled(true);
  const rtl = await positions();
  assert.ok(rtl[0].x > rtl[1].x && rtl[1].x > rtl[2].x && rtl[2].x > rtl[3].x);
  await draft.focus();
  await draft.evaluate(el => el.setSelectionRange(el.value.length, el.value.length));
  await draft.press('Enter');
  assert.equal(await draft.inputValue(), arabic + '\n');
  await draft.press('Control+Enter');
  await busy();
  await finish(true);
  assert.equal(await draft.inputValue(), '');
  await show({mode:'file', attachment:true, canSend:true});
  await page.getByText('Photo').waitFor();
  await deliver.click();
  await busy();
  await finish(true);
  assert.deepEqual((await log()).messages, [arabic, 'next draft', 'retry', 'retry', arabic + '\n', '']);
  await page.evaluate(() => window.cleanup());
  assert.deepEqual(errors, []);
  console.log('Passed composer layout, selection, editing and delivery checks in', browser.browserType().name());
} finally {
  await browser.close();
}
