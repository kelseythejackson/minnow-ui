import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { MinnowMeter } from './meter.js';

const part = (el: Element, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

const native = (el: Element) => part(el, 'native') as HTMLMeterElement;

async function meter(markup: string): Promise<MinnowMeter> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-meter')!;
  await el.updateComplete;
  return el;
}

/** The fill's width as a percentage of the track. */
function fillShare(el: MinnowMeter): number {
  const track = part(el, 'track')!.getBoundingClientRect().width;
  return track ? Math.round((part(el, 'fill')!.getBoundingClientRect().width / track) * 100) : -1;
}

describe('minnow-meter (scaffold)', () => {
  it('registers, renders, and has the native defaults', async () => {
    const el = await fixture<MinnowMeter>(html`<minnow-meter></minnow-meter>`);
    await expect(customElements.get('minnow-meter') === MinnowMeter).to.equal(true);
    expect(el).to.be.instanceOf(MinnowMeter);
    await expect(el.shadowRoot !== null).to.equal(true);
    await expect([el.value, el.min, el.max].join()).to.equal('0,0,1');
    await expect(
      [el.low, el.high, el.optimum, el.label, el.valueText].every((v) => v === undefined),
    ).to.equal(true);
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('reads its attributes as numbers and text; none reflect', async () => {
    const el = await fixture<MinnowMeter>(html`
      <minnow-meter
        value="72"
        min="0"
        max="100"
        low="20"
        high="80"
        optimum="10"
        label="Disk"
        value-text="72 GB used"
      ></minnow-meter>
    `);
    await expect([el.value, el.min, el.max, el.low, el.high, el.optimum].join()).to.equal(
      '72,0,100,20,80,10',
    );
    await expect([el.label, el.valueText].join()).to.equal('Disk,72 GB used');
    el.value = 10;
    await el.updateComplete;
    await expect(el.getAttribute('value')).to.equal('72');
  });
});

describe('minnow-meter semantics', () => {
  it('renders a native meter with the value, range, and regions', async () => {
    const el = await meter(
      '<minnow-meter value="72" max="100" low="20" high="80" optimum="10" label="Disk"></minnow-meter>',
    );
    const m = native(el);
    await expect(m.localName).to.equal('meter');
    await expect([m.value, m.min, m.max, m.low, m.high, m.optimum].join()).to.equal(
      '72,0,100,20,80,10',
    );
  });

  it('clamps the value and raises max to min, as the native meter does', async () => {
    const over = await meter('<minnow-meter value="5" label="X"></minnow-meter>');
    await expect(native(over).value).to.equal(1);
    const inverted = await meter(
      '<minnow-meter value="3" min="4" max="2" label="X"></minnow-meter>',
    );
    await expect(
      [native(inverted).min, native(inverted).max, native(inverted).value].join(),
    ).to.equal('4,4,4');
  });

  it('is named by its label (aria-labelledby, same tree): the label slot, or the label attribute', async () => {
    const slotted = await meter(
      '<minnow-meter value="0.5"><span slot="label">Battery</span></minnow-meter>',
    );
    await expect(native(slotted).getAttribute('aria-labelledby')).to.equal('label');
    await expect(part(slotted, 'label')!.id).to.equal('label');
    await expect(part(slotted, 'label')!.hidden).to.equal(false);
    const labelled = await meter('<minnow-meter value="0.5" label="Battery"></minnow-meter>');
    await expect(
      [
        native(labelled).getAttribute('aria-labelledby'),
        native(labelled).hasAttribute('aria-label'),
        part(labelled, 'label')!.hidden,
        part(labelled, 'label')!.textContent?.trim(),
      ].join(),
    ).to.equal('label,false,false,Battery');
  });

  it('hide-label hides the label visually; it still names the meter', async () => {
    const el = await meter('<minnow-meter value="0.5" label="Battery" hide-label></minnow-meter>');
    const r = part(el, 'label')!.getBoundingClientRect();
    await expect(
      [r.width <= 1 && r.height <= 1, native(el).getAttribute('aria-labelledby')].join(),
    ).to.equal('true,label');
  });

  it('value-text sets aria-valuetext and is shown, hidden from screen readers', async () => {
    const el = await meter(
      '<minnow-meter value="0.25" label="Battery" value-text="25%, about 2 hours left"></minnow-meter>',
    );
    await expect(native(el).getAttribute('aria-valuetext')).to.equal('25%, about 2 hours left');
    const shown = part(el, 'value')!;
    await expect([shown.textContent.trim(), shown.getAttribute('aria-hidden')].join('|')).to.equal(
      '25%, about 2 hours left|true',
    );
    const plain = await meter('<minnow-meter value="0.25" label="Battery"></minnow-meter>');
    await expect(
      [
        String(native(plain).hasAttribute('aria-valuetext')),
        String(part(plain, 'value') === null),
      ].join(),
    ).to.equal('false,true');
  });

  it('draws a fill proportional to the value, hidden from screen readers', async () => {
    const el = await meter('<minnow-meter value="30" min="10" max="50" label="X"></minnow-meter>');
    await expect(part(el, 'track')!.getAttribute('aria-hidden')).to.equal('true');
    await expect(part(el, 'fill')!.style.inlineSize).to.equal('50%');
  });

  it('keeps the native meter in the tree but out of sight', async () => {
    const el = await meter('<minnow-meter value="0.5" label="X"></minnow-meter>');
    const cs = getComputedStyle(native(el));
    await expect([cs.display === 'none', cs.visibility, cs.position].join()).to.equal(
      'false,visible,absolute',
    );
    const r = native(el).getBoundingClientRect();
    await expect(r.width <= 1 && r.height <= 1).to.equal(true);
  });

  it('updates when the value, range, label, or value text change', async () => {
    const el = await meter('<minnow-meter value="0.2" label="A"></minnow-meter>');
    el.value = 0.8;
    el.label = 'B';
    el.valueText = '80%';
    await el.updateComplete;
    await expect(
      [
        native(el).value,
        part(el, 'label')!.textContent?.trim(),
        native(el).getAttribute('aria-valuetext'),
        part(el, 'fill')!.style.inlineSize,
      ].join(),
    ).to.equal('0.8,B,80%,80%');
  });

  it('is never focusable and puts nothing on the host', async () => {
    const el = await meter('<minnow-meter value="0.5" label="X"></minnow-meter>');
    el.focus();
    await expect(document.activeElement === el).to.equal(false);
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });
});

describe('minnow-meter axe', () => {
  it('passes with a slotted label, with label, with value text, and with regions', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <minnow-meter value="0.6"><span slot="label">Battery</span></minnow-meter>
      <minnow-meter value="0.6" label="Battery"></minnow-meter>
      <minnow-meter value="72" max="100" label="Disk" value-text="72 GB of 100 GB used"></minnow-meter>
      <minnow-meter value="92" max="100" low="20" high="80" optimum="10" label="Disk" value-text="92% used, almost full"></minnow-meter>`;
    for (const m of wrapper.querySelectorAll('minnow-meter')) await m.updateComplete;
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-meter focus rules (no keyboard interaction)', () => {
  async function page() {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="Before" />
      <minnow-meter value="0.5"><span slot="label">Battery</span></minnow-meter>
      <input id="after" aria-label="After" />`;
    const el = wrapper.querySelector('minnow-meter')!;
    await el.updateComplete;
    return { wrapper, el };
  }

  it('is not a Tab stop: Tab moves from the field before it to the field after it', async () => {
    const { wrapper } = await page();
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    await expect(document.activeElement?.id).to.equal('after');
  });

  it('value changes never move focus', async () => {
    const { wrapper, el } = await page();
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    el.value = 0.9;
    el.valueText = '90%';
    el.max = 2;
    await el.updateComplete;
    await expect(document.activeElement?.id).to.equal('before');
  });

  it('keys pressed elsewhere change nothing', async () => {
    const { wrapper, el } = await page();
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    for (const key of ['ArrowRight', 'ArrowUp', 'Home', 'End', 'PageUp'])
      await sendKeys({ press: key });
    await el.updateComplete;
    await expect(native(el).value).to.equal(0.5);
  });
});

describe('minnow-meter regions (decision E, the native rules)', () => {
  const region = async (attrs: string) =>
    (await meter(`<minnow-meter label="X" ${attrs}></minnow-meter>`)).region;

  it('no low, high, or optimum: no region', async () => {
    await expect(await region('value="0.5"')).to.equal('none');
  });

  it('optimum in the low region: low is good, middle fair, high poor', async () => {
    const base = 'max="100" low="60" high="85" optimum="20"';
    const got = [
      await region(`${base} value="35"`),
      await region(`${base} value="72"`),
      await region(`${base} value="92"`),
    ];
    await expect(got.join()).to.equal('good,fair,poor');
  });

  it('optimum in the high region: high is good, middle fair, low poor', async () => {
    const base = 'max="100" low="20" high="80" optimum="90"';
    const got = [
      await region(`${base} value="95"`),
      await region(`${base} value="50"`),
      await region(`${base} value="5"`),
    ];
    await expect(got.join()).to.equal('good,fair,poor');
  });

  it('optimum in the middle: the middle is good, either end fair', async () => {
    const base = 'max="100" low="20" high="80" optimum="50"';
    const got = [
      await region(`${base} value="50"`),
      await region(`${base} value="10"`),
      await region(`${base} value="90"`),
    ];
    await expect(got.join()).to.equal('good,fair,fair');
  });

  it('the fill carries the region as a part name', async () => {
    const el = await meter(
      '<minnow-meter label="X" max="100" low="60" high="85" optimum="20" value="92"></minnow-meter>',
    );
    await expect(part(el, 'fill')!.getAttribute('part')).to.equal('fill fill-poor');
  });
});

describe('minnow-meter styling', () => {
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
    document.documentElement.removeAttribute('dir');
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

  function resolve(value: string): string {
    const probe = document.createElement('div');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  const REGIONS = 'max="100" low="60" high="85" optimum="20"';

  it('fills with the text color, or the tone of its region', async () => {
    const plain = await meter('<minnow-meter label="X" value="0.5"></minnow-meter>');
    await expect(getComputedStyle(part(plain, 'fill')!).backgroundColor).to.equal(
      resolve('var(--minnow-color-text)'),
    );
    for (const [value, tone] of [
      ['35', 'success'],
      ['72', 'warning'],
      ['92', 'danger'],
    ]) {
      const el = await meter(`<minnow-meter label="X" ${REGIONS} value="${value}"></minnow-meter>`);
      await expect(getComputedStyle(part(el, 'fill')!).backgroundColor).to.equal(
        resolve(`var(--minnow-color-${tone}-border)`),
      );
    }
  });

  it('fills are 3:1 against the track and the track edge 3:1 against the page, light and dark', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const page = resolve('var(--minnow-color-surface)');
      for (const value of ['35', '72', '92']) {
        const el = await meter(
          `<minnow-meter label="X" ${REGIONS} value="${value}"></minnow-meter>`,
        );
        const track = getComputedStyle(part(el, 'track')!);
        const fill = getComputedStyle(part(el, 'fill')!).backgroundColor;
        await expect(
          `${theme} ${value} ${String(contrast(fill, track.backgroundColor) >= 3)} ${String(contrast(track.borderTopColor, page) >= 3)}`,
        ).to.equal(`${theme} ${value} true true`);
      }
    }
  });

  it("the fill is the value's share of the track", async () => {
    const el = await meter(
      '<minnow-meter label="X" value="25" max="100" style="inline-size: 20rem"></minnow-meter>',
    );
    await expect(Math.abs(fillShare(el) - 25) <= 1).to.equal(true);
  });

  it('puts the label above and the value text after the bar; RTL fills from the right', async () => {
    const el = await meter(
      '<minnow-meter value="0.5" value-text="50%"><span slot="label">Battery</span></minnow-meter>',
    );
    const [label, track, value] = ['label', 'track', 'value'].map((p) =>
      part(el, p)!.getBoundingClientRect(),
    );
    await expect([label.bottom <= track.top + 1, value.left >= track.right - 1].join()).to.equal(
      'true,true',
    );
    document.documentElement.dir = 'rtl';
    const rtl = await meter('<minnow-meter label="X" value="0.5"></minnow-meter>');
    const [t, f] = [part(rtl, 'track')!, part(rtl, 'fill')!].map((n) => n.getBoundingClientRect());
    await expect(Math.abs(t.right - f.right) <= 2).to.equal(true);
  });

  it('a long value text wraps instead of squeezing the bar below 60% of the width', async () => {
    const el = await meter(
      '<minnow-meter label="X" value="0.7" style="inline-size: 20rem" value-text="72 GB used, filling up faster than expected this month"></minnow-meter>',
    );
    const base = part(el, 'base')!.getBoundingClientRect().width;
    const track = part(el, 'track')!.getBoundingClientRect().width;
    await expect(track / base >= 0.55).to.equal(true);
  });

  it('in a shrink-to-fit container, the bar keeps its minimum width', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="display: flex"></div>`);
    wrapper.innerHTML = '<minnow-meter value="0.5"><span slot="label">X</span></minnow-meter>';
    const el = wrapper.querySelector('minnow-meter')!;
    await el.updateComplete;
    const probe = document.createElement('div');
    probe.style.inlineSize = 'var(--minnow-size-meter)';
    document.body.append(probe);
    const min = probe.getBoundingClientRect().width;
    probe.remove();
    await expect(min > 100 && part(el, 'track')!.getBoundingClientRect().width >= min - 1).to.equal(
      true,
    );
  });

  it('reduced motion: the fill changes instantly', async () => {
    const supported = await emulateMedia({ reducedMotion: 'reduce' }).then(
      () => true,
      () => false,
    );
    if (!supported) return;
    const el = await meter('<minnow-meter label="X" value="0.5"></minnow-meter>');
    await expect(
      getComputedStyle(part(el, 'fill')!).transitionDuration.split(',')[0].trim(),
    ).to.equal('0s');
  });

  it('forced colors: the track edge and the fill in CanvasText', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await meter(`<minnow-meter label="X" ${REGIONS} value="92"></minnow-meter>`);
    const canvasText = resolve('CanvasText');
    await expect([
      getComputedStyle(part(el, 'track')!).borderTopColor,
      getComputedStyle(part(el, 'fill')!).backgroundColor,
    ]).to.deep.equal([canvasText, canvasText]);
  });
});

describe('minnow-meter properties and edge cases', () => {
  it('an invalid number is treated as the native meter treats it (0 for value, defaults for the range)', async () => {
    const el = await meter('<minnow-meter label="X" value="abc" min="x" max="y"></minnow-meter>');
    await expect([native(el).value, native(el).min, native(el).max].join()).to.equal('0,0,1');
    await expect(part(el, 'fill')!.style.inlineSize).to.equal('0%');
  });

  it('low and high outside the range are clamped into it for the region', async () => {
    const el = await meter(
      '<minnow-meter label="X" max="100" low="-50" high="500" optimum="50" value="99"></minnow-meter>',
    );
    await expect(el.region).to.equal('good');
  });

  it('a label slot added later wins over the label attribute; removed, the attribute shows again', async () => {
    const el = await meter('<minnow-meter value="0.5" label="Fallback"></minnow-meter>');
    const shown = () =>
      part(el, 'label')!
        .querySelector('slot')!
        .assignedNodes({ flatten: true })
        .map((n) => n.textContent)
        .join('')
        .trim();
    el.insertAdjacentHTML('afterbegin', '<span slot="label">Battery</span>');
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect([part(el, 'label')!.hidden, shown()].join()).to.equal('false,Battery');
    el.querySelector('[slot="label"]')!.remove();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect([part(el, 'label')!.hidden, shown()].join()).to.equal('false,Fallback');
    el.label = undefined;
    await el.updateComplete;
    await expect(
      [part(el, 'label')!.hidden, native(el).hasAttribute('aria-labelledby')].join(),
    ).to.equal('true,false');
  });

  it('the region and fill follow value changes', async () => {
    const el = await meter(
      '<minnow-meter label="X" max="100" low="60" high="85" optimum="20" value="35"></minnow-meter>',
    );
    el.value = 92;
    await el.updateComplete;
    await expect(
      [
        el.region,
        part(el, 'fill')!.getAttribute('part'),
        part(el, 'fill')!.style.inlineSize,
      ].join(),
    ).to.equal('poor,fill fill-poor,92%');
  });

  it("works inside another component's shadow root", async () => {
    const host = await fixture<HTMLDivElement>(html`<div></div>`);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<minnow-meter value="0.3"><span slot="label">Signal</span></minnow-meter>';
    const el = root.querySelector('minnow-meter')!;
    await el.updateComplete;
    await expect([native(el).value, native(el).getAttribute('aria-labelledby')].join()).to.equal(
      '0.3,label',
    );
  });
});

describe('minnow-meter axe, more variants', () => {
  it('passes in the dark theme, right to left, and with every region', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <div data-minnow-theme="dark" style="background: var(--minnow-color-surface); color: var(--minnow-color-text)">
        <minnow-meter value="0.6"><span slot="label">Battery</span></minnow-meter>
      </div>
      <div dir="rtl" lang="ar"><minnow-meter value="0.4" value-text="40%"><span slot="label">البطارية</span></minnow-meter></div>
      ${['35', '72', '92'].map((v) => `<minnow-meter max="100" low="60" high="85" optimum="20" value="${v}" label="Disk ${v}" value-text="${v} GB used"></minnow-meter>`).join('')}`;
    for (const m of wrapper.querySelectorAll('minnow-meter')) await m.updateComplete;
    await expect(wrapper).to.be.accessible();
  });
});
