import { LitElement, html, nothing, svg } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { live } from 'lit/directives/live.js';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { optionalNumber } from '../../internal/range.js';
import { TextFieldMixin } from '../../internal/text-field.js';
import { toolbarItem, type ToolbarItemHandle } from '../../internal/toolbar-item.js';
import { styles } from './spinbutton.styles.js';

/** Global attributes copied from the host to the inner input (as Input). */
const FORWARDED = ['inputmode', 'enterkeyhint'];

const minusIcon = svg`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 8h9"/></svg>`;
const plusIcon = svg`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 8h9M8 3.5v9"/></svg>`;

/** A number-or-null attribute: absent, empty, or not a number reads as `null`. */
const numberOrNull = {
  fromAttribute: (value: string | null): number | null =>
    optionalNumber.fromAttribute(value) ?? null,
  toAttribute: (value: number | null): string | null => (value === null ? null : String(value)),
};

/** The `step` attribute as native reads it: `any`, or a positive number, else 1. */
const stepConverter = {
  fromAttribute: (value: string | null): number | 'any' => {
    if (value !== null && value.trim().toLowerCase() === 'any') return 'any';
    const n = optionalNumber.fromAttribute(value);
    return n !== undefined && n > 0 ? n : 1;
  },
  toAttribute: (value: number | 'any'): string => String(value),
};

/** Text for a number in the field: as native shows it, or empty for `null`. */
function textFor(value: number | null): string {
  return value === null || !Number.isFinite(value) ? '' : String(value);
}

/**
 * A number field with increase and decrease buttons, that takes part in forms. Implements the
 * WAI-ARIA APG Spinbutton pattern with a native `<input type="number">` in its shadow root, in
 * the same field as `<minnow-input>` (label, hint, error, adornments). Minnow adds Home, End,
 * Page Up, and Page Down, named buttons, words for the value, and a field that ignores the mouse
 * wheel.
 *
 * @summary Spinbutton. Spec: src/components/spinbutton/spinbutton.spec.md
 *
 * @slot label - Visible label, for markup; wins over the `label` attribute. Names the field.
 * @slot hint - For markup; wins over the `hint` attribute. Instructions ("1 to 8"). Describes the field.
 * @slot start - Before the number, inside the field: a currency symbol.
 * @slot end - After the number, inside the field: a unit.
 *
 * @attr {number} value - The starting number (`defaultValue`), restored on form reset. Without it, the field starts empty.
 * @attr {number} min - The lowest value; none by default. Home goes to it.
 * @attr {number} max - The highest value; none by default. End goes to it.
 * @attr {number} step - Up and Down move by it, or `any`. Default 1.
 * @attr {number} page-step - How far Page Up and Page Down move. Default: a tenth of the range with both limits, else ten steps.
 * @attr {string} increment-label - Name of the + button. Default: the locale's `increase` term ("Increase" in English).
 * @attr {string} decrement-label - Name of the − button. Default: the locale's `decrease` term ("Decrease" in English).
 * @attr {boolean} no-buttons - Hides the + and − buttons; the keys still work.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {boolean} disabled - Disables the field: out of the tab order, not editable, not submitted or validated.
 * @attr {boolean} readonly - Focusable and submitted, but not editable; the buttons are unavailable.
 * @attr {boolean} required - The field must have a value for its form to submit.
 * @attr {string} placeholder - Example text shown while empty. Never the field's name.
 * @attr {string} autocomplete - Autofill hint.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the field's accessible name.
 * @attr {string} hint - The hint as plain text (instructions, what the ends mean); the `hint` slot wins over it, for markup. Describes the field.
 * @attr {string} error - Error message shown under the field and read with it; the form won't submit while it is set.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`.
 *
 * @fires {Event} input - The value changed: typing, Up and Down, Home, End, the Page keys, or a button. Passes through from the native field, or is dispatched like it.
 * @fires {Event} change - The user committed a value: after each key or button press, or on leaving the field after typing. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - Root: label, field, hint, and error.
 * @csspart label - The `<label>` around the `label` slot.
 * @csspart field - The bordered box: the − button, `start`, the input, `end`, the + button; draws the focus ring.
 * @csspart input - The native `<input type="number">`; the engine's own spin arrows are hidden.
 * @csspart decrement-button - The − button.
 * @csspart increment-button - The + button.
 * @csspart start - Area before the number; hidden when empty.
 * @csspart end - Area after the number; hidden when empty.
 * @csspart hint - The hint text, around the `hint` slot.
 * @csspart error - The error message with its icon; shown only while there is an error.
 * @csspart error-icon - The error's icon, so the error is not shown by color alone.
 *
 * Each token falls back to the matching `--minnow-input-*` token, then Input's semantic fallback, so a theme for Input covers this field too.
 *
 * @cssprop --minnow-spinbutton-inline-size - The field's width. Falls back to `--minnow-size-spinbutton` (10rem).
 * @cssprop --minnow-spinbutton-bg - Field background. Falls back to `--minnow-input-bg`, then `--minnow-color-surface`.
 * @cssprop --minnow-spinbutton-fg - Typed number and label. Falls back to `--minnow-input-fg`, then `--minnow-color-text`.
 * @cssprop --minnow-spinbutton-placeholder-fg - Placeholder text. Falls back to `--minnow-input-placeholder-fg`, then `--minnow-color-text-subtle`.
 * @cssprop --minnow-spinbutton-border-color - Field edge (3:1 against the page). Falls back to `--minnow-input-border-color`, then `--minnow-color-border`.
 * @cssprop --minnow-spinbutton-border-color-hover - Field edge on hover. Falls back to `--minnow-input-border-color-hover`, then `--minnow-color-action-bg`.
 * @cssprop --minnow-spinbutton-border-color-invalid - Field edge while an error is shown. Falls back to `--minnow-input-border-color-invalid`, then `--minnow-color-danger-border`.
 * @cssprop --minnow-spinbutton-border-width - Field edge width. Falls back to `--minnow-input-border-width`, then `--minnow-border-width`.
 * @cssprop --minnow-spinbutton-radius - Field and button corners. Falls back to `--minnow-input-radius`; without either, the field uses `--minnow-radius-control` and its buttons `--minnow-radius-button`.
 * @cssprop --minnow-spinbutton-padding-inline - Field inline padding. Falls back to `--minnow-input-padding-inline`, then `--minnow-space-3`.
 * @cssprop --minnow-spinbutton-padding-block - Field block padding. Falls back to `--minnow-input-padding-block`, then `--minnow-space-1`.
 * @cssprop --minnow-spinbutton-gap - Space between label, field, hint, and error, and inside the field. Falls back to `--minnow-input-gap`, then `--minnow-space-2`.
 * @cssprop --minnow-spinbutton-min-size - Minimum field height and button size. Falls back to `--minnow-input-min-size`, then `--minnow-size-control-min` (40px) for the field and `--minnow-target-size-min` (24 × 24) for its buttons.
 * @cssprop --minnow-spinbutton-font-size - The number; never below 16px. Falls back to `--minnow-input-font-size`, then `--minnow-font-size-md`.
 * @cssprop --minnow-spinbutton-icon-size - The − / + and error icons. Falls back to `--minnow-input-icon-size`, then `--minnow-control-size`.
 * @cssprop --minnow-spinbutton-hint-fg - Hint text and adornments. Falls back to `--minnow-input-hint-fg`, then `--minnow-color-text-subtle`.
 * @cssprop --minnow-spinbutton-error-fg - Error text and icon. Falls back to `--minnow-input-error-fg`, then `--minnow-color-danger-icon`.
 * @cssprop --minnow-spinbutton-bg-disabled - Disabled field background. Falls back to `--minnow-input-bg-disabled`, then `--minnow-color-disabled-bg`.
 * @cssprop --minnow-spinbutton-fg-disabled - Disabled text and edge, and unavailable buttons. Falls back to `--minnow-input-fg-disabled`, then `--minnow-color-disabled-fg`.
 * @cssprop --minnow-spinbutton-bg-readonly - Read-only field background. Falls back to `--minnow-input-bg-readonly`, then `--minnow-color-surface-raised`.
 * @cssprop --minnow-spinbutton-button-fg - The − / + buttons. Falls back to `--minnow-input-fg`, then `--minnow-color-text`.
 * @cssprop --minnow-spinbutton-button-bg-hover - The buttons on hover. Falls back to `--minnow-input-button-bg-hover`, then `--minnow-color-surface-hover`.
 * @cssprop --minnow-spinbutton-focus-ring-color - Focus ring color. Falls back to `--minnow-input-focus-ring-color`, then `--minnow-focus-ring-color`.
 * @cssprop --minnow-spinbutton-focus-ring-width - Focus ring width. Falls back to `--minnow-input-focus-ring-width`, then `--minnow-focus-ring-width`.
 * @cssprop --minnow-spinbutton-focus-ring-offset - Focus ring offset. Falls back to `--minnow-input-focus-ring-offset`, then `--minnow-focus-ring-offset`.
 */
@customElement('minnow-spinbutton')
export class MinnowSpinbutton extends TextFieldMixin(FormControlMixin(LitElement)) {
  static override styles = styles;

  /** Focus goes to the inner native field: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /**
   * Stored `undefined` until set, so the first render doesn't reflect it: an initial `null`
   * would queue a reflection that later rewrites the attribute ("2.50" as "2.5").
   */
  private defaultValueValue: number | null | undefined = undefined;

  /** The starting number (the `value` attribute), or `null` to start empty (decision C). */
  @property({ attribute: 'value', converter: numberOrNull, reflect: true })
  get defaultValue(): number | null {
    return this.defaultValueValue ?? null;
  }
  set defaultValue(value: number | null) {
    const old = this.defaultValueValue;
    this.defaultValueValue = value === null || value === undefined ? null : Number(value);
    this.requestUpdate('defaultValue', old);
  }

  /** The lowest value, or none. */
  @property({ converter: optionalNumber, reflect: true }) min: number | undefined = undefined;

  /** The highest value, or none. */
  @property({ converter: optionalNumber, reflect: true }) max: number | undefined = undefined;

  /** Up and Down move by it; `any` allows every number. */
  @property({ converter: stepConverter, reflect: true }) step: number | 'any' = 1;

  /** How far Page Up / Page Down move; `undefined` for the default (decision D). */
  @property({ attribute: 'page-step', converter: optionalNumber }) pageStep: number | undefined =
    undefined;

  /** Words for the value, spoken (`aria-valuetext`); the field still shows the number (decision G). */
  @property({ attribute: false }) valueFormatter?: (value: number) => string;

  /** The + button's name (decision E). */
  @property({ attribute: 'increment-label' }) incrementLabel?: string;

  /** The − button's name (decision E). */
  @property({ attribute: 'decrement-label' }) decrementLabel?: string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** Hides the + and − buttons (decision E). */
  @property({ type: Boolean, reflect: true, attribute: 'no-buttons' }) noButtons = false;

  /** The field's text as typed or set; `undefined` until the user or code sets it. */
  private text: string | undefined = undefined;

  /** The live number: `null` when the field is empty or not a number (decision C). */
  get value(): number | null {
    if (this.text === undefined) return this.defaultValue;
    const n = this.text.trim() === '' ? NaN : Number(this.text);
    return Number.isFinite(n) ? n : null;
  }
  set value(value: number | null) {
    const old = this.value;
    this.text = textFor(value === null ? null : Number(value));
    this.requestUpdate('value', old);
    // Validity is current at once, as on a native field (a submit right after setting it).
    this.syncFormState();
  }

  /** The Page Up / Page Down amount in use (decision D). */
  get effectivePageStep(): number {
    if (this.pageStep !== undefined && this.pageStep > 0) return this.pageStep;
    const step = this.step === 'any' ? 1 : this.step;
    if (this.min !== undefined && this.max !== undefined && this.max > this.min) {
      const steps = Math.max(1, Math.round((this.max - this.min) / 10 / step));
      return steps * step;
    }
    return 10 * step;
  }

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...FORWARDED];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (FORWARDED.includes(name)) this.requestUpdate();
  }

  /** The inner native number field, once rendered. */
  private get input(): HTMLInputElement | null {
    return this.fieldInput;
  }

  /** @internal The element a `<minnow-tooltip>` describes (description controller). */
  [descriptionTarget](): Element | null {
    return this.input;
  }

  /** The words for the current value from `valueFormatter`, or none (decision G). */
  get valueText(): string | undefined {
    const value = this.value;
    if (value === null) return undefined;
    const text = this.valueFormatter?.(value);
    return text ? String(text) : undefined;
  }

  /** The text in the field: as typed or set, else the default. */
  private get fieldText(): string {
    return this.text ?? this.defaultText;
  }

  /** The default as text: the `value` attribute as written ("2.50", as native), else the number. */
  private get defaultText(): string {
    const attr = this.getAttribute('value');
    if (attr !== null && attr.trim() !== '' && Number(attr) === this.defaultValue)
      return attr.trim();
    return textFor(this.defaultValue);
  }

  /** Whether the value is at (or past) a limit, so that button can't move it further. */
  private atLimit(direction: 1 | -1): boolean {
    const value = this.value;
    if (value === null) return false;
    if (direction > 0) return this.max !== undefined && value >= this.max;
    return this.min !== undefined && value <= this.min;
  }

  /** The mobile keyboard: the author's `inputmode`, else decimal for fractions (decision I). */
  private get keyboard(): string {
    const own = this.getAttribute('inputmode');
    if (own !== null) return own;
    const fraction = (n: number | 'any' | undefined) =>
      n === 'any' || (typeof n === 'number' && !Number.isInteger(n));
    return fraction(this.step) || fraction(this.min) ? 'decimal' : 'numeric';
  }

  /** @internal Form reset: the default value. */
  override formResetCallback(): void {
    super.formResetCallback();
    this.text = undefined;
    this.requestUpdate();
  }

  /** @internal Restores the saved text. */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    if (typeof state === 'string') {
      this.text = state;
      this.requestUpdate();
    }
  }

  /** The field's text, as a native number field submits it. */
  protected override formValue(): FormValue {
    const text = this.fieldText;
    return { value: text, state: text };
  }

  /**
   * The native number field, its state copied first so validity is current before a render: it
   * supplies `valueMissing`, `rangeUnderflow`, `rangeOverflow`, `stepMismatch`, and `badInput`
   * (decision B).
   */
  protected override validationTarget(): HTMLInputElement | null {
    const input = this.input;
    if (!input) return null;
    const set = (name: string, value: number | 'any' | undefined) => {
      if (value === undefined) input.removeAttribute(name);
      else input.setAttribute(name, String(value));
    };
    set('min', this.min);
    set('max', this.max);
    set('step', this.step);
    // A field holding text that isn't a number (Firefox keeps it) reads back as ''; leave it.
    if (!input.validity.badInput && input.value !== this.fieldText) input.value = this.fieldText;
    input.required = this.required;
    input.readOnly = this.readOnly;
    input.disabled = this.isDisabled;
    return input;
  }

  /** The user typed (or stepped natively): keep the text as the field has it. */
  private readonly handleInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    this.text = input.value;
    this.inputSinceChange = true;
    this.requestUpdate('value');
  };

  /** Whether the value changed (an `input`) since the last `change`. */
  private inputSinceChange = false;

  /**
   * The inner `change` stops at the shadow root; re-dispatch it on the host, only after an
   * `input` (Firefox fires a stray `change` after a script-set value; as Slider).
   */
  private readonly handleChange = (): void => {
    this.userValidity = true;
    this.requestUpdate();
    if (!this.inputSinceChange) return;
    this.inputSinceChange = false;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  /** The step for arithmetic: `any` moves by 1, as native arrows do. */
  private get stepSize(): number {
    return this.step === 'any' ? 1 : this.step;
  }

  /** Rounds away floating-point noise from step arithmetic (0.1 + 0.2), to the step's precision. */
  private tidy(value: number): number {
    const places = (n: number | undefined) => (String(n ?? '').split('.')[1] ?? '').length;
    const decimals = Math.max(places(this.stepSize), places(this.min));
    return Number(value.toFixed(Math.min(decimals + 2, 15)));
  }

  /** Clamps to the limits, keeping a whole number of steps from `min` (or 0), as native does. */
  private clampToLimits(value: number): number {
    const step = this.step === 'any' ? 0 : this.stepSize;
    const base = this.min ?? 0;
    let next = value;
    if (this.min !== undefined && next < this.min) next = this.min;
    if (this.max !== undefined) {
      // A maximum off the step: the last step below it is the highest value (native).
      const top =
        step > 0 ? base + Math.floor(this.tidy((this.max - base) / step)) * step : this.max;
      if (next > top) next = top;
    }
    return this.tidy(next);
  }

  /**
   * The value after moving by `delta`, as native `stepUp()` does: an empty field counts as 0;
   * a value off the step moves to a step; the result stays within the limits.
   */
  private stepped(delta: number): number {
    const step = this.step === 'any' ? 0 : this.stepSize;
    const base = this.min ?? 0;
    let next = (this.value ?? 0) + delta;
    if (step > 0) next = base + Math.round(this.tidy((next - base) / step)) * step;
    return this.clampToLimits(next);
  }

  /** Selects the field's text, as on a native input. */
  select(): void {
    this.input?.select();
  }

  /** Moves up by `n` steps (native `stepUp`), within the limits; no events. */
  stepUp(n = 1): void {
    this.value = this.stepped(n * this.stepSize);
  }

  /** Moves down by `n` steps (native `stepDown`), within the limits; no events. */
  stepDown(n = 1): void {
    this.value = this.stepped(-n * this.stepSize);
  }

  /**
   * Sets the field to `next` as a user change: its `input`, then `change` (through
   * `handleInput` and `handleChange`, as a native key does). Nothing happens, and nothing fires,
   * when the text wouldn't change. Returns whether it changed.
   */
  private commit(next: number): boolean {
    const input = this.input;
    if (!input) return false;
    const text = textFor(next);
    if (input.value === text && !input.validity.badInput) return false;
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  /**
   * Keys the native number field doesn't have (spec, Keyboard): Home and End go to the limits
   * (only when there is one; otherwise, and with Shift, they stay text-editing keys); Page Up
   * and Page Down move by the page step (decision D). Up and Down stay native. Enter submits
   * (the shared text field).
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (this.handleFieldEnter(event)) return;
    if (event.altKey || event.ctrlKey || event.metaKey || this.isDisabled || this.readOnly) return;
    let next: number;
    switch (event.key) {
      case 'Home':
        if (this.min === undefined || event.shiftKey) return;
        next = this.clampToLimits(this.min);
        break;
      case 'End':
        if (this.max === undefined || event.shiftKey) return;
        next = this.clampToLimits(this.max);
        break;
      case 'PageUp':
        next = this.stepped(this.effectivePageStep);
        break;
      case 'PageDown':
        next = this.stepped(-this.effectivePageStep);
        break;
      default:
        return;
    }
    event.preventDefault();
    this.commit(next);
  };

  /**
   * Chromium steps a focused number field on the mouse wheel, so scrolling the page over it
   * changes the number; Firefox and WebKit scroll (spec, Stage 1). Making the field read-only
   * for this one event stops the step and lets the page scroll in every engine (measured;
   * cancelling the event would stop the scroll too) (decision H).
   */
  private readonly handleWheel = (event: WheelEvent): void => {
    const input = event.currentTarget as HTMLInputElement;
    if (input.readOnly || this.shadowRoot?.activeElement !== input) return;
    input.readOnly = true;
    setTimeout(() => {
      input.readOnly = this.readOnly;
    });
  };

  /**
   * A mouse press on a button keeps focus off the button: it stays in the field, or moves there,
   * so keys follow (decision E). Touch presses keep their default (a touch screen reader focuses
   * the button; moving focus to the field would also open the on-screen keyboard).
   */
  private readonly handleButtonPointerdown = (event: PointerEvent): void => {
    if (event.button !== 0 || event.pointerType !== 'mouse' || this.isDisabled) return;
    event.preventDefault();
    this.input?.focus({ preventScroll: true });
  };

  /** A button press: one step, as a user change; announced when focus isn't in the field (F). */
  private press(direction: 1 | -1): void {
    if (this.isDisabled || this.readOnly || this.atLimit(direction)) return;
    if (!this.commit(this.stepped(direction * this.stepSize))) return;
    if (this.shadowRoot?.activeElement !== this.input) this.announce();
  }

  /**
   * Says the new value in the status region: cleared, then set a frame later, so the same
   * value twice is announced twice (Copy Button's technique, CLAUDE.md section 5).
   */
  private announce(): void {
    const status = this.renderRoot.querySelector<HTMLElement>('.status');
    if (!status) return;
    const value = this.value;
    const message = value === null ? '' : (this.valueText ?? String(value));
    status.textContent = '';
    requestAnimationFrame(() => {
      status.textContent = message;
    });
  }

  /**
   * The field's DOM order is `start`, the input, `end`, −, +: the input comes first among the
   * focusable elements, so delegated focus (`focus()`, a `<label for>`) lands on it, not on the
   * − button. The − button is drawn first (CSS `order`), at the inline start, as APG's example.
   */
  /**
   * @internal Toolbar hook (toolbar.spec.md, decision E): the spinbutton keeps Home and End (its
   * limits); the toolbar's arrows move on (a number field's caret can't be read).
   */
  [toolbarItem](): ToolbarItemHandle {
    return { keeps: ({ step }) => step === 0 };
  }

  protected override render() {
    const disabled = this.isDisabled;
    const unavailable = (direction: 1 | -1) => this.readOnly || this.atLimit(direction);
    const attr = (name: string) => this.getAttribute(name) ?? nothing;
    const button = (direction: 1 | -1) => {
      const increment = direction > 0;
      return html`<button
        part=${increment ? 'increment-button' : 'decrement-button'}
        class="field-button"
        type="button"
        tabindex="-1"
        aria-label=${
          increment
            ? (this.incrementLabel ?? this.localize.term('increase'))
            : (this.decrementLabel ?? this.localize.term('decrease'))
        }
        aria-controls="input"
        aria-disabled=${unavailable(direction) ? 'true' : 'false'}
        ?disabled=${disabled}
        ?hidden=${this.noButtons}
        @pointerdown=${this.handleButtonPointerdown}
        @click=${() => this.press(direction)}
      >
        ${increment ? plusIcon : minusIcon}
      </button>`;
    };
    return html`<div part="base">
      <label part="label" for="input" ?hidden=${!this.hasLabel && !this.label}>
        <slot name="label" @slotchange=${this.handleSlotChange}>${this.label ?? ''}</slot>
      </label>
      <div part="field" @pointerdown=${this.handleFieldPointerdown}>
        <span part="start" ?hidden=${!this.hasStart}>
          <slot name="start" @slotchange=${this.handleSlotChange}></slot>
        </span>
        <input
          part="input"
          id="input"
          type="number"
          min=${this.min ?? nothing}
          max=${this.max ?? nothing}
          step=${String(this.step)}
          .value=${live(this.fieldText)}
          ?disabled=${disabled}
          ?readonly=${this.readOnly}
          ?required=${this.required}
          placeholder=${this.placeholder || nothing}
          autocomplete=${this.autocomplete || nothing}
          aria-valuetext=${this.valueText ?? nothing}
          inputmode=${this.keyboard}
          enterkeyhint=${attr('enterkeyhint')}
          @input=${this.handleInput}
          @change=${this.handleChange}
          @keydown=${this.handleKeydown}
          @wheel=${this.handleWheel}
        />
        <span part="end" ?hidden=${!this.hasEnd}>
          <slot name="end" @slotchange=${this.handleSlotChange}></slot>
        </span>
        ${button(-1)} ${button(1)}
      </div>
      <div part="hint" ?hidden=${!this.hasHint}>
        <slot name="hint" @slotchange=${this.handleSlotChange}>${this.hint ?? ''}</slot>
      </div>
      ${this.renderError()}
      <span class="status" role="status"></span>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-spinbutton': MinnowSpinbutton;
  }
}
