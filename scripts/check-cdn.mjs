// Checks the no-build (CDN) files in dist/cdn/ (run `npm run build:cdn` first) in Chromium,
// Firefox, and WebKit. Playwright serves dist/cdn/ from a pretend CDN origin and the test page from
// another origin, so no local server is needed and cross-origin loading is exercised:
//
// - minnow.js alone (no import map) defines and renders every element;
// - the autoloader loads only the modules the page uses, finds elements added later, and finds
//   elements in a shadow root through discover();
// - nothing is requested from anywhere but the two origins, and nothing logs an error.

// The functions passed to `evaluate()` run in the browser, hence its globals here.
/* global URL, window, document, customElements, getComputedStyle */

import { chromium, firefox, webkit } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cdnDir = join(root, 'dist', 'cdn');
if (!existsSync(join(cdnDir, 'autoloader.js'))) {
  throw new Error('dist/cdn/ is missing: run `npm run build:cdn` first');
}
const manifest = JSON.parse(readFileSync(join(root, 'custom-elements.json'), 'utf8'));
const allTags = manifest.modules.flatMap((m) =>
  (m.declarations ?? []).filter((d) => d.tagName).map((d) => d.tagName),
);

const CDN = 'https://cdn.minnow.test/';
const SITE = 'https://site.minnow.test/';
const TYPES = { '.js': 'text/javascript', '.css': 'text/css' };

const page = (head, body) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="${CDN}tokens.css">${head}</head><body>${body}</body></html>`;

const MARKUP = `<main>
  <minnow-button id="b">Save</minnow-button>
  <minnow-link><a href="https://example.com/" target="_blank">Source</a></minnow-link>
  <minnow-tree label="Files"><minnow-tree-item open>Docs<minnow-tree-item>Report</minnow-tree-item></minnow-tree-item></minnow-tree>
  <minnow-select label="Size"><minnow-option value="s">Small</minnow-option><minnow-option value="m">Medium</minnow-option></minnow-select>
</main>`;

let failures = 0;
const check = (engine, name, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`);
  return ok;
};

for (const [engine, type] of [
  ['chromium', chromium],
  ['firefox', firefox],
  ['webkit', webkit],
]) {
  console.log(`== ${engine}`);
  const browser = await type.launch();
  for (const mode of ['bundle', 'autoloader']) {
    const context = await browser.newContext();
    const requests = [];
    const errors = [];
    await context.route('**/*', async (route) => {
      const url = route.request().url();
      requests.push(url);
      if (url.startsWith(CDN)) {
        const file = join(cdnDir, decodeURIComponent(new URL(url).pathname));
        if (!existsSync(file)) return route.fulfill({ status: 404, body: 'missing' });
        return route.fulfill({
          body: readFileSync(file),
          contentType: TYPES[extname(file)] ?? 'application/octet-stream',
          headers: { 'access-control-allow-origin': '*' },
        });
      }
      if (url === SITE) {
        const head =
          mode === 'bundle'
            ? `<script type="module" src="${CDN}minnow.js"></script>`
            : `<script type="module">import { ready } from '${CDN}autoloader.js'; window.minnowReady = ready;</script>`;
        return route.fulfill({ body: page(head, MARKUP), contentType: 'text/html' });
      }
      return route.fulfill({ status: 404, body: 'not served' });
    });
    const tab = await context.newPage();
    tab.on('pageerror', (e) => errors.push(String(e)));
    tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await tab.goto(SITE);

    if (mode === 'bundle') {
      await tab.waitForFunction(() => customElements.get('minnow-button'), null, {
        timeout: 10000,
      });
      const undefinedTags = await tab.evaluate(
        (tags) => tags.filter((t) => !customElements.get(t)),
        allTags,
      );
      check(
        engine,
        'minnow.js defines every element',
        undefinedTags.length === 0,
        undefinedTags.join(', '),
      );
    } else {
      await tab.waitForFunction(() => window.minnowReady, null, { timeout: 10000 });
      await tab.evaluate(() => window.minnowReady);
      const loaded = requests
        .filter((u) => u.startsWith(`${CDN}components/`))
        .map((u) => u.slice(`${CDN}components/`.length))
        .sort();
      check(
        engine,
        'the autoloader loads only the modules on the page',
        loaded.join(' ') ===
          'button/button.js link/link.js select/option.js select/select.js treeview/tree-item.js treeview/treeview.js',
        loaded.join(' '),
      );
      // Added later: found by the autoloader's MutationObserver.
      const later = await tab.evaluate(async () => {
        document.body.insertAdjacentHTML('beforeend', '<minnow-switch>Alerts</minnow-switch>');
        await customElements.whenDefined('minnow-switch');
        await document.querySelector('minnow-switch').updateComplete;
        return !!document.querySelector('minnow-switch').shadowRoot;
      });
      check(engine, 'an element added later is loaded and renders', later);
      // In a shadow root: found through discover().
      const shadow = await tab.evaluate(async (cdn) => {
        const { discover } = await import(`${cdn}autoloader.js`);
        const host = document.createElement('div');
        document.body.append(host);
        host.attachShadow({ mode: 'open' }).innerHTML =
          '<minnow-meter label="Disk" value="40"></minnow-meter>';
        await discover(host.shadowRoot);
        return !!customElements.get('minnow-meter');
      }, CDN);
      check(engine, 'discover() loads elements in a shadow root', shadow);
      // localize.js registers a translation for the autoloaded elements (one shared registry).
      const translated = await tab.evaluate(async (cdn) => {
        const { registerTranslation } = await import(`${cdn}localize.js`);
        registerTranslation({ $code: 'fr', $name: 'Français', opensInNewTab: '(nouvel onglet)' });
        const link = document.querySelector('minnow-link');
        link.setAttribute('lang', 'fr');
        link.checkCurrent();
        return link.querySelector('[data-minnow-link-hint-text]').textContent.trim();
      }, CDN);
      check(
        engine,
        'localize.js translates autoloaded elements',
        translated === '(nouvel onglet)',
        translated,
      );
    }

    // Both modes: the elements render and work.
    const rendered = await tab.evaluate(async () => {
      const b = document.querySelector('#b');
      await b.updateComplete;
      const tree = document.querySelector('minnow-tree');
      await tree.updateComplete;
      const a = document.querySelector('minnow-link a');
      return [
        !!b.shadowRoot?.querySelector('button'),
        tree.items.length === 2,
        !!a.querySelector('[data-minnow-link-hint-text]'),
        getComputedStyle(document.documentElement)
          .getPropertyValue('--minnow-color-link')
          .trim() !== '',
      ].join();
    });
    check(
      engine,
      `${mode}: the elements render (button, tree, link hint, tokens)`,
      rendered === 'true,true,true,true',
      rendered,
    );
    const foreign = requests.filter((u) => !u.startsWith(CDN) && !u.startsWith(SITE));
    check(
      engine,
      `${mode}: nothing is requested from anywhere else`,
      foreign.length === 0,
      foreign.join(', '),
    );
    check(engine, `${mode}: no errors`, errors.length === 0, errors.join(' | '));
    await context.close();
  }
  await browser.close();
}

if (failures > 0) {
  console.error(`check:cdn: ${failures} check(s) failed`);
  process.exit(1);
}
console.log('check:cdn: every check passed');
