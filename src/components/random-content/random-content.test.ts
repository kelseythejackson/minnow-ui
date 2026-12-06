import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import {
  MinnowRandomContent,
  resetRandomContentWarnings,
  rotationTick,
  type MinnowRandomContentSelectEventDetail,
} from './random-content.js';
import { resetVariantWarnings } from '../../internal/variant.js';

const part = (el: MinnowRandomContent, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

/** Text of the items the slot renders, in render order. */
const rendered = (el: MinnowRandomContent): string[] =>
  el
    .shadowRoot!.querySelector('slot')!
    .assignedElements()
    .map((item) => item.textContent.trim());

/** Text of the items that have a layout box (drawn on screen). */
const boxed = (el: MinnowRandomContent): string[] =>
  el.items.filter((item) => item.getClientRects().length > 0).map((i) => i.textContent.trim());

const texts = (items: Element[]): string[] => items.map((item) => item.textContent.trim());

/** Waits for the child observer and the render it requests. */
async function settle(el: MinnowRandomContent): Promise<void> {
  await new Promise((r) => setTimeout(r));
  await el.updateComplete;
}

/** A `random` that returns the given values in turn, then the last one. */
function seq(...values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

/** The host's ElementInternals (private in the class). */
function internalsOf(el: MinnowRandomContent): ElementInternals {
  return (el as unknown as { internals: ElementInternals }).internals;
}

/** The focused element's id, or "body". */
function focused(): string {
  const el = document.activeElement;
  return !el || el === document.body ? 'body' : el.id || el.localName;
}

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

const FIVE = html`<p>A</p>
  <p>B</p>
  <p>C</p>
  <p>D</p>
  <p>E</p>`;

describe('minnow-random-content', () => {
  beforeEach(() => resetRandomContentWarnings());

  describe('scaffold', () => {
    it('registers, renders its base part, and has the documented defaults', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content
          ><p>One</p>
          <p>Two</p></minnow-random-content
        >`,
      );
      await expect(customElements.get('minnow-random-content')).to.equal(MinnowRandomContent);
      await expect(part(el, 'base') !== null).to.equal(true);
      await expect(el.count).to.equal(1);
      await expect(el.mode).to.equal('unique');
      await expect(el.autoplay).to.equal(false);
      await expect(el.interval).to.equal(6000);
      await expect(el.animation).to.equal('none');
      await expect(el.playing).to.equal(false);
      await expect(el.random).to.equal(Math.random);
      // `useDefault`: the defaults write no attributes onto the host (CLAUDE.md section 5).
      await expect(el.hasAttribute('mode')).to.equal(false);
      await expect(el.hasAttribute('animation')).to.equal(false);
      await expect(el.hasAttribute('selected-index')).to.equal(false);
      await expect(getComputedStyle(el).display).to.equal('contents');
    });
  });

  describe('semantics', () => {
    it('renders only the chosen item; the others have no box', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content .random=${() => 0.5}>${FIVE}</minnow-random-content>`,
      );
      await expect(rendered(el).join()).to.equal('C');
      await expect(boxed(el).join()).to.equal('C');
      await expect(texts(el.selectedItems).join()).to.equal('C');
      await expect(el.selectedIndex).to.equal(2);
    });

    it('adds no role to the host and writes nothing onto the host or the items', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content
          ><p id="a" class="x">A</p>
          <p id="b">B</p></minnow-random-content
        >`,
      );
      await expect(internalsOf(el).role ?? null).to.equal(null);
      await expect(el.getAttributeNames().join()).to.equal('');
      const attrs = el.items.map((item) => item.getAttributeNames().join(' '));
      await expect(attrs.join('|')).to.equal('id class|id');
    });

    it('ignores template, script, and style children and text', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content
          >text<template><p>T</p></template><style></style>
          <p>A</p></minnow-random-content
        >`,
      );
      await expect(texts(el.items).join()).to.equal('A');
      await expect(rendered(el).join()).to.equal('A');
    });

    it('Tab reaches only the chosen item’s controls', async () => {
      // Text fields: WebKit's defaults (as Safari's) leave links and buttons out of the Tab order.
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="before" aria-label="before" />
          <minnow-random-content mode="sequence">
            <p><input id="one" aria-label="one" /></p>
            <p><input id="two" aria-label="two" /></p>
            <p><input id="three" aria-label="three" /></p>
          </minnow-random-content>
          <input id="after" aria-label="after" />
        </div>
      `);
      await wrapper.querySelector<MinnowRandomContent>('minnow-random-content')!.updateComplete;
      wrapper.querySelector<HTMLElement>('#before')!.focus();
      const stops: string[] = [];
      for (let i = 0; i < 2; i++) {
        await sendKeys({ press: 'Tab' });
        stops.push(focused());
      }
      await expect(stops.join()).to.equal('one,after');
      await sendKeys({ press: 'Shift+Tab' });
      await sendKeys({ press: 'Shift+Tab' });
      await expect(focused()).to.equal('before');
    });

    it('passes axe with links in the items', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-random-content count="2">
            <p><a href="#1">First tip</a></p>
            <p><a href="#2">Second tip</a></p>
            <p><a href="#3">Third tip</a></p>
          </minnow-random-content>
        </div>
      `);
      await wrapper.querySelector<MinnowRandomContent>('minnow-random-content')!.updateComplete;
      await expect(wrapper).to.be.accessible();
    });

    it('matches :state(empty) with no items, and renders nothing', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content></minnow-random-content>`,
      );
      await expect(el.matches(':state(empty)')).to.equal(true);
      await expect(el.selectedIndex).to.equal(-1);
      await expect(el.selectedItems.length).to.equal(0);
      el.append(Object.assign(document.createElement('p'), { textContent: 'A' }));
      await settle(el);
      await expect(el.matches(':state(empty)')).to.equal(false);
      await expect(rendered(el).join()).to.equal('A');
    });

    it('does not load lazy images in unchosen items (element defined before insertion)', async () => {
      // A missing file still settles with `error`; an image that never loads fires nothing.
      const src = (n: number) => `/random-content-probe-${n}-${Date.now()}.png`;
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content mode="sequence">
          <p><img alt="one" loading="lazy" width="20" height="20" src=${src(1)} /></p>
          <p><img alt="two" loading="lazy" width="20" height="20" src=${src(2)} /></p>
        </minnow-random-content>`,
      );
      const settled = el.items.map((item) => {
        const img = item.querySelector('img')!;
        return new Promise<string>((resolve) => {
          img.addEventListener('load', () => resolve('settled'));
          img.addEventListener('error', () => resolve('settled'));
          setTimeout(() => resolve(img.complete ? 'settled' : 'pending'), 1000);
        });
      });
      await expect((await Promise.all(settled)).join()).to.equal('settled,pending');
    });

    it('known limit: a required field in an unchosen item still blocks the form', async () => {
      // Measured in all three engines (spec, Build results): unrendered controls stay in the form.
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-random-content mode="sequence">
            <p>Shown</p>
            <p>
              <input name="hidden-field" value="x" aria-label="hidden" /><input
                required
                aria-label="required"
              />
            </p>
          </minnow-random-content>
        </form>
      `);
      await form.querySelector<MinnowRandomContent>('minnow-random-content')!.updateComplete;
      await expect(new FormData(form).has('hidden-field')).to.equal(true);
      await expect(form.checkValidity()).to.equal(false);
    });
  });

  describe('choosing', () => {
    it('chooses at random with `random`, in document order, for count', async () => {
      // From [A..E]: 0.9 → E; from [A..D]: 0 → A; from [B..D]: 0.5 → C.
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content count="3" .random=${seq(0.9, 0, 0.5)}
          >${FIVE}</minnow-random-content
        >`,
      );
      await expect(rendered(el).join()).to.equal('A,C,E');
      await expect(el.selectedIndex).to.equal(0);
    });

    it('clamps count to the items, and reads a non-number as 1 with one warning per page', async () => {
      const big = await fixture<MinnowRandomContent>(
        html`<minnow-random-content count="9"
          ><p>A</p>
          <p>B</p></minnow-random-content
        >`,
      );
      await expect(rendered(big).join()).to.equal('A,B');
      const seen = await warnings(async () => {
        const bad = await fixture<MinnowRandomContent>(
          html`<minnow-random-content count="lots">${FIVE}</minnow-random-content>`,
        );
        await expect(rendered(bad).length).to.equal(1);
        await fixture(html`<minnow-random-content count="x"><p>A</p></minnow-random-content>`);
      });
      await expect(seen.length).to.equal(1);
    });

    it('sequence starts at the first items and next() moves on, wrapping', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content mode="sequence" count="2">${FIVE}</minnow-random-content>`,
      );
      await expect(rendered(el).join()).to.equal('A,B');
      await expect(texts(el.next()).join()).to.equal('C,D');
      await el.updateComplete;
      await expect(rendered(el).join()).to.equal('C,D');
      await expect(texts(el.next()).join()).to.equal('A,E');
      await el.updateComplete;
      // The window E, A wraps; the items still show in document order.
      await expect(rendered(el).join()).to.equal('A,E');
      await expect(el.selectedIndex).to.equal(4);
    });

    it('unique never shows the same set twice in a row; random may', async () => {
      const unique = await fixture<MinnowRandomContent>(
        html`<minnow-random-content .random=${() => 0}>${FIVE}</minnow-random-content>`,
      );
      await expect(rendered(unique).join()).to.equal('A');
      for (let i = 0; i < 4; i++) {
        const before = rendered(unique).join();
        unique.next();
        await unique.updateComplete;
        await expect(rendered(unique).join() !== before).to.equal(true);
      }
      const random = await fixture<MinnowRandomContent>(
        html`<minnow-random-content mode="random" .random=${() => 0}
          >${FIVE}</minnow-random-content
        >`,
      );
      random.next();
      await random.updateComplete;
      await expect(rendered(random).join()).to.equal('A');
    });

    it('a selected-index attribute wins over the mode; out of range warns and is ignored', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content selected-index="3" count="3">${FIVE}</minnow-random-content>`,
      );
      await expect(rendered(el).join()).to.equal('A,D,E');
      await expect(el.selectedIndex).to.equal(3);
      await expect(el.getAttribute('selected-index')).to.equal('3');
      const seen = await warnings(async () => {
        const out = await fixture<MinnowRandomContent>(
          html`<minnow-random-content mode="sequence" selected-index="7"
            >${FIVE}</minnow-random-content
          >`,
        );
        await expect(rendered(out).join()).to.equal('A');
        out.selectedIndex = -2;
        await out.updateComplete;
        await expect(rendered(out).join()).to.equal('A');
      });
      await expect(seen.length).to.equal(1);
    });

    it('setting selectedIndex shows that item, writes no attribute, and fires nothing', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content mode="sequence">${FIVE}</minnow-random-content>`,
      );
      let events = 0;
      el.addEventListener('minnow-select', () => events++);
      el.selectedIndex = 3;
      await expect(el.selectedIndex).to.equal(3);
      await el.updateComplete;
      await expect(rendered(el).join()).to.equal('D');
      await expect(el.hasAttribute('selected-index')).to.equal(false);
      el.next();
      await el.updateComplete;
      await expect(events).to.equal(0);
    });

    it('next() before the first choice does nothing', async () => {
      const el = document.createElement('minnow-random-content');
      el.innerHTML = '<p>A</p><p>B</p>';
      await expect(el.next().length).to.equal(0);
    });

    it('properties set before connection are used for the first choice', async () => {
      const el = document.createElement('minnow-random-content');
      el.innerHTML = '<p>A</p><p>B</p><p>C</p><p>D</p>';
      el.random = () => 0.99;
      el.count = 2;
      document.body.append(el);
      await el.updateComplete;
      await expect(rendered(el).join()).to.equal('C,D');
      el.remove();
    });
  });

  describe('children changing', () => {
    it('adding items keeps the choice; removing a shown item chooses again', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content mode="sequence" count="2">${FIVE}</minnow-random-content>`,
      );
      el.prepend(Object.assign(document.createElement('p'), { textContent: 'Z' }));
      await settle(el);
      await expect(rendered(el).join()).to.equal('A,B');
      // selectedIndex follows the shown items.
      await expect(el.selectedIndex).to.equal(1);
      el.items.find((item) => item.textContent === 'A')!.remove();
      await settle(el);
      // Sequence keeps B and continues from its position.
      await expect(rendered(el).join()).to.equal('B,C');
    });

    it('random modes keep the rest of the set and fill up from the others', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content count="2" .random=${() => 0}>${FIVE}</minnow-random-content>`,
      );
      await expect(rendered(el).join()).to.equal('A,B');
      el.items[0].remove();
      await settle(el);
      await expect(rendered(el).join()).to.equal('B,C');
    });

    it('keeps its choice when moved to another parent', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content .random=${() => 0.5}>${FIVE}</minnow-random-content>`,
      );
      el.random = () => 0;
      const other = document.createElement('section');
      document.body.append(other);
      other.append(el);
      await settle(el);
      await expect(rendered(el).join()).to.equal('C');
      other.remove();
    });
  });

  describe('first-choice event (decision J2)', () => {
    it('fires minnow-select once, with cause "initial", after the render that shows it', async () => {
      const el = document.createElement('minnow-random-content');
      el.innerHTML = '<p>A</p><p>B</p><p>C</p>';
      el.mode = 'sequence';
      const seen: { detail: MinnowRandomContentSelectEventDetail; assigned: string }[] = [];
      el.addEventListener('minnow-select', (event) => {
        const { detail } = event as unknown as CustomEvent<MinnowRandomContentSelectEventDetail>;
        seen.push({ detail, assigned: rendered(el).join() });
      });
      document.body.append(el);
      await el.updateComplete;
      await expect(seen.length).to.equal(1);
      await expect(seen[0].detail.cause).to.equal('initial');
      await expect(seen[0].detail.index).to.equal(0);
      await expect(texts(seen[0].detail.items).join()).to.equal('A');
      await expect(seen[0].assigned).to.equal('A');
      // Not again on reconnection.
      el.remove();
      document.body.append(el);
      await settle(el);
      await expect(seen.length).to.equal(1);
      el.remove();
    });

    it('bubbles and is composed; a listener added after updateComplete sees none', async () => {
      const wrapper = document.createElement('div');
      let bubbled = 0;
      wrapper.addEventListener('minnow-select', (event) => {
        if (event.bubbles && event.composed) bubbled++;
      });
      const el = document.createElement('minnow-random-content');
      el.innerHTML = '<p>A</p><p>B</p>';
      wrapper.append(el);
      document.body.append(wrapper);
      await el.updateComplete;
      let late = 0;
      el.addEventListener('minnow-select', () => late++);
      await settle(el);
      await expect(bubbled).to.equal(1);
      await expect(late).to.equal(0);
      wrapper.remove();
    });

    it('fires when an element with no items gains its first', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content></minnow-random-content>`,
      );
      let events = 0;
      el.addEventListener('minnow-select', () => events++);
      el.append(Object.assign(document.createElement('p'), { textContent: 'A' }));
      await settle(el);
      await expect(events).to.equal(1);
    });
  });

  describe('rotation (decision M)', () => {
    afterEach(async () => {
      await emulateMedia({ reducedMotion: 'no-preference' }).catch(() => undefined);
      await resetMouse();
    });

    /** A rotating element, `sequence` so each step is known, with an input in every item. */
    async function rotating(extra = ''): Promise<MinnowRandomContent> {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<minnow-random-content autoplay mode="sequence" ${extra}>
          <p id="a">A <input id="in-a" aria-label="a" /></p>
          <p id="b">B <input id="in-b" aria-label="b" /></p>
          <p id="c">C <input id="in-c" aria-label="c" /></p>
        </minnow-random-content>
        <input id="away" aria-label="away" />`;
      const el = wrapper.querySelector('minnow-random-content')!;
      await el.updateComplete;
      return el;
    }

    /** `minnow-select` events as "cause:items@index". */
    function record(el: MinnowRandomContent): string[] {
      const seen: string[] = [];
      el.addEventListener('minnow-select', (event) => {
        const { detail } = event as unknown as CustomEvent<MinnowRandomContentSelectEventDetail>;
        seen.push(`${detail.cause}:${texts(detail.items).join('')}@${detail.index}`);
      });
      return seen;
    }

    it('each tick shows the next set (wrapping) and fires minnow-select with cause rotation', async () => {
      const el = await rotating();
      const events = record(el);
      await expect(`${el.playing} ${el.matches(':state(playing)')}`).to.equal('true true');
      for (let i = 0; i < 3; i++) {
        el[rotationTick]();
        await settle(el);
      }
      await expect(`${rendered(el).join()} ${events.join()}`).to.equal(
        'A rotation:B@1,rotation:C@2,rotation:A@0',
      );
    });

    it('the timer moves on after interval, clamped to at least 2000 ms', async function () {
      this.timeout(6000);
      const el = await rotating();
      el.interval = 100;
      await el.updateComplete;
      await new Promise((r) => setTimeout(r, 1000));
      await expect(rendered(el).join()).to.equal('A');
      await new Promise((r) => setTimeout(r, 1300));
      await expect(rendered(el).join()).to.equal('B');
    });

    it('never rotates without autoplay, or when every item is already shown', async () => {
      const off = await fixture<MinnowRandomContent>(
        html`<minnow-random-content mode="sequence">${FIVE}</minnow-random-content>`,
      );
      off[rotationTick]();
      await settle(off);
      await expect(`${off.playing} ${rendered(off).join()}`).to.equal('false A');
      const all = await fixture<MinnowRandomContent>(
        html`<minnow-random-content autoplay count="5">${FIVE}</minnow-random-content>`,
      );
      await expect(`${all.playing} ${all.matches(':state(playing)')}`).to.equal('false false');
    });

    it('focus inside pauses rotation; it resumes when focus leaves', async () => {
      const el = await rotating();
      el.querySelector<HTMLElement>('#in-a')!.focus();
      await settle(el);
      await expect(`${el.playing} ${el.matches(':state(playing)')}`).to.equal('false false');
      el[rotationTick]();
      await settle(el);
      await expect(rendered(el).join()).to.equal('A');
      document.getElementById('away')!.focus();
      await settle(el);
      await expect(el.playing).to.equal(true);
    });

    it('hovering pauses rotation; leaving resumes it', async () => {
      await fixture(html`<link rel="stylesheet" href="/src/tokens/tokens.css" />`);
      const el = await rotating();
      const r = el.selectedItems[0].getBoundingClientRect();
      await sendMouse({
        type: 'move',
        position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
      });
      await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      await settle(el);
      await expect(el.playing).to.equal(false);
      await sendMouse({ type: 'move', position: [0, Math.round(r.bottom + 200)] });
      await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      await settle(el);
      await expect(el.playing).to.equal(true);
    });

    it('an item laid out under a pointer that stays still doesn’t pause rotation; moving it does', async () => {
      // Scrolling or a layout change puts content under a resting pointer with pointerenter and
      // :hover but no pointermove; a stale pointer position paused rotation on the docs site.
      const el = await rotating();
      const spacer = document.createElement('div');
      spacer.style.blockSize = '200px';
      el.parentElement!.before(spacer);
      await el.updateComplete;
      const r = el.selectedItems[0].getBoundingClientRect();
      const x = Math.round(r.x + 10);
      const y = Math.round(r.y + r.height / 2 - 200);
      // The pointer rests over the spacer, where the item will be once the spacer goes.
      await sendMouse({ type: 'move', position: [x, y] });
      await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      spacer.remove();
      await new Promise((f) => setTimeout(f, 150));
      await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      await settle(el);
      await expect(el.playing).to.equal(true);
      await sendMouse({ type: 'move', position: [x + 1, y] });
      await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      await settle(el);
      await expect(el.playing).to.equal(false);
    });

    it('starts paused when the user prefers reduced motion; play() starts it', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const el = await rotating();
      await expect(el.playing).to.equal(false);
      el.play();
      await el.updateComplete;
      await expect(el.playing).to.equal(true);
    });

    it('play() overrides focus and hover pausing; pause() stops it; neither fires events', async () => {
      const el = await rotating();
      const events = record(el);
      el.pause();
      await el.updateComplete;
      await expect(el.playing).to.equal(false);
      el.querySelector<HTMLElement>('#in-a')!.focus();
      el.play();
      await settle(el);
      await expect(`${el.playing} [${events.join()}]`).to.equal('true []');
      document.getElementById('away')!.focus();
      el.pause();
      await settle(el);
      await expect(el.playing).to.equal(false);
    });

    it('a hidden page pauses rotation; visible again resumes it', async () => {
      const el = await rotating();
      const hidden = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden')!;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
      await el.updateComplete;
      const paused = el.playing;
      Object.defineProperty(document, 'hidden', hidden);
      delete (document as unknown as { hidden?: boolean }).hidden;
      document.dispatchEvent(new Event('visibilitychange'));
      await el.updateComplete;
      await expect(`${paused} ${el.playing}`).to.equal('false true');
    });

    it('stops when removed or when autoplay is turned off; reconnected, it resumes', async () => {
      const el = await rotating();
      const parent = el.parentElement!;
      el.remove();
      await expect(el.playing).to.equal(false);
      parent.prepend(el);
      await settle(el);
      await expect(el.playing).to.equal(true);
      el.autoplay = false;
      await el.updateComplete;
      await expect(`${el.playing} ${el.matches(':state(playing)')}`).to.equal('false false');
    });

    it('the docs’ pause-button recipe: starts "Play" under reduced motion, keeps its label through pauses', async () => {
      // The recipe from the spec (Rotation): a button after the element, labelled from the
      // page's own choice; its starting label comes from `playing` after `updateComplete`.
      async function page(): Promise<{ el: MinnowRandomContent; button: HTMLButtonElement }> {
        const el = await rotating();
        const button = document.createElement('button');
        el.after(button);
        let on = el.playing;
        button.textContent = on ? 'Pause' : 'Play';
        button.addEventListener('click', () => {
          on = !on;
          if (on) el.play();
          else el.pause();
          button.textContent = on ? 'Pause' : 'Play';
        });
        return { el, button };
      }
      const running = await page();
      await expect(running.button.textContent).to.equal('Pause');
      running.el.querySelector<HTMLElement>('#in-a')!.focus();
      await settle(running.el);
      await expect(`${running.el.playing} ${running.button.textContent}`).to.equal('false Pause');
      running.button.click();
      await settle(running.el);
      await expect(`${running.el.playing} ${running.button.textContent}`).to.equal('false Play');
      await emulateMedia({ reducedMotion: 'reduce' });
      const reduced = await page();
      await expect(reduced.button.textContent).to.equal('Play');
      reduced.button.click();
      await settle(reduced.el);
      await expect(reduced.el.playing).to.equal(true);
    });

    it('passes axe rotating and paused', async () => {
      const el = await rotating();
      await expect(el.parentElement).to.be.accessible();
      el.pause();
      await el.updateComplete;
      await expect(el.parentElement).to.be.accessible();
    });
  });

  describe('focus when a change hides the focused item (decision C)', () => {
    async function three(markup: string): Promise<MinnowRandomContent> {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<minnow-random-content mode="sequence">${markup}</minnow-random-content><input id="away" aria-label="away" />`;
      const el = wrapper.querySelector('minnow-random-content')!;
      await el.updateComplete;
      return el;
    }

    it('selectedIndex hiding the focused item focuses the new item’s first control', async () => {
      const el = await three(
        '<p><input id="one" aria-label="one" /></p><p>Two <input id="two" aria-label="two" /></p>',
      );
      document.getElementById('one')!.focus();
      el.selectedIndex = 1;
      await settle(el);
      await expect(focused()).to.equal('two');
    });

    it('with nothing focusable in the new item, the item takes focus until it blurs (C, amended)', async () => {
      const el = await three('<p><input id="one" aria-label="one" /></p><p id="two">Two</p>');
      document.getElementById('one')!.focus();
      el.next();
      await settle(el);
      const two = document.getElementById('two')!;
      await expect(`${focused()} ${two.getAttribute('tabindex')}`).to.equal('two -1');
      await expect(el.hasAttribute('tabindex')).to.equal(false);
      document.getElementById('away')!.focus();
      await expect(two.hasAttribute('tabindex')).to.equal(false);
    });

    it('known engine behavior: a display: contents host can’t take focus', async () => {
      // Why decision C focuses the item, not the host (measured in all three engines).
      const el = await three('<p>One</p>');
      el.tabIndex = -1;
      el.focus();
      await expect(document.activeElement === el).to.equal(false);
      el.removeAttribute('tabindex');
    });

    it('removing the focused shown item focuses the next shown item’s control', async () => {
      const el = await three(
        '<p id="p1"><input id="one" aria-label="one" /></p><p><input id="two" aria-label="two" /></p>',
      );
      document.getElementById('one')!.focus();
      document.getElementById('p1')!.remove();
      await settle(el);
      await expect(focused()).to.equal('two');
    });

    it('a change with focus outside the element leaves focus where it is', async () => {
      const el = await three(
        '<p><input id="one" aria-label="one" /></p><p><input id="two" aria-label="two" /></p>',
      );
      document.getElementById('one')!.focus();
      document.getElementById('away')!.focus();
      el.next();
      await settle(el);
      await expect(focused()).to.equal('away');
    });

    it('a rotation step after play() (focus no longer pauses) also moves focus on', async () => {
      const el = await three(
        '<p><input id="one" aria-label="one" /></p><p><input id="two" aria-label="two" /></p>',
      );
      el.autoplay = true;
      el.play();
      await el.updateComplete;
      document.getElementById('one')!.focus();
      el[rotationTick]();
      await settle(el);
      await expect(focused()).to.equal('two');
    });
  });

  describe('entrance animation (Stage 6)', () => {
    let tokens: HTMLLinkElement;
    before(async () => {
      tokens = Object.assign(document.createElement('link'), {
        rel: 'stylesheet',
        href: '/src/tokens/tokens.css',
      });
      const loaded = new Promise((r) => tokens.addEventListener('load', r, { once: true }));
      document.head.append(tokens);
      await loaded;
    });
    after(() => tokens.remove());
    afterEach(async () => {
      await emulateMedia({ reducedMotion: 'no-preference' }).catch(() => undefined);
    });

    /** Items A–D, `sequence`, the given attributes; distance 10px so offsets are exact. */
    async function animated(attrs: string, item = 'p'): Promise<MinnowRandomContent> {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<minnow-random-content mode="sequence" ${attrs}
          style="--minnow-random-content-animation-distance: 10px">
          ${['A', 'B', 'C', 'D'].map((t) => `<${item} id="${t}">${t}</${item}>`).join('')}
        </minnow-random-content>`;
      const el = wrapper.querySelector('minnow-random-content')!;
      await el.updateComplete;
      return el;
    }

    /** The item's only animation, held at its start. */
    function atStart(item: Element): Animation {
      const [animation] = item.getAnimations();
      animation.pause();
      animation.currentTime = 0;
      return animation;
    }

    /** The item's computed translate as [x, y] in px (0 for none). */
    function offset(item: Element): [number, number] {
      const value = getComputedStyle(item).translate;
      if (!value || value === 'none') return [0, 0];
      const [x = '0', y = '0'] = value.split(' ');
      return [parseFloat(x), parseFloat(y)];
    }

    it('the first choice doesn’t animate; a later change fades the new item in from the tokens', async () => {
      const el = await animated('animation="fade"');
      await expect(el.selectedItems[0].getAnimations().length).to.equal(0);
      el.next();
      await el.updateComplete;
      const b = el.selectedItems[0];
      const animation = b.getAnimations()[0];
      const timing = animation.effect!.getTiming();
      await expect(`${String(timing.duration)} ${timing.easing}`).to.equal(
        `200 ${getComputedStyle(document.documentElement).getPropertyValue('--minnow-motion-easing').trim()}`,
      );
      await expect(el.matches(':state(entering)')).to.equal(true);
      atStart(b);
      await expect(getComputedStyle(b).opacity).to.equal('0');
      await expect(offset(b).join()).to.equal('0,0');
      animation.finish();
      // The `finish` event is dispatched after `finish()` returns.
      await animation.finished;
      await new Promise((r) => setTimeout(r));
      await expect(el.matches(':state(entering)')).to.equal(false);
      await expect(getComputedStyle(b).opacity).to.equal('1');
    });

    it('animation="none" (the default) never animates', async () => {
      const el = await animated('');
      el.next();
      await el.updateComplete;
      await expect(el.selectedItems[0].getAnimations().length).to.equal(0);
      await expect(el.matches(':state(entering)')).to.equal(false);
    });

    for (const [value, ltr, rtl] of [
      ['fade-up', '0,10', '0,10'],
      ['fade-down', '0,-10', '0,-10'],
      ['fade-start', '-10,0', '10,0'],
      ['fade-end', '10,0', '-10,0'],
    ] as const) {
      it(`${value} travels from the distance token, start / end following the direction`, async () => {
        const el = await animated(`animation="${value}"`);
        el.next();
        await el.updateComplete;
        atStart(el.selectedItems[0]);
        const left = offset(el.selectedItems[0]).join();
        el.setAttribute('dir', 'rtl');
        el.next();
        await el.updateComplete;
        atStart(el.selectedItems[0]);
        await expect(`${left} | ${offset(el.selectedItems[0]).join()}`).to.equal(`${ltr} | ${rtl}`);
      });
    }

    it('an inline item gets the plain fade (no travel)', async () => {
      const el = await animated('animation="fade-up"', 'span');
      el.next();
      await el.updateComplete;
      const b = el.selectedItems[0];
      atStart(b);
      await expect(`${getComputedStyle(b).opacity} ${offset(b).join()}`).to.equal('0 0,0');
    });

    it('items that stay shown don’t animate; a new change finishes running entrances', async () => {
      const el = await animated('animation="fade" count="2"');
      el.selectedIndex = 1;
      await el.updateComplete;
      const [b, c] = el.selectedItems;
      await expect(
        `${b.id}${b.getAnimations().length} ${c.id}${c.getAnimations().length}`,
      ).to.equal('B0 C1');
      const running = c.getAnimations()[0];
      el.selectedIndex = 3;
      await el.updateComplete;
      await expect(running.playState).to.equal('finished');
    });

    it('a rotation step plays it too', async () => {
      const el = await animated('animation="fade" autoplay');
      el[rotationTick]();
      await el.updateComplete;
      await expect(el.selectedItems[0].getAnimations().length).to.equal(1);
    });

    it('the duration token: a custom value is used; 0s skips the animation', async () => {
      const el = await animated('animation="fade"');
      el.style.setProperty('--minnow-random-content-animation-duration', '0.5s');
      el.next();
      await el.updateComplete;
      await expect(el.selectedItems[0].getAnimations()[0].effect!.getTiming().duration).to.equal(
        500,
      );
      el.style.setProperty('--minnow-random-content-animation-duration', '0s');
      el.next();
      await el.updateComplete;
      await expect(el.selectedItems[0].getAnimations().length).to.equal(0);
    });

    it('an easing the engine can’t parse falls back to the default', async () => {
      const el = await animated('animation="fade"');
      el.style.setProperty('--minnow-random-content-animation-easing', 'wobbly');
      el.next();
      await el.updateComplete;
      await expect(el.selectedItems[0].getAnimations()[0].effect!.getTiming().easing).to.equal(
        'linear',
      );
    });

    it('nothing enters under reduced motion', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const el = await animated('animation="fade-up"');
      el.next();
      await el.updateComplete;
      await expect(el.selectedItems[0].getAnimations().length).to.equal(0);
    });

    it('removed from the page, running animations finish and :state(entering) clears', async () => {
      const el = await animated('animation="fade"');
      el.next();
      await el.updateComplete;
      const animation = el.selectedItems[0].getAnimations()[0];
      el.remove();
      await expect(`${animation.playState} ${el.matches(':state(entering)')}`).to.equal(
        'finished false',
      );
    });

    it('draws nothing of its own: host and base are display: contents, with or without autoplay', async () => {
      const el = await animated('autoplay animation="fade"');
      await expect(
        `${getComputedStyle(el).display} ${getComputedStyle(part(el, 'base')!).display}`,
      ).to.equal('contents contents');
    });
  });

  describe('API coverage (Stage 7)', () => {
    it('unknown mode and animation read as the defaults, keep the attribute, and warn once each per page', async () => {
      resetVariantWarnings();
      const seen = await warnings(async () => {
        const el = await fixture<MinnowRandomContent>(
          html`<minnow-random-content mode="shuffle" animation="spin" .random=${() => 0}
            >${FIVE}</minnow-random-content
          >`,
        );
        await expect(el.mode).to.equal('unique');
        await expect(el.animation).to.equal('none');
        await expect(el.getAttribute('mode')).to.equal('shuffle');
        await expect(el.getAttribute('animation')).to.equal('spin');
        // Behaves as unique: next() never repeats the shown set.
        el.next();
        await el.updateComplete;
        await expect(rendered(el).join() !== 'A').to.equal(true);
        await fixture(
          html`<minnow-random-content mode="x" animation="y"><p>A</p></minnow-random-content>`,
        );
      });
      await expect(seen.length).to.equal(2);
      await expect(seen.some((w) => w.includes('mode'))).to.equal(true);
      await expect(seen.some((w) => w.includes('animation'))).to.equal(true);
      resetVariantWarnings();
    });

    it('mode and animation reflect when set from code', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content>${FIVE}</minnow-random-content>`,
      );
      el.mode = 'sequence';
      el.animation = 'fade';
      el.autoplay = true;
      await el.updateComplete;
      await expect(el.getAttribute('mode')).to.equal('sequence');
      await expect(el.getAttribute('animation')).to.equal('fade');
      await expect(el.hasAttribute('autoplay')).to.equal(true);
      el.autoplay = false;
      await el.updateComplete;
      await expect(el.hasAttribute('autoplay')).to.equal(false);
    });

    it('the hidden attribute hides the element and its items', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content hidden>${FIVE}</minnow-random-content>`,
      );
      await expect(getComputedStyle(el).display).to.equal('none');
      await expect(boxed(el).length).to.equal(0);
      el.hidden = false;
      await expect(boxed(el).length).to.equal(1);
    });

    it('a random that returns 1, a negative, or NaN is clamped to the items', async () => {
      for (const value of [1, 7, -3, Number.NaN]) {
        const el = await fixture<MinnowRandomContent>(
          html`<minnow-random-content .random=${() => value}>${FIVE}</minnow-random-content>`,
        );
        await expect(rendered(el).length).to.equal(1);
        await expect(el.selectedIndex >= 0 && el.selectedIndex < 5).to.equal(true);
      }
    });

    it('changing count, mode, or interval keeps the shown set; the next change uses them', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content mode="sequence">${FIVE}</minnow-random-content>`,
      );
      el.count = 3;
      el.interval = 3000;
      await el.updateComplete;
      await expect(rendered(el).join()).to.equal('A');
      await expect(texts(el.next()).join()).to.equal('B,C,D');
      await el.updateComplete;
      el.mode = 'unique';
      el.random = () => 0;
      await el.updateComplete;
      await expect(rendered(el).join()).to.equal('B,C,D');
      el.next();
      await el.updateComplete;
      await expect(rendered(el).join() !== 'B,C,D').to.equal(true);
    });

    it('choosing again after a shown item is removed fires nothing', async () => {
      const el = await fixture<MinnowRandomContent>(
        html`<minnow-random-content mode="sequence">${FIVE}</minnow-random-content>`,
      );
      let events = 0;
      el.addEventListener('minnow-select', () => events++);
      el.selectedItems[0].remove();
      await settle(el);
      await expect(rendered(el).join()).to.equal('B');
      await expect(events).to.equal(0);
    });

    it('minnow-select is not cancelable', async () => {
      const el = document.createElement('minnow-random-content');
      el.innerHTML = '<p>A</p><p>B</p>';
      let cancelable: boolean | undefined;
      el.addEventListener('minnow-select', (event) => {
        cancelable = event.cancelable;
        event.preventDefault();
      });
      document.body.append(el);
      await el.updateComplete;
      await expect(cancelable).to.equal(false);
      await expect(el.selectedItems.length).to.equal(1);
      el.remove();
    });

    it('passes axe with several items shown, with no items, and in every mode and animation', async () => {
      const several = await fixture<HTMLDivElement>(
        html`<div>
          <minnow-random-content count="2" mode="sequence" animation="fade-up"
            ><p><a href="#a">A</a></p>
            <p><a href="#b">B</a></p>
            <p><a href="#c">C</a></p></minnow-random-content
          >
        </div>`,
      );
      await expect(several).to.be.accessible();
      const el = several.querySelector('minnow-random-content')!;
      el.next();
      await el.updateComplete;
      // Mid-entrance.
      await expect(several).to.be.accessible();
      const empty = await fixture<HTMLDivElement>(
        html`<div><minnow-random-content></minnow-random-content></div>`,
      );
      await expect(empty).to.be.accessible();
      for (const mode of ['unique', 'random', 'sequence'] as const) {
        el.mode = mode;
        await el.updateComplete;
        await expect(several).to.be.accessible();
      }
    });
  });
});
