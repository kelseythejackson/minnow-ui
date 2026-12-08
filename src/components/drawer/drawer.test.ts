import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, setViewport } from '@web/test-runner-commands';
import { MinnowDrawer, DRAWER_PLACEMENTS } from './drawer.js';
import { resetVariantWarnings } from '../../internal/variant.js';
// Registered for the tests that put a Minnow button or select inside a drawer.
import '../button/button.js';
import '../select/select.js';
import { MinnowDialog } from '../dialog/dialog.js';

// Stage 3 smoke tests (drawer.spec.md). Behavior, keyboard, styling, and axe come in Stages 4–7.

// Sizes come from tokens, so the whole file loads tokens.css (CLAUDE.md section 5, "All
// (testing)"): without it the panel's height cap is invalid and the body never scrolls.
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
  // The slide would move the panel while tests read its box; the motion tests turn this off.
  const still = document.createElement('style');
  still.id = 'drawer-still';
  still.textContent = ':root { --minnow-drawer-motion-duration: 0s; }';
  document.head.append(still);
});

describe('minnow-drawer (scaffold)', () => {
  it('registers, renders a native dialog, and starts closed at the end edge', async () => {
    const el = await fixture<MinnowDrawer>(
      html`<minnow-drawer
        ><h2 slot="heading">Filters</h2>
        <p>Body</p></minnow-drawer
      >`,
    );
    await expect(customElements.get('minnow-drawer')).to.equal(MinnowDrawer);
    expect(el).to.be.instanceOf(MinnowDrawer);
    await expect(el.shadowRoot!.querySelector('dialog')?.getAttribute('part')).to.equal('dialog');
    await expect(el.open).to.equal(false);
    await expect(el.placement).to.equal('end');
    await expect(el.lightDismiss).to.equal(false);
    // The default isn't written onto the host (useDefault; CLAUDE.md section 5, reflected properties).
    await expect(el.hasAttribute('placement')).to.equal(false);
  });

  it('reads each placement, keeps the author attribute, and reads unknown values as end', async () => {
    for (const placement of DRAWER_PLACEMENTS) {
      const el = await fixture<MinnowDrawer>(
        html`<minnow-drawer placement=${placement} label="Panel"></minnow-drawer>`,
      );
      await expect(el.placement).to.equal(placement);
      await expect(el.getAttribute('placement')).to.equal(placement);
    }
    resetVariantWarnings();
    const warn = console.warn;
    const warnings: string[] = [];
    console.warn = (msg: string) => warnings.push(msg);
    try {
      const el = await fixture<MinnowDrawer>(
        html`<minnow-drawer placement="left" label="Panel"></minnow-drawer>`,
      );
      await expect(el.placement).to.equal('end');
    } finally {
      console.warn = warn;
    }
    await expect(warnings.length).to.equal(1);
    expect(warnings[0]).to.contain('placement');
  });
});

const nativeDialog = (el: Element) => el.shadowRoot!.querySelector('dialog')!;

/** Lit renders, then the top layer changes: a frame later. */
async function settle(el: MinnowDrawer): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => requestAnimationFrame(r));
}

const FILTERS = `
  <h2 slot="heading">Filters</h2>
  <label><input type="checkbox"> In stock</label>
  <button slot="footer" id="apply">Apply</button>`;

async function openDrawer(attrs = '', content = FILTERS, dir = 'ltr') {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.dir = dir;
  wrapper.innerHTML = `<button id="opener">Filters</button><button id="outside">Outside</button>
    <minnow-drawer ${attrs}>${content}</minnow-drawer>`;
  const el = wrapper.querySelector('minnow-drawer')!;
  await el.updateComplete;
  wrapper.querySelector<HTMLButtonElement>('#opener')!.focus();
  el.show();
  await settle(el);
  return { wrapper, el };
}

async function close(el: MinnowDrawer): Promise<void> {
  el.hide();
  await settle(el);
}

describe('minnow-drawer semantics (Stage 4)', () => {
  it('warns once per page when a drawer has no name, separately from minnow-dialog', async () => {
    // Module state: this must be the file's first nameless drawer.
    const warn = console.warn;
    const messages: string[] = [];
    console.warn = (msg: string) => messages.push(msg);
    try {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML =
        '<minnow-drawer><p>One</p></minnow-drawer><minnow-drawer><p>Two</p></minnow-drawer>';
      await new Promise((r) => setTimeout(r, 20));
    } finally {
      console.warn = warn;
    }
    await expect(messages.length).to.equal(1);
    await expect(messages[0].startsWith('minnow-drawer:')).to.equal(true);
  });

  it('is a native dialog with the implicit dialog role, shown modally', async () => {
    const { el } = await openDrawer();
    const dialog = nativeDialog(el);
    await expect(dialog.hasAttribute('role')).to.equal(false);
    await expect(dialog.hasAttribute('aria-describedby')).to.equal(false);
    await expect(dialog.matches(':modal')).to.equal(true);
    await close(el);
    await expect(dialog.open).to.equal(false);
  });

  it('is named by its slotted heading, in the same tree', async () => {
    const { el } = await openDrawer();
    const dialog = nativeDialog(el);
    await expect(dialog.getAttribute('aria-labelledby')).to.equal('heading');
    const heading = el.shadowRoot!.getElementById('heading')!;
    await expect(heading.getAttribute('part')).to.equal('heading');
    const slotted = heading
      .querySelector('slot')!
      .assignedElements()
      .map((e) => e.textContent.trim());
    await expect(slotted.join()).to.equal('Filters');
    await close(el);
  });

  it('uses label when there is no visible heading', async () => {
    const { el } = await openDrawer('label="Site navigation"', '<a href="#">Home</a>');
    await expect(nativeDialog(el).getAttribute('aria-label')).to.equal('Site navigation');
    await expect(nativeDialog(el).hasAttribute('aria-labelledby')).to.equal(false);
    await close(el);
  });

  it('names the close button from the locale term, or close-label', async () => {
    const button = (el: MinnowDrawer) =>
      el.shadowRoot!.querySelector<HTMLButtonElement>('[part="close-button"]')!;
    const name = (b: HTMLButtonElement) =>
      b.getAttribute('aria-label') ?? b.textContent.replace(/\s+/g, ' ').trim();
    let { el } = await openDrawer();
    await expect(name(button(el))).to.equal('Close');
    await close(el);
    ({ el } = await openDrawer('close-label="Close filters"'));
    await expect(name(button(el))).to.equal('Close filters');
    await close(el);
    ({ el } = await openDrawer('no-close-button'));
    await expect(el.shadowRoot!.querySelector('[part="close-button"]') === null).to.equal(true);
    await close(el);
  });

  it('keeps the page behind inert', async () => {
    const { wrapper, el } = await openDrawer();
    wrapper.querySelector<HTMLButtonElement>('#outside')!.focus();
    await expect(document.activeElement?.id === 'outside').to.equal(false);
    await close(el);
  });

  it('placement adds no ARIA: the dialog is the same at every edge', async () => {
    const snapshot = (el: MinnowDrawer) => {
      const d = nativeDialog(el);
      return d
        .getAttributeNames()
        .filter((n) => n === 'role' || n.startsWith('aria-'))
        .map((n) => `${n}=${d.getAttribute(n)}`)
        .join();
    };
    const seen = new Set<string>();
    for (const placement of DRAWER_PLACEMENTS) {
      const { el } = await openDrawer(`placement="${placement}"`);
      seen.add(snapshot(el));
      await close(el);
    }
    await expect([...seen].join('|')).to.equal('aria-labelledby=heading');
  });

  it('puts nothing on the host (CLAUDE.md 3.3), open or closed', async () => {
    const { el } = await openDrawer('light-dismiss');
    const aria = () =>
      el
        .getAttributeNames()
        .filter((n) => n === 'role' || n.startsWith('aria-'))
        .join();
    await expect(aria()).to.equal('');
    await close(el);
    await expect(aria()).to.equal('');
  });
});

describe('minnow-drawer axe (Stage 4)', () => {
  it('passes at every placement, with label, without a close button, and with light-dismiss', async function () {
    this.timeout(10000);
    const variants = [
      ...DRAWER_PLACEMENTS.map((p) => `placement="${p}"`),
      'label="Filters"',
      'no-close-button',
      'light-dismiss',
    ];
    for (const attrs of variants) {
      const { wrapper, el } = await openDrawer(attrs);
      await expect(wrapper).to.be.accessible();
      await close(el);
    }
  });

  it('passes right to left, and closed', async () => {
    const { wrapper, el } = await openDrawer('placement="start"', FILTERS, 'rtl');
    await expect(wrapper).to.be.accessible();
    await close(el);
    await expect(wrapper).to.be.accessible();
  });
});

/** A short label for the deep focused element: its id, part name, or tag. */
function focused(): string {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  if (!a || a === document.body) return 'body';
  return a.id || a.getAttribute('part') || a.localName;
}

function recordCloses(el: MinnowDrawer): string[] {
  const log: string[] = [];
  for (const t of ['minnow-before-close', 'minnow-close']) {
    el.addEventListener(t, (e) => {
      const d = (e as CustomEvent<{ returnValue: string }>).detail;
      log.push(`${t.replace('minnow-', '')}:${d.returnValue}`);
    });
  }
  return log;
}

/** A viewport corner outside the panel: the backdrop, whatever edge the drawer is on. */
function backdropPoint(el: MinnowDrawer): [number, number] {
  const r = nativeDialog(el).getBoundingClientRect();
  const corners: [number, number][] = [
    [2, 2],
    [innerWidth - 3, 2],
    [2, innerHeight - 3],
    [innerWidth - 3, innerHeight - 3],
  ];
  const outside = corners.find(([x, y]) => x < r.left || x > r.right || y < r.top || y > r.bottom);
  if (!outside) throw new Error('the panel covers every corner');
  return outside;
}

const isWebKit = () =>
  navigator.userAgent.includes('AppleWebKit') && !navigator.userAgent.includes('Chrome');

describe('minnow-drawer initial focus (Dialog decision F, inherited)', () => {
  const cases: [string, string, string][] = [
    [
      'the first control in the body, ahead of the footer',
      '<h2 slot="heading">Filters</h2><p><input id="first" aria-label="Search" /></p><button slot="footer" id="apply">Apply</button>',
      'first',
    ],
    [
      'autofocus wins',
      '<h2 slot="heading">Filters</h2><p><input id="first" aria-label="Search" /></p><button slot="footer" id="apply" autofocus>Apply</button>',
      'apply',
    ],
    [
      'with nothing in the body, the first footer control',
      '<h2 slot="heading">Filters</h2><p>No filters yet.</p><button slot="footer" id="apply">Apply</button>',
      'apply',
    ],
    [
      'with no control at all, the close button',
      '<h2 slot="heading">About</h2><p>Nothing to choose.</p>',
      'close-button',
    ],
  ];
  for (const [title, content, expected] of cases) {
    it(title, async () => {
      for (const placement of DRAWER_PLACEMENTS) {
        const { el } = await openDrawer(`placement="${placement}"`, content);
        await expect(`${placement}:${focused()}`).to.equal(`${placement}:${expected}`);
        await close(el);
      }
    });
  }
});

describe('minnow-drawer keyboard (Stage 5)', () => {
  it('Tab and Shift+Tab never reach the page behind, at every placement', async () => {
    for (const placement of DRAWER_PLACEMENTS) {
      const { el } = await openDrawer(
        `placement="${placement}"`,
        '<h2 slot="heading">Filters</h2><p><input id="first" aria-label="Search" /></p><div slot="footer"><button id="last">Apply</button></div>',
      );
      const seen: string[] = [];
      for (let i = 0; i < 6; i++) {
        await sendKeys({ press: 'Tab' });
        seen.push(focused());
      }
      for (let i = 0; i < 6; i++) {
        await sendKeys({ press: 'Shift+Tab' });
        seen.push(focused());
      }
      await expect(`${placement}:${seen.some((f) => f === 'opener' || f === 'outside')}`).to.equal(
        `${placement}:false`,
      );
      await expect(seen.includes('first')).to.equal(true);
      await close(el);
    }
  });

  it('Escape closes as a user action, and focus returns to the opener, at every placement', async () => {
    for (const placement of DRAWER_PLACEMENTS) {
      const { el } = await openDrawer(`placement="${placement}"`);
      const log = recordCloses(el);
      await sendKeys({ press: 'Escape' });
      await settle(el);
      await expect(`${placement}:${el.open}:${log.join()}:${focused()}`).to.equal(
        `${placement}:false:before-close:,close::opener`,
      );
    }
  });

  it('after a click inside, cancelling minnow-before-close keeps it open on Escape', async () => {
    const { el } = await openDrawer();
    const body = el.shadowRoot!.querySelector('[part="body"]')!.getBoundingClientRect();
    await sendMouse({ type: 'click', position: [Math.round(body.x + 4), Math.round(body.y + 4)] });
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener('minnow-before-close', stop);
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(el.open && nativeDialog(el).open).to.equal(true);
    el.removeEventListener('minnow-before-close', stop);
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(el.open).to.equal(false);
  });

  it('a Select inside consumes the first Escape; the second closes the drawer', async () => {
    const { el } = await openDrawer(
      '',
      `<h2 slot="heading">Filters</h2>
      <minnow-select id="sel" label="Size">
        <minnow-option value="s">Small</minnow-option>
        <minnow-option value="m">Medium</minnow-option>
      </minnow-select>`,
    );
    const select = el.querySelector<HTMLElement & { open: boolean }>('#sel')!;
    await (select as unknown as { updateComplete: Promise<boolean> }).updateComplete;
    await expect(focused()).to.not.equal('body');
    await sendKeys({ press: 'Alt+ArrowDown' });
    await settle(el);
    await expect(select.open).to.equal(true);
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect([select.open, el.open].join()).to.equal('false,true');
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(el.open).to.equal(false);
  });
});

describe('minnow-drawer focus rules (Stage 5)', () => {
  it('the close button closes it, and focus returns to the opener', async () => {
    const { el } = await openDrawer();
    const log = recordCloses(el);
    el.shadowRoot!.querySelector<HTMLButtonElement>('[part="close-button"]')!.click();
    await settle(el);
    await expect(`${el.open}:${log.join()}:${focused()}`).to.equal(
      'false:before-close:,close::opener',
    );
  });

  it('a backdrop click closes it only with light-dismiss, at every placement', async () => {
    for (const placement of DRAWER_PLACEMENTS) {
      for (const lightDismiss of [false, true]) {
        const { el } = await openDrawer(
          `placement="${placement}" ${lightDismiss ? 'light-dismiss' : ''}`,
        );
        await expect(nativeDialog(el).getAttribute('closedby')).to.equal(
          lightDismiss ? 'any' : 'closerequest',
        );
        await sendMouse({ type: 'click', position: backdropPoint(el) });
        await settle(el);
        await expect(`${placement}:${lightDismiss}:${el.open}`).to.equal(
          `${placement}:${lightDismiss}:${!lightDismiss}`,
        );
        if (el.open) await close(el);
        else await expect(focused()).to.equal('opener');
      }
    }
  });

  it('a slotted <form method="dialog"> closes it with the submitter value', async () => {
    const { el } = await openDrawer(
      'no-close-button',
      `<h2 slot="heading">Filters</h2><form method="dialog" id="f"><label><input type="checkbox" /> In stock</label></form>
       <button slot="footer" form="f" value="cancel">Cancel</button>
       <button slot="footer" form="f" value="apply" id="apply">Apply</button>`,
    );
    el.querySelector<HTMLButtonElement>('#apply')!.click();
    await settle(el);
    await expect([String(el.open), el.returnValue, focused()].join()).to.equal(
      'false,apply,opener',
    );
  });

  it('returns focus to a Minnow button invoker, inside its shadow root', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-button id="mb">Menu</minnow-button>
      <minnow-drawer label="Menu" placement="start"><p><a href="#">Home</a></p></minnow-drawer>`;
    const el = wrapper.querySelector('minnow-drawer')!;
    const invoker = wrapper.querySelector<HTMLElement>('#mb')!;
    await el.updateComplete;
    invoker.focus();
    el.show();
    await settle(el);
    el.requestClose();
    await settle(el);
    await expect(document.activeElement === invoker).to.equal(true);
  });

  it('closes without events when removed, and opens modally again when added back', async () => {
    const { wrapper, el } = await openDrawer();
    const log = recordCloses(el);
    el.remove();
    await expect(nativeDialog(el).open).to.equal(false);
    await new Promise((r) => setTimeout(r, 20));
    wrapper.append(el);
    await settle(el);
    await expect(el.open && nativeDialog(el).matches(':modal')).to.equal(true);
    await expect(log.join()).to.equal('');
    await close(el);
  });

  it('changing placement while open keeps it open, modal, and focus where it was', async () => {
    const { el } = await openDrawer();
    const before = focused();
    el.placement = 'start';
    await settle(el);
    await expect(
      [String(el.open), String(nativeDialog(el).matches(':modal')), focused() === before].join(),
    ).to.equal('true,true,true');
    await close(el);
  });

  it('a body taller than the panel is a Tab stop, but not the initial focus', async () => {
    const tall = `<h2 slot="heading">Terms</h2>${'<p>Line of terms text.</p>'.repeat(80)}
      <button slot="footer" id="ok">OK</button>`;
    const { el } = await openDrawer('', tall);
    await settle(el); // the body's ResizeObserver reports a frame later
    const body = el.shadowRoot!.querySelector('[part="body"]')!;
    await expect(body.getAttribute('tabindex')).to.equal('0');
    await expect(focused()).to.equal('ok');
    await sendKeys({ press: 'Shift+Tab' });
    await expect(focused()).to.equal('body');
    if (!isWebKit()) {
      await sendKeys({ press: 'Shift+Tab' });
      await expect(focused()).to.equal('close-button');
    }
    await close(el);
  });
});

// Plain buttons as filler content, styled from tokens: WebKit on Linux draws a native button in
// a dark color scheme at 1.81:1 (CLAUDE.md section 5, "All (testing, Linux)").
const FILLER_BUTTONS = `button {
  color: var(--minnow-color-text, CanvasText);
  background: var(--minnow-color-surface, Canvas);
  border: 1px solid currentColor;
}`;

describe('minnow-drawer styling (Stage 6)', () => {
  afterEach(async () => {
    for (const d of document.querySelectorAll('minnow-drawer')) d.hide();
    document.documentElement.style.removeProperty('font-size');
    await setViewport({ width: 800, height: 600 });
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  const panel = (el: MinnowDrawer) => nativeDialog(el);
  const box = (el: MinnowDrawer) => getComputedStyle(panel(el));
  const rect = (el: MinnowDrawer) => {
    const r = panel(el).getBoundingClientRect();
    return {
      l: Math.round(r.left),
      t: Math.round(r.top),
      r: Math.round(r.right),
      b: Math.round(r.bottom),
      w: Math.round(r.width),
      h: Math.round(r.height),
    };
  };
  /** Physical sides as [top, right, bottom, left]. */
  const borders = (el: MinnowDrawer) =>
    ['Top', 'Right', 'Bottom', 'Left']
      .map((s) => box(el).getPropertyValue(`border-${s.toLowerCase()}-width`))
      .join(' ');
  const radii = (el: MinnowDrawer) =>
    [
      box(el).borderTopLeftRadius,
      box(el).borderTopRightRadius,
      box(el).borderBottomRightRadius,
      box(el).borderBottomLeftRadius,
    ].join(' ');
  const W = () => document.documentElement.clientWidth;
  const H = () => innerHeight;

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

  /** The value a token resolves to, through a probe element. */
  function resolve(token: string, property = 'color', scope: Element = document.body): string {
    const probe = document.createElement('div');
    probe.style.setProperty(property, `var(${token})`);
    scope.append(probe);
    const value = getComputedStyle(probe).getPropertyValue(property);
    probe.remove();
    return value;
  }

  const ONE_REM = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

  it('end (the default): flush with the inline end, full height, the size token wide', async () => {
    const { el } = await openDrawer();
    const r = rect(el);
    await expect([r.r, r.t, r.b, r.w].join()).to.equal([W(), 0, H(), 20 * ONE_REM()].join());
    await expect(borders(el)).to.equal('0px 0px 0px 1px');
    await expect(radii(el)).to.equal('12px 0px 0px 12px');
  });

  it('start: flush with the inline start, the line and rounded corners on its inner side', async () => {
    const { el } = await openDrawer('placement="start"');
    const r = rect(el);
    await expect([r.l, r.t, r.b, r.w].join()).to.equal([0, 0, H(), 20 * ONE_REM()].join());
    await expect(borders(el)).to.equal('0px 1px 0px 0px');
    await expect(radii(el)).to.equal('0px 12px 12px 0px');
  });

  it('top and bottom: full width, sized to their content (amendment V2)', async () => {
    const short = '<h2 slot="heading">Share</h2><p>Copy the link.</p>';
    for (const placement of ['top', 'bottom'] as const) {
      const { el } = await openDrawer(`placement="${placement}"`, short);
      const r = rect(el);
      await expect(`${placement}:${r.l},${r.w}`).to.equal(`${placement}:0,${W()}`);
      await expect(`${placement}:${placement === 'top' ? r.t : r.b}`).to.equal(
        `${placement}:${placement === 'top' ? 0 : H()}`,
      );
      await expect(r.h < 20 * ONE_REM()).to.equal(true);
      await expect(borders(el)).to.equal(
        placement === 'top' ? '0px 0px 1px 0px' : '1px 0px 0px 0px',
      );
      await expect(radii(el)).to.equal(
        placement === 'top' ? '0px 0px 12px 12px' : '12px 12px 0px 0px',
      );
      await close(el);
    }
  });

  it('a tall top or bottom drawer stops at the size token and its body scrolls', async () => {
    const tall = `<h2 slot="heading">Terms</h2>${'<p>Line of terms text.</p>'.repeat(40)}`;
    const { el } = await openDrawer('placement="bottom"', tall);
    await settle(el);
    await expect(rect(el).h).to.equal(20 * ONE_REM());
    const body = el.shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
    await expect(body.scrollHeight > body.clientHeight).to.equal(true);
  });

  it('right to left: end is on the left and start on the right, mirrored', async () => {
    let { el } = await openDrawer('', FILTERS, 'rtl');
    await expect([rect(el).l, borders(el), radii(el)].join()).to.equal(
      [0, '0px 1px 0px 0px', '0px 12px 12px 0px'].join(),
    );
    await close(el);
    ({ el } = await openDrawer('placement="start"', FILTERS, 'rtl'));
    await expect([rect(el).r, borders(el), radii(el)].join()).to.equal(
      [W(), '0px 0px 0px 1px', '12px 0px 0px 12px'].join(),
    );
    const closeButton = el
      .shadowRoot!.querySelector('[part="close-button"]')!
      .getBoundingClientRect();
    const heading = el.shadowRoot!.querySelector('[part="heading"]')!.getBoundingClientRect();
    await expect(closeButton.left < heading.left).to.equal(true);
  });

  it('an unknown placement attribute draws at the end, as the property reads', async () => {
    resetVariantWarnings();
    const warn = console.warn;
    console.warn = () => undefined;
    try {
      const { el } = await openDrawer('placement="left"');
      await expect([rect(el).r, borders(el)].join()).to.equal([W(), '0px 0px 0px 1px'].join());
    } finally {
      console.warn = warn;
    }
  });

  it('never leaves less than --minnow-space-8 of the page beside it (decision E)', async () => {
    await setViewport({ width: 320, height: 600 });
    const { el } = await openDrawer();
    const r = rect(el);
    await expect([r.l, r.w].join()).to.equal([2 * ONE_REM(), W() - 2 * ONE_REM()].join());
  });

  it('at 200% text size the panel doubles, then the same cap applies', async () => {
    document.documentElement.style.fontSize = '200%';
    const { el } = await openDrawer();
    const rem = ONE_REM(); // 200% of the browser's default
    await expect(rect(el).w).to.equal(Math.min(20 * rem, W() - 2 * rem));
    await expect(rect(el).w > 20 * (rem / 2)).to.equal(true); // larger than at 100%
  });

  it('draws from drawer tokens; component tokens win, and Dialog tokens do not reach it', async () => {
    let { el } = await openDrawer();
    await expect([box(el).backgroundColor, box(el).color, box(el).borderLeftColor]).to.deep.equal([
      resolve('--minnow-color-surface'),
      resolve('--minnow-color-text'),
      resolve('--minnow-color-border'),
    ]);
    await close(el);
    ({ el } = await openDrawer(
      'style="--minnow-drawer-bg: rgb(250, 240, 230); --minnow-drawer-size: 10rem; --minnow-drawer-radius: 0px; --minnow-drawer-border-color: rgb(1, 2, 3); --minnow-drawer-padding: 8px; --minnow-dialog-bg: rgb(9, 9, 9); --minnow-dialog-padding: 40px"',
    ));
    const header = getComputedStyle(el.shadowRoot!.querySelector('[part="header"]')!);
    await expect(
      [
        box(el).backgroundColor,
        rect(el).w,
        box(el).borderTopLeftRadius,
        box(el).borderLeftColor,
        header.paddingInlineStart,
      ].join(),
    ).to.equal(['rgb(250, 240, 230)', 10 * ONE_REM(), '0px', 'rgb(1, 2, 3)', '8px'].join());
  });

  it('dims the page with the backdrop token, which a component token overrides', async () => {
    let { el } = await openDrawer();
    const backdrop = () => getComputedStyle(panel(el), '::backdrop').backgroundColor;
    await expect(backdrop()).to.equal(resolve('--minnow-color-backdrop', 'background-color'));
    await close(el);
    ({ el } = await openDrawer('style="--minnow-drawer-backdrop: rgb(0, 0, 128)"'));
    await expect(backdrop()).to.equal('rgb(0, 0, 128)');
  });

  it('text and the inner edge meet contrast in light and dark (visual spec 6.1)', async () => {
    for (const theme of ['light', 'dark']) {
      const { el } = await openDrawer(`data-minnow-theme="${theme}"`);
      const c = contrast(box(el).color, box(el).backgroundColor);
      await expect(`${theme}:${c >= 4.5}`).to.equal(`${theme}:true`);
      await close(el);
    }
  });

  it('gives the close button a 24px target and a focus-visible ring of 3:1 or more', async () => {
    const { el } = await openDrawer('', '<h2 slot="heading">About</h2><p>Text.</p>');
    const button = el.shadowRoot!.querySelector<HTMLElement>('[part="close-button"]')!;
    const r = button.getBoundingClientRect();
    await expect(r.width >= 24 && r.height >= 24).to.equal(true);
    const cs = getComputedStyle(button);
    await expect(cs.outlineStyle).to.equal('solid');
    await expect(contrast(cs.outlineColor, box(el).backgroundColor) >= 3).to.equal(true);
  });

  it('forced colors: a CanvasText inner edge and no shadow', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const { el } = await openDrawer();
    const probe = document.createElement('div');
    probe.style.color = 'CanvasText';
    document.body.append(probe);
    const canvasText = getComputedStyle(probe).color;
    probe.remove();
    await expect([box(el).boxShadow, box(el).borderLeftColor, borders(el)].join()).to.equal(
      ['none', canvasText, '0px 0px 0px 1px'].join(),
    );
  });

  it('axe: dark theme, right to left, with a footer form, and with tall scrolling content', async function () {
    this.timeout(10000);
    const style = document.createElement('style');
    style.textContent = FILLER_BUTTONS;
    document.head.append(style);
    try {
      const tall = `<h2 slot="heading">Terms</h2>${'<p>Line of terms text.</p>'.repeat(40)}`;
      for (const [attrs, content, dir] of [
        ['data-minnow-theme="dark"', FILTERS, 'ltr'],
        ['data-minnow-theme="dark" placement="bottom"', FILTERS, 'rtl'],
        [
          'placement="top"',
          `<h2 slot="heading">Rename</h2><form method="dialog" id="f"><label>Name <input /></label></form><button slot="footer" form="f">Save</button>`,
          'ltr',
        ],
        ['', tall, 'ltr'],
      ]) {
        const { wrapper, el } = await openDrawer(attrs, content, dir);
        await settle(el);
        await expect(wrapper).to.be.accessible();
        await close(el);
      }
    } finally {
      style.remove();
    }
  });
});

describe('minnow-drawer motion (Stage 6, decision D)', () => {
  const still = () => document.getElementById('drawer-still') as HTMLStyleElement;
  beforeEach(() => {
    still().disabled = true;
  });
  afterEach(async () => {
    still().disabled = false;
    for (const d of document.querySelectorAll('minnow-drawer')) d.hide();
    await emulateMedia({ reducedMotion: 'no-preference' }).catch(() => undefined);
  });

  const transitions = (target: Element, pseudo?: string) =>
    target
      .getAnimations({ subtree: true })
      .filter(
        (a): a is CSSTransition =>
          a instanceof CSSTransition &&
          (pseudo === undefined || (a.effect as KeyframeEffect | null)?.pseudoElement === pseudo),
      )
      .map((a) => a.transitionProperty);

  it('opening slides the panel in from beyond its edge over the medium duration', async () => {
    for (const placement of DRAWER_PLACEMENTS) {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<minnow-drawer label="Panel" placement="${placement}"><p>Body</p></minnow-drawer>`;
      const el = wrapper.querySelector('minnow-drawer')!;
      await el.updateComplete;
      el.show();
      await el.updateComplete;
      const dialog = nativeDialog(el);
      const props = transitions(dialog);
      await expect(`${placement}:${props.includes('translate')}`).to.equal(`${placement}:true`);
      await expect(getComputedStyle(dialog).transitionDuration.split(',')[0]).to.equal('0.2s');
      dialog.getAnimations().forEach((a) => a.finish());
      await expect(
        getComputedStyle(dialog).translate === 'none' ||
          getComputedStyle(dialog).translate === '0px',
      ).to.equal(true);
      el.hide();
      await settle(el);
    }
  });

  it('under reduced motion it appears at once (the duration token is 0s)', async () => {
    await emulateMedia({ reducedMotion: 'reduce' });
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = '<minnow-drawer label="Panel"><p>Body</p></minnow-drawer>';
    const el = wrapper.querySelector('minnow-drawer')!;
    await el.updateComplete;
    el.show();
    await el.updateComplete;
    const dialog = nativeDialog(el);
    await expect(getComputedStyle(dialog).transitionDuration.split(',')[0]).to.equal('0s');
    await expect(transitions(dialog).includes('translate')).to.equal(false);
    el.hide();
    await settle(el);
  });

  it('closing slides out only where overlay can be transitioned (Chromium), at once elsewhere', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = '<minnow-drawer label="Panel"><p>Body</p></minnow-drawer>';
    const el = wrapper.querySelector('minnow-drawer')!;
    await el.updateComplete;
    el.show();
    await settle(el);
    nativeDialog(el)
      .getAnimations()
      .forEach((a) => a.finish());
    el.hide();
    await el.updateComplete;
    const slidesOut = transitions(nativeDialog(el)).includes('translate');
    // Asserted both ways, so an engine that gains closing motion is noticed (CLAUDE.md section 5).
    await expect(`overlay=${CSS.supports('overlay', 'auto')} slidesOut=${slidesOut}`).to.equal(
      `overlay=${CSS.supports('overlay', 'auto')} slidesOut=${CSS.supports('overlay', 'auto')}`,
    );
    // Either way it is closed at once: the page is interactive and focus is back.
    await expect(nativeDialog(el).open).to.equal(false);
  });
});

describe('minnow-drawer properties, events, and edge cases (Stage 7)', () => {
  const part = (el: MinnowDrawer, name: string) =>
    el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

  it('reads and reflects its attributes', async () => {
    const el = await fixture<MinnowDrawer>(
      html`<minnow-drawer
        label="Menu"
        close-label="Close menu"
        no-close-button
        light-dismiss
        placement="top"
      ></minnow-drawer>`,
    );
    await expect(
      [el.label, el.closeLabel, el.noCloseButton, el.lightDismiss, el.placement].join(),
    ).to.equal('Menu,Close menu,true,true,top');
    el.noCloseButton = false;
    el.lightDismiss = false;
    el.placement = 'bottom';
    el.label = 'Other';
    el.closeLabel = 'Dismiss';
    await el.updateComplete;
    await expect(
      [
        el.hasAttribute('no-close-button'),
        el.hasAttribute('light-dismiss'),
        el.getAttribute('placement'),
        // label and close-label don't reflect (as Dialog)
        el.getAttribute('label'),
        el.getAttribute('close-label'),
      ].join(),
    ).to.equal('false,false,bottom,Menu,Close menu');
    el.open = true;
    await settle(el);
    await expect([el.hasAttribute('open'), nativeDialog(el).matches(':modal')].join()).to.equal(
      'true,true',
    );
    el.removeAttribute('placement');
    await el.updateComplete;
    await expect(el.placement).to.equal('end');
    el.open = false;
    await settle(el);
    await expect(el.hasAttribute('open')).to.equal(false);
  });

  it('opens modally when open is set in markup', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML =
      '<minnow-drawer open label="Menu"><p><a href="#">Home</a></p></minnow-drawer>';
    const el = wrapper.querySelector('minnow-drawer')!;
    await settle(el);
    await expect(nativeDialog(el).matches(':modal')).to.equal(true);
    await close(el);
  });

  it('show(), hide(), toggle(), and toggle(force) change it silently, returning the new state', async () => {
    const el = await fixture<MinnowDrawer>(html`<minnow-drawer label="T"></minnow-drawer>`);
    const log = recordCloses(el);
    const opens: string[] = [];
    for (const type of ['minnow-before-open', 'minnow-open'])
      el.addEventListener(type, () => opens.push(type));
    await expect(el.toggle()).to.equal(true);
    await settle(el);
    await expect(nativeDialog(el).matches(':modal')).to.equal(true);
    await expect(el.toggle(true)).to.equal(true);
    await expect(el.toggle(false)).to.equal(false);
    await settle(el);
    el.show();
    await settle(el);
    el.hide();
    await settle(el);
    await expect([String(nativeDialog(el).open), log.join(), opens.join()].join('|')).to.equal(
      'false||',
    );
  });

  it('requestClose() on a closed drawer does nothing', async () => {
    const el = await fixture<MinnowDrawer>(html`<minnow-drawer label="T"></minnow-drawer>`);
    const log = recordCloses(el);
    el.requestClose('x');
    await settle(el);
    await expect([log.join(), el.returnValue].join('|')).to.equal('|');
  });

  it('requestClose(value) closes as a user action; a cancelled minnow-before-close keeps it open', async () => {
    const { el } = await openDrawer();
    const log = recordCloses(el);
    el.addEventListener('minnow-before-close', (e) => e.preventDefault(), { once: true });
    el.requestClose('apply');
    await settle(el);
    await expect(el.open).to.equal(true);
    el.requestClose('apply');
    await settle(el);
    await expect([String(el.open), el.returnValue, log.join(), focused()].join('|')).to.equal(
      'false|apply|before-close:apply,before-close:apply,close:apply|opener',
    );
  });

  it('fires no open events, even when opened from a user click on the page', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML =
      '<button id="b">Menu</button><minnow-drawer label="Menu"><p>Body</p></minnow-drawer>';
    const el = wrapper.querySelector('minnow-drawer')!;
    await el.updateComplete;
    const opens: string[] = [];
    for (const type of ['minnow-before-open', 'minnow-open'])
      el.addEventListener(type, () => opens.push(type));
    const button = wrapper.querySelector('button')!;
    button.addEventListener('click', () => el.show());
    button.click();
    await settle(el);
    await expect([String(el.open), opens.join()].join('|')).to.equal('true|');
    await close(el);
  });

  it('close events bubble and are composed; only the before-event is cancelable', async () => {
    const { wrapper, el } = await openDrawer();
    const events: Event[] = [];
    for (const type of ['minnow-before-close', 'minnow-close'])
      wrapper.addEventListener(type, (e) => events.push(e));
    el.requestClose('ok');
    await settle(el);
    await expect(
      events
        .map((e) => `${e.type}:${String(e.bubbles && e.composed)}:${String(e.cancelable)}`)
        .join(),
    ).to.equal('minnow-before-close:true:true,minnow-close:true:false');
  });

  it('light-dismiss set while open takes effect; a click inside never closes', async () => {
    const { el } = await openDrawer();
    el.lightDismiss = true;
    await el.updateComplete;
    await expect(nativeDialog(el).getAttribute('closedby')).to.equal('any');
    const body = part(el, 'body').getBoundingClientRect();
    await sendMouse({ type: 'click', position: [Math.round(body.x + 6), Math.round(body.y + 6)] });
    await settle(el);
    await expect(el.open).to.equal(true);
    await sendMouse({ type: 'click', position: backdropPoint(el) });
    await settle(el);
    await expect(el.open).to.equal(false);
  });

  it('hides an empty footer, and the header when there is neither heading nor close button', async () => {
    let { el } = await openDrawer('label="Menu"', '<p><a href="#">Home</a></p>');
    await expect([part(el, 'footer').hidden, part(el, 'header').hidden].join()).to.equal(
      'true,false',
    );
    await close(el);
    ({ el } = await openDrawer('label="Menu" no-close-button', '<p><a href="#">Home</a></p>'));
    await expect(part(el, 'header').hidden).to.equal(true);
    await close(el);
  });

  it('a heading or footer added while open names the drawer and shows', async () => {
    const { el } = await openDrawer('', '<p><a href="#">Home</a></p>');
    await expect(nativeDialog(el).hasAttribute('aria-labelledby')).to.equal(false);
    el.insertAdjacentHTML('afterbegin', '<h2 slot="heading">Late title</h2>');
    el.insertAdjacentHTML('beforeend', '<button slot="footer">OK</button>');
    await settle(el);
    await expect(
      [nativeDialog(el).getAttribute('aria-labelledby'), String(part(el, 'footer').hidden)].join(),
    ).to.equal('heading,false');
    await close(el);
  });

  it('changing placement while open moves the panel at once, with no slide between edges', async () => {
    const still = document.getElementById('drawer-still') as HTMLStyleElement;
    const { el } = await openDrawer();
    nativeDialog(el)
      .getAnimations()
      .forEach((a) => a.finish());
    still.disabled = true;
    try {
      el.placement = 'start';
      await settle(el);
      const r = nativeDialog(el).getBoundingClientRect();
      // A translate change would start a transition; the edge swap must not slide.
      await expect(Math.round(r.left)).to.equal(0);
    } finally {
      still.disabled = false;
      await close(el);
    }
  });

  it('with the invoker removed, focus goes to the body (documented, as Dialog)', async () => {
    const { wrapper, el } = await openDrawer();
    wrapper.querySelector('#opener')!.remove();
    el.requestClose();
    await settle(el);
    await expect(focused()).to.equal('body');
  });

  it('over a dialog: Escape closes only the drawer, and focus returns inside the dialog', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<button id="opener">Open</button>
      <minnow-dialog label="Settings"><p><button id="open-drawer">Help</button></p></minnow-dialog>
      <minnow-drawer label="Help"><p><input id="in-drawer" aria-label="Search help" /></p></minnow-drawer>`;
    const dialog = wrapper.querySelector<MinnowDialog>('minnow-dialog')!;
    const el = wrapper.querySelector('minnow-drawer')!;
    await Promise.all([dialog.updateComplete, el.updateComplete]);
    wrapper.querySelector<HTMLButtonElement>('#opener')!.focus();
    dialog.show();
    await settle(el);
    wrapper.querySelector<HTMLButtonElement>('#open-drawer')!.focus();
    el.show();
    await settle(el);
    await expect(focused()).to.equal('in-drawer');
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect([String(el.open), String(dialog.open), focused()].join()).to.equal(
      'false,true,open-drawer',
    );
    dialog.hide();
    await settle(el);
  });
});
