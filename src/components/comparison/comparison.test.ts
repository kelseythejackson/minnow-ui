import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { registerTranslation } from '../../internal/localize.js';
import { MinnowComparison, sanitizePosition } from './comparison.js';

// Sizes come from tokens (as on a real page): without them the thumb has no size and pointer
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

// A pixel image, so the versions have a size without a network request.
const PIXEL =
  'data:image/svg+xml,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"></svg>');

async function comparison(markup: string): Promise<MinnowComparison> {
  const wrapper = await fixture<HTMLDivElement>(`<div style="inline-size: 200px">${markup}</div>`);
  const el = wrapper.querySelector('minnow-comparison')!;
  await el.updateComplete;
  return el;
}

const versions = `<img slot="before" src="${PIXEL}" alt="Before: bare soil" /><img slot="after" src="${PIXEL}" alt="After: in flower" />`;

const part = (el: Element, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const range = (el: Element) => part(el, 'input') as HTMLInputElement;

describe('minnow-comparison', () => {
  describe('scaffold', () => {
    it('registers, renders, and starts at 50%, horizontal, with no captions or label', async () => {
      const el = await fixture<MinnowComparison>(html`<minnow-comparison></minnow-comparison>`);
      await expect(customElements.get('minnow-comparison') === MinnowComparison).to.equal(true);
      await expect(el instanceof MinnowComparison).to.equal(true);
      await expect(el.shadowRoot !== null).to.equal(true);
      await expect(el.shadowRoot!.delegatesFocus).to.equal(true);
      await expect(
        [el.position, el.orientation, el.beforeLabel, el.afterLabel, el.label].join('|'),
      ).to.equal('50|horizontal|||');
      await expect(el.valueFormatter === undefined).to.equal(true);
    });

    it('reads its attributes; an unknown orientation reads as horizontal', async () => {
      const el = await fixture<MinnowComparison>(
        html`<minnow-comparison
          position="30"
          orientation="vertical"
          before-label="2019"
          after-label="2024"
          label="Garden"
        ></minnow-comparison>`,
      );
      await expect(
        [el.position, el.orientation, el.beforeLabel, el.afterLabel, el.label].join('|'),
      ).to.equal('30|vertical|2019|2024|Garden');
      el.setAttribute('orientation', 'diagonal');
      await el.updateComplete;
      await expect(el.orientation).to.equal('horizontal');
    });
  });

  describe('semantics', () => {
    it('renders a native range 0–100 at the position, named by the built-in term', async () => {
      const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
      const input = range(el);
      await expect([input.type, input.min, input.max, input.step, input.value].join('|')).to.equal(
        'range|0|100|1|50',
      );
      await expect(input.getAttribute('aria-label')).to.equal('Comparison divider');
      await expect(input.getAttribute('aria-valuetext')).to.equal('Before 50%, After 50%');
      await expect(input.hasAttribute('aria-orientation')).to.equal(false);
    });

    it('takes its name from `label`', async () => {
      const el = await comparison(
        `<minnow-comparison label="Garden, 2019 and 2024">${versions}</minnow-comparison>`,
      );
      await expect(range(el).getAttribute('aria-label')).to.equal('Garden, 2019 and 2024');
    });

    it('follows `position`, clamped and rounded, and reflects the result', async () => {
      const el = await comparison(
        `<minnow-comparison position="30">${versions}</minnow-comparison>`,
      );
      await expect(range(el).value).to.equal('30');
      await expect(range(el).getAttribute('aria-valuetext')).to.equal('Before 30%, After 70%');
      const got: string[] = [];
      for (const value of [140, -5, 12.6, Number.NaN]) {
        el.position = value;
        await el.updateComplete;
        got.push(`${el.position}:${range(el).value}:${el.getAttribute('position')}`);
      }
      await expect(got.join(' ')).to.equal('100:100:100 0:0:0 13:13:13 50:50:50');
      await expect([sanitizePosition(99.5), sanitizePosition(Infinity)].join()).to.equal('100,50');
    });

    it('uses the caption attributes in the value text', async () => {
      const el = await comparison(
        `<minnow-comparison position="60" before-label="2019" after-label="2024">${versions}</minnow-comparison>`,
      );
      await expect(range(el).getAttribute('aria-valuetext')).to.equal('2019 60%, 2024 40%');
      await expect(part(el, 'before-label').hidden).to.equal(false);
      await expect(part(el, 'before-label').textContent.trim()).to.equal('2019');
    });

    it('prefers the caption slots, for markup', async () => {
      const el = await comparison(
        `<minnow-comparison before-label="x" after-label="y">${versions}<span slot="before-label"><b>Spring</b> 2019</span><span slot="after-label">Summer 2024</span></minnow-comparison>`,
      );
      await expect(range(el).getAttribute('aria-valuetext')).to.equal(
        'Spring 2019 50%, Summer 2024 50%',
      );
    });

    it('hides the captions without text, and fades a caption whose side shows less than 10%', async () => {
      const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
      await expect(
        [part(el, 'before-label').hidden, part(el, 'after-label').hidden].join(),
      ).to.equal('true,true');
      el.beforeLabel = 'Before';
      el.afterLabel = 'After';
      const faded: string[] = [];
      for (const value of [5, 50, 95]) {
        el.position = value;
        await el.updateComplete;
        faded.push(
          ['before-label', 'after-label']
            .map((p) => part(el, p).hasAttribute('data-faded'))
            .join('/'),
        );
      }
      await expect(faded.join(' ')).to.equal('true/false false/false false/true');
    });

    it('reads `valueFormatter` instead of the built-in value text, and follows the position', async () => {
      const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
      el.valueFormatter = (p) => `${p} percent of 2019`;
      el.position = 20;
      await el.updateComplete;
      await expect(range(el).getAttribute('aria-valuetext')).to.equal('20 percent of 2019');
    });

    it('is vertical with `orientation="vertical"`, running top to bottom', async () => {
      const el = await comparison(
        `<minnow-comparison orientation="vertical">${versions}</minnow-comparison>`,
      );
      const input = range(el);
      await expect(input.getAttribute('aria-orientation')).to.equal('vertical');
      const style = getComputedStyle(input);
      await expect(`${style.writingMode}|${style.direction}`).to.equal('vertical-lr|ltr');
    });

    it('hides the divider and grip from assistive technology and writes nothing on the host', async () => {
      const el = await comparison(
        `<minnow-comparison label="x" before-label="a">${versions}</minnow-comparison>`,
      );
      await expect(part(el, 'divider').getAttribute('aria-hidden')).to.equal('true');
      await expect(part(el, 'handle').querySelector('slot[name="handle"] svg') !== null).to.equal(
        true,
      );
      const hostAria = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(hostAria.join()).to.equal('');
    });

    it('uses the page language for its terms', async () => {
      registerTranslation({
        $code: 'x-cmp',
        $name: 'Test',
        comparisonDivider: 'Trenner',
        comparisonBefore: 'Vorher',
        comparisonAfter: 'Nachher',
        comparisonValue: (b, a, bl, al) => `${bl} ${b} %, ${al} ${a} %`,
      });
      const el = await comparison(
        `<div lang="x-cmp"><minnow-comparison>${versions}</minnow-comparison></div>`,
      );
      await expect(range(el).getAttribute('aria-label')).to.equal('Trenner');
      await expect(range(el).getAttribute('aria-valuetext')).to.equal('Vorher 50 %, Nachher 50 %');
    });

    it('updates `position` and fires `change` once from a native change', async () => {
      const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
      const events: string[] = [];
      el.addEventListener('input', () => events.push(`input:${el.position}`));
      el.addEventListener('change', () => events.push(`change:${el.position}`));
      const input = range(el);
      input.value = '70';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      // A change with no input before it (Firefox, after script sets the range) isn't passed on.
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await expect(events.join(' ')).to.equal('input:70 change:70');
    });
  });
});

describe('minnow-comparison axe', () => {
  const variants: Array<[string, string]> = [
    ['default', `<minnow-comparison>${versions}</minnow-comparison>`],
    [
      'label and captions',
      `<minnow-comparison label="Garden" before-label="2019" after-label="2024">${versions}</minnow-comparison>`,
    ],
    [
      'caption slots',
      `<minnow-comparison>${versions}<span slot="before-label">2019</span><span slot="after-label">2024</span></minnow-comparison>`,
    ],
    [
      'vertical',
      `<minnow-comparison orientation="vertical" position="20">${versions}</minnow-comparison>`,
    ],
    [
      'at an end',
      `<minnow-comparison position="0" before-label="a" after-label="b">${versions}</minnow-comparison>`,
    ],
    [
      'custom handle',
      `<minnow-comparison>${versions}<span slot="handle">↔</span></minnow-comparison>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await comparison(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }
});

/** Presses each key and records the position after it, plus the events on the host. */
async function press(el: MinnowComparison, keys: string[]) {
  const events: string[] = [];
  const onInput = () => events.push(`i${el.position}`);
  const onChange = (e: Event) => events.push(`c${el.position}${e.composed ? '!' : ''}`);
  el.addEventListener('input', onInput);
  el.addEventListener('change', onChange);
  el.focus();
  const values: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await el.updateComplete;
    values.push(String(el.position));
  }
  el.removeEventListener('input', onInput);
  el.removeEventListener('change', onChange);
  return { values: values.join(), events: events.join(' ') };
}

const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Whether this engine tabs to and click-focuses a native range (Safari's defaults don't). */
async function nativeRange(): Promise<{ tabbable: boolean; clickFocuses: boolean }> {
  const wrapper = await fixture<HTMLDivElement>(
    `<div><input id="n0" /><input id="n1" type="range" style="inline-size: 200px" /></div>`,
  );
  wrapper.querySelector<HTMLInputElement>('#n0')!.focus();
  await sendKeys({ press: 'Tab' });
  const tabbable = document.activeElement?.id === 'n1';
  wrapper.querySelector<HTMLInputElement>('#n0')!.focus();
  const r = wrapper.querySelector('#n1')!.getBoundingClientRect();
  await sendMouse({
    type: 'click',
    position: [Math.round(r.x + r.width / 4), Math.round(r.y + r.height / 2)],
  });
  await frames();
  const clickFocuses = document.activeElement?.id === 'n1';
  await resetMouse();
  wrapper.remove();
  return { tabbable, clickFocuses };
}

const deepActive = (): Element | null => {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
};

describe('minnow-comparison keyboard', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('Right moves the divider right and Left moves it left, one step each; each fires input then change', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const r = await press(el, ['ArrowRight', 'ArrowRight', 'ArrowLeft']);
    await expect(r.values).to.equal('51,52,51');
    await expect(r.events).to.equal('i51 c51 i52 c52 i51 c51');
  });

  it('horizontal: Up increases and Down decreases (native)', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const r = await press(el, ['ArrowUp', 'ArrowDown', 'ArrowDown']);
    await expect(r.values).to.equal('51,50,49');
  });

  it('right-to-left: Right still moves the divider right, which decreases the position', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      `<div dir="rtl" style="inline-size: 200px"><minnow-comparison>${versions}</minnow-comparison></div>`,
    );
    const el = wrapper.querySelector('minnow-comparison')!;
    await el.updateComplete;
    const r = await press(el, ['ArrowRight', 'ArrowLeft', 'ArrowLeft']);
    await expect(r.values).to.equal('49,50,51');
  });

  it('vertical: Up moves the divider up and Down moves it down, in every engine', async () => {
    const el = await comparison(
      `<minnow-comparison orientation="vertical">${versions}</minnow-comparison>`,
    );
    const r = await press(el, ['ArrowUp', 'ArrowUp', 'ArrowDown']);
    await expect(r.values).to.equal('49,48,49');
    await expect(r.events).to.equal('i49 c49 i48 c48 i49 c49');
  });

  it('vertical in a right-to-left page: Up and Down are the same, and Right increases', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      `<div dir="rtl" style="inline-size: 200px"><minnow-comparison orientation="vertical">${versions}</minnow-comparison></div>`,
    );
    const el = wrapper.querySelector('minnow-comparison')!;
    await el.updateComplete;
    const r = await press(el, ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft']);
    await expect(r.values).to.equal('51,50,51,50');
  });

  it('Home goes to 0 and End to 100', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const r = await press(el, ['End', 'Home']);
    await expect(r.values).to.equal('100,0');
    await expect(r.events).to.equal('i100 c100 i0 c0');
  });

  it('Page Up and Page Down move 10, in every engine', async () => {
    const el = await comparison(`<minnow-comparison position="45">${versions}</minnow-comparison>`);
    const r = await press(el, ['PageUp', 'PageUp', 'PageDown']);
    await expect(r.values).to.equal('55,65,55');
    await expect(r.events).to.equal('i55 c55 i65 c65 i55 c55');
  });

  it('Page keys stop at the ends, and a key at an end fires nothing', async () => {
    const el = await comparison(`<minnow-comparison position="95">${versions}</minnow-comparison>`);
    const r = await press(el, ['PageUp', 'PageUp', 'ArrowRight']);
    await expect(r.values).to.equal('100,100,100');
    await expect(r.events).to.equal('i100 c100');
  });

  it('Shift + Arrow moves one step, as native (no Shift × 10, decision F)', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const r = await press(el, ['Shift+ArrowRight']);
    await expect(r.values).to.equal('51');
  });

  it('cancels the keys it handles, so the page does not scroll', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const prevented: string[] = [];
    el.addEventListener('keydown', (e) => prevented.push(`${e.key}:${e.defaultPrevented}`));
    await press(el, ['PageDown', 'ArrowLeft']);
    await expect(prevented.join(' ')).to.equal('PageDown:true ArrowLeft:true');
  });
});

describe('minnow-comparison focus and pointer', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('focus() moves focus to the range', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    el.focus();
    await expect(deepActive()?.getAttribute('part')).to.equal('input');
  });

  it('is one Tab stop where the engine tabs to a native range', async () => {
    const native = await nativeRange();
    const wrapper = await fixture<HTMLDivElement>(
      `<div style="inline-size: 200px"><input id="a" aria-label="a" /><minnow-comparison>${versions}</minnow-comparison><input id="b" aria-label="b" /></div>`,
    );
    await (wrapper.querySelector('minnow-comparison') as MinnowComparison).updateComplete;
    wrapper.querySelector<HTMLInputElement>('#a')!.focus();
    await sendKeys({ press: 'Tab' });
    const first = deepActive()?.getAttribute('part') ?? deepActive()?.id;
    await expect(first).to.equal(native.tabbable ? 'input' : 'b');
  });

  it('a click anywhere in the frame moves the divider there and fires input and change', async () => {
    const native = await nativeRange();
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const events: string[] = [];
    el.addEventListener('input', () => events.push('input'));
    el.addEventListener('change', () => events.push('change'));
    const r = el.getBoundingClientRect();
    await expect(r.width > 100 && r.height > 50).to.equal(true);
    await sendMouse({
      type: 'click',
      position: [Math.round(r.x + r.width / 4), Math.round(r.y + r.height / 5)],
    });
    await frames();
    await el.updateComplete;
    await expect(el.position).to.equal(25);
    await expect(events.includes('input') && events.at(-1) === 'change').to.equal(true);
    // Focus follows the engine's rule for a native range (Safari's defaults don't focus it).
    await expect(deepActive()?.getAttribute('part') === 'input').to.equal(native.clickFocuses);
  });
});

describe('minnow-comparison styling', () => {
  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  function contrast(a: string, b: string): number {
    const lum = (c: string) => {
      const [r, g, bl] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
        const x = Number(v) / 255;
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

  const hostColor = (el: MinnowComparison, name: string) =>
    resolve(getComputedStyle(el).getPropertyValue(name).trim());

  /** The center of the divider line, as a fraction of the frame along its axis. */
  const dividerAt = (el: MinnowComparison, vertical = false) => {
    const base = part(el, 'base').getBoundingClientRect();
    const line = part(el, 'divider').getBoundingClientRect();
    return vertical
      ? (line.top + line.height / 2 - base.top) / base.height
      : (line.left + line.width / 2 - base.left) / base.width;
  };

  it('puts the divider at the position, and clips the after version there', async () => {
    const el = await comparison(`<minnow-comparison position="30">${versions}</minnow-comparison>`);
    await expect(Math.abs(dividerAt(el) - 0.3) < 0.01).to.equal(true);
    const clip = getComputedStyle(part(el, 'after')).clipPath.replace(/0px/g, '0');
    await expect(clip).to.equal('inset(0 0 0 30%)');
  });

  it('right-to-left: the before version is on the right, the divider 30% from it', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      `<div dir="rtl" style="inline-size: 200px"><minnow-comparison position="30">${versions}</minnow-comparison></div>`,
    );
    const el = wrapper.querySelector('minnow-comparison')!;
    await el.updateComplete;
    await expect(Math.abs(dividerAt(el) - 0.7) < 0.01).to.equal(true);
    const clip = getComputedStyle(part(el, 'after')).clipPath.replace(/0px/g, '0');
    await expect(clip).to.equal('inset(0 30% 0 0)');
  });

  it('vertical: the divider is horizontal, 30% down, and the after version below it', async () => {
    const el = await comparison(
      `<minnow-comparison orientation="vertical" position="30">${versions}</minnow-comparison>`,
    );
    await expect(Math.abs(dividerAt(el, true) - 0.3) < 0.01).to.equal(true);
    // Engines shorten the value differently ('inset(30% 0 0)' is the same box).
    const clip = getComputedStyle(part(el, 'after')).clipPath.replace(/0px/g, '0');
    await expect(['inset(30% 0 0 0)', 'inset(30% 0 0)'].includes(clip)).to.equal(true);
  });

  it('a press on the divider leaves it where it is (the thumb is centered on the line)', async () => {
    for (const markup of [
      `<minnow-comparison position="70">${versions}</minnow-comparison>`,
      `<minnow-comparison orientation="vertical" position="70">${versions}</minnow-comparison>`,
    ]) {
      const el = await comparison(markup);
      const line = part(el, 'divider').getBoundingClientRect();
      await sendMouse({
        type: 'click',
        position: [Math.round(line.left + line.width / 2), Math.round(line.top + line.height / 2)],
      });
      await frames();
      await expect(el.position).to.equal(70);
      await resetMouse();
    }
  });

  it('a click 10% and 90% along the frame gives 10 and 90, horizontal and vertical', async () => {
    const got: string[] = [];
    for (const orientation of ['horizontal', 'vertical']) {
      const el = await comparison(
        `<minnow-comparison orientation="${orientation}">${versions}</minnow-comparison>`,
      );
      const b = part(el, 'base').getBoundingClientRect();
      for (const f of [0.1, 0.9]) {
        const [x, y] =
          orientation === 'vertical'
            ? [b.left + b.width / 3, b.top + b.height * f]
            : [b.left + b.width * f, b.top + b.height / 3];
        await sendMouse({ type: 'click', position: [Math.round(x), Math.round(y)] });
        await frames();
        got.push(String(el.position));
        await resetMouse();
      }
    }
    await expect(got.join()).to.equal('10,90,10,90');
  });

  it('the range covers the frame and leaves the other axis to the page for touch', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const base = part(el, 'base').getBoundingClientRect();
    let input = range(el).getBoundingClientRect();
    await expect(input.top === base.top && input.bottom === base.bottom).to.equal(true);
    await expect(input.left < base.left && input.right > base.right).to.equal(true);
    await expect(getComputedStyle(range(el)).touchAction).to.equal('pan-y');
    el.orientation = 'vertical';
    await el.updateComplete;
    const vbase = part(el, 'base').getBoundingClientRect();
    input = range(el).getBoundingClientRect();
    await expect(input.left === vbase.left && input.right === vbase.right).to.equal(true);
    await expect(input.top < vbase.top && input.bottom > vbase.bottom).to.equal(true);
    await expect(getComputedStyle(range(el)).touchAction).to.equal('pan-x');
  });

  it('the handle is at least 24 × 24 (WCAG 2.5.8) and takes no pointer events', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const h = part(el, 'handle').getBoundingClientRect();
    await expect(h.width >= 24 && h.height >= 24).to.equal(true);
    await expect(getComputedStyle(part(el, 'divider')).pointerEvents).to.equal('none');
  });

  it('draws the focus ring on the handle while the range has keyboard focus, two-tone', async () => {
    const native = await nativeRange();
    const wrapper = await fixture<HTMLDivElement>(
      `<div style="inline-size: 200px"><input id="a" aria-label="a" /><minnow-comparison>${versions}</minnow-comparison></div>`,
    );
    const el = wrapper.querySelector('minnow-comparison')!;
    await el.updateComplete;
    const handle = part(el, 'handle');
    await expect(getComputedStyle(handle).outlineStyle).to.equal('none');
    wrapper.querySelector<HTMLInputElement>('#a')!.focus();
    if (native.tabbable) {
      await sendKeys({ press: 'Tab' });
    } else {
      // WebKit with Safari's defaults: no Tab to a range, and script focus on a native range
      // isn't :focus-visible either. Match the native range, and show the ring when it would.
      const probe = document.createElement('input');
      probe.type = 'range';
      wrapper.append(probe);
      probe.focus();
      const nativeVisible = probe.matches(':focus-visible');
      probe.remove();
      el.focus();
      await expect(range(el).matches(':focus-visible')).to.equal(nativeVisible);
      if (!nativeVisible) return;
    }
    await expect(range(el).matches(':focus-visible')).to.equal(true);
    const style = getComputedStyle(handle);
    await expect(`${style.outlineStyle}|${style.boxShadow !== 'none'}`).to.equal('solid|true');
    await expect(getComputedStyle(range(el)).outlineStyle).to.equal('none');
  });

  it('meets contrast in light and dark: captions, line against its edges, grip, focus rings', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const el = await comparison(
        `<minnow-comparison before-label="2019">${versions}</minnow-comparison>`,
      );
      const check = (name: string, fg: string, bg: string, min: number) =>
        results.push(`${theme} ${name} ${contrast(fg, bg).toFixed(2)}/${min}`);
      const caption = getComputedStyle(part(el, 'before-label'));
      check('caption', caption.color, caption.backgroundColor, 4.5);
      check('line on its edges', hostColor(el, '--_line-color'), hostColor(el, '--_edge'), 3);
      check('grip on its fill', hostColor(el, '--_handle-fg'), hostColor(el, '--_handle-bg'), 3);
      check('rings', hostColor(el, '--_ring-color'), hostColor(el, '--_ring-inner'), 3);
    }
    const failing = results.filter((r) => {
      const [got, min] = r.split(' ').at(-1)!.split('/').map(Number);
      return got < min;
    });
    await expect(failing.join('; ')).to.equal('');
  });

  it('fades a caption whose side shows less than 10%', async () => {
    const el = await comparison(
      `<minnow-comparison position="5" before-label="2019" after-label="2024" style="--minnow-comparison-motion-duration: 0s">${versions}</minnow-comparison>`,
    );
    await expect(
      [
        getComputedStyle(part(el, 'before-label')).opacity,
        getComputedStyle(part(el, 'after-label')).opacity,
      ].join(),
    ).to.equal('0,1');
  });

  it('reduced motion: the captions do not fade over time', async () => {
    await emulateMedia({ reducedMotion: 'reduce' });
    const el = await comparison(
      `<minnow-comparison before-label="a">${versions}</minnow-comparison>`,
    );
    await expect(getComputedStyle(part(el, 'before-label')).transitionDuration).to.equal('0s');
  });

  it('reads its component tokens', async () => {
    const el = await comparison(
      `<minnow-comparison style="--minnow-comparison-divider-color: rgb(1, 2, 3); --minnow-comparison-handle-bg: rgb(4, 5, 6)">${versions}</minnow-comparison>`,
    );
    await expect(
      [
        getComputedStyle(part(el, 'divider')).backgroundColor,
        getComputedStyle(part(el, 'handle')).backgroundColor,
      ].join(),
    ).to.equal('rgb(1, 2, 3),rgb(4, 5, 6)');
  });

  it('forced colors: system colors, no box-shadow, no forced adjustment on the range', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    el.focus();
    await expect(
      [
        hostColor(el, '--_line-color'),
        hostColor(el, '--_handle-bg'),
        hostColor(el, '--_ring-color'),
        getComputedStyle(part(el, 'handle')).boxShadow,
        getComputedStyle(range(el)).forcedColorAdjust,
      ].join('|'),
    ).to.equal(
      [
        resolve('CanvasText'),
        resolve('Canvas'),
        resolve('Highlight'),
        'none',
        CSS.supports('forced-color-adjust', 'none') ? 'none' : '',
      ].join('|'),
    );
  });
});

describe('minnow-comparison pointer dragging', () => {
  afterEach(async () => {
    await resetMouse();
  });

  for (const orientation of ['horizontal', 'vertical'] as const) {
    it(`${orientation}: dragging fires input as it moves and change once at the end`, async function () {
      const el = await comparison(
        `<minnow-comparison orientation="${orientation}" position="50">${versions}</minnow-comparison>`,
      );
      const events: string[] = [];
      el.addEventListener('input', () => events.push('i'));
      el.addEventListener('change', () => events.push('c'));
      // In the viewport, or the pointer misses it (fixtures pile up in a full run).
      el.scrollIntoView({ block: 'center' });
      await new Promise((res) => requestAnimationFrame(res));
      const line = part(el, 'divider').getBoundingClientRect();
      const x = Math.round(line.left + line.width / 2);
      const y = Math.round(line.top + line.height / 2);
      let pointerDown = false;
      range(el).addEventListener('pointerdown', () => (pointerDown = true));
      await sendMouse({ type: 'move', position: [x, y] });
      await sendMouse({ type: 'down' });
      await frames();
      for (const d of [10, 20, 30]) {
        await sendMouse({
          type: 'move',
          position: orientation === 'vertical' ? [x, y + d / 2] : [x + d, y],
        });
        await new Promise((res) => requestAnimationFrame(res));
      }
      await sendMouse({ type: 'up' });
      await frames();
      await el.updateComplete;
      // Firefox moves a native range by dragging only in the foreground tab (CLAUDE.md section
      // 5, testing row): skip only when the drag never committed, as Slider's test does.
      const firefox = navigator.userAgent.includes('Firefox');
      if (firefox && pointerDown && !events.includes('c')) {
        console.warn('minnow-comparison drag test skipped: background tab (runner concurrency)');
        this.skip();
      }
      const inputs = events.filter((e) => e === 'i').length;
      await expect(
        [
          el.position > 55,
          inputs >= 2,
          events.filter((e) => e === 'c').length,
          events.at(-1),
        ].join(),
      ).to.equal('true,true,1,c');
      // The divider follows the position.
      await expect(el.getAttribute('position')).to.equal(String(el.position));
    });
  }
});

describe('minnow-comparison properties and events', () => {
  it('input passes through composed; change is re-dispatched on the host, bubbling, not composed', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const seen: string[] = [];
    el.addEventListener('input', (e) =>
      seen.push(`input:${e.bubbles}:${e.composed}:${e.target === el}`),
    );
    el.addEventListener('change', (e) =>
      seen.push(`change:${e.bubbles}:${e.composed}:${e.target === el}:${e instanceof CustomEvent}`),
    );
    await press(el, ['ArrowRight']);
    await expect(seen.join(' ')).to.equal('input:true:true:true change:true:false:true:false');
  });

  it('changes made in code fire nothing', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const seen: string[] = [];
    for (const type of ['input', 'change']) el.addEventListener(type, () => seen.push(type));
    el.position = 20;
    el.orientation = 'vertical';
    el.beforeLabel = 'a';
    el.label = 'b';
    el.valueFormatter = (p) => `${p}`;
    await el.updateComplete;
    el.setAttribute('position', '80');
    await el.updateComplete;
    await expect(`${seen.join()}|${range(el).value}`).to.equal('|80');
  });

  it('`label` changes update the name; an empty `label` uses the built-in term', async () => {
    const el = await comparison(`<minnow-comparison label="One">${versions}</minnow-comparison>`);
    el.label = 'Two';
    await el.updateComplete;
    const names = [range(el).getAttribute('aria-label')];
    el.label = '';
    await el.updateComplete;
    names.push(range(el).getAttribute('aria-label'));
    await expect(names.join('|')).to.equal('Two|Comparison divider');
  });

  it('a formatter that returns nothing falls back to the built-in value text', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    el.valueFormatter = () => '';
    await el.updateComplete;
    await expect(range(el).getAttribute('aria-valuetext')).to.equal('Before 50%, After 50%');
  });

  it('a caption slotted after the first render shows and enters the value text', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const span = document.createElement('span');
    span.slot = 'after-label';
    span.textContent = 'Today';
    el.append(span);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(
      [part(el, 'after-label').hidden, range(el).getAttribute('aria-valuetext')].join('|'),
    ).to.equal('false|Before 50%, Today 50%');
  });

  it('the handle slot replaces the default grip', async () => {
    const el = await comparison(
      `<minnow-comparison>${versions}<span slot="handle" id="mine">⇔</span></minnow-comparison>`,
    );
    const slot = part(el, 'handle').querySelector('slot')!;
    await expect(
      slot
        .assignedElements()
        .map((e) => e.id)
        .join(),
    ).to.equal('mine');
    // Without it, the grip (the slot's fallback) is drawn.
    const plain = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const fallback = part(plain, 'handle').querySelector('slot')!;
    await expect(
      `${fallback.assignedElements().length}|${fallback.querySelector('svg') !== null}`,
    ).to.equal('0|true');
  });

  it('follows a change of the page language', async () => {
    registerTranslation({
      $code: 'x-cmp2',
      $name: 'Test',
      comparisonDivider: 'Trenner',
    });
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    const before = document.documentElement.lang;
    try {
      document.documentElement.lang = 'x-cmp2';
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(range(el).getAttribute('aria-label')).to.equal('Trenner');
    } finally {
      document.documentElement.lang = before;
    }
  });

  it('a tooltip describes the range (description target)', async () => {
    const wrapper = await fixture<HTMLDivElement>(`<div style="inline-size: 200px"></div>`);
    wrapper.innerHTML = `<minnow-comparison id="t-cmp">${versions}</minnow-comparison>
      <minnow-tooltip for="t-cmp">Drag, or use the arrow keys</minnow-tooltip>`;
    await import('../tooltip/tooltip.js');
    const el = wrapper.querySelector('minnow-comparison')!;
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    const described = (range(el).ariaDescribedByElements ?? []).map((e) => e.localName);
    await expect(described.join()).to.equal('minnow-tooltip');
  });

  it('is not a form control: nothing is submitted and it has no form API', async () => {
    const wrapper = await fixture<HTMLDivElement>(`<div style="inline-size: 200px"></div>`);
    wrapper.innerHTML = `<form><minnow-comparison name="x">${versions}</minnow-comparison></form>`;
    const el = wrapper.querySelector('minnow-comparison')!;
    await el.updateComplete;
    const form = wrapper.querySelector('form')!;
    await expect(
      [
        [...new FormData(form).keys()].length,
        (el.constructor as unknown as { formAssociated?: boolean }).formAssociated ?? false,
        'form' in el,
      ].join(),
    ).to.equal('0,false,false');
  });

  it('honors `hidden`, and keeps working after it is moved', async () => {
    const el = await comparison(`<minnow-comparison hidden>${versions}</minnow-comparison>`);
    await expect(getComputedStyle(el).display).to.equal('none');
    el.hidden = false;
    const other = document.createElement('div');
    other.style.inlineSize = '200px';
    document.body.append(other);
    other.append(el);
    el.focus();
    await sendKeys({ press: 'End' });
    await el.updateComplete;
    await expect(el.position).to.equal(100);
    other.remove();
  });
});

describe('minnow-comparison axe, more states', () => {
  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
    await emulateMedia({ forcedColors: 'none' }).catch(() => undefined);
  });

  it('passes in the dark theme', async () => {
    document.documentElement.setAttribute('data-minnow-theme', 'dark');
    const el = await comparison(
      `<minnow-comparison before-label="2019" after-label="2024">${versions}</minnow-comparison>`,
    );
    await expect(el.parentElement).to.be.accessible();
  });

  it('passes right-to-left, vertical with captions', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      `<div dir="rtl" style="inline-size: 200px"><minnow-comparison orientation="vertical" before-label="2019" after-label="2024">${versions}</minnow-comparison></div>`,
    );
    await (wrapper.querySelector('minnow-comparison') as MinnowComparison).updateComplete;
    await expect(wrapper).to.be.accessible();
  });

  it('passes with keyboard focus and a value formatter', async () => {
    const el = await comparison(`<minnow-comparison>${versions}</minnow-comparison>`);
    el.valueFormatter = (p) => `${p}% of the 2019 photo`;
    await el.updateComplete;
    el.focus();
    await expect(el.parentElement).to.be.accessible();
  });

  it('passes with markup captions and a custom handle', async () => {
    const el = await comparison(
      `<minnow-comparison position="95">${versions}<span slot="before-label"><abbr title="Before">B</abbr> 2019</span><span slot="after-label">2024</span><span slot="handle" aria-hidden="true">⇔</span></minnow-comparison>`,
    );
    await expect(el.parentElement).to.be.accessible();
  });

  it('passes in forced colors', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported) return;
    const el = await comparison(
      `<minnow-comparison before-label="2019" after-label="2024">${versions}</minnow-comparison>`,
    );
    await expect(el.parentElement).to.be.accessible();
  });
});
