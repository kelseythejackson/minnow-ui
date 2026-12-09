import { html, type TemplateResult } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { MinnowTooltip } from './tooltip.js';
import '../button/button.js';
import '../checkbox/checkbox.js';
import type { MinnowButton } from '../button/button.js';
import type { MinnowCheckbox } from '../checkbox/checkbox.js';

/** The host's ElementInternals, where the role lives (private in the class). */
function internalsOf(el: MinnowTooltip): ElementInternals {
  return (el as unknown as { internals: ElementInternals }).internals;
}

/** The elements a target is described by, as ids or tag names, for readable assertions. */
function describedBy(target: Element): string[] {
  return (target.ariaDescribedByElements ?? []).map((e) => e.id || e.localName);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Whether the tooltip's popover is showing. */
const isShown = (el: MinnowTooltip) =>
  el.shadowRoot!.querySelector('[part="base"]')!.matches(':popover-open');

/** Moves the real mouse to the center of an element. */
async function hover(target: Element): Promise<void> {
  const r = target.getBoundingClientRect();
  await sendMouse({
    type: 'move',
    position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
  });
}

/** Moves the real mouse to a corner of the page, away from everything. */
const moveAway = () => sendMouse({ type: 'move', position: [700, 580] });

/**
 * Focuses an element as a keyboard user would, so it matches :focus-visible: a real Tab from a
 * temporary input placed just before it. Firefox decides :focus-visible for script focus from how
 * the previous element was focused, so a key press alone is not enough there. WebKit leaves
 * buttons out of the Tab order (CLAUDE.md section 5); there, a non-modifier key press followed by
 * script focus counts as keyboard.
 */
async function keyboardFocus(target: HTMLElement): Promise<void> {
  const sentinel = document.createElement('input');
  target.before(sentinel);
  sentinel.focus();
  await sendKeys({ press: 'Tab' });
  sentinel.remove();
  if (document.activeElement !== target) {
    await sendKeys({ press: 'ArrowDown' });
    target.focus();
  }
}

/** Records the open-contract events on a tooltip. */
function recordEvents(el: MinnowTooltip) {
  const log: string[] = [];
  for (const type of [
    'minnow-before-open',
    'minnow-before-close',
    'minnow-open',
    'minnow-close',
  ] as const) {
    // Only before-events can be cancelable; after-events never are (open contract).
    el.addEventListener(type, (e) =>
      log.push(`${type}${type.includes('before') && !e.cancelable ? '(not cancelable)' : ''}`),
    );
  }
  return log;
}

/** Waits two animation frames, so layout and anchor positioning have caught up. */
const frames = () =>
  new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(undefined))));

/**
 * Tracks document and window listeners and timers created by Minnow code (the tooltip and the
 * shared files it uses), told apart from the test's own by the call stack. Listeners count until
 * removed with the same type, function, and capture flag; timers until they run or are cleared.
 */
function trackResources() {
  const ownCode = /\/(tooltip|anchored-popup|describedby-controller|open-contract)\.ts/;
  const fromMinnow = () => ownCode.test(new Error().stack ?? '');
  const listeners: { target: string; type: string; fn: unknown; capture: boolean }[] = [];
  const timers = new Set<number>();
  const capture = (o?: boolean | AddEventListenerOptions | EventListenerOptions) =>
    typeof o === 'boolean' ? o : Boolean(o?.capture);
  const restores: (() => void)[] = [];
  for (const [name, target] of [
    ['document', document],
    ['window', window],
  ] as const) {
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    target.addEventListener = ((type: string, fn: EventListener, o?: AddEventListenerOptions) => {
      if (fromMinnow()) listeners.push({ target: name, type, fn, capture: capture(o) });
      add(type, fn, o);
    }) as typeof target.addEventListener;
    target.removeEventListener = ((type: string, fn: EventListener, o?: EventListenerOptions) => {
      const i = listeners.findIndex(
        (l) => l.target === name && l.type === type && l.fn === fn && l.capture === capture(o),
      );
      if (i >= 0) listeners.splice(i, 1);
      remove(type, fn, o);
    }) as typeof target.removeEventListener;
    restores.push(() => {
      delete (target as Partial<EventTarget>).addEventListener;
      delete (target as Partial<EventTarget>).removeEventListener;
    });
  }
  const set = window.setTimeout.bind(window);
  const clear = window.clearTimeout.bind(window);
  window.setTimeout = ((fn: () => void, ms?: number) => {
    if (!fromMinnow()) return set(fn, ms);
    const id = set(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }) as typeof window.setTimeout;
  window.clearTimeout = ((id?: number) => {
    if (id !== undefined) timers.delete(id);
    clear(id);
  }) as typeof window.clearTimeout;
  restores.push(() => {
    window.setTimeout = set;
    window.clearTimeout = clear;
  });
  return {
    /** Listeners still attached, as "target type", and the number of pending timers. */
    remaining: () => ({
      listeners: listeners.map((l) => `${l.target} ${l.type}`),
      timers: timers.size,
    }),
    restore: () => restores.forEach((r) => r()),
  };
}

/** A trigger and its tooltip, with short delays so tests run fast. */
async function setup(extra = '') {
  const wrapper = await fixture<HTMLDivElement>(html`
    <div style="padding: 80px">
      <button id="trigger">Save</button>
      <minnow-tooltip
        id="tip"
        for="trigger"
        hover-delay="50"
        close-delay="50"
        .placement=${'bottom'}
        >Saves the draft</minnow-tooltip
      >
      <input id="other" />
      ${extra}
    </div>
  `);
  const tip = wrapper.querySelector<MinnowTooltip>('#tip')!;
  await tip.updateComplete;
  return {
    wrapper,
    tip,
    trigger: wrapper.querySelector<HTMLButtonElement>('#trigger')!,
    other: wrapper.querySelector<HTMLInputElement>('#other')!,
  };
}

describe('minnow-tooltip', () => {
  afterEach(async () => {
    await resetMouse();
  });

  describe('registration', () => {
    it('registers and renders', async () => {
      const el = await fixture<MinnowTooltip>(
        html`<minnow-tooltip>Saves the draft</minnow-tooltip>`,
      );
      expect(el).to.be.instanceOf(MinnowTooltip);
      // @open-wc/semantic-dom-diff types `.equal()` as returning a Promise, so await it.
      await expect(customElements.get('minnow-tooltip')).to.equal(MinnowTooltip);
      await expect(el.shadowRoot).to.not.equal(null);
    });
  });

  describe('axe', () => {
    const triggers: [string, TemplateResult][] = [
      [
        'native button',
        html`<div>
          <button id="t">Save</button><minnow-tooltip for="t">Saves the draft</minnow-tooltip>
        </div>`,
      ],
      [
        'minnow-button',
        html`<div>
          <minnow-button id="t" label="Close"><span aria-hidden="true">×</span></minnow-button>
          <minnow-tooltip for="t">Closes the panel</minnow-tooltip>
        </div>`,
      ],
    ];

    it('passes axe closed and open, on a native button and a minnow-button trigger', async () => {
      for (const [, template] of triggers) {
        const wrapper = await fixture<HTMLDivElement>(template);
        const tip = wrapper.querySelector('minnow-tooltip')!;
        await tip.updateComplete;
        await expect(wrapper).to.be.accessible();
        tip.show();
        await tip.updateComplete;
        await expect(isShown(tip)).to.equal(true);
        await expect(wrapper).to.be.accessible();
      }
    });
  });

  // One test per row of the spec's "Roles, states, and properties" table.
  describe('roles, states, and properties table', () => {
    it('Role: tooltip on the host through ElementInternals', async () => {
      const el = await fixture<MinnowTooltip>(html`<minnow-tooltip>Tip</minnow-tooltip>`);
      await expect(internalsOf(el).role).to.equal('tooltip');
    });

    it('Name: none is set (ARIA prohibits naming a tooltip)', async () => {
      const el = await fixture<MinnowTooltip>(html`<minnow-tooltip>Tip</minnow-tooltip>`);
      await expect(internalsOf(el).ariaLabel).to.equal(null);
      await expect(internalsOf(el).ariaLabelledByElements ?? null).to.equal(null);
    });

    it('Text: the default slot holds the text inside the shadow popover', async () => {
      const el = await fixture<MinnowTooltip>(
        html`<minnow-tooltip>Saves the draft</minnow-tooltip>`,
      );
      const base = el.shadowRoot!.querySelector('[part="base"]')!;
      await expect(base.getAttribute('popover')).to.equal('manual');
      const slot = base.querySelector('slot')!;
      await expect(slot.assignedNodes().map((n) => n.textContent)).to.deep.equal([
        'Saves the draft',
      ]);
    });

    it('Description link: a native trigger references the tooltip, while closed too', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="save">Save</button
          ><minnow-tooltip id="tip" for="save">Saves the draft</minnow-tooltip>
        </div>
      `);
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await tip.updateComplete;
      await expect(tip.open).to.equal(false);
      await expect(describedBy(wrapper.querySelector('#save')!)).to.deep.equal(['tip']);
      await expect(getComputedStyle(tip).display).to.equal('none'); // the host itself is hidden
    });

    it('Description link: a minnow-button trigger links its inner button (across its shadow root)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-button id="close" label="Close"><span aria-hidden="true">×</span></minnow-button>
          <minnow-tooltip id="tip" for="close">Closes the panel</minnow-tooltip>
        </div>
      `);
      const button = wrapper.querySelector<MinnowButton>('minnow-button')!;
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await button.updateComplete;
      await tip.updateComplete;
      const inner = button.shadowRoot!.querySelector('[part="base"]')!;
      await expect(describedBy(inner)).to.deep.equal(['tip']);
      await expect(button.getAttributeNames().filter((n) => n.startsWith('aria-'))).to.deep.equal(
        [],
      );
    });

    it('Description link: present while open and kept after closing (native and minnow-button)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="save">Save</button>
          <minnow-tooltip id="tip-a" for="save">Saves the draft</minnow-tooltip>
          <minnow-button id="close" label="Close"><span aria-hidden="true">×</span></minnow-button>
          <minnow-tooltip id="tip-b" for="close">Closes the panel</minnow-tooltip>
        </div>
      `);
      const [a, b] = [...wrapper.querySelectorAll('minnow-tooltip')];
      const button = wrapper.querySelector<MinnowButton>('minnow-button')!;
      await button.updateComplete;
      await Promise.all([a.updateComplete, b.updateComplete]);
      const targets = [
        wrapper.querySelector('#save')!,
        button.shadowRoot!.querySelector('[part="base"]')!,
      ];
      for (const [tip, target, id] of [
        [a, targets[0], 'tip-a'],
        [b, targets[1], 'tip-b'],
      ] as const) {
        tip.show();
        await tip.updateComplete;
        await expect([tip.open, describedBy(target)]).to.deep.equal([true, [id]]);
        tip.hide();
        await tip.updateComplete;
        // Spec: set whether or not the tooltip is visible, so it is kept when closed.
        await expect([tip.open, describedBy(target)]).to.deep.equal([false, [id]]);
      }
    });

    it('Description link: a minnow-checkbox trigger links its inner input', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-checkbox id="terms">Accept</minnow-checkbox>
          <minnow-tooltip id="tip" for="terms">Required to continue</minnow-tooltip>
        </div>
      `);
      const checkbox = wrapper.querySelector<MinnowCheckbox>('minnow-checkbox')!;
      await checkbox.updateComplete;
      await wrapper.querySelector('minnow-tooltip')!.updateComplete;
      const input = checkbox.shadowRoot!.querySelector('[part="control"]')!;
      await expect(describedBy(input)).to.deep.equal(['tip']);
    });

    it("Description link: keeps the author's existing descriptions and removes only its own", async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="del" aria-describedby="hint">Delete</button>
          <p id="hint">Cannot be undone.</p>
          <minnow-tooltip id="tip" for="del">Deletes the file</minnow-tooltip>
        </div>
      `);
      const button = wrapper.querySelector('#del')!;
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await tip.updateComplete;
      await expect(describedBy(button)).to.deep.equal(['hint', 'tip']);
      tip.remove();
      await expect(describedBy(button)).to.deep.equal(['hint']);
    });

    it('Description link: follows trigger changes; the trigger property wins over for', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="one">One</button><button id="two">Two</button
          ><button id="three">Three</button>
          <minnow-tooltip id="tip" for="one">Tip</minnow-tooltip>
        </div>
      `);
      const tip = wrapper.querySelector('minnow-tooltip')!;
      const [one, two, three] = ['#one', '#two', '#three'].map((s) => wrapper.querySelector(s)!);
      await tip.updateComplete;
      await expect([describedBy(one), describedBy(two)]).to.deep.equal([['tip'], []]);
      tip.htmlFor = 'two';
      await tip.updateComplete;
      await expect([describedBy(one), describedBy(two)]).to.deep.equal([[], ['tip']]);
      tip.trigger = three;
      await tip.updateComplete;
      await expect(tip.trigger === three).to.equal(true);
      await expect([describedBy(two), describedBy(three)]).to.deep.equal([[], ['tip']]);
    });

    it('Description link: no trigger, no link; an unknown id resolves to null', async () => {
      const el = await fixture<MinnowTooltip>(
        html`<minnow-tooltip for="missing">Tip</minnow-tooltip>`,
      );
      await expect(el.trigger).to.equal(null);
    });

    it('Visibility: the popover is hidden while closed', async () => {
      const el = await fixture<MinnowTooltip>(html`<minnow-tooltip>Tip</minnow-tooltip>`);
      const base = el.shadowRoot!.querySelector('[part="base"]')!;
      await expect(base.matches(':popover-open')).to.equal(false);
    });

    it('Host semantics: never sprouts role or aria-* attributes on the tooltip host', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div><button id="b">B</button><minnow-tooltip for="b">Tip</minnow-tooltip></div>
      `);
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await tip.updateComplete;
      const sprouted = tip.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(sprouted).to.deep.equal([]);
    });
  });

  // One test per row of the spec's keyboard table, with real key events.
  describe('keyboard table', () => {
    it('Tab to the trigger: keyboard focus opens it; focus stays on the trigger', async () => {
      const { tip, trigger, other } = await setup();
      other.focus();
      await sendKeys({ press: 'Shift+Tab' });
      if (document.activeElement !== trigger) {
        // WebKit leaves buttons out of the Tab order: a key press then focus counts as keyboard.
        await keyboardFocus(trigger);
      }
      await tip.updateComplete;
      await expect(isShown(tip)).to.equal(true);
      await expect(document.activeElement === trigger).to.equal(true);
    });

    it('Tab away: blur closes a focus-opened tooltip at once', async () => {
      const { tip, trigger, other } = await setup();
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await expect(tip.open).to.equal(true);
      other.focus();
      await tip.updateComplete;
      await expect([tip.open, isShown(tip)]).to.deep.equal([false, false]);
    });

    it('Escape dismisses without moving focus; it does not reopen until focus leaves and returns', async () => {
      const { tip, trigger, other } = await setup();
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await sendKeys({ press: 'Escape' });
      await expect(tip.open).to.equal(false);
      await expect(document.activeElement === trigger).to.equal(true);
      trigger.focus(); // already focused: no focus events, no reopen
      await expect(tip.open).to.equal(false);
      other.focus();
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await expect(tip.open).to.equal(true);
    });

    it('Escape dismisses a hover-opened tooltip without moving the pointer', async () => {
      const { tip, trigger } = await setup();
      await hover(trigger);
      await wait(120);
      await expect(tip.open).to.equal(true);
      await sendKeys({ press: 'Escape' });
      await expect(tip.open).to.equal(false);
      await wait(120);
      await expect(tip.open).to.equal(false); // the pointer is still there; no reopen
    });

    it('Tab to a minnow-button trigger: opens it; focus stays in the trigger', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="padding: 80px">
          <minnow-button id="t">Save</minnow-button>
          <minnow-tooltip for="t">Saves the draft</minnow-tooltip>
        </div>
      `);
      const button = wrapper.querySelector<MinnowButton>('minnow-button')!;
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await button.updateComplete;
      await keyboardFocus(button);
      await tip.updateComplete;
      await expect(isShown(tip)).to.equal(true);
      await expect(document.activeElement === button).to.equal(true);
      await expect(button.shadowRoot!.activeElement?.getAttribute('part')).to.equal('base');
    });

    it('Tab away with the pointer over the tooltip: it stays until the pointer leaves', async () => {
      const { tip, trigger, other } = await setup();
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await hover(tip.shadowRoot!.querySelector('[part="base"]')!);
      other.focus();
      await wait(100);
      await expect(tip.open).to.equal(true);
      await moveAway();
      await wait(100);
      await expect(tip.open).to.equal(false);
    });

    it('Escape is consumed: listeners on the trigger, body, document, and window do not see it', async () => {
      const { tip, trigger } = await setup();
      const seen: string[] = [];
      const record = (where: string) => (e: Event) => {
        if ((e as KeyboardEvent).key === 'Escape') seen.push(where);
      };
      const listeners: [EventTarget, string, EventListener][] = [
        [trigger, 'trigger', record('trigger')],
        [document.body, 'body', record('body')],
        [document, 'document', record('document')],
        [window, 'window', record('window')],
      ];
      for (const [target, , fn] of listeners) target.addEventListener('keydown', fn);
      try {
        await keyboardFocus(trigger);
        await tip.updateComplete;
        await sendKeys({ press: 'Escape' });
        await expect([tip.open, seen]).to.deep.equal([false, []]);
        await sendKeys({ press: 'Escape' }); // closed: Escape is left alone
        await expect(seen).to.deep.equal(['trigger', 'body', 'document', 'window']);
      } finally {
        for (const [target, , fn] of listeners) target.removeEventListener('keydown', fn);
      }
    });
  });

  describe('behavior rules', () => {
    it('B1: hover opens after the hover delay, not before', async () => {
      const { tip, trigger } = await setup();
      tip.hoverDelay = 300;
      await hover(trigger);
      await wait(100);
      await expect(tip.open).to.equal(false);
      await wait(350);
      await expect(tip.open).to.equal(true);
    });

    it('B1: the default hover delay is 500 ms; keyboard focus 0 ms; close grace 150 ms', async () => {
      const el = await fixture<MinnowTooltip>(html`<minnow-tooltip>Tip</minnow-tooltip>`);
      await expect([el.hoverDelay, el.focusDelay, el.closeDelay]).to.deep.equal([500, 0, 150]);
      el.setAttribute('hover-delay', '900');
      await expect(el.hoverDelay).to.equal(900);
    });

    it('B2: a mouse click that focuses the trigger does not open it (not :focus-visible)', async () => {
      const { tip, trigger } = await setup();
      tip.hoverDelay = 100000; // isolate focus from hover
      await hover(trigger);
      await sendMouse({
        type: 'click',
        position: (() => {
          const r = trigger.getBoundingClientRect();
          return [Math.round(r.x + 5), Math.round(r.y + 5)] as [number, number];
        })(),
      });
      await wait(60);
      await expect(tip.open).to.equal(false);
    });

    it('B3: the pointer can move from the trigger onto the tooltip without it closing', async () => {
      const { tip, trigger } = await setup();
      await hover(trigger);
      await wait(120);
      await expect(tip.open).to.equal(true);
      await hover(tip.shadowRoot!.querySelector('[part="base"]')!);
      await wait(200);
      await expect(tip.open).to.equal(true);
    });

    it('B4: leaving both trigger and tooltip closes it after the close delay', async () => {
      const { tip, trigger } = await setup();
      await hover(trigger);
      await wait(120);
      await moveAway();
      await expect(tip.open).to.equal(true); // still within the grace period
      await wait(150);
      await expect(tip.open).to.equal(false);
    });

    it('B4: keyboard focus keeps it open when the pointer leaves', async () => {
      const { tip, trigger } = await setup();
      await keyboardFocus(trigger);
      await hover(trigger);
      await moveAway();
      await wait(150);
      await expect(tip.open).to.equal(true);
    });

    it('B6: it stays open with no timeout: no timer is pending while it is open', async () => {
      const { tip, trigger } = await setup();
      const tracker = trackResources();
      try {
        await keyboardFocus(trigger);
        await tip.updateComplete;
        await expect(tracker.remaining().timers).to.equal(0);
        await wait(200);
        await expect(tip.open).to.equal(true);
      } finally {
        tracker.restore();
      }
    });

    it('B8: a touch pointer does not open it', async () => {
      const { tip, trigger } = await setup();
      trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
      await wait(120);
      await expect(tip.open).to.equal(false);
    });

    it('B9: opening a tooltip closes any other at once', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="padding: 80px">
          <button id="a">A</button
          ><minnow-tooltip id="ta" for="a" hover-delay="0">Tip A</minnow-tooltip>
          <button id="b">B</button
          ><minnow-tooltip id="tb" for="b" hover-delay="0">Tip B</minnow-tooltip>
        </div>
      `);
      const [ta, tb] = [...wrapper.querySelectorAll('minnow-tooltip')];
      await keyboardFocus(wrapper.querySelector<HTMLButtonElement>('#a')!);
      await expect([ta.open, tb.open]).to.deep.equal([true, false]);
      await keyboardFocus(wrapper.querySelector<HTMLButtonElement>('#b')!);
      await expect([ta.open, tb.open]).to.deep.equal([false, true]);
      tb.show();
      ta.show(); // programmatic too: still one at a time
      await ta.updateComplete;
      await expect([ta.open, tb.open]).to.deep.equal([true, false]);
    });

    it('B10: closes when the trigger is removed or disabled', async () => {
      const { tip, trigger } = await setup();
      tip.show();
      await tip.updateComplete;
      trigger.disabled = true;
      await wait(20);
      await expect(tip.open).to.equal(false);
      trigger.disabled = false;
      tip.show();
      await tip.updateComplete;
      trigger.remove();
      await wait(20);
      await expect(tip.open).to.equal(false);
    });

    it('focus never moves to the tooltip', async () => {
      const { tip, trigger } = await setup();
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await sendKeys({ press: 'Tab' });
      await expect(
        document.activeElement === tip || tip.shadowRoot!.activeElement !== null,
      ).to.equal(false);
    });

    it('Escape inside a modal dialog closes the tooltip but not the dialog', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <dialog id="dlg">
            <button id="in-dialog">Save</button>
            <minnow-tooltip for="in-dialog">Saves the draft</minnow-tooltip>
          </dialog>
        </div>
      `);
      const dialog = wrapper.querySelector('dialog')!;
      dialog.showModal();
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await keyboardFocus(wrapper.querySelector<HTMLButtonElement>('#in-dialog')!);
      await tip.updateComplete;
      await expect(tip.open).to.equal(true);
      await sendKeys({ press: 'Escape' });
      await expect([tip.open, dialog.open]).to.deep.equal([false, true]);
      await sendKeys({ press: 'Escape' }); // with no tooltip open, Escape reaches the dialog
      await expect(dialog.open).to.equal(false);
    });

    it('B2: keyboard focus opens it after the focus delay, not before', async () => {
      const { tip, trigger } = await setup();
      tip.focusDelay = 80;
      await keyboardFocus(trigger);
      await expect(tip.open).to.equal(false);
      await wait(130);
      await expect(tip.open).to.equal(true);
    });

    it('B4: blur closes it when the pointer is not over the trigger or tooltip', async () => {
      const { tip, trigger, other } = await setup();
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await expect(tip.open).to.equal(true);
      other.focus();
      await expect(tip.open).to.equal(false);
    });

    it('B7: does not close on scroll and follows the trigger', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="block-size: 200px; overflow: auto; margin: 100px 200px">
          <div style="block-size: 60px"></div>
          <button id="t">Save</button>
          <minnow-tooltip for="t" placement="end">Saves the draft</minnow-tooltip>
          <div style="block-size: 1000px"></div>
        </div>
      `);
      const tip = wrapper.querySelector('minnow-tooltip')!;
      const trigger = wrapper.querySelector('button')!;
      tip.show();
      await tip.updateComplete;
      const base = tip.shadowRoot!.querySelector('[part="base"]')!;
      const offset = () =>
        Math.round(base.getBoundingClientRect().top - trigger.getBoundingClientRect().top);
      const before = offset();
      wrapper.scrollTop = 40;
      await frames();
      await expect([tip.open, offset()]).to.deep.equal([true, before]);
    });

    // Known defect (spec, Risks): Firefox and WebKit report position-visibility support but keep
    // showing a popover whose anchor is clipped by its scroll container. This asserts B7 in
    // Chromium and the defect elsewhere, so a fix is noticed.
    it('B7: while the trigger is scrolled out of view, it is not shown (Chromium; known defect in Firefox and WebKit); it returns', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="block-size: 200px; overflow: auto; margin: 100px 200px">
          <div style="block-size: 60px"></div>
          <button id="t">Save</button>
          <minnow-tooltip for="t" placement="end">Saves the draft</minnow-tooltip>
          <div style="block-size: 1000px"></div>
        </div>
      `);
      const tip = wrapper.querySelector('minnow-tooltip')!;
      tip.show();
      await tip.updateComplete;
      const base = tip.shadowRoot!.querySelector('[part="base"]')!;
      const hitsTooltip = () => {
        const r = base.getBoundingClientRect();
        return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === tip;
      };
      await expect(hitsTooltip()).to.equal(true);
      wrapper.scrollTop = 100; // trigger clipped by the scroll container, still in the viewport
      await frames();
      const chromium = navigator.userAgent.includes('Chrome');
      await expect([tip.open, hitsTooltip()]).to.deep.equal([true, !chromium]);
      wrapper.scrollTop = 0;
      await frames();
      await expect(hitsTooltip()).to.equal(true);
    });
  });

  describe('open contract', () => {
    it('hover and focus are user actions: the events fire (decision F)', async () => {
      const { tip, trigger } = await setup();
      const log = recordEvents(tip);
      await hover(trigger);
      await wait(120);
      await moveAway();
      await wait(150);
      await expect(log).to.deep.equal([
        'minnow-before-open',
        'minnow-open',
        'minnow-before-close',
        'minnow-close',
      ]);
    });

    it('Escape fires a non-cancelable minnow-before-close, and canceling cannot stop it (decision G)', async () => {
      const { tip, trigger } = await setup();
      const log = recordEvents(tip);
      tip.addEventListener('minnow-before-close', (e) => e.preventDefault());
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await sendKeys({ press: 'Escape' });
      await expect(tip.open).to.equal(false);
      await expect(log).to.deep.equal([
        'minnow-before-open',
        'minnow-open',
        'minnow-before-close(not cancelable)',
        'minnow-close',
      ]);
    });

    it('canceling minnow-before-close keeps it open for pointer leave and blur', async () => {
      const { tip, trigger, other } = await setup();
      tip.addEventListener('minnow-before-close', (e) => e.preventDefault());
      await keyboardFocus(trigger);
      await tip.updateComplete;
      other.focus();
      await expect(tip.open).to.equal(true);
    });

    it('canceling minnow-before-open keeps it closed', async () => {
      const { tip, trigger } = await setup();
      tip.addEventListener('minnow-before-open', (e) => e.preventDefault());
      await keyboardFocus(trigger);
      await expect(tip.open).to.equal(false);
    });

    it('open in code and the methods fire nothing; show() needs a trigger', async () => {
      const { tip } = await setup();
      const log = recordEvents(tip);
      tip.show();
      await tip.updateComplete;
      await expect(isShown(tip)).to.equal(true);
      tip.hide();
      tip.toggle();
      tip.open = false;
      await tip.updateComplete;
      await expect(log).to.deep.equal([]);
      const loose = await fixture<MinnowTooltip>(html`<minnow-tooltip>No trigger</minnow-tooltip>`);
      loose.show();
      loose.open = true;
      await loose.updateComplete;
      await expect(loose.open).to.equal(false);
    });

    it('open reflects to the attribute', async () => {
      const { tip } = await setup();
      tip.show();
      await tip.updateComplete;
      await expect(tip.hasAttribute('open')).to.equal(true);
    });

    it('Rule 2: minnow-open fires once it is shown and positioned; minnow-close once hidden', async () => {
      const { tip, trigger, other } = await setup();
      const seen: string[] = [];
      tip.addEventListener('minnow-open', () => {
        const [t, b] = [trigger, tip.shadowRoot!.querySelector('[part="base"]')!].map((e) =>
          e.getBoundingClientRect(),
        );
        // The 4px offset needs the token sheet (styling tests); here, just below the trigger.
        const gap = Math.round(b.top - t.bottom);
        seen.push(`open shown=${isShown(tip)} below=${gap >= 0 && gap <= 4}`);
      });
      tip.addEventListener('minnow-close', () => seen.push(`close shown=${isShown(tip)}`));
      await keyboardFocus(trigger);
      other.focus();
      await expect(seen).to.deep.equal(['open shown=true below=true', 'close shown=false']);
    });

    it('Rule 6: without a trigger, toggle() and toggle(true) return false and it stays closed', async () => {
      const loose = await fixture<MinnowTooltip>(html`<minnow-tooltip>No trigger</minnow-tooltip>`);
      await expect([loose.toggle(), loose.toggle(true)]).to.deep.equal([false, false]);
      await loose.updateComplete;
      await expect([loose.open, loose.hasAttribute('open')]).to.deep.equal([false, false]);
    });

    it('Rule 6: toggle(force) sets the state without events and returns it', async () => {
      const { tip } = await setup();
      const log = recordEvents(tip);
      await expect([
        tip.toggle(true),
        tip.toggle(true),
        tip.toggle(),
        tip.toggle(false),
      ]).to.deep.equal([true, true, false, false]);
      await expect(tip.toggle()).to.equal(true);
      await tip.updateComplete;
      await expect([isShown(tip), log]).to.deep.equal([true, []]);
    });

    it('Rule 5: focus is never inside the tooltip, so closing never moves focus', async () => {
      const { tip, trigger } = await setup();
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await sendKeys({ press: 'Escape' });
      await expect(document.activeElement === trigger).to.equal(true);
    });
  });

  describe('listeners and timers', () => {
    it('the document Escape listener exists only while open', async () => {
      const { tip, trigger } = await setup();
      const escape = () => {
        const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        document.body.dispatchEvent(e);
        return e.defaultPrevented;
      };
      await expect(escape()).to.equal(false); // closed: Escape is left alone
      await keyboardFocus(trigger);
      await tip.updateComplete;
      await expect(escape()).to.equal(true);
      await expect(escape()).to.equal(false); // closed again: listener removed
    });

    it('removing an open tooltip, or one with a pending open, leaves nothing running', async () => {
      const { tip, trigger, wrapper } = await setup();
      tip.hoverDelay = 100;
      await hover(trigger);
      tip.remove(); // pending open timer
      await wait(150);
      await expect(tip.open).to.equal(false);
      wrapper.append(tip);
      tip.show();
      await tip.updateComplete;
      tip.remove(); // open: document listener and observer removed
      const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      document.body.dispatchEvent(e);
      await expect(e.defaultPrevented).to.equal(false);
    });

    it('after each kind of close, no document or window listeners and no timers remain', async () => {
      const { tip, trigger, other } = await setup();
      const tracker = trackResources();
      try {
        // Hover open, pointer-leave close.
        await hover(trigger);
        await wait(120);
        await expect(tip.open).to.equal(true);
        await expect(tracker.remaining().listeners).to.deep.equal(['document keydown']);
        await moveAway();
        await wait(120);
        await expect(tip.open).to.equal(false);
        await expect(tracker.remaining()).to.deep.equal({ listeners: [], timers: 0 });
        // Keyboard open, blur close.
        await keyboardFocus(trigger);
        other.focus();
        await expect(tracker.remaining()).to.deep.equal({ listeners: [], timers: 0 });
        // Keyboard open, Escape close.
        await keyboardFocus(trigger);
        await sendKeys({ press: 'Escape' });
        await expect(tracker.remaining()).to.deep.equal({ listeners: [], timers: 0 });
      } finally {
        tracker.restore();
      }
    });

    it('after removal from the DOM (open, opening, or closing), nothing remains', async () => {
      const tracker = trackResources();
      try {
        for (const state of ['open', 'pending open', 'pending close']) {
          const { tip, trigger, wrapper } = await setup();
          if (state === 'pending open') tip.hoverDelay = 10000;
          await hover(trigger);
          await frames(); // pointerenter is delivered after sendMouse resolves
          if (state !== 'pending open') await wait(120);
          if (state === 'pending close') await moveAway();
          const running = tracker.remaining();
          expect(running.listeners.length + running.timers).to.be.above(0);
          tip.remove();
          await expect([state, tracker.remaining()]).to.deep.equal([
            state,
            { listeners: [], timers: 0 },
          ]);
          await resetMouse();
          wrapper.remove(); // each setup() uses id="trigger"; keep ids unique
        }
      } finally {
        tracker.restore();
      }
    });
  });

  describe('positioning', () => {
    it('is in the top layer: above a maximum z-index overlay and not clipped by overflow', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <div style="overflow: hidden; inline-size: 80px; block-size: 30px; margin: 120px">
            <button id="t">Save</button>
            <minnow-tooltip for="t">Saves the draft to your account</minnow-tooltip>
          </div>
          <div style="position: fixed; inset: 0; z-index: 2147483647"></div>
        </div>
      `);
      const tip = wrapper.querySelector('minnow-tooltip')!;
      tip.show();
      await tip.updateComplete;
      const base = tip.shadowRoot!.querySelector('[part="base"]')!;
      const r = base.getBoundingClientRect();
      await expect(base.matches(':popover-open')).to.equal(true);
      expect(r.width).to.be.above(80); // wider than its clipping ancestor
      await expect(
        document.elementFromPoint(r.x + r.width - 2, r.y + r.height / 2) === tip,
      ).to.equal(true);
    });

    it('anchors to a trigger inside another shadow root (minnow-button)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="padding: 80px">
          <minnow-button id="t">Save</minnow-button>
          <minnow-tooltip for="t" placement="bottom">Saves the draft</minnow-tooltip>
        </div>
      `);
      const button = wrapper.querySelector<MinnowButton>('minnow-button')!;
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await button.updateComplete;
      tip.show();
      await tip.updateComplete;
      const t = button.getBoundingClientRect();
      const b = tip.shadowRoot!.querySelector('[part="base"]')!.getBoundingClientRect();
      // Offset fallback var(--minnow-space-1) is undefined without the token sheet: no margin.
      expect(Math.round(b.top - t.bottom)).to.be.within(0, 4);
      expect(Math.abs(t.left + t.width / 2 - (b.left + b.width / 2))).to.be.below(1);
    });

    it('points at the control, not a host stretched wider than it', async () => {
      // A flex column stretches its items: the host is 400px, its <button> keeps its own width
      // (found on the docs site with an icon-only Menu Button).
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="display: flex; flex-direction: column; inline-size: 400px; padding: 80px">
          <minnow-button id="t">Save</minnow-button>
          <minnow-tooltip for="t" placement="bottom">Saves the draft</minnow-tooltip>
        </div>
      `);
      const host = wrapper.querySelector<MinnowButton>('minnow-button')!;
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await host.updateComplete;
      const control = host.shadowRoot!.querySelector('button')!.getBoundingClientRect();
      await expect(Math.round(host.getBoundingClientRect().width)).to.equal(400);
      expect(control.width).to.be.below(200);
      tip.show();
      await tip.updateComplete;
      const b = tip.shadowRoot!.querySelector('[part="base"]')!.getBoundingClientRect();
      expect(Math.abs(control.left + control.width / 2 - (b.left + b.width / 2))).to.be.below(1);
    });
  });

  describe('styling', () => {
    // Components read semantic tokens as fallbacks, so the test page needs the token sheet.
    before(async () => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/tokens/tokens.css';
      const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
      document.head.append(link);
      await loaded;
      // Transitions would make color reads depend on timing; the reduced-motion tests check
      // the real token values through prefers-reduced-motion.
      const still = document.createElement('style');
      still.textContent =
        ':root { --minnow-motion-duration-short: 0s; --minnow-motion-duration-medium: 0s; }';
      document.head.append(still);
    });

    afterEach(async () => {
      await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
        () => undefined,
      );
    });

    /** WCAG 2.x contrast ratio between two computed colors. */
    function contrast(a: string, b: string): number {
      const lum = (c: string) => {
        const [r, g, bl] = (c.match(/[\d.]+/g) ?? [])
          .slice(0, 3)
          .map(Number)
          .map((v) => {
            const x = v / 255;
            return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
      };
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    }

    const base = (el: MinnowTooltip) => el.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;
    const rect = (el: Element) => el.getBoundingClientRect();

    /** An open tooltip on a trigger placed in the middle of the viewport. */
    async function openTip(placement = 'top', dir = 'ltr', text = 'Saves the draft') {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div
          dir=${dir}
          style="position: fixed; inset-block-start: 250px; inset-inline-start: 300px"
        >
          <button id="t">Save</button>
          <minnow-tooltip for="t" placement=${placement}>${text}</minnow-tooltip>
        </div>
      `);
      const tip = wrapper.querySelector('minnow-tooltip')!;
      tip.show();
      await tip.updateComplete;
      return { tip, trigger: wrapper.querySelector('button')! };
    }

    it('reads its tokens with semantic fallbacks', async () => {
      const { tip } = await openTip();
      const cs = getComputedStyle(base(tip));
      await expect([
        cs.backgroundColor,
        cs.color,
        cs.borderTopWidth,
        cs.borderTopStyle,
        cs.borderTopColor,
        cs.borderTopLeftRadius,
        cs.paddingTop,
        cs.paddingLeft,
        cs.maxWidth,
      ]).to.deep.equal([
        'rgb(29, 33, 32)',
        'rgb(255, 255, 255)',
        '1px',
        'solid',
        'rgb(29, 33, 32)',
        '6px',
        '4px',
        '8px',
        '320px',
      ]);
      await expect(cs.boxShadow).to.not.equal('none');
    });

    it('component tokens override the defaults', async () => {
      const { tip } = await openTip();
      tip.style.setProperty('--minnow-tooltip-bg', 'rgb(1, 2, 3)');
      tip.style.setProperty('--minnow-tooltip-max-inline-size', '100px');
      await expect(getComputedStyle(base(tip)).backgroundColor).to.equal('rgb(1, 2, 3)');
      await expect(getComputedStyle(base(tip)).maxWidth).to.equal('100px');
    });

    it('text meets 4.5:1 on its background; the border meets 3:1 against the page', async () => {
      const { tip } = await openTip();
      const cs = getComputedStyle(base(tip));
      expect(contrast(cs.color, cs.backgroundColor)).to.be.at.least(4.5);
      expect(contrast(cs.borderTopColor, 'rgb(255, 255, 255)')).to.be.at.least(3);
    });

    it('sits above the trigger by the offset, centered on it (top)', async () => {
      const { tip, trigger } = await openTip();
      const [t, b] = [rect(trigger), rect(base(tip))];
      await expect(Math.round(t.top - b.bottom)).to.equal(4);
      expect(Math.abs(t.left + t.width / 2 - (b.left + b.width / 2))).to.be.below(1);
    });

    it('each placement puts it on that side, with the offset', async () => {
      const gaps: Record<string, number> = {};
      for (const placement of ['bottom', 'start', 'end']) {
        const { tip, trigger } = await openTip(placement);
        const [t, b] = [rect(trigger), rect(base(tip))];
        gaps[placement] = Math.round(
          placement === 'bottom'
            ? b.top - t.bottom
            : placement === 'start'
              ? t.left - b.right
              : b.left - t.right,
        );
        tip.hide();
      }
      await expect(gaps).to.deep.equal({ bottom: 4, start: 4, end: 4 });
    });

    it('RTL page: end is on the left', async () => {
      document.documentElement.dir = 'rtl';
      try {
        const { tip, trigger } = await openTip('end', 'rtl');
        await expect(Math.round(rect(trigger).left - rect(base(tip)).right)).to.equal(4);
      } finally {
        document.documentElement.removeAttribute('dir');
      }
    });

    // Known Firefox defect (spec, Risks): in an RTL section of an LTR page, Firefox places an
    // anchored popover mirrored to the far side. This asserts the defect in Firefox so a fix is
    // noticed; Chromium and WebKit must place it correctly.
    it('RTL section in an LTR page: correct in Chromium and WebKit; known defect in Firefox', async () => {
      const { tip, trigger } = await openTip('end', 'rtl');
      const gap = Math.round(rect(trigger).left - rect(base(tip)).right);
      if (navigator.userAgent.includes('Firefox')) {
        await expect(gap).to.not.equal(4);
      } else {
        await expect(gap).to.equal(4);
      }
    });

    it('flips below the trigger when there is no room above', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="position: fixed; inset-block-start: 0; inset-inline-start: 300px">
          <button id="t">Save</button>
          <minnow-tooltip for="t">Saves the draft</minnow-tooltip>
        </div>
      `);
      const tip = wrapper.querySelector('minnow-tooltip')!;
      tip.show();
      await tip.updateComplete;
      const [t, b] = [rect(wrapper.querySelector('button')!), rect(base(tip))];
      await expect(Math.round(b.top - t.bottom)).to.equal(4);
    });

    it('wraps long text at the maximum inline size (reflow)', async () => {
      const { tip } = await openTip('top', 'ltr', 'word '.repeat(80));
      const b = rect(base(tip));
      expect(b.width).to.be.at.most(320);
      expect(b.height).to.be.above(40);
    });

    it('reduced motion: no transitions or animations', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const { tip } = await openTip();
      const cs = getComputedStyle(base(tip));
      await expect([cs.transitionDuration, cs.animationName]).to.deep.equal(['0s', 'none']);
    });

    it('forced colors: Canvas and CanvasText, border kept, no shadow', async () => {
      const supported = await emulateMedia({ forcedColors: 'active' }).then(
        () => true,
        () => false,
      );
      if (!supported || !matchMedia('(forced-colors: active)').matches) return;
      const { tip } = await openTip();
      const cs = getComputedStyle(base(tip));
      await expect(cs.boxShadow).to.equal('none');
      await expect(cs.borderTopWidth).to.equal('1px');
      await expect(cs.borderTopColor).to.equal(cs.color);
    });
  });
});
