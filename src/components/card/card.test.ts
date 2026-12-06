import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowCard } from './card.js';

// Plain buttons the tests use as filler content. WebKit on Linux draws a native button in a
// dark color scheme as white on #c0c0c0 (1.81:1), which fails axe in the dark-theme tests;
// macOS WebKit, Chromium, and Firefox don't (CLAUDE.md section 5, "All (testing, Linux)").
const FILLER_BUTTONS = `button {
  color: var(--minnow-color-text, CanvasText);
  background: var(--minnow-color-surface, Canvas);
  border: 1px solid currentColor;
}`;

/** The host's ElementInternals, where the optional article role lives (private in the class). */
function internalsOf(el: MinnowCard): ElementInternals {
  return (el as unknown as { internals: ElementInternals }).internals;
}

const part = (el: MinnowCard, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

/** Waits for the content observer, the heading check, and any render they request. */
async function settle(el: MinnowCard): Promise<void> {
  await new Promise((r) => setTimeout(r));
  await new Promise((r) => setTimeout(r));
  await el.updateComplete;
}

/** A short label for the focused element, looking inside shadow roots. */
function focused(): string {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body) return 'body';
  return el.id || el.textContent?.trim() || el.localName;
}

/** Tab (or Shift+Tab) from `start` until focus leaves the wrapper's content; returns the stops. */
async function tabStops(wrapper: HTMLElement, start: HTMLElement, back = false): Promise<string[]> {
  start.focus();
  const stops: string[] = [];
  for (let i = 0; i < 10; i++) {
    await sendKeys({ press: back ? 'Shift+Tab' : 'Tab' });
    const now = focused();
    stops.push(now);
    if (['start', 'end', 'body'].includes(now) || !wrapper.contains(document.activeElement)) break;
  }
  return stops;
}

const isWebKit =
  navigator.userAgent.includes('AppleWebKit') && !navigator.userAgent.includes('Chrome');

const PIXEL = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";

describe('minnow-card', () => {
  describe('scaffold', () => {
    it('registers, renders its base part, and has the documented defaults', async () => {
      const el = await fixture<MinnowCard>(html`<minnow-card></minnow-card>`);
      await expect(customElements.get('minnow-card')).to.equal(MinnowCard);
      await expect(part(el, 'base')).to.not.equal(null);
      await expect(el.article).to.equal(false);
    });

    it('reads the article attribute and reflects the property', async () => {
      const el = await fixture<MinnowCard>(html`<minnow-card article></minnow-card>`);
      await expect(el.article).to.equal(true);
      el.article = false;
      await el.updateComplete;
      await expect(el.hasAttribute('article')).to.equal(false);
    });
  });

  describe('semantics', () => {
    it('Structure: heading, media, body, and actions slots, in that reading order', async () => {
      const el = await fixture<MinnowCard>(html`<minnow-card></minnow-card>`);
      const order = [...part(el, 'base')!.children].map((c) => c.getAttribute('part'));
      await expect(order).to.deep.equal(['heading', 'media', 'body', 'actions']);
      await expect(
        order.map((p) => part(el, p!)!.querySelector('slot')?.getAttribute('name') ?? '(default)'),
      ).to.deep.equal(['heading', 'media', '(default)', 'actions']);
    });

    it('Plain container: renders no heading, link, or control of its own', async () => {
      const el = await fixture<MinnowCard>(html`<minnow-card></minnow-card>`);
      await expect(
        el.shadowRoot!.querySelector('h1, h2, h3, h4, h5, h6, a, button, [tabindex], [role]'),
      ).to.equal(null);
    });

    it('Host role: none by default; article, named by its first heading, when article is set', async () => {
      const el = await fixture<MinnowCard>(html`
        <minnow-card>
          <h3 slot="heading"><a href="#guide">Theming guide</a></h3>
          <p>Body text.</p>
          <h4>Not the first heading</h4>
        </minnow-card>
      `);
      await settle(el);
      await expect([internalsOf(el).role, internalsOf(el).ariaLabelledByElements]).to.deep.equal([
        null,
        null,
      ]);
      el.article = true;
      await settle(el);
      await expect(internalsOf(el).role).to.equal('article');
      await expect(internalsOf(el).ariaLabelledByElements).to.deep.equal([el.querySelector('h3')]);
      el.article = false;
      await settle(el);
      await expect([internalsOf(el).role, internalsOf(el).ariaLabelledByElements]).to.deep.equal([
        null,
        null,
      ]);
    });

    it('Host name: follows the heading when the content changes', async () => {
      const el = await fixture<MinnowCard>(html`
        <minnow-card article><h3 slot="heading">First</h3></minnow-card>
      `);
      await settle(el);
      const replacement = document.createElement('h2');
      replacement.slot = 'heading';
      replacement.textContent = 'Second';
      el.querySelector('h3')!.replaceWith(replacement);
      await settle(el);
      await expect(internalsOf(el).ariaLabelledByElements).to.deep.equal([replacement]);
      replacement.remove();
      await settle(el);
      await expect(internalsOf(el).ariaLabelledByElements).to.equal(null);
    });

    it('Heading: an element with role="heading" counts, and so does a heading in the body', async () => {
      const roleHeading = await fixture<MinnowCard>(html`
        <minnow-card article>
          <div slot="heading" role="heading" aria-level="3">Role heading</div>
        </minnow-card>
      `);
      await settle(roleHeading);
      await expect(internalsOf(roleHeading).ariaLabelledByElements).to.deep.equal([
        roleHeading.querySelector('[role="heading"]'),
      ]);
      const inBody = await fixture<MinnowCard>(html`
        <minnow-card article
          ><div>
            <h3>Heading in the body</h3>
            <p>Text.</p>
          </div></minnow-card
        >
      `);
      await settle(inBody);
      await expect(internalsOf(inBody).ariaLabelledByElements).to.deep.equal([
        inBody.querySelector('h3'),
      ]);
    });

    it('Host name: keeps following the heading after the card is moved in the page', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <section id="a">
            <minnow-card article><h3 slot="heading">First</h3></minnow-card>
          </section>
          <section id="b"></section>
        </div>
      `);
      const el = wrapper.querySelector<MinnowCard>('minnow-card')!;
      await settle(el);
      wrapper.querySelector('#b')!.append(el); // disconnect, then connect again
      await settle(el);
      const next = document.createElement('h2');
      next.slot = 'heading';
      next.textContent = 'Second';
      el.querySelector('h3')!.replaceWith(next);
      await settle(el);
      await expect([internalsOf(el).role, internalsOf(el).ariaLabelledByElements]).to.deep.equal([
        'article',
        [next],
      ]);
    });

    it("Link: only the author's link; the card never wraps its content in a link or button", async () => {
      const el = await fixture<MinnowCard>(html`
        <minnow-card>
          <h3 slot="heading"><a href="#guide">Theming guide</a></h3>
          <p>Body text.</p>
          <button slot="actions" type="button">Save</button>
        </minnow-card>
      `);
      await settle(el);
      const link = el.querySelector('a')!;
      // The link's text is the heading only, not the whole card.
      await expect(link.textContent).to.equal('Theming guide');
      await expect(el.closest('a, button')).to.equal(null);
      await expect(el.shadowRoot!.querySelector('a, button')).to.equal(null);
    });

    it('Media: slotted images, pictures, and video are shown and add no Tab stop', async () => {
      const el = await fixture<MinnowCard>(html`
        <minnow-card>
          <h3 slot="heading">Media</h3>
          <picture slot="media"><img alt="" width="4" height="3" src=${PIXEL} /></picture>
        </minnow-card>
      `);
      await settle(el);
      await expect(getComputedStyle(part(el, 'media')!).display).to.not.equal('none');
      await expect(el.querySelector('picture')!.matches(':focus-visible, [tabindex]')).to.equal(
        false,
      );
    });

    it('Events: none of its own; native events from the content pass through the host', async () => {
      const el = await fixture<MinnowCard>(html`
        <minnow-card>
          <h3 slot="heading"><a href="#guide">Theming guide</a></h3>
          <button slot="actions" type="button">Save</button>
        </minnow-card>
      `);
      const seen: string[] = [];
      for (const type of ['click', 'focusin', 'keydown']) {
        el.addEventListener(type, (e) => seen.push(`${type}:${(e.target as Element).localName}`));
      }
      el.querySelector('a')!.addEventListener('click', (e) => e.preventDefault());
      el.querySelector('a')!.click();
      el.querySelector('button')!.focus();
      await sendKeys({ press: 'Shift' });
      await expect(seen.slice(0, 3)).to.deep.equal(['click:a', 'focusin:button', 'keydown:button']);
    });

    it('Host semantics: no role or aria-* attributes on the host (CLAUDE.md 3.3)', async () => {
      const el = await fixture<MinnowCard>(html`
        <minnow-card article><h3 slot="heading">Theming</h3></minnow-card>
      `);
      await settle(el);
      await expect(
        el.getAttributeNames().filter((a) => a === 'role' || a.startsWith('aria-')),
      ).to.deep.equal([]);
    });

    // The warning is once per page, so no earlier test may render a non-empty card without a
    // heading.
    it('warns once per page when a card with content has no heading', async () => {
      const calls: unknown[][] = [];
      const original = console.warn;
      console.warn = (...args: unknown[]) => calls.push(args);
      try {
        const wrapper = await fixture<HTMLDivElement>(html`
          <div>
            <minnow-card><h2 slot="heading">Has a heading</h2></minnow-card>
            <minnow-card></minnow-card>
            <minnow-card><p>No heading</p></minnow-card>
            <minnow-card><p>No heading either</p></minnow-card>
          </div>
        `);
        for (const c of wrapper.querySelectorAll('minnow-card')) await settle(c);
        // The check runs a task after the content settles; WebKit can run it after the settles
        // above. Wait for it, then a little longer, so a second warning would also be caught.
        for (let i = 0; i < 40 && !calls.length; i++) await new Promise((r) => setTimeout(r, 25));
        await new Promise((r) => setTimeout(r, 100));
      } finally {
        console.warn = original;
      }
      await expect(calls.length).to.equal(1);
      await expect(String(calls[0][0]).includes('no heading')).to.equal(true);
    });
  });

  describe('keyboard and focus', () => {
    // Everything focusable is the author's light-DOM content. Each test compares the card with the
    // same markup written without Card, in the same engine (Safari's defaults skip links).
    const cardMarkup = () => html`
      <div>
        <input id="start" aria-label="start" />
        <minnow-card>
          <img slot="media" alt="" width="4" height="3" src=${PIXEL} />
          <button slot="actions" type="button">Save</button>
          <p>Body with a <a href="#body">body link</a>.</p>
          <h2 slot="heading"><a href="#guide">Theming guide</a></h2>
        </minnow-card>
        <input id="end" aria-label="end" />
      </div>
    `;
    const nativeMarkup = () => html`
      <div>
        <input id="start" aria-label="start" />
        <div>
          <h2><a href="#guide">Theming guide</a></h2>
          <img alt="" width="4" height="3" src=${PIXEL} />
          <p>Body with a <a href="#body">body link</a>.</p>
          <button type="button">Save</button>
        </div>
        <input id="end" aria-label="end" />
      </div>
    `;

    it('Tab / Shift+Tab: heading link, body links, then actions, in slot order, like native markup', async () => {
      const card = await fixture<HTMLDivElement>(cardMarkup());
      const forward = await tabStops(card, card.querySelector('#start')!);
      const backward = await tabStops(card, card.querySelector('#end')!, true);
      const native = await fixture<HTMLDivElement>(nativeMarkup());
      await expect(forward).to.deep.equal(await tabStops(native, native.querySelector('#start')!));
      await expect(backward).to.deep.equal(
        await tabStops(native, native.querySelector('#end')!, true),
      );
      if (!isWebKit) {
        await expect(forward).to.deep.equal(['Theming guide', 'body link', 'Save', 'end']);
      }
    });

    it('Enter on the heading link follows it (its click fires)', async () => {
      const wrapper = await fixture<HTMLDivElement>(cardMarkup());
      const link = wrapper.querySelector<HTMLAnchorElement>('h2 a')!;
      let clicks = 0;
      link.addEventListener('click', (e) => {
        e.preventDefault(); // keep the test page
        clicks++;
      });
      link.focus();
      await sendKeys({ press: 'Enter' });
      await expect(clicks).to.equal(1);
    });

    it('Enter and Space on an action activate only that action, not the heading link', async () => {
      const wrapper = await fixture<HTMLDivElement>(cardMarkup());
      const link = wrapper.querySelector<HTMLAnchorElement>('h2 a')!;
      const action = wrapper.querySelector<HTMLButtonElement>('button')!;
      let linkClicks = 0;
      let actionClicks = 0;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        linkClicks++;
      });
      action.addEventListener('click', () => actionClicks++);
      action.focus();
      await sendKeys({ press: 'Enter' });
      await sendKeys({ press: 'Space' });
      await expect([actionClicks, linkClicks]).to.deep.equal([2, 0]);
    });

    it('The host is never focusable', async () => {
      const wrapper = await fixture<HTMLDivElement>(cardMarkup());
      const card = wrapper.querySelector<MinnowCard>('minnow-card')!;
      card.focus();
      await expect(document.activeElement === card).to.equal(false);
      await expect([card.hasAttribute('tabindex'), card.shadowRoot!.delegatesFocus]).to.deep.equal([
        false,
        false,
      ]);
    });

    it('A card without links or controls adds no Tab stop', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="start" aria-label="start" />
          <minnow-card
            ><h2 slot="heading">Plain</h2>
            <p>Text only.</p></minnow-card
          >
          <input id="end" aria-label="end" />
        </div>
      `);
      await expect(await tabStops(wrapper, wrapper.querySelector('#start')!)).to.deep.equal([
        'end',
      ]);
    });
  });

  describe('styling', () => {
    // Components read semantic tokens as fallbacks, so the test page needs the token sheet.
    before(async () => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/tokens/tokens.css';
      const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
      document.head.append(link);
      await loaded;
    });

    afterEach(async () => {
      await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
        () => undefined,
      );
    });

    const full = () => html`
      <minnow-card style="inline-size: 320px">
        <h2 slot="heading"><a href="#guide">Theming guide</a></h2>
        <img slot="media" alt="" width="320" height="120" src=${PIXEL} />
        <p>Change colors, corners, and spacing.</p>
        <button slot="actions" type="button">Save</button>
        <button slot="actions" type="button">Share</button>
      </minnow-card>
    `;

    /** Resolves a CSS color keyword (e.g. a system color) to its computed value. */
    function resolveColor(value: string): string {
      const probe = document.createElement('span');
      probe.style.color = value;
      document.body.append(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();
      return computed;
    }

    const rect = (el: Element) => el.getBoundingClientRect();

    it('reads its tokens with semantic fallbacks', async () => {
      const el = await fixture<MinnowCard>(full());
      await settle(el);
      const b = getComputedStyle(part(el, 'base')!);
      await expect([
        b.backgroundColor,
        b.color,
        b.borderTopColor,
        b.borderTopWidth,
        b.borderTopLeftRadius,
        b.paddingTop,
        b.rowGap,
        b.boxShadow,
      ]).to.deep.equal([
        'rgb(255, 255, 255)',
        'rgb(24, 32, 28)',
        'rgb(218, 221, 222)',
        '1px',
        '14px',
        '24px',
        '12px',
        'none',
      ]);
      await expect(getComputedStyle(el).position).to.equal('relative');
    });

    it('component tokens override the defaults', async () => {
      const el = await fixture<MinnowCard>(full());
      el.style.setProperty('--minnow-card-bg', 'rgb(1, 2, 3)');
      el.style.setProperty('--minnow-card-radius', '0px');
      el.style.setProperty('--minnow-card-shadow', '0 1px 2px rgb(0 0 0)');
      const b = getComputedStyle(part(el, 'base')!);
      await expect([
        b.backgroundColor,
        b.borderTopLeftRadius,
        b.boxShadow === 'none',
      ]).to.deep.equal(['rgb(1, 2, 3)', '0px', false]);
    });

    it('hides empty sections, including a default slot with only white space', async () => {
      const el = await fixture<MinnowCard>(html`
        <minnow-card>
          <h2 slot="heading">Only a heading</h2>
        </minnow-card>
      `);
      await settle(el);
      await expect(
        ['heading', 'media', 'body', 'actions'].map((p) => getComputedStyle(part(el, p)!).display),
      ).to.deep.equal(['block', 'none', 'none', 'none']);
    });

    it('shows media first and edge to edge, while the heading stays first in the DOM', async () => {
      const el = await fixture<MinnowCard>(full());
      await settle(el);
      const [base, media, heading] = ['base', 'media', 'heading'].map((p) => rect(part(el, p)!));
      await expect(media.top < heading.top).to.equal(true);
      // Inside the 1px border on the top, start, and end edges.
      await expect([
        Math.round(media.top - base.top),
        Math.round(media.left - base.left),
        Math.round(base.right - media.right),
      ]).to.deep.equal([1, 1, 1]);
      await expect(getComputedStyle(part(el, 'media')!).borderTopLeftRadius).to.equal('13px');
    });

    it('keeps actions at the bottom of a tall card, so cards in a row line up', async () => {
      const el = await fixture<MinnowCard>(html`
        <minnow-card style="block-size: 400px">
          <h2 slot="heading">Short</h2>
          <button slot="actions" type="button">Save</button>
        </minnow-card>
      `);
      await settle(el);
      const base = rect(part(el, 'base')!);
      const actions = rect(part(el, 'actions')!);
      await expect(Math.round(base.bottom - actions.bottom)).to.equal(25); // padding + border
    });

    it('RTL: media bleeds to both edges and actions start on the right', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl">${full()}</div>`);
      const el = wrapper.querySelector<MinnowCard>('minnow-card')!;
      await settle(el);
      const [save, share] = [...el.querySelectorAll('button')].map(rect);
      await expect(save.left > share.left).to.equal(true);
      const [base, media] = ['base', 'media'].map((p) => rect(part(el, p)!));
      await expect([
        Math.round(media.left - base.left),
        Math.round(base.right - media.right),
      ]).to.deep.equal([1, 1]);
    });

    it('reduced motion: no transitions or animations', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const el = await fixture<MinnowCard>(full());
      for (const name of ['base', 'heading', 'media', 'body', 'actions']) {
        const cs = getComputedStyle(part(el, name)!);
        await expect([cs.transitionDuration, cs.animationName]).to.deep.equal(['0s', 'none']);
      }
    });

    it('forced colors: the edge is CanvasText and the shadow is removed', async () => {
      const supported = await emulateMedia({ forcedColors: 'active' }).then(
        () => true,
        () => false,
      );
      if (!supported || !matchMedia('(forced-colors: active)').matches) return;
      const el = await fixture<MinnowCard>(full());
      el.style.setProperty('--minnow-card-shadow', '0 1px 2px rgb(0 0 0)');
      const b = getComputedStyle(part(el, 'base')!);
      await expect([b.borderTopColor, b.boxShadow]).to.deep.equal([
        resolveColor('CanvasText'),
        'none',
      ]);
    });

    describe('docs recipe: whole-card click area', () => {
      // The stretched-link recipe from the docs, as an author stylesheet (light DOM).
      const recipe = document.createElement('style');
      recipe.textContent = `
        .linked [slot='heading'] a::after { content: ''; position: absolute; inset: 0; }
        .linked > :not([slot='heading'], [slot='media']) { position: relative; z-index: 1; }
      `;
      before(() => document.head.append(recipe));
      after(() => recipe.remove());

      /** Clicks a point with a real mouse, then waits two frames (CLAUDE.md section 5). */
      async function clickAt(x: number, y: number): Promise<void> {
        await sendMouse({ type: 'click', position: [Math.round(x), Math.round(y)] });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }

      async function setup() {
        const el = await fixture<MinnowCard>(html`
          <minnow-card class="linked" style="inline-size: 320px">
            <h2 slot="heading"><a href="#guide">Theming guide</a></h2>
            <img slot="media" alt="" width="320" height="120" src=${PIXEL} />
            <p>Body text that can be selected.</p>
            <button slot="actions" type="button">Save</button>
          </minnow-card>
        `);
        await settle(el);
        const counts = { link: 0, action: 0 };
        el.querySelector('a')!.addEventListener('click', (e) => {
          e.preventDefault();
          counts.link++;
        });
        el.querySelector('button')!.addEventListener('click', () => counts.action++);
        return { el, counts };
      }

      it('a click on the media or empty space follows the heading link', async () => {
        const { el, counts } = await setup();
        const media = rect(part(el, 'media')!);
        await clickAt(media.left + media.width / 2, media.top + media.height / 2);
        const base = rect(part(el, 'base')!);
        await clickAt(base.right - 8, base.top + base.height / 2); // padding area
        await expect(counts).to.deep.equal({ link: 2, action: 0 });
      });

      it('a click on an action or on body text does not follow the link', async () => {
        const { el, counts } = await setup();
        const button = rect(el.querySelector('button')!);
        await clickAt(button.left + button.width / 2, button.top + button.height / 2);
        const body = rect(el.querySelector('p')!);
        await clickAt(body.left + 10, body.top + body.height / 2);
        await expect(counts).to.deep.equal({ link: 0, action: 1 });
      });
    });
  });

  describe('axe', () => {
    before(async () => {
      if (document.querySelector('link[href="/src/tokens/tokens.css"]')) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/tokens/tokens.css';
      const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
      document.head.append(link);
      await loaded;
    });

    const variants = () => html`
      <ul>
        <li><minnow-card></minnow-card></li>
        <li>
          <minnow-card><h2 slot="heading">Heading only</h2></minnow-card>
        </li>
        <li>
          <minnow-card class="linked">
            <h2 slot="heading"><a href="#guide">Linked, with the recipe</a></h2>
            <img slot="media" alt="" width="40" height="30" src=${PIXEL} />
            <p>Body with a <a href="#body">body link</a>.</p>
            <button slot="actions" type="button">Save for later</button>
          </minnow-card>
        </li>
        <li>
          <minnow-card article>
            <h2 slot="heading"><a href="#post">An article</a></h2>
            <p>Self-contained content.</p>
          </minnow-card>
        </li>
      </ul>
    `;

    for (const [label, attrs] of [
      ['light theme', {}],
      ['dark theme', { 'data-minnow-theme': 'dark' }],
      ['right-to-left', { dir: 'rtl' }],
    ] as const) {
      it(`passes axe in every variant: ${label}`, async () => {
        const wrapper = await fixture<HTMLDivElement>(html`<div>${variants()}</div>`);
        for (const [k, v] of Object.entries(attrs)) wrapper.setAttribute(k, v);
        const recipe = document.createElement('style');
        recipe.textContent = `
          .linked [slot='heading'] a::after { content: ''; position: absolute; inset: 0; }
          .linked > :not([slot='heading'], [slot='media']) { position: relative; z-index: 1; }
          ${FILLER_BUTTONS}
        `;
        wrapper.prepend(recipe);
        for (const c of wrapper.querySelectorAll('minnow-card')) await settle(c);
        await expect(wrapper).to.be.accessible();
      });
    }

    it('passes axe: linked, unlinked, with media and actions, and as an article', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <ul>
            <li>
              <minnow-card>
                <h2 slot="heading"><a href="#guide">Theming guide</a></h2>
                <p>Change colors, corners, and spacing for every component at once.</p>
                <img slot="media" alt="" width="40" height="30" src=${PIXEL} />
                <button slot="actions" type="button">Save for later</button>
              </minnow-card>
            </li>
            <li>
              <minnow-card>
                <h2 slot="heading">No link</h2>
                <p>A card without a link.</p>
              </minnow-card>
            </li>
            <li>
              <minnow-card article>
                <h2 slot="heading"><a href="#post">A post</a></h2>
                <p>Self-contained content.</p>
              </minnow-card>
            </li>
          </ul>
        </div>
      `);
      for (const c of wrapper.querySelectorAll('minnow-card')) await settle(c);
      await expect(wrapper).to.be.accessible();
    });
  });
});

/**
 * Runs `check` in the first animation frame after the caller inserted an element, which is
 * before the first paint: slot content read from `slotchange` must be right by then (the
 * slotchange audit, 2026-11-29; the dialog base's same-task bug).
 */
function beforeFirstPaint<T>(check: () => T): Promise<T> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve(check())));
}

describe('minnow-card inserted and painted (slotchange audit)', () => {
  it('shows every filled region in the first paint', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-card><h3 slot="heading">Title</h3><img slot="media" alt="" />
      <p>Body.</p><button slot="actions">Act</button></minnow-card>`;
    const el = wrapper.querySelector('minnow-card')!;
    const hidden = await beforeFirstPaint(() =>
      ['heading', 'media', 'body', 'actions'].map((p) =>
        String(el.shadowRoot!.querySelector<HTMLElement>(`[part="${p}"]`)!.hidden),
      ),
    );
    await expect(hidden.join()).to.equal('false,false,false,false');
  });
});
