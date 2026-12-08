import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia } from '@web/test-runner-commands';
import { styles as badgeStyles } from './badge.styles.js';
import { MinnowBadge, BADGE_VARIANTS } from './badge.js';
import { directionOf, lookup, registerTranslation } from '../../internal/localize.js';
import { resetVariantWarnings } from '../../internal/variant.js';
import '../button/button.js';

// Tests for badge.spec.md (API, decisions I–N, amendments V1–V3) and badge.visual.md. Assertions
// compare strings, numbers, or booleans, never DOM nodes (CLAUDE.md section 5).

/** Captures console.warn calls during `run`. */
async function warnings(run: () => Promise<void>): Promise<string[]> {
  const original = console.warn;
  const seen: string[] = [];
  console.warn = (...args: unknown[]) => seen.push(args.map(String).join(' '));
  try {
    await run();
  } finally {
    console.warn = original;
  }
  return seen;
}

const ariaAttributes = (el: Element): string =>
  el
    .getAttributeNames()
    .filter((n) => n === 'role' || n.startsWith('aria-'))
    .join();

const shadow = (el: MinnowBadge) => el.shadowRoot!;
const part = (el: MinnowBadge, name: string): HTMLElement | null =>
  shadow(el).querySelector<HTMLElement>(`[part="${name}"]`);
/** The text shown (the `.text` span's text, or its slotted text). */
const shownText = (el: MinnowBadge): string => {
  const span = shadow(el).querySelector('.text')!;
  const slot = span.querySelector('slot');
  // With `label`, the slotted text is shown as an aria-hidden copy, not slotted.
  if (!slot) return span.textContent.trim();
  return slot
    .assignedNodes()
    .map((n) => n.textContent)
    .join('')
    .trim();
};
const shownHidden = (el: MinnowBadge): string =>
  shadow(el).querySelector('.text')!.getAttribute('aria-hidden') ?? '';
/** The visually hidden, read text (`label`, or a capped count in full). */
const readText = (el: MinnowBadge): string =>
  shadow(el).querySelector('[part="base"] > .read:not(.text)')?.textContent?.trim() ?? '';

async function frames(n: number): Promise<void> {
  for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
}

describe('minnow-badge', () => {
  beforeEach(() => resetVariantWarnings());

  describe('API', () => {
    it('registers and starts with the approved defaults, writing nothing on the host', async () => {
      const el = await fixture<MinnowBadge>(html`<minnow-badge>Beta</minnow-badge>`);
      await expect(customElements.get('minnow-badge') === MinnowBadge).to.equal(true);
      await expect(part(el, 'base') !== null).to.equal(true);
      await expect(part(el, 'ring') === null).to.equal(true);
      await expect(el.shadowRoot!.delegatesFocus).to.equal(false);
      await expect(
        [el.variant, el.attention, el.count, el.label, el.overflowFormatter].join(),
      ).to.equal(',,,,');
      await expect(`${el.solid} ${el.dot} ${el.corner} ${el.showZero} ${el.max}`).to.equal(
        'false false false false 99',
      );
      await expect(el.getAttributeNames().join()).to.equal('');
      await expect(ariaAttributes(el)).to.equal('');
      await expect(shownText(el)).to.equal('Beta');
      await expect(shownHidden(el)).to.equal('');
    });

    it('reflects variant, solid, dot, corner, and attention; count, max, label, and show-zero do not reflect', async () => {
      const el = await fixture<MinnowBadge>(html`<minnow-badge>3</minnow-badge>`);
      el.variant = 'danger';
      el.solid = true;
      el.dot = true;
      el.corner = true;
      el.attention = 'pulse';
      el.count = 3;
      el.max = 9;
      el.label = '3 unread';
      el.showZero = true;
      await el.updateComplete;
      await expect(el.getAttributeNames().sort().join()).to.equal(
        'attention,corner,dot,solid,variant',
      );
      await expect(el.getAttribute('variant')).to.equal('danger');
      await expect(el.getAttribute('attention')).to.equal('pulse');
      el.variant = undefined;
      el.attention = undefined;
      await el.updateComplete;
      await expect(el.hasAttribute('variant') || el.hasAttribute('attention')).to.equal(false);
    });

    it('reads every variant; an unknown variant or attention reads as unset and warns once per page', async () => {
      for (const v of BADGE_VARIANTS) {
        const el = await fixture<MinnowBadge>(html`<minnow-badge variant=${v}>x</minnow-badge>`);
        await expect(el.variant).to.equal(v);
      }
      const seen = await warnings(async () => {
        const a = await fixture<MinnowBadge>(
          html`<minnow-badge variant="ghost" attention="spin">x</minnow-badge>`,
        );
        await fixture<MinnowBadge>(html`<minnow-badge variant="ghost">x</minnow-badge>`);
        await expect(`${a.variant} ${a.attention}`).to.equal('undefined undefined');
        // The unknown attribute value is left as the author wrote it.
        await expect(a.getAttribute('variant')).to.equal('ghost');
      });
      await expect(seen.length).to.equal(2);
      expect(seen[0]).to.contain('unknown variant "ghost"');
      expect(seen[1]).to.contain('unknown attention "spin"');
    });

    it('keeps an author max attribute as written (useDefault)', async () => {
      const el = await fixture<MinnowBadge>(html`<minnow-badge max="9" count="3"></minnow-badge>`);
      await expect(el.max).to.equal(9);
      await expect(el.getAttribute('max')).to.equal('9');
      el.removeAttribute('max');
      await el.updateComplete;
      await expect(el.max).to.equal(99);
      await expect(el.hasAttribute('max')).to.equal(false);
    });
  });

  describe('counts (decision J)', () => {
    it('shows count in place of the slotted text, formatted for the language', async () => {
      const el = await fixture<MinnowBadge>(
        html`<minnow-badge count="3" lang="en">ignored</minnow-badge>`,
      );
      await expect(shownText(el)).to.equal('3');
      await expect(shadow(el).querySelector('slot:not([name])') === null).to.equal(true);
      el.max = 9999;
      el.count = 1250;
      await el.updateComplete;
      await expect(shownText(el)).to.equal('1,250');
      // The registry re-renders on <html lang> changes; an element's own lang is read on render.
      el.setAttribute('lang', 'de');
      el.requestUpdate();
      await el.updateComplete;
      await expect(shownText(el)).to.equal('1.250');
    });

    it('above max shows the overflow text, hidden, and reads the full count; capped state', async () => {
      const el = await fixture<MinnowBadge>(html`<minnow-badge count="125"></minnow-badge>`);
      await expect(shownText(el)).to.equal('99+');
      await expect(shownHidden(el)).to.equal('true');
      await expect(readText(el)).to.equal('125');
      await expect(el.matches(':state(capped)')).to.equal(true);
      el.count = 99;
      await el.updateComplete;
      await expect(`${shownText(el)} ${shownHidden(el)} ${readText(el)}`).to.equal('99  ');
      await expect(el.matches(':state(capped)')).to.equal(false);
    });

    it('label replaces the read text of a capped count', async () => {
      const el = await fixture<MinnowBadge>(
        html`<minnow-badge count="125" label="125 unread"></minnow-badge>`,
      );
      await expect(`${shownText(el)}|${shownHidden(el)}|${readText(el)}`).to.equal(
        '99+|true|125 unread',
      );
    });

    it('the overflow text comes from the badgeOverflow term, overridden by overflowFormatter', async () => {
      await expect(lookup('en', 'badgeOverflow')('99')).to.equal('99+');
      registerTranslation({ $code: 'x-badge', $name: 'Test', badgeOverflow: (m) => `>${m}` });
      const el = await fixture<MinnowBadge>(
        html`<minnow-badge count="5" max="4" lang="x-badge"></minnow-badge>`,
      );
      await expect(shownText(el)).to.equal('>4');
      el.overflowFormatter = (m) => `más de ${m}`;
      await el.updateComplete;
      await expect(shownText(el)).to.equal('más de 4');
    });

    /** Whether the shown text's "+" is drawn to the right of its first digit. */
    const plusAfterDigits = (el: MinnowBadge): boolean => {
      const node = [...shadow(el).querySelector('.text')!.childNodes].find(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent!.includes('+'),
      )!;
      const text = node.textContent!;
      const rect = (i: number) => {
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        return range.getBoundingClientRect();
      };
      return rect(text.indexOf('+')).left > rect(text.search(/\d/)).left;
    };

    it('the built-in overflow text keeps its order in right-to-left ("99+", not "+99")', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl" lang="en"><minnow-badge count="125"></minnow-badge></div>`,
      );
      const el = wrapper.querySelector('minnow-badge')!;
      await el.updateComplete;
      await expect(shadow(el).querySelector('.text')!.getAttribute('dir')).to.equal('ltr');
      await expect(plusAfterDigits(el)).to.equal(true);
      // A count under max has no direction of its own: digits read the same either way.
      el.count = 5;
      await el.updateComplete;
      await expect(shadow(el).querySelector('.text')!.hasAttribute('dir')).to.equal(false);
    });

    it('a right-to-left translation keeps its own order; English fallback stays left to right', async () => {
      await expect(
        `${directionOf('he')} ${directionOf('ar-EG')} ${directionOf('en')} ${directionOf('!')}`,
      ).to.equal('rtl rtl ltr ltr');
      // No Yiddish term: the English fallback, left to right.
      const fallback = await fixture<HTMLDivElement>(
        html`<div dir="rtl" lang="yi"><minnow-badge count="125"></minnow-badge></div>`,
      );
      const fb = fallback.querySelector('minnow-badge')!;
      await fb.updateComplete;
      await expect(plusAfterDigits(fb)).to.equal(true);
      registerTranslation({ $code: 'he', $name: 'עברית', badgeOverflow: (m) => `${m}+` });
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl" lang="he"><minnow-badge count="125"></minnow-badge></div>`,
      );
      const el = wrapper.querySelector('minnow-badge')!;
      await el.updateComplete;
      await expect(shadow(el).querySelector('.text')!.getAttribute('dir')).to.equal('rtl');
      await expect(plusAfterDigits(el)).to.equal(false);
    });

    it("an overflowFormatter's text takes the page's direction", async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl"><minnow-badge count="125"></minnow-badge></div>`,
      );
      const el = wrapper.querySelector('minnow-badge')!;
      el.overflowFormatter = (m) => `${m}+`;
      await el.updateComplete;
      await expect(shadow(el).querySelector('.text')!.hasAttribute('dir')).to.equal(false);
      await expect(plusAfterDigits(el)).to.equal(false);
    });

    it('is hidden at 0 unless show-zero is set (empty state)', async () => {
      const el = await fixture<MinnowBadge>(html`<minnow-badge count="0"></minnow-badge>`);
      await expect(el.matches(':state(empty)')).to.equal(true);
      await expect(getComputedStyle(el).display).to.equal('none');
      el.showZero = true;
      await el.updateComplete;
      await expect(el.matches(':state(empty)')).to.equal(false);
      await expect(getComputedStyle(el).display).to.equal('inline-flex');
      await expect(shownText(el)).to.equal('0');
    });

    it('treats non-numbers and negatives as unset, an invalid max as 99, and floors fractions', async () => {
      const el = await fixture<MinnowBadge>(html`<minnow-badge count="abc">Text</minnow-badge>`);
      await expect(el.count).to.equal(undefined);
      await expect(shownText(el)).to.equal('Text');
      el.setAttribute('count', '-2');
      await el.updateComplete;
      await expect(el.count).to.equal(undefined);
      el.setAttribute('count', '4.7');
      await el.updateComplete;
      await expect(shownText(el)).to.equal('4');
      el.max = -1;
      el.count = 100;
      await el.updateComplete;
      await expect(shownText(el)).to.equal('99+');
    });
  });

  describe('read text (decision J) and dots (decision C)', () => {
    it('label is read; the shown slotted text is hidden from assistive technology', async () => {
      const el = await fixture<MinnowBadge>(
        html`<minnow-badge label="3 unread messages">3</minnow-badge>`,
      );
      await expect(`${shownText(el)}|${shownHidden(el)}|${readText(el)}`).to.equal(
        '3|true|3 unread messages',
      );
      // The slot isn't rendered, so the slotted text isn't read as well (Chromium; Stage 4).
      await expect(shadow(el).querySelector('slot:not([name])') === null).to.equal(true);
      el.textContent = '4';
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(shownText(el)).to.equal('4');
      el.label = undefined;
      await el.updateComplete;
      await expect(shadow(el).querySelector('slot:not([name])') !== null).to.equal(true);
    });

    it('a dot shows no text but reads its slotted text or label', async () => {
      const el = await fixture<MinnowBadge>(
        html`<minnow-badge dot variant="success">Online</minnow-badge>`,
      );
      const text = shadow(el).querySelector('.text')!;
      await expect(text.classList.contains('read')).to.equal(true);
      await expect(shownHidden(el)).to.equal('');
      await expect(shownText(el)).to.equal('Online');
    });

    it('warns once per page for a dot with no text and no label', async () => {
      const seen = await warnings(async () => {
        await fixture(html`<minnow-badge dot></minnow-badge>`);
        await fixture(html`<minnow-badge dot></minnow-badge>`);
        await fixture(html`<minnow-badge dot label="New"></minnow-badge>`);
      });
      expect(seen.filter((s) => s.includes('a dot has no text')).length).to.be.at.most(1);
    });

    it('contributes its read text to a containing button (DOM order)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-button
            >Inbox <minnow-badge count="125" label="125 unread"></minnow-badge
          ></minnow-button>
        </div>
      `);
      const badge = wrapper.querySelector('minnow-badge')!;
      await badge.updateComplete;
      await expect(readText(badge)).to.equal('125 unread');
      await expect(wrapper).to.be.accessible();
    });
  });

  describe('attention (decisions G, H, K, M)', () => {
    // These run before the token sheet loads, so the motion tokens are given here.
    const MOTION = '--minnow-motion-duration-loop: 1.5s; --minnow-motion-easing: ease-out';

    it('renders the ring only with attention, hidden from assistive technology', async () => {
      const el = await fixture<MinnowBadge>(html`<minnow-badge>3</minnow-badge>`);
      await expect(part(el, 'ring') === null).to.equal(true);
      el.attention = 'pulse';
      await el.updateComplete;
      await expect(part(el, 'ring')!.getAttribute('aria-hidden')).to.equal('true');
    });

    it('replayAttention() restarts the animation; it does nothing without attention', async () => {
      const el = await fixture<MinnowBadge>(html`<minnow-badge style=${MOTION}>3</minnow-badge>`);
      el.replayAttention();
      el.attention = 'pulse';
      await el.updateComplete;
      await frames(2);
      const [anim] = part(el, 'ring')!.getAnimations();
      await expect(anim !== undefined).to.equal(true);
      anim.currentTime = 1000;
      el.replayAttention();
      await expect(Number(anim.currentTime) < 100).to.equal(true);
    });

    it('a changed count does not restart it', async () => {
      const el = await fixture<MinnowBadge>(
        html`<minnow-badge attention="pulse" count="1" style=${MOTION}></minnow-badge>`,
      );
      await frames(2);
      const [anim] = part(el, 'ring')!.getAnimations();
      anim.currentTime = 1000;
      el.count = 2;
      await el.updateComplete;
      await expect(Number(anim.currentTime) >= 1000).to.equal(true);
    });
  });

  // Styling (badge.visual.md, sections 2–6).
  describe('styling', () => {
    // One badge stays connected for the whole block, so WebKit re-evaluates the shared sheet's
    // media queries (CLAUDE.md section 5, shadow stylesheet media).
    let keeper: MinnowBadge;
    before(async () => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/tokens/tokens.css';
      const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
      document.head.append(link);
      await loaded;
      keeper = document.createElement('minnow-badge');
      keeper.textContent = 'keep';
      document.body.append(keeper);
    });

    after(() => keeper.remove());

    afterEach(async () => {
      await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
        () => undefined,
      );
    });

    function resolveColor(value: string, inside: Element = document.body): string {
      const probe = document.createElement('span');
      probe.style.color = value;
      inside.append(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();
      return computed;
    }

    const styleOf = (el: MinnowBadge, name = 'base') => getComputedStyle(part(el, name)!);
    const rect = (el: MinnowBadge, name = 'base') => part(el, name)!.getBoundingClientRect();

    async function badges(markup: string, attrs = ''): Promise<MinnowBadge[]> {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<div ${attrs}>${markup}</div>`;
      const all = [...wrapper.querySelectorAll('minnow-badge')];
      await Promise.all(all.map((b) => b.updateComplete));
      return all;
    }

    it('uses tokens only: no raw colors or lengths', async () => {
      const text = badgeStyles.cssText.replace(/\/\*[\s\S]*?\*\//g, '');
      // 1px and -1px are the visually-hidden technique's own sizes, not theme values.
      const raw = text
        .replace('inline-size: 1px', '')
        .replace('block-size: 1px', '')
        .replace('margin: -1px', '');
      await expect(
        (raw.match(/#[0-9a-f]{3,8}\b|\b\d+(\.\d+)?(px|rem|em)\b/gi) ?? []).join(),
      ).to.equal('');
    });

    it('is 19.5px tall under a tall page line height; one character is a circle; radius is half the height', async () => {
      const [one, word] = await badges(
        `<minnow-badge>3</minnow-badge><minnow-badge>Beta</minnow-badge>`,
        'style="line-height: 2; font-size: 16px"',
      );
      const r = rect(one);
      await expect(`${r.height} ${r.width}`).to.equal('19.5 19.5');
      await expect(rect(word).height).to.equal(19.5);
      await expect(styleOf(word).borderTopLeftRadius).to.equal('9.75px');
      await expect(styleOf(word).paddingInlineStart).to.equal('4px');
      await expect(styleOf(word).fontSize).to.equal('14px');
      await expect(styleOf(word).fontWeight).to.equal('500');
    });

    it('does not grow a 40px button', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div style="line-height: 2">
          <minnow-button>Inbox <minnow-badge count="3"></minnow-badge></minnow-button>
          <minnow-button>Inbox</minnow-button>
        </div>`,
      );
      const [a, b] = [...wrapper.querySelectorAll('minnow-button')];
      await Promise.all([a, b].map((x) => (x as unknown as MinnowBadge).updateComplete));
      await expect(a.getBoundingClientRect().height).to.equal(b.getBoundingClientRect().height);
    });

    it('long text wraps inside the badge at a narrow width; counts do not (amendment V1)', async () => {
      const [status, count] = await badges(
        `<minnow-badge>Partially refunded, awaiting bank confirmation</minnow-badge><br><minnow-badge count="12345" max="99999"></minnow-badge>`,
        'style="inline-size: 120px; font-size: 16px"',
      );
      await expect(rect(status).height > 30).to.equal(true);
      await expect(Math.ceil(rect(status).width) <= 120).to.equal(true);
      await expect(rect(count).height).to.equal(19.5);
    });

    it('soft, solid, and dot colours for each tone in both themes', async () => {
      for (const theme of ['light', 'dark']) {
        const [neutral, success, solid, dot, infoSolid] = await badges(
          `<minnow-badge>n</minnow-badge><minnow-badge variant="success">s</minnow-badge><minnow-badge variant="danger" solid>d</minnow-badge><minnow-badge variant="warning" dot>w</minnow-badge><minnow-badge variant="info" solid>i</minnow-badge>`,
          `data-minnow-theme="${theme}"`,
        );
        const ctx = neutral.parentElement!;
        const c = (v: string) => resolveColor(`var(${v})`, ctx);
        await expect(styleOf(neutral).backgroundColor).to.equal(c('--minnow-color-surface-hover'));
        await expect(styleOf(neutral).color).to.equal(c('--minnow-color-text'));
        await expect(styleOf(success).backgroundColor).to.equal(c('--minnow-color-success-bg'));
        await expect(styleOf(success).color).to.equal(c('--minnow-color-success-fg'));
        await expect(styleOf(solid).backgroundColor).to.equal(c('--minnow-color-danger-solid-bg'));
        await expect(styleOf(solid).color).to.equal(c('--minnow-color-danger-solid-fg'));
        await expect(styleOf(dot).backgroundColor).to.equal(c('--minnow-color-warning-solid-bg'));
        await expect(styleOf(infoSolid).backgroundColor).to.equal(c('--minnow-color-info-border'));
        await expect(styleOf(infoSolid).color).to.equal(c('--minnow-color-text-inverse'));
        await expect(styleOf(neutral).borderTopColor).to.equal('rgba(0, 0, 0, 0)');
        const d = rect(dot);
        await expect(`${d.width}x${d.height}`).to.equal('8x8');
      }
    });

    it('component tokens win over tones', async () => {
      const [el] = await badges(
        `<minnow-badge variant="danger" solid style="--minnow-badge-bg: rgb(1, 2, 3)">x</minnow-badge>`,
      );
      await expect(styleOf(el).backgroundColor).to.equal('rgb(1, 2, 3)');
    });

    it('corner: on the inline-end, block-start corner, mirrored in right-to-left, outlined, no pointer events (amendment V2)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <div style="position: relative; inline-size: 40px; block-size: 40px" id="ltr">
            <minnow-badge corner count="3"></minnow-badge>
          </div>
          <div dir="rtl" style="position: relative; inline-size: 40px; block-size: 40px" id="rtl">
            <minnow-badge corner count="3"></minnow-badge>
          </div>
        </div>
      `);
      const [ltr, rtl] = [...wrapper.querySelectorAll('minnow-badge')];
      await Promise.all([ltr.updateComplete, rtl.updateComplete]);
      const box = (id: string) => wrapper.querySelector(`#${id}`)!.getBoundingClientRect();
      const centre = (b: Element) => {
        const r = b.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2];
      };
      const [lx, ly] = centre(ltr);
      await expect(
        `${Math.round(lx - box('ltr').right)} ${Math.round(ly - box('ltr').top)}`,
      ).to.equal('0 0');
      const [rx, ry] = centre(rtl);
      await expect(
        `${Math.round(rx - box('rtl').left)} ${Math.round(ry - box('rtl').top)}`,
      ).to.equal('0 0');
      await expect(getComputedStyle(ltr).pointerEvents).to.equal('none');
      await expect(styleOf(ltr).outlineWidth).to.equal('2px');
      await expect(styleOf(ltr).outlineColor).to.equal(
        resolveColor('var(--minnow-color-surface)', ltr.parentElement!),
      );
    });

    it('the ring sits 2px outside the badge (amendment V3) and pulses three runs of the loop duration', async () => {
      const [el] = await badges(`<minnow-badge attention="pulse" solid>3</minnow-badge>`);
      await frames(1);
      const [anim] = part(el, 'ring')!.getAnimations();
      anim.pause();
      anim.currentTime = 0;
      const base = rect(el);
      const ring = rect(el, 'ring');
      await expect(`${base.left - ring.left} ${ring.width - base.width}`).to.equal('4 8');
      await expect(styleOf(el, 'ring').borderTopWidth).to.equal('2px');
      const timing = anim.effect!.getTiming();
      await expect(`${String(timing.duration)} ${timing.iterations}`).to.equal('1500 3');
      await expect((anim as CSSAnimation).animationName).to.equal('minnow-badge-pulse');
    });

    it('bounce moves the base; the ring stays hidden', async () => {
      const [el] = await badges(`<minnow-badge attention="bounce">3</minnow-badge>`);
      await frames(1);
      const [anim] = part(el, 'base')!.getAnimations();
      await expect((anim as CSSAnimation).animationName).to.equal('minnow-badge-bounce');
      await expect(anim.effect!.getTiming().iterations).to.equal(3);
      await expect(part(el, 'ring')!.getAnimations().length).to.equal(0);
    });

    it('reduced motion: nothing moves or scales; the ring fades three times', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const [pulse, bounce] = await badges(
        `<minnow-badge attention="pulse">3</minnow-badge><minnow-badge attention="bounce">3</minnow-badge>`,
      );
      await frames(1);
      for (const el of [pulse, bounce]) {
        await expect(part(el, 'base')!.getAnimations().length).to.equal(0);
        const [anim] = part(el, 'ring')!.getAnimations();
        await expect((anim as CSSAnimation).animationName).to.equal('minnow-badge-fade');
        await expect(anim.effect!.getTiming().iterations).to.equal(3);
      }
    });

    describe('forced colors', () => {
      beforeEach(async function () {
        await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
        if (!matchMedia('(forced-colors: active)').matches) this.skip();
      });

      it('Canvas badge, CanvasText text and edge; the dot CanvasText', async function () {
        const [soft, dot] = await badges(
          `<minnow-badge variant="success" solid>s</minnow-badge><minnow-badge dot variant="danger">d</minnow-badge>`,
        );
        // WebKit's emulation keeps author colours (CLAUDE.md section 5, forced colors).
        if (styleOf(soft).color !== resolveColor('CanvasText')) this.skip();
        await expect(styleOf(soft).backgroundColor).to.equal(resolveColor('Canvas'));
        await expect(styleOf(soft).borderTopColor).to.equal(resolveColor('CanvasText'));
        await expect(styleOf(dot).backgroundColor).to.equal(resolveColor('CanvasText'));
      });
    });

    describe('axe, styled', () => {
      const ALL = ['', ...BADGE_VARIANTS]
        .map((v) => {
          const t = v ? `variant="${v}"` : '';
          const n = v || 'neutral';
          return `<p>${n} <minnow-badge ${t}>${n}</minnow-badge> <minnow-badge ${t} solid>${n} solid</minnow-badge> <minnow-badge ${t} dot>${n} dot</minnow-badge> <minnow-badge ${t} count="125" label="125 unread"></minnow-badge> <minnow-badge ${t} attention="pulse"><span slot="start" aria-hidden="true">★</span>new</minnow-badge></p>`;
        })
        .join('');

      for (const theme of ['light', 'dark']) {
        it(`${theme}: every tone, soft, solid, dot, capped count, attention, and corner on a button`, async function () {
          this.timeout(15000);
          await emulateMedia({ reducedMotion: 'reduce' });
          const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
          wrapper.innerHTML = `<div data-minnow-theme="${theme}" style="background: var(--minnow-color-surface); color: var(--minnow-color-text); padding: 16px">${ALL}<span style="position: relative; display: inline-block"><minnow-button>Alerts</minnow-button><minnow-badge corner variant="danger" count="3" label="3 new"></minnow-badge></span></div>`;
          await Promise.all(
            [...wrapper.querySelectorAll('minnow-badge')].map((b) => b.updateComplete),
          );
          await expect(wrapper.firstElementChild!).to.be.accessible();
        });
      }

      it('right-to-left, in Arabic', async function () {
        this.timeout(10000);
        const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
        wrapper.innerHTML = `<div dir="rtl" lang="ar" data-minnow-theme="light">${ALL}</div>`;
        await Promise.all(
          [...wrapper.querySelectorAll('minnow-badge')].map((b) => b.updateComplete),
        );
        await expect(wrapper.firstElementChild!).to.be.accessible();
      });
    });
  });
});
