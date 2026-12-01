import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { MinnowWindowSplitter } from './window-splitter.js';

// Sizes come from tokens (the splitter's 24px hit area): loaded once for the whole file.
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

/** Renders markup in a wrapper and waits for every splitter in it. */
async function splitter(markup: string): Promise<MinnowWindowSplitter> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const els = [...wrapper.querySelectorAll('minnow-window-splitter')];
  await Promise.all(els.map((e) => e.updateComplete));
  return els[0];
}

const part = (el: MinnowWindowSplitter, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const sep = (el: MinnowWindowSplitter) => part(el, 'splitter');
const attr = (el: MinnowWindowSplitter, name: string) => sep(el).getAttribute(name);

const PANES = `<nav slot="primary" id="toc"><h2 id="toc-h">Table of contents</h2></nav>
  <article slot="secondary"><h2>Chapter 1</h2></article>`;

describe('minnow-window-splitter', () => {
  it('registers, renders, and starts at 50%, vertical, primary at the start', async () => {
    const el = await fixture<MinnowWindowSplitter>(
      html`<minnow-window-splitter></minnow-window-splitter>`,
    );
    await expect(el instanceof MinnowWindowSplitter).to.equal(true);
    await expect(customElements.get('minnow-window-splitter') === MinnowWindowSplitter).to.equal(
      true,
    );
    await expect(el.shadowRoot?.querySelector('[part="base"]') !== null).to.equal(true);
    await expect([el.value, el.orientation, el.primaryPosition, el.collapsed].join()).to.equal(
      '50,vertical,start,false',
    );
  });
});

describe('minnow-window-splitter semantics', () => {
  it('a focusable separator between the panes, in reading order', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="Contents">${PANES}</minnow-window-splitter>`,
    );
    const order = [...part(el, 'base').children].map((c) => c.getAttribute('part')).join('>');
    await expect(
      [
        attr(el, 'role'),
        attr(el, 'tabindex'),
        order,
        part(el, 'handle').getAttribute('aria-hidden'),
      ].join(' | '),
    ).to.equal('separator | 0 | primary>splitter>secondary | true');
  });

  it('value, minimum, maximum, and orientation', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" value="30" min="10" max="80">${PANES}</minnow-window-splitter>`,
    );
    await expect(
      ['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-orientation']
        .map((a) => attr(el, a))
        .join(),
    ).to.equal('30,0,80,vertical');
    el.orientation = 'horizontal';
    el.value = 95;
    await el.updateComplete;
    await expect([attr(el, 'aria-orientation'), attr(el, 'aria-valuenow')].join()).to.equal(
      'horizontal,80',
    );
  });

  it('the minimum reported is 0 (the pane can always collapse); the value keeps within min and max', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" min="20" value="5">${PANES}</minnow-window-splitter>`,
    );
    await expect([el.value, attr(el, 'aria-valuemin')].join()).to.equal('20,0');
  });

  it('named by the primary pane’s heading (labelledby), else by label', async () => {
    const el = await splitter(
      `<minnow-window-splitter labelledby="toc-h" label="Ignored">${PANES}</minnow-window-splitter>`,
    );
    await expect(
      [
        (sep(el).ariaLabelledByElements ?? []).map((e) => e.id).join(),
        sep(el).hasAttribute('aria-label'),
      ].join(),
    ).to.equal('toc-h,false');
    const labelled = await splitter(
      `<minnow-window-splitter label="Sidebar">${PANES}</minnow-window-splitter>`,
    );
    await expect(
      [attr(labelled, 'aria-label'), (sep(labelled).ariaLabelledByElements ?? []).length].join(),
    ).to.equal('Sidebar,0');
  });

  it('a labelledby ID that isn’t found falls back to label', async () => {
    const el = await splitter(
      `<minnow-window-splitter labelledby="nope" label="Sidebar">${PANES}</minnow-window-splitter>`,
    );
    await expect(attr(el, 'aria-label')).to.equal('Sidebar');
  });

  it('controls the primary pane (element reflection to the slotted element)', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A">${PANES}</minnow-window-splitter>`,
    );
    await expect((sep(el).ariaControlsElements ?? []).map((e) => e.id).join()).to.equal('toc');
    const other = document.createElement('aside');
    other.id = 'side';
    other.slot = 'primary';
    el.querySelector('nav')!.remove();
    el.append(other);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect((sep(el).ariaControlsElements ?? []).map((e) => e.id).join()).to.equal('side');
  });

  it('valueFormatter gives aria-valuetext, with the collapse', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" value="30">${PANES}</minnow-window-splitter>`,
    );
    await expect(sep(el).hasAttribute('aria-valuetext')).to.equal(false);
    el.valueFormatter = (v, collapsed) => (collapsed ? 'Collapsed' : `${v}%`);
    await el.updateComplete;
    const open = attr(el, 'aria-valuetext');
    el.collapse();
    await el.updateComplete;
    await expect([open, attr(el, 'aria-valuetext'), attr(el, 'aria-valuenow')].join()).to.equal(
      '30%,Collapsed,0',
    );
  });

  it('collapsed: the primary pane is hidden and inert; expand() restores the size', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" value="35">${PANES}</minnow-window-splitter>`,
    );
    el.collapse();
    await el.updateComplete;
    const pane = part(el, 'primary');
    const collapsed = [pane.hidden, pane.inert, el.value, el.hasAttribute('collapsed')].join();
    el.expand();
    await el.updateComplete;
    await expect([collapsed, pane.hidden, pane.inert, el.value].join(' | ')).to.equal(
      'true,true,0,true | false | false | 35',
    );
    el.toggle(true);
    el.toggle();
    await expect(el.collapsed).to.equal(false);
  });

  it('primary-position end: the primary pane comes after the splitter', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" primary-position="end">${PANES}</minnow-window-splitter>`,
    );
    const order = [...part(el, 'base').children].map((c) => c.getAttribute('part')).join('>');
    await expect(order).to.equal('secondary>splitter>primary');
  });

  it('disabled: not focusable, aria-disabled', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" disabled>${PANES}</minnow-window-splitter>`,
    );
    await expect([sep(el).hasAttribute('tabindex'), attr(el, 'aria-disabled')].join()).to.equal(
      'false,true',
    );
    el.disabled = false;
    await el.updateComplete;
    await expect([attr(el, 'tabindex'), sep(el).hasAttribute('aria-disabled')].join()).to.equal(
      '0,false',
    );
  });

  it('no role or aria on the host', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" collapsed disabled orientation="horizontal">${PANES}</minnow-window-splitter>`,
    );
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });
});

describe('minnow-window-splitter values', () => {
  it('number attributes: bad values fall back to the defaults', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" value="x" min="" max="nope" step="?">${PANES}</minnow-window-splitter>`,
    );
    await expect([el.value, el.min, el.max, el.step].join()).to.equal('50,0,100,5');
  });

  it('value keeps within min and max, in any step; until set, it follows the default', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" min="10" max="90">${PANES}</minnow-window-splitter>`,
    );
    el.defaultValue = 33.3;
    await el.updateComplete;
    const followed = el.value;
    el.value = 120;
    const high = el.value;
    el.value = 42.5;
    await expect([followed, high, el.value, el.getAttribute('value')].join()).to.equal(
      '33.3,90,42.5,33.3',
    );
  });

  it('changes made in code fire no events', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A">${PANES}</minnow-window-splitter>`,
    );
    let events = 0;
    el.addEventListener('minnow-resize', () => events++);
    el.value = 20;
    el.collapse();
    el.expand();
    el.toggle();
    await el.updateComplete;
    await expect(events).to.equal(0);
  });
});

describe('minnow-window-splitter axe', () => {
  const variants: Array<[string, string]> = [
    [
      'labelledby a heading',
      `<minnow-window-splitter labelledby="toc-h">${PANES}</minnow-window-splitter>`,
    ],
    [
      'label, horizontal, primary at the end',
      `<minnow-window-splitter label="Files" orientation="horizontal" primary-position="end">${PANES}</minnow-window-splitter>`,
    ],
    [
      'collapsed',
      `<minnow-window-splitter label="Contents" collapsed>${PANES}</minnow-window-splitter>`,
    ],
    [
      'disabled',
      `<minnow-window-splitter label="Contents" disabled>${PANES}</minnow-window-splitter>`,
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await splitter(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }
});

/** A splitter in a 424 × 200 box: 400px of travel for the primary pane (24px splitter). */
async function sized(attrs: string, dir = 'ltr'): Promise<MinnowWindowSplitter> {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div style="inline-size: 424px; block-size: 224px"></div>`,
  );
  wrapper.dir = dir;
  wrapper.innerHTML = `<minnow-window-splitter ${attrs}>${PANES}</minnow-window-splitter>`;
  const el = wrapper.querySelector('minnow-window-splitter')!;
  await el.updateComplete;
  el.scrollIntoView({ block: 'center' });
  await frames();
  return el;
}

/** Records minnow-resize details as "value/collapsed". */
function record(el: MinnowWindowSplitter): string[] {
  const events: string[] = [];
  el.addEventListener('minnow-resize', (e) => {
    events.push(`${e.detail.value}${e.detail.collapsed ? 'c' : ''}`);
  });
  return events;
}

async function press(el: MinnowWindowSplitter, keys: string[]) {
  sep(el).focus();
  const values: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await el.updateComplete;
    values.push(`${el.value}${el.collapsed ? 'c' : ''}`);
  }
  return values.join(' ');
}

describe('minnow-window-splitter keyboard', () => {
  it('vertical, primary on the left: Right grows it, Left shrinks it; each fires minnow-resize', async () => {
    const el = await sized('label="A" value="50"');
    const events = record(el);
    await expect(await press(el, ['ArrowRight', 'ArrowRight', 'ArrowLeft'])).to.equal('55 60 55');
    await expect(events.join(' ')).to.equal('55 60 55');
  });

  it('vertical: Up and Down do nothing (and aren’t taken)', async () => {
    const el = await sized('label="A" value="50"');
    sep(el).focus();
    const event = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
    sep(el).dispatchEvent(event);
    await expect([el.value, event.defaultPrevented].join()).to.equal('50,false');
  });

  it('horizontal, primary on top: Down grows it, Up shrinks it', async () => {
    const el = await sized('label="A" value="50" orientation="horizontal"');
    await expect(await press(el, ['ArrowDown', 'ArrowUp', 'ArrowUp'])).to.equal('55 50 45');
  });

  it('primary at the end (right): Left grows it', async () => {
    const el = await sized('label="A" value="50" primary-position="end"');
    await expect(await press(el, ['ArrowLeft', 'ArrowRight', 'ArrowRight'])).to.equal('55 50 45');
  });

  it('horizontal, primary at the end (bottom): Up grows it', async () => {
    const el = await sized('label="A" value="50" orientation="horizontal" primary-position="end"');
    await expect(await press(el, ['ArrowUp', 'ArrowDown'])).to.equal('55 50');
  });

  it('right-to-left: the start is the right, so Left grows a primary pane at the start', async () => {
    const el = await sized('label="A" value="50"', 'rtl');
    await expect(await press(el, ['ArrowLeft', 'ArrowRight'])).to.equal('55 50');
  });

  it('Home and End go to min and max; keys stop at them', async () => {
    const el = await sized('label="A" value="50" min="20" max="80"');
    const events = record(el);
    await expect(await press(el, ['End', 'ArrowRight', 'Home', 'ArrowLeft'])).to.equal(
      '80 80 20 20',
    );
    await expect(events.join(' ')).to.equal('80 20');
  });

  it('Enter collapses the primary pane and restores the last size', async () => {
    const el = await sized('label="A" value="35"');
    const events = record(el);
    await expect(await press(el, ['Enter', 'Enter'])).to.equal('0c 35');
    await expect(events.join(' ')).to.equal('0c 35');
  });

  it('while collapsed, the growing arrow expands it; the shrinking one does nothing', async () => {
    const el = await sized('label="A" value="35" min="10"');
    el.collapse();
    await el.updateComplete;
    await expect(await press(el, ['ArrowLeft', 'ArrowRight'])).to.equal('0c 10');
  });

  it('a fixed splitter has only Enter', async () => {
    const el = await sized('label="A" value="40" fixed');
    await expect(await press(el, ['ArrowRight', 'End', 'Home', 'Enter', 'Enter'])).to.equal(
      '40 40 40 0c 40',
    );
  });

  it('disabled: not a Tab stop; keys do nothing', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<button id="b">Before</button><minnow-window-splitter label="A" disabled>${PANES}</minnow-window-splitter><button id="a">After</button>`;
    const el = wrapper.querySelector('minnow-window-splitter')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLButtonElement>('#b')!.focus();
    // The pane's link comes before the splitter; the splitter isn't a stop.
    const stops: string[] = [];
    for (let i = 0; i < 2; i++) {
      await sendKeys({ press: 'Tab' });
      const a = document.activeElement;
      stops.push(a?.id || a?.localName || '');
    }
    await expect(stops.includes('minnow-window-splitter')).to.equal(false);
    sep(el).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await expect(el.collapsed).to.equal(false);
  });

  it('Tab reaches the splitter between the panes’ contents', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-window-splitter label="A"><nav slot="primary"><input id="p" aria-label="P" /></nav><article slot="secondary"><input id="s" aria-label="S" /></article></minnow-window-splitter>`;
    const el = wrapper.querySelector('minnow-window-splitter')!;
    await el.updateComplete;
    // Text fields, not links: Safari's defaults leave links out of the Tab order.
    wrapper.querySelector<HTMLInputElement>('#p')!.focus();
    await sendKeys({ press: 'Tab' });
    const onSplitter = el.shadowRoot!.activeElement === sep(el);
    await sendKeys({ press: 'Tab' });
    await expect([onSplitter, document.activeElement?.id].join()).to.equal('true,s');
  });

  it('collapsing moves focus from inside the primary pane to the splitter', async () => {
    const el = await sized('label="A"');
    el.querySelector<HTMLAnchorElement>('h2')!.tabIndex = -1;
    el.querySelector<HTMLElement>('h2')!.focus();
    el.collapse();
    await el.updateComplete;
    await expect(el.shadowRoot!.activeElement === sep(el)).to.equal(true);
  });
});

describe('minnow-window-splitter pointer', () => {
  afterEach(async () => {
    await resetMouse();
  });

  /** The splitter's centre in viewport pixels. */
  const centre = (el: MinnowWindowSplitter): [number, number] => {
    const r = sep(el).getBoundingClientRect();
    return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)];
  };

  async function drag(from: [number, number], to: [number, number]) {
    await sendMouse({ type: 'move', position: from });
    await sendMouse({ type: 'down' });
    await frames(1);
    for (let i = 1; i <= 4; i++) {
      await sendMouse({
        type: 'move',
        position: [
          Math.round(from[0] + ((to[0] - from[0]) * i) / 4),
          Math.round(from[1] + ((to[1] - from[1]) * i) / 4),
        ],
      });
      await frames(1);
    }
    await sendMouse({ type: 'up' });
    await frames();
  }

  it('the primary pane is the value’s share of the length left by the splitter', async () => {
    const el = await sized('label="A" value="25"');
    await expect(
      [
        Math.round(part(el, 'primary').getBoundingClientRect().width),
        Math.round(sep(el).getBoundingClientRect().width),
      ].join(),
    ).to.equal('100,24');
  });

  it('dragging moves the splitter with the pointer, fires minnow-resize, and focuses it', async () => {
    const el = await sized('label="A" value="25"');
    const events = record(el);
    const [x, y] = centre(el);
    await drag([x, y], [x + 100, y]);
    await el.updateComplete;
    await expect(
      [Math.round(el.value), events.length >= 2, el.shadowRoot!.activeElement === sep(el)].join(),
    ).to.equal('50,true,true');
  });

  it('dragging a horizontal splitter, primary at the bottom', async () => {
    const el = await sized('label="A" value="50" orientation="horizontal" primary-position="end"');
    const [x, y] = centre(el);
    await drag([x, y], [x, y - 50]);
    await el.updateComplete;
    // 200px of travel: 50px up grows the bottom pane by 25%.
    await expect(Math.round(el.value)).to.equal(75);
  });

  it('dragging stops at min and max', async () => {
    const el = await sized('label="A" value="50" min="20" max="70"');
    const [x, y] = centre(el);
    await drag([x, y], [x + 300, y]);
    const high = el.value;
    await drag(centre(el), [centre(el)[0] - 400, y]);
    await expect([high, el.value].join()).to.equal('70,20');
  });

  it('a click without a drag collapses, and another restores (WCAG 2.5.7)', async () => {
    const el = await sized('label="A" value="30"');
    const events = record(el);
    await sendMouse({ type: 'click', position: centre(el) });
    await frames();
    await el.updateComplete;
    const collapsed = `${el.value}${el.collapsed ? 'c' : ''}`;
    await sendMouse({ type: 'click', position: centre(el) });
    await frames();
    await el.updateComplete;
    await expect([collapsed, el.value, events.join(' ')].join(' | ')).to.equal('0c | 30 | 0c 30');
  });

  it('a fixed splitter doesn’t drag; a press toggles', async () => {
    const el = await sized('label="A" value="30" fixed');
    const [x, y] = centre(el);
    await drag([x, y], [x + 100, y]);
    await expect([el.value, el.collapsed].join()).to.equal('0,true');
  });

  it('a disabled splitter ignores the pointer', async () => {
    const el = await sized('label="A" value="30" disabled');
    const [x, y] = centre(el);
    await drag([x, y], [x + 100, y]);
    await sendMouse({ type: 'click', position: centre(el) });
    await expect([el.value, el.collapsed].join()).to.equal('30,false');
  });

  it('while dragging, text in the panes isn’t selectable; after, it is', async () => {
    const el = await sized('label="A" value="30"');
    const [x, y] = centre(el);
    await sendMouse({ type: 'move', position: [x, y] });
    await sendMouse({ type: 'down' });
    await sendMouse({ type: 'move', position: [x + 40, y] });
    await frames();
    const during = part(el, 'base').hasAttribute('data-dragging');
    await sendMouse({ type: 'up' });
    await frames();
    await expect([during, part(el, 'base').hasAttribute('data-dragging')].join()).to.equal(
      'true,false',
    );
  });
});

describe('minnow-window-splitter styling', () => {
  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
    await emulateMedia({ forcedColors: 'none' }).catch(() => undefined);
    await resetMouse();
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

  const line = (el: MinnowWindowSplitter, horizontal = false) => {
    const cs = getComputedStyle(part(el, 'handle'));
    return horizontal
      ? { color: cs.borderTopColor, width: cs.borderTopWidth }
      : { color: cs.borderLeftColor, width: cs.borderLeftWidth };
  };

  it('a 24px hit area with a thin line in the middle, for both orientations', async () => {
    const el = await sized('label="A"');
    const r = sep(el).getBoundingClientRect();
    const h = part(el, 'handle').getBoundingClientRect();
    const horizontal = await sized('label="B" orientation="horizontal"');
    const hr = sep(horizontal).getBoundingClientRect();
    await expect(
      [
        Math.round(r.width),
        Math.abs(h.left + h.width / 2 - (r.left + r.width / 2)) <= 1,
        line(el).width,
        Math.round(hr.height),
        line(horizontal, true).width,
      ].join(),
    ).to.equal('24,true,1px,24,1px');
  });

  it('meets contrast in light and dark: the line, the active line, and the focus ring on the page', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const el = await sized('label="A"');
      const page = resolve('var(--minnow-color-surface)');
      const check = (name: string, fg: string, min: number) =>
        results.push(`${theme} ${name} ${contrast(fg, page).toFixed(2)}/${min}`);
      check('line', line(el).color, 3);
      check('active line', resolve('var(--minnow-color-action-bg)'), 3);
      check('focus ring', resolve('var(--minnow-focus-ring-color)'), 3);
    }
    const failing = results.filter((r) => {
      const [value, min] = r.split(' ').pop()!.split('/').map(Number);
      return value < min;
    });
    await expect(failing.join(' | ')).to.equal('');
  });

  it('keyboard focus draws a ring around the hit area and the line takes the action color', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="inline-size: 424px; block-size: 224px"></div>`,
    );
    wrapper.innerHTML = `<minnow-window-splitter label="A"><div slot="primary"><input aria-label="P" /></div><div slot="secondary"></div></minnow-window-splitter>`;
    const el = wrapper.querySelector('minnow-window-splitter')!;
    await el.updateComplete;
    wrapper.querySelector('input')!.focus();
    await sendKeys({ press: 'Tab' });
    const cs = getComputedStyle(sep(el));
    await expect(
      [
        sep(el).matches(':focus-visible'),
        cs.outlineStyle,
        parseFloat(cs.outlineWidth) >= 2,
        line(el).color === resolve('var(--minnow-color-action-bg)'),
      ].join(),
    ).to.equal('true,solid,true,true');
  });

  it('hovering and dragging color the line', async () => {
    const el = await sized('label="A"');
    const r = sep(el).getBoundingClientRect();
    const at: [number, number] = [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)];
    await sendMouse({ type: 'move', position: at });
    await frames();
    const hover = line(el).color;
    await sendMouse({ type: 'down' });
    await sendMouse({ type: 'move', position: [at[0] + 30, at[1]] });
    await sendMouse({ type: 'move', position: [at[0] + 300, at[1] + 300] });
    await frames();
    const dragging = line(el).color;
    await sendMouse({ type: 'up' });
    const active = resolve('var(--minnow-color-action-bg)');
    const supportsHover = matchMedia('(hover: hover)').matches;
    await expect([!supportsHover || hover === active, dragging === active].join()).to.equal(
      'true,true',
    );
  });

  it('disabled: the line takes the disabled color, and the cursor is the default', async () => {
    const el = await sized('label="A" disabled');
    await expect([line(el).color, getComputedStyle(sep(el)).cursor].join('|')).to.equal(
      [resolve('var(--minnow-color-disabled-fg)'), 'default'].join('|'),
    );
  });

  it('cursors: col-resize, row-resize, and a pointer for a fixed splitter', async () => {
    const v = await sized('label="A"');
    const h = await sized('label="B" orientation="horizontal"');
    const f = await sized('label="C" fixed');
    await expect([v, h, f].map((e) => getComputedStyle(sep(e)).cursor).join()).to.equal(
      'col-resize,row-resize,pointer',
    );
  });

  it('takes its line from its tokens', async () => {
    const el = await sized(
      'label="A" style="--minnow-window-splitter-line-color: rgb(1, 2, 3); --minnow-window-splitter-line-width: 3px; --minnow-window-splitter-size: 32px"',
    );
    await expect(
      [line(el).color, line(el).width, Math.round(sep(el).getBoundingClientRect().width)].join(),
    ).to.equal('rgb(1, 2, 3),3px,32');
  });

  it('forced colors: a CanvasText line, no forced adjustment on it', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await sized('label="A"');
    const adjust = CSS.supports('forced-color-adjust', 'none') ? 'none' : '';
    await expect(
      [line(el).color, getComputedStyle(part(el, 'handle')).forcedColorAdjust].join('|'),
    ).to.equal([resolve('CanvasText'), adjust].join('|'));
  });

  it('passes axe in the dark theme', async () => {
    document.documentElement.setAttribute('data-minnow-theme', 'dark');
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="background: var(--minnow-color-surface); block-size: 200px"></div>`,
    );
    wrapper.innerHTML = `<minnow-window-splitter labelledby="toc-h">${PANES}</minnow-window-splitter>`;
    await wrapper.querySelector('minnow-window-splitter')!.updateComplete;
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-window-splitter API (Stage 7)', () => {
  it('minnow-resize: a CustomEvent from the host that bubbles, is composed, and isn’t cancelable', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="block-size: 200px"></div>`);
    wrapper.innerHTML = `<minnow-window-splitter label="A">${PANES}</minnow-window-splitter>`;
    const el = wrapper.querySelector('minnow-window-splitter')!;
    await el.updateComplete;
    const seen: string[] = [];
    wrapper.addEventListener('minnow-resize', (e) =>
      seen.push(
        [e.target === el, e.bubbles, e.composed, e.cancelable, JSON.stringify(e.detail)].join(),
      ),
    );
    sep(el).focus();
    await sendKeys({ press: 'Enter' });
    await expect(seen.join(' | ')).to.equal('true,true,true,false,{"value":0,"collapsed":true}');
  });

  it('step sets how far an arrow moves it', async () => {
    const el = await sized('label="A" value="50" step="12.5"');
    await expect(await press(el, ['ArrowRight', 'ArrowLeft', 'ArrowLeft'])).to.equal(
      '62.5 50 37.5',
    );
  });

  it('min above max: max is min (as the shared range model)', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" min="60" max="40" value="10">${PANES}</minnow-window-splitter>`,
    );
    await expect([el.value, attr(el, 'aria-valuemax')].join()).to.equal('60,60');
  });

  it('min and max changes re-clamp the value', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A" value="50">${PANES}</minnow-window-splitter>`,
    );
    el.max = 30;
    await el.updateComplete;
    await expect([el.value, attr(el, 'aria-valuenow')].join()).to.equal('30,30');
  });

  it('label and labelledby changes update the name', async () => {
    const el = await splitter(
      `<minnow-window-splitter label="A">${PANES}</minnow-window-splitter>`,
    );
    el.label = 'B';
    await el.updateComplete;
    const byLabel = attr(el, 'aria-label');
    el.labelledby = 'toc-h';
    await el.updateComplete;
    const byHeading = (sep(el).ariaLabelledByElements ?? []).map((e) => e.id).join();
    el.labelledby = undefined;
    await el.updateComplete;
    await expect(
      [
        byLabel,
        byHeading,
        (sep(el).ariaLabelledByElements ?? []).length,
        attr(el, 'aria-label'),
      ].join(),
    ).to.equal('B,toc-h,0,B');
  });

  it('the collapsed attribute reflects user changes', async () => {
    const el = await sized('label="A"');
    sep(el).focus();
    await sendKeys({ press: 'Enter' });
    await el.updateComplete;
    const after = el.hasAttribute('collapsed');
    await sendKeys({ press: 'Enter' });
    await el.updateComplete;
    await expect([after, el.hasAttribute('collapsed')].join()).to.equal('true,false');
  });

  it('a pointer cancelled mid-press neither drags nor toggles', async () => {
    const el = await sized('label="A" value="30"');
    const events = record(el);
    const s = sep(el);
    const r = s.getBoundingClientRect();
    const opts = {
      pointerId: 7,
      isPrimary: true,
      button: 0,
      clientX: r.x + 12,
      clientY: r.y + 12,
      bubbles: true,
    };
    s.dispatchEvent(new PointerEvent('pointerdown', opts));
    s.dispatchEvent(new PointerEvent('pointercancel', opts));
    await expect([el.value, el.collapsed, events.length].join()).to.equal('30,false,0');
  });

  it('nested splitters: keys on the inner one don’t move the outer one', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="inline-size: 600px; block-size: 300px"></div>`,
    );
    wrapper.innerHTML = `<minnow-window-splitter id="outer" label="Outer" value="40">
      <nav slot="primary">Nav</nav>
      <minnow-window-splitter slot="secondary" id="inner" label="Inner" orientation="horizontal" value="50">
        <section slot="primary">Top</section><section slot="secondary">Bottom</section>
      </minnow-window-splitter>
    </minnow-window-splitter>`;
    const outer = wrapper.querySelector<MinnowWindowSplitter>('#outer')!;
    const inner = wrapper.querySelector<MinnowWindowSplitter>('#inner')!;
    await outer.updateComplete;
    await inner.updateComplete;
    sep(inner).focus();
    await sendKeys({ press: 'ArrowDown' });
    await sendKeys({ press: 'ArrowRight' });
    await sendKeys({ press: 'Enter' });
    await expect([outer.value, outer.collapsed, inner.collapsed].join()).to.equal('40,false,true');
  });

  it('collapsed from code with focus elsewhere doesn’t move focus', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="out" aria-label="Out" /><minnow-window-splitter label="A">${PANES}</minnow-window-splitter>`;
    const el = wrapper.querySelector('minnow-window-splitter')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#out')!.focus();
    el.collapse();
    await el.updateComplete;
    await expect(document.activeElement?.id).to.equal('out');
  });
});

describe('minnow-window-splitter axe (Stage 7 variants)', () => {
  it('passes with a value formatter, fixed, and nested', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div style="block-size: 300px"></div>`);
    wrapper.innerHTML = `<minnow-window-splitter id="o" label="Sidebar" fixed>
      <nav slot="primary"><h2 id="nav-h">Navigation</h2></nav>
      <minnow-window-splitter slot="secondary" labelledby="files-h" orientation="horizontal">
        <section slot="primary"><h2 id="files-h">Files</h2></section><section slot="secondary">Editor</section>
      </minnow-window-splitter>
    </minnow-window-splitter>`;
    const els = [...wrapper.querySelectorAll('minnow-window-splitter')];
    els[0].valueFormatter = (v, c) => (c ? 'Collapsed' : `${v} percent`);
    await Promise.all(els.map((e) => e.updateComplete));
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-window-splitter scrolling panes', () => {
  const tall = '<p style="block-size: 600px; margin: 0">Long</p>';

  async function inBox(primary: string, secondary = '<div>Short</div>') {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="inline-size: 424px; block-size: 200px"></div>`,
    );
    wrapper.innerHTML = `<minnow-window-splitter label="A"><div slot="primary">${primary}</div><div slot="secondary">${secondary}</div></minnow-window-splitter>`;
    const el = wrapper.querySelector('minnow-window-splitter')!;
    await el.updateComplete;
    await frames(3);
    return el;
  }

  it('a pane that scrolls with nothing focusable takes tabindex 0, so the keyboard can scroll it', async () => {
    const el = await inBox(tall);
    await expect(
      [
        part(el, 'primary').getAttribute('tabindex'),
        part(el, 'secondary').hasAttribute('tabindex'),
      ].join(),
    ).to.equal('0,false');
  });

  it('a scrolling pane with a link or field in it adds no Tab stop', async () => {
    const el = await inBox(`${tall}<input aria-label="Search" />`);
    await expect(part(el, 'primary').hasAttribute('tabindex')).to.equal(false);
  });

  it('it follows the content: added content that overflows makes the pane focusable', async () => {
    const el = await inBox('<p>Short</p>');
    const before = part(el, 'primary').hasAttribute('tabindex');
    el.querySelector('[slot="primary"]')!.insertAdjacentHTML('beforeend', tall);
    await frames(3);
    await expect([before, part(el, 'primary').getAttribute('tabindex')].join()).to.equal('false,0');
  });

  it('a collapsed pane isn’t a Tab stop', async () => {
    const el = await inBox(tall);
    el.collapse();
    await el.updateComplete;
    await expect(part(el, 'primary').hasAttribute('tabindex')).to.equal(false);
  });

  it('passes axe with a scrolling pane of plain text', async () => {
    const el = await inBox(tall);
    await expect(el.parentElement).to.be.accessible();
  });
});
