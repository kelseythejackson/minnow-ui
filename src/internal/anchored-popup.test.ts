import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { expect, fixture } from '@open-wc/testing';
import { anchoredPopupStyles, hideAnchored, showAnchored } from './anchored-popup.js';

/** A minimal popup: the shared styles and a popover with a placement. No margin of its own. */
@customElement('anchored-popup-test')
class AnchoredPopupTest extends LitElement {
  static override styles = anchoredPopupStyles;
  @property() placement = 'block-start';
  /** Opt-ins for list popups (select.spec.md decision P). */
  @property({ type: Boolean }) list = false;
  get popup(): HTMLElement {
    return this.shadowRoot!.querySelector('[popover]')!;
  }
  override render() {
    return this.list
      ? html`<div
          popover="manual"
          data-placement=${this.placement}
          data-align="start"
          data-match-anchor-width
          data-scroll
          style="--_minnow-popup-max-block-size: 100px; box-sizing: border-box"
        >
          ${Array.from({ length: 30 }, (_, i) => html`<div>Item ${i}</div>`)}
        </div>`
      : html`<div popover="manual" data-placement=${this.placement}>Popup</div>`;
  }
}

/** A host whose button is in its own shadow root, to anchor across trees. */
class AnchoredPopupShadowTrigger extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = '<button>Inner</button>';
  }
}
customElements.define('anchored-popup-shadow-trigger', AnchoredPopupShadowTrigger);

declare global {
  interface HTMLElementTagNameMap {
    'anchored-popup-test': AnchoredPopupTest;
  }
}

const frames = () =>
  new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(undefined))));

/** A trigger fixed in the middle of the viewport and a popup, shown anchored to it. */
async function anchored(placement = 'block-start', dir = 'ltr', style = '') {
  const wrapper = await fixture<HTMLDivElement>(html`
    <div
      dir=${dir}
      style="position: fixed; inset-block-start: 250px; inset-inline-start: 300px; ${style}"
    >
      <button>Trigger</button>
      <anchored-popup-test placement=${placement}></anchored-popup-test>
    </div>
  `);
  const el = wrapper.querySelector('anchored-popup-test')!;
  await el.updateComplete;
  const trigger = wrapper.querySelector('button')!;
  showAnchored(el.popup, trigger);
  return { el, trigger, t: trigger.getBoundingClientRect(), p: el.popup.getBoundingClientRect() };
}

describe('anchored-popup', () => {
  it('showAnchored shows the popover in the top layer; both functions are idempotent', async () => {
    const { el, trigger } = await anchored();
    showAnchored(el.popup, trigger); // already showing: no error
    await expect(el.popup.matches(':popover-open')).to.equal(true);
    hideAnchored(el.popup);
    hideAnchored(el.popup); // already hidden: no error
    await expect(el.popup.matches(':popover-open')).to.equal(false);
  });

  it('places the popup on each logical side of the source, centered on it', async () => {
    const results: Record<string, boolean> = {};
    for (const placement of ['block-start', 'block-end', 'inline-start', 'inline-end']) {
      const { el, t, p } = await anchored(placement);
      const centeredX = Math.abs(t.left + t.width / 2 - (p.left + p.width / 2)) < 1;
      const centeredY = Math.abs(t.top + t.height / 2 - (p.top + p.height / 2)) < 1;
      results[placement] = {
        'block-start': Math.round(t.top - p.bottom) === 0 && centeredX,
        'block-end': Math.round(p.top - t.bottom) === 0 && centeredX,
        'inline-start': Math.round(t.left - p.right) === 0 && centeredY,
        'inline-end': Math.round(p.left - t.right) === 0 && centeredY,
      }[placement]!;
      hideAnchored(el.popup);
    }
    await expect(results).to.deep.equal({
      'block-start': true,
      'block-end': true,
      'inline-start': true,
      'inline-end': true,
    });
  });

  it('anchors to a source inside another shadow root (no anchor-name)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div style="position: fixed; inset-block-start: 250px; inset-inline-start: 300px">
        <anchored-popup-shadow-trigger></anchored-popup-shadow-trigger>
        <anchored-popup-test placement="block-end"></anchored-popup-test>
      </div>
    `);
    const el = wrapper.querySelector('anchored-popup-test')!;
    await el.updateComplete;
    const inner = wrapper
      .querySelector('anchored-popup-shadow-trigger')!
      .shadowRoot!.querySelector('button')!;
    showAnchored(el.popup, inner);
    const [t, p] = [inner, el.popup].map((e) => e.getBoundingClientRect());
    await expect(Math.round(p.top - t.bottom)).to.equal(0);
  });

  it('flips to the other side when there is no room', async () => {
    const { t, p } = await anchored('block-start', 'ltr', 'inset-block-start: 0');
    await expect(Math.round(p.top - t.bottom)).to.equal(0);
  });

  it('follows the source when its scroll container scrolls', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div style="block-size: 200px; overflow: auto; margin: 100px 200px">
        <div style="block-size: 60px"></div>
        <button>Trigger</button>
        <anchored-popup-test placement="inline-end"></anchored-popup-test>
        <div style="block-size: 1000px"></div>
      </div>
    `);
    const el = wrapper.querySelector('anchored-popup-test')!;
    await el.updateComplete;
    const trigger = wrapper.querySelector('button')!;
    showAnchored(el.popup, trigger);
    const offset = () =>
      Math.round(el.popup.getBoundingClientRect().top - trigger.getBoundingClientRect().top);
    const before = offset();
    wrapper.scrollTop = 40;
    await frames();
    await expect(offset()).to.equal(before);
  });

  // Known defect (tooltip.spec.md, Risks): Firefox and WebKit report position-visibility
  // support but keep showing the popover. Asserts the defect there, so a fix is noticed.
  it('is not shown while the source is scrolled out of view (Chromium; known defect in Firefox and WebKit)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div style="block-size: 200px; overflow: auto; margin: 100px 200px">
        <div style="block-size: 60px"></div>
        <button>Trigger</button>
        <anchored-popup-test placement="inline-end"></anchored-popup-test>
        <div style="block-size: 1000px"></div>
      </div>
    `);
    const el = wrapper.querySelector('anchored-popup-test')!;
    await el.updateComplete;
    showAnchored(el.popup, wrapper.querySelector('button')!);
    const hitsPopup = () => {
      const r = el.popup.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
    };
    await expect(hitsPopup()).to.equal(true);
    wrapper.scrollTop = 100; // source clipped by its scroll container, still in the viewport
    await frames();
    await expect(hitsPopup()).to.equal(!navigator.userAgent.includes('Chrome'));
  });

  it('RTL page: self-* keywords follow the popup direction (inline-end is on the left)', async () => {
    document.documentElement.dir = 'rtl';
    try {
      const { t, p } = await anchored('inline-end', 'rtl');
      await expect(Math.round(t.left - p.right)).to.equal(0);
    } finally {
      document.documentElement.removeAttribute('dir');
    }
  });

  describe('list opt-ins (select.spec.md decision P)', () => {
    /** A wide trigger with a list popup below it. */
    async function list(top: string, dir = 'ltr') {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div
          dir=${dir}
          style="position: fixed; inset-block-start: ${top}; inset-inline-start: 200px"
        >
          <button style="inline-size: 240px">Trigger</button>
          <anchored-popup-test placement="block-end" list></anchored-popup-test>
        </div>
      `);
      const el = wrapper.querySelector('anchored-popup-test')!;
      await el.updateComplete;
      const trigger = wrapper.querySelector('button')!;
      showAnchored(el.popup, trigger);
      return { el, t: trigger.getBoundingClientRect(), p: el.popup.getBoundingClientRect() };
    }

    it('data-align="start": aligned with the anchor start edge, not centered', async () => {
      const { t, p } = await list('100px');
      await expect([Math.round(p.top - t.bottom), Math.round(p.left - t.left)]).to.deep.equal([
        0, 0,
      ]);
    });

    it('data-match-anchor-width: at least as wide as the anchor', async () => {
      const { t, p } = await list('100px');
      expect(p.width).to.be.at.least(t.width - 0.5);
    });

    it('data-scroll: scrolls within the maximum the component sets', async () => {
      const { el, p } = await list('100px');
      await expect([
        Math.round(p.height),
        el.popup.scrollHeight > el.popup.clientHeight,
      ]).to.deep.equal([100, true]);
    });

    // Known WebKit defect (select.spec.md, Flagged risks): WebKit on macOS reports support for
    // position-try-order but ignores it, so a capped list near the bottom stays below, squeezed
    // into the space left. WebKit on Linux (CI) flips the list above, as Chromium and Firefox do,
    // and its user agent also says Macintosh, so the WebKit branch accepts either placement.
    it('data-scroll: opens on the side with room near the bottom (known defect in WebKit)', async () => {
      const { t, p } = await list(`${innerHeight - 40}px`);
      const webkit =
        !navigator.userAgent.includes('Chrome') && !navigator.userAgent.includes('Firefox');
      const above = Math.round(t.top - p.bottom) === 0 && p.top >= 0;
      const below = Math.round(p.top - t.bottom) === 0 && p.bottom <= innerHeight + 1;
      await expect(webkit ? above || below : above).to.equal(true);
    });

    it('RTL page: start alignment follows the direction (right edges match)', async () => {
      document.documentElement.dir = 'rtl';
      try {
        const { t, p } = await list('100px', 'rtl');
        await expect(Math.round(t.right - p.right)).to.equal(0);
      } finally {
        document.documentElement.removeAttribute('dir');
      }
    });

    it('a popup without the opt-ins is unchanged: centered, no size rules', async () => {
      const { el, t, p } = await anchored('block-end');
      await expect(Math.abs(t.left + t.width / 2 - (p.left + p.width / 2)) < 1).to.equal(true);
      await expect(getComputedStyle(el.popup).maxHeight).to.equal('none');
    });
  });
});
