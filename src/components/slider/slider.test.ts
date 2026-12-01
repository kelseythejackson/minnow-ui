import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { MinnowSlider } from './slider.js';
import { defaultPageStep, normalizeBounds, sanitize } from '../../internal/range.js';

// The slider's sizes come from tokens (as on a real page): without them the thumb and the input
// have no size and pointer tests miss. Loaded once for the whole file.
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

describe('range value model (src/internal/range.ts)', () => {
  it('normalizes bounds like the native range', async () => {
    const cases = [
      normalizeBounds(0, 100, 1),
      normalizeBounds(NaN, NaN, NaN),
      normalizeBounds(50, 10, 0),
      normalizeBounds(0, 1, -2),
    ].map((b) => [b.min, b.max, b.step].join(':'));
    await expect(cases.join(' ')).to.equal('0:100:1 0:100:1 50:50:1 0:1:1');
  });

  it('sanitizes like the native range: clamp, snap to the nearer step (ties up), stay under max', async () => {
    const b = normalizeBounds(0, 100, 5);
    const got = [-10, 0, 2, 2.5, 3, 97, 100, 140].map((v) => sanitize(v, b));
    await expect(got.join()).to.equal('0,0,0,5,5,95,100,100');
    // max not on a step: the last step below it.
    await expect(sanitize(100, normalizeBounds(0, 99, 10))).to.equal(90);
    // Decimal steps without floating-point noise.
    await expect(sanitize(0.3, normalizeBounds(0, 1, 0.1))).to.equal(0.3);
    // Steps count from min.
    await expect(sanitize(4, normalizeBounds(1, 10, 3))).to.equal(4);
  });

  it('agrees with a native range input for a spread of values', async () => {
    const input = document.createElement('input');
    input.type = 'range';
    const rows: string[] = [];
    for (const [min, max, step] of [
      [0, 100, 1],
      [0, 100, 7],
      [-5, 5, 0.5],
      [1, 10, 3],
      [0, 99, 10],
    ]) {
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      for (const v of [-100, min, (min + max) / 3, max - step / 2, max, 1000]) {
        input.value = String(v);
        const mine = sanitize(v, normalizeBounds(min, max, step));
        if (Number(input.value) !== mine)
          rows.push(`${min}..${max}/${step} ${v}: native ${input.value}, ours ${mine}`);
      }
    }
    await expect(rows.join(' | ')).to.equal('');
  });

  it('page step: a tenth of the range in whole steps, at least one step', async () => {
    const got = [
      defaultPageStep(normalizeBounds(0, 100, 1)),
      defaultPageStep(normalizeBounds(0, 100, 5)),
      defaultPageStep(normalizeBounds(0, 10, 1)),
      defaultPageStep(normalizeBounds(0, 5, 1)),
      defaultPageStep(normalizeBounds(0, 1, 0.01)),
    ];
    await expect(got.join()).to.equal('10,10,1,1,0.1');
  });
});

describe('minnow-slider (scaffold)', () => {
  it('registers, renders, and has the native defaults', async () => {
    const el = await fixture<MinnowSlider>(html`<minnow-slider></minnow-slider>`);
    await expect(customElements.get('minnow-slider') === MinnowSlider).to.equal(true);
    await expect(el.shadowRoot?.querySelector('[part="base"]') !== null).to.equal(true);
    await expect([el.min, el.max, el.step, el.value, el.effectivePageStep].join()).to.equal(
      '0,100,1,50,10',
    );
    await expect([el.orientation, el.hideValue, el.disabled, el.name].join()).to.equal(
      'horizontal,false,false,',
    );
    await expect(
      [el.defaultValue, el.pageStep, el.valueText, el.valueFormatter, el.label].every(
        (v) => v === undefined,
      ),
    ).to.equal(true);
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('reads its attributes as numbers; bad numbers fall back', async () => {
    const el = await fixture<MinnowSlider>(html`
      <minnow-slider
        min="10"
        max="20"
        step="2"
        value="15"
        page-step="4"
        orientation="vertical"
        value-text="Fifteen"
        hide-value
      ></minnow-slider>
    `);
    await expect([el.min, el.max, el.step, el.defaultValue, el.value, el.pageStep].join()).to.equal(
      '10,20,2,15,16,4',
    );
    await expect([el.orientation, el.valueText, el.hideValue].join()).to.equal(
      'vertical,Fifteen,true',
    );
    el.setAttribute('max', 'lots');
    el.setAttribute('value', 'nope');
    await el.updateComplete;
    await expect([el.max, el.defaultValue === undefined, el.value].join()).to.equal('100,true,56');
  });

  it('value follows the default until set; setting it clamps and snaps', async () => {
    const el = await fixture<MinnowSlider>(html`<minnow-slider step="10"></minnow-slider>`);
    el.defaultValue = 30;
    await expect(el.value).to.equal(30);
    el.value = 47;
    await expect(el.value).to.equal(50);
    el.value = 500;
    await expect(el.value).to.equal(100);
    el.max = 80;
    await expect(el.value).to.equal(80);
  });
});

const inner = (el: MinnowSlider) =>
  el.shadowRoot!.querySelector<HTMLInputElement>('[part="input"]')!;
const part = (el: MinnowSlider, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`);
const describedBy = (el: MinnowSlider) =>
  (inner(el).ariaDescribedByElements ?? [])
    .map((e) => e.getAttribute('part') ?? e.localName)
    .join();

async function slider(markup: string): Promise<MinnowSlider> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-slider')!;
  await el.updateComplete;
  return el;
}

describe('minnow-slider semantics', () => {
  it('renders a native range with min, max, step, and value', async () => {
    const el = await slider(
      `<minnow-slider min="10" max="50" step="5" value="25"><span slot="label">Volume</span></minnow-slider>`,
    );
    const i = inner(el);
    await expect([i.type, i.min, i.max, i.step, i.value].join()).to.equal('range,10,50,5,25');
    el.value = 33;
    await el.updateComplete;
    await expect([el.value, i.value].join()).to.equal('35,35');
  });

  it('is named through a shadow <label for>: the label slot, or the label attribute as its fallback', async () => {
    const el = await slider(`<minnow-slider><span slot="label">Volume</span></minnow-slider>`);
    const label = part(el, 'label') as HTMLLabelElement;
    await expect([label.hidden, label.control === inner(el)].join()).to.equal('false,true');
    const named = await slider(`<minnow-slider label="Zoom"></minnow-slider>`);
    const l = part(named, 'label') as HTMLLabelElement;
    await expect(
      [l.hidden, l.textContent?.trim(), inner(named).hasAttribute('aria-label')].join(),
    ).to.equal('false,Zoom,false');
  });

  it('hide-label hides the label, not the value; it still names the slider', async () => {
    const el = await slider(`<minnow-slider label="Zoom" hide-label value="40"></minnow-slider>`);
    const r = part(el, 'label')!.getBoundingClientRect();
    await expect(
      [
        r.width <= 1 && r.height <= 1,
        part(el, 'value')!.textContent?.trim(),
        (part(el, 'label') as HTMLLabelElement).control === inner(el),
      ].join(),
    ).to.equal('true,40,true');
  });

  it('value-text sets aria-valuetext and the visible value', async () => {
    const el = await slider(
      `<minnow-slider value="72" value-text="72 degrees"><span slot="label">Temperature</span></minnow-slider>`,
    );
    await expect(
      [inner(el).getAttribute('aria-valuetext'), part(el, 'value')!.textContent].join('|'),
    ).to.equal('72 degrees|72 degrees');
  });

  it('valueFormatter builds the text from the value, and follows it', async () => {
    const el = await slider(
      `<minnow-slider min="1" max="5" value="3"><span slot="label">Rating</span></minnow-slider>`,
    );
    el.valueFormatter = (v) => `${v} of 5 stars`;
    await el.updateComplete;
    await expect(inner(el).getAttribute('aria-valuetext')).to.equal('3 of 5 stars');
    el.value = 5;
    await el.updateComplete;
    await expect(
      [inner(el).getAttribute('aria-valuetext'), part(el, 'value')!.textContent].join('|'),
    ).to.equal('5 of 5 stars|5 of 5 stars');
    el.valueText = 'Fixed';
    await el.updateComplete;
    await expect(inner(el).getAttribute('aria-valuetext')).to.equal('Fixed');
  });

  it('without value text there is no aria-valuetext; the visible value is the number', async () => {
    const el = await slider(
      `<minnow-slider value="40"><span slot="label">Volume</span></minnow-slider>`,
    );
    await expect(
      [inner(el).hasAttribute('aria-valuetext'), part(el, 'value')!.textContent].join(),
    ).to.equal('false,40');
  });

  it('the visible value is hidden from screen readers, and by hide-value', async () => {
    const el = await slider(`<minnow-slider><span slot="label">Volume</span></minnow-slider>`);
    await expect(
      [part(el, 'value')!.getAttribute('aria-hidden'), part(el, 'value')!.hidden].join(),
    ).to.equal('true,false');
    el.hideValue = true;
    await el.updateComplete;
    await expect(part(el, 'value')!.hidden).to.equal(true);
  });

  it('vertical: aria-orientation and a bottom-to-top writing mode', async () => {
    const el = await slider(`<minnow-slider orientation="vertical" label="Level"></minnow-slider>`);
    await expect(
      [inner(el).getAttribute('aria-orientation'), getComputedStyle(inner(el)).writingMode].join(),
    ).to.equal('vertical,vertical-lr');
    el.orientation = 'horizontal';
    await el.updateComplete;
    await expect(inner(el).hasAttribute('aria-orientation')).to.equal(false);
  });

  it('is described by the hint; a tooltip description stays after it', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-slider id="t-sl"><span slot="label">Speed</span><span slot="hint">Words per minute</span></minnow-slider>
      <minnow-tooltip for="t-sl">Drag or use the arrow keys</minnow-tooltip>`;
    await import('../tooltip/tooltip.js');
    const el = wrapper.querySelector('minnow-slider')!;
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    el.requestUpdate();
    await el.updateComplete;
    await expect(describedBy(el)).to.equal('hint,minnow-tooltip');
  });

  it('disabled, and disabled by a fieldset', async () => {
    const el = await slider(`<minnow-slider disabled label="A"></minnow-slider>`);
    await expect(inner(el).disabled).to.equal(true);
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<fieldset disabled><minnow-slider label="B"></minnow-slider></fieldset>`;
    const f = wrapper.querySelector('minnow-slider')!;
    await f.updateComplete;
    await expect(inner(f).disabled).to.equal(true);
  });

  it('no role or aria on the host', async () => {
    const el = await slider(
      `<minnow-slider label="A" value-text="x" orientation="vertical"></minnow-slider>`,
    );
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('stepUp and stepDown move by steps, clamped, without events', async () => {
    const el = await slider(`<minnow-slider step="5" value="90" label="A"></minnow-slider>`);
    let events = 0;
    el.addEventListener('input', () => events++);
    el.addEventListener('change', () => events++);
    el.stepUp();
    el.stepUp(3);
    await expect(el.value).to.equal(100);
    el.stepDown(4);
    await expect([el.value, events].join()).to.equal('80,0');
  });
});

describe('minnow-slider axe', () => {
  const variants: Array<[string, string]> = [
    ['label slot', `<minnow-slider><span slot="label">Volume</span></minnow-slider>`],
    ['label attribute', `<minnow-slider label="Zoom"></minnow-slider>`],
    [
      'value text and hint',
      `<minnow-slider value-text="Loud"><span slot="label">Volume</span><span slot="hint">Affects alerts too</span></minnow-slider>`,
    ],
    [
      'vertical',
      `<minnow-slider orientation="vertical"><span slot="label">Level</span></minnow-slider>`,
    ],
    ['disabled', `<minnow-slider disabled><span slot="label">Volume</span></minnow-slider>`],
    [
      'adornments',
      `<minnow-slider><span slot="label">Volume</span><span slot="start" aria-hidden="true">−</span><span slot="end" aria-hidden="true">+</span></minnow-slider>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await slider(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }
});

function focusedPart(): string {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a?.getAttribute('part') ?? a?.id ?? a?.localName ?? 'none';
}

/** Presses each key and records the value after it, plus the events on the host. */
async function press(el: MinnowSlider, keys: string[]) {
  const events: string[] = [];
  const onInput = () => events.push(`i${el.value}`);
  const onChange = (e: Event) => events.push(`c${el.value}${e.composed ? '!' : ''}`);
  el.addEventListener('input', onInput);
  el.addEventListener('change', onChange);
  el.focus();
  const values: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await el.updateComplete;
    values.push(String(el.value));
  }
  el.removeEventListener('input', onInput);
  el.removeEventListener('change', onChange);
  return { values: values.join(), events: events.join(' ') };
}

/**
 * Whether this engine tabs to and click-focuses a native range (Safari's defaults leave
 * non-text controls out of the Tab order, CLAUDE.md section 5, Button row): Slider matches it.
 */
async function nativeRange(): Promise<{ tabbable: boolean; clickFocuses: boolean }> {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div><input id="n0" /><input id="n1" type="range" style="inline-size: 200px" /></div>`,
  );
  wrapper.querySelector<HTMLInputElement>('#n0')!.focus();
  await sendKeys({ press: 'Tab' });
  const tabbable = document.activeElement?.id === 'n1';
  wrapper.querySelector<HTMLInputElement>('#n0')!.focus();
  const r = wrapper.querySelector('#n1')!.getBoundingClientRect();
  await sendMouse({
    type: 'click',
    position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
  });
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  const clickFocuses = document.activeElement?.id === 'n1';
  await resetMouse();
  wrapper.remove();
  return { tabbable, clickFocuses };
}

describe('minnow-slider keyboard', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('Right and Up increase, Left and Down decrease, by one step; each fires input then change', async () => {
    const el = await slider(`<minnow-slider step="5" value="50" label="Volume"></minnow-slider>`);
    const r = await press(el, ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown']);
    await expect(r.values).to.equal('55,60,55,50');
    await expect(r.events).to.equal('i55 c55 i60 c60 i55 c55 i50 c50');
  });

  it('Home and End go to the ends', async () => {
    const el = await slider(
      `<minnow-slider min="10" max="90" value="50" label="Volume"></minnow-slider>`,
    );
    const r = await press(el, ['End', 'Home']);
    await expect(r.values).to.equal('90,10');
  });

  it('Page Up and Page Down move a tenth of the range by default', async () => {
    const el = await slider(`<minnow-slider value="50" label="Volume"></minnow-slider>`);
    const r = await press(el, ['PageUp', 'PageUp', 'PageDown']);
    await expect([r.values, r.events].join(' | ')).to.equal('60,70,60 | i60 c60 i70 c70 i60 c60');
  });

  it('page-step sets the Page Up / Page Down amount, snapped to the step', async () => {
    const el = await slider(
      `<minnow-slider step="5" value="50" page-step="25" label="Volume"></minnow-slider>`,
    );
    const r = await press(el, ['PageUp', 'PageDown', 'PageDown']);
    await expect(r.values).to.equal('75,50,25');
  });

  it('at the end of the range keys change nothing and fire nothing', async () => {
    const el = await slider(`<minnow-slider value="100" label="Volume"></minnow-slider>`);
    const r = await press(el, ['ArrowRight', 'PageUp', 'End']);
    await expect([r.values, r.events].join(' | ')).to.equal('100,100,100 | ');
  });

  it('right-to-left: Right decreases and Left increases, in every engine', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl"></div>`);
    wrapper.innerHTML = `<minnow-slider value="50" step="5" label="Volume"></minnow-slider>`;
    const el = wrapper.querySelector('minnow-slider')!;
    await el.updateComplete;
    const r = await press(el, ['ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowUp']);
    await expect(r.values).to.equal('45,50,55,60');
  });

  it('vertical: Up and Right increase, Down and Left decrease, in every engine', async () => {
    const el = await slider(
      `<minnow-slider orientation="vertical" value="50" step="5" label="Level"></minnow-slider>`,
    );
    const r = await press(el, ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft']);
    await expect(r.values).to.equal('55,60,55,50,45');
  });

  it('a page listener that cancels a key keeps the value (native keys) ', async () => {
    const el = await slider(`<minnow-slider value="50" label="Volume"></minnow-slider>`);
    el.addEventListener('keydown', (e) => e.preventDefault());
    const r = await press(el, ['ArrowUp']);
    await expect(r.values).to.equal('50');
  });

  it('disabled: no keys', async () => {
    const el = await slider(`<minnow-slider disabled value="50" label="Volume"></minnow-slider>`);
    inner(el).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true, composed: true }),
    );
    await expect(el.value).to.equal(50);
  });

  it('a key that changes nothing after Minnow set the value fires nothing (Firefox fired change)', async () => {
    const el = await slider(`<minnow-slider value="95" label="Volume"></minnow-slider>`);
    const r = await press(el, ['PageUp', 'ArrowUp', 'ArrowRight', 'End']);
    await expect([r.values, r.events].join(' | ')).to.equal('100,100,100,100 | i100 c100');
  });

  it('Tab: one stop, on the thumb (the native input), where a native range is a stop', async () => {
    const { tabbable } = await nativeRange();
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" /><minnow-slider label="Volume"></minnow-slider><input id="after" />`;
    const el = wrapper.querySelector('minnow-slider')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    const first = focusedPart();
    await sendKeys({ press: 'Tab' });
    await expect([first, focusedPart()].join()).to.equal(tabbable ? 'input,after' : 'after,');
  });

  it('pointer: pressing near the end of the track moves there, focuses it as native does, and fires change', async () => {
    const { clickFocuses } = await nativeRange();
    const el = await slider(
      `<minnow-slider label="Volume" style="inline-size: 300px"></minnow-slider>`,
    );
    const events: string[] = [];
    el.addEventListener('change', () => events.push(`c${el.value}`));
    // In the viewport, or the pointer misses it (fixtures pile up in a full run).
    el.scrollIntoView({ block: 'center' });
    await new Promise((res) => requestAnimationFrame(res));
    const r = inner(el).getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(r.right - 4), Math.round(r.y + r.height / 2)],
    });
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    await el.updateComplete;
    await expect([el.value > 90, focusedPart() === 'input', events.length].join()).to.equal(
      `true,${clickFocuses},1`,
    );
  });

  it('pointer: dragging fires input as it moves and change once at the end', async function () {
    const el = await slider(
      `<minnow-slider label="Volume" value="50" style="inline-size: 300px"></minnow-slider>`,
    );
    const events: string[] = [];
    el.addEventListener('input', () => events.push('i'));
    el.addEventListener('change', () => events.push('c'));
    // In the viewport, or the pointer misses it (fixtures pile up in a full run).
    el.scrollIntoView({ block: 'center' });
    await new Promise((res) => requestAnimationFrame(res));
    const r = inner(el).getBoundingClientRect();
    const y = Math.round(r.y + r.height / 2);
    const x = Math.round(r.x + r.width / 2);
    let pointerDown = false;
    inner(el).addEventListener('pointerdown', () => (pointerDown = true));
    await sendMouse({ type: 'move', position: [x, y] });
    await sendMouse({ type: 'down' });
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    for (const dx of [20, 40, 60]) {
      await sendMouse({ type: 'move', position: [x + dx, y] });
      await new Promise((res) => requestAnimationFrame(res));
    }
    await sendMouse({ type: 'up' });
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    await el.updateComplete;
    // Firefox doesn't move a native range by dragging in a tab that isn't the foreground tab,
    // which is where a test file runs when the runner runs files side by side: the pointer
    // events arrive, the range doesn't move, or moves a little and never commits (measured
    // 2026-11-29 and 2026-11-30; passes alone and with --concurrency 1). Skip only that case
    // (no change at all), and say so; a user's tab is always in front.
    const firefox = navigator.userAgent.includes('Firefox');
    if (firefox && pointerDown && !events.includes('c')) {
      console.warn('minnow-slider drag test skipped: background tab (runner concurrency)');
      this.skip();
    }
    const inputs = events.filter((e) => e === 'i').length;
    await expect(
      [el.value > 60, inputs >= 2, events.filter((e) => e === 'c').length, events.at(-1)].join(),
    ).to.equal('true,true,1,c');
  });
});

describe('minnow-slider styling', () => {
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
  const hostColor = (el: MinnowSlider, name: string) =>
    resolve(getComputedStyle(el).getPropertyValue(name).trim());

  it('meets contrast in light and dark: fill on track, edges and thumb on the page, text', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const el = await slider(
        `<minnow-slider value="40"><span slot="label">Volume</span><span slot="hint">Affects alerts</span></minnow-slider>`,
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
      check('label', getComputedStyle(part(el, 'label')!).color, page, 4.5);
      check('value', getComputedStyle(part(el, 'value')!).color, page, 4.5);
      check('hint', getComputedStyle(part(el, 'hint')!).color, page, 4.5);
      check('focus ring', resolve('var(--minnow-focus-ring-color)'), page, 3);
    }
    const failing = results.filter((r) => {
      const [value, min] = r.split(' ').pop()!.split('/').map(Number);
      return value < min;
    });
    await expect(failing.join(' | ')).to.equal('');
  });

  it('is a 24px target, and keeps a minimum width in a shrink-to-fit row', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="display: inline-flex"></div>`);
    wrapper.innerHTML = `<minnow-slider label="Volume" hide-value></minnow-slider>`;
    const el = wrapper.querySelector('minnow-slider')!;
    await el.updateComplete;
    const r = inner(el).getBoundingClientRect();
    await expect([r.height >= 24, r.width >= 160].join()).to.equal('true,true');
  });

  it('the fill follows the value (the input carries its place in the range)', async () => {
    const el = await slider(
      `<minnow-slider min="0" max="200" value="50" label="A"></minnow-slider>`,
    );
    await expect(inner(el).style.getPropertyValue('--_fill')).to.equal('0.25');
    el.value = 200;
    await el.updateComplete;
    await expect(inner(el).style.getPropertyValue('--_fill')).to.equal('1');
  });

  it('draws a focus ring on keyboard focus', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" /><minnow-slider label="Volume"></minnow-slider>`;
    const el = wrapper.querySelector('minnow-slider')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    if (el.shadowRoot!.activeElement !== inner(el)) {
      // Safari's defaults: a range isn't a Tab stop (Stage 5); focus it as a click would elsewhere.
      inner(el).focus();
    }
    const cs = getComputedStyle(inner(el));
    if (inner(el).matches(':focus-visible')) {
      await expect([cs.outlineStyle, parseFloat(cs.outlineWidth) >= 2].join()).to.equal(
        'solid,true',
      );
    }
  });

  it('disabled: the fill, edges, and text take the disabled color', async () => {
    const el = await slider(
      `<minnow-slider disabled value="60"><span slot="label">A</span></minnow-slider>`,
    );
    const disabled = resolve('var(--minnow-color-disabled-fg)');
    await expect(
      [
        hostColor(el, '--_fill-color'),
        hostColor(el, '--_edge'),
        getComputedStyle(part(el, 'label')!).color,
      ].join('|'),
    ).to.equal([disabled, disabled, disabled].join('|'));
  });

  it('vertical: a tall, narrow input with the fill drawn upward', async () => {
    const el = await slider(`<minnow-slider orientation="vertical" label="Level"></minnow-slider>`);
    const r = inner(el).getBoundingClientRect();
    await expect([Math.round(r.width), Math.round(r.height)].join('x')).to.equal('24x160');
    await expect(getComputedStyle(el).getPropertyValue('--_fill-direction').trim()).to.equal(
      'to top',
    );
  });

  it('right-to-left: the fill grows from the right', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl"></div>`);
    wrapper.innerHTML = `<minnow-slider label="A"></minnow-slider>`;
    const el = wrapper.querySelector('minnow-slider')!;
    await el.updateComplete;
    await expect(getComputedStyle(el).getPropertyValue('--_fill-direction').trim()).to.equal(
      'to left',
    );
  });

  it('takes its colors from tokens', async () => {
    const el = await slider(
      `<minnow-slider label="A" style="--minnow-slider-fill: rgb(1, 2, 3); --minnow-slider-thumb-border-color: rgb(4, 5, 6)"></minnow-slider>`,
    );
    await expect([hostColor(el, '--_fill-color'), hostColor(el, '--_thumb-edge')].join()).to.equal(
      'rgb(1, 2, 3),rgb(4, 5, 6)',
    );
  });

  it('forced colors: Highlight fill and thumb, ButtonText edge, no forced adjustment on the input', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await slider(`<minnow-slider label="A"></minnow-slider>`);
    await expect(
      [
        hostColor(el, '--_fill-color'),
        hostColor(el, '--_edge'),
        getComputedStyle(inner(el)).forcedColorAdjust,
      ].join('|'),
    ).to.equal(
      // WebKit has no forced colors mode and no forced-color-adjust property (computed '').
      [
        resolve('Highlight'),
        resolve('ButtonText'),
        CSS.supports('forced-color-adjust', 'none') ? 'none' : '',
      ].join('|'),
    );
  });
});

describe('minnow-slider forms and API', () => {
  async function inForm(markup: string) {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form>${markup}</form>`;
    const form = wrapper.querySelector('form')!;
    const els = [...form.querySelectorAll('minnow-slider')];
    await Promise.all(els.map((e) => e.updateComplete));
    return { form, el: els[0] };
  }
  const entries = (form: HTMLFormElement) =>
    [...new FormData(form).entries()]
      .map(([k, v]) => `${k}=${typeof v === 'string' ? v : v.name}`)
      .join('&');

  it('submits name=value as the native range does (the midpoint by default)', async () => {
    const { form, el } = await inForm(
      `<minnow-slider name="volume" label="Volume"></minnow-slider>`,
    );
    await expect(entries(form)).to.equal('volume=50');
    el.value = 72;
    await el.updateComplete;
    await expect(entries(form)).to.equal('volume=72');
  });

  it('submits decimal values without floating-point noise', async () => {
    const { form, el } = await inForm(
      `<minnow-slider name="g" min="0" max="1" step="0.1" value="0.3" label="Gain"></minnow-slider>`,
    );
    el.stepUp();
    await el.updateComplete;
    await expect(entries(form)).to.equal('g=0.4');
  });

  it('submits nothing without a name or while disabled', async () => {
    const { form } = await inForm(
      `<minnow-slider label="A"></minnow-slider><minnow-slider name="b" disabled label="B"></minnow-slider>`,
    );
    await expect(entries(form)).to.equal('');
  });

  it('form reset restores the value attribute, or the midpoint', async () => {
    const { form } = await inForm(
      `<minnow-slider name="a" value="20" label="A"></minnow-slider><minnow-slider name="b" min="0" max="10" label="B"></minnow-slider>`,
    );
    const [a, b] = form.querySelectorAll('minnow-slider');
    a.value = 90;
    b.value = 1;
    form.reset();
    await Promise.all([a.updateComplete, b.updateComplete]);
    await expect([a.value, b.value, entries(form)].join('|')).to.equal('20|5|a=20&b=5');
  });

  it('restores a saved value, clamped and stepped', async () => {
    const { el } = await inForm(`<minnow-slider name="a" step="10" label="A"></minnow-slider>`);
    el.formStateRestoreCallback('47');
    await expect(el.value).to.equal(50);
    el.formStateRestoreCallback('not a number');
    await expect(el.value).to.equal(50);
  });

  it('is always valid; setCustomValidity still blocks submission', async () => {
    const { el } = await inForm(`<minnow-slider name="a" label="A"></minnow-slider>`);
    await expect([el.checkValidity(), el.validity.valid].join()).to.equal('true,true');
    el.setCustomValidity('Pick a quieter level');
    await expect([el.checkValidity(), el.validationMessage].join()).to.equal(
      'false,Pick a quieter level',
    );
    el.setCustomValidity('');
    await expect(el.checkValidity()).to.equal(true);
  });

  it('a value that changes min or max keeps the value in range (native)', async () => {
    const el = await slider(`<minnow-slider value="80" label="A"></minnow-slider>`);
    el.max = 50;
    await el.updateComplete;
    await expect([el.value, inner(el).value].join()).to.equal('50,50');
    el.min = 60; // max below min: max becomes min, as natively
    await el.updateComplete;
    await expect([el.value, inner(el).max].join()).to.equal('60,60');
  });

  it('fires no events when value, min, max, or step change in code', async () => {
    const el = await slider(`<minnow-slider label="A"></minnow-slider>`);
    let events = 0;
    el.addEventListener('input', () => events++);
    el.addEventListener('change', () => events++);
    el.value = 10;
    el.max = 5;
    el.step = 2;
    el.min = 1;
    await el.updateComplete;
    await expect(events).to.equal(0);
  });

  it('labels and form are the platform ones; an external <label for> focuses the slider where native does', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<form><label for="ext">Outside</label><minnow-slider id="ext"></minnow-slider></form>`;
    const el = wrapper.querySelector('minnow-slider')!;
    await el.updateComplete;
    await expect([el.labels.length, el.form === wrapper.querySelector('form')].join()).to.equal(
      '1,true',
    );
    wrapper.querySelector('label')!.click();
    // WebKit (Safari defaults) doesn't focus a range from a label; the others do.
    const focused = el.shadowRoot!.activeElement === inner(el);
    const native = document.createElement('div');
    native.innerHTML = '<label for="nr">N</label><input id="nr" type="range">';
    document.body.append(native);
    native.querySelector('label')!.click();
    const nativeFocused = document.activeElement?.id === 'nr';
    native.remove();
    await expect(focused).to.equal(nativeFocused);
  });

  it('the description target is the native input (for minnow-tooltip)', async () => {
    const { descriptionTarget } = await import('../../internal/describedby-controller.js');
    const el = await slider(`<minnow-slider label="A"></minnow-slider>`);
    const target = (el as unknown as Record<symbol, () => Element | null>)[descriptionTarget]();
    await expect(target === inner(el)).to.equal(true);
  });

  it('works after being moved in the document', async () => {
    const el = await slider(
      `<minnow-slider value="30" value-text="Thirty" label="A"></minnow-slider>`,
    );
    const other = document.createElement('div');
    document.body.append(other);
    other.append(el);
    await el.updateComplete;
    await expect([inner(el).value, inner(el).getAttribute('aria-valuetext')].join()).to.equal(
      '30,Thirty',
    );
    other.remove();
  });
});

describe('minnow-slider axe, more variants', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-minnow-theme');
  });

  it('passes in the dark theme', async () => {
    document.documentElement.setAttribute('data-minnow-theme', 'dark');
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="background: var(--minnow-color-surface); padding: 1rem"></div>`,
    );
    wrapper.innerHTML = `<minnow-slider value-text="Loud"><span slot="label">Volume</span><span slot="hint">Affects alerts</span></minnow-slider>
      <minnow-slider disabled><span slot="label">Disabled</span></minnow-slider>`;
    await wrapper.querySelector('minnow-slider')!.updateComplete;
    await expect(wrapper).to.be.accessible();
  });

  it('passes right-to-left', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl" lang="ar"></div>`);
    wrapper.innerHTML = `<minnow-slider value="30" value-text="٣٠٪"><span slot="label">مستوى الصوت</span></minnow-slider>`;
    await wrapper.querySelector('minnow-slider')!.updateComplete;
    await expect(wrapper).to.be.accessible();
  });

  it('passes with hide-value and a formatter, in a labelled group', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div role="group" aria-label="Color"></div>`,
    );
    wrapper.innerHTML = ['Red', 'Green', 'Blue']
      .map(
        (c) => `<minnow-slider max="255" hide-value><span slot="label">${c}</span></minnow-slider>`,
      )
      .join('');
    const els = [...wrapper.querySelectorAll('minnow-slider')];
    for (const e of els) e.valueFormatter = (v) => `${v} of 255`;
    await Promise.all(els.map((e) => e.updateComplete));
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-slider hint attribute', () => {
  it('the hint attribute is the visible hint (the slot’s fallback) and describes the control', async () => {
    const el = await slider(`<minnow-slider label="A" hint="Use whole numbers"></minnow-slider>`);
    await expect(
      [part(el, 'hint')!.hidden, part(el, 'hint')!.textContent?.trim(), describedBy(el)].join('|'),
    ).to.equal('false|Use whole numbers|hint');
  });

  it('the hint slot wins over the attribute; with neither, there is no hint', async () => {
    const el = await slider(
      `<minnow-slider label="A" hint="Ignored"><span slot="hint">From the slot</span></minnow-slider>`,
    );
    const slot = part(el, 'hint')!.querySelector('slot')!;
    await expect(
      slot
        .assignedNodes()
        .map((n) => n.textContent)
        .join(),
    ).to.equal('From the slot');
    const bare = await slider(`<minnow-slider label="B"></minnow-slider>`);
    await expect([part(bare, 'hint')!.hidden, describedBy(bare)].join('|')).to.equal('true|');
  });

  it('setting hint later adds the hint and its description; clearing it removes both', async () => {
    const el = await slider(`<minnow-slider label="A"></minnow-slider>`);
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
