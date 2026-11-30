import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { MinnowAlert } from './alert.js';

const internalsOf = (el: Element) => (el as unknown as { internals: ElementInternals }).internals;

const part = (el: Element, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

const frames = (n = 3) =>
  new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
    step(n);
  });

/** Inserts an alert after load, as a page would, and waits for its reveal. */
async function insertAlert(markup: string): Promise<MinnowAlert> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-alert')!;
  await el.updateComplete;
  await frames();
  await el.updateComplete;
  return el;
}

describe('minnow-alert (scaffold)', () => {
  it('registers, renders, and has the approved defaults', async () => {
    const el = await fixture<MinnowAlert>(html`
      <minnow-alert>
        <span slot="heading">Saved</span>
        Your changes were saved.
      </minnow-alert>
    `);

    await expect(customElements.get('minnow-alert') === MinnowAlert).to.equal(true);
    expect(el).to.be.instanceOf(MinnowAlert);
    await expect(el.shadowRoot !== null).to.equal(true);

    await expect(el.variant).to.equal('info');
    await expect(el.polite).to.equal(false);
    await expect(typeof el.announce).to.equal('function');

    // Semantics placement: nothing on the host, and never focusable (CLAUDE.md 3.3; APG).
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
    await expect(el.hasAttribute('tabindex')).to.equal(false);
  });

  it('reads and reflects its attributes', async () => {
    const el = await fixture<MinnowAlert>(
      html`<minnow-alert variant="danger" polite>Couldn't save.</minnow-alert>`,
    );
    await expect(el.variant).to.equal('danger');
    await expect(el.polite).to.equal(true);

    el.variant = 'success';
    el.polite = false;
    await el.updateComplete;
    await expect(el.getAttribute('variant')).to.equal('success');
    await expect(el.hasAttribute('polite')).to.equal(false);
  });
});

describe('minnow-alert semantics', () => {
  it('is an alert, or a status with polite, through ElementInternals', async () => {
    const el = await insertAlert('<minnow-alert>Couldn’t save.</minnow-alert>');
    await expect(internalsOf(el).role).to.equal('alert');
    el.polite = true;
    await el.updateComplete;
    await expect(internalsOf(el).role).to.equal('status');
    el.polite = false;
    await el.updateComplete;
    await expect(internalsOf(el).role).to.equal('alert');
  });

  it('renders the icon hidden, then the heading and message; an empty heading is hidden', async () => {
    const el = await insertAlert(
      '<minnow-alert><span slot="heading">Saved</span>Your changes were saved.</minnow-alert>',
    );
    await expect(part(el, 'icon')!.getAttribute('aria-hidden')).to.equal('true');
    await expect(part(el, 'icon')!.querySelector('svg') !== null).to.equal(true);
    await expect(part(el, 'heading')!.hidden).to.equal(false);
    await expect(part(el, 'content')!.hidden).to.equal(false);
    const plain = await insertAlert('<minnow-alert>No heading.</minnow-alert>');
    await expect(part(plain, 'heading')!.hidden).to.equal(true);
  });

  it('draws a different icon shape for each variant; an unknown variant looks like info', async () => {
    const el = await insertAlert('<minnow-alert>Message.</minnow-alert>');
    const shapes: string[] = [];
    for (const v of ['info', 'success', 'warning', 'danger', 'other'] as const) {
      el.variant = v as MinnowAlert['variant'];
      await el.updateComplete;
      shapes.push(
        part(el, 'icon')!
          .querySelector('svg')!
          .innerHTML.replace(/<!--.*?-->/g, ''),
      );
    }
    await expect(new Set(shapes.slice(0, 4)).size).to.equal(4);
    await expect(shapes[4] === shapes[0]).to.equal(true);
  });

  it('a slotted icon replaces the built-in one', async () => {
    const el = await insertAlert(
      '<minnow-alert><svg slot="icon" aria-hidden="true" id="mine"></svg>Message.</minnow-alert>',
    );
    const slot = part(el, 'icon')!.querySelector<HTMLSlotElement>('slot[name="icon"]')!;
    await expect(slot.assignedElements()[0]?.id).to.equal('mine');
  });

  it('decision D: inserted after load, the content is hidden for a frame and then shown', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = '<minnow-alert>Connection lost.</minnow-alert>';
    const el = wrapper.querySelector('minnow-alert')!;
    await el.updateComplete;
    await expect(part(el, 'content')!.hidden).to.equal(true);
    await frames();
    await el.updateComplete;
    await expect(part(el, 'content')!.hidden).to.equal(false);
  });

  it('decision D: connected while the document is loading, it is shown at once', async () => {
    Object.defineProperty(document, 'readyState', { value: 'loading', configurable: true });
    try {
      const el = document.createElement('minnow-alert');
      el.textContent = 'In the page markup.';
      document.body.append(el);
      await el.updateComplete;
      await expect(part(el, 'content')!.hidden).to.equal(false);
      el.remove();
    } finally {
      delete (document as unknown as { readyState?: string }).readyState;
    }
    await expect(document.readyState).to.equal('complete');
  });

  it('announce() hides the content for a frame and shows it again; a newer call wins', async () => {
    const el = await insertAlert('<minnow-alert>Saved.</minnow-alert>');
    el.announce();
    await el.updateComplete;
    await expect(part(el, 'content')!.hidden).to.equal(true);
    await new Promise((r) => requestAnimationFrame(r));
    el.announce();
    await frames(2);
    await el.updateComplete;
    // The first call's reveal is superseded; the second's has just run.
    await expect(part(el, 'content')!.hidden).to.equal(false);
    // Disconnected: announce() does nothing.
    el.remove();
    el.announce();
    await el.updateComplete;
    await expect(part(el, 'content')!.hidden).to.equal(false);
  });

  it('is never focusable and puts nothing on the host', async () => {
    const el = await insertAlert('<minnow-alert polite variant="danger">Message.</minnow-alert>');
    el.focus();
    await expect(document.activeElement === el).to.equal(false);
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });
});

describe('minnow-alert axe', () => {
  it('passes for every variant, polite, and with a heading', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML =
      ['info', 'success', 'warning', 'danger']
        .map(
          (v) =>
            `<minnow-alert variant="${v}"><span slot="heading">${v}</span>Message.</minnow-alert>`,
        )
        .join('') + '<minnow-alert polite>Saved.</minnow-alert>';
    await frames();
    await expect(wrapper).to.be.accessible();
  });
});

describe('minnow-alert focus rules (no keyboard interaction)', () => {
  async function page() {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="field" aria-label="Field" /><div id="slot"></div>
      <input id="next" aria-label="Next" />`;
    const field = wrapper.querySelector<HTMLInputElement>('#field')!;
    field.focus();
    return { wrapper, field };
  }

  it('appearing, changing, and announce() never move focus', async () => {
    const { wrapper, field } = await page();
    wrapper.querySelector('#slot')!.innerHTML = '<minnow-alert>Connection lost.</minnow-alert>';
    const el = wrapper.querySelector('minnow-alert')!;
    await el.updateComplete;
    await frames();
    await expect(document.activeElement === field).to.equal(true);
    el.textContent = 'Reconnecting…';
    el.variant = 'warning';
    el.polite = true;
    el.announce();
    await frames();
    await expect(document.activeElement === field).to.equal(true);
  });

  it('is not a Tab stop: Tab moves from the field before it to the field after it', async () => {
    const { wrapper } = await page();
    wrapper.querySelector('#slot')!.innerHTML =
      '<minnow-alert><span slot="heading">Saved</span>Your changes were saved.</minnow-alert>';
    await frames();
    await sendKeys({ press: 'Tab' });
    await expect(document.activeElement?.id).to.equal('next');
  });

  it('keys pressed elsewhere do nothing to it', async () => {
    const { wrapper } = await page();
    wrapper.querySelector('#slot')!.innerHTML = '<minnow-alert>Message.</minnow-alert>';
    const el = wrapper.querySelector('minnow-alert')!;
    await frames();
    for (const key of ['Escape', 'Enter', 'Space']) await sendKeys({ press: key });
    await el.updateComplete;
    await expect([el.isConnected, el.hidden, part(el, 'content')!.hidden].join()).to.equal(
      'true,false,false',
    );
  });
});

describe('minnow-alert styling', () => {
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

  const VARIANTS = ['info', 'success', 'warning', 'danger'] as const;

  it("uses each variant's tone tokens for background, text, border, and icon", async () => {
    for (const v of VARIANTS) {
      const el = await insertAlert(`<minnow-alert variant="${v}">Message.</minnow-alert>`);
      const base = getComputedStyle(part(el, 'base')!);
      await expect([
        base.backgroundColor,
        base.color,
        base.borderTopColor,
        getComputedStyle(part(el, 'icon')!).color,
      ]).to.deep.equal([
        resolve(`var(--minnow-color-${v}-bg)`),
        resolve(`var(--minnow-color-${v}-fg)`),
        resolve(`var(--minnow-color-${v}-border)`),
        resolve(`var(--minnow-color-${v}-icon)`),
      ]);
    }
  });

  it('text has 4.5:1 and the icon and border 3:1 or more, every variant, light and dark', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const page = resolve('var(--minnow-color-surface)');
      for (const v of VARIANTS) {
        const el = await insertAlert(`<minnow-alert variant="${v}">Message.</minnow-alert>`);
        const base = getComputedStyle(part(el, 'base')!);
        const icon = getComputedStyle(part(el, 'icon')!).color;
        const ratios = [
          contrast(base.color, base.backgroundColor) >= 4.5,
          contrast(icon, base.backgroundColor) >= 3,
          contrast(base.borderTopColor, page) >= 3,
        ];
        await expect(`${theme} ${v} ${ratios.join()}`).to.equal(`${theme} ${v} true,true,true`);
      }
    }
  });

  it('component tokens win; an unknown variant looks like info', async () => {
    const el = await insertAlert(
      '<minnow-alert variant="danger" style="--minnow-alert-bg: rgb(1, 2, 3); --minnow-alert-radius: 0px">Message.</minnow-alert>',
    );
    const base = getComputedStyle(part(el, 'base')!);
    await expect([base.backgroundColor, base.borderTopLeftRadius]).to.deep.equal([
      'rgb(1, 2, 3)',
      '0px',
    ]);
    const odd = await insertAlert('<minnow-alert variant="other">Message.</minnow-alert>');
    await expect(getComputedStyle(part(odd, 'base')!).backgroundColor).to.equal(
      resolve('var(--minnow-color-info-bg)'),
    );
  });

  it('shows the heading in the strong weight, and lines the icon up with the first line', async () => {
    const el = await insertAlert(
      '<minnow-alert><span slot="heading">Saved</span>Your changes were saved.</minnow-alert>',
    );
    const heading = getComputedStyle(part(el, 'heading')!);
    await expect(heading.fontWeight).to.equal(
      getComputedStyle(document.documentElement)
        .getPropertyValue('--minnow-font-weight-strong')
        .trim(),
    );
    const icon = part(el, 'icon')!.getBoundingClientRect();
    const content = part(el, 'content')!.getBoundingClientRect();
    await expect(Math.abs(icon.top - content.top) <= 1).to.equal(true);
    // The icon's box is one line tall: the one-line heading's height.
    const line = part(el, 'heading')!.getBoundingClientRect().height;
    await expect(Math.abs(icon.height - line) <= 1).to.equal(true);
  });

  it('RTL: the icon sits at the inline start (the right)', async () => {
    document.documentElement.dir = 'rtl';
    const el = await insertAlert('<minnow-alert>رسالة.</minnow-alert>');
    const [icon, content] = [part(el, 'icon')!, part(el, 'content')!].map((p) =>
      p.getBoundingClientRect(),
    );
    await expect(icon.left > content.left).to.equal(true);
  });

  it('has no motion', async () => {
    const el = await insertAlert('<minnow-alert>Message.</minnow-alert>');
    for (const name of ['base', 'content']) {
      const cs = getComputedStyle(part(el, name)!);
      await expect([cs.transitionDuration, cs.animationName].join()).to.equal('0s,none');
    }
  });

  it('forced colors: the border and icon in CanvasText', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await insertAlert('<minnow-alert variant="danger">Message.</minnow-alert>');
    await expect([
      getComputedStyle(part(el, 'base')!).borderTopColor,
      getComputedStyle(part(el, 'icon')!).color,
    ]).to.deep.equal([resolve('CanvasText'), resolve('CanvasText')]);
  });
});

describe('minnow-alert properties and edge cases', () => {
  it('a heading added later shows; removed, it hides', async () => {
    const el = await insertAlert('<minnow-alert>Message.</minnow-alert>');
    await expect(part(el, 'heading')!.hidden).to.equal(true);
    el.insertAdjacentHTML('afterbegin', '<span slot="heading">Late title</span>');
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(part(el, 'heading')!.hidden).to.equal(false);
    el.querySelector('[slot="heading"]')!.remove();
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(part(el, 'heading')!.hidden).to.equal(true);
  });

  it('moved to another place on the page, it is revealed (announced) again', async () => {
    const el = await insertAlert('<minnow-alert>Message.</minnow-alert>');
    const other = await fixture<HTMLDivElement>(html`<div></div>`);
    other.append(el);
    await el.updateComplete;
    await expect(part(el, 'content')!.hidden).to.equal(true);
    await frames();
    await el.updateComplete;
    await expect(part(el, 'content')!.hidden).to.equal(false);
  });

  it('removed while hidden for its reveal, it is not left hidden', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = '<minnow-alert>Message.</minnow-alert>';
    const el = wrapper.querySelector('minnow-alert')!;
    await el.updateComplete;
    el.remove();
    await frames();
    await el.updateComplete;
    await expect(part(el, 'content')!.hidden).to.equal(false);
  });

  it('announce() during the first reveal ends with the content shown', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = '<minnow-alert>Message.</minnow-alert>';
    const el = wrapper.querySelector('minnow-alert')!;
    el.announce();
    await frames(4);
    await el.updateComplete;
    await expect(part(el, 'content')!.hidden).to.equal(false);
  });

  it('removing the variant attribute returns to info; ::part(icon) can hide the icon', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<style>.quiet::part(icon) { display: none; }</style>
      <minnow-alert class="quiet" variant="warning">Message.</minnow-alert>`;
    const el = wrapper.querySelector('minnow-alert')!;
    await frames();
    el.removeAttribute('variant');
    await el.updateComplete;
    await expect([el.variant, String(el.hasAttribute('variant'))].join()).to.equal('info,false');
    el.setAttribute('variant', 'loud');
    await el.updateComplete;
    // Like a native enumerated attribute: the property reads the default; the attribute stays.
    await expect([el.variant, el.getAttribute('variant')].join()).to.equal('info,loud');
    await expect(getComputedStyle(part(el, 'icon')!).display).to.equal('none');
  });

  it('several alerts at once each keep their own role', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML =
      '<minnow-alert>One.</minnow-alert><minnow-alert polite>Two.</minnow-alert><minnow-alert>Three.</minnow-alert>';
    await frames();
    const roles = [...wrapper.querySelectorAll('minnow-alert')].map((a) => internalsOf(a).role);
    await expect(roles.join()).to.equal('alert,status,alert');
  });
});

describe('minnow-alert axe, more variants', () => {
  it('passes in the dark theme, right to left, with a custom icon, and while hidden for its reveal', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `
      <div data-minnow-theme="dark" style="background: var(--minnow-color-surface); color: var(--minnow-color-text)">
        <minnow-alert variant="danger"><span slot="heading">Error</span>Couldn’t save.</minnow-alert>
      </div>
      <div dir="rtl" lang="ar"><minnow-alert variant="success">تم الحفظ.</minnow-alert></div>
      <minnow-alert><svg slot="icon" aria-hidden="true" width="16" height="16"></svg>Custom icon.</minnow-alert>`;
    await expect(wrapper).to.be.accessible();
    await frames();
    await expect(wrapper).to.be.accessible();
  });
});

/**
 * Runs `check` in the first animation frame after the caller inserted an element, which is
 * before the first paint: slot content read from `slotchange` must be right by then (the
 * slotchange audit, 2026-11-29; the dialog base's same-task bug).
 */
function beforeFirstPaint<T>(check: () => T): Promise<T> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve(check())));
}

describe('minnow-alert inserted and painted (slotchange audit)', () => {
  it('has its heading shown in the first paint (the content itself is revealed later)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = '<minnow-alert><span slot="heading">Saved</span>Done.</minnow-alert>';
    const el = wrapper.querySelector('minnow-alert')!;
    const hidden = await beforeFirstPaint(() => part(el, 'heading')!.hidden);
    await expect(hidden).to.equal(false);
  });
});
