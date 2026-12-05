import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowCopyButton } from './copy-button.js';
import '../input/input.js';
import { addDescription, removeDescription } from '../../internal/describedby-controller.js';

/** The host's ElementInternals, where the custom states live (protected in the class). */
function internalsOf(el: MinnowCopyButton): ElementInternals {
  return (el as unknown as { internals: ElementInternals }).internals;
}

const part = (el: MinnowCopyButton, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const base = (el: MinnowCopyButton) => part(el, 'base') as HTMLButtonElement;
const status = (el: MinnowCopyButton) => part(el, 'status').textContent ?? '';

/** Which built-in icon wrapper is showing: 'copy', 'success', or 'error'. */
function shownIcon(el: MinnowCopyButton): string[] {
  return [...el.shadowRoot!.querySelectorAll<HTMLElement>('[data-icon]')]
    .filter((s) => !s.hidden)
    .map((s) => s.dataset.icon!);
}

/** Describes what has focus, as a string, so failed assertions print without serializing DOM. */
function focusOf(el: MinnowCopyButton): string {
  const inner = el.shadowRoot?.activeElement;
  const outer = document.activeElement;
  if (inner === base(el)) return 'inner button';
  if (outer === el) return 'host only';
  return outer ? `${outer.localName}${outer.id ? '#' + outer.id : ''}` : 'nothing';
}

/** Focuses the button and presses a real key. */
async function press(el: MinnowCopyButton, key: 'Enter' | 'Space'): Promise<void> {
  el.focus();
  await sendKeys({ press: key === 'Space' ? ' ' : key });
}

/** Clicks the center of an element with a real mouse event. */
async function clickCenter(target: Element): Promise<void> {
  const rect = target.getBoundingClientRect();
  await sendMouse({
    type: 'click',
    position: [Math.round(rect.x + rect.width / 2), Math.round(rect.y + rect.height / 2)],
  });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Polls until `check` passes, for up to `timeout` ms (a second by default). */
async function waitFor(check: () => boolean, timeout = 1000): Promise<void> {
  const end = performance.now() + timeout;
  while (!check()) {
    if (performance.now() > end) throw new Error('waitFor: timed out');
    await new Promise((r) => setTimeout(r, 10));
  }
}

/**
 * Replaces `navigator.clipboard` with a stub for the length of a test. An own property on
 * `navigator` hides the prototype's getter, and deleting it restores the real clipboard.
 * Playwright can grant clipboard permission in Chromium only, so every engine uses the stub.
 */
function stubClipboard(writeText?: (text: string) => Promise<void>) {
  const calls: string[] = [];
  const clipboard = writeText
    ? {
        writeText: (text: string) => {
          calls.push(text);
          return writeText(text);
        },
      }
    : undefined;
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
  return {
    calls,
    restore: () => delete (navigator as unknown as Record<string, unknown>).clipboard,
  };
}

let clipboard: ReturnType<typeof stubClipboard>;

describe('minnow-copy-button', () => {
  beforeEach(() => {
    clipboard = stubClipboard(() => Promise.resolve());
  });

  afterEach(() => {
    clipboard.restore();
  });

  describe('scaffold', () => {
    it('registers, renders, and has the approved defaults', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button>Copy code</minnow-copy-button>`,
      );

      await expect(customElements.get('minnow-copy-button')).to.equal(MinnowCopyButton);
      expect(el).to.be.instanceOf(MinnowCopyButton);

      await expect(el.value).to.equal('');
      await expect(el.from).to.equal('');
      await expect(el.fromElement).to.equal(null);
      await expect(el.label).to.equal(undefined);
      await expect(el.disabled).to.equal(false);
      await expect(el.feedbackDuration).to.equal(2000);
      // Unset: the status uses the locale's `copied` and `copyFailed` terms.
      await expect(`${el.copiedLabel}|${el.errorLabel}`).to.equal('undefined|undefined');

      // Form-associated only for fieldset-disabled parity (spec decision 3).
      await expect(
        (MinnowCopyButton as unknown as { formAssociated: boolean }).formAssociated,
      ).to.equal(true);
      await expect(el.form).to.equal(null);
    });

    it('reads its attributes', async () => {
      const el = await fixture<MinnowCopyButton>(html`
        <minnow-copy-button
          value="npm install minnow"
          from="snippet"
          label="Copy install command"
          feedback-duration="500"
          copied-label="Copié"
          error-label="Échec"
          disabled
        ></minnow-copy-button>
      `);

      await expect(el.value).to.equal('npm install minnow');
      await expect(el.from).to.equal('snippet');
      await expect(el.label).to.equal('Copy install command');
      await expect(el.feedbackDuration).to.equal(500);
      await expect(el.copiedLabel).to.equal('Copié');
      await expect(el.errorLabel).to.equal('Échec');
      await expect(el.disabled).to.equal(true);
    });
  });

  describe('semantics', () => {
    it('renders a native button, then an empty status region outside it', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button>Copy code</minnow-copy-button>`,
      );
      const button = base(el);
      const region = part(el, 'status');

      await expect(button.localName).to.equal('button');
      await expect(button.type).to.equal('button');
      await expect(region.getAttribute('role')).to.equal('status');
      await expect(region.textContent).to.equal('');
      await expect(button.contains(region)).to.equal(false);
      await expect(button.nextElementSibling).to.equal(region);
    });

    it('puts nothing on the host (CLAUDE.md 3.3)', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button label="Copy">Copy</minnow-copy-button>`,
      );
      const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(attrs).to.deep.equal([]);
      await expect(el.hasAttribute('tabindex')).to.equal(false);
      await expect(internalsOf(el).role ?? null).to.equal(null);
    });

    it('is named by its text, with no aria-label', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button>Copy code</minnow-copy-button>`,
      );
      await expect(base(el).hasAttribute('aria-label')).to.equal(false);
      await expect(part(el, 'label').hidden).to.equal(false);
    });

    it('forwards label to aria-label on the inner button', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button label="Copy install command"></minnow-copy-button>`,
      );
      await expect(base(el).getAttribute('aria-label')).to.equal('Copy install command');
      await expect(part(el, 'label').hidden).to.equal(true);
    });

    // The warning is once per page (module state), so this must be the file's first
    // nameless button.
    it('falls back to "Copy" with no text or label, and warns once per page', async () => {
      const warnings: unknown[][] = [];
      const original = console.warn;
      console.warn = (...args: unknown[]) => warnings.push(args);
      try {
        const wrapper = await fixture<HTMLElement>(html`
          <div>
            <minnow-copy-button value="a"> </minnow-copy-button>
            <minnow-copy-button value="b"></minnow-copy-button>
          </div>
        `);
        const [first, second] = wrapper.querySelectorAll('minnow-copy-button');

        await expect(base(first).getAttribute('aria-label')).to.equal('Copy');
        await expect(base(second).getAttribute('aria-label')).to.equal('Copy');
        await expect(part(first, 'label').hidden).to.equal(true);

        await waitFor(() => warnings.length > 0);
        await new Promise((r) => setTimeout(r, 100));
        await expect(warnings.length).to.equal(1);
        await expect(String(warnings[0][0]).startsWith('minnow-copy-button:')).to.equal(true);
      } finally {
        console.warn = original;
      }
    });

    it('hides its icons from assistive technology and shows the copy icon at rest', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button>Copy code</minnow-copy-button>`,
      );
      await expect(part(el, 'icon').getAttribute('aria-hidden')).to.equal('true');
      await expect(shownIcon(el)).to.deep.equal(['copy']);
    });

    it('disables the inner button with disabled or a disabled fieldset', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button disabled value="x">Copy</minnow-copy-button>`,
      );
      await expect(base(el).disabled).to.equal(true);

      const fieldset = await fixture<HTMLFieldSetElement>(html`
        <fieldset disabled>
          <minnow-copy-button value="x">Copy</minnow-copy-button>
        </fieldset>
      `);
      const inside = fieldset.querySelector('minnow-copy-button')!;
      await inside.updateComplete;
      await expect(base(inside).disabled).to.equal(true);

      fieldset.disabled = false;
      await waitFor(() => !base(inside).disabled);
    });

    it('does not copy while disabled, and copies once enabled (el.click() is not vacuous)', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button disabled value="x">Copy</minnow-copy-button>`,
      );
      el.click();
      base(el).click();
      await new Promise((r) => setTimeout(r, 20));
      await expect(clipboard.calls).to.deep.equal([]);
      el.disabled = false;
      await el.updateComplete;
      el.click();
      await expect(clipboard.calls).to.deep.equal(['x']);
    });
  });

  describe('copying and feedback', () => {
    it('el.click() copies synchronously, with one click reaching page listeners', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="abc">Copy</minnow-copy-button>`,
      );
      const clicks: boolean[] = [];
      el.addEventListener('click', (e) => clicks.push(e.target === el));
      el.click();
      await expect(`${clipboard.calls.join()} ${clicks.join()}`).to.equal('abc true');
    });

    it('an external <label for> copies', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <label for="cb-l">Copy the command</label
          ><minnow-copy-button id="cb-l" value="npm i">Copy</minnow-copy-button>
        </div>`,
      );
      wrapper.querySelector('label')!.click();
      await expect(clipboard.calls).to.deep.equal(['npm i']);
    });

    it('preventDefault() on click, on the element or an ancestor, cancels the copy', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <minnow-copy-button id="a" value="a">A</minnow-copy-button
          ><minnow-copy-button id="b" value="b">B</minnow-copy-button>
        </div>`,
      );
      const [a, b] = [...wrapper.querySelectorAll<MinnowCopyButton>('minnow-copy-button')];
      let copies = 0;
      for (const el of [a, b]) el.addEventListener('minnow-copy', () => copies++);
      a.addEventListener('click', (e) => e.preventDefault());
      await clickCenter(a);
      await press(a, 'Enter');
      wrapper.addEventListener('click', (e) => e.preventDefault(), { once: true });
      await clickCenter(b);
      await wait(20);
      await expect(`${clipboard.calls.length} ${copies}`).to.equal('0 0');
      await clickCenter(b);
      await waitFor(() => clipboard.calls.length === 1);
      await expect(clipboard.calls).to.deep.equal(['b']);
    });

    it('a click whose propagation was stopped still copies', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="s">Copy</minnow-copy-button>`,
      );
      el.addEventListener('click', (e) => e.stopPropagation());
      await clickCenter(el);
      await waitFor(() => clipboard.calls.length === 1);
      await expect(clipboard.calls).to.deep.equal(['s']);
    });

    it('copies value, fires minnow-copy, announces, and returns to rest', async () => {
      const el = await fixture<MinnowCopyButton>(html`
        <minnow-copy-button value="npm install minnow" feedback-duration="500">
          Copy
        </minnow-copy-button>
      `);
      const events: CustomEvent[] = [];
      el.addEventListener('minnow-copy', (e) => events.push(e));

      base(el).click();
      await waitFor(() => events.length === 1);

      await expect(clipboard.calls).to.deep.equal(['npm install minnow']);
      await expect(events[0].detail).to.deep.equal({ value: 'npm install minnow' });
      await expect(events[0].bubbles && events[0].composed).to.equal(true);
      await expect(events[0].cancelable).to.equal(false);

      await el.updateComplete;
      await expect(el.matches(':state(copied)')).to.equal(true);
      await expect(shownIcon(el)).to.deep.equal(['success']);
      await waitFor(() => status(el) === 'Copied');

      // The name never changes (spec, Deviations).
      await expect(base(el).hasAttribute('aria-label')).to.equal(false);

      await waitFor(() => status(el) === '');
      await el.updateComplete;
      await expect(el.matches(':state(copied)')).to.equal(false);
      await expect(shownIcon(el)).to.deep.equal(['copy']);
    });

    it('copies from an element in its own tree: text, or a form control value', async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <div>
          <pre id="cb-snippet">import 'minnow';</pre>
          <input id="cb-input" value="typed text" />
          <minnow-input id="cb-minnow-input" value="field value"
            ><span slot="label">Label text</span></minnow-input
          >
          <minnow-copy-button from="cb-snippet">Copy code</minnow-copy-button>
          <minnow-copy-button from="cb-input">Copy field</minnow-copy-button>
          <minnow-copy-button from="cb-minnow-input">Copy Minnow field</minnow-copy-button>
        </div>
      `);
      const [fromText, fromInput, fromMinnowInput] = wrapper.querySelectorAll('minnow-copy-button');

      base(fromText).click();
      base(fromInput).click();
      base(fromMinnowInput).click();
      await waitFor(() => clipboard.calls.length === 3);
      // A minnow-input gives its value, not its label text.
      await expect(clipboard.calls).to.deep.equal([
        "import 'minnow';",
        'typed text',
        'field value',
      ]);
    });

    it('resolves from inside a shadow root', async () => {
      const host = await fixture<HTMLElement>(html`<div></div>`);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `<span id="cb-inner">shadow text</span>
        <minnow-copy-button from="cb-inner">Copy</minnow-copy-button>`;
      const el = root.querySelector('minnow-copy-button')!;
      await el.updateComplete;

      base(el).click();
      await waitFor(() => clipboard.calls.length === 1);
      await expect(clipboard.calls[0]).to.equal('shadow text');
    });

    it('prefers value, then fromElement, then from', async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <div>
          <span id="cb-by-id">by id</span>
          <minnow-copy-button from="cb-by-id">Copy</minnow-copy-button>
        </div>
      `);
      const el = wrapper.querySelector('minnow-copy-button')!;
      const other = document.createElement('span');
      other.textContent = 'by element';

      el.fromElement = other;
      base(el).click();
      el.value = 'by value';
      base(el).click();
      await waitFor(() => clipboard.calls.length === 2);
      await expect(clipboard.calls).to.deep.equal(['by element', 'by value']);
    });

    it('fails with nothing to copy: a missing id', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button from="cb-missing">Copy</minnow-copy-button>`,
      );
      const errors: CustomEvent<{ error: unknown }>[] = [];
      el.addEventListener('minnow-copy-error', (e) => errors.push(e));

      base(el).click();
      await expect(errors.length).to.equal(1);
      await expect(errors[0].detail.error instanceof Error).to.equal(true);
      await expect(clipboard.calls).to.deep.equal([]);

      await el.updateComplete;
      await expect(el.matches(':state(error)')).to.equal(true);
      await expect(shownIcon(el)).to.deep.equal(['error']);
      await waitFor(() => status(el) === "Couldn't copy");
    });

    it('fails when the clipboard rejects, passing the rejection on', async () => {
      clipboard.restore();
      const denied = new DOMException('Denied', 'NotAllowedError');
      clipboard = stubClipboard(() => Promise.reject(denied));
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x" error-label="Échec">Copy</minnow-copy-button>`,
      );
      const errors: CustomEvent<{ error: unknown }>[] = [];
      el.addEventListener('minnow-copy-error', (e) => errors.push(e));

      base(el).click();
      await waitFor(() => errors.length === 1);
      await expect(errors[0].detail.error).to.equal(denied);
      await waitFor(() => status(el) === 'Échec');
    });

    it('fails when there is no clipboard (an insecure page)', async () => {
      clipboard.restore();
      clipboard = stubClipboard();
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
      );
      const errors: CustomEvent<{ error: unknown }>[] = [];
      el.addEventListener('minnow-copy-error', (e) => errors.push(e));

      base(el).click();
      await expect(errors.length).to.equal(1);
    });

    // Regression (found under CPU load, 2026-11-29): the message is set a frame after the copy.
    // The feedback timer used to start at the copy, so a duration shorter than that frame ended
    // the feedback first and the message was never shown or announced.
    it('announces even when the feedback ends sooner than the next frame', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x" feedback-duration="1">Copy</minnow-copy-button>`,
      );
      const seen: string[] = [];
      const observer = new MutationObserver(() => seen.push(status(el)));
      observer.observe(part(el, 'status'), { childList: true, subtree: true, characterData: true });
      base(el).click();
      await waitFor(() => seen.includes('Copied'));
      await waitFor(() => status(el) === '');
      observer.disconnect();
    });

    it('empties the status, then announces again, on a second copy', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x" copied-label="Copié">Copy</minnow-copy-button>`,
      );
      base(el).click();
      await waitFor(() => status(el) === 'Copié');

      const seen: string[] = [];
      const observer = new MutationObserver(() => seen.push(status(el)));
      observer.observe(part(el, 'status'), { childList: true, subtree: true, characterData: true });
      base(el).click();
      await waitFor(() => seen.at(-1) === 'Copié');
      observer.disconnect();
      await expect(seen.includes('')).to.equal(true);
    });

    it('never submits its form, and a form reset ends the feedback', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-copy-button value="x">Copy</minnow-copy-button>
        </form>
      `);
      const el = form.querySelector('minnow-copy-button')!;
      let submitted = false;
      form.addEventListener('submit', (e) => {
        submitted = true;
        e.preventDefault();
      });

      base(el).click();
      await waitFor(() => status(el) === 'Copied');
      await expect(submitted).to.equal(false);
      await expect(el.form).to.equal(form);

      form.reset();
      await el.updateComplete;
      await expect(status(el)).to.equal('');
      await expect(el.matches(':state(copied)')).to.equal(false);
    });
  });

  describe('keyboard table', () => {
    for (const key of ['Enter', 'Space'] as const) {
      it(`${key} copies, announces, and keeps focus on the button`, async () => {
        const el = await fixture<MinnowCopyButton>(
          html`<minnow-copy-button value="npm install minnow">Copy</minnow-copy-button>`,
        );
        const events: CustomEvent[] = [];
        el.addEventListener('minnow-copy', (e) => events.push(e));

        await press(el, key);
        await waitFor(() => events.length === 1);
        await expect(clipboard.calls).to.deep.equal(['npm install minnow']);
        await waitFor(() => status(el) === 'Copied');
        await expect(focusOf(el)).to.equal('inner button');
      });

      it(`${key} does nothing while disabled`, async () => {
        const el = await fixture<MinnowCopyButton>(
          html`<minnow-copy-button value="x" disabled>Copy</minnow-copy-button>`,
        );
        await press(el, key);
        await wait(30);
        await expect(clipboard.calls).to.deep.equal([]);
        await expect(status(el)).to.equal('');
      });
    }

    it('Space does not scroll the page', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="block-size: 300vh">
          <minnow-copy-button value="x">Copy</minnow-copy-button>
        </div>
      `);
      const el = wrapper.querySelector('minnow-copy-button')!;
      el.focus();
      const before = window.scrollY;
      await sendKeys({ press: ' ' });
      await expect(window.scrollY).to.equal(before);
    });

    // WebKit (Safari defaults) leaves native buttons out of the Tab order (CLAUDE.md section 5,
    // Button row), so Tab and Shift+Tab are compared with a native button in the same engine.
    it('Tab and Shift+Tab reach it as one stop, exactly when they reach a native button', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="a" /><button id="native">Native</button><input id="b" />
          <minnow-copy-button value="x">Copy</minnow-copy-button><input id="after" />
        </div>
      `);
      const el = wrapper.querySelector('minnow-copy-button')!;
      await expect(el.hasAttribute('tabindex')).to.equal(false);

      wrapper.querySelector<HTMLInputElement>('#a')!.focus();
      await sendKeys({ press: 'Tab' });
      const nativeIsTabbable = document.activeElement?.id === 'native';

      wrapper.querySelector<HTMLInputElement>('#b')!.focus();
      await sendKeys({ press: 'Tab' });
      await expect(focusOf(el)).to.equal(nativeIsTabbable ? 'inner button' : 'input#after');
      if (!nativeIsTabbable) return;

      await sendKeys({ press: 'Tab' });
      await expect(focusOf(el)).to.equal('input#after');
      await sendKeys({ press: 'Shift+Tab' });
      await expect(focusOf(el)).to.equal('inner button');
      await sendKeys({ press: 'Shift+Tab' });
      await expect(focusOf(el)).to.equal('input#b');
    });

    it('Tab skips it while disabled', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="before" />
          <minnow-copy-button value="x" disabled>Copy</minnow-copy-button>
          <input id="after" />
        </div>
      `);
      wrapper.querySelector<HTMLInputElement>('#before')!.focus();
      await sendKeys({ press: 'Tab' });
      await expect(document.activeElement?.id).to.equal('after');
    });
  });

  describe('focus rules', () => {
    it('host.focus() focuses the inner button', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
      );
      el.focus();
      await expect(focusOf(el)).to.equal('inner button');
    });

    it('focus never moves through the feedback cycle, success or failure', async function () {
      this.timeout(10000); // two feedback cycles, with room for a busy machine
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-copy-button value="x" feedback-duration="300">Copy</minnow-copy-button>
          <minnow-copy-button from="cb-none" feedback-duration="300">Copy</minnow-copy-button>
        </div>
      `);
      for (const el of wrapper.querySelectorAll('minnow-copy-button')) {
        const button = base(el);
        // Record every status change: polling can miss a short message on a busy machine.
        const seen: string[] = [];
        const observer = new MutationObserver(() => seen.push(status(el)));
        observer.observe(part(el, 'status'), {
          childList: true,
          subtree: true,
          characterData: true,
        });
        await press(el, 'Enter');
        await waitFor(() => seen.some((text) => text !== ''), 3000);
        await expect(focusOf(el)).to.equal('inner button');
        await waitFor(() => status(el) === '' && seen.at(-1) === '', 3000);
        observer.disconnect();
        await el.updateComplete;
        // The same element, still focused and enabled: never re-rendered or disabled.
        await expect(base(el) === button).to.equal(true);
        await expect(button.disabled).to.equal(false);
        await expect(focusOf(el)).to.equal('inner button');
      }
    });

    it('copying again during feedback copies again and restarts the timer', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x" feedback-duration="600">Copy</minnow-copy-button>`,
      );
      await press(el, 'Enter');
      await waitFor(() => status(el) === 'Copied');
      await wait(400);
      await sendKeys({ press: 'Enter' });
      await wait(400);
      // 800 ms after the first copy: past its 600 ms, inside the second copy's window.
      await expect(clipboard.calls).to.deep.equal(['x', 'x']);
      await expect(el.matches(':state(copied)')).to.equal(true);
      await waitFor(() => !el.matches(':state(copied)'));
    });

    it('a real click copies, and focuses it exactly when a click focuses a native button', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="native">Native</button>
          <minnow-copy-button value="clicked">Copy</minnow-copy-button>
        </div>
      `);
      const el = wrapper.querySelector('minnow-copy-button')!;
      await clickCenter(wrapper.querySelector('#native')!);
      const nativeFocusesOnClick = document.activeElement?.id === 'native';
      (document.activeElement as HTMLElement | null)?.blur();

      await clickCenter(el);
      await waitFor(() => clipboard.calls.length === 1);
      await expect(clipboard.calls[0]).to.equal('clicked');
      await expect(focusOf(el) === 'inner button').to.equal(nativeFocusesOnClick);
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
      // Transitions would make color reads depend on timing; the reduced-motion test checks
      // the real token values through prefers-reduced-motion.
      const still = document.createElement('style');
      still.id = 'cb-still';
      still.textContent =
        ':root { --minnow-motion-duration-short: 0s; --minnow-motion-duration-medium: 0s; }';
      document.head.append(still);
    });

    after(() => {
      document.getElementById('cb-still')?.remove();
    });

    afterEach(async () => {
      await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
        () => undefined,
      );
    });

    /** Parses a computed `rgb()` / `rgba()` color into channels. */
    function rgb(color: string): [number, number, number] {
      const [r, g, b] = (color.match(/[\d.]+/g) ?? []).map(Number);
      return [r, g, b];
    }

    /** WCAG 2.x contrast ratio between two computed colors. */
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

    /** Resolves a CSS color (a system color or a `var()`) to its computed value. */
    function resolveColor(value: string, inside: Element = document.body): string {
      const probe = document.createElement('span');
      probe.style.color = value;
      inside.append(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();
      return computed;
    }

    const styleOf = (el: MinnowCopyButton) => getComputedStyle(base(el));
    const icon = (el: MinnowCopyButton, which: string) =>
      el.shadowRoot!.querySelector(`[data-icon="${which}"] svg`)!;

    it('icon-only is square and meets the 24×24 CSS px minimum target size', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x" label="Copy"></minnow-copy-button>`,
      );
      let rect = base(el).getBoundingClientRect();
      await expect(Math.abs(rect.width - rect.height) < 0.5).to.equal(true);
      await expect(rect.width >= 24 && rect.height >= 24).to.equal(true);

      el.style.setProperty('--minnow-copy-button-padding-block', '0px');
      el.style.setProperty('--minnow-copy-button-icon-size', '8px');
      rect = base(el).getBoundingClientRect();
      await expect(rect.width >= 24 && rect.height >= 24).to.equal(true);
    });

    it('looks quiet: surface, text color, subtle edge; component tokens win', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
      );
      const s = styleOf(el);
      await expect(s.backgroundColor).to.equal(resolveColor('var(--minnow-color-surface)'));
      await expect(s.color).to.equal(resolveColor('var(--minnow-color-text)'));
      await expect(s.borderTopColor).to.equal(resolveColor('var(--minnow-color-border-subtle)'));
      await expect(s.borderTopStyle).to.equal('solid');
      await expect(s.boxShadow).to.equal('none');
      await expect(s.borderTopLeftRadius).to.equal('6px');

      el.style.setProperty('--minnow-copy-button-bg', 'rgb(1, 2, 3)');
      el.style.setProperty('--minnow-copy-button-fg', 'rgb(4, 5, 6)');
      await expect(styleOf(el).backgroundColor).to.equal('rgb(1, 2, 3)');
      await expect(styleOf(el).color).to.equal('rgb(4, 5, 6)');
    });

    for (const theme of ['light', 'dark']) {
      it(`text and icons meet 4.5:1 in the ${theme} theme`, async () => {
        const wrapper = await fixture<HTMLDivElement>(html`
          <div data-minnow-theme=${theme}>
            <minnow-copy-button value="x">Copy</minnow-copy-button>
          </div>
        `);
        const el = wrapper.querySelector('minnow-copy-button')!;
        const s = styleOf(el);
        await expect(contrast(s.color, s.backgroundColor) >= 4.5).to.equal(true);
        // Icons are drawn in currentColor, so they share the text's contrast.
        await expect(getComputedStyle(icon(el, 'copy')).stroke).to.equal(s.color);
      });
    }

    it('hover uses the hover background', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
      );
      if (!matchMedia('(hover: hover)').matches) return;
      const rect = base(el).getBoundingClientRect();
      await sendMouse({ type: 'move', position: [Math.round(rect.x + 4), Math.round(rect.y + 4)] });
      // sendMouse resolves before pointerenter is delivered (CLAUDE.md section 5).
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await expect(styleOf(el).backgroundColor).to.equal(
        resolveColor('var(--minnow-color-surface-hover)'),
      );
      await sendMouse({ type: 'move', position: [0, 0] });
    });

    it('disabled uses the disabled text color and cursor, with no hover', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x" disabled>Copy</minnow-copy-button>`,
      );
      const s = styleOf(el);
      await expect(s.color).to.equal(resolveColor('var(--minnow-color-disabled-fg)'));
      await expect(s.cursor).to.equal('not-allowed');
    });

    it('draws a focus-visible outline with at least 3:1 against the page', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><input /><minnow-copy-button value="x">Copy</minnow-copy-button></div>`,
      );
      const el = wrapper.querySelector('minnow-copy-button')!;
      // Reach the button by keyboard. WebKit leaves buttons out of the Tab order, so there a
      // key press followed by programmatic focus is what counts as keyboard focus.
      wrapper.querySelector('input')!.focus();
      await sendKeys({ press: 'Tab' });
      if (focusOf(el) !== 'inner button') {
        await sendKeys({ press: 'Shift' });
        el.focus();
      }
      const s = styleOf(el);
      await expect(base(el).matches(':focus-visible')).to.equal(true);
      await expect(s.outlineStyle).to.equal('solid');
      await expect(s.outlineWidth).to.equal('2px');
      const page = getComputedStyle(document.body).backgroundColor;
      const surface = page === 'rgba(0, 0, 0, 0)' ? 'rgb(255, 255, 255)' : page;
      await expect(contrast(s.outlineColor, surface) >= 3).to.equal(true);
    });

    it('sizes icons with the text, or with the icon-size token', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x" style="font-size: 20px">Copy</minnow-copy-button>`,
      );
      await expect(icon(el, 'copy').getBoundingClientRect().width).to.equal(20);
      el.style.setProperty('--minnow-copy-button-icon-size', '12px');
      await expect(icon(el, 'copy').getBoundingClientRect().width).to.equal(12);
    });

    it('sizes a slotted icon the same way', async () => {
      const el = await fixture<MinnowCopyButton>(html`
        <minnow-copy-button value="x" style="font-size: 20px">
          <span slot="copy-icon" style="background: currentColor"></span>Copy
        </minnow-copy-button>
      `);
      const slotted = el.querySelector('[slot="copy-icon"]')!.getBoundingClientRect();
      await expect([slotted.width, slotted.height]).to.deep.equal([20, 20]);
    });

    it('keeps the status visually hidden, and ::part(status) can show it', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <style>
            .show::part(status) {
              position: static;
              inline-size: auto;
              block-size: auto;
              clip-path: none;
            }
          </style>
          <minnow-copy-button value="x">Copy</minnow-copy-button>
          <minnow-copy-button class="show" value="x">Copy</minnow-copy-button>
        </div>
      `);
      const [hiddenStatus, shownStatus] = wrapper.querySelectorAll('minnow-copy-button');
      base(hiddenStatus).click();
      base(shownStatus).click();
      await waitFor(() => status(shownStatus) === 'Copied' && status(hiddenStatus) === 'Copied');

      const hiddenRect = part(hiddenStatus, 'status').getBoundingClientRect();
      await expect(hiddenRect.width <= 1 && hiddenRect.height <= 1).to.equal(true);
      await expect(part(shownStatus, 'status').getBoundingClientRect().width > 10).to.equal(true);
    });

    it('honors [hidden] on the host and hides an empty label', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button hidden label="Copy"></minnow-copy-button>`,
      );
      await expect(getComputedStyle(el).display).to.equal('none');
      await expect(getComputedStyle(part(el, 'label')).display).to.equal('none');
    });

    it('places the icon before the label in reading direction (RTL)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-copy-button value="x">Copy</minnow-copy-button>
          <minnow-copy-button value="x" dir="rtl">نسخ</minnow-copy-button>
        </div>
      `);
      const [ltr, rtl] = wrapper.querySelectorAll('minnow-copy-button');
      const x = (el: MinnowCopyButton, name: string) => part(el, name).getBoundingClientRect().x;
      await expect(x(ltr, 'icon') < x(ltr, 'label')).to.equal(true);
      await expect(x(rtl, 'icon') > x(rtl, 'label')).to.equal(true);
    });

    it('animates the result icon in, and has no motion under reduced motion', async () => {
      document.getElementById('cb-still')!.remove();
      try {
        const el = await fixture<MinnowCopyButton>(
          html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
        );
        base(el).click();
        await waitFor(() => el.matches(':state(copied)'));
        const arrive = getComputedStyle(icon(el, 'success').closest('[data-icon]')!);
        await expect(arrive.animationName).to.equal('minnow-copy-button-arrive');
        await expect(arrive.animationDuration).to.equal('0.12s');
        await expect(styleOf(el).transitionDuration).to.equal('0.12s');

        await emulateMedia({ reducedMotion: 'reduce' });
        await expect(
          getComputedStyle(icon(el, 'success').closest('[data-icon]')!).animationDuration,
        ).to.equal('0s');
        await expect(styleOf(el).transitionDuration).to.equal('0s');
      } finally {
        const still = document.createElement('style');
        still.id = 'cb-still';
        still.textContent =
          ':root { --minnow-motion-duration-short: 0s; --minnow-motion-duration-medium: 0s; }';
        document.head.append(still);
      }
    });

    describe('forced colors', () => {
      beforeEach(async function () {
        await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
        // Skip if the engine cannot emulate forced colors.
        if (!matchMedia('(forced-colors: active)').matches) this.skip();
      });

      it('gives the button a ButtonBorder edge, with icons in the button text color', async () => {
        const el = await fixture<MinnowCopyButton>(
          html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
        );
        await expect(styleOf(el).borderTopColor).to.equal(resolveColor('ButtonBorder'));
        // The native button gets ButtonText from the forced palette (WebKit's emulation does
        // not apply it to buttons), and the icons follow it through currentColor.
        await expect(getComputedStyle(icon(el, 'copy')).stroke).to.equal(styleOf(el).color);
      });

      it('shows the result icon by shape, and disabled text in GrayText', async () => {
        const wrapper = await fixture<HTMLDivElement>(html`
          <div>
            <minnow-copy-button value="x">Copy</minnow-copy-button>
            <minnow-copy-button value="x" disabled>Copy</minnow-copy-button>
          </div>
        `);
        const [el, disabled] = wrapper.querySelectorAll('minnow-copy-button');
        base(el).click();
        await waitFor(() => el.matches(':state(copied)'));
        await expect(shownIcon(el)).to.deep.equal(['success']);
        await expect(getComputedStyle(icon(el, 'success')).stroke).to.equal(styleOf(el).color);
        await expect(styleOf(disabled).color).to.equal(resolveColor('GrayText'));
      });
    });
  });

  describe('properties and events', () => {
    it('label and disabled update when set in code', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x"></minnow-copy-button>`,
      );
      el.label = 'Copy install command';
      await el.updateComplete;
      await expect(base(el).getAttribute('aria-label')).to.equal('Copy install command');

      el.disabled = true;
      await el.updateComplete;
      await expect(el.hasAttribute('disabled')).to.equal(true);
      await expect(base(el).disabled).to.equal(true);
      el.disabled = false;
      await el.updateComplete;
      await expect(base(el).disabled).to.equal(false);
    });

    it('fires nothing and copies nothing when properties change in code', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="a">Copy</minnow-copy-button>`,
      );
      const fired: string[] = [];
      for (const type of ['minnow-copy', 'minnow-copy-error', 'click']) {
        el.addEventListener(type, () => fired.push(type));
      }
      el.value = 'b';
      el.from = 'cb-none';
      el.fromElement = document.body;
      el.label = 'Copy';
      el.copiedLabel = 'Done';
      el.feedbackDuration = 10;
      el.disabled = true;
      await el.updateComplete;
      await wait(30);
      await expect(fired).to.deep.equal([]);
      await expect(clipboard.calls).to.deep.equal([]);
      await expect(status(el)).to.equal('');
    });

    it('lets the native click pass through once, not re-emitted', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
      );
      const clicks: Event[] = [];
      el.addEventListener('click', (e) => clicks.push(e));
      base(el).click();
      await waitFor(() => status(el) === 'Copied');
      await expect(clicks.length).to.equal(1);
      await expect(clicks[0].composed).to.equal(true);
    });

    it('minnow-copy-error bubbles, is composed, and is not cancelable', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><minnow-copy-button from="cb-none">Copy</minnow-copy-button></div>`,
      );
      const errors: CustomEvent<{ error: unknown }>[] = [];
      wrapper.addEventListener('minnow-copy-error', (e) => errors.push(e));
      base(wrapper.querySelector('minnow-copy-button')!).click();
      await expect(errors.length).to.equal(1);
      await expect(errors[0].bubbles && errors[0].composed).to.equal(true);
      await expect(errors[0].cancelable).to.equal(false);
    });

    it('fails with nothing to copy: no source at all, or an empty element', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <span id="cb-empty"></span>
          <minnow-copy-button>Copy</minnow-copy-button>
          <minnow-copy-button from="cb-empty">Copy</minnow-copy-button>
        </div>
      `);
      const errors: Event[] = [];
      wrapper.addEventListener('minnow-copy-error', (e) => errors.push(e));
      for (const el of wrapper.querySelectorAll('minnow-copy-button')) base(el).click();
      await expect(errors.length).to.equal(2);
      await expect(clipboard.calls).to.deep.equal([]);
    });

    it('feedbackDuration set in code applies to the next copy', async () => {
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
      );
      el.feedbackDuration = 80;
      base(el).click();
      await waitFor(() => status(el) === 'Copied');
      await waitFor(() => status(el) === '');
    });

    it('ignores a late clipboard answer from an earlier click', async () => {
      clipboard.restore();
      const pending: Array<() => void> = [];
      clipboard = stubClipboard(() => new Promise<void>((resolve) => pending.push(resolve)));
      const el = await fixture<MinnowCopyButton>(
        html`<minnow-copy-button value="x">Copy</minnow-copy-button>`,
      );
      const copies: Event[] = [];
      el.addEventListener('minnow-copy', (e) => copies.push(e));

      base(el).click();
      base(el).click();
      pending[1](); // the second write finishes first
      await waitFor(() => copies.length === 1);
      pending[0](); // then the first, which is stale
      await wait(30);
      await expect(copies.length).to.equal(1);
    });

    it('ends feedback when removed, and is at rest when added again', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><minnow-copy-button value="x">Copy</minnow-copy-button></div>`,
      );
      const el = wrapper.querySelector('minnow-copy-button')!;
      base(el).click();
      await waitFor(() => status(el) === 'Copied');
      el.remove();
      wrapper.append(el);
      await el.updateComplete;
      await expect(status(el)).to.equal('');
      await expect(el.matches(':state(copied)')).to.equal(false);
      await expect(shownIcon(el)).to.deep.equal(['copy']);
    });
  });

  describe('slots', () => {
    it('shows slotted icons in place of the built-in ones, by state', async () => {
      const el = await fixture<MinnowCopyButton>(html`
        <minnow-copy-button from="cb-none">
          <span slot="copy-icon">C</span>
          <span slot="success-icon">S</span>
          <span slot="error-icon">E</span>
          Copy
        </minnow-copy-button>
      `);
      const visible = (name: string) =>
        el.querySelector<HTMLElement>(`[slot="${name}"]`)!.getBoundingClientRect().width > 0;
      // A slot's fallback stays in the shadow tree but is not rendered while something is
      // slotted. (Compare booleans: a failed DOM comparison stalls the runner while printing.)
      const fallback = el.shadowRoot!.querySelector('[data-icon="copy"] svg')!;
      await expect(fallback.getBoundingClientRect().width).to.equal(0);
      await expect([visible('copy-icon'), visible('error-icon')]).to.deep.equal([true, false]);

      base(el).click();
      await el.updateComplete;
      await expect([visible('copy-icon'), visible('error-icon')]).to.deep.equal([false, true]);

      el.removeAttribute('from');
      el.value = 'x';
      base(el).click();
      await waitFor(() => el.matches(':state(copied)'));
      await expect(visible('success-icon')).to.equal(true);
    });
  });

  describe('forms', () => {
    it('joins a form by the form attribute and sends nothing', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <form id="cb-form"><input name="q" value="1" /></form>
          <minnow-copy-button form="cb-form" name="ignored" value="x">Copy</minnow-copy-button>
        </div>
      `);
      const el = wrapper.querySelector('minnow-copy-button')!;
      const form = wrapper.querySelector('form')!;
      await expect(el.form).to.equal(form);
      await expect([...new FormData(form)]).to.deep.equal([['q', '1']]);
    });
  });

  // Package-internal description hook (Description row; tooltip.spec.md decision I).
  describe('description target', () => {
    it('a description added to the host lands on the inner <button>', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-copy-button value="x" label="Copy install command"></minnow-copy-button>
          <p id="cb-desc">npm install minnow</p>
        </div>
      `);
      const el = wrapper.querySelector('minnow-copy-button')!;
      await el.updateComplete;
      const desc = wrapper.querySelector('#cb-desc')!;
      const inner = base(el);
      await expect(addDescription(el, desc) === inner).to.equal(true);
      await expect((inner.ariaDescribedByElements ?? []).map((e) => e.id)).to.deep.equal([
        'cb-desc',
      ]);
      await expect(el.getAttributeNames().filter((n) => n.startsWith('aria-'))).to.deep.equal([]);
      removeDescription(inner, desc);
      await expect(inner.ariaDescribedByElements).to.equal(null);
    });
  });

  describe('axe', () => {
    it('passes at rest, icon-only, and disabled', async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <div>
          <minnow-copy-button value="x">Copy code</minnow-copy-button>
          <minnow-copy-button value="x" label="Copy install command"></minnow-copy-button>
          <minnow-copy-button value="x" disabled>Copy</minnow-copy-button>
        </div>
      `);
      await expect(wrapper).to.be.accessible();
    });

    it('passes after a copy and after a failure', async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <div>
          <minnow-copy-button value="x">Copy</minnow-copy-button>
          <minnow-copy-button from="cb-nothing">Copy</minnow-copy-button>
        </div>
      `);
      const [ok, bad] = wrapper.querySelectorAll('minnow-copy-button');
      base(ok).click();
      base(bad).click();
      await waitFor(() => status(ok) === 'Copied' && status(bad) === "Couldn't copy");
      await expect(wrapper).to.be.accessible();
    });

    it('passes in the dark theme, right to left, fieldset-disabled, and with slotted icons', async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <div>
          <div data-minnow-theme="dark">
            <minnow-copy-button value="x">Copy</minnow-copy-button>
          </div>
          <div dir="rtl"><minnow-copy-button value="x">نسخ</minnow-copy-button></div>
          <fieldset disabled>
            <legend>Install</legend>
            <minnow-copy-button value="x">Copy</minnow-copy-button>
          </fieldset>
          <minnow-copy-button value="x">
            <svg slot="copy-icon" viewBox="0 0 16 16"><rect width="16" height="16" /></svg>
            Copy
          </minnow-copy-button>
        </div>
      `);
      await expect(wrapper).to.be.accessible();
    });

    it('passes with the fallback name', async () => {
      const original = console.warn;
      console.warn = () => undefined;
      try {
        const el = await fixture<MinnowCopyButton>(
          html`<minnow-copy-button value="x"></minnow-copy-button>`,
        );
        await wait(20);
        await expect(el).to.be.accessible();
      } finally {
        console.warn = original;
      }
    });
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

describe('minnow-copy-button inserted and painted (slotchange audit)', () => {
  it('is named by its slotted text, not the "Copy" fallback, in the first paint', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = '<minnow-copy-button value="x">Copy link</minnow-copy-button>';
    const el = wrapper.querySelector('minnow-copy-button')!;
    const state = await beforeFirstPaint(() => {
      const base = el.shadowRoot!.querySelector('[part="base"]')!;
      const label = el.shadowRoot!.querySelector<HTMLElement>('[part="label"]')!;
      return `${String(base.getAttribute('aria-label'))},${String(label.hidden)}`;
    });
    await expect(state).to.equal('null,false');
  });
});
