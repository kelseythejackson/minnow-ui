import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { MinnowProgress, resetProgressShapeWarning } from './progress.js';

const part = (el: Element, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

const native = (el: Element) => part(el, 'native') as unknown as HTMLProgressElement;
const ring = (el: Element) => el.shadowRoot!.querySelector<SVGSVGElement>('svg.ring');

async function progress(markup: string): Promise<MinnowProgress> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-progress')!;
  await el.updateComplete;
  return el;
}

/** Numbers in a computed value ("25px, 100px" or "25px 100px" → [25, 100]). */
const numbers = (value: string) => (value.match(/-?[\d.]+/g) ?? []).map(Number);

/** The host's role and aria-* attributes: always none (CLAUDE.md 3.3). */
const hostAria = (el: Element) =>
  el
    .getAttributeNames()
    .filter((n) => n === 'role' || n.startsWith('aria-'))
    .join();

// Sizes and colors come from the tokens, so load them for the whole file (CLAUDE.md section 5).
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
  // WebKit: a shared shadow stylesheet whose roots are all disconnected (earlier tests' fixtures)
  // keeps its old media query results when the emulated media changes, so a new element is
  // styled for the old media. One element connected for the whole file keeps it current
  // (CLAUDE.md section 5).
  const keeper = document.createElement('minnow-progress');
  keeper.hidden = true;
  document.body.append(keeper);
});

afterEach(async () => {
  document.documentElement.removeAttribute('data-minnow-theme');
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('lang');
  await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
    () => undefined,
  );
});

describe('minnow-progress (scaffold)', () => {
  it('registers, renders, and has the native defaults: indeterminate, max 1, a bar', async () => {
    const el = await fixture<MinnowProgress>(html`<minnow-progress></minnow-progress>`);
    await expect(customElements.get('minnow-progress') === MinnowProgress).to.equal(true);
    await expect(el.shadowRoot !== null).to.equal(true);
    await expect(
      [String(el.value), el.max, el.shape, el.indeterminate, el.hideLabel].join(),
    ).to.equal('undefined,1,bar,true,false');
    await expect([el.label, el.valueText].every((v) => v === undefined)).to.equal(true);
    await expect(hostAria(el)).to.equal('');
  });

  it('reads its attributes; only shape and hide-label reflect', async () => {
    const el = await progress(
      '<minnow-progress value="30" max="100" shape="ring" label="Upload" hide-label value-text="3 of 10 files"></minnow-progress>',
    );
    await expect(
      [el.value, el.max, el.shape, el.label, el.hideLabel, el.valueText].join(),
    ).to.equal('30,100,ring,Upload,true,3 of 10 files');
    el.value = 50;
    el.shape = 'bar';
    await el.updateComplete;
    await expect([el.getAttribute('value'), el.getAttribute('shape')].join()).to.equal('30,bar');
  });

  it('a removed value attribute reads as undefined, never null, and is indeterminate again', async () => {
    const el = await progress('<minnow-progress value="0.5"></minnow-progress>');
    el.removeAttribute('value');
    await el.updateComplete;
    await expect([String(el.value), el.indeterminate].join()).to.equal('undefined,true');
  });
});

describe('minnow-progress semantics', () => {
  it('renders a native progress with the value and max', async () => {
    const el = await progress('<minnow-progress value="30" max="100" label="X"></minnow-progress>');
    const p = native(el);
    await expect([p.localName, p.value, p.max, p.position].join()).to.equal('progress,30,100,0.3');
    await expect(
      [el.indeterminate, el.matches(':state(indeterminate)'), p.matches(':indeterminate')].join(),
    ).to.equal('false,false,false');
  });

  it('indeterminate (decision C): no value on the native progress, so no aria-valuenow', async () => {
    const el = await progress('<minnow-progress label="X"></minnow-progress>');
    const p = native(el);
    await expect(
      [p.hasAttribute('value'), p.position, p.matches(':indeterminate')].join(),
    ).to.equal('false,-1,true');
    await expect(el.matches(':state(indeterminate)')).to.equal(true);
    el.value = 0.25;
    await el.updateComplete;
    await expect([p.value, el.matches(':state(indeterminate)')].join()).to.equal('0.25,false');
    el.value = undefined;
    await el.updateComplete;
    await expect([p.hasAttribute('value'), el.matches(':state(indeterminate)')].join()).to.equal(
      'false,true',
    );
  });

  it('follows the native rules: the value clamped to 0–max, an invalid max as 1, an unparsable value as 0', async () => {
    const cases: [string, string][] = [
      ['value="150" max="100"', '100,100'],
      ['value="-5" max="100"', '0,100'],
      ['value="0.5" max="-3"', '0.5,1'],
      ['value="0.5" max="0"', '0.5,1'],
      ['value="2" max="abc"', '1,1'],
    ];
    for (const [attrs, expected] of cases) {
      const el = await progress(`<minnow-progress ${attrs} label="X"></minnow-progress>`);
      await expect(`${attrs}: ${native(el).value},${native(el).max}`).to.equal(
        `${attrs}: ${expected}`,
      );
    }
    const bad = await progress('<minnow-progress value="abc" label="X"></minnow-progress>');
    await expect([bad.indeterminate, native(bad).value, native(bad).position].join()).to.equal(
      'false,0,0',
    );
  });

  it('is named by its label (aria-labelledby, same tree): the label slot, or the label attribute', async () => {
    const slotted = await progress(
      '<minnow-progress value="0.3"><span slot="label">Upload</span></minnow-progress>',
    );
    const attr = await progress('<minnow-progress value="0.3" label="Upload"></minnow-progress>');
    for (const el of [slotted, attr]) {
      await expect(
        [
          native(el).getAttribute('aria-labelledby'),
          native(el).hasAttribute('aria-label'),
          part(el, 'label')!.hidden,
        ].join(),
      ).to.equal('label,false,false');
    }
    await expect(part(attr, 'label')!.textContent.trim()).to.equal('Upload');
  });

  it('without a label, it is named "Loading" (decision D), with no visible label', async () => {
    const el = await progress('<minnow-progress></minnow-progress>');
    await expect(
      [
        native(el).getAttribute('aria-label'),
        native(el).hasAttribute('aria-labelledby'),
        part(el, 'label')!.hidden,
      ].join(),
    ).to.equal('Loading,false,true');
  });

  it('the locale names an unlabelled progress bar; label overrides it', async () => {
    document.documentElement.lang = 'fr';
    const { registerTranslation } = await import('../../internal/localize.js');
    registerTranslation({ $code: 'fr', $name: 'Français', loading: 'Chargement' });
    const el = await progress('<minnow-progress></minnow-progress>');
    await expect(native(el).getAttribute('aria-label')).to.equal('Chargement');
    el.label = 'Envoi';
    await el.updateComplete;
    await expect(native(el).getAttribute('aria-labelledby')).to.equal('label');
  });

  it('hide-label hides the label visually; it still names the progress bar', async () => {
    const el = await progress('<minnow-progress label="Saving" hide-label></minnow-progress>');
    const r = part(el, 'label')!.getBoundingClientRect();
    await expect(
      [r.width <= 1 && r.height <= 1, native(el).getAttribute('aria-labelledby')].join(),
    ).to.equal('true,label');
  });

  it('value-text sets aria-valuetext and is shown, hidden from screen readers', async () => {
    const el = await progress(
      '<minnow-progress value="3" max="10" label="Files" value-text="3 of 10 files"></minnow-progress>',
    );
    await expect(
      [
        native(el).getAttribute('aria-valuetext'),
        part(el, 'value')!.textContent,
        part(el, 'value')!.getAttribute('aria-hidden'),
      ].join(),
    ).to.equal('3 of 10 files,3 of 10 files,true');
    const none = await progress('<minnow-progress value="3" max="10" label="X"></minnow-progress>');
    await expect(
      [native(none).hasAttribute('aria-valuetext'), part(none, 'value') === null].join(),
    ).to.equal('false,true');
  });

  it('draws a bar, or a ring, hidden from screen readers', async () => {
    const bar = await progress('<minnow-progress value="0.3" label="X"></minnow-progress>');
    await expect(
      [part(bar, 'track')!.getAttribute('aria-hidden'), part(bar, 'fill')!.localName].join(),
    ).to.equal('true,div');
    const r = await progress(
      '<minnow-progress shape="ring" value="0.3" label="X"></minnow-progress>',
    );
    await expect(
      [
        ring(r)!.getAttribute('aria-hidden'),
        part(r, 'track')!.localName,
        part(r, 'fill')!.localName,
      ].join(),
    ).to.equal('true,circle,circle');
  });

  it('keeps the native progress in the tree but out of sight', async () => {
    for (const shape of ['bar', 'ring']) {
      const el = await progress(`<minnow-progress shape="${shape}" label="X"></minnow-progress>`);
      const cs = getComputedStyle(native(el));
      const r = native(el).getBoundingClientRect();
      await expect(
        [shape, cs.display === 'none', cs.visibility, r.width <= 1 && r.height <= 1].join(),
      ).to.equal(`${shape},false,visible,true`);
    }
  });

  it('updates when the value, max, label, or value text change', async () => {
    const el = await progress('<minnow-progress value="0.2" label="A"></minnow-progress>');
    el.value = 40;
    el.max = 50;
    el.label = 'B';
    el.valueText = '80%';
    await el.updateComplete;
    await expect(
      [
        native(el).value,
        native(el).max,
        part(el, 'label')!.textContent?.trim(),
        native(el).getAttribute('aria-valuetext'),
      ].join(),
    ).to.equal('40,50,B,80%');
  });

  it('is never focusable; the host carries no role or aria-*', async () => {
    for (const shape of ['bar', 'ring']) {
      const el = await progress(`<minnow-progress shape="${shape}"></minnow-progress>`);
      el.focus();
      native(el).focus();
      await expect([shape, document.activeElement === el, hostAria(el)].join()).to.equal(
        `${shape},false,`,
      );
    }
  });

  it('an unknown shape reads as bar and warns once per page', async () => {
    resetProgressShapeWarning();
    const warnings: string[] = [];
    const original = console.warn;
    console.warn = (message: string) => warnings.push(message);
    try {
      const a = await progress('<minnow-progress shape="donut"></minnow-progress>');
      await progress('<minnow-progress shape="pie"></minnow-progress>');
      await expect([a.shape, part(a, 'fill')!.localName, warnings.length].join()).to.equal(
        'bar,div,1',
      );
      expect(warnings[0]).to.contain('unknown shape "donut"');
    } finally {
      console.warn = original;
    }
  });
});

describe('minnow-progress axe', () => {
  it('passes: a slotted label, label, value text, indeterminate, and rings', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <minnow-progress value="0.6"><span slot="label">Upload</span></minnow-progress>
      <minnow-progress value="30" max="100" label="Upload" value-text="30%"></minnow-progress>
      <minnow-progress label="Loading results"></minnow-progress>
      <minnow-progress></minnow-progress>
      <minnow-progress shape="ring" label="Saving" hide-label></minnow-progress>
      <minnow-progress shape="ring" value="0.4" label="Syncing" value-text="40%"></minnow-progress>`;
    for (const p of wrapper.querySelectorAll('minnow-progress')) await p.updateComplete;
    await expect(wrapper).to.be.accessible();
  });

  it("axe's blind spot (measured in Stage 1): a nameless native <progress> passes", async () => {
    // Minnow always names its progress bar (decision D). If this starts failing, axe has learned
    // to report a nameless native progress bar: drop this test and update the spec.
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><progress value="0.3"></progress></div>`,
    );
    await expect(wrapper).to.be.accessible();
  });

  it('passes in the dark theme and right to left', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <div data-minnow-theme="dark" style="background: var(--minnow-color-surface); color: var(--minnow-color-text)">
        <minnow-progress value="0.6" label="Upload"></minnow-progress>
        <minnow-progress shape="ring" label="Saving"></minnow-progress>
      </div>
      <div dir="rtl" lang="ar"><minnow-progress value="0.4" value-text="٤٠٪"><span slot="label">التحميل</span></minnow-progress></div>`;
    for (const p of wrapper.querySelectorAll('minnow-progress')) await p.updateComplete;
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-progress focus rules (no keyboard interaction)', () => {
  async function page(shape: string) {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="Before" />
      <minnow-progress shape="${shape}" value="0.5" label="Upload"></minnow-progress>
      <input id="after" aria-label="After" />`;
    const el = wrapper.querySelector('minnow-progress')!;
    await el.updateComplete;
    return { wrapper, el };
  }

  it('is not a Tab stop: Tab moves from the field before it to the field after it', async () => {
    for (const shape of ['bar', 'ring']) {
      const { wrapper } = await page(shape);
      wrapper.querySelector<HTMLInputElement>('#before')!.focus();
      await sendKeys({ press: 'Tab' });
      await expect(`${shape} ${document.activeElement?.id}`).to.equal(`${shape} after`);
    }
  });

  it('value changes, and finishing, never move focus', async () => {
    const { wrapper, el } = await page('bar');
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    el.value = undefined;
    await el.updateComplete;
    el.value = 1;
    el.valueText = 'Done';
    await el.updateComplete;
    el.remove();
    await expect(document.activeElement?.id).to.equal('before');
  });

  it('keys pressed elsewhere change nothing', async () => {
    const { wrapper, el } = await page('bar');
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    for (const key of ['ArrowRight', 'ArrowUp', 'Home', 'End', 'PageUp'])
      await sendKeys({ press: key });
    await el.updateComplete;
    await expect(native(el).value).to.equal(0.5);
  });
});

describe('minnow-progress styling', () => {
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

  function resolve(property: 'color' | 'inline-size', value: string): string {
    const probe = document.createElement('div');
    probe.style.setProperty(property, value);
    document.body.append(probe);
    const computed =
      property === 'color'
        ? getComputedStyle(probe).color
        : `${probe.getBoundingClientRect().width}px`;
    probe.remove();
    return computed;
  }

  /** The bar fill's width as a percentage of the track. */
  function fillShare(el: MinnowProgress): number {
    const track = part(el, 'track')!.getBoundingClientRect().width;
    return track ? Math.round((part(el, 'fill')!.getBoundingClientRect().width / track) * 100) : -1;
  }

  it('fills with the action color (decision I): 3:1 against the track, the track edge 3:1 against the page, light and dark', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const page = resolve('color', 'var(--minnow-color-surface)');
      const el = await progress('<minnow-progress value="0.5" label="X"></minnow-progress>');
      const track = getComputedStyle(part(el, 'track')!);
      const fill = getComputedStyle(part(el, 'fill')!).backgroundColor;
      await expect(
        [
          theme,
          fill === resolve('color', 'var(--minnow-color-action-bg)'),
          contrast(fill, track.backgroundColor) >= 3,
          contrast(track.borderTopColor, page) >= 3,
        ].join(),
      ).to.equal(`${theme},true,true,true`);
      const r = await progress(
        '<minnow-progress shape="ring" value="0.5" label="X"></minnow-progress>',
      );
      await expect(contrast(getComputedStyle(part(r, 'fill')!).stroke, page) >= 3).to.equal(true);
    }
  });

  it("the bar's fill is the value's share of the track", async () => {
    const el = await progress(
      '<minnow-progress label="X" value="25" max="100" style="inline-size: 20rem"></minnow-progress>',
    );
    await expect(Math.abs(fillShare(el) - 25) <= 1).to.equal(true);
  });

  it("the ring's fill dash is the value's share of the circle, from the token sizes", async () => {
    const el = await progress(
      '<minnow-progress shape="ring" value="25" max="100" label="X"></minnow-progress>',
    );
    const fill = getComputedStyle(part(el, 'fill')!);
    const box = ring(el)!.getBoundingClientRect();
    await expect(
      [
        numbers(fill.strokeDasharray).join(' '),
        `${box.width}px` === resolve('inline-size', 'var(--minnow-control-size)'),
        fill.strokeWidth === resolve('inline-size', 'var(--minnow-border-width-strong)'),
        fill.strokeOpacity,
      ].join(),
    ).to.equal('25 100,true,true,1');
    el.value = 0;
    await el.updateComplete;
    await expect(getComputedStyle(part(el, 'fill')!).strokeOpacity).to.equal('0');
  });

  it('indeterminate: the bar sweeps a 40% segment and the ring turns, one loop per --minnow-progress-duration', async () => {
    const bar = await progress(
      '<minnow-progress label="X" style="inline-size: 20rem"></minnow-progress>',
    );
    const barFill = getComputedStyle(part(bar, 'fill')!);
    const r = await progress('<minnow-progress shape="ring" label="X"></minnow-progress>');
    const svgStyle = getComputedStyle(ring(r)!);
    await expect(
      [
        barFill.animationName,
        barFill.animationDuration,
        Math.abs(fillShare(bar) - 40) <= 1,
        svgStyle.animationName,
        svgStyle.animationDuration,
        numbers(getComputedStyle(part(r, 'fill')!).strokeDasharray).join(' '),
      ].join(),
    ).to.equal('minnow-progress-sweep,1.5s,true,minnow-progress-turn,1.5s,25 100');
    bar.style.setProperty('--minnow-progress-duration', '3s');
    await expect(getComputedStyle(part(bar, 'fill')!).animationDuration).to.equal('3s');
  });

  it('puts the label above and the value text after the bar; a ring before its label', async () => {
    const el = await progress(
      '<minnow-progress value="0.5" value-text="50%"><span slot="label">Upload</span></minnow-progress>',
    );
    const [label, track, value] = ['label', 'track', 'value'].map((p) =>
      part(el, p)!.getBoundingClientRect(),
    );
    await expect([label.bottom <= track.top + 1, value.left >= track.right - 1].join()).to.equal(
      'true,true',
    );
    const r = await progress('<minnow-progress shape="ring" label="Saving"></minnow-progress>');
    await expect(
      ring(r)!.getBoundingClientRect().right <= part(r, 'label')!.getBoundingClientRect().left,
    ).to.equal(true);
  });

  it('right to left: the bar fills from the right and the sweep runs leftward', async () => {
    document.documentElement.dir = 'rtl';
    const el = await progress('<minnow-progress label="X" value="0.5"></minnow-progress>');
    const [t, f] = [part(el, 'track')!, part(el, 'fill')!].map((n) => n.getBoundingClientRect());
    const busy = await progress('<minnow-progress label="X"></minnow-progress>');
    await expect(
      [
        Math.abs(t.right - f.right) <= 2,
        getComputedStyle(busy).getPropertyValue('--_dir').trim(),
      ].join(),
    ).to.equal('true,-1');
  });

  it('a long value text wraps instead of squeezing the bar', async () => {
    const el = await progress(
      '<minnow-progress label="X" value="0.7" style="inline-size: 20rem" value-text="7 of 10 files uploaded, about two minutes left"></minnow-progress>',
    );
    const base = part(el, 'base')!.getBoundingClientRect().width;
    await expect(part(el, 'track')!.getBoundingClientRect().width / base >= 0.55).to.equal(true);
  });

  it('in a shrink-to-fit container, the bar keeps its minimum width', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="display: flex"></div>`);
    wrapper.innerHTML = '<minnow-progress value="0.5" label="X"></minnow-progress>';
    const el = wrapper.querySelector('minnow-progress')!;
    await el.updateComplete;
    const min = parseFloat(resolve('inline-size', 'var(--minnow-size-meter)'));
    await expect(min > 100 && part(el, 'track')!.getBoundingClientRect().width >= min - 1).to.equal(
      true,
    );
  });

  it('reduced motion (decision H): fills change instantly, and indeterminate fades instead of moving', async () => {
    const supported = await emulateMedia({ reducedMotion: 'reduce' }).then(
      () => true,
      () => false,
    );
    if (!supported) return;
    const el = await progress('<minnow-progress label="X" value="0.5"></minnow-progress>');
    await expect(
      getComputedStyle(part(el, 'fill')!).transitionDuration.split(',')[0].trim(),
    ).to.equal('0s');
    const bar = await progress('<minnow-progress label="X"></minnow-progress>');
    const r = await progress('<minnow-progress shape="ring" label="X"></minnow-progress>');
    const barFill = getComputedStyle(part(bar, 'fill')!);
    const svgStyle = getComputedStyle(ring(r)!);
    await expect(
      [barFill.animationName, barFill.translate, svgStyle.animationName, svgStyle.rotate].join(),
    ).to.equal('minnow-progress-fade,none,minnow-progress-fade,-90deg');
  });

  it('forced colors: the bar edge and fill, and the ring fill, in CanvasText', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const canvasText = resolve('color', 'CanvasText');
    const el = await progress('<minnow-progress label="X" value="0.5"></minnow-progress>');
    const r = await progress(
      '<minnow-progress shape="ring" label="X" value="0.5"></minnow-progress>',
    );
    await expect([
      getComputedStyle(part(el, 'track')!).borderTopColor,
      getComputedStyle(part(el, 'fill')!).backgroundColor,
      getComputedStyle(part(r, 'fill')!).stroke,
    ]).to.deep.equal([canvasText, canvasText, canvasText]);
    if (CSS.supports('forced-color-adjust', 'none')) {
      await expect(getComputedStyle(part(el, 'fill')!).forcedColorAdjust).to.equal('none');
    }
  });
});

describe('minnow-progress, more cases', () => {
  it('a label slot added later wins over the label attribute; removed, the attribute shows again', async () => {
    const el = await progress('<minnow-progress value="0.5" label="Attr"></minnow-progress>');
    const span = document.createElement('span');
    span.slot = 'label';
    span.textContent = 'Slotted';
    el.append(span);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    const slot = el.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="label"]')!;
    await expect(slot.assignedNodes().length).to.equal(1);
    span.remove();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(
      [
        slot.assignedNodes().length,
        part(el, 'label')!.hidden,
        part(el, 'label')!.textContent.trim(),
      ].join(),
    ).to.equal('0,false,Attr');
  });

  it('a slotted label added to an unlabelled progress bar replaces "Loading"', async () => {
    const el = await progress('<minnow-progress></minnow-progress>');
    const span = document.createElement('span');
    span.slot = 'label';
    span.textContent = 'Upload';
    el.append(span);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(
      [native(el).getAttribute('aria-labelledby'), native(el).hasAttribute('aria-label')].join(),
    ).to.equal('label,false');
  });

  it("works inside another component's shadow root", async () => {
    const host = await fixture<HTMLDivElement>(html`<div></div>`);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML =
      '<minnow-progress value="0.3"><span slot="label">Upload</span></minnow-progress>';
    const el = root.querySelector('minnow-progress')!;
    await el.updateComplete;
    await expect([native(el).value, native(el).getAttribute('aria-labelledby')].join()).to.equal(
      '0.3,label',
    );
  });

  it('switching shape keeps the value and name', async () => {
    const el = await progress('<minnow-progress value="0.3" label="Upload"></minnow-progress>');
    el.shape = 'ring';
    await el.updateComplete;
    await expect(
      [
        el.getAttribute('shape'),
        native(el).value,
        native(el).getAttribute('aria-labelledby'),
        part(el, 'fill')!.localName,
      ].join(),
    ).to.equal('ring,0.3,label,circle');
  });
});
