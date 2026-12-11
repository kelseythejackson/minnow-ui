import { html, nothing } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import {
  emulateMedia,
  resetMouse,
  sendKeys,
  sendMouse,
  setViewport,
} from '@web/test-runner-commands';
import { MinnowPopover, type MinnowPopoverOpenEventDetail } from './popover.js';
import { PLACEMENT_SIDES } from '../../internal/anchored-popup.js';
import '../button/button.js';
import '../select/select.js';
import type { MinnowButton } from '../button/button.js';

/** Plain filler buttons, styled from tokens: Playwright's Linux WebKit draws a native button in a
 * dark scheme as white on light gray, which fails axe (CLAUDE.md section 5, Linux). */
const FILLER_BUTTONS = `button {
  color: var(--minnow-color-text, CanvasText);
  background: var(--minnow-color-surface, Canvas);
  border: 1px solid currentColor;
}`;

function fillerButtonStyle(): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = FILLER_BUTTONS;
  return style;
}

/** The popover's shadow `<dialog>`. */
const baseOf = (el: MinnowPopover) => el.shadowRoot!.querySelector('[part="base"]')!;

/** Whether the panel is showing in the top layer. */
const isShown = (el: MinnowPopover) => baseOf(el).matches(':popover-open');

/** The elements a target controls, as ids or tag names, for readable assertions. */
const controls = (target: Element) =>
  (target.ariaControlsElements ?? []).map((e) => e.id || e.localName);

/** Collects `console.warn` calls while `run` executes, then restores it. */
async function captureWarnings(run: () => Promise<void>): Promise<string[]> {
  const warnings: string[] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => warnings.push(String(args[0]));
  try {
    await run();
  } finally {
    console.warn = original;
  }
  return warnings;
}

const nextTask = () => new Promise((r) => setTimeout(r));

describe('minnow-popover', () => {
  describe('scaffold', () => {
    it('registers, renders its parts closed, and takes its defaults', async () => {
      const el = await fixture<MinnowPopover>(
        html`<minnow-popover
          ><h2 slot="heading">Filter</h2>
          Content</minnow-popover
        >`,
      );
      expect(el).to.be.instanceOf(MinnowPopover);
      await expect(customElements.get('minnow-popover')).to.equal(MinnowPopover);
      const parts = [...el.shadowRoot!.querySelectorAll('[part]')].map((n) =>
        n.getAttribute('part'),
      );
      await expect(parts).to.deep.equal(['base', 'header', 'body']);
      await expect(baseOf(el).localName).to.equal('div');
      await expect(baseOf(el).getAttribute('role')).to.equal('dialog');
      await expect(baseOf(el).getAttribute('popover')).to.equal('manual');
      await expect(isShown(el)).to.equal(false);
      await expect(el.open).to.equal(false);
      await expect(el.placement).to.equal('bottom');
      // useDefault: the default placement isn't written onto the host.
      await expect(el.hasAttribute('placement')).to.equal(false);
      await expect(el.trigger).to.equal(null);
    });
  });

  describe('semantics (Stage 4)', () => {
    it('is a non-modal dialog: a <div role="dialog">, never a <dialog> (amendment C1), with no aria-modal', async () => {
      const el = await fixture<MinnowPopover>(
        html`<minnow-popover label="Panel">Content</minnow-popover>`,
      );
      await expect(baseOf(el).localName).to.equal('div');
      await expect(baseOf(el).getAttribute('role')).to.equal('dialog');
      await expect(baseOf(el).hasAttribute('aria-modal')).to.equal(false);
    });

    it('is named by its heading through the header wrapper in the same shadow root', async () => {
      const el = await fixture<MinnowPopover>(
        html`<minnow-popover
          ><h2 slot="heading">Filter results</h2>
          Content</minnow-popover
        >`,
      );
      const header = el.shadowRoot!.querySelector('[part="header"]')!;
      await expect(baseOf(el).getAttribute('aria-labelledby')).to.equal(header.id);
      await expect(header.hasAttribute('hidden')).to.equal(false);
      await expect(baseOf(el).hasAttribute('aria-label')).to.equal(false);
    });

    it('is named by label when it has no heading, and hides the empty header', async () => {
      const el = await fixture<MinnowPopover>(
        html`<minnow-popover label="Share options">Content</minnow-popover>`,
      );
      await expect(baseOf(el).getAttribute('aria-label')).to.equal('Share options');
      await expect(baseOf(el).hasAttribute('aria-labelledby')).to.equal(false);
      await expect(
        el.shadowRoot!.querySelector('[part="header"]')!.hasAttribute('hidden'),
      ).to.equal(true);
    });

    it('prefers the heading when both a heading and label are given (aria-labelledby wins)', async () => {
      const el = await fixture<MinnowPopover>(
        html`<minnow-popover label="Fallback"
          ><h2 slot="heading">Heading</h2>
          x</minnow-popover
        >`,
      );
      await expect(baseOf(el).getAttribute('aria-labelledby')).to.equal('header');
    });

    it('has its name on the first render when inserted and opened in one task', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div><button id="t">Open</button></div>`);
      const el = document.createElement('minnow-popover');
      el.htmlFor = 't';
      el.innerHTML = '<h2 slot="heading">Now</h2>Content';
      wrapper.append(el);
      el.show();
      await el.updateComplete;
      await expect(isShown(el)).to.equal(true);
      await expect(baseOf(el).getAttribute('aria-labelledby')).to.equal('header');
    });

    it('updates the name when a heading is added later', async () => {
      const el = await fixture<MinnowPopover>(html`<minnow-popover label="L">x</minnow-popover>`);
      const h = document.createElement('h2');
      h.slot = 'heading';
      h.textContent = 'Added';
      el.append(h);
      await nextTask();
      await el.updateComplete;
      await expect(baseOf(el).getAttribute('aria-labelledby')).to.equal('header');
    });

    it('warns once per page when it has no name', async () => {
      const warnings = await captureWarnings(async () => {
        await fixture(html`<div><minnow-popover>A</minnow-popover></div>`);
        await nextTask();
        await fixture(html`<div><minnow-popover>B</minnow-popover></div>`);
        await nextTask();
      });
      const named = warnings.filter((w) => w.includes('has no name'));
      await expect(named.length).to.equal(1);
    });

    it('writes aria-expanded and aria-controls on a native trigger, following open', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <button id="t">Filters</button>
          <minnow-popover for="t" id="p" label="Filters">Content</minnow-popover>
        </div>`,
      );
      const trigger = wrapper.querySelector('button')!;
      const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
      await el.updateComplete;
      await expect(el.trigger === trigger).to.equal(true);
      await expect(trigger.getAttribute('aria-expanded')).to.equal('false');
      await expect(controls(trigger)).to.deep.equal(['p']);
      el.show();
      await el.updateComplete;
      await expect(isShown(el)).to.equal(true);
      await expect(trigger.getAttribute('aria-expanded')).to.equal('true');
      el.hide();
      await el.updateComplete;
      await expect(isShown(el)).to.equal(false);
      await expect(trigger.getAttribute('aria-expanded')).to.equal('false');
    });

    it('keeps aria-controls set by others and removes only its own entry', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <div id="other"></div>
          <button id="t">Filters</button>
          <minnow-popover for="t" id="p" label="Filters">Content</minnow-popover>
        </div>`,
      );
      const trigger = wrapper.querySelector('button')!;
      const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
      el.remove();
      trigger.ariaControlsElements = [wrapper.querySelector('#other')!];
      wrapper.append(el);
      await el.updateComplete;
      await expect(controls(trigger)).to.deep.equal(['other', 'p']);
      el.remove();
      await expect(controls(trigger)).to.deep.equal(['other']);
    });

    it('writes them on a minnow-button trigger’s inner button', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <minnow-button id="t">Share</minnow-button>
          <minnow-popover for="t" id="p" label="Share">Content</minnow-popover>
        </div>`,
      );
      const button = wrapper.querySelector<MinnowButton>('minnow-button')!;
      const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
      await button.updateComplete;
      await el.updateComplete;
      const inner = button.shadowRoot!.querySelector('button')!;
      await expect(inner.getAttribute('aria-expanded')).to.equal('false');
      await expect(controls(inner)).to.deep.equal(['p']);
      await expect(button.hasAttribute('aria-expanded')).to.equal(false);
      el.show();
      await el.updateComplete;
      await expect(inner.getAttribute('aria-expanded')).to.equal('true');
    });

    it('links a minnow-button inserted with it before the button has rendered', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML =
        '<minnow-button id="t">Share</minnow-button><minnow-popover for="t" label="Share">x</minnow-popover>';
      const button = wrapper.querySelector<MinnowButton>('minnow-button')!;
      const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
      await button.updateComplete;
      await el.updateComplete;
      await nextTask();
      const inner = button.shadowRoot!.querySelector('button')!;
      await expect(inner.getAttribute('aria-expanded')).to.equal('false');
      await expect(controls(inner)).to.deep.equal(['minnow-popover']);
    });

    it('leaves an aria-expanded the author wrote alone, and warns once', async () => {
      let trigger!: HTMLButtonElement;
      let el!: MinnowPopover;
      const warnings = await captureWarnings(async () => {
        const wrapper = await fixture<HTMLDivElement>(
          html`<div>
            <button id="t" aria-expanded="true">Mine</button>
            <minnow-popover for="t" label="Mine">Content</minnow-popover>
          </div>`,
        );
        trigger = wrapper.querySelector('button')!;
        el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
        await el.updateComplete;
      });
      await expect(warnings.filter((w) => w.includes('aria-expanded')).length).to.equal(1);
      await expect(trigger.getAttribute('aria-expanded')).to.equal('true');
      el.show();
      await el.updateComplete;
      el.hide();
      await el.updateComplete;
      await expect(trigger.getAttribute('aria-expanded')).to.equal('true');
      el.remove();
      await expect(trigger.getAttribute('aria-expanded')).to.equal('true');
    });

    it('removes what it wrote when disconnected, closing without events, and writes it again on reconnect', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <button id="t">Filters</button>
          <minnow-popover for="t" label="Filters">Content</minnow-popover>
        </div>`,
      );
      const trigger = wrapper.querySelector('button')!;
      const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
      el.show();
      await el.updateComplete;
      const events: string[] = [];
      for (const type of ['minnow-before-close', 'minnow-close']) {
        el.addEventListener(type, () => events.push(type));
      }
      el.remove();
      await expect(el.open).to.equal(false);
      await expect(isShown(el)).to.equal(false);
      await expect(trigger.hasAttribute('aria-expanded')).to.equal(false);
      await expect(controls(trigger)).to.deep.equal([]);
      await expect(events).to.deep.equal([]);
      wrapper.append(el);
      await el.updateComplete;
      await expect(trigger.getAttribute('aria-expanded')).to.equal('false');
      await expect(controls(trigger).length).to.equal(1);
    });

    it('moves its states when the trigger changes', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <button id="a">A</button><button id="b">B</button>
          <minnow-popover for="a" label="P">Content</minnow-popover>
        </div>`,
      );
      const [a, b] = [...wrapper.querySelectorAll('button')];
      const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
      await el.updateComplete;
      el.htmlFor = 'b';
      await el.updateComplete;
      await expect(a.hasAttribute('aria-expanded')).to.equal(false);
      await expect(controls(a)).to.deep.equal([]);
      await expect(b.getAttribute('aria-expanded')).to.equal('false');
      el.trigger = a;
      await el.updateComplete;
      await expect(b.hasAttribute('aria-expanded')).to.equal(false);
      await expect(a.getAttribute('aria-expanded')).to.equal('false');
    });

    it('stays closed without a trigger', async () => {
      const el = await fixture<MinnowPopover>(html`<minnow-popover label="P">x</minnow-popover>`);
      el.show();
      await el.updateComplete;
      await expect(el.open).to.equal(false);
      await expect(el.toggle()).to.equal(false);
      el.open = true;
      await el.updateComplete;
      await expect(el.open).to.equal(false);
      await expect(isShown(el)).to.equal(false);
    });

    it('passes axe closed and open, with a heading and with label', async () => {
      const wrapper = await fixture<HTMLElement>(
        html`<main>
          <button id="t1">Filters</button>
          <minnow-popover for="t1"
            ><h2 slot="heading">Filter results</h2>
            <a href="#">Reset</a></minnow-popover
          >
          <minnow-button id="t2">Share</minnow-button>
          <minnow-popover for="t2" label="Share options"><p>Copy the link</p></minnow-popover>
        </main>`,
      );
      const popovers = [...wrapper.querySelectorAll<MinnowPopover>('minnow-popover')];
      await Promise.all(popovers.map((p) => p.updateComplete));
      await expect(wrapper).to.be.accessible();
      // One at a time (decision H): each open state in turn.
      for (const p of popovers) {
        p.show();
        await p.updateComplete;
        await expect(isShown(p)).to.equal(true);
        await expect(wrapper).to.be.accessible();
      }
    });
  });
});

/** The focused element's id (or tag name), looking inside shadow roots. */
function focused(): string {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body) return 'body';
  const host = (el.getRootNode() as ShadowRoot).host;
  return host ? `${host.id || host.localName}>${el.localName}` : el.id || el.localName;
}

/** Records the popover's open-contract events as `type:cause`. */
function recordEvents(el: MinnowPopover): string[] {
  const log: string[] = [];
  for (const type of ['minnow-before-open', 'minnow-open', 'minnow-before-close', 'minnow-close']) {
    el.addEventListener(type, (e) => {
      if (e.target !== el) return; // a nested popover's events bubble through this one
      const d = (e as CustomEvent<MinnowPopoverOpenEventDetail>).detail;
      log.push(`${type.replace('minnow-', '')}:${d.cause}`);
    });
  }
  return log;
}

/** Presses the real mouse at the center of an element. */
async function pressAt(target: Element): Promise<void> {
  const r = target.getBoundingClientRect();
  await sendMouse({
    type: 'click',
    position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
  });
}

/** A bare shadow popover around a slot: the platform baseline for Tab order. */
if (!customElements.get('x-popover-probe')) {
  customElements.define(
    'x-popover-probe',
    class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = '<div popover="manual"><slot></slot></div>';
      }
    },
  );
}

const frames = () =>
  new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(undefined))));

/** A trigger, a popover with two fields, and a field after it. */
async function setup(content = '<input id="first" /><input id="last" />') {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div>
      <input id="before" />
      <button id="t">Filters</button>
      <minnow-popover for="t" id="p" label="Filters"></minnow-popover>
      <input id="after" />
      <p id="outside" style="position: fixed; inset-block-end: 0; inset-inline-end: 0; margin: 0">
        Outside text
      </p>
      <input id="far" style="position: fixed; inset-block-end: 0; inset-inline-start: 0" />
    </div>`,
  );
  const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
  el.innerHTML = content;
  await el.updateComplete;
  const trigger = wrapper.querySelector<HTMLButtonElement>('#t')!;
  return { wrapper, el, trigger, events: recordEvents(el) };
}

describe('minnow-popover keyboard and focus (Stage 5)', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('Enter on a native trigger opens it and moves focus to the first field (decision E)', async () => {
    const { el, trigger, events } = await setup();
    trigger.focus();
    await sendKeys({ press: 'Enter' });
    await el.updateComplete;
    await expect(el.open).to.equal(true);
    await expect(focused()).to.equal('first');
    await expect(events).to.deep.equal(['before-open:trigger', 'open:trigger']);
  });

  it('Space on a minnow-button trigger opens it; Space again on the trigger closes it', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <minnow-button id="mb">Share</minnow-button>
        <minnow-popover for="mb" label="Share"><input id="field" /></minnow-popover>
      </div>`,
    );
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    const button = wrapper.querySelector<HTMLElement & { updateComplete: Promise<unknown> }>(
      '#mb',
    )!;
    await button.updateComplete;
    await el.updateComplete;
    button.focus();
    await sendKeys({ press: 'Space' });
    await el.updateComplete;
    await expect(el.open).to.equal(true);
    await expect(focused()).to.equal('field');
    button.focus();
    await sendKeys({ press: 'Space' });
    await el.updateComplete;
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('mb>button');
  });

  it('minnow-open fires after the panel is shown and focus has moved in', async () => {
    const { el, trigger } = await setup();
    let seen = '';
    el.addEventListener('minnow-open', () => {
      seen = `${String(el.shadowRoot!.querySelector('[part="base"]')!.matches(':popover-open'))} ${focused()}`;
    });
    trigger.click();
    await expect(seen).to.equal('true first');
  });

  it('a click on the open trigger closes it (cause trigger) and focus inside returns to the trigger', async () => {
    const { el, trigger, events } = await setup();
    trigger.click();
    await expect(focused()).to.equal('first');
    trigger.click(); // click() doesn't move focus, so focus is still inside
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('t');
    await expect(events.slice(2)).to.deep.equal(['before-close:trigger', 'close:trigger']);
  });

  it('preventDefault() on the trigger’s click, or on minnow-before-open, keeps it closed', async () => {
    const { el, trigger } = await setup();
    const cancel = (e: Event) => e.preventDefault();
    trigger.addEventListener('click', cancel);
    trigger.click();
    await expect(el.open).to.equal(false);
    trigger.removeEventListener('click', cancel);
    el.addEventListener('minnow-before-open', cancel);
    trigger.click();
    await expect(el.open).to.equal(false);
  });

  it('Escape inside closes it (cause escape), focus returns to the trigger, and the key is consumed', async () => {
    const { el, trigger, events } = await setup();
    trigger.click();
    let prevented: boolean | null = null;
    document.addEventListener('keydown', (e) => (prevented = e.defaultPrevented), { once: true });
    await sendKeys({ press: 'Escape' });
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('t');
    await expect(prevented).to.equal(null); // stopped before reaching the document
    await expect(events.slice(2)).to.deep.equal(['before-close:escape', 'close:escape']);
  });

  it('Escape on the trigger closes it; Escape while closed is left alone', async () => {
    const { el, trigger } = await setup();
    el.show();
    await el.updateComplete;
    trigger.focus();
    await sendKeys({ press: 'Escape' });
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('t');
    let prevented: boolean | null = null;
    document.addEventListener('keydown', (e) => (prevented = e.defaultPrevented), { once: true });
    await sendKeys({ press: 'Escape' });
    await expect(prevented).to.equal(false);
  });

  it('a canceled minnow-before-close keeps it open on Escape', async () => {
    const { el, trigger } = await setup();
    trigger.click();
    el.addEventListener('minnow-before-close', (e) => e.preventDefault());
    await sendKeys({ press: 'Escape' });
    await expect(el.open).to.equal(true);
    await expect(focused()).to.equal('first');
  });

  it('Escape inside a modal dialog closes the popover alone; the next closes the dialog', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <dialog>
          <button id="dt">Filters</button>
          <minnow-popover for="dt" label="Filters"><input id="f" /></minnow-popover>
        </dialog>
      </div>`,
    );
    const dialog = wrapper.querySelector('dialog')!;
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    dialog.showModal();
    await el.updateComplete;
    wrapper.querySelector<HTMLButtonElement>('#dt')!.click();
    await expect(focused()).to.equal('f');
    await sendKeys({ press: 'Escape' });
    await expect([el.open, dialog.open]).to.deep.equal([false, true]);
    await expect(focused()).to.equal('dt');
    await sendKeys({ press: 'Escape' });
    await expect(dialog.open).to.equal(false);
  });

  it('a Select inside consumes the first Escape; the second closes the popover', async () => {
    const { el, trigger } = await setup(
      '<minnow-select id="sel" label="Size"><minnow-option>S</minnow-option><minnow-option>M</minnow-option></minnow-select>',
    );
    const select = el.querySelector<HTMLElement & { open: boolean }>('#sel')!;
    await (select as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    trigger.click();
    await el.updateComplete;
    await expect(focused()).to.equal('sel>div');
    await sendKeys({ press: 'Alt+ArrowDown' });
    await expect(select.open).to.equal(true);
    await sendKeys({ press: 'Escape' });
    await expect([select.open, el.open]).to.deep.equal([false, true]);
    await sendKeys({ press: 'Escape' });
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('t');
  });

  it('Tab past the last field leaves and closes it (cause focus); focus stays where Tab put it', async () => {
    const { el, trigger, events } = await setup();
    trigger.click();
    await sendKeys({ press: 'Tab' });
    await expect(focused()).to.equal('last');
    await expect(el.open).to.equal(true);
    await sendKeys({ press: 'Tab' });
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('after');
    await expect(events.slice(2)).to.deep.equal(['before-close:focus', 'close:focus']);
  });

  it('Shift + Tab from the first field to the trigger keeps it open; focus moving on from the trigger closes it', async () => {
    const { el, trigger } = await setup();
    trigger.click();
    await expect(focused()).to.equal('first');
    trigger.focus(); // Shift + Tab's destination (WebKit leaves buttons out of the Tab order)
    await expect(el.open).to.equal(true);
    (el.parentElement!.querySelector('#before') as HTMLInputElement).focus();
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('before');
  });

  it('Tab order out of a panel placed away from its trigger matches a plain shadow popover shown with the same source', async () => {
    // Chromium and Firefox put a popover shown with showPopover({ source }) right after its
    // source in the Tab order, slotted content included. WebKit does so only for light-DOM
    // content; a shadow popover's slotted content keeps DOM order there (measured 2026-12-07), so
    // the docs say to place the popover right after its trigger. Baseline in the same engine:
    const probe = await fixture<HTMLDivElement>(
      html`<div>
        <x-popover-probe><input id="s1" /></x-popover-probe>
        <input id="s-mid" />
        <button id="s-t">T</button>
        <input id="s-end" />
      </div>`,
    );
    const panel = probe.querySelector('x-popover-probe')!.shadowRoot!
      .firstElementChild as HTMLElement;
    panel.showPopover({ source: probe.querySelector<HTMLElement>('#s-t')! });
    probe.querySelector<HTMLInputElement>('#s1')!.focus();
    await sendKeys({ press: 'Tab' });
    const followsSource = focused() === 's-end';
    panel.hidePopover();

    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <minnow-popover id="p2" label="P"><input id="one" /><input id="two" /></minnow-popover>
        <input id="mid" />
        <button id="late">Opens it</button>
        <input id="after-late" />
      </div>`,
    );
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    el.trigger = wrapper.querySelector<HTMLElement>('#late');
    await el.updateComplete;
    wrapper.querySelector<HTMLButtonElement>('#late')!.click();
    await expect(focused()).to.equal('one');
    await sendKeys({ press: 'Tab' });
    await sendKeys({ press: 'Tab' });
    await expect(focused()).to.equal(followsSource ? 'after-late' : 'mid');
    await expect(el.open).to.equal(false); // focus left the panel and the trigger (decision F)
  });

  it('a press outside closes it (cause outside); focus returns to the trigger unless the press focused something', async () => {
    const { wrapper, el, trigger, events } = await setup();
    trigger.click();
    await pressAt(wrapper.querySelector('#outside')!);
    await frames();
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('t');
    await expect(events.slice(2)).to.deep.equal(['before-close:outside', 'close:outside']);
    trigger.click();
    await pressAt(wrapper.querySelector('#far')!);
    await frames();
    await expect(el.open).to.equal(false);
    await expect(focused()).to.equal('far');
  });

  it('a press inside the panel, or on the trigger, is not a press outside', async () => {
    const { el, trigger, events } = await setup('<p id="text">Some text</p><input id="f" />');
    trigger.click();
    await pressAt(el.querySelector('#text')!);
    await frames();
    await expect(el.open).to.equal(true);
    await pressAt(trigger);
    await frames();
    await expect(el.open).to.equal(false);
    await expect(events.slice(2)).to.deep.equal(['before-close:trigger', 'close:trigger']);
  });

  it('initial focus: the autofocus element wins over the first field', async () => {
    const { el, trigger } = await setup('<input id="a" /><input id="b" autofocus />');
    trigger.click();
    await el.updateComplete;
    await expect(focused()).to.equal('b');
  });

  it('initial focus: the panel itself when nothing inside can take focus, with tabindex="-1" only while focused', async () => {
    const { el, trigger } = await setup('<p>Just text</p>');
    const base = el.shadowRoot!.querySelector('[part="base"]')!;
    trigger.click();
    await expect(focused()).to.equal('p>div');
    await expect(base.getAttribute('tabindex')).to.equal('-1');
    await sendKeys({ press: 'Escape' });
    await expect(focused()).to.equal('t');
    await expect(base.hasAttribute('tabindex')).to.equal(false);
  });

  it('initial focus waits for a minnow-button inserted in the same task', async () => {
    const { el, trigger } = await setup();
    el.innerHTML = '<minnow-button id="late-btn">Apply</minnow-button>';
    trigger.click();
    await (el.querySelector('#late-btn') as unknown as { updateComplete: Promise<unknown> })
      .updateComplete;
    await frames();
    await expect(focused()).to.equal('late-btn>button');
  });

  it('show() leaves focus where it is (decision J); focus() moves it in while open, and does nothing while closed', async () => {
    const { el, trigger } = await setup();
    trigger.focus();
    el.focus();
    await expect(focused()).to.equal('t');
    el.show();
    await el.updateComplete;
    await expect(focused()).to.equal('t');
    el.focus();
    await expect(focused()).to.equal('first');
  });

  it('hide() with focus inside returns focus to the trigger, without events', async () => {
    const { el, trigger, events } = await setup();
    trigger.click();
    el.hide();
    await el.updateComplete;
    await expect(focused()).to.equal('t');
    await expect(events).to.deep.equal(['before-open:trigger', 'open:trigger']);
  });

  it('one at a time: a user open closes another (cause outside); a nested popover keeps its parent open', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <button id="ta">A</button>
        <minnow-popover id="pa" for="ta" label="A">
          <button id="tn">Nested</button>
          <minnow-popover id="pn" for="tn" label="Nested"><input id="nf" /></minnow-popover>
        </minnow-popover>
        <button id="tb">B</button>
        <minnow-popover id="pb" for="tb" label="B"><input id="bf" /></minnow-popover>
      </div>`,
    );
    const [a, n, b] = ['#pa', '#pn', '#pb'].map((s) => wrapper.querySelector<MinnowPopover>(s)!);
    await Promise.all([a, n, b].map((p) => p.updateComplete));
    const aEvents = recordEvents(a);
    wrapper.querySelector<HTMLButtonElement>('#ta')!.click();
    wrapper.querySelector<HTMLButtonElement>('#tn')!.click();
    await expect([a.open, n.open]).to.deep.equal([true, true]);
    await expect(focused()).to.equal('nf');
    wrapper.querySelector<HTMLButtonElement>('#tb')!.click();
    await expect([a.open, n.open, b.open]).to.deep.equal([false, false, true]);
    await expect(aEvents.slice(2)).to.deep.equal(['before-close:outside', 'close:outside']);
  });

  it('one at a time: show() closes another silently', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <button id="ta">A</button><minnow-popover id="pa" for="ta" label="A">a</minnow-popover>
        <button id="tb">B</button><minnow-popover id="pb" for="tb" label="B">b</minnow-popover>
      </div>`,
    );
    const [a, b] = ['#pa', '#pb'].map((s) => wrapper.querySelector<MinnowPopover>(s)!);
    await Promise.all([a, b].map((p) => p.updateComplete));
    const aEvents = recordEvents(a);
    a.show();
    await a.updateComplete;
    b.show();
    await b.updateComplete;
    await a.updateComplete;
    await expect([a.open, b.open]).to.deep.equal([false, true]);
    await expect(aEvents).to.deep.equal([]);
    b.hide();
    await b.updateComplete;
  });

  it('closes when its trigger is removed while open', async () => {
    const { el, trigger } = await setup();
    el.show();
    await el.updateComplete;
    trigger.remove();
    await frames();
    await el.updateComplete;
    await expect(el.open).to.equal(false);
  });

  it('warns once when its trigger is in a modal dialog it is not in', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <dialog><button id="mt">Open</button></dialog>
        <minnow-popover for="mt" label="Outside">x</minnow-popover>
      </div>`,
    );
    const dialog = wrapper.querySelector('dialog')!;
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    dialog.showModal();
    const warnings = await captureWarnings(async () => {
      el.show();
      await el.updateComplete;
    });
    await expect(warnings.filter((w) => w.includes('modal dialog')).length).to.equal(1);
    el.hide();
    await el.updateComplete;
    dialog.close();
  });
});

describe('minnow-popover API (Stage 7)', () => {
  it('open: the attribute opens it (with a trigger), reflects, and fires no events', async () => {
    const { el, trigger, events } = await setup();
    el.setAttribute('open', '');
    await el.updateComplete;
    await expect(el.open).to.equal(true);
    await expect(isShown(el)).to.equal(true);
    await expect(trigger.getAttribute('aria-expanded')).to.equal('true');
    el.open = false;
    await el.updateComplete;
    await expect(el.hasAttribute('open')).to.equal(false);
    await expect(isShown(el)).to.equal(false);
    el.show();
    await el.updateComplete;
    await expect(el.hasAttribute('open')).to.equal(true);
    el.removeAttribute('open');
    await el.updateComplete;
    await expect(isShown(el)).to.equal(false);
    await expect(events).to.deep.equal([]);
  });

  it('a popover parsed with open and a trigger opens once connected', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <button id="ot">T</button>
        <minnow-popover for="ot" open label="Open">x</minnow-popover>
      </div>`,
    );
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    await el.updateComplete;
    await expect(isShown(el)).to.equal(true);
    el.hide();
    await el.updateComplete;
  });

  it('toggle(force?) sets the state, returns it, and fires no events', async () => {
    const { el, events } = await setup();
    await expect(el.toggle()).to.equal(true);
    await el.updateComplete;
    await expect(isShown(el)).to.equal(true);
    await expect(el.toggle(true)).to.equal(true);
    await expect(el.toggle()).to.equal(false);
    await expect(el.toggle(false)).to.equal(false);
    await el.updateComplete;
    await expect(isShown(el)).to.equal(false);
    await expect(events).to.deep.equal([]);
  });

  it('show() fires no events', async () => {
    const { el, events } = await setup();
    el.show();
    await el.updateComplete;
    await expect(events).to.deep.equal([]);
    el.hide();
    await el.updateComplete;
  });

  it('for: an ID in the same tree; the trigger property wins over it; null falls back to for', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <button id="fa">A</button><button id="fb">B</button>
        <minnow-popover for="fa" label="P">x</minnow-popover>
      </div>`,
    );
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    const [a, b] = [...wrapper.querySelectorAll('button')];
    await expect(el.trigger === a).to.equal(true);
    await expect(el.htmlFor).to.equal('fa');
    el.trigger = b;
    await el.updateComplete;
    await expect(el.trigger === b).to.equal(true);
    await expect(b.getAttribute('aria-expanded')).to.equal('false');
    el.trigger = null;
    await el.updateComplete;
    await expect(el.trigger === a).to.equal(true);
    await expect(b.hasAttribute('aria-expanded')).to.equal(false);
    el.htmlFor = 'missing';
    await el.updateComplete;
    await expect(el.trigger).to.equal(null);
    await expect(a.hasAttribute('aria-expanded')).to.equal(false);
  });

  it('for resolves inside a shadow root: the trigger is found in the popover’s own tree', async () => {
    const host = await fixture<HTMLDivElement>(html`<div></div>`);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML =
      '<button id="sb">Shadow trigger</button><minnow-popover for="sb" label="P">x</minnow-popover>';
    const el = root.querySelector<MinnowPopover>('minnow-popover')!;
    await el.updateComplete;
    await expect(el.trigger === root.querySelector('#sb')).to.equal(true);
    await expect(root.querySelector('#sb')!.getAttribute('aria-expanded')).to.equal('false');
  });

  it('a trigger parsed after the popover is found once the document has loaded', async () => {
    // Inserted in one go: the popover connects before the button exists.
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML =
      '<minnow-popover for="later" label="P">x</minnow-popover><button id="later">Later</button>';
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    await el.updateComplete;
    await expect(el.trigger === wrapper.querySelector('#later')).to.equal(true);
    await expect(wrapper.querySelector('#later')!.getAttribute('aria-expanded')).to.equal('false');
  });

  it('label: changing it renames the panel', async () => {
    const el = await fixture<MinnowPopover>(html`<minnow-popover label="One">x</minnow-popover>`);
    el.label = 'Two';
    await el.updateComplete;
    await expect(baseOf(el).getAttribute('aria-label')).to.equal('Two');
    el.label = undefined;
    await el.updateComplete;
    await expect(baseOf(el).hasAttribute('aria-label')).to.equal(false);
  });

  for (const placement of ['bottom', 'top', 'start', 'end'] as const) {
    it(`placement="${placement}": reflects and reaches the panel`, async () => {
      const el = await fixture<MinnowPopover>(
        html`<minnow-popover label="P" placement=${placement}>x</minnow-popover>`,
      );
      await expect(el.placement).to.equal(placement);
      await expect(baseOf(el).getAttribute('data-placement')).to.equal(PLACEMENT_SIDES[placement]);
      el.placement = 'top';
      await el.updateComplete;
      await expect(el.getAttribute('placement')).to.equal('top');
    });
  }

  it('placement: an unknown value reads as bottom and warns once; removing the attribute restores the default', async () => {
    let el!: MinnowPopover;
    const warnings = await captureWarnings(async () => {
      el = await fixture<MinnowPopover>(
        html`<minnow-popover label="P" placement="above">x</minnow-popover>`,
      );
      await fixture(html`<minnow-popover label="Q" placement="left">x</minnow-popover>`);
    });
    await expect(el.placement).to.equal('bottom');
    await expect(el.getAttribute('placement')).to.equal('above'); // the author's attribute is kept
    await expect(baseOf(el).getAttribute('data-placement')).to.equal('block-end');
    await expect(warnings.filter((w) => w.includes('placement')).length).to.equal(1);
    el.setAttribute('placement', 'end');
    await el.updateComplete;
    el.removeAttribute('placement');
    await el.updateComplete;
    await expect(el.placement).to.equal('bottom');
  });

  it('events: CustomEvents that bubble and are composed; before-events cancelable, after-events not; detail { open, cause }', async () => {
    const { wrapper, trigger } = await setup();
    const seen: string[] = [];
    for (const type of [
      'minnow-before-open',
      'minnow-open',
      'minnow-before-close',
      'minnow-close',
    ]) {
      wrapper.addEventListener(type, (e) => {
        const ev = e as CustomEvent<MinnowPopoverOpenEventDetail>;
        seen.push(
          [
            type,
            ev instanceof CustomEvent,
            ev.bubbles,
            ev.composed,
            ev.cancelable,
            JSON.stringify(ev.detail),
          ].join(' '),
        );
      });
    }
    trigger.click();
    await sendKeys({ press: 'Escape' });
    await expect(seen).to.deep.equal([
      'minnow-before-open true true true true {"cause":"trigger","open":true}',
      'minnow-open true true true false {"cause":"trigger","open":true}',
      'minnow-before-close true true true true {"cause":"escape","open":false}',
      'minnow-close true true true false {"cause":"escape","open":false}',
    ]);
  });

  it('every close cause can be canceled: trigger, outside, focus (decision F)', async () => {
    const { wrapper, el, trigger } = await setup();
    let causes: string[] = [];
    el.addEventListener('minnow-before-close', (e) => {
      causes.push((e as CustomEvent<MinnowPopoverOpenEventDetail>).detail.cause);
      e.preventDefault();
    });
    trigger.click();
    trigger.click();
    wrapper.querySelector<HTMLInputElement>('#after')!.focus(); // from the first field, inside
    await pressAt(wrapper.querySelector('#outside')!);
    await frames();
    await expect(el.open).to.equal(true);
    await expect(causes).to.deep.equal(['trigger', 'focus', 'outside']);
    causes = [];
    el.hide();
    await el.updateComplete;
  });

  it('a disabled trigger doesn’t open it', async () => {
    const { el, trigger } = await setup();
    trigger.disabled = true;
    trigger.click();
    await expect(el.open).to.equal(false);
    trigger.focus();
    await sendKeys({ press: 'Enter' });
    await expect(el.open).to.equal(false);
  });

  it('a disabled minnow-button trigger doesn’t open it', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <minnow-button id="db" disabled>Share</minnow-button>
        <minnow-popover for="db" label="Share">x</minnow-popover>
      </div>`,
    );
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    const button = wrapper.querySelector<MinnowButton>('minnow-button')!;
    await button.updateComplete;
    await el.updateComplete;
    button.click();
    button.shadowRoot!.querySelector('button')!.click();
    await expect(el.open).to.equal(false);
  });

  it('a canceled open leaves other popovers open (decision H runs only once it opens)', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <button id="ca">A</button><minnow-popover id="cpa" for="ca" label="A">a</minnow-popover>
        <button id="cb">B</button><minnow-popover id="cpb" for="cb" label="B">b</minnow-popover>
      </div>`,
    );
    const [a, b] = ['#cpa', '#cpb'].map((sel) => wrapper.querySelector<MinnowPopover>(sel)!);
    await Promise.all([a.updateComplete, b.updateComplete]);
    wrapper.querySelector<HTMLButtonElement>('#ca')!.click();
    b.addEventListener('minnow-before-open', (e) => e.preventDefault());
    wrapper.querySelector<HTMLButtonElement>('#cb')!.click();
    await expect([a.open, b.open]).to.deep.equal([true, false]);
    a.hide();
    await a.updateComplete;
  });

  it('passes axe in every placement, nested, with a scrolling body, and with the panel focused', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<main>
        <button id="x1">One</button>
        <minnow-popover for="x1" label="One" placement="top"><p>Text</p></minnow-popover>
        <button id="x2">Two</button>
        <minnow-popover for="x2" label="Two" placement="start"><p>Text</p></minnow-popover>
        <button id="x3">Three</button>
        <minnow-popover for="x3" label="Three" placement="end"
          ><a href="#">Link</a>
          <button id="x4">Nested</button>
          <minnow-popover for="x4" label="Nested"><p>Inner</p></minnow-popover>
        </minnow-popover>
        <button id="x5">Five</button>
        <minnow-popover for="x5" label="Five"><p>Just text</p></minnow-popover>
      </main>`,
    );
    const pops = [...wrapper.querySelectorAll<MinnowPopover>('minnow-popover')];
    await Promise.all(pops.map((p) => p.updateComplete));
    for (const id of ['#x1', '#x2', '#x3']) {
      wrapper.querySelector<HTMLButtonElement>(id)!.click();
      await expect(wrapper).to.be.accessible();
    }
    wrapper.querySelector<HTMLButtonElement>('#x4')!.click(); // nested, inside Three
    await expect([pops[2].open, pops[3].open]).to.deep.equal([true, true]);
    await expect(wrapper).to.be.accessible();
    wrapper.querySelector<HTMLButtonElement>('#x5')!.click(); // panel focused: nothing inside
    await expect(focused()).to.equal('minnow-popover>div');
    await expect(wrapper).to.be.accessible();
    pops[4].hide();
    await pops[4].updateComplete;
  });
});

describe('minnow-popover styling (Stage 6)', () => {
  /** One instance stays connected so WebKit re-evaluates the component's media rules (CLAUDE.md section 5). */
  let keeper: HTMLElement;

  before(async () => {
    // Components read semantic tokens as fallbacks, so the test page needs the token sheet.
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
    // Transitions would make color reads depend on timing (CLAUDE.md section 5, testing).
    const still = document.createElement('style');
    still.id = 'still';
    still.textContent = ':root { --minnow-motion-duration-short: 0s; }';
    document.head.append(still);
    keeper = document.createElement('minnow-popover');
    document.body.append(keeper);
  });

  after(() => {
    keeper.remove();
    document.getElementById('still')?.remove();
  });

  afterEach(async () => {
    document.documentElement.dir = '';
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
    await setViewport({ width: 800, height: 600 });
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

  const part = (el: MinnowPopover, name: string) =>
    el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
  const rect = (el: Element) => el.getBoundingClientRect();

  /** An open popover on a trigger fixed at the given position. */
  async function openAt(
    options: {
      placement?: string;
      theme?: string;
      content?: string;
      top?: string;
      start?: string;
      end?: string;
      dir?: string;
    } = {},
  ) {
    const {
      placement = 'bottom',
      theme = 'light',
      content = '<p>Short text.</p>',
      top = '200px',
      start,
      end,
      dir,
    } = options;
    const inline =
      end !== undefined ? `inset-inline-end: ${end}` : `inset-inline-start: ${start ?? '300px'}`;
    const wrapper = await fixture<HTMLDivElement>(
      html`<div
        dir=${dir ?? nothing}
        data-minnow-theme=${theme}
        style="background: var(--minnow-color-surface); color: var(--minnow-color-text)"
      >
        <button
          id="st"
          style="position: fixed; inset-block-start: ${top}; ${inline}; inline-size: 80px; block-size: 40px"
        >
          Trigger
        </button>
        <minnow-popover for="st" label="Panel" placement=${placement}></minnow-popover>
      </div>`,
    );
    const el = wrapper.querySelector<MinnowPopover>('minnow-popover')!;
    el.innerHTML = content;
    await el.updateComplete;
    el.show();
    await el.updateComplete;
    await frames();
    return { wrapper, el, trigger: wrapper.querySelector('button')! };
  }

  it('light theme: token colors, border, radius, and shadow; text and border contrast', async () => {
    const { el, wrapper } = await openAt();
    const cs = getComputedStyle(part(el, 'base'));
    await expect(cs.backgroundColor).to.equal('rgb(243, 244, 244)');
    await expect(cs.color).to.equal('rgb(24, 32, 28)');
    await expect(cs.borderTopWidth).to.equal('1px');
    await expect(cs.borderTopColor).to.equal('rgb(132, 139, 142)');
    await expect(cs.borderTopLeftRadius).to.equal('12px');
    await expect(cs.boxShadow).to.not.equal('none');
    const page = getComputedStyle(wrapper).backgroundColor;
    await expect(contrast(cs.color, cs.backgroundColor) >= 4.5).to.equal(true);
    await expect(contrast(cs.borderTopColor, page) >= 3).to.equal(true);
  });

  it('dark theme: token colors; text and border contrast; axe passes', async () => {
    const { el, wrapper } = await openAt({ theme: 'dark' });
    const cs = getComputedStyle(part(el, 'base'));
    await expect(cs.backgroundColor).to.equal('rgb(29, 33, 32)');
    await expect(cs.color).to.equal('rgb(233, 235, 235)');
    const page = getComputedStyle(wrapper).backgroundColor;
    await expect(contrast(cs.color, cs.backgroundColor) >= 4.5).to.equal(true);
    await expect(contrast(cs.borderTopColor, page) >= 3).to.equal(true);
    wrapper.append(fillerButtonStyle());
    await expect(wrapper).to.be.accessible({ ignoredRules: ['region'] });
  });

  it('padding: 16px around the body alone; 16px header, 8px gap with a heading; heading margins removed', async () => {
    const { el } = await openAt();
    const body = getComputedStyle(part(el, 'body'));
    await expect([body.paddingTop, body.paddingLeft]).to.deep.equal(['16px', '16px']);
    el.innerHTML = '<h2 slot="heading">Title</h2><p>Text</p>';
    await el.updateComplete;
    const header = getComputedStyle(part(el, 'header'));
    await expect([header.paddingTop, header.paddingBottom, header.paddingLeft]).to.deep.equal([
      '16px',
      '0px',
      '16px',
    ]);
    await expect(getComputedStyle(part(el, 'body')).paddingTop).to.equal('8px');
    await expect(getComputedStyle(el.querySelector('h2')!).marginTop).to.equal('0px');
  });

  for (const placement of ['bottom', 'top', 'end', 'start']) {
    it(`${placement}: 4px from the trigger, centered on it`, async () => {
      const { el, trigger } = await openAt({ placement, top: '250px', start: '360px' });
      const [t, b] = [rect(trigger), rect(part(el, 'base'))];
      const gap = {
        bottom: b.top - t.bottom,
        top: t.top - b.bottom,
        end: b.left - t.right,
        start: t.left - b.right,
      }[placement]!;
      await expect(Math.round(gap)).to.equal(4);
      const off = ['top', 'bottom'].includes(placement)
        ? t.left + t.width / 2 - (b.left + b.width / 2)
        : t.top + t.height / 2 - (b.top + b.height / 2);
      await expect(Math.abs(off) < 1).to.equal(true);
    });
  }

  it('flips above a trigger near the bottom of the viewport, keeping the 4px gap', async () => {
    const { el, trigger } = await openAt({ top: `${window.innerHeight - 50}px` });
    const [t, b] = [rect(trigger), rect(part(el, 'base'))];
    await expect(Math.round(t.top - b.bottom)).to.equal(4);
  });

  it('right-to-left: end is to the left of the trigger', async () => {
    document.documentElement.dir = 'rtl';
    const { el, trigger } = await openAt({ placement: 'end', top: '250px', start: '360px' });
    const [t, b] = [rect(trigger), rect(part(el, 'base'))];
    await expect(Math.round(t.left - b.right)).to.equal(4);
  });

  // Known Firefox defect (CLAUDE.md section 5, Anchored popups): in a right-to-left section of a
  // left-to-right page, Firefox mirrors an anchored popover to the far side. Asserted so a fix is
  // noticed; Chromium and WebKit must place it correctly.
  it('right-to-left section in a left-to-right page: correct in Chromium and WebKit; known defect in Firefox', async () => {
    const { el, trigger } = await openAt({
      placement: 'end',
      top: '250px',
      start: '360px',
      dir: 'rtl',
    });
    const gap = Math.round(rect(trigger).left - rect(part(el, 'base')).right);
    if (navigator.userAgent.includes('Firefox')) {
      await expect(gap).to.not.equal(4);
    } else {
      await expect(gap).to.equal(4);
    }
  });

  it('amendment V1: at 320px the panel stays 16px inside the viewport with the trigger at either edge, or centered', async () => {
    await setViewport({ width: 320, height: 640 });
    const long = `<p>${'A sentence that wraps to the full width of the panel. '.repeat(3)}</p>`;
    for (const at of [{ start: '0px' }, { end: '0px' }, { start: '120px' }]) {
      const { el } = await openAt({ ...at, top: '100px', content: long });
      const b = rect(part(el, 'base'));
      await expect([Math.round(b.left), Math.round(b.right)]).to.deep.equal([16, 304]);
      el.hide();
      await el.updateComplete;
    }
  });

  it('the width caps at 320px (reflow)', async () => {
    const { el } = await openAt({ content: `<p>${'word '.repeat(120)}</p>` });
    await expect(Math.round(rect(part(el, 'base')).width)).to.equal(320);
  });

  it('caps its height; the body scrolls and, with nothing focusable, is a Tab stop with a ring inside', async () => {
    const { el, wrapper } = await openAt({
      top: '20px',
      content: `<p>${'Long text. '.repeat(300)}</p>`,
    });
    const base = part(el, 'base');
    const body = part(el, 'body');
    await frames();
    await expect(Math.round(rect(base).height) <= 320).to.equal(true);
    await expect(body.scrollHeight > body.clientHeight).to.equal(true);
    await expect(body.getAttribute('tabindex')).to.equal('0');
    await expect(wrapper).to.be.accessible({ ignoredRules: ['region'] });
    el.focus(); // the panel (nothing focusable inside)
    await sendKeys({ press: 'Tab' });
    await expect(el.shadowRoot!.activeElement === body).to.equal(true);
    await expect(body.matches(':focus-visible')).to.equal(true);
    const cs = getComputedStyle(body);
    await expect([cs.outlineStyle, cs.outlineWidth, cs.outlineOffset]).to.deep.equal([
      'solid',
      '2px',
      '-2px',
    ]);
  });

  it('a scrolling body that holds a link is not a Tab stop', async () => {
    const { el } = await openAt({
      top: '20px',
      content: `<a href="#">Link</a><p>${'Long text. '.repeat(300)}</p>`,
    });
    await frames();
    await expect(part(el, 'body').hasAttribute('tabindex')).to.equal(false);
  });

  it('the panel’s own ring: 2px, outside, focus ring color, when it takes keyboard focus', async () => {
    const { el, trigger } = await openAt({ content: '<p>Only text</p>' });
    el.hide();
    await el.updateComplete;
    trigger.focus();
    await sendKeys({ press: 'Enter' });
    await el.updateComplete;
    const base = part(el, 'base');
    await expect(el.shadowRoot!.activeElement === base).to.equal(true);
    await expect(base.matches(':focus-visible')).to.equal(true);
    const cs = getComputedStyle(base);
    await expect([cs.outlineStyle, cs.outlineWidth, cs.outlineOffset]).to.deep.equal([
      'solid',
      '2px',
      '2px',
    ]);
    await expect(cs.outlineColor).to.equal('rgb(4, 120, 87)');
  });

  it('fades: opacity is transitioned over the motion token', async () => {
    const { el } = await openAt();
    const cs = getComputedStyle(part(el, 'base'));
    await expect(cs.transitionProperty.split(', ').includes('opacity')).to.equal(true);
    await expect(cs.opacity).to.equal('1');
  });

  it('reduced motion: the real motion token is 0s', async () => {
    document.getElementById('still')!.textContent = '';
    try {
      await emulateMedia({ reducedMotion: 'reduce' });
      const { el } = await openAt();
      await expect(getComputedStyle(part(el, 'base')).transitionDuration.split(', ')[0]).to.equal(
        '0s',
      );
    } finally {
      document.getElementById('still')!.textContent =
        ':root { --minnow-motion-duration-short: 0s; }';
    }
  });

  it('forced colors: Canvas and CanvasText, border kept, no shadow', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const { el } = await openAt();
    const cs = getComputedStyle(part(el, 'base'));
    await expect(cs.boxShadow).to.equal('none');
    await expect(cs.borderTopWidth).to.equal('1px');
    await expect(cs.borderTopColor).to.equal(cs.color);
  });
});
