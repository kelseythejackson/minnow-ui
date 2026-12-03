import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { MinnowAccordion } from './accordion.js';
import { MinnowAccordionItem } from './accordion-item.js';
import { MinnowDisclosure } from '../disclosure/disclosure.js';
import { resetVariantWarnings } from '../../internal/variant.js';

type Item = MinnowAccordionItem;

const shadow = (el: Element, selector: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(selector);
const button = (item: Item) => shadow(item, '[part="button"]') as HTMLButtonElement;
const heading = (item: Item) => shadow(item, '[part="heading"]');
const content = (item: Item) => shadow(item, '[part="content"]')!;

/** Lets the accordion's MutationObserver run and any render it causes finish. */
async function settle(...els: Element[]): Promise<void> {
  await new Promise((r) => setTimeout(r));
  await Promise.all(els.map((el) => (el as MinnowAccordion | Item).updateComplete));
}

/** Records open-contract events from every item, in order, as "index:type". */
function recordEvents(el: MinnowAccordion): string[] {
  const log: string[] = [];
  const items = [...el.querySelectorAll('minnow-accordion-item')];
  for (const type of ['minnow-before-open', 'minnow-open', 'minnow-before-close', 'minnow-close']) {
    el.addEventListener(type, (e) => log.push(`${items.indexOf(e.target as Item)}:${type}`));
  }
  return log;
}

const threeItems = (attrs = '') => `
  <minnow-accordion ${attrs}>
    <minnow-accordion-item><span slot="summary">Shipping</span><p>Ships in 2–3 days.</p></minnow-accordion-item>
    <minnow-accordion-item><span slot="summary">Returns</span><p>Free returns. <a href="#r">Policy</a></p></minnow-accordion-item>
    <minnow-accordion-item><span slot="summary">Warranty</span><p>Two years.</p></minnow-accordion-item>
  </minnow-accordion>`;

async function accordion(attrs = ''): Promise<{ el: MinnowAccordion; items: Item[] }> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = threeItems(attrs);
  const el = wrapper.querySelector('minnow-accordion')!;
  const items = [...el.querySelectorAll('minnow-accordion-item')];
  await settle(el, ...items);
  return { el, items };
}

describe('minnow-accordion (scaffold)', () => {
  it('registers both elements and has the approved defaults', async () => {
    const el = await fixture<MinnowAccordion>(html`
      <minnow-accordion>
        <minnow-accordion-item>
          <span slot="summary">Shipping</span>
          <p>Ships in 2–3 days.</p>
        </minnow-accordion-item>
      </minnow-accordion>
    `);
    const item = el.querySelector('minnow-accordion-item')!;
    await item.updateComplete;

    await expect(customElements.get('minnow-accordion') === MinnowAccordion).to.equal(true);
    await expect(customElements.get('minnow-accordion-item') === MinnowAccordionItem).to.equal(
      true,
    );
    expect(el).to.be.instanceOf(MinnowAccordion);
    // Decision A: an item is a disclosure, with all of its API.
    expect(item).to.be.instanceOf(MinnowDisclosure);
    await expect(el.shadowRoot !== null && item.shadowRoot !== null).to.equal(true);

    await expect(el.headingLevel).to.equal(3);
    await expect(el.exclusive).to.equal(false);
    await expect(el.regions).to.equal(false);
    await expect(el.iconPlacement).to.equal('end');
    await expect(item.open).to.equal(false);

    // Semantics placement: nothing on the accordion host (CLAUDE.md 3.3).
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join(',')).to.equal('');
    await expect(el.hasAttribute('tabindex')).to.equal(false);
  });

  it('reads its attributes and reflects exclusive and regions', async () => {
    const el = await fixture<MinnowAccordion>(html`
      <minnow-accordion heading-level="2" exclusive regions></minnow-accordion>
    `);
    await expect(el.headingLevel).to.equal(2);
    await expect(el.exclusive && el.regions).to.equal(true);

    el.exclusive = false;
    el.regions = false;
    await el.updateComplete;
    await expect(el.hasAttribute('exclusive') || el.hasAttribute('regions')).to.equal(false);
  });

  it('adds heading-level and region to Disclosure, unset by default', async () => {
    const plain = await fixture<MinnowDisclosure>(
      html`<minnow-disclosure><span slot="summary">More</span></minnow-disclosure>`,
    );
    await expect(plain.headingLevel === undefined).to.equal(true);
    await expect(plain.region).to.equal(false);

    const set = await fixture<MinnowDisclosure>(
      html`<minnow-disclosure heading-level="4" region></minnow-disclosure>`,
    );
    await expect(set.headingLevel).to.equal(4);
    await expect(set.region).to.equal(true);
  });
});

describe('minnow-accordion semantics', () => {
  it("wraps each header button in a native h3, as the heading's only element", async () => {
    const { items } = await accordion();
    for (const item of items) {
      const h = heading(item)!;
      await expect(h.localName).to.equal('h3');
      await expect(h.children.length).to.equal(1);
      await expect(h.firstElementChild === button(item)).to.equal(true);
    }
  });

  it("keeps the button's state, name, and controls", async () => {
    const { items } = await accordion();
    const b = button(items[1]);
    await expect(b.id).to.equal('button');
    await expect(b.getAttribute('aria-expanded')).to.equal('false');
    await expect(b.getAttribute('aria-controls')).to.equal('content');
    await expect(content(items[1]).id).to.equal('content');
    // The summary is slotted inside the button, so it names the button.
    const slot = b.querySelector<HTMLSlotElement>('slot[name="summary"]')!;
    const named = slot
      .assignedNodes()
      .map((n) => n.textContent)
      .join('');
    await expect(named).to.equal('Returns');
  });

  it("applies heading-level to every item, follows changes, and lets an item's own win", async () => {
    const { el, items } = await accordion('heading-level="2"');
    await expect(items.map((i) => heading(i)!.localName).join()).to.equal('h2,h2,h2');

    items[2].setAttribute('heading-level', '4');
    el.headingLevel = 5;
    await settle(el, ...items);
    await expect(items.map((i) => heading(i)!.localName).join()).to.equal('h5,h5,h4');
  });

  it('gives items added later the heading level', async () => {
    const { el } = await accordion('heading-level="2"');
    const added = document.createElement('minnow-accordion-item');
    added.innerHTML = '<span slot="summary">Added</span><p>Late.</p>';
    el.append(added);
    await settle(el, added);
    await expect(heading(added)!.localName).to.equal('h2');
  });

  it('renders no heading on a plain disclosure unless heading-level is set, and ignores invalid levels', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <minnow-disclosure><span slot="summary">A</span></minnow-disclosure>
        <minnow-disclosure heading-level="4"><span slot="summary">B</span></minnow-disclosure>
        <minnow-disclosure heading-level="7"><span slot="summary">C</span></minnow-disclosure>
      </div>
    `);
    const [a, b, c] = wrapper.querySelectorAll('minnow-disclosure');
    await Promise.all([a, b, c].map((d) => d.updateComplete));
    await expect(shadow(a, '[part="heading"]') === null).to.equal(true);
    await expect(shadow(b, '[part="heading"]')!.localName).to.equal('h4');
    await expect(shadow(c, '[part="heading"]') === null).to.equal(true);
  });

  it('makes region panels native sections named by the button, only when asked', async () => {
    const { el, items } = await accordion();
    // No region: a plain div with no name.
    await expect(content(items[0]).localName).to.equal('div');
    await expect(content(items[0]).hasAttribute('aria-labelledby')).to.equal(false);

    items[1].setAttribute('region', ''); // the author's own
    el.regions = true;
    items[0].open = true;
    items[1].open = true;
    await settle(el, ...items);
    for (const item of [items[0], items[1]]) {
      // Open: a native section named by the button is a region landmark (no role attribute).
      await expect(content(item).localName).to.equal('section');
      await expect(content(item).hasAttribute('role')).to.equal(false);
      await expect(content(item).getAttribute('aria-labelledby')).to.equal('button');
    }
    // Closed: an unnamed div, so no empty landmark is exposed for content nobody can reach.
    await expect(content(items[2]).localName).to.equal('div');
    await expect(content(items[2]).hasAttribute('aria-labelledby')).to.equal(false);
    button(items[2]).click();
    await expect(content(items[2]).localName).to.equal('section');

    el.regions = false;
    await settle(el, ...items);
    await expect(items.map((i) => String(i.region)).join()).to.equal('false,true,false');
  });

  it('keeps the panel content, focus, and open state when region is turned on and off', async () => {
    const { el, items } = await accordion();
    items[1].open = true;
    await settle(el, ...items);
    const link = items[1].querySelector('a')!;
    el.regions = true;
    await settle(el, ...items);
    await expect(content(items[1]).localName).to.equal('section');
    await expect(content(items[1]).hidden).to.equal(false);
    // The slotted link is light DOM: swapping the container keeps it rendered and focusable.
    link.focus();
    await expect(document.activeElement === link).to.equal(true);
    el.regions = false;
    await settle(el, ...items);
    await expect(content(items[1]).localName).to.equal('div');
    await expect(link.getBoundingClientRect().height > 0).to.equal(true);
  });

  it('puts nothing on either host (CLAUDE.md 3.3)', async () => {
    const { el, items } = await accordion('exclusive regions');
    for (const host of [el, ...items]) {
      const attrs = host.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(attrs.join()).to.equal('');
      await expect(host.hasAttribute('tabindex')).to.equal(false);
    }
  });
});

describe('minnow-accordion exclusive mode', () => {
  it('lets several panels open when not exclusive', async () => {
    const { items } = await accordion();
    button(items[0]).click();
    button(items[2]).click();
    await expect(items.map((i) => String(i.open)).join()).to.equal('true,false,true');
  });

  it('closes the open item when the user opens another; it fires minnow-close only', async () => {
    const { el, items } = await accordion('exclusive');
    button(items[0]).click();
    const log = recordEvents(el);
    button(items[1]).click();

    await expect(items.map((i) => String(i.open)).join()).to.equal('false,true,false');
    await expect(log.join()).to.equal('1:minnow-before-open,1:minnow-open,0:minnow-close');
    await expect(button(items[0]).getAttribute('aria-expanded')).to.equal('false');
  });

  it("leaves the open item alone when the user's open is cancelled", async () => {
    const { el, items } = await accordion('exclusive');
    button(items[0]).click();
    items[1].addEventListener('minnow-before-open', (e) => e.preventDefault());
    const log = recordEvents(el);
    button(items[1]).click();
    await expect(items.map((i) => String(i.open)).join()).to.equal('true,false,false');
    await expect(log.join()).to.equal('1:minnow-before-open');
  });

  it('closing the open item leaves the accordion with none open', async () => {
    const { items } = await accordion('exclusive');
    button(items[0]).click();
    button(items[0]).click();
    await expect(items.map((i) => String(i.open)).join()).to.equal('false,false,false');
  });

  it('enforces exclusivity for code changes, silently; the newly opened one wins', async () => {
    const { el, items } = await accordion('exclusive');
    items[0].open = true;
    await settle(el, ...items);
    const log = recordEvents(el);
    items[2].open = true;
    await settle(el, ...items);
    await expect(items.map((i) => String(i.open)).join()).to.equal('false,false,true');
    await expect(log.join()).to.equal('');
  });

  it('keeps the first open item when markup, or turning exclusive on, finds several open', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <minnow-accordion exclusive>
        <minnow-accordion-item><span slot="summary">A</span></minnow-accordion-item>
        <minnow-accordion-item open><span slot="summary">B</span></minnow-accordion-item>
        <minnow-accordion-item open><span slot="summary">C</span></minnow-accordion-item>
      </minnow-accordion>`;
    const el = wrapper.querySelector('minnow-accordion')!;
    const items = [...el.querySelectorAll('minnow-accordion-item')];
    await settle(el, ...items);
    await expect(items.map((i) => String(i.open)).join()).to.equal('false,true,false');

    el.exclusive = false;
    items[2].open = true;
    await settle(el, ...items);
    el.exclusive = true;
    await settle(el, ...items);
    await expect(items.map((i) => String(i.open)).join()).to.equal('false,true,false');
  });

  it('coordinates only its own items in nested accordions', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <minnow-accordion exclusive id="outer">
        <minnow-accordion-item open id="o1"><span slot="summary">Outer 1</span>
          <minnow-accordion id="inner">
            <minnow-accordion-item id="i1"><span slot="summary">Inner 1</span></minnow-accordion-item>
            <minnow-accordion-item id="i2"><span slot="summary">Inner 2</span></minnow-accordion-item>
          </minnow-accordion>
        </minnow-accordion-item>
        <minnow-accordion-item id="o2"><span slot="summary">Outer 2</span></minnow-accordion-item>
      </minnow-accordion>`;
    const get = (id: string) => wrapper.querySelector<Item>(`#${id}`)!;
    const all = ['o1', 'o2', 'i1', 'i2'].map(get);
    await settle(...all, wrapper.querySelector('#outer')!, wrapper.querySelector('#inner')!);

    button(get('i1')).click();
    button(get('i2')).click();
    const state = () => ['o1', 'o2', 'i1', 'i2'].map((id) => String(get(id).open)).join();
    await expect(state()).to.equal('true,false,true,true');

    button(get('o2')).click();
    await expect(state()).to.equal('false,true,true,true');
  });

  it("moves focus to the closed item's button when code closes it with focus inside", async () => {
    const { el, items } = await accordion('exclusive');
    items[1].open = true;
    await settle(el, ...items);
    items[1].querySelector('a')!.focus();
    items[0].open = true; // code: exclusive closes item 1, which holds focus
    await settle(el, ...items);
    await expect(items[1].open).to.equal(false);
    await expect(items[1].shadowRoot!.activeElement === button(items[1])).to.equal(true);
  });
});

describe('minnow-accordion axe', () => {
  it('passes closed, open, exclusive, with regions, and nested', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <h2>Help</h2>
      ${threeItems('exclusive')}
      ${threeItems('regions heading-level="3"')}
      <minnow-accordion>
        <minnow-accordion-item open><span slot="summary">Outer</span>
          <minnow-accordion heading-level="4">
            <minnow-accordion-item open><span slot="summary">Inner</span><p>Nested.</p></minnow-accordion-item>
          </minnow-accordion>
        </minnow-accordion-item>
      </minnow-accordion>`;
    const items = [...wrapper.querySelectorAll('minnow-accordion-item')];
    await settle(...wrapper.querySelectorAll('minnow-accordion'), ...items);
    button(items[0]).click();
    button(items[4]).click();
    await expect(wrapper).to.be.accessible();
  });
});

/** A short label for the focused element, looking inside shadow roots: an item's summary text,
 * or the element's id or text. */
function focused(): string {
  let el = document.activeElement;
  let host: Element | null = null;
  while (el?.shadowRoot?.activeElement) {
    host = el;
    el = el.shadowRoot.activeElement;
  }
  if (!el || el === document.body) return 'body';
  if (host instanceof MinnowDisclosure && el.getAttribute('part') === 'button') {
    return host.querySelector('[slot="summary"]')?.textContent?.trim() ?? '?';
  }
  return el.id || el.textContent?.trim() || el.localName;
}

/** Tab (or Shift+Tab) from `start` until focus reaches `stop`; returns the stops between. */
async function tabStops(start: HTMLElement, stop: string, back = false): Promise<string[]> {
  start.focus();
  const stops: string[] = [];
  for (let i = 0; i < 12; i++) {
    await sendKeys({ press: back ? 'Shift+Tab' : 'Tab' });
    const now = focused();
    if (now === stop || now === 'body') break;
    stops.push(now);
  }
  return stops;
}

describe('minnow-accordion keyboard table', () => {
  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} opens a closed header and closes an open one; focus stays on it`, async () => {
      const { el, items } = await accordion();
      const log = recordEvents(el);
      const press = () => sendKeys({ press: key === 'Space' ? ' ' : key });
      items[1].focus();

      await press();
      await expect(items[1].open).to.equal(true);
      await expect(focused()).to.equal('Returns');
      await press();
      await expect(items[1].open).to.equal(false);
      await expect(focused()).to.equal('Returns');
      await expect(log.join()).to.equal(
        '1:minnow-before-open,1:minnow-open,1:minnow-before-close,1:minnow-close',
      );
    });

    it(`${key} in an exclusive accordion closes the open item, and focus stays put`, async () => {
      const { items } = await accordion('exclusive');
      items[0].focus();
      await sendKeys({ press: key === 'Space' ? ' ' : key });
      items[2].focus();
      await sendKeys({ press: key === 'Space' ? ' ' : key });
      await expect(items.map((i) => String(i.open)).join()).to.equal('false,false,true');
      await expect(focused()).to.equal('Warranty');
    });
  }

  it('Space does not scroll the page', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="block-size: 300vh"></div>`);
    wrapper.innerHTML = threeItems();
    const items = [...wrapper.querySelectorAll('minnow-accordion-item')];
    await settle(wrapper.querySelector('minnow-accordion')!, ...items);
    items[0].focus();
    const before = window.scrollY;
    await sendKeys({ press: ' ' });
    await expect(window.scrollY).to.equal(before);
  });

  // WebKit (Safari defaults) leaves buttons and links out of the Tab order (CLAUDE.md section 5,
  // Button row), so the accordion's Tab order is compared with the same structure written in
  // native HTML, in the same engine.
  it('Tab and Shift+Tab move through headers and open panels like the same native markup', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <input id="start" />
      <div id="native">
        <h3><button id="n-shipping">Shipping</button></h3><div><p>Ships.</p></div>
        <h3><button id="n-returns">Returns</button></h3><div><p>Free. <a href="#r" id="n-policy">Policy</a></p></div>
        <h3><button id="n-warranty">Warranty</button></h3><div hidden><p><a href="#w">Hidden</a></p></div>
      </div>
      <input id="middle" />
      ${threeItems()}
      <input id="end" />`;
    const items = [...wrapper.querySelectorAll('minnow-accordion-item')];
    await settle(wrapper.querySelector('minnow-accordion')!, ...items);
    items[1].open = true; // its "Policy" link becomes reachable; item 2 stays closed
    await settle(...items);

    const native = (await tabStops(wrapper.querySelector('#start')!, 'middle')).map((id) =>
      id.replace(/^n-/, ''),
    );
    const ours = (await tabStops(wrapper.querySelector('#middle')!, 'end')).map((label) =>
      label.toLowerCase(),
    );
    // Same sequence as the native structure: headers, and the open panel's link between them.
    await expect(ours.join()).to.equal(native.join());

    const nativeBack = await tabStops(wrapper.querySelector('#middle')!, 'start', true);
    const oursBack = await tabStops(wrapper.querySelector('#end')!, 'middle', true);
    await expect(oursBack.length).to.equal(nativeBack.length);
  });

  it('closed panels are skipped by Tab', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="s" />${threeItems()}<input id="e" />`;
    const items = [...wrapper.querySelectorAll('minnow-accordion-item')];
    await settle(wrapper.querySelector('minnow-accordion')!, ...items);
    const stops = await tabStops(wrapper.querySelector('#s')!, 'e');
    await expect(stops.includes('#r') || stops.includes('Policy')).to.equal(false);
  });
});

describe('minnow-accordion focus rules', () => {
  it('the accordion host is never focusable; each header is one stop', async () => {
    const { el, items } = await accordion();
    await expect(el.tabIndex).to.equal(-1);
    items[0].focus();
    await expect(focused()).to.equal('Shipping');
  });

  it("a user's exclusive close never moves focus, even with focus in the panel before", async () => {
    const { items } = await accordion('exclusive');
    items[1].focus();
    await sendKeys({ press: 'Enter' }); // open Returns
    items[1].querySelector('a')!.focus(); // focus inside its panel
    items[0].focus(); // then onto the Shipping header
    await sendKeys({ press: 'Enter' }); // opening Shipping closes Returns
    await expect(items[1].open).to.equal(false);
    await expect(focused()).to.equal('Shipping');
  });
});

describe('minnow-accordion styling', () => {
  // Components read semantic tokens as fallbacks, so the test page needs the token sheet.
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
    const still = document.createElement('style');
    still.id = 'acc-still';
    still.textContent =
      ':root { --minnow-motion-duration-short: 0s; --minnow-motion-duration-medium: 0s; }';
    document.head.append(still);
  });

  after(() => document.getElementById('acc-still')?.remove());

  afterEach(async () => {
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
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

  /** Resolves a CSS color (a system color or a `var()`) to its computed value. */
  function resolveColor(value: string, inside: Element = document.body): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    inside.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  /** Resolves a CSS length (a token) to px. */
  function resolveLength(value: string): string {
    const probe = document.createElement('span');
    probe.style.paddingInlineStart = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).paddingInlineStart;
    probe.remove();
    return computed;
  }

  const base = (el: MinnowAccordion) => getComputedStyle(shadow(el, '[part="base"]')!);
  const buttonStyle = (item: Item) => getComputedStyle(button(item));

  it('draws a box with an edge on the surface; component tokens win', async () => {
    const { el } = await accordion();
    const s = base(el);
    await expect(s.borderTopStyle).to.equal('solid');
    await expect(s.borderTopColor).to.equal(resolveColor('var(--minnow-color-border-subtle)'));
    await expect(s.borderTopLeftRadius).to.equal(resolveLength('var(--minnow-radius-box)'));
    await expect(s.backgroundColor).to.equal(resolveColor('var(--minnow-color-surface)'));

    el.style.setProperty('--minnow-accordion-border-color', 'rgb(1, 2, 3)');
    el.style.setProperty('--minnow-accordion-radius', '12px');
    await expect(base(el).borderTopColor).to.equal('rgb(1, 2, 3)');
    await expect(base(el).borderTopLeftRadius).to.equal('12px');
  });

  it('draws a divider above every item but the first', async () => {
    const { items } = await accordion();
    const tops = items.map((i) => getComputedStyle(i).borderTopStyle);
    await expect(tops.join()).to.equal('none,solid,solid');
    await expect(getComputedStyle(items[1]).borderTopColor).to.equal(
      resolveColor('var(--minnow-color-border-subtle)'),
    );
  });

  it("gives headers roomier padding, full width, and the 24px minimum; an item's own value wins", async () => {
    const { items } = await accordion();
    const s = buttonStyle(items[0]);
    await expect(s.paddingTop).to.equal(resolveLength('var(--minnow-space-3)'));
    await expect(s.paddingInlineStart).to.equal(resolveLength('var(--minnow-space-4)'));
    const rect = button(items[0]).getBoundingClientRect();
    await expect(Math.abs(rect.width - items[0].getBoundingClientRect().width) < 1).to.equal(true);
    await expect(rect.height >= 24).to.equal(true);

    items[1].style.setProperty('--minnow-disclosure-padding-inline', '40px');
    await expect(buttonStyle(items[1]).paddingInlineStart).to.equal('40px');
  });

  it("rounds the outer headers to the box's inner corners, square elsewhere", async () => {
    const { items } = await accordion();
    const inner = `${parseFloat(resolveLength('var(--minnow-radius-box)')) - 1}px`;
    const corners = (item: Item) => {
      const s = buttonStyle(item);
      return [s.borderTopLeftRadius, s.borderBottomLeftRadius].join(' ');
    };
    await expect(corners(items[0])).to.equal(`${inner} 0px`);
    await expect(corners(items[1])).to.equal('0px 0px');
    await expect(corners(items[2])).to.equal(`0px ${inner}`);
    items[2].open = true;
    await items[2].updateComplete;
    await expect(corners(items[2])).to.equal('0px 0px');
  });

  it("keeps the heading from changing the header's look", async () => {
    const { el, items } = await accordion();
    const h = getComputedStyle(heading(items[0])!);
    await expect(h.marginTop).to.equal('0px');
    await expect(h.fontSize).to.equal(getComputedStyle(el).fontSize);
  });

  for (const theme of ['light', 'dark']) {
    it(`header text meets 4.5:1 in the ${theme} theme`, async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div data-minnow-theme=${theme}></div>`);
      wrapper.innerHTML = threeItems();
      const el = wrapper.querySelector('minnow-accordion')!;
      const items = [...el.querySelectorAll('minnow-accordion-item')];
      await settle(el, ...items);
      await expect(contrast(buttonStyle(items[0]).color, base(el).backgroundColor) >= 4.5).to.equal(
        true,
      );
    });
  }

  it('draws the focus ring inside the header, at 3:1 or more', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" />${threeItems()}`;
    const el = wrapper.querySelector('minnow-accordion')!;
    const items = [...el.querySelectorAll('minnow-accordion-item')];
    await settle(el, ...items);
    // Reach the header by keyboard. WebKit leaves buttons out of the Tab order, so there a key
    // press followed by programmatic focus is what counts as keyboard focus.
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    if (focused() !== 'Shipping') {
      await sendKeys({ press: 'Shift' });
      items[0].focus();
    }
    const s = buttonStyle(items[0]);
    await expect(button(items[0]).matches(':focus-visible')).to.equal(true);
    await expect(s.outlineStyle).to.equal('solid');
    await expect(parseFloat(s.outlineOffset) < 0).to.equal(true);
    await expect(contrast(s.outlineColor, base(el).backgroundColor) >= 3).to.equal(true);
  });

  /** The icon's and summary's boxes, and the button's padding box, of an item or disclosure. */
  function iconLayout(host: Element) {
    const box = (part: string) => shadow(host, `[part="${part}"]`)!.getBoundingClientRect();
    const b = box('button');
    const s = getComputedStyle(shadow(host, '[part="button"]')!);
    return {
      icon: box('icon'),
      summary: box('summary'),
      inner: {
        left: b.left + parseFloat(s.paddingLeft),
        right: b.right - parseFloat(s.paddingRight),
      },
    };
  }

  it("places the icon at the header's end by default (amendment P3)", async () => {
    const { items } = await accordion();
    const { icon, summary, inner } = iconLayout(items[0]);
    await expect(icon.left >= summary.right).to.equal(true);
    await expect(Math.abs(icon.right - inner.right) < 1).to.equal(true);
  });

  it('places the icon at the end in RTL, which is the left', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl"></div>`);
    wrapper.innerHTML = threeItems();
    const el = wrapper.querySelector('minnow-accordion')!;
    const items = [...el.querySelectorAll('minnow-accordion-item')];
    await settle(el, ...items);
    const { icon, summary, inner } = iconLayout(items[0]);
    await expect(icon.right <= summary.left).to.equal(true);
    await expect(Math.abs(icon.left - inner.left) < 1).to.equal(true);
  });

  it('icon-placement="start" puts the icon before the summary, at inline-start (the right in RTL)', async () => {
    const { items } = await accordion('icon-placement="start"');
    const ltr = iconLayout(items[0]);
    await expect(ltr.icon.right <= ltr.summary.left).to.equal(true);
    await expect(Math.abs(ltr.icon.left - ltr.inner.left) < 1).to.equal(true);

    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl"></div>`);
    wrapper.innerHTML = threeItems('icon-placement="start"');
    const el = wrapper.querySelector('minnow-accordion')!;
    const rtlItems = [...el.querySelectorAll('minnow-accordion-item')];
    await settle(el, ...rtlItems);
    const rtl = iconLayout(rtlItems[0]);
    await expect(rtl.icon.left >= rtl.summary.right).to.equal(true);
  });

  it('a standalone disclosure keeps the icon at its start, next to the text; end on request', async () => {
    const plain = await fixture<MinnowDisclosure>(
      html`<minnow-disclosure><span slot="summary">More details</span></minnow-disclosure>`,
    );
    const p = iconLayout(plain);
    await expect(p.icon.right <= p.summary.left).to.equal(true);
    const end = await fixture<MinnowDisclosure>(
      html`<minnow-disclosure icon-placement="end"
        ><span slot="summary">More details</span></minnow-disclosure
      >`,
    );
    const e = iconLayout(end);
    await expect(e.icon.left >= e.summary.right).to.equal(true);
    // The button still sizes to its content: the icon follows the text, not the page's edge.
    await expect(Math.abs(e.icon.right - e.inner.right) < 1).to.equal(true);
    await expect(shadow(end, '[part="button"]')!.getBoundingClientRect().width < 400).to.equal(
      true,
    );
  });

  it('honors [hidden] on the host', async () => {
    const { el } = await accordion('hidden');
    await expect(getComputedStyle(el).display).to.equal('none');
  });

  it('has no motion under reduced motion', async () => {
    document.getElementById('acc-still')!.remove();
    try {
      await emulateMedia({ reducedMotion: 'reduce' });
      const { items } = await accordion();
      await expect(buttonStyle(items[0]).transitionDuration).to.equal('0s');
      await expect(buttonStyle(items[0]).animationName).to.equal('none');
    } finally {
      const still = document.createElement('style');
      still.id = 'acc-still';
      still.textContent =
        ':root { --minnow-motion-duration-short: 0s; --minnow-motion-duration-medium: 0s; }';
      document.head.append(still);
    }
  });

  describe('forced colors', () => {
    beforeEach(async function () {
      await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
      if (!matchMedia('(forced-colors: active)').matches) this.skip();
    });

    it('draws the edge and dividers in CanvasText', async () => {
      const { el, items } = await accordion();
      await expect(base(el).borderTopColor).to.equal(resolveColor('CanvasText'));
      await expect(getComputedStyle(items[1]).borderTopColor).to.equal(resolveColor('CanvasText'));
    });
  });
});

describe('minnow-accordion properties, events, and edge cases', () => {
  it('falls back to level 3 for an invalid heading-level', async () => {
    const { el, items } = await accordion('heading-level="9"');
    await expect(items.map((i) => heading(i)!.localName).join()).to.equal('h3,h3,h3');
    el.headingLevel = 2;
    await settle(el, ...items);
    await expect(heading(items[0])!.localName).to.equal('h2');
  });

  it('fires nothing when its own properties change in code', async () => {
    const { el, items } = await accordion();
    items[0].open = true;
    items[1].open = true;
    await settle(el, ...items);
    const log = recordEvents(el);
    el.exclusive = true; // closes item 1 silently
    el.regions = true;
    el.headingLevel = 4;
    await settle(el, ...items);
    await expect(log.join()).to.equal('');
    await expect(items.map((i) => String(i.open)).join()).to.equal('true,false,false');
  });

  it("the sibling's minnow-close has the open contract's shape", async () => {
    const { el, items } = await accordion('exclusive');
    button(items[0]).click();
    const closes: CustomEvent<{ open: boolean }>[] = [];
    el.addEventListener('minnow-close', (e) => closes.push(e));
    button(items[1]).click();
    await expect(closes.length).to.equal(1);
    await expect(closes[0].target === items[0]).to.equal(true);
    await expect(JSON.stringify(closes[0].detail)).to.equal('{"open":false}');
    await expect(closes[0].bubbles && closes[0].composed).to.equal(true);
    await expect(closes[0].cancelable).to.equal(false);
  });

  it('item methods in an exclusive accordion change state silently', async () => {
    const { el, items } = await accordion('exclusive');
    const log = recordEvents(el);
    items[0].show();
    await settle(el, ...items);
    await expect(items[2].toggle()).to.equal(true);
    await settle(el, ...items);
    await expect(items.map((i) => String(i.open)).join()).to.equal('false,false,true');
    items[2].hide();
    await settle(el, ...items);
    await expect(items.map((i) => String(i.open)).join()).to.equal('false,false,false');
    await expect(log.join()).to.equal('');
  });

  it('a find-in-page reveal in an exclusive accordion opens the match and closes the other', async () => {
    const { el, items } = await accordion('exclusive');
    button(items[0]).click();
    const log = recordEvents(el);
    const panel = content(items[2]);
    panel.removeAttribute('hidden'); // what the browser does before firing beforematch
    panel.dispatchEvent(new Event('beforematch'));
    await expect(items.map((i) => String(i.open)).join()).to.equal('false,false,true');
    await expect(log.join()).to.equal('2:minnow-before-open,2:minnow-open,0:minnow-close');
  });

  it('an item outside an accordion acts like a plain disclosure', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <minnow-accordion-item open id="a"><span slot="summary">A</span></minnow-accordion-item>
      <minnow-accordion-item open id="b"><span slot="summary">B</span></minnow-accordion-item>`;
    const [a, b] = [...wrapper.querySelectorAll('minnow-accordion-item')];
    await settle(a, b);
    await expect(heading(a) === null).to.equal(true);
    await expect(a.open && b.open).to.equal(true);
    button(a).click();
    await expect(a.open).to.equal(false);
  });

  it('a standalone disclosure can have a heading, a region, and a label', async () => {
    const el = await fixture<MinnowDisclosure>(html`
      <minnow-disclosure heading-level="2" region label="Delivery options" open>
        <span slot="summary">Delivery</span>
        <p>Courier or pickup.</p>
      </minnow-disclosure>
    `);
    const b = shadow(el, '[part="button"]')!;
    await expect(shadow(el, '[part="heading"]')!.localName).to.equal('h2');
    await expect(b.getAttribute('aria-label')).to.equal('Delivery options');
    await expect(shadow(el, '[part="content"]')!.localName).to.equal('section');
    await expect(shadow(el, '[part="content"]')!.getAttribute('aria-labelledby')).to.equal(
      'button',
    );
  });

  it('renders other children but does not coordinate them', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <minnow-accordion exclusive>
        <minnow-accordion-item open><span slot="summary">A</span></minnow-accordion-item>
        <minnow-disclosure open id="plain"><span slot="summary">Plain</span></minnow-disclosure>
        <p id="note">A note.</p>
      </minnow-accordion>`;
    const el = wrapper.querySelector('minnow-accordion')!;
    const plain = wrapper.querySelector<MinnowDisclosure>('#plain')!;
    await settle(el, plain, el.querySelector('minnow-accordion-item')!);
    await expect(plain.open).to.equal(true);
    await expect(plain.headingLevel === undefined).to.equal(true);
    await expect(wrapper.querySelector('#note')!.getBoundingClientRect().height > 0).to.equal(true);
  });

  it('keeps working when items or the accordion are removed and added again', async () => {
    const { el, items } = await accordion('exclusive heading-level="2"');
    const parent = el.parentElement!;
    items[1].remove();
    el.remove();
    parent.append(el);
    el.append(items[1]);
    items[1].open = true;
    items[0].open = true;
    await settle(el, ...items);
    await expect(heading(items[1])!.localName).to.equal('h2');
    await expect(items.filter((i) => i.open).length).to.equal(1);
  });

  it('controls inside a panel belong to the page form', async () => {
    const wrapper = await fixture<HTMLFormElement>(html`<form></form>`);
    wrapper.innerHTML = `
      <minnow-accordion>
        <minnow-accordion-item><span slot="summary">Address</span>
          <label>City <input name="city" value="Oslo" /></label>
        </minnow-accordion-item>
      </minnow-accordion>`;
    await settle(wrapper.querySelector('minnow-accordion')!);
    await expect(JSON.stringify([...new FormData(wrapper)])).to.equal('[["city","Oslo"]]');
  });
});

describe('minnow-accordion axe, more variants', () => {
  it('passes in the dark theme, right to left, at other levels, and for standalone items', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <h1>Store</h1>
      <div data-minnow-theme="dark">${threeItems('heading-level="2"')}</div>
      <div dir="rtl" lang="ar">
        <minnow-accordion heading-level="2" regions>
          <minnow-accordion-item open><span slot="summary">الشحن</span><p>يُشحن خلال يومين.</p></minnow-accordion-item>
        </minnow-accordion>
      </div>
      <minnow-disclosure heading-level="2" region open><span slot="summary">Delivery</span><p>Courier.</p></minnow-disclosure>
      <minnow-accordion-item><span slot="summary">Standalone item</span><p>Text.</p></minnow-accordion-item>`;
    await settle(
      ...wrapper.querySelectorAll('minnow-accordion'),
      ...wrapper.querySelectorAll('minnow-accordion-item, minnow-disclosure'),
    );
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-accordion icon-placement (amendment)', () => {
  let warnings: string[] = [];
  const original = console.warn;
  beforeEach(() => {
    warnings = [];
    console.warn = (...args: unknown[]) => warnings.push(args.join(' '));
    resetVariantWarnings();
  });
  afterEach(() => {
    console.warn = original;
    resetVariantWarnings();
  });

  const placements = (items: Item[]) =>
    items.map((i) => `${i.iconPlacement}/${i.getAttribute('icon-placement')}`).join();

  it('applies end to every item by default, as a reflected attribute; the accordion host gets none', async () => {
    const { el, items } = await accordion();
    await expect(placements(items)).to.equal('end/end,end/end,end/end');
    await expect(el.hasAttribute('icon-placement')).to.equal(false);
  });

  it('a disclosure is unset by default, writes nothing, and reflects a value set in code', async () => {
    const el = await fixture<MinnowDisclosure>(
      html`<minnow-disclosure><span slot="summary">More</span></minnow-disclosure>`,
    );
    await expect(el.iconPlacement === undefined && !el.hasAttribute('icon-placement')).to.equal(
      true,
    );
    el.iconPlacement = 'end';
    await el.updateComplete;
    await expect(el.getAttribute('icon-placement')).to.equal('end');
    el.iconPlacement = undefined;
    await el.updateComplete;
    await expect(el.hasAttribute('icon-placement')).to.equal(false);
    await expect(warnings.length).to.equal(0);
  });

  it('applies start, and follows the accordion when it changes', async () => {
    const { el, items } = await accordion('icon-placement="start"');
    await expect(placements(items)).to.equal('start/start,start/start,start/start');
    el.iconPlacement = 'end';
    await settle(el, ...items);
    await expect(placements(items)).to.equal('end/end,end/end,end/end');
  });

  it("an item's own icon-placement wins, from markup or set later", async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-accordion>
      <minnow-accordion-item icon-placement="start"><span slot="summary">A</span>One</minnow-accordion-item>
      <minnow-accordion-item><span slot="summary">B</span>Two</minnow-accordion-item>
    </minnow-accordion>`;
    const el = wrapper.querySelector('minnow-accordion')!;
    const items = [...el.querySelectorAll('minnow-accordion-item')];
    await settle(el, ...items);
    await expect(placements(items)).to.equal('start/start,end/end');

    el.iconPlacement = 'start';
    await settle(el, ...items);
    el.iconPlacement = 'end';
    await settle(el, ...items);
    await expect(placements(items)).to.equal('start/start,end/end');

    // The author changes the second item after the accordion wrote its value.
    items[1].setAttribute('icon-placement', 'start');
    await settle(el, ...items);
    el.iconPlacement = 'end';
    await settle(el, ...items);
    await expect(placements(items)).to.equal('start/start,start/start');

    // Removing the author's attribute hands the item back to the accordion.
    items[1].removeAttribute('icon-placement');
    await settle(el, ...items);
    await expect(placements(items)).to.equal('start/start,end/end');
  });

  it('gives items added later the placement', async () => {
    const { el, items } = await accordion('icon-placement="start"');
    const added = document.createElement('minnow-accordion-item');
    added.innerHTML = '<span slot="summary">Care</span><p>Wash cold.</p>';
    el.append(added);
    await settle(el, ...items, added);
    await expect(added.iconPlacement).to.equal('start');
  });

  it('an unknown value reads as the default and warns once per element', async () => {
    const { el } = await accordion('icon-placement="sideways"');
    await expect(el.iconPlacement).to.equal('end');
    const plain = await fixture<MinnowDisclosure>(
      html`<minnow-disclosure icon-placement="Left"
        ><span slot="summary">More</span></minnow-disclosure
      >`,
    );
    await fixture(html`<minnow-disclosure icon-placement="top"></minnow-disclosure>`);
    // A disclosure's own unknown value shows as start (it matches no style).
    const box = (part: string) => shadow(plain, `[part="${part}"]`)!.getBoundingClientRect();
    await expect(box('icon').right <= box('summary').left).to.equal(true);
    await expect(warnings).to.deep.equal([
      '<minnow-accordion>: unknown icon-placement "sideways". Use "end", "start"; showing "end".',
      '<minnow-disclosure>: unknown icon-placement "Left". Use "end", "start"; showing "start".',
    ]);
  });

  it("an item's unknown value is replaced by the accordion's, and warns", async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-accordion>
      <minnow-accordion-item icon-placement="middle"><span slot="summary">A</span>One</minnow-accordion-item>
    </minnow-accordion>`;
    const el = wrapper.querySelector('minnow-accordion')!;
    const item = el.querySelector('minnow-accordion-item')!;
    await settle(el, item);
    await settle(el, item);
    await expect(placements([item])).to.equal('end/end');
    await expect(warnings).to.deep.equal([
      '<minnow-accordion-item>: unknown icon-placement "middle". Use "end", "start"; showing "end".',
    ]);
  });

  it('changes nothing in the accessibility checks: axe passes at both placements', async () => {
    for (const attrs of ['', 'icon-placement="start"']) {
      const { el, items } = await accordion(attrs);
      items[0].open = true;
      await settle(el, ...items);
      await expect(el).to.be.accessible();
      await expect(shadow(items[0], '[part="icon"]')!.getAttribute('aria-hidden')).to.equal('true');
    }
  });
});

describe('minnow-accordion read right after insertion (slotchange audit)', () => {
  it('applies exclusive and heading-level to its items synchronously after the markup is inserted', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-accordion exclusive heading-level="4">
      <minnow-accordion-item open><span slot="summary">A</span>One</minnow-accordion-item>
      <minnow-accordion-item open><span slot="summary">B</span>Two</minnow-accordion-item>
    </minnow-accordion>`;
    const items = [...wrapper.querySelectorAll('minnow-accordion-item')];
    const opened = items.map((i) => String((i as unknown as { open: boolean }).open));
    const levels = items.map((i) =>
      String((i as unknown as { headingLevel: number }).headingLevel),
    );
    await expect(`${opened.join()} ${levels.join()}`).to.equal('true,false 4,4');
  });
});
