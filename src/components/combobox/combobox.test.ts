import { html } from 'lit';
import { lookup } from '../../internal/localize.js';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import {
  MinnowCombobox,
  MinnowOption,
  MinnowOptionGroup,
  startsWithMatch,
  statusTick,
} from './combobox.js';
import '../toolbar/toolbar.js';
import '../button/button.js';
import '../tooltip/tooltip.js';

/** Renders markup in a wrapper and returns its first combobox, rendered. */
async function combobox(markup: string): Promise<MinnowCombobox> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-combobox')!;
  await el.updateComplete;
  return el;
}

const STATES = `<minnow-combobox label="State" name="state">
  <minnow-option value="AL">Alabama</minnow-option>
  <minnow-option value="AK">Alaska</minnow-option>
  <minnow-option-group label="West">
    <minnow-option value="AZ">Arizona</minnow-option>
    <minnow-option value="CA">California</minnow-option>
  </minnow-option-group>
</minnow-combobox>`;

const part = (el: MinnowCombobox, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const parts = (el: MinnowCombobox, name: string) => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>(`[part~="${name}"]`),
];
const texts = (els: readonly Element[]) => els.map((e) => e.textContent.trim()).join();
const internalsOf = (el: Element) => (el as unknown as { internals: ElementInternals }).internals;
/** The text of the elements an IDREF list names, in the same shadow root. */
const idrefText = (el: MinnowCombobox, ids: string | null) =>
  (ids ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => el.shadowRoot!.getElementById(id)?.textContent?.trim() ?? '')
    .join(' ');
/** Makes option `index` (in `options`) the active one, as Stage 5's keys will. */
async function activate(el: MinnowCombobox, index: number) {
  (el as unknown as { activeOption: MinnowOption | null }).activeOption = el.options[index];
  el.requestUpdate();
  await el.updateComplete;
}

// Sizes come from tokens: load them for the whole file (CLAUDE.md section 5, testing row).
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
});

describe('minnow-combobox', () => {
  it('registers, renders a combobox input, finds options in groups, and has the approved defaults', async () => {
    const el = await combobox(STATES);
    await expect(customElements.get('minnow-combobox') === MinnowCombobox).to.equal(true);
    await expect(customElements.get('minnow-option') === MinnowOption).to.equal(true);
    await expect(customElements.get('minnow-option-group') === MinnowOptionGroup).to.equal(true);
    const input = el.shadowRoot!.querySelector('[part="input"]')!;
    await expect(input.getAttribute('role')).to.equal('combobox');
    await expect(el.shadowRoot!.querySelector('[part="listbox"]')!.getAttribute('role')).to.equal(
      'listbox',
    );
    await expect(el.options.map((o) => o.value).join()).to.equal('AL,AK,AZ,CA');
    await expect(
      [
        el.completion,
        el.autoSelect,
        el.restrict,
        el.restrictMessage ?? '-',
        el.open,
        el.value,
        el.selectedOption === null,
        el.resultsFormatter === undefined,
        lookup('en', 'suggestions')(0),
        lookup('en', 'suggestions')(1),
        lookup('en', 'suggestions')(5),
      ].join('|'),
    ).to.equal('list|false|false|-|false||true|true|No suggestions|1 suggestion|5 suggestions');
    el.completion = 'bogus' as never;
    await expect(el.completion).to.equal('list');
    el.value = 'Ala';
    await expect(el.value).to.equal('Ala');
  });
});

const FRUIT = (attrs = '') => `<minnow-combobox name="fruit" ${attrs}>
  <span slot="label">Fruit</span>
  <minnow-option>Apple</minnow-option>
  <minnow-option>Apricot</minnow-option>
  <minnow-option disabled>Banana</minnow-option>
  <minnow-option>Blood orange</minnow-option>
  <minnow-option>Crème brûlée</minnow-option>
</minnow-combobox>`;

describe('minnow-combobox axe', () => {
  it('passes axe: closed, open with an active option, groups, both, disabled, required and user-invalid, restrict-invalid, hide-label, label attribute', async function () {
    // About 3s in WebKit on Linux (CI), over mocha's 2s default.
    this.timeout(10000);
    const cases: [string, () => Promise<MinnowCombobox>, (el: MinnowCombobox) => Promise<void>][] =
      [
        ['closed', () => combobox(FRUIT()), async () => {}],
        [
          'open, active',
          () => combobox(FRUIT()),
          async (el) => {
            el.show();
            await activate(el, 1);
          },
        ],
        [
          'groups, open',
          () => combobox(STATES),
          async (el) => {
            el.show();
            await el.updateComplete;
          },
        ],
        ['both', () => combobox(FRUIT('completion="both"')), async () => {}],
        ['disabled', () => combobox(FRUIT('disabled')), async () => {}],
        [
          'required, user-invalid',
          () => combobox(FRUIT('required')),
          async (el) => {
            el.reportValidity();
            await el.updateComplete;
          },
        ],
        [
          'restrict, user-invalid',
          () => combobox(FRUIT('restrict value="Kiwi"')),
          async (el) => {
            el.reportValidity();
            await el.updateComplete;
          },
        ],
        ['hide-label', () => combobox(FRUIT('hide-label')), async () => {}],
        [
          'label attribute, hint',
          () => combobox(STATES.replace('name="state"', 'name="state" hint="Type to search."')),
          async () => {},
        ],
      ];
    for (const [name, make, act] of cases) {
      const el = await make();
      await act(el);
      await expect(el.parentElement, name).to.be.accessible();
      el.hide();
      await el.updateComplete;
    }
  });
});

// One test per row of the spec's "Roles, states, and properties" table.
describe('minnow-combobox roles, states, and properties table', () => {
  it('Combobox: role combobox on the native text input, the first focusable shadow element', async () => {
    const el = await combobox(FRUIT());
    const input = part(el, 'input') as HTMLInputElement;
    await expect(`${input.localName} ${input.type} ${input.getAttribute('role')}`).to.equal(
      'input text combobox',
    );
    el.focus();
    await expect(el.shadowRoot!.activeElement === input).to.equal(true);
  });

  it('Name: the shadow <label for>, from the label slot (wins) or the label attribute; hide-label keeps it', async () => {
    const el = await combobox(FRUIT('label="Ignored"'));
    const input = part(el, 'input') as HTMLInputElement;
    await expect(
      Array.from(input.labels ?? [])
        .map((l) => l.id)
        .join(),
    ).to.equal('label');
    const slot = part(el, 'label').querySelector('slot')!;
    await expect(
      slot
        .assignedNodes()
        .map((n) => n.textContent)
        .join(),
    ).to.equal('Fruit');
    const attr = await combobox(STATES);
    await expect(part(attr, 'label').textContent.trim()).to.equal('State');
    const hidden = await combobox(FRUIT('hide-label'));
    await expect(
      Array.from((part(hidden, 'input') as HTMLInputElement).labels ?? []).length,
    ).to.equal(1);
  });

  it('Popup: aria-controls names the listbox in the same tree, while closed too', async () => {
    const el = await combobox(FRUIT());
    await expect(part(el, 'input').getAttribute('aria-controls')).to.equal('listbox');
    await expect(el.shadowRoot!.getElementById('listbox') === part(el, 'listbox')).to.equal(true);
  });

  it('Expanded: aria-expanded follows open, on the input and the Open button; the list shows in the top layer', async () => {
    const el = await combobox(FRUIT());
    const exp = () =>
      `${part(el, 'input').getAttribute('aria-expanded')} ${part(el, 'button').getAttribute('aria-expanded')} ${part(el, 'listbox').matches(':popover-open')}`;
    await expect(exp()).to.equal('false false false');
    el.show();
    await el.updateComplete;
    await expect(exp()).to.equal('true true true');
    el.hide();
    await el.updateComplete;
    await expect(exp()).to.equal('false false false');
  });

  it('Autocomplete: aria-autocomplete follows completion (list, both, none)', async () => {
    const el = await combobox(FRUIT());
    const values: string[] = [];
    for (const c of ['list', 'both', 'none'] as const) {
      el.completion = c;
      await el.updateComplete;
      values.push(part(el, 'input').getAttribute('aria-autocomplete')!);
    }
    await expect(values.join()).to.equal('list,both,none');
  });

  it('Active option: aria-activedescendant names it in the same tree, only while open', async () => {
    const el = await combobox(FRUIT());
    const input = part(el, 'input');
    el.show();
    await activate(el, 1);
    await expect(idrefText(el, input.getAttribute('aria-activedescendant'))).to.equal('Apricot');
    el.hide();
    await el.updateComplete;
    await expect(input.hasAttribute('aria-activedescendant')).to.equal(false);
  });

  it('Listbox: role listbox, labelled by the same label', async () => {
    const el = await combobox(FRUIT());
    const lb = part(el, 'listbox');
    await expect(`${lb.getAttribute('role')} ${lb.getAttribute('aria-labelledby')}`).to.equal(
      'listbox label',
    );
  });

  it('Option: one shadow option per matching minnow-option, named by its text, with same-tree ids', async () => {
    const el = await combobox(FRUIT());
    const options = parts(el, 'option');
    await expect(texts(options)).to.equal('Apple,Apricot,Banana,Blood orange,Crème brûlée');
    await expect(options.map((o) => `${o.getAttribute('role')}:${o.id}`).join()).to.equal(
      'option:option-0,option:option-1,option:option-2,option:option-3,option:option-4',
    );
    await expect(
      parts(el, 'option-disabled')
        .map((o) => o.getAttribute('aria-disabled'))
        .join(),
    ).to.equal('true');
  });

  it('Selected: aria-selected true on the active option only', async () => {
    const el = await combobox(FRUIT());
    el.show();
    await activate(el, 3);
    await expect(
      parts(el, 'option')
        .map((o) => o.getAttribute('aria-selected'))
        .join(),
    ).to.equal('false,false,false,true,false');
    await expect(texts(parts(el, 'option-active'))).to.equal('Blood orange');
  });

  it('Group: role group named by its heading; a group with no match is left out', async () => {
    const el = await combobox(STATES);
    const groups = () => parts(el, 'group');
    await expect(
      groups()
        .map((g) => `${g.getAttribute('role')}:${idrefText(el, g.getAttribute('aria-labelledby'))}`)
        .join(),
    ).to.equal('group:West');
    el.value = 'Al';
    await el.updateComplete;
    await expect(`${groups().length} ${texts(parts(el, 'option'))}`).to.equal('0 Alabama,Alaska');
    el.value = 'cal';
    await el.updateComplete;
    await expect(`${groups().length} ${texts(parts(el, 'option'))}`).to.equal('1 California');
  });

  it('Required and invalid: required on the input; aria-invalid only once user-invalid', async () => {
    const el = await combobox(FRUIT('required'));
    const input = part(el, 'input') as HTMLInputElement;
    await expect(
      `${input.required} ${input.getAttribute('aria-invalid')} ${internalsOf(el).ariaInvalid}`,
    ).to.equal('true false false');
    el.reportValidity();
    await el.updateComplete;
    await expect(`${input.getAttribute('aria-invalid')} ${internalsOf(el).ariaInvalid}`).to.equal(
      'true true',
    );
  });

  it('Description: the hint, then the error, then a minnow-tooltip', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `${FRUIT('id="c" hint="Type to search." error="Pick a fruit we stock."')}<minnow-tooltip id="tip" for="c">More</minnow-tooltip>`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await wrapper.querySelector('minnow-tooltip')!.updateComplete;
    await el.updateComplete;
    const described = (part(el, 'input') as HTMLInputElement).ariaDescribedByElements ?? [];
    await expect(described.map((e) => e.getAttribute('part') ?? e.id).join()).to.equal(
      'hint,error,tip',
    );
  });

  it('Open button: a button out of the Tab order, named by the label or button-label, controlling the list', async () => {
    const el = await combobox(FRUIT());
    const b = part(el, 'button');
    await expect(
      `${b.localName} ${b.getAttribute('tabindex')} ${b.getAttribute('aria-controls')} ${b.getAttribute('aria-labelledby')}`,
    ).to.equal('button -1 listbox label');
    await expect(part(el, 'icon').getAttribute('aria-hidden')).to.equal('true');
    el.buttonLabel = 'Show fruit';
    await el.updateComplete;
    await expect(`${b.getAttribute('aria-label')} ${b.hasAttribute('aria-labelledby')}`).to.equal(
      'Show fruit false',
    );
  });

  it('Host semantics: never sprouts role or aria-* attributes on the host', async () => {
    const el = await combobox(FRUIT('required restrict completion="both" label="F"'));
    el.show();
    await el.updateComplete;
    const sprouted = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(sprouted.join()).to.equal('');
  });

  it('never opens while disabled or read-only', async () => {
    const el = await combobox(FRUIT('disabled'));
    el.show();
    await expect(el.toggle()).to.equal(false);
    await el.updateComplete;
    await expect(el.open).to.equal(false);
    const ro = await combobox(FRUIT());
    ro.show();
    await ro.updateComplete;
    ro.readOnly = true;
    await ro.updateComplete;
    await expect(`${ro.open} ${part(ro, 'listbox').matches(':popover-open')}`).to.equal(
      'false false',
    );
  });
});

describe('minnow-combobox filtering (decision C)', () => {
  it('built-in: the text or any word starts with the typed text, ignoring case and accents', async () => {
    const cases: [string, string, boolean][] = [
      ['California', 'cal', true],
      ['California', 'for', false],
      ['New York', 'york', true],
      ['New York', 'w y', false],
      ['Crème brûlée', 'creme', true],
      ['Crème brûlée', 'BRULEE', true],
      ['Saint-Denis', 'denis', true],
      ['Apple', '', true],
      ['Apple', '  ap', true],
    ];
    const out = cases.map(([o, t, want]) => startsWithMatch(o, t) === want);
    await expect(out.join()).to.equal(cases.map(() => 'true').join());
  });

  it('the list shows the matching options; completion="none" and filter = null show them all', async () => {
    const el = await combobox(FRUIT());
    el.value = 'b';
    await el.updateComplete;
    // "brûlée" is a word starting with "b" too.
    await expect(texts(parts(el, 'option'))).to.equal('Banana,Blood orange,Crème brûlée');
    await expect(el.matchingOptions.length).to.equal(3);
    el.value = 'orange';
    await el.updateComplete;
    await expect(texts(parts(el, 'option'))).to.equal('Blood orange');
    el.completion = 'none';
    await el.updateComplete;
    await expect(parts(el, 'option').length).to.equal(5);
    el.completion = 'list';
    el.filter = null;
    await el.updateComplete;
    await expect(parts(el, 'option').length).to.equal(5);
  });

  it('a filter function replaces the rule', async () => {
    const el = await combobox(FRUIT());
    el.filter = (text, typed) => text.toLowerCase().includes(typed.toLowerCase());
    el.value = 'ric';
    await el.updateComplete;
    await expect(texts(parts(el, 'option'))).to.equal('Apricot');
  });

  it('an active option that stops matching is dropped', async () => {
    const el = await combobox(FRUIT());
    el.show();
    await activate(el, 0);
    el.value = 'b';
    await el.updateComplete;
    await expect(part(el, 'input').hasAttribute('aria-activedescendant')).to.equal(false);
  });

  it('re-renders when options or groups change', async () => {
    const el = await combobox(STATES);
    const group = el.querySelector('minnow-option-group')!;
    const added = document.createElement('minnow-option');
    added.textContent = 'Colorado';
    group.append(added);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(texts(parts(el, 'option'))).to.equal('Alabama,Alaska,Arizona,California,Colorado');
    el.options[0].textContent = 'Alabama (AL)';
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(texts(parts(el, 'option')).startsWith('Alabama (AL)')).to.equal(true);
  });
});

describe('minnow-combobox form (decision D)', () => {
  async function inForm(markup: string) {
    const form = await fixture<HTMLFormElement>(html`<form></form>`);
    form.innerHTML = markup;
    const el = form.querySelector('minnow-combobox')!;
    await el.updateComplete;
    return { form, el };
  }

  it('submits the text; an option’s value when the field holds exactly its text', async () => {
    const { form, el } = await inForm(STATES);
    el.value = 'Calif';
    await el.updateComplete;
    await expect(
      `${new FormData(form).get('state') as string} ${el.selectedOption === null}`,
    ).to.equal('Calif true');
    el.value = 'California';
    await el.updateComplete;
    await expect(
      `${new FormData(form).get('state') as string} ${el.selectedOption?.value}`,
    ).to.equal('CA CA');
    el.value = '';
    await el.updateComplete;
    await expect(new FormData(form).get('state')).to.equal('');
  });

  it('restrict: text that is no option is badInput with restrict-message; an option’s text in any case is valid', async () => {
    const { el } = await inForm(FRUIT('restrict'));
    await expect(el.validity.valid).to.equal(true);
    el.value = 'Kiwi';
    await el.updateComplete;
    await expect(`${el.validity.badInput} ${el.validationMessage}`).to.equal(
      'true Choose an option from the list.',
    );
    el.value = 'apricot';
    await el.updateComplete;
    await expect(el.validity.valid).to.equal(true);
    el.value = 'Banana';
    await el.updateComplete;
    await expect(el.validity.badInput).to.equal(true);
    el.restrictMessage = 'Pick a fruit we sell.';
    el.value = 'Kiwi';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('Pick a fruit we sell.');
    el.restrict = false;
    await el.updateComplete;
    await expect(el.validity.valid).to.equal(true);
  });

  it('required: valueMissing while empty, which wins over restrict', async () => {
    const { el } = await inForm(FRUIT('required restrict'));
    await expect(el.validity.valueMissing).to.equal(true);
    await expect(el.validity.badInput).to.equal(false);
  });

  it('reset restores the default text and closes the list; restore sets the text', async () => {
    const { form, el } = await inForm(
      STATES.replace('name="state"', 'name="state" value="Alaska"'),
    );
    await expect(`${el.value} ${new FormData(form).get('state') as string}`).to.equal('Alaska AK');
    el.value = 'Ari';
    el.show();
    await el.updateComplete;
    form.reset();
    await el.updateComplete;
    await expect(`${el.value} ${el.open}`).to.equal('Alaska false');
    el.formStateRestoreCallback('Arizona');
    await el.updateComplete;
    await expect(new FormData(form).get('state')).to.equal('AZ');
  });

  it('autocomplete is off on the inner input unless set', async () => {
    const el = await combobox(FRUIT());
    await expect(part(el, 'input').getAttribute('autocomplete')).to.equal('off');
    el.autocomplete = 'country-name';
    await el.updateComplete;
    await expect(part(el, 'input').getAttribute('autocomplete')).to.equal('country-name');
  });
});

/** The field's text, the list's state, and the active option: "text|open|active". */
const state = (el: MinnowCombobox) => {
  const input = part(el, 'input') as HTMLInputElement;
  const id = input.getAttribute('aria-activedescendant');
  const active = id ? el.shadowRoot!.getElementById(id)!.textContent.trim() : '∅';
  return `${input.value}|${el.open ? 'open' : 'closed'}|${active}`;
};
/** Records the events the page sees, in order. */
function log(el: MinnowCombobox): string[] {
  const out: string[] = [];
  for (const type of ['input', 'change', 'minnow-select', 'minnow-open', 'minnow-close']) {
    el.addEventListener(type, (e) =>
      out.push(
        type === 'minnow-select'
          ? `select:${(e as CustomEvent<{ option: MinnowOption }>).detail.option.textContent.trim()}`
          : type.replace('minnow-', ''),
      ),
    );
  }
  return out;
}
async function focusField(el: MinnowCombobox) {
  (part(el, 'input') as HTMLInputElement).focus();
  await el.updateComplete;
}
/** Presses each key (or types text with "type:") and returns the state after each. */
async function keys(el: MinnowCombobox, steps: string[]): Promise<string> {
  const out: string[] = [];
  for (const step of steps) {
    if (step.startsWith('type:')) await sendKeys({ type: step.slice(5) });
    else await sendKeys({ press: step });
    await el.updateComplete;
    out.push(state(el));
  }
  return out.join(' ');
}

const LIST = (attrs = '') => `<minnow-combobox label="Fruit" name="fruit" ${attrs}>
  <minnow-option>Apple</minnow-option>
  <minnow-option>Apricot</minnow-option>
  <minnow-option disabled>Avocado</minnow-option>
  <minnow-option>Banana</minnow-option>
  <minnow-option>Cherry</minnow-option>
</minnow-combobox>`;

describe('minnow-combobox keyboard', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('Tab: one stop on the input; the Open button and the list are not stops; focus never opens the list', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${LIST()}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    await expect(`${el.shadowRoot!.activeElement === part(el, 'input')} ${el.open}`).to.equal(
      'true false',
    );
    await sendKeys({ press: 'Tab' });
    await expect(document.activeElement!.id).to.equal('after');
    await sendKeys({ press: 'Shift+Tab' });
    await expect(el.shadowRoot!.activeElement === part(el, 'input')).to.equal(true);
  });

  it('Typing: filters, opens with matches, closes with none or when emptied; nothing active (list)', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    await expect(
      await keys(el, ['type:a', 'type:p', 'type:x', 'Backspace', 'Backspace', 'Backspace']),
    ).to.equal('a|open|∅ ap|open|∅ apx|closed|∅ ap|open|∅ a|open|∅ |closed|∅');
    await keys(el, ['type:a']);
    await expect(texts(parts(el, 'option'))).to.equal('Apple,Apricot,Avocado');
  });

  it('Down / Up: open and make the first / last enabled option active; then move, wrapping and skipping disabled', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    await expect(
      await keys(el, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp']),
    ).to.equal('|open|Apple |open|Apricot |open|Banana |open|Cherry |open|Apple |open|Cherry');
    await keys(el, ['Escape']);
    await expect(await keys(el, ['ArrowUp'])).to.equal('|open|Cherry');
  });

  it('Down on an empty field opens every option; with text, only the matches', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    await keys(el, ['ArrowDown']);
    await expect(parts(el, 'option').length).to.equal(5);
    await keys(el, ['Escape', 'type:b', 'Escape', 'ArrowDown']);
    await expect(`${texts(parts(el, 'option'))} ${state(el)}`).to.equal('Banana b|open|Banana');
  });

  it('Alt + Down opens with no active option; Alt + Up closes and keeps the text', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    await expect(
      await keys(el, ['type:ch', 'Escape', 'Alt+ArrowDown', 'ArrowDown', 'Alt+ArrowUp']),
    ).to.equal('ch|open|∅ ch|closed|∅ ch|open|∅ ch|open|Cherry ch|closed|∅');
  });

  it('Enter with an active option accepts it: text, closed, caret at the end; input, change, select; no submit', async () => {
    const form = await fixture<HTMLFormElement>(html`<form></form>`);
    form.innerHTML = `${LIST()}<button>Go</button>`;
    let submits = 0;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submits++;
    });
    const el = form.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await focusField(el);
    await keys(el, ['type:ap', 'ArrowDown', 'ArrowDown']);
    const events = log(el);
    await expect(await keys(el, ['Enter'])).to.equal('Apricot|closed|∅');
    const input = part(el, 'input') as HTMLInputElement;
    await expect(`${input.selectionStart} ${input.selectionEnd}`).to.equal('7 7');
    await expect(events.join(' ')).to.equal('input change select:Apricot close');
    await expect(`${submits} ${el.selectedOption?.textContent}`).to.equal('0 Apricot');
  });

  it('Enter: with the list open and nothing active, closes only; with it closed, submits (change first)', async () => {
    const form = await fixture<HTMLFormElement>(html`<form></form>`);
    form.innerHTML = `${LIST()}<button>Go</button>`;
    const order: string[] = [];
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      order.push('submit');
    });
    const el = form.querySelector('minnow-combobox')!;
    el.addEventListener('change', () => order.push('change'));
    await el.updateComplete;
    await focusField(el);
    await expect(await keys(el, ['type:ch', 'Enter'])).to.equal('ch|open|∅ ch|closed|∅');
    await expect(order.join(' ')).to.equal('');
    await keys(el, ['Enter']);
    await expect(order.join(' ')).to.equal('change submit');
  });

  it('Escape: closes an open list (consumed, text kept); clears a closed field (consumed); left to the page when empty', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    const prevented: boolean[] = [];
    // On the input itself: its own listener runs first, and an open list's Escape stops there.
    part(el, 'input').addEventListener('keydown', (e) => {
      if (e.key === 'Escape') prevented.push(e.defaultPrevented);
    });
    const events = log(el);
    await expect(await keys(el, ['type:ba', 'Escape', 'Escape', 'Escape'])).to.equal(
      'ba|open|∅ ba|closed|∅ |closed|∅ |closed|∅',
    );
    await expect(prevented.join()).to.equal('true,true,false');
    // Clearing fires input; no change, since the text is back to what it was on entering (native).
    await expect(events.slice(-2).join(' ')).to.equal('close input');
  });

  it('caret and editing keys with an active option return to the text; the list stays open', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Backspace']) {
      await keys(el, ['type:a', 'ArrowDown']);
      const after = await keys(el, [key]);
      await expect(after.split('|').slice(1).join('|'), key).to.equal(
        key === 'Backspace' ? 'closed|∅' : 'open|∅',
      );
      (part(el, 'input') as HTMLInputElement).value = '';
      el.value = '';
      el.hide();
      await el.updateComplete;
    }
    await keys(el, ['type:a', 'ArrowDown']);
    await expect(await keys(el, ['type:p'])).to.equal('ap|open|∅');
  });

  it('auto-select: the first match is highlighted as you type; Down moves past it; Enter accepts it', async () => {
    const el = await combobox(LIST('auto-select'));
    await focusField(el);
    await expect(await keys(el, ['type:a', 'ArrowDown', 'ArrowUp', 'Enter'])).to.equal(
      'a|open|Apple a|open|Apricot a|open|Apple Apple|closed|∅',
    );
    await expect(el.selectedOption?.textContent).to.equal('Apple');
  });

  it('both: completes inline after the caret (selected); Backspace doesn’t re-complete; Escape drops the completion', async () => {
    const el = await combobox(LIST('completion="both"'));
    await focusField(el);
    const input = part(el, 'input') as HTMLInputElement;
    await expect(await keys(el, ['type:b'])).to.equal('banana|open|Banana');
    await expect(`${input.selectionStart} ${input.selectionEnd}`).to.equal('1 6');
    await expect(await keys(el, ['Backspace'])).to.equal('b|open|Banana');
    await expect(await keys(el, ['type:a'])).to.equal('banana|open|Banana');
    await expect(await keys(el, ['Escape'])).to.equal('ba|closed|∅');
    await expect(await keys(el, ['type:n', 'Enter'])).to.equal(
      'banana|open|Banana Banana|closed|∅',
    );
  });

  it('both: no completion while an IME composes; it completes when composition ends', async () => {
    const el = await combobox(LIST('completion="both"'));
    await focusField(el);
    const input = part(el, 'input') as HTMLInputElement;
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    input.value = 'ch';
    input.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        composed: true,
        inputType: 'insertCompositionText',
        isComposing: true,
      }),
    );
    await el.updateComplete;
    await expect(input.value).to.equal('ch');
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await el.updateComplete;
    await expect(state(el)).to.equal('cherry|open|Cherry');
  });

  it('Readonly and disabled: Down does nothing; the list never opens', async () => {
    const el = await combobox(LIST('readonly value="Apple"'));
    await focusField(el);
    await expect(await keys(el, ['ArrowDown', 'Alt+ArrowDown'])).to.equal(
      'Apple|closed|∅ Apple|closed|∅',
    );
  });

  it('the active option is scrolled into view in a long list', async () => {
    const el =
      await combobox(`<style>minnow-combobox::part(listbox) { max-block-size: 100px; overflow: auto; }</style>
      <minnow-combobox label="N">${Array.from({ length: 30 }, (_, i) => `<minnow-option>Item ${i + 1}</minnow-option>`).join('')}</minnow-combobox>`);
    await focusField(el);
    await keys(el, ['ArrowUp']);
    const lb = part(el, 'listbox');
    const option = parts(el, 'option-active')[0].getBoundingClientRect();
    await expect(
      lb.scrollTop > 0 && option.bottom <= lb.getBoundingClientRect().bottom + 1,
    ).to.equal(true);
  });
});

describe('minnow-combobox focus, pointer, and events', () => {
  afterEach(async () => {
    await resetMouse();
  });

  async function click(el: Element) {
    const box = el.getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)],
    });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }

  it('leaving the field (list): closes, the text stays, change once', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `${LIST()}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await focusField(el);
    await keys(el, ['type:ap', 'ArrowDown']);
    const events = log(el);
    await sendKeys({ press: 'Tab' });
    await el.updateComplete;
    await expect(`${state(el)} ${events.join(' ')}`).to.equal('ap|closed|∅ close change');
  });

  it('leaving the field (auto-select): the highlighted option is accepted', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `${LIST('auto-select')}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await focusField(el);
    await keys(el, ['type:ch']);
    const events = log(el);
    await sendKeys({ press: 'Tab' });
    await el.updateComplete;
    await expect(`${state(el)} ${events.join(' ')}`).to.equal(
      'Cherry|closed|∅ input change select:Cherry close',
    );
    await expect(document.activeElement!.id).to.equal('after');
  });

  it('leaving the field (restrict): text matching an option in another case becomes the option', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `${LIST('restrict')}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await focusField(el);
    await keys(el, ['type:BANANA']);
    const events = log(el);
    await sendKeys({ press: 'Tab' });
    await el.updateComplete;
    await expect(`${el.value} ${el.validity.valid} ${events.join(' ')}`).to.equal(
      'Banana true close input change select:Banana',
    );
  });

  it('a click on an option accepts it and keeps focus in the field; a disabled option does nothing', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    await keys(el, ['type:a']);
    const events = log(el);
    await click(parts(el, 'option').find((o) => o.textContent.trim() === 'Avocado')!);
    await expect(`${state(el)} ${events.length}`).to.equal('a|open|∅ 0');
    await click(parts(el, 'option').find((o) => o.textContent.trim() === 'Apricot')!);
    await el.updateComplete;
    await expect(`${state(el)} ${el.shadowRoot!.activeElement === part(el, 'input')}`).to.equal(
      'Apricot|closed|∅ true',
    );
    await expect(events.join(' ')).to.equal('input change select:Apricot close');
  });

  it('the Open button toggles the list, focuses the field, and shows every option after an accepted one', async () => {
    const el = await combobox(LIST('value="Cherry"'));
    await click(part(el, 'button'));
    await el.updateComplete;
    await expect(
      `${el.open} ${el.shadowRoot!.activeElement === part(el, 'input')} ${parts(el, 'option').length}`,
    ).to.equal('true true 5');
    await click(part(el, 'button'));
    await el.updateComplete;
    await expect(`${el.open} ${part(el, 'button').getAttribute('aria-expanded')}`).to.equal(
      'false false',
    );
  });

  it('open contract: typing fires before-open and open; cancelling keeps it closed; Escape’s close is cancelable', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    let cancelOpen = true;
    el.addEventListener('minnow-before-open', (e) => {
      if (cancelOpen) e.preventDefault();
    });
    await expect(await keys(el, ['type:a'])).to.equal('a|closed|∅');
    cancelOpen = false;
    await keys(el, ['type:p']);
    await expect(el.open).to.equal(true);
    el.addEventListener('minnow-before-close', (e) => e.preventDefault(), { once: true });
    await expect(await keys(el, ['Escape'])).to.equal('ap|open|∅');
  });

  it('results status: after typing settles, "2 suggestions"; "No suggestions" with none; empty with completion="none"', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    await keys(el, ['type:ap']);
    await expect(part(el, 'status').textContent).to.equal('');
    (el as unknown as Record<symbol, () => void>)[statusTick]();
    await el.updateComplete;
    await expect(part(el, 'status').textContent).to.equal('2 suggestions');
    await keys(el, ['type:z']);
    await expect(part(el, 'status').textContent).to.equal('');
    (el as unknown as Record<symbol, () => void>)[statusTick]();
    await el.updateComplete;
    await expect(part(el, 'status').textContent).to.equal('No suggestions');
    el.resultsFormatter = (n) => `${n} résultats`;
    await keys(el, ['Backspace']);
    (el as unknown as Record<symbol, () => void>)[statusTick]();
    await el.updateComplete;
    await expect(part(el, 'status').textContent).to.equal('2 résultats');
  });

  it('results status: spoken after the 1 s pause, not before', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    await keys(el, ['type:b']);
    await new Promise((r) => setTimeout(r, 500));
    await expect(part(el, 'status').textContent).to.equal('');
    await new Promise((r) => setTimeout(r, 700));
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(part(el, 'status').textContent).to.equal('1 suggestion');
  });

  it('no events for code: value, show(), hide()', async () => {
    const el = await combobox(LIST());
    const events = log(el);
    el.value = 'Banana';
    el.show();
    await el.updateComplete;
    el.hide();
    await el.updateComplete;
    await expect(events.length).to.equal(0);
  });

  it('in a horizontal toolbar: Down stays in the combobox; Right at the end of the text moves on', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-toolbar label="Tools">${LIST('value="Apple"')}<minnow-button id="b2">Two</minnow-button></minnow-toolbar>`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await wrapper.querySelector('minnow-toolbar')!.updateComplete;
    await focusField(el);
    (part(el, 'input') as HTMLInputElement).setSelectionRange(5, 5);
    await keys(el, ['ArrowDown']);
    await expect(el.open).to.equal(true);
    await keys(el, ['Escape']);
    await sendKeys({ press: 'ArrowRight' });
    await expect((document.activeElement as HTMLElement).id).to.equal('b2');
  });
});

describe('minnow-combobox styling', () => {
  afterEach(async () => {
    await emulateMedia({
      forcedColors: 'none',
      colorScheme: 'light',
      reducedMotion: 'no-preference',
    }).catch(() => undefined);
  });

  function resolveColor(value: string): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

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

  it('the field: Input’s tokens as fallbacks, the combobox’s own win', async () => {
    // The edge color eases; without motion it reads the new value at once (CLAUDE.md 5, testing).
    await emulateMedia({ reducedMotion: 'reduce' });
    const el = await combobox(LIST());
    el.style.setProperty('--minnow-input-border-color', 'rgb(1, 2, 3)');
    await expect(getComputedStyle(part(el, 'field')).borderTopColor).to.equal('rgb(1, 2, 3)');
    el.style.setProperty('--minnow-combobox-border-color', 'rgb(4, 5, 6)');
    await expect(getComputedStyle(part(el, 'field')).borderTopColor).to.equal('rgb(4, 5, 6)');
  });

  it('the Open button: at least 24 × 24, its chevron in the text color, at the inline end', async () => {
    const el = await combobox(LIST());
    const b = part(el, 'button').getBoundingClientRect();
    const input = part(el, 'input').getBoundingClientRect();
    await expect(`${b.width >= 24 && b.height >= 24} ${b.left >= input.right - 1}`).to.equal(
      'true true',
    );
    await expect(getComputedStyle(part(el, 'button')).color).to.equal(
      resolveColor('var(--minnow-color-text)'),
    );
  });

  it('open: the field edge in the hover color; the list raised, as wide as the field, capped at the popup height', async () => {
    const el = await combobox(
      `<minnow-combobox label="N">${Array.from({ length: 40 }, (_, i) => `<minnow-option>Item ${i + 1}</minnow-option>`).join('')}</minnow-combobox>`,
    );
    el.show();
    await el.updateComplete;
    const lb = part(el, 'listbox');
    await expect(getComputedStyle(part(el, 'field')).borderTopColor).to.equal(
      resolveColor('var(--minnow-color-action-bg)'),
    );
    await expect(getComputedStyle(lb).boxShadow !== 'none').to.equal(true);
    const field = part(el, 'field').getBoundingClientRect();
    const box = lb.getBoundingClientRect();
    await expect(Math.abs(box.width - field.width) <= 1).to.equal(true);
    await expect(box.top >= field.bottom).to.equal(true);
    await expect(box.height <= 320 + 1 && lb.scrollHeight > lb.clientHeight).to.equal(true);
  });

  it('options: at least 24px tall; the active one tinted with a bar at inline-start, 4.5:1, in light and dark', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      await emulateMedia({ colorScheme: scheme });
      const el = await combobox(LIST());
      el.show();
      await activate(el, 1);
      for (const o of parts(el, 'option')) {
        await expect(o.getBoundingClientRect().height >= 24, scheme).to.equal(true);
      }
      const active = parts(el, 'option-active')[0];
      const cs = getComputedStyle(active);
      await expect(cs.backgroundColor, scheme).to.equal(
        resolveColor('var(--minnow-color-selected-bg)'),
      );
      await expect(contrast(cs.color, cs.backgroundColor) >= 4.5, scheme).to.equal(true);
      const bar = getComputedStyle(active, '::before');
      await expect(`${bar.position} ${bar.insetInlineStart}`, scheme).to.equal('absolute 0px');
      el.hide();
      await el.updateComplete;
    }
  });

  it('disabled options use the disabled color; group headings are small and subtle', async () => {
    const el = await combobox(
      STATES.replace('<minnow-option value="AK">', '<minnow-option value="AK" disabled>'),
    );
    el.show();
    await el.updateComplete;
    await expect(getComputedStyle(parts(el, 'option-disabled')[0]).color).to.equal(
      resolveColor('var(--minnow-color-disabled-fg)'),
    );
    const heading = getComputedStyle(part(el, 'group-label'));
    await expect(heading.color).to.equal(resolveColor('var(--minnow-color-text-subtle)'));
  });

  it('the results status is visually hidden but present', async () => {
    const el = await combobox(LIST());
    const r = part(el, 'status').getBoundingClientRect();
    await expect(
      `${r.width <= 1 && r.height <= 1} ${part(el, 'status').getAttribute('role')}`,
    ).to.equal('true status');
  });

  it('focus: the field draws the ring while the input has focus', async () => {
    const el = await combobox(LIST());
    await focusField(el);
    await expect(getComputedStyle(part(el, 'field')).outlineStyle).to.equal('solid');
  });

  it('right-to-left: the Open button on the left, the active bar on the right', async () => {
    const el = await combobox(LIST());
    el.dir = 'rtl';
    el.show();
    await activate(el, 0);
    const b = part(el, 'button').getBoundingClientRect();
    const input = part(el, 'input').getBoundingClientRect();
    await expect(b.right <= input.left + 1).to.equal(true);
    const active = parts(el, 'option-active')[0];
    const bar = getComputedStyle(active, '::before');
    await expect(bar.insetInlineStart).to.equal('0px');
    await expect(Math.round(Number.parseFloat(bar.right))).to.equal(0);
  });

  it('reduced motion: the field edge doesn’t ease; options never animate', async () => {
    await emulateMedia({ reducedMotion: 'reduce' });
    const el = await combobox(LIST());
    el.show();
    await el.updateComplete;
    await expect(getComputedStyle(part(el, 'field')).transitionDuration).to.equal('0s');
    await expect(getComputedStyle(parts(el, 'option')[0]).transitionDuration).to.equal('0s');
  });

  it('forced colors: the active option Highlight, the list edge CanvasText, no shadow', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    if (!matchMedia('(forced-colors: active)').matches) this.skip();
    const el = await combobox(LIST());
    el.show();
    await activate(el, 0);
    const active = getComputedStyle(parts(el, 'option-active')[0]);
    const lb = getComputedStyle(part(el, 'listbox'));
    await expect(
      [active.backgroundColor, active.color, lb.borderTopColor, lb.boxShadow].join('|'),
    ).to.equal(
      [
        resolveColor('Highlight'),
        resolveColor('HighlightText'),
        resolveColor('CanvasText'),
        'none',
      ].join('|'),
    );
  });
});

describe('minnow-combobox properties, variants, and edges (Stage 7)', () => {
  it('defaults, and which properties reflect', async () => {
    const el = await combobox(LIST());
    el.completion = 'both';
    el.autoSelect = true;
    el.restrict = true;
    el.restrictMessage = 'R';
    el.buttonLabel = 'B';
    el.readOnly = true;
    el.required = true;
    el.placeholder = 'e.g. Apple';
    el.disabled = true;
    await el.updateComplete;
    await expect(
      [
        'completion',
        'auto-select',
        'restrict',
        'restrict-message',
        'button-label',
        'readonly',
        'required',
        'placeholder',
        'disabled',
        'name',
      ]
        .map((a) => `${a}=${el.getAttribute(a)}`)
        .join(' '),
    ).to.equal(
      'completion=both auto-select= restrict= restrict-message=null button-label=null readonly= required= placeholder=e.g. Apple disabled= name=fruit',
    );
    el.value = 'x';
    await el.updateComplete;
    await expect(el.getAttribute('value')).to.equal(null);
  });

  it('attributes set the properties: completion, auto-select, restrict-message, button-label, value', async () => {
    const el = await combobox(
      LIST(
        'completion="none" auto-select restrict-message="Nope" button-label="Fruits" value="Kiwi"',
      ),
    );
    await expect(
      [
        el.completion,
        el.autoSelect,
        el.restrictMessage ?? '-',
        el.buttonLabel,
        el.value,
        el.defaultValue,
      ].join('|'),
    ).to.equal('none|true|Nope|Fruits|Kiwi|Kiwi');
  });

  it('form-associated API: form, labels, willValidate, checkValidity firing invalid, setCustomValidity, error', async () => {
    const form = await fixture<HTMLFormElement>(html`<form></form>`);
    form.innerHTML = `<label for="c">Outside</label>${LIST('id="c" required')}`;
    const el = form.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await expect(
      `${el.form === form} ${Array.from(el.labels)
        .map((l) => l.textContent)
        .join()} ${el.willValidate}`,
    ).to.equal('true Outside true');
    let invalid = 0;
    el.addEventListener('invalid', () => invalid++);
    await expect(`${el.checkValidity()} ${invalid}`).to.equal('false 1');
    el.value = 'Apple';
    el.setCustomValidity('Not today');
    await el.updateComplete;
    await expect(`${el.validity.customError} ${el.validationMessage}`).to.equal('true Not today');
    el.setCustomValidity('');
    el.error = 'Out of stock';
    await el.updateComplete;
    await expect(
      `${el.validity.customError} ${part(el, 'error').hidden} ${part(el, 'error').textContent.trim()}`,
    ).to.equal('true false Out of stock');
    el.disabled = true;
    await el.updateComplete;
    await expect(el.willValidate).to.equal(false);
  });

  it('a <label for> focuses the input; select() selects the text', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<label for="c">Outside</label>${LIST('id="c" value="Cherry"')}`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    wrapper.querySelector('label')!.click();
    const input = part(el, 'input') as HTMLInputElement;
    await expect(el.shadowRoot!.activeElement === input).to.equal(true);
    el.select();
    await expect(`${input.selectionStart} ${input.selectionEnd}`).to.equal('0 6');
  });

  it('events: input and change are plain Events (input composed, change not); minnow-select a composed CustomEvent', async () => {
    const el = await combobox(LIST());
    const seen: string[] = [];
    for (const type of ['input', 'change', 'minnow-select']) {
      el.addEventListener(type, (e) => {
        if (e.target === el)
          seen.push(
            `${e.type}:${e instanceof CustomEvent}:${e.bubbles}:${e.composed}:${e.cancelable}`,
          );
      });
    }
    await focusField(el);
    await keys(el, ['ArrowDown', 'Enter']);
    await expect(seen.join(' ')).to.equal(
      'input:false:true:true:false change:false:true:false:false minnow-select:true:true:true:false',
    );
  });

  it('accepting the option already in the field fires only minnow-select', async () => {
    const el = await combobox(LIST('value="Apple"'));
    await focusField(el);
    const events = log(el);
    await keys(el, ['ArrowDown', 'Enter']);
    await expect(events.join(' ')).to.equal('open select:Apple close');
  });

  it('both: a disabled option is never completed; the next enabled match is', async () => {
    const el = await combobox(LIST('completion="both"'));
    await focusField(el);
    await expect(await keys(el, ['type:av'])).to.equal('av|open|∅');
    el.value = '';
    (part(el, 'input') as HTMLInputElement).value = '';
    el.hide();
    await el.updateComplete;
    await expect(await keys(el, ['type:a'])).to.equal('apple|open|Apple');
  });

  it('both: Delete removes the completion and doesn’t complete again', async () => {
    const el = await combobox(LIST('completion="both"'));
    await focusField(el);
    await keys(el, ['type:ch']);
    await expect(await keys(el, ['Delete'])).to.equal('ch|open|Cherry');
  });

  it('Down and Up cross group boundaries; type to filter inside a group', async () => {
    const el = await combobox(STATES);
    await focusField(el);
    await expect(await keys(el, ['ArrowDown', 'ArrowDown', 'ArrowDown'])).to.equal(
      '|open|Alabama |open|Alaska |open|Arizona',
    );
    await keys(el, ['Escape', 'type:c']);
    await expect(`${texts(parts(el, 'group-label'))} ${texts(parts(el, 'option'))}`).to.equal(
      'West California',
    );
  });

  it('filter = null: the page supplies the options as the user types (server results)', async () => {
    const el = await combobox('<minnow-combobox label="City"></minnow-combobox>');
    el.filter = null;
    const all = ['Paris', 'Parma', 'Perth'];
    el.addEventListener('input', () => {
      el.replaceChildren(
        ...all
          .filter((c) => c.toLowerCase().startsWith(el.value.toLowerCase()))
          .map((c) => Object.assign(document.createElement('minnow-option'), { textContent: c })),
      );
    });
    await focusField(el);
    await keys(el, ['type:pa']);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(`${el.open} ${texts(parts(el, 'option'))}`).to.equal('true Paris,Parma');
  });

  it('options that arrive after typing (an async reply) open the list; an empty reply closes it', async () => {
    const el = await combobox('<minnow-combobox label="City"></minnow-combobox>');
    el.filter = null;
    await focusField(el);
    await keys(el, ['type:pa']);
    await expect(el.open).to.equal(false);
    el.replaceChildren(
      ...['Paris', 'Parma'].map((c) =>
        Object.assign(document.createElement('minnow-option'), { textContent: c }),
      ),
    );
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(`${el.open} ${texts(parts(el, 'option'))}`).to.equal('true Paris,Parma');
    el.replaceChildren();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(el.open).to.equal(false);
  });

  it('restrict: leaving with text that matches no option keeps it, invalid, with the message shown', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `${LIST('restrict')}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await focusField(el);
    await keys(el, ['type:kiwi']);
    await sendKeys({ press: 'Tab' });
    await el.updateComplete;
    await expect(
      `${el.value} ${el.validity.badInput} ${part(el, 'error').textContent.trim()}`,
    ).to.equal('kiwi true Choose an option from the list.');
  });

  it('the status isn’t spoken after focus has left', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `${LIST()}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    await focusField(el);
    await keys(el, ['type:b']);
    wrapper.querySelector<HTMLInputElement>('#after')!.focus();
    await new Promise((r) => setTimeout(r, 1200));
    await el.updateComplete;
    await expect(part(el, 'status').textContent).to.equal('');
  });

  it('in a modal dialog: Escape closes the list, then clears, then closes the dialog', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<dialog>${LIST()}</dialog>`;
    const dialog = wrapper.querySelector('dialog')!;
    const el = wrapper.querySelector('minnow-combobox')!;
    await el.updateComplete;
    dialog.showModal();
    await focusField(el);
    await keys(el, ['type:ch']);
    await keys(el, ['Escape']);
    await expect(`${dialog.open} ${state(el)}`).to.equal('true ch|closed|∅');
    await keys(el, ['Escape']);
    await expect(`${dialog.open} ${el.value}`).to.equal('true ');
    await sendKeys({ press: 'Escape' });
    await expect(dialog.open).to.equal(false);
  });

  it('start slot and placeholder render; a disabled combobox ignores keys and the Open button', async () => {
    const el = await combobox(
      LIST('placeholder="Search fruit"').replace(
        '<minnow-option>Apple',
        '<span slot="start">🔍</span><minnow-option>Apple',
      ),
    );
    await expect(
      `${part(el, 'start').hidden} ${(part(el, 'input') as HTMLInputElement).placeholder}`,
    ).to.equal('false Search fruit');
    el.disabled = true;
    await el.updateComplete;
    part(el, 'button').click();
    await el.updateComplete;
    await expect(
      `${el.open} ${(part(el, 'input') as HTMLInputElement).disabled} ${(part(el, 'button') as HTMLButtonElement).disabled}`,
    ).to.equal('false true true');
  });
});
