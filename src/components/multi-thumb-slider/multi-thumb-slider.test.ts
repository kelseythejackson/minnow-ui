import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { MinnowMultiThumbSlider } from './multi-thumb-slider.js';
import { rangeKeyDelta } from '../../internal/range.js';

// Sizes come from tokens (as on a real page): without them the thumbs and the rail have no size
// and pointer tests miss (CLAUDE.md section 5, testing row). Loaded once for the whole file.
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

/** Renders markup in a wrapper and waits for every slider in it. */
async function slider(markup: string): Promise<MinnowMultiThumbSlider> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const els = [...wrapper.querySelectorAll('minnow-multi-thumb-slider')];
  await Promise.all(els.map((e) => e.updateComplete));
  return els[0];
}

const part = (el: MinnowMultiThumbSlider, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const lower = (el: MinnowMultiThumbSlider) => part(el, 'lower') as HTMLInputElement;
const upper = (el: MinnowMultiThumbSlider) => part(el, 'upper') as HTMLInputElement;

/** A thumb's native bounds and value, as "min..max=value". */
const thumbState = (input: HTMLInputElement) => `${input.min}..${input.max}=${input.value}`;

/** Text of a node as a name: slots flattened, `aria-hidden` subtrees left out. */
function nameText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof Element)) return '';
  if (node.getAttribute('aria-hidden') === 'true') return '';
  const children =
    node instanceof HTMLSlotElement ? node.assignedNodes({ flatten: true }) : [...node.childNodes];
  return children.map(nameText).join('');
}

/** The name a thumb's `aria-labelledby` resolves to (its referenced elements' text). */
function labelledByText(input: HTMLInputElement): string {
  const root = input.getRootNode() as ShadowRoot;
  return (input.getAttribute('aria-labelledby') ?? '')
    .split(/\s+/)
    .map((id) => {
      const target = root.getElementById(id);
      return target ? nameText(target).replace(/\s+/g, ' ').trim() : '';
    })
    .filter(Boolean)
    .join(' ');
}

/** What describes a thumb, as part names or tag names. */
const describedBy = (input: HTMLInputElement) =>
  (input.ariaDescribedByElements ?? []).map((e) => e.getAttribute('part') ?? e.localName).join(',');

describe('minnow-multi-thumb-slider', () => {
  it('registers, renders its group, and starts with the whole range selected', async () => {
    const el = await fixture<MinnowMultiThumbSlider>(
      html`<minnow-multi-thumb-slider></minnow-multi-thumb-slider>`,
    );
    await expect(el instanceof MinnowMultiThumbSlider).to.equal(true);
    await expect(
      customElements.get('minnow-multi-thumb-slider') === MinnowMultiThumbSlider,
    ).to.equal(true);
    await expect(el.shadowRoot?.querySelector('fieldset[part="base"]') !== null).to.equal(true);
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('0,100');
  });
});

describe('minnow-multi-thumb-slider semantics', () => {
  it('groups the thumbs in a fieldset named by the label slot in its legend', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider><span slot="label">Price</span></minnow-multi-thumb-slider>`,
    );
    const base = part(el, 'base');
    const legend = part(el, 'label');
    await expect(
      [base.localName, legend.localName, base.firstElementChild?.localName].join(),
    ).to.equal('fieldset,legend,legend');
    await expect(legend.hidden).to.equal(false);
    await expect(legend.classList.contains('visually-hidden')).to.equal(false);
  });

  it('two native ranges, each named by the label and its own word', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider><span slot="label">Price</span></minnow-multi-thumb-slider>`,
    );
    await expect([lower(el).type, upper(el).type].join()).to.equal('range,range');
    await expect([labelledByText(lower(el)), labelledByText(upper(el))].join('|')).to.equal(
      'Price Minimum|Price Maximum',
    );
  });

  it('lower-label and upper-label change the thumbs’ words', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider lower-label="Check-in" upper-label="Check-out"><span slot="label">Stay</span></minnow-multi-thumb-slider>`,
    );
    await expect([labelledByText(lower(el)), labelledByText(upper(el))].join('|')).to.equal(
      'Stay Check-in|Stay Check-out',
    );
    el.upperLabel = 'Leave';
    await el.updateComplete;
    await expect(labelledByText(upper(el))).to.equal('Stay Leave');
  });

  it('the label attribute is the visible legend text; the label slot wins over it', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Nights"></minnow-multi-thumb-slider>`,
    );
    await expect([part(el, 'label').hidden, labelledByText(lower(el))].join()).to.equal(
      'false,Nights Minimum',
    );
    const slotted = await slider(
      `<minnow-multi-thumb-slider label="Ignored"><span slot="label">Stay</span></minnow-multi-thumb-slider>`,
    );
    await expect(labelledByText(upper(slotted))).to.equal('Stay Maximum');
  });

  it('hide-label hides the label text, not the values; it still names the group and thumbs', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" hide-label></minnow-multi-thumb-slider>`,
    );
    const text = el.shadowRoot!.querySelector('.label-text')!.getBoundingClientRect();
    const value = part(el, 'value').getBoundingClientRect();
    await expect(
      [text.width <= 1 && text.height <= 1, value.width > 1, labelledByText(lower(el))].join(),
    ).to.equal('true,true,Price Minimum');
  });

  it('without any label, the legend holds only the values; hidden too with hide-value', async () => {
    const el = await slider(`<minnow-multi-thumb-slider></minnow-multi-thumb-slider>`);
    await expect([part(el, 'label').hidden, labelledByText(upper(el))].join()).to.equal(
      'false,Maximum',
    );
    el.hideValue = true;
    await el.updateComplete;
    await expect(part(el, 'label').hidden).to.equal(true);
  });

  it('the thumbs’ words are hidden, so they are read only as part of the names', async () => {
    const el = await slider(`<minnow-multi-thumb-slider label="A"></minnow-multi-thumb-slider>`);
    const words = [...el.shadowRoot!.querySelectorAll<HTMLElement>('#lower-word, #upper-word')];
    await expect(words.map((w) => w.hidden).join()).to.equal('true,true');
  });

  it('dependent bounds: each thumb’s native min and max follow the other thumb', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" min="0" max="400" step="10" lower-value="100" upper-value="250"></minnow-multi-thumb-slider>`,
    );
    await expect([thumbState(lower(el)), thumbState(upper(el))].join(' ')).to.equal(
      '0..250=100 100..400=250',
    );
    el.setValues(150, 300);
    await el.updateComplete;
    await expect([thumbState(lower(el)), thumbState(upper(el))].join(' ')).to.equal(
      '0..300=150 150..400=300',
    );
  });

  it('dependent bounds keep the minimum gap', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Nights" min="1" max="14" min-gap="2" lower-value="3" upper-value="9"></minnow-multi-thumb-slider>`,
    );
    await expect([thumbState(lower(el)), thumbState(upper(el))].join(' ')).to.equal(
      '1..7=3 5..14=9',
    );
  });

  it('valueFormatter gives each thumb its aria-valuetext; none without it', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" lower-value="10" upper-value="90"></minnow-multi-thumb-slider>`,
    );
    await expect(lower(el).hasAttribute('aria-valuetext')).to.equal(false);
    el.valueFormatter = (value, thumb) => `${thumb} $${value}`;
    await el.updateComplete;
    await expect(
      [lower(el).getAttribute('aria-valuetext'), upper(el).getAttribute('aria-valuetext')].join(
        '|',
      ),
    ).to.equal('lower $10|upper $90');
  });

  it('shows the pair, hidden from screen readers; hide-value hides it', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" lower-value="100" upper-value="250" max="400"></minnow-multi-thumb-slider>`,
    );
    const value = part(el, 'value');
    await expect(
      [value.localName, value.getAttribute('aria-hidden'), value.textContent?.trim()].join('|'),
    ).to.equal('output|true|100 – 250');
    el.valueFormatter = (v) => `$${v}`;
    await el.updateComplete;
    await expect(value.textContent?.trim()).to.equal('$100 – $250');
    el.hideValue = true;
    await el.updateComplete;
    await expect(value.hidden).to.equal(true);
  });

  it('the hint describes both thumbs', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider><span slot="label">Price</span><span slot="hint">Per night</span></minnow-multi-thumb-slider>`,
    );
    await expect([describedBy(lower(el)), describedBy(upper(el))].join('|')).to.equal('hint|hint');
  });

  it('a tooltip describes both thumbs, after the hint, and lets go of both', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-multi-thumb-slider id="t-mts"><span slot="label">Price</span><span slot="hint">Per night</span></minnow-multi-thumb-slider>
      <minnow-tooltip for="t-mts">Drag either end</minnow-tooltip>`;
    await import('../tooltip/tooltip.js');
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    el.requestUpdate();
    await el.updateComplete;
    await expect([describedBy(lower(el)), describedBy(upper(el))].join('|')).to.equal(
      'hint,minnow-tooltip|hint,minnow-tooltip',
    );
    wrapper.querySelector('minnow-tooltip')!.remove();
    await expect([describedBy(lower(el)), describedBy(upper(el))].join('|')).to.equal('hint|hint');
  });

  it('disabled: both thumbs and the group; a disabled fieldset around it too', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider disabled label="A"></minnow-multi-thumb-slider>`,
    );
    await expect(
      [
        lower(el).disabled,
        upper(el).disabled,
        (part(el, 'base') as HTMLFieldSetElement).disabled,
      ].join(),
    ).to.equal('true,true,true');
    const f = await slider(
      `<fieldset disabled><minnow-multi-thumb-slider label="B"></minnow-multi-thumb-slider></fieldset>`,
    );
    await expect([lower(f).disabled, upper(f).disabled].join()).to.equal('true,true');
  });

  it('no role or aria on the host', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" disabled hide-value></minnow-multi-thumb-slider>`,
    );
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });
});

describe('minnow-multi-thumb-slider values', () => {
  it('sanitizes like a native range and orders the pair', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" step="5" lower-value="83" upper-value="12"></minnow-multi-thumb-slider>`,
    );
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('10,85');
  });

  it('defaults to the whole range; a max off the step stops at the last step', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" min="0" max="99" step="10"></minnow-multi-thumb-slider>`,
    );
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('0,90');
  });

  it('setting one value stops it at the other (and at the gap)', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" lower-value="20" upper-value="60" min-gap="5"></minnow-multi-thumb-slider>`,
    );
    el.lowerValue = 90;
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('55,60');
    el.upperValue = 0;
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('55,60');
    el.upperValue = 80;
    el.lowerValue = 10;
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('10,80');
  });

  it('setValues sets both first, so a new pair isn’t clamped against the old one', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" max="400" lower-value="0" upper-value="100"></minnow-multi-thumb-slider>`,
    );
    el.setValues(200, 300);
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('200,300');
  });

  it('min-gap is snapped up to whole steps and never wider than the range', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" step="10" min-gap="15"></minnow-multi-thumb-slider>`,
    );
    await expect(el.effectiveGap).to.equal(20);
    el.minGap = 500;
    await expect(el.effectiveGap).to.equal(100);
    el.minGap = -3;
    await expect(el.effectiveGap).to.equal(0);
  });

  it('a gap the values don’t meet moves the high value up, or both down at the top', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" lower-value="40" upper-value="42" min-gap="10"></minnow-multi-thumb-slider>`,
    );
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('40,50');
    el.setValues(98, 100);
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('90,100');
  });

  it('stepUp and stepDown move one thumb by steps, clamped, without events', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" step="5" lower-value="20" upper-value="40"></minnow-multi-thumb-slider>`,
    );
    let events = 0;
    el.addEventListener('input', () => events++);
    el.addEventListener('change', () => events++);
    el.stepUp('lower', 10); // 70, stopped at the high value: 40
    el.stepDown('upper'); // 35, stopped at the low value: 40
    el.stepUp('upper', 2); // 50
    await expect([el.lowerValue, el.upperValue, events].join()).to.equal('40,50,0');
  });
});

describe('minnow-multi-thumb-slider forms', () => {
  async function inForm(markup: string) {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form>${markup}</form>`;
    const form = wrapper.querySelector('form')!;
    const el = form.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    return { form, el };
  }
  const entries = (form: HTMLFormElement) =>
    [...new FormData(form).entries()]
      .map(([k, v]) => `${k}=${typeof v === 'string' ? v : v.name}`)
      .join('&');

  it('submits both values under name, low first', async () => {
    const { form, el } = await inForm(
      `<minnow-multi-thumb-slider name="price" label="Price" lower-value="10" upper-value="90"></minnow-multi-thumb-slider>`,
    );
    await expect(entries(form)).to.equal('price=10&price=90');
    el.setValues(20, 30);
    await el.updateComplete;
    await expect(entries(form)).to.equal('price=20&price=30');
  });

  it('lower-name and upper-name submit separate fields', async () => {
    const { form } = await inForm(
      `<minnow-multi-thumb-slider lower-name="min_price" upper-name="max_price" label="Price" lower-value="10" upper-value="90"></minnow-multi-thumb-slider>`,
    );
    await expect(entries(form)).to.equal('min_price=10&max_price=90');
  });

  it('submits nothing without a name, or while disabled', async () => {
    const { form, el } = await inForm(
      `<minnow-multi-thumb-slider label="A"></minnow-multi-thumb-slider>`,
    );
    await expect(entries(form)).to.equal('');
    el.name = 'r';
    el.disabled = true;
    await el.updateComplete;
    await expect(entries(form)).to.equal('');
  });

  it('reset restores the defaults; restore takes a saved pair', async () => {
    const { form, el } = await inForm(
      `<minnow-multi-thumb-slider name="r" label="A" lower-value="10" upper-value="90"></minnow-multi-thumb-slider>`,
    );
    el.setValues(40, 50);
    await el.updateComplete;
    form.reset();
    await el.updateComplete;
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('10,90');
    el.formStateRestoreCallback('70,30');
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('30,70');
  });
});

describe('minnow-multi-thumb-slider axe', () => {
  const variants: Array<[string, string]> = [
    [
      'label slot',
      `<minnow-multi-thumb-slider><span slot="label">Price</span></minnow-multi-thumb-slider>`,
    ],
    ['label attribute', `<minnow-multi-thumb-slider label="Nights"></minnow-multi-thumb-slider>`],
    [
      'hint and gap',
      `<minnow-multi-thumb-slider min-gap="10"><span slot="label">Price</span><span slot="hint">Per night</span></minnow-multi-thumb-slider>`,
    ],
    [
      'thumbs together',
      `<minnow-multi-thumb-slider lower-value="50" upper-value="50"><span slot="label">Price</span></minnow-multi-thumb-slider>`,
    ],
    [
      'disabled',
      `<minnow-multi-thumb-slider disabled><span slot="label">Price</span></minnow-multi-thumb-slider>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await slider(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }
});

/** The deepest focused element's part, id, or tag. */
function focusedPart(): string {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a?.getAttribute('part') ?? a?.id ?? a?.localName ?? 'none';
}

const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
    step(n);
  });

/** Records the host's input and change events as "i<lo>-<hi>" / "c<lo>-<hi>". */
function record(el: MinnowMultiThumbSlider): string[] {
  const events: string[] = [];
  el.addEventListener('input', () => events.push(`i${el.lowerValue}-${el.upperValue}`));
  el.addEventListener('change', (e) =>
    events.push(`c${el.lowerValue}-${el.upperValue}${e.composed ? '!' : ''}`),
  );
  return events;
}

/** Focuses a thumb and presses each key, recording the pair after each. */
async function press(el: MinnowMultiThumbSlider, thumb: 'lower' | 'upper', keys: string[]) {
  (thumb === 'lower' ? lower(el) : upper(el)).focus();
  const pairs: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await el.updateComplete;
    pairs.push(`${el.lowerValue}-${el.upperValue}`);
  }
  return pairs.join(' ');
}

/**
 * Whether this engine tabs to a native range (Safari's defaults leave non-text controls out of
 * the Tab order, CLAUDE.md section 5, Button row): the thumbs match it.
 */
async function rangeTabbable(): Promise<boolean> {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div><input id="n0" /><input id="n1" type="range" /></div>`,
  );
  wrapper.querySelector<HTMLInputElement>('#n0')!.focus();
  await sendKeys({ press: 'Tab' });
  const tabbable = document.activeElement?.id === 'n1';
  wrapper.remove();
  return tabbable;
}

describe('minnow-multi-thumb-slider keyboard', () => {
  it('shares the key rules with Slider (rangeKeyDelta)', async () => {
    const c = { step: 2, pageStep: 10, rightToLeft: false };
    const keys = ['PageUp', 'PageDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'Home'];
    await expect(keys.map((k) => String(rangeKeyDelta(k, c))).join()).to.equal(
      '10,-10,2,-2,null,null',
    );
    await expect(rangeKeyDelta('ArrowRight', { ...c, rightToLeft: true })).to.equal(-2);
  });

  it('Right and Up increase, Left and Down decrease, one step; each fires input then change', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" step="5" lower-value="20" upper-value="80"></minnow-multi-thumb-slider>`,
    );
    const events = record(el);
    await expect(
      await press(el, 'lower', ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown']),
    ).to.equal('25-80 30-80 25-80 20-80');
    await expect(await press(el, 'upper', ['ArrowLeft', 'ArrowRight'])).to.equal('20-75 20-80');
    await expect(events.join(' ')).to.equal(
      'i25-80 c25-80 i30-80 c30-80 i25-80 c25-80 i20-80 c20-80 i20-75 c20-75 i20-80 c20-80',
    );
  });

  it('a thumb stops at the other thumb, and a key there changes and fires nothing', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" lower-value="49" upper-value="50"></minnow-multi-thumb-slider>`,
    );
    const events = record(el);
    await expect(await press(el, 'lower', ['ArrowRight', 'ArrowRight', 'ArrowUp'])).to.equal(
      '50-50 50-50 50-50',
    );
    await expect(await press(el, 'upper', ['ArrowLeft', 'ArrowDown'])).to.equal('50-50 50-50');
    // Firefox fired a native change for the Up Arrow after Minnow set the value (measured).
    await expect(events.join(' ')).to.equal('i50-50 c50-50');
  });

  it('Home and End go to the thumb’s own bounds: the range’s ends or the other thumb', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" lower-value="30" upper-value="70"></minnow-multi-thumb-slider>`,
    );
    await expect(await press(el, 'lower', ['End', 'Home'])).to.equal('70-70 0-70');
    await expect(await press(el, 'upper', ['Home', 'End'])).to.equal('0-0 0-100');
  });

  it('Page Up and Page Down move by the page step and stop at the other thumb', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" lower-value="10" upper-value="35"></minnow-multi-thumb-slider>`,
    );
    await expect(await press(el, 'lower', ['PageUp', 'PageUp', 'PageUp', 'PageDown'])).to.equal(
      '20-35 30-35 35-35 25-35',
    );
    el.pageStep = 50;
    await el.updateComplete;
    await expect(await press(el, 'upper', ['PageUp', 'PageDown'])).to.equal('25-85 25-35');
  });

  it('the minimum gap holds for keys', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Nights" min="1" max="14" min-gap="2" lower-value="3" upper-value="6"></minnow-multi-thumb-slider>`,
    );
    await expect(await press(el, 'lower', ['ArrowRight', 'ArrowRight', 'End'])).to.equal(
      '4-6 4-6 4-6',
    );
    await expect(await press(el, 'upper', ['Home'])).to.equal('4-6');
  });

  it('right-to-left: Right Arrow decreases, Left increases (they follow the track)', async () => {
    const el = await slider(
      `<div dir="rtl"><minnow-multi-thumb-slider label="Price" lower-value="20" upper-value="80"></minnow-multi-thumb-slider></div>`,
    );
    await expect(await press(el, 'lower', ['ArrowRight', 'ArrowLeft', 'ArrowLeft'])).to.equal(
      '19-80 20-80 21-80',
    );
  });

  it('modifier keys are left alone', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" lower-value="20" upper-value="80"></minnow-multi-thumb-slider>`,
    );
    lower(el).focus();
    const event = new KeyboardEvent('keydown', {
      key: 'PageUp',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    lower(el).dispatchEvent(event);
    await expect([event.defaultPrevented, el.lowerValue].join()).to.equal('false,20');
  });

  it('Tab: the low thumb, then the high thumb, whatever their values (where a range is a stop)', async () => {
    const tabbable = await rangeTabbable();
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" /><minnow-multi-thumb-slider label="Price" lower-value="50" upper-value="50"></minnow-multi-thumb-slider><input id="after" />`;
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    const stops: string[] = [];
    for (let i = 0; i < (tabbable ? 3 : 1); i++) {
      await sendKeys({ press: 'Tab' });
      stops.push(focusedPart());
    }
    await expect(stops.join()).to.equal(tabbable ? 'lower,upper,after' : 'after');
  });

  it('focus() goes to the low thumb; disabled thumbs are not focusable', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price"></minnow-multi-thumb-slider>`,
    );
    el.focus();
    await expect(focusedPart()).to.equal('lower');
    el.disabled = true;
    await el.updateComplete;
    await expect([lower(el).disabled, upper(el).disabled].join()).to.equal('true,true');
  });
});

/** Where a value's thumb center is on the rail, in viewport pixels. */
function thumbPoint(el: MinnowMultiThumbSlider, value: number): [number, number] {
  const rail = part(el, 'rail').getBoundingClientRect();
  const thumb = el.shadowRoot!.querySelector('.thumb-size')!.getBoundingClientRect().width;
  const rtl = getComputedStyle(part(el, 'rail')).direction === 'rtl';
  const f = (value - el.min) / (el.max - el.min);
  const offset = thumb / 2 + (rail.width - thumb) * f;
  const x = rtl ? rail.right - offset : rail.left + offset;
  return [Math.round(x), Math.round(rail.top + rail.height / 2)];
}

/** Presses at `from`, moves through `to` in steps, and lets go. Returns whether pointerdown reached the thumbs or rail. */
async function drag(el: MinnowMultiThumbSlider, from: [number, number], to: [number, number]) {
  let down = false;
  part(el, 'rail').addEventListener('pointerdown', () => (down = true), { once: true });
  await sendMouse({ type: 'move', position: from });
  await sendMouse({ type: 'down' });
  await frames();
  for (let i = 1; i <= 4; i++) {
    const x = Math.round(from[0] + ((to[0] - from[0]) * i) / 4);
    await sendMouse({ type: 'move', position: [x, to[1]] });
    await frames(1);
  }
  await sendMouse({ type: 'up' });
  await frames();
  await el.updateComplete;
  return down;
}

describe('minnow-multi-thumb-slider pointer', () => {
  afterEach(async () => {
    await resetMouse();
  });

  async function wide(markup: string) {
    const el = await slider(markup);
    el.style.inlineSize = '400px';
    await el.updateComplete;
    // In the viewport, or the pointer misses it (fixtures pile up in a full run).
    el.scrollIntoView({ block: 'center' });
    await frames();
    return el;
  }

  it('pressing the track moves the nearer thumb there, focuses it, and fires input and change', async () => {
    const el = await wide(
      `<minnow-multi-thumb-slider label="Price" lower-value="20" upper-value="60"></minnow-multi-thumb-slider>`,
    );
    const events = record(el);
    await sendMouse({ type: 'click', position: thumbPoint(el, 90) });
    await frames();
    await el.updateComplete;
    await expect(
      [el.lowerValue, Math.abs(el.upperValue - 90) <= 1, focusedPart(), events.at(-1)?.[0]].join(),
    ).to.equal('20,true,upper,c');
    await sendMouse({ type: 'click', position: thumbPoint(el, 30) });
    await frames();
    await el.updateComplete;
    await expect([Math.abs(el.lowerValue - 30) <= 1, focusedPart()].join()).to.equal('true,lower');
  });

  it('a thumb pressed on its own drags natively: input as it moves, change once', async function () {
    const el = await wide(
      `<minnow-multi-thumb-slider label="Price" lower-value="20" upper-value="80"></minnow-multi-thumb-slider>`,
    );
    const events = record(el);
    await drag(el, thumbPoint(el, 20), thumbPoint(el, 45));
    // Firefox doesn't move a native range by dragging in a background tab, where a test file
    // runs when files run side by side (CLAUDE.md section 5, testing row; as Slider's test).
    // There the drag never commits, and sometimes even the pointerdown doesn't arrive.
    if (navigator.userAgent.includes('Firefox') && !events.some((e) => e.startsWith('c'))) {
      console.warn(
        'minnow-multi-thumb-slider drag test skipped: background tab (runner concurrency)',
      );
      this.skip();
    }
    await expect(
      [
        Math.abs(el.lowerValue - 45) <= 1,
        el.upperValue,
        events.filter((e) => e.startsWith('i')).length >= 2,
        events.filter((e) => e.startsWith('c')).length,
      ].join(),
    ).to.equal('true,80,true,1');
  });

  it('a press on the track keeps dragging that thumb, and fires change once at the end', async () => {
    const el = await wide(
      `<minnow-multi-thumb-slider label="Price" lower-value="20" upper-value="60"></minnow-multi-thumb-slider>`,
    );
    const events = record(el);
    await drag(el, thumbPoint(el, 80), thumbPoint(el, 95));
    await expect(
      [
        Math.abs(el.upperValue - 95) <= 1,
        events.filter((e) => e.startsWith('i')).length >= 2,
        events.filter((e) => e.startsWith('c')).length,
      ].join(),
    ).to.equal('true,true,1');
  });

  it('a thumb dragged toward the other stops at it', async () => {
    const el = await wide(
      `<minnow-multi-thumb-slider label="Price" lower-value="70" upper-value="80"></minnow-multi-thumb-slider>`,
    );
    await drag(el, thumbPoint(el, 72), thumbPoint(el, 30)); // grabs the track near 72: low thumb
    await drag(el, thumbPoint(el, 50), thumbPoint(el, 98)); // the low thumb, toward the high one
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('80,80');
  });

  it('thumbs together: dragging toward the minimum moves the low thumb', async () => {
    const el = await wide(
      `<minnow-multi-thumb-slider label="Price" lower-value="50" upper-value="50"></minnow-multi-thumb-slider>`,
    );
    await drag(el, thumbPoint(el, 50), thumbPoint(el, 30));
    await expect([Math.abs(el.lowerValue - 30) <= 1, el.upperValue, focusedPart()].join()).to.equal(
      'true,50,lower',
    );
  });

  it('thumbs together: dragging toward the maximum moves the high thumb', async () => {
    const el = await wide(
      `<minnow-multi-thumb-slider label="Price" lower-value="50" upper-value="50"></minnow-multi-thumb-slider>`,
    );
    await drag(el, thumbPoint(el, 50), thumbPoint(el, 70));
    await expect([el.lowerValue, Math.abs(el.upperValue - 70) <= 1, focusedPart()].join()).to.equal(
      '50,true,upper',
    );
  });

  it('thumbs together at the top of the range: dragging down moves the low thumb', async () => {
    const el = await wide(
      `<minnow-multi-thumb-slider label="Price" lower-value="100" upper-value="100"></minnow-multi-thumb-slider>`,
    );
    await drag(el, thumbPoint(el, 100), thumbPoint(el, 80));
    await expect([Math.abs(el.lowerValue - 80) <= 1, el.upperValue].join()).to.equal('true,100');
  });

  it('right-to-left: the track runs from the right, and the nearer thumb moves', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl"></div>`);
    wrapper.innerHTML = `<minnow-multi-thumb-slider label="Price" lower-value="20" upper-value="60" style="inline-size: 400px"></minnow-multi-thumb-slider>`;
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    el.scrollIntoView({ block: 'center' });
    await frames();
    const [x90] = thumbPoint(el, 90);
    const [x10] = thumbPoint(el, 10);
    await sendMouse({ type: 'click', position: thumbPoint(el, 90) });
    await frames();
    await el.updateComplete;
    await expect([x90 < x10, Math.abs(el.upperValue - 90) <= 1].join()).to.equal('true,true');
  });

  it('a disabled slider ignores the pointer', async () => {
    const el = await wide(
      `<minnow-multi-thumb-slider label="Price" disabled lower-value="20" upper-value="60"></minnow-multi-thumb-slider>`,
    );
    await sendMouse({ type: 'click', position: thumbPoint(el, 90) });
    await frames();
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('20,60');
  });
});

describe('minnow-multi-thumb-slider styling', () => {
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

  /** A private custom property on the host, resolved to rgb(). */
  const hostColor = (el: MinnowMultiThumbSlider, name: string) =>
    resolve(getComputedStyle(el).getPropertyValue(name).trim());

  it('meets contrast in light and dark: fill on track, edges and thumbs on the page, text', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const el = await slider(
        `<minnow-multi-thumb-slider lower-value="20" upper-value="70"><span slot="label">Price</span><span slot="hint">Per night</span></minnow-multi-thumb-slider>`,
      );
      const page = resolve('var(--minnow-color-surface)');
      const track = hostColor(el, '--_track-color');
      const check = (name: string, fg: string, bg: string, min: number) =>
        results.push(`${theme} ${name} ${contrast(fg, bg).toFixed(2)}/${min}`);
      check('fill on track', hostColor(el, '--_fill-color'), track, 3);
      check('fill on page', hostColor(el, '--_fill-color'), page, 3);
      check('track edge', hostColor(el, '--_edge'), page, 3);
      check('thumb edge', hostColor(el, '--_thumb-edge'), page, 3);
      check(
        'thumb edge on its fill',
        hostColor(el, '--_thumb-edge'),
        hostColor(el, '--_thumb-bg'),
        3,
      );
      check('label', getComputedStyle(part(el, 'label')).color, page, 4.5);
      check('value', getComputedStyle(part(el, 'value')).color, page, 4.5);
      check('hint', getComputedStyle(part(el, 'hint')).color, page, 4.5);
      check('focus ring', resolve('var(--minnow-focus-ring-color)'), page, 3);
    }
    const failing = results.filter((r) => {
      const [value, min] = r.split(' ').pop()!.split('/').map(Number);
      return value < min;
    });
    await expect(failing.join(' | ')).to.equal('');
  });

  it('the values sit at the end of the label row', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider lower-value="20" upper-value="70" style="inline-size: 400px"><span slot="label">Price</span></minnow-multi-thumb-slider>`,
    );
    const label = el.shadowRoot!.querySelector('.label-text')!.getBoundingClientRect();
    const value = part(el, 'value').getBoundingClientRect();
    const base = part(el, 'base').getBoundingClientRect();
    await expect(
      [
        Math.abs(label.top - value.top) < 4,
        Math.round(base.right - value.right) <= 1,
        value.left > label.right,
      ].join(),
    ).to.equal('true,true,true');
  });

  it('is a 24px target, and keeps a minimum width in a shrink-to-fit row', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="display: inline-flex"></div>`);
    wrapper.innerHTML = `<minnow-multi-thumb-slider label="Price" hide-value></minnow-multi-thumb-slider>`;
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    const r = part(el, 'rail').getBoundingClientRect();
    const thumb = el.shadowRoot!.querySelector('.thumb-size')!.getBoundingClientRect().width;
    await expect([r.height >= 24, r.width >= 160, thumb >= 16].join()).to.equal('true,true,true');
  });

  it('each input covers its own sub-range, so its thumb sits on the whole rail', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="Price" min="0" max="200" lower-value="50" upper-value="150" min-gap="20" style="inline-size: 420px"></minnow-multi-thumb-slider>`,
    );
    const rail = part(el, 'rail').getBoundingClientRect();
    const thumb = el.shadowRoot!.querySelector('.thumb-size')!.getBoundingClientRect().width;
    const travel = rail.width - thumb;
    const lo = lower(el).getBoundingClientRect();
    const up = upper(el).getBoundingClientRect();
    const near = (a: number, b: number) => Math.abs(a - b) < 1;
    await expect(
      [
        near(lo.left, rail.left),
        near(lo.width, thumb + travel * (130 / 200)), // low max: 150 − 20
        near(up.left, rail.left + travel * (70 / 200)), // high min: 50 + 20
        near(up.right, rail.right),
      ].join(),
    ).to.equal('true,true,true,true');
    await expect(
      ['--_lo', '--_hi', '--_lo-max', '--_up-min']
        .map((n) => part(el, 'base').style.getPropertyValue(n))
        .join(),
    ).to.equal('0.25,0.75,0.65,0.35');
  });

  it('draws a focus ring on the keyboard-focused thumb and raises it', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" /><minnow-multi-thumb-slider label="Price" lower-value="50" upper-value="50"></minnow-multi-thumb-slider>`;
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    if (focusedPart() !== 'lower') lower(el).focus(); // Safari's defaults: not a Tab stop
    await expect(
      [getComputedStyle(lower(el)).zIndex, lower(el).matches(':focus-visible')].join(),
    ).to.equal('1,true');
    // The ring is drawn on the thumb's engine pseudo-element, which getComputedStyle() can't
    // read; the ring is checked in the browser (spec, Stage 6) and in Stage 9. Here: keyboard
    // focus is visible focus, and the input itself draws no ring around its whole sub-range.
    await expect(getComputedStyle(lower(el)).outlineStyle).to.equal('none');
  });

  it('disabled: the fill, edges, and text take the disabled color', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider disabled><span slot="label">Price</span></minnow-multi-thumb-slider>`,
    );
    const disabled = resolve('var(--minnow-color-disabled-fg)');
    await expect(
      [
        hostColor(el, '--_fill-color'),
        hostColor(el, '--_edge'),
        hostColor(el, '--_thumb-edge'),
        getComputedStyle(part(el, 'label')).color,
        getComputedStyle(part(el, 'value')).color,
      ].join('|'),
    ).to.equal([disabled, disabled, disabled, disabled, disabled].join('|'));
  });

  it('right-to-left: the fill and the low thumb start from the right', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl"></div>`);
    wrapper.innerHTML = `<minnow-multi-thumb-slider label="A" lower-value="20" upper-value="60" style="inline-size: 400px"></minnow-multi-thumb-slider>`;
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    const rail = part(el, 'rail').getBoundingClientRect();
    await expect(
      [
        getComputedStyle(el).getPropertyValue('--_fill-direction').trim(),
        Math.abs(lower(el).getBoundingClientRect().right - rail.right) < 1,
      ].join(),
    ).to.equal('to left,true');
  });

  it('takes its colors from its tokens, then from Slider’s (decision L)', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" style="--minnow-slider-fill: rgb(1, 2, 3); --minnow-slider-thumb-border-color: rgb(4, 5, 6); --minnow-multi-thumb-slider-thumb-border-color: rgb(7, 8, 9)"></minnow-multi-thumb-slider>`,
    );
    await expect([hostColor(el, '--_fill-color'), hostColor(el, '--_thumb-edge')].join()).to.equal(
      'rgb(1, 2, 3),rgb(7, 8, 9)',
    );
  });

  it('forced colors: Highlight fill and thumbs, ButtonText edge, no forced adjustment on the rail and inputs', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await slider(`<minnow-multi-thumb-slider label="A"></minnow-multi-thumb-slider>`);
    const adjust = CSS.supports('forced-color-adjust', 'none') ? 'none' : '';
    await expect(
      [
        hostColor(el, '--_fill-color'),
        hostColor(el, '--_thumb-bg'),
        hostColor(el, '--_edge'),
        getComputedStyle(part(el, 'rail')).forcedColorAdjust,
        getComputedStyle(lower(el)).forcedColorAdjust,
      ].join('|'),
    ).to.equal(
      // WebKit has no forced-color-adjust property (computed ''; CLAUDE.md section 5).
      [resolve('Highlight'), resolve('Highlight'), resolve('ButtonText'), adjust, adjust].join('|'),
    );
  });
});

describe('minnow-multi-thumb-slider axe, more variants', () => {
  afterEach(() => document.documentElement.removeAttribute('data-minnow-theme'));

  const variants: Array<[string, string]> = [
    [
      'dark theme',
      `<div style="background: var(--minnow-color-surface); padding: 1rem"><minnow-multi-thumb-slider lower-value="20" upper-value="70"><span slot="label">Price</span><span slot="hint">Per night</span></minnow-multi-thumb-slider><minnow-multi-thumb-slider disabled><span slot="label">Disabled</span></minnow-multi-thumb-slider></div>`,
    ],
    [
      'right-to-left',
      `<div dir="rtl" lang="ar"><minnow-multi-thumb-slider label="السعر"></minnow-multi-thumb-slider></div>`,
    ],
    [
      'adornments and hidden values',
      `<minnow-multi-thumb-slider hide-value><span slot="label">Price</span><span slot="start" aria-hidden="true">$</span><span slot="end" aria-hidden="true">$$$</span></minnow-multi-thumb-slider>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      if (name === 'dark theme') document.documentElement.setAttribute('data-minnow-theme', 'dark');
      const el = await slider(markup);
      await expect(el.closest('div')).to.be.accessible();
    });
  }
});

describe('minnow-multi-thumb-slider API (Stage 7)', () => {
  it('number attributes: bad or missing values fall back to the defaults; a max below min is min', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" min="x" max="" step="-1" min-gap="nope"></minnow-multi-thumb-slider>`,
    );
    await expect([el.min, el.max, el.step, el.minGap].join()).to.equal('0,100,-1,0');
    await expect([el.lowerValue, el.upperValue, lower(el).step].join()).to.equal('0,100,1');
    el.min = 50;
    el.max = 10;
    await el.updateComplete;
    await expect(
      [el.lowerValue, el.upperValue, thumbState(lower(el)), thumbState(upper(el))].join(' '),
    ).to.equal('50 50 50..50=50 50..50=50');
  });

  it('min, max, and step changes re-sanitize the values and the thumbs’ bounds', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" lower-value="12" upper-value="88"></minnow-multi-thumb-slider>`,
    );
    el.step = 10;
    el.max = 60;
    await el.updateComplete;
    await expect(
      [el.lowerValue, el.upperValue, thumbState(lower(el)), thumbState(upper(el))].join(' '),
    ).to.equal('10 60 0..60=10 10..60=60');
  });

  it('lower-value and upper-value reflect the defaults; live values don’t change them', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" lower-value="20" upper-value="80"></minnow-multi-thumb-slider>`,
    );
    el.setValues(30, 40);
    el.defaultUpperValue = 90;
    await el.updateComplete;
    await expect(
      [
        el.getAttribute('lower-value'),
        el.getAttribute('upper-value'),
        el.lowerValue,
        el.upperValue,
      ].join(),
    ).to.equal('20,90,30,40');
    el.defaultLowerValue = undefined;
    await el.updateComplete;
    await expect(el.hasAttribute('lower-value')).to.equal(false);
  });

  it('until the user or code sets them, the values follow the defaults', async () => {
    const el = await slider(`<minnow-multi-thumb-slider label="A"></minnow-multi-thumb-slider>`);
    el.defaultLowerValue = 25;
    el.defaultUpperValue = 75;
    await el.updateComplete;
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('25,75');
  });

  it('min-gap changes move the high value up to keep the gap', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" lower-value="40" upper-value="45"></minnow-multi-thumb-slider>`,
    );
    el.minGap = 20;
    await el.updateComplete;
    await expect([el.lowerValue, el.upperValue, thumbState(upper(el))].join(' ')).to.equal(
      '40 60 60..100=60',
    );
  });

  it('page-step: a tenth of the range by default, in whole steps; 0 means the default', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" max="1000" step="25"></minnow-multi-thumb-slider>`,
    );
    await expect(el.effectivePageStep).to.equal(100);
    el.pageStep = 7;
    await expect(el.effectivePageStep).to.equal(7);
    el.pageStep = 0;
    await expect(el.effectivePageStep).to.equal(100);
  });

  it('changes made in code fire no events', async () => {
    const el = await slider(`<minnow-multi-thumb-slider label="A"></minnow-multi-thumb-slider>`);
    const events = record(el);
    el.lowerValue = 10;
    el.upperValue = 20;
    el.setValues(5, 50);
    el.stepUp('lower');
    el.min = 2;
    await el.updateComplete;
    await expect(events.length).to.equal(0);
  });

  it('input is composed and bubbles; change bubbles and isn’t composed (native shapes)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-multi-thumb-slider label="A" lower-value="10" upper-value="90"></minnow-multi-thumb-slider>`;
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    const seen: string[] = [];
    wrapper.addEventListener('input', (e) =>
      seen.push(`input ${e.composed} ${e.target === el} ${e instanceof CustomEvent}`),
    );
    wrapper.addEventListener('change', (e) =>
      seen.push(`change ${e.composed} ${e.target === el} ${e instanceof CustomEvent}`),
    );
    upper(el).focus();
    await sendKeys({ press: 'PageDown' });
    await expect(seen.join(' | ')).to.equal('input true true false | change false true false');
  });

  it('form and labels; an external <label for> focuses the low thumb where it focuses a native range', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<label for="native">N</label><input id="native" type="range" />
      <form id="f"><label for="mts">Price</label><minnow-multi-thumb-slider id="mts"></minnow-multi-thumb-slider></form>`;
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    await expect([el.form?.id, el.labels.length].join()).to.equal('f,1');
    // Safari's defaults don't focus a range from its label (CLAUDE.md section 5, Button row).
    wrapper.querySelector<HTMLLabelElement>('label[for="native"]')!.click();
    const nativeFocuses = document.activeElement?.id === 'native';
    wrapper.querySelector<HTMLLabelElement>('label[for="mts"]')!.click();
    await expect(focusedPart() === 'lower').to.equal(nativeFocuses);
  });

  it('is always valid; setCustomValidity blocks submission and is set on the low thumb', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" name="r"></minnow-multi-thumb-slider>`,
    );
    await expect([el.checkValidity(), el.validity.valid, el.willValidate].join()).to.equal(
      'true,true,true',
    );
    el.setCustomValidity('Pick a narrower range');
    await expect(
      [el.checkValidity(), el.validationMessage, el.validity.customError].join(),
    ).to.equal('false,Pick a narrower range,true');
    await expect(lower(el).validationMessage).to.equal('Pick a narrower range');
    el.setCustomValidity('');
    await expect(el.checkValidity()).to.equal(true);
  });

  it('restore ignores a state that isn’t a pair of numbers', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" lower-value="10" upper-value="20"></minnow-multi-thumb-slider>`,
    );
    el.formStateRestoreCallback('nope');
    el.formStateRestoreCallback('5');
    el.formStateRestoreCallback(null);
    await expect(`${el.lowerValue},${el.upperValue}`).to.equal('10,20');
  });

  it('decimal steps work without floating-point noise, in the values and the form', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><minnow-multi-thumb-slider name="g" label="Gain" min="0" max="1" step="0.1" lower-value="0.1" upper-value="0.2"></minnow-multi-thumb-slider></form>`;
    const el = wrapper.querySelector('minnow-multi-thumb-slider')!;
    await el.updateComplete;
    el.stepUp('upper', 1);
    el.stepUp('lower', 1);
    await el.updateComplete;
    const data = [...new FormData(wrapper.querySelector('form')!).values()]
      .map((v) => (typeof v === 'string' ? v : v.name))
      .join();
    await expect([el.lowerValue, el.upperValue, data].join(' ')).to.equal('0.2 0.3 0.2,0.3');
  });

  it('slots: start, end, and hint show only with content, added later too', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A"><span slot="start" aria-hidden="true">$</span></minnow-multi-thumb-slider>`,
    );
    await expect(
      [part(el, 'start').hidden, part(el, 'end').hidden, part(el, 'hint').hidden].join(),
    ).to.equal('false,true,true');
    const hint = document.createElement('span');
    hint.slot = 'hint';
    hint.textContent = 'Per night';
    el.append(hint);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect([part(el, 'hint').hidden, describedBy(lower(el))].join()).to.equal('false,hint');
  });
});

describe('minnow-multi-thumb-slider axe (Stage 7 variants)', () => {
  const variants: Array<[string, string]> = [
    [
      'label attribute with a hint',
      `<minnow-multi-thumb-slider label="Nights" min="1" max="14" min-gap="1"><span slot="hint">At least one night</span></minnow-multi-thumb-slider>`,
    ],
    [
      'custom thumb words, at the ends of the range',
      `<minnow-multi-thumb-slider lower-label="From" upper-label="To" lower-value="0" upper-value="100"><span slot="label">Years</span></minnow-multi-thumb-slider>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await slider(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }

  it('passes with a value formatter and a focused thumb', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider max="400" lower-value="100" upper-value="250"><span slot="label">Price</span></minnow-multi-thumb-slider>`,
    );
    el.valueFormatter = (v, thumb) => `${thumb === 'lower' ? 'from' : 'to'} ${v} dollars`;
    await el.updateComplete;
    upper(el).focus();
    await expect(el.parentElement).to.be.accessible();
  });
});

describe('minnow-multi-thumb-slider hint attribute', () => {
  it('the hint attribute is the visible hint (the slot’s fallback) and describes the control', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" hint="Use whole numbers"></minnow-multi-thumb-slider>`,
    );
    await expect(
      [part(el, 'hint').hidden, part(el, 'hint').textContent?.trim(), describedBy(lower(el))].join(
        '|',
      ),
    ).to.equal('false|Use whole numbers|hint');
  });

  it('the hint slot wins over the attribute; with neither, there is no hint', async () => {
    const el = await slider(
      `<minnow-multi-thumb-slider label="A" hint="Ignored"><span slot="hint">From the slot</span></minnow-multi-thumb-slider>`,
    );
    const slot = part(el, 'hint').querySelector('slot')!;
    await expect(
      slot
        .assignedNodes()
        .map((n) => n.textContent)
        .join(),
    ).to.equal('From the slot');
    const bare = await slider(`<minnow-multi-thumb-slider label="B"></minnow-multi-thumb-slider>`);
    await expect([part(bare, 'hint').hidden, describedBy(lower(bare))].join('|')).to.equal('true|');
  });

  it('setting hint later adds the hint and its description; clearing it removes both', async () => {
    const el = await slider(`<minnow-multi-thumb-slider label="A"></minnow-multi-thumb-slider>`);
    el.hint = 'Later';
    await el.updateComplete;
    const added = [part(el, 'hint').hidden, describedBy(lower(el))].join('|');
    el.hint = undefined;
    await el.updateComplete;
    await expect([added, part(el, 'hint').hidden, describedBy(lower(el))].join('|')).to.equal(
      'false|hint|true|',
    );
  });
});
