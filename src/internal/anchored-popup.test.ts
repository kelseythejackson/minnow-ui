import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { expect, fixture } from '@open-wc/testing';
import { anchoredPopupStyles, hideAnchored, showAnchored } from './anchored-popup.js';

/** A minimal popup: the shared styles and a popover with a placement. No margin of its own. */
@customElement('anchored-popup-test')
class AnchoredPopupTest extends LitElement {
  static override styles = anchoredPopupStyles;
  @property() placement = 'block-start';
  get popup(): HTMLElement {
    return this.shadowRoot!.querySelector('[popover]')!;
  }
  override render() {
    return html`<div popover="manual" data-placement=${this.placement}>Popup</div>`;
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

  it('places the popup on each logical side of the source, centred on it', async () => {
    const results: Record<string, boolean> = {};
    for (const placement of ['block-start', 'block-end', 'inline-start', 'inline-end']) {
      const { el, t, p } = await anchored(placement);
      const centredX = Math.abs(t.left + t.width / 2 - (p.left + p.width / 2)) < 1;
      const centredY = Math.abs(t.top + t.height / 2 - (p.top + p.height / 2)) < 1;
      results[placement] = {
        'block-start': Math.round(t.top - p.bottom) === 0 && centredX,
        'block-end': Math.round(p.top - t.bottom) === 0 && centredX,
        'inline-start': Math.round(t.left - p.right) === 0 && centredY,
        'inline-end': Math.round(p.left - t.right) === 0 && centredY,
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
});
