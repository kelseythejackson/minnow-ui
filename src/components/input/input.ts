import { LitElement, html, nothing, svg } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { live } from 'lit/directives/live.js';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { optionalString, TextFieldMixin } from '../../internal/text-field.js';
import { caretAtEdge, toolbarItem, type ToolbarItemHandle } from '../../internal/toolbar-item.js';
import { styles } from './input.styles.js';
import { FIELD_VARIANTS, variantConverter } from '../../internal/variant.js';
import type { MinnowFieldVariant } from '../../internal/variant.js';

export type { MinnowFieldVariant } from '../../internal/variant.js';

/** The text types `minnow-input` supports (spec, Scope). */
export type MinnowInputType = 'text' | 'email' | 'url' | 'tel' | 'password' | 'search';

const TYPES: readonly MinnowInputType[] = ['text', 'email', 'url', 'tel', 'password', 'search'];

/** Unknown types read back as `text`, as on a native input. */
function toType(value: unknown): MinnowInputType {
  const type = (typeof value === 'string' ? value.toLowerCase() : '') as MinnowInputType;
  return TYPES.includes(type) ? type : 'text';
}

/** A length attribute: absent is -1, as on a native input. */
const length = {
  fromAttribute: (value: string | null) => {
    const n = value === null ? NaN : Number.parseInt(value, 10);
    return Number.isFinite(n) && n >= 0 ? n : -1;
  },
  toAttribute: (value: number) => (value >= 0 ? String(value) : null),
};

/**
 * Global attributes copied from the host to the inner input (spec, decision M). They are
 * global, so the host has them too, where they do nothing.
 */
const FORWARDED = ['inputmode', 'enterkeyhint', 'spellcheck', 'autocapitalize', 'autocorrect'];

const clearIcon = svg`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>`;
const eyeIcon = svg`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 8C3.3 4.7 5.6 3 8 3s4.7 1.7 6.5 5c-1.8 3.3-4.1 5-6.5 5S3.3 11.3 1.5 8Z"/><circle cx="8" cy="8" r="2"/></svg>`;

/**
 * A single-line text field (text, email, url, tel, password, search) that takes part in forms,
 * with its label, hint, and error message wired up. A native `<input>` in its shadow root
 * carries the role, name, description, and states. There is no WAI-ARIA APG pattern for a text
 * field; the spec lists the guidance it follows.
 *
 * @summary Input. Spec: src/components/input/input.spec.md
 *
 * @slot label - Visible label, for markup; wins over the `label` attribute. Names the field.
 * @slot hint - For markup; wins over the `hint` attribute. Instructions or format. Describes the field.
 * @slot start - Leading adornment inside the field (icon, currency symbol).
 * @slot end - Trailing adornment inside the field (unit, icon, a button).
 *
 * @attr {string} type - `text` (default), `email`, `url`, `tel`, `password`, or `search`. Other values read as `text`.
 * @attr {string} value - The initial value (`defaultValue`), restored on form reset.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {boolean} disabled - Disables the field: out of the tab order, not editable, not submitted or validated.
 * @attr {boolean} readonly - Focusable and submitted, but not editable; not validated.
 * @attr {boolean} required - The field must have a value for its form to submit.
 * @attr {number} minlength - Minimum number of characters.
 * @attr {number} maxlength - Maximum number of characters.
 * @attr {string} pattern - Regular expression the value must match.
 * @attr {string} placeholder - Example text shown while empty. Never the field's name.
 * @attr {string} autocomplete - Autofill hint (`email`, `name`, `current-password`, ...).
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the field's accessible name.
 * @attr {string} hint - The hint as plain text (instructions, what the ends mean); the `hint` slot wins over it, for markup. Describes the field.
 * @attr {string} error - Error message shown under the field and read with it; the form won't submit while it is set.
 * @attr {boolean} no-reveal - `type="password"` only: hides the show-password button.
 * @attr {string} reveal-label - Name of the show-password button. Default: the locale's `showPassword` term ("Show password" in English).
 * @attr {'outlined' | 'filled' | 'underlined'} variant - The field's look: `outlined` (default, a full border), `filled` (a raised background with a bottom edge), or `underlined` (a bottom edge only). Appearance only. Other values read as `outlined`.
 * @attr {string} clear-label - `type="search"` only: name of the clear button. Default: the locale's `clear` term ("Clear" in English).
 * @prop {HTMLFormElement | null} form - The owning form, or `null`.
 *
 * @fires {Event} change - The user committed a new value: left the field after an edit, pressed Enter, or cleared a search field. Native-shaped `Event` (bubbles, not composed).
 * @fires {Event} input - The value changed as the user typed (passes through from the inner input), or a search field was cleared.
 *
 * @csspart base - Root: label, field, hint, and error.
 * @csspart label - The `<label>` around the `label` slot.
 * @csspart field - The bordered box around the adornments, the input, and its buttons; draws the focus ring.
 * @csspart input - The native `<input>`.
 * @csspart start - Leading adornment area; hidden when empty.
 * @csspart end - Trailing adornment area; hidden when empty.
 * @csspart clear-button - `type="search"` with a value: clears it.
 * @csspart reveal-button - `type="password"`: shows or hides the password (`aria-pressed`).
 * @csspart hint - The hint text, around the `hint` slot.
 * @csspart error - The error message with its icon; shown only while there is an error.
 * @csspart error-icon - The error's icon, so the error is not shown by color alone.
 *
 * @cssprop --minnow-input-bg - Field background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-input-fg - Typed text and label. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-input-placeholder-fg - Placeholder text. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-input-border-color - Field edge (3:1 against the page). Falls back to `--minnow-color-border`.
 * @cssprop --minnow-input-border-color-hover - Field edge on hover. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-input-border-color-invalid - Field edge while an error is shown. Falls back to `--minnow-color-danger-border`.
 * @cssprop --minnow-input-border-width - Field edge width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-input-radius - Field and button corners. Without it, the field falls back to `--minnow-radius-control` and its buttons to `--minnow-radius-button`.
 * @cssprop --minnow-input-padding-inline - Field inline padding. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-input-padding-block - Field block padding. Falls back to `--minnow-space-1` (`--minnow-size-control-min` sets the height).
 * @cssprop --minnow-input-gap - Space between label, field, hint, and error, and between the field's contents. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-input-min-size - Minimum field height and button size. The field falls back to `--minnow-size-control-min` (40px), its buttons to `--minnow-target-size-min` (24 × 24).
 * @cssprop --minnow-input-font-size - Typed text; never below 16px. Falls back to `--minnow-font-size-md`.
 * @cssprop --minnow-input-icon-size - Clear, show-password, and error icons. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-input-hint-fg - Hint text and adornments. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-input-error-fg - Error text and icon. Falls back to `--minnow-color-danger-icon`.
 * @cssprop --minnow-input-bg-disabled - Disabled field background. Falls back to `--minnow-color-disabled-bg`.
 * @cssprop --minnow-input-fg-disabled - Disabled text and edge. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-input-bg-readonly - Read-only field background. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-input-button-bg-hover - Clear and show-password buttons on hover. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-input-filled-bg - `variant="filled"`: field background. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-input-underline-width - `variant="filled"` and `"underlined"`: width of the bottom edge, which carries the 3:1 boundary. Falls back to `--minnow-border-width-strong`.
 * @cssprop --minnow-input-focus-ring-color - Focus ring color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-input-focus-ring-width - Focus ring width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-input-focus-ring-offset - Focus ring offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-input')
export class MinnowInput extends TextFieldMixin(FormControlMixin(LitElement)) {
  static override styles = styles;

  /** Focus goes to the inner native input: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private typeValue: MinnowInputType = 'text';

  /** `text` (default), `email`, `url`, `tel`, `password`, or `search`; other values read as `text`. */
  @property({ reflect: true })
  get type(): MinnowInputType {
    return this.typeValue;
  }
  set type(value: MinnowInputType) {
    const old = this.typeValue;
    this.typeValue = toType(value);
    this.requestUpdate('type', old);
  }

  /** The initial value (the `value` attribute), restored on form reset (decision K). */
  @property({ attribute: 'value', converter: optionalString, reflect: true }) defaultValue = '';

  private valueValue = '';
  /** Set once the value is changed by the user or by code; until then `value` follows `defaultValue`. */
  private dirty = false;

  /** The live value. Setting it fires no events. */
  get value(): string {
    return this.dirty ? this.valueValue : this.defaultValue;
  }
  set value(value: string) {
    const old = this.value;
    this.valueValue = value === null || value === undefined ? '' : String(value);
    this.dirty = true;
    this.requestUpdate('value', old);
  }

  /** Minimum number of characters, or -1. */
  @property({ attribute: 'minlength', converter: length, reflect: true }) minLength = -1;

  /** Maximum number of characters, or -1. */
  @property({ attribute: 'maxlength', converter: length, reflect: true }) maxLength = -1;

  /** Regular expression the value must match. */
  @property({ converter: optionalString, reflect: true }) pattern = '';

  /**
   * The field's look: `outlined` (default), `filled`, or `underlined`. Appearance only; every
   * state looks the same in each. Reflects. Other values read as `outlined` and log one warning
   * per page (CLAUDE.md section 6, Variants).
   */
  @property({
    reflect: true,
    converter: variantConverter('minnow-input', FIELD_VARIANTS, 'outlined'),
  })
  variant: MinnowFieldVariant = 'outlined';

  /** `type="password"` only: hides the show-password button (decision E). */
  @property({ type: Boolean, reflect: true, attribute: 'no-reveal' }) noReveal = false;

  /** Name of the show-password button (decision E). */
  @property({ attribute: 'reveal-label' }) revealLabel?: string;

  /** `type="search"` only: name of the clear button (decision F). */
  @property({ attribute: 'clear-label' }) clearLabel?: string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** `type="password"`: the show-password toggle is on (decision E). */
  private revealed = false;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...FORWARDED];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (FORWARDED.includes(name)) this.requestUpdate();
  }

  /** The inner native input, once rendered. */
  private get input(): HTMLInputElement | null {
    return this.fieldInput;
  }

  /** @internal The element a `<minnow-tooltip>` describes (description controller). */
  [descriptionTarget](): Element | null {
    return this.input;
  }

  // Selection API, mirrored from the inner input (decision L).

  /** Selects all the text. */
  select(): void {
    this.input?.select();
  }

  /** Sets the selection, as on a native input. */
  setSelectionRange(
    start: number | null,
    end: number | null,
    direction?: 'forward' | 'backward' | 'none',
  ): void {
    this.input?.setSelectionRange(start, end, direction);
  }

  /** Replaces a range of text, as on a native input; updates `value` without events. */
  setRangeText(replacement: string, start?: number, end?: number, mode?: SelectionMode): void {
    const input = this.input;
    if (!input) return;
    if (start === undefined || end === undefined) input.setRangeText(replacement);
    else input.setRangeText(replacement, start, end, mode);
    this.value = input.value;
  }

  /** Start of the selection (or the caret position), as on a native input. */
  get selectionStart(): number | null {
    return this.input?.selectionStart ?? null;
  }
  set selectionStart(value: number | null) {
    if (this.input) this.input.selectionStart = value;
  }

  /** End of the selection, as on a native input. */
  get selectionEnd(): number | null {
    return this.input?.selectionEnd ?? null;
  }
  set selectionEnd(value: number | null) {
    if (this.input) this.input.selectionEnd = value;
  }

  /** Direction of the selection, as on a native input. */
  get selectionDirection(): 'forward' | 'backward' | 'none' | null {
    return this.input?.selectionDirection ?? null;
  }
  set selectionDirection(value: 'forward' | 'backward' | 'none' | null) {
    if (this.input) this.input.selectionDirection = value;
  }

  /** @internal Form reset: the default value, the show-password toggle off, user validity cleared. */
  override formResetCallback(): void {
    super.formResetCallback();
    this.dirty = false;
    this.valueValue = '';
    this.revealed = false;
    this.requestUpdate();
  }

  /** @internal Restores a saved value (back/forward, session restore). */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  /** The value, submitted even when empty (native). */
  protected override formValue(): FormValue {
    const value = this.value;
    return { value, state: value };
  }

  /** Copies what affects validity onto the inner input, so validity is current before a render. */
  protected override validationTarget(): HTMLInputElement | null {
    const input = this.input;
    if (!input) return null;
    if (input.value !== this.value) input.value = this.value;
    input.required = this.required;
    input.readOnly = this.readOnly;
    input.disabled = this.isDisabled;
    if (this.pattern) input.pattern = this.pattern;
    else input.removeAttribute('pattern');
    if (this.minLength >= 0) input.minLength = this.minLength;
    else input.removeAttribute('minlength');
    if (this.maxLength >= 0) input.maxLength = this.maxLength;
    else input.removeAttribute('maxlength');
    return input;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (changed.has('type') && this.type !== 'password') this.revealed = false;
  }

  protected override updated(changed: PropertyValues<this>): void {
    // The shared text field syncs the error, invalid state, and description.
    super.updated(changed);
    const input = this.input;
    if (input && this.pendingSelection) {
      const [start, end] = this.pendingSelection;
      this.pendingSelection = null;
      if (this.shadowRoot?.activeElement === input) input.setSelectionRange(start, end);
    }
  }

  private readonly handleInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    this.valueValue = input.value;
    this.dirty = true;
    this.requestUpdate('value');
  };

  /** The inner `change` stops at the shadow root; re-dispatch it on the host (decision J). */
  private readonly handleChange = (): void => {
    this.userValidity = true;
    this.requestUpdate();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  /** The caret and selection to put back after the type switch re-renders the input (E). */
  private pendingSelection: [number | null, number | null] | null = null;

  private readonly toggleReveal = (): void => {
    const input = this.input;
    if (input) this.pendingSelection = [input.selectionStart, input.selectionEnd];
    this.revealed = !this.revealed;
    this.requestUpdate();
  };

  /**
   * Keys the shadow input needs help with (spec, Keyboard): Enter submits the form (a shadow
   * input has no form owner), and Escape clears a search field in every engine.
   */
  /**
   * @internal Toolbar hook (toolbar.spec.md, decision E): the field keeps Home and End, and Left /
   * Right unless the caret is at the edge it would leave through (nothing selected).
   */
  [toolbarItem](): ToolbarItemHandle {
    return {
      keeps: ({ step }) => {
        const input = this.input;
        return step === 0 || (input !== null && !caretAtEdge(input, step));
      },
    };
  }

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (this.handleFieldEnter(event)) return;
    if (
      event.key === 'Escape' &&
      this.type === 'search' &&
      this.value !== '' &&
      !this.readOnly &&
      !this.isDisabled
    ) {
      // Consumed only when there is something to clear, so a dialog still closes on an empty
      // field. Chromium and Firefox clear natively; doing it here makes the events the same.
      event.preventDefault();
      this.clear();
    }
  };

  private readonly clear = (): void => {
    const input = this.input;
    if (!input || this.value === '') return;
    this.value = '';
    input.value = '';
    input.focus();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  protected override render() {
    const disabled = this.isDisabled;
    const showReveal = this.type === 'password' && !this.noReveal;
    const showClear = this.type === 'search' && this.value !== '' && !disabled && !this.readOnly;
    const attr = (name: string) => this.getAttribute(name) ?? nothing;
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
          type=${showReveal && this.revealed ? 'text' : this.type}
          .value=${live(this.value)}
          ?disabled=${disabled}
          ?readonly=${this.readOnly}
          ?required=${this.required}
          minlength=${this.minLength >= 0 ? this.minLength : nothing}
          maxlength=${this.maxLength >= 0 ? this.maxLength : nothing}
          pattern=${this.pattern || nothing}
          placeholder=${this.placeholder || nothing}
          autocomplete=${this.autocomplete || nothing}
          inputmode=${attr('inputmode')}
          enterkeyhint=${attr('enterkeyhint')}
          spellcheck=${attr('spellcheck')}
          autocapitalize=${attr('autocapitalize')}
          autocorrect=${attr('autocorrect')}
          @input=${this.handleInput}
          @change=${this.handleChange}
          @keydown=${this.handleKeydown}
        />
        <span part="end" ?hidden=${!this.hasEnd}>
          <slot name="end" @slotchange=${this.handleSlotChange}></slot>
        </span>
        ${
          showClear
            ? html`<button
                part="clear-button"
                class="field-button"
                type="button"
                tabindex="-1"
                aria-label=${this.clearLabel ?? this.localize.term('clear')}
                @pointerdown=${this.keepFocus}
                @click=${this.clear}
              >
                ${clearIcon}
              </button>`
            : nothing
        }
        ${
          showReveal
            ? html`<button
                part="reveal-button"
                class="field-button"
                type="button"
                aria-label=${this.revealLabel ?? this.localize.term('showPassword')}
                aria-pressed=${String(this.revealed)}
                ?disabled=${disabled}
                @pointerdown=${this.keepFocus}
                @click=${this.toggleReveal}
              >
                ${eyeIcon}
              </button>`
            : nothing
        }
      </div>
      <div part="hint" ?hidden=${!this.hasHint}>
        <slot name="hint" @slotchange=${this.handleSlotChange}>${this.hint ?? ''}</slot>
      </div>
      ${this.renderError()}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-input': MinnowInput;
  }
}
