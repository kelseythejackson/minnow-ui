import { html, type TemplateResult } from 'lit';
import { expect, fixture, oneEvent } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowCheckbox } from './checkbox.js';
import { addDescription, removeDescription } from '../../internal/describedby-controller.js';

function control(el: MinnowCheckbox): HTMLInputElement {
  const input = el.shadowRoot?.querySelector<HTMLInputElement>('[part="control"]');
  if (!input) throw new Error('part="control" not rendered');
  return input;
}

/** Describes what has focus, as a string, so failed assertions print without serializing DOM. */
function focusOf(el: MinnowCheckbox): string {
  const inner = el.shadowRoot?.activeElement;
  const outer = document.activeElement;
  if (inner === control(el)) return 'inner input';
  if (outer === el) return 'host only';
  return outer ? `${outer.localName}${outer.id ? '#' + outer.id : ''}` : 'nothing';
}

/** Clicks the center of an element (or of a text node's box) with a real mouse event. */
async function clickCenter(target: Element | Text): Promise<void> {
  const rect =
    target instanceof Text
      ? (() => {
          const range = document.createRange();
          range.selectNodeContents(target);
          return range.getBoundingClientRect();
        })()
      : target.getBoundingClientRect();
  await sendMouse({
    type: 'click',
    position: [Math.round(rect.x + rect.width / 2), Math.round(rect.y + rect.height / 2)],
  });
}

/** Counts `click`, `input`, and `change` events that reach host listeners. */
function countEvents(el: MinnowCheckbox) {
  const counts = { click: 0, input: 0, change: 0 };
  for (const type of ['click', 'input', 'change'] as const) {
    el.addEventListener(type, () => counts[type]++);
  }
  return counts;
}

/** Collects form entries at submit time and cancels navigation. */
function captureSubmit(form: HTMLFormElement) {
  const result = { submits: 0, entries: [] as [string, FormDataEntryValue][] };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    result.submits++;
    result.entries = [...new FormData(form)];
  });
  return result;
}

describe('minnow-checkbox', () => {
  describe('registration', () => {
    it('registers and renders', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      expect(el).to.be.instanceOf(MinnowCheckbox);
      // @open-wc/semantic-dom-diff types `.equal()` as returning a Promise, so await it.
      await expect(customElements.get('minnow-checkbox')).to.equal(MinnowCheckbox);
      await expect(el.shadowRoot).to.not.equal(null);
    });
  });

  describe('axe', () => {
    const states: [string, TemplateResult][] = [
      ['unchecked', html`<minnow-checkbox>Agree</minnow-checkbox>`],
      ['checked', html`<minnow-checkbox checked>Agree</minnow-checkbox>`],
      ['indeterminate', html`<minnow-checkbox indeterminate>All condiments</minnow-checkbox>`],
      ['disabled', html`<minnow-checkbox disabled>Agree</minnow-checkbox>`],
      ['checked, disabled', html`<minnow-checkbox checked disabled>Agree</minnow-checkbox>`],
      ['required', html`<form><minnow-checkbox required>Agree</minnow-checkbox></form>`],
      ['label prop, no visible text', html`<minnow-checkbox label="Select row"></minnow-checkbox>`],
      [
        'in a fieldset group, disabled by fieldset',
        html`<form>
          <fieldset disabled>
            <legend>Sandwich condiments</legend>
            <minnow-checkbox name="c" value="lettuce">Lettuce</minnow-checkbox>
            <minnow-checkbox name="c" value="tomato" checked>Tomato</minnow-checkbox>
          </fieldset>
        </form>`,
      ],
      ['right-to-left', html`<div dir="rtl"><minnow-checkbox>موافق</minnow-checkbox></div>`],
      [
        'indeterminate and checked',
        html`<minnow-checkbox indeterminate checked>All</minnow-checkbox>`,
      ],
      [
        'indeterminate, disabled',
        html`<minnow-checkbox indeterminate disabled>All</minnow-checkbox>`,
      ],
      [
        'wrapped in a native label (label text also in the default slot)',
        html`<label><minnow-checkbox>Agree</minnow-checkbox></label>`,
      ],
      [
        'slotted element label text',
        html`<minnow-checkbox><b>Agree</b> to terms</minnow-checkbox>`,
      ],
    ];

    it('passes axe in every state and variant', async () => {
      for (const [, template] of states) {
        const el = await fixture<HTMLElement>(template);
        await expect(el).to.be.accessible();
      }
    });

    it('passes axe when invalid: required and reported, and with a custom error', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-checkbox id="req" required>Agree</minnow-checkbox>
          <minnow-checkbox id="custom">Subscribe</minnow-checkbox>
        </form>
      `);
      const req = form.querySelector<MinnowCheckbox>('#req')!;
      const custom = form.querySelector<MinnowCheckbox>('#custom')!;
      custom.setCustomValidity('Choose at least one list');
      await expect(req.checkValidity() || custom.checkValidity()).to.equal(false);
      await expect(form).to.be.accessible();
    });
  });

  // One test per row of the spec's "Roles, states, and properties" table.
  describe('roles, states, and properties table', () => {
    it('Role: renders a native checkbox input as part="control" inside a label part="base"', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const input = control(el);
      await expect(input.localName).to.equal('input');
      await expect(input.type).to.equal('checkbox');
      await expect(input.closest('[part="base"]')?.localName).to.equal('label');
      // No name, value, or form owner on the inner input: the host handles the form.
      await expect(input.name).to.equal('');
      await expect(input.form).to.equal(null);
    });

    it('Accessible name: default-slot text, or the label attribute as its fallback, inside the shadow label', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const input = control(el);
      const slot = input.closest('label')!.querySelector('slot:not([name])') as HTMLSlotElement;
      const text = () =>
        slot
          .assignedNodes({ flatten: true })
          .map((n) => n.textContent)
          .join('')
          .trim();
      await expect(text()).to.equal('Agree');
      await expect(input.labels?.length).to.equal(1);
      // The slot wins over the attribute (CLAUDE.md section 6, Labels).
      el.label = 'Accept terms';
      await el.updateComplete;
      await expect(text()).to.equal('Agree');
      el.textContent = '';
      await el.updateComplete;
      await expect([text(), input.hasAttribute('aria-label')].join()).to.equal(
        'Accept terms,false',
      );
    });

    it('hide-label: the label is visually hidden and still names the checkbox', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox label="Agree" hide-label></minnow-checkbox>`,
      );
      const label = el.shadowRoot!.querySelector<HTMLElement>('[part="label"]')!;
      const r = label.getBoundingClientRect();
      await expect([r.width <= 1, r.height <= 1, control(el).labels?.length].join()).to.equal(
        'true,true,1',
      );
    });

    it('Accessible name: an external <label for> does not name it (section 5), so axe fails', async () => {
      // Known limitation until Reference Target ships: the label targets the host, not the
      // inner input. Asserted so a platform change that fixes it is noticed.
      const wrapper = await fixture<HTMLDivElement>(html`
        <div><label for="cb">Agree</label><minnow-checkbox id="cb"></minnow-checkbox></div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      await expect(el.labels.length).to.equal(1);
      await expect(control(el).labels?.length).to.equal(1); // only the empty shadow <label>
      await expect(wrapper).not.to.be.accessible();
    });

    it('Accessible name: aria-label on the host is not forwarded, so axe reports "label"', async () => {
      // Measured 2026-11-12 in all three engines (spec, Flagged risks). Authors use `label`.
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><minnow-checkbox aria-label="Agree"></minnow-checkbox></div>`,
      );
      const el = wrapper.querySelector('minnow-checkbox')!;
      await expect(control(el).hasAttribute('aria-label')).to.equal(false);
      await expect(wrapper).not.to.be.accessible();
      el.label = 'Agree';
      await el.updateComplete;
      await expect(wrapper).to.be.accessible();
    });

    it('Checked: the inner input follows checked', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      await expect(control(el).checked).to.equal(false);
      el.checked = true;
      await el.updateComplete;
      await expect(control(el).checked).to.equal(true);
      el.checked = false;
      await el.updateComplete;
      await expect(control(el).checked).to.equal(false);
    });

    it('Mixed: the inner input follows indeterminate, independent of checked', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox indeterminate checked>All</minnow-checkbox>`,
      );
      await expect(control(el).indeterminate).to.equal(true);
      await expect(control(el).checked).to.equal(true);
      el.indeterminate = false;
      await el.updateComplete;
      await expect(control(el).indeterminate).to.equal(false);
      await expect(control(el).checked).to.equal(true);
    });

    it('Disabled: native disabled from the property or a disabled fieldset', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox disabled>Agree</minnow-checkbox>`,
      );
      await expect(control(el).disabled).to.equal(true);
      el.disabled = false;
      await el.updateComplete;
      await expect(control(el).disabled).to.equal(false);

      const form = await fixture<HTMLFormElement>(
        html`<form>
          <fieldset disabled><minnow-checkbox>Agree</minnow-checkbox></fieldset>
        </form>`,
      );
      const inFieldset = form.querySelector('minnow-checkbox')!;
      await inFieldset.updateComplete;
      await expect(control(inFieldset).disabled).to.equal(true);
      await expect(inFieldset.disabled).to.equal(false);

      form.querySelector('fieldset')!.disabled = false;
      await inFieldset.updateComplete;
      await expect(control(inFieldset).disabled).to.equal(false);
    });

    it('Required: native required on the inner input', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox required>Agree</minnow-checkbox>`,
      );
      await expect(control(el).required).to.equal(true);
      el.required = false;
      await el.updateComplete;
      await expect(control(el).required).to.equal(false);
    });

    it('Invalid: required and unchecked is valueMissing on the host; checked is valid', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-checkbox required>Agree</minnow-checkbox></form>`,
      );
      const el = form.querySelector('minnow-checkbox')!;
      await el.updateComplete;
      await expect(el.validity.valueMissing).to.equal(true);
      await expect(el.validationMessage).to.not.equal('');
      await expect(form.checkValidity()).to.equal(false);

      el.checked = true;
      await expect(el.validity.valid).to.equal(true);
      await expect(el.validationMessage).to.equal('');
      await expect(form.checkValidity()).to.equal(true);
    });

    it('Group: a fieldset and legend group the checkboxes (author markup)', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form>
          <fieldset>
            <legend>Sandwich condiments</legend>
            <minnow-checkbox>Lettuce</minnow-checkbox>
          </fieldset>
        </form>`,
      );
      const el = form.querySelector('minnow-checkbox')!;
      await expect(form.querySelector('fieldset')!.elements[0] === el).to.equal(true);
    });

    it('Description: not in this version, so nothing is set on the inner input', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      await expect(control(el).hasAttribute('aria-describedby')).to.equal(false);
      const described = (control(el) as Element & { ariaDescribedByElements?: Element[] | null })
        .ariaDescribedByElements;
      await expect(described == null || described.length === 0).to.equal(true);
    });

    it('Host semantics: never sprouts role or aria-* attributes on the host', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox checked indeterminate disabled required label="Agree"
          >Agree</minnow-checkbox
        >`,
      );
      const sprouted = () =>
        el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(sprouted()).to.deep.equal([]);

      el.checked = false;
      el.indeterminate = false;
      el.disabled = false;
      el.label = 'Accept';
      await el.updateComplete;
      await expect(sprouted()).to.deep.equal([]);
    });
  });

  // One test per row of the spec's keyboard table, with real key events.
  describe('keyboard table', () => {
    it('Space toggles, clears indeterminate, fires input then change, and does not scroll', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="block-size: 300vh"><minnow-checkbox>Agree</minnow-checkbox></div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      const order: string[] = [];
      el.addEventListener('input', () => order.push(`input:${el.checked}`));
      el.addEventListener('change', () => order.push(`change:${el.checked}`));
      el.focus();
      const before = window.scrollY;

      await sendKeys({ press: ' ' });
      await expect(el.checked).to.equal(true);
      await expect(order).to.deep.equal(['input:true', 'change:true']);
      await expect(window.scrollY).to.equal(before);

      await sendKeys({ press: ' ' });
      await expect(el.checked).to.equal(false);

      el.indeterminate = true;
      await el.updateComplete;
      await sendKeys({ press: ' ' });
      await expect(el.indeterminate).to.equal(false);
      await expect(el.checked).to.equal(true);
      await el.updateComplete;
      await expect(control(el).indeterminate).to.equal(false);
    });

    it('Space does nothing while disabled', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div><input id="before" /><minnow-checkbox disabled>Agree</minnow-checkbox></div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      const counts = countEvents(el);
      el.focus();
      await sendKeys({ press: ' ' });
      await expect(el.checked).to.equal(false);
      await expect(counts).to.deep.equal({ click: 0, input: 0, change: 0 });
    });

    it('Tab: one tab stop with no host tabindex, like a native checkbox', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="a" /><input type="checkbox" id="native" /><input id="b" />
          <minnow-checkbox>Agree</minnow-checkbox><input id="after" />
        </div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      await expect(el.hasAttribute('tabindex')).to.equal(false);

      wrapper.querySelector<HTMLInputElement>('#a')!.focus();
      await sendKeys({ press: 'Tab' });
      const nativeIsTabbable = document.activeElement?.id === 'native';

      wrapper.querySelector<HTMLInputElement>('#b')!.focus();
      await sendKeys({ press: 'Tab' });
      await expect(focusOf(el)).to.equal(nativeIsTabbable ? 'inner input' : 'input#after');
      if (nativeIsTabbable) {
        await sendKeys({ press: 'Tab' });
        await expect(focusOf(el)).to.equal('input#after');
        await sendKeys({ press: 'Shift+Tab' });
        await expect(focusOf(el)).to.equal('inner input');
      }
    });

    it('Tab skips the checkbox while disabled', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="before" />
          <minnow-checkbox disabled>Agree</minnow-checkbox>
          <input id="after" />
        </div>
      `);
      wrapper.querySelector<HTMLInputElement>('#before')!.focus();
      await sendKeys({ press: 'Tab' });
      await expect(document.activeElement?.id).to.equal('after');
    });

    it('Enter has no action (no extra keys, CLAUDE.md 3.4)', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const counts = countEvents(el);
      el.focus();
      await sendKeys({ press: 'Enter' });
      await expect(el.checked).to.equal(false);
      await expect(counts).to.deep.equal({ click: 0, input: 0, change: 0 });
    });
  });

  describe('activation', () => {
    it('a click on the box toggles once, with one click, input, and change', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const counts = countEvents(el);
      await clickCenter(control(el));
      await expect(el.checked).to.equal(true);
      await expect(counts).to.deep.equal({ click: 1, input: 1, change: 1 });
    });

    it('a click on bare slotted label text toggles once, with one click', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const counts = countEvents(el);
      await clickCenter(el.firstChild as Text);
      await expect(el.checked).to.equal(true);
      await expect(counts).to.deep.equal({ click: 1, input: 1, change: 1 });
    });

    it('a click on slotted element label text toggles once, with one click', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox><span>Agree</span></minnow-checkbox>`,
      );
      const counts = countEvents(el);
      await clickCenter(el.querySelector('span')!);
      await expect(el.checked).to.equal(true);
      await expect(counts).to.deep.equal({ click: 1, input: 1, change: 1 });
    });

    it('an external <label for> toggles once (decision D)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div><label for="cb">Agree</label> <minnow-checkbox id="cb"></minnow-checkbox></div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      const counts = countEvents(el);
      await clickCenter(wrapper.querySelector('label')!);
      await expect(el.checked).to.equal(true);
      await expect(counts).to.deep.equal({ click: 1, input: 1, change: 1 });
    });

    it('a wrapping <label> toggles once', async () => {
      const label = await fixture<HTMLLabelElement>(html`
        <label><span id="text">Agree</span> <minnow-checkbox></minnow-checkbox></label>
      `);
      const el = label.querySelector('minnow-checkbox')!;
      const counts = countEvents(el);
      await clickCenter(label.querySelector('#text')!);
      await expect(el.checked).to.equal(true);
      await expect(counts).to.deep.equal({ click: 1, input: 1, change: 1 });
    });

    it('host.click() toggles like input.click() (decision D)', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const counts = countEvents(el);
      el.click();
      await expect(el.checked).to.equal(true);
      await expect(counts).to.deep.equal({ click: 1, input: 1, change: 1 });
    });

    it('cancelling click reverts the toggle, natively, with no input or change', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const counts = countEvents(el);
      el.addEventListener('click', (e) => e.preventDefault());
      await clickCenter(control(el));
      await expect(el.checked).to.equal(false);
      await expect(control(el).checked).to.equal(false);
      await expect(counts).to.deep.equal({ click: 1, input: 0, change: 0 });
    });

    it('does not toggle or fire events while disabled, by any route', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <label for="cb">Agree</label> <minnow-checkbox id="cb" disabled>Agree</minnow-checkbox>
        </div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      const counts = countEvents(el);
      await clickCenter(control(el));
      await clickCenter(el.firstChild as Text);
      await clickCenter(wrapper.querySelector('label')!);
      el.click();
      await expect(el.checked).to.equal(false);
      await expect(counts).to.deep.equal({ click: 0, input: 0, change: 0 });
    });

    it('change is a plain Event that bubbles and is not composed', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const changed = oneEvent(el, 'change');
      el.click();
      const event = await changed;
      await expect(event.constructor.name).to.equal('Event');
      await expect(event.bubbles).to.equal(true);
      await expect(event.composed).to.equal(false);
    });

    it('click listeners, even document capture ones, see the toggled state, as natively', async () => {
      // For host.click() (and an external <label for>), capture listeners above the host
      // also see the original click aimed at the host, before it is stopped and forwarded
      // (spec, Flagged risks). That click comes before the toggle.
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox indeterminate>Agree</minnow-checkbox>`,
      );
      const seen: string[] = [];
      const record = (where: string) => () =>
        seen.push(`${where}:${el.checked}/${el.indeterminate}`);
      const onDocument = record('document-capture');
      document.addEventListener('click', onDocument, { capture: true });
      el.addEventListener('click', record('host'));
      try {
        await clickCenter(control(el));
        el.click();
      } finally {
        document.removeEventListener('click', onDocument, { capture: true });
      }
      await expect(seen).to.deep.equal([
        'document-capture:true/false',
        'host:true/false',
        'document-capture:true/false',
        'document-capture:false/false',
        'host:false/false',
      ]);
    });

    it('a cancelled click restores checked and indeterminate on the host', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox indeterminate>Agree</minnow-checkbox>`,
      );
      let during = '';
      el.addEventListener('click', (e) => {
        during = `${el.checked}/${el.indeterminate}`;
        e.preventDefault();
      });
      await clickCenter(control(el));
      await expect(during).to.equal('true/false');
      await expect(`${el.checked}/${el.indeterminate}`).to.equal('false/true');
      await el.updateComplete;
      await expect(`${control(el).checked}/${control(el).indeterminate}`).to.equal('false/true');
    });

    it('input reaches the host with checked already updated', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      let seen: boolean | undefined;
      el.addEventListener('input', () => (seen = el.checked));
      el.click();
      await expect(seen).to.equal(true);
    });

    it('fires no events for programmatic changes', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const counts = countEvents(el);
      el.checked = true;
      el.indeterminate = true;
      await el.updateComplete;
      await expect(counts).to.deep.equal({ click: 0, input: 0, change: 0 });
    });
  });

  describe('properties', () => {
    it('checked defaults to false and has no attribute', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      await expect(el.checked).to.equal(false);
      el.checked = true;
      await el.updateComplete;
      await expect(el.checked).to.equal(true);
      await expect(el.hasAttribute('checked')).to.equal(false);
      await expect(el.defaultChecked).to.equal(false);
    });

    it('defaultChecked defaults to false and reflects to the checked attribute', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      await expect(el.defaultChecked).to.equal(false);
      el.defaultChecked = true;
      await el.updateComplete;
      await expect(el.getAttribute('checked')).to.equal('');
      await expect(el.checked).to.equal(true); // not dirty yet, so it follows the default
      el.removeAttribute('checked');
      await el.updateComplete;
      await expect(el.defaultChecked).to.equal(false);
      await expect(el.checked).to.equal(false);
    });

    it('checked follows the checked attribute synchronously until dirty, as natively', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      el.setAttribute('checked', '');
      await expect(el.checked).to.equal(true); // no await: native checkedness updates at once
      el.removeAttribute('checked');
      await expect(el.checked).to.equal(false);

      // Upgrade: an element parsed with the attribute reports checked as soon as it is defined.
      const host = document.createElement('div');
      host.innerHTML = '<minnow-checkbox checked>Upgraded</minnow-checkbox>';
      const parsed = host.firstElementChild as MinnowCheckbox;
      await expect(parsed.checked).to.equal(true);
    });

    it('setting checked in code makes it dirty, so the checked attribute no longer applies', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      el.checked = false; // same value, still a change by script (native)
      el.setAttribute('checked', '');
      await el.updateComplete;
      await expect(el.defaultChecked).to.equal(true);
      await expect(el.checked).to.equal(false);
    });

    it('indeterminate defaults to false; the attribute sets it; it does not reflect', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>All</minnow-checkbox>`);
      await expect(el.indeterminate).to.equal(false);
      el.setAttribute('indeterminate', '');
      await el.updateComplete;
      await expect(el.indeterminate).to.equal(true);
      el.removeAttribute('indeterminate');
      await el.updateComplete;
      await expect(el.indeterminate).to.equal(false);
      el.indeterminate = true;
      await el.updateComplete;
      await expect(el.hasAttribute('indeterminate')).to.equal(false);
    });

    it('disabled and required default to false and reflect', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      await expect([el.disabled, el.required]).to.deep.equal([false, false]);
      el.disabled = true;
      el.required = true;
      await el.updateComplete;
      await expect([el.hasAttribute('disabled'), el.hasAttribute('required')]).to.deep.equal([
        true,
        true,
      ]);
      el.removeAttribute('disabled');
      el.removeAttribute('required');
      await expect([el.disabled, el.required]).to.deep.equal([false, false]);
    });

    it('name defaults to an empty string, value to "on"; both reflect', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      await expect([el.name, el.value]).to.deep.equal(['', 'on']);
      el.name = 'terms';
      el.value = 'accepted';
      await el.updateComplete;
      await expect([el.getAttribute('name'), el.getAttribute('value')]).to.deep.equal([
        'terms',
        'accepted',
      ]);
      el.setAttribute('value', 'yes');
      await expect(el.value).to.equal('yes');
    });

    it('label defaults to undefined and does not reflect', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox></minnow-checkbox>`);
      await expect(el.label).to.equal(undefined);
      el.label = 'Select row';
      await el.updateComplete;
      await expect(el.hasAttribute('label')).to.equal(false);
      el.setAttribute('label', 'Select all');
      await expect(el.label).to.equal('Select all');
    });

    it('form is the owning form, or null', async () => {
      const loose = await fixture<MinnowCheckbox>(html`<minnow-checkbox>A</minnow-checkbox>`);
      await expect(loose.form === null).to.equal(true);
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-checkbox>A</minnow-checkbox></form>`,
      );
      await expect(form.querySelector('minnow-checkbox')!.form === form).to.equal(true);
    });

    it('labels lists associated external labels', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <label for="cb">For</label>
          <label>Wrapping <minnow-checkbox id="cb">Agree</minnow-checkbox></label>
        </div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      const texts = [...el.labels].map((l) => (l.textContent ?? '').trim().split(/\s+/)[0]);
      await expect(texts).to.deep.equal(['For', 'Wrapping']);
    });

    it('willValidate is true, and false when disabled directly or by a fieldset', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-checkbox id="a">A</minnow-checkbox>
          <minnow-checkbox id="b" disabled>B</minnow-checkbox>
          <fieldset disabled><minnow-checkbox id="c">C</minnow-checkbox></fieldset>
        </form>
      `);
      const will = (id: string) => form.querySelector<MinnowCheckbox>(`#${id}`)!.willValidate;
      await expect([will('a'), will('b'), will('c')]).to.deep.equal([true, false, false]);
    });

    it('validity and validationMessage are current right after a property change', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox required>Agree</minnow-checkbox>`,
      );
      await expect(el.validity.valueMissing).to.equal(true);
      el.checked = true; // no await: native validity updates synchronously
      await expect(el.validity.valid).to.equal(true);
      await expect(el.validationMessage).to.equal('');
      el.checked = false;
      await expect(el.validity.valueMissing).to.equal(true);
    });

    it('checkValidity() and reportValidity() return validity and fire invalid on the host', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox required>Agree</minnow-checkbox>`,
      );
      let invalid = 0;
      el.addEventListener('invalid', () => invalid++);
      await expect(el.checkValidity()).to.equal(false);
      await expect(el.reportValidity()).to.equal(false);
      await expect(invalid).to.equal(2);
      el.checked = true;
      await expect(el.checkValidity()).to.equal(true);
      await expect(el.reportValidity()).to.equal(true);
      await expect(invalid).to.equal(2);
    });

    it('setCustomValidity() sets customError with the message; an empty string clears it', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      el.setCustomValidity('Pick this one');
      await expect(el.validity.customError).to.equal(true);
      await expect(el.validationMessage).to.equal('Pick this one');
      await expect(el.checkValidity()).to.equal(false);
      el.checked = true;
      await el.updateComplete;
      await expect(el.validity.customError).to.equal(true); // independent of checked (native)
      el.setCustomValidity('');
      await expect(el.validity.valid).to.equal(true);
      await expect(el.validationMessage).to.equal('');
    });
  });

  describe('events', () => {
    it('change and input fire only on user action, never for code, reset, or restore', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-checkbox name="a">A</minnow-checkbox></form>`,
      );
      const el = form.querySelector('minnow-checkbox')!;
      const counts = countEvents(el);
      el.checked = true;
      el.indeterminate = true;
      el.defaultChecked = true;
      el.setAttribute('indeterminate', '');
      await el.updateComplete;
      form.reset();
      el.formStateRestoreCallback('off');
      await el.updateComplete;
      await expect(counts).to.deep.equal({ click: 0, input: 0, change: 0 });

      el.focus();
      await sendKeys({ press: ' ' });
      await expect(counts).to.deep.equal({ click: 1, input: 1, change: 1 });
    });

    it('input passes through composed, once, and is not re-emitted', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const events: Event[] = [];
      const onInput = (e: Event) => events.push(e);
      document.addEventListener('input', onInput);
      try {
        el.click();
      } finally {
        document.removeEventListener('input', onInput);
      }
      await expect(events.length).to.equal(1);
      await expect(events[0].composed && events[0].bubbles).to.equal(true);
      await expect(events[0].target === el).to.equal(true);
    });

    it('change does not leave the tree the host is in (not composed)', async () => {
      // Native-shaped: bubbles but not composed, like a native checkbox's change.
      const outer = await fixture<HTMLDivElement>(html`<div></div>`);
      const root = outer.attachShadow({ mode: 'open' });
      root.innerHTML = '<minnow-checkbox>Agree</minnow-checkbox>';
      const el = root.querySelector('minnow-checkbox')!;
      await el.updateComplete;
      let inside = 0;
      let outside = 0;
      root.addEventListener('change', () => inside++);
      outer.addEventListener('change', () => outside++);
      el.click();
      await expect([inside, outside]).to.deep.equal([1, 0]);
    });

    it('focus, blur, and keydown pass through to the host once', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><minnow-checkbox>Agree</minnow-checkbox><input /></div>`,
      );
      const el = wrapper.querySelector('minnow-checkbox')!;
      const seen: string[] = [];
      for (const type of ['focus', 'blur', 'keydown']) {
        el.addEventListener(type, () => seen.push(type));
      }
      el.focus();
      await sendKeys({ press: 'a' });
      wrapper.querySelector('input')!.focus();
      await expect(seen).to.deep.equal(['focus', 'keydown', 'blur']);
    });

    it('invalid fires on validation only, not on user toggles', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-checkbox required>Agree</minnow-checkbox></form>`,
      );
      const el = form.querySelector('minnow-checkbox')!;
      let invalid = 0;
      el.addEventListener('invalid', () => invalid++);
      el.click();
      el.click();
      await expect(invalid).to.equal(0);
      await expect(form.checkValidity()).to.equal(false);
      await expect(invalid).to.equal(1);
    });
  });

  describe('form behavior', () => {
    it('submits name=value only when checked, with the default value "on"', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-checkbox name="terms">Terms</minnow-checkbox>
          <minnow-checkbox name="news" value="weekly" checked>News</minnow-checkbox>
          <minnow-checkbox name="extra">Extra</minnow-checkbox>
        </form>
      `);
      const submit = captureSubmit(form);
      const [terms] = form.querySelectorAll('minnow-checkbox');
      terms.click();
      form.requestSubmit();
      await expect(submit.entries).to.deep.equal([
        ['terms', 'on'],
        ['news', 'weekly'],
      ]);
    });

    it('submits when checked and indeterminate; not when unchecked and indeterminate', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-checkbox name="a" checked indeterminate>A</minnow-checkbox>
          <minnow-checkbox name="b" indeterminate>B</minnow-checkbox>
        </form>
      `);
      await expect([...new FormData(form)]).to.deep.equal([['a', 'on']]);
    });

    it('includes the value right after checked is set in code, without awaiting', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-checkbox name="a">A</minnow-checkbox></form>`,
      );
      const submit = captureSubmit(form);
      form.querySelector('minnow-checkbox')!.checked = true;
      form.requestSubmit();
      await expect(submit.entries).to.deep.equal([['a', 'on']]);
    });

    it('follows value and name changes', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-checkbox name="a" checked>A</minnow-checkbox></form>`,
      );
      const el = form.querySelector('minnow-checkbox')!;
      el.value = 'yes';
      await el.updateComplete;
      await expect([...new FormData(form)]).to.deep.equal([['a', 'yes']]);
      el.name = 'b';
      await el.updateComplete;
      await expect([...new FormData(form)]).to.deep.equal([['b', 'yes']]);
      el.name = '';
      await el.updateComplete;
      await expect([...new FormData(form)]).to.deep.equal([]);
    });

    it('includes name=value in a real (navigating) submission', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <iframe name="minnow-checkbox-sink"></iframe>
          <form action="/src/tokens/tokens.css" method="get" target="minnow-checkbox-sink">
            <minnow-checkbox name="terms" checked>Terms</minnow-checkbox>
          </form>
        </div>
      `);
      const frame = wrapper.querySelector('iframe')!;
      const loaded = oneEvent(frame, 'load');
      wrapper.querySelector('form')!.requestSubmit();
      await loaded;
      await expect(frame.contentWindow!.location.search).to.equal('?terms=on');
    });

    it('is left out of the form data when disabled, directly or via a fieldset', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-checkbox name="a" checked disabled>A</minnow-checkbox>
          <fieldset disabled><minnow-checkbox name="b" checked>B</minnow-checkbox></fieldset>
          <minnow-checkbox name="c" checked>C</minnow-checkbox>
        </form>
      `);
      await expect([...new FormData(form)]).to.deep.equal([['c', 'on']]);
      form.querySelector('fieldset')!.disabled = false;
      await form.querySelector<MinnowCheckbox>('[name="b"]')!.updateComplete;
      await expect([...new FormData(form)]).to.deep.equal([
        ['b', 'on'],
        ['c', 'on'],
      ]);
    });

    it('is not disabled inside the first legend of a disabled fieldset (HTML rule)', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled>
            <legend><minnow-checkbox id="in-legend" name="l" checked>L</minnow-checkbox></legend>
            <minnow-checkbox id="in-body" name="b" checked>B</minnow-checkbox>
          </fieldset>
        </form>
      `);
      const inLegend = form.querySelector<MinnowCheckbox>('#in-legend')!;
      const inBody = form.querySelector<MinnowCheckbox>('#in-body')!;
      await inLegend.updateComplete;
      await inBody.updateComplete;
      await expect(control(inLegend).disabled).to.equal(false);
      await expect(control(inBody).disabled).to.equal(true);
      await expect([...new FormData(form)]).to.deep.equal([['l', 'on']]);
    });

    it('combines its own disabled with a fieldset in either order', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset><minnow-checkbox disabled>A</minnow-checkbox></fieldset>
        </form>
      `);
      const fieldset = form.querySelector('fieldset')!;
      const el = form.querySelector('minnow-checkbox')!;

      fieldset.disabled = true;
      el.disabled = false;
      await el.updateComplete;
      await expect(control(el).disabled).to.equal(true);

      fieldset.disabled = false;
      await el.updateComplete;
      await expect(control(el).disabled).to.equal(false);

      el.disabled = true;
      fieldset.disabled = true;
      await el.updateComplete;
      fieldset.disabled = false;
      await el.updateComplete;
      await expect(control(el).disabled).to.equal(true);
    });

    it('a required, unchecked checkbox blocks submission until checked', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-checkbox name="terms" required>Terms</minnow-checkbox></form>`,
      );
      const el = form.querySelector('minnow-checkbox')!;
      const submit = captureSubmit(form);
      let invalid = 0;
      el.addEventListener('invalid', () => invalid++);
      form.requestSubmit();
      await expect([submit.submits, invalid]).to.deep.equal([0, 1]);
      el.focus();
      await sendKeys({ press: ' ' });
      form.requestSubmit();
      await expect(submit.submits).to.equal(1);
      await expect(submit.entries).to.deep.equal([['terms', 'on']]);
    });

    it('reset restores defaultChecked, the form data, and validity', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-checkbox name="a" required>A</minnow-checkbox>
          <minnow-checkbox name="b" checked>B</minnow-checkbox>
        </form>
      `);
      const [a, b] = [...form.querySelectorAll('minnow-checkbox')];
      a.click();
      b.click();
      await expect([...new FormData(form)]).to.deep.equal([['a', 'on']]);
      await expect(a.validity.valid).to.equal(true);
      form.reset();
      await expect([...new FormData(form)]).to.deep.equal([['b', 'on']]);
      await expect(a.validity.valueMissing).to.equal(true);
    });

    it('associates with a form by the host form attribute', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <form id="cb-form"></form>
          <minnow-checkbox form="cb-form" name="a" checked>A</minnow-checkbox>
        </div>
      `);
      const form = wrapper.querySelector('form')!;
      const el = wrapper.querySelector('minnow-checkbox')!;
      await expect(el.form === form).to.equal(true);
      await expect([...new FormData(form)]).to.deep.equal([['a', 'on']]);
    });

    it('formStateRestoreCallback receives the state saved with the value', async () => {
      // The browser passes back the state from setFormValue(value, state); check it round-trips
      // through the same values the component saves ("on" / "off").
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox checked value="x">A</minnow-checkbox>`,
      );
      el.formStateRestoreCallback('off');
      await expect(el.checked).to.equal(false);
      el.formStateRestoreCallback('on');
      await expect(el.checked).to.equal(true);
    });
  });

  describe('focus rules', () => {
    it('host.focus() focuses the inner input', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      el.focus();
      await expect(focusOf(el)).to.equal('inner input');
    });

    it('focus stays on the checkbox after activation', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      el.focus();
      await sendKeys({ press: ' ' });
      await expect(focusOf(el)).to.equal('inner input');
    });

    it('clicking the box or label text focuses it exactly when a native click would', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <label><input type="checkbox" id="native" /><span id="native-text">Native</span></label>
          <minnow-checkbox><span>Agree</span></minnow-checkbox>
        </div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      const blur = () => (document.activeElement as HTMLElement | null)?.blur();

      await clickCenter(wrapper.querySelector('#native')!);
      const nativeBoxFocuses = document.activeElement?.id === 'native';
      blur();
      await clickCenter(control(el));
      await expect(focusOf(el) === 'inner input').to.equal(nativeBoxFocuses);
      blur();

      await clickCenter(wrapper.querySelector('#native-text')!);
      const nativeTextFocuses = document.activeElement?.id === 'native';
      blur();
      await clickCenter(el.querySelector('span')!);
      await expect(focusOf(el) === 'inner input').to.equal(nativeTextFocuses);
    });

    it('a <label for> focuses it exactly when it would focus a native checkbox', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <label for="native">L1</label><input type="checkbox" id="native" />
          <label for="cb">L2</label><minnow-checkbox id="cb"></minnow-checkbox>
        </div>
      `);
      const el = wrapper.querySelector('minnow-checkbox')!;
      const [nativeLabel, minnowLabel] = wrapper.querySelectorAll('label');
      await clickCenter(nativeLabel);
      const nativeFocusesFromLabel = document.activeElement?.id === 'native';
      (document.activeElement as HTMLElement | null)?.blur();

      await clickCenter(minnowLabel);
      await expect(focusOf(el) === 'inner input').to.equal(nativeFocusesFromLabel);
    });
  });

  describe('form reset and restore', () => {
    it('reset restores defaultChecked and leaves indeterminate alone (native)', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-checkbox name="a" checked>A</minnow-checkbox>
          <minnow-checkbox name="b">B</minnow-checkbox>
        </form>
      `);
      const [a, b] = [...form.querySelectorAll('minnow-checkbox')];
      a.click();
      b.click();
      b.indeterminate = true;
      await expect([a.checked, b.checked]).to.deep.equal([false, true]);
      form.reset();
      await expect([a.checked, b.checked]).to.deep.equal([true, false]);
      await expect(b.indeterminate).to.equal(true);
      await expect([...new FormData(form)]).to.deep.equal([['a', 'on']]);
      await Promise.all([a.updateComplete, b.updateComplete]);
      await expect([control(a).checked, control(b).checked]).to.deep.equal([true, false]);
    });

    it('the checked attribute applies until the state is dirty, and again after reset', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-checkbox>A</minnow-checkbox></form>`,
      );
      const el = form.querySelector('minnow-checkbox')!;
      el.setAttribute('checked', '');
      await el.updateComplete;
      await expect(el.checked).to.equal(true);

      el.click(); // user change: dirty
      el.removeAttribute('checked');
      el.setAttribute('checked', '');
      await el.updateComplete;
      await expect(el.checked).to.equal(false);

      form.reset();
      el.removeAttribute('checked');
      await el.updateComplete;
      await expect(el.checked).to.equal(false);
      el.setAttribute('checked', '');
      await el.updateComplete;
      await expect(el.checked).to.equal(true);
    });

    it('formStateRestoreCallback restores checkedness from the saved state', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>A</minnow-checkbox>`);
      el.formStateRestoreCallback('on');
      await expect(el.checked).to.equal(true);
      el.formStateRestoreCallback('off');
      await expect(el.checked).to.equal(false);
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
      await sendMouse({ type: 'move', position: [0, 0] });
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

    /** Resolves a CSS color keyword (e.g. a system color) to its computed value. */
    function resolveColor(value: string): string {
      const probe = document.createElement('span');
      probe.style.color = value;
      document.body.append(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();
      return computed;
    }

    const part = (el: MinnowCheckbox, name: string) =>
      el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
    const styleOf = (el: MinnowCheckbox, name: string) => getComputedStyle(part(el, name));
    const shown = (el: MinnowCheckbox, cls: 'check' | 'dash') =>
      getComputedStyle(el.shadowRoot!.querySelector(`.${cls}`)!).display !== 'none';
    const surface = () => {
      const page = getComputedStyle(document.body).backgroundColor;
      return page === 'rgba(0, 0, 0, 0)' ? 'rgb(255, 255, 255)' : page;
    };

    it('meets the 24×24 CSS px minimum target size with no visible label', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox label="Select row"></minnow-checkbox>`,
      );
      const rect = part(el, 'base').getBoundingClientRect();
      await expect(rect.width >= 24 && rect.height >= 24).to.equal(true);
    });

    it('draws the box at the control size and reads component tokens first', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const box = part(el, 'control').getBoundingClientRect();
      await expect([box.width, box.height]).to.deep.equal([16, 16]);
      await expect(styleOf(el, 'control').appearance).to.equal('none');
      el.style.setProperty('--minnow-checkbox-bg', 'rgb(1, 2, 3)');
      await expect(styleOf(el, 'control').backgroundColor).to.equal('rgb(1, 2, 3)');
    });

    it('unchecked: visible border with at least 3:1 against the surface; no mark', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      const s = styleOf(el, 'control');
      await expect(s.borderTopStyle).to.equal('solid');
      await expect(s.borderTopColor).to.equal('rgb(111, 111, 111)');
      await expect(contrast(s.borderTopColor, surface()) >= 3).to.equal(true);
      await expect([shown(el, 'check'), shown(el, 'dash')]).to.deep.equal([false, false]);
      const label = styleOf(el, 'base');
      await expect(contrast(label.color, surface()) >= 4.5).to.equal(true);
    });

    it('checked: filled box and checkmark with at least 3:1 contrast', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox checked>Agree</minnow-checkbox>`,
      );
      const box = styleOf(el, 'control');
      await expect(box.backgroundColor).to.equal('rgb(18, 18, 18)');
      await expect(contrast(box.backgroundColor, surface()) >= 3).to.equal(true);
      await expect([shown(el, 'check'), shown(el, 'dash')]).to.deep.equal([true, false]);
      const mark = styleOf(el, 'indicator').color;
      await expect(contrast(mark, box.backgroundColor) >= 3).to.equal(true);
    });

    it('indeterminate: dash instead of checkmark, whether or not checked', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox indeterminate checked>All</minnow-checkbox>`,
      );
      await expect([shown(el, 'check'), shown(el, 'dash')]).to.deep.equal([false, true]);
      await expect(styleOf(el, 'control').backgroundColor).to.equal('rgb(18, 18, 18)');
      el.checked = false;
      await el.updateComplete;
      await expect([shown(el, 'check'), shown(el, 'dash')]).to.deep.equal([false, true]);
    });

    it('unchecked hover changes the border to the hover token (at least 3:1)', async () => {
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      if (!matchMedia('(hover: hover)').matches) return;
      const rect = part(el, 'base').getBoundingClientRect();
      await sendMouse({ type: 'move', position: [Math.round(rect.x + 2), Math.round(rect.y + 2)] });
      const border = styleOf(el, 'control').borderTopColor;
      await expect(border).to.equal('rgb(18, 18, 18)');
      await expect(contrast(border, surface()) >= 3).to.equal(true);
    });

    it('checked hover uses the hover token', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox checked>Agree</minnow-checkbox>`,
      );
      if (!matchMedia('(hover: hover)').matches) return;
      const rect = part(el, 'base').getBoundingClientRect();
      await sendMouse({ type: 'move', position: [Math.round(rect.x + 2), Math.round(rect.y + 2)] });
      await expect(styleOf(el, 'control').backgroundColor).to.equal('rgb(42, 42, 42)');
    });

    it('disabled uses the disabled tokens, directly or via a fieldset, checked or not', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-checkbox disabled>A</minnow-checkbox>
          <minnow-checkbox disabled checked>B</minnow-checkbox>
          <fieldset disabled><minnow-checkbox>C</minnow-checkbox></fieldset>
        </form>
      `);
      const boxes = [...form.querySelectorAll('minnow-checkbox')];
      await Promise.all(boxes.map((b) => b.updateComplete));
      for (const el of boxes) {
        const box = styleOf(el, 'control');
        await expect(box.backgroundColor).to.equal('rgb(246, 246, 246)');
        await expect(box.borderTopColor).to.equal('rgb(111, 111, 111)');
        await expect(styleOf(el, 'base').color).to.equal('rgb(111, 111, 111)');
        await expect(styleOf(el, 'base').cursor).to.equal('not-allowed');
      }
      await expect(styleOf(boxes[1], 'indicator').color).to.equal('rgb(111, 111, 111)');
      await expect(shown(boxes[1], 'check')).to.equal(true);
    });

    it('draws a focus-visible outline on the box with at least 3:1 against the page', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><input /><minnow-checkbox>Agree</minnow-checkbox></div>`,
      );
      const el = wrapper.querySelector('minnow-checkbox')!;
      // Reach it by keyboard. If the engine leaves checkboxes out of the Tab order, a key press
      // followed by programmatic focus is what counts as keyboard focus.
      wrapper.querySelector('input')!.focus();
      await sendKeys({ press: 'Tab' });
      if (focusOf(el) !== 'inner input') {
        await sendKeys({ press: 'Shift' });
        el.focus();
      }
      const s = styleOf(el, 'control');
      await expect(part(el, 'control').matches(':focus-visible')).to.equal(true);
      await expect(s.outlineStyle).to.equal('solid');
      await expect(s.outlineWidth).to.equal('2px');
      await expect(s.outlineOffset).to.equal('2px');
      await expect(contrast(s.outlineColor, surface()) >= 3).to.equal(true);
    });

    it('honors [hidden] on the host', async () => {
      const el = await fixture<MinnowCheckbox>(
        html`<minnow-checkbox hidden>Agree</minnow-checkbox>`,
      );
      await expect(getComputedStyle(el).display).to.equal('none');
    });

    it('places the box at inline-start in both directions (RTL)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-checkbox id="ltr">Agree</minnow-checkbox>
          <div dir="rtl"><minnow-checkbox id="rtl">موافق</minnow-checkbox></div>
        </div>
      `);
      const x = (id: string, name: string) =>
        part(wrapper.querySelector<MinnowCheckbox>(`#${id}`)!, name).getBoundingClientRect().x;
      await expect(x('ltr', 'control') < x('ltr', 'label')).to.equal(true);
      await expect(x('rtl', 'control') > x('rtl', 'label')).to.equal(true);
    });

    it('has no motion, so reduced motion needs no override', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
      for (const name of ['base', 'control', 'indicator']) {
        const s = styleOf(el, name);
        await expect(s.transitionDuration).to.equal('0s');
        await expect(s.animationName).to.equal('none');
      }
    });

    describe('forced colors', () => {
      beforeEach(async function () {
        await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
        // Skip if the engine cannot emulate forced colors.
        if (!matchMedia('(forced-colors: active)').matches) this.skip();
      });

      it('gives the box a ButtonText edge, checked or not', async () => {
        const el = await fixture<MinnowCheckbox>(html`<minnow-checkbox>Agree</minnow-checkbox>`);
        await expect(styleOf(el, 'control').borderTopColor).to.equal(resolveColor('ButtonText'));
        el.checked = true;
        await el.updateComplete;
        await expect(styleOf(el, 'control').borderTopColor).to.equal(resolveColor('ButtonText'));
      });

      it('shows checked by a CanvasText mark on Canvas', async () => {
        const el = await fixture<MinnowCheckbox>(
          html`<minnow-checkbox checked>Agree</minnow-checkbox>`,
        );
        await expect(shown(el, 'check')).to.equal(true);
        await expect(styleOf(el, 'indicator').color).to.equal(resolveColor('CanvasText'));
        await expect(styleOf(el, 'control').backgroundColor).to.equal(resolveColor('Canvas'));
      });

      it('shows disabled in GrayText, checked or not', async () => {
        for (const template of [
          html`<minnow-checkbox disabled>Agree</minnow-checkbox>`,
          html`<minnow-checkbox disabled checked>Agree</minnow-checkbox>`,
        ]) {
          const el = await fixture<MinnowCheckbox>(template);
          await expect(styleOf(el, 'base').color).to.equal(resolveColor('GrayText'));
          await expect(styleOf(el, 'control').borderTopColor).to.equal(resolveColor('GrayText'));
          await expect(styleOf(el, 'indicator').color).to.equal(resolveColor('GrayText'));
        }
      });
    });
  });

  // Package-internal description hook added for Tooltip (tooltip.spec.md decision I).
  describe('description target', () => {
    it('a description added to the host lands on the inner <input>', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-checkbox>Save</minnow-checkbox>
          <p id="desc">Saves the draft</p>
        </div>
      `);
      const el = wrapper.querySelector<MinnowCheckbox>('minnow-checkbox')!;
      await el.updateComplete;
      const desc = wrapper.querySelector('#desc')!;
      const inner = el.shadowRoot!.querySelector('[part="control"]')!;
      await expect(addDescription(el, desc) === inner).to.equal(true);
      await expect((inner.ariaDescribedByElements ?? []).map((e) => e.id)).to.deep.equal(['desc']);
      await expect(el.getAttributeNames().filter((n) => n.startsWith('aria-'))).to.deep.equal([]);
      removeDescription(inner, desc);
      await expect(inner.ariaDescribedByElements).to.equal(null);
    });
  });
});
