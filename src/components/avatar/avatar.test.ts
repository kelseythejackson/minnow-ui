import { html } from 'lit';
import { expect, fixture, oneEvent } from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { MinnowAvatar, deriveInitials } from './avatar.js';
import { resetVariantWarnings } from '../../internal/variant.js';
import '../badge/badge.js';
import '../button/button.js';

// Tests for avatar.spec.md (API, decisions A–K, amendments V1–V3) and avatar.visual.md. Assertions
// compare strings, numbers, or booleans, never DOM nodes (CLAUDE.md section 5).

/** A valid 1×1 PNG, and bytes that aren't an image. */
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const BROKEN = 'data:image/png;base64,AAAA';

const part = (el: MinnowAvatar, name: string): HTMLElement | null =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`);
const attr = (node: Element | null, name: string): string => node?.getAttribute(name) ?? '(none)';
const hostAria = (el: Element): string =>
  el
    .getAttributeNames()
    .filter((n) => n === 'role' || n.startsWith('aria-'))
    .join();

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

/** The parts in the shadow root, in order. */
const partNames = (el: MinnowAvatar): string =>
  [...el.shadowRoot!.querySelectorAll('[part]')].map((n) => n.getAttribute('part')).join();

describe('minnow-avatar', () => {
  it('registers and starts with the approved defaults, writing nothing on the host', async () => {
    const el = await fixture<MinnowAvatar>(html`<minnow-avatar></minnow-avatar>`);
    await expect(customElements.get('minnow-avatar') === MinnowAvatar).to.equal(true);
    await expect(el.getAttributeNames().join()).to.equal('');
    await expect(el.label).to.equal(undefined);
    await expect(el.src).to.equal(undefined);
    await expect(el.srcset).to.equal(undefined);
    await expect(el.loading).to.equal('eager');
    await expect(el.referrerPolicy).to.equal(undefined);
    await expect(el.initials).to.equal(undefined);
    await expect(el.shape).to.equal('circle');
    await expect(el.status).to.equal('empty');
    await expect(part(el, 'base') !== null).to.equal(true);
  });

  describe('semantics (decision B)', () => {
    it('named: role img and aria-label on the shadow base; nothing on the host', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Kelsey Jackson"></minnow-avatar>`,
      );
      await expect(attr(part(el, 'base'), 'role')).to.equal('img');
      await expect(attr(part(el, 'base'), 'aria-label')).to.equal('Kelsey Jackson');
      await expect(attr(part(el, 'initials'), 'aria-hidden')).to.equal('true');
      await expect(hostAria(el)).to.equal('');
    });

    it('the name is trimmed', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="  Kelsey Jackson "></minnow-avatar>`,
      );
      await expect(attr(part(el, 'base'), 'aria-label')).to.equal('Kelsey Jackson');
    });

    for (const [what, template] of [
      ['no label', html`<minnow-avatar></minnow-avatar>`],
      ['an empty label', html`<minnow-avatar label=""></minnow-avatar>`],
      ['a blank label', html`<minnow-avatar label="   " initials="KJ"></minnow-avatar>`],
    ] as const) {
      it(`decorative with ${what}: no role, no name, children hidden`, async () => {
        const el = await fixture<MinnowAvatar>(template);
        await expect(attr(part(el, 'base'), 'role')).to.equal('(none)');
        await expect(attr(part(el, 'base'), 'aria-label')).to.equal('(none)');
        const fallback = part(el, 'initials') ?? part(el, 'icon');
        await expect(attr(fallback, 'aria-hidden')).to.equal('true');
      });
    }

    it('the image is presentational (alt="") and named only through base', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Kelsey Jackson" src=${PNG}></minnow-avatar>`,
      );
      await expect(attr(part(el, 'image'), 'alt')).to.equal('');
      await expect(attr(part(el, 'base'), 'aria-label')).to.equal('Kelsey Jackson');
    });

    it('the name stays the same through loading, loaded, error, and a new src', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Kelsey Jackson" src=${PNG}></minnow-avatar>`,
      );
      const names: string[] = [attr(part(el, 'base'), 'aria-label')];
      if (el.status !== 'loaded') await oneEvent(el, 'load');
      await el.updateComplete;
      names.push(attr(part(el, 'base'), 'aria-label'));
      el.src = BROKEN;
      await oneEvent(el, 'error');
      await el.updateComplete;
      names.push(attr(part(el, 'base'), 'aria-label'));
      await expect(names.join('|')).to.equal('Kelsey Jackson|Kelsey Jackson|Kelsey Jackson');
    });

    it('the badge slot sits outside base, so role="img" does not swallow its text', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Kelsey Jackson"
          ><minnow-badge slot="badge" dot variant="success" label="Online"></minnow-badge
        ></minnow-avatar>`,
      );
      const slot = el.shadowRoot!.querySelector('slot[name="badge"]')!;
      await expect(part(el, 'base')!.contains(slot)).to.equal(false);
      await expect(part(el, 'badge')!.hidden).to.equal(false);
    });

    it('the badge wrapper is hidden with no badge, and follows a badge added later', async () => {
      const el = await fixture<MinnowAvatar>(html`<minnow-avatar label="K"></minnow-avatar>`);
      await expect(part(el, 'badge')!.hidden).to.equal(true);
      const badge = document.createElement('minnow-badge');
      badge.slot = 'badge';
      badge.dot = true;
      badge.label = 'Online';
      el.append(badge);
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(part(el, 'badge')!.hidden).to.equal(false);
    });
  });

  describe('fallback (decision C)', () => {
    it('initials: derived from label, or as given', async () => {
      const derived = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Kelsey Jackson"></minnow-avatar>`,
      );
      const given = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="3 more people" initials="+3"></minnow-avatar>`,
      );
      await expect(part(derived, 'initials')!.textContent).to.equal('KJ');
      await expect(part(given, 'initials')!.textContent).to.equal('+3');
    });

    it('the built-in icon when there are no initials, replaced by the icon slot', async () => {
      const builtIn = await fixture<MinnowAvatar>(html`<minnow-avatar></minnow-avatar>`);
      await expect(part(builtIn, 'icon')!.querySelector('svg') !== null).to.equal(true);
      const slotted = await fixture<MinnowAvatar>(
        html`<minnow-avatar><span slot="icon" aria-hidden="true">★</span></minnow-avatar>`,
      );
      const slot = part(slotted, 'icon')!.querySelector('slot')!;
      await expect(slot.assignedElements().length).to.equal(1);
    });

    it('a slotted icon replaces initials from the label; initials given still win (amendment J1)', async () => {
      const ICON = '<svg slot="icon" aria-hidden="true" viewBox="0 0 16 16"></svg>';
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<minnow-avatar label="Build bot">${ICON}</minnow-avatar><minnow-avatar label="Build bot" initials="BB">${ICON}</minnow-avatar>`;
      const [named, given] = [...wrapper.querySelectorAll('minnow-avatar')];
      await Promise.all([named.updateComplete, given.updateComplete]);
      await expect(partNames(named)).to.equal('base,icon,badge');
      await expect(part(named, 'icon')!.querySelector('slot')!.assignedElements().length).to.equal(
        1,
      );
      // The name is unchanged: the icon is presentational inside the named image.
      await expect(
        `${attr(part(named, 'base'), 'role')} ${attr(part(named, 'base'), 'aria-label')}`,
      ).to.equal('img Build bot');
      await expect(part(given, 'initials')!.textContent).to.equal('BB');
    });

    it('an icon added or removed later switches between the icon and the initials', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Build bot"></minnow-avatar>`,
      );
      await expect(part(el, 'initials')!.textContent).to.equal('BB');
      const icon = document.createElement('span');
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '★';
      icon.slot = 'icon';
      el.append(icon);
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(partNames(el)).to.equal('base,icon,badge');
      icon.removeAttribute('slot');
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(part(el, 'initials')?.textContent ?? '').to.equal('BB');
      icon.slot = 'icon';
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      icon.remove();
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(part(el, 'initials')?.textContent ?? '').to.equal('BB');
    });

    for (const [name, lang, expected] of [
      ['Kelsey Jackson', 'en', 'KJ'],
      ['  maría   ortega  delacroix ', 'es', 'MD'],
      ['Cher', 'en', 'C'],
      ['李小龙', 'zh', '李'],
      ['ilkay irmak', 'tr', 'İİ'],
      ['ilkay irmak', 'en', 'II'],
      ['émile zola', 'fr', 'ÉZ'],
      ['👩‍👩‍👧 family', 'en', '👩‍👩‍👧F'],
      ['', 'en', ''],
    ] as const) {
      it(`deriveInitials("${name}", "${lang}") is "${expected}"`, async () => {
        await expect(deriveInitials(name, lang)).to.equal(expected);
      });
    }

    it('uses the element language for upper case', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar lang="tr" label="ilkay irmak"></minnow-avatar>`,
      );
      await expect(part(el, 'initials')!.textContent).to.equal('İİ');
    });
  });

  describe('load states and events (decisions E, F)', () => {
    it('loading, then loaded, with a native-shaped load event on the host', async () => {
      const el = document.createElement('minnow-avatar');
      el.src = PNG;
      const fired = oneEvent(el, 'load');
      document.body.append(el);
      await el.updateComplete;
      await expect(el.status).to.equal('loading');
      await expect(el.matches(':state(loading)')).to.equal(true);
      const event = await fired;
      await el.updateComplete;
      await expect(event instanceof CustomEvent).to.equal(false);
      await expect(event.bubbles).to.equal(false);
      await expect(event.composed).to.equal(false);
      await expect(el.status).to.equal('loaded');
      await expect(el.matches(':state(loaded)')).to.equal(true);
      el.remove();
    });

    it('error: an error event, the image removed, the fallback kept', async () => {
      const el = document.createElement('minnow-avatar');
      el.label = 'Kelsey Jackson';
      el.src = BROKEN;
      const fired = oneEvent(el, 'error');
      document.body.append(el);
      const event = await fired;
      await el.updateComplete;
      await expect(event.bubbles).to.equal(false);
      await expect(el.status).to.equal('error');
      await expect(el.matches(':state(error)')).to.equal(true);
      await expect(part(el, 'image') === null).to.equal(true);
      await expect(part(el, 'initials')!.textContent).to.equal('KJ');
      el.remove();
    });

    it('a cached image still reports load', async () => {
      const first = await fixture<MinnowAvatar>(html`<minnow-avatar src=${PNG}></minnow-avatar>`);
      if (first.status !== 'loaded') await oneEvent(first, 'load');
      const el = document.createElement('minnow-avatar');
      el.src = PNG;
      const fired = oneEvent(el, 'load');
      document.body.append(el);
      await fired;
      await el.updateComplete;
      await expect(el.status).to.equal('loaded');
      el.remove();
    });

    it("a new src goes back to loading, and the old image's late events are ignored", async () => {
      const el = await fixture<MinnowAvatar>(html`<minnow-avatar src=${PNG}></minnow-avatar>`);
      if (el.status !== 'loaded') await oneEvent(el, 'load');
      await el.updateComplete;
      const old = part(el, 'image')!;
      el.src = `${PNG}#second`;
      await el.updateComplete;
      await expect(el.status).to.equal('loading');
      let hostEvents = 0;
      el.addEventListener('error', () => hostEvents++);
      old.dispatchEvent(new Event('error'));
      await el.updateComplete;
      await expect(hostEvents).to.equal(0);
      await expect(el.status === 'loading' || el.status === 'loaded').to.equal(true);
    });

    it('removing src returns to empty; the image is gone', async () => {
      const el = await fixture<MinnowAvatar>(html`<minnow-avatar src=${PNG}></minnow-avatar>`);
      el.src = undefined;
      await el.updateComplete;
      await expect(el.status).to.equal('empty');
      await expect(el.matches(':state(empty)')).to.equal(true);
      await expect(part(el, 'image') === null).to.equal(true);
    });

    it('forwards srcset, loading, and referrerpolicy to the image', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar
          src=${PNG}
          srcset="${PNG} 1x, ${PNG} 2x"
          loading="lazy"
          referrerpolicy="no-referrer"
        ></minnow-avatar>`,
      );
      const img = part(el, 'image') as HTMLImageElement;
      await expect(img.srcset).to.equal(`${PNG} 1x, ${PNG} 2x`);
      await expect(img.loading).to.equal('lazy');
      await expect(img.referrerPolicy).to.equal('no-referrer');
    });

    it('a lazy image waits at opacity 0, not display: none, so it still loads', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar loading="lazy" src=${PNG}></minnow-avatar>`,
      );
      const img = part(el, 'image')!;
      await expect(getComputedStyle(img).display === 'none').to.equal(false);
      if (el.status !== 'loaded') await oneEvent(el, 'load');
      await el.updateComplete;
      await expect(getComputedStyle(img).opacity).to.equal('1');
    });
  });

  describe('keyboard and focus (Stage 5: no keys of its own)', () => {
    /** The ids focused by pressing Tab `presses` times from `#start`. */
    async function tabOrder(root: HTMLElement, presses: number): Promise<string> {
      root.querySelector<HTMLElement>('#start')!.focus();
      const seen: string[] = [];
      for (let i = 0; i < presses; i++) {
        await sendKeys({ press: 'Tab' });
        const active = document.activeElement;
        seen.push(active?.id || active?.localName || '(none)');
      }
      return seen.join(',');
    }

    it('is never a Tab stop, named or decorative, with an image or a badge', async () => {
      const root = await fixture<HTMLDivElement>(
        html`<div>
          <input id="start" aria-label="start" />
          <minnow-avatar label="Kelsey Jackson"></minnow-avatar>
          <minnow-avatar></minnow-avatar>
          <minnow-avatar label="Ana" src=${PNG}></minnow-avatar>
          <minnow-avatar label="Bo"
            ><minnow-badge slot="badge" dot variant="success" label="Online"></minnow-badge
          ></minnow-avatar>
          <input id="end" aria-label="end" />
        </div>`,
      );
      await expect(await tabOrder(root, 1)).to.equal('end');
    });

    it('focus() does nothing, as on a native <img>', async () => {
      const root = await fixture<HTMLDivElement>(
        html`<div>
          <input id="start" aria-label="start" />
          <minnow-avatar label="Kelsey Jackson"></minnow-avatar>
        </div>`,
      );
      root.querySelector<HTMLElement>('#start')!.focus();
      root.querySelector('minnow-avatar')!.focus();
      await expect(document.activeElement?.id).to.equal('start');
      await expect(
        root.querySelector('minnow-avatar')!.shadowRoot!.activeElement === null,
      ).to.equal(true);
    });

    it('a link around it is one Tab stop, exactly as a link around a native <img>', async () => {
      // Safari's defaults leave links out of the Tab order (CLAUDE.md section 5), so the test
      // compares with the native baseline in the same engine instead of asserting a stop.
      const native = await fixture<HTMLDivElement>(
        html`<div>
          <input id="start" aria-label="start" />
          <a id="link" href="#a"><img alt="Kelsey Jackson" src=${PNG} /></a>
          <input id="end" aria-label="end" />
        </div>`,
      );
      const nativeOrder = await tabOrder(native, 2);
      const avatar = await fixture<HTMLDivElement>(
        html`<div>
          <input id="start" aria-label="start" />
          <a id="link" href="#a"><minnow-avatar label="Kelsey Jackson"></minnow-avatar></a>
          <input id="end" aria-label="end" />
        </div>`,
      );
      await expect(await tabOrder(avatar, 2)).to.equal(nativeOrder);
      // Either the link is a stop before `end`, or (WebKit) Tab skips it and goes to `end`.
      await expect(['link', 'end'].includes(nativeOrder.split(',')[0])).to.equal(true);
    });

    it('leaves a wrapping button its keys: Enter and Space still click it', async () => {
      const root = await fixture<HTMLDivElement>(
        html`<div>
          <button id="b" type="button"><minnow-avatar label="Account"></minnow-avatar></button>
        </div>`,
      );
      const button = root.querySelector<HTMLButtonElement>('#b')!;
      let clicks = 0;
      button.addEventListener('click', () => clicks++);
      button.focus();
      await sendKeys({ press: 'Enter' });
      await sendKeys({ press: 'Space' });
      await expect(clicks).to.equal(2);
      await expect(document.activeElement?.id).to.equal('b');
    });
  });

  // Styling (avatar.visual.md, sections 2–6; amendments V1–V3).
  describe('properties, attributes, and lifecycle (Stage 7)', () => {
    it('src, srcset, loading, referrerPolicy, and shape reflect; label and initials do not', async () => {
      const el = await fixture<MinnowAvatar>(html`<minnow-avatar></minnow-avatar>`);
      el.src = PNG;
      el.srcset = `${PNG} 2x`;
      el.loading = 'lazy';
      el.referrerPolicy = 'no-referrer';
      el.shape = 'square';
      el.label = 'Kelsey Jackson';
      el.initials = 'KJ';
      await el.updateComplete;
      await expect(
        ['src', 'srcset', 'loading', 'referrerpolicy', 'shape', 'label', 'initials']
          .map((n) => (el.getAttribute(n) === null ? `${n}:-` : n))
          .join(),
      ).to.equal('src,srcset,loading,referrerpolicy,shape,label:-,initials:-');
      el.src = undefined;
      await el.updateComplete;
      await expect(el.hasAttribute('src')).to.equal(false);
    });

    it('attributes set the properties and are left as the author wrote them', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar
          label="Ana"
          initials="A"
          src=${PNG}
          loading="eager"
          shape="circle"
          referrerpolicy="origin"
        ></minnow-avatar>`,
      );
      await expect(
        [el.label, el.initials, el.loading, el.shape, el.referrerPolicy, el.src === PNG].join(),
      ).to.equal('Ana,A,eager,circle,origin,true');
      await expect(
        ['loading', 'shape', 'referrerpolicy'].map((n) => el.getAttribute(n)).join(),
      ).to.equal('eager,circle,origin');
      // Removing a defaulted attribute restores the default without writing it back.
      el.removeAttribute('shape');
      el.removeAttribute('loading');
      await el.updateComplete;
      await expect(`${el.shape} ${el.loading} ${el.hasAttribute('shape')}`).to.equal(
        'circle eager false',
      );
    });

    it('an unknown shape or loading reads as the default, keeps the attribute, and warns once per page', async () => {
      resetVariantWarnings();
      let els: MinnowAvatar[] = [];
      const seen = await warnings(async () => {
        const wrapper = await fixture<HTMLDivElement>(
          html`<div>
            <minnow-avatar shape="hexagon" loading="later"></minnow-avatar>
            <minnow-avatar shape="hexagon" loading="later"></minnow-avatar>
          </div>`,
        );
        els = [...wrapper.querySelectorAll('minnow-avatar')];
        await Promise.all(els.map((e) => e.updateComplete));
      });
      await expect(els.map((e) => `${e.shape} ${e.loading}`).join()).to.equal(
        'circle eager,circle eager',
      );
      await expect(els[0].getAttribute('shape')).to.equal('hexagon');
      await expect(seen.filter((w) => w.includes('hexagon')).length).to.equal(1);
      await expect(seen.filter((w) => w.includes('later')).length).to.equal(1);
      resetVariantWarnings();
    });

    it('a blank initials attribute falls back to initials from the label', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Kelsey Jackson" initials="  "></minnow-avatar>`,
      );
      await expect(part(el, 'initials')!.textContent).to.equal('KJ');
    });

    it('changing label updates the name and the derived initials', async () => {
      const el = await fixture<MinnowAvatar>(html`<minnow-avatar label="Ana"></minnow-avatar>`);
      el.label = 'Bo Li';
      await el.updateComplete;
      await expect(
        `${attr(part(el, 'base'), 'aria-label')} ${part(el, 'initials')!.textContent}`,
      ).to.equal('Bo Li BL');
      el.label = undefined;
      await el.updateComplete;
      await expect(`${attr(part(el, 'base'), 'role')} ${partNames(el)}`).to.equal(
        '(none) base,icon,badge',
      );
    });

    it('every documented part, in each state', async () => {
      const named = await fixture<MinnowAvatar>(html`<minnow-avatar label="Ana"></minnow-avatar>`);
      const decorative = await fixture<MinnowAvatar>(html`<minnow-avatar></minnow-avatar>`);
      const loading = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Ana" src=${PNG}></minnow-avatar>`,
      );
      const loadingParts = partNames(loading);
      if (loading.status !== 'loaded') await oneEvent(loading, 'load');
      const broken = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Bo" src=${BROKEN}></minnow-avatar>`,
      );
      if (broken.status !== 'error') await oneEvent(broken, 'error');
      await broken.updateComplete;
      await expect(
        [
          partNames(named),
          partNames(decorative),
          loadingParts,
          partNames(loading),
          partNames(broken),
        ].join(' | '),
      ).to.equal(
        'base,initials,badge | base,icon,badge | base,initials,image,badge | base,initials,image,badge | base,initials,badge',
      );
    });

    it('keeps its state when moved, and loads a src set while disconnected', async () => {
      const el = await fixture<MinnowAvatar>(
        html`<minnow-avatar label="Ana" src=${PNG}></minnow-avatar>`,
      );
      if (el.status !== 'loaded') await oneEvent(el, 'load');
      const other = document.createElement('div');
      document.body.append(other);
      other.append(el);
      await el.updateComplete;
      await expect(`${el.status} ${el.matches(':state(loaded)')}`).to.equal('loaded true');
      el.remove();
      el.src = `${PNG}#second`;
      const loaded = oneEvent(el, 'load');
      other.append(el);
      await loaded;
      await expect(el.status).to.equal('loaded');
      other.remove();
    });
  });

  describe('styling (Stage 6)', () => {
    // One avatar stays connected for the whole block, so WebKit re-evaluates the shared sheet's
    // media queries (CLAUDE.md section 5, shadow stylesheet media). tokens.css is loaded for the
    // whole block: sizes come from tokens.
    let keeper: MinnowAvatar;
    before(async () => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/tokens/tokens.css';
      const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
      document.head.append(link);
      await loaded;
      keeper = document.createElement('minnow-avatar');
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

    /** WCAG contrast of two computed `rgb()` colours. */
    function contrast(a: string, b: string): number {
      const lum = (c: string) => {
        const [r, g, bl] = c
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map((n) => Number(n) / 255);
        const f = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl);
      };
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    }

    const styleOf = (el: MinnowAvatar, name = 'base') => getComputedStyle(part(el, name)!);

    async function avatars(markup: string, attrs = ''): Promise<MinnowAvatar[]> {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<div ${attrs}>${markup}</div>`;
      const els = [...wrapper.querySelectorAll('minnow-avatar')];
      await Promise.all(els.map((e) => e.updateComplete));
      return els;
    }

    it('40px by default, from --minnow-size-avatar; the host does not shrink in a flex row', async () => {
      const [el] = await avatars(
        '<minnow-avatar label="Kelsey Jackson"></minnow-avatar><span>a long name that wants all the room in a narrow row</span>',
        'style="display: flex; inline-size: 120px"',
      );
      const box = el.getBoundingClientRect();
      await expect(`${box.width}x${box.height}`).to.equal('40x40');
    });

    for (const [size, font] of [
      ['24px', '12px'],
      ['32px', '12.8px'],
      ['40px', '16px'],
      ['56px', '22.4px'],
    ] as const) {
      it(`initials at ${size} are ${font} (0.4 × size, at least 12px: amendment V2), weight 500`, async () => {
        const [el] = await avatars(
          `<minnow-avatar label="Kelsey Jackson" style="--minnow-avatar-size: ${size}"></minnow-avatar>`,
        );
        await expect(styleOf(el, 'initials').fontSize).to.equal(font);
        await expect(styleOf(el, 'initials').fontWeight).to.equal('500');
      });
    }

    it('the icon is 0.6 × the size', async () => {
      const [el] = await avatars('<minnow-avatar></minnow-avatar>');
      await expect(part(el, 'icon')!.getBoundingClientRect().width).to.equal(24);
    });

    it('circle by default; square uses --minnow-radius-box (6px)', async () => {
      const [circle, square] = await avatars(
        '<minnow-avatar></minnow-avatar><minnow-avatar shape="square"></minnow-avatar>',
      );
      await expect(styleOf(circle).borderTopLeftRadius).to.equal('9999px');
      await expect(styleOf(square).borderTopLeftRadius).to.equal('6px');
    });

    for (const theme of ['light', 'dark']) {
      it(`${theme}: fill and initials from the semantic tokens, at least 4.5:1`, async () => {
        const [el] = await avatars(
          '<minnow-avatar label="Kelsey Jackson"></minnow-avatar>',
          `data-minnow-theme="${theme}"`,
        );
        const ctx = el.parentElement!;
        const bg = styleOf(el).backgroundColor;
        const fg = styleOf(el, 'initials').color;
        await expect(bg).to.equal(resolveColor('var(--minnow-color-surface-hover)', ctx));
        await expect(fg).to.equal(resolveColor('var(--minnow-color-text)', ctx));
        await expect(contrast(fg, bg) >= 4.5).to.equal(true);
      });
    }

    it('the edge is a 1px transparent outline drawn inside the shape; no shadow', async () => {
      const [el] = await avatars('<minnow-avatar></minnow-avatar>');
      await expect(styleOf(el).outlineWidth).to.equal('1px');
      await expect(styleOf(el).outlineOffset).to.equal('-1px');
      await expect(styleOf(el).outlineColor).to.equal('rgba(0, 0, 0, 0)');
      await expect(styleOf(el).boxShadow).to.equal('none');
    });

    it('component tokens win over the defaults', async () => {
      const [el] = await avatars(
        '<minnow-avatar label="K" style="--minnow-avatar-bg: rgb(1, 2, 3); --minnow-avatar-fg: rgb(4, 5, 6); --minnow-avatar-size: 64px"></minnow-avatar>',
      );
      await expect(styleOf(el).backgroundColor).to.equal('rgb(1, 2, 3)');
      await expect(styleOf(el, 'initials').color).to.equal('rgb(4, 5, 6)');
      await expect(el.getBoundingClientRect().width).to.equal(64);
    });

    /** The badge wrapper's centre, relative to the avatar's box. */
    const badgeCentre = (el: MinnowAvatar): string => {
      const a = el.getBoundingClientRect();
      const b = part(el, 'badge')!.getBoundingClientRect();
      const x = b.left + b.width / 2 - a.left;
      const y = b.top + b.height / 2 - a.top;
      return `${Math.round(x)},${Math.round(y)}`;
    };
    const DOT = '<minnow-badge slot="badge" dot variant="success" label="Online"></minnow-badge>';

    it("the badge is centred on the shape's edge at 45° (amendment V3), mirrored in right-to-left", async () => {
      const [circle, square] = await avatars(
        `<minnow-avatar label="A">${DOT}</minnow-avatar><minnow-avatar label="B" shape="square">${DOT}</minnow-avatar>`,
      );
      const [rtl] = await avatars(`<minnow-avatar label="A">${DOT}</minnow-avatar>`, 'dir="rtl"');
      await expect(badgeCentre(circle)).to.equal('34,34');
      await expect(badgeCentre(square)).to.equal('38,38');
      await expect(badgeCentre(rtl)).to.equal('6,34');
    });

    it('the badge has a 2px outline in the page colour (amendment V1)', async () => {
      const [el] = await avatars(
        `<minnow-avatar label="A">${DOT}</minnow-avatar>`,
        'data-minnow-theme="dark"',
      );
      await expect(styleOf(el, 'badge').outlineWidth).to.equal('2px');
      await expect(styleOf(el, 'badge').outlineColor).to.equal(
        resolveColor('var(--minnow-color-surface)', el.parentElement!),
      );
    });

    it('the image fades in over 120ms; reduced motion makes it instant', async () => {
      const [el] = await avatars(`<minnow-avatar src="${PNG}"></minnow-avatar>`);
      await expect(styleOf(el, 'image').transitionDuration).to.equal('0.12s');
      await emulateMedia({ reducedMotion: 'reduce' });
      await expect(styleOf(el, 'image').transitionDuration).to.equal('0s');
    });

    it('forced colors: Canvas fill, CanvasText initials and edge, Canvas badge outline', async function () {
      await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
      if (!matchMedia('(forced-colors: active)').matches) this.skip();
      const [el] = await avatars(`<minnow-avatar label="Kelsey Jackson">${DOT}</minnow-avatar>`);
      // WebKit's emulation keeps author colours (CLAUDE.md section 5, forced colors).
      if (styleOf(el, 'initials').color !== resolveColor('CanvasText')) this.skip();
      await expect(styleOf(el).backgroundColor).to.equal(resolveColor('Canvas'));
      await expect(styleOf(el).outlineColor).to.equal(resolveColor('CanvasText'));
      await expect(styleOf(el, 'badge').outlineColor).to.equal(resolveColor('Canvas'));
      await expect(styleOf(el).boxShadow).to.equal('none');
    });

    it('every component token applies (Stage 7)', async () => {
      const [el, icon, square] = await avatars(
        `<minnow-avatar label="K" src="${PNG}" style="--minnow-avatar-border-color: rgb(1, 2, 3); --minnow-avatar-border-width: 3px; --minnow-avatar-radius: 4px; --minnow-avatar-font-size: 20px; --minnow-avatar-font-weight: 700; --minnow-avatar-motion-duration: 1s; --minnow-avatar-badge-outline-color: rgb(7, 8, 9); --minnow-avatar-badge-outline-width: 5px">${DOT}</minnow-avatar><minnow-avatar style="--minnow-avatar-icon-size: 10px"></minnow-avatar><minnow-avatar shape="square" style="--minnow-avatar-radius: 2px"></minnow-avatar>`,
      );
      const base = styleOf(el);
      await expect(
        [base.outlineColor, base.outlineWidth, base.outlineOffset, base.borderTopLeftRadius].join(),
      ).to.equal('rgb(1, 2, 3),3px,-3px,4px');
      await expect(
        `${styleOf(el, 'initials').fontSize} ${styleOf(el, 'initials').fontWeight}`,
      ).to.equal('20px 700');
      await expect(styleOf(el, 'image').transitionDuration).to.equal('1s');
      await expect(
        `${styleOf(el, 'badge').outlineColor} ${styleOf(el, 'badge').outlineWidth}`,
      ).to.equal('rgb(7, 8, 9) 5px');
      await expect(part(icon, 'icon')!.getBoundingClientRect().width).to.equal(10);
      await expect(styleOf(square).borderTopLeftRadius).to.equal('2px');
    });

    it('in a button: 40px makes the smaller sizes taller; --minnow-avatar-size: 1.5em keeps every size (flagged risk)', async () => {
      const sizes = ['xs', 's', 'm', 'l', 'xl'];
      const wrapper = await fixture<HTMLDivElement>(
        html`<div style="line-height: 2; font-size: 16px"></div>`,
      );
      const heights = async (avatarStyle: string) => {
        wrapper.innerHTML = sizes
          .map(
            (size) =>
              `<minnow-button size="${size}"><minnow-avatar label="Kelsey Jackson" style="${avatarStyle}"></minnow-avatar> Kelsey</minnow-button>`,
          )
          .join('');
        const buttons = [
          ...wrapper.querySelectorAll<HTMLElement & { updateComplete: Promise<unknown> }>(
            'minnow-button',
          ),
        ];
        await Promise.all(buttons.map((b) => b.updateComplete));
        return buttons.map(
          (b) => b.shadowRoot!.querySelector('[part="base"]')!.getBoundingClientRect().height,
        );
      };
      const fitted = await heights('--minnow-avatar-size: 1.5em');
      await expect(fitted.join()).to.equal('24,32,40,48,56');
      const unfitted = await heights('');
      await expect(unfitted[0] > 24 && unfitted[1] > 32).to.equal(true);
    });

    it('axe, styled, right-to-left, with a slotted icon (Stage 7)', async function () {
      this.timeout(10000);
      await emulateMedia({ reducedMotion: 'reduce' });
      const els = await avatars(
        `<p><minnow-avatar label="كلسي جاكسون"></minnow-avatar> <minnow-avatar><svg slot="icon" aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="currentColor"></circle></svg></minnow-avatar> <minnow-avatar label="Acme Co" shape="square">${DOT}</minnow-avatar></p>`,
        'dir="rtl" lang="ar" style="background: var(--minnow-color-surface); color: var(--minnow-color-text); padding: 16px"',
      );
      await expect(els[0].parentElement!.parentElement!).to.be.accessible();
    });

    for (const theme of ['light', 'dark']) {
      it(`axe, styled, ${theme}: every state, both shapes, badges, in a link`, async function () {
        this.timeout(10000);
        await emulateMedia({ reducedMotion: 'reduce' });
        const els = await avatars(
          `<p><minnow-avatar label="Kelsey Jackson"></minnow-avatar> <minnow-avatar></minnow-avatar> <minnow-avatar label="Ana" src="${PNG}"></minnow-avatar> <minnow-avatar label="Bo Li" src="${BROKEN}"></minnow-avatar> <minnow-avatar label="Acme Co" shape="square"></minnow-avatar> <minnow-avatar label="Kelsey Jackson">${DOT}</minnow-avatar> <a href="#a"><minnow-avatar label="Account: Kelsey Jackson"><minnow-badge slot="badge" variant="danger" solid count="125" label="125 unread"></minnow-badge></minnow-avatar></a></p>`,
          `data-minnow-theme="${theme}" style="background: var(--minnow-color-surface); color: var(--minnow-color-text); padding: 16px"`,
        );
        await new Promise((r) => setTimeout(r, 50));
        await expect(els[0].parentElement!.parentElement!).to.be.accessible();
      });
    }
  });

  describe('axe (Stage 4)', () => {
    it('named, decorative, image, broken, in a link, and in a button with a badge', async function () {
      this.timeout(10000);
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <minnow-avatar label="Kelsey Jackson"></minnow-avatar>
          <p><minnow-avatar></minnow-avatar> María Ortega</p>
          <minnow-avatar label="Ana" src=${PNG}></minnow-avatar>
          <minnow-avatar label="Bo Li" src=${BROKEN}></minnow-avatar>
          <a href="#account"><minnow-avatar label="Account: Kelsey Jackson"></minnow-avatar></a>
          <button type="button">
            <minnow-avatar label="Kelsey Jackson"
              ><minnow-badge slot="badge" dot variant="success" label="Online"></minnow-badge
            ></minnow-avatar>
          </button>
        </div>`,
      );
      const avatars = [...wrapper.querySelectorAll('minnow-avatar')];
      await Promise.all(avatars.map((a) => a.updateComplete));
      await new Promise((r) => setTimeout(r, 50));
      await expect(wrapper).to.be.accessible();
    });
  });
});
