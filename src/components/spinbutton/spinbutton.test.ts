import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { MinnowSpinbutton } from './spinbutton.js';
import '../tooltip/tooltip.js';
import '../button/button.js';

// Sizes come from tokens (as on a real page): without them the buttons have no size and pointer
// tests miss (CLAUDE.md section 5, testing row). Loaded once for the whole file.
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

const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
    step(n);
  });

/** The deepest focused element's part, id, or tag. */
function focusedPart(): string {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a?.getAttribute('part') || a?.id || a?.localName || 'none';
}

/** Records the host's input and change events as "i<value>" / "c<value>". */
function record(el: MinnowSpinbutton): string[] {
  const events: string[] = [];
  el.addEventListener('input', () => events.push(`i${String(el.value)}`));
  el.addEventListener('change', (e) => events.push(`c${String(el.value)}${e.composed ? '!' : ''}`));
  return events;
}

/** Renders markup in a wrapper and waits for every spinbutton in it. */
async function spin(markup: string): Promise<MinnowSpinbutton> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const els = [...wrapper.querySelectorAll('minnow-spinbutton')];
  await Promise.all(els.map((e) => e.updateComplete));
  return els[0];
}

const part = (el: MinnowSpinbutton, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const inner = (el: MinnowSpinbutton) => part(el, 'input') as HTMLInputElement;
const dec = (el: MinnowSpinbutton) => part(el, 'decrement-button') as HTMLButtonElement;
const inc = (el: MinnowSpinbutton) => part(el, 'increment-button') as HTMLButtonElement;

/** What describes the field, as part names or tag names. */
const describedBy = (el: MinnowSpinbutton) =>
  (inner(el).ariaDescribedByElements ?? [])
    .map((e) => e.getAttribute('part') ?? e.localName)
    .join(',');

/** The text of the field's label, through the slot. */
const labelText = (el: MinnowSpinbutton) =>
  part(el, 'label')
    .querySelector('slot')!
    .assignedNodes({ flatten: true })
    .map((n) => n.textContent)
    .join('')
    .trim();

describe('minnow-spinbutton', () => {
  it('registers, renders, and starts empty without a value', async () => {
    const el = await fixture<MinnowSpinbutton>(html`<minnow-spinbutton></minnow-spinbutton>`);
    await expect(el instanceof MinnowSpinbutton).to.equal(true);
    await expect(customElements.get('minnow-spinbutton') === MinnowSpinbutton).to.equal(true);
    await expect(el.shadowRoot?.querySelector('[part="base"]') !== null).to.equal(true);
    await expect([el.value, el.step, el.min, el.max].join()).to.equal(',1,,');
  });
});

describe('minnow-spinbutton semantics', () => {
  it('is a native number field (the spinbutton role) named by the label slot', async () => {
    const el = await spin(
      `<minnow-spinbutton value="2"><span slot="label">Adults</span></minnow-spinbutton>`,
    );
    const label = part(el, 'label') as HTMLLabelElement;
    await expect(
      [inner(el).type, label.htmlFor, inner(el).id, labelText(el), inner(el).value].join(),
    ).to.equal('number,input,input,Adults,2');
  });

  it('the label attribute is the visible label (the slot’s fallback); hide-label hides it', async () => {
    const el = await spin(`<minnow-spinbutton label="Nights"></minnow-spinbutton>`);
    const label = part(el, 'label') as HTMLLabelElement;
    await expect(
      [
        label.hidden,
        label.textContent?.trim(),
        label.control === inner(el),
        inner(el).hasAttribute('aria-label'),
      ].join(),
    ).to.equal('false,Nights,true,false');
    el.hideLabel = true;
    await el.updateComplete;
    const r = label.getBoundingClientRect();
    await expect(r.width <= 1 && r.height <= 1).to.equal(true);
  });

  it('min and max become the native limits only when set; step always', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="1" max="8" step="0.5"></minnow-spinbutton>`,
    );
    await expect([inner(el).min, inner(el).max, inner(el).step].join()).to.equal('1,8,0.5');
    const none = await spin(`<minnow-spinbutton label="B"></minnow-spinbutton>`);
    await expect(
      [inner(none).hasAttribute('min'), inner(none).hasAttribute('max'), inner(none).step].join(),
    ).to.equal('false,false,1');
    none.step = 'any';
    await none.updateComplete;
    await expect(inner(none).step).to.equal('any');
  });

  it('valueFormatter gives aria-valuetext; none without it or while empty', async () => {
    const el = await spin(`<minnow-spinbutton label="Nights" value="3"></minnow-spinbutton>`);
    await expect(inner(el).hasAttribute('aria-valuetext')).to.equal(false);
    el.valueFormatter = (v) => `${v} nights`;
    await el.updateComplete;
    await expect(inner(el).getAttribute('aria-valuetext')).to.equal('3 nights');
    el.value = null;
    await el.updateComplete;
    await expect(inner(el).hasAttribute('aria-valuetext')).to.equal(false);
  });

  it('the hint describes the field; a tooltip description stays after it', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-spinbutton id="t-sp"><span slot="label">Adults</span><span slot="hint">1 to 8</span></minnow-spinbutton>
      <minnow-tooltip for="t-sp">Guests 13 and over</minnow-tooltip>`;
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    el.requestUpdate();
    await el.updateComplete;
    await expect(describedBy(el)).to.equal('hint,minnow-tooltip');
  });

  it('error: shown, read after the hint, invalid; blocks the form', async () => {
    const el = await spin(
      `<minnow-spinbutton name="n" error="Too many guests"><span slot="label">A</span><span slot="hint">1 to 8</span></minnow-spinbutton>`,
    );
    await expect(
      [
        part(el, 'error').hidden,
        part(el, 'error').textContent?.trim(),
        inner(el).getAttribute('aria-invalid'),
        describedBy(el),
        el.checkValidity(),
      ].join('|'),
    ).to.equal('false|Too many guests|true|hint,error|false');
  });

  it('not invalid before interaction, even when out of range or required and empty', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="5" value="2" required></minnow-spinbutton>`,
    );
    await expect(
      [
        inner(el).getAttribute('aria-invalid'),
        part(el, 'error').hidden,
        el.validity.rangeUnderflow,
      ].join(),
    ).to.equal('false,true,true');
  });

  it('invalid states come from the native field: required, the limits, the step', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="10" step="2" required></minnow-spinbutton>`,
    );
    const flags = () =>
      [
        el.validity.valueMissing,
        el.validity.rangeUnderflow,
        el.validity.rangeOverflow,
        el.validity.stepMismatch,
      ].join();
    await expect(flags()).to.equal('true,false,false,false');
    el.value = -2;
    await expect(flags()).to.equal('false,true,false,false');
    el.value = 12;
    await expect(flags()).to.equal('false,false,true,false');
    el.value = 3;
    await expect(flags()).to.equal('false,false,false,true');
  });

  it('a failed validity check (as a submit attempt) shows the browser’s message and marks it invalid', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><minnow-spinbutton name="n" label="A" max="5" value="9"></minnow-spinbutton></form>`;
    wrapper.querySelector('form')!.addEventListener('submit', (e) => e.preventDefault());
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    // checkValidity() fires the same invalid event as a submit attempt, without Firefox's
    // validation bubble, which stays up and takes the next mouse click in later tests.
    wrapper.querySelector('form')!.checkValidity();
    await el.updateComplete;
    await expect(
      [
        inner(el).getAttribute('aria-invalid'),
        part(el, 'error').hidden,
        el.matches(':state(user-invalid)'),
      ].join(),
    ).to.equal('true,false,true');
  });

  it('two named buttons out of the Tab order, controlling the field, icons hidden', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    const describe = (b: HTMLButtonElement) =>
      [
        b.type,
        b.getAttribute('tabindex'),
        b.getAttribute('aria-label'),
        b.getAttribute('aria-controls'),
        b.textContent?.trim() === '',
        b.querySelector('svg') !== null,
      ].join(' ');
    await expect([describe(dec(el)), describe(inc(el))].join(' | ')).to.equal(
      'button -1 Decrease input true true | button -1 Increase input true true',
    );
  });

  it('decrement-label and increment-label rename the buttons', async () => {
    const el = await spin(
      `<minnow-spinbutton label="Adults" decrement-label="Remove adult" increment-label="Add adult"></minnow-spinbutton>`,
    );
    await expect(
      [dec(el).getAttribute('aria-label'), inc(el).getAttribute('aria-label')].join(),
    ).to.equal('Remove adult,Add adult');
  });

  it('aria-disabled at a limit and while read-only; native disabled while disabled', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="1" max="3" value="1"></minnow-spinbutton>`,
    );
    const state = () =>
      [
        dec(el).getAttribute('aria-disabled'),
        inc(el).getAttribute('aria-disabled'),
        dec(el).disabled,
        inc(el).disabled,
      ].join();
    await expect(state()).to.equal('true,false,false,false');
    el.value = 3;
    await el.updateComplete;
    await expect(state()).to.equal('false,true,false,false');
    el.value = 2;
    el.readOnly = true;
    await el.updateComplete;
    await expect(state()).to.equal('true,true,false,false');
    el.readOnly = false;
    el.disabled = true;
    await el.updateComplete;
    await expect([state(), inner(el).disabled].join()).to.equal('false,false,true,true,true');
  });

  it('no-buttons hides both buttons', async () => {
    const el = await spin(`<minnow-spinbutton label="A" no-buttons></minnow-spinbutton>`);
    await expect([dec(el).hidden, inc(el).hidden].join()).to.equal('true,true');
  });

  it('a disabled fieldset disables the field and its buttons', async () => {
    const el = await spin(
      `<fieldset disabled><minnow-spinbutton label="A"></minnow-spinbutton></fieldset>`,
    );
    await expect([inner(el).disabled, dec(el).disabled, inc(el).disabled].join()).to.equal(
      'true,true,true',
    );
  });

  it('inputmode: numeric for whole steps, decimal for fractions; the author’s wins', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    await expect(inner(el).inputMode).to.equal('numeric');
    el.step = 0.1;
    await el.updateComplete;
    await expect(inner(el).inputMode).to.equal('decimal');
    el.step = 1;
    el.min = 0.5;
    await el.updateComplete;
    await expect(inner(el).inputMode).to.equal('decimal');
    el.setAttribute('inputmode', 'text');
    await el.updateComplete;
    await expect(inner(el).inputMode).to.equal('text');
  });

  it('a status region for button announcements, empty until then', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    const status = el.shadowRoot!.querySelector('[role="status"]');
    await expect([status !== null, status?.textContent].join()).to.equal('true,');
  });

  it('readonly, required, placeholder, and autocomplete reach the field', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" readonly required placeholder="0" autocomplete="off"></minnow-spinbutton>`,
    );
    await expect(
      [
        inner(el).readOnly,
        inner(el).required,
        inner(el).placeholder,
        inner(el).autocomplete,
      ].join(),
    ).to.equal('true,true,0,off');
  });

  it('no role or aria on the host', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="1" max="3" error="x" disabled></minnow-spinbutton>`,
    );
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });
});

describe('minnow-spinbutton values and forms', () => {
  async function inForm(markup: string) {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form>${markup}</form>`;
    const form = wrapper.querySelector('form')!;
    form.addEventListener('submit', (e) => e.preventDefault());
    const el = form.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    return { form, el };
  }
  const entries = (form: HTMLFormElement) =>
    [...new FormData(form).entries()]
      .map(([k, v]) => `${k}=${typeof v === 'string' ? v : v.name}`)
      .join('&');

  it('value is a number or null; setting it doesn’t clamp', async () => {
    const el = await spin(`<minnow-spinbutton label="A" max="5" value="3"></minnow-spinbutton>`);
    await expect(el.value).to.equal(3);
    el.value = 9;
    await el.updateComplete;
    await expect([el.value, inner(el).value].join()).to.equal('9,9');
    el.value = null;
    await el.updateComplete;
    await expect([el.value, inner(el).value].join()).to.equal(',');
  });

  it('typed text: value follows it; text that isn’t a number reads as null', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    inner(el).value = '42';
    inner(el).dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await expect(el.value).to.equal(42);
    inner(el).value = '';
    inner(el).dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await expect(el.value).to.equal(null);
  });

  it('submits the text as a native number field does; nothing when empty', async () => {
    const { form, el } = await inForm(
      `<minnow-spinbutton name="guests" label="Guests" value="2.50" step="0.01"></minnow-spinbutton>`,
    );
    await expect(entries(form)).to.equal('guests=2.50');
    el.value = null;
    await el.updateComplete;
    await expect(entries(form)).to.equal('guests=');
  });

  it('submits nothing without a name or while disabled', async () => {
    const { form, el } = await inForm(
      `<minnow-spinbutton label="A" value="1"></minnow-spinbutton>`,
    );
    await expect(entries(form)).to.equal('');
    el.name = 'n';
    el.disabled = true;
    await el.updateComplete;
    await expect(entries(form)).to.equal('');
  });

  it('reset restores the default and clears user-invalid; restore takes the saved text', async () => {
    const { form, el } = await inForm(
      `<minnow-spinbutton name="n" label="A" value="4" max="5"></minnow-spinbutton>`,
    );
    el.value = 9;
    form.checkValidity(); // as a submit attempt, without Firefox's validation bubble
    await el.updateComplete;
    form.reset();
    await el.updateComplete;
    await expect([el.value, el.matches(':state(user-invalid)')].join()).to.equal('4,false');
    el.formStateRestoreCallback('7');
    await el.updateComplete;
    await expect(el.value).to.equal(7);
  });

  it('the value attribute is the default; live changes don’t touch it', async () => {
    const el = await spin(`<minnow-spinbutton label="A" value="4"></minnow-spinbutton>`);
    el.value = 6;
    await el.updateComplete;
    await expect([el.getAttribute('value'), el.defaultValue, el.value].join()).to.equal('4,4,6');
  });

  it('page step: a tenth of the range with both limits, else ten steps, or page-step', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="200" step="5"></minnow-spinbutton>`,
    );
    await expect(el.effectivePageStep).to.equal(20);
    el.max = undefined;
    await expect(el.effectivePageStep).to.equal(50);
    el.pageStep = 3;
    await expect(el.effectivePageStep).to.equal(3);
  });
});

describe('minnow-spinbutton axe', () => {
  const variants: Array<[string, string]> = [
    [
      'label slot and hint',
      `<minnow-spinbutton min="1" max="8" value="1"><span slot="label">Adults</span><span slot="hint">1 to 8</span></minnow-spinbutton>`,
    ],
    ['label attribute', `<minnow-spinbutton label="Nights" value="3"></minnow-spinbutton>`],
    [
      'at a limit, renamed buttons',
      `<minnow-spinbutton min="0" max="8" value="0" decrement-label="Remove kid" increment-label="Add kid"><span slot="label">Kids</span></minnow-spinbutton>`,
    ],
    [
      'error',
      `<minnow-spinbutton error="Must be 8 or fewer" value="9" max="8"><span slot="label">Adults</span></minnow-spinbutton>`,
    ],
    [
      'read-only with a unit',
      `<minnow-spinbutton readonly value="2.5" step="0.5"><span slot="label">Weight</span><span slot="end">kg</span></minnow-spinbutton>`,
    ],
    ['disabled', `<minnow-spinbutton disabled><span slot="label">Rooms</span></minnow-spinbutton>`],
    [
      'no buttons',
      `<minnow-spinbutton no-buttons><span slot="label">Year</span></minnow-spinbutton>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await spin(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }
});

/** Focuses the field and presses each key, recording the value after each. */
async function press(el: MinnowSpinbutton, keys: string[]) {
  inner(el).focus();
  const values: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await el.updateComplete;
    values.push(String(el.value));
  }
  return values.join(' ');
}

describe('minnow-spinbutton keyboard', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('Up and Down step natively, each firing input then change', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="10" step="2" value="4"></minnow-spinbutton>`,
    );
    const events = record(el);
    await expect(await press(el, ['ArrowUp', 'ArrowUp', 'ArrowDown'])).to.equal('6 8 6');
    await expect(events.join(' ')).to.equal('i6 c6 i8 c8 i6 c6');
  });

  it('Home and End go to the limits, firing input then change', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="1" max="8" value="4"></minnow-spinbutton>`,
    );
    const events = record(el);
    await expect(await press(el, ['End', 'Home'])).to.equal('8 1');
    await expect(events.join(' ')).to.equal('i8 c8 i1 c1');
  });

  it('without a limit, Home and End stay text keys (the caret moves; the value doesn’t)', async () => {
    const el = await spin(`<minnow-spinbutton label="A" value="40"></minnow-spinbutton>`);
    const events = record(el);
    inner(el).focus();
    const home = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true });
    inner(el).dispatchEvent(home);
    await expect(
      [await press(el, ['Home', 'End']), home.defaultPrevented, events.length].join(),
    ).to.equal('40 40,false,0');
  });

  it('Shift + Home and Shift + End stay text-selection keys', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="9" value="5"></minnow-spinbutton>`,
    );
    inner(el).focus();
    const event = new KeyboardEvent('keydown', {
      key: 'End',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    inner(el).dispatchEvent(event);
    await expect([event.defaultPrevented, el.value].join()).to.equal('false,5');
  });

  it('Page Up and Page Down move by the page step, within the limits', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="100" value="45"></minnow-spinbutton>`,
    );
    await expect(await press(el, ['PageUp', 'PageUp', 'PageDown'])).to.equal('55 65 55');
    el.value = 95;
    await el.updateComplete;
    await expect(await press(el, ['PageUp', 'PageUp'])).to.equal('100 100');
  });

  it('Page keys without limits: ten steps; page-step overrides', async () => {
    const el = await spin(`<minnow-spinbutton label="A" step="0.5" value="1"></minnow-spinbutton>`);
    await expect(await press(el, ['PageUp'])).to.equal('6');
    el.pageStep = 2;
    await el.updateComplete;
    await expect(await press(el, ['PageDown'])).to.equal('4');
  });

  it('a key at a limit changes and fires nothing', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="10" value="10"></minnow-spinbutton>`,
    );
    const events = record(el);
    await expect(await press(el, ['End', 'PageUp', 'ArrowUp'])).to.equal('10 10 10');
    await expect(events.length).to.equal(0);
  });

  it('a key that changes nothing after Minnow set the value fires nothing (Firefox fired change)', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="10" value="8"></minnow-spinbutton>`,
    );
    const events = record(el);
    await expect(await press(el, ['End', 'ArrowUp'])).to.equal('10 10');
    await expect(events.join(' ')).to.equal('i10 c10');
  });

  it('an empty field: Page Up goes from 0 into the limits (as native stepUp)', async () => {
    const el = await spin(`<minnow-spinbutton label="A" min="5" max="50"></minnow-spinbutton>`);
    await expect(await press(el, ['PageUp'])).to.equal('5');
  });

  it('a maximum off the step: End goes to the last step below it', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="10" step="3" value="0"></minnow-spinbutton>`,
    );
    await expect(await press(el, ['End'])).to.equal('9');
  });

  it('decimal steps without floating-point noise', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="1" step="0.1" value="0.1"></minnow-spinbutton>`,
    );
    el.stepUp(2);
    await expect(el.value).to.equal(0.3);
  });

  it('read-only and modifier keys: nothing handled', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="9" value="5" readonly></minnow-spinbutton>`,
    );
    await expect(await press(el, ['End', 'PageUp', 'ArrowUp'])).to.equal('5 5 5');
    el.readOnly = false;
    await el.updateComplete;
    inner(el).focus();
    const event = new KeyboardEvent('keydown', {
      key: 'PageUp',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    inner(el).dispatchEvent(event);
    await expect([event.defaultPrevented, el.value].join()).to.equal('false,5');
  });

  it('typing keeps the text; letters are handled as each engine does (dropped, or not a number)', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    inner(el).focus();
    await sendKeys({ type: '1a2' });
    await el.updateComplete;
    // Chromium and WebKit drop the letter (12); Firefox keeps it (value null, badInput).
    const firefox = navigator.userAgent.includes('Firefox');
    await expect([el.value, el.validity.badInput].join()).to.equal(firefox ? ',true' : '12,false');
  });

  it('Tab: one stop, the field; the buttons are skipped', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" /><minnow-spinbutton label="A"></minnow-spinbutton><input id="after" />`;
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    const first = focusedPart();
    await sendKeys({ press: 'Tab' });
    await expect([first, focusedPart()].join()).to.equal('input,after');
  });

  it('Enter submits the form (implicit submission, from the shared text field)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><minnow-spinbutton name="n" label="A" value="3"></minnow-spinbutton><button>Go</button></form>`;
    const form = wrapper.querySelector('form')!;
    let submitted = '';
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitted = [...new FormData(form).values()].map(String).join();
    });
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    inner(el).focus();
    await sendKeys({ press: 'Enter' });
    await frames();
    await expect(submitted).to.equal('3');
  });

  it('Enter clicks a <minnow-button type="submit"> default button', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><minnow-spinbutton name="n" label="A" value="4"></minnow-spinbutton><minnow-button type="submit">Go</minnow-button></form>`;
    const form = wrapper.querySelector('form')!;
    let submitted = '';
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitted = [...new FormData(form).values()].map(String).join();
    });
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    await (
      wrapper.querySelector('minnow-button') as unknown as { updateComplete: Promise<unknown> }
    ).updateComplete;
    inner(el).focus();
    await sendKeys({ press: 'Enter' });
    await frames();
    await expect(submitted).to.equal('4');
  });

  it('counts as a field that blocks implicit submission without a submit button', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><minnow-spinbutton name="a" label="A"></minnow-spinbutton><minnow-spinbutton name="b" label="B"></minnow-spinbutton></form>`;
    const form = wrapper.querySelector('form')!;
    let submits = 0;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submits++;
    });
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    inner(el).focus();
    await sendKeys({ press: 'Enter' });
    await frames();
    await expect(submits).to.equal(0);
  });
});

describe('minnow-spinbutton buttons and wheel', () => {
  afterEach(async () => {
    await resetMouse();
  });

  async function clickPart(el: MinnowSpinbutton, name: string) {
    el.scrollIntoView({ block: 'center' });
    await frames(1);
    const r = part(el, name).getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
    });
    await frames();
    await el.updateComplete;
  }

  it('a mouse press steps, keeps focus in the field, and fires input then change', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="5" value="2"></minnow-spinbutton>`,
    );
    const events = record(el);
    inner(el).focus();
    await clickPart(el, 'increment-button');
    await clickPart(el, 'increment-button');
    await clickPart(el, 'decrement-button');
    await expect([el.value, focusedPart(), events.join(' ')].join(' | ')).to.equal(
      '3 | input | i3 c3 i4 c4 i3 c3',
    );
  });

  it('a mouse press while focus is elsewhere moves focus to the field', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="other" /><minnow-spinbutton label="A" value="1"></minnow-spinbutton>`;
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#other')!.focus();
    await clickPart(el, 'increment-button');
    await expect([el.value, focusedPart()].join()).to.equal('2,input');
  });

  it('at a limit, or read-only, a press does nothing', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="3" value="3"></minnow-spinbutton>`,
    );
    const events = record(el);
    inc(el).click();
    el.readOnly = true;
    await el.updateComplete;
    dec(el).click();
    await expect([el.value, events.length].join()).to.equal('3,0');
  });

  it('an empty field: + goes to the minimum, or to one step from 0', async () => {
    const el = await spin(`<minnow-spinbutton label="A" min="5"></minnow-spinbutton>`);
    inc(el).click();
    await el.updateComplete;
    const free = await spin(`<minnow-spinbutton label="B"></minnow-spinbutton>`);
    dec(free).click();
    await free.updateComplete;
    await expect([el.value, free.value].join()).to.equal('5,-1');
  });

  it('step any: the buttons move by 1', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" step="any" value="1.25"></minnow-spinbutton>`,
    );
    inc(el).click();
    await expect(el.value).to.equal(2.25);
  });

  it('a press with focus outside the field is announced in the status region (with its words)', async () => {
    const el = await spin(`<minnow-spinbutton label="Nights" value="2"></minnow-spinbutton>`);
    el.valueFormatter = (v) => `${v} nights`;
    await el.updateComplete;
    const status = el.shadowRoot!.querySelector('[role="status"]')!;
    inc(el).focus(); // as a touch screen reader does
    inc(el).click();
    await frames();
    await expect(status.textContent).to.equal('3 nights');
  });

  it('a press with focus in the field isn’t announced (the field’s own value is read)', async () => {
    const el = await spin(`<minnow-spinbutton label="A" value="2"></minnow-spinbutton>`);
    inner(el).focus();
    inc(el).click();
    await frames();
    await expect(el.shadowRoot!.querySelector('[role="status"]')!.textContent).to.equal('');
  });

  it('the mouse wheel over the focused field: read-only for that event only, so it doesn’t step', async () => {
    const el = await spin(`<minnow-spinbutton label="A" value="10"></minnow-spinbutton>`);
    inner(el).focus();
    inner(el).dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true }));
    const during = inner(el).readOnly;
    await new Promise((r) => setTimeout(r, 10));
    await expect([during, inner(el).readOnly, el.value].join()).to.equal('true,false,10');
  });

  it('the wheel guard leaves a read-only field read-only, and an unfocused field alone', async () => {
    const el = await spin(`<minnow-spinbutton label="A" value="10" readonly></minnow-spinbutton>`);
    inner(el).focus();
    inner(el).dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true }));
    await new Promise((r) => setTimeout(r, 10));
    const other = await spin(`<minnow-spinbutton label="B" value="1"></minnow-spinbutton>`);
    inner(other).dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true }));
    await expect([inner(el).readOnly, inner(other).readOnly].join()).to.equal('true,false');
  });

  it('stepUp and stepDown: within the limits, no events', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="10" step="2" value="4"></minnow-spinbutton>`,
    );
    const events = record(el);
    el.stepUp(2);
    el.stepUp(9);
    const top = el.value;
    el.stepDown(20);
    await expect([top, el.value, events.length].join()).to.equal('10,0,0');
  });
});

describe('minnow-spinbutton styling', () => {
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

  const hostColor = (el: MinnowSpinbutton, name: string) =>
    resolve(getComputedStyle(el).getPropertyValue(name).trim());

  it('meets contrast in light and dark: edge, number, buttons, label, hint, error', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const el = await spin(
        `<minnow-spinbutton value="3" min="0" max="9"><span slot="label">Adults</span><span slot="hint">0 to 9</span></minnow-spinbutton>`,
      );
      const bad = await spin(
        `<minnow-spinbutton error="Too many" value="3"><span slot="label">Kids</span></minnow-spinbutton>`,
      );
      const page = resolve('var(--minnow-color-surface)');
      const field = getComputedStyle(part(el, 'field')).backgroundColor;
      const check = (name: string, fg: string, bg: string, min: number) =>
        results.push(`${theme} ${name} ${contrast(fg, bg).toFixed(2)}/${min}`);
      check('edge', getComputedStyle(part(el, 'field')).borderTopColor, page, 3);
      check('number', getComputedStyle(inner(el)).color, field, 4.5);
      check('− button', getComputedStyle(dec(el)).color, field, 3);
      check('+ button', getComputedStyle(inc(el)).color, field, 3);
      check('label', getComputedStyle(part(el, 'label')).color, page, 4.5);
      check('hint', getComputedStyle(part(el, 'hint')).color, page, 4.5);
      check('error text', getComputedStyle(part(bad, 'error')).color, page, 4.5);
      check('error edge', getComputedStyle(part(bad, 'field')).borderTopColor, page, 3);
      check('focus ring', resolve('var(--minnow-focus-ring-color)'), page, 3);
    }
    const failing = results.filter((r) => {
      const [value, min] = r.split(' ').pop()!.split('/').map(Number);
      return value < min;
    });
    await expect(failing.join(' | ')).to.equal('');
  });

  it('the field is 10rem wide by default, never wider than its container; the label isn’t limited', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A"><span slot="hint">A long hint that is wider than the field itself</span></minnow-spinbutton>`,
    );
    const field = part(el, 'field').getBoundingClientRect().width;
    const narrow = await spin(
      `<div style="inline-size: 100px"><minnow-spinbutton label="B"></minnow-spinbutton></div>`,
    );
    await expect(
      [
        Math.round(field),
        part(el, 'hint').getBoundingClientRect().width > field,
        Math.round(part(narrow, 'field').getBoundingClientRect().width),
      ].join(),
    ).to.equal('160,true,100');
  });

  it('--minnow-spinbutton-inline-size sets the width', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" style="--minnow-spinbutton-inline-size: 240px"></minnow-spinbutton>`,
    );
    await expect(Math.round(part(el, 'field').getBoundingClientRect().width)).to.equal(240);
  });

  it('the buttons are 24 × 24 targets; the field at least 24px tall', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    const sizes = [dec(el), inc(el), part(el, 'field')].map((e) => {
      const r = e.getBoundingClientRect();
      return r.width >= 24 && r.height >= 24;
    });
    await expect(sizes.join()).to.equal('true,true,true');
  });

  it('the field draws the focus ring while the number field has focus', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    inner(el).focus();
    const cs = getComputedStyle(part(el, 'field'));
    await expect(
      [
        cs.outlineStyle,
        parseFloat(cs.outlineWidth) >= 2,
        getComputedStyle(inner(el)).outlineStyle,
      ].join(),
    ).to.equal('solid,true,none');
  });

  it('unavailable buttons (at a limit) take the disabled color', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="0" max="5" value="0"></minnow-spinbutton>`,
    );
    await expect(
      [getComputedStyle(dec(el)).color, getComputedStyle(inc(el)).color].join('|'),
    ).to.equal(
      [resolve('var(--minnow-color-disabled-fg)'), resolve('var(--minnow-color-text)')].join('|'),
    );
  });

  it('right-to-left: − at the right (the inline start), + at the left', async () => {
    const el = await spin(`<div dir="rtl"><minnow-spinbutton label="A"></minnow-spinbutton></div>`);
    await expect(
      dec(el).getBoundingClientRect().left > inc(el).getBoundingClientRect().left,
    ).to.equal(true);
  });

  it('buttons have 6px corners, and follow the field once a theme sets its radius', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    await expect(getComputedStyle(dec(el)).borderTopLeftRadius).to.equal('6px');
    await expect(getComputedStyle(part(el, 'field')).borderTopLeftRadius).to.equal('10px');
    el.style.setProperty('--minnow-input-radius', '2px');
    await expect(getComputedStyle(dec(el)).borderTopLeftRadius).to.equal('2px');
    el.style.setProperty('--minnow-spinbutton-radius', '20px');
    await expect(getComputedStyle(inc(el)).borderTopLeftRadius).to.equal('20px');
  });

  it('takes its colors from its tokens, then from Input’s (decision L)', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" style="--minnow-input-border-color: rgb(1, 2, 3); --minnow-input-bg: rgb(4, 5, 6); --minnow-spinbutton-bg: rgb(7, 8, 9)"></minnow-spinbutton>`,
    );
    const field = getComputedStyle(part(el, 'field'));
    await expect([field.borderTopColor, field.backgroundColor].join('|')).to.equal(
      'rgb(1, 2, 3)|rgb(7, 8, 9)',
    );
  });

  it('a theme for Input leaves Input itself working (shared field styles)', async () => {
    await import('../input/input.js');
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="--minnow-input-border-color: rgb(1, 2, 3)"></div>`,
    );
    wrapper.innerHTML = `<minnow-input label="A"></minnow-input>`;
    const input = wrapper.querySelector('minnow-input')!;
    await input.updateComplete;
    const field = input.shadowRoot!.querySelector<HTMLElement>('[part="field"]')!;
    await expect(getComputedStyle(field).borderTopColor).to.equal('rgb(1, 2, 3)');
  });

  it('forced colors: Field and ButtonText edge, system colors for the buttons', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await spin(`<minnow-spinbutton label="A" min="0" value="0"></minnow-spinbutton>`);
    await expect(
      [
        hostColor(el, '--_border-color'),
        hostColor(el, '--_button-fg'),
        hostColor(el, '--_fg-disabled'),
      ].join('|'),
    ).to.equal([resolve('ButtonText'), resolve('ButtonText'), resolve('GrayText')].join('|'));
  });

  it('passes axe in the dark theme', async () => {
    document.documentElement.setAttribute('data-minnow-theme', 'dark');
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="background: var(--minnow-color-surface); padding: 1rem"></div>`,
    );
    wrapper.innerHTML = `<minnow-spinbutton min="0" max="9" value="0"><span slot="label">Kids</span><span slot="hint">0 to 9</span></minnow-spinbutton>
      <minnow-spinbutton error="Too many" value="12" max="9"><span slot="label">Adults</span></minnow-spinbutton>
      <minnow-spinbutton disabled><span slot="label">Rooms</span></minnow-spinbutton>`;
    await Promise.all(
      [...wrapper.querySelectorAll('minnow-spinbutton')].map((e) => e.updateComplete),
    );
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-spinbutton API (Stage 7)', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('number attributes: bad values read as none; a bad step as 1; any', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" min="x" max="" step="-2" value="nope" page-step="z"></minnow-spinbutton>`,
    );
    await expect([el.min, el.max, el.step, el.defaultValue, el.value, el.pageStep].join()).to.equal(
      ',,1,,,',
    );
    el.setAttribute('step', 'ANY');
    await el.updateComplete;
    await expect(el.step).to.equal('any');
  });

  it('until the user or code sets it, the value follows the default', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    el.defaultValue = 7;
    await el.updateComplete;
    await expect([el.value, inner(el).value, el.getAttribute('value')].join()).to.equal('7,7,7');
    el.defaultValue = null;
    await el.updateComplete;
    await expect([el.value, el.hasAttribute('value')].join()).to.equal(',false');
  });

  it('typing then leaving the field: input as typed, change on commit (native shapes)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-spinbutton label="A"></minnow-spinbutton><input id="next" />`;
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    const seen: string[] = [];
    wrapper.addEventListener('input', (e) => {
      if (e.target === el) seen.push(`input ${e.composed} ${el.value}`);
    });
    wrapper.addEventListener('change', (e) => {
      if (e.target === el) seen.push(`change ${e.composed} ${el.value}`);
    });
    inner(el).focus();
    await sendKeys({ type: '12' });
    wrapper.querySelector<HTMLInputElement>('#next')!.focus();
    await el.updateComplete;
    await expect(seen.join(' | ')).to.equal('input true 1 | input true 12 | change false 12');
  });

  it('typed text out of range: kept, and invalid once committed (user-invalid)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-spinbutton label="A" max="8"></minnow-spinbutton><input id="next" />`;
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    inner(el).focus();
    await sendKeys({ type: '12' });
    await el.updateComplete;
    const before = inner(el).getAttribute('aria-invalid');
    wrapper.querySelector<HTMLInputElement>('#next')!.focus();
    await el.updateComplete;
    await expect(
      [before, el.value, inner(el).getAttribute('aria-invalid'), part(el, 'error').hidden].join(),
    ).to.equal('false,12,true,false');
  });

  it('changes made in code fire no events', async () => {
    const el = await spin(`<minnow-spinbutton label="A" min="0" max="9"></minnow-spinbutton>`);
    const events = record(el);
    el.value = 3;
    el.stepUp();
    el.stepDown(2);
    el.defaultValue = 4;
    el.max = 5;
    await el.updateComplete;
    await expect(events.length).to.equal(0);
  });

  it('setCustomValidity: blocks the form; an error attribute wins, and the author’s message comes back', async () => {
    const el = await spin(`<minnow-spinbutton label="A" name="n"></minnow-spinbutton>`);
    el.setCustomValidity('Pick an even number');
    await expect([el.checkValidity(), el.validationMessage].join()).to.equal(
      'false,Pick an even number',
    );
    el.error = 'Too many';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('Too many');
    el.error = '';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('Pick an even number');
    el.setCustomValidity('');
    await expect(el.reportValidity()).to.equal(true);
  });

  it('form, labels; an external <label for> focuses the field', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form id="f"><label for="sp">Guests</label><minnow-spinbutton id="sp"></minnow-spinbutton></form>`;
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    wrapper.querySelector('label')!.click();
    await expect([el.form?.id, el.labels.length, focusedPart()].join()).to.equal('f,1,input');
  });

  it('read-only: focusable, submitted, not editable by keys or buttons', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><minnow-spinbutton name="n" label="A" value="3" readonly></minnow-spinbutton></form>`;
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    inner(el).focus();
    await sendKeys({ press: 'ArrowUp' });
    await sendKeys({ press: 'PageUp' });
    inc(el).click();
    const data = [...new FormData(wrapper.querySelector('form')!).values()].map(String).join();
    await expect([focusedPart(), el.value, data].join()).to.equal('input,3,3');
  });

  it('restore with text that isn’t a number: value null, the text kept', async () => {
    const el = await spin(`<minnow-spinbutton label="A" value="1"></minnow-spinbutton>`);
    el.formStateRestoreCallback('abc');
    await el.updateComplete;
    await expect(el.value).to.equal(null);
  });

  it('select() selects the field’s text', async () => {
    const el = await spin(`<minnow-spinbutton label="A" value="1234"></minnow-spinbutton>`);
    let selected = 0;
    // A number field has no selection range to read back, so check the call reaches it.
    inner(el).select = () => {
      selected++;
    };
    el.select();
    await expect(selected).to.equal(1);
  });

  it('the − button is drawn first and + last, though the input comes first in the DOM', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A"><span slot="start">$</span></minnow-spinbutton>`,
    );
    const x = (e: Element) => Math.round(e.getBoundingClientRect().left);
    const order = [dec(el), part(el, 'start'), inner(el), inc(el)].map(x);
    const domOrder = [...part(el, 'field').children].map((c) => c.getAttribute('part')).join();
    await expect(
      [order.every((v, i) => i === 0 || v > order[i - 1]), domOrder].join(' | '),
    ).to.equal('true | start,input,end,decrement-button,increment-button');
  });

  it('focus() goes to the field; disabled takes it out of the Tab order', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    el.focus();
    const focused = focusedPart();
    el.disabled = true;
    await el.updateComplete;
    await expect([focused, inner(el).disabled, inner(el).tabIndex].join()).to.equal('input,true,0');
  });
});

describe('minnow-spinbutton axe (Stage 7 variants)', () => {
  const variants: Array<[string, string]> = [
    [
      'placeholder, no value',
      `<minnow-spinbutton placeholder="0" min="0"><span slot="label">Rooms</span></minnow-spinbutton>`,
    ],
    [
      'right-to-left',
      `<div dir="rtl" lang="ar"><minnow-spinbutton label="الضيوف" value="2"></minnow-spinbutton></div>`,
    ],
    [
      'a value formatter, a unit',
      `<minnow-spinbutton value="3" min="1"><span slot="label">Stay</span><span slot="end">nights</span></minnow-spinbutton>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await spin(markup);
      if (name.startsWith('a value formatter')) {
        el.valueFormatter = (v) => `${v} nights`;
        await el.updateComplete;
      }
      await expect(el.closest('div')).to.be.accessible();
    });
  }

  it('passes when invalid after a validity check', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><minnow-spinbutton name="n" required><span slot="label">Adults</span><span slot="hint">1 to 8</span></minnow-spinbutton></form>`;
    const el = wrapper.querySelector('minnow-spinbutton')!;
    await el.updateComplete;
    wrapper.querySelector('form')!.checkValidity();
    await el.updateComplete;
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-spinbutton hint attribute', () => {
  it('the hint attribute is the visible hint (the slot’s fallback) and describes the control', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" hint="Use whole numbers"></minnow-spinbutton>`,
    );
    await expect(
      [part(el, 'hint').hidden, part(el, 'hint').textContent?.trim(), describedBy(el)].join('|'),
    ).to.equal('false|Use whole numbers|hint');
  });

  it('the hint slot wins over the attribute; with neither, there is no hint', async () => {
    const el = await spin(
      `<minnow-spinbutton label="A" hint="Ignored"><span slot="hint">From the slot</span></minnow-spinbutton>`,
    );
    const slot = part(el, 'hint').querySelector('slot')!;
    await expect(
      slot
        .assignedNodes()
        .map((n) => n.textContent)
        .join(),
    ).to.equal('From the slot');
    const bare = await spin(`<minnow-spinbutton label="B"></minnow-spinbutton>`);
    await expect([part(bare, 'hint').hidden, describedBy(bare)].join('|')).to.equal('true|');
  });

  it('setting hint later adds the hint and its description; clearing it removes both', async () => {
    const el = await spin(`<minnow-spinbutton label="A"></minnow-spinbutton>`);
    el.hint = 'Later';
    await el.updateComplete;
    const added = [part(el, 'hint').hidden, describedBy(el)].join('|');
    el.hint = undefined;
    await el.updateComplete;
    await expect([added, part(el, 'hint').hidden, describedBy(el)].join('|')).to.equal(
      'false|hint|true|',
    );
  });
});
