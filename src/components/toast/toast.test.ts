import { html } from 'lit';
import { expect, fixture, oneEvent } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, setViewport } from '@web/test-runner-commands';
import { MinnowToast, TOAST_VARIANTS } from './toast.js';
import { MinnowToastRegion, TOAST_PLACEMENTS } from './toast-region.js';
import '../dialog/dialog.js';
import { toastTimeout, toastTimer } from './toast-item.js';
import type { MinnowToastCloseEventDetail } from './toast.js';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import type { MinnowDialog } from '../dialog/dialog.js';
import { resetVariantWarnings } from '../../internal/variant.js';

// Stage 3 smoke tests: both elements register and render, and hold the approved API's defaults
// (toast.spec.md, API, with amendments V1–V2). Semantics, timing, keyboard and focus, styling,
// and the modal-dialog hook come with Stages 4–7. Assertions compare strings, numbers, or
// booleans, never DOM nodes (CLAUDE.md section 5).

// The token sheet for the whole file: the region's position and size, and the toast's colors,
// come from tokens; without it the region has no insets (CLAUDE.md section 5, All (testing)).
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
});

/** Role and aria-* attributes on an element (CLAUDE.md 3.3: none are written on hosts). */
const ariaAttributes = (el: Element): string =>
  el
    .getAttributeNames()
    .filter((n) => n === 'role' || n.startsWith('aria-'))
    .join();

describe('minnow-toast (scaffold)', () => {
  it('registers, renders its parts, and starts with the approved defaults', async () => {
    const el = await fixture<MinnowToast>(html`<minnow-toast>Message sent</minnow-toast>`);

    await expect(customElements.get('minnow-toast') === MinnowToast).to.equal(true);
    await expect(el instanceof MinnowToast).to.equal(true);
    const parts = [...el.shadowRoot!.querySelectorAll('[part]')].map((p) => p.getAttribute('part'));
    await expect(parts.join()).to.equal('base,icon,message,heading,content,actions,close');
    await expect(el.shadowRoot!.delegatesFocus).to.equal(false);

    await expect(el.open).to.equal(false);
    await expect(el.variant).to.equal(undefined);
    await expect(el.assertive).to.equal(false);
    await expect(el.duration).to.equal(6000);
    await expect(el.closeFormatter).to.equal(undefined);
    // Defaults write no attributes onto the host (CLAUDE.md section 5, reflected properties).
    await expect(el.getAttributeNames().join()).to.equal('');
    await expect(ariaAttributes(el)).to.equal('');
    // Closed toasts take no space.
    await expect(getComputedStyle(el).display).to.equal('none');
    // The close button is named from the `closeToast` term.
    const close = el.shadowRoot!.querySelector('[part="close"]')!;
    await expect(close.getAttribute('aria-label')).to.equal('Close: Message sent');
  });

  it('reads its attributes, reflects open, variant, and assertive, and opens from code', async () => {
    const el = await fixture<MinnowToast>(html`
      <minnow-toast variant="danger" assertive duration="0">Upload failed</minnow-toast>
    `);
    await expect(el.variant).to.equal('danger');
    await expect(el.assertive).to.equal(true);
    await expect(el.duration).to.equal(0);
    await expect(TOAST_VARIANTS.join()).to.equal('info,success,warning,danger');

    el.show();
    await el.updateComplete;
    await expect(el.hasAttribute('open')).to.equal(true);
    await expect(getComputedStyle(el).display).to.equal('block');
    el.toggle();
    await el.updateComplete;
    await expect(el.open).to.equal(false);
    el.toggle(true);
    el.hide();
    await el.updateComplete;
    await expect(el.hasAttribute('open')).to.equal(false);

    el.variant = undefined;
    await el.updateComplete;
    await expect(el.hasAttribute('variant')).to.equal(false);
  });

  it('uses closeFormatter for the close button name', async () => {
    const el = await fixture<MinnowToast>(html`<minnow-toast>Saved</minnow-toast>`);
    el.closeFormatter = (text) => `Dismiss ${text}`;
    await el.updateComplete;
    const close = el.shadowRoot!.querySelector('[part="close"]')!;
    await expect(close.getAttribute('aria-label')).to.equal('Dismiss Saved');
  });
});

describe('minnow-toast-region (scaffold)', () => {
  it('registers, renders its base part, and starts with the approved defaults', async () => {
    const el = await fixture<MinnowToastRegion>(html`<minnow-toast-region></minnow-toast-region>`);

    await expect(customElements.get('minnow-toast-region') === MinnowToastRegion).to.equal(true);
    await expect(el.shadowRoot!.querySelector('[part="base"] slot') !== null).to.equal(true);
    await expect(el.label).to.equal(undefined);
    await expect(el.placement).to.equal('bottom-end');
    await expect(el.max).to.equal(3);
    await expect(el.hotkey).to.equal('F8');
    await expect(TOAST_PLACEMENTS.length).to.equal(6);
    // `useDefault`: the default placement writes no attribute.
    await expect(el.getAttributeNames().join()).to.equal('');
    await expect(ariaAttributes(el)).to.equal('');
    const base = el.shadowRoot!.querySelector('[part="base"]')!;
    await expect(base.getAttribute('aria-label')).to.equal('Notifications (F8)');
  });

  it('names itself from label, and reads its attributes', async () => {
    const el = await fixture<MinnowToastRegion>(
      html`<minnow-toast-region label="Alerts" placement="top-center" max="2" hotkey="">
      </minnow-toast-region>`,
    );
    await expect(el.placement).to.equal('top-center');
    await expect(el.max).to.equal(2);
    await expect(el.hotkey).to.equal('');
    const base = el.shadowRoot!.querySelector('[part="base"]')!;
    await expect(base.getAttribute('aria-label')).to.equal('Alerts');
  });

  it('toast() appends an open text toast with the given options', async () => {
    const el = await fixture<MinnowToastRegion>(html`<minnow-toast-region></minnow-toast-region>`);
    const toast = el.toast('Copied', { variant: 'success', heading: 'Done', duration: 8000 });
    await toast.updateComplete;
    await expect(toast.parentElement === el).to.equal(true);
    await expect(toast.open).to.equal(true);
    await expect(toast.variant).to.equal('success');
    await expect(toast.duration).to.equal(8000);
    const close = toast.shadowRoot!.querySelector('[part="close"]')!;
    await expect(close.getAttribute('aria-label')).to.equal('Close: Done');
  });
});

// Stage 4: semantics (toast.spec.md, Roles, states, and properties; Semantics placement). Chromium's
// tree was read through CDP (Stage 4 results in the spec); these tests check the DOM each engine
// builds that tree from, plus axe, plus decision E's moves in all three engines.

/** Waits `n` animation frames. */
const frames = (n = 3): Promise<void> =>
  new Promise((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
    step(n);
  });

const part = (el: Element, name: string): HTMLElement | null =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`);

/** A region with its toasts, inserted after load as a page would. */
async function setup(markup: string): Promise<MinnowToastRegion> {
  const wrapper = await fixture<HTMLElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const region = wrapper.querySelector('minnow-toast-region')!;
  await region.updateComplete;
  for (const t of region.querySelectorAll('minnow-toast')) await t.updateComplete;
  await region.updateComplete;
  return region;
}

const popoverOpen = (region: MinnowToastRegion): boolean =>
  part(region, 'base')!.matches(':popover-open');

/** Whether focus() reached `el` (false when it is inert). */
function canFocus(el: HTMLElement): boolean {
  el.focus();
  const root = el.getRootNode() as Document | ShadowRoot;
  const reached = root.activeElement === el;
  el.blur();
  return reached;
}

describe('minnow-toast-region semantics', () => {
  it('is a named section in a manual popover, open only while a toast is shown', async () => {
    const region = await setup(
      `<minnow-toast-region><minnow-toast>Saved</minnow-toast></minnow-toast-region>`,
    );
    const base = part(region, 'base')!;
    await expect(base.localName).to.equal('section');
    await expect(base.getAttribute('popover')).to.equal('manual');
    await expect(base.getAttribute('aria-label')).to.equal('Notifications (F8)');
    // Empty of shown toasts: no popover, so no landmark (decision B).
    await expect(popoverOpen(region)).to.equal(false);

    const toast = region.querySelector('minnow-toast')!;
    toast.show();
    await toast.updateComplete;
    await region.updateComplete;
    await expect(popoverOpen(region)).to.equal(true);

    toast.hide();
    await toast.updateComplete;
    await region.updateComplete;
    await expect(popoverOpen(region)).to.equal(false);
    await expect(ariaAttributes(region)).to.equal('');
  });

  it('drops the hotkey from its name when the hotkey is off', async () => {
    const region = await setup(`<minnow-toast-region hotkey=""></minnow-toast-region>`);
    await expect(part(region, 'base')!.getAttribute('aria-label')).to.equal('Notifications');
  });

  it('shows the first max open toasts and queues the rest, in DOM order', async () => {
    const region = await setup(`
      <minnow-toast-region max="2">
        <minnow-toast open>One</minnow-toast>
        <minnow-toast open>Two</minnow-toast>
        <minnow-toast open>Three</minnow-toast>
      </minnow-toast-region>`);
    const [one, two, three] = [...region.querySelectorAll('minnow-toast')];
    await expect(one.matches(':state(queued)')).to.equal(false);
    await expect(two.matches(':state(queued)')).to.equal(false);
    await expect(three.matches(':state(queued)')).to.equal(true);
    await expect(getComputedStyle(three).display).to.equal('none');

    // One closes: the waiting toast appears, and is revealed so it is announced.
    one.hide();
    await one.updateComplete;
    await region.updateComplete;
    await three.updateComplete;
    await expect(three.matches(':state(queued)')).to.equal(false);
    await expect(getComputedStyle(three).display).to.equal('block');
    await expect(part(three, 'content')!.hidden).to.equal(true);
    await frames();
    await three.updateComplete;
    await expect(part(three, 'content')!.hidden).to.equal(false);
  });

  it('treats a max below 1 as 1', async () => {
    const region = await setup(`
      <minnow-toast-region max="0">
        <minnow-toast open>One</minnow-toast>
        <minnow-toast open>Two</minnow-toast>
      </minnow-toast-region>`);
    const [one, two] = [...region.querySelectorAll('minnow-toast')];
    await expect(one.matches(':state(queued)')).to.equal(false);
    await expect(two.matches(':state(queued)')).to.equal(true);
  });
});

describe('minnow-toast semantics', () => {
  it('puts a status live region around the heading and message only', async () => {
    const region = await setup(`
      <minnow-toast-region>
        <minnow-toast><span slot="heading">Archived</span>Conversation archived.<button slot="actions">Undo</button></minnow-toast>
      </minnow-toast-region>`);
    const toast = region.querySelector('minnow-toast')!;
    const message = part(toast, 'message')!;
    await expect(message.getAttribute('role')).to.equal('status');
    const slots = [...message.querySelectorAll('slot')].map((s) => s.name || '(default)');
    await expect(slots.join()).to.equal('heading,(default)');
    // The actions and the close button are outside it (decision C).
    await expect(message.querySelector('button, slot[name="actions"]') === null).to.equal(true);
    await expect(part(toast, 'close')!.localName).to.equal('button');
    await expect(part(toast, 'close')!.getAttribute('type')).to.equal('button');
    await expect(part(toast, 'close')!.getAttribute('aria-label')).to.equal('Close: Archived');
    await expect(part(toast, 'close')!.querySelector('svg')!.getAttribute('aria-hidden')).to.equal(
      'true',
    );
    await expect(ariaAttributes(toast)).to.equal('');
  });

  it('uses role="alert" while assertive', async () => {
    const toast = await fixture<MinnowToast>(html`<minnow-toast assertive>Failed</minnow-toast>`);
    await expect(part(toast, 'message')!.getAttribute('role')).to.equal('alert');
    toast.assertive = false;
    await toast.updateComplete;
    await expect(part(toast, 'message')!.getAttribute('role')).to.equal('status');
  });

  it('hides its message for a frame when shown, then reveals it; show() again repeats it', async () => {
    const toast = await fixture<MinnowToast>(
      html`<minnow-toast><span slot="heading">H</span>Saved</minnow-toast>`,
    );
    toast.show();
    await toast.updateComplete;
    await expect(part(toast, 'content')!.hidden).to.equal(true);
    await expect(part(toast, 'heading')!.hidden).to.equal(true);
    await frames();
    await toast.updateComplete;
    await expect(part(toast, 'content')!.hidden).to.equal(false);
    await expect(part(toast, 'heading')!.hidden).to.equal(false);

    toast.show();
    await toast.updateComplete;
    await expect(part(toast, 'content')!.hidden).to.equal(true);
    await frames();
    await toast.updateComplete;
    await expect(part(toast, 'content')!.hidden).to.equal(false);
  });

  it('closing during the reveal leaves nothing hidden for the next show', async () => {
    const toast = await fixture<MinnowToast>(html`<minnow-toast>Saved</minnow-toast>`);
    toast.show();
    await toast.updateComplete;
    toast.hide();
    await toast.updateComplete;
    await expect(part(toast, 'content')!.hidden).to.equal(false);
  });

  it('is shown at once when open in the markup while the page loads', async () => {
    Object.defineProperty(document, 'readyState', { value: 'loading', configurable: true });
    try {
      const el = document.createElement('minnow-toast');
      el.textContent = 'In the page markup.';
      el.open = true;
      document.body.append(el);
      await el.updateComplete;
      await expect(part(el, 'content')!.hidden).to.equal(false);
      el.remove();
    } finally {
      delete (document as unknown as { readyState?: string }).readyState;
    }
    await expect(document.readyState).to.equal('complete');
  });

  it('has no icon when neutral, the tone icon otherwise, and a slotted icon over either', async () => {
    const toast = await fixture<MinnowToast>(html`<minnow-toast open>Hi</minnow-toast>`);
    const icon = part(toast, 'icon')!;
    await expect(icon.getAttribute('aria-hidden')).to.equal('true');
    await expect(icon.hidden).to.equal(true);
    for (const variant of TOAST_VARIANTS) {
      toast.variant = variant;
      await toast.updateComplete;
      await expect(icon.hidden).to.equal(false);
      await expect(icon.querySelector('slot svg') !== null).to.equal(true);
    }
    toast.variant = undefined;
    const custom = document.createElement('span');
    custom.slot = 'icon';
    custom.setAttribute('aria-hidden', 'true');
    toast.append(custom);
    await toast.updateComplete;
    await expect(icon.hidden).to.equal(false);
  });

  it('keeps the close button name in step with the text', async () => {
    const toast = await fixture<MinnowToast>(html`<minnow-toast>Saved</minnow-toast>`);
    toast.textContent = 'Sent';
    await new Promise((r) => setTimeout(r));
    await toast.updateComplete;
    await expect(part(toast, 'close')!.getAttribute('aria-label')).to.equal('Close: Sent');
  });
});

describe('minnow-toast-region in a modal dialog (decision E)', () => {
  it('joins an open Minnow dialog through its toasts slot, usable there, and goes back after', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<div>
        <p id="before">Before</p>
        <minnow-toast-region><minnow-toast>Saved</minnow-toast></minnow-toast-region>
        <p id="after">After</p>
        <minnow-dialog label="Settings"><p>Body</p></minnow-dialog>
      </div>`,
    );
    const region = wrapper.querySelector('minnow-toast-region')!;
    const dialog = wrapper.querySelector<MinnowDialog>('minnow-dialog')!;
    const toast = region.querySelector('minnow-toast')!;
    toast.show();
    await toast.updateComplete;
    await region.updateComplete;
    await frames();

    dialog.show();
    await dialog.updateComplete;
    await region.updateComplete;
    await expect(region.parentElement?.localName).to.equal('minnow-dialog');
    await expect(region.getAttribute('slot')).to.equal('toasts');
    await expect(region.matches(':state(in-dialog)')).to.equal(true);
    await expect(popoverOpen(region)).to.equal(true);
    await expect(canFocus(part(toast, 'close')!)).to.equal(true);
    // Moving isn't a new message: the toast isn't hidden for a reveal.
    await expect(part(toast, 'content')!.hidden).to.equal(false);

    dialog.hide();
    await dialog.updateComplete;
    await region.updateComplete;
    await expect(region.previousElementSibling?.id).to.equal('before');
    await expect(region.nextElementSibling?.id).to.equal('after');
    await expect(region.hasAttribute('slot')).to.equal(false);
    await expect(region.matches(':state(in-dialog)')).to.equal(false);
    await expect(popoverOpen(region)).to.equal(true);
    const comments = [...wrapper.childNodes].filter((n) => n.nodeType === Node.COMMENT_NODE);
    await expect(comments.length).to.equal(0);
  });

  it('outside the dialog its buttons are inert, which is why it moves (measured)', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<div>
        <button id="outside">Outside</button>
        <dialog><p>Native</p></dialog>
      </div>`,
    );
    const native = wrapper.querySelector('dialog')!;
    native.showModal();
    try {
      await expect(canFocus(wrapper.querySelector<HTMLElement>('#outside')!)).to.equal(false);
    } finally {
      native.close();
    }
  });

  it('joins a native modal dialog when a toast is shown, and goes back when it closes', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<div>
        <minnow-toast-region><minnow-toast>Saved</minnow-toast></minnow-toast-region>
        <dialog><p>Native</p></dialog>
      </div>`,
    );
    const region = wrapper.querySelector('minnow-toast-region')!;
    const native = wrapper.querySelector('dialog')!;
    const toast = region.querySelector('minnow-toast')!;
    native.showModal();
    toast.show();
    await toast.updateComplete;
    await region.updateComplete;
    await expect(region.parentElement?.localName).to.equal('dialog');
    await expect(region.hasAttribute('slot')).to.equal(false);
    await expect(canFocus(part(toast, 'close')!)).to.equal(true);

    // Chromium fires `close` later than a zero timeout (measured), so wait for the event itself.
    const closed = oneEvent(native, 'close');
    native.close();
    await closed;
    await region.updateComplete;
    await expect(region.parentElement === wrapper).to.equal(true);
    await expect(popoverOpen(region)).to.equal(true);
  });

  it('follows the topmost of two dialogs', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<div>
        <minnow-toast-region><minnow-toast open>Saved</minnow-toast></minnow-toast-region>
        <minnow-dialog id="a" label="A"><p>A</p></minnow-dialog>
        <minnow-dialog id="b" label="B"><p>B</p></minnow-dialog>
      </div>`,
    );
    const region = wrapper.querySelector('minnow-toast-region')!;
    const [a, b] = [...wrapper.querySelectorAll<MinnowDialog>('minnow-dialog')];
    a.show();
    await a.updateComplete;
    await region.updateComplete;
    await expect(region.parentElement?.id).to.equal('a');
    b.show();
    await b.updateComplete;
    await region.updateComplete;
    await expect(region.parentElement?.id).to.equal('b');
    b.hide();
    await b.updateComplete;
    await region.updateComplete;
    await expect(region.parentElement?.id).to.equal('a');
    a.hide();
    await a.updateComplete;
    await region.updateComplete;
    await expect(region.parentElement === wrapper).to.equal(true);
  });

  it('removed by the page while in a dialog, it leaves no marker behind', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<div>
        <minnow-toast-region><minnow-toast open>Saved</minnow-toast></minnow-toast-region>
        <minnow-dialog label="A"><p>A</p></minnow-dialog>
      </div>`,
    );
    const region = wrapper.querySelector('minnow-toast-region')!;
    const dialog = wrapper.querySelector<MinnowDialog>('minnow-dialog')!;
    dialog.show();
    await dialog.updateComplete;
    await region.updateComplete;
    region.remove();
    const comments = [...wrapper.childNodes].filter((n) => n.nodeType === Node.COMMENT_NODE);
    await expect(comments.length).to.equal(0);
    dialog.hide();
  });
});

describe('minnow-toast axe', () => {
  // axe measures text blended with the page during a fade-in (CLAUDE.md section 5), so no motion.
  it('passes with toasts of every tone, a heading, actions, and an assertive one', async () => {
    const region = await setup(`
      <minnow-toast-region max="6" style="--minnow-toast-motion-duration: 0s">
        <minnow-toast open>Neutral</minnow-toast>
        <minnow-toast open variant="info">Info</minnow-toast>
        <minnow-toast open variant="success"><span slot="heading">Done</span>Export ready.<button slot="actions">Download</button></minnow-toast>
        <minnow-toast open variant="warning">Warning</minnow-toast>
        <minnow-toast open variant="danger" assertive>Couldn't sync.<button slot="actions">Retry</button></minnow-toast>
      </minnow-toast-region>`);
    await frames();
    await expect(region.parentElement!).to.be.accessible();
  });

  it('passes in a modal dialog', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<div>
        <minnow-toast-region style="--minnow-toast-motion-duration: 0s"
          ><minnow-toast open>Saved</minnow-toast></minnow-toast-region
        >
        <minnow-dialog label="Settings"><p>Body</p></minnow-dialog>
      </div>`,
    );
    const dialog = wrapper.querySelector<MinnowDialog>('minnow-dialog')!;
    dialog.show();
    await dialog.updateComplete;
    await frames();
    await expect(wrapper).to.be.accessible();
    dialog.hide();
  });
});

// Stage 5: keyboard, focus, events, and timing (toast.spec.md, Keyboard, Focus rules, Events,
// decision D). Keys are real key events (sendKeys); keyboard focus starts from a real Tab.

/** A description of the focused element, through shadow roots, for string comparisons. */
function focused(): string {
  const el = deepActiveElement();
  if (!el) return 'none';
  const root = el.getRootNode();
  const host = root instanceof ShadowRoot ? (root.host as HTMLElement) : null;
  const label = el.id || (el.getAttribute('aria-label') ?? '');
  return host
    ? `${host.id || host.localName}>${el.getAttribute('part') ?? el.localName}`
    : label || el.localName;
}

/** Records close events on `el` as `type:cause` strings. */
function recordCloses(el: HTMLElement): string[] {
  const seen: string[] = [];
  for (const type of ['minnow-before-close', 'minnow-close']) {
    el.addEventListener(type, (e) => {
      const d = (e as unknown as CustomEvent<MinnowToastCloseEventDetail>).detail;
      seen.push(`${type}:${d.cause}:${String(d.open)}`);
    });
  }
  return seen;
}

/** Whether a native button is in this engine's Tab order (Safari's defaults leave it out). */
async function buttonsTabbable(): Promise<boolean> {
  const wrapper = await fixture<HTMLElement>(
    html`<div><input id="a" /><button id="b">B</button></div>`,
  );
  wrapper.querySelector<HTMLInputElement>('#a')!.focus();
  await sendKeys({ press: 'Tab' });
  const result = document.activeElement?.id === 'b';
  wrapper.remove();
  return result;
}

/** A page with a field, a region of shown toasts, and a field after it. */
async function page(toasts: string, regionAttrs = ''): Promise<HTMLElement> {
  const wrapper = await fixture<HTMLElement>(html`<div></div>`);
  wrapper.innerHTML = `<input id="field" aria-label="Field" />
    <minnow-toast-region ${regionAttrs}>${toasts}</minnow-toast-region>
    <input id="after" aria-label="After" />`;
  const region = wrapper.querySelector('minnow-toast-region')!;
  await region.updateComplete;
  for (const t of region.querySelectorAll('minnow-toast')) await t.updateComplete;
  await region.updateComplete;
  return wrapper;
}

describe('minnow-toast keyboard', () => {
  it('hotkey focuses newest toast, and showing a toast never moves focus', async () => {
    const wrapper = await page(
      `<minnow-toast id="one" open>One</minnow-toast><minnow-toast id="two">Two<button slot="actions" id="undo">Undo</button></minnow-toast>`,
    );
    const field = wrapper.querySelector<HTMLInputElement>('#field')!;
    field.focus();
    const two = wrapper.querySelector<MinnowToast>('#two')!;
    two.show();
    await two.updateComplete;
    await expect(focused()).to.equal('field');

    await sendKeys({ press: 'F8' });
    // The newest shown toast's first action (focus()'s rule).
    await expect(focused()).to.equal('undo');
  });

  it('the hotkey does nothing with no toast shown, with a modifier, or when off', async () => {
    const wrapper = await page(`<minnow-toast id="one">One</minnow-toast>`);
    const field = wrapper.querySelector<HTMLInputElement>('#field')!;
    field.focus();
    await sendKeys({ press: 'F8' });
    await expect(focused()).to.equal('field');

    const one = wrapper.querySelector<MinnowToast>('#one')!;
    one.show();
    await one.updateComplete;
    await sendKeys({ press: 'Control+F8' });
    await expect(focused()).to.equal('field');

    const region = wrapper.querySelector<MinnowToastRegion>('minnow-toast-region')!;
    region.hotkey = '';
    await region.updateComplete;
    await sendKeys({ press: 'F8' });
    await expect(focused()).to.equal('field');

    region.hotkey = 'F6';
    await region.updateComplete;
    await sendKeys({ press: 'F6' });
    await expect(focused()).to.equal('one>close');
  });

  it('refuses a character hotkey with one warning, and drops it from the name', async () => {
    const original = console.warn;
    const seen: string[] = [];
    console.warn = (...args: unknown[]) => seen.push(args.map(String).join(' '));
    try {
      const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`, 'hotkey="t"');
      const region = wrapper.querySelector<MinnowToastRegion>('minnow-toast-region')!;
      const field = wrapper.querySelector<HTMLInputElement>('#field')!;
      field.focus();
      await sendKeys({ press: 't' });
      await expect(focused()).to.equal('field');
      await expect(part(region, 'base')!.getAttribute('aria-label')).to.equal('Notifications');
    } finally {
      console.warn = original;
    }
    // Once per page: an earlier test in this file may have logged it already.
    await expect(seen.filter((m) => m.includes('character key')).length <= 1).to.equal(true);
  });

  it('escape closes toast, with cause escape, and focus goes back where the hotkey came from', async () => {
    const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`);
    const one = wrapper.querySelector<MinnowToast>('#one')!;
    const seen = recordCloses(one);
    wrapper.querySelector<HTMLInputElement>('#field')!.focus();
    await sendKeys({ press: 'F8' });
    await expect(focused()).to.equal('one>close');
    await sendKeys({ press: 'Escape' });
    await expect(one.open).to.equal(false);
    await expect(seen.join()).to.equal(
      'minnow-before-close:escape:false,minnow-close:escape:false',
    );
    await expect(focused()).to.equal('field');
  });

  it('escape inside modal keeps dialog open (consumed only when the toast closes)', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<div>
        <minnow-toast-region><minnow-toast id="t" open>Saved</minnow-toast></minnow-toast-region>
        <minnow-dialog label="Settings"><button id="inside">Inside</button></minnow-dialog>
      </div>`,
    );
    const dialog = wrapper.querySelector<MinnowDialog>('minnow-dialog')!;
    const toast = wrapper.querySelector<MinnowToast>('#t')!;
    const region = wrapper.querySelector<MinnowToastRegion>('minnow-toast-region')!;
    dialog.show();
    await dialog.updateComplete;
    await region.updateComplete;
    await sendKeys({ press: 'F8' });
    await expect(focused()).to.equal('t>close');
    await sendKeys({ press: 'Escape' });
    await expect(toast.open).to.equal(false);
    await expect(dialog.open).to.equal(true);
    // Focus returns to where the hotkey came from, inside the dialog.
    await expect(focused()).to.equal('inside');

    // With no toast focused, Escape is the dialog's again.
    await sendKeys({ press: 'Escape' });
    await expect(dialog.open).to.equal(false);
  });

  it('a canceled Escape keeps the toast open and focus in place, and lets Escape through', async () => {
    const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`);
    const one = wrapper.querySelector<MinnowToast>('#one')!;
    one.addEventListener('minnow-before-close', (e) => e.preventDefault());
    let reachedDocument = false;
    const listener = () => (reachedDocument = true);
    document.addEventListener('keydown', listener);
    try {
      one.focus();
      await sendKeys({ press: 'Escape' });
    } finally {
      document.removeEventListener('keydown', listener);
    }
    await expect(one.open).to.equal(true);
    await expect(focused()).to.equal('one>close');
    await expect(reachedDocument).to.equal(true);
  });

  it('tab order matches visual order and leaves the region (no trap)', async () => {
    const tabbable = await buttonsTabbable();
    const wrapper = await page(
      `<minnow-toast id="one" open>One<button slot="actions" id="undo">Undo</button></minnow-toast><minnow-toast id="two" open>Two</minnow-toast>`,
    );
    wrapper.querySelector<HTMLInputElement>('#field')!.focus();
    const order: string[] = [];
    for (let i = 0; i < 4; i++) {
      await sendKeys({ press: 'Tab' });
      order.push(focused());
    }
    // WebKit with Safari's defaults leaves buttons out of the Tab order, as for native buttons
    // (CLAUDE.md section 5, Button); the hotkey reaches them there.
    await expect(order.join()).to.equal(
      tabbable ? 'undo,one>close,two>close,after' : 'after,' + order.slice(1).join(),
    );
  });
});

describe('minnow-toast focus', () => {
  it('focus() takes the first action, else the close button, and nothing while closed', async () => {
    const wrapper = await page(
      `<minnow-toast id="one" open>One<span slot="actions"><button id="a1">A1</button></span></minnow-toast><minnow-toast id="two" open>Two</minnow-toast><minnow-toast id="three">Three</minnow-toast>`,
    );
    wrapper.querySelector<MinnowToast>('#one')!.focus();
    await expect(focused()).to.equal('a1');
    wrapper.querySelector<MinnowToast>('#two')!.focus();
    await expect(focused()).to.equal('two>close');
    wrapper.querySelector<MinnowToast>('#three')!.focus();
    await expect(focused()).to.equal('two>close');
  });

  it('closing a focused toast moves focus to the next shown toast, else the previous one', async () => {
    const wrapper = await page(
      `<minnow-toast id="one" open>One</minnow-toast><minnow-toast id="two" open>Two</minnow-toast><minnow-toast id="three" open>Three</minnow-toast>`,
    );
    const [one, two, three] = [...wrapper.querySelectorAll<MinnowToast>('minnow-toast')];
    two.focus();
    part(two, 'close')!.click();
    await new Promise((r) => setTimeout(r));
    await expect(two.open).to.equal(false);
    await expect(focused()).to.equal('three>close');
    three.hide();
    await three.updateComplete;
    await expect(focused()).to.equal('one>close');
    await expect(one.open).to.equal(true);
  });

  it('closing the last focused toast goes back to where focus came from, else the body', async () => {
    const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`);
    const one = wrapper.querySelector<MinnowToast>('#one')!;
    // Keyboard focus from the field (focusin's relatedTarget), not the hotkey.
    wrapper.querySelector<HTMLInputElement>('#field')!.focus();
    one.focus();
    one.hide();
    await one.updateComplete;
    await expect(focused()).to.equal('field');

    one.show();
    await one.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#field')!.remove();
    one.focus();
    one.hide();
    await one.updateComplete;
    await expect(document.activeElement === document.body).to.equal(true);
  });
});

describe('minnow-toast close events', () => {
  it('the close button fires minnow-before-close then minnow-close with cause close-button', async () => {
    const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`);
    const one = wrapper.querySelector<MinnowToast>('#one')!;
    const seen = recordCloses(one);
    let openInClose = true;
    one.addEventListener('minnow-close', () => (openInClose = one.hasAttribute('open')));
    part(one, 'close')!.click();
    await expect(seen.join()).to.equal(
      'minnow-before-close:close-button:false,minnow-close:close-button:false',
    );
    // minnow-close comes after the toast has closed and rendered (the attribute reflects in the
    // render; the toast may still be fading out).
    await expect(openInClose).to.equal(false);
  });

  it('canceling minnow-before-close, or the click, keeps it open', async () => {
    const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`);
    const one = wrapper.querySelector<MinnowToast>('#one')!;
    one.addEventListener('minnow-before-close', (e) => e.preventDefault(), { once: true });
    part(one, 'close')!.click();
    await expect(one.open).to.equal(true);
    one.addEventListener('click', (e) => e.preventDefault(), { once: true });
    part(one, 'close')!.click();
    await expect(one.open).to.equal(true);
  });

  it('show(), hide(), and toggle() fire nothing; toggle() returns the new state', async () => {
    const toast = await fixture<MinnowToast>(html`<minnow-toast>Hi</minnow-toast>`);
    const seen = recordCloses(toast);
    toast.show();
    await expect(toast.toggle()).to.equal(false);
    await expect(toast.toggle(true)).to.equal(true);
    toast.hide();
    await toast.updateComplete;
    await expect(seen.length).to.equal(0);
  });

  it('region.toast() removes its toast once it has closed, after minnow-close', async () => {
    const region = await setup(`<minnow-toast-region></minnow-toast-region>`);
    const toast = region.toast('Copied');
    await toast.updateComplete;
    let connectedInClose = false;
    toast.addEventListener('minnow-close', () => (connectedInClose = toast.isConnected));
    part(toast, 'close')!.click();
    await expect(connectedInClose).to.equal(true);
    await Promise.resolve();
    await expect(toast.isConnected).to.equal(false);

    const other = region.toast('Saved');
    await other.updateComplete;
    other.hide();
    await other.updateComplete;
    await Promise.resolve();
    await expect(other.isConnected).to.equal(false);
  });

  it('an appended toast stays on the page when it closes', async () => {
    const region = await setup(
      `<minnow-toast-region><minnow-toast open>Kept</minnow-toast></minnow-toast-region>`,
    );
    const toast = region.querySelector('minnow-toast')!;
    toast.hide();
    await toast.updateComplete;
    await Promise.resolve();
    await expect(toast.isConnected).to.equal(true);
  });
});

describe('minnow-toast timing (decision D)', () => {
  it('runs for duration (6000 by default, at least 5000) and closes with cause timeout', async () => {
    const region = await setup(`<minnow-toast-region max="5">
      <minnow-toast id="d" open>Default</minnow-toast>
      <minnow-toast id="short" open duration="1000">Short</minnow-toast>
      <minnow-toast id="long" open duration="9000">Long</minnow-toast>
    </minnow-toast-region>`);
    const [d, short, long] = [...region.querySelectorAll<MinnowToast>('minnow-toast')];
    const near = (t: MinnowToast, ms: number) => {
      const r = t[toastTimer]();
      return r.running && r.remaining !== undefined && r.remaining <= ms && r.remaining > ms - 500;
    };
    await expect(near(d, 6000)).to.equal(true);
    await expect(near(short, 5000)).to.equal(true);
    await expect(near(long, 9000)).to.equal(true);

    const seen = recordCloses(d);
    d[toastTimeout]();
    await expect(d.open).to.equal(false);
    await expect(seen.join()).to.equal(
      'minnow-before-close:timeout:false,minnow-close:timeout:false',
    );
  });

  it('never times out with duration 0, with actions, or while queued', async () => {
    const region = await setup(`<minnow-toast-region max="2">
      <minnow-toast id="zero" open duration="0">Zero</minnow-toast>
      <minnow-toast id="act" open>Act<button slot="actions">Undo</button></minnow-toast>
      <minnow-toast id="q" open>Queued</minnow-toast>
    </minnow-toast-region>`);
    for (const t of region.querySelectorAll<MinnowToast>('minnow-toast')) {
      await expect(t[toastTimer]().remaining).to.equal(undefined);
    }
    // The queued one starts its whole time when it is shown.
    region.querySelector<MinnowToast>('#zero')!.hide();
    await region.querySelector<MinnowToast>('#zero')!.updateComplete;
    await region.updateComplete;
    const q = region.querySelector<MinnowToast>('#q')!;
    await expect((q[toastTimer]().remaining ?? 0) > 5500).to.equal(true);
  });

  it('a canceled timeout waits a whole duration again', async () => {
    const region = await setup(
      `<minnow-toast-region><minnow-toast open duration="7000">T</minnow-toast></minnow-toast-region>`,
    );
    const t = region.querySelector<MinnowToast>('minnow-toast')!;
    t.addEventListener('minnow-before-close', (e) => e.preventDefault(), { once: true });
    t[toastTimeout]();
    await expect(t.open).to.equal(true);
    await expect((t[toastTimer]().remaining ?? 0) > 6500).to.equal(true);
    await expect(t[toastTimer]().running).to.equal(true);
  });

  it('pauses while focus is in the region and resumes with the time left', async () => {
    const wrapper = await page(
      `<minnow-toast id="one" open>One</minnow-toast><minnow-toast id="two" open>Two</minnow-toast>`,
    );
    const [one, two] = [...wrapper.querySelectorAll<MinnowToast>('minnow-toast')];
    await new Promise((r) => setTimeout(r, 60));
    one.focus();
    // Focus on one toast pauses every toast in the region.
    await expect(one[toastTimer]().running).to.equal(false);
    await expect(two[toastTimer]().running).to.equal(false);
    await expect(two.matches(':state(paused)')).to.equal(true);
    const left = two[toastTimer]().remaining!;
    await expect(left < 6000 && left > 4000).to.equal(true);

    wrapper.querySelector<HTMLInputElement>('#after')!.focus();
    await expect(two[toastTimer]().running).to.equal(true);
    await expect(two.matches(':state(paused)')).to.equal(false);
    await expect(two[toastTimer]().remaining! <= left).to.equal(true);
  });

  it('pauses while the mouse moves over the region, until it leaves', async () => {
    const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`);
    const one = wrapper.querySelector<MinnowToast>('#one')!;
    await frames();
    const box = one.getBoundingClientRect();
    await sendMouse({
      type: 'move',
      position: [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)],
    });
    await sendMouse({
      type: 'move',
      position: [Math.round(box.x + box.width / 2) + 1, Math.round(box.y + box.height / 2)],
    });
    await frames(2);
    await expect(one[toastTimer]().running).to.equal(false);
    await sendMouse({ type: 'move', position: [0, 0] });
    await frames(2);
    await expect(one[toastTimer]().running).to.equal(true);
  });

  it('pauses while the page is hidden', async () => {
    const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`);
    const one = wrapper.querySelector<MinnowToast>('#one')!;
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    try {
      document.dispatchEvent(new Event('visibilitychange'));
      await expect(one[toastTimer]().running).to.equal(false);
    } finally {
      delete (document as unknown as { hidden?: boolean }).hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }
    await expect(one[toastTimer]().running).to.equal(true);
  });

  it('resumes with at least one second left', async () => {
    const wrapper = await page(`<minnow-toast id="one" open>One</minnow-toast>`);
    const one = wrapper.querySelector<MinnowToast>('#one')!;
    one.focus();
    // Almost no time left when focus leaves.
    (one as unknown as { remaining: number }).remaining = 10;
    wrapper.querySelector<HTMLInputElement>('#after')!.focus();
    await expect(one[toastTimer]().remaining! > 900).to.equal(true);
  });

  it('show() on a shown toast starts its time over', async () => {
    const region = await setup(
      `<minnow-toast-region><minnow-toast open>T</minnow-toast></minnow-toast-region>`,
    );
    const t = region.querySelector<MinnowToast>('minnow-toast')!;
    (t as unknown as { remaining: number }).remaining = 2000;
    t.show();
    await t.updateComplete;
    await expect((t[toastTimer]().remaining ?? 0) > 5500).to.equal(true);
  });
});

describe('minnow-toast-region focus while moving (decision E)', () => {
  it('keeps focus on a toast action when a dialog it opened closes and the region moves back', async () => {
    const wrapper = await fixture<HTMLElement>(
      html`<div>
        <minnow-toast-region
          ><minnow-toast id="t" open
            >Exported<button slot="actions" id="view">View</button></minnow-toast
          ></minnow-toast-region
        >
        <minnow-dialog label="Export"><button id="inside">OK</button></minnow-dialog>
      </div>`,
    );
    const dialog = wrapper.querySelector<MinnowDialog>('minnow-dialog')!;
    const region = wrapper.querySelector<MinnowToastRegion>('minnow-toast-region')!;
    const view = wrapper.querySelector<HTMLButtonElement>('#view')!;
    view.focus();
    dialog.show();
    await dialog.updateComplete;
    await region.updateComplete;
    await expect(region.parentElement === dialog).to.equal(true);
    // The region is inside the dialog: put focus on its action, as the dialog closing would.
    view.focus();
    dialog.hide();
    await dialog.updateComplete;
    await region.updateComplete;
    await expect(region.parentElement === wrapper).to.equal(true);
    await expect(focused()).to.equal('view');
  });
});

// Stage 6: styling (toast.visual.md). Colors are read with motion set to 0s, since an eased color
// reads as the old value right after a state change (CLAUDE.md section 5, All (testing)).

describe('minnow-toast styling', () => {
  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
    document.documentElement.removeAttribute('dir');
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
    await setViewport({ width: 800, height: 600 });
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

  const still = 'style="--minnow-motion-duration-short: 0s; --minnow-toast-motion-duration: 0s"';

  async function one(toast: string, regionAttrs = ''): Promise<MinnowToast> {
    const region = await setup(
      `<minnow-toast-region ${regionAttrs}>${toast}</minnow-toast-region>`,
    );
    await frames();
    const item = region.querySelector('minnow-toast')!;
    // In a full three-engine run the region can be shown, and the live region revealed, a few
    // frames later than when the file runs alone: wait until the toast is laid out and revealed.
    for (
      let i = 0;
      i < 30 && (item.getBoundingClientRect().height === 0 || part(item, 'content')!.hidden);
      i++
    ) {
      await frames(1);
    }
    return item;
  }

  const center = (r: DOMRect): number => r.top + r.height / 2;

  it("uses each tone's tokens for background, text, border, and icon; neutral the raised surface", async () => {
    for (const v of TOAST_VARIANTS) {
      const el = await one(`<minnow-toast open variant="${v}">Message.</minnow-toast>`);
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
    const neutral = await one('<minnow-toast open>Message.</minnow-toast>');
    const base = getComputedStyle(part(neutral, 'base')!);
    await expect([base.backgroundColor, base.color]).to.deep.equal([
      resolve('var(--minnow-color-surface-raised)'),
      resolve('var(--minnow-color-text)'),
    ]);
  });

  it('text and × have 4.5:1, the icon and focus ring 3:1, every tone, light and dark', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      for (const v of ['', ...TOAST_VARIANTS]) {
        const variant = v ? `variant="${v}"` : '';
        const el = await one(`<minnow-toast open ${variant}>Message.</minnow-toast>`);
        const base = getComputedStyle(part(el, 'base')!);
        const close = getComputedStyle(part(el, 'close')!).color;
        const icon = v ? getComputedStyle(part(el, 'icon')!).color : base.color;
        const ring = resolve('var(--minnow-focus-ring-color)');
        const ratios = [
          contrast(base.color, base.backgroundColor) >= 4.5,
          contrast(close, base.backgroundColor) >= 4.5,
          contrast(icon, base.backgroundColor) >= 3,
          contrast(ring, base.backgroundColor) >= 3,
        ];
        await expect(`${theme} ${v || 'neutral'} ${ratios.join()}`).to.equal(
          `${theme} ${v || 'neutral'} true,true,true,true`,
        );
      }
    }
  });

  it('component tokens win over the tone', async () => {
    const el = await one(
      '<minnow-toast open variant="danger" style="--minnow-toast-bg: rgb(1, 2, 3); --minnow-toast-radius: 0px; --minnow-toast-icon-color: rgb(4, 5, 6)">Message.</minnow-toast>',
    );
    const base = getComputedStyle(part(el, 'base')!);
    await expect([
      base.backgroundColor,
      base.borderTopLeftRadius,
      getComputedStyle(part(el, 'icon')!).color,
    ]).to.deep.equal(['rgb(1, 2, 3)', '0px', 'rgb(4, 5, 6)']);
  });

  it('the close button is at least 24×24 and, with the icon, centered on the first line', async () => {
    for (const markup of [
      '<minnow-toast open variant="info">One line.</minnow-toast>',
      '<minnow-toast open variant="info"><span slot="heading">Heading</span>A message under it that runs on.</minnow-toast>',
    ]) {
      const el = await one(markup);
      const hasHeading = markup.includes('slot="heading"');
      const heading = part(el, 'heading')!;
      // The live region's reveal can take more than a few frames in a full three-engine run.
      for (let i = 0; i < 30 && hasHeading && heading.hidden; i++) await frames(1);
      const close = part(el, 'close')!.getBoundingClientRect();
      const icon = part(el, 'icon')!.getBoundingClientRect();
      const line = (hasHeading ? heading : part(el, 'message')!).getBoundingClientRect();
      await expect([
        `${close.width >= 24 && close.height >= 24} ${close.width}x${close.height}`,
        Math.abs(center(close) - center(line)) <= 1,
        Math.abs(center(icon) - center(line)) <= 1,
      ]).to.deep.equal([`true ${close.width}x${close.height}`, true, true]);
    }
  });

  it('a page token below 24px does not shrink the close button', async () => {
    const el = await one(
      '<minnow-toast open style="--minnow-toast-close-size: 12px">Message.</minnow-toast>',
    );
    const close = part(el, 'close')!.getBoundingClientRect();
    await expect(
      `${close.width >= 24 && close.height >= 24} ${close.width}x${close.height}`,
    ).to.equal(`true ${close.width}x${close.height}`);
  });

  it('hover fills the close button with the text color and draws the × in the background', async () => {
    const el = await one(`<minnow-toast open variant="success" ${still}>Message.</minnow-toast>`);
    const close = part(el, 'close')!;
    const base = getComputedStyle(part(el, 'base')!);
    const r = close.getBoundingClientRect();
    await sendMouse({ type: 'move', position: [r.x + r.width / 2, r.y + r.height / 2] });
    await frames(2);
    const cs = getComputedStyle(close);
    const hovers = matchMedia('(hover: hover)').matches;
    await expect([cs.backgroundColor, cs.color]).to.deep.equal(
      hovers ? [base.color, base.backgroundColor] : ['rgba(0, 0, 0, 0)', base.color],
    );
    await sendMouse({ type: 'move', position: [0, 0] });
  });

  it('keyboard focus draws the focus ring on the close button', async () => {
    const wrapper = await page(`<minnow-toast open ${still}>Message.</minnow-toast>`);
    const field = wrapper.querySelector<HTMLInputElement>('#field')!;
    field.focus();
    await sendKeys({ press: 'F8' });
    await frames(2);
    const el = wrapper.querySelector('minnow-toast')!;
    const close = part(el, 'close')!;
    await expect(el.shadowRoot!.activeElement === close).to.equal(true);
    const cs = getComputedStyle(close);
    if (!close.matches(':focus-visible')) return;
    await expect([cs.outlineStyle, cs.outlineColor]).to.deep.equal([
      'solid',
      resolve('var(--minnow-focus-ring-color)'),
    ]);
  });

  it('places the region the inset from each edge, and centers it', async () => {
    // Within half a pixel: Firefox lays the region out at fractional positions.
    const at = (a: number) => Math.abs(a - 16) < 0.5;
    const centered = (r: DOMRect) => Math.abs(r.left - (innerWidth - r.right)) <= 1;
    const expected: Record<string, (r: DOMRect) => boolean> = {
      'top-start': (r) => at(r.top) && at(r.left),
      'top-center': (r) => at(r.top) && centered(r),
      'top-end': (r) => at(r.top) && at(innerWidth - r.right),
      'bottom-start': (r) => at(innerHeight - r.bottom) && at(r.left),
      'bottom-center': (r) => at(innerHeight - r.bottom) && centered(r),
      'bottom-end': (r) => at(innerHeight - r.bottom) && at(innerWidth - r.right),
    };
    for (const p of TOAST_PLACEMENTS) {
      const el = await one('<minnow-toast open>Message.</minnow-toast>', `placement="${p}"`);
      const region = el.closest('minnow-toast-region')!;
      const r = part(region, 'base')!.getBoundingClientRect();
      await expect(`${p} ${expected[p](r)} ${Math.round(r.width)}`).to.equal(`${p} true 384`);
    }
  });

  it('RTL: start is the right edge, and the icon sits at the inline start', async () => {
    document.documentElement.dir = 'rtl';
    const el = await one(
      '<minnow-toast open variant="info">رسالة.</minnow-toast>',
      'placement="bottom-start"',
    );
    const region = part(el.closest('minnow-toast-region')!, 'base')!.getBoundingClientRect();
    const [icon, message, close] = ['icon', 'message', 'close'].map((n) =>
      part(el, n)!.getBoundingClientRect(),
    );
    await expect([
      Math.abs(innerWidth - region.right - 16) < 0.5,
      icon.left > message.left,
      close.left < message.left,
    ]).to.deep.equal([true, true, true]);
  });

  it('narrow layout: the region spans the viewport minus the insets, and nothing overflows at 320px', async () => {
    await setViewport({ width: 320, height: 640 });
    const el = await one(
      '<minnow-toast open variant="warning"><span slot="heading">Heading</span>Averyveryverylongwordwithnobreakopportunitiesatallinit, and more text.<button slot="actions">One action</button><button slot="actions">Another action</button></minnow-toast>',
      'placement="top-center"',
    );
    const r = part(el.closest('minnow-toast-region')!, 'base')!.getBoundingClientRect();
    const base = part(el, 'base')!;
    await expect([
      Math.abs(r.left - 16) < 0.5,
      Math.abs(innerWidth - r.right - 16) < 0.5,
      base.scrollWidth <= Math.ceil(base.getBoundingClientRect().width),
      document.documentElement.scrollWidth <= innerWidth,
    ]).to.deep.equal([true, true, true, true]);
  });

  it('fades and slides over the motion token; reduced motion makes it 0s', async () => {
    const el = await one('<minnow-toast open>Message.</minnow-toast>');
    const seconds = (d: string): number => parseFloat(d) / (d.trim().endsWith('ms') ? 1000 : 1);
    await expect(seconds(getComputedStyle(el).transitionDuration.split(', ')[0])).to.equal(
      seconds(
        getComputedStyle(document.documentElement).getPropertyValue(
          '--minnow-motion-duration-medium',
        ),
      ),
    );
    const supported = await emulateMedia({ reducedMotion: 'reduce' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const durations = [el, part(el, 'close')!].map((n) =>
      getComputedStyle(n)
        .transitionDuration.split(', ')
        .every((d) => parseFloat(d) === 0),
    );
    await expect(durations).to.deep.equal([true, true]);
  });

  it('forced colors: Canvas and CanvasText, the × in ButtonText, no shadow', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await one('<minnow-toast open variant="danger">Message.</minnow-toast>');
    const base = getComputedStyle(part(el, 'base')!);
    await expect([
      base.backgroundColor,
      base.borderTopColor,
      getComputedStyle(part(el, 'icon')!).color,
      getComputedStyle(part(el, 'close')!).color,
      base.boxShadow,
    ]).to.deep.equal([
      resolve('Canvas'),
      resolve('CanvasText'),
      resolve('CanvasText'),
      resolve('ButtonText'),
      'none',
    ]);
  });

  it('axe passes in the dark theme', async () => {
    document.documentElement.setAttribute('data-minnow-theme', 'dark');
    // Motion off: mid-fade, axe blends the toast with the page behind it.
    const region = await setup(`
      <minnow-toast-region max="6" ${still}>
        <minnow-toast open>Neutral</minnow-toast>
        <minnow-toast open variant="info"><span slot="heading">Info</span>Message.</minnow-toast>
        <minnow-toast open variant="success">Success</minnow-toast>
        <minnow-toast open variant="warning">Warning</minnow-toast>
        <minnow-toast open variant="danger" assertive>Danger</minnow-toast>
      </minnow-toast-region>`);
    await frames();
    await expect(region.parentElement!).to.be.accessible();
  });
});

// Stage 7: every property, method, and event in the API tables, the native button keys, attribute
// changes while shown, removal, a toast outside a region, and axe in the remaining states.

/** Toasts in a region, waited on until each one's live region is revealed. */
async function shown(markup: string, regionAttrs = ''): Promise<MinnowToastRegion> {
  const region = await setup(`<minnow-toast-region ${regionAttrs}>${markup}</minnow-toast-region>`);
  await frames();
  return region;
}

/** Captures console.warn while `run` runs. */
async function warnings(run: () => Promise<void>): Promise<string[]> {
  const seen: string[] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => seen.push(args.map(String).join(' '));
  try {
    await run();
  } finally {
    console.warn = original;
  }
  return seen;
}

describe('minnow-toast events and native keys', () => {
  it('minnow-before-close and minnow-close bubble out of the shadow root; only the first is cancelable', async () => {
    const region = await shown('<minnow-toast id="one" open>One</minnow-toast>');
    const one = region.querySelector<MinnowToast>('#one')!;
    const seen: string[] = [];
    const record = (e: Event) =>
      seen.push(`${e.type}:${e.bubbles}:${e.composed}:${e.cancelable}:${(e.target as Element).id}`);
    document.addEventListener('minnow-before-close', record);
    document.addEventListener('minnow-close', record);
    try {
      part(one, 'close')!.click();
    } finally {
      document.removeEventListener('minnow-before-close', record);
      document.removeEventListener('minnow-close', record);
    }
    await expect(seen.join()).to.equal(
      'minnow-before-close:true:true:true:one,minnow-close:true:true:false:one',
    );
  });

  for (const key of ['Enter', 'Space']) {
    it(`${key} on the close button closes the toast with cause close-button`, async () => {
      const wrapper = await page('<minnow-toast id="one" open>One</minnow-toast>');
      const one = wrapper.querySelector<MinnowToast>('#one')!;
      wrapper.querySelector<HTMLInputElement>('#field')!.focus();
      await sendKeys({ press: 'F8' });
      await expect(focused()).to.equal('one>close');
      const seen = recordCloses(one);
      await sendKeys({ press: key });
      await one.updateComplete;
      await expect([one.open, seen.join()].join()).to.equal(
        'false,minnow-before-close:close-button:false,minnow-close:close-button:false',
      );
    });
  }

  it('Shift+Tab goes back through the buttons in reverse order, then out of the region', async () => {
    const tabbable = await buttonsTabbable();
    const wrapper = await page(
      `<minnow-toast id="one" open>One<button slot="actions" id="undo">Undo</button></minnow-toast><minnow-toast id="two" open>Two</minnow-toast>`,
    );
    wrapper.querySelector<HTMLInputElement>('#after')!.focus();
    const order: string[] = [];
    for (let i = 0; i < 4; i++) {
      await sendKeys({ press: 'Shift+Tab' });
      order.push(focused());
    }
    await expect(order.join()).to.equal(
      tabbable ? 'two>close,one>close,undo,field' : 'field,' + order.slice(1).join(),
    );
  });
});

describe('minnow-toast attributes and changes while shown', () => {
  it('an unknown placement reads as bottom-end and an unknown variant as neutral, each warning once', async () => {
    resetVariantWarnings();
    let region!: MinnowToastRegion;
    const seen = await warnings(async () => {
      region = await shown(
        '<minnow-toast open variant="ghost">A</minnow-toast><minnow-toast open variant="ghost">B</minnow-toast>',
        'placement="middle"',
      );
    });
    const base = part(region, 'base')!;
    const [a, b] = [...region.querySelectorAll<MinnowToast>('minnow-toast')];
    await expect([
      region.placement,
      base.dataset.block,
      base.dataset.inline,
      String(a.variant),
      String(b.variant),
      part(a, 'icon')!.hidden,
    ]).to.deep.equal(['bottom-end', 'bottom', 'end', 'undefined', 'undefined', true]);
    await expect([
      seen.filter((w) => w.includes('"middle"')).length,
      seen.filter((w) => w.includes('"ghost"')).length,
    ]).to.deep.equal([1, 1]);
  });

  it('placement and label changes apply while a toast is shown', async () => {
    const region = await shown('<minnow-toast open>One</minnow-toast>');
    const base = part(region, 'base')!;
    region.placement = 'top-start';
    region.label = 'Alerts';
    await region.updateComplete;
    await expect([
      region.getAttribute('placement'),
      base.dataset.block,
      base.dataset.inline,
      base.getAttribute('aria-label'),
      popoverOpen(region),
    ]).to.deep.equal(['top-start', 'top', 'start', 'Alerts', true]);
    region.label = undefined;
    await region.updateComplete;
    await expect(base.getAttribute('aria-label')).to.equal('Notifications (F8)');
  });

  it('raising max shows queued toasts; lowering it queues the newest again', async () => {
    const region = await shown(
      '<minnow-toast id="a" open>A</minnow-toast><minnow-toast id="b" open>B</minnow-toast>',
      'max="1"',
    );
    const b = region.querySelector<MinnowToast>('#b')!;
    await expect(b.matches(':state(queued)')).to.equal(true);
    region.max = 2;
    await region.updateComplete;
    await b.updateComplete;
    await expect([b.matches(':state(queued)'), getComputedStyle(b).display]).to.deep.equal([
      false,
      'block',
    ]);
    region.max = 1;
    await region.updateComplete;
    await expect(b.matches(':state(queued)')).to.equal(true);
  });

  it('a heading and actions added later show; actions stop the countdown, and removing them starts it', async () => {
    const region = await shown('<minnow-toast open>Saved</minnow-toast>');
    const t = region.querySelector<MinnowToast>('minnow-toast')!;
    await expect(t[toastTimer]().running).to.equal(true);
    t.insertAdjacentHTML(
      'beforeend',
      '<span slot="heading">Done</span><button slot="actions">Undo</button>',
    );
    await frames(2);
    await t.updateComplete;
    await expect([
      part(t, 'heading')!.hidden,
      part(t, 'actions')!.hidden,
      String(t[toastTimer]().remaining),
      part(t, 'close')!.getAttribute('aria-label'),
    ]).to.deep.equal([false, false, 'undefined', 'Close: Done']);
    t.querySelector('[slot="actions"]')!.remove();
    await frames(2);
    await t.updateComplete;
    await expect([part(t, 'actions')!.hidden, t[toastTimer]().running]).to.deep.equal([true, true]);
  });

  it('duration 0 set while shown stops the countdown; a duration set again starts it', async () => {
    const region = await shown('<minnow-toast open>Saved</minnow-toast>');
    const t = region.querySelector<MinnowToast>('minnow-toast')!;
    t.duration = 0;
    await t.updateComplete;
    await expect(String(t[toastTimer]().remaining)).to.equal('undefined');
    t.duration = 8000;
    await t.updateComplete;
    await expect((t[toastTimer]().remaining ?? 0) > 7500).to.equal(true);
  });

  it('region.toast() takes assertive and duration 0', async () => {
    const region = await fixture<MinnowToastRegion>(
      html`<minnow-toast-region></minnow-toast-region>`,
    );
    const t = region.toast('Couldn’t sync', { variant: 'danger', assertive: true, duration: 0 });
    await t.updateComplete;
    await frames();
    await expect([
      part(t, 'message')!.getAttribute('role'),
      t.hasAttribute('assertive'),
      String(t[toastTimer]().remaining),
      part(t, 'heading')!.hidden,
    ]).to.deep.equal(['alert', true, 'undefined', true]);
  });
});

describe('minnow-toast removal and standalone use', () => {
  it('a toast removed from the page stops its countdown; put back, it starts a whole one', async () => {
    const region = await shown('<minnow-toast open duration="7000">Saved</minnow-toast>');
    const t = region.querySelector<MinnowToast>('minnow-toast')!;
    t.remove();
    await expect(t[toastTimer]().running).to.equal(false);
    region.append(t);
    await t.updateComplete;
    await region.updateComplete;
    await expect([t[toastTimer]().running, (t[toastTimer]().remaining ?? 0) > 6500]).to.deep.equal([
      true,
      true,
    ]);
  });

  it('a removed region no longer listens for its hotkey', async () => {
    const wrapper = await page('<minnow-toast id="one" open>One</minnow-toast>');
    const region = wrapper.querySelector('minnow-toast-region')!;
    const field = wrapper.querySelector<HTMLInputElement>('#field')!;
    region.remove();
    field.focus();
    await sendKeys({ press: 'F8' });
    await expect(focused()).to.equal('field');
  });

  it('a toast outside a region shows, pauses on its own focus, and closes on Escape', async () => {
    const t = await fixture<MinnowToast>(html`<minnow-toast open>On its own</minnow-toast>`);
    await frames();
    await expect([
      getComputedStyle(t).display,
      part(t, 'message')!.getAttribute('role'),
      t[toastTimer]().running,
    ]).to.deep.equal(['block', 'status', true]);
    t.focus();
    await expect([t.matches(':state(paused)'), t[toastTimer]().running]).to.deep.equal([
      true,
      false,
    ]);
    const seen = recordCloses(t);
    await sendKeys({ press: 'Escape' });
    await t.updateComplete;
    await expect([t.open, seen.join()].join()).to.equal(
      'false,minnow-before-close:escape:false,minnow-close:escape:false',
    );
  });
});

describe('minnow-toast axe in every state', () => {
  afterEach(() => document.documentElement.removeAttribute('dir'));

  // Motion off: mid-fade, axe blends a toast with the page (CLAUDE.md section 5, All (testing)).
  const still = 'style="--minnow-toast-motion-duration: 0s"';

  it('passes with a queued toast and a paused one', async () => {
    const region = await shown(
      '<minnow-toast id="a" open>A</minnow-toast><minnow-toast open>Queued</minnow-toast>',
      `max="1" ${still}`,
    );
    region.querySelector<MinnowToast>('#a')!.focus();
    await expect(region.querySelector<MinnowToast>('#a')!.matches(':state(paused)')).to.equal(true);
    await expect(region.parentElement!).to.be.accessible();
  });

  it('passes with no toast shown (no landmark)', async () => {
    const region = await shown('<minnow-toast>Closed</minnow-toast>');
    await expect(popoverOpen(region)).to.equal(false);
    await expect(region.parentElement!).to.be.accessible();
  });

  it('passes for a toast outside a region, and in right-to-left', async () => {
    const t = await fixture<MinnowToast>(
      html`<div>
        <minnow-toast open variant="warning" style="--minnow-toast-motion-duration: 0s"
          >On its own</minnow-toast
        >
      </div>`,
    );
    await frames();
    await expect(t).to.be.accessible();
    document.documentElement.dir = 'rtl';
    const region = await shown(
      '<minnow-toast open variant="info"><span slot="heading">عنوان</span>رسالة.</minnow-toast>',
      `placement="top-start" ${still}`,
    );
    await expect(region.parentElement!).to.be.accessible();
  });
});

// Stage 9 amendment S1 (WCAG 2.4.11 Focus Not Obscured): where the region would entirely cover
// the focused element, it is drawn at the other block edge until it wouldn't.

describe('minnow-toast-region keeps the focused element visible (amendment S1)', () => {
  afterEach(async () => {
    await setViewport({ width: 800, height: 600 });
  });

  /** A page with a button at the top, a field fixed near one edge, and a region. */
  async function covered(fieldStyle: string, regionAttrs: string): Promise<HTMLElement> {
    const wrapper = await fixture<HTMLElement>(html`<div></div>`);
    wrapper.innerHTML = `<button id="top">Top</button>
      <input id="low" aria-label="Low" style="position: fixed; box-sizing: border-box; ${fieldStyle}" />
      <minnow-toast-region ${regionAttrs}>
        <minnow-toast open>Message sent.<button slot="actions">Undo</button></minnow-toast>
      </minnow-toast-region>`;
    const region = wrapper.querySelector('minnow-toast-region')!;
    await region.updateComplete;
    await frames();
    return wrapper;
  }

  const state = (wrapper: HTMLElement): string => {
    const region = wrapper.querySelector('minnow-toast-region')!;
    return `${part(region, 'base')!.dataset.block}:${region.matches(':state(flipped)')}`;
  };

  /** What is drawn at the center of the field: itself, or the toast over it. */
  const atCenter = (el: Element): string => {
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.localName ?? '';
  };

  it('moves to the top while a toast would entirely cover the focused field, and back when focus leaves it', async () => {
    await setViewport({ width: 320, height: 568 });
    const wrapper = await covered(
      'inset-inline: 16px; inset-block-end: 24px; inline-size: auto',
      'placement="bottom-center"',
    );
    const low = wrapper.querySelector<HTMLInputElement>('#low')!;
    await expect(atCenter(low)).to.equal('minnow-toast');
    low.focus();
    await frames();
    await expect([state(wrapper), atCenter(low)].join()).to.equal('top:true,input');
    wrapper.querySelector<HTMLButtonElement>('#top')!.focus();
    await frames();
    await expect(state(wrapper)).to.equal('bottom:false');
  });

  it('a top placement moves to the bottom', async () => {
    await setViewport({ width: 320, height: 568 });
    const wrapper = await covered(
      'inset-inline: 16px; inset-block-start: 24px; inline-size: auto',
      'placement="top-center"',
    );
    wrapper.querySelector<HTMLInputElement>('#low')!.focus();
    await frames();
    await expect(state(wrapper)).to.equal('bottom:true');
  });

  it('stays at its edge when the toast would cover only part of the focused element', async () => {
    await setViewport({ width: 320, height: 568 });
    const wrapper = await covered(
      'inset-inline: 16px; inset-block-end: 24px; inline-size: auto; block-size: 200px',
      'placement="bottom-center"',
    );
    wrapper.querySelector<HTMLInputElement>('#low')!.focus();
    await frames();
    await expect(state(wrapper)).to.equal('bottom:false');
  });

  it('a focused toast never jumps: with focus inside the region it stays where it is', async () => {
    await setViewport({ width: 320, height: 568 });
    const wrapper = await covered(
      'inset-inline: 16px; inset-block-end: 24px; inline-size: auto',
      'placement="bottom-center"',
    );
    wrapper.querySelector<HTMLInputElement>('#low')!.focus();
    await frames();
    await sendKeys({ press: 'F8' });
    await frames();
    const inside = deepActiveElement();
    const region = wrapper.querySelector('minnow-toast-region')!;
    await expect(
      inside !== null &&
        region.contains(
          inside.getRootNode() instanceof ShadowRoot
            ? (inside.getRootNode() as ShadowRoot).host
            : inside,
        ),
    ).to.equal(true);
    await expect(state(wrapper)).to.equal('top:true');
  });

  it('follows the window: covered only once a narrow window spans the region across the field', async () => {
    const wrapper = await covered(
      'inset-inline-start: 16px; inset-block-end: 24px; inline-size: 200px',
      'placement="bottom-end"',
    );
    wrapper.querySelector<HTMLInputElement>('#low')!.focus();
    await frames();
    await expect(state(wrapper)).to.equal('bottom:false');
    await setViewport({ width: 320, height: 568 });
    await frames(4);
    await expect(state(wrapper)).to.equal('top:true');
  });

  it('closing the last toast puts the region back at its own edge', async () => {
    await setViewport({ width: 320, height: 568 });
    const wrapper = await covered(
      'inset-inline: 16px; inset-block-end: 24px; inline-size: auto',
      'placement="bottom-center"',
    );
    wrapper.querySelector<HTMLInputElement>('#low')!.focus();
    await frames();
    wrapper.querySelector<MinnowToast>('minnow-toast')!.hide();
    await frames();
    await expect(state(wrapper)).to.equal('bottom:false');
  });
});
