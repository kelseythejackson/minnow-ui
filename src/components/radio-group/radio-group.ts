import { LitElement, html, nothing } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import {
  clickDefaultButton,
  errorIcon,
  optionalString,
  whenKeyUnhandled,
} from '../../internal/text-field.js';
import {
  toolbarItem,
  type ToolbarContext,
  type ToolbarItemHandle,
} from '../../internal/toolbar-item.js';
import { MinnowRadio, RADIO_CHANGE_EVENT } from './radio.js';
import { styles } from './radio-group.styles.js';

export { MinnowRadio };

/** The radios' layout: a column, or a wrapping row. */
export type MinnowRadioGroupOrientation = 'vertical' | 'horizontal';

/** Whether an element has content of its own to show as a label (an element, or text). */
function hasContent(el: Element): boolean {
  return [...el.childNodes].some(
    (node) =>
      node.nodeType === Node.ELEMENT_NODE ||
      (node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== ''),
  );
}

/** Dispatches the host's native-shaped `change` (bubbles, not composed; CLAUDE.md section 6). */
function dispatchChange(host: HTMLElement): void {
  host.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * A set of radio buttons, of which at most one is checked, that takes part in forms. Implements
 * the WAI-ARIA APG Radio Group pattern with native `<input type="radio">` elements rendered in the
 * group's shadow `<fieldset>`, one per `<minnow-radio>` child, each showing its `<minnow-radio>`
 * (and so its content) in its label (radio-group.spec.md decision B).
 *
 * @summary Radio Group. Spec: src/components/radio-group/radio-group.spec.md
 *
 * @slot - The `<minnow-radio>` elements; each one's content is shown as its label.
 * @slot label - The group's visible label, for markup; wins over the `label` attribute.
 * @slot hint - The group's hint, for markup; wins over the `hint` attribute.
 *
 * @attr {string} name - Form field name.
 * @attr {boolean} required - A radio must be checked for the form to submit.
 * @attr {boolean} disabled - Disables every radio: out of the tab order, not checkable, not submitted.
 * @attr {'vertical' | 'horizontal'} orientation - The radios' layout: a column (default) or a wrapping row. The arrow keys work the same either way.
 * @attr {string} label - The group's visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the group's accessible name.
 * @attr {string} hint - The group's hint as plain text; the `hint` slot wins over it, for markup.
 * @attr {string} error - An author's error message: shown, read with the group, and the form won't submit.
 * @prop {string} value - The checked radio's `value`, or `''` when none is checked. Setting it checks that radio (or none) without firing events.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`.
 *
 * @fires {Event} input - The user checked a radio (a click, Space, an arrow key).
 * @fires {Event} change - Right after `input`. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - Root: the `<fieldset>` holding the label, hint, radios, and error.
 * @csspart label - The `<legend>`: the group's label.
 * @csspart hint - The group's hint.
 * @csspart radios - The column or row of radios.
 * @csspart radio - A radio's row (`<label>`, one per radio): its control and label; the pointer target and focus ring.
 * @csspart control - The native `<input type="radio">` (each), drawn as a circle.
 * @csspart indicator - The dot drawn when checked (each).
 * @csspart radio-label - Around the radio's content (each).
 * @csspart radio-hint - The radio's hint (each).
 * @csspart error - The group's error message.
 * @csspart error-icon - The icon before the error message.

 * Each token falls back to the matching `--minnow-checkbox-*` token, then Checkbox's semantic fallback, so theming Checkbox themes radios too (decision J).
 *
 * @cssprop --minnow-radio-group-control-size - Circle diameter. Falls back to `--minnow-checkbox-size`, then `--minnow-size-check` (18px).
 * @cssprop --minnow-radio-group-indicator-size - Dot diameter. Falls back to half the circle.
 * @cssprop --minnow-radio-group-border-width - Circle edge width. Falls back to `--minnow-checkbox-border-width`, then `--minnow-border-width`.
 * @cssprop --minnow-radio-group-border-color - Circle edge when unchecked (3:1). Falls back to `--minnow-checkbox-border-color`, then `--minnow-color-border`.
 * @cssprop --minnow-radio-group-border-color-hover - Circle edge when unchecked, on hover. Falls back to `--minnow-checkbox-border-color-hover`, then `--minnow-color-action-bg`.
 * @cssprop --minnow-radio-group-bg - Circle when unchecked. Falls back to `--minnow-checkbox-bg`, then `--minnow-color-surface`.
 * @cssprop --minnow-radio-group-bg-checked - Circle fill and edge when checked. Falls back to `--minnow-checkbox-bg-checked`, then `--minnow-color-action-bg`.
 * @cssprop --minnow-radio-group-bg-checked-hover - Circle fill and edge when checked, on hover. Falls back to `--minnow-checkbox-bg-checked-hover`, then `--minnow-color-action-bg-hover`.
 * @cssprop --minnow-radio-group-indicator-color - The dot. Falls back to `--minnow-checkbox-indicator-color`, then `--minnow-color-action-fg`.
 * @cssprop --minnow-radio-group-fg - Label text (the group's and each radio's). Falls back to `--minnow-checkbox-fg`, then `--minnow-color-text`.
 * @cssprop --minnow-radio-group-border-color-disabled - Circle edge when disabled. Falls back to `--minnow-checkbox-border-color-disabled`, then `--minnow-color-disabled-fg`.
 * @cssprop --minnow-radio-group-bg-disabled - Circle when disabled. Falls back to `--minnow-checkbox-bg-disabled`, then `--minnow-color-disabled-bg`.
 * @cssprop --minnow-radio-group-fg-disabled - Text and dot when disabled. Falls back to `--minnow-checkbox-fg-disabled`, then `--minnow-color-disabled-fg`.
 * @cssprop --minnow-radio-group-gap - Space between the circle and its label, and between the label, hint, radios, and error. Falls back to `--minnow-checkbox-gap`, then `--minnow-space-2`.
 * @cssprop --minnow-radio-group-row-gap - Space between radios (in a column or a row). Falls back to `--minnow-space-2`.
 * @cssprop --minnow-radio-group-min-size - Minimum block size of each radio's row, and the circle's column (24×24 CSS px target). Falls back to `--minnow-checkbox-min-size`, then `--minnow-target-size-min`.
 * @cssprop --minnow-radio-group-hint-fg - The group's and each radio's hint. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-radio-group-error-fg - The error message and its icon. Falls back to `--minnow-color-danger-icon`.
 * @cssprop --minnow-radio-group-focus-ring-color - Focus ring around the radio's row. Falls back to `--minnow-checkbox-focus-ring-color`, then `--minnow-focus-ring-color`.
 * @cssprop --minnow-radio-group-focus-ring-width - Focus ring width. Falls back to `--minnow-checkbox-focus-ring-width`, then `--minnow-focus-ring-width`.
 * @cssprop --minnow-radio-group-focus-ring-offset - Focus ring offset. Falls back to `--minnow-checkbox-focus-ring-offset`, then `--minnow-focus-ring-offset`.
 */
@customElement('minnow-radio-group')
export class MinnowRadioGroup extends FormControlMixin(LitElement) {
  static override styles = styles;

  /**
   * Manual slot assignment puts each `<minnow-radio>` in its own radio's label (decision B). No
   * `delegatesFocus`: with it, a click on the legend or a hint focused the first radio in
   * Chromium and Firefox, where a native fieldset focuses nothing (measured, Stage 5), and it
   * can't pick the checked radio. `focus()` and host clicks pick the radio instead (decision I).
   */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    slotAssignment: 'manual',
  };

  /** A radio must be checked for the form to submit. */
  @property({ type: Boolean, reflect: true }) required = false;

  /** The radios' layout: a column or a wrapping row (decision D). */
  @property({ reflect: true }) orientation: MinnowRadioGroupOrientation = 'vertical';

  /** The group's visible label as plain text; the `label` slot wins (CLAUDE.md section 6, Labels). */
  @property() label?: string;

  /** The group's hint as plain text; the `hint` slot wins (CLAUDE.md section 6, Hints). */
  @property() hint?: string;

  /** Hides the label visually; it stays the group's accessible name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

  /** An author's error message: shown, read with the group, and the form won't submit. */
  @property({ converter: optionalString, reflect: true }) error = '';

  /**
   * The live value: `undefined` until the user or code checks a radio (until then, and after a
   * form reset, the radio marked `checked` is the checked one).
   */
  private liveValue: string | undefined = undefined;

  /** Set once the user has checked a radio or a submit was attempted (Input's user-invalid rule). */
  private userValidity = false;

  /** The author's own `setCustomValidity()` message; `error` wins over it. */
  private authorValidity = '';

  // Read from the light-DOM children in willUpdate (CLAUDE.md section 5, slotted content).
  private radioList: MinnowRadio[] = [];
  private hasLabel = false;
  private hasHint = false;

  /** Watches the radios' content and the group's children, which the group shows. */
  private readonly observer = new MutationObserver(() => this.requestUpdate());

  /** The `<minnow-radio>` children, in order. */
  protected get radios(): MinnowRadio[] {
    return [...this.children].filter((el): el is MinnowRadio => el instanceof MinnowRadio);
  }

  /**
   * The checked radio: the first whose value is the live value, else (before any check) the last
   * one marked `checked`, as native parsing leaves the last `checked` radio of a group checked.
   */
  private get checkedRadio(): MinnowRadio | null {
    const radios = this.radios;
    if (this.liveValue !== undefined) {
      return radios.find((radio) => radio.value === this.liveValue) ?? null;
    }
    for (let i = radios.length - 1; i >= 0; i--) if (radios[i].checked) return radios[i];
    return null;
  }

  /** The checked radio's `value`, or `''` when none is checked (decision C). */
  get value(): string {
    return this.checkedRadio?.value ?? '';
  }
  set value(value: string) {
    const old = this.value;
    this.liveValue = String(value ?? '');
    this.requestUpdate('value', old);
  }

  override connectedCallback(): void {
    // Radios inserted with the group upgrade after it connects (CLAUDE.md 5, child upgrade order).
    customElements.upgrade(this);
    super.connectedCallback();
    this.addEventListener(RADIO_CHANGE_EVENT, this.handleRadioChange);
    this.addEventListener('invalid', this.handleInvalid);
    this.addEventListener('click', this.handleHostClick);
    this.observer.observe(this, { subtree: true, childList: true, characterData: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  /**
   * Focuses the checked radio, or the first enabled one when none is checked (or the checked one
   * is disabled): where Tab lands (decision I).
   */
  override focus(options?: FocusOptions): void {
    this.focusTarget()?.focus(options);
  }

  /** Removes focus from the focused radio. */
  override blur(): void {
    const active = this.shadowRoot?.activeElement;
    if (active instanceof HTMLElement) active.blur();
  }

  /** The radio `focus()` goes to, or `null` when every radio is disabled. */
  private focusTarget(): HTMLInputElement | null {
    const inputs = this.inputs;
    const checked = inputs.find((input) => input.checked && !input.disabled);
    return checked ?? inputs.find((input) => !input.disabled) ?? null;
  }

  /** Sets a custom validation message; an `error` attribute, when set, wins. */
  override setCustomValidity(message: string): void {
    this.authorValidity = String(message);
    super.setCustomValidity(this.error || this.authorValidity);
  }

  /** @internal Form reset: the radio marked `checked`, or none. */
  override formResetCallback(): void {
    this.liveValue = undefined;
    this.userValidity = false;
    this.requestUpdate();
  }

  /** @internal Restores a saved value. */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  /** `name=value` of the checked radio; nothing when none is checked. */
  protected override formValue(): FormValue {
    const checked = this.checkedRadio;
    return checked ? { value: checked.value, state: checked.value } : { value: null };
  }

  /** The native radios, once rendered. */
  private get inputs(): HTMLInputElement[] {
    return [...(this.renderRoot?.querySelectorAll<HTMLInputElement>('[part="control"]') ?? [])];
  }

  /**
   * The first native radio: its group's validity (`valueMissing` when `required` and none is
   * checked) is the group's. State is copied first, so validity is current before a render.
   */
  protected override validationTarget(): HTMLInputElement | null {
    const inputs = this.inputs;
    const checked = this.checkedRadio;
    const radios = this.radios;
    if (inputs.length === 0 || inputs.length !== radios.length) return null;
    inputs.forEach((input, i) => {
      input.required = this.required;
      input.disabled = this.isDisabled || radios[i].disabled;
      input.checked = radios[i] === checked;
    });
    // A disabled radio is barred from validation; use the first one that isn't.
    return inputs.find((input) => !input.disabled) ?? inputs[0];
  }

  /** The message shown under the group: the author's `error`, or the browser's once user-invalid. */
  private get shownError(): string {
    if (this.error) return this.error;
    if (!this.userValidity || this.isDisabled) return '';
    return this.internals.validationMessage;
  }

  /** The focused radio's index before a render that may remove it (CLAUDE.md 5, open-state row). */
  private focusedIndex = -1;

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    const active = this.shadowRoot?.activeElement;
    this.focusedIndex = active instanceof HTMLInputElement ? this.inputs.indexOf(active) : -1;
    this.radioList = this.radios;
    const slotted = (name: string) =>
      [...this.children].some((c) => c.getAttribute('slot') === name);
    this.hasLabel = slotted('label');
    this.hasHint = slotted('hint') || Boolean(this.hint);
    if (changed.has('error')) super.setCustomValidity(this.error || this.authorValidity);
  }

  protected override updated(changed: PropertyValues<this>): void {
    // The mixin syncs value and validity first, so the error reads them current.
    super.updated(changed);
    this.assignSlots();
    // Radios rendered later take the toolbar's roving state too.
    if (!this.toolbarStop) this.syncToolbarStop();
    this.keepFocus();
    const message = this.shownError;
    const error = this.renderRoot.querySelector<HTMLElement>('[part="error"]');
    const errorText = this.renderRoot.querySelector<HTMLElement>('[part="error"] [data-text]');
    if (error && errorText && errorText.textContent !== message) {
      errorText.textContent = message;
      error.hidden = !message;
    }
    const base = this.renderRoot.querySelector<HTMLElement>('[part="base"]');
    if (base) {
      const invalid = message !== '';
      base.setAttribute('aria-invalid', String(invalid));
      // Each radio says what the group says (as Input's field), so a required radio with none
      // checked isn't exposed as invalid from its native validity before any interaction.
      for (const input of this.inputs) input.setAttribute('aria-invalid', String(invalid));
      const describedBy = [this.hasHint ? 'hint' : '', invalid ? 'error' : ''].filter(Boolean);
      if (describedBy.length) base.setAttribute('aria-describedby', describedBy.join(' '));
      else base.removeAttribute('aria-describedby');
      // Chromium exposes a form-associated host as invalid from its validity before any
      // interaction (CLAUDE.md 5, form-associated hosts), so the host says 'false' until then.
      this.internals.ariaInvalid = String(invalid);
      this.setCustomState('user-invalid', invalid);
    }
  }

  /**
   * Manual slot assignment: each `<minnow-radio>` with content goes in its own radio's label (one
   * without content shows its `label` attribute, the slot's fallback); `slot="label"` and
   * `slot="hint"` children go in the label and hint slots.
   */
  private assignSlots(): void {
    const root = this.renderRoot as ShadowRoot;
    const slot = (name: string) => root.querySelector<HTMLSlotElement>(`slot[name="${name}"]`);
    const children = [...this.children];
    slot('label')?.assign(...children.filter((c) => c.getAttribute('slot') === 'label'));
    slot('hint')?.assign(...children.filter((c) => c.getAttribute('slot') === 'hint'));
    this.radioList.forEach((radio, i) => {
      const radioSlot = slot(`radio-${i}`);
      if (!radioSlot) return;
      if (hasContent(radio)) radioSlot.assign(radio);
      else radioSlot.assign();
    });
  }

  /**
   * A focused radio removed: focus the radio now in its place, else the last one (focus rules;
   * CLAUDE.md 3.5). The radios' DOM is reused by position, so focus is lost only when the last
   * input goes, or when the focused one became disabled (native: focus may leave, 3.5 exception).
   */
  private keepFocus(): void {
    const index = this.focusedIndex;
    this.focusedIndex = -1;
    if (index < 0 || this.shadowRoot?.activeElement) return;
    const inputs = this.inputs;
    if (index < inputs.length) return; // Still there: disabled while focused, left as native.
    const target = inputs[inputs.length - 1];
    if (target && !target.disabled) target.focus();
  }

  /**
   * A click aimed at the host itself (an external `<label for>`, `host.click()`): focus the radio
   * `focus()` picks, without checking it. Clicks inside the shadow root are left alone.
   */
  private readonly handleHostClick = (event: MouseEvent): void => {
    if (event.composedPath()[0] !== this || this.isDisabled) return;
    this.focus();
  };

  /**
   * Arrows: the next or previous enabled radio, focused and checked, wrapping at the ends, in
   * every engine (decision F; WebKit's native radios don't wrap). Left and Right follow the
   * writing direction (Right is the previous radio in right-to-left, as Chromium and Firefox;
   * WebKit doesn't flip them). With Control, Alt, or Meta the key is left alone, as Chromium and
   * Firefox do (screen reader commands use them). Enter clicks the form's default button, as a
   * native radio does in all three engines (measured, Stage 5).
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const input = event.target as HTMLInputElement;
    if (this.toolbarOrientation) {
      this.handleToolbarKeydown(event, input);
      return;
    }
    if (event.key === 'Enter') {
      if (event.repeat) return;
      whenKeyUnhandled(event, () => {
        const form = this.form;
        if (form) clickDefaultButton(form);
      });
      return;
    }
    const rtl = getComputedStyle(input).direction === 'rtl';
    const forward: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
    };
    const step = forward[event.key];
    if (!step) return;
    event.preventDefault();
    const inputs = this.inputs;
    const from = inputs.indexOf(input);
    for (let n = 1; n < inputs.length; n++) {
      const target = inputs[(from + step * n + inputs.length * n) % inputs.length];
      if (target.disabled) continue;
      target.focus();
      // A click checks it and fires click, input, and change, as a native arrow key does.
      target.click();
      return;
    }
  };

  /** Set while the group is in a `<minnow-toolbar>`: its keys change (toolbar.spec.md, decision C). */
  private toolbarOrientation: ToolbarContext['orientation'] | undefined = undefined;

  /**
   * @internal Toolbar hook (Radio Group decision H; toolbar.spec.md decision C): each radio is a
   * toolbar stop; the toolbar's arrows go through them one at a time; the other pair moves between
   * the radios without checking; Space or Enter checks. The roving `tabindex` goes on the radios,
   * not the host: `-1` on each takes the group out of the Tab order, none lets them take part
   * natively. A host `tabindex` doesn't work: `0` focuses the host itself, and Chromium drops focus
   * from a radio when its host's `tabindex` is removed (measured in Stage 5).
   */
  [toolbarItem](context: ToolbarContext): ToolbarItemHandle {
    this.toolbarOrientation = context.orientation;
    return {
      stops: () => this.inputs,
      keeps: () => false,
      setStop: (isStop) => {
        this.toolbarStop = isStop;
        this.syncToolbarStop();
      },
      leave: () => {
        this.toolbarOrientation = undefined;
        this.toolbarStop = true;
        this.syncToolbarStop();
      },
    };
  }

  /** Whether the group holds a toolbar's Tab stop (always true outside a toolbar). */
  private toolbarStop = true;

  /** The radios' roving `tabindex`: none while the group holds the stop, `-1` otherwise. */
  private syncToolbarStop(): void {
    for (const input of this.inputs) {
      if (this.toolbarStop) input.removeAttribute('tabindex');
      else if (input.getAttribute('tabindex') !== '-1') input.setAttribute('tabindex', '-1');
    }
  }

  /**
   * Keys in a toolbar (APG's toolbar example): the toolbar's own pair of arrows is only stopped
   * here (a native radio would move and check) and handled by the toolbar; the other pair moves
   * focus to the next or previous enabled radio, wrapping, without checking; Enter checks the
   * focused radio (instead of submitting).
   */
  private handleToolbarKeydown(event: KeyboardEvent, input: HTMLInputElement): void {
    const horizontal = this.toolbarOrientation === 'horizontal';
    if (event.key === 'Enter') {
      if (event.repeat) return;
      event.preventDefault();
      if (!input.checked) input.click();
      return;
    }
    const toolbarKeys = horizontal ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    if (toolbarKeys.includes(event.key)) {
      event.preventDefault();
      return;
    }
    const rtl = getComputedStyle(input).direction === 'rtl';
    const forward: Record<string, number> = horizontal
      ? { ArrowDown: 1, ArrowUp: -1 }
      : { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
    const step = forward[event.key];
    if (!step) return;
    event.preventDefault();
    const inputs = this.inputs;
    const from = inputs.indexOf(input);
    for (let n = 1; n < inputs.length; n++) {
      const target = inputs[(from + step * n + inputs.length * n) % inputs.length];
      if (target.disabled) continue;
      target.focus();
      return;
    }
  }

  private readonly handleRadioChange = (): void => {
    this.requestUpdate();
  };

  private readonly handleInvalid = (): void => {
    if (this.userValidity) return;
    this.userValidity = true;
    this.requestUpdate();
  };

  /** The user checked a radio: it becomes the live value. Native `input` is composed and passes through. */
  private readonly handleInput = (event: Event): void => {
    const index = this.inputs.indexOf(event.target as HTMLInputElement);
    const radio = this.radioList[index];
    if (!radio) return;
    this.liveValue = radio.value;
    this.userValidity = true;
    this.requestUpdate();
  };

  /** Native `change` isn't composed, so it stops at the shadow root: dispatch one on the host. */
  private readonly handleChange = (event: Event): void => {
    event.stopPropagation();
    dispatchChange(this);
  };

  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
  };

  protected override render() {
    const checked = this.checkedRadio;
    const disabled = this.isDisabled;
    return html`<fieldset
      part="base"
      role="radiogroup"
      aria-required=${this.required ? 'true' : nothing}
      ?disabled=${disabled}
    >
      <legend part="label">
        <span class=${this.hideLabel ? 'visually-hidden' : ''}
          ><slot name="label" @slotchange=${this.handleSlotChange}>${this.label ?? ''}</slot></span
        >
      </legend>
      <div part="hint" id="hint" ?hidden=${!this.hasHint}>
        <slot name="hint" @slotchange=${this.handleSlotChange}>${this.hint ?? ''}</slot>
      </div>
      <div part="radios">
        ${this.radioList.map(
          (radio, i) =>
            html`<label part="radio">
              <input
                part="control"
                type="radio"
                name="radio"
                .value=${radio.value}
                .checked=${live(radio === checked)}
                ?disabled=${disabled || radio.disabled}
                ?required=${this.required}
                aria-labelledby=${`radio-label-${i}`}
                aria-describedby=${radio.hint ? `radio-hint-${i}` : nothing}
                @input=${this.handleInput}
                @change=${this.handleChange}
                @keydown=${this.handleKeydown}
              /><span part="indicator" aria-hidden="true"></span>
              <span part="radio-label" id=${`radio-label-${i}`}
                ><slot name=${`radio-${i}`}>${radio.label ?? ''}</slot></span
              >
              ${
                radio.hint
                  ? html`<span part="radio-hint" id=${`radio-hint-${i}`}>${radio.hint}</span>`
                  : nothing
              }
            </label>`,
        )}
      </div>
      <div part="error" id="error" hidden>
        <span part="error-icon" aria-hidden="true">${errorIcon}</span><span data-text></span>
      </div>
    </fieldset>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-radio-group': MinnowRadioGroup;
  }
}
