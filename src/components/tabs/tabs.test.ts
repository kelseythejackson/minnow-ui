import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowTabs } from './tabs.js';
import { MinnowTab } from './tab.js';
import { MinnowTabPanel } from './tab-panel.js';
import { resetVariantWarnings } from '../../internal/variant.js';

/** An element's ElementInternals (private in the classes). */
const internalsOf = (el: Element) => (el as unknown as { internals: ElementInternals }).internals;

const tablistOf = (el: MinnowTabs) =>
  el.shadowRoot!.querySelector<HTMLElement>('[part="tablist"]')!;

/** Lets the MutationObserver run and any render finish. */
async function settle(...els: Element[]): Promise<void> {
  await new Promise((r) => setTimeout(r));
  await Promise.all(els.map((el) => (el as LitLike).updateComplete));
}
type LitLike = Element & { updateComplete: Promise<boolean> };

const markup = (attrs = 'label="Product details"', tabs = '') => `
  <minnow-tabs ${attrs}>
    ${
      tabs ||
      `<minnow-tab slot="tab">Overview</minnow-tab>
    <minnow-tab slot="tab">Specs</minnow-tab>
    <minnow-tab slot="tab">Reviews</minnow-tab>`
    }
    <minnow-tab-panel><p>About this product. <a href="#more">More</a></p></minnow-tab-panel>
    <minnow-tab-panel><p>Size and weight.</p></minnow-tab-panel>
    <minnow-tab-panel><p>Four stars.</p></minnow-tab-panel>
  </minnow-tabs>`;

async function tabsFixture(attrs?: string, tabs?: string) {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup(attrs, tabs);
  const el = wrapper.querySelector('minnow-tabs')!;
  const tabEls = [...el.querySelectorAll('minnow-tab')];
  const panels = [...el.querySelectorAll('minnow-tab-panel')];
  await settle(el, ...tabEls, ...panels);
  return { wrapper, el, tabs: tabEls, panels };
}

/** Records selection events as "index:type". */
function recordSelects(el: MinnowTabs): string[] {
  const log: string[] = [];
  for (const type of ['minnow-before-select', 'minnow-select'] as const) {
    el.addEventListener(type, (e) => log.push(`${e.detail.index}:${type}`));
  }
  return log;
}

const selectedStates = (tabs: MinnowTab[]) => tabs.map((t) => String(t.selected)).join();
const shown = (panels: MinnowTabPanel[]) =>
  panels.map((p) => String(getComputedStyle(p).display !== 'none')).join();

describe('minnow-tabs (scaffold)', () => {
  it('registers all three elements and has the approved defaults', async () => {
    const el = await fixture<MinnowTabs>(html`
      <minnow-tabs label="Product details">
        <minnow-tab slot="tab">Overview</minnow-tab>
        <minnow-tab slot="tab">Specs</minnow-tab>
        <minnow-tab-panel>About this product.</minnow-tab-panel>
        <minnow-tab-panel>Size and weight.</minnow-tab-panel>
      </minnow-tabs>
    `);
    const [tab] = el.querySelectorAll('minnow-tab');
    const [panel] = el.querySelectorAll('minnow-tab-panel');
    await Promise.all([tab.updateComplete, panel.updateComplete]);

    await expect(customElements.get('minnow-tabs') === MinnowTabs).to.equal(true);
    await expect(customElements.get('minnow-tab') === MinnowTab).to.equal(true);
    await expect(customElements.get('minnow-tab-panel') === MinnowTabPanel).to.equal(true);
    await expect(el.shadowRoot !== null && tab.shadowRoot !== null).to.equal(true);
    await expect(panel.shadowRoot !== null).to.equal(true);

    await expect(el.activation).to.equal('automatic');
    await expect(el.orientation).to.equal('horizontal');
    await expect(el.label).to.equal('Product details');
    await expect(el.labelledby === undefined).to.equal(true);
    await expect(tab.disabled).to.equal(false);
    await expect(tab.selected).to.equal(true); // the first enabled tab, by default
    await expect(tab.label === undefined).to.equal(true);
    // Nothing marked selected: the first enabled tab is selected (decision B).
    await expect(el.selectedIndex).to.equal(0);

    // Semantics placement: no role or aria-* attributes on any host (CLAUDE.md 3.3).
    for (const host of [el, tab, panel]) {
      const attrs = host.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(attrs.join()).to.equal('');
    }
  });

  it('reads and reflects its attributes', async () => {
    const el = await fixture<MinnowTabs>(html`
      <minnow-tabs activation="manual" orientation="vertical" labelledby="tabs-title">
        <minnow-tab slot="tab" selected disabled label="Settings"></minnow-tab>
      </minnow-tabs>
    `);
    const tab = el.querySelector('minnow-tab')!;
    await tab.updateComplete;
    await expect(el.activation).to.equal('manual');
    await expect(el.orientation).to.equal('vertical');
    await expect(el.labelledby).to.equal('tabs-title');
    await expect(tab.selected && tab.disabled).to.equal(true);
    await expect(tab.label).to.equal('Settings');
    await expect(el.selectedIndex).to.equal(0);

    tab.disabled = false;
    el.activation = 'automatic';
    await Promise.all([el.updateComplete, tab.updateComplete]);
    await expect(tab.hasAttribute('disabled')).to.equal(false);
    // The only tab stays selected: one tab is always selected (decision B).
    await expect(tab.hasAttribute('selected')).to.equal(true);
    await expect(el.getAttribute('activation')).to.equal('automatic');
  });
});

describe('minnow-tabs pairing', () => {
  // The pairing warning is once per page (module state), so this runs before any test that
  // leaves tabs and panels unequal.
  it('re-pairs when panels are reordered, and warns once about a count mismatch', async () => {
    const warnings: unknown[][] = [];
    const original = console.warn;
    console.warn = (...args: unknown[]) => warnings.push(args);
    try {
      const { el, tabs, panels } = await tabsFixture();
      el.append(panels[0]); // panel order: Specs, Reviews, Overview
      await settle(el);
      const linked = (i: number) => internalsOf(tabs[i]).ariaControlsElements?.[0];
      await expect(linked(0) === panels[1] && linked(2) === panels[0]).to.equal(true);

      panels[2].remove(); // three tabs, two panels
      await settle(el);
      await expect((internalsOf(tabs[2]).ariaControlsElements ?? []).length).to.equal(0);
      el.append(document.createElement('minnow-tab-panel'));
      panels[1].remove();
      await settle(el);
      await expect(warnings.filter((w) => String(w[0]).includes('number of tabs')).length).to.equal(
        1,
      );
    } finally {
      console.warn = original;
    }
  });
});

describe('minnow-tabs semantics', () => {
  it('renders a shadow tablist around the tabs, named by label', async () => {
    const { el, tabs } = await tabsFixture();
    const tablist = tablistOf(el);
    await expect(tablist.getAttribute('role')).to.equal('tablist');
    await expect(tablist.getAttribute('aria-label')).to.equal('Product details');
    await expect(tablist.hasAttribute('aria-orientation')).to.equal(false);
    const slot = tablist.querySelector<HTMLSlotElement>('slot[name="tab"]')!;
    await expect(slot.assignedElements().length === tabs.length).to.equal(true);
  });

  it('names the tablist by a visible heading through labelledby', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<h2 id="pd-title">Product details</h2>${markup('labelledby="pd-title"')}`;
    const el = wrapper.querySelector('minnow-tabs')!;
    await settle(el);
    const linked = tablistOf(el).ariaLabelledByElements ?? [];
    await expect(linked.length === 1 && linked[0] === wrapper.querySelector('h2')).to.equal(true);
  });

  it('sets aria-orientation only when vertical', async () => {
    const { el } = await tabsFixture('label="Settings" orientation="vertical"');
    await expect(tablistOf(el).getAttribute('aria-orientation')).to.equal('vertical');
  });

  it('gives tabs and panels their roles, names, states, and links', async () => {
    const { tabs, panels } = await tabsFixture();
    for (const [i, tab] of tabs.entries()) {
      const ti = internalsOf(tab);
      await expect(ti.role).to.equal('tab');
      await expect(ti.ariaSelected).to.equal(i === 0 ? 'true' : 'false');
      const controls = ti.ariaControlsElements ?? [];
      await expect(controls.length === 1 && controls[0] === panels[i]).to.equal(true);
      const pi = internalsOf(panels[i]);
      await expect(pi.role).to.equal('tabpanel');
      const labelledBy = pi.ariaLabelledByElements ?? [];
      await expect(labelledBy.length === 1 && labelledBy[0] === tabs[i]).to.equal(true);
    }
    // Tabs are named by their content; the axe blind spot for host roles means names are
    // checked directly (CLAUDE.md section 5, All (testing)).
    await expect(tabs.map((t) => t.textContent.trim()).join()).to.equal('Overview,Specs,Reviews');
  });

  it('names an icon-only tab by label, and marks a disabled tab', async () => {
    const { tabs } = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab">Overview</minnow-tab>
       <minnow-tab slot="tab" label="Shipping"><span aria-hidden="true">*</span></minnow-tab>
       <minnow-tab slot="tab" disabled>Reviews</minnow-tab>`,
    );
    await expect(internalsOf(tabs[1]).ariaLabel).to.equal('Shipping');
    await expect(internalsOf(tabs[2]).ariaDisabled).to.equal('true');
    await expect(tabs[2].matches(':state(disabled)')).to.equal(true);
    await expect(internalsOf(tabs[0]).ariaDisabled === null).to.equal(true);
  });

  it('shows only the selected panel, in the Tab order; hidden panels are not rendered', async () => {
    const { tabs, panels } = await tabsFixture();
    await expect(shown(panels)).to.equal('true,false,false');
    await expect(panels.map((p) => p.getAttribute('tabindex')).join()).to.equal('0,,');
    await expect(panels[0].matches(':state(selected)')).to.equal(true);
    await expect(tabs[0].matches(':state(selected)')).to.equal(true);
  });

  it('keeps one Tab stop: the selected tab', async () => {
    const { tabs } = await tabsFixture();
    await expect(tabs.map((t) => t.getAttribute('tabindex')).join()).to.equal('0,-1,-1');
  });

  it('puts nothing on any host (CLAUDE.md 3.3)', async () => {
    const { el, tabs, panels } = await tabsFixture();
    for (const host of [el, ...tabs, ...panels]) {
      const attrs = host.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(attrs.join()).to.equal('');
    }
    await expect(el.hasAttribute('tabindex')).to.equal(false);
  });
});

describe('minnow-tabs selection', () => {
  it('selects the first enabled tab when none is marked, else the first marked', async () => {
    const disabledFirst = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab" disabled>A</minnow-tab><minnow-tab slot="tab">B</minnow-tab><minnow-tab slot="tab">C</minnow-tab>`,
    );
    await expect(selectedStates(disabledFirst.tabs)).to.equal('false,true,false');

    const twoMarked = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab">A</minnow-tab><minnow-tab slot="tab" selected>B</minnow-tab><minnow-tab slot="tab" selected>C</minnow-tab>`,
    );
    await expect(selectedStates(twoMarked.tabs)).to.equal('false,true,false');
    await expect(shown(twoMarked.panels)).to.equal('false,true,false');
  });

  it('selecting in code deselects the others and fires nothing', async () => {
    const { el, tabs, panels } = await tabsFixture();
    const log = recordSelects(el);
    tabs[2].selected = true;
    await settle(el, ...tabs);
    await expect(selectedStates(tabs)).to.equal('false,false,true');
    await expect(shown(panels)).to.equal('false,false,true');
    await expect(el.selectedIndex).to.equal(2);
    await expect(tabs.map((t) => t.getAttribute('tabindex')).join()).to.equal('-1,-1,0');
    await expect(log.join()).to.equal('');
  });

  it('a click selects, with minnow-before-select then minnow-select after rendering', async () => {
    const { el, tabs, panels } = await tabsFixture();
    const order: string[] = [];
    el.addEventListener('minnow-select', (e) => {
      order.push(`select:${e.detail.index}:${String(e.detail.tab === tabs[1])}`);
      // Rendered by now: the panel is shown and the tab's state applied.
      order.push(`panel:${shown(panels)}:${internalsOf(tabs[1]).ariaSelected}`);
    });
    const log = recordSelects(el);
    tabs[1].click();
    await expect(log.join()).to.equal('1:minnow-before-select,1:minnow-select');
    await expect(order.join(' ')).to.equal('select:1:true panel:false,true,false:true');
  });

  it('cancelling minnow-before-select keeps the current tab', async () => {
    const { el, tabs } = await tabsFixture();
    el.addEventListener('minnow-before-select', (e) => e.preventDefault());
    tabs[2].click();
    await expect(selectedStates(tabs)).to.equal('true,false,false');
  });

  it('a disabled tab cannot be selected by the user, and clicking the selected tab fires nothing', async () => {
    const { el, tabs } = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab">A</minnow-tab><minnow-tab slot="tab" disabled>B</minnow-tab><minnow-tab slot="tab">C</minnow-tab>`,
    );
    const log = recordSelects(el);
    tabs[1].click();
    tabs[0].click();
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await expect(log.join()).to.equal('');
  });

  it('puts a tab left out of the tab slot into it', async () => {
    const { tabs } = await tabsFixture(
      undefined,
      `<minnow-tab>A</minnow-tab><minnow-tab slot="tab">B</minnow-tab><minnow-tab>C</minnow-tab>`,
    );
    await expect(tabs.map((t) => t.slot).join()).to.equal('tab,tab,tab');
  });

  it('replaces a removed selected tab with the following tab, else the preceding one', async () => {
    const { el, tabs } = await tabsFixture();
    tabs[1].selected = true;
    await settle(el, ...tabs);
    tabs[1].remove();
    await settle(el, ...tabs);
    await expect(tabs[2].selected).to.equal(true);

    tabs[2].remove();
    await settle(el, ...tabs);
    await expect(tabs[0].selected).to.equal(true);
  });

  it('moves focus to the new selected tab when the focused tab is removed', async () => {
    const { el, tabs } = await tabsFixture();
    tabs[0].focus();
    tabs[0].remove();
    await settle(el, ...tabs);
    await expect(tabs[1].selected).to.equal(true);
    await expect(document.activeElement === tabs[1]).to.equal(true);
  });

  // Once per page (module state), so this must be the file's first nameless tablist.
  it('warns once per page when the tablist has no name', async () => {
    const warnings: unknown[][] = [];
    const original = console.warn;
    console.warn = (...args: unknown[]) => warnings.push(args);
    try {
      await tabsFixture('');
      await tabsFixture('');
      await new Promise((r) => setTimeout(r, 50));
      await expect(warnings.filter((w) => String(w[0]).includes('no name')).length).to.equal(1);
    } finally {
      console.warn = original;
    }
  });
});

describe('minnow-tabs axe', () => {
  it('passes horizontal and vertical, with disabled and icon-only tabs and a labelling heading', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <h2 id="ax-title">Product details</h2>
      ${markup(
        'labelledby="ax-title"',
        `<minnow-tab slot="tab">Overview</minnow-tab>
        <minnow-tab slot="tab" label="Specs"><span aria-hidden="true">*</span></minnow-tab>
        <minnow-tab slot="tab" disabled>Reviews</minnow-tab>`,
      )}
      ${markup('label="Settings" orientation="vertical" activation="manual"')}`;
    await settle(...wrapper.querySelectorAll('minnow-tabs, minnow-tab, minnow-tab-panel'));
    await expect(wrapper).to.be.accessible();
  });
});

/** A short label for the focused element: a tab's text, or an id, or a tag name. */
function focused(): string {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body) return 'body';
  if (el instanceof MinnowTab) return `tab:${el.textContent.trim()}`;
  if (el instanceof MinnowTabPanel) return `panel:${el.textContent.trim().slice(0, 12)}`;
  return el.id || el.localName;
}

const press = (key: string) => sendKeys({ press: key });

describe('minnow-tabs keyboard table', () => {
  it('Right and Left move and select in automatic mode, wrapping at the ends', async () => {
    const { el, tabs, panels } = await tabsFixture();
    const log = recordSelects(el);
    tabs[0].focus();
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Specs');
    await expect(selectedStates(tabs)).to.equal('false,true,false');
    await expect(shown(panels)).to.equal('false,true,false');
    await press('ArrowRight');
    await press('ArrowRight'); // wraps to the first
    await expect(focused()).to.equal('tab:Overview');
    await press('ArrowLeft'); // wraps to the last
    await expect(focused()).to.equal('tab:Reviews');
    await expect(selectedStates(tabs)).to.equal('false,false,true');
    await expect(log.slice(0, 2).join()).to.equal('1:minnow-before-select,1:minnow-select');
    await expect(tabs.map((t) => t.getAttribute('tabindex')).join()).to.equal('-1,-1,0');
  });

  it('Home and End move to the first and last tab', async () => {
    const { tabs } = await tabsFixture();
    tabs[1].focus();
    await press('End');
    await expect(focused()).to.equal('tab:Reviews');
    await press('Home');
    await expect(focused()).to.equal('tab:Overview');
    await expect(selectedStates(tabs)).to.equal('true,false,false');
  });

  it('follows reading direction in RTL: Left moves to the next tab', async () => {
    const { el, tabs } = await tabsFixture();
    el.setAttribute('dir', 'rtl');
    tabs[0].focus();
    await press('ArrowLeft');
    await expect(focused()).to.equal('tab:Specs');
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Overview');
  });

  it('a horizontal tablist leaves Up and Down to the page', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="block-size: 300vh"></div>`);
    wrapper.innerHTML = markup();
    const el = wrapper.querySelector('minnow-tabs')!;
    const tabs = [...el.querySelectorAll('minnow-tab')];
    await settle(el, ...tabs);
    tabs[0].focus();
    let prevented = false;
    el.addEventListener('keydown', (e) => (prevented ||= e.defaultPrevented));
    await press('ArrowDown');
    await expect(focused()).to.equal('tab:Overview');
    await expect(prevented).to.equal(false);
  });

  it('a vertical tablist uses Down and Up, and ignores Left and Right', async () => {
    const { tabs } = await tabsFixture('label="Settings" orientation="vertical"');
    tabs[0].focus();
    await press('ArrowDown');
    await expect(focused()).to.equal('tab:Specs');
    await press('ArrowUp');
    await press('ArrowUp'); // wraps to the last
    await expect(focused()).to.equal('tab:Reviews');
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Reviews');
  });
});

describe('minnow-tabs manual activation and Enter / Space', () => {
  it('arrows only move focus; Enter selects', async () => {
    const { el, tabs } = await tabsFixture('label="Product details" activation="manual"');
    const log = recordSelects(el);
    tabs[0].focus();
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Specs');
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await expect(log.join()).to.equal('');
    await press('Enter');
    await expect(selectedStates(tabs)).to.equal('false,true,false');
    await expect(log.join()).to.equal('1:minnow-before-select,1:minnow-select');
  });

  // Asserts that Space's default (scrolling the page) is cancelled. Comparing scrollY isn't
  // reliable here: showing a different panel changes the layout, and Chromium's scroll
  // anchoring then moves the page on its own.
  it('Space selects, and its default (scrolling the page) is cancelled', async () => {
    const { el, tabs } = await tabsFixture('label="Product details" activation="manual"');
    let spacePrevented = false;
    el.addEventListener('keydown', (e) => {
      if (e.key === ' ') spacePrevented = e.defaultPrevented;
    });
    tabs[2].focus();
    await press(' ');
    await expect(tabs[2].selected).to.equal(true);
    await expect(spacePrevented).to.equal(true);
  });

  it('arrows reach a disabled tab without selecting it; Enter does nothing there', async () => {
    const { tabs } = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab">Overview</minnow-tab><minnow-tab slot="tab" disabled>Specs</minnow-tab><minnow-tab slot="tab">Reviews</minnow-tab>`,
    );
    tabs[0].focus();
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Specs');
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await press('Enter');
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await press('ArrowRight');
    await expect(selectedStates(tabs)).to.equal('false,false,true');
  });

  it('cancelling minnow-before-select during arrows still moves focus', async () => {
    const { el, tabs } = await tabsFixture();
    el.addEventListener('minnow-before-select', (e) => e.preventDefault());
    tabs[0].focus();
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Specs');
    await expect(selectedStates(tabs)).to.equal('true,false,false');
  });
});

describe('minnow-tabs Tab order and focus rules', () => {
  /** Tab (or Shift+Tab) from `start` until focus reaches `stop`; returns the stops between. */
  async function tabStops(start: HTMLElement, stop: string, back = false): Promise<string[]> {
    start.focus();
    const stops: string[] = [];
    for (let i = 0; i < 10; i++) {
      await press(back ? 'Shift+Tab' : 'Tab');
      const now = focused();
      if (now === stop || now === 'body') break;
      stops.push(now);
    }
    return stops;
  }

  async function withInputs(attrs?: string) {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" />${markup(attrs)}<input id="after" />`;
    const el = wrapper.querySelector('minnow-tabs')!;
    const tabs = [...el.querySelectorAll('minnow-tab')];
    await settle(el, ...tabs, ...el.querySelectorAll('minnow-tab-panel'));
    return { wrapper, el, tabs };
  }

  // A tab and a panel are tabindex hosts, which every engine puts in the Tab order (CLAUDE.md
  // section 5, host-role controls). The panel's link follows Safari's setting in WebKit, so it
  // is compared with a native link there.
  it('Tab enters at the selected tab, then the panel, then its content; Shift+Tab reverses', async () => {
    const { wrapper, tabs } = await withInputs();
    tabs[1].selected = true;
    await settle(...tabs);
    const native = document.createElement('a');
    native.href = '#n';
    native.textContent = 'n';
    wrapper.prepend(native);
    native.before(Object.assign(document.createElement('input'), { id: 'probe' }));
    const linksTabbable = (await tabStops(wrapper.querySelector('#probe')!, 'before')).length > 0;

    const forward = await tabStops(wrapper.querySelector('#before')!, 'after');
    await expect(forward.join()).to.equal('tab:Specs,panel:Size and wei');

    tabs[0].selected = true;
    await settle(...tabs);
    const withLink = await tabStops(wrapper.querySelector('#before')!, 'after');
    await expect(withLink.join()).to.equal(
      `tab:Overview,panel:About this p${linksTabbable ? ',a' : ''}`,
    );
    const back = await tabStops(wrapper.querySelector('#after')!, 'before', true);
    await expect(back[back.length - 1]).to.equal('tab:Overview');
  });

  it('in manual mode, Tab back into the tablist returns to the selected tab', async () => {
    const { wrapper, tabs } = await withInputs('label="Product details" activation="manual"');
    tabs[0].focus();
    await press('ArrowRight'); // focus on Specs, Overview still selected
    await press('ArrowRight'); // Reviews
    await press('Shift+Tab'); // out to #before
    await expect(focused()).to.equal('before');
    await press('Tab');
    await expect(focused()).to.equal('tab:Overview');
    await expect(wrapper.querySelectorAll('minnow-tab[tabindex="0"]').length).to.equal(1);
  });

  // Focus rules: a disabled tab stays focusable (decision E), so disabling the focused tab
  // keeps focus on it, unlike Switch, whose host leaves the Tab order when disabled.
  it('keeps focus on a tab that is disabled while focused, and the arrows still work', async () => {
    const { tabs } = await withInputs();
    tabs[1].focus();
    tabs[1].disabled = true;
    await settle(...tabs);
    await expect(focused()).to.equal('tab:Specs');
    await expect(tabs[1].getAttribute('tabindex')).to.equal('0');
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Reviews');
  });

  it('host.focus() and a click focus the tab; selecting in code never moves focus', async () => {
    const { wrapper, tabs } = await withInputs();
    const input = wrapper.querySelector<HTMLInputElement>('#after')!;
    input.focus();
    tabs[2].selected = true;
    await settle(...tabs);
    await expect(focused()).to.equal('after');
    tabs[1].focus();
    await expect(focused()).to.equal('tab:Specs');
  });
});

describe('minnow-tabs styling', () => {
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
    const still = document.createElement('style');
    still.id = 'tabs-still';
    still.textContent =
      ':root { --minnow-motion-duration-short: 0s; --minnow-motion-duration-medium: 0s; }';
    document.head.append(still);
  });

  after(() => document.getElementById('tabs-still')?.remove());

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

  function resolveColor(value: string, inside: Element = document.body): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    inside.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  const style = (el: Element) => getComputedStyle(el);
  const surface = (el: Element) => resolveColor('var(--minnow-color-surface)', el);

  it('marks the selected tab as a raised key with a 3:1 edge and stronger text, not color alone', async () => {
    const { el, tabs } = await tabsFixture();
    const selected = style(tabs[0]);
    const other = style(tabs[1]);
    const track = style(tablistOf(el)).backgroundColor;
    await expect(selected.borderBottomColor).to.equal(resolveColor('var(--minnow-color-border)'));
    await expect(selected.borderTopColor).to.equal(selected.borderBottomColor);
    await expect(parseFloat(selected.borderBottomWidth) >= 1).to.equal(true);
    await expect(contrast(selected.borderBottomColor, track) >= 3).to.equal(true);
    await expect(selected.backgroundColor).to.equal(
      resolveColor('var(--minnow-color-surface-key)'),
    );
    await expect(selected.boxShadow).not.to.equal('none');
    await expect(other.borderBottomColor).to.equal('rgba(0, 0, 0, 0)');
    await expect(other.boxShadow).to.equal('none');
    await expect(selected.color).to.equal(resolveColor('var(--minnow-color-text)'));
    await expect(other.color).to.equal(resolveColor('var(--minnow-color-text-subtle)'));
  });

  it("doesn't change a tab's width when it is selected", async () => {
    const { el, tabs } = await tabsFixture();
    const before = tabs[1].getBoundingClientRect().width;
    tabs[1].selected = true;
    await settle(el, ...tabs);
    await expect(tabs[1].getBoundingClientRect().width).to.equal(before);
  });

  for (const theme of ['light', 'dark']) {
    it(`unselected and selected text meet 4.5:1 in the ${theme} theme`, async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div data-minnow-theme=${theme}></div>`);
      wrapper.innerHTML = markup();
      const el = wrapper.querySelector('minnow-tabs')!;
      const tabs = [...el.querySelectorAll('minnow-tab')];
      await settle(el, ...tabs);
      // Each tab's text against what is behind it: the key, or the track.
      const track = style(tablistOf(el)).backgroundColor;
      await expect(contrast(style(tabs[0]).color, style(tabs[0]).backgroundColor) >= 4.5).to.equal(
        true,
      );
      await expect(contrast(style(tabs[1]).color, track) >= 4.5).to.equal(true);
      await expect(contrast(style(tabs[1]).color, surface(wrapper)) >= 4.5).to.equal(true);
    });
  }

  it('draws the tablist as a track around its tabs, as wide as the tabs', async () => {
    const { el, tabs } = await tabsFixture();
    const tablist = tablistOf(el);
    const t = style(tablist);
    await expect(t.backgroundColor).to.equal(resolveColor('var(--minnow-color-surface-raised)'));
    await expect([t.borderTopStyle, t.borderBottomStyle, t.borderLeftStyle]).to.deep.equal([
      'solid',
      'solid',
      'solid',
    ]);
    const track = tablist.getBoundingClientRect();
    const first = tabs[0].getBoundingClientRect();
    const last = tabs[tabs.length - 1].getBoundingClientRect();
    await expect(first.left - track.left >= parseFloat(t.paddingLeft)).to.equal(true);
    await expect(first.top - track.top >= parseFloat(t.paddingTop)).to.equal(true);
    await expect(track.right - last.right >= parseFloat(t.paddingRight)).to.equal(true);
    await expect(track.width < el.getBoundingClientRect().width).to.equal(true);
  });

  it('stacks the tabs in a column when vertical, in RTL too', async () => {
    const { el, tabs } = await tabsFixture('label="Settings" orientation="vertical"');
    const column = () => {
      const [a, b] = [tabs[0].getBoundingClientRect(), tabs[1].getBoundingClientRect()];
      return b.top >= a.bottom - 1 && Math.abs(a.left - b.left) < 1;
    };
    await expect(column()).to.equal(true);
    await expect(style(tablistOf(el)).borderRightStyle).to.equal('solid');
    await expect(style(tabs[0]).borderLeftWidth).to.equal(style(tabs[0]).borderRightWidth);

    el.setAttribute('dir', 'rtl');
    await settle(el);
    await expect(column()).to.equal(true);
  });

  it('component tokens win over the fallbacks', async () => {
    const { el, tabs } = await tabsFixture();
    el.style.setProperty('--minnow-tab-indicator-color', 'rgb(1, 2, 3)');
    el.style.setProperty('--minnow-tabs-border-color', 'rgb(4, 5, 6)');
    el.style.setProperty('--minnow-tab-panel-padding', '30px');
    await expect(style(tabs[0]).borderBottomColor).to.equal('rgb(1, 2, 3)');
    await expect(style(tablistOf(el)).borderBottomColor).to.equal('rgb(4, 5, 6)');
    await expect(style(el.querySelector('minnow-tab-panel')!).paddingTop).to.equal('30px');
  });

  it('meets the 24×24 CSS px minimum target size', async () => {
    const { el, tabs } = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab" label="Star"><span aria-hidden="true">*</span></minnow-tab><minnow-tab slot="tab">B</minnow-tab><minnow-tab slot="tab">C</minnow-tab>`,
    );
    el.style.setProperty('--minnow-tab-padding-block', '0px');
    el.style.setProperty('--minnow-tab-padding-inline', '0px');
    const rect = tabs[0].getBoundingClientRect();
    await expect(rect.width >= 24 && rect.height >= 24).to.equal(true);
  });

  it('hover colors an enabled tab, not a disabled one; disabled uses its color and cursor', async () => {
    const { tabs } = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab">A</minnow-tab><minnow-tab slot="tab">B</minnow-tab><minnow-tab slot="tab" disabled>C</minnow-tab>`,
    );
    await expect(style(tabs[2]).color).to.equal(resolveColor('var(--minnow-color-disabled-fg)'));
    await expect(style(tabs[2]).cursor).to.equal('not-allowed');
    if (!matchMedia('(hover: hover)').matches) return;
    const hoverBg = resolveColor('var(--minnow-color-surface-hover)');
    for (const [tab, expected] of [
      [tabs[1], hoverBg],
      [tabs[2], 'rgba(0, 0, 0, 0)'],
    ] as const) {
      const r = tab.getBoundingClientRect();
      await sendMouse({ type: 'move', position: [Math.round(r.x + 4), Math.round(r.y + 4)] });
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      await expect(style(tab).backgroundColor).to.equal(expected);
    }
    await sendMouse({ type: 'move', position: [0, 0] });
  });

  it('draws focus-visible rings on tabs and panels at 3:1 or more', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="start" />${markup()}`;
    const el = wrapper.querySelector('minnow-tabs')!;
    const tabs = [...el.querySelectorAll('minnow-tab')];
    const panel = el.querySelector('minnow-tab-panel')!;
    await settle(el, ...tabs);
    wrapper.querySelector<HTMLInputElement>('#start')!.focus();
    await press('Tab');
    await expect(tabs[0].matches(':focus-visible')).to.equal(true);
    await expect(style(tabs[0]).outlineStyle).to.equal('solid');
    await expect(contrast(style(tabs[0]).outlineColor, surface(wrapper)) >= 3).to.equal(true);
    await press('Tab');
    await expect(panel.matches(':focus-visible')).to.equal(true);
    await expect(style(panel).outlineStyle).to.equal('solid');
  });

  it('honors [hidden], and has no motion under reduced motion', async () => {
    document.getElementById('tabs-still')!.remove();
    try {
      await emulateMedia({ reducedMotion: 'reduce' });
      const { el, tabs } = await tabsFixture();
      await expect(style(tabs[0]).transitionDuration).to.equal('0s');
      el.hidden = true;
      await expect(style(el).display).to.equal('none');
    } finally {
      const still = document.createElement('style');
      still.id = 'tabs-still';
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

    it('baseline in CanvasText, bar in Highlight, disabled text in GrayText', async () => {
      const { el, tabs } = await tabsFixture(
        undefined,
        `<minnow-tab slot="tab">A</minnow-tab><minnow-tab slot="tab">B</minnow-tab><minnow-tab slot="tab" disabled>C</minnow-tab>`,
      );
      await expect(style(tablistOf(el)).borderBottomColor).to.equal(resolveColor('CanvasText'));
      await expect(style(tabs[0]).borderBottomColor).to.equal(resolveColor('Highlight'));
      await expect(style(tabs[2]).color).to.equal(resolveColor('GrayText'));
    });
  });
});

describe('minnow-tabs properties, events, and edge cases', () => {
  it('follows orientation, activation, and label set in code, firing nothing', async () => {
    const { el, tabs } = await tabsFixture();
    const log = recordSelects(el);
    el.orientation = 'vertical';
    el.label = 'Specifications';
    await settle(el);
    await expect(tablistOf(el).getAttribute('aria-orientation')).to.equal('vertical');
    await expect(tablistOf(el).getAttribute('aria-label')).to.equal('Specifications');
    tabs[0].focus();
    await press('ArrowDown');
    await expect(focused()).to.equal('tab:Specs');
    el.activation = 'manual';
    await settle(el);
    await press('ArrowDown');
    await expect(selectedStates(tabs)).to.equal('false,true,false'); // moved only
    await expect(log.join()).to.equal('1:minnow-before-select,1:minnow-select');
  });

  it('labelledby names the tablist over label; a missing ID leaves label as the name', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<h2 id="lb">Visible title</h2>${markup('label="Fallback" labelledby="lb"')}`;
    const el = wrapper.querySelector('minnow-tabs')!;
    await settle(el);
    await expect((tablistOf(el).ariaLabelledByElements ?? []).length).to.equal(1);
    el.labelledby = 'nowhere';
    await settle(el);
    await expect((tablistOf(el).ariaLabelledByElements ?? []).length).to.equal(0);
    await expect(tablistOf(el).getAttribute('aria-label')).to.equal('Fallback');
  });

  it('selection events bubble, are composed, and carry the tab; only before is cancelable', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = markup();
    const el = wrapper.querySelector('minnow-tabs')!;
    const tabs = [...el.querySelectorAll('minnow-tab')];
    await settle(el, ...tabs);
    const events: CustomEvent[] = [];
    for (const type of ['minnow-before-select', 'minnow-select']) {
      wrapper.addEventListener(type, (e) => events.push(e as CustomEvent));
    }
    tabs[2].click();
    await expect(events.map((e) => `${e.type}:${String(e.cancelable)}`).join()).to.equal(
      'minnow-before-select:true,minnow-select:false',
    );
    await expect(events.every((e) => e.bubbles && e.composed)).to.equal(true);
    await expect(events.every((e) => (e.detail as { tab: MinnowTab }).tab === tabs[2])).to.equal(
      true,
    );
  });

  it('renders start and end adornments; label wins over the content as the name', async () => {
    const { tabs } = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab" label="Inbox, 3 unread"><span slot="start" aria-hidden="true">@</span>Inbox<span slot="end">3</span></minnow-tab>
       <minnow-tab slot="tab">B</minnow-tab><minnow-tab slot="tab">C</minnow-tab>`,
    );
    const slotNames = [...tabs[0].shadowRoot!.querySelectorAll('slot')].map(
      (sl) => sl.name || 'default',
    );
    await expect(slotNames.join()).to.equal('start,default,end');
    const start = tabs[0].querySelector('[slot="start"]')!.getBoundingClientRect();
    const end = tabs[0].querySelector('[slot="end"]')!.getBoundingClientRect();
    await expect(start.width > 0 && end.width > 0 && start.x < end.x).to.equal(true);
    await expect(internalsOf(tabs[0]).ariaLabel).to.equal('Inbox, 3 unread');
  });

  it('keeps a selected tab selected when it is disabled; the user can still leave it', async () => {
    const { el, tabs } = await tabsFixture();
    tabs[0].disabled = true;
    await settle(el, ...tabs);
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await expect(internalsOf(tabs[0]).ariaDisabled).to.equal('true');
    tabs[1].click();
    await expect(selectedStates(tabs)).to.equal('false,true,false');
  });

  it('leaves an extra tab or panel unlinked, and handles no tabs at all', async () => {
    const extraTab = await tabsFixture(
      undefined,
      `<minnow-tab slot="tab">A</minnow-tab><minnow-tab slot="tab">B</minnow-tab><minnow-tab slot="tab">C</minnow-tab><minnow-tab slot="tab">D</minnow-tab>`,
    );
    await expect((internalsOf(extraTab.tabs[3]).ariaControlsElements ?? []).length).to.equal(0);

    const empty = await fixture<MinnowTabs>(html`<minnow-tabs label="Empty"></minnow-tabs>`);
    await settle(empty);
    await expect(empty.selectedIndex).to.equal(-1);
  });

  it('coordinates only its own tabs when nested in a panel', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <minnow-tabs label="Outer" id="outer">
        <minnow-tab slot="tab">O1</minnow-tab><minnow-tab slot="tab">O2</minnow-tab>
        <minnow-tab-panel>
          <minnow-tabs label="Inner" id="inner">
            <minnow-tab slot="tab">I1</minnow-tab><minnow-tab slot="tab">I2</minnow-tab>
            <minnow-tab-panel>i1</minnow-tab-panel><minnow-tab-panel>i2</minnow-tab-panel>
          </minnow-tabs>
        </minnow-tab-panel>
        <minnow-tab-panel>o2</minnow-tab-panel>
      </minnow-tabs>`;
    const outer = wrapper.querySelector<MinnowTabs>('#outer')!;
    const inner = wrapper.querySelector<MinnowTabs>('#inner')!;
    await settle(outer, inner, ...wrapper.querySelectorAll('minnow-tab, minnow-tab-panel'));
    const innerTabs = [...inner.querySelectorAll('minnow-tab')];
    innerTabs[0].focus();
    await press('ArrowRight');
    await expect(inner.selectedIndex).to.equal(1);
    await expect(outer.selectedIndex).to.equal(0);
    await expect(focused()).to.equal('tab:I2');
  });

  it('keeps working when removed and added again', async () => {
    const { wrapper, el, tabs } = await tabsFixture();
    el.remove();
    wrapper.append(el);
    tabs[2].selected = true;
    await settle(el, ...tabs);
    await expect(selectedStates(tabs)).to.equal('false,false,true');
    tabs[2].focus();
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Overview');
  });

  it("fields in hidden panels still belong to the page's form", async () => {
    const form = await fixture<HTMLFormElement>(html`<form></form>`);
    form.innerHTML = `
      <minnow-tabs label="Profile">
        <minnow-tab slot="tab">Name</minnow-tab><minnow-tab slot="tab">Address</minnow-tab>
        <minnow-tab-panel><input name="name" value="Ada" /></minnow-tab-panel>
        <minnow-tab-panel><input name="city" value="Oslo" /></minnow-tab-panel>
      </minnow-tabs>`;
    await settle(form.querySelector('minnow-tabs')!);
    await expect(JSON.stringify([...new FormData(form)])).to.equal(
      '[["name","Ada"],["city","Oslo"]]',
    );
  });
});

describe('minnow-tabs veto, modifiers, and unknown values', () => {
  it('cancelling a tab click, on the tab or the document, selects nothing', async () => {
    const { el, tabs } = await tabsFixture();
    const log = recordSelects(el);
    const cancel = (e: Event) => e.preventDefault();
    tabs[1].addEventListener('click', cancel, { once: true });
    tabs[1].click();
    document.addEventListener('click', cancel, { once: true });
    tabs[2].click();
    await settle(el);
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await expect(log.join()).to.equal('');
  });

  it('a click selects by the time click() returns; tab listeners read the state before it', async () => {
    const { el, tabs } = await tabsFixture();
    let seen = '';
    tabs[1].addEventListener('click', () => (seen = String(tabs[1].selected)), { once: true });
    tabs[1].click();
    await expect(seen).to.equal('false');
    await expect(el.selectedIndex).to.equal(1);
  });

  it('a click whose propagation stopped at the tab selects nothing', async () => {
    const { el, tabs } = await tabsFixture();
    const log = recordSelects(el);
    tabs[1].addEventListener('click', (e) => e.stopPropagation(), { once: true });
    tabs[1].click();
    await settle(el);
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await expect(log.join()).to.equal('');
  });

  it('a key the page cancelled is left alone', async () => {
    const { el, tabs } = await tabsFixture();
    const log = recordSelects(el);
    tabs[0].focus();
    const cancel = (e: Event) => e.preventDefault();
    tabs[0].addEventListener('keydown', cancel);
    await press('ArrowRight');
    await press('Enter');
    tabs[0].removeEventListener('keydown', cancel);
    await expect(focused()).to.equal('tab:Overview');
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await expect(log.join()).to.equal('');
  });

  it('Shift with an arrow is left alone', async () => {
    const { el, tabs } = await tabsFixture();
    const log = recordSelects(el);
    tabs[0].focus();
    const seen: string[] = [];
    el.addEventListener('keydown', (e) => seen.push(String(e.defaultPrevented)));
    await press('Shift+ArrowRight');
    await expect(focused()).to.equal('tab:Overview');
    await expect(selectedStates(tabs)).to.equal('true,false,false');
    await expect(log.join()).to.equal('');
    await expect(seen.includes('true')).to.equal(false); // Shift's own keydown, then the arrow's
  });

  it('an unknown orientation or activation reads as the default and warns once each', async () => {
    const warnings: string[] = [];
    const warn = console.warn;
    console.warn = (...args: unknown[]) => warnings.push(args.join(' '));
    resetVariantWarnings();
    try {
      const { el, tabs } = await tabsFixture('label="T" orientation="Vertical" activation="bogus"');
      await expect(el.orientation).to.equal('horizontal');
      await expect(el.activation).to.equal('automatic');
      await expect(el.getAttribute('orientation')).to.equal('horizontal');
      await expect(tablistOf(el).hasAttribute('aria-orientation')).to.equal(false);
      await expect(getComputedStyle(tablistOf(el)).flexDirection).to.equal('row');
      tabs[0].focus();
      await press('ArrowDown'); // horizontal: left to the page
      await expect(focused()).to.equal('tab:Overview');
      await press('ArrowRight'); // and automatic: moves and selects
      await expect(focused()).to.equal('tab:Specs');
      await expect(selectedStates(tabs)).to.equal('false,true,false');
      await expect(warnings.filter((w) => w.includes('minnow-tabs')).length).to.equal(2);
      await expect(warnings.some((w) => w.includes('unknown orientation "Vertical"'))).to.equal(
        true,
      );
      await expect(warnings.some((w) => w.includes('unknown activation "bogus"'))).to.equal(true);
    } finally {
      console.warn = warn;
      resetVariantWarnings();
    }
  });

  it('an unknown orientation set in code keeps keys, layout, and aria-orientation horizontal', async () => {
    const { el, tabs } = await tabsFixture();
    (el as unknown as { orientation: string }).orientation = 'Vertical';
    await settle(el);
    await expect(tablistOf(el).hasAttribute('aria-orientation')).to.equal(false);
    await expect(getComputedStyle(tablistOf(el)).flexDirection).to.equal('row');
    tabs[0].focus();
    await press('ArrowDown');
    await expect(focused()).to.equal('tab:Overview');
    await press('ArrowRight');
    await expect(focused()).to.equal('tab:Specs');
  });
});

describe('minnow-tabs axe, more variants', () => {
  // Tabs paint no background of their own: like text, they sit on the page's surface, so the
  // dark-theme wrapper gets the dark surface and text color a dark page would have.
  it('passes in the dark theme, right to left, manual, and nested', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <div data-minnow-theme="dark" style="background: var(--minnow-color-surface); color: var(--minnow-color-text)">
        ${markup('label="Dark"')}
      </div>
      <div dir="rtl" lang="ar">${markup('label="RTL" activation="manual"')}</div>
      <minnow-tabs label="Outer">
        <minnow-tab slot="tab">O1</minnow-tab><minnow-tab slot="tab">O2</minnow-tab>
        <minnow-tab-panel>${markup('label="Inner"')}</minnow-tab-panel>
        <minnow-tab-panel>o2</minnow-tab-panel>
      </minnow-tabs>`;
    await settle(...wrapper.querySelectorAll('minnow-tabs, minnow-tab, minnow-tab-panel'));
    await expect(wrapper).to.be.accessible();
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

describe('minnow-tabs inserted and painted (slotchange audit)', () => {
  it('selects the first tab synchronously on insertion, and shows its panel in the first paint', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-tabs label="T"><minnow-tab slot="tab">A</minnow-tab><minnow-tab slot="tab">B</minnow-tab>
      <minnow-tab-panel>One</minnow-tab-panel><minnow-tab-panel>Two</minnow-tab-panel></minnow-tabs>`;
    const el = wrapper.querySelector('minnow-tabs')!;
    const synchronous = el.selectedIndex;
    const state = await beforeFirstPaint(() => {
      const tabs = [...el.querySelectorAll('minnow-tab')].map((t) => t.getAttribute('tabindex'));
      const panels = [...el.querySelectorAll('minnow-tab-panel')].map((p) =>
        String(p.matches(':state(selected)')),
      );
      return `${tabs.join('/')} ${panels.join('/')}`;
    });
    await expect([synchronous, state].join(' ')).to.equal('0 0/-1 true/false');
  });
});
