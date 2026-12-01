import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { MinnowInput } from './input.js';
import '../button/button.js';
import { resetVariantWarnings } from '../../internal/variant.js';

describe('minnow-input (scaffold)', () => {
  it('registers, renders, and has the native defaults', async () => {
    const el = await fixture<MinnowInput>(html`<minnow-input></minnow-input>`);
    await expect(customElements.get('minnow-input') === MinnowInput).to.equal(true);
    expect(el).to.be.instanceOf(MinnowInput);
    await expect(el.shadowRoot?.querySelector('[part="base"]') !== null).to.equal(true);
    await expect(
      [el.type, el.value, el.defaultValue, el.name, el.pattern, el.placeholder, el.error].join(),
    ).to.equal('text,,,,,,');
    await expect([el.disabled, el.readOnly, el.required, el.noReveal].join()).to.equal(
      'false,false,false,false',
    );
    await expect([el.minLength, el.maxLength].join()).to.equal('-1,-1');
    // Unset: the buttons use the locale's `showPassword` and `clear` terms.
    await expect(`${el.revealLabel}|${el.clearLabel}`).to.equal('undefined|undefined');
    await expect(el.label === undefined).to.equal(true);
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('reads its attributes; unknown types and bad lengths fall back like native', async () => {
    const el = await fixture<MinnowInput>(html`
      <minnow-input
        type="EMAIL"
        value="a@b.c"
        minlength="2"
        maxlength="nope"
        readonly
        required
        error="Taken"
      ></minnow-input>
    `);
    await expect([el.type, el.defaultValue, el.value, el.minLength, el.maxLength].join()).to.equal(
      'email,a@b.c,a@b.c,2,-1',
    );
    await expect([el.readOnly, el.required, el.error].join()).to.equal('true,true,Taken');
    el.type = 'number' as MinnowInput['type'];
    await expect(el.type).to.equal('text');
  });

  it('value follows defaultValue until it is set, then stays (native)', async () => {
    const el = await fixture<MinnowInput>(html`<minnow-input value="a"></minnow-input>`);
    el.defaultValue = 'b';
    await expect(el.value).to.equal('b');
    el.value = 'c';
    el.defaultValue = 'd';
    await el.updateComplete;
    await expect([el.value, el.getAttribute('value')].join()).to.equal('c,d');
  });

  it('writes no empty attributes for empty string properties', async () => {
    const el = await fixture<MinnowInput>(html`<minnow-input></minnow-input>`);
    const written = ['value', 'pattern', 'placeholder', 'autocomplete', 'error', 'minlength'];
    await expect(written.filter((a) => el.hasAttribute(a)).join()).to.equal('');
  });
});

const inner = (el: MinnowInput) =>
  el.shadowRoot!.querySelector<HTMLInputElement>('[part="input"]')!;
const part = (el: MinnowInput, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`);
/** Ids of the input's description elements, by part name. */
const describedBy = (el: MinnowInput) =>
  (inner(el).ariaDescribedByElements ?? [])
    .map((e) => e.getAttribute('part') ?? e.localName)
    .join();

async function field(markup: string): Promise<MinnowInput> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-input')!;
  await el.updateComplete;
  return el;
}

describe('minnow-input semantics', () => {
  it('renders a native input of the right type; search is a searchbox', async () => {
    const el = await field(`<minnow-input type="search"></minnow-input>`);
    await expect([inner(el).localName, inner(el).type].join()).to.equal('input,search');
    el.type = 'email';
    await el.updateComplete;
    await expect(inner(el).type).to.equal('email');
  });

  it('is named by the label slot through a shadow <label for>', async () => {
    const el = await field(`<minnow-input><span slot="label">Email</span></minnow-input>`);
    const label = part(el, 'label') as HTMLLabelElement;
    await expect([label.htmlFor, label.hidden, label.control === inner(el)].join()).to.equal(
      'input,false,true',
    );
    await expect(inner(el).hasAttribute('aria-label')).to.equal(false);
  });

  it('the label attribute is the visible label (the slot’s fallback); with neither, the label is hidden', async () => {
    const el = await field(`<minnow-input label="Search the docs"></minnow-input>`);
    const label = part(el, 'label')! as HTMLLabelElement;
    await expect(
      [
        label.hidden,
        label.textContent?.trim(),
        label.control === inner(el),
        inner(el).hasAttribute('aria-label'),
      ].join(),
    ).to.equal('false,Search the docs,true,false');
    const bare = await field(`<minnow-input></minnow-input>`);
    await expect(part(bare, 'label')!.hidden).to.equal(true);
  });

  it('the label slot wins over the attribute; hide-label hides the label but keeps it', async () => {
    const el = await field(
      `<minnow-input label="Ignored" hide-label><span slot="label">Email</span></minnow-input>`,
    );
    const label = part(el, 'label')!;
    const slot = label.querySelector('slot')!;
    const r = label.getBoundingClientRect();
    await expect(
      [
        slot
          .assignedNodes()
          .map((n) => n.textContent)
          .join(),
        label.hidden,
        r.width <= 1 && r.height <= 1,
      ].join(),
    ).to.equal('Email,false,true');
  });

  it('is described by the hint, and the hint is left out when empty', async () => {
    const el = await field(`<minnow-input><span slot="label">Name</span></minnow-input>`);
    await expect(describedBy(el)).to.equal('');
    const hint = document.createElement('span');
    hint.slot = 'hint';
    hint.textContent = 'As on your card';
    el.append(hint);
    // slotchange arrives after the append's microtask; it requests the update (CLAUDE.md 5).
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect([describedBy(el), part(el, 'hint')!.hidden].join()).to.equal('hint,false');
  });

  it('an error attribute is shown, described after the hint, and blocks submission', async () => {
    const el = await field(
      `<minnow-input name="u" error="That name is taken"><span slot="label">Username</span><span slot="hint">Letters only</span></minnow-input>`,
    );
    const error = part(el, 'error')!;
    await expect([error.hidden, error.textContent.trim()].join()).to.equal(
      'false,That name is taken',
    );
    await expect(describedBy(el)).to.equal('hint,error');
    await expect(inner(el).getAttribute('aria-invalid')).to.equal('true');
    await expect([el.matches(':state(user-invalid)'), el.validity.customError].join()).to.equal(
      'true,true',
    );
    el.error = '';
    await el.updateComplete;
    await expect(
      [error.hidden, describedBy(el), inner(el).getAttribute('aria-invalid')].join(),
    ).to.equal('true,hint,false');
    await expect(el.checkValidity()).to.equal(true);
  });

  it('a required empty field is not invalid until a submission or a committed edit', async () => {
    const el = await field(`<minnow-input required><span slot="label">City</span></minnow-input>`);
    await expect(
      [inner(el).getAttribute('aria-invalid'), part(el, 'error')!.hidden].join(),
    ).to.equal('false,true');
    await expect(el.validity.valueMissing).to.equal(true);
    el.checkValidity(); // fires invalid, as a submission does
    await el.updateComplete;
    await expect(inner(el).getAttribute('aria-invalid')).to.equal('true');
    await expect(part(el, 'error')!.textContent.trim().length > 0).to.equal(true);
    await expect(describedBy(el)).to.equal('error');
    el.value = 'Oslo';
    await el.updateComplete;
    await expect(
      [inner(el).getAttribute('aria-invalid'), part(el, 'error')!.hidden].join(),
    ).to.equal('false,true');
  });

  it('host says aria-invalid false until user-invalid; no role or aria on the host', async () => {
    const el = await field(`<minnow-input required label="City"></minnow-input>`);
    const internals = (el as unknown as { internals: ElementInternals }).internals;
    await expect(internals.ariaInvalid).to.equal('false');
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('passes disabled, readonly, required, lengths, pattern, placeholder, autocomplete', async () => {
    const el = await field(
      `<minnow-input disabled readonly required minlength="2" maxlength="9" pattern="[a-z]+" placeholder="e.g. oslo" autocomplete="address-level2"></minnow-input>`,
    );
    const i = inner(el);
    await expect(
      [
        i.disabled,
        i.readOnly,
        i.required,
        i.minLength,
        i.maxLength,
        i.pattern,
        i.placeholder,
        // Firefox's autocomplete property reads '' for address tokens; the attribute is what's set.
        i.getAttribute('autocomplete'),
      ].join(),
    ).to.equal('true,true,true,2,9,[a-z]+,e.g. oslo,address-level2');
  });

  it('a disabled fieldset disables the input', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><fieldset disabled><minnow-input label="A"></minnow-input></fieldset></form>`;
    const el = wrapper.querySelector('minnow-input')!;
    await el.updateComplete;
    await expect(inner(el).disabled).to.equal(true);
    wrapper.querySelector('fieldset')!.disabled = false;
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(inner(el).disabled).to.equal(false);
  });

  it('forwards inputmode, enterkeyhint, spellcheck, autocapitalize, autocorrect', async () => {
    const el = await field(
      `<minnow-input inputmode="numeric" enterkeyhint="search" spellcheck="false" autocapitalize="off" autocorrect="off"></minnow-input>`,
    );
    const i = inner(el);
    const names = ['inputmode', 'enterkeyhint', 'spellcheck', 'autocapitalize', 'autocorrect'];
    await expect(names.map((n) => i.getAttribute(n)).join()).to.equal(
      'numeric,search,false,off,off',
    );
    el.inputMode = 'email';
    await el.updateComplete;
    await expect(i.getAttribute('inputmode')).to.equal('email');
  });

  it('password: a show-password toggle with aria-pressed; no-reveal removes it', async () => {
    const el = await field(`<minnow-input type="password" label="Password"></minnow-input>`);
    const button = part(el, 'reveal-button') as HTMLButtonElement;
    await expect(
      [button.getAttribute('aria-label'), button.getAttribute('aria-pressed'), button.type].join(),
    ).to.equal('Show password,false,button');
    button.click();
    await el.updateComplete;
    await expect(
      [inner(el).type, part(el, 'reveal-button')!.getAttribute('aria-pressed')].join(),
    ).to.equal('text,true');
    el.noReveal = true;
    await el.updateComplete;
    await expect([part(el, 'reveal-button') === null, inner(el).type].join()).to.equal(
      'true,password',
    );
  });

  it('search: a clear button named by clear-label, only while there is a value', async () => {
    const el = await field(
      `<minnow-input type="search" label="Search" clear-label="Clear search"></minnow-input>`,
    );
    await expect(part(el, 'clear-button') === null).to.equal(true);
    el.value = 'minnow';
    await el.updateComplete;
    await expect(part(el, 'clear-button')!.getAttribute('aria-label')).to.equal('Clear search');
  });

  it('keeps a tooltip description after its own', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-input id="t-in"><span slot="label">Code</span><span slot="hint">6 digits</span></minnow-input>
      <minnow-tooltip for="t-in">From the text message</minnow-tooltip>`;
    await import('../tooltip/tooltip.js');
    const el = wrapper.querySelector('minnow-input')!;
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    el.error = 'Wrong code';
    await el.updateComplete;
    await expect(describedBy(el)).to.equal('hint,error,minnow-tooltip');
  });
});

describe('minnow-input axe', () => {
  const variants: Array<[string, string]> = [
    ['label slot', `<minnow-input><span slot="label">Email</span></minnow-input>`],
    ['label attribute', `<minnow-input label="Search"></minnow-input>`],
    [
      'hint and error',
      `<minnow-input error="Required"><span slot="label">Name</span><span slot="hint">Full name</span></minnow-input>`,
    ],
    ['disabled', `<minnow-input disabled value="x"><span slot="label">Name</span></minnow-input>`],
    ['readonly', `<minnow-input readonly value="x"><span slot="label">Name</span></minnow-input>`],
    ['password', `<minnow-input type="password"><span slot="label">Password</span></minnow-input>`],
    ['search with value', `<minnow-input type="search" value="q" label="Search"></minnow-input>`],
    [
      'adornments',
      `<minnow-input><span slot="label">Price</span><span slot="start" aria-hidden="true">$</span><span slot="end">USD</span></minnow-input>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await field(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }
});

/** The element focused inside the shadow roots, by part or tag. */
function focused(): string {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a?.getAttribute('part') ?? a?.id ?? a?.localName ?? 'none';
}

/** Whether this engine puts a native <button> in the Tab order (Safari defaults: no). */
async function buttonsTabbable(): Promise<boolean> {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div><input id="p1" /><button>b</button></div>`,
  );
  wrapper.querySelector<HTMLInputElement>('#p1')!.focus();
  await sendKeys({ press: 'Tab' });
  return document.activeElement?.localName === 'button';
}

describe('minnow-input keyboard', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('Tab: one stop for the field; the clear button is skipped', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" /><minnow-input type="search" value="q" label="Search"></minnow-input><input id="after" />`;
    const el = wrapper.querySelector('minnow-input')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    const first = focused();
    await sendKeys({ press: 'Tab' });
    await expect([first, focused()].join()).to.equal('input,after');
    await sendKeys({ press: 'Shift+Tab' });
    await expect(focused()).to.equal('input');
  });

  it('Tab: the show-password button is its own stop, like a native button', async () => {
    const tabbable = await buttonsTabbable();
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" /><minnow-input type="password" label="Password"></minnow-input><input id="after" />`;
    const el = wrapper.querySelector('minnow-input')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    const stops: string[] = [];
    // Stop at #after: with Safari's defaults (no buttons in the Tab order) a third Tab
    // would leave the page.
    for (let i = 0; i < 3 && stops.at(-1) !== 'after'; i++) {
      await sendKeys({ press: 'Tab' });
      stops.push(focused());
    }
    await expect(stops.join()).to.equal(tabbable ? 'input,reveal-button,after' : 'input,after');
  });

  it('typing edits the value and fires input; leaving after an edit fires change', async () => {
    const el = await field(`<minnow-input label="Name"></minnow-input><button id="out">x</button>`);
    const events: string[] = [];
    el.addEventListener('input', () => events.push(`input:${el.value}`));
    el.addEventListener('change', (e) => events.push(`change:${el.value}:${e.composed}`));
    el.focus();
    await sendKeys({ type: 'abc' });
    await sendKeys({ press: 'Backspace' });
    await expect(el.value).to.equal('ab');
    el.parentElement!.querySelector<HTMLButtonElement>('#out')!.focus();
    await expect(events.join(' ')).to.equal('input:a input:ab input:abc input:ab change:ab:false');
  });

  it('Home, End, and Shift+arrows select text natively', async () => {
    const el = await field(`<minnow-input label="Name" value="minnow"></minnow-input>`);
    el.focus();
    await sendKeys({ press: 'End' });
    await sendKeys({ press: 'Shift+ArrowLeft' });
    await sendKeys({ press: 'Shift+ArrowLeft' });
    await expect([el.selectionStart, el.selectionEnd].join()).to.equal('4,6');
    el.setSelectionRange(0, 3);
    await expect(inner(el).value.slice(el.selectionStart!, el.selectionEnd!)).to.equal('min');
  });

  describe('Enter (implicit submission)', () => {
    async function form(markup: string) {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<form>${markup}</form>`;
      const formEl = wrapper.querySelector('form')!;
      const submits: string[] = [];
      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        const submitter = e.submitter;
        submits.push(submitter ? submitter.id || submitter.localName : 'none');
      });
      const el = wrapper.querySelector('minnow-input')!;
      await el.updateComplete;
      return { el, submits, formEl };
    }

    it('clicks the default button', async () => {
      const { el, submits } = await form(
        `<minnow-input name="q" label="Q"></minnow-input><button id="go">Go</button><button id="second">2</button>`,
      );
      el.focus();
      await sendKeys({ press: 'Enter' });
      await expect(submits.join()).to.equal('go');
    });

    it('clicks a <minnow-button type="submit"> default button (its inner button)', async () => {
      const { el, submits, formEl } = await form(
        `<minnow-input name="q" label="Q"></minnow-input><minnow-button type="submit">Go</minnow-button>`,
      );
      await (
        formEl.querySelector('minnow-button') as unknown as { updateComplete: Promise<unknown> }
      ).updateComplete;
      el.focus();
      await sendKeys({ press: 'Enter' });
      // A <minnow-button> submits with requestSubmit(), so the event's submitter is null.
      await expect(submits.join()).to.equal('none');
    });

    it('submits a form whose only field it is, with no submit button', async () => {
      const { el, submits } = await form(`<minnow-input name="q" label="Q"></minnow-input>`);
      el.focus();
      await sendKeys({ press: 'Enter' });
      await expect(submits.join()).to.equal('none');
    });

    it('does nothing in a form of two fields with no submit button (native)', async () => {
      const { el, submits } = await form(
        `<minnow-input name="a" label="A"></minnow-input><input name="b" aria-label="B" />`,
      );
      el.focus();
      await sendKeys({ press: 'Enter' });
      await expect(submits.join()).to.equal('');
    });

    it('does nothing when the default button is disabled', async () => {
      const { el, submits } = await form(
        `<minnow-input name="a" label="A"></minnow-input><button disabled>Go</button>`,
      );
      el.focus();
      await sendKeys({ press: 'Enter' });
      await expect(submits.join()).to.equal('');
    });

    it('a page listener that cancels Enter keeps the form from submitting', async () => {
      const { el, submits } = await form(
        `<minnow-input name="q" label="Q"></minnow-input><button>Go</button>`,
      );
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') e.preventDefault();
      });
      el.focus();
      await sendKeys({ press: 'Enter' });
      await expect(submits.join()).to.equal('');
    });

    it('does nothing while composing text (IME)', async () => {
      const { el, submits } = await form(`<minnow-input name="q" label="Q"></minnow-input>`);
      inner(el).dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          isComposing: true,
          bubbles: true,
          composed: true,
        }),
      );
      await new Promise((r) => setTimeout(r));
      await expect(submits.join()).to.equal('');
    });
  });

  describe('Escape (type="search")', () => {
    it('clears the value, fires input then change, and keeps focus', async () => {
      const el = await field(
        `<minnow-input type="search" label="Search" value="tabs"></minnow-input>`,
      );
      const events: string[] = [];
      el.addEventListener('input', () => events.push('input'));
      el.addEventListener('change', () => events.push('change'));
      let prevented = false;
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') queueMicrotask(() => (prevented = e.defaultPrevented));
      });
      el.focus();
      await sendKeys({ press: 'Escape' });
      await el.updateComplete;
      await expect([el.value, events.join(), focused(), prevented].join('|')).to.equal(
        '|input,change|input|true',
      );
    });

    it('is not consumed when the field is already empty, so a dialog can close', async () => {
      const el = await field(`<minnow-input type="search" label="Search"></minnow-input>`);
      let prevented: boolean | null = null;
      el.addEventListener('keydown', (e) => {
        queueMicrotask(() => (prevented = e.defaultPrevented));
      });
      el.focus();
      await sendKeys({ press: 'Escape' });
      await expect(prevented).to.equal(false);
    });

    it('does nothing in other types', async () => {
      const el = await field(`<minnow-input label="Name" value="kept"></minnow-input>`);
      el.focus();
      await sendKeys({ press: 'Escape' });
      await expect(el.value).to.equal('kept');
    });
  });

  describe('pointer focus', () => {
    async function clickCenter(target: Element) {
      const r = target.getBoundingClientRect();
      await sendMouse({
        type: 'click',
        position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
      });
      await new Promise((r2) => requestAnimationFrame(() => requestAnimationFrame(r2)));
    }

    it('a click on a decorative adornment focuses the input', async () => {
      const el = await field(
        `<minnow-input label="Price"><span slot="start" aria-hidden="true" style="padding: 8px">$</span></minnow-input>`,
      );
      await clickCenter(el.querySelector('[slot="start"]')!);
      await expect(focused()).to.equal('input');
    });

    it('the clear button keeps focus in the field', async () => {
      const el = await field(
        `<minnow-input type="search" label="Search" value="q"></minnow-input>`,
      );
      el.focus();
      await clickCenter(part(el, 'clear-button')!);
      await el.updateComplete;
      await expect([el.value, focused()].join()).to.equal(',input');
    });

    it('the show-password button keeps focus and the caret', async () => {
      const el = await field(
        `<minnow-input type="password" label="Password" value="secret"></minnow-input>`,
      );
      el.focus();
      el.setSelectionRange(2, 2);
      await clickCenter(part(el, 'reveal-button')!);
      await el.updateComplete;
      await expect([inner(el).type, focused(), el.selectionStart].join()).to.equal('text,input,2');
    });
  });
});

describe('minnow-input styling', () => {
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
  });

  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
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

  /** A CSS color or variable, resolved to rgb() through a probe. */
  function resolve(value: string): string {
    const probe = document.createElement('div');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  const cs = (el: Element) => getComputedStyle(el);
  const placeholderColor = (el: MinnowInput) => getComputedStyle(inner(el), '::placeholder').color;

  it('meets contrast in light and dark: text, placeholder, hint, error, edges, focus ring', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const page = resolve('var(--minnow-color-surface)');
      const el = await field(
        `<minnow-input placeholder="e.g. Oslo" error="Required"><span slot="label">City</span><span slot="hint">Where you live</span></minnow-input>`,
      );
      const fieldBox = part(el, 'field')!;
      const bg = cs(fieldBox).backgroundColor;
      const check = (name: string, fg: string, against: string, min: number) =>
        results.push(`${theme} ${name} ${contrast(fg, against).toFixed(2)}/${min}`);
      check('text', cs(inner(el)).color, bg, 4.5);
      check('placeholder', placeholderColor(el), bg, 4.5);
      check('label', cs(part(el, 'label')!).color, page, 4.5);
      check('hint', cs(part(el, 'hint')!).color, page, 4.5);
      check('error', cs(part(el, 'error')!).color, page, 4.5);
      check('edge (invalid)', cs(fieldBox).borderTopColor, page, 3);
      el.error = '';
      await el.updateComplete;
      check('edge', cs(fieldBox).borderTopColor, page, 3);
      check('focus ring', resolve('var(--minnow-focus-ring-color)'), page, 3);
    }
    const failing = results.filter((r) => {
      const [value, min] = r.split(' ').pop()!.split('/').map(Number);
      return value < min;
    });
    await expect(failing.join(' | ')).to.equal('');
  });

  it('the field and its buttons are at least 24 x 24', async () => {
    const el = await field(`<minnow-input type="password" label="Password"></minnow-input>`);
    const f = part(el, 'field')!.getBoundingClientRect();
    const b = part(el, 'reveal-button')!.getBoundingClientRect();
    await expect([f.height >= 24, b.width >= 24, b.height >= 24].join()).to.equal('true,true,true');
  });

  it('the field draws the focus ring while the input has focus', async () => {
    const el = await field(`<minnow-input label="Name"></minnow-input>`);
    const before = cs(part(el, 'field')!).outlineStyle;
    el.focus();
    const ring = cs(part(el, 'field')!);
    await expect([before, ring.outlineStyle, parseFloat(ring.outlineWidth) >= 2].join()).to.equal(
      'none,solid,true',
    );
    await expect(ring.outlineColor).to.equal(resolve('var(--minnow-focus-ring-color)'));
  });

  it('read-only, disabled, and user-invalid look different from the default', async () => {
    // No easing, so each color is read at its end value.
    const el = await field(
      `<minnow-input label="Name" value="x" style="--minnow-motion-duration-short: 0s"></minnow-input>`,
    );
    const fieldBox = part(el, 'field')!;
    const base = [cs(fieldBox).backgroundColor, cs(fieldBox).borderTopColor].join();
    el.readOnly = true;
    await el.updateComplete;
    await expect(cs(fieldBox).backgroundColor).to.equal(
      resolve('var(--minnow-color-surface-raised)'),
    );
    el.readOnly = false;
    el.disabled = true;
    await el.updateComplete;
    await expect([cs(fieldBox).backgroundColor, cs(fieldBox).borderTopColor].join()).to.equal(
      [
        resolve('var(--minnow-color-disabled-bg)'),
        resolve('var(--minnow-color-disabled-fg)'),
      ].join(),
    );
    el.disabled = false;
    el.error = 'Wrong';
    await el.updateComplete;
    await expect(cs(fieldBox).borderTopColor).to.equal(
      resolve('var(--minnow-color-danger-border)'),
    );
    el.error = '';
    await el.updateComplete;
    await expect([cs(fieldBox).backgroundColor, cs(fieldBox).borderTopColor].join()).to.equal(base);
  });

  it('typed text never goes below 16px, even if the token is set smaller', async () => {
    const el = await field(
      `<minnow-input label="Name" style="--minnow-input-font-size: 0.75rem"></minnow-input>`,
    );
    await expect(cs(inner(el)).fontSize).to.equal('16px');
    el.style.setProperty('--minnow-input-font-size', '1.25rem');
    await expect(cs(inner(el)).fontSize).to.equal('20px');
  });

  it('takes its colors from tokens', async () => {
    const el = await field(
      `<minnow-input label="Name" style="--minnow-input-bg: rgb(1, 2, 3); --minnow-input-border-color: rgb(4, 5, 6)"></minnow-input>`,
    );
    const f = cs(part(el, 'field')!);
    await expect([f.backgroundColor, f.borderTopColor].join()).to.equal(
      'rgb(1, 2, 3),rgb(4, 5, 6)',
    );
  });

  it('RTL: the start adornment sits at the right', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div dir="rtl" style="inline-size: 20rem"></div>`,
    );
    wrapper.innerHTML = `<minnow-input label="Price"><span slot="start">$</span><span slot="end">USD</span></minnow-input>`;
    const el = wrapper.querySelector('minnow-input')!;
    await el.updateComplete;
    const start = part(el, 'start')!.getBoundingClientRect();
    const end = part(el, 'end')!.getBoundingClientRect();
    await expect(start.left > end.left).to.equal(true);
  });

  it('fits a narrow container (reflow): nothing wider than the host', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="inline-size: 10rem"></div>`);
    wrapper.innerHTML = `<minnow-input type="search" value="a long query" error="This message is long enough to wrap onto several lines"><span slot="label">Search</span><span slot="start" aria-hidden="true">Q</span></minnow-input>`;
    const el = wrapper.querySelector('minnow-input')!;
    await el.updateComplete;
    const host = el.getBoundingClientRect();
    const parts = ['field', 'error', 'clear-button'].map((n) =>
      part(el, n)!.getBoundingClientRect(),
    );
    await expect(
      parts.every((r) => r.right <= host.right + 0.5 && r.left >= host.left - 0.5),
    ).to.equal(true);
  });

  it('reduced motion: the edge does not ease', async () => {
    const supported = await emulateMedia({ reducedMotion: 'reduce' }).then(
      () => true,
      () => false,
    );
    if (!supported) return;
    const el = await field(`<minnow-input label="Name"></minnow-input>`);
    await expect(cs(part(el, 'field')!).transitionDuration).to.equal('0s');
  });

  it('forced colors: a visible edge, focus ring in Highlight, error icon in CanvasText', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await field(`<minnow-input label="Name" error="Wrong"></minnow-input>`);
    const f = cs(part(el, 'field')!);
    await expect([f.borderTopStyle, cs(part(el, 'error-icon')!).color].join()).to.equal(
      ['solid', resolve('CanvasText')].join(),
    );
    el.focus();
    await expect(cs(part(el, 'field')!).outlineColor).to.equal(resolve('Highlight'));
  });
});

describe('minnow-input forms and validity', () => {
  async function inForm(markup: string) {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form>${markup}</form>`;
    const form = wrapper.querySelector('form')!;
    const el = form.querySelector('minnow-input')!;
    await el.updateComplete;
    return { form, el };
  }
  const entries = (form: HTMLFormElement) =>
    [...new FormData(form).entries()]
      .map(([k, v]) => `${k}=${typeof v === 'string' ? v : v.name}`)
      .join('&');

  it('submits name=value, including an empty value (native)', async () => {
    const { form, el } = await inForm(`<minnow-input name="city" label="City"></minnow-input>`);
    await expect(entries(form)).to.equal('city=');
    el.value = 'Oslo';
    await el.updateComplete;
    await expect(entries(form)).to.equal('city=Oslo');
  });

  it('submits nothing without a name or while disabled; read-only is submitted', async () => {
    const { form } = await inForm(
      `<minnow-input label="A" value="a"></minnow-input>
       <minnow-input name="b" label="B" value="b" disabled></minnow-input>
       <minnow-input name="c" label="C" value="c" readonly></minnow-input>`,
    );
    await form.querySelector<MinnowInput>('[name="c"]')!.updateComplete;
    await expect(entries(form)).to.equal('c=c');
  });

  it('form reset restores the default value and clears the error state', async () => {
    const { form, el } = await inForm(
      `<minnow-input name="q" value="start" required label="Q"></minnow-input>`,
    );
    el.value = '';
    el.checkValidity(); // user-invalid, as after a submission
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).to.equal(true);
    form.reset();
    await el.updateComplete;
    await expect(
      [el.value, el.matches(':state(user-invalid)'), part(el, 'error')!.hidden].join(),
    ).to.equal('start,false,true');
  });

  it('restores a saved value (formStateRestoreCallback)', async () => {
    const { el } = await inForm(`<minnow-input name="q" label="Q"></minnow-input>`);
    el.formStateRestoreCallback('restored');
    await el.updateComplete;
    await expect([el.value, inner(el).value].join()).to.equal('restored,restored');
  });

  it('reports type, pattern, and length errors from the native input', async () => {
    const { el } = await inForm(`<minnow-input type="email" label="Email"></minnow-input>`);
    el.value = 'not an email';
    await el.updateComplete;
    await expect(el.validity.typeMismatch).to.equal(true);
    el.type = 'text';
    el.pattern = '[0-9]+';
    await el.updateComplete;
    await expect([el.validity.typeMismatch, el.validity.patternMismatch].join()).to.equal(
      'false,true',
    );
    el.pattern = '';
    el.minLength = 20;
    await el.updateComplete;
    // Native: length errors are only for values the user typed (not set in code).
    await expect(el.validity.tooShort).to.equal(false);
    el.focus();
    el.value = '';
    await el.updateComplete;
    await sendKeys({ type: 'abc' });
    await el.updateComplete;
    await expect(el.validity.tooShort).to.equal(true);
  });

  it('a submission with an invalid field fires invalid on the host and shows the message', async () => {
    const { form, el } = await inForm(
      `<minnow-input name="q" required label="Q"></minnow-input><button>Go</button>`,
    );
    let invalid = 0;
    el.addEventListener('invalid', () => invalid++);
    let submitted = false;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitted = true;
    });
    form.requestSubmit();
    await el.updateComplete;
    await expect([invalid, submitted, part(el, 'error')!.hidden].join()).to.equal('1,false,false');
  });

  it('setCustomValidity works, and an error attribute wins over it', async () => {
    const { el } = await inForm(`<minnow-input name="q" label="Q"></minnow-input>`);
    el.setCustomValidity('From script');
    await expect([el.validity.customError, el.validationMessage].join()).to.equal(
      'true,From script',
    );
    el.error = 'From the attribute';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('From the attribute');
    el.error = '';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('From script');
    el.setCustomValidity('');
    await expect(el.checkValidity()).to.equal(true);
  });

  it('disabled and read-only fields are not validated', async () => {
    const { el } = await inForm(`<minnow-input required disabled label="Q"></minnow-input>`);
    await expect([el.willValidate, el.checkValidity()].join()).to.equal('false,true');
    el.disabled = false;
    el.readOnly = true;
    await el.updateComplete;
    await expect(el.checkValidity()).to.equal(true);
  });

  it('labels and form are the platform ones; an external <label for> focuses the field', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><label for="ext">Outside label</label><minnow-input id="ext"></minnow-input></form>`;
    const el = wrapper.querySelector('minnow-input')!;
    await el.updateComplete;
    await expect([el.labels.length, el.form === wrapper.querySelector('form')].join()).to.equal(
      '1,true',
    );
    wrapper.querySelector('label')!.click();
    await expect(focused()).to.equal('input');
  });

  it('fires no events when value, type, or error change in code', async () => {
    const el = await field(`<minnow-input type="search" label="Q"></minnow-input>`);
    const events: string[] = [];
    for (const name of ['input', 'change', 'invalid'])
      el.addEventListener(name, () => events.push(name));
    el.value = 'x';
    el.type = 'text';
    el.error = 'E';
    await el.updateComplete;
    await expect(events.join()).to.equal('');
  });

  it('setRangeText replaces text and updates value without events', async () => {
    const el = await field(`<minnow-input label="Q" value="hello world"></minnow-input>`);
    let events = 0;
    el.addEventListener('input', () => events++);
    el.setRangeText('there', 6, 11);
    await expect([el.value, events].join()).to.equal('hello there,0');
    el.select();
    await expect([el.selectionStart, el.selectionEnd].join()).to.equal(
      [0, 'hello there'.length].join(),
    );
  });

  it('works after being moved in the document', async () => {
    const el = await field(`<minnow-input label="Q" value="kept" required></minnow-input>`);
    const other = document.createElement('div');
    document.body.append(other);
    other.append(el);
    await el.updateComplete;
    await expect([inner(el).value, inner(el).required].join()).to.equal('kept,true');
    other.remove();
  });
});

describe('minnow-input axe, more variants', () => {
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-minnow-theme');
  });

  it('passes with a browser error shown (user-invalid required field)', async () => {
    const el = await field(`<minnow-input required><span slot="label">City</span></minnow-input>`);
    el.checkValidity();
    await el.updateComplete;
    await expect(el.parentElement).to.be.accessible();
  });

  it('passes in the dark theme: placeholder, hint, error, disabled', async () => {
    document.documentElement.setAttribute('data-minnow-theme', 'dark');
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="background: var(--minnow-color-surface); padding: 1rem"></div>`,
    );
    wrapper.innerHTML = `<minnow-input placeholder="e.g. Oslo" error="Required"><span slot="label">City</span><span slot="hint">Where you live</span></minnow-input>
      <minnow-input disabled value="x"><span slot="label">Disabled</span></minnow-input>`;
    await wrapper.querySelector('minnow-input')!.updateComplete;
    await expect(wrapper).to.be.accessible();
  });

  it('passes right-to-left with adornments', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl" lang="ar"></div>`);
    wrapper.innerHTML = `<minnow-input value="٤٢"><span slot="label">السعر</span><span slot="end">ر.س</span></minnow-input>`;
    await wrapper.querySelector('minnow-input')!.updateComplete;
    await expect(wrapper).to.be.accessible();
  });

  it('passes for every type', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = ['text', 'email', 'url', 'tel', 'password', 'search']
      .map(
        (t) => `<minnow-input type="${t}" value="v"><span slot="label">${t}</span></minnow-input>`,
      )
      .join('');
    await Promise.all([...wrapper.querySelectorAll('minnow-input')].map((e) => e.updateComplete));
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-input hint attribute', () => {
  it('the hint attribute is the visible hint (the slot’s fallback) and describes the control', async () => {
    const el = await field(`<minnow-input label="A" hint="Use whole numbers"></minnow-input>`);
    await expect(
      [part(el, 'hint')!.hidden, part(el, 'hint')!.textContent?.trim(), describedBy(el)].join('|'),
    ).to.equal('false|Use whole numbers|hint');
  });

  it('the hint slot wins over the attribute; with neither, there is no hint', async () => {
    const el = await field(
      `<minnow-input label="A" hint="Ignored"><span slot="hint">From the slot</span></minnow-input>`,
    );
    const slot = part(el, 'hint')!.querySelector('slot')!;
    await expect(
      slot
        .assignedNodes()
        .map((n) => n.textContent)
        .join(),
    ).to.equal('From the slot');
    const bare = await field(`<minnow-input label="B"></minnow-input>`);
    await expect([part(bare, 'hint')!.hidden, describedBy(bare)].join('|')).to.equal('true|');
  });

  it('setting hint later adds the hint and its description; clearing it removes both', async () => {
    const el = await field(`<minnow-input label="A"></minnow-input>`);
    el.hint = 'Later';
    await el.updateComplete;
    const added = [part(el, 'hint')!.hidden, describedBy(el)].join('|');
    el.hint = undefined;
    await el.updateComplete;
    await expect([added, part(el, 'hint')!.hidden, describedBy(el)].join('|')).to.equal(
      'false|hint|true|',
    );
  });
});

describe('minnow-input variants', () => {
  const original = console.warn;
  let warnings: string[] = [];

  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
  });

  beforeEach(() => {
    warnings = [];
    console.warn = (...args: unknown[]) => warnings.push(args.join(' '));
    resetVariantWarnings();
  });

  afterEach(async () => {
    console.warn = original;
    document.documentElement.removeAttribute('data-minnow-theme');
    await emulateMedia({ forcedColors: 'none' }).catch(() => undefined);
  });

  const VARIANTS = ['outlined', 'filled', 'underlined'] as const;
  const cs = (el: Element) => getComputedStyle(el);

  /** A CSS color or variable, resolved to rgb() through a probe. */
  function resolve(value: string, property = 'color'): string {
    const probe = document.createElement('div');
    probe.style.setProperty(property, value);
    probe.style.borderStyle = 'solid';
    document.body.append(probe);
    const computed = getComputedStyle(probe).getPropertyValue(property);
    probe.remove();
    return computed;
  }

  function contrast(a: string, b: string): number {
    const lum = (c: string) => {
      const [r, g, bl] = (c.match(/[\d.]+/g) ?? []).map(Number).map((v) => {
        const x = v / 255;
        return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  /** The field's four edge widths (top, right, bottom, left), its background, and corners. */
  function look(el: MinnowInput): string {
    const f = cs(part(el, 'field')!);
    return [
      f.borderTopWidth,
      f.borderRightWidth,
      f.borderBottomWidth,
      f.borderLeftWidth,
      f.backgroundColor,
      f.borderTopLeftRadius,
      f.borderBottomLeftRadius,
      f.paddingLeft,
    ].join(' ');
  }

  it('defaults to outlined and reflects; reads filled and underlined', async () => {
    const el = await field(`<minnow-input label="Name"></minnow-input>`);
    await expect([el.variant, el.getAttribute('variant')].join()).to.equal('outlined,outlined');
    el.variant = 'filled';
    await el.updateComplete;
    await expect(el.getAttribute('variant')).to.equal('filled');
    el.setAttribute('variant', 'underlined');
    await expect(el.variant).to.equal('underlined');
    await expect(warnings.length).to.equal(0);
  });

  it('an unknown value reads and looks like outlined, and warns once per page', async () => {
    const outlined = await field(`<minnow-input label="A"></minnow-input>`);
    const odd = await field(`<minnow-input label="B" variant="boxed"></minnow-input>`);
    await field(`<minnow-input label="C" variant="dotted"></minnow-input>`);
    await expect(odd.variant).to.equal('outlined');
    await expect(look(odd)).to.equal(look(outlined));
    await expect(warnings.length).to.equal(1);
    await expect(warnings[0].startsWith('<minnow-input>: unknown variant "boxed"')).to.equal(true);
  });

  it('outlined: a full border on every side, the control radius, inline padding', async () => {
    const el = await field(`<minnow-input label="Name"></minnow-input>`);
    const w = resolve('var(--minnow-border-width)', 'border-top-width');
    const f = cs(part(el, 'field')!);
    await expect(
      [f.borderTopWidth, f.borderRightWidth, f.borderBottomWidth, f.borderLeftWidth].join(),
    ).to.equal([w, w, w, w].join());
    await expect(f.backgroundColor).to.equal(resolve('var(--minnow-color-surface)'));
    await expect(f.borderBottomLeftRadius).to.equal(
      resolve('var(--minnow-radius-control)', 'border-top-left-radius'),
    );
  });

  it('filled: raised background, a strong bottom edge only, square bottom corners', async () => {
    const el = await field(`<minnow-input label="Name" variant="filled"></minnow-input>`);
    const f = cs(part(el, 'field')!);
    const strong = resolve('var(--minnow-border-width-strong)', 'border-top-width');
    await expect(
      [f.borderTopWidth, f.borderRightWidth, f.borderBottomWidth, f.borderLeftWidth].join(),
    ).to.equal(['0px', '0px', strong, '0px'].join());
    await expect(f.backgroundColor).to.equal(resolve('var(--minnow-color-surface-raised)'));
    await expect([f.borderTopLeftRadius === '0px', f.borderBottomLeftRadius].join()).to.equal(
      'false,0px',
    );
  });

  it('underlined: no background, corners, or inline padding; a strong bottom edge only', async () => {
    const el = await field(`<minnow-input label="Name" variant="underlined"></minnow-input>`);
    const f = cs(part(el, 'field')!);
    const strong = resolve('var(--minnow-border-width-strong)', 'border-top-width');
    await expect(
      [f.borderTopWidth, f.borderRightWidth, f.borderBottomWidth, f.borderLeftWidth].join(),
    ).to.equal(['0px', '0px', strong, '0px'].join());
    await expect(
      [f.backgroundColor, f.borderTopLeftRadius, f.paddingLeft, f.paddingRight].join(),
    ).to.equal('rgba(0, 0, 0, 0),0px,0px,0px');
  });

  it('component tokens restyle a variant', async () => {
    const el = await field(
      `<minnow-input label="Name" variant="filled" style="--minnow-input-filled-bg: rgb(1, 2, 3); --minnow-input-underline-width: 3px"></minnow-input>`,
    );
    const f = cs(part(el, 'field')!);
    await expect([f.backgroundColor, f.borderBottomWidth].join()).to.equal('rgb(1, 2, 3),3px');
  });

  it('every state looks the same in each variant: hover-free colors, invalid, read-only, disabled', async () => {
    const seen: Record<string, string[]> = {};
    for (const variant of VARIANTS) {
      const el = await field(
        `<minnow-input label="Name" variant="${variant}" style="--minnow-motion-duration-short: 0s"></minnow-input>`,
      );
      const f = part(el, 'field')!;
      const states: string[] = [];
      states.push(cs(f).borderBottomColor);
      el.error = 'Wrong';
      await el.updateComplete;
      states.push(`${cs(f).borderBottomColor} ${part(el, 'error')!.hidden ? 'no-error' : 'error'}`);
      el.error = '';
      el.readOnly = true;
      await el.updateComplete;
      states.push(cs(f).backgroundColor);
      el.readOnly = false;
      el.disabled = true;
      await el.updateComplete;
      states.push(`${cs(f).borderBottomColor} ${cs(f).backgroundColor}`);
      seen[variant] = states;
    }
    // Background at rest differs by variant; every state rule after it is shared.
    await expect(seen.filled.join('|')).to.equal(seen.outlined.join('|'));
    await expect(seen.underlined.join('|')).to.equal(seen.outlined.join('|'));
    await expect(seen.outlined[1]).to.equal(
      `${resolve('var(--minnow-color-danger-border)')} error`,
    );
  });

  it('the focus ring is the same in every variant', async () => {
    const rings: string[] = [];
    for (const variant of VARIANTS) {
      const el = await field(`<minnow-input label="Name" variant="${variant}"></minnow-input>`);
      el.focus();
      const f = cs(part(el, 'field')!);
      rings.push([f.outlineStyle, f.outlineWidth, f.outlineColor].join(' '));
    }
    await expect(new Set(rings).size).to.equal(1);
    await expect(rings[0].startsWith('solid')).to.equal(true);
  });

  it('the bottom edge meets 3:1 against the page, and text 4.5:1 on the field, light and dark', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const page = resolve('var(--minnow-color-surface)');
      for (const variant of VARIANTS) {
        const el = await field(
          `<minnow-input label="Name" variant="${variant}" placeholder="e.g. Ada" style="--minnow-motion-duration-short: 0s"></minnow-input>`,
        );
        const f = cs(part(el, 'field')!);
        const bg = variant === 'underlined' ? page : f.backgroundColor;
        results.push(
          `${theme} ${variant} edge ${contrast(f.borderBottomColor, page).toFixed(2)} 3`,
        );
        results.push(
          `${theme} ${variant} text ${contrast(cs(inner(el)).color, bg).toFixed(2)} 4.5`,
        );
        results.push(
          `${theme} ${variant} placeholder ${contrast(getComputedStyle(inner(el), '::placeholder').color, bg).toFixed(2)} 4.5`,
        );
      }
    }
    const low = results.filter((r) => {
      const [ratio, min] = r.split(' ').slice(-2).map(Number);
      return ratio < min;
    });
    await expect(low.join(' | ')).to.equal('');
  });

  it('forced colors: every variant keeps a visible bottom edge; filled uses Field', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    for (const variant of VARIANTS) {
      const el = await field(`<minnow-input label="Name" variant="${variant}"></minnow-input>`);
      const f = cs(part(el, 'field')!);
      await expect(
        `${variant} ${f.borderBottomStyle} ${parseFloat(f.borderBottomWidth) > 0}`,
      ).to.equal(`${variant} solid true`);
    }
    const filled = await field(`<minnow-input label="Name" variant="filled"></minnow-input>`);
    await expect(cs(part(filled, 'field')!).backgroundColor).to.equal(resolve('Field'));
  });

  it('passes axe in every variant: rest, error, read-only, disabled; light, dark, and RTL', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const wrapper = await fixture<HTMLDivElement>(
        html`<div style="background: var(--minnow-color-surface); padding: 1rem"></div>`,
      );
      wrapper.innerHTML = VARIANTS.map(
        (v) => `
          <minnow-input variant="${v}" label="${v}" hint="A hint"></minnow-input>
          <minnow-input variant="${v}" label="${v} error" error="Required"></minnow-input>
          <minnow-input variant="${v}" label="${v} read-only" readonly value="x"></minnow-input>
          <minnow-input variant="${v}" label="${v} disabled" disabled value="x"></minnow-input>
          <div dir="rtl"><minnow-input variant="${v}" label="${v} rtl" value="٤٢"></minnow-input></div>`,
      ).join('');
      await Promise.all([...wrapper.querySelectorAll('minnow-input')].map((e) => e.updateComplete));
      await expect(wrapper).to.be.accessible();
    }
  });
});
