import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowRadioGroup, MinnowRadio } from './radio-group.js';

const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
    step(n);
  });

/** Renders markup in a wrapper and returns its first radio group, rendered. */
async function group(markup: string): Promise<MinnowRadioGroup> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-radio-group')!;
  await el.updateComplete;
  return el;
}

const part = (el: MinnowRadioGroup, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const controls = (el: MinnowRadioGroup) => [
  ...el.shadowRoot!.querySelectorAll<HTMLInputElement>('[part="control"]'),
];

/** Visible text of a node, following slots to what they show (assigned nodes or fallback). */
function nameText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof Element)) return '';
  if (node.getAttribute('aria-hidden') === 'true') return '';
  const children =
    node instanceof HTMLSlotElement ? node.assignedNodes({ flatten: true }) : [...node.childNodes];
  return children.map(nameText).join('');
}

/** The text an IDREF attribute on a shadow element resolves to. */
function refText(element: Element, attribute: string): string {
  const root = element.getRootNode() as ShadowRoot;
  return (element.getAttribute(attribute) ?? '')
    .split(/\s+/)
    .map((id) => {
      const target = id ? root.getElementById(id) : null;
      return target ? nameText(target).replace(/\s+/g, ' ').trim() : '';
    })
    .filter(Boolean)
    .join(' ');
}

/** Each radio's name, checked state, and disabled state, as "name:c" / "name:-" (+ "d"). */
const states = (el: MinnowRadioGroup) =>
  controls(el)
    .map((c) => `${refText(c, 'aria-labelledby')}:${c.checked ? 'c' : '-'}${c.disabled ? 'd' : ''}`)
    .join(' ');

const SIZES = `<minnow-radio-group name="size" label="Size">
  <minnow-radio value="s">Small</minnow-radio>
  <minnow-radio value="m" checked>Medium</minnow-radio>
  <minnow-radio value="l">Large</minnow-radio>
</minnow-radio-group>`;

describe('minnow-radio-group', () => {
  it('registers both elements and renders the base fieldset', async () => {
    const el = await group(SIZES);
    await expect(customElements.get('minnow-radio-group') === MinnowRadioGroup).to.equal(true);
    await expect(customElements.get('minnow-radio') === MinnowRadio).to.equal(true);
    await expect(part(el, 'base').localName).to.equal('fieldset');
    await expect(el.value).to.equal('m');
    await expect(el.orientation).to.equal('vertical');
  });
});

describe('minnow-radio-group semantics', () => {
  it('a fieldset with the radiogroup role, its legend first, holding the label', async () => {
    const el = await group(SIZES);
    const base = part(el, 'base');
    await expect(
      [
        base.getAttribute('role'),
        base.firstElementChild?.localName,
        part(el, 'label').localName,
      ].join(),
    ).to.equal('radiogroup,legend,legend');
    await expect(nameText(part(el, 'label')).trim()).to.equal('Size');
  });

  it('one native radio per minnow-radio, in one shadow group, named by its content', async () => {
    const el = await group(SIZES);
    const inputs = controls(el);
    await expect(inputs.map((c) => `${c.type}:${c.name}`).join()).to.equal(
      'radio:radio,radio:radio,radio:radio',
    );
    await expect(states(el)).to.equal('Small:- Medium:c Large:-');
  });

  it('each radio sits in its own label, with its minnow-radio shown there', async () => {
    const el = await group(SIZES);
    const labels = [...el.shadowRoot!.querySelectorAll('[part="radio"]')];
    await expect(labels.map((l) => l.localName).join()).to.equal('label,label,label');
    const assigned = [
      ...el.shadowRoot!.querySelectorAll<HTMLSlotElement>('[part="radio-label"] slot'),
    ].map((slot) => (slot.assignedElements()[0] as MinnowRadio | undefined)?.value ?? 'none');
    await expect(assigned.join()).to.equal('s,m,l');
  });

  it('markup in a radio names it; a radio without content shows its label attribute', async () => {
    const el = await group(`<minnow-radio-group label="Plan">
      <minnow-radio value="a"><strong>Annual</strong> billing</minnow-radio>
      <minnow-radio value="b" label="Monthly"></minnow-radio>
    </minnow-radio-group>`);
    await expect(states(el)).to.equal('Annual billing:- Monthly:-');
  });

  it('the label attribute is the legend text; the label slot wins over it', async () => {
    const el = await group(`<minnow-radio-group label="Size">
      <span slot="label">Shirt <em>size</em></span>
      <minnow-radio value="s">Small</minnow-radio>
    </minnow-radio-group>`);
    await expect(nameText(part(el, 'label')).trim()).to.equal('Shirt size');
    // The slotted label isn't taken for a radio.
    await expect(controls(el).length).to.equal(1);
  });

  it('hide-label hides the label text visually; the legend stays', async () => {
    const el = await group(`<minnow-radio-group label="Size" hide-label>
      <minnow-radio value="s">Small</minnow-radio>
    </minnow-radio-group>`);
    const text = part(el, 'label').firstElementChild!;
    await expect(text.classList.contains('visually-hidden')).to.equal(true);
    await expect(nameText(part(el, 'label')).trim()).to.equal('Size');
  });

  it('the hint (attribute or slot) describes the group; hidden without one', async () => {
    const el = await group(SIZES);
    await expect(part(el, 'hint').hidden).to.equal(true);
    await expect(part(el, 'base').hasAttribute('aria-describedby')).to.equal(false);
    el.hint = 'Fits like your usual size.';
    await el.updateComplete;
    await expect(part(el, 'hint').hidden).to.equal(false);
    await expect(refText(part(el, 'base'), 'aria-describedby')).to.equal(
      'Fits like your usual size.',
    );
    const slotted = await group(`<minnow-radio-group label="Size" hint="Plain">
      <span slot="hint">Rich <em>hint</em></span>
      <minnow-radio value="s">Small</minnow-radio>
    </minnow-radio-group>`);
    await expect(refText(part(slotted, 'base'), 'aria-describedby')).to.equal('Rich hint');
  });

  it('a radio’s hint describes that radio only, and is not part of its name', async () => {
    const el = await group(`<minnow-radio-group label="Size">
      <minnow-radio value="s">Small</minnow-radio>
      <minnow-radio value="l" hint="Back next week.">Large</minnow-radio>
    </minnow-radio-group>`);
    const [small, large] = controls(el);
    await expect(small.hasAttribute('aria-describedby')).to.equal(false);
    await expect(refText(large, 'aria-describedby')).to.equal('Back next week.');
    await expect(refText(large, 'aria-labelledby')).to.equal('Large');
    await expect(el.shadowRoot!.querySelectorAll('[part="radio-hint"]').length).to.equal(1);
  });

  it('the dot is decorative', async () => {
    const el = await group(SIZES);
    const dots = [...el.shadowRoot!.querySelectorAll('[part="indicator"]')];
    await expect(dots.map((d) => d.getAttribute('aria-hidden')).join()).to.equal('true,true,true');
  });

  it('none checked: value is empty and no radio is checked', async () => {
    const el = await group(`<minnow-radio-group label="Size">
      <minnow-radio value="s">Small</minnow-radio>
      <minnow-radio value="m">Medium</minnow-radio>
    </minnow-radio-group>`);
    await expect(el.value).to.equal('');
    await expect(states(el)).to.equal('Small:- Medium:-');
  });

  it('the last radio marked checked is the default, as native parsing leaves it', async () => {
    const el = await group(`<minnow-radio-group label="Size">
      <minnow-radio value="s" checked>Small</minnow-radio>
      <minnow-radio value="m" checked>Medium</minnow-radio>
    </minnow-radio-group>`);
    await expect(el.value).to.equal('m');
    await expect(states(el)).to.equal('Small:- Medium:c');
  });

  it('setting value checks that radio, or none; checked on a radio stays the default', async () => {
    const el = await group(SIZES);
    el.value = 'l';
    await el.updateComplete;
    await expect(`${el.value} ${states(el)}`).to.equal('l Small:- Medium:- Large:c');
    el.value = 'nope';
    await el.updateComplete;
    await expect(`[${el.value}] ${states(el)}`).to.equal('[] Small:- Medium:- Large:-');
    await expect(el.querySelector<MinnowRadio>('[value="m"]')!.checked).to.equal(true);
  });

  it('a click checks the radio and makes it the value', async () => {
    const el = await group(SIZES);
    controls(el)[0].click();
    await el.updateComplete;
    await expect(`${el.value} ${states(el)}`).to.equal('s Small:c Medium:- Large:-');
  });

  it('disabled: every radio and the fieldset; a disabled radio only itself', async () => {
    const el = await group(`<minnow-radio-group label="Size">
      <minnow-radio value="s">Small</minnow-radio>
      <minnow-radio value="l" disabled>Large</minnow-radio>
    </minnow-radio-group>`);
    await expect(states(el)).to.equal('Small:- Large:-d');
    el.disabled = true;
    await el.updateComplete;
    await expect(states(el)).to.equal('Small:-d Large:-d');
    await expect((part(el, 'base') as HTMLFieldSetElement).disabled).to.equal(true);
  });

  it('a disabled fieldset around the group disables its radios', async () => {
    const wrapper = await fixture<HTMLFieldSetElement>(
      html`<fieldset disabled>
        <minnow-radio-group label="Size"
          ><minnow-radio value="s">Small</minnow-radio></minnow-radio-group
        >
      </fieldset>`,
    );
    const el = wrapper.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    await expect(states(el)).to.equal('Small:-d');
  });

  it('radios added, removed, relabelled, or changed later are shown', async () => {
    const el = await group(SIZES);
    const extra = document.createElement('minnow-radio');
    extra.value = 'xl';
    extra.textContent = 'Extra large';
    el.append(extra);
    el.querySelector('[value="s"]')!.remove();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(states(el)).to.equal('Medium:c Large:- Extra large:-');
    el.querySelector('[value="l"]')!.textContent = 'Big';
    el.querySelector<MinnowRadio>('[value="xl"]')!.disabled = true;
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(states(el)).to.equal('Medium:c Big:- Extra large:-d');
  });

  it('radios inserted with the group in one go are found at once (upgrade order)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = SIZES;
    const el = wrapper.querySelector('minnow-radio-group')!;
    await expect(el.value).to.equal('m');
  });

  it('no role or aria attributes on the hosts; the host is not invalid before interaction', async () => {
    const el = await group(`<minnow-radio-group label="Size" required>
      <minnow-radio value="s">Small</minnow-radio>
    </minnow-radio-group>`);
    const hosts = [el, ...el.querySelectorAll('minnow-radio')];
    const attrs = hosts.flatMap((h) =>
      [...h.attributes].map((a) => a.name).filter((n) => n === 'role' || n.startsWith('aria-')),
    );
    await expect(attrs.join()).to.equal('');
    await expect(part(el, 'base').getAttribute('aria-invalid')).to.equal('false');
    await expect(
      controls(el)
        .map((c) => c.getAttribute('aria-invalid'))
        .join(),
    ).to.equal('false');
  });

  it('required: aria-required on the radiogroup and required on each radio', async () => {
    const el = await group(SIZES);
    await expect(part(el, 'base').hasAttribute('aria-required')).to.equal(false);
    el.required = true;
    await el.updateComplete;
    await expect(part(el, 'base').getAttribute('aria-required')).to.equal('true');
    await expect(controls(el).every((c) => c.required)).to.equal(true);
  });
});

describe('minnow-radio-group validity and errors', () => {
  it('required with none checked: valueMissing; checking one makes it valid', async () => {
    const el = await group(`<minnow-radio-group label="Size" required>
      <minnow-radio value="s">Small</minnow-radio>
      <minnow-radio value="m">Medium</minnow-radio>
    </minnow-radio-group>`);
    await expect(el.validity.valueMissing).to.equal(true);
    await expect(el.checkValidity()).to.equal(false);
    el.value = 'm';
    await expect(el.validity.valid).to.equal(true);
  });

  it('the browser’s message shows only once user-invalid (a submit attempt)', async () => {
    const el = await group(`<minnow-radio-group label="Size" required>
      <minnow-radio value="s">Small</minnow-radio>
    </minnow-radio-group>`);
    await expect(part(el, 'error').hidden).to.equal(true);
    el.checkValidity();
    await el.updateComplete;
    const base = part(el, 'base');
    await expect(part(el, 'error').hidden).to.equal(false);
    await expect(base.getAttribute('aria-invalid')).to.equal('true');
    await expect(
      controls(el)
        .map((c) => c.getAttribute('aria-invalid'))
        .join(),
    ).to.equal('true');
    await expect(refText(base, 'aria-describedby')).to.equal(el.validationMessage);
    await expect(el.matches(':state(user-invalid)')).to.equal(true);
  });

  it('error shows at once, describes the group after the hint, and blocks the form', async () => {
    const el = await group(`<minnow-radio-group label="Size" hint="Pick one." error="Sold out">
      <minnow-radio value="s" checked>Small</minnow-radio>
    </minnow-radio-group>`);
    await expect(refText(part(el, 'base'), 'aria-describedby')).to.equal('Pick one. Sold out');
    await expect(part(el, 'error-icon').getAttribute('aria-hidden')).to.equal('true');
    await expect(`${el.validity.customError} ${el.validationMessage}`).to.equal('true Sold out');
    el.error = '';
    await el.updateComplete;
    await expect(el.validity.valid).to.equal(true);
    await expect(part(el, 'error').hidden).to.equal(true);
  });

  it('setCustomValidity works; error wins over it while set', async () => {
    const el = await group(SIZES);
    el.setCustomValidity('Pick another');
    await expect(el.validationMessage).to.equal('Pick another');
    el.error = 'From error';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('From error');
    el.error = '';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('Pick another');
  });
});

describe('minnow-radio-group forms', () => {
  async function inForm(markup: string) {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form>${markup}</form>`;
    const form = wrapper.querySelector('form')!;
    const el = form.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    return { form, el };
  }
  const entries = (form: HTMLFormElement) =>
    [...new FormData(form).entries()]
      .map(([k, v]) => `${k}=${typeof v === 'string' ? v : v.name}`)
      .join('&');

  it('submits name=value of the checked radio', async () => {
    const { form, el } = await inForm(SIZES);
    await expect(entries(form)).to.equal('size=m');
    el.value = 'l';
    await el.updateComplete;
    await expect(entries(form)).to.equal('size=l');
  });

  it('submits nothing with none checked, without a name, or while disabled', async () => {
    const { form, el } = await inForm(`<minnow-radio-group label="Size">
      <minnow-radio value="s">Small</minnow-radio>
    </minnow-radio-group>`);
    await expect(entries(form)).to.equal('');
    el.value = 's';
    await el.updateComplete;
    await expect(entries(form)).to.equal('');
    el.name = 'size';
    await el.updateComplete;
    await expect(entries(form)).to.equal('size=s');
    el.disabled = true;
    await el.updateComplete;
    await expect(entries(form)).to.equal('');
  });

  it('the shadow radios are not form fields of the page', async () => {
    const { form } = await inForm(SIZES);
    await expect([...form.elements].map((e) => e.localName).join()).to.equal('minnow-radio-group');
  });

  it('reset restores the radio marked checked; restore takes a saved value', async () => {
    const { form, el } = await inForm(SIZES);
    el.value = 's';
    await el.updateComplete;
    form.reset();
    await el.updateComplete;
    await expect(`${el.value} ${states(el)}`).to.equal('m Small:- Medium:c Large:-');
    el.formStateRestoreCallback('l');
    await el.updateComplete;
    await expect(el.value).to.equal('l');
  });
});

describe('minnow-radio-group axe', () => {
  const variants: Array<[string, string]> = [
    ['default checked', SIZES],
    [
      'none checked, label slot, hint',
      `<minnow-radio-group name="p"><span slot="label">Plan</span><span slot="hint">Change it later.</span>
        <minnow-radio value="a">Annual</minnow-radio><minnow-radio value="b">Monthly</minnow-radio>
      </minnow-radio-group>`,
    ],
    [
      'radio hints and a disabled radio',
      `<minnow-radio-group label="Size"><minnow-radio value="s">Small</minnow-radio>
        <minnow-radio value="l" disabled hint="Back next week.">Large</minnow-radio></minnow-radio-group>`,
    ],
    [
      'label attributes on radios',
      `<minnow-radio-group label="Size"><minnow-radio value="s" label="Small"></minnow-radio>
        <minnow-radio value="m" label="Medium"></minnow-radio></minnow-radio-group>`,
    ],
    [
      'hide-label, horizontal',
      `<minnow-radio-group label="Size" hide-label orientation="horizontal">
        <minnow-radio value="s">Small</minnow-radio><minnow-radio value="m">Medium</minnow-radio></minnow-radio-group>`,
    ],
    [
      'error',
      `<minnow-radio-group label="Size" error="Sold out"><minnow-radio value="s">Small</minnow-radio></minnow-radio-group>`,
    ],
    [
      'disabled',
      `<minnow-radio-group label="Size" disabled><minnow-radio value="s" checked>Small</minnow-radio></minnow-radio-group>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await group(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }

  it('passes when user-invalid (required, none checked)', async () => {
    const el = await group(
      `<minnow-radio-group label="Size" required><minnow-radio value="s">Small</minnow-radio></minnow-radio-group>`,
    );
    el.checkValidity();
    await el.updateComplete;
    await expect(el.parentElement).to.be.accessible();
  });
});

/** Which radio has focus, by its name, else the focused element's id or tag. */
function focused(): string {
  const active = document.activeElement;
  const inner = active?.shadowRoot?.activeElement;
  if (inner instanceof HTMLInputElement) return refText(inner, 'aria-labelledby');
  return active?.id || active?.localName || 'none';
}

/** Records the group's click, input, and change events as "k" / "i<value>" / "c<value>". */
function record(el: MinnowRadioGroup): string[] {
  const events: string[] = [];
  el.addEventListener('click', () => events.push('k'));
  el.addEventListener('input', (e) => events.push(`i${el.value}${e.composed ? '' : '?'}`));
  el.addEventListener('change', (e) => events.push(`c${el.value}${e.composed ? '!' : ''}`));
  return events;
}

/** Focuses the named radio and presses each key, returning the focused radio and value after each. */
async function press(el: MinnowRadioGroup, from: string, keys: string[]): Promise<string> {
  controls(el)
    .find((c) => refText(c, 'aria-labelledby') === from)!
    .focus();
  const out: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await el.updateComplete;
    out.push(`${focused()}=${el.value || '∅'}`);
  }
  return out.join(' ');
}

/** Whether this engine tabs to a native radio (Safari's defaults don't; CLAUDE.md 5, Button row). */
async function radioTabbable(): Promise<boolean> {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div><input id="n0" /><input id="n1" type="radio" name="probe" /></div>`,
  );
  wrapper.querySelector<HTMLInputElement>('#n0')!.focus();
  await sendKeys({ press: 'Tab' });
  const tabbable = document.activeElement?.id === 'n1';
  wrapper.remove();
  return tabbable;
}

const FOUR = `<minnow-radio-group name="c" label="Colour">
  <minnow-radio value="r">Red</minnow-radio>
  <minnow-radio value="g" disabled>Green</minnow-radio>
  <minnow-radio value="b">Blue</minnow-radio>
  <minnow-radio value="y">Yellow</minnow-radio>
</minnow-radio-group>`;

describe('minnow-radio-group keyboard', () => {
  it('Tab: one stop, on the checked radio, from either side (where a radio is a stop)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${SIZES}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    const tabbable = await radioTabbable();
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    const first = focused();
    await sendKeys({ press: 'Tab' });
    const second = focused();
    await sendKeys({ press: 'Shift+Tab' });
    const back = focused();
    await expect([first, second, back].join()).to.equal(
      tabbable ? 'Medium,after,Medium' : 'after,body,after',
    );
  });

  it('Tab with none checked: the first enabled radio (where a radio is a stop)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" /><minnow-radio-group label="Size">
      <minnow-radio value="s" disabled>Small</minnow-radio>
      <minnow-radio value="m">Medium</minnow-radio>
      <minnow-radio value="l">Large</minnow-radio>
    </minnow-radio-group>`;
    const el = wrapper.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    if (!(await radioTabbable())) return;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    await expect(focused()).to.equal('Medium');
    await expect(el.value).to.equal('');
  });

  it('Space checks the focused radio and fires click, input, then change', async () => {
    const el = await group(SIZES);
    const events = record(el);
    await expect(await press(el, 'Large', ['Space'])).to.equal('Large=l');
    await expect(events.join()).to.equal('k,il,cl');
  });

  it('Down and Right: the next radio, focused and checked; click, input, change each', async () => {
    const el = await group(SIZES);
    const events = record(el);
    await expect(await press(el, 'Small', ['ArrowDown', 'ArrowRight'])).to.equal(
      'Medium=m Large=l',
    );
    // Small→Medium: Medium was already checked, so only the click (as native).
    await expect(events.join()).to.equal('k,k,il,cl');
  });

  it('Down and Right wrap from the last radio to the first, in every engine', async () => {
    const el = await group(SIZES);
    await expect(await press(el, 'Large', ['ArrowDown'])).to.equal('Small=s');
    await expect(await press(el, 'Large', ['ArrowRight'])).to.equal('Small=s');
  });

  it('Up and Left: the previous radio, wrapping from the first to the last', async () => {
    const el = await group(SIZES);
    await expect(await press(el, 'Medium', ['ArrowUp', 'ArrowLeft', 'ArrowUp'])).to.equal(
      'Small=s Large=l Medium=m',
    );
  });

  it('the arrows skip disabled radios', async () => {
    const el = await group(FOUR);
    await expect(await press(el, 'Red', ['ArrowDown'])).to.equal('Blue=b');
    await expect(await press(el, 'Blue', ['ArrowUp'])).to.equal('Red=r');
  });

  it('with only one enabled radio, the arrows stay there and change nothing', async () => {
    const el = await group(`<minnow-radio-group label="Size">
      <minnow-radio value="s" disabled>Small</minnow-radio>
      <minnow-radio value="m" checked>Medium</minnow-radio>
    </minnow-radio-group>`);
    const events = record(el);
    await expect(await press(el, 'Medium', ['ArrowDown', 'ArrowUp'])).to.equal('Medium=m Medium=m');
    await expect(events.join()).to.equal('');
  });

  it('the arrows cancel their default (the page doesn’t scroll)', async () => {
    const el = await group(SIZES);
    let prevented = '';
    el.addEventListener('keydown', (e) => (prevented += e.defaultPrevented ? 'y' : 'n'));
    // A listener on the host runs after the radio's own (the event comes from inside).
    await press(el, 'Small', ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft']);
    await expect(prevented).to.equal('yyyy');
  });

  it('right-to-left: Right is the previous radio, Left the next', async () => {
    const el = await group(SIZES);
    el.dir = 'rtl';
    await el.updateComplete;
    await expect(await press(el, 'Medium', ['ArrowRight', 'ArrowLeft', 'ArrowLeft'])).to.equal(
      'Small=s Medium=m Large=l',
    );
  });

  it('horizontal: the same keys', async () => {
    const el = await group(SIZES);
    el.orientation = 'horizontal';
    await el.updateComplete;
    await expect(await press(el, 'Small', ['ArrowRight', 'ArrowDown', 'ArrowLeft'])).to.equal(
      'Medium=m Large=l Medium=m',
    );
  });

  it('Control and Alt with an arrow are left to the engine, as a native radio; Shift moves', async () => {
    // Chromium and Firefox ignore them; WebKit moves a native radio with them, without wrapping
    // (measured, Stage 5). Minnow leaves them alone, so each engine matches its native radio.
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <input type="radio" name="n" id="n1" /><input type="radio" name="n" id="n2" />
      </div>`,
    );
    const native = async (key: string) => {
      wrapper.querySelector<HTMLInputElement>('#n1')!.focus();
      await sendKeys({ press: key });
      return document.activeElement?.id === 'n2';
    };
    const moves = [await native('Control+ArrowDown'), await native('Alt+ArrowDown')];
    wrapper.remove();
    const el = await group(SIZES);
    for (const [i, key] of ['Control+ArrowDown', 'Alt+ArrowDown'].entries()) {
      await expect(`${key} ${await press(el, 'Small', [key])}`).to.equal(
        `${key} ${moves[i] ? 'Medium=m' : 'Small=m'}`,
      );
    }
    await expect(await press(el, 'Small', ['Shift+ArrowDown'])).to.equal('Medium=m');
  });

  it('Home and End do nothing (not in APG, nor native)', async () => {
    const el = await group(SIZES);
    await expect(await press(el, 'Medium', ['Home', 'End'])).to.equal('Medium=m Medium=m');
  });
});

describe('minnow-radio-group Enter', () => {
  async function inForm(markup: string) {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form>${markup}</form>`;
    const form = wrapper.querySelector('form')!;
    const el = form.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    let submits = 0;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submits++;
    });
    return { form, el, submits: () => submits };
  }

  it('clicks the form’s default button, without checking the radio (as native)', async () => {
    const { el, submits } = await inForm(`${SIZES}<button>Go</button>`);
    await expect(await press(el, 'Small', ['Enter'])).to.equal('Small=m');
    await expect(submits()).to.equal(1);
  });

  it('counts a minnow-button submit button', async () => {
    await import('../button/button.js');
    const { el, submits } = await inForm(`${SIZES}<minnow-button type="submit">Go</minnow-button>`);
    await customElements.whenDefined('minnow-button');
    await press(el, 'Medium', ['Enter']);
    await expect(submits()).to.equal(1);
  });

  it('without a submit button, or with a disabled one, nothing submits', async () => {
    const plain = await inForm(SIZES);
    await press(plain.el, 'Small', ['Enter']);
    await expect(plain.submits()).to.equal(0);
    const disabled = await inForm(`${SIZES}<button disabled>Go</button>`);
    await press(disabled.el, 'Small', ['Enter']);
    await expect(disabled.submits()).to.equal(0);
  });

  it('a page listener that cancels Enter keeps the form from submitting', async () => {
    const { form, el, submits } = await inForm(`${SIZES}<button>Go</button>`);
    form.addEventListener('keydown', (e) => e.preventDefault());
    await press(el, 'Small', ['Enter']);
    await expect(submits()).to.equal(0);
  });
});

describe('minnow-radio-group focus', () => {
  it('focus(): the checked radio; with none, the first enabled one', async () => {
    const el = await group(SIZES);
    el.focus();
    await expect(focused()).to.equal('Medium');
    const none = await group(FOUR);
    const red = none.querySelector<MinnowRadio>('[value="r"]')!;
    red.disabled = true;
    await red.updateComplete;
    await none.updateComplete;
    none.focus();
    await expect(focused()).to.equal('Blue');
  });

  it('focus(): a disabled checked radio isn’t a target; all disabled, nothing', async () => {
    const el = await group(`<minnow-radio-group label="Size">
      <minnow-radio value="s">Small</minnow-radio>
      <minnow-radio value="m" checked disabled>Medium</minnow-radio>
    </minnow-radio-group>`);
    el.focus();
    await expect(focused()).to.equal('Small');
    el.blur();
    el.disabled = true;
    await el.updateComplete;
    el.focus();
    await expect(focused()).to.equal('body');
  });

  it('an external label focuses the checked radio without checking another', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<label for="g">Size</label><minnow-radio-group id="g" label="Size">
      <minnow-radio value="s">Small</minnow-radio>
      <minnow-radio value="m" checked>Medium</minnow-radio></minnow-radio-group>`;
    const el = wrapper.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    wrapper.querySelector('label')!.click();
    await expect(`${focused()} ${el.value}`).to.equal('Medium m');
  });

  it('a click on the legend or hint moves no focus, as in a native fieldset', async () => {
    const el = await group(`<minnow-radio-group label="Size" hint="Pick one.">
      <minnow-radio value="s">Small</minnow-radio></minnow-radio-group>`);
    for (const name of ['label', 'hint']) {
      const box = part(el, name).getBoundingClientRect();
      await sendMouse({
        type: 'click',
        position: [Math.round(box.left + 2), Math.round(box.top + box.height / 2)],
      });
      await expect(`${name}:${focused()}`).to.equal(`${name}:body`);
    }
    await resetMouse();
  });

  it('a focused radio removed: focus moves to the radio now in its place, or the last', async () => {
    const el = await group(SIZES);
    controls(el)[0].focus();
    el.querySelector('[value="s"]')!.remove();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(focused()).to.equal('Medium');
    controls(el)[1].focus();
    el.querySelector('[value="l"]')!.remove();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(focused()).to.equal('Medium');
  });
});

describe('minnow-radio-group styling', () => {
  let still: HTMLStyleElement;
  // Sizes and colors come from tokens (CLAUDE.md section 5, testing row).
  before(async () => {
    if (!document.querySelector('link[data-test-tokens]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/tokens/tokens.css';
      link.dataset.testTokens = '';
      const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
      document.head.append(link);
      await loaded;
    }
    // Transitions would make color reads depend on timing (CLAUDE.md 5, testing row).
    still = document.createElement('style');
    still.textContent = ':root { --minnow-motion-duration-short: 0s; }';
    document.head.append(still);
  });

  after(() => still.remove());

  afterEach(async () => {
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
    await resetMouse();
  });

  /** Parses a computed `rgb()` / `rgba()` color into channels. */
  const rgb = (color: string) => (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);

  /** WCAG 2.x contrast ratio between two computed colors. */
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

  /** Resolves a CSS color keyword (e.g. a system color) to its computed value. */
  function resolveColor(value: string): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  const surface = () => {
    const page = getComputedStyle(document.body).backgroundColor;
    return page === 'rgba(0, 0, 0, 0)' ? 'rgb(255, 255, 255)' : page;
  };
  /** The nth radio's part (row, control, indicator, ...). */
  const nth = (el: MinnowRadioGroup, name: string, i: number) =>
    el.shadowRoot!.querySelectorAll<HTMLElement>(`[part="${name}"]`)[i];
  const style = (el: MinnowRadioGroup, name: string, i = 0) => getComputedStyle(nth(el, name, i));

  it('the fieldset is reset: no border, margin, or padding', async () => {
    const el = await group(SIZES);
    const s = getComputedStyle(part(el, 'base'));
    await expect([s.borderTopStyle, s.marginTop, s.paddingTop].join()).to.equal('none,0px,0px');
  });

  it('a circle at the control size, round, with a 3:1 edge; each row a 24px target', async () => {
    const el = await group(SIZES);
    const box = nth(el, 'control', 0).getBoundingClientRect();
    await expect(`${box.width}x${box.height}`).to.equal('16x16');
    const s = style(el, 'control');
    await expect(s.appearance).to.equal('none');
    await expect(Number.parseFloat(s.borderTopLeftRadius) >= 8).to.equal(true);
    await expect(contrast(s.borderTopColor, surface()) >= 3).to.equal(true);
    const row = nth(el, 'radio', 0).getBoundingClientRect();
    await expect(row.height >= 24 && row.width >= 24).to.equal(true);
  });

  it('checked: the circle fills, the dot shows, and the dot contrasts 3:1 with the fill', async () => {
    const el = await group(SIZES);
    await expect([0, 1].map((i) => style(el, 'indicator', i).display).join()).to.equal(
      'none,block',
    );
    const control = style(el, 'control', 1);
    await expect(control.backgroundColor).to.equal(control.borderTopColor);
    await expect(contrast(control.backgroundColor, surface()) >= 3).to.equal(true);
    await expect(
      contrast(style(el, 'indicator', 1).backgroundColor, control.backgroundColor) >= 3,
    ).to.equal(true);
    const dot = nth(el, 'indicator', 1).getBoundingClientRect();
    const circle = nth(el, 'control', 1).getBoundingClientRect();
    // Centred over the circle.
    await expect(Math.abs(dot.x + dot.width / 2 - (circle.x + circle.width / 2)) < 1).to.equal(
      true,
    );
    await expect(Math.abs(dot.y + dot.height / 2 - (circle.y + circle.height / 2)) < 1).to.equal(
      true,
    );
  });

  it('reads radio-group tokens, then Checkbox tokens, then semantic ones', async () => {
    const el = await group(SIZES);
    el.style.setProperty('--minnow-checkbox-bg', 'rgb(1, 2, 3)');
    await expect(style(el, 'control').backgroundColor).to.equal('rgb(1, 2, 3)');
    el.style.setProperty('--minnow-radio-group-bg', 'rgb(4, 5, 6)');
    await expect(style(el, 'control').backgroundColor).to.equal('rgb(4, 5, 6)');
    el.style.setProperty('--minnow-checkbox-bg-checked', 'rgb(7, 8, 9)');
    await expect(style(el, 'control', 1).backgroundColor).to.equal('rgb(7, 8, 9)');
    el.style.setProperty('--minnow-radio-group-indicator-size', '6px');
    await expect(nth(el, 'indicator', 1).getBoundingClientRect().width).to.equal(6);
    el.style.setProperty('--minnow-radio-group-row-gap', '20px');
    const rows = [0, 1].map((i) => nth(el, 'radio', i).getBoundingClientRect());
    await expect(Math.round(rows[1].top - rows[0].bottom)).to.equal(20);
  });

  it('hover changes the edge (unchecked) or the fill (checked)', async () => {
    const el = await group(SIZES);
    const before = [
      style(el, 'control', 0).borderTopColor,
      style(el, 'control', 1).backgroundColor,
    ];
    for (const i of [0, 1]) {
      const r = nth(el, 'radio', i).getBoundingClientRect();
      await sendMouse({
        type: 'move',
        position: [Math.round(r.x + 30), Math.round(r.y + r.height / 2)],
      });
      await frames();
    }
    // Only the last hovered (checked) row is hovered now; check it, then the unchecked one.
    await expect(style(el, 'control', 1).backgroundColor === before[1]).to.equal(false);
    const r0 = nth(el, 'radio', 0).getBoundingClientRect();
    await sendMouse({
      type: 'move',
      position: [Math.round(r0.x + 30), Math.round(r0.y + r0.height / 2)],
    });
    await frames();
    await expect(style(el, 'control', 0).borderTopColor === before[0]).to.equal(false);
  });

  it('keyboard focus: a ring around the whole row, the UA ring removed from the circle', async () => {
    const el = await group(SIZES);
    // Keyboard modality: Tab from a temporary element (CLAUDE.md 5, testing row).
    const start = document.createElement('input');
    el.before(start);
    start.focus();
    await sendKeys({ press: 'Tab' });
    start.remove();
    if (!nth(el, 'control', 1).matches(':focus-visible')) {
      // Engines that don't Tab to radios (Safari's defaults): focus by script after a key.
      el.focus();
      await sendKeys({ press: 'ArrowDown' });
    }
    const focusedIndex = controls(el).findIndex((c) => c.matches(':focus-visible'));
    await expect(focusedIndex >= 0).to.equal(true);
    const row = style(el, 'radio', focusedIndex);
    await expect(row.outlineStyle).to.equal('solid');
    await expect(contrast(row.outlineColor, surface()) >= 3).to.equal(true);
    await expect(style(el, 'control', focusedIndex).outlineStyle).to.equal('none');
    await expect(style(el, 'radio', focusedIndex === 0 ? 1 : 0).outlineStyle).to.equal('none');
  });

  it('a disabled radio and a disabled group take the disabled colors', async () => {
    const el = await group(`<minnow-radio-group label="Size" hint="Pick">
      <minnow-radio value="s">Small</minnow-radio>
      <minnow-radio value="l" disabled hint="Later">Large</minnow-radio>
    </minnow-radio-group>`);
    const enabled = style(el, 'radio', 0).color;
    await expect(style(el, 'radio', 1).color === enabled).to.equal(false);
    await expect(style(el, 'radio', 1).cursor).to.equal('not-allowed');
    await expect(
      style(el, 'control', 1).backgroundColor === style(el, 'control', 0).backgroundColor,
    ).to.equal(false);
    const labelBefore = getComputedStyle(part(el, 'label')).color;
    el.disabled = true;
    await el.updateComplete;
    await expect(getComputedStyle(part(el, 'label')).color === labelBefore).to.equal(false);
    await expect(getComputedStyle(part(el, 'hint')).color).to.equal(style(el, 'radio', 0).color);
  });

  it('horizontal: one wrapping row; vertical: a column', async () => {
    const el = await group(SIZES);
    const ys = () =>
      [0, 1, 2].map((i) => Math.round(nth(el, 'radio', i).getBoundingClientRect().y));
    await expect(new Set(ys()).size).to.equal(3);
    el.orientation = 'horizontal';
    await el.updateComplete;
    await expect(new Set(ys()).size).to.equal(1);
    await expect(style(el, 'radios').flexWrap).to.equal('wrap');
  });

  it('the circle is at the inline start in both directions (RTL)', async () => {
    const el = await group(SIZES);
    const x = (name: string) => nth(el, name, 0).getBoundingClientRect().x;
    await expect(x('control') < x('radio-label')).to.equal(true);
    el.dir = 'rtl';
    await el.updateComplete;
    await expect(x('control') > x('radio-label')).to.equal(true);
  });

  it('a radio’s hint sits under its label; the error in the error color with its icon', async () => {
    const el = await group(`<minnow-radio-group label="Size" error="Sold out">
      <minnow-radio value="l" hint="Back next week.">Large</minnow-radio></minnow-radio-group>`);
    const label = nth(el, 'radio-label', 0).getBoundingClientRect();
    const hint = nth(el, 'radio-hint', 0).getBoundingClientRect();
    await expect(hint.top >= label.bottom - 1 && Math.abs(hint.x - label.x) < 1).to.equal(true);
    await expect(getComputedStyle(part(el, 'error')).display).to.equal('flex');
    await expect(contrast(getComputedStyle(part(el, 'error')).color, surface()) >= 4.5).to.equal(
      true,
    );
  });

  it('hide-label: the legend takes no space', async () => {
    const el = await group(`<minnow-radio-group label="Size" hide-label>
      <minnow-radio value="s">Small</minnow-radio></minnow-radio-group>`);
    const base = part(el, 'base').getBoundingClientRect();
    const first = nth(el, 'radio', 0).getBoundingClientRect();
    await expect(Math.round(first.top - base.top)).to.equal(0);
  });

  it('reduced motion: no transition', async () => {
    still.disabled = true;
    await emulateMedia({ reducedMotion: 'reduce' });
    const el = await group(SIZES);
    await expect(style(el, 'control').transitionDuration).to.equal('0s');
    still.disabled = false;
  });

  it('motion: the circle eases its colors otherwise', async () => {
    still.disabled = true;
    const el = await group(SIZES);
    await expect(style(el, 'control').transitionDuration === '0s').to.equal(false);
    still.disabled = false;
  });

  it('honors [hidden] on the host', async () => {
    const el = await group(SIZES);
    el.hidden = true;
    await expect(getComputedStyle(el).display).to.equal('none');
  });

  describe('forced colors', () => {
    beforeEach(async function () {
      await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
      if (!matchMedia('(forced-colors: active)').matches) this.skip();
    });

    it('circles have a ButtonText edge, checked or not; checked shows a CanvasText dot on Canvas', async () => {
      const el = await group(SIZES);
      await expect(style(el, 'control', 0).borderTopColor).to.equal(resolveColor('ButtonText'));
      await expect(style(el, 'control', 1).borderTopColor).to.equal(resolveColor('ButtonText'));
      await expect(style(el, 'control', 1).backgroundColor).to.equal(resolveColor('Canvas'));
      await expect(style(el, 'indicator', 1).backgroundColor).to.equal(resolveColor('CanvasText'));
    });

    it('disabled in GrayText (the Highlight focus ring is checked in screenshots)', async () => {
      const el = await group(`<minnow-radio-group label="Size">
        <minnow-radio value="s">Small</minnow-radio>
        <minnow-radio value="l" disabled checked>Large</minnow-radio></minnow-radio-group>`);
      await expect(style(el, 'radio', 1).color).to.equal(resolveColor('GrayText'));
      await expect(style(el, 'control', 1).borderTopColor).to.equal(resolveColor('GrayText'));
      await expect(style(el, 'indicator', 1).backgroundColor).to.equal(resolveColor('GrayText'));
    });
  });
});

describe('minnow-radio-group properties', () => {
  it('defaults', async () => {
    const el = await group(
      `<minnow-radio-group><minnow-radio value="s">Small</minnow-radio></minnow-radio-group>`,
    );
    await expect(
      [
        el.name,
        el.required,
        el.disabled,
        el.orientation,
        el.label,
        el.hint,
        el.hideLabel,
        el.error,
        el.value,
      ].join('|'),
    ).to.equal('|false|false|vertical|||false||');
    const radio = el.querySelector('minnow-radio')!;
    await expect(
      [radio.value, radio.checked, radio.disabled, radio.label, radio.hint].join('|'),
    ).to.equal('s|false|false||');
  });

  it('name, required, disabled, orientation, hide-label, and error reflect; error removes its attribute when empty', async () => {
    const el = await group(SIZES);
    el.name = 'n';
    el.required = true;
    el.disabled = true;
    el.orientation = 'horizontal';
    el.hideLabel = true;
    el.error = 'E';
    await el.updateComplete;
    const attrs = ['name', 'required', 'disabled', 'orientation', 'hide-label', 'error'].map(
      (a) => `${a}=${el.getAttribute(a)}`,
    );
    await expect(attrs.join(' ')).to.equal(
      'name=n required= disabled= orientation=horizontal hide-label= error=E',
    );
    el.error = '';
    await el.updateComplete;
    await expect(el.hasAttribute('error')).to.equal(false);
  });

  it('label and hint don’t reflect (plain text, as Input)', async () => {
    const el = await group(SIZES);
    el.label = 'L';
    el.hint = 'H';
    await el.updateComplete;
    await expect(`${el.getAttribute('label')} ${el.hasAttribute('hint')}`).to.equal('Size false');
  });

  it('a radio’s value, checked, and disabled reflect; label and hint don’t', async () => {
    const el = await group(SIZES);
    const radio = el.querySelector<MinnowRadio>('[value="s"]')!;
    radio.value = 'small';
    radio.checked = true;
    radio.disabled = true;
    radio.label = 'L';
    radio.hint = 'H';
    await radio.updateComplete;
    await expect(
      ['value', 'checked', 'disabled', 'label', 'hint'].map((a) => radio.getAttribute(a)).join('|'),
    ).to.equal('small||||');
    await expect(radio.hasAttribute('label') || radio.hasAttribute('hint')).to.equal(false);
  });

  it('a radio’s properties set later update the group', async () => {
    const el = await group(SIZES);
    const radio = el.querySelector<MinnowRadio>('[value="l"]')!;
    radio.hint = 'Back next week.';
    radio.value = 'large';
    await radio.updateComplete;
    await el.updateComplete;
    await expect(refText(controls(el)[2], 'aria-describedby')).to.equal('Back next week.');
    el.value = 'large';
    await expect(el.value).to.equal('large');
  });

  it('a radio’s checked set later changes the default only until a radio is checked', async () => {
    const el = await group(SIZES);
    const small = el.querySelector<MinnowRadio>('[value="s"]')!;
    el.querySelector<MinnowRadio>('[value="m"]')!.checked = false;
    small.checked = true;
    await small.updateComplete;
    await el.updateComplete;
    await expect(el.value).to.equal('s');
    el.value = 'l';
    small.checked = false;
    await small.updateComplete;
    await expect(el.value).to.equal('l');
  });

  it('two radios with the same value: the first is checked', async () => {
    const el = await group(`<minnow-radio-group label="A">
      <minnow-radio value="x">One</minnow-radio><minnow-radio value="x">Two</minnow-radio>
    </minnow-radio-group>`);
    el.value = 'x';
    await el.updateComplete;
    await expect(states(el)).to.equal('One:c Two:-');
  });

  it('labels lists an external <label for>; form is the owning form', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form id="f"><label for="g">Size</label>${SIZES.replace('<minnow-radio-group', '<minnow-radio-group id="g"')}</form>`;
    const el = wrapper.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    await expect(el.labels.length).to.equal(1);
    await expect(el.form?.id).to.equal('f');
  });

  it('willValidate is false while disabled; reportValidity fires invalid and shows the error', async () => {
    const el = await group(`<minnow-radio-group label="Size" required>
      <minnow-radio value="s">Small</minnow-radio></minnow-radio-group>`);
    let invalid = 0;
    el.addEventListener('invalid', () => invalid++);
    await expect(el.willValidate).to.equal(true);
    await expect(el.reportValidity()).to.equal(false);
    await el.updateComplete;
    await expect(`${invalid} ${part(el, 'error').hidden}`).to.equal('1 false');
    el.disabled = true;
    await el.updateComplete;
    await expect(`${el.willValidate} ${el.checkValidity()}`).to.equal('false true');
    await expect(part(el, 'error').hidden).to.equal(true);
  });

  it('a form reset clears user-invalid', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><minnow-radio-group label="Size" required>
      <minnow-radio value="s">Small</minnow-radio></minnow-radio-group></form>`;
    const el = wrapper.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    el.checkValidity();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).to.equal(true);
    wrapper.querySelector('form')!.reset();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).to.equal(false);
    await expect(part(el, 'error').hidden).to.equal(true);
  });

  it('formStateRestoreCallback ignores state that isn’t a string', async () => {
    const el = await group(SIZES);
    el.formStateRestoreCallback(new FormData());
    await expect(el.value).to.equal('m');
  });

  it('a click checking a radio makes the group user-invalid-aware (message shows if invalid)', async () => {
    const el = await group(`<minnow-radio-group label="Size" required>
      <minnow-radio value="s">Small</minnow-radio></minnow-radio-group>`);
    el.setCustomValidity('Not this one');
    controls(el)[0].click();
    await el.updateComplete;
    await expect(part(el, 'error').hidden).to.equal(false);
    await expect(el.matches(':state(user-invalid)')).to.equal(true);
  });

  it(':state(disabled) follows disabled and a disabled fieldset', async () => {
    const el = await group(SIZES);
    await expect(el.matches(':state(disabled)')).to.equal(false);
    el.disabled = true;
    await el.updateComplete;
    await expect(el.matches(':state(disabled)')).to.equal(true);
  });
});

describe('minnow-radio-group events', () => {
  it('a click: input (composed) then change (bubbles, not composed) on the group', async () => {
    const el = await group(SIZES);
    const seen: string[] = [];
    el.addEventListener('input', (e) => seen.push(`input:${e.bubbles}:${e.composed}:${el.value}`));
    el.addEventListener('change', (e) =>
      seen.push(`change:${e.bubbles}:${e.composed}:${e.target === el}:${el.value}`),
    );
    controls(el)[0].click();
    await expect(seen.join(' ')).to.equal('input:true:true:s change:true:false:true:s');
  });

  it('change reaches a listener on the form (it bubbles from the host)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form>${SIZES}</form>`;
    const el = wrapper.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    let changes = 0;
    wrapper.querySelector('form')!.addEventListener('change', () => changes++);
    controls(el)[2].click();
    await expect(changes).to.equal(1);
  });

  it('a click on the checked radio fires nothing but the click', async () => {
    const el = await group(SIZES);
    const events = record(el);
    controls(el)[1].click();
    await expect(events.join()).to.equal('k');
  });

  it('no events for changes in code: value, a radio’s checked, reset, restore', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form>${SIZES}</form>`;
    const el = wrapper.querySelector('minnow-radio-group')!;
    await el.updateComplete;
    const events = record(el);
    el.value = 'l';
    el.querySelector<MinnowRadio>('[value="s"]')!.checked = true;
    await el.updateComplete;
    wrapper.querySelector('form')!.reset();
    el.formStateRestoreCallback('s');
    await el.updateComplete;
    await expect(events.join()).to.equal('');
  });

  it('a page cancelling the click keeps the radio unchecked and fires no input or change', async () => {
    const el = await group(SIZES);
    el.addEventListener('click', (e) => e.preventDefault());
    const events: string[] = [];
    el.addEventListener('input', () => events.push('i'));
    el.addEventListener('change', () => events.push('c'));
    await expect(await press(el, 'Medium', ['ArrowDown'])).to.equal('Large=m');
    controls(el)[0].click();
    await el.updateComplete;
    await expect(`${el.value} ${states(el)} ${events.join()}`).to.equal(
      'm Small:- Medium:c Large:- ',
    );
  });

  it('a disabled group fires nothing on clicks, and its radios can’t be checked', async () => {
    const el = await group(SIZES);
    el.disabled = true;
    await el.updateComplete;
    const events = record(el);
    controls(el)[0].click();
    await expect(`${el.value} ${events.join()}`).to.equal('m ');
  });
});

describe('minnow-radio-group axe, more variants', () => {
  const variants: Array<[string, string]> = [
    ['required, valid', SIZES.replace('<minnow-radio-group', '<minnow-radio-group required')],
    ['right-to-left', `<div dir="rtl">${SIZES}</div>`],
    ['inside a disabled fieldset', `<fieldset disabled><legend>Order</legend>${SIZES}</fieldset>`],
    [
      'hint and error together',
      `<minnow-radio-group label="Size" hint="Pick one." error="Sold out"><minnow-radio value="s">Small</minnow-radio></minnow-radio-group>`,
    ],
    [
      'markup in radios',
      `<minnow-radio-group label="Plan"><minnow-radio value="a"><strong>Annual</strong> billing</minnow-radio><minnow-radio value="m">Monthly</minnow-radio></minnow-radio-group>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await group(markup);
      await expect(el.closest('div')).to.be.accessible();
    });
  }

  it('passes with a radio focused by the keyboard', async () => {
    const el = await group(SIZES);
    await press(el, 'Small', ['ArrowDown']);
    await expect(el.parentElement).to.be.accessible();
  });
});
