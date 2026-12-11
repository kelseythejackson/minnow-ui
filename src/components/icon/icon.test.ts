import { html } from 'lit';
import { expect, fixture, fixtureCleanup, oneEvent } from '@open-wc/testing';
import { emulateMedia } from '@web/test-runner-commands';
import {
  ICON_NAMES,
  MinnowIcon,
  registerIconLibrary,
  resetIconWarnings,
  unregisterIconLibrary,
} from './icon.js';
import '../button/button.js';

/** Plain filler buttons, styled from tokens: Playwright's Linux WebKit draws a native button in a
 * dark scheme as white on light gray, which fails axe (CLAUDE.md section 5, Linux). */
const FILLER_BUTTONS = `button {
  color: var(--minnow-color-text, CanvasText);
  background: var(--minnow-color-surface, Canvas);
  border: 1px solid currentColor;
}`;

function fillerButtonStyle(): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = FILLER_BUTTONS;
  return style;
}

// Tests for icon.spec.md (API, decisions A–K, amendments V1–V4) and icon.visual.md. Assertions
// compare strings, numbers, or booleans, never DOM nodes (CLAUDE.md section 5).

const internalsOf = (el: MinnowIcon): ElementInternals =>
  (el as unknown as { internals: ElementInternals }).internals;

const svgPart = (el: MinnowIcon): SVGSVGElement | null =>
  el.shadowRoot!.querySelector<SVGSVGElement>('[part="svg"]');

/** `role` and `aria-*` attributes on an element, joined. */
const ariaAttributes = (node: Element): string =>
  node
    .getAttributeNames()
    .filter((n) => n === 'role' || n.startsWith('aria-'))
    .join();

/** Captures console.warn calls during `run`. */
async function warnings(run: () => Promise<void>): Promise<string[]> {
  const original = console.warn;
  const seen: string[] = [];
  console.warn = (...args: unknown[]) => seen.push(args.map(String).join(' '));
  try {
    await run();
  } finally {
    console.warn = original;
  }
  return seen;
}

/** An SVG file as a data URL. */
const svgUrl = (body: string, attrs = ''): string =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 16 16"${attrs}>${body}</svg>`,
  );

let unique = 0;
/** A URL no other test has used, so the module cache doesn't answer for it. */
const fresh = (body: string, attrs = ''): string => `${svgUrl(body, attrs)}#${++unique}`;

/** Waits for the icon's next `load` or `error`. */
const settled = (el: MinnowIcon): Promise<string> =>
  Promise.race([oneEvent(el, 'load'), oneEvent(el, 'error')]).then((e) => e.type);

describe('minnow-icon', () => {
  beforeEach(() => resetIconWarnings());

  it('registers and renders its base part', async () => {
    const el = await fixture<MinnowIcon>(html`<minnow-icon name="check"></minnow-icon>`);
    await expect(el instanceof MinnowIcon).to.equal(true);
    await expect(customElements.get('minnow-icon') === MinnowIcon).to.equal(true);
    await expect(el.shadowRoot!.querySelector('[part="base"]') !== null).to.equal(true);
  });

  describe('Roles, states, and properties (Stage 4)', () => {
    it('Role (decorative): no role and no name without label', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon name="check"></minnow-icon>`);
      await expect(internalsOf(el).role).to.equal(null);
      await expect(internalsOf(el).ariaLabel).to.equal(null);
      await expect(el.matches(':state(labeled)')).to.equal(false);
    });

    it('Role (named): img, named by label, on the host through ElementInternals', async () => {
      const el = await fixture<MinnowIcon>(
        html`<minnow-icon name="warning" label="Warning"></minnow-icon>`,
      );
      await expect(internalsOf(el).role).to.equal('img');
      await expect(internalsOf(el).ariaLabel).to.equal('Warning');
      await expect(el.matches(':state(labeled)')).to.equal(true);
    });

    it('Name: whitespace is trimmed, and a blank label is decorative', async () => {
      const el = await fixture<MinnowIcon>(
        html`<minnow-icon name="info" label="  Note "></minnow-icon>`,
      );
      await expect(internalsOf(el).ariaLabel).to.equal('Note');
      el.label = '   ';
      await el.updateComplete;
      await expect(internalsOf(el).role).to.equal(null);
      await expect(internalsOf(el).ariaLabel).to.equal(null);
    });

    it('Name: follows label as it changes and is removed', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon name="close"></minnow-icon>`);
      el.setAttribute('label', 'Close');
      await el.updateComplete;
      await expect(`${internalsOf(el).role} ${internalsOf(el).ariaLabel}`).to.equal('img Close');
      el.label = 'Dismiss';
      await el.updateComplete;
      await expect(internalsOf(el).ariaLabel).to.equal('Dismiss');
      el.removeAttribute('label');
      await el.updateComplete;
      await expect(`${internalsOf(el).role} ${internalsOf(el).ariaLabel}`).to.equal('null null');
    });

    it('never writes role or aria-* attributes on the host or base', async () => {
      const el = await fixture<MinnowIcon>(
        html`<minnow-icon name="check" label="Done" mirror></minnow-icon>`,
      );
      await expect(ariaAttributes(el)).to.equal('');
      await expect(ariaAttributes(el.shadowRoot!.querySelector('[part="base"]')!)).to.equal('');
    });

    it('Drawing: every built-in renders a hidden, unfocusable svg part', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      const missing: string[] = [];
      for (const name of ICON_NAMES) {
        el.name = name;
        await el.updateComplete;
        const svg = svgPart(el);
        if (
          !svg ||
          svg.getAttribute('aria-hidden') !== 'true' ||
          svg.getAttribute('focusable') !== 'false' ||
          svg.getAttribute('viewBox') !== '0 0 16 16' ||
          svg.childElementCount === 0
        ) {
          missing.push(name);
        }
      }
      await expect(missing.join()).to.equal('');
      await expect(ICON_NAMES.length).to.equal(29);
    });

    it('takes no focus', async () => {
      const el = await fixture<MinnowIcon>(
        html`<minnow-icon name="check" label="Done"></minnow-icon>`,
      );
      el.focus();
      await expect(document.activeElement === el).to.equal(false);
      await expect(el.shadowRoot!.querySelectorAll('[tabindex]').length).to.equal(0);
    });

    it('a built-in name renders in the same update and fires no load', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      let loads = 0;
      el.addEventListener('load', () => (loads += 1));
      el.name = 'plus';
      await el.updateComplete;
      await expect(svgPart(el) !== null).to.equal(true);
      await expect(loads).to.equal(0);
    });

    it('an unknown built-in name draws nothing, fires error, and warns once', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      const seen = await warnings(async () => {
        const error = oneEvent(el, 'error');
        el.name = 'not-an-icon';
        const event = await error;
        await expect(`${event.bubbles} ${event.composed}`).to.equal('false false');
        el.name = 'check';
        await el.updateComplete;
        el.name = 'not-an-icon';
        await el.updateComplete;
      });
      await expect(svgPart(el)).to.equal(null);
      await expect(el.matches(':state(error)')).to.equal(true);
      await expect(seen.length).to.equal(1);
    });
  });

  describe('src (Stage 4)', () => {
    it('fetches, draws, and fires a non-bubbling load', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      const load = oneEvent(el, 'load');
      el.src = fresh('<path d="M2 2h12v12H2z"/>');
      await el.updateComplete;
      await expect(el.matches(':state(loading)')).to.equal(true);
      const event = await load;
      await el.updateComplete;
      await expect(`${event.bubbles} ${event.composed}`).to.equal('false false');
      const svg = svgPart(el)!;
      await expect(svg.querySelector('path')?.getAttribute('d')).to.equal('M2 2h12v12H2z');
      await expect(`${svg.getAttribute('aria-hidden')} ${svg.getAttribute('focusable')}`).to.equal(
        'true false',
      );
      await expect(el.matches(':state(loading)')).to.equal(false);
    });

    it('sanitizes: scripts, handlers, styles, foreign content, titles, and outside links go', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      const load = oneEvent(el, 'load');
      el.src = fresh(
        '<title>Secret</title><desc>d</desc><script>window.__iconRan = true</script>' +
          '<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>' +
          '<defs><linearGradient id="g"><stop offset="0" stop-color="red"/></linearGradient></defs>' +
          '<a href="https://example.com"><path d="M1 1h2"/></a>' +
          '<path d="M3 3h4" onclick="alert(1)" style="fill:red" fill="url(#g)"/>' +
          '<rect width="2" height="2" fill="url(https://example.com/x.svg#g)"/>' +
          '<use href="#g"/><use xlink:href="https://example.com/s.svg#i"/>' +
          '<image href="https://example.com/x.png"/>',
        ' onload="window.__iconRan = true"',
      );
      await load;
      await el.updateComplete;
      const svg = svgPart(el)!;
      const tags = [...svg.querySelectorAll('*')].map((n) => n.localName).join();
      await expect(tags).to.equal('defs,linearGradient,stop,path,rect,use,use');
      const path = svg.querySelector('path')!;
      await expect(path.getAttributeNames().sort().join()).to.equal('d,fill');
      await expect(svg.querySelector('rect')!.hasAttribute('fill')).to.equal(false);
      const uses = [...svg.querySelectorAll('use')];
      await expect(uses.map((u) => u.getAttributeNames().join('|')).join()).to.equal('href,');
      await expect(svg.hasAttribute('onload')).to.equal(false);
      await expect((window as { __iconRan?: boolean }).__iconRan ?? false).to.equal(false);
    });

    it('a file that is not SVG, or has nothing left, fires error and draws nothing', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      for (const src of [
        `data:text/plain,${encodeURIComponent('not svg')}#${++unique}`,
        `data:text/html,${encodeURIComponent('<p>hi</p>')}#${++unique}`,
        fresh('<script>1</script>'),
      ]) {
        const result = settled(el);
        el.src = src;
        await expect(await result).to.equal('error');
        await el.updateComplete;
        await expect(svgPart(el)).to.equal(null);
        await expect(el.matches(':state(error)')).to.equal(true);
      }
    });

    it('the latest source wins', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      const types: string[] = [];
      el.addEventListener('load', () => types.push('load'));
      el.addEventListener('error', () => types.push('error'));
      el.src = fresh('<path d="M1 1h1"/>');
      await el.updateComplete;
      el.src = fresh('<path d="M9 9h1"/>');
      await oneEvent(el, 'load');
      await el.updateComplete;
      await new Promise((r) => setTimeout(r, 50));
      await expect(types.join()).to.equal('load');
      await expect(svgPart(el)!.querySelector('path')!.getAttribute('d')).to.equal('M9 9h1');
    });

    it('two icons using one gradient id each draw their own (shadow roots scope ids)', async () => {
      const gradient = (color: string): string =>
        fresh(
          `<defs><linearGradient id="g"><stop offset="0" stop-color="${color}"/></linearGradient></defs><rect width="16" height="16" fill="url(#g)"/>`,
        );
      const wrap = await fixture<HTMLElement>(
        html`<div>
          <minnow-icon src=${gradient('red')}></minnow-icon
          ><minnow-icon src=${gradient('blue')}></minnow-icon>
        </div>`,
      );
      const icons = [...wrap.querySelectorAll('minnow-icon')];
      await Promise.all(icons.map((i) => (svgPart(i) ? Promise.resolve() : oneEvent(i, 'load'))));
      await Promise.all(icons.map((i) => i.updateComplete));
      const resolved = icons.map((i) =>
        i.shadowRoot!.getElementById('g')?.querySelector('stop')?.getAttribute('stop-color'),
      );
      await expect(resolved.join()).to.equal('red,blue');
    });
  });

  describe('library (Stage 4)', () => {
    afterEach(() => {
      unregisterIconLibrary('test');
      unregisterIconLibrary('late');
    });

    it('resolves names through the library and runs mutate', async () => {
      registerIconLibrary('test', {
        resolve: (name) => (name === 'box' ? svgUrl('<rect width="9" height="9"/>') : undefined),
        mutate: (svg) => svg.setAttribute('data-mutated', ''),
      });
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      const load = oneEvent(el, 'load');
      el.library = 'test';
      el.name = 'box';
      await load;
      await el.updateComplete;
      await expect(svgPart(el)!.hasAttribute('data-mutated')).to.equal(true);
      const error = oneEvent(el, 'error');
      el.name = 'unknown';
      await error;
    });

    it('waits, empty, for a library registered later, then draws', async () => {
      const el = await fixture<MinnowIcon>(
        html`<minnow-icon library="late" name="dot"></minnow-icon>`,
      );
      await expect(svgPart(el)).to.equal(null);
      await expect(el.matches(':state(error)')).to.equal(false);
      const load = oneEvent(el, 'load');
      registerIconLibrary('late', { resolve: () => svgUrl('<circle r="3" cx="8" cy="8"/>') });
      await load;
      await el.updateComplete;
      await expect(svgPart(el)!.querySelector('circle') !== null).to.equal(true);
      unregisterIconLibrary('late');
      await el.updateComplete;
      await expect(svgPart(el)).to.equal(null);
    });

    it('a library name never falls back to the built-in set', async () => {
      const el = await fixture<MinnowIcon>(
        html`<minnow-icon library="late" name="check"></minnow-icon>`,
      );
      await expect(svgPart(el)).to.equal(null);
    });

    it('"minnow" is reserved', async () => {
      let message = '';
      try {
        registerIconLibrary('minnow', { resolve: () => undefined });
      } catch (e) {
        message = (e as Error).message;
      }
      await expect(message.includes('built-in')).to.equal(true);
    });
  });

  describe('slot (Stage 4)', () => {
    it('a child svg wins, is shown through the slot, and is left untouched', async () => {
      const seen = await warnings(async () => {
        const el = await fixture<MinnowIcon>(
          html`<minnow-icon name="check" label="Gear"
            ><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg
          ></minnow-icon>`,
        );
        await el.updateComplete;
        const svg = el.querySelector('svg')!;
        const slot = el.shadowRoot!.querySelector('slot')!;
        await expect(slot.assignedElements()[0] === svg).to.equal(true);
        await expect(svgPart(el)).to.equal(null);
        await expect(svg.getAttributeNames().join()).to.equal('viewBox,aria-hidden');
        await expect(internalsOf(el).ariaLabel).to.equal('Gear');
      });
      await expect(seen.filter((w) => w.includes('more than one source')).length).to.equal(1);
    });

    it('other content is ignored with one warning', async () => {
      const seen = await warnings(async () => {
        const el = await fixture<MinnowIcon>(
          html`<minnow-icon name="check">text <b>bold</b></minnow-icon>`,
        );
        await expect(el.shadowRoot!.querySelector('slot')!.assignedNodes().length).to.equal(0);
        await expect(svgPart(el) !== null).to.equal(true);
      });
      await expect(seen.filter((w) => w.includes('ignored')).length).to.equal(1);
    });

    it('an svg added or removed later switches the source', async () => {
      await warnings(async () => {
        const el = await fixture<MinnowIcon>(html`<minnow-icon name="check"></minnow-icon>`);
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        el.append(svg);
        await new Promise((r) => setTimeout(r));
        await el.updateComplete;
        await expect(svgPart(el)).to.equal(null);
        svg.remove();
        await new Promise((r) => setTimeout(r));
        await el.updateComplete;
        await expect(svgPart(el) !== null).to.equal(true);
      });
    });
  });

  describe('properties, events, and lifecycle (Stage 7)', () => {
    /** Replaces `fetch` while `run` runs, answering from `respond` and counting calls by URL. */
    async function withFetch(
      respond: (url: string) => Promise<Response>,
      run: (calls: Map<string, number>) => Promise<void>,
    ): Promise<void> {
      const original = window.fetch.bind(window);
      const calls = new Map<string, number>();
      window.fetch = (input: RequestInfo | URL) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        calls.set(url, (calls.get(url) ?? 0) + 1);
        return respond(url);
      };
      try {
        await run(calls);
      } finally {
        window.fetch = original;
      }
    }

    const svgResponse = (): Response =>
      new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M1 1h9"/></svg>',
        {
          headers: { 'Content-Type': 'image/svg+xml' },
        },
      );

    /** Sets `src` and waits for `load` or `error`. */
    async function loadSrc(el: MinnowIcon, src: string): Promise<string> {
      const result = settled(el);
      el.src = src;
      return result;
    }

    it('defaults: string properties undefined, mirror false, no attributes written', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      await expect([el.name, el.library, el.src, el.label].join('|')).to.equal('|||');
      await expect(`${el.name} ${el.library} ${el.src} ${el.label}`).to.equal(
        'undefined undefined undefined undefined',
      );
      await expect(el.mirror).to.equal(false);
      await warnings(async () => {
        el.name = 'check';
        el.label = 'Done';
        el.library = undefined;
        await el.updateComplete;
      });
      await expect(el.getAttributeNames().join()).to.equal('');
    });

    it('attributes set the properties; author attributes are kept as written', async () => {
      const el = await fixture<MinnowIcon>(
        html`<minnow-icon name="check" label=" Done " mirror></minnow-icon>`,
      );
      await expect(`${el.name}|${el.label}|${el.mirror}`).to.equal('check| Done |true');
      await expect(el.getAttribute('label')).to.equal(' Done ');
    });

    it('mirror reflects, and removing the attribute clears it', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon name="arrow-end"></minnow-icon>`);
      el.mirror = true;
      await el.updateComplete;
      await expect(el.hasAttribute('mirror')).to.equal(true);
      el.removeAttribute('mirror');
      await el.updateComplete;
      await expect(el.mirror).to.equal(false);
    });

    it('removed attributes read undefined, not null', async () => {
      let el = document.createElement('minnow-icon');
      await warnings(async () => {
        el = await fixture<MinnowIcon>(
          html`<minnow-icon name="a" library="b" src="c" label="d"></minnow-icon>`,
        );
        for (const name of ['name', 'library', 'src', 'label']) el.removeAttribute(name);
        await el.updateComplete;
      });
      await expect([el.name, el.library, el.src, el.label].every((v) => v === undefined)).to.equal(
        true,
      );
    });

    it('removing name leaves an empty icon, not an error', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon name="check"></minnow-icon>`);
      el.removeAttribute('name');
      await el.updateComplete;
      await expect(el.name === undefined).to.equal(true);
      await expect(svgPart(el) === null).to.equal(true);
      await expect(el.matches(':state(error)')).to.equal(false);
    });

    it('src wins over name (with one warning per page); removing src shows name', async () => {
      const seen = await warnings(async () => {
        const els = await Promise.all([
          fixture<MinnowIcon>(html`<minnow-icon name="check"></minnow-icon>`),
          fixture<MinnowIcon>(html`<minnow-icon name="check"></minnow-icon>`),
        ]);
        for (const el of els) {
          await expect(await loadSrc(el, fresh('<circle cx="8" cy="8" r="3"/>'))).to.equal('load');
          await el.updateComplete;
          await expect(svgPart(el)!.querySelector('circle') !== null).to.equal(true);
        }
        els[0].src = undefined;
        await els[0].updateComplete;
        await expect(svgPart(els[0])!.getAttribute('viewBox')).to.equal('0 0 16 16');
        await expect(svgPart(els[0])!.querySelector('circle') === null).to.equal(true);
      });
      await expect(seen.filter((w) => w.includes('more than one source')).length).to.equal(1);
    });

    it('error from src: Event, not bubbling, not composed, not cancelable', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      const error = oneEvent(el, 'error');
      el.src = `data:text/plain,nope#${++unique}`;
      const event = await error;
      await expect(
        `${event.constructor.name} ${event.bubbles} ${event.composed} ${event.cancelable}`,
      ).to.equal('Event false false false');
    });

    it('cache: one request per URL; a 4xx is kept; a 5xx or network failure is tried again', async () => {
      await withFetch(
        (url) => {
          if (url.includes('ok')) return Promise.resolve(svgResponse());
          if (url.includes('missing')) return Promise.resolve(new Response('', { status: 404 }));
          if (url.includes('server')) return Promise.resolve(new Response('', { status: 503 }));
          return Promise.reject(new TypeError('offline'));
        },
        async (calls) => {
          const base = `https://icons.example/${++unique}`;
          const els = await Promise.all(
            [0, 1].map(() => fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`)),
          );
          const results: string[] = [];
          for (const name of ['ok', 'missing', 'server', 'offline']) {
            for (const el of els) results.push(await loadSrc(el, `${base}/${name}.svg`));
          }
          await expect(results.join()).to.equal('load,load,error,error,error,error,error,error');
          const counts = ['ok', 'missing', 'server', 'offline'].map(
            (n) => calls.get(`${base}/${n}.svg`) ?? 0,
          );
          await expect(counts.join()).to.equal('1,1,2,2');
        },
      );
    });

    it('a load cut off by a disconnect is ignored, and starts again on reconnect', async () => {
      let release: () => void = () => undefined;
      await withFetch(
        () =>
          new Promise<Response>((resolve) => {
            release = () => resolve(svgResponse());
          }),
        async () => {
          const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
          const parent = el.parentElement!;
          let loads = 0;
          el.addEventListener('load', () => (loads += 1));
          el.src = `https://icons.example/${++unique}/slow.svg`;
          await el.updateComplete;
          el.remove();
          release();
          await new Promise((r) => setTimeout(r, 20));
          await expect(loads).to.equal(0);
          const load = oneEvent(el, 'load');
          parent.append(el);
          await load;
          await el.updateComplete;
          await expect(`${loads} ${svgPart(el) !== null}`).to.equal('1 true');
        },
      );
    });

    it('a move after loading keeps the drawing and fires no second load', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      await loadSrc(el, fresh('<path d="M4 4h4"/>'));
      let loads = 0;
      el.addEventListener('load', () => (loads += 1));
      const other = document.createElement('div');
      document.body.append(other);
      other.append(el);
      await el.updateComplete;
      await new Promise((r) => setTimeout(r, 20));
      await expect(`${loads} ${svgPart(el) !== null}`).to.equal('0 true');
      other.remove();
    });

    it('library: registering again replaces it, and icons resolve again', async () => {
      registerIconLibrary('swap', { resolve: () => svgUrl('<circle cx="8" cy="8" r="2"/>') });
      try {
        const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
        const first = oneEvent(el, 'load');
        el.library = 'swap';
        el.name = 'x';
        await first;
        await el.updateComplete;
        const second = oneEvent(el, 'load');
        registerIconLibrary('swap', { resolve: () => svgUrl('<rect width="4" height="4"/>') });
        await second;
        await el.updateComplete;
        await expect(svgPart(el)!.querySelector('rect') !== null).to.equal(true);
      } finally {
        unregisterIconLibrary('swap');
      }
    });

    it('library: a resolve or mutate that throws is an error', async () => {
      registerIconLibrary('throws', {
        resolve: (name) => {
          if (name === 'bad') throw new Error('no');
          return svgUrl(`<path d="M${++unique} 1h1"/>`);
        },
        mutate: (svg) => {
          if (svg.querySelector('path')) throw new Error('no');
        },
      });
      try {
        const el = await fixture<MinnowIcon>(html`<minnow-icon library="throws"></minnow-icon>`);
        for (const name of ['bad', 'good']) {
          const result = settled(el);
          el.name = name;
          await expect(await result).to.equal('error');
        }
      } finally {
        unregisterIconLibrary('throws');
      }
    });

    it('library: one warning when it is still unregistered a second after load', async function () {
      this.timeout(5000);
      const seen = await warnings(async () => {
        await fixture<MinnowIcon>(html`<minnow-icon library="never" name="a"></minnow-icon>`);
        await fixture<MinnowIcon>(html`<minnow-icon library="never" name="b"></minnow-icon>`);
        await new Promise((r) => setTimeout(r, 1200));
      });
      await expect(seen.filter((w) => w.includes('"never"')).length).to.equal(1);
    });

    it('whitespace around a slotted svg is not a warning', async () => {
      const seen = await warnings(async () => {
        await fixture<MinnowIcon>(
          html`<minnow-icon>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h4" /></svg>
          </minnow-icon>`,
        );
      });
      await expect(seen.length).to.equal(0);
    });

    it('sanitizes javascript: and data: in any attribute', async () => {
      const el = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      await loadSrc(
        el,
        fresh(
          '<path d="M1 1h4" fill="javascript:alert(1)"/><use href="data:image/svg+xml,x"/><use href=" javascript:alert(1)"/><use href="#ok"/>',
        ),
      );
      await el.updateComplete;
      const svg = svgPart(el)!;
      await expect(svg.querySelector('path')!.hasAttribute('fill')).to.equal(false);
      const hrefs = [...svg.querySelectorAll('use')].map((u) => u.getAttribute('href') ?? '-');
      await expect(hrefs.join()).to.equal('-,-,#ok');
    });

    it('parts: base always; svg for built-in and src icons, not for a slot or an empty icon', async () => {
      const els = await Promise.all([
        fixture<MinnowIcon>(html`<minnow-icon name="check"></minnow-icon>`),
        fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`),
        fixture<MinnowIcon>(
          html`<minnow-icon><svg viewBox="0 0 16 16" aria-hidden="true"></svg></minnow-icon>`,
        ),
      ]);
      const src = await fixture<MinnowIcon>(html`<minnow-icon></minnow-icon>`);
      await loadSrc(src, fresh('<path d="M6 6h1"/>'));
      await src.updateComplete;
      const parts = [...els, src].map((el) =>
        [...el.shadowRoot!.querySelectorAll('[part]')].map((n) => n.getAttribute('part')).join('+'),
      );
      await expect(parts.join()).to.equal('base+svg,base,base,base+svg');
    });
  });

  describe('styling (Stage 6)', () => {
    // tokens.css for the whole block (sizes come from tokens), and one icon stays connected so
    // WebKit re-evaluates the shared sheet's media (CLAUDE.md section 5).
    let keeper: MinnowIcon;
    before(async () => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/tokens/tokens.css';
      const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
      document.head.append(link);
      await loaded;
      keeper = document.createElement('minnow-icon');
      document.body.append(keeper);
    });

    after(() => keeper.remove());

    afterEach(async () => {
      fixtureCleanup();
      await emulateMedia({ forcedColors: 'none' }).catch(() => undefined);
    });

    /** Renders markup in a wrapper and returns its icons, rendered. */
    async function icons(markup: string, style = ''): Promise<MinnowIcon[]> {
      const wrap = await fixture<HTMLElement>(html`<div></div>`);
      wrap.setAttribute('style', style);
      wrap.innerHTML = markup;
      const found = [...wrap.querySelectorAll('minnow-icon')];
      await Promise.all(found.map((i) => i.updateComplete));
      return found;
    }

    const box = (node: Element): string => {
      const r = node.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const base = (el: MinnowIcon): HTMLElement =>
      el.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;

    function resolveColor(value: string, inside: Element = document.body): string {
      const probe = document.createElement('span');
      probe.style.color = value;
      inside.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }

    it('size: 1em of the text, the drawing filling the box', async () => {
      const [a, b, c] = await icons(
        `<minnow-icon name="check"></minnow-icon>
         <span style="font-size: 24px"><minnow-icon name="check"></minnow-icon></span>
         <span style="font-size: 12px"><minnow-icon name="check"></minnow-icon></span>`,
        'font-size: 16px',
      );
      await expect([a, b, c].map(box).join()).to.equal('16x16,24x24,12x12');
      await expect([a, b, c].map((i) => box(svgPart(i)!)).join()).to.equal('16x16,24x24,12x12');
    });

    it('--minnow-icon-size sets the size; --minnow-size-icon is its fallback', async () => {
      const [a, b] = await icons(
        `<minnow-icon name="plus" style="--minnow-icon-size: 2rem"></minnow-icon>
         <span style="--minnow-size-icon: 20px"><minnow-icon name="plus"></minnow-icon></span>`,
        'font-size: 16px',
      );
      await expect(`${box(a)} ${box(b)}`).to.equal('32x32 20x20');
    });

    it('is never squeezed in a narrow row', async () => {
      const [el] = await icons(
        `<div style="display: flex; inline-size: 60px"><minnow-icon name="info"></minnow-icon
         ><span style="flex: none; inline-size: 200px">A long line of text</span></div>`,
        'font-size: 16px',
      );
      await expect(box(el)).to.equal('16x16');
    });

    it('sits at -0.125em from the baseline (amendment V4); the token overrides it', async () => {
      const [a, b] = await icons(
        `<minnow-icon name="info"></minnow-icon>
         <minnow-icon name="info" style="--minnow-icon-vertical-align: middle"></minnow-icon>`,
        'font-size: 16px',
      );
      await expect(getComputedStyle(a).verticalAlign).to.equal('-2px');
      await expect(getComputedStyle(b).verticalAlign).to.equal('middle');
    });

    it('a loading, failed, or empty icon keeps its box', async () => {
      let found: MinnowIcon[] = [];
      await warnings(async () => {
        found = await icons(
          `<minnow-icon name="not-an-icon"></minnow-icon><minnow-icon></minnow-icon>`,
          'font-size: 16px',
        );
      });
      const [a, b] = found;
      await expect(`${box(a)} ${box(b)} ${svgPart(a) === null}`).to.equal('16x16 16x16 true');
    });

    it('a slotted svg fills the box', async () => {
      const [el] = await icons(
        `<minnow-icon><svg viewBox="0 0 16 16" width="100" height="100" aria-hidden="true"><circle cx="8" cy="8" r="6"/></svg></minnow-icon>`,
        'font-size: 16px',
      );
      await expect(box(el.querySelector('svg')!)).to.equal('16x16');
    });

    it('color: currentColor, or --minnow-icon-color', async () => {
      const [a, b] = await icons(
        `<minnow-icon name="check"></minnow-icon>
         <minnow-icon name="check" style="--minnow-icon-color: rgb(0, 0, 255)"></minnow-icon>`,
        'color: rgb(200, 0, 0)',
      );
      await expect(getComputedStyle(svgPart(a)!).stroke).to.equal('rgb(200, 0, 0)');
      await expect(getComputedStyle(svgPart(b)!).stroke).to.equal('rgb(0, 0, 255)');
    });

    it('stroke: built-ins read --minnow-icon-stroke-width; files keep their own', async () => {
      const [a, b] = await icons(
        `<minnow-icon name="check"></minnow-icon>
         <minnow-icon name="check" style="--minnow-icon-stroke-width: 2"></minnow-icon>`,
      );
      await expect(getComputedStyle(svgPart(a)!).strokeWidth).to.equal('1.5px');
      await expect(getComputedStyle(svgPart(b)!).strokeWidth).to.equal('2px');
      const el = document.createElement('minnow-icon');
      el.style.setProperty('--minnow-icon-stroke-width', '2');
      const load = oneEvent(el, 'load');
      el.src = fresh('<path d="M2 2h9"/>', ' stroke="currentColor" stroke-width="3"');
      a.parentElement!.append(el);
      await load;
      await el.updateComplete;
      await expect(getComputedStyle(svgPart(el)!).strokeWidth).to.equal('3px');
    });

    it('right-to-left: directional built-ins and mirror flip; others do not', async () => {
      const els = await icons(
        `<span dir="rtl"><minnow-icon name="chevron-end"></minnow-icon
         ><minnow-icon name="new-tab"></minnow-icon
         ><minnow-icon name="play"></minnow-icon
         ><minnow-icon name="check" mirror></minnow-icon
         ><minnow-icon mirror><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h9"/></svg></minnow-icon
         ></span><minnow-icon name="chevron-end"></minnow-icon
         ><minnow-icon name="check" mirror></minnow-icon>`,
      );
      const flips = els.map((el) => getComputedStyle(base(el)).scale);
      await expect(flips.join('|')).to.equal('-1 1|-1 1|none|-1 1|-1 1|none|none');
      const states = els.map((el) => el.matches(':state(mirrored)'));
      await expect(states.join()).to.equal('true,true,false,true,true,false,false');
    });

    it('right-to-left: a name change updates the flip and the state', async () => {
      const [el] = await icons(`<span dir="rtl"><minnow-icon name="check"></minnow-icon></span>`);
      await expect(el.matches(':state(mirrored)')).to.equal(false);
      el.name = 'arrow-start';
      await el.updateComplete;
      await expect(getComputedStyle(base(el)).scale).to.equal('-1 1');
      await expect(el.matches(':state(mirrored)')).to.equal(true);
    });

    it('honors hidden', async () => {
      const [el] = await icons(`<minnow-icon name="check" hidden></minnow-icon>`);
      await expect(getComputedStyle(el).display).to.equal('none');
    });

    it('forced colors: the drawing takes CanvasText, and ButtonText in a button', async function () {
      await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
      if (!matchMedia('(forced-colors: active)').matches) this.skip();
      const [a, b] = await icons(
        `<minnow-icon name="warning"></minnow-icon>
         <button><minnow-icon name="close"></minnow-icon> Close</button>`,
        'color: rgb(200, 0, 0)',
      );
      // WebKit's emulation keeps author colors (CLAUDE.md section 5, forced colors).
      if (getComputedStyle(svgPart(a)!).stroke !== resolveColor('CanvasText')) this.skip();
      await expect(getComputedStyle(svgPart(b)!).stroke).to.equal(
        resolveColor('ButtonText', b.parentElement!),
      );
    });

    for (const theme of ['light', 'dark']) {
      it(`axe, styled, ${theme}: every state, in context colors, right-to-left`, async function () {
        this.timeout(10000);
        let els: MinnowIcon[] = [];
        await warnings(async () => {
          els = await icons(
            `<p>Saved <minnow-icon name="check"></minnow-icon> and
           <minnow-icon name="info" label="Note" style="color: var(--minnow-color-info-icon)"></minnow-icon>
           <minnow-icon name="warning" label="Warning" style="color: var(--minnow-color-warning-icon)"></minnow-icon>
           <minnow-icon name="danger" label="Error" style="color: var(--minnow-color-danger-icon)"></minnow-icon>
           <minnow-icon name="success" label="Done" style="color: var(--minnow-color-success-icon)"></minnow-icon>
           <minnow-icon name="not-an-icon" label="Broken"></minnow-icon>
           <minnow-icon library="never-${theme}" name="x" label="Waiting"></minnow-icon>
           <minnow-icon label="Gear"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/></svg></minnow-icon>
           <a href="#a">Docs <minnow-icon name="external"></minnow-icon></a></p>
           <p dir="rtl" lang="ar">التالي <minnow-icon name="chevron-end" label="التالي"></minnow-icon></p>
           <button>Download <minnow-icon name="download"></minnow-icon></button>
           <minnow-button label="More actions"><minnow-icon name="more"></minnow-icon></minnow-button>
           <minnow-button><minnow-icon name="close" label="Close"></minnow-icon></minnow-button>`,
            'background: var(--minnow-color-surface); color: var(--minnow-color-text); padding: 16px',
          );
        });
        const wrapper = els[0].closest('div')!;
        wrapper.setAttribute('data-minnow-theme', theme);
        wrapper.append(fillerButtonStyle());
        await Promise.all(els.map((el) => el.updateComplete));
        await expect(wrapper).to.be.accessible();
      });
    }

    it('nothing moves: no transitions or animations', async () => {
      const [el] = await icons(`<minnow-icon name="check"></minnow-icon>`);
      const styles = [el, base(el), svgPart(el)!].map((n) => getComputedStyle(n));
      await expect(styles.map((c) => `${c.transitionDuration}/${c.animationName}`).join()).to.equal(
        '0s/none,0s/none,0s/none',
      );
    });
  });

  describe('axe (Stage 4)', () => {
    it('passes: decorative with text, named alone in a button, in a paragraph, slotted', async () => {
      const wrap = await fixture<HTMLElement>(
        html`<div>
          <button><minnow-icon name="check"></minnow-icon> Save</button>
          <button><minnow-icon name="close" label="Close"></minnow-icon></button>
          <p>Status <minnow-icon name="warning" label="Warning"></minnow-icon> done</p>
          <button>
            <minnow-icon label="Settings"
              ><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg
            ></minnow-icon>
          </button>
          <minnow-button
            ><minnow-icon name="close" label="Close dialog"></minnow-icon
          ></minnow-button>
        </div>`,
      );
      await expect(wrap).to.be.accessible();
    });

    it('axe reads the host role and name from internals (decision B, amended)', async () => {
      const wrap = await fixture<HTMLElement>(
        html`<div>
          <button><minnow-icon name="close" label="Close"></minnow-icon></button>
        </div>`,
      );
      await expect(wrap).to.be.accessible();
      const axe = (window as unknown as { axe: AxeLike }).axe;
      axe.setup(document);
      try {
        const role = axe.commons.aria.getRole(wrap.querySelector('minnow-icon')!);
        const name = axe.commons.text.accessibleTextVirtual(
          axe.utils.getNodeFromTree(wrap.querySelector('button')!),
        );
        await expect(`${role} ${name}`).to.equal('img Close');
      } finally {
        axe.teardown();
      }
    });
  });
});

/** The parts of axe-core's API these tests use (loaded by `to.be.accessible()`). */
interface AxeLike {
  setup(root: Document): void;
  teardown(): void;
  utils: { getNodeFromTree(node: Element): unknown };
  commons: {
    aria: { getRole(node: Element): string | null };
    text: { accessibleTextVirtual(vnode: unknown): string };
  };
}
