import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowOption, MinnowSelect } from './select.js';
import '../tooltip/tooltip.js';

/** An element in the select's shadow root by part name. */
function part(el: MinnowSelect, name: string): HTMLElement {
  const found = el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!found) throw new Error(`part="${name}" not rendered`);
  return found;
}

/** The shadow options, in order. */
const shadowOptions = (el: MinnowSelect) =>
  Array.from(el.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]'));

/** A select of fruits with a visible label. */
async function fruits(attrs = '') {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `
    <minnow-select name="fruit" ${attrs}>
      <span slot="label">Favourite fruit</span>
      <minnow-option value="">Choose a fruit</minnow-option>
      <minnow-option value="apple">Apple</minnow-option>
      <minnow-option value="banana" selected>Banana</minnow-option>
      <minnow-option value="cherry" disabled>Cherry</minnow-option>
      <minnow-option>Blueberry</minnow-option>
    </minnow-select>`;
  const el = wrapper.querySelector('minnow-select')!;
  await el.updateComplete;
  return el;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The text of the active option, or null when there is none. */
function activeText(el: MinnowSelect): string | null {
  const id = part(el, 'trigger').getAttribute('aria-activedescendant');
  return id ? el.shadowRoot!.getElementById(id)!.textContent.trim() : null;
}

/** What has focus, as a string: the trigger, another element's id, or the body. */
function focusOf(el: MinnowSelect): string {
  if (document.activeElement === el) {
    return el.shadowRoot!.activeElement === part(el, 'trigger') ? 'trigger' : 'host';
  }
  const active = document.activeElement;
  return active?.id || active?.localName || 'none';
}

/** Records the open-contract and value events, with before-events' cancelability. */
function recordEvents(el: MinnowSelect) {
  const log: string[] = [];
  for (const type of ['minnow-before-open', 'minnow-before-close', 'minnow-open', 'minnow-close']) {
    el.addEventListener(type, (e) =>
      log.push(`${type}${type.includes('before') && !e.cancelable ? '(not cancelable)' : ''}`),
    );
  }
  for (const type of ['input', 'change']) el.addEventListener(type, () => log.push(type));
  return log;
}

/** Clicks the centre of an element with the real mouse. */
async function click(target: Element): Promise<void> {
  const r = target.getBoundingClientRect();
  await sendMouse({
    type: 'click',
    position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
  });
}

/** A focusable input before and after a select of berries (keyboard and focus tests). */
async function berries(count = 0) {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  const extra = Array.from(
    { length: count },
    (_, i) => `<minnow-option>Item ${i + 1}</minnow-option>`,
  );
  wrapper.innerHTML = `
    <input id="before" />
    <minnow-select name="berry">
      <span slot="label">Berry</span>
      <minnow-option>Apple</minnow-option>
      <minnow-option selected>Banana</minnow-option>
      <minnow-option>Blackberry</minnow-option>
      <minnow-option disabled>Blood orange</minnow-option>
      <minnow-option>Blueberry</minnow-option>
      <minnow-option>Cherry</minnow-option>
      ${extra.join('')}
    </minnow-select>
    <input id="after" />`;
  const el = wrapper.querySelector('minnow-select')!;
  await el.updateComplete;
  return {
    wrapper,
    el,
    before: wrapper.querySelector<HTMLInputElement>('#before')!,
    after: wrapper.querySelector<HTMLInputElement>('#after')!,
  };
}

/** The host's ElementInternals (private in the class). */
const internalsOf = (el: MinnowSelect) =>
  (el as unknown as { internals: ElementInternals }).internals;

/**
 * Focus parity: performs `action` on a native `<select>` and on the Minnow select in the same
 * engine, and returns whether each ended up focused (CLAUDE.md 5: compare with native instead
 * of asserting focus outright).
 */
async function focusParity(
  action: (target: HTMLElement, isNative: boolean) => Promise<void>,
): Promise<{ native: boolean; minnow: boolean; minnowOpen: boolean }> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `
    <input id="start" />
    <select id="native-select"><option>A</option></select>
    <minnow-select id="minnow-select"><minnow-option>A</minnow-option></minnow-select>`;
  const native = wrapper.querySelector<HTMLSelectElement>('#native-select')!;
  const el = wrapper.querySelector('minnow-select')!;
  await el.updateComplete;
  await action(native, true);
  const nativeFocused = document.activeElement === native;
  (document.activeElement as HTMLElement | null)?.blur();
  await action(el, false);
  const minnowFocused = focusOf(el) === 'trigger';
  return { native: nativeFocused, minnow: minnowFocused, minnowOpen: el.open };
}

/** Focuses the select and presses keys. */
async function press(el: MinnowSelect, ...keys: string[]): Promise<void> {
  if (focusOf(el) !== 'trigger') el.focus();
  for (const key of keys) await sendKeys({ press: key });
  await el.updateComplete;
}

describe('minnow-select', () => {
  afterEach(async () => {
    await resetMouse();
  });

  describe('registration', () => {
    it('registers minnow-select and minnow-option and renders', async () => {
      const el = await fixture<MinnowSelect>(html`
        <minnow-select><minnow-option>Apple</minnow-option></minnow-select>
      `);
      expect(el).to.be.instanceOf(MinnowSelect);
      await expect(customElements.get('minnow-select')).to.equal(MinnowSelect);
      await expect(customElements.get('minnow-option')).to.equal(MinnowOption);
      await expect(el.shadowRoot!.querySelector('[part="base"]')).to.not.equal(null);
    });
  });

  describe('axe', () => {
    // fruits() has a label slot and a disabled option (Cherry) in every state below.
    it('passes axe in every state: closed, open, disabled, required, a disabled option, label slot, label property', async () => {
      const states: [string, string][] = [
        ['closed, label slot, a disabled option', ''],
        ['open', 'open'],
        ['disabled', 'disabled'],
        ['required', 'required'],
        ['required and user-invalid', 'required'],
        ['label property, no label slot', 'label="Fruit"'],
      ];
      for (const [state, attrs] of states) {
        const el = await fruits(attrs);
        if (state.startsWith('label property')) el.querySelector('[slot="label"]')!.remove();
        if (state === 'required and user-invalid') {
          el.value = '';
          el.reportValidity();
        }
        await el.updateComplete;
        await expect(el.parentElement, state).to.be.accessible();
      }
      const open = await fruits('open');
      await expect(open.open && part(open, 'listbox').matches(':popover-open')).to.equal(true);
    });
  });

  // One test per row of the spec's "Roles, states, and properties" table.
  describe('roles, states, and properties table', () => {
    it('Role: combobox on a shadow div with tabindex 0 (decision A)', async () => {
      const el = await fruits();
      const trigger = part(el, 'trigger');
      await expect([
        trigger.localName,
        trigger.getAttribute('role'),
        trigger.tabIndex,
      ]).to.deep.equal(['div', 'combobox', 0]);
    });

    it('Accessible name: aria-labelledby to the shadow label, from the slot or the label attribute', async () => {
      const el = await fruits();
      const trigger = part(el, 'trigger');
      const label = el.shadowRoot!.getElementById(trigger.getAttribute('aria-labelledby')!)!;
      await expect(label.getAttribute('part')).to.equal('label');
      const slot = label.querySelector('slot')!;
      await expect(slot.assignedNodes().map((n) => n.textContent)).to.deep.equal([
        'Favourite fruit',
      ]);
      await expect(trigger.hasAttribute('aria-label')).to.equal(false);
      const byAttribute = await fixture<MinnowSelect>(html`
        <minnow-select label="Fruit"><minnow-option>Apple</minnow-option></minnow-select>
      `);
      const t = part(byAttribute, 'trigger');
      await expect([
        t.getAttribute('aria-labelledby'),
        t.hasAttribute('aria-label'),
        part(byAttribute, 'label').textContent?.trim(),
        part(byAttribute, 'listbox').getAttribute('aria-labelledby'),
      ]).to.deep.equal(['label', false, 'Fruit', 'label']);
    });

    it('Value: the trigger shows the text of the selected option', async () => {
      const el = await fruits();
      await expect(part(el, 'value').textContent).to.equal('Banana');
      el.value = 'apple';
      await el.updateComplete;
      await expect(part(el, 'value').textContent).to.equal('Apple');
    });

    it('Popup relationship: aria-controls names the listbox in the same tree, while closed too', async () => {
      const el = await fruits();
      const id = part(el, 'trigger').getAttribute('aria-controls')!;
      await expect(el.shadowRoot!.getElementById(id) === part(el, 'listbox')).to.equal(true);
    });

    it('Expanded: aria-expanded follows open', async () => {
      const el = await fruits();
      await expect(part(el, 'trigger').getAttribute('aria-expanded')).to.equal('false');
      el.show();
      await el.updateComplete;
      await expect(part(el, 'trigger').getAttribute('aria-expanded')).to.equal('true');
    });

    it('Active option: aria-activedescendant names the active option while open; removed when closed', async () => {
      const el = await fruits();
      const trigger = part(el, 'trigger');
      await expect(trigger.hasAttribute('aria-activedescendant')).to.equal(false);
      el.show();
      await el.updateComplete;
      const active = el.shadowRoot!.getElementById(trigger.getAttribute('aria-activedescendant')!)!;
      await expect(active.textContent.trim()).to.equal('Banana'); // the current value
      el.hide();
      await el.updateComplete;
      await expect(trigger.hasAttribute('aria-activedescendant')).to.equal(false);
    });

    it('Popup type: aria-haspopup="listbox"; Autocomplete: none', async () => {
      const el = await fruits();
      const trigger = part(el, 'trigger');
      await expect([
        trigger.getAttribute('aria-haspopup'),
        trigger.hasAttribute('aria-autocomplete'),
      ]).to.deep.equal(['listbox', false]);
    });

    it('Popup role and name: listbox labelled by the same label, with no tabindex', async () => {
      const el = await fruits();
      const listbox = part(el, 'listbox');
      await expect([
        listbox.getAttribute('role'),
        listbox.getAttribute('aria-labelledby'),
        listbox.hasAttribute('tabindex'),
      ]).to.deep.equal(['listbox', 'label', false]);
      const label = el.shadowRoot!.getElementById(listbox.getAttribute('aria-labelledby')!);
      await expect(label === part(el, 'label')).to.equal(true);
    });

    it('Option role: one shadow option per minnow-option, named by its text, with same-tree ids', async () => {
      const el = await fruits();
      const options = shadowOptions(el);
      await expect(
        options.map((o) => [o.getAttribute('role'), o.textContent.trim()]),
      ).to.deep.equal([
        ['option', 'Choose a fruit'],
        ['option', 'Apple'],
        ['option', 'Banana'],
        ['option', 'Cherry'],
        ['option', 'Blueberry'],
      ]);
      await expect(new Set(options.map((o) => o.id)).size).to.equal(5);
    });

    it('Selected: aria-selected is true on the active option only', async () => {
      const el = await fruits();
      el.show();
      await el.updateComplete;
      await expect(shadowOptions(el).map((o) => o.getAttribute('aria-selected'))).to.deep.equal([
        'false',
        'false',
        'true',
        'false',
        'false',
      ]);
    });

    it('Option disabled: aria-disabled on the shadow option', async () => {
      const el = await fruits();
      await expect(shadowOptions(el).map((o) => o.getAttribute('aria-disabled'))).to.deep.equal([
        null,
        null,
        null,
        'true',
        null,
      ]);
    });

    it('Disabled: aria-disabled and no tabindex, from the property or a disabled fieldset', async () => {
      const el = await fruits('disabled');
      const trigger = part(el, 'trigger');
      await expect([
        trigger.getAttribute('aria-disabled'),
        trigger.hasAttribute('tabindex'),
      ]).to.deep.equal(['true', false]);
      const fieldset = document.createElement('fieldset');
      el.before(fieldset);
      el.disabled = false;
      fieldset.append(el);
      fieldset.disabled = true;
      await el.updateComplete;
      await expect(trigger.getAttribute('aria-disabled')).to.equal('true');
    });

    it('Required: aria-required', async () => {
      const el = await fruits('required');
      await expect(part(el, 'trigger').getAttribute('aria-required')).to.equal('true');
    });

    it('Invalid: no aria-invalid until user-invalid; set after a validity report', async () => {
      const el = await fruits('required');
      el.value = '';
      await el.updateComplete;
      await expect(el.validity.valueMissing).to.equal(true);
      await expect(part(el, 'trigger').hasAttribute('aria-invalid')).to.equal(false);
      el.reportValidity();
      await el.updateComplete;
      await expect(part(el, 'trigger').getAttribute('aria-invalid')).to.equal('true');
    });

    it("Invalid: the host's internals say aria-invalid false until user-invalid (Chromium, CLAUDE.md 5)", async () => {
      const el = await fruits('required');
      el.value = '';
      await el.updateComplete;
      const internals = (el as unknown as { internals: ElementInternals }).internals;
      await expect(internals.ariaInvalid).to.equal('false');
      el.reportValidity();
      await el.updateComplete;
      await expect(internals.ariaInvalid).to.equal('true');
    });

    it('Description: a minnow-tooltip describes the combobox (decision R)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-select id="s"><minnow-option>Apple</minnow-option></minnow-select>
          <minnow-tooltip id="tip" for="s">Pick one</minnow-tooltip>
        </div>
      `);
      const el = wrapper.querySelector('minnow-select')!;
      await el.updateComplete;
      await wrapper.querySelector('minnow-tooltip')!.updateComplete;
      const target = part(el, 'trigger');
      await expect((target.ariaDescribedByElements ?? []).map((e) => e.id)).to.deep.equal(['tip']);
    });

    it('Host semantics: never sprouts role or aria-* attributes on the host', async () => {
      const el = await fruits('required disabled label="Fruit"');
      el.show();
      await el.updateComplete;
      const sprouted = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(sprouted).to.deep.equal([]);
    });
  });

  describe('value and selection (decision D)', () => {
    it('defaults to the last option with the selected attribute', async () => {
      const el = await fixture<MinnowSelect>(html`
        <minnow-select>
          <minnow-option selected>A</minnow-option><minnow-option selected>B</minnow-option
          ><minnow-option>C</minnow-option>
        </minnow-select>
      `);
      await expect(el.value).to.equal('B');
    });

    it('with no selected attribute, selects the first enabled option', async () => {
      const el = await fixture<MinnowSelect>(html`
        <minnow-select>
          <minnow-option disabled>A</minnow-option><minnow-option>B</minnow-option>
        </minnow-select>
      `);
      await expect(el.value).to.equal('B');
    });

    it('value setter: selects the first match; no match selects nothing and reads back ""', async () => {
      const el = await fruits();
      el.value = 'apple';
      await expect(el.value).to.equal('apple');
      el.value = 'kiwi';
      await expect(el.value).to.equal('');
      await el.updateComplete;
      await expect(part(el, 'value').textContent).to.equal('');
    });

    it('option.selected selects it and deselects the others; option value falls back to collapsed text', async () => {
      const el = await fruits();
      const [, apple, banana, , blueberry] = Array.from(el.querySelectorAll('minnow-option'));
      apple.selected = true;
      await expect([el.value, banana.selected]).to.deep.equal(['apple', false]);
      await expect(blueberry.value).to.equal('Blueberry');
      await expect(blueberry.hasAttribute('value')).to.equal(false); // text fallback not written back
    });

    it('the selected attribute follows defaultSelected until the option is dirty', async () => {
      const el = await fruits();
      const apple = el.querySelector<MinnowOption>('minnow-option[value="apple"]')!;
      apple.setAttribute('selected', '');
      await expect(el.value).to.equal('apple');
      apple.selected = false; // dirty now; the reset picks the first enabled option
      await expect(el.value).to.equal('');
      apple.removeAttribute('selected');
      apple.setAttribute('selected', '');
      await expect(apple.selected).to.equal(false);
    });

    it('re-renders when an option text, value, or disabled changes', async () => {
      const el = await fruits();
      const banana = el.querySelector<MinnowOption>('minnow-option[value="banana"]')!;
      banana.textContent = 'Plantain';
      banana.disabled = true;
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(part(el, 'value').textContent).to.equal('Plantain');
      await expect(shadowOptions(el)[2].getAttribute('aria-disabled')).to.equal('true');
    });
  });

  // One test per row of the spec's keyboard tables, with real key events.
  describe('keyboard table: closed', () => {
    it('Tab: the select is one stop, like a native select in the same engine; the list and options are not', async () => {
      const { el, before, after } = await berries();
      const native = document.createElement('select');
      native.append(new Option('A'));
      before.after(native); // order: #before, native, minnow-select, #after
      before.focus();
      await sendKeys({ press: 'Tab' });
      const nativeStop = document.activeElement === native;
      await sendKeys({ press: 'Tab' });
      const minnowStop = focusOf(el) === 'trigger';
      await sendKeys({ press: 'Tab' });
      // One stop each: the next Tab leaves the select (no stop on the listbox or an option).
      await expect([minnowStop, document.activeElement === after]).to.deep.equal([
        nativeStop,
        true,
      ]);
      await expect(el.open).to.equal(false);
    });

    it('Down Arrow: opens with the current value active; value unchanged', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown');
      await expect([el.open, activeText(el), el.value]).to.deep.equal([true, 'Banana', 'Banana']);
    });

    it('Alt + Down Arrow: opens with the current value active; value unchanged', async () => {
      const { el } = await berries();
      await press(el, 'Alt+ArrowDown');
      await expect([el.open, activeText(el), el.value]).to.deep.equal([true, 'Banana', 'Banana']);
    });

    it('Up Arrow: opens with the first option active (decision L)', async () => {
      const { el } = await berries();
      await press(el, 'ArrowUp');
      await expect([el.open, activeText(el), el.value]).to.deep.equal([true, 'Apple', 'Banana']);
    });

    it('Enter: opens; value unchanged; no change event; does not submit the form', async () => {
      const wrapper = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-select name="b"
            ><minnow-option>A</minnow-option><minnow-option>B</minnow-option></minnow-select
          >
        </form>
      `);
      const el = wrapper.querySelector('minnow-select')!;
      let submitted = false;
      wrapper.addEventListener('submit', (e) => {
        e.preventDefault();
        submitted = true;
      });
      const log = recordEvents(el);
      await press(el, 'Enter');
      await expect([el.open, el.value, submitted, log.includes('change')]).to.deep.equal([
        true,
        'A',
        false,
        false,
      ]);
    });

    it('Space: opens; value unchanged; the page does not scroll', async () => {
      const { el, wrapper } = await berries();
      wrapper.style.paddingBlockEnd = '3000px';
      const y = window.scrollY;
      await press(el, ' ');
      await expect([el.open, el.value, window.scrollY]).to.deep.equal([true, 'Banana', y]);
    });

    it('Home: opens with the first option active', async () => {
      const { el } = await berries();
      await press(el, 'Home');
      await expect([el.open, activeText(el)]).to.deep.equal([true, 'Apple']);
    });

    it('End: opens with the last option active', async () => {
      const { el } = await berries();
      await press(el, 'End');
      await expect([el.open, activeText(el)]).to.deep.equal([true, 'Cherry']);
    });

    it('Printable characters: open with the first match; repeat cycles; a quick string matches; skips disabled', async () => {
      const { el } = await berries();
      await press(el, 'c');
      await expect([el.open, activeText(el)]).to.deep.equal([true, 'Cherry']);
      await wait(600);
      await press(el, 'b');
      await expect(activeText(el)).to.equal('Banana');
      await press(el, 'b');
      await expect(activeText(el)).to.equal('Blackberry');
      await press(el, 'b');
      await expect(activeText(el)).to.equal('Blueberry'); // Blood orange is disabled
      await wait(600);
      await press(el, 'b', 'l', 'a');
      await expect(activeText(el)).to.equal('Blackberry');
      await expect(el.value).to.equal('Banana'); // typing never commits
    });
  });

  describe('keyboard table: open', () => {
    it('Enter: commits the active option, closes, focus stays; input then change once', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      await press(el, 'ArrowDown', 'ArrowDown', 'Enter');
      await expect([el.open, el.value, focusOf(el)]).to.deep.equal([
        false,
        'Blackberry',
        'trigger',
      ]);
      await expect(log.filter((e) => e === 'input' || e === 'change')).to.deep.equal([
        'input',
        'change',
      ]);
    });

    it('Space: same as Enter; the page does not scroll', async () => {
      const { el, wrapper } = await berries();
      wrapper.style.paddingBlockEnd = '3000px';
      await press(el, 'ArrowDown', 'ArrowUp');
      const y = window.scrollY;
      await press(el, ' ');
      await expect([el.open, el.value, window.scrollY]).to.deep.equal([false, 'Apple', y]);
    });

    it('Tab: commits, closes, and focus moves to the next element', async () => {
      const { el, after } = await berries();
      await press(el, 'ArrowDown', 'End', 'Tab');
      await expect([el.open, el.value, document.activeElement === after]).to.deep.equal([
        false,
        'Cherry',
        true,
      ]);
    });

    it('Escape: closes; value unchanged; focus stays; no change event', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      await press(el, 'ArrowDown', 'End', 'Escape');
      await expect([el.open, el.value, focusOf(el), log.includes('change')]).to.deep.equal([
        false,
        'Banana',
        'trigger',
        false,
      ]);
    });

    it('Escape inside a modal dialog closes the list but not the dialog; the next Escape closes the dialog', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <dialog>
            <minnow-select
              ><minnow-option>A</minnow-option><minnow-option>B</minnow-option></minnow-select
            >
          </dialog>
        </div>
      `);
      const dialog = wrapper.querySelector('dialog')!;
      dialog.showModal();
      const el = wrapper.querySelector('minnow-select')!;
      await press(el, 'ArrowDown', 'Escape');
      await expect([el.open, dialog.open]).to.deep.equal([false, true]);
      await sendKeys({ press: 'Escape' });
      await expect(dialog.open).to.equal(false);
    });

    it('Down Arrow: next option; skips disabled; stays on the last', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'ArrowDown');
      await expect(activeText(el)).to.equal('Blackberry');
      await press(el, 'ArrowDown');
      await expect(activeText(el)).to.equal('Blueberry');
      await press(el, 'ArrowDown', 'ArrowDown', 'ArrowDown');
      await expect([activeText(el), el.value]).to.deep.equal(['Cherry', 'Banana']);
    });

    it('Up Arrow: previous option; skips disabled; stays on the first', async () => {
      const { el } = await berries();
      await press(el, 'End', 'ArrowUp', 'ArrowUp');
      await expect(activeText(el)).to.equal('Blackberry');
      await press(el, 'ArrowUp', 'ArrowUp', 'ArrowUp');
      await expect([activeText(el), el.value]).to.deep.equal(['Apple', 'Banana']);
    });

    it('Alt + Up Arrow: commits the active option and closes', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'ArrowDown', 'Alt+ArrowUp');
      await expect([el.open, el.value]).to.deep.equal([false, 'Blackberry']);
    });

    it('Home: first option', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'Home');
      await expect(activeText(el)).to.equal('Apple');
    });

    it('End: last option', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'End');
      await expect(activeText(el)).to.equal('Cherry');
    });

    it('PageUp: up 10 options, or to the first (25 options)', async () => {
      const { el } = await berries(19);
      await press(el, 'End', 'PageUp');
      await expect(activeText(el)).to.equal('Item 9');
      await press(el, 'PageUp', 'PageUp');
      await expect(activeText(el)).to.equal('Apple');
    });

    it('PageDown: down 10 options, or to the last (25 options)', async () => {
      const { el } = await berries(19);
      await press(el, 'ArrowUp', 'PageDown');
      await expect(activeText(el)).to.equal('Item 5'); // Apple + 10, counting the disabled option
      await press(el, 'PageDown', 'PageDown');
      await expect(activeText(el)).to.equal('Item 19');
    });

    it('Printable characters: move the active option; value unchanged', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'c');
      await expect([el.open, activeText(el), el.value]).to.deep.equal([true, 'Cherry', 'Banana']);
    });
  });

  describe('focus rules and pointer', () => {
    it('DOM focus stays on the trigger while open; the listbox and options are never focused', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'ArrowDown');
      await expect(focusOf(el)).to.equal('trigger');
      await expect(part(el, 'listbox').tabIndex).to.equal(-1);
      await expect(shadowOptions(el).some((o) => o.tabIndex >= 0)).to.equal(false);
    });

    it('scrolls the active option into view', async () => {
      const { el, wrapper } = await berries(19);
      const style = document.createElement('style');
      style.textContent = 'minnow-select::part(listbox) { max-block-size: 80px; overflow: auto; }';
      wrapper.append(style);
      await press(el, 'ArrowDown', 'End');
      const listbox = part(el, 'listbox').getBoundingClientRect();
      const last = shadowOptions(el).at(-1)!.getBoundingClientRect();
      await expect(last.bottom <= listbox.bottom + 1 && last.top >= listbox.top - 1).to.equal(true);
    });

    it('clicking an option commits it and keeps focus on the trigger; a disabled option does nothing', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      await press(el, 'ArrowDown');
      await click(shadowOptions(el)[3]); // Blood orange, disabled
      await expect([el.open, el.value]).to.deep.equal([true, 'Banana']);
      await click(shadowOptions(el)[5]);
      await el.updateComplete;
      await expect([el.open, el.value, focusOf(el)]).to.deep.equal([false, 'Cherry', 'trigger']);
      await expect(log.filter((e) => e === 'input' || e === 'change')).to.deep.equal([
        'input',
        'change',
      ]);
    });

    it('clicking the trigger opens on the current value; clicking again closes without committing', async () => {
      const { el } = await berries();
      await click(part(el, 'trigger'));
      await expect([el.open, activeText(el)]).to.deep.equal([true, 'Banana']);
      await press(el, 'End');
      await click(part(el, 'trigger'));
      await expect([el.open, el.value]).to.deep.equal([false, 'Banana']);
    });

    it('an external <label for>: focuses like a native select in the same engine, without opening', async () => {
      const result = await focusParity(async (target) => {
        const label = document.createElement('label');
        label.htmlFor = target.id;
        label.textContent = 'Label';
        target.before(label);
        await click(label);
        label.remove();
      });
      await expect([result.minnow, result.minnowOpen]).to.deep.equal([result.native, false]);
    });

    it('the visible label: focuses like a label wrapping a native select, without opening', async () => {
      const result = await focusParity(async (target, isNative) => {
        if (isNative) {
          const label = document.createElement('label');
          const text = document.createElement('span');
          text.textContent = 'Label';
          label.append(text);
          target.before(label);
          label.append(target);
          await click(text);
          return;
        }
        const slotted = document.createElement('span');
        slotted.slot = 'label';
        slotted.textContent = 'Label';
        target.append(slotted);
        await new Promise((r) => setTimeout(r)); // slotchange shows the label part
        await (target as MinnowSelect).updateComplete;
        await click(slotted);
      });
      await expect([result.minnow, result.minnowOpen]).to.deep.equal([result.native, false]);
    });

    it('focus() from script: focuses like a native select, without opening', async () => {
      const result = await focusParity((target) => {
        target.focus();
        return Promise.resolve();
      });
      await expect([result.minnow, result.minnowOpen]).to.deep.equal([result.native, false]);
    });

    it('focus leaving while open commits the active option (decision K)', async () => {
      const { el, after } = await berries();
      await press(el, 'ArrowDown', 'ArrowDown');
      after.focus();
      await el.updateComplete;
      await expect([el.open, el.value]).to.deep.equal([false, 'Blackberry']);
    });

    it('disabled while focused: focus leaves the trigger (match native); while open: closes without events (N)', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      await press(el, 'ArrowDown');
      log.length = 0;
      el.disabled = true;
      await el.updateComplete;
      await expect([el.open, focusOf(el) === 'trigger', log]).to.deep.equal([false, false, []]);
    });
  });

  describe('open contract and commit events', () => {
    it('order on a commit: before-close, input, change, close (decision O)', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      await press(el, 'ArrowDown', 'ArrowDown', 'Enter');
      await expect(log).to.deep.equal([
        'minnow-before-open',
        'minnow-open',
        'minnow-before-close',
        'input',
        'change',
        'minnow-close',
      ]);
    });

    it('minnow-open fires once the list is shown, with the active option set', async () => {
      const { el } = await berries();
      const seen: unknown[] = [];
      el.addEventListener('minnow-open', (e) =>
        seen.push(
          (e as CustomEvent).detail,
          part(el, 'listbox').matches(':popover-open'),
          activeText(el),
        ),
      );
      await press(el, 'ArrowDown');
      await expect(seen).to.deep.equal([{ open: true }, true, 'Banana']);
    });

    it('re-picking the current option fires no input or change', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      await press(el, 'ArrowDown', 'Enter');
      await expect(log).to.deep.equal([
        'minnow-before-open',
        'minnow-open',
        'minnow-before-close',
        'minnow-close',
      ]);
    });

    it('cancelling minnow-before-open keeps it closed, and the key does nothing else', async () => {
      const { el } = await berries();
      el.addEventListener('minnow-before-open', (e) => e.preventDefault());
      await press(el, 'c');
      await expect([el.open, el.value]).to.deep.equal([false, 'Banana']);
      await press(el, 'ArrowDown');
      await expect(el.open).to.equal(false);
    });

    it('cancelling minnow-before-close keeps it open and commits nothing (Enter, Escape)', async () => {
      const { el } = await berries();
      el.addEventListener('minnow-before-close', (e) => e.preventDefault());
      await press(el, 'ArrowDown', 'End', 'Enter');
      await expect([el.open, el.value]).to.deep.equal([true, 'Banana']);
      await press(el, 'Escape');
      await expect(el.open).to.equal(true);
    });

    it('Tab and focus loss: minnow-before-close is not cancelable (decision O)', async () => {
      const { el, after } = await berries();
      const log = recordEvents(el);
      el.addEventListener('minnow-before-close', (e) => e.preventDefault());
      await press(el, 'ArrowDown', 'End', 'Tab');
      await expect([el.open, el.value]).to.deep.equal([false, 'Cherry']);
      expect(log).to.include('minnow-before-close(not cancelable)');
      log.length = 0;
      await press(el, 'ArrowDown', 'Home');
      after.focus();
      await el.updateComplete;
      await expect([
        el.open,
        el.value,
        log.includes('minnow-before-close(not cancelable)'),
      ]).to.deep.equal([false, 'Apple', true]);
    });

    it('open in code and the methods fire nothing; disabled keeps it closed (N)', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      el.show();
      await el.updateComplete;
      await expect(part(el, 'listbox').matches(':popover-open')).to.equal(true);
      el.hide();
      el.toggle(true);
      el.open = false;
      await el.updateComplete;
      await expect(log).to.deep.equal([]);
      el.disabled = true;
      await expect([el.toggle(true), el.toggle()]).to.deep.equal([false, false]);
      el.show();
      el.open = true;
      await el.updateComplete;
      await expect([el.open, el.hasAttribute('open')]).to.deep.equal([false, false]);
    });

    it('with a minnow-tooltip on the select, the first Escape closes the tooltip, the second the list (R)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="padding: 80px">
          <minnow-select id="tts"
            ><minnow-option>A</minnow-option><minnow-option>B</minnow-option></minnow-select
          >
          <minnow-tooltip for="tts">Pick one</minnow-tooltip>
        </div>
      `);
      const el = wrapper.querySelector('minnow-select')!;
      const tip = wrapper.querySelector('minnow-tooltip')!;
      await el.updateComplete;
      await sendKeys({ press: 'Shift' });
      const sentinel = document.createElement('input');
      el.before(sentinel);
      sentinel.focus();
      await sendKeys({ press: 'Tab' });
      sentinel.remove();
      await press(el, 'ArrowDown');
      await tip.updateComplete;
      const both = [tip.open, el.open];
      await sendKeys({ press: 'Escape' });
      const afterFirst = [tip.open, el.open];
      await sendKeys({ press: 'Escape' });
      await expect([both, afterFirst, [tip.open, el.open]]).to.deep.equal([
        [true, true],
        [false, true],
        [false, false],
      ]);
    });
  });

  describe('commit rules', () => {
    it('moving the active option changes nothing: keys, type-ahead, and hover leave value and events alone', async () => {
      const { el } = await berries(19);
      const log = recordEvents(el);
      await press(el, 'ArrowDown', 'ArrowDown', 'End', 'Home', 'PageDown', 'PageUp', 'c');
      await sendMouse({
        type: 'move',
        position: (() => {
          const r = shadowOptions(el)[0].getBoundingClientRect();
          return [Math.round(r.x + 5), Math.round(r.y + 5)] as [number, number];
        })(),
      });
      await expect([el.value, el.open]).to.deep.equal(['Banana', true]);
      await expect(log).to.deep.equal(['minnow-before-open', 'minnow-open']);
    });

    it('each commit path changes the value once: Enter, Space, Alt+Up, Tab, option click, focus loss', async () => {
      const results: Record<string, unknown> = {};
      for (const path of ['Enter', 'Space', 'Alt+Up', 'Tab', 'click', 'focus loss']) {
        const { el, after } = await berries();
        const log = recordEvents(el);
        await press(el, 'ArrowDown', 'End'); // Cherry active
        if (path === 'Enter') await press(el, 'Enter');
        if (path === 'Space') await press(el, ' ');
        if (path === 'Alt+Up') await press(el, 'Alt+ArrowUp');
        if (path === 'Tab') await press(el, 'Tab');
        if (path === 'click') await click(shadowOptions(el)[5]);
        if (path === 'focus loss') after.focus();
        await el.updateComplete;
        results[path] = [el.value, el.open, log.filter((e) => e === 'input' || e === 'change')];
      }
      const once = ['Cherry', false, ['input', 'change']];
      await expect(results).to.deep.equal({
        Enter: once,
        Space: once,
        'Alt+Up': once,
        Tab: once,
        click: once,
        'focus loss': once,
      });
    });

    it('Escape and clicking the trigger close without committing', async () => {
      for (const path of ['Escape', 'trigger click']) {
        const { el } = await berries();
        const log = recordEvents(el);
        await press(el, 'ArrowDown', 'End');
        if (path === 'Escape') await press(el, 'Escape');
        else await click(part(el, 'trigger'));
        await expect([
          path,
          el.value,
          el.open,
          log.includes('input') || log.includes('change'),
        ]).to.deep.equal([path, 'Banana', false, false]);
      }
    });
  });

  describe('events', () => {
    it('input then change: native-shaped Events with the spec flags, once per user commit', async () => {
      const { el, wrapper } = await berries();
      const seen: string[] = [];
      for (const type of ['input', 'change']) {
        wrapper.addEventListener(type, (e) =>
          seen.push(
            [
              e.type,
              e.constructor.name,
              `bubbles=${e.bubbles}`,
              `composed=${e.composed}`,
              `cancelable=${e.cancelable}`,
              `target=${(e.target as Element).localName}`,
            ].join(' '),
          ),
        );
      }
      await press(el, 'ArrowDown', 'ArrowDown', 'Enter');
      await expect(seen).to.deep.equal([
        'input Event bubbles=true composed=true cancelable=false target=minnow-select',
        'change Event bubbles=true composed=false cancelable=false target=minnow-select',
      ]);
    });

    it('nothing fires for programmatic changes: value, option.selected, the selected attribute, methods, reset, restore', async () => {
      const wrapper = await fixture<HTMLFormElement>(html`<form></form>`);
      wrapper.innerHTML = `<minnow-select name="b"><minnow-option>A</minnow-option><minnow-option value="b">B</minnow-option></minnow-select>`;
      const el = wrapper.querySelector('minnow-select')!;
      await el.updateComplete;
      const log = recordEvents(el);
      el.value = 'b';
      el.querySelector('minnow-option')!.selected = true;
      el.querySelectorAll('minnow-option')[1].setAttribute('selected', '');
      el.show();
      el.toggle();
      el.open = true;
      el.hide();
      wrapper.reset();
      el.formStateRestoreCallback('b');
      await el.updateComplete;
      await expect(log).to.deep.equal([]);
    });

    it('choosing the current option again fires no input or change (Enter and click)', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      await press(el, 'ArrowDown', 'Enter');
      await press(el, 'ArrowDown');
      await click(shadowOptions(el)[1]); // Banana, the current value
      await el.updateComplete;
      await expect([el.value, log.filter((e) => e === 'input' || e === 'change')]).to.deep.equal([
        'Banana',
        [],
      ]);
    });
  });

  describe('open contract (rules)', () => {
    it('Rule 1: open is a boolean property and attribute, default false, reflected both ways', async () => {
      const { el } = await berries();
      await expect([el.open, el.hasAttribute('open')]).to.deep.equal([false, false]);
      el.setAttribute('open', '');
      await el.updateComplete;
      await expect([el.open, part(el, 'listbox').matches(':popover-open')]).to.deep.equal([
        true,
        true,
      ]);
      el.open = false;
      await el.updateComplete;
      await expect(el.hasAttribute('open')).to.equal(false);
    });

    it('Rule 2: minnow-open / minnow-close are composed CustomEvents with detail { open }, after render', async () => {
      const { el, wrapper } = await berries();
      const seen: unknown[] = [];
      for (const type of ['minnow-open', 'minnow-close']) {
        wrapper.addEventListener(type, (e) =>
          seen.push([
            e.type,
            e instanceof CustomEvent,
            e.bubbles,
            e.composed,
            e.cancelable,
            (e as CustomEvent).detail,
            part(el, 'listbox').matches(':popover-open'),
            part(el, 'trigger').getAttribute('aria-expanded'),
          ]),
        );
      }
      await press(el, 'ArrowDown', 'Escape');
      await expect(seen).to.deep.equal([
        ['minnow-open', true, true, true, false, { open: true }, true, 'true'],
        ['minnow-close', true, true, true, false, { open: false }, false, 'false'],
      ]);
    });

    it('Rule 4: minnow-before-open / minnow-before-close are cancelable CustomEvents with detail { open }', async () => {
      const { el } = await berries();
      const seen: unknown[] = [];
      for (const type of ['minnow-before-open', 'minnow-before-close']) {
        el.addEventListener(type, (e) =>
          seen.push([
            e.type,
            e.bubbles,
            e.composed,
            e.cancelable,
            (e as CustomEvent).detail,
            el.open,
          ]),
        );
      }
      await press(el, 'ArrowDown', 'Escape');
      await expect(seen).to.deep.equal([
        ['minnow-before-open', true, true, true, { open: true }, false],
        ['minnow-before-close', true, true, true, { open: false }, true],
      ]);
    });

    it('Rule 5: closing never moves focus: it stays on the trigger after Escape, Enter, and a click', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'Escape');
      const afterEscape = focusOf(el);
      await press(el, 'ArrowDown', 'Enter');
      const afterEnter = focusOf(el);
      await press(el, 'ArrowDown');
      await click(shadowOptions(el)[0]);
      await expect([afterEscape, afterEnter, focusOf(el)]).to.deep.equal([
        'trigger',
        'trigger',
        'trigger',
      ]);
    });

    it('Rule 6: show(), hide(), and toggle(force?) set open without events; toggle returns the new state', async () => {
      const { el } = await berries();
      const log = recordEvents(el);
      el.show();
      const shown = el.open;
      el.hide();
      const hidden = el.open;
      await expect([
        shown,
        hidden,
        el.toggle(),
        el.toggle(),
        el.toggle(true),
        el.toggle(false),
      ]).to.deep.equal([true, false, true, false, true, false]);
      await el.updateComplete;
      await expect(log).to.deep.equal([]);
    });
  });

  describe('options', () => {
    it('adding an option after first render adds it to the listbox; a selected one becomes the value', async () => {
      const { el } = await berries();
      const kiwi = document.createElement('minnow-option');
      kiwi.textContent = 'Kiwi';
      kiwi.setAttribute('selected', '');
      el.append(kiwi);
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect([
        shadowOptions(el).at(-1)!.textContent.trim(),
        el.value,
        part(el, 'value').textContent,
      ]).to.deep.equal(['Kiwi', 'Kiwi', 'Kiwi']);
    });

    it('removing options updates the listbox; removing the selected one selects the first enabled option', async () => {
      const { el } = await berries();
      el.querySelector('minnow-option:last-of-type')!.remove(); // Cherry
      el.querySelector('minnow-option[selected]')!.remove(); // Banana, the value
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(shadowOptions(el).map((o) => o.textContent.trim())).to.deep.equal([
        'Apple',
        'Blackberry',
        'Blood orange',
        'Blueberry',
      ]);
      await expect(el.value).to.equal('Apple');
    });

    it('options changed while open update the open listbox and keep the active option in range', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'End'); // Cherry
      el.querySelector('minnow-option:first-of-type')!.textContent = 'Apricot';
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect([shadowOptions(el)[0].textContent.trim(), activeText(el)]).to.deep.equal([
        'Apricot',
        'Cherry',
      ]);
    });

    it('disabled options cannot be chosen: skipped by arrows and type-ahead, ignored on click', async () => {
      const { el } = await berries();
      await press(el, 'ArrowDown', 'ArrowDown', 'ArrowDown'); // Blackberry → skips Blood orange
      const byArrow = activeText(el);
      await press(el, 'Home', 'b', 'l', 'o');
      // "b" → Banana, "bl" → Blackberry; "blo" matches only the disabled option, so no move.
      const byTyping = activeText(el);
      await click(shadowOptions(el)[3]);
      await expect([byArrow, byTyping, el.open, el.value]).to.deep.equal([
        'Blueberry',
        'Blackberry',
        true,
        'Banana',
      ]);
    });
  });

  describe('form behavior', () => {
    /** A form with a select of fruits; returns the form and the select. */
    async function form(attrs = '') {
      const wrapper = await fixture<HTMLFormElement>(html`<form></form>`);
      wrapper.innerHTML = `
        <minnow-select name="fruit" ${attrs}>
          <span slot="label">Fruit</span>
          <minnow-option value="">Choose a fruit</minnow-option>
          <minnow-option value="apple">Apple</minnow-option>
          <minnow-option value="banana" selected>Banana</minnow-option>
        </minnow-select>`;
      const el = wrapper.querySelector('minnow-select')!;
      await el.updateComplete;
      return { form: wrapper, el };
    }

    it('submits name=value for the selected option; nothing without a name or a selected option', async () => {
      const { form: f, el } = await form();
      await expect(new FormData(f).get('fruit')).to.equal('banana');
      el.value = 'none-such';
      await el.updateComplete;
      await expect(new FormData(f).has('fruit')).to.equal(false);
      el.value = 'apple';
      el.name = '';
      await el.updateComplete;
      await expect([...new FormData(f).keys()]).to.deep.equal([]);
    });

    it('required: the placeholder option is valueMissing with a message; the form does not submit', async () => {
      const { form: f, el } = await form('required');
      el.value = '';
      await el.updateComplete;
      let submitted = false;
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        submitted = true;
      });
      let invalidFired = false;
      el.addEventListener('invalid', () => (invalidFired = true));
      f.requestSubmit();
      await expect([
        el.validity.valueMissing,
        el.validationMessage.length > 0,
        submitted,
        invalidFired,
      ]).to.deep.equal([true, true, false, true]);
      el.value = 'apple';
      await expect([el.validity.valid, el.checkValidity()]).to.deep.equal([true, true]);
    });

    it('the validation message is anchored to the combobox (validationAnchor, decision F)', async () => {
      const { el } = await form('required');
      const internals = internalsOf(el);
      const original = internals.setValidity.bind(internals);
      let anchor: HTMLElement | undefined;
      internals.setValidity = (flags?: ValidityStateFlags, message?: string, a?: HTMLElement) => {
        // ValidityState flags are prototype getters, so test the message, set only when invalid.
        if (message) anchor = a;
        original(flags, message, a);
      };
      el.value = '';
      el.checkValidity();
      await expect(anchor === part(el, 'trigger')).to.equal(true);
    });

    it('setCustomValidity: customError with the message', async () => {
      const { el } = await form();
      el.setCustomValidity('Pick a ripe one');
      await expect([el.validity.customError, el.validationMessage]).to.deep.equal([
        true,
        'Pick a ripe one',
      ]);
      el.setCustomValidity('');
      await expect(el.validity.valid).to.equal(true);
    });

    it('reset restores the default selection, clears dirtiness and user validity', async () => {
      const { form: f, el } = await form('required');
      await press(el, 'ArrowDown', 'Home', 'Enter'); // the placeholder: user-invalid
      await expect(part(el, 'trigger').getAttribute('aria-invalid')).to.equal('true');
      f.reset();
      await el.updateComplete;
      await expect([el.value, part(el, 'trigger').hasAttribute('aria-invalid')]).to.deep.equal([
        'banana',
        false,
      ]);
      // Not dirty any more: the selected attribute applies again.
      el.querySelector('minnow-option[value="apple"]')!.setAttribute('selected', '');
      await expect(el.value).to.equal('apple');
    });

    it('state restore sets a saved value only when an option has it', async () => {
      const { el } = await form();
      el.formStateRestoreCallback('apple');
      await expect(el.value).to.equal('apple');
      el.formStateRestoreCallback('kiwi');
      await expect(el.value).to.equal('apple');
    });

    it('disabled by a fieldset: not submitted, not validated, not focusable, does not open', async () => {
      const { form: f, el } = await form('required');
      const fieldset = document.createElement('fieldset');
      f.append(fieldset);
      fieldset.append(el);
      fieldset.disabled = true;
      await el.updateComplete;
      await click(part(el, 'trigger'));
      await expect([
        new FormData(f).has('fruit'),
        el.willValidate,
        part(el, 'trigger').hasAttribute('tabindex'),
        el.open,
      ]).to.deep.equal([false, false, false, false]);
    });
  });

  describe('positioning', () => {
    it('the listbox is in the top layer: above a maximum z-index overlay and not clipped by overflow', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `
        <div style="overflow: hidden; block-size: 60px; margin: 80px">
          <minnow-select><minnow-option>Apple</minnow-option><minnow-option>Banana</minnow-option
          ><minnow-option>Cherry</minnow-option></minnow-select>
        </div>
        <div style="position: fixed; inset: 0; z-index: 2147483647"></div>`;
      const el = wrapper.querySelector('minnow-select')!;
      await el.updateComplete;
      el.show();
      await el.updateComplete;
      const listbox = part(el, 'listbox');
      const last = shadowOptions(el).at(-1)!.getBoundingClientRect();
      await expect(listbox.matches(':popover-open')).to.equal(true);
      // The last option is below the clipping box (80 + 60 px) and still hit-testable.
      await expect([
        last.top > 140,
        document.elementFromPoint(last.x + 5, last.y + last.height / 2) === el,
      ]).to.deep.equal([true, true]);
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

    const styleOf = (el: MinnowSelect, name: string) => getComputedStyle(part(el, name));
    const rect = (e: Element) => e.getBoundingClientRect();

    /** A select fixed at a point of the viewport, opened in code. */
    async function placed(top: string, count = 0, dir = 'ltr') {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      const extra = Array.from(
        { length: count },
        (_, i) => `<minnow-option>Item ${i + 1}</minnow-option>`,
      );
      wrapper.innerHTML = `
        <div dir="${dir}" style="position: fixed; inset-block-start: ${top}; inset-inline-start: 200px">
          <minnow-select style="inline-size: 180px">
            <span slot="label">Size</span>
            <minnow-option>S</minnow-option><minnow-option selected>M</minnow-option>
            ${extra.join('')}
          </minnow-select>
        </div>`;
      const el = wrapper.querySelector('minnow-select')!;
      await el.updateComplete;
      el.show();
      await el.updateComplete;
      return el;
    }

    it('reads its tokens with semantic fallbacks', async () => {
      const el = await placed('100px');
      const t = styleOf(el, 'trigger');
      const l = styleOf(el, 'listbox');
      await expect([
        t.backgroundColor,
        t.color,
        t.borderTopColor,
        t.borderTopWidth,
        t.borderTopLeftRadius,
        t.paddingTop,
        t.paddingLeft,
        l.backgroundColor,
        l.marginTop,
        l.maxHeight,
      ]).to.deep.equal([
        'rgb(255, 255, 255)',
        'rgb(24, 32, 28)',
        'rgb(4, 120, 87)', // open: the hover / open border color
        '1px',
        '10px',
        '4px', // the trigger's height comes from --minnow-size-control-min
        '12px',
        'rgb(255, 255, 255)',
        '4px',
        'min(320px, 100%)',
      ]);
      await expect(l.boxShadow).to.not.equal('none');
      const active = getComputedStyle(part(el, 'option-active'));
      await expect([active.backgroundColor, active.color]).to.deep.equal([
        'rgb(227, 243, 236)',
        'rgb(5, 90, 65)',
      ]);
      // The indicator bar: a shape at inline-start, so the active option is not color alone.
      const bar = getComputedStyle(part(el, 'option-active'), '::before');
      await expect([bar.width, bar.backgroundColor]).to.deep.equal(['3px', 'rgb(4, 120, 87)']);
    });

    it('component tokens override the defaults', async () => {
      const el = await placed('100px');
      el.style.setProperty('--minnow-select-bg', 'rgb(1, 2, 3)');
      el.style.setProperty('--minnow-select-listbox-max-block-size', '100px');
      await expect(styleOf(el, 'trigger').backgroundColor).to.equal('rgb(1, 2, 3)');
      await expect(styleOf(el, 'listbox').maxHeight).to.equal('min(100px, 100%)');
    });

    it('contrast: text 4.5:1 on trigger, listbox, and active option; borders 3:1', async () => {
      const el = await placed('100px');
      // getComputedStyle is live: copy the open-state colors before closing.
      const copy = (cs: CSSStyleDeclaration) => ({
        color: cs.color,
        backgroundColor: cs.backgroundColor,
      });
      const t = copy(styleOf(el, 'trigger'));
      const l = copy(styleOf(el, 'listbox'));
      const a = copy(getComputedStyle(part(el, 'option-active')));
      el.hide();
      await el.updateComplete;
      const closed = styleOf(el, 'trigger');
      expect(contrast(t.color, t.backgroundColor)).to.be.at.least(4.5);
      expect(contrast(l.color, l.backgroundColor)).to.be.at.least(4.5);
      expect(contrast(a.color, a.backgroundColor)).to.be.at.least(4.5);
      expect(contrast(closed.borderTopColor, 'rgb(255, 255, 255)')).to.be.at.least(3);
    });

    it('target size: trigger and each option at least 24×24 CSS px', async () => {
      const el = await placed('100px');
      const sizes = [part(el, 'trigger'), ...shadowOptions(el)].map((e) => rect(e));
      await expect(sizes.every((r) => r.width >= 24 && r.height >= 24)).to.equal(true);
    });

    it('listbox: below the trigger by the offset, start-aligned, at least as wide (decision P)', async () => {
      const el = await placed('100px');
      const [t, l] = [rect(part(el, 'trigger')), rect(part(el, 'listbox'))];
      await expect([
        Math.round(l.top - t.bottom),
        Math.round(l.left - t.left),
        l.width >= t.width - 0.5,
      ]).to.deep.equal([4, 0, true]);
    });

    it('the offset keeps the focus ring visible while open', async () => {
      const el = await placed('100px');
      const ring = styleOf(el, 'trigger');
      const ringReach = parseFloat(ring.outlineOffset) + parseFloat(ring.outlineWidth);
      const [t, l] = [rect(part(el, 'trigger')), rect(part(el, 'listbox'))];
      await expect(l.top - t.bottom >= ringReach).to.equal(true);
    });

    it('a long list scrolls within the maximum height', async () => {
      const el = await placed('20px', 40);
      const l = part(el, 'listbox');
      await expect([
        Math.round(rect(l).height) <= 320,
        l.scrollHeight > l.clientHeight,
      ]).to.deep.equal([true, true]);
    });

    it('flips above the trigger when there is no room below, and never exceeds the viewport', async () => {
      const el = await placed(`${innerHeight - 60}px`, 10);
      const [t, l] = [rect(part(el, 'trigger')), rect(part(el, 'listbox'))];
      await expect([Math.round(t.top - l.bottom), l.top >= 0]).to.deep.equal([4, true]);
    });

    it("RTL page: the listbox is aligned with the trigger's inline-start (right) edge", async () => {
      document.documentElement.dir = 'rtl';
      try {
        const el = await placed('100px', 0, 'rtl');
        const [t, l] = [rect(part(el, 'trigger')), rect(part(el, 'listbox'))];
        await expect(Math.round(t.right - l.right)).to.equal(0);
      } finally {
        document.documentElement.removeAttribute('dir');
      }
    });

    it('focus-visible: an outline in the focus ring tokens on the trigger; none after a click', async () => {
      const el = await placed('100px');
      el.hide();
      await el.updateComplete;
      await click(part(el, 'trigger'));
      await click(part(el, 'trigger')); // opens, then closes; focus stays from the pointer
      await expect([focusOf(el), styleOf(el, 'trigger').outlineStyle]).to.deep.equal([
        'trigger',
        'none',
      ]);
      const input = document.createElement('input');
      el.before(input);
      input.focus();
      await sendKeys({ press: 'Tab' });
      const t = styleOf(el, 'trigger');
      await expect([focusOf(el), t.outlineStyle, t.outlineColor, t.outlineWidth]).to.deep.equal([
        'trigger',
        'solid',
        'rgb(4, 120, 87)',
        '2px',
      ]);
      input.remove();
    });

    it('disabled: disabled colors on the trigger and the label', async () => {
      const el = await placed('100px');
      el.disabled = true;
      await el.updateComplete;
      const t = styleOf(el, 'trigger');
      await expect([
        t.backgroundColor,
        t.color,
        t.borderTopColor,
        styleOf(el, 'label').color,
      ]).to.deep.equal([
        'rgb(233, 235, 235)',
        'rgb(95, 103, 100)',
        'rgb(95, 103, 100)',
        'rgb(95, 103, 100)',
      ]);
    });

    it('the committed option shows a check mark that is not text (empty alternative)', async () => {
      const el = await placed('100px');
      const after = getComputedStyle(part(el, 'option-selected'), '::after').content;
      await expect(after.startsWith('"✓"')).to.equal(true);
      await expect(after.includes('/')).to.equal(true);
    });

    it('with no label at all, the label takes no space', async () => {
      const el = await fixture<MinnowSelect>(html`
        <minnow-select aria-label="Size"><minnow-option>S</minnow-option></minnow-select>
      `);
      await expect(styleOf(el, 'label').display).to.equal('none');
    });

    it('RTL: the icon sits at inline-end, so it mirrors to the left of the value', async () => {
      const ltr = await placed('100px');
      const rtl = await placed('200px', 0, 'rtl');
      const side = (el: MinnowSelect) =>
        rect(part(el, 'icon')).left > rect(part(el, 'value')).left ? 'right' : 'left';
      await expect([side(ltr), side(rtl)]).to.deep.equal(['right', 'left']);
    });

    it('reduced motion: no transitions or animations', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const el = await placed('100px');
      for (const name of ['trigger', 'listbox', 'option']) {
        const cs = styleOf(el, name);
        await expect([cs.transitionDuration, cs.animationName]).to.deep.equal(['0s', 'none']);
      }
    });

    it('forced colors: active and selected options stay distinguishable', async () => {
      const supported = await emulateMedia({ forcedColors: 'active' }).then(
        () => true,
        () => false,
      );
      if (!supported || !matchMedia('(forced-colors: active)').matches) return;
      const el = await placed('100px');
      await press(el, 'Home'); // active: S; selected (the value): M
      const active = getComputedStyle(part(el, 'option-active'));
      const selected = part(el, 'option-selected');
      const selectedStyle = getComputedStyle(selected);
      const plainBg = getComputedStyle(part(el, 'listbox')).backgroundColor;
      await expect([
        active.backgroundColor !== plainBg, // active: Highlight fill
        selectedStyle.backgroundColor !== active.backgroundColor, // selected, not active: no Highlight...
        getComputedStyle(selected, '::after').content.startsWith('"✓"'), // ...and a check mark
        getComputedStyle(selected, '::after').color === selectedStyle.color, // in currentColor
      ]).to.deep.equal([true, true, true, true]);
    });

    it('forced colors: system colors for borders and the active option; no shadow', async () => {
      const supported = await emulateMedia({ forcedColors: 'active' }).then(
        () => true,
        () => false,
      );
      if (!supported || !matchMedia('(forced-colors: active)').matches) return;
      const el = await placed('100px');
      const l = styleOf(el, 'listbox');
      const a = getComputedStyle(part(el, 'option-active'));
      const probe = document.createElement('div');
      document.body.append(probe);
      const sys = (c: string) => {
        probe.style.color = c;
        return getComputedStyle(probe).color;
      };
      const expected = [sys('CanvasText'), sys('Highlight'), sys('HighlightText')];
      probe.remove();
      await expect([l.boxShadow, l.borderTopColor, a.backgroundColor, a.color]).to.deep.equal([
        'none',
        ...expected,
      ]);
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

describe('minnow-select inserted and painted (slotchange audit)', () => {
  it('shows its label and value in the first paint', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML =
      '<minnow-select><span slot="label">Fruit</span><minnow-option>Apple</minnow-option><minnow-option>Pear</minnow-option></minnow-select>';
    const el = wrapper.querySelector('minnow-select')!;
    const state = await beforeFirstPaint(() => {
      const label = el.shadowRoot!.querySelector<HTMLElement>('[part="label"]')!;
      const value = el.shadowRoot!.querySelector('[part="value"]')!.textContent.trim();
      return `${String(label.hidden)},${el.value},${value}`;
    });
    await expect(state).to.equal('false,Apple,Apple');
  });
});

describe('minnow-select read right after insertion (slotchange audit)', () => {
  it('has its value and selected index synchronously after the markup is inserted', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML =
      '<minnow-select><minnow-option>Apple</minnow-option><minnow-option selected>Pear</minnow-option></minnow-select>';
    const el = wrapper.querySelector('minnow-select')!;
    await expect(el.value).to.equal('Pear');
  });
});
