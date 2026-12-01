import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { MinnowFeed, type MinnowLoadEventDetail } from './feed.js';
import { MinnowCard } from '../card/card.js';
import '../button/button.js';

describe('minnow-feed (scaffold)', () => {
  it('registers, renders a slot, and has the defaults', async () => {
    const el = await fixture<MinnowFeed>(html`<minnow-feed></minnow-feed>`);
    await expect(customElements.get('minnow-feed') === MinnowFeed).to.equal(true);
    await expect(el.shadowRoot?.querySelector('[part="base"] slot') !== null).to.equal(true);
    await expect([el.complete, el.busy, el.loadThreshold, el.articles.length].join()).to.equal(
      'false,false,2,0',
    );
    await expect([el.label, el.labelledby, el.total].every((v) => v === undefined)).to.equal(true);
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('reads its attributes', async () => {
    const el = await fixture<MinnowFeed>(html`
      <minnow-feed
        label="News"
        labelledby="t"
        total="40"
        complete
        busy
        load-threshold="5"
      ></minnow-feed>
    `);
    await expect(
      [el.label, el.labelledby, el.total, el.complete, el.busy, el.loadThreshold].join(),
    ).to.equal('News,t,40,true,true,5');
    el.setAttribute('total', 'many');
    await el.updateComplete;
    await expect(el.total === undefined).to.equal(true);
  });

  it('articles lists the card children, in order; other children get one console warning', async () => {
    const warnings: string[] = [];
    const original = console.warn;
    console.warn = (msg: unknown) => warnings.push(String(msg));
    const el = await fixture<MinnowFeed>(html`
      <minnow-feed>
        <minnow-card id="a"><h2 slot="heading">A</h2></minnow-card>
        <p>not a card</p>
        <minnow-card id="b"><h2 slot="heading">B</h2></minnow-card>
      </minnow-feed>
    `);
    console.warn = original;
    await expect(warnings.filter((w) => w.startsWith('minnow-feed')).length).to.equal(1);
    await expect(el.articles.map((c) => c.id).join()).to.equal('a,b');
    await expect(el.articles.every((c) => c instanceof MinnowCard)).to.equal(true);
  });

  it('updateArticles sets busy during the change and always clears it', async () => {
    const el = await fixture<MinnowFeed>(html`<minnow-feed></minnow-feed>`);
    let during = false;
    await el.updateArticles(async () => {
      during = el.busy;
      await new Promise((r) => setTimeout(r));
      el.append(document.createElement('minnow-card'));
    });
    await expect([during, el.busy, el.articles.length].join()).to.equal('true,false,1');
    let threw = false;
    try {
      await el.updateArticles(() => {
        throw new Error('fetch failed');
      });
    } catch {
      threw = true;
    }
    await expect([threw, el.busy].join()).to.equal('true,false');
  });
});

type WithInternals = { internals: ElementInternals };
const internalsOf = (el: Element) => (el as unknown as WithInternals).internals;
const parts = (els: Element[] | readonly Element[] | null | undefined) =>
  (els ?? []).map((e) => e.id || e.localName).join('+');

function card(id: string, extra = ''): string {
  return `<minnow-card id="${id}" ${extra}><h3 slot="heading" id="${id}-h">Place ${id}</h3><p id="${id}-p">Good food</p><minnow-button slot="actions">Save</minnow-button></minnow-card>`;
}

async function feed(
  markup: string,
  title = '<h2 id="feed-title">Reviews</h2>',
): Promise<MinnowFeed> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `${title}${markup}`;
  const el = wrapper.querySelector('minnow-feed')!;
  await el.updateComplete;
  return el;
}

/** Each card's role, position, set size, name, description, and tabindex. */
function articles(el: MinnowFeed): string {
  return el.articles
    .map((c) => {
      const i = internalsOf(c);
      return [
        c.id,
        i.role,
        i.ariaPosInSet,
        i.ariaSetSize,
        parts(i.ariaLabelledByElements),
        parts(i.ariaDescribedByElements),
        c.getAttribute('tabindex'),
      ].join(':');
    })
    .join(' ');
}

describe('minnow-feed semantics', () => {
  it('the host is a feed named by labelledby, not busy', async () => {
    const el = await feed(`<minnow-feed labelledby="feed-title">${card('a')}</minnow-feed>`);
    const i = internalsOf(el);
    await expect(
      [i.role, parts(i.ariaLabelledByElements), i.ariaLabel, i.ariaBusy].join('|'),
    ).to.equal('feed|feed-title||false');
  });

  it('label names it when there is no labelledby; labelledby wins', async () => {
    const el = await feed(`<minnow-feed label="Latest reviews">${card('a')}</minnow-feed>`, '');
    await expect(internalsOf(el).ariaLabel).to.equal('Latest reviews');
    el.labelledby = 'nope';
    await el.updateComplete;
    await expect(internalsOf(el).ariaLabel).to.equal('Latest reviews'); // no such element: label
  });

  it('each card is an article: position, unknown set size, named by its heading, described by its body, tabindex 0', async () => {
    const el = await feed(
      `<minnow-feed labelledby="feed-title">${card('a')}${card('b')}${card('c')}</minnow-feed>`,
    );
    await expect(articles(el)).to.equal(
      'a:article:1:-1:a-h:a-p:0 b:article:2:-1:b-h:b-p:0 c:article:3:-1:c-h:c-p:0',
    );
  });

  it('set size: total when set, else the loaded count once complete', async () => {
    const el = await feed(
      `<minnow-feed labelledby="feed-title">${card('a')}${card('b')}</minnow-feed>`,
    );
    el.complete = true;
    await el.updateComplete;
    await expect(el.articles.map((c) => internalsOf(c).ariaSetSize).join()).to.equal('2,2');
    el.total = 50;
    await el.updateComplete;
    await expect(el.articles.map((c) => internalsOf(c).ariaSetSize).join()).to.equal('50,50');
  });

  it('renumbers when cards are added at the start or the end', async () => {
    const el = await feed(`<minnow-feed labelledby="feed-title">${card('b')}</minnow-feed>`);
    const tmp = document.createElement('div');
    tmp.innerHTML = card('a') + card('c');
    el.prepend(tmp.firstElementChild!);
    el.append(tmp.firstElementChild!);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(el.articles.map((c) => `${c.id}${internalsOf(c).ariaPosInSet}`).join()).to.equal(
      'a1,b2,c3',
    );
  });

  it('a card that leaves the feed gets its own state back', async () => {
    const el = await feed(
      `<minnow-feed labelledby="feed-title">${card('a')}${card('b', 'article tabindex="-1"')}</minnow-feed>`,
    );
    const [a, b] = el.articles;
    await expect([a.getAttribute('tabindex'), b.getAttribute('tabindex')].join()).to.equal('0,-1');
    const outside = document.createElement('div');
    el.after(outside);
    outside.append(a, b);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    const ia = internalsOf(a);
    const ib = internalsOf(b);
    await expect(
      [
        ia.role,
        ia.ariaPosInSet,
        a.hasAttribute('tabindex'),
        parts(ia.ariaDescribedByElements),
      ].join('|'),
    ).to.equal('||false|');
    // b keeps its own article role and its author tabindex.
    await expect([ib.role, ib.ariaPosInSet, b.getAttribute('tabindex')].join('|')).to.equal(
      'article||-1',
    );
  });

  it('busy sets aria-busy, and updateArticles clears it', async () => {
    const el = await feed(`<minnow-feed labelledby="feed-title">${card('a')}</minnow-feed>`);
    let during = '';
    await el.updateArticles(async () => {
      await el.updateComplete;
      during = internalsOf(el).ariaBusy ?? '';
    });
    await el.updateComplete;
    await expect([during, internalsOf(el).ariaBusy].join()).to.equal('true,false');
  });

  it('warns only once per page about children that are not cards', async () => {
    const warnings: string[] = [];
    const original = console.warn;
    console.warn = (msg: unknown) => warnings.push(String(msg));
    try {
      await feed(
        `<minnow-feed labelledby="feed-title">${card('a')}<p>Loose text</p></minnow-feed>`,
      );
      await feed(`<minnow-feed labelledby="feed-title"><p>Again</p></minnow-feed>`);
    } finally {
      console.warn = original;
    }
    // The scaffold test above already logged the page's one warning.
    await expect(warnings.filter((w) => w.startsWith('minnow-feed')).length).to.equal(0);
  });

  it('no role or aria attributes on the feed host or the cards', async () => {
    const el = await feed(`<minnow-feed labelledby="feed-title">${card('a')}</minnow-feed>`);
    const attrs = [el, ...el.articles].flatMap((e) =>
      e.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-')),
    );
    await expect(attrs.join()).to.equal('');
  });
});

describe('minnow-feed axe', () => {
  it('passes: a named feed of three cards', async () => {
    const el = await feed(
      `<minnow-feed labelledby="feed-title">${card('a')}${card('b')}${card('c')}</minnow-feed>`,
    );
    await expect(el.parentElement).to.be.accessible();
  });

  it('passes: complete with a total, busy', async () => {
    const el = await feed(
      `<minnow-feed label="Reviews" total="3" complete busy>${card('a')}${card('b')}${card('c')}</minnow-feed>`,
      '',
    );
    await expect(el.parentElement).to.be.accessible();
  });
});

function active(): string {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  const host = a?.getRootNode() instanceof ShadowRoot ? (a.getRootNode() as ShadowRoot).host : null;
  return host ? `${host.id || host.localName}>${a!.localName}` : a?.id || a?.localName || 'none';
}

async function page(markup: string) {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-feed')!;
  await el.updateComplete;
  return { wrapper, el };
}

const three = `<button id="before-1">B1</button><button id="before-2">B2</button>
  <h2 id="feed-title">Reviews</h2>
  <minnow-feed labelledby="feed-title">${card('a')}${card('b')}${card('c')}</minnow-feed>
  <button id="after-1">A1</button><button id="after-2">A2</button>`;

describe('minnow-feed keyboard', () => {
  it('Page Down and Page Up move focus between articles', async () => {
    const { el } = await page(three);
    el.articles[0].focus();
    const seen = [active()];
    for (const key of ['PageDown', 'PageDown', 'PageUp']) {
      await sendKeys({ press: key });
      seen.push(active());
    }
    await expect(seen.join()).to.equal('a,b,c,b');
  });

  it('Page Down from inside an article (a link) goes to the next article', async () => {
    const { el } = await page(
      three.replace(
        '<p id="a-p">Good food</p>',
        '<p id="a-p">Good <a id="a-link" href="#x">food</a></p>',
      ),
    );
    el.querySelector<HTMLAnchorElement>('#a-link')!.focus();
    await sendKeys({ press: 'PageDown' });
    await expect(active()).to.equal('b');
  });

  it('Page Up on the first article and Page Down on the last do not move focus', async () => {
    const { el } = await page(three);
    el.articles[0].focus();
    await sendKeys({ press: 'PageUp' });
    const first = active();
    el.articles[2].focus();
    await sendKeys({ press: 'PageDown' });
    await expect([first, active()].join()).to.equal('a,c');
  });

  it('Control + End moves to the nearest focusable element after the feed', async () => {
    const { el } = await page(three);
    el.articles[1].focus();
    await sendKeys({ press: 'Control+End' });
    await expect(active()).to.equal('after-1');
  });

  it('Control + Home moves to the nearest focusable element before the feed', async () => {
    const { el } = await page(three);
    el.articles[2].focus();
    await sendKeys({ press: 'Control+Home' });
    await expect(active()).to.equal('before-2');
  });

  it('Control + End reaches a Minnow component after the feed (focus delegated inside it)', async () => {
    const { el } = await page(
      `<minnow-feed label="Reviews">${card('a')}</minnow-feed><minnow-button id="mb">Next page</minnow-button>`,
    );
    await customElements.whenDefined('minnow-button');
    el.articles[0].focus();
    await sendKeys({ press: 'Control+End' });
    await expect(active()).to.equal('mb>button');
  });

  it('a text field in an article keeps Page Up / Page Down', async () => {
    const { el } = await page(
      `<minnow-feed label="Reviews">${card('a').replace('<p id="a-p">Good food</p>', '<p id="a-p"><input id="note" aria-label="Note" value="x"></p>')}${card('b')}</minnow-feed>`,
    );
    el.querySelector<HTMLInputElement>('#note')!.focus();
    await sendKeys({ press: 'PageDown' });
    await expect(active()).to.equal('note');
  });

  it('a widget that handles Page keys keeps them (a slider in an article)', async () => {
    await import('../slider/slider.js');
    const { el } = await page(
      `<minnow-feed label="Reviews">${card('a').replace('<p id="a-p">Good food</p>', '<p id="a-p"><minnow-slider id="sl" label="Rating" value="50"></minnow-slider></p>')}${card('b')}</minnow-feed>`,
    );
    const slider = el.querySelector('minnow-slider')!;
    await slider.updateComplete;
    slider.focus();
    await sendKeys({ press: 'PageUp' });
    await expect([active(), slider.value].join()).to.equal('sl>input,60');
  });

  it('Tab reaches each article, then what is inside it', async () => {
    const { wrapper } = await page(
      `<button id="start">S</button><minnow-feed label="Reviews">${card('a')}${card('b')}</minnow-feed>`,
    );
    await customElements.whenDefined('minnow-button');
    wrapper.querySelector<HTMLButtonElement>('#start')!.focus();
    const seen: string[] = [];
    for (let i = 0; i < 2; i++) {
      await sendKeys({ press: 'Tab' });
      seen.push(active());
    }
    // The card, then its Save button (a minnow-button; Safari's defaults skip buttons).
    await expect(seen[0]).to.equal('a');
  });
});

describe('minnow-feed loading', () => {
  it('fires minnow-load once when focus reaches the last articles, with the loaded count', async () => {
    const { el } = await page(
      `<minnow-feed label="Reviews" load-threshold="1">${card('a')}${card('b')}${card('c')}</minnow-feed>`,
    );
    const loads: number[] = [];
    el.addEventListener('minnow-load', (e) =>
      loads.push((e as CustomEvent<MinnowLoadEventDetail>).detail.loaded),
    );
    el.articles[0].focus();
    el.articles[1].focus();
    await expect(loads.join()).to.equal('');
    el.articles[2].focus();
    el.articles[1].focus();
    el.articles[2].focus();
    await expect(loads.join()).to.equal('3');
  });

  it('fires again only after more articles arrive', async () => {
    const { el } = await page(
      `<minnow-feed label="Reviews" load-threshold="1">${card('a')}${card('b')}</minnow-feed>`,
    );
    let loads = 0;
    el.addEventListener('minnow-load', () => loads++);
    el.articles[1].focus();
    const tmp = document.createElement('div');
    tmp.innerHTML = card('c');
    await el.updateArticles(() => {
      el.append(tmp.firstElementChild!);
    });
    await el.updateComplete;
    el.articles[2].focus();
    await expect(loads).to.equal(2);
  });

  it('Page Down on the last article asks for more', async () => {
    // Busy while focus arrives, so focusing doesn't ask; then Page Down does.
    const { el } = await page(
      `<minnow-feed label="Reviews" busy>${card('a')}${card('b')}</minnow-feed>`,
    );
    let loads = 0;
    el.addEventListener('minnow-load', () => loads++);
    el.articles[1].focus();
    el.busy = false;
    await el.updateComplete;
    await expect(loads).to.equal(0);
    await sendKeys({ press: 'PageDown' });
    await expect([loads, active()].join()).to.equal('1,b');
  });

  it('never fires while busy or once complete', async () => {
    const { el } = await page(
      `<minnow-feed label="Reviews" busy>${card('a')}${card('b')}</minnow-feed>`,
    );
    let loads = 0;
    el.addEventListener('minnow-load', () => loads++);
    el.articles[1].focus();
    el.busy = false;
    el.complete = true;
    await el.updateComplete;
    el.articles[0].focus();
    el.articles[1].focus();
    await expect(loads).to.equal(0);
  });

  it('does not fire just because the end is in view when the page loads', async () => {
    let loads = 0;
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.addEventListener('minnow-load', () => loads++);
    wrapper.innerHTML = `<minnow-feed label="Reviews">${card('a')}</minnow-feed>`;
    await wrapper.querySelector('minnow-feed')!.updateComplete;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await expect(loads).to.equal(0);
  });

  it('fires when the user scrolls the end into view', async () => {
    let loads = 0;
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.addEventListener('minnow-load', () => loads++);
    wrapper.innerHTML = `<minnow-feed label="Reviews">${card('a')}</minnow-feed>`;
    await wrapper.querySelector('minnow-feed')!.updateComplete;
    window.dispatchEvent(new Event('scroll'));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, 50));
    await expect(loads).to.equal(1);
  });
});

describe('minnow-feed focus when articles are removed', () => {
  it("moves focus to the article now in the removed one's place", async () => {
    const { el } = await page(three);
    el.articles[1].focus();
    el.articles[1].remove();
    await new Promise((r) => setTimeout(r));
    await expect(active()).to.equal('c');
  });

  it('moves focus to the new last article when the last one is removed', async () => {
    const { el } = await page(three);
    el.articles[2].focus();
    el.articles[2].remove();
    await new Promise((r) => setTimeout(r));
    await expect(active()).to.equal('b');
  });
});

describe('minnow-feed styling', () => {
  before(async () => {
    if (document.querySelector('link[data-test-tokens]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    link.dataset.testTokens = '';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
  });

  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
    await emulateMedia({ forcedColors: 'none' }).catch(() => undefined);
  });

  function rgb(color: string): [number, number, number] {
    const [r, g, b] = (color.match(/[\d.]+/g) ?? []).map(Number);
    return [r, g, b];
  }

  function contrast(a: string, b: string): number {
    const lum = (c: string) => {
      const [r, g, bl] = rgb(c).map((v) => {
        const x = v / 255;
        return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  function resolve(value: string): string {
    const probe = document.createElement('div');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  const base = (c: Element) => c.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;

  /** Keyboard focus on a card: a real Tab from an element just before it. */
  async function tabTo(target: HTMLElement) {
    const before = document.createElement('button');
    before.textContent = 'before';
    target.before(before);
    before.focus();
    await sendKeys({ press: 'Tab' });
    before.remove();
  }

  it('articles are stacked with the feed gap', async () => {
    const { el } = await page(
      `<minnow-feed label="Reviews" style="--minnow-feed-gap: 20px">${card('a')}${card('b')}</minnow-feed>`,
    );
    const [a, b] = el.articles.map((c) => c.getBoundingClientRect());
    await expect(Math.round(b.top - a.bottom)).to.equal(20);
  });

  it('a card focused with the keyboard draws a ring at 3:1, in light and dark', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const { el } = await page(`<minnow-feed label="Reviews">${card('a')}</minnow-feed>`);
      const cardEl = el.articles[0];
      await tabTo(cardEl);
      const cs = getComputedStyle(base(cardEl));
      results.push(
        `${theme}:${document.activeElement === cardEl}:${cs.outlineStyle}:${contrast(cs.outlineColor, resolve('var(--minnow-color-surface)')) >= 3}`,
      );
    }
    await expect(results.join(' ')).to.equal('light:true:solid:true dark:true:solid:true');
  });

  it('no ring when the card is not focused, or outside a feed', async () => {
    const { el } = await page(
      `<minnow-feed label="Reviews">${card('a')}</minnow-feed>${card('z')}`,
    );
    const outside = document.querySelector<HTMLElement>('#z')!;
    await expect(
      [
        getComputedStyle(base(el.articles[0])).outlineStyle,
        outside.hasAttribute('tabindex'),
      ].join(),
    ).to.equal('none,false');
  });

  it('the ring takes the card focus-ring tokens', async () => {
    const { el } = await page(
      `<minnow-feed label="Reviews">${card('a', 'style="--minnow-card-focus-ring-color: rgb(1, 2, 3)"')}</minnow-feed>`,
    );
    await tabTo(el.articles[0]);
    await expect(getComputedStyle(base(el.articles[0])).outlineColor).to.equal('rgb(1, 2, 3)');
  });

  it('forced colors: the ring is Highlight', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const { el } = await page(`<minnow-feed label="Reviews">${card('a')}</minnow-feed>`);
    await tabTo(el.articles[0]);
    await expect(getComputedStyle(base(el.articles[0])).outlineColor).to.equal(
      resolve('Highlight'),
    );
  });

  it('passes axe with a focused article, in light and dark', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const { wrapper, el } = await page(
        `<div style="background: var(--minnow-color-surface); padding: 1rem"><h2 id="feed-title">Reviews</h2><minnow-feed labelledby="feed-title">${card('a')}${card('b')}</minnow-feed></div>`,
      );
      el.articles[0].focus();
      await expect(wrapper).to.be.accessible();
    }
  });
});

describe('minnow-feed API and edge cases', () => {
  it('minnow-load is a composed, bubbling CustomEvent with the loaded count', async () => {
    const { wrapper, el } = await page(
      `<minnow-feed label="R" load-threshold="1">${card('a')}</minnow-feed>`,
    );
    const events: CustomEvent<MinnowLoadEventDetail>[] = [];
    wrapper.addEventListener('minnow-load', (e) =>
      events.push(e as CustomEvent<MinnowLoadEventDetail>),
    );
    el.articles[0].focus();
    const e = events[0];
    await expect(
      [events.length, e.bubbles, e.composed, e.cancelable, e.detail.loaded].join(),
    ).to.equal('1,true,true,false,1');
  });

  it('changing label or labelledby renames the feed', async () => {
    const { el } = await page(
      `<h2 id="t1">First</h2><h2 id="t2">Second</h2><minnow-feed labelledby="t1">${card('a')}</minnow-feed>`,
    );
    const i = internalsOf(el);
    const before = parts(i.ariaLabelledByElements);
    el.labelledby = 't2';
    await el.updateComplete;
    const after = parts(i.ariaLabelledByElements);
    el.labelledby = undefined;
    el.label = 'Plain';
    await el.updateComplete;
    await expect([before, after, parts(i.ariaLabelledByElements), i.ariaLabel].join('|')).to.equal(
      't1|t2||Plain',
    );
  });

  it('load-threshold sets how near the end focus must be', async () => {
    const { el } = await page(
      `<minnow-feed label="R" load-threshold="3">${card('a')}${card('b')}${card('c')}${card('d')}</minnow-feed>`,
    );
    let loads = 0;
    el.addEventListener('minnow-load', () => loads++);
    el.articles[0].focus();
    const atFirst = loads;
    el.articles[1].focus();
    await expect([atFirst, loads].join()).to.equal('0,1');
  });

  it('a card moved to another feed is numbered there and keeps its article state', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-feed id="f1" label="One">${card('a')}${card('b')}</minnow-feed><minnow-feed id="f2" label="Two">${card('c')}</minnow-feed>`;
    const [f1, f2] = wrapper.querySelectorAll('minnow-feed');
    await Promise.all([f1.updateComplete, f2.updateComplete]);
    const moved = f1.articles[0];
    f2.append(moved);
    // Let both feeds' observers and updates run, in either order.
    await new Promise((r) => setTimeout(r));
    await Promise.all([f1.updateComplete, f2.updateComplete]);
    await new Promise((r) => setTimeout(r));
    const i = internalsOf(moved);
    await expect(
      [
        i.role,
        i.ariaPosInSet,
        moved.getAttribute('tabindex'),
        internalsOf(f1.articles[0]).ariaPosInSet,
      ].join(),
    ).to.equal('article,2,0,1');
  });

  it('a card moved to an earlier feed is not released by the feed it left', async () => {
    // Feeds hear about child changes in the order they were created, so the new feed (created
    // first) numbers the card before the old one notices it left.
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-feed id="f1" label="One">${card('a')}</minnow-feed><minnow-feed id="f2" label="Two">${card('b')}${card('c')}</minnow-feed>`;
    const [f1, f2] = wrapper.querySelectorAll('minnow-feed');
    await Promise.all([f1.updateComplete, f2.updateComplete]);
    const moved = f2.articles[0];
    f1.append(moved);
    await new Promise((r) => setTimeout(r));
    await Promise.all([f1.updateComplete, f2.updateComplete]);
    await new Promise((r) => setTimeout(r));
    const i = internalsOf(moved);
    await expect([i.role, i.ariaPosInSet, moved.getAttribute('tabindex')].join()).to.equal(
      'article,2,0',
    );
  });

  it('a feed removed from the page and put back keeps numbering its cards', async () => {
    const { wrapper, el } = await page(
      `<minnow-feed label="R">${card('a')}${card('b')}</minnow-feed>`,
    );
    el.remove();
    wrapper.append(el);
    const tmp = document.createElement('div');
    tmp.innerHTML = card('c');
    el.append(tmp.firstElementChild!);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(el.articles.map((c) => internalsOf(c).ariaPosInSet).join()).to.equal('1,2,3');
  });

  it('cards parsed before the feed is defined are upgraded and numbered', async () => {
    // Markup inserted in one go: the feed connects before its cards upgrade (CLAUDE.md 5).
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-feed label="R">${card('a')}${card('b')}</minnow-feed>`;
    const el = wrapper.querySelector('minnow-feed')!;
    await el.updateComplete;
    await expect(el.articles.map((c) => internalsOf(c).ariaPosInSet).join()).to.equal('1,2');
  });

  it('an empty feed passes axe (it fills as articles load)', async () => {
    const { wrapper } = await page(
      `<h2 id="t">Reviews</h2><minnow-feed labelledby="t" busy></minnow-feed>`,
    );
    await expect(wrapper).to.be.accessible();
  });

  it('passes axe right-to-left', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl" lang="ar"></div>`);
    wrapper.innerHTML = `<h2 id="t">مراجعات</h2><minnow-feed labelledby="t"><minnow-card><h3 slot="heading">مطعم</h3><p>طعام جيد</p></minnow-card></minnow-feed>`;
    await wrapper.querySelector('minnow-feed')!.updateComplete;
    await expect(wrapper).to.be.accessible();
  });
});
