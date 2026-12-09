import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { MinnowToolbar } from './toolbar.js';
import '../button/button.js';
import '../checkbox/checkbox.js';
import '../switch/switch.js';
import '../radio-group/radio-group.js';
import '../menu-button/menu-button.js';
import '../select/select.js';
import '../input/input.js';
import '../spinbutton/spinbutton.js';
import '../slider/slider.js';
import '../copy-button/copy-button.js';
import type { MinnowRadioGroup } from '../radio-group/radio-group.js';
import type { MinnowMenuButton } from '../menu-button/menu-button.js';
import type { MinnowSelect } from '../select/select.js';
import type { MinnowInput } from '../input/input.js';
import type { MinnowSpinbutton } from '../spinbutton/spinbutton.js';
import type { MinnowSlider } from '../slider/slider.js';
import type { MinnowSwitch } from '../switch/switch.js';

// Sizes come from tokens: without them some controls have no size (CLAUDE.md 5, testing row).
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

type WithInternals = { internals: ElementInternals };
const internalsOf = (el: Element) => (el as unknown as WithInternals).internals;
const ids = (els: readonly Element[] | null | undefined) => (els ?? []).map((e) => e.id).join();

/** Renders markup in a wrapper and returns its first toolbar, rendered. */
async function toolbar(markup: string): Promise<MinnowToolbar> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-toolbar')!;
  await el.updateComplete;
  return el;
}

const THREE = `<minnow-toolbar label="Format">
  <minnow-button toggle>Bold</minnow-button>
  <minnow-button toggle>Italic</minnow-button>
  <minnow-button toggle>Underline</minnow-button>
</minnow-toolbar>`;

describe('minnow-toolbar', () => {
  it('registers, renders its base, and starts horizontal with the toolbar role', async () => {
    const el = await toolbar(THREE);
    await expect(customElements.get('minnow-toolbar') === MinnowToolbar).to.equal(true);
    await expect(el.shadowRoot?.querySelector('[part="base"] slot') !== null).to.equal(true);
    await expect(`${el.orientation} ${el.getAttribute('orientation')}`).to.equal(
      'horizontal horizontal',
    );
  });
});

describe('minnow-toolbar semantics', () => {
  it('the toolbar role on the host, through ElementInternals', async () => {
    const el = await toolbar(THREE);
    await expect(internalsOf(el).role).to.equal('toolbar');
  });

  it('label names it (aria-label through internals)', async () => {
    const el = await toolbar(THREE);
    const i = internalsOf(el);
    await expect(`${i.ariaLabel} [${ids(i.ariaLabelledByElements)}]`).to.equal('Format []');
  });

  it('labelledby names it by element reflection and wins over label', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<h2 id="tools">Drawing tools</h2>
      <minnow-toolbar labelledby="tools" label="Ignored"><button>Pen</button></minnow-toolbar>`;
    const el = wrapper.querySelector('minnow-toolbar')!;
    await el.updateComplete;
    const i = internalsOf(el);
    await expect(`${i.ariaLabel} [${ids(i.ariaLabelledByElements)}]`).to.equal('null [tools]');
    // An ID that matches nothing: label again.
    el.labelledby = 'missing';
    await el.updateComplete;
    await expect(`${i.ariaLabel} [${ids(i.ariaLabelledByElements)}]`).to.equal('Ignored []');
  });

  it('labelledby resolves in the toolbar’s own tree (a shadow root)', async () => {
    const host = await fixture<HTMLDivElement>(html`<div></div>`);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<span id="t">Inside</span><minnow-toolbar labelledby="t"></minnow-toolbar>`;
    const el = root.querySelector('minnow-toolbar')!;
    await el.updateComplete;
    await expect(ids(internalsOf(el).ariaLabelledByElements)).to.equal('t');
  });

  it('no name without label or labelledby', async () => {
    const el = await toolbar(`<minnow-toolbar><button>A</button></minnow-toolbar>`);
    const i = internalsOf(el);
    await expect(`${i.ariaLabel} ${i.ariaLabelledByElements === null}`).to.equal('null true');
  });

  it('aria-orientation: vertical only when vertical (horizontal is the role’s default)', async () => {
    const el = await toolbar(THREE);
    await expect(internalsOf(el).ariaOrientation).to.equal(null);
    el.orientation = 'vertical';
    await el.updateComplete;
    await expect(`${internalsOf(el).ariaOrientation} ${el.getAttribute('orientation')}`).to.equal(
      'vertical vertical',
    );
    el.orientation = 'horizontal';
    await el.updateComplete;
    await expect(internalsOf(el).ariaOrientation).to.equal(null);
  });

  it('no role or aria-* attributes on the host', async () => {
    const el = await toolbar(THREE);
    el.orientation = 'vertical';
    await el.updateComplete;
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('the controls keep their own semantics; no ARIA in the shadow root but the hidden toggle', async () => {
    const el = await toolbar(THREE);
    const toggle = el.shadowRoot!.querySelector<HTMLButtonElement>('[part="toggle"]')!;
    const shadowAria = [...el.shadowRoot!.querySelectorAll('*')]
      .filter((e) => e !== toggle && !toggle.contains(e))
      .flatMap((e) => e.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-')));
    await expect(`${shadowAria.join()}|${toggle.hidden}`).to.equal('|true');
    const inner = el.querySelector('minnow-button')!.shadowRoot!.querySelector('button')!;
    await expect(inner.getAttribute('aria-pressed')).to.equal('false');
  });
});

describe('minnow-toolbar axe', () => {
  const variants: Array<[string, string]> = [
    ['Minnow buttons, label', THREE],
    [
      'labelledby, native controls, separator',
      `<h2 id="t">Editor</h2><minnow-toolbar labelledby="t">
        <button type="button" aria-pressed="false">Bold</button>
        <div role="separator"></div>
        <a href="#help">Help</a>
        <minnow-checkbox label="Spell check"></minnow-checkbox>
      </minnow-toolbar>`,
    ],
    [
      'vertical, grouped',
      `<minnow-toolbar label="Tools" orientation="vertical">
        <div><minnow-button>Pen</minnow-button><minnow-button>Brush</minnow-button></div>
        <div><minnow-button>Erase</minnow-button></div>
      </minnow-toolbar>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await toolbar(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }
});

/**
 * What has focus, named by the nearest `id` (through shadow roots), with the inner radio's value
 * when it is a radio: "rg:c".
 */
function focused(): string {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  if (!a || a === document.body) return 'body';
  const radio = a instanceof HTMLInputElement && a.type === 'radio' ? `:${a.value}` : '';
  // The nearest light-DOM id: ids inside shadow roots are the controls' own.
  for (let n: Node | null = a; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
    if (n instanceof Element && n.id && n.getRootNode() === document) return n.id + radio;
  }
  return a.localName;
}

/** Focuses the element with `id` (its `focus()`), presses each key, and returns focus after each. */
async function press(id: string, keys: string[]): Promise<string> {
  (document.getElementById(id) as HTMLElement).focus();
  const out: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await new Promise((r) => requestAnimationFrame(r));
    out.push(focused());
  }
  return out.join(' ');
}

/** Whether this engine tabs to a native button (Safari's defaults don't; CLAUDE.md 5, Button row). */
async function buttonTabbable(): Promise<boolean> {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div><input id="p0" /><button id="p1">B</button></div>`,
  );
  wrapper.querySelector<HTMLInputElement>('#p0')!.focus();
  await sendKeys({ press: 'Tab' });
  const tabbable = document.activeElement?.id === 'p1';
  wrapper.remove();
  return tabbable;
}

const BUTTONS = `<input id="before" aria-label="before" />
<minnow-toolbar id="tb" label="Format">
  <minnow-button id="b1" toggle>Bold</minnow-button>
  <button id="b2" type="button">Italic</button>
  <minnow-button id="b3">Underline</minnow-button>
</minnow-toolbar>
<input id="after" aria-label="after" />`;

const tabindexes = (el: MinnowToolbar) =>
  el.items.map((i) => `${i.id}=${i.getAttribute('tabindex')}`).join(' ');

describe('minnow-toolbar roving tabindex', () => {
  it('items: every control at any depth, not separators, not inside another control', async () => {
    const el = await toolbar(`<minnow-toolbar label="T">
      <div><minnow-button id="a">A</minnow-button><a id="l" href="#x">Link</a></div>
      <div role="separator" tabindex="-1"></div>
      <minnow-menu-button id="m" label="More"><minnow-menu-item>One</minnow-menu-item></minnow-menu-button>
      <minnow-radio-group id="r" label="R"><minnow-radio value="1">1</minnow-radio></minnow-radio-group>
      <minnow-toolbar id="inner" label="Inner"><button id="nested">N</button></minnow-toolbar>
      <input id="i" aria-label="i" />
    </minnow-toolbar>`);
    await expect(el.items.map((i) => i.id).join()).to.equal('a,l,m,r,i');
  });

  it('one stop: tabindex 0 on the first enabled control, -1 on the rest', async () => {
    const el = await toolbar(BUTTONS);
    await expect(tabindexes(el)).to.equal('b1=0 b2=-1 b3=-1');
  });

  it('Tab: into the first control, then out; Shift+Tab back to the last focused one', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = BUTTONS;
    const el = wrapper.querySelector('minnow-toolbar')!;
    await el.updateComplete;
    if (!(await buttonTabbable())) {
      // Safari's defaults: buttons aren't Tab stops, natively or here.
      return;
    }
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    const first = focused();
    await sendKeys({ press: 'ArrowRight' });
    await sendKeys({ press: 'ArrowRight' });
    await sendKeys({ press: 'Tab' });
    const out = focused();
    await sendKeys({ press: 'Shift+Tab' });
    await expect([first, out, focused()].join()).to.equal('b1,after,b3');
    await expect(tabindexes(el)).to.equal('b1=-1 b2=-1 b3=0');
  });

  it('Right and Left move between controls and wrap', async () => {
    await toolbar(BUTTONS);
    await expect(await press('b1', ['ArrowRight', 'ArrowRight', 'ArrowRight'])).to.equal(
      'b2 b3 b1',
    );
    await expect(await press('b1', ['ArrowLeft', 'ArrowLeft'])).to.equal('b3 b2');
  });

  it('Home and End go to the first and last controls', async () => {
    await toolbar(BUTTONS);
    await expect(await press('b2', ['End', 'Home'])).to.equal('b3 b1');
  });

  it('right-to-left: Left is the next control, Right the previous', async () => {
    const el = await toolbar(BUTTONS);
    el.dir = 'rtl';
    await expect(await press('b1', ['ArrowLeft', 'ArrowRight', 'ArrowRight'])).to.equal('b2 b1 b3');
  });

  it('horizontal: Up and Down are left alone (not canceled)', async () => {
    const el = await toolbar(BUTTONS);
    let prevented = '';
    el.addEventListener('keydown', (e) => (prevented += e.defaultPrevented ? 'y' : 'n'));
    await expect(await press('b1', ['ArrowDown', 'ArrowUp'])).to.equal('b1 b1');
    // The host's own listener runs first; record after it with a window listener instead.
    const seen: boolean[] = [];
    const record = (e: KeyboardEvent) => seen.push(e.defaultPrevented);
    window.addEventListener('keydown', record);
    await press('b1', ['ArrowDown', 'ArrowRight']);
    window.removeEventListener('keydown', record);
    await expect(seen.join()).to.equal('false,true');
  });

  it('vertical: Down and Up move; Left and Right are left alone', async () => {
    const el = await toolbar(BUTTONS);
    el.orientation = 'vertical';
    await el.updateComplete;
    await expect(await press('b1', ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp'])).to.equal(
      'b2 b3 b1 b3',
    );
    await expect(await press('b1', ['ArrowRight', 'ArrowLeft'])).to.equal('b1 b1');
  });

  it('keys with a modifier are left alone', async () => {
    await toolbar(BUTTONS);
    await expect(
      await press('b1', ['Shift+ArrowRight', 'Control+ArrowRight', 'Alt+ArrowRight']),
    ).to.equal('b1 b1 b1');
  });

  it('disabled controls are skipped; a stop that turns disabled moves on', async () => {
    const el = await toolbar(BUTTONS);
    const b2 = document.getElementById('b2') as HTMLButtonElement;
    b2.disabled = true;
    await expect(await press('b1', ['ArrowRight'])).to.equal('b3');
    const b1 = el.querySelector('minnow-button')!;
    b1.focus();
    await sendKeys({ press: 'ArrowRight' }); // b3 is the stop now
    (document.getElementById('b3') as HTMLElement & { disabled: boolean }).disabled = true;
    await new Promise((r) => setTimeout(r));
    await expect(tabindexes(el)).to.equal('b1=0 b2=-1 b3=-1');
  });

  it('focus() goes to the stop: the control that last had focus', async () => {
    const el = await toolbar(BUTTONS);
    el.focus();
    await expect(focused()).to.equal('b1');
    await press('b1', ['End']);
    (document.getElementById('before') as HTMLElement).focus();
    el.focus();
    await expect(focused()).to.equal('b3');
  });

  it('a focused control removed: focus moves to the one now in its place, or the last', async () => {
    const el = await toolbar(BUTTONS);
    await press('b1', ['ArrowRight']);
    document.getElementById('b2')!.remove();
    await new Promise((r) => setTimeout(r));
    await expect(focused()).to.equal('b3');
    document.getElementById('b3')!.remove();
    await new Promise((r) => setTimeout(r));
    await expect(focused()).to.equal('b1');
    await expect(tabindexes(el)).to.equal('b1=0');
  });

  it('controls added later join; a control that leaves gets its own tabindex back', async () => {
    const el = await toolbar(BUTTONS);
    const extra = document.createElement('button');
    extra.id = 'b4';
    extra.textContent = 'Strike';
    el.append(extra);
    await new Promise((r) => setTimeout(r));
    await expect(tabindexes(el)).to.equal('b1=0 b2=-1 b3=-1 b4=-1');
    const b2 = document.getElementById('b2')!;
    document.body.append(b2);
    await new Promise((r) => setTimeout(r));
    await expect(b2.hasAttribute('tabindex')).to.equal(false);
    b2.remove();
  });

  it('separators and plain text are not stops', async () => {
    await toolbar(`<minnow-toolbar label="T"><button id="x1">A</button>
      <span role="separator"></span><span>Text</span><button id="x2">B</button></minnow-toolbar>`);
    await expect(await press('x1', ['ArrowRight'])).to.equal('x2');
  });
});

describe('minnow-toolbar with Minnow controls', () => {
  it('Switch: the toolbar sets its tabindex, and toggling doesn’t reset it', async () => {
    const el = await toolbar(`<minnow-toolbar label="T"><button id="s0">A</button>
      <minnow-switch id="sw" label="Wrap"></minnow-switch></minnow-toolbar>`);
    const sw = el.querySelector<MinnowSwitch>('minnow-switch')!;
    await expect(sw.getAttribute('tabindex')).to.equal('-1');
    sw.click();
    await sw.updateComplete;
    await expect(sw.getAttribute('tabindex')).to.equal('-1');
    await expect(await press('s0', ['ArrowRight', 'ArrowRight'])).to.equal('sw s0');
    document.body.append(sw);
    await new Promise((r) => setTimeout(r));
    await sw.updateComplete;
    await expect(sw.getAttribute('tabindex')).to.equal('0');
    sw.remove();
  });

  const ALIGN = `<minnow-toolbar label="T">
    <button id="bold">Bold</button>
    <minnow-radio-group id="rg" label="Align" hide-label orientation="horizontal">
      <minnow-radio value="l" checked>Left</minnow-radio>
      <minnow-radio value="c">Center</minnow-radio>
      <minnow-radio value="r" disabled>Right</minnow-radio>
      <minnow-radio value="j">Justify</minnow-radio>
    </minnow-radio-group>
    <button id="copy">Copy</button>
  </minnow-toolbar>`;

  it('Radio Group: Right goes through each radio (skipping disabled), then on', async () => {
    const el = await toolbar(ALIGN);
    const rg = el.querySelector<MinnowRadioGroup>('minnow-radio-group')!;
    await expect(
      await press('bold', ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']),
    ).to.equal('rg:l rg:c rg:j copy rg:j');
    await expect(rg.value).to.equal('l'); // moving doesn't check
  });

  it('Radio Group: Down and Up move between its radios without checking, wrapping', async () => {
    const el = await toolbar(ALIGN);
    const rg = el.querySelector<MinnowRadioGroup>('minnow-radio-group')!;
    await expect(await press('rg', ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp'])).to.equal(
      'rg:c rg:j rg:l rg:j',
    );
    await expect(rg.value).to.equal('l');
  });

  it('Radio Group: Space and Enter check the focused radio, with input and change', async () => {
    const el = await toolbar(ALIGN);
    const rg = el.querySelector<MinnowRadioGroup>('minnow-radio-group')!;
    const events: string[] = [];
    rg.addEventListener('input', () => events.push(`i${rg.value}`));
    rg.addEventListener('change', () => events.push(`c${rg.value}`));
    await press('rg', ['ArrowDown', 'Space']);
    await expect(rg.value).to.equal('c');
    await press('rg', ['ArrowDown', 'Enter']);
    await expect(`${rg.value} ${events.join()}`).to.equal('j ic,cc,ij,cj');
  });

  it('Radio Group: the roving tabindex is on its radios, never on its host', async () => {
    const el = await toolbar(ALIGN);
    const rg = el.querySelector<MinnowRadioGroup>('minnow-radio-group')!;
    const radios = () =>
      [...rg.shadowRoot!.querySelectorAll('input')].map((i) => i.getAttribute('tabindex')).join();
    await expect(`${rg.hasAttribute('tabindex')} ${radios()}`).to.equal('false -1,-1,-1,-1');
    await press('bold', ['ArrowRight']);
    await expect(`${rg.hasAttribute('tabindex')} ${radios()} ${focused()}`).to.equal(
      'false ,,, rg:l',
    );
  });

  it('Radio Group: back outside a toolbar, its own keys return (move and check)', async () => {
    const el = await toolbar(ALIGN);
    const rg = el.querySelector<MinnowRadioGroup>('minnow-radio-group')!;
    const wrapper = el.parentElement!;
    wrapper.append(rg);
    await new Promise((r) => setTimeout(r));
    rg.focus();
    await sendKeys({ press: 'ArrowRight' });
    await expect(`${rg.value} ${rg.hasAttribute('tabindex')}`).to.equal('c false');
  });

  it('Menu Button: Down opens its menu; the toolbar leaves the open menu’s keys alone', async () => {
    const el = await toolbar(`<minnow-toolbar label="T"><button id="m0">A</button>
      <minnow-menu-button id="mb" label="Font"><minnow-menu-item id="serif">Serif</minnow-menu-item>
      <minnow-menu-item id="sans">Sans</minnow-menu-item></minnow-menu-button>
      <button id="m2">B</button></minnow-toolbar>`);
    const mb = el.querySelector<MinnowMenuButton>('minnow-menu-button')!;
    await expect(await press('mb', ['ArrowDown', 'ArrowRight', 'ArrowLeft'])).to.equal(
      'serif serif serif',
    );
    await expect(mb.open).to.equal(true);
    await sendKeys({ press: 'Escape' });
    await mb.updateComplete;
    await expect(await press('mb', ['ArrowRight'])).to.equal('m2');
  });

  it('Menu Button in a vertical toolbar: Down moves on instead of opening', async () => {
    const el = await toolbar(`<minnow-toolbar label="T" orientation="vertical">
      <minnow-menu-button id="mb" label="Font"><minnow-menu-item>Serif</minnow-menu-item></minnow-menu-button>
      <button id="m2">B</button></minnow-toolbar>`);
    const mb = el.querySelector<MinnowMenuButton>('minnow-menu-button')!;
    await expect(await press('mb', ['ArrowDown'])).to.equal('m2');
    await expect(mb.open).to.equal(false);
  });

  it('Select: closed, Right moves on and Home stays (it opens the list)', async () => {
    const el = await toolbar(`<minnow-toolbar label="T"><button id="s1">A</button>
      <minnow-select id="se" label="Zoom" hide-label><minnow-option>100%</minnow-option>
      <minnow-option>200%</minnow-option></minnow-select><button id="s3">B</button></minnow-toolbar>`);
    const se = el.querySelector<MinnowSelect>('minnow-select')!;
    await expect(await press('se', ['ArrowRight'])).to.equal('s3');
    await press('se', ['Home']);
    await expect(`${focused()} ${se.open}`).to.equal('se true');
    await sendKeys({ press: 'ArrowRight' });
    await expect(`${focused()} ${se.open}`).to.equal('se true');
    await sendKeys({ press: 'Escape' });
  });

  it('Select in a vertical toolbar: Down moves on without opening', async () => {
    const el = await toolbar(`<minnow-toolbar label="T" orientation="vertical">
      <minnow-select id="se" label="Zoom" hide-label><minnow-option>100%</minnow-option></minnow-select>
      <button id="s3">B</button></minnow-toolbar>`);
    const se = el.querySelector<MinnowSelect>('minnow-select')!;
    await expect(await press('se', ['ArrowDown'])).to.equal('s3');
    await expect(se.open).to.equal(false);
  });

  it('Input: Left and Right edit until the caret reaches an edge; Home and End stay', async () => {
    const el = await toolbar(`<minnow-toolbar label="T"><button id="i0">A</button>
      <minnow-input id="in" label="Find" hide-label value="ab"></minnow-input>
      <button id="i2">B</button></minnow-toolbar>`);
    const input = el.querySelector<MinnowInput>('minnow-input')!;
    await press('in', ['End']);
    await expect(`${focused()} ${input.selectionStart}`).to.equal('in 2');
    await expect(await press('in', ['ArrowRight'])).to.equal('i2');
    await press('in', ['Home']);
    await expect(await press('in', [])).to.equal('');
    input.focus();
    input.selectionStart = 1;
    input.selectionEnd = 1;
    await sendKeys({ press: 'ArrowLeft' });
    await expect(`${focused()} ${input.selectionStart}`).to.equal('in 0');
    await sendKeys({ press: 'ArrowLeft' });
    await expect(focused()).to.equal('i0');
  });

  it('Spinbutton: Left and Right move on; Up steps; Home stays', async () => {
    const el = await toolbar(`<minnow-toolbar label="T"><button id="p0">A</button>
      <minnow-spinbutton id="sp" label="Size" hide-label value="5" min="1" max="9"></minnow-spinbutton>
      <button id="p2">B</button></minnow-toolbar>`);
    const sp = el.querySelector<MinnowSpinbutton>('minnow-spinbutton')!;
    await press('sp', ['ArrowUp', 'Home']);
    await expect(`${focused()} ${sp.value}`).to.equal('sp 1');
    await expect(await press('sp', ['ArrowRight'])).to.equal('p2');
  });

  it('Spinbutton in a vertical toolbar: Down moves on without stepping', async () => {
    const el = await toolbar(`<minnow-toolbar label="T" orientation="vertical">
      <minnow-spinbutton id="sp" label="Size" hide-label value="5"></minnow-spinbutton>
      <button id="p2">B</button></minnow-toolbar>`);
    const sp = el.querySelector<MinnowSpinbutton>('minnow-spinbutton')!;
    await expect(await press('sp', ['ArrowDown'])).to.equal('p2');
    await expect(sp.value).to.equal(5);
  });

  it('Slider: keeps Left, Right, Home, End; in a vertical toolbar Down moves on', async () => {
    const el = await toolbar(`<minnow-toolbar label="T"><button id="l0">A</button>
      <minnow-slider id="sl" label="Opacity" hide-label value="50"></minnow-slider>
      <button id="l2">B</button></minnow-toolbar>`);
    const sl = el.querySelector<MinnowSlider>('minnow-slider')!;
    await press('sl', ['ArrowRight', 'End']);
    await expect(`${focused()} ${sl.value}`).to.equal('sl 100');
    el.orientation = 'vertical';
    await el.updateComplete;
    await expect(await press('sl', ['ArrowDown'])).to.equal('l2');
    await expect(sl.value).to.equal(100);
  });

  it('native text field: same edge rule; native checkbox: the toolbar’s keys', async () => {
    await toolbar(`<minnow-toolbar label="T"><input id="n0" type="checkbox" aria-label="c" />
      <input id="n1" aria-label="t" value="x" /><button id="n2">B</button></minnow-toolbar>`);
    await expect(await press('n0', ['ArrowRight'])).to.equal('n1');
    const field = document.getElementById('n1') as HTMLInputElement;
    field.setSelectionRange(0, 0);
    await sendKeys({ press: 'ArrowRight' });
    await expect(`${focused()} ${field.selectionStart}`).to.equal('n1 1');
    await sendKeys({ press: 'ArrowRight' });
    await expect(focused()).to.equal('n2');
  });
});

describe('minnow-toolbar styling', () => {
  afterEach(async () => {
    await emulateMedia({ forcedColors: 'none' }).catch(() => undefined);
  });

  /** Resolves a CSS color keyword (e.g. a system color) to its computed value. */
  function resolveColor(value: string): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  const base = (el: MinnowToolbar) =>
    getComputedStyle(el.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!);

  const SEPARATED = `<minnow-toolbar label="T">
    <button id="q1">A</button><div id="sep" role="separator"></div><button id="q2">B</button>
  </minnow-toolbar>`;

  it('a wrapping band: raised surface, 4px gap, 4px / 8px padding, no border, rounded (decision L)', async () => {
    const el = await toolbar(SEPARATED);
    const s = base(el);
    await expect(
      [s.display, s.flexDirection, s.flexWrap, s.columnGap, s.paddingTop, s.paddingLeft].join(),
    ).to.equal('flex,row,wrap,4px,4px,8px');
    await expect(`${s.borderTopWidth}|${s.backgroundColor}`).to.equal(
      `0px|${resolveColor('var(--minnow-color-surface-raised)')}`,
    );
    await expect(Number.parseFloat(s.borderTopLeftRadius) > 0).to.equal(true);
  });

  it('reads its own tokens', async () => {
    const el = await toolbar(SEPARATED);
    el.style.setProperty('--minnow-toolbar-gap', '13px');
    el.style.setProperty('--minnow-toolbar-bg', 'rgb(1, 2, 3)');
    el.style.setProperty('--minnow-toolbar-border-color', 'rgb(4, 5, 6)');
    el.style.setProperty('--minnow-toolbar-padding', '7px');
    el.style.setProperty('--minnow-toolbar-radius', '3px');
    const s = base(el);
    await expect(
      [s.columnGap, s.backgroundColor, s.borderTopColor, s.paddingTop, s.borderTopLeftRadius].join(
        '|',
      ),
    ).to.equal('13px|rgb(1, 2, 3)|rgb(4, 5, 6)|7px|3px');
  });

  it('a separator child is a vertical line across the row, drawn by its border', async () => {
    const el = await toolbar(SEPARATED);
    el.style.setProperty('--minnow-toolbar-separator-color', 'rgb(9, 8, 7)');
    const sep = document.getElementById('sep')!;
    const s = getComputedStyle(sep);
    await expect(`${s.borderInlineStartStyle} ${s.borderInlineStartColor}`).to.equal(
      'solid rgb(9, 8, 7)',
    );
    const line = sep.getBoundingClientRect();
    const button = document.getElementById('q1')!.getBoundingClientRect();
    // 8px short of the row's edges at each end (decision O).
    await expect(`${line.width <= 2} ${Math.round(button.height - line.height)}`).to.equal(
      'true 16',
    );
  });

  it('vertical: a column, and a separator is a horizontal line across it', async () => {
    const el = await toolbar(SEPARATED);
    el.orientation = 'vertical';
    await el.updateComplete;
    await expect(base(el).flexDirection).to.equal('column');
    const s = getComputedStyle(document.getElementById('sep')!);
    await expect(`${s.borderTopStyle} ${s.borderInlineStartStyle}`).to.equal('solid none');
    const ys = ['q1', 'q2'].map((id) => document.getElementById(id)!.getBoundingClientRect().y);
    await expect(ys[1] > ys[0]).to.equal(true);
  });

  it('right-to-left: the first control is at the inline start (the right)', async () => {
    const el = await toolbar(SEPARATED);
    el.dir = 'rtl';
    const x = (id: string) => document.getElementById(id)!.getBoundingClientRect().x;
    await expect(x('q1') > x('q2')).to.equal(true);
  });

  it('no motion', async () => {
    const el = await toolbar(SEPARATED);
    await expect(base(el).transitionDuration).to.equal('0s');
  });

  it('honors [hidden] on the host', async () => {
    const el = await toolbar(SEPARATED);
    el.hidden = true;
    await expect(getComputedStyle(el).display).to.equal('none');
  });

  it('forced colors: border and separators in CanvasText on Canvas', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    if (!matchMedia('(forced-colors: active)').matches) this.skip();
    const el = await toolbar(SEPARATED);
    const s = base(el);
    await expect(`${s.borderTopColor}|${s.backgroundColor}`).to.equal(
      `${resolveColor('CanvasText')}|${resolveColor('Canvas')}`,
    );
    await expect(getComputedStyle(document.getElementById('sep')!).borderInlineStartColor).to.equal(
      resolveColor('CanvasText'),
    );
  });
});

describe('minnow-toolbar properties and edges', () => {
  it('defaults; only orientation reflects', async () => {
    const el = await toolbar(`<minnow-toolbar><button>A</button></minnow-toolbar>`);
    await expect(`${el.label} ${el.labelledby} ${el.orientation}`).to.equal(
      'undefined undefined horizontal',
    );
    el.label = 'L';
    el.labelledby = 'x';
    await el.updateComplete;
    await expect(`${el.hasAttribute('label')} ${el.hasAttribute('labelledby')}`).to.equal(
      'false false',
    );
  });

  it('changing label renames it', async () => {
    const el = await toolbar(THREE);
    el.label = 'Styles';
    await el.updateComplete;
    await expect(internalsOf(el).ariaLabel).to.equal('Styles');
  });

  it('fires no events of its own; keydown still reaches the page', async () => {
    const el = await toolbar(BUTTONS);
    const seen: string[] = [];
    for (const type of ['minnow-select', 'minnow-toggle', 'change', 'input']) {
      el.addEventListener(type, () => seen.push(type));
    }
    let keys = 0;
    document.addEventListener('keydown', () => keys++);
    await press('b2', ['ArrowRight', 'Home']);
    await expect(`${seen.join()}|${keys}`).to.equal('|2');
  });

  it('hidden and inert controls are skipped', async () => {
    await toolbar(`<minnow-toolbar label="T"><button id="h1">A</button>
      <button id="h2" hidden>B</button><div inert><button id="h3">C</button></div>
      <button id="h4">D</button></minnow-toolbar>`);
    await expect(await press('h1', ['ArrowRight', 'ArrowRight'])).to.equal('h4 h1');
  });

  it('a disabled fieldset inside disables its controls for the arrows', async () => {
    await toolbar(`<minnow-toolbar label="T"><button id="f1">A</button>
      <fieldset disabled><button id="f2">B</button><minnow-button id="f3">C</minnow-button></fieldset>
      <button id="f4">D</button></minnow-toolbar>`);
    await expect(await press('f1', ['ArrowRight'])).to.equal('f4');
  });

  it('a toolbar with one control, or none: the keys do nothing', async () => {
    await toolbar(`<minnow-toolbar label="T"><button id="o1">A</button></minnow-toolbar>`);
    await expect(await press('o1', ['ArrowRight', 'End'])).to.equal('o1 o1');
    (document.activeElement as HTMLElement).blur();
    const none = await toolbar(`<minnow-toolbar label="T"><span>Text</span></minnow-toolbar>`);
    none.focus();
    await expect(focused()).to.equal('body');
  });

  it('a nested toolbar moves among its own controls; the outer one skips them', async () => {
    const el = await toolbar(`<minnow-toolbar label="Outer"><button id="o1">A</button>
      <minnow-toolbar label="Inner"><button id="n1">X</button><button id="n2">Y</button></minnow-toolbar>
      <button id="o2">B</button></minnow-toolbar>`);
    await expect(el.items.map((i) => i.id).join()).to.equal('o1,o2');
    await expect(await press('n1', ['ArrowRight', 'ArrowRight'])).to.equal('n2 n1');
    await expect(await press('o1', ['ArrowRight'])).to.equal('o2');
  });

  it('changing orientation rejoins the controls with the new keys', async () => {
    const el = await toolbar(`<minnow-toolbar label="T">
      <minnow-menu-button id="mb" label="Font"><minnow-menu-item>Serif</minnow-menu-item></minnow-menu-button>
      <button id="z2">B</button></minnow-toolbar>`);
    const mb = el.querySelector<MinnowMenuButton>('minnow-menu-button')!;
    el.orientation = 'vertical';
    await el.updateComplete;
    await expect(await press('mb', ['ArrowDown'])).to.equal('z2');
    await expect(mb.open).to.equal(false);
    el.orientation = 'horizontal';
    await el.updateComplete;
    await press('mb', ['ArrowDown']);
    await expect(mb.open).to.equal(true);
    await sendKeys({ press: 'Escape' });
  });

  it('removed from the page: every control gets its own tabindex back', async () => {
    const el = await toolbar(`<minnow-toolbar label="T"><button id="r1">A</button>
      <button id="r2" tabindex="3">B</button></minnow-toolbar>`);
    await expect(tabindexes(el)).to.equal('r1=0 r2=-1');
    el.remove();
    const r1 = el.querySelector('#r1')!;
    const r2 = el.querySelector('#r2')!;
    await expect(`${r1.hasAttribute('tabindex')} ${r2.getAttribute('tabindex')}`).to.equal(
      'false 3',
    );
  });

  it('Space and Enter still activate the focused control', async () => {
    const el =
      await toolbar(`<minnow-toolbar label="T"><minnow-button id="t1" toggle>Bold</minnow-button>
      <minnow-checkbox id="t2" label="Night"></minnow-checkbox></minnow-toolbar>`);
    const pressed = () => (el.querySelector('#t1') as HTMLElement & { pressed: boolean }).pressed;
    await press('t1', ['Space']);
    await expect(pressed()).to.equal(true);
    await press('t1', ['Enter']);
    await expect(pressed()).to.equal(false);
    await press('t1', ['ArrowRight', 'Space']);
    await expect((el.querySelector('#t2') as HTMLElement & { checked: boolean }).checked).to.equal(
      true,
    );
  });

  it('Radio Group: Tab back into the toolbar lands on its checked radio (deviation C)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="pre" aria-label="pre" /><minnow-toolbar label="T">
      <minnow-radio-group id="rg2" label="Align" hide-label orientation="horizontal">
        <minnow-radio value="l" checked>Left</minnow-radio><minnow-radio value="c">Center</minnow-radio>
      </minnow-radio-group></minnow-toolbar><input id="post" aria-label="post" />`;
    const el = wrapper.querySelector('minnow-toolbar')!;
    await el.updateComplete;
    const radios = document.querySelector<MinnowRadioGroup>('#rg2')!;
    await radios.updateComplete;
    // Where radios aren't Tab stops (Safari's defaults), there's nothing to compare.
    const probe = await fixture<HTMLDivElement>(
      html`<div><input id="rp0" /><input id="rp1" type="radio" name="rp" /></div>`,
    );
    probe.querySelector<HTMLInputElement>('#rp0')!.focus();
    await sendKeys({ press: 'Tab' });
    const tabbable = document.activeElement?.id === 'rp1';
    probe.remove();
    if (!tabbable) return;
    await press('rg2', ['ArrowDown']); // focus on Center, unchecked
    await sendKeys({ press: 'Tab' });
    await expect(focused()).to.equal('post');
    await sendKeys({ press: 'Shift+Tab' });
    await expect(focused()).to.equal('rg2:l');
  });
});

describe('minnow-toolbar axe, every state', () => {
  const variants: Array<[string, string]> = [
    [
      'Minnow controls of every kind',
      `<minnow-toolbar label="Editor">
        <minnow-button toggle>Bold</minnow-button>
        <div role="separator" aria-orientation="vertical"></div>
        <minnow-radio-group label="Align" hide-label orientation="horizontal">
          <minnow-radio value="l" checked>Left</minnow-radio><minnow-radio value="c">Center</minnow-radio>
        </minnow-radio-group>
        <minnow-menu-button label="Font"><minnow-menu-item>Serif</minnow-menu-item></minnow-menu-button>
        <minnow-spinbutton label="Size" hide-label value="14"></minnow-spinbutton>
        <minnow-select label="Zoom" hide-label><minnow-option>100%</minnow-option></minnow-select>
        <minnow-switch label="Wrap"></minnow-switch>
        <minnow-input label="Find" hide-label></minnow-input>
      </minnow-toolbar>`,
    ],
    [
      'a disabled control and right-to-left',
      `<div dir="rtl"><minnow-toolbar label="أدوات"><minnow-button>أ</minnow-button>
        <minnow-button disabled>ب</minnow-button><button>ج</button></minnow-toolbar></div>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await toolbar(markup);
      await expect(el.closest('div')).to.be.accessible();
    });
  }

  it('passes with a control focused from the keyboard', async () => {
    const el = await toolbar(BUTTONS);
    await press('b1', ['ArrowRight']);
    await expect(el.parentElement).to.be.accessible();
  });

  it('passes with a radio focused but not checked inside the toolbar', async () => {
    const el = await toolbar(`<minnow-toolbar label="T"><button id="a1">A</button>
      <minnow-radio-group id="ax" label="Align" hide-label orientation="horizontal">
        <minnow-radio value="l" checked>Left</minnow-radio><minnow-radio value="c">Center</minnow-radio>
      </minnow-radio-group></minnow-toolbar>`);
    await press('ax', ['ArrowDown']);
    await expect(el.parentElement).to.be.accessible();
  });
});

/** Resolves a CSS color (a token or keyword) to its computed value. */
function computedColor(value: string): string {
  const probe = document.createElement('span');
  probe.style.color = value;
  document.body.append(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  return computed;
}

const frames = (count = 2) =>
  new Promise<void>((resolve) => {
    let left = count;
    const tick = () => (--left <= 0 ? resolve() : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  });

describe('minnow-toolbar quiet buttons (decisions M and N)', () => {
  const QUIET = `<minnow-toolbar label="T" style="--minnow-motion-duration-short: 0s">
    <minnow-button id="m1">Cut</minnow-button>
    <minnow-button id="m2" toggle pressed>Bold<span slot="end" id="m2i">B</span></minnow-button>
    <minnow-button id="m3" variant="primary">Publish</minnow-button>
    <minnow-menu-button id="m4" label="Font"><minnow-menu-item>Serif</minnow-menu-item></minnow-menu-button>
  </minnow-toolbar>`;
  const inner = (id: string) =>
    getComputedStyle(document.getElementById(id)!.shadowRoot!.querySelector('[part="base"]')!);

  it('a button with no variant has no fill and the text color; a variant keeps its look', async () => {
    await toolbar(QUIET);
    const m1 = document.getElementById('m1')!;
    await expect(m1.matches(':state(in-toolbar)')).to.equal(true);
    await expect(`${inner('m1').backgroundColor}|${inner('m1').color}`).to.equal(
      `rgba(0, 0, 0, 0)|${computedColor('var(--minnow-color-text)')}`,
    );
    await expect(inner('m3').backgroundColor).to.equal(
      computedColor('var(--minnow-color-action-bg)'),
    );
  });

  it('a pressed toggle is the solid action color, with the action text color', async () => {
    await toolbar(QUIET);
    await expect(`${inner('m2').backgroundColor}|${inner('m2').color}`).to.equal(
      `${computedColor('var(--minnow-color-action-bg)')}|${computedColor('var(--minnow-color-action-fg)')}`,
    );
  });

  it('icons in the end slot are the subtle text color, except on a pressed fill', async () => {
    await toolbar(QUIET);
    const m2 = document.getElementById('m2') as HTMLElement & { pressed: boolean };
    const end = () => getComputedStyle(m2.shadowRoot!.querySelector('[part="end"]')!).color;
    await expect(end()).to.equal(computedColor('var(--minnow-color-action-fg)'));
    m2.pressed = false;
    await (m2 as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    await expect(end()).to.equal(computedColor('var(--minnow-color-text-subtle)'));
  });

  it('--minnow-button-fg-pressed sets a pressed toggle text color', async () => {
    const el = await toolbar(QUIET);
    el.style.setProperty('--minnow-button-fg-pressed', 'rgb(1, 2, 3)');
    await expect(inner('m2').color).to.equal('rgb(1, 2, 3)');
  });

  it('a Menu Button with no variant is quiet too; leaving the toolbar ends it', async () => {
    const el = await toolbar(QUIET);
    const m4 = document.getElementById('m4')!;
    const m1 = document.getElementById('m1')!;
    await expect(`${m4.matches(':state(in-toolbar)')}`).to.equal('true');
    await expect(inner('m4').backgroundColor).to.equal('rgba(0, 0, 0, 0)');
    el.after(m1);
    await frames(1);
    await expect(m1.matches(':state(in-toolbar)')).to.equal(false);
  });

  it('outside a toolbar a button keeps its default fill', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><minnow-button id="m5">A</minnow-button></div>`,
    );
    await expect(
      getComputedStyle(
        wrapper.querySelector('minnow-button')!.shadowRoot!.querySelector('[part="base"]')!,
      ).backgroundColor,
    ).to.not.equal('rgba(0, 0, 0, 0)');
  });
});

/** A toolbar in a box `width` px wide: 90px native buttons with a separator after the third. */
async function expandBar(width: number, extra = ''): Promise<MinnowToolbar> {
  const btn = (id: string) =>
    `<button id="${id}" type="button" style="inline-size: 90px">${id}</button>`;
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.style.inlineSize = `${width}px`;
  wrapper.innerHTML = `<minnow-toolbar id="xt" label="Editor" overflow="expand" ${extra}>
    ${btn('x1')}${btn('x2')}${btn('x3')}<div id="xs" role="separator"></div>${btn('x4')}${btn('x5')}${btn('x6')}
  </minnow-toolbar><input id="xafter" aria-label="after" />`;
  const el = wrapper.querySelector('minnow-toolbar')!;
  await el.updateComplete;
  await frames();
  return el;
}

const toggleOf = (el: MinnowToolbar) =>
  el.shadowRoot!.querySelector<HTMLButtonElement>('[part="toggle"]')!;
const shown = (id: string) => document.getElementById(id)!.getClientRects().length > 0;
const shownIds = () => ['x1', 'x2', 'x3', 'xs', 'x4', 'x5', 'x6'].filter(shown).join();

describe('minnow-toolbar overflow="expand"', () => {
  it('defaults: overflow wrap (not reflected), closed, the locale name', async () => {
    const el = await toolbar(THREE);
    await expect(
      `${el.overflow} ${el.hasAttribute('overflow')} ${el.open} ${el.moreLabel} ${el.overflowing}`,
    ).to.equal('wrap false false undefined false');
    await expect(toggleOf(el).getAttribute('aria-label')).to.equal('More controls');
  });

  it('wrap: every control shows, on as many rows as it needs', async () => {
    const el = await expandBar(400);
    el.overflow = 'wrap';
    await el.updateComplete;
    await expect(`${shownIds()}|${toggleOf(el).hidden}`).to.equal('x1,x2,x3,xs,x4,x5,x6|true');
  });

  it('what fits stays on the row; the rest waits behind the toggle; the boundary separator shows nowhere', async () => {
    const el = await expandBar(400);
    await expect(`${shownIds()}|${toggleOf(el).hidden}|${el.overflowing}`).to.equal(
      'x1,x2,x3|false|true',
    );
    await expect(el.matches(':state(overflowing)')).to.equal(true);
    const toggle = toggleOf(el);
    await expect(
      `${toggle.getAttribute('aria-expanded')} ${toggle.getAttribute('aria-controls')}`,
    ).to.equal('false overflow');
    const x3 = document.getElementById('x3')!.getBoundingClientRect();
    await expect(toggle.getBoundingClientRect().left > x3.right).to.equal(true);
  });

  it('everything fits: no toggle, no overflow', async () => {
    const el = await expandBar(1000);
    await expect(`${shownIds()}|${toggleOf(el).hidden}|${el.overflowing}`).to.equal(
      'x1,x2,x3,xs,x4,x5,x6|true|false',
    );
  });

  it('pressing the toggle opens the overflow below the row, with the open contract events', async () => {
    const el = await expandBar(400);
    const seen: string[] = [];
    for (const type of [
      'minnow-before-open',
      'minnow-open',
      'minnow-before-close',
      'minnow-close',
    ]) {
      el.addEventListener(type, (e) =>
        seen.push(`${type}:${(e as CustomEvent<{ open: boolean }>).detail.open}`),
      );
    }
    toggleOf(el).click();
    await expect(`${el.open} ${el.hasAttribute('open')} ${shownIds()}`).to.equal(
      'true true x1,x2,x3,x4,x5,x6',
    );
    await expect(toggleOf(el).getAttribute('aria-expanded')).to.equal('true');
    const x1 = document.getElementById('x1')!.getBoundingClientRect();
    const x4 = document.getElementById('x4')!.getBoundingClientRect();
    await expect(x4.top >= x1.bottom).to.equal(true);
    toggleOf(el).click();
    await expect(`${el.open} ${shownIds()}`).to.equal('false x1,x2,x3');
    await expect(seen.join()).to.equal(
      'minnow-before-open:true,minnow-open:true,minnow-before-close:false,minnow-close:false',
    );
  });

  it('canceling minnow-before-open keeps it closed; code changes fire nothing', async () => {
    const el = await expandBar(400);
    let fired = 0;
    el.addEventListener('minnow-before-open', (e) => {
      fired++;
      e.preventDefault();
    });
    toggleOf(el).click();
    await expect(`${el.open} ${fired}`).to.equal('false 1');
    el.show();
    await el.updateComplete;
    el.toggle();
    await el.updateComplete;
    await expect(`${el.open} ${fired}`).to.equal('false 1');
  });

  it('keys: the arrows go through the row, then the toggle; End is the toggle while closed', async () => {
    await expandBar(400);
    await expect(await press('x3', ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'End'])).to.equal(
      'xt x1 xt xt',
    );
  });

  it('keys: open, the toggle comes before the overflow; Enter toggles and keeps focus', async () => {
    const el = await expandBar(400);
    await expect(await press('x3', ['ArrowRight', 'Enter', 'ArrowRight', 'End'])).to.equal(
      'xt xt x4 x6',
    );
    await expect(el.open).to.equal(true);
    await expect(await press('x4', ['ArrowLeft', ' '])).to.equal('xt xt');
    await expect(el.open).to.equal(false);
  });

  it('the toggle takes the Tab stop when it last had focus', async () => {
    const el = await expandBar(400);
    await press('x3', ['ArrowRight']);
    await expect(
      `${toggleOf(el).getAttribute('tabindex')} ${document.getElementById('x3')!.getAttribute('tabindex')}`,
    ).to.equal('0 -1');
  });

  it('closing with focus in the overflow moves focus to the toggle', async () => {
    const el = await expandBar(400);
    el.show();
    await el.updateComplete;
    document.getElementById('x5')!.focus();
    el.hide();
    await el.updateComplete;
    await expect(focused()).to.equal('xt');
  });

  it('resizing moves controls between the row and the overflow', async () => {
    const el = await expandBar(400);
    el.parentElement!.style.inlineSize = '1000px';
    await frames(3);
    await expect(`${shownIds()}|${el.overflowing}`).to.equal('x1,x2,x3,xs,x4,x5,x6|false');
    el.parentElement!.style.inlineSize = '250px';
    await frames(3);
    await expect(`${shownIds()}|${el.overflowing}`).to.equal('x1,x2|true');
  });

  it('a focused control stays on the row while closed, then moves when focus leaves (decision R)', async () => {
    const el = await expandBar(1000);
    document.getElementById('x6')!.focus();
    el.parentElement!.style.inlineSize = '400px';
    await frames(3);
    await expect(`${shown('x6')} ${focused()}`).to.equal('true x6');
    document.getElementById('xafter')!.focus();
    await frames(3);
    await expect(shownIds()).to.equal('x1,x2,x3');
  });

  it('children added later are placed too', async () => {
    const el = await expandBar(1000);
    const extra = document.createElement('button');
    extra.id = 'x7';
    extra.style.inlineSize = '90px';
    extra.textContent = 'x7';
    el.append(extra);
    await frames(3);
    await expect(`${shown('x7')} ${el.overflowing}`).to.equal('true false');
    el.parentElement!.style.inlineSize = '400px';
    await frames(3);
    await expect(`${shown('x7')} ${el.overflowing}`).to.equal('false true');
  });

  it('more-label names the toggle', async () => {
    const el = await expandBar(400, 'more-label="Plus d’outils"');
    await expect(toggleOf(el).getAttribute('aria-label')).to.equal('Plus d’outils');
  });

  it('vertical: always wraps, no toggle', async () => {
    const el = await expandBar(400, 'orientation="vertical"');
    await expect(`${shownIds()}|${toggleOf(el).hidden}`).to.equal('x1,x2,x3,xs,x4,x5,x6|true');
  });

  it('forced colors: the band gets a CanvasText border', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    try {
      if (!matchMedia('(forced-colors: active)').matches) this.skip();
      const el = await expandBar(400);
      const s = getComputedStyle(el.shadowRoot!.querySelector('[part="base"]')!);
      await expect(`${s.borderTopWidth}|${s.borderTopColor}`).to.equal(
        `1px|${computedColor('CanvasText')}`,
      );
    } finally {
      await emulateMedia({ forcedColors: 'none' }).catch(() => undefined);
    }
  });

  it('axe: closed, open, and the toggle focused', async () => {
    const el = await expandBar(400);
    await expect(el.parentElement).to.be.accessible();
    toggleOf(el).click();
    await expect(el.parentElement).to.be.accessible();
    await press('x3', ['ArrowRight']);
    await expect(el.parentElement).to.be.accessible();
  });
});

describe('minnow-toolbar quiet Copy Button', () => {
  const part = (el: Element, name: string) =>
    el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

  it('in a toolbar: no fill or edge, 40px tall, the icon after the label in the subtle color', async () => {
    await toolbar(`<minnow-toolbar label="T" style="--minnow-motion-duration-short: 0s">
      <minnow-button>Cut</minnow-button>
      <minnow-copy-button id="cb" value="x">Copy link</minnow-copy-button>
    </minnow-toolbar>`);
    const cb = document.getElementById('cb')!;
    const base = getComputedStyle(part(cb, 'base'));
    await expect(cb.matches(':state(in-toolbar)')).to.equal(true);
    await expect(`${base.backgroundColor}|${base.borderTopColor}|${base.minBlockSize}`).to.equal(
      'rgba(0, 0, 0, 0)|rgba(0, 0, 0, 0)|40px',
    );
    const icon = part(cb, 'icon').getBoundingClientRect();
    const label = part(cb, 'label').getBoundingClientRect();
    await expect(icon.left > label.left).to.equal(true);
    await expect(getComputedStyle(part(cb, 'icon')).color).to.equal(
      computedColor('var(--minnow-color-text-subtle)'),
    );
  });

  it('its tokens still win, and outside a toolbar it keeps its key look', async () => {
    const el = await toolbar(`<minnow-toolbar label="T">
      <minnow-copy-button id="cb2" value="x" style="--minnow-motion-duration-short: 0s"
        >Copy</minnow-copy-button
      >
    </minnow-toolbar>`);
    const cb = document.getElementById('cb2')!;
    cb.style.setProperty('--minnow-copy-button-bg', 'rgb(1, 2, 3)');
    await expect(getComputedStyle(part(cb, 'base')).backgroundColor).to.equal('rgb(1, 2, 3)');
    cb.style.removeProperty('--minnow-copy-button-bg');
    el.after(cb);
    await frames(1);
    await expect(cb.matches(':state(in-toolbar)')).to.equal(false);
    await expect(getComputedStyle(part(cb, 'base')).backgroundColor).to.equal(
      computedColor('var(--minnow-color-surface-key)'),
    );
  });
});
