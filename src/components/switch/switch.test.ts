import { html, type TemplateResult } from 'lit';
import { expect, fixture, oneEvent } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowSwitch } from './switch.js';

/** The host's ElementInternals, where the role and states live (protected in the class). */
function internalsOf(el: MinnowSwitch): ElementInternals {
  return (el as unknown as { internals: ElementInternals }).internals;
}

function part(el: MinnowSwitch, name: string): HTMLElement {
  const found = el.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  if (!found) throw new Error(`part="${name}" not rendered`);
  return found;
}

/** WebKit focuses tabindex elements on click but not native checkboxes (spec: documented). */
const isWebKit =
  /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Firefox/.test(navigator.userAgent);

/** Describes what has focus, as a string, so failed assertions print without serializing DOM. */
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

function focusOf(): string {
  const el = document.activeElement;
  return el ? `${el.localName}${el.id ? '#' + el.id : ''}` : 'nothing';
}

/** Clicks the center of an element with a real mouse event. */
async function clickCenter(target: Element): Promise<void> {
  const rect = target.getBoundingClientRect();
  await sendMouse({
    type: 'click',
    position: [Math.round(rect.x + rect.width / 2), Math.round(rect.y + rect.height / 2)],
  });
}

/**
 * Records `click`, `input`, and `change` reaching host listeners, with `checked` at the time.
 * Approved order (spec, decision C follow-up): the host's own click listener runs first,
 * toggles, and dispatches `input` then `change`; listeners added later see the `click` after.
 */
function recordEvents(el: MinnowSwitch) {
  const log: string[] = [];
  for (const type of ['click', 'input', 'change'] as const) {
    el.addEventListener(type, () => log.push(`${type}:${el.checked}`));
  }
  return log;
}

describe('minnow-switch', () => {
  describe('registration', () => {
    it('registers and renders', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      expect(el).to.be.instanceOf(MinnowSwitch);
      // @open-wc/semantic-dom-diff types `.equal()` as returning a Promise, so await it.
      await expect(customElements.get('minnow-switch')).to.equal(MinnowSwitch);
      await expect(el.shadowRoot).to.not.equal(null);
    });
  });

  describe('axe', () => {
    const states: [string, TemplateResult][] = [
      ['off', html`<minnow-switch>Notifications</minnow-switch>`],
      ['on', html`<minnow-switch checked>Notifications</minnow-switch>`],
      ['disabled', html`<minnow-switch disabled>Notifications</minnow-switch>`],
      ['on, disabled', html`<minnow-switch checked disabled>Notifications</minnow-switch>`],
      ['required', html`<form><minnow-switch required>Accept updates</minnow-switch></form>`],
      ['label prop, no visible text', html`<minnow-switch label="Wi-Fi"></minnow-switch>`],
      [
        'external label for',
        html`<div><label for="sw">Bluetooth</label><minnow-switch id="sw"></minnow-switch></div>`,
      ],
      [
        'author aria-describedby',
        html`<div>
          <minnow-switch aria-describedby="hint">Dark mode</minnow-switch>
          <p id="hint">Applies to every page.</p>
        </div>`,
      ],
      [
        'group, disabled by fieldset',
        html`<form>
          <fieldset disabled>
            <legend>Environmental controls</legend>
            <minnow-switch name="lights" value="living">Living room lights</minnow-switch>
            <minnow-switch name="lights" value="outdoor" checked>Outdoor lights</minnow-switch>
          </fieldset>
        </form>`,
      ],
      ['right-to-left', html`<div dir="rtl"><minnow-switch>الإشعارات</minnow-switch></div>`],
    ];

    it('passes axe in every state and variant', async () => {
      for (const [, template] of states) {
        const el = await fixture<HTMLElement>(template);
        await expect(el).to.be.accessible();
      }
    });
  });

  // One test per row of the spec's "Roles, states, and properties" table.
  describe('roles, states, and properties table', () => {
    it('Role: switch on the host through ElementInternals', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      await expect(internalsOf(el).role).to.equal('switch');
    });

    it('Accessible name: the content, from the default slot or the label attribute as its fallback', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const slot = part(el, 'label').querySelector('slot')!;
      const text = () =>
        slot
          .assignedNodes({ flatten: true })
          .map((n) => n.textContent)
          .join('')
          .trim();
      await expect(text()).to.equal('Notifications');
      el.label = 'Push notifications';
      await el.updateComplete;
      await expect(text()).to.equal('Notifications'); // the slot wins
      el.textContent = '';
      await el.updateComplete;
      await expect([text(), internalsOf(el).ariaLabel].join()).to.equal('Push notifications,');
    });

    it('hide-label hides the label visually', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch label="Wi-Fi" hide-label></minnow-switch>`,
      );
      const r = part(el, 'label').getBoundingClientRect();
      await expect(r.width <= 1 && r.height <= 1).to.equal(true);
    });

    it('axe cannot see ElementInternals roles: a nameless switch passes (testing limit)', async () => {
      // axe reads role attributes only, so it does not check the switch's name, role, or state.
      // Names are checked in Chromium's accessibility tree (Stage 4, CDP) and by screen readers
      // (Stage 9). If this starts failing, axe has learned ElementInternals: replace it with a
      // real check that a nameless switch fails and a named one passes.
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><minnow-switch></minnow-switch></div>`,
      );
      await expect(wrapper).to.be.accessible();
      await expect(internalsOf(wrapper.querySelector('minnow-switch')!).ariaLabel).to.equal(null);
    });

    it('Accessible name: an external <label for> is associated with the host', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><label for="sw">Bluetooth</label><minnow-switch id="sw"></minnow-switch></div>`,
      );
      const el = wrapper.querySelector('minnow-switch')!;
      await expect(el.labels.length).to.equal(1);
      await expect(wrapper).to.be.accessible();
    });

    it('Checked: internals.ariaChecked follows checked', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      await expect(internalsOf(el).ariaChecked).to.equal('false');
      el.checked = true;
      await el.updateComplete;
      await expect(internalsOf(el).ariaChecked).to.equal('true');
      el.checked = false;
      await el.updateComplete;
      await expect(internalsOf(el).ariaChecked).to.equal('false');
    });

    it('Disabled: ariaDisabled and no tabindex, from the property or a disabled fieldset', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch disabled>Notifications</minnow-switch>`,
      );
      await expect(internalsOf(el).ariaDisabled).to.equal('true');
      await expect(el.hasAttribute('tabindex')).to.equal(false);
      el.disabled = false;
      await el.updateComplete;
      await expect(internalsOf(el).ariaDisabled).to.equal(null);
      await expect(el.getAttribute('tabindex')).to.equal('0');

      const form = await fixture<HTMLFormElement>(
        html`<form>
          <fieldset disabled><minnow-switch>Lights</minnow-switch></fieldset>
        </form>`,
      );
      const inFieldset = form.querySelector('minnow-switch')!;
      await inFieldset.updateComplete;
      await expect(internalsOf(inFieldset).ariaDisabled).to.equal('true');
      await expect(inFieldset.hasAttribute('tabindex')).to.equal(false);
      await expect(inFieldset.disabled).to.equal(false);

      form.querySelector('fieldset')!.disabled = false;
      await inFieldset.updateComplete;
      await expect(internalsOf(inFieldset).ariaDisabled).to.equal(null);
      await expect(inFieldset.getAttribute('tabindex')).to.equal('0');
    });

    it('Required: internals.ariaRequired follows required', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch required>Accept updates</minnow-switch>`,
      );
      await expect(internalsOf(el).ariaRequired).to.equal('true');
      el.required = false;
      await el.updateComplete;
      await expect(internalsOf(el).ariaRequired).to.equal(null);
    });

    it('Invalid: valueMissing when required and off; ariaInvalid only once user-invalid', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-switch required>Accept updates</minnow-switch></form>`,
      );
      const el = form.querySelector('minnow-switch')!;
      await el.updateComplete;
      await expect(el.validity.valueMissing).to.equal(true);
      await expect(el.validationMessage).to.not.equal('');
      await expect(internalsOf(el).ariaInvalid).to.equal('false'); // not before interaction

      form.requestSubmit(); // a submit attempt makes it user-invalid
      await el.updateComplete;
      await expect(internalsOf(el).ariaInvalid).to.equal('true');

      el.checked = true;
      await el.updateComplete;
      await expect(el.validity.valid).to.equal(true);
      await expect(internalsOf(el).ariaInvalid).to.equal('false');

      form.reset();
      await el.updateComplete;
      await expect(el.validity.valueMissing).to.equal(true);
      await expect(internalsOf(el).ariaInvalid).to.equal('false'); // reset clears user validity
    });

    it('Hidden state graphic: the track is aria-hidden; the validation input is hidden', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      await expect(part(el, 'track').getAttribute('aria-hidden')).to.equal('true');
      const input = el.shadowRoot!.querySelector('input')!;
      await expect(input.hidden).to.equal(true);
      await expect(getComputedStyle(input).display).to.equal('none');
    });

    it('Group: a fieldset and legend group the switches (author markup)', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset>
            <legend>Environmental controls</legend>
            <minnow-switch>Living room lights</minnow-switch>
          </fieldset>
        </form>
      `);
      const el = form.querySelector('minnow-switch')!;
      await expect(form.querySelector('fieldset')!.elements[0] === el).to.equal(true);
    });

    it('Description: the author aria-describedby on the host is left in place', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-switch aria-describedby="hint">Dark mode</minnow-switch>
          <p id="hint">Applies to every page.</p>
        </div>
      `);
      const el = wrapper.querySelector('minnow-switch')!;
      el.checked = true;
      await el.updateComplete;
      await expect(el.getAttribute('aria-describedby')).to.equal('hint');
    });

    it('Host semantics: never sprouts role or aria-* attributes on the host', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch checked disabled required label="Wi-Fi">Wi-Fi</minnow-switch>`,
      );
      const sprouted = () =>
        el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
      await expect(sprouted()).to.deep.equal([]);

      el.checked = false;
      el.disabled = false;
      el.required = false;
      el.label = 'Bluetooth';
      await el.updateComplete;
      await expect(sprouted()).to.deep.equal([]);
    });
  });

  // One test per row of the spec's keyboard table, with real key events.
  describe('keyboard table', () => {
    it('Tab: one tab stop on the host; skipped while disabled', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="before" />
          <minnow-switch id="sw">Notifications</minnow-switch>
          <minnow-switch id="off" disabled>Airplane mode</minnow-switch>
          <input id="after" />
        </div>
      `);
      wrapper.querySelector<HTMLInputElement>('#before')!.focus();
      await sendKeys({ press: 'Tab' });
      await expect(focusOf()).to.equal('minnow-switch#sw');
      await sendKeys({ press: 'Tab' });
      await expect(focusOf()).to.equal('input#after');
      await sendKeys({ press: 'Shift+Tab' });
      await expect(focusOf()).to.equal('minnow-switch#sw');
    });

    it('Tab: in the Tab order as a native checkbox is, except in WebKit (always reachable)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="a" /><input type="checkbox" id="native" /><input id="b" />
          <minnow-switch id="sw">Notifications</minnow-switch><input id="after" />
        </div>
      `);
      wrapper.querySelector<HTMLInputElement>('#a')!.focus();
      await sendKeys({ press: 'Tab' });
      const nativeIsTabbable = focusOf() === 'input#native';
      wrapper.querySelector<HTMLInputElement>('#b')!.focus();
      await sendKeys({ press: 'Tab' });
      const switchIsTabbable = focusOf() === 'minnow-switch#sw';
      // WebKit: Safari's defaults skip a native checkbox, but the switch stays reachable so
      // keyboard users always have a route (decided 2026-11-12; spec Focus rules).
      await expect(switchIsTabbable).to.equal(isWebKit ? true : nativeIsTabbable);
    });

    it('Tab: skipped while disabled, as a disabled native checkbox is', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="a" /><input type="checkbox" disabled /><input id="b" />
          <input id="c" /><minnow-switch disabled>Airplane mode</minnow-switch><input id="d" />
        </div>
      `);
      wrapper.querySelector<HTMLInputElement>('#a')!.focus();
      await sendKeys({ press: 'Tab' });
      const nativeSkipped = focusOf() === 'input#b';
      wrapper.querySelector<HTMLInputElement>('#c')!.focus();
      await sendKeys({ press: 'Tab' });
      await expect(focusOf() === 'input#d').to.equal(nativeSkipped);
    });

    it('Tab: a switch that becomes disabled leaves the Tab order, directly or by a fieldset', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input id="before" />
          <fieldset><minnow-switch id="sw">Notifications</minnow-switch></fieldset>
          <input id="after" />
        </div>
      `);
      const el = wrapper.querySelector('minnow-switch')!;
      const tabFromBefore = async () => {
        wrapper.querySelector<HTMLInputElement>('#before')!.focus();
        await sendKeys({ press: 'Tab' });
        return focusOf();
      };
      await expect(await tabFromBefore()).to.equal('minnow-switch#sw');

      el.disabled = true;
      await el.updateComplete;
      await expect(el.hasAttribute('tabindex')).to.equal(false);
      await expect(await tabFromBefore()).to.equal('input#after');

      el.disabled = false;
      wrapper.querySelector('fieldset')!.disabled = true;
      await el.updateComplete;
      await expect(el.hasAttribute('tabindex')).to.equal(false);
      await expect(await tabFromBefore()).to.equal('input#after');

      wrapper.querySelector('fieldset')!.disabled = false;
      await el.updateComplete;
      await expect(await tabFromBefore()).to.equal('minnow-switch#sw');
    });

    it('keys the pattern does not define do nothing', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const log = recordEvents(el);
      el.focus();
      for (const key of [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
        'PageUp',
        'PageDown',
        'Escape',
        // Not Backspace: WebKit navigates back on it outside text fields (browser behaviour).
        'Delete',
        'a',
        '1',
      ]) {
        await sendKeys({ press: key });
      }
      await expect(el.checked).to.equal(false);
      await expect(log).to.deep.equal([]);
    });

    it('Space toggles on keyup with one click, input, and change; the page does not scroll', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="block-size: 300vh"><minnow-switch>Notifications</minnow-switch></div>
      `);
      const el = wrapper.querySelector('minnow-switch')!;
      const log = recordEvents(el);
      el.focus();
      const before = window.scrollY;

      await sendKeys({ down: ' ' });
      await expect(el.checked).to.equal(false); // not until keyup
      await sendKeys({ up: ' ' });
      await expect(el.checked).to.equal(true);
      await expect(log).to.deep.equal(['input:true', 'change:true', 'click:true']);
      await expect(window.scrollY).to.equal(before);

      await sendKeys({ press: ' ' });
      await expect(el.checked).to.equal(false);
    });

    it('Enter toggles at once with one click, input, and change, and does not submit (decision B)', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form><minnow-switch name="n">Notifications</minnow-switch><input name="q" /></form>
      `);
      let submits = 0;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        submits++;
      });
      const el = form.querySelector('minnow-switch')!;
      const log = recordEvents(el);
      el.focus();
      await sendKeys({ press: 'Enter' });
      await expect(el.checked).to.equal(true);
      await expect(log).to.deep.equal(['input:true', 'change:true', 'click:true']);
      await sendKeys({ press: 'Enter' });
      await expect(el.checked).to.equal(false);
      await expect(submits).to.equal(0);
    });

    it('Space and Enter do nothing while disabled or with a modifier key', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const log = recordEvents(el);
      el.focus();
      for (const key of ['Control+ ', 'Alt+Enter', 'Meta+Enter', 'Control+Enter']) {
        await sendKeys({ press: key });
      }
      await expect(el.checked).to.equal(false);
      await expect(log).to.deep.equal([]);

      el.disabled = true;
      await el.updateComplete;
      el.focus(); // not focusable while disabled; dispatch keys at it anyway
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      await expect(el.checked).to.equal(false);
      await expect(log).to.deep.equal([]);
    });

    it('moving focus away between Space down and up cancels the activation', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><minnow-switch>Notifications</minnow-switch><input /></div>`,
      );
      const el = wrapper.querySelector('minnow-switch')!;
      el.focus();
      await sendKeys({ down: ' ' });
      wrapper.querySelector('input')!.focus();
      await sendKeys({ up: ' ' });
      await expect(el.checked).to.equal(false);
    });
  });

  describe('activation', () => {
    it('a click on the track toggles once', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const log = recordEvents(el);
      await clickCenter(part(el, 'track'));
      await expect(el.checked).to.equal(true);
      await expect(log).to.deep.equal(['input:true', 'change:true', 'click:true']);
    });

    it('a click on the label text toggles once', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch><span>Notifications</span></minnow-switch>`,
      );
      const log = recordEvents(el);
      await clickCenter(el.querySelector('span')!);
      await expect(el.checked).to.equal(true);
      await expect(log).to.deep.equal(['input:true', 'change:true', 'click:true']);
    });

    it('an external <label for> toggles once (no forwarding needed)', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><label for="sw">Bluetooth</label> <minnow-switch id="sw"></minnow-switch></div>`,
      );
      const el = wrapper.querySelector('minnow-switch')!;
      const log = recordEvents(el);
      await clickCenter(wrapper.querySelector('label')!);
      await expect(el.checked).to.equal(true);
      await expect(log).to.deep.equal(['input:true', 'change:true', 'click:true']);
    });

    it('a wrapping <label> toggles once', async () => {
      const label = await fixture<HTMLLabelElement>(
        html`<label><span id="text">Bluetooth</span> <minnow-switch></minnow-switch></label>`,
      );
      const el = label.querySelector('minnow-switch')!;
      const log = recordEvents(el);
      await clickCenter(label.querySelector('#text')!);
      await expect(el.checked).to.equal(true);
      await expect(log).to.deep.equal(['input:true', 'change:true', 'click:true']);
    });

    it('host.click() toggles', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const log = recordEvents(el);
      el.click();
      await expect(el.checked).to.equal(true);
      await expect(log).to.deep.equal(['input:true', 'change:true', 'click:true']);
    });

    it('a click cancelled before the host listener does not toggle (decision C)', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const log = recordEvents(el);
      const cancel = (e: Event) => e.preventDefault();
      document.addEventListener('click', cancel, { capture: true });
      try {
        await clickCenter(el);
        el.focus();
        await sendKeys({ press: 'Enter' });
      } finally {
        document.removeEventListener('click', cancel, { capture: true });
      }
      await expect(el.checked).to.equal(false);
      await expect(log).to.deep.equal(['click:false', 'click:false']);
    });

    it('a click cancelled after the host listener still toggles (documented limit)', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      el.addEventListener('click', (e) => e.preventDefault());
      el.click();
      await expect(el.checked).to.equal(true);
    });

    it('does not toggle or fire events while disabled, by any route', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <label for="sw">Bluetooth</label>
          <minnow-switch id="sw" disabled>Bluetooth</minnow-switch>
        </div>
      `);
      const el = wrapper.querySelector('minnow-switch')!;
      const log = recordEvents(el);
      await clickCenter(part(el, 'track'));
      await clickCenter(wrapper.querySelector('label')!);
      el.click();
      await expect(el.checked).to.equal(false);
      await expect(log).to.deep.equal([]);
    });

    it('input is composed and change is not; both are plain Events that bubble', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const input = oneEvent(el, 'input');
      const change = oneEvent(el, 'change');
      el.click();
      const [i, c] = [await input, await change];
      await expect([i.constructor.name, i.bubbles, i.composed]).to.deep.equal([
        'Event',
        true,
        true,
      ]);
      await expect([c.constructor.name, c.bubbles, c.composed]).to.deep.equal([
        'Event',
        true,
        false,
      ]);
    });

    it('fires no events for programmatic changes', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const log = recordEvents(el);
      el.checked = true;
      el.defaultChecked = true;
      await el.updateComplete;
      await expect(log).to.deep.equal([]);
    });

    it('fires no events for the checked attribute, form reset, or state restore', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-switch name="n">Notifications</minnow-switch></form>`,
      );
      const el = form.querySelector('minnow-switch')!;
      const log = recordEvents(el);
      el.setAttribute('checked', '');
      await el.updateComplete;
      form.reset();
      el.formStateRestoreCallback('off');
      await el.updateComplete;
      await expect(log).to.deep.equal([]);
    });

    it('change fires exactly once per user toggle', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      let changes = 0;
      el.addEventListener('change', () => changes++);
      el.focus();
      await sendKeys({ press: ' ' });
      await sendKeys({ press: 'Enter' });
      await clickCenter(part(el, 'track'));
      el.click();
      await expect(changes).to.equal(4);
      await expect(el.checked).to.equal(false);
    });
  });

  describe('properties', () => {
    it('checked defaults to false and has no attribute', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      await expect(el.checked).to.equal(false);
      el.checked = true;
      await el.updateComplete;
      await expect(el.hasAttribute('checked')).to.equal(false);
      await expect(el.defaultChecked).to.equal(false);
    });

    it('defaultChecked reflects to the checked attribute; checked follows it at once until dirty', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      el.setAttribute('checked', '');
      await expect(el.checked).to.equal(true); // no await: as natively
      el.defaultChecked = false;
      await el.updateComplete;
      await expect(el.hasAttribute('checked')).to.equal(false);
      await expect(el.checked).to.equal(false);

      el.checked = false; // a change by script makes it dirty, even to the same value
      el.setAttribute('checked', '');
      await el.updateComplete;
      await expect([el.defaultChecked, el.checked]).to.deep.equal([true, false]);

      const parsed = document.createElement('div');
      parsed.innerHTML = '<minnow-switch checked>Upgraded</minnow-switch>';
      await expect((parsed.firstElementChild as MinnowSwitch).checked).to.equal(true);
    });

    it('disabled and required default to false and reflect', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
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
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      await expect([el.name, el.value]).to.deep.equal(['', 'on']);
      el.name = 'alerts';
      el.value = 'enabled';
      await el.updateComplete;
      await expect([el.getAttribute('name'), el.getAttribute('value')]).to.deep.equal([
        'alerts',
        'enabled',
      ]);
    });

    it('label defaults to undefined and does not reflect', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch></minnow-switch>`);
      await expect(el.label).to.equal(undefined);
      el.label = 'Wi-Fi';
      await el.updateComplete;
      await expect(el.hasAttribute('label')).to.equal(false);
      el.setAttribute('label', 'Bluetooth');
      await expect(el.label).to.equal('Bluetooth');
    });

    it('form is the owning form, or null; labels lists associated labels', async () => {
      const loose = await fixture<MinnowSwitch>(html`<minnow-switch>A</minnow-switch>`);
      await expect(loose.form === null).to.equal(true);
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <label for="sw">For</label>
          <label>Wrapping <minnow-switch id="sw">A</minnow-switch></label>
        </form>
      `);
      const el = form.querySelector('minnow-switch')!;
      await expect(el.form === form).to.equal(true);
      const texts = [...el.labels].map((l) => (l.textContent ?? '').trim().split(/\s+/)[0]);
      await expect(texts).to.deep.equal(['For', 'Wrapping']);
    });

    it('willValidate is false while disabled, directly or by a fieldset', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-switch id="a">A</minnow-switch>
          <minnow-switch id="b" disabled>B</minnow-switch>
          <fieldset disabled><minnow-switch id="c">C</minnow-switch></fieldset>
        </form>
      `);
      const will = (id: string) => form.querySelector<MinnowSwitch>(`#${id}`)!.willValidate;
      await expect([will('a'), will('b'), will('c')]).to.deep.equal([true, false, false]);
    });

    it('checkValidity() and reportValidity() fire invalid; validity is current without awaiting', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch required>Accept</minnow-switch>`);
      let invalid = 0;
      el.addEventListener('invalid', () => invalid++);
      await expect(el.checkValidity()).to.equal(false);
      await expect(el.reportValidity()).to.equal(false);
      await expect(invalid).to.equal(2);
      el.checked = true;
      await expect(el.validity.valid).to.equal(true);
      await expect(el.checkValidity()).to.equal(true);
      await expect(invalid).to.equal(2);
    });

    it('setCustomValidity() sets customError with the message; an empty string clears it', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Accept</minnow-switch>`);
      el.setCustomValidity('Turn this on to continue');
      await expect(el.validity.customError).to.equal(true);
      await expect(el.validationMessage).to.equal('Turn this on to continue');
      el.setCustomValidity('');
      await expect(el.validity.valid).to.equal(true);
    });
  });

  describe('form behavior', () => {
    it('submits name=value only when on, with the default value "on"', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-switch name="wifi">Wi-Fi</minnow-switch>
          <minnow-switch name="mode" value="dark" checked>Dark mode</minnow-switch>
          <minnow-switch name="off">Off</minnow-switch>
        </form>
      `);
      const submit = captureSubmit(form);
      form.querySelector('minnow-switch')!.click();
      form.requestSubmit();
      await expect(submit.entries).to.deep.equal([
        ['wifi', 'on'],
        ['mode', 'dark'],
      ]);
    });

    it('includes the value right after checked is set in code; nothing without a name', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-switch name="a">A</minnow-switch>
          <minnow-switch checked>No name</minnow-switch>
        </form>
      `);
      const submit = captureSubmit(form);
      form.querySelector('minnow-switch')!.checked = true;
      form.requestSubmit();
      await expect(submit.entries).to.deep.equal([['a', 'on']]);
    });

    it('a required switch that is off blocks submission until it is turned on', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><minnow-switch name="terms" required>Accept</minnow-switch></form>`,
      );
      const el = form.querySelector('minnow-switch')!;
      const submit = captureSubmit(form);
      let invalid = 0;
      el.addEventListener('invalid', () => invalid++);
      form.requestSubmit();
      await expect([submit.submits, invalid]).to.deep.equal([0, 1]);
      el.focus();
      await sendKeys({ press: ' ' });
      form.requestSubmit();
      await expect(submit.entries).to.deep.equal([['terms', 'on']]);
    });

    it('reset restores the checked attribute state, the form data, and validity', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-switch name="a" required>A</minnow-switch>
          <minnow-switch name="b" checked>B</minnow-switch>
        </form>
      `);
      const [a, b] = [...form.querySelectorAll('minnow-switch')];
      a.click();
      b.click();
      await expect([...new FormData(form)]).to.deep.equal([['a', 'on']]);
      form.reset();
      await expect([a.checked, b.checked]).to.deep.equal([false, true]);
      await expect([...new FormData(form)]).to.deep.equal([['b', 'on']]);
      await expect(a.validity.valueMissing).to.equal(true);

      a.removeAttribute('checked');
      a.setAttribute('checked', ''); // not dirty after reset, so the attribute applies again
      await expect(a.checked).to.equal(true);
    });

    it('formStateRestoreCallback restores the saved state', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch checked>A</minnow-switch>`);
      el.formStateRestoreCallback('off');
      await expect(el.checked).to.equal(false);
      el.formStateRestoreCallback('on');
      await expect(el.checked).to.equal(true);
    });

    it('is left out of the form data when disabled, directly or by a fieldset', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-switch name="a" checked disabled>A</minnow-switch>
          <fieldset disabled>
            <legend><minnow-switch name="l" checked>In legend</minnow-switch></legend>
            <minnow-switch name="b" checked>B</minnow-switch>
          </fieldset>
          <minnow-switch name="c" checked>C</minnow-switch>
        </form>
      `);
      await Promise.all([...form.querySelectorAll('minnow-switch')].map((s) => s.updateComplete));
      // The first legend's content stays enabled (HTML rule).
      await expect([...new FormData(form)]).to.deep.equal([
        ['l', 'on'],
        ['c', 'on'],
      ]);
      form.querySelector('fieldset')!.disabled = false;
      await form.querySelector<MinnowSwitch>('[name="b"]')!.updateComplete;
      await expect([...new FormData(form)]).to.deep.equal([
        ['l', 'on'],
        ['b', 'on'],
        ['c', 'on'],
      ]);
    });

    it('associates with a form by the host form attribute', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <form id="sw-form"></form>
          <minnow-switch form="sw-form" name="a" checked>A</minnow-switch>
        </div>
      `);
      const form = wrapper.querySelector('form')!;
      await expect(wrapper.querySelector('minnow-switch')!.form === form).to.equal(true);
      await expect([...new FormData(form)]).to.deep.equal([['a', 'on']]);
    });
  });

  describe('focus rules', () => {
    it('host.focus() focuses the host; the shadow root has nothing focusable', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch id="sw">Notifications</minnow-switch>`,
      );
      el.focus();
      await expect(focusOf()).to.equal('minnow-switch#sw');
      await expect(el.shadowRoot!.activeElement === null).to.equal(true);
    });

    it('focus stays on the switch after activation', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch id="sw">Notifications</minnow-switch>`,
      );
      el.focus();
      await sendKeys({ press: ' ' });
      await sendKeys({ press: 'Enter' });
      await expect(focusOf()).to.equal('minnow-switch#sw');
    });

    it('a click focuses it as a native checkbox would, except in WebKit (documented)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input type="checkbox" id="native" />
          <minnow-switch id="sw">Notifications</minnow-switch>
        </div>
      `);
      await clickCenter(wrapper.querySelector('#native')!);
      const nativeFocuses = focusOf() === 'input#native';
      (document.activeElement as HTMLElement | null)?.blur();
      await clickCenter(wrapper.querySelector('minnow-switch')!);
      // Chromium and Firefox: same as native. WebKit: the switch is focused although a native
      // checkbox is not (documented difference, spec Focus rules).
      await expect(focusOf() === 'minnow-switch#sw').to.equal(isWebKit ? true : nativeFocuses);
    });

    it('a <label for> focuses it as for a native checkbox, except in WebKit (documented)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <label for="native">L1</label><input type="checkbox" id="native" />
          <label for="sw">L2</label><minnow-switch id="sw"></minnow-switch>
        </div>
      `);
      const [nativeLabel, switchLabel] = wrapper.querySelectorAll('label');
      await clickCenter(nativeLabel);
      const nativeFocuses = focusOf() === 'input#native';
      (document.activeElement as HTMLElement | null)?.blur();
      await clickCenter(switchLabel);
      // Chromium and Firefox: same as native. WebKit: the switch is focused although a native
      // checkbox is not (documented difference, spec Focus rules).
      await expect(focusOf() === 'minnow-switch#sw').to.equal(isWebKit ? true : nativeFocuses);
    });

    it('disabling a focused switch moves focus exactly as for a native checkbox (decision G)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <input type="checkbox" id="native" />
          <minnow-switch id="sw">Notifications</minnow-switch>
        </div>
      `);
      const native = wrapper.querySelector<HTMLInputElement>('#native')!;
      native.focus();
      native.disabled = true;
      await new Promise((r) => setTimeout(r, 50));
      const nativeResult = focusOf();

      const el = wrapper.querySelector('minnow-switch')!;
      el.focus();
      el.disabled = true;
      await el.updateComplete;
      await new Promise((r) => setTimeout(r, 50));
      const switchResult = focusOf();
      await expect(switchResult === 'minnow-switch#sw' ? 'kept' : switchResult).to.equal(
        nativeResult === 'input#native' ? 'kept' : nativeResult,
      );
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

    const styleOf = (el: MinnowSwitch, name: string) => getComputedStyle(part(el, name));
    const surface = () => {
      const page = getComputedStyle(document.body).backgroundColor;
      return page === 'rgba(0, 0, 0, 0)' ? 'rgb(255, 255, 255)' : page;
    };
    /** Where the thumb sits in the track: 'inline-start' or 'inline-end', by reading direction. */
    const thumbSide = (el: MinnowSwitch) => {
      const track = part(el, 'track').getBoundingClientRect();
      const thumb = part(el, 'thumb').getBoundingClientRect();
      const nearLeft = thumb.left - track.left < track.right - thumb.right;
      const rtl = getComputedStyle(el).direction === 'rtl';
      return nearLeft !== rtl ? 'inline-start' : 'inline-end';
    };

    it('meets the 24×24 CSS px minimum target size with no visible label', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch label="Wi-Fi"></minnow-switch>`);
      const rect = part(el, 'base').getBoundingClientRect();
      await expect(rect.width >= 24 && rect.height >= 24).to.equal(true);
    });

    it('draws the track and thumb at the token sizes and reads component tokens first', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      const track = part(el, 'track').getBoundingClientRect();
      const thumb = part(el, 'thumb').getBoundingClientRect();
      await expect([track.width, track.height]).to.deep.equal([32, 16]);
      await expect([thumb.width, thumb.height]).to.deep.equal([12, 12]);
      el.style.setProperty('--minnow-switch-track-bg', 'rgb(1, 2, 3)');
      await expect(styleOf(el, 'track').backgroundColor).to.equal('rgb(1, 2, 3)');
    });

    it('off: thumb at inline-start; border and thumb at least 3:1; label at least 4.5:1', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      await expect(thumbSide(el)).to.equal('inline-start');
      const track = styleOf(el, 'track');
      await expect(contrast(track.borderTopColor, surface()) >= 3).to.equal(true);
      await expect(
        contrast(styleOf(el, 'thumb').backgroundColor, track.backgroundColor) >= 3,
      ).to.equal(true);
      await expect(contrast(styleOf(el, 'base').color, surface()) >= 4.5).to.equal(true);
    });

    it('on: thumb at inline-end and the track fills, so state is not shown by colour alone', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch checked>Notifications</minnow-switch>`,
      );
      await expect(thumbSide(el)).to.equal('inline-end');
      const track = styleOf(el, 'track');
      await expect(track.backgroundColor).to.equal('rgb(18, 18, 18)');
      await expect(contrast(track.backgroundColor, surface()) >= 3).to.equal(true);
      await expect(
        contrast(styleOf(el, 'thumb').backgroundColor, track.backgroundColor) >= 3,
      ).to.equal(true);
    });

    it('RTL: the thumb moves to the opposite physical side', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-switch id="ltr" checked>On</minnow-switch>
          <div dir="rtl"><minnow-switch id="rtl" checked>تشغيل</minnow-switch></div>
        </div>
      `);
      const physical = (id: string) => {
        const el = wrapper.querySelector<MinnowSwitch>(`#${id}`)!;
        const track = part(el, 'track').getBoundingClientRect();
        const thumb = part(el, 'thumb').getBoundingClientRect();
        return thumb.left - track.left < track.right - thumb.right ? 'left' : 'right';
      };
      await expect([physical('ltr'), physical('rtl')]).to.deep.equal(['right', 'left']);
      const x = (id: string, name: string) =>
        part(wrapper.querySelector<MinnowSwitch>(`#${id}`)!, name).getBoundingClientRect().x;
      await expect(x('ltr', 'track') < x('ltr', 'label')).to.equal(true);
      await expect(x('rtl', 'track') > x('rtl', 'label')).to.equal(true);
    });

    it('hover changes the track border when off and the fill when on', async () => {
      if (!matchMedia('(hover: hover)').matches) return;
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <minnow-switch id="off">Off</minnow-switch>
          <minnow-switch id="on" checked>On</minnow-switch>
        </div>
      `);
      const hover = async (el: MinnowSwitch) => {
        const r = part(el, 'base').getBoundingClientRect();
        await sendMouse({ type: 'move', position: [Math.round(r.x + 2), Math.round(r.y + 2)] });
      };
      const off = wrapper.querySelector<MinnowSwitch>('#off')!;
      const on = wrapper.querySelector<MinnowSwitch>('#on')!;
      await hover(off);
      await expect(styleOf(off, 'track').borderTopColor).to.equal('rgb(18, 18, 18)');
      await hover(on);
      await expect(styleOf(on, 'track').backgroundColor).to.equal('rgb(42, 42, 42)');
    });

    it('disabled uses the disabled tokens, directly or via a fieldset, on or off', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <minnow-switch disabled>A</minnow-switch>
          <minnow-switch disabled checked>B</minnow-switch>
          <fieldset disabled><minnow-switch>C</minnow-switch></fieldset>
        </form>
      `);
      const all = [...form.querySelectorAll('minnow-switch')];
      await Promise.all(all.map((el) => el.updateComplete));
      for (const el of all) {
        await expect(styleOf(el, 'track').backgroundColor).to.equal('rgb(246, 246, 246)');
        await expect(styleOf(el, 'track').borderTopColor).to.equal('rgb(111, 111, 111)');
        await expect(styleOf(el, 'thumb').backgroundColor).to.equal('rgb(111, 111, 111)');
        await expect(styleOf(el, 'base').color).to.equal('rgb(111, 111, 111)');
        await expect(styleOf(el, 'base').cursor).to.equal('not-allowed');
      }
      await expect(thumbSide(all[1])).to.equal('inline-end'); // state still shown by position
    });

    it('draws a focus-visible outline on the host with at least 3:1 against the page', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><input /><minnow-switch>Notifications</minnow-switch></div>`,
      );
      const el = wrapper.querySelector('minnow-switch')!;
      wrapper.querySelector('input')!.focus();
      await sendKeys({ press: 'Tab' });
      await expect(el.matches(':focus-visible')).to.equal(true);
      const s = getComputedStyle(el);
      await expect(s.outlineStyle).to.equal('solid');
      await expect(s.outlineWidth).to.equal('2px');
      await expect(s.outlineOffset).to.equal('2px');
      await expect(contrast(s.outlineColor, surface()) >= 3).to.equal(true);
    });

    it('a mouse click does not draw the focus outline', async () => {
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      await clickCenter(el);
      await expect(getComputedStyle(el).outlineStyle).to.equal('none');
    });

    it('honors [hidden] on the host', async () => {
      const el = await fixture<MinnowSwitch>(
        html`<minnow-switch hidden>Notifications</minnow-switch>`,
      );
      await expect(getComputedStyle(el).display).to.equal('none');
    });

    it('has no motion, so reduced motion needs no override', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
      for (const name of ['base', 'track', 'thumb']) {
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

      it('off: ButtonText track edge and thumb on Canvas', async () => {
        const el = await fixture<MinnowSwitch>(html`<minnow-switch>Notifications</minnow-switch>`);
        await expect(styleOf(el, 'track').borderTopColor).to.equal(resolveColor('ButtonText'));
        await expect(styleOf(el, 'track').backgroundColor).to.equal(resolveColor('Canvas'));
        await expect(styleOf(el, 'thumb').backgroundColor).to.equal(resolveColor('ButtonText'));
      });

      it('on: HighlightText thumb on a Highlight track, at inline-end', async () => {
        const el = await fixture<MinnowSwitch>(
          html`<minnow-switch checked>Notifications</minnow-switch>`,
        );
        await expect(styleOf(el, 'track').backgroundColor).to.equal(resolveColor('Highlight'));
        await expect(styleOf(el, 'thumb').backgroundColor).to.equal(resolveColor('HighlightText'));
        await expect(thumbSide(el)).to.equal('inline-end');
      });

      it('disabled: GrayText border, thumb, and label', async () => {
        for (const template of [
          html`<minnow-switch disabled>A</minnow-switch>`,
          html`<minnow-switch disabled checked>B</minnow-switch>`,
        ]) {
          const el = await fixture<MinnowSwitch>(template);
          await expect(styleOf(el, 'track').borderTopColor).to.equal(resolveColor('GrayText'));
          await expect(styleOf(el, 'thumb').backgroundColor).to.equal(resolveColor('GrayText'));
          await expect(styleOf(el, 'base').color).to.equal(resolveColor('GrayText'));
        }
      });
    });
  });
});
