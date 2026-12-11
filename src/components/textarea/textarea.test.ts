import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowTextarea, STATUS_DELAY, statusTick } from './textarea.js';
import { blocksImplicitSubmission } from '../../internal/text-field.js';
import { resetVariantWarnings } from '../../internal/variant.js';

describe('minnow-textarea (scaffold)', () => {
  it('registers, renders a native textarea, and has the approved defaults', async () => {
    const el = await fixture<MinnowTextarea>(html`<minnow-textarea></minnow-textarea>`);
    await expect(customElements.get('minnow-textarea') === MinnowTextarea).to.equal(true);
    expect(el).to.be.instanceOf(MinnowTextarea);
    const field = el.shadowRoot?.querySelector('[part="input"]');
    await expect(field?.localName ?? '').to.equal('textarea');
    await expect(
      [el.value, el.defaultValue, el.name, el.placeholder, el.error, el.variant].join(),
    ).to.equal(',,,,,outlined');
    await expect(
      [el.rows, el.maxRows, el.resize, el.minLength, el.maxLength, el.hideCount].join(),
    ).to.equal('3,,auto,-1,-1,false');
    await expect([el.disabled, el.readOnly, el.required].join()).to.equal('false,false,false');
    await expect(el.countFormatter === undefined).to.equal(true);
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });
});

const inner = (el: MinnowTextarea) =>
  el.shadowRoot!.querySelector<HTMLTextAreaElement>('[part="input"]')!;
const part = (el: MinnowTextarea, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`);
/** The textarea's description elements, by part name (or `count` for the count's text). */
const describedBy = (el: MinnowTextarea) =>
  (inner(el).ariaDescribedByElements ?? [])
    .map((e) =>
      e.hasAttribute('data-described') ? 'count' : (e.getAttribute('part') ?? e.localName),
    )
    .join();
/** The text a description element gives. */
const describedText = (el: MinnowTextarea) =>
  (inner(el).ariaDescribedByElements ?? []).map((e) => e.textContent?.trim()).join('|');
const tick = (el: MinnowTextarea) => (el as unknown as Record<symbol, () => void>)[statusTick]();
const frame = () => new Promise((r) => requestAnimationFrame(r));

async function field(markup: string): Promise<MinnowTextarea> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-textarea')!;
  await el.updateComplete;
  return el;
}

describe('minnow-textarea semantics', () => {
  it('renders a native textarea (textbox, multi-line) with rows; no role or aria-* on the host', async () => {
    const el = await field(`<minnow-textarea label="Message" rows="5"></minnow-textarea>`);
    await expect([inner(el).localName, inner(el).rows].join()).to.equal('textarea,5');
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('is named by the label slot or attribute through a shadow <label for>', async () => {
    const el = await field(
      `<minnow-textarea label="Ignored"><span slot="label">Message</span></minnow-textarea>`,
    );
    const label = part(el, 'label') as HTMLLabelElement;
    await expect([label.htmlFor, label.hidden, label.control === inner(el)].join()).to.equal(
      'input,false,true',
    );
    const byAttr = await field(`<minnow-textarea label="Notes"></minnow-textarea>`);
    const l2 = part(byAttr, 'label') as HTMLLabelElement;
    await expect([l2.textContent?.trim(), l2.control === inner(byAttr)].join()).to.equal(
      'Notes,true',
    );
    await expect(inner(byAttr).hasAttribute('aria-label')).to.equal(false);
  });

  it('hide-label keeps the label as the name, visually hidden', async () => {
    const el = await field(`<minnow-textarea label="Notes" hide-label></minnow-textarea>`);
    const r = part(el, 'label')!.getBoundingClientRect();
    await expect([part(el, 'label')!.hidden, r.width <= 1 && r.height <= 1].join()).to.equal(
      'false,true',
    );
  });

  it('passes required, readonly, disabled, minlength, maxlength, and placeholder to the textarea', async () => {
    const el = await field(
      `<minnow-textarea label="A" required readonly disabled minlength="2" maxlength="9" placeholder="Say hi" autocomplete="off"></minnow-textarea>`,
    );
    const t = inner(el);
    await expect(
      [
        t.required,
        t.readOnly,
        t.disabled,
        t.minLength,
        t.maxLength,
        t.placeholder,
        t.getAttribute('autocomplete'),
      ].join(),
    ).to.equal('true,true,true,2,9,Say hi,off');
  });

  it('forwards inputmode, enterkeyhint, spellcheck, autocapitalize, autocorrect', async () => {
    const el = await field(
      `<minnow-textarea inputmode="text" enterkeyhint="send" spellcheck="false" autocapitalize="sentences" autocorrect="off"></minnow-textarea>`,
    );
    const names = ['inputmode', 'enterkeyhint', 'spellcheck', 'autocapitalize', 'autocorrect'];
    await expect(names.map((n) => inner(el).getAttribute(n)).join()).to.equal(
      'text,send,false,sentences,off',
    );
  });

  it('a disabled fieldset disables the textarea', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><fieldset disabled><minnow-textarea label="A"></minnow-textarea></fieldset></form>`;
    const el = wrapper.querySelector('minnow-textarea')!;
    await el.updateComplete;
    await expect(inner(el).disabled).to.equal(true);
    wrapper.querySelector('fieldset')!.disabled = false;
    await frame();
    await el.updateComplete;
    await expect(inner(el).disabled).to.equal(false);
  });

  it('is described by the hint, the count, then the error', async () => {
    const el = await field(
      `<minnow-textarea label="Bio" hint="A few lines" maxlength="10" value="abc"></minnow-textarea>`,
    );
    await expect(describedBy(el)).to.equal('hint,count');
    await expect(describedText(el)).to.equal('A few lines|3 of 10 characters');
    el.error = 'Too short';
    await el.updateComplete;
    await expect(describedBy(el)).to.equal('hint,count,error');
  });

  it('shows the count only with maxlength and without hide-count', async () => {
    const el = await field(`<minnow-textarea label="Bio" value="abc"></minnow-textarea>`);
    await expect([part(el, 'count')!.hidden, describedBy(el)].join('|')).to.equal('true|');
    el.maxLength = 10;
    await el.updateComplete;
    await expect([part(el, 'count')!.hidden, describedBy(el)].join('|')).to.equal('false|count');
    el.hideCount = true;
    await el.updateComplete;
    await expect([part(el, 'count')!.hidden, describedBy(el)].join('|')).to.equal('true|');
  });

  it('the visible count ("3 / 10") is hidden from screen readers; the described form is read', async () => {
    const el = await field(
      `<minnow-textarea label="Bio" maxlength="10" value="abc"></minnow-textarea>`,
    );
    const visible = part(el, 'count')!.querySelector('[aria-hidden="true"]')!;
    const described = part(el, 'count')!.querySelector('[data-described]')!;
    await expect([visible.textContent, described.textContent].join('|')).to.equal(
      '3 / 10|3 of 10 characters',
    );
    el.value = 'abcdefg';
    await el.updateComplete;
    await expect(visible.textContent).to.equal('7 / 10');
  });

  it('counts UTF-16 code units, as maxlength does (an emoji counts two)', async () => {
    const el = await field(`<minnow-textarea label="Bio" maxlength="10"></minnow-textarea>`);
    el.value = 'hi 👋';
    await el.updateComplete;
    await expect(part(el, 'count')!.textContent.trim().startsWith('5 / 10')).to.equal(true);
  });

  it('countFormatter overrides all three texts', async () => {
    const el = await field(
      `<minnow-textarea label="Bio" maxlength="10" value="abcdefghi"></minnow-textarea>`,
    );
    el.countFormatter = (count, max, left) => ({
      visible: `${left} left`,
      described: `${count}/${max} used`,
      announced: `Only ${left} more`,
    });
    await el.updateComplete;
    await expect(part(el, 'count')!.textContent.replace(/\s+/g, ' ').trim()).to.equal(
      '1 left9/10 used',
    );
    tick(el);
    await el.updateComplete;
    await expect(part(el, 'status')!.textContent).to.equal('Only 1 more');
  });

  it('uses the element’s language for the count terms', async () => {
    const { registerTranslation } = await import('../../internal/localize.js');
    registerTranslation({
      $code: 'xx-test',
      $name: 'Test',
      characterCount: (count, max) => `${count}/${max} car.`,
      charactersLeft: (n) => `reste ${n}`,
    });
    const el = await field(
      `<minnow-textarea lang="xx-test" label="Bio" maxlength="10" value="abcdefghi"></minnow-textarea>`,
    );
    tick(el);
    await el.updateComplete;
    await expect([describedText(el), part(el, 'status')!.textContent].join('|')).to.equal(
      '9/10 car.|reste 1',
    );
  });

  it('has an empty polite status region until the count is near the limit', async () => {
    const el = await field(
      `<minnow-textarea label="Bio" maxlength="20" value="abc"></minnow-textarea>`,
    );
    const status = part(el, 'status')!;
    await expect([status.getAttribute('role'), status.textContent].join('|')).to.equal('status|');
    tick(el); // 17 left of 20: more than 10%
    await el.updateComplete;
    await expect(status.textContent).to.equal('');
    el.value = 'a'.repeat(18); // 2 left: 10%
    tick(el);
    await el.updateComplete;
    await expect(status.textContent).to.equal('2 characters left');
    el.value = 'a'.repeat(19);
    tick(el);
    await el.updateComplete;
    await expect(status.textContent).to.equal('1 character left');
    el.value = 'a'.repeat(20);
    tick(el);
    await el.updateComplete;
    await expect(status.textContent).to.equal('No characters left');
  });

  it('announces a second after typing pauses, only while focused; leaving empties it', async () => {
    const el = await field(
      `<minnow-textarea label="Bio" maxlength="10" value="abcdefgh"></minnow-textarea>`,
    );
    inner(el).focus();
    await sendKeys({ type: 'x' });
    await el.updateComplete;
    await expect(part(el, 'status')!.textContent).to.equal('');
    await new Promise((r) => setTimeout(r, STATUS_DELAY + 100));
    await frame();
    await el.updateComplete;
    await expect(part(el, 'status')!.textContent).to.equal('1 character left');
    inner(el).blur();
    await el.updateComplete;
    await expect(part(el, 'status')!.textContent).to.equal('');
  });

  it('aria-invalid follows the shown error; the host says false until then', async () => {
    const el = await field(`<minnow-textarea label="Bio" required></minnow-textarea>`);
    await expect(
      [inner(el).getAttribute('aria-invalid'), el.matches(':state(user-invalid)')].join(),
    ).to.equal('false,false');
    el.error = 'Tell us something';
    await el.updateComplete;
    await expect(
      [
        inner(el).getAttribute('aria-invalid'),
        el.matches(':state(user-invalid)'),
        part(el, 'error')!.hidden,
        part(el, 'error')!.textContent.trim(),
      ].join(),
    ).to.equal('true,true,false,Tell us something');
  });

  it('validity comes from the textarea: required and maxlength', async () => {
    const el = await field(`<minnow-textarea label="Bio" required></minnow-textarea>`);
    await expect([el.checkValidity(), el.validity.valueMissing].join()).to.equal('false,true');
    el.value = 'hello';
    await el.updateComplete;
    await expect(el.checkValidity()).to.equal(true);
  });

  it('does not block implicit submission, as a native textarea', async () => {
    const el = await field(`<minnow-textarea label="Bio"></minnow-textarea>`);
    await expect((el as unknown as Record<symbol, boolean>)[blocksImplicitSubmission]).to.equal(
      false,
    );
  });

  it('keeps a tooltip description after its own', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-textarea id="t-ta" label="Bio" hint="Short" maxlength="50"></minnow-textarea>
      <minnow-tooltip for="t-ta">Shown on your profile</minnow-tooltip>`;
    await import('../tooltip/tooltip.js');
    const el = wrapper.querySelector('minnow-textarea')!;
    await el.updateComplete;
    await frame();
    el.error = 'Required';
    await el.updateComplete;
    await expect(describedBy(el)).to.equal('hint,count,error,minnow-tooltip');
  });

  it('selection API mirrors the textarea', async () => {
    const el = await field(`<minnow-textarea label="Bio" value="hello world"></minnow-textarea>`);
    el.setSelectionRange(0, 5);
    await expect([el.selectionStart, el.selectionEnd].join()).to.equal('0,5');
    el.setRangeText('HELLO');
    await expect(el.value).to.equal('HELLO world');
  });
});

describe('minnow-textarea axe', () => {
  const variants: Array<[string, string]> = [
    ['label attribute', `<minnow-textarea label="Message"></minnow-textarea>`],
    ['label slot', `<minnow-textarea><span slot="label">Message</span></minnow-textarea>`],
    ['hidden label', `<minnow-textarea label="Message" hide-label></minnow-textarea>`],
    [
      'hint, count, and error',
      `<minnow-textarea label="Bio" hint="A few lines" maxlength="100" value="hi" error="Too short"></minnow-textarea>`,
    ],
    ['disabled', `<minnow-textarea label="Bio" disabled value="x"></minnow-textarea>`],
    ['readonly', `<minnow-textarea label="Bio" readonly value="x"></minnow-textarea>`],
    ['required', `<minnow-textarea label="Bio" required></minnow-textarea>`],
    [
      'adornments',
      `<minnow-textarea label="Note"><span slot="start" aria-hidden="true">✎</span></minnow-textarea>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await field(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }

  it('passes with the status announcing', async () => {
    const el = await field(
      `<minnow-textarea label="Bio" maxlength="10" value="abcdefghi"></minnow-textarea>`,
    );
    tick(el);
    await el.updateComplete;
    await expect(el.parentElement).to.be.accessible();
  });
});

/** The focused element through the shadow roots: its part, id, or tag. */
function focused(): string {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a ? a.getAttribute('part') || a.id || a.localName : 'none';
}

/** A form holding `markup`, recording each submit (canceled). */
async function inForm(markup: string) {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `<form>${markup}</form>`;
  const formEl = wrapper.querySelector('form')!;
  const submits: string[] = [];
  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    submits.push(e.submitter ? e.submitter.id || e.submitter.localName : 'none');
  });
  const el = wrapper.querySelector('minnow-textarea')!;
  await el.updateComplete;
  return { el, submits, formEl, wrapper };
}

/** Records whether each keydown on the host was canceled. */
function canceled(el: Element): string[] {
  const log: string[] = [];
  el.addEventListener('keydown', (e) => {
    // Read after every listener has run.
    setTimeout(() => log.push(`${(e as KeyboardEvent).key}:${e.defaultPrevented}`));
  });
  return log;
}

describe('minnow-textarea keyboard', () => {
  it('Enter inserts a line break and never submits, even with a default button', async () => {
    const { el, submits } = await inForm(
      `<minnow-textarea name="m" label="Message" value="ab"></minnow-textarea><button id="go">Go</button>`,
    );
    el.focus();
    el.setSelectionRange(1, 1);
    const log = canceled(el);
    await sendKeys({ press: 'Enter' });
    await new Promise((r) => setTimeout(r));
    await expect([JSON.stringify(el.value), submits.length, log.join()].join('|')).to.equal(
      '"a\\nb"|0|Enter:false',
    );
  });

  it('Enter in an Input still submits a form whose other field is a Textarea (native rule)', async () => {
    await import('../input/input.js');
    const { formEl, submits } = await inForm(
      `<minnow-input name="q" label="Subject"></minnow-input><minnow-textarea name="m" label="Message"></minnow-textarea>`,
    );
    const input = formEl.querySelector('minnow-input')!;
    await input.updateComplete;
    input.focus();
    await sendKeys({ press: 'Enter' });
    await expect(submits.join()).to.equal('none');
  });

  it('Control / Meta + Enter is not built in: no submit', async () => {
    const { el, submits } = await inForm(
      `<minnow-textarea name="m" label="Message"></minnow-textarea><button id="go">Go</button>`,
    );
    el.focus();
    await sendKeys({ press: 'Control+Enter' });
    await sendKeys({ press: 'Meta+Enter' });
    await expect(submits.length).to.equal(0);
  });

  it('Tab and Shift + Tab move focus; no tab character is typed', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<button id="before">Before</button><minnow-textarea label="Message"></minnow-textarea><button id="after">After</button>`;
    const el = wrapper.querySelector('minnow-textarea')!;
    await el.updateComplete;
    const steps: string[] = [];
    wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
    // WebKit leaves buttons out of the Tab order (CLAUDE.md section 5), so start from the field.
    el.focus();
    steps.push(focused());
    await sendKeys({ press: 'Tab' });
    const forward = focused();
    el.focus();
    await sendKeys({ press: 'Shift+Tab' });
    const back = focused();
    await expect(steps.join()).to.equal('input');
    await expect([forward !== 'input', back !== 'input', JSON.stringify(el.value)].join()).to.equal(
      'true,true,""',
    );
  });

  it('the arrow keys move the caret between characters and lines (native; not canceled)', async () => {
    const el = await field(`<minnow-textarea label="Message"></minnow-textarea>`);
    el.value = 'abc\ndef';
    await el.updateComplete;
    el.focus();
    el.setSelectionRange(5, 5); // after "d"
    const log = canceled(el);
    await sendKeys({ press: 'ArrowLeft' });
    const left = el.selectionStart;
    await sendKeys({ press: 'ArrowUp' });
    const up = el.selectionStart;
    await sendKeys({ press: 'ArrowDown' });
    const down = el.selectionStart;
    await sendKeys({ press: 'ArrowRight' });
    await new Promise((r) => setTimeout(r));
    await expect([left, up, down, el.selectionStart].join()).to.equal('4,0,4,5');
    await expect(log.join()).to.equal(
      'ArrowLeft:false,ArrowUp:false,ArrowDown:false,ArrowRight:false',
    );
  });

  it('Home, End, Page Up, Page Down, and Escape are left to the engine (not canceled)', async () => {
    const el = await field(`<minnow-textarea label="Message" value="abc"></minnow-textarea>`);
    el.focus();
    const log = canceled(el);
    for (const key of ['Home', 'End', 'PageUp', 'PageDown', 'Escape'])
      await sendKeys({ press: key });
    await new Promise((r) => setTimeout(r));
    await expect([log.join(), el.value].join('|')).to.equal(
      'Home:false,End:false,PageUp:false,PageDown:false,Escape:false|abc',
    );
  });

  it('typing fires input on the host (composed), and change once focus leaves after an edit', async () => {
    const el = await field(`<minnow-textarea label="Message"></minnow-textarea>`);
    const events: string[] = [];
    el.addEventListener('input', () => events.push('input'));
    el.addEventListener('change', (e) => events.push(`change:${e.composed}`));
    el.focus();
    await sendKeys({ type: 'hi' });
    el.blur();
    await expect([events.join(), el.value].join('|')).to.equal('input,input,change:false|hi');
  });

  it('in a toolbar, every key stays in the textarea (as a native textarea)', async () => {
    await import('../toolbar/toolbar.js');
    await import('../button/button.js');
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-toolbar label="Compose"><minnow-button>Bold</minnow-button><minnow-textarea label="Note" hide-label value="ab"></minnow-textarea><minnow-button>Send</minnow-button></minnow-toolbar>`;
    const el = wrapper.querySelector('minnow-textarea')!;
    await el.updateComplete;
    await (
      wrapper.querySelector('minnow-toolbar') as unknown as { updateComplete: Promise<unknown> }
    ).updateComplete;
    el.focus();
    el.setSelectionRange(2, 2); // at the end: a single-line Input would let Right leave
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'Home', 'End']) {
      await sendKeys({ press: key });
    }
    await expect(focused()).to.equal('input');
  });
});

describe('minnow-textarea focus', () => {
  it('one Tab stop: focus() and a <label for> reach the textarea, the first focusable element', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<label for="ta">Outside</label><minnow-textarea id="ta" label="Message" maxlength="10"><button slot="end">Tool</button></minnow-textarea>`;
    const el = wrapper.querySelector('minnow-textarea')!;
    await el.updateComplete;
    const first = el.shadowRoot!.querySelector(
      'textarea, input, button, [tabindex]:not([tabindex="-1"])',
    );
    await expect(first?.getAttribute('part') ?? '').to.equal('input');
    await expect(el.hasAttribute('tabindex')).to.equal(false);
    el.focus();
    await expect(focused()).to.equal('input');
    el.blur();
    wrapper.querySelector('label')!.click();
    await expect(focused()).to.equal('input');
  });

  it('a click on the field’s padding or on the count focuses the textarea', async () => {
    const el = await field(`<minnow-textarea label="Message" maxlength="10"></minnow-textarea>`);
    for (const name of ['field', 'count']) {
      el.blur();
      const r = part(el, name)!.getBoundingClientRect();
      await sendMouse({ type: 'click', position: [Math.round(r.left + 2), Math.round(r.top + 2)] });
      await frame();
      await frame();
      await expect(`${name}:${focused()}`).to.equal(`${name}:input`);
    }
    await resetMouse();
  });

  it('a disabled field is not focusable', async () => {
    const el = await field(`<minnow-textarea label="Message" disabled></minnow-textarea>`);
    el.focus();
    await expect(focused() === 'input').to.equal(false);
  });

  it('the caret and selection survive a re-render (count update)', async () => {
    const el = await field(`<minnow-textarea label="Message" maxlength="20"></minnow-textarea>`);
    el.focus();
    await sendKeys({ type: 'hello' });
    el.setSelectionRange(1, 3);
    el.hint = 'Changed';
    await el.updateComplete;
    await expect([focused(), el.selectionStart, el.selectionEnd].join()).to.equal('input,1,3');
  });
});

describe('minnow-textarea styling', () => {
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
    // The field inherits the page's font; a page line height makes the lines measurable.
    document.body.style.lineHeight = '1.5';
  });

  after(() => {
    document.body.style.removeProperty('line-height');
  });

  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  const cs = (el: Element) => getComputedStyle(el);
  /** The textarea's height in lines. */
  const lines = (el: MinnowTextarea) => {
    const t = inner(el);
    return (
      Math.round((t.getBoundingClientRect().height / parseFloat(cs(t).lineHeight)) * 100) / 100
    );
  };
  const settle = async (el: MinnowTextarea) => {
    await el.updateComplete;
    await frame();
  };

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

  it('is rows lines tall (default 3), in the page’s line height', async () => {
    const el = await field(`<minnow-textarea label="M"></minnow-textarea>`);
    await expect(lines(el)).to.equal(3);
    el.rows = 5;
    await settle(el);
    await expect(lines(el)).to.equal(5);
  });

  it('resize="auto" grows with its content from rows to max-rows, then scrolls', async () => {
    const el = await field(`<minnow-textarea label="M" rows="2" max-rows="4"></minnow-textarea>`);
    const steps = [lines(el)];
    el.value = '1\n2\n3';
    await settle(el);
    steps.push(lines(el));
    el.value = '1\n2\n3\n4\n5\n6';
    await settle(el);
    steps.push(lines(el));
    const t = inner(el);
    await expect([steps.join('→'), t.scrollHeight > t.clientHeight, cs(t).resize].join()).to.equal(
      '2→3→4,true,none',
    );
  });

  it('resize="auto" without max-rows grows without limit; the token caps it', async () => {
    const el = await field(`<minnow-textarea label="M" rows="1"></minnow-textarea>`);
    el.value = '1\n2\n3\n4\n5\n6\n7';
    await settle(el);
    const grown = lines(el);
    el.style.setProperty(
      '--minnow-textarea-max-block-size',
      `${parseFloat(cs(inner(el)).lineHeight) * 2}px`,
    );
    await settle(el);
    await expect([grown, lines(el)].join()).to.equal('7,2');
  });

  it('resize="vertical" is rows lines with a vertical handle; "none" is fixed; both scroll', async () => {
    const v = await field(
      `<minnow-textarea label="M" resize="vertical" rows="2"></minnow-textarea>`,
    );
    const n = await field(
      `<minnow-textarea label="M" resize="none" rows="2" value="1\n2\n3\n4"></minnow-textarea>`,
    );
    await expect(
      [
        lines(v),
        cs(inner(v)).resize,
        lines(n),
        cs(inner(n)).resize,
        inner(n).scrollHeight > inner(n).clientHeight,
      ].join(),
    ).to.equal('2,vertical,2,none,true');
  });

  it('read-only and disabled fields have no resize handle', async () => {
    const ro = await field(
      `<minnow-textarea label="M" resize="vertical" readonly></minnow-textarea>`,
    );
    const dis = await field(
      `<minnow-textarea label="M" resize="vertical" disabled></minnow-textarea>`,
    );
    await expect([cs(inner(ro)).resize, cs(inner(dis)).resize].join()).to.equal('none,none');
  });

  it('typed text is never below 16px; adornments sit beside the first line', async () => {
    const el = await field(
      `<minnow-textarea label="M" style="--minnow-textarea-font-size: 12px"><span slot="start">✎</span></minnow-textarea>`,
    );
    const start = part(el, 'start')!.getBoundingClientRect();
    const t = inner(el).getBoundingClientRect();
    await expect([cs(inner(el)).fontSize, Math.round(start.top - t.top)].join()).to.equal('16px,0');
  });

  it('the count: body-sm text at the inline end, left to right in every direction', async () => {
    const el = await field(
      `<minnow-textarea label="M" maxlength="40" value="0123456789"></minnow-textarea>`,
    );
    const count = part(el, 'count')!;
    const visible = count.querySelector<HTMLElement>('[aria-hidden="true"]')!;
    const fieldBox = part(el, 'field')!.getBoundingClientRect();
    await expect(
      [
        cs(count).fontSize === resolveLength('var(--minnow-type-body-sm-font-size)'),
        Math.round(fieldBox.right - count.getBoundingClientRect().right),
        visible.dir,
      ].join(),
    ).to.equal('true,0,ltr');
    el.dir = 'rtl';
    await settle(el);
    const rtlField = part(el, 'field')!.getBoundingClientRect();
    await expect(Math.round(count.getBoundingClientRect().left - rtlField.left)).to.equal(0);
    el.countFormatter = (c, m) => ({ visible: `${c}/${m}`, described: '', announced: '' });
    await settle(el);
    await expect(visible.hasAttribute('dir')).to.equal(false);
  });

  it('the hint and the count share a row; with neither, nothing is added below the field', async () => {
    const both = await field(
      `<minnow-textarea label="M" hint="Short" maxlength="40"></minnow-textarea>`,
    );
    const hint = part(both, 'hint')!.getBoundingClientRect();
    const count = part(both, 'count')!.getBoundingClientRect();
    const box = part(both, 'field')!.getBoundingClientRect();
    await expect(
      [
        count.top < hint.bottom && hint.top < count.bottom,
        Math.round(hint.left - box.left),
        Math.round(box.right - count.right),
      ].join(),
    ).to.equal('true,0,0');
    const plain = await field(`<minnow-textarea label="M"></minnow-textarea>`);
    const below =
      part(plain, 'base')!.getBoundingClientRect().bottom -
      part(plain, 'field')!.getBoundingClientRect().bottom;
    // The empty status region is out of flow, so the field ends the base.
    await expect(Math.round(below)).to.equal(0);
  });

  it('the count turns the limit color at maxlength, with 4.5:1 contrast in light and dark', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const el = await field(
        `<minnow-textarea label="M" maxlength="5" value="abcd"></minnow-textarea>`,
      );
      const bg = resolve('var(--minnow-color-surface)');
      const before = cs(part(el, 'count')!).color;
      el.value = 'abcde';
      await settle(el);
      const after = cs(part(el, 'count')!).color;
      await expect(
        [
          theme,
          el.matches(':state(at-limit)'),
          before === resolve('var(--minnow-color-text-subtle)'),
          after === resolve('var(--minnow-color-danger-icon)'),
          contrast(before, bg) >= 4.5,
          contrast(after, bg) >= 4.5,
        ].join(),
      ).to.equal(`${theme},true,true,true,true,true`);
    }
  });

  it('the field is at least 24px tall (target size) and the ring is drawn while focused', async () => {
    const el = await field(`<minnow-textarea label="M" rows="1"></minnow-textarea>`);
    el.focus();
    const f = cs(part(el, 'field')!);
    await expect(
      [part(el, 'field')!.getBoundingClientRect().height >= 24, f.outlineStyle].join(),
    ).to.equal('true,solid');
  });

  it('reflows at 320px: no sideways scroll', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="inline-size: 320px"></div>`);
    wrapper.innerHTML = `<minnow-textarea label="A long label that has to wrap onto a second line" hint="A hint that is long enough to wrap as well, twice over" maxlength="500" value="averyveryveryveryveryverylongwordwithnobreaksatallthatkeepsgoing"></minnow-textarea>`;
    const el = wrapper.querySelector('minnow-textarea')!;
    await settle(el);
    await expect(
      [el.scrollWidth <= 320, inner(el).scrollWidth <= inner(el).clientWidth].join(),
    ).to.equal('true,true');
  });

  it('reduced motion: the edge does not ease', async () => {
    const supported = await emulateMedia({ reducedMotion: 'reduce' }).then(
      () => true,
      () => false,
    );
    if (!supported) return;
    const el = await field(`<minnow-textarea label="M"></minnow-textarea>`);
    await expect(cs(part(el, 'field')!).transitionDuration).to.equal('0s');
  });

  it('forced colors: the count is CanvasText, at the limit too (the numbers carry it)', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await field(
      `<minnow-textarea label="M" maxlength="3" value="abc"></minnow-textarea>`,
    );
    await expect(
      [cs(part(el, 'count')!).color, cs(part(el, 'field')!).borderTopStyle].join(),
    ).to.equal([resolve('CanvasText'), 'solid'].join());
  });

  it('passes axe in every variant and state: light, dark, and right to left', async () => {
    for (const theme of ['light', 'dark']) {
      for (const dir of ['ltr', 'rtl']) {
        document.documentElement.setAttribute('data-minnow-theme', theme);
        const wrapper = await fixture<HTMLDivElement>(
          html`<div style="background: var(--minnow-color-surface); padding: 1rem"></div>`,
        );
        wrapper.dir = dir;
        wrapper.innerHTML = ['outlined', 'filled', 'underlined']
          .map(
            (
              v,
            ) => `<minnow-textarea variant="${v}" label="${v}" hint="Hint" maxlength="5" value="abcde"></minnow-textarea>
              <minnow-textarea variant="${v}" label="${v} error" error="Wrong"></minnow-textarea>
              <minnow-textarea variant="${v}" label="${v} read-only" readonly value="x"></minnow-textarea>
              <minnow-textarea variant="${v}" label="${v} disabled" disabled value="x"></minnow-textarea>`,
          )
          .join('');
        for (const el of wrapper.querySelectorAll('minnow-textarea')) await el.updateComplete;
        await expect(wrapper).to.be.accessible();
      }
    }
  });
});

/** A CSS length, resolved through a probe's font size. */
function resolveLength(value: string): string {
  const probe = document.createElement('div');
  probe.style.fontSize = value;
  document.body.append(probe);
  const computed = getComputedStyle(probe).fontSize;
  probe.remove();
  return computed;
}

describe('minnow-textarea properties and attributes', () => {
  afterEach(() => resetVariantWarnings());

  it('reads its attributes; bad numbers and unknown values fall back', async () => {
    const el = await field(
      `<minnow-textarea value="hi" rows="0" max-rows="x" resize="SIDEWAYS" minlength="-2" maxlength="nope" variant="glass"></minnow-textarea>`,
    );
    const warn = console.warn;
    await expect(
      [
        el.defaultValue,
        el.value,
        el.rows,
        el.maxRows,
        el.resize,
        el.minLength,
        el.maxLength,
        el.variant,
      ].join(),
    ).to.equal('hi,hi,3,,auto,-1,-1,outlined');
    console.warn = warn;
  });

  it('reflects rows, max-rows, resize, maxlength, hide-count, and variant', async () => {
    const el = await field(`<minnow-textarea label="M"></minnow-textarea>`);
    el.rows = 6;
    el.maxRows = 9;
    el.resize = 'Vertical' as MinnowTextarea['resize'];
    el.maxLength = 140;
    el.hideCount = true;
    el.variant = 'filled';
    await el.updateComplete;
    const names = ['rows', 'max-rows', 'resize', 'maxlength', 'hide-count', 'variant'];
    await expect(names.map((n) => el.getAttribute(n)).join()).to.equal('6,9,vertical,140,,filled');
    el.maxRows = undefined;
    el.maxLength = -1;
    el.hideCount = false;
    await el.updateComplete;
    await expect(
      ['max-rows', 'maxlength', 'hide-count'].map((n) => el.hasAttribute(n)).join(),
    ).to.equal('false,false,false');
  });

  it('writes no empty attributes for empty string properties', async () => {
    const el = await field(`<minnow-textarea></minnow-textarea>`);
    const written = [
      'value',
      'placeholder',
      'autocomplete',
      'error',
      'minlength',
      'maxlength',
      'max-rows',
    ];
    await expect(written.filter((a) => el.hasAttribute(a)).join()).to.equal('');
  });

  it('value follows defaultValue until it is set, then stays (native); text content is ignored', async () => {
    const el = await field(`<minnow-textarea value="a">ignored text</minnow-textarea>`);
    await expect([el.value, inner(el).value].join()).to.equal('a,a');
    el.defaultValue = 'b';
    await el.updateComplete;
    await expect(el.value).to.equal('b');
    el.value = 'c';
    el.defaultValue = 'd';
    await el.updateComplete;
    await expect([el.value, el.getAttribute('value'), inner(el).value].join()).to.equal('c,d,c');
    el.value = null as unknown as string;
    await expect(el.value).to.equal('');
  });

  it('keeps line breaks in the value', async () => {
    const el = await field(`<minnow-textarea label="M"></minnow-textarea>`);
    el.value = 'one\ntwo\n\nthree';
    await el.updateComplete;
    await expect(JSON.stringify(inner(el).value)).to.equal(JSON.stringify('one\ntwo\n\nthree'));
  });

  it('an unknown variant reads as outlined and warns once per page', async () => {
    const warnings: string[] = [];
    const warn = console.warn;
    console.warn = (message: string) => warnings.push(message);
    try {
      await field(`<minnow-textarea variant="glass"></minnow-textarea>`);
      await field(`<minnow-textarea variant="glass"></minnow-textarea>`);
    } finally {
      console.warn = warn;
    }
    await expect(warnings.length).to.equal(1);
  });

  it('fires no events when value, maxlength, or error change in code', async () => {
    const el = await field(`<minnow-textarea label="M" maxlength="3"></minnow-textarea>`);
    const events: string[] = [];
    for (const name of ['input', 'change', 'invalid'])
      el.addEventListener(name, () => events.push(name));
    el.value = 'abc';
    el.maxLength = 10;
    el.error = 'E';
    await el.updateComplete;
    tick(el);
    await expect([events.join(), part(el, 'status')!.textContent].join('|')).to.equal('|');
  });

  it('maxlength stops typing at the limit (native), and the count reaches it exactly', async () => {
    const el = await field(`<minnow-textarea label="M" maxlength="5"></minnow-textarea>`);
    el.focus();
    await sendKeys({ type: 'ab👋cdef' });
    await el.updateComplete;
    await expect(
      [
        el.value.length,
        el.matches(':state(at-limit)'),
        part(el, 'count')!.textContent.trim().slice(0, 5),
      ].join(),
    ).to.equal('5,true,5 / 5');
  });

  it('setRangeText replaces text and updates value and the count without events', async () => {
    const el = await field(
      `<minnow-textarea label="M" maxlength="40" value="hello world"></minnow-textarea>`,
    );
    let events = 0;
    el.addEventListener('input', () => events++);
    el.setRangeText('there', 6, 11);
    await el.updateComplete;
    await expect([el.value, events, describedText(el)].join('|')).to.equal(
      'hello there|0|11 of 40 characters',
    );
    el.select();
    await expect([el.selectionStart, el.selectionEnd].join()).to.equal('0,11');
  });

  it('a pending announcement is dropped when the element is removed', async () => {
    const el = await field(
      `<minnow-textarea label="M" maxlength="5" value="abc"></minnow-textarea>`,
    );
    el.focus();
    await sendKeys({ type: 'd' });
    el.remove();
    await new Promise((r) => setTimeout(r, STATUS_DELAY + 100));
    await expect(part(el, 'status')!.textContent).to.equal('');
  });

  it('a repeated announcement is cleared first, so it is spoken again', async () => {
    const el = await field(
      `<minnow-textarea label="M" maxlength="10" value="abcdefghi"></minnow-textarea>`,
    );
    tick(el); // the first announcement: "1 character left"
    await el.updateComplete;
    const first = part(el, 'status')!.textContent;
    el.focus();
    el.setSelectionRange(9, 9);
    await sendKeys({ press: 'Backspace' });
    await sendKeys({ type: 'd' }); // the same count again
    const seen: string[] = [];
    const observer = new MutationObserver(() => seen.push(part(el, 'status')!.textContent ?? ''));
    observer.observe(part(el, 'status')!, { childList: true, subtree: true, characterData: true });
    await new Promise((r) => setTimeout(r, STATUS_DELAY + 100));
    await frame();
    await el.updateComplete;
    observer.disconnect();
    await expect([first, seen.includes(''), part(el, 'status')!.textContent].join('|')).to.equal(
      '1 character left|true|1 character left',
    );
  });
});

describe('minnow-textarea forms and validity', () => {
  const entries = (form: HTMLFormElement) =>
    [...new FormData(form).entries()]
      .map(([k, v]) => `${k}=${typeof v === 'string' ? JSON.stringify(v) : v.name}`)
      .join('&');

  it('is form-associated: submits name=value, line breaks and empty values included', async () => {
    const { formEl, el } = await inForm(`<minnow-textarea name="msg" label="M"></minnow-textarea>`);
    await expect(
      [
        (MinnowTextarea as unknown as { formAssociated: boolean }).formAssociated,
        entries(formEl),
      ].join('|'),
    ).to.equal('true|msg=""');
    el.value = 'a\nb';
    await el.updateComplete;
    await expect(entries(formEl)).to.equal('msg="a\\nb"');
  });

  it('submits nothing without a name or while disabled; read-only is submitted', async () => {
    const { formEl } = await inForm(
      `<minnow-textarea label="A" value="a"></minnow-textarea>
       <minnow-textarea name="b" label="B" value="b" disabled></minnow-textarea>
       <minnow-textarea name="c" label="C" value="c" readonly></minnow-textarea>`,
    );
    for (const t of formEl.querySelectorAll('minnow-textarea')) await t.updateComplete;
    await expect(entries(formEl)).to.equal('c="c"');
  });

  it('form reset restores the default value and clears the error state', async () => {
    const { formEl, el } = await inForm(
      `<minnow-textarea name="m" value="start" required label="M"></minnow-textarea>`,
    );
    el.value = '';
    el.checkValidity();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).to.equal(true);
    formReset(formEl);
    await el.updateComplete;
    await expect(
      [el.value, el.matches(':state(user-invalid)'), part(el, 'error')!.hidden].join(),
    ).to.equal('start,false,true');
  });

  it('restores a saved value (formStateRestoreCallback)', async () => {
    const { el } = await inForm(`<minnow-textarea name="m" label="M"></minnow-textarea>`);
    el.formStateRestoreCallback('restored\ntext');
    await el.updateComplete;
    await expect(JSON.stringify([el.value, inner(el).value])).to.equal(
      JSON.stringify(['restored\ntext', 'restored\ntext']),
    );
  });

  it('length errors come from the native textarea, for values the user typed', async () => {
    const { el } = await inForm(
      `<minnow-textarea name="m" minlength="5" label="M"></minnow-textarea>`,
    );
    el.value = 'ab';
    await el.updateComplete;
    await expect(el.validity.tooShort).to.equal(false);
    el.value = '';
    await el.updateComplete;
    el.focus();
    await sendKeys({ type: 'abc' });
    await el.updateComplete;
    await expect([el.validity.tooShort, el.checkValidity()].join()).to.equal('true,false');
  });

  it('the error shows after the user leaves a changed field, not while typing', async () => {
    const { el } = await inForm(
      `<minnow-textarea name="m" minlength="5" label="M"></minnow-textarea>`,
    );
    el.focus();
    await sendKeys({ type: 'ab' });
    await el.updateComplete;
    const whileTyping = part(el, 'error')!.hidden;
    el.blur();
    await el.updateComplete;
    await expect(
      [whileTyping, part(el, 'error')!.hidden, inner(el).getAttribute('aria-invalid')].join(),
    ).to.equal('true,false,true');
  });

  it('a submission with an invalid field fires invalid on the host and shows the message', async () => {
    const { formEl, el } = await inForm(
      `<minnow-textarea name="m" required label="M"></minnow-textarea><button>Go</button>`,
    );
    let invalid = 0;
    el.addEventListener('invalid', () => invalid++);
    let submitted = false;
    formEl.addEventListener('submit', () => (submitted = true));
    formEl.checkValidity();
    await el.updateComplete;
    await expect([invalid, submitted, part(el, 'error')!.hidden].join()).to.equal('1,false,false');
  });

  it('setCustomValidity works, and an error attribute wins over it', async () => {
    const { el } = await inForm(`<minnow-textarea name="m" label="M"></minnow-textarea>`);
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
    const { el } = await inForm(`<minnow-textarea required disabled label="M"></minnow-textarea>`);
    await expect([el.willValidate, el.checkValidity()].join()).to.equal('false,true');
    el.disabled = false;
    el.readOnly = true;
    await el.updateComplete;
    await expect(el.checkValidity()).to.equal(true);
  });

  it('labels and form are the platform ones', async () => {
    const { formEl, wrapper } = await inForm(
      `<label for="ext-ta">Outside</label><minnow-textarea id="ext-ta"></minnow-textarea>`,
    );
    const el = wrapper.querySelector('minnow-textarea')!;
    await expect([el.labels.length, el.form === formEl].join()).to.equal('1,true');
  });

  it('works after being moved in the document', async () => {
    const el = await field(
      `<minnow-textarea label="M" value="kept" required maxlength="9"></minnow-textarea>`,
    );
    const other = document.createElement('div');
    document.body.append(other);
    other.append(el);
    await el.updateComplete;
    await expect([inner(el).value, inner(el).required, describedBy(el)].join()).to.equal(
      'kept,true,count',
    );
    other.remove();
  });
});

/** Resets a form (a named helper, so the test reads as the user's action). */
function formReset(form: HTMLFormElement): void {
  form.reset();
}
