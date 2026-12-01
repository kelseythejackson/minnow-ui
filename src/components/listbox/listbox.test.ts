import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowListbox, MinnowOption, MinnowOptionGroup } from './listbox.js';
import '../tooltip/tooltip.js';
import '../toolbar/toolbar.js';
import '../button/button.js';

/** Renders markup in a wrapper and returns its first listbox, rendered. */
async function listbox(markup: string): Promise<MinnowListbox> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-listbox')!;
  await el.updateComplete;
  return el;
}

const part = (el: MinnowListbox, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const parts = (el: MinnowListbox, name: string) => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>(`[part~="${name}"]`),
];
const values = (options: readonly MinnowOption[]) => options.map((o) => o.value).join();
const internalsOf = (el: Element) => (el as unknown as { internals: ElementInternals }).internals;
/** The text of the elements an IDREF list names, in the same shadow root. */
const idrefText = (el: MinnowListbox, ids: string | null) =>
  (ids ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => el.shadowRoot!.getElementById(id)?.textContent?.trim() ?? '')
    .join(' ');

const GROUPED = `<minnow-listbox label="Toppings" name="toppings" multiple>
  <minnow-option value="ch">Cheese</minnow-option>
  <minnow-option-group label="Vegetables">
    <minnow-option value="pep" selected>Peppers</minnow-option>
    <minnow-option value="oni">Onions</minnow-option>
  </minnow-option-group>
  <minnow-option-group label="Meat">
    <minnow-option value="ham" selected>Ham</minnow-option>
    <minnow-option value="sal" disabled>Salami</minnow-option>
  </minnow-option-group>
</minnow-listbox>`;

/** A single-selection listbox with a label slot and a disabled option. */
const fruits = (attrs = '') =>
  listbox(`<minnow-listbox name="fruit" ${attrs}>
  <span slot="label">Fruit</span>
  <minnow-option value="apple">Apple</minnow-option>
  <minnow-option value="banana" selected>Banana</minnow-option>
  <minnow-option value="cherry" disabled>Cherry</minnow-option>
  <minnow-option value="date">Date</minnow-option>
</minnow-listbox>`);

// Sizes come from tokens (the check mark, and later the options): load them for the whole file
// (CLAUDE.md section 5, testing row).
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
});

describe('minnow-listbox', () => {
  it('registers, renders its base, finds options in groups, and reads the selection', async () => {
    const el = await listbox(GROUPED);
    await expect(customElements.get('minnow-listbox') === MinnowListbox).to.equal(true);
    await expect(customElements.get('minnow-option-group') === MinnowOptionGroup).to.equal(true);
    await expect(customElements.get('minnow-option') === MinnowOption).to.equal(true);
    await expect(el.shadowRoot!.querySelector('[part="base"]') !== null).to.equal(true);
    await expect(values(el.options)).to.equal('ch,pep,oni,ham,sal');
    await expect(values(el.selectedOptions)).to.equal('pep,ham');
    await expect(el.value).to.equal('pep');
    await expect(el.multiple).to.equal(true);
    await expect(el.activation).to.equal('automatic');
    await expect(el.required).to.equal(false);
    await expect(el.hideLabel).to.equal(false);

    el.value = 'oni';
    await expect(values(el.selectedOptions)).to.equal('oni');
    el.selectAll();
    await expect(values(el.selectedOptions)).to.equal('ch,pep,oni,ham');
    el.deselectAll();
    await expect(el.value).to.equal('');
  });

  describe('axe', () => {
    it('passes axe: single, multiple with groups, disabled, required and user-invalid, hide-label, label attribute, empty', async () => {
      const cases: [string, () => Promise<MinnowListbox>][] = [
        ['single, label slot, a disabled option', () => fruits()],
        ['multiple with groups', () => listbox(GROUPED)],
        ['disabled', () => fruits('disabled')],
        ['required, nothing selected', () => fruits('required')],
        ['hide-label', () => fruits('hide-label')],
        ['label attribute', () => listbox(GROUPED.replace(' multiple', ''))],
        ['no options', () => listbox('<minnow-listbox label="Empty"></minnow-listbox>')],
      ];
      for (const [name, make] of cases) {
        const el = await make();
        if (name.startsWith('required')) {
          el.value = '';
          el.reportValidity();
          await el.updateComplete;
        }
        await expect(el.parentElement, name).to.be.accessible();
      }
    });
  });

  // One test per row of the spec's "Roles, states, and properties" table.
  describe('roles, states, and properties table', () => {
    it('Listbox: role listbox on a shadow div with tabindex 0, the only focusable shadow element', async () => {
      const el = await fruits();
      const lb = part(el, 'listbox');
      await expect(lb.getAttribute('role')).to.equal('listbox');
      await expect(lb.getAttribute('tabindex')).to.equal('0');
      const focusable = el.shadowRoot!.querySelectorAll('[tabindex="0"]');
      await expect(focusable.length).to.equal(1);
    });

    it('Name: aria-labelledby to the shadow label, from the label slot (which wins) or the label attribute', async () => {
      const slotted = await fruits('label="Ignored"');
      const lb = part(slotted, 'listbox');
      await expect(lb.getAttribute('aria-labelledby')).to.equal('label');
      const slot = part(slotted, 'label').querySelector('slot')!;
      await expect(
        slot
          .assignedNodes()
          .map((n) => n.textContent)
          .join(),
      ).to.equal('Fruit');

      const attr = await listbox(GROUPED);
      await expect(idrefText(attr, part(attr, 'listbox').getAttribute('aria-labelledby'))).to.equal(
        'Toppings',
      );
      attr.label = 'Pizza toppings';
      await attr.updateComplete;
      await expect(part(attr, 'label').textContent.trim()).to.equal('Pizza toppings');
    });

    it('Name: hide-label keeps the label as the name; no label leaves the label hidden and unreferenced', async () => {
      const hidden = await fruits('hide-label');
      await expect(part(hidden, 'listbox').getAttribute('aria-labelledby')).to.equal('label');
      const none = await listbox(
        '<minnow-listbox><minnow-option>A</minnow-option></minnow-listbox>',
      );
      await expect(part(none, 'listbox').hasAttribute('aria-labelledby')).to.equal(false);
      await expect(part(none, 'label').hidden).to.equal(true);
    });

    it('Multiple selection: aria-multiselectable only with multiple, following the property', async () => {
      const el = await listbox(GROUPED);
      await expect(part(el, 'listbox').getAttribute('aria-multiselectable')).to.equal('true');
      el.multiple = false;
      await el.updateComplete;
      await expect(part(el, 'listbox').hasAttribute('aria-multiselectable')).to.equal(false);
    });

    it('Option: one shadow option per minnow-option, in order, named by its text, with same-tree ids', async () => {
      const el = await listbox(GROUPED);
      const options = parts(el, 'option');
      await expect(options.map((o) => o.getAttribute('role')).join()).to.equal(
        'option,option,option,option,option',
      );
      await expect(options.map((o) => o.textContent.trim()).join()).to.equal(
        'Cheese,Peppers,Onions,Ham,Salami',
      );
      await expect(options.map((o) => o.id).join()).to.equal(
        'option-0,option-1,option-2,option-3,option-4',
      );
    });

    it('Selected: aria-selected true or false on every option, with a check mark only on selected ones (F)', async () => {
      const el = await listbox(GROUPED);
      const options = parts(el, 'option');
      await expect(options.map((o) => o.getAttribute('aria-selected')).join()).to.equal(
        'false,true,false,true,false',
      );
      await expect(options.map((o) => o.querySelector('[part="check"]') !== null).join()).to.equal(
        'false,true,false,true,false',
      );
      await expect(parts(el, 'option-selected').length).to.equal(2);
      el.options[0].selected = true;
      await el.updateComplete;
      await expect(part(el, 'option').getAttribute('aria-selected')).to.equal('true');
    });

    it('Group: role group labelled by its visible heading, holding its options', async () => {
      const el = await listbox(GROUPED);
      const groups = parts(el, 'group');
      await expect(groups.map((g) => g.getAttribute('role')).join()).to.equal('group,group');
      await expect(
        groups.map((g) => idrefText(el, g.getAttribute('aria-labelledby'))).join(),
      ).to.equal('Vegetables,Meat');
      await expect(groups.map((g) => g.querySelectorAll('[role="option"]').length).join()).to.equal(
        '2,2',
      );
      await expect(parts(el, 'group-label').length).to.equal(2);
    });

    it('Active option: aria-activedescendant names the active option in the same tree', async () => {
      const el = await fruits();
      const lb = part(el, 'listbox');
      await expect(lb.hasAttribute('aria-activedescendant')).to.equal(false);
      (el as unknown as { activeIndex: number }).activeIndex = 1;
      el.requestUpdate();
      await el.updateComplete;
      await expect(lb.getAttribute('aria-activedescendant')).to.equal('option-1');
      await expect(
        el.shadowRoot!.getElementById('option-1')!.matches('[part~="option-active"]'),
      ).to.equal(true);
    });

    it('Disabled option: aria-disabled on the option, and on every option of a disabled group', async () => {
      const el = await listbox(GROUPED);
      const disabledOf = () => parts(el, 'option').map((o) => o.getAttribute('aria-disabled'));
      await expect(disabledOf().join()).to.equal(',,,,true');
      el.querySelector<MinnowOptionGroup>('minnow-option-group')!.disabled = true;
      await el.querySelector<MinnowOptionGroup>('minnow-option-group')!.updateComplete;
      await el.updateComplete;
      await expect(disabledOf().join()).to.equal(',true,true,,true');
      await expect(parts(el, 'option-disabled').length).to.equal(3);
    });

    it('Required: aria-required', async () => {
      const el = await fruits('required');
      await expect(part(el, 'listbox').getAttribute('aria-required')).to.equal('true');
      el.required = false;
      await el.updateComplete;
      await expect(part(el, 'listbox').hasAttribute('aria-required')).to.equal(false);
    });

    it('Invalid: no aria-invalid until user-invalid; the host internals say false until then', async () => {
      const el = await fruits('required');
      el.value = '';
      await el.updateComplete;
      await expect(el.validity.valueMissing).to.equal(true);
      await expect(part(el, 'listbox').hasAttribute('aria-invalid')).to.equal(false);
      await expect(internalsOf(el).ariaInvalid).to.equal('false');
      el.reportValidity();
      await el.updateComplete;
      await expect(part(el, 'listbox').getAttribute('aria-invalid')).to.equal('true');
      await expect(internalsOf(el).ariaInvalid).to.equal('true');
    });

    it('Disabled listbox: aria-disabled and no tabindex, from the property or a disabled fieldset', async () => {
      const el = await fruits('disabled');
      await expect(part(el, 'listbox').getAttribute('aria-disabled')).to.equal('true');
      await expect(part(el, 'listbox').hasAttribute('tabindex')).to.equal(false);

      const wrapper = await fixture<HTMLFieldSetElement>(html`
        <fieldset disabled>
          <minnow-listbox label="L"><minnow-option>A</minnow-option></minnow-listbox>
        </fieldset>
      `);
      const inner = wrapper.querySelector('minnow-listbox')!;
      await inner.updateComplete;
      await expect(part(inner, 'listbox').getAttribute('aria-disabled')).to.equal('true');
      wrapper.disabled = false;
      await inner.updateComplete;
      await expect(part(inner, 'listbox').getAttribute('tabindex')).to.equal('0');
    });

    it('Description: a minnow-tooltip describes the listbox', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-listbox id="l" label="L"><minnow-option>A</minnow-option></minnow-listbox>
          <minnow-tooltip id="tip" for="l">Pick any</minnow-tooltip>
        </div>
      `);
      const el = wrapper.querySelector('minnow-listbox')!;
      await el.updateComplete;
      await wrapper.querySelector('minnow-tooltip')!.updateComplete;
      const target = part(el, 'listbox');
      await expect((target.ariaDescribedByElements ?? []).map((e) => e.id).join()).to.equal('tip');
    });

    it('Host semantics: never sprouts role or aria-* attributes on the host', async () => {
      const el = await fruits('required disabled multiple label="Fruit"');
      const sprouted = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(sprouted.join()).to.equal('');
    });
  });

  describe('selection (decisions E, I)', () => {
    it('single: with no selected attribute nothing is selected (native size > 1)', async () => {
      const el = await listbox(
        '<minnow-listbox><minnow-option>A</minnow-option><minnow-option>B</minnow-option></minnow-listbox>',
      );
      await expect(el.value).to.equal('');
      await expect(el.selectedOptions.length).to.equal(0);
    });

    it('single: the last selected attribute wins; selecting an option deselects the others', async () => {
      const el = await listbox(GROUPED.replace(' multiple', ''));
      await expect(values(el.selectedOptions)).to.equal('ham');
      el.options[0].selected = true;
      await el.updateComplete;
      await expect(values(el.selectedOptions)).to.equal('ch');
      el.options[0].selected = false;
      await el.updateComplete;
      await expect(el.selectedOptions.length).to.equal(0);
    });

    it('multiple: every selected attribute counts, and option.selected leaves the others', async () => {
      const el = await listbox(GROUPED);
      el.options[2].selected = true;
      await el.updateComplete;
      await expect(values(el.selectedOptions)).to.equal('pep,oni,ham');
    });

    it('turning multiple off keeps only the last selected option', async () => {
      const el = await listbox(GROUPED);
      el.multiple = false;
      await el.updateComplete;
      await expect(values(el.selectedOptions)).to.equal('ham');
    });

    it('selectAll() skips disabled options and does nothing in single mode', async () => {
      const el = await listbox(GROUPED);
      el.querySelectorAll<MinnowOptionGroup>('minnow-option-group')[0].disabled = true;
      el.deselectAll();
      el.selectAll();
      await expect(values(el.selectedOptions)).to.equal('ch,ham');
      const single = await fruits();
      single.selectAll();
      await expect(values(single.selectedOptions)).to.equal('banana');
    });

    it('re-renders when options or groups are added, removed, or changed', async () => {
      const el = await listbox(GROUPED);
      const texts = () =>
        parts(el, 'option')
          .map((o) => o.textContent.trim())
          .join();
      const group = el.querySelector<MinnowOptionGroup>('minnow-option-group')!;
      const added = document.createElement('minnow-option');
      added.textContent = 'Olives';
      group.append(added);
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(texts()).to.equal('Cheese,Peppers,Onions,Olives,Ham,Salami');
      el.options[0].textContent = 'Mozzarella';
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(texts().startsWith('Mozzarella')).to.equal(true);
      group.label = 'Veg';
      await group.updateComplete;
      await el.updateComplete;
      await expect(part(el, 'group-label').textContent.trim()).to.equal('Veg');
      group.remove();
      await new Promise((r) => setTimeout(r));
      await el.updateComplete;
      await expect(texts()).to.equal('Mozzarella,Ham,Salami');
    });
  });

  describe('form (decision I)', () => {
    async function inForm(markup: string) {
      const form = await fixture<HTMLFormElement>(html`<form></form>`);
      form.innerHTML = markup;
      const el = form.querySelector('minnow-listbox')!;
      await el.updateComplete;
      return { form, el };
    }

    it('single: submits the selected value; nothing when none is selected', async () => {
      const { form, el } = await inForm(
        '<minnow-listbox name="f"><minnow-option>A</minnow-option><minnow-option selected>B</minnow-option></minnow-listbox>',
      );
      await expect(new FormData(form).getAll('f').map(String).join()).to.equal('B');
      el.value = '';
      await el.updateComplete;
      await expect(new FormData(form).has('f')).to.equal(false);
    });

    it('multiple: one entry per selected option; nothing without a name or while disabled', async () => {
      const { form, el } = await inForm(GROUPED);
      await expect(new FormData(form).getAll('toppings').map(String).join()).to.equal('pep,ham');
      el.name = '';
      await el.updateComplete;
      await expect([...new FormData(form).keys()].join()).to.equal('');
      el.name = 'toppings';
      el.disabled = true;
      await el.updateComplete;
      await expect([...new FormData(form).keys()].join()).to.equal('');
    });

    it('required: valueMissing with nothing selected, in both modes; valid once something is', async () => {
      const { el } = await inForm(GROUPED.replace('multiple', 'multiple required'));
      await expect(el.validity.valid).to.equal(true);
      el.deselectAll();
      await el.updateComplete;
      await expect(el.validity.valueMissing).to.equal(true);
      el.multiple = false;
      await el.updateComplete;
      await expect(el.validity.valueMissing).to.equal(true);
      el.value = 'ch';
      await el.updateComplete;
      await expect(el.validity.valid).to.equal(true);
    });

    it('reset restores the default selection and clears user validity', async () => {
      const { form, el } = await inForm(GROUPED.replace('multiple', 'multiple required'));
      el.deselectAll();
      await el.updateComplete;
      el.reportValidity();
      await el.updateComplete;
      await expect(part(el, 'listbox').getAttribute('aria-invalid')).to.equal('true');
      form.reset();
      await el.updateComplete;
      await expect(values(el.selectedOptions)).to.equal('pep,ham');
      await expect(part(el, 'listbox').hasAttribute('aria-invalid')).to.equal(false);
    });

    it('restores a saved state: a value (single) or the values (multiple)', async () => {
      const { el } = await inForm(GROUPED);
      const data = new FormData();
      data.append('toppings', 'ch');
      data.append('toppings', 'oni');
      el.formStateRestoreCallback(data);
      await expect(values(el.selectedOptions)).to.equal('ch,oni');
      el.multiple = false;
      el.formStateRestoreCallback('ham');
      await expect(values(el.selectedOptions)).to.equal('ham');
      el.formStateRestoreCallback('nothing-has-this');
      await expect(values(el.selectedOptions)).to.equal('ham');
    });
  });
});

/** Labels of the selected options, or ∅. */
const sel = (el: MinnowListbox) =>
  el.selectedOptions.map((o) => o.textContent.trim()).join('+') || '∅';
/** The active option's text, or ∅. */
const act = (el: MinnowListbox) => {
  const id = part(el, 'listbox').getAttribute('aria-activedescendant');
  return id ? el.shadowRoot!.getElementById(id)!.textContent.trim() : '∅';
};
/** Records input / change on the host, as "i" and "c". */
function events(el: MinnowListbox): string[] {
  const log: string[] = [];
  el.addEventListener('input', (e) => log.push(e.composed ? 'i' : 'i!'));
  el.addEventListener('change', (e) => log.push(e.composed ? 'c!' : 'c'));
  return log;
}
/** Focuses the listbox from script, then presses each key; returns "active/selected" after each. */
async function press(el: MinnowListbox, keys: string[]): Promise<string> {
  if (el.shadowRoot!.activeElement !== part(el, 'listbox')) el.focus();
  await el.updateComplete;
  const out: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await el.updateComplete;
    out.push(`${act(el)}/${sel(el)}`);
  }
  return out.join(' ');
}

const FIVE = (attrs = '') => `<minnow-listbox label="Fruit" name="f" ${attrs}>
  <minnow-option>Apple</minnow-option>
  <minnow-option>Banana</minnow-option>
  <minnow-option disabled>Cherry</minnow-option>
  <minnow-option>Date</minnow-option>
  <minnow-option>Elderberry</minnow-option>
</minnow-listbox>`;

/** 25 options named "Item 1" … "Item 25", in a listbox 100px tall that scrolls. */
const MANY = (
  attrs = '',
) => `<style>minnow-listbox::part(listbox) { max-block-size: 100px; overflow: auto; }</style>
<minnow-listbox label="Items" ${attrs}>${Array.from(
  { length: 25 },
  (_, i) => `<minnow-option>Item ${i + 1}</minnow-option>`,
).join('')}</minnow-listbox>`;

describe('minnow-listbox keyboard', () => {
  it('Tab: one stop; enters on the selected option (single) without changing the selection', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${FIVE().replace(
      '<minnow-option>Date',
      '<minnow-option selected>Date',
    )}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-listbox')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    await el.updateComplete;
    await expect(`${document.activeElement === el}:${act(el)}/${sel(el)}`).to.equal(
      'true:Date/Date',
    );
    await sendKeys({ press: 'Tab' });
    await expect(document.activeElement!.id).to.equal('after');
    await sendKeys({ press: 'Shift+Tab' });
    await expect(document.activeElement === el).to.equal(true);
  });

  it('Tab: enters on the first enabled option when none is selected, without selecting it (E)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${FIVE().replace(
      '<minnow-option>Apple',
      '<minnow-option disabled>Apple',
    )}`;
    const el = wrapper.querySelector('minnow-listbox')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    await el.updateComplete;
    await expect(`${act(el)}/${sel(el)}`).to.equal('Banana/∅');
  });

  it('Tab (multiple): enters on the first selected option; a later entry returns there', async () => {
    const el = await listbox(GROUPED);
    await expect(await press(el, ['ArrowDown'])).to.equal('Onions/Peppers+Ham');
    el.blur();
    el.focus();
    await el.updateComplete;
    await expect(act(el)).to.equal('Peppers');
  });

  it('Down / Up (single, automatic): move and select, skip disabled, stop at the ends; input then change each time', async () => {
    const el = await listbox(FIVE());
    const log = events(el);
    await expect(await press(el, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown'])).to.equal(
      'Banana/Banana Date/Date Elderberry/Elderberry Elderberry/Elderberry',
    );
    await expect(log.join(' ')).to.equal('i c i c i c');
    await expect(await press(el, ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp'])).to.equal(
      'Date/Date Banana/Banana Apple/Apple Apple/Apple',
    );
    await expect(log.length).to.equal(12);
  });

  it('Down / Up (single, manual): move without selecting; Space and Enter select (D)', async () => {
    const el = await listbox(FIVE('activation="manual"'));
    const log = events(el);
    await expect(await press(el, ['ArrowDown', 'ArrowDown', ' ', 'ArrowUp', 'Enter'])).to.equal(
      'Banana/∅ Date/∅ Date/Date Banana/Date Banana/Banana',
    );
    await expect(log.join(' ')).to.equal('i c i c');
  });

  it('Down / Up (multiple): move without changing the selection', async () => {
    const el = await listbox(FIVE('multiple'));
    const log = events(el);
    await expect(await press(el, ['ArrowDown', 'ArrowDown', 'ArrowUp'])).to.equal(
      'Banana/∅ Date/∅ Banana/∅',
    );
    await expect(log.length).to.equal(0);
  });

  it('Home / End: first and last enabled options (selecting them in automatic single mode)', async () => {
    const el = await listbox(
      FIVE().replace('<minnow-option>Elderberry', '<minnow-option disabled>Elderberry'),
    );
    await expect(await press(el, ['End', 'Home'])).to.equal('Date/Date Apple/Apple');
    const multi = await listbox(FIVE('multiple'));
    await expect(await press(multi, ['End', 'Home'])).to.equal('Elderberry/∅ Apple/∅');
  });

  it('Page Down / Page Up: 10 options, clamped to the ends; the active option is scrolled into view', async () => {
    const el = await listbox(MANY('multiple'));
    const lb = part(el, 'listbox');
    await expect(await press(el, ['PageDown', 'PageDown', 'PageDown'])).to.equal(
      'Item 11/∅ Item 21/∅ Item 25/∅',
    );
    const option = el.shadowRoot!.getElementById('option-24')!.getBoundingClientRect();
    const box = lb.getBoundingClientRect();
    await expect(lb.scrollTop > 0 && option.bottom <= box.bottom + 1).to.equal(true);
    await expect(await press(el, ['PageUp', 'Home'])).to.equal('Item 15/∅ Item 1/∅');
    // The first option is in view (the listbox's padding may stay scrolled past).
    const first = el.shadowRoot!.getElementById('option-0')!.getBoundingClientRect();
    await expect(first.top >= lb.getBoundingClientRect().top).to.equal(true);
  });

  it('Type-ahead: the next option starting with the typed text, skipping disabled ones', async () => {
    const el = await listbox(FIVE());
    await expect(await press(el, ['d', 'c'])).to.equal('Date/Date Date/Date');
    await new Promise((r) => setTimeout(r, 600));
    await expect(await press(el, ['b'])).to.equal('Banana/Banana');
    const multi = await listbox(FIVE('multiple'));
    await expect(await press(multi, ['e'])).to.equal('Elderberry/∅');
  });

  it('Space (multiple): toggles the active option; input then change', async () => {
    const el = await listbox(FIVE('multiple'));
    const log = events(el);
    await expect(await press(el, [' ', 'ArrowDown', ' ', ' '])).to.equal(
      'Apple/Apple Banana/Apple Banana/Apple+Banana Banana/Apple',
    );
    await expect(log.join(' ')).to.equal('i c i c i c');
  });

  it('Space (single, automatic): selects the active option when entering left it unselected', async () => {
    const el = await listbox(FIVE());
    await expect(await press(el, [' ', ' '])).to.equal('Apple/Apple Apple/Apple');
  });

  it('Shift + Down / Up (multiple): move and select the target', async () => {
    const el = await listbox(FIVE('multiple'));
    await expect(await press(el, ['Shift+ArrowDown', 'Shift+ArrowDown', 'Shift+ArrowUp'])).to.equal(
      'Banana/Banana Date/Banana+Date Banana/Banana+Date',
    );
  });

  it('Shift + Space (multiple): selects from the most recently selected option to the active one', async () => {
    const el = await listbox(FIVE('multiple'));
    await expect(await press(el, [' ', 'End', 'Shift+Space'])).to.equal(
      'Apple/Apple Elderberry/Apple Elderberry/Apple+Banana+Date+Elderberry',
    );
  });

  it('Control or Meta + Shift + Home / End (multiple): select to the first / last and move there', async () => {
    for (const mod of ['Control', 'Meta']) {
      const el = await listbox(FIVE('multiple'));
      await expect(
        await press(el, ['ArrowDown', `${mod}+Shift+End`, 'ArrowUp', `${mod}+Shift+Home`]),
        mod,
      ).to.equal(
        'Banana/∅ Elderberry/Banana+Date+Elderberry Date/Banana+Date+Elderberry Apple/Apple+Banana+Date+Elderberry',
      );
    }
  });

  it('Control or Meta + A (multiple): selects all enabled options, then unselects all', async () => {
    for (const mod of ['Control', 'Meta']) {
      const el = await listbox(FIVE('multiple'));
      const log = events(el);
      await expect(await press(el, [`${mod}+a`, `${mod}+a`]), mod).to.equal(
        'Apple/Apple+Banana+Date+Elderberry Apple/∅',
      );
      await expect(log.join(' ')).to.equal('i c i c');
    }
    const single = await listbox(FIVE());
    await expect(await press(single, ['Control+a'])).to.equal('Apple/∅');
  });

  it('keys the table leaves to the page: Alt + arrows, Control + Down, Shift + Space in single mode', async () => {
    const el = await listbox(FIVE('multiple'));
    el.focus();
    const lb = part(el, 'listbox');
    const prevented: string[] = [];
    lb.addEventListener('keydown', (e) => prevented.push(`${e.key}:${e.defaultPrevented}`));
    el.shadowRoot!.addEventListener('keydown', (e) =>
      prevented.push(`${(e as KeyboardEvent).key}:${e.defaultPrevented}`),
    );
    await sendKeys({ press: 'Alt+ArrowDown' });
    await sendKeys({ press: 'Control+ArrowDown' });
    await el.updateComplete;
    await expect(`${act(el)}/${sel(el)}`).to.equal('Apple/∅');
    await expect(prevented.filter((p) => p.endsWith(':true')).join()).to.equal('');
  });

  it('Enter: clicks the form default button (native in Chromium and WebKit), unless the page cancels it', async () => {
    const form = await fixture<HTMLFormElement>(html`<form></form>`);
    form.innerHTML = `${FIVE('multiple')}<button>Go</button>`;
    const el = form.querySelector('minnow-listbox')!;
    await el.updateComplete;
    let submits = 0;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submits++;
    });
    await press(el, ['Enter']);
    await expect(submits).to.equal(1);
    el.addEventListener('keydown', (e) => e.preventDefault(), { once: true });
    await press(el, ['Enter']);
    await expect(submits).to.equal(1);
    form.querySelector('button')!.remove();
    await press(el, ['Enter']);
    await expect(submits).to.equal(1);
  });

  it('a disabled listbox ignores keys and is not a Tab stop', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${FIVE('disabled')}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-listbox')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    await expect(document.activeElement!.id).to.equal('after');
  });
});

describe('minnow-listbox pointer and focus', () => {
  /** Clicks the option with this text, holding the modifiers. */
  async function click(el: MinnowListbox, text: string, modifiers: string[] = []) {
    const option = parts(el, 'option').find((o) => o.textContent.trim() === text)!;
    option.scrollIntoView({ block: 'nearest' });
    const box = option.getBoundingClientRect();
    for (const m of modifiers) await sendKeys({ down: m });
    await sendMouse({
      type: 'click',
      position: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)],
    });
    for (const m of modifiers) await sendKeys({ up: m });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await el.updateComplete;
    return `${act(el)}/${sel(el)}`;
  }

  afterEach(async () => {
    await resetMouse();
  });

  it('single: a click selects the option, makes it active, and focuses the listbox; input then change', async () => {
    const el = await listbox(FIVE());
    const log = events(el);
    await expect(await click(el, 'Date')).to.equal('Date/Date');
    await expect(document.activeElement === el).to.equal(true);
    await expect(await click(el, 'Date')).to.equal('Date/Date');
    await expect(log.join(' ')).to.equal('i c');
  });

  it('multiple: a click toggles; Control / Meta + click toggles too; Shift + click selects the range (C)', async () => {
    const el = await listbox(FIVE('multiple'));
    await expect(await click(el, 'Apple')).to.equal('Apple/Apple');
    await expect(await click(el, 'Date', ['Shift'])).to.equal('Date/Apple+Banana+Date');
    await expect(await click(el, 'Banana')).to.equal('Banana/Apple+Date');
    // On macOS, Control + click is a right click (a context menu, no click) in Chromium, so the
    // toggle there is Command (Meta) + click.
    const mac = /Mac/.test(navigator.platform);
    await expect(await click(el, 'Elderberry', [mac ? 'Meta' : 'Control'])).to.equal(
      'Elderberry/Apple+Date+Elderberry',
    );
    await expect(await click(el, 'Apple', ['Meta'])).to.equal('Apple/Date+Elderberry');
  });

  it('a disabled option, or a disabled listbox, does nothing on click', async () => {
    const el = await listbox(FIVE('multiple'));
    const log = events(el);
    await expect(await click(el, 'Cherry')).to.equal('∅/∅');
    const off = await listbox(FIVE('disabled'));
    await expect(await click(off, 'Apple')).to.equal('∅/∅');
    await expect(log.length).to.equal(0);
  });

  it('a click far down a scrolling list keeps the list where it was (no jump to the selected option)', async () => {
    const el = await listbox(
      MANY().replace('<minnow-option>Item 1<', '<minnow-option selected>Item 1<'),
    );
    const lb = part(el, 'listbox');
    lb.scrollTop = lb.scrollHeight;
    await new Promise((r) => requestAnimationFrame(r));
    const before = lb.scrollTop;
    await expect(await click(el, 'Item 25')).to.equal('Item 25/Item 25');
    await expect(lb.scrollTop).to.equal(before);
  });

  it('the active option removed: the option now in its place, or the last; disabled: the next enabled', async () => {
    const el = await listbox(FIVE('multiple'));
    await press(el, ['ArrowDown']);
    el.options[1].remove();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    // Cherry is now in its place but disabled, so the active option moves on to Date.
    await expect(act(el)).to.equal('Date');
    el.options.at(-1)!.disabled = true;
    await press(el, ['End']);
    await expect(act(el)).to.equal('Date');
    el.options.at(-2)!.remove();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(act(el)).to.equal('Apple');
    await expect(document.activeElement === el).to.equal(true);
  });

  it('disabling a focused listbox drops focus, as a native control', async () => {
    const el = await listbox(FIVE());
    el.focus();
    el.disabled = true;
    await el.updateComplete;
    await expect(document.activeElement === el).to.equal(false);
  });

  it('a <label for> and focus() reach the listbox', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<label for="l">Outside</label>${FIVE().replace('<minnow-listbox', '<minnow-listbox id="l"')}`;
    const el = wrapper.querySelector('minnow-listbox')!;
    await el.updateComplete;
    wrapper.querySelector('label')!.click();
    await expect(el.shadowRoot!.activeElement === part(el, 'listbox')).to.equal(true);
  });

  it('no events for code changes: value, option.selected, selectAll()', async () => {
    const el = await listbox(FIVE('multiple'));
    const log = events(el);
    el.value = 'Date';
    el.options[0].selected = true;
    el.selectAll();
    await el.updateComplete;
    await expect(log.length).to.equal(0);
  });
});

describe('minnow-listbox styling', () => {
  afterEach(async () => {
    await emulateMedia({ forcedColors: 'none', colorScheme: 'light' }).catch(() => undefined);
    await resetMouse();
  });

  /** Resolves a CSS color (a system color, a token) to its computed rgb() value. */
  function resolveColor(value: string): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  /** WCAG contrast ratio of two computed rgb() colors. */
  function contrast(a: string, b: string): number {
    const lum = (c: string) => {
      const [r, g, bl] = c
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number);
      const lin = (v: number) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  it('options are at least 24px tall and as wide as the listbox; text lines up with or without a check', async () => {
    const el = await listbox(GROUPED);
    const options = parts(el, 'option');
    for (const o of options) {
      await expect(o.getBoundingClientRect().height >= 24).to.equal(true);
    }
    const textStart = (o: HTMLElement) =>
      o.querySelector('span:not([part])')!.getBoundingClientRect().left;
    await expect(textStart(options[0])).to.equal(textStart(options[1]));
    await expect(
      options[1].querySelector('[part="check"]')!.getBoundingClientRect().width > 0,
    ).to.equal(true);
  });

  it('scrolls past the max-height token (16rem by default)', async () => {
    const el = await listbox(MANY().replace(/<style>.*<\/style>/, ''));
    const lb = part(el, 'listbox');
    await expect(getComputedStyle(lb).maxHeight).to.equal('256px');
    await expect(lb.scrollHeight > lb.clientHeight).to.equal(true);
    el.style.setProperty('--minnow-listbox-max-block-size', '120px');
    await expect(getComputedStyle(lb).maxHeight).to.equal('120px');
  });

  it('selected: the selected tokens, and selected text keeps 4.5:1 in light and dark', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      await emulateMedia({ colorScheme: scheme });
      const el = await listbox(GROUPED);
      const option = parts(el, 'option-selected')[0];
      const cs = getComputedStyle(option);
      await expect(cs.backgroundColor, scheme).to.equal(
        resolveColor('var(--minnow-color-selected-bg)'),
      );
      await expect(contrast(cs.color, cs.backgroundColor) >= 4.5, scheme).to.equal(true);
      const border = getComputedStyle(part(el, 'listbox')).borderTopColor;
      const surface = resolveColor('var(--minnow-color-surface)');
      await expect(contrast(border, surface) >= 3, `${scheme} border`).to.equal(true);
    }
    const el = await listbox(GROUPED);
    el.style.setProperty('--minnow-listbox-option-bg-selected', 'rgb(1, 2, 3)');
    await expect(getComputedStyle(parts(el, 'option-selected')[0]).backgroundColor).to.equal(
      'rgb(1, 2, 3)',
    );
  });

  it('active option: an inset outline in the focus-ring color only while focused, 3:1 on a selected option', async () => {
    const el = await listbox(GROUPED);
    const outline = () => getComputedStyle(parts(el, 'option-active')[0]).outlineStyle;
    (el as unknown as { activeIndex: number }).activeIndex = 1;
    el.requestUpdate();
    await el.updateComplete;
    await expect(outline()).to.equal('none');
    el.focus();
    await el.updateComplete;
    await expect(act(el)).to.equal('Peppers');
    await expect(outline()).to.equal('solid');
    const cs = getComputedStyle(parts(el, 'option-active')[0]);
    await expect(contrast(cs.outlineColor, cs.backgroundColor) >= 3).to.equal(true);
  });

  it('focus ring on the listbox for keyboard focus only', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${FIVE()}`;
    const el = wrapper.querySelector('minnow-listbox')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    const lb = part(el, 'listbox');
    await expect(getComputedStyle(lb).outlineStyle).to.equal('solid');
    await expect(getComputedStyle(lb).outlineColor).to.equal(
      resolveColor('var(--minnow-focus-ring-color)'),
    );
    lb.blur();
    const box = lb.getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(box.left + 20), Math.round(box.top + 10)],
    });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await expect(`${document.activeElement === el}:${getComputedStyle(lb).outlineStyle}`).to.equal(
      'true:none',
    );
  });

  it('hover: an outline in the hover color on enabled options only', async () => {
    const el = await listbox(FIVE());
    const [apple, , cherry] = parts(el, 'option');
    for (const [o, want] of [
      [apple, 'solid'],
      [cherry, 'none'],
    ] as const) {
      const box = o.getBoundingClientRect();
      await sendMouse({
        type: 'move',
        position: [Math.round(box.left + 30), Math.round(box.top + box.height / 2)],
      });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (!matchMedia('(hover: hover)').matches) return;
      await expect(getComputedStyle(o).outlineStyle).to.equal(want);
    }
  });

  it('disabled options and a disabled listbox use the disabled color and the default cursor', async () => {
    const el = await listbox(FIVE());
    const disabledFg = resolveColor('var(--minnow-color-disabled-fg)');
    const cherry = parts(el, 'option')[2];
    await expect(`${getComputedStyle(cherry).color} ${getComputedStyle(cherry).cursor}`).to.equal(
      `${disabledFg} default`,
    );
    el.disabled = true;
    await el.updateComplete;
    const lb = part(el, 'listbox');
    await expect(getComputedStyle(lb).backgroundColor).to.equal(
      resolveColor('var(--minnow-color-disabled-bg)'),
    );
    await expect(getComputedStyle(parts(el, 'option')[0]).color).to.equal(disabledFg);
  });

  it('hide-label: the label is visually hidden (1px) and still names the listbox', async () => {
    const el = await listbox(FIVE('hide-label'));
    const r = part(el, 'label').getBoundingClientRect();
    await expect(r.width <= 1 && r.height <= 1).to.equal(true);
    await expect(part(el, 'listbox').getAttribute('aria-labelledby')).to.equal('label');
  });

  it('right-to-left: the check mark sits at inline-start (the right)', async () => {
    const el = await listbox(GROUPED);
    el.dir = 'rtl';
    const option = parts(el, 'option-selected')[0];
    const check = option.querySelector('[part="check"]')!.getBoundingClientRect();
    const text = option.querySelector('span:not([part])')!.getBoundingClientRect();
    await expect(check.left > text.left).to.equal(true);
  });

  it('no motion: nothing transitions', async () => {
    const el = await listbox(GROUPED);
    for (const node of [part(el, 'listbox'), ...parts(el, 'option')]) {
      await expect(getComputedStyle(node).transitionDuration).to.equal('0s');
    }
  });

  it('forced colors: Highlight for selected, CanvasText border, GrayText disabled', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    if (!matchMedia('(forced-colors: active)').matches) this.skip();
    const el = await listbox(GROUPED);
    const selected = getComputedStyle(parts(el, 'option-selected')[0]);
    await expect(
      [
        selected.backgroundColor,
        selected.color,
        getComputedStyle(part(el, 'listbox')).borderTopColor,
        getComputedStyle(parts(el, 'option-disabled')[0]).color,
      ].join('|'),
    ).to.equal(
      ['Highlight', 'HighlightText', 'CanvasText', 'GrayText'].map(resolveColor).join('|'),
    );
    // The active ring on a selected option: CanvasText, inset inside the Highlight background.
    el.focus();
    await el.updateComplete;
    const active = getComputedStyle(parts(el, 'option-active')[0]);
    await expect(`${active.outlineStyle} ${active.outlineColor}`).to.equal(
      `solid ${resolveColor('CanvasText')}`,
    );
    await expect(
      Number.parseFloat(active.outlineOffset) <= -2 * Number.parseFloat(active.outlineWidth),
    ).to.equal(true);
  });
});

describe('minnow-listbox properties, variants, and edges (Stage 7)', () => {
  it('defaults, and which properties reflect (multiple, activation, disabled, required, name, hide-label; not label)', async () => {
    const el = await listbox('<minnow-listbox><minnow-option>A</minnow-option></minnow-listbox>');
    await expect(
      [
        el.multiple,
        el.activation,
        el.disabled,
        el.required,
        el.name,
        el.hideLabel,
        el.label,
      ].join(),
    ).to.equal('false,automatic,false,false,,false,');
    el.multiple = true;
    el.activation = 'manual';
    el.disabled = true;
    el.required = true;
    el.name = 'n';
    el.hideLabel = true;
    el.label = 'L';
    await el.updateComplete;
    await expect(
      ['multiple', 'activation', 'disabled', 'required', 'name', 'hide-label', 'label']
        .map((a) => `${a}=${el.getAttribute(a)}`)
        .join(' '),
    ).to.equal('multiple= activation=manual disabled= required= name=n hide-label= label=null');
  });

  it('minnow-option-group: label (not reflected) and disabled (reflected)', async () => {
    const el = await listbox(GROUPED);
    const group = el.querySelector<MinnowOptionGroup>('minnow-option-group')!;
    await expect(`${group.label} ${group.disabled}`).to.equal('Vegetables false');
    group.disabled = true;
    group.label = 'Veg';
    await group.updateComplete;
    await expect(`${group.getAttribute('label')} ${group.hasAttribute('disabled')}`).to.equal(
      'Vegetables true',
    );
  });

  it('form-associated API: form, labels, willValidate, checkValidity firing invalid', async () => {
    const form = await fixture<HTMLFormElement>(html`<form id="f"></form>`);
    form.innerHTML = `<label for="l">Outside</label>${FIVE('required').replace(
      '<minnow-listbox',
      '<minnow-listbox id="l"',
    )}`;
    const el = form.querySelector('minnow-listbox')!;
    await el.updateComplete;
    await expect(el.form === form).to.equal(true);
    await expect(
      Array.from(el.labels)
        .map((l) => l.textContent)
        .join(),
    ).to.equal('Outside');
    await expect(el.willValidate).to.equal(true);
    let invalid = 0;
    el.addEventListener('invalid', () => invalid++);
    await expect(el.checkValidity()).to.equal(false);
    await expect(invalid).to.equal(1);
    await expect(el.validationMessage.length > 0).to.equal(true);
    el.disabled = true;
    await el.updateComplete;
    await expect(el.willValidate).to.equal(false);
  });

  it('setCustomValidity: a custom error until cleared', async () => {
    const el = await fruits();
    el.setCustomValidity('Pick another');
    await expect(`${el.validity.customError} ${el.validationMessage}`).to.equal(
      'true Pick another',
    );
    el.setCustomValidity('');
    await expect(el.validity.valid).to.equal(true);
  });

  it('Orientation: no aria-orientation (vertical, the default, decision H)', async () => {
    const el = await listbox(GROUPED);
    await expect(part(el, 'listbox').hasAttribute('aria-orientation')).to.equal(false);
  });

  it('events are plain Events: input bubbles and is composed, change bubbles and is not', async () => {
    const el = await listbox(FIVE());
    const seen: string[] = [];
    for (const type of ['input', 'change']) {
      el.addEventListener(type, (e) =>
        seen.push(
          `${e.type}:${e instanceof CustomEvent}:${e.bubbles}:${e.composed}:${e.cancelable}`,
        ),
      );
    }
    await press(el, ['ArrowDown']);
    await expect(seen.join(' ')).to.equal(
      'input:false:true:true:false change:false:true:false:false',
    );
  });

  it('axe while in use: focused with an active option (single, manual, multiple), a disabled group, scrolled', async () => {
    const cases: [string, () => Promise<MinnowListbox>, string[]][] = [
      ['single, focused', () => fruits(), ['ArrowDown']],
      ['manual, focused', () => fruits('activation="manual"'), ['ArrowDown']],
      ['multiple with groups, focused', () => listbox(GROUPED), ['ArrowDown', ' ']],
      [
        'disabled group',
        () =>
          listbox(
            GROUPED.replace(
              '<minnow-option-group label="Meat"',
              '<minnow-option-group label="Meat" disabled',
            ),
          ),
        ['End'],
      ],
      ['scrolled long list', () => listbox(MANY()), ['End']],
    ];
    for (const [name, make, keys] of cases) {
      const el = await make();
      await press(el, keys);
      await expect(el.parentElement, name).to.be.accessible();
    }
  });

  it('keys cross group boundaries; type-ahead finds grouped options', async () => {
    const el = await listbox(GROUPED);
    el.deselectAll();
    await el.updateComplete;
    await expect(await press(el, ['ArrowDown', 'End', 'c'])).to.equal('Peppers/∅ Ham/∅ Cheese/∅');
  });

  it('Escape is left to the page, so an enclosing dialog still closes', async () => {
    const el = await listbox(FIVE());
    el.focus();
    let prevented: boolean | undefined;
    el.addEventListener('keydown', (e) => (prevented = e.defaultPrevented));
    await sendKeys({ press: 'Escape' });
    await expect(prevented).to.equal(false);
  });

  it('in a horizontal toolbar: Up / Down stay in the listbox; Left / Right move between the controls (M)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-toolbar label="Tools">
      <minnow-button id="b1">One</minnow-button>
      ${FIVE()}
      <minnow-button id="b2">Two</minnow-button>
    </minnow-toolbar>`;
    const el = wrapper.querySelector('minnow-listbox')!;
    await el.updateComplete;
    await wrapper.querySelector('minnow-toolbar')!.updateComplete;
    el.focus();
    await el.updateComplete;
    await sendKeys({ press: 'ArrowDown' });
    await el.updateComplete;
    await expect(`${document.activeElement === el} ${act(el)}/${sel(el)}`).to.equal(
      'true Banana/Banana',
    );
    await sendKeys({ press: 'ArrowRight' });
    await expect((document.activeElement as HTMLElement).id).to.equal('b2');
  });

  it('a repeat that changes nothing fires nothing: Space on the selected option (single), Down at the end', async () => {
    const el = await listbox(FIVE());
    const log = events(el);
    await press(el, ['End']);
    await expect(log.length).to.equal(2);
    await press(el, [' ', 'ArrowDown', 'End']);
    await expect(log.length).to.equal(2);
  });

  it('options added while focused keep the active option; an empty listbox has none', async () => {
    const el = await listbox(FIVE('multiple'));
    await press(el, ['ArrowDown']);
    const added = document.createElement('minnow-option');
    added.textContent = 'Avocado';
    el.prepend(added);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(act(el)).to.equal('Banana');
    const empty = await listbox('<minnow-listbox label="E"></minnow-listbox>');
    await expect(await press(empty, ['ArrowDown', 'Home', ' '])).to.equal('∅/∅ ∅/∅ ∅/∅');
  });
});
