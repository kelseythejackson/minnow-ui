import { LitElement, html, nothing } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { styleMap } from 'lit/directives/style-map.js';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import { ariaTarget } from '../../internal/describedby-controller.js';
import { LocalizeController } from '../../internal/localize.js';
import { toolbarItem, type ToolbarItemHandle } from '../../internal/toolbar-item.js';
import {
  blocksImplicitSubmission,
  optionalString,
  TextFieldMixin,
} from '../../internal/text-field.js';
import { FIELD_VARIANTS, variantConverter } from '../../internal/variant.js';
import type { MinnowFieldVariant } from '../../internal/variant.js';
import { styles } from './textarea.styles.js';

export type { MinnowFieldVariant } from '../../internal/variant.js';

/** How the field sizes itself (decision C). */
export type MinnowTextareaResize = 'auto' | 'vertical' | 'none';

const RESIZES: readonly MinnowTextareaResize[] = ['auto', 'vertical', 'none'];

/** Unknown values read back as `auto`, the default. */
function toResize(value: unknown): MinnowTextareaResize {
  const resize = (typeof value === 'string' ? value.toLowerCase() : '') as MinnowTextareaResize;
  return RESIZES.includes(resize) ? resize : 'auto';
}

/** The count's text in its three forms (decision B), as `countFormatter` returns it. */
export interface MinnowTextareaCountText {
  /** Shown under the field ("120 / 500"). */
  visible: string;
  /** Part of the field's description, read on focus ("120 of 500 characters"). */
  described: string;
  /** Announced near the limit ("20 characters left"). */
  announced: string;
}

/** Overrides the count's text for one field (decision G). `left` is `max - count`. */
export type MinnowTextareaCountFormatter = (
  count: number,
  max: number,
  left: number,
) => MinnowTextareaCountText;

/**
 * Package-internal test hook: speaks the pending count announcement at once (as Combobox's
 * `statusTick`), so tests don't wait for the pause.
 */
export const statusTick = Symbol('minnow.textarea.statusTick');

/** How long typing must pause before the count is announced (decision B; Combobox's delay). */
export const STATUS_DELAY = 1000;

/** The share of the limit left at or under which the count is announced (decision B). */
const ANNOUNCE_SHARE = 0.1;

/** A length attribute: absent is -1, as on a native textarea. */
const length = {
  fromAttribute: (value: string | null) => {
    const n = value === null ? NaN : Number.parseInt(value, 10);
    return Number.isFinite(n) && n >= 0 ? n : -1;
  },
  toAttribute: (value: number) => (value >= 0 ? String(value) : null),
};

/** `rows`: a positive integer, else the default 3 (native). */
const rowsConverter = {
  fromAttribute: (value: string | null) => {
    const n = value === null ? NaN : Number.parseInt(value, 10);
    return Number.isFinite(n) && n > 0 ? n : 3;
  },
  toAttribute: (value: number) => String(value),
};

/** `max-rows`: a positive integer, else no limit. */
const maxRowsConverter = {
  fromAttribute: (value: string | null) => {
    const n = value === null ? NaN : Number.parseInt(value, 10);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  },
  toAttribute: (value: number | undefined) => (value === undefined ? null : String(value)),
};

/**
 * Global attributes copied from the host to the inner textarea. They are global, so the host has
 * them too, where they do nothing.
 */
const FORWARDED = ['inputmode', 'enterkeyhint', 'spellcheck', 'autocapitalize', 'autocorrect'];

/**
 * A multi-line text field that takes part in forms, with its label, hint, error message, and an
 * optional character count wired up, growing with its content. A native `<textarea>` in its shadow
 * root carries the role, name, description, and states. There is no WAI-ARIA APG pattern for a
 * text field; the spec lists the guidance it follows.
 *
 * @summary Textarea. Spec: src/components/textarea/textarea.spec.md
 *
 * @slot label - Visible label, for markup; wins over the `label` attribute. Names the field.
 * @slot hint - For markup; wins over the `hint` attribute. Instructions or format. Describes the field.
 * @slot start - Leading adornment beside the first line (an icon).
 * @slot end - Trailing adornment beside the first line (an icon, a button).
 *
 * @attr {string} value - The initial value (`defaultValue`), restored on form reset. Text content is ignored.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {boolean} disabled - Disables the field: out of the tab order, not editable, not submitted or validated.
 * @attr {boolean} readonly - Focusable and submitted, but not editable; not validated.
 * @attr {boolean} required - The field must have a value for its form to submit.
 * @attr {number} minlength - Minimum number of characters (UTF-16 code units, as native).
 * @attr {number} maxlength - Maximum number of characters (UTF-16 code units, as native); shows the count.
 * @attr {number} rows - Lines tall; the minimum while growing. Default 3.
 * @attr {number} max-rows - `resize="auto"`: lines before the field stops growing and scrolls. Default: no limit.
 * @attr {'auto' | 'vertical' | 'none'} resize - `auto` (default) grows with the content; `vertical` adds a resize handle; `none` is fixed. Other values read as `auto`.
 * @attr {boolean} hide-count - Hides the character count `maxlength` shows.
 * @attr {string} placeholder - Example text shown while empty. Never the field's name.
 * @attr {string} autocomplete - Autofill hint.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the field's accessible name.
 * @attr {string} hint - The hint as plain text; the `hint` slot wins over it, for markup. Describes the field.
 * @attr {string} error - Error message shown under the field and read with it; the form won't submit while it is set.
 * @attr {'outlined' | 'filled' | 'underlined'} variant - The field's look: `outlined` (default, a full border), `filled` (a raised background with a bottom edge), or `underlined` (a bottom edge only). Appearance only. Other values read as `outlined`.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`.
 * @prop {(count: number, max: number, left: number) => MinnowTextareaCountText} countFormatter - The count's text: `{ visible, described, announced }`. Default: "120 / 500", then the locale's `characterCount` ("120 of 500 characters" in English) and `charactersLeft` ("20 characters left") terms.
 *
 * @fires {Event} change - The user committed a new value: left the field after an edit. Native-shaped `Event` (bubbles, not composed).
 * @fires {Event} input - The value changed as the user typed (passes through from the inner textarea).
 *
 * @csspart base - Root: label, field, hint, count, and error.
 * @csspart label - The `<label>` around the `label` slot.
 * @csspart field - The bordered box around the adornments and the textarea; draws the focus ring.
 * @csspart input - The native `<textarea>`.
 * @csspart start - Leading adornment area; hidden when empty.
 * @csspart end - Trailing adornment area; hidden when empty.
 * @csspart hint - The hint text, around the `hint` slot.
 * @csspart count - The character count ("120 / 500"); shown while `maxlength` is set and `hide-count` is not. Left to right in every direction ("120 / 500", not "500 / 120"), unless `countFormatter` sets the text. Its visible text is hidden from screen readers, which read the described form ("120 of 500 characters") instead.
 * @csspart status - The visually hidden live region that announces the count near the limit ("20 characters left").
 * @csspart error - The error message with its icon; shown only while there is an error.
 * @csspart error-icon - The error's icon, so the error is not shown by color alone.
 *
 * @cssprop --minnow-textarea-bg - Field background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-textarea-fg - Typed text and label. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-textarea-placeholder-fg - Placeholder text. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-textarea-border-color - Field edge (3:1 against the page). Falls back to `--minnow-color-border`.
 * @cssprop --minnow-textarea-border-color-hover - Field edge on hover. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-textarea-border-color-invalid - Field edge while an error is shown. Falls back to `--minnow-color-danger-border`.
 * @cssprop --minnow-textarea-border-width - Field edge width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-textarea-radius - Field corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-textarea-padding-inline - Field inline padding. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-textarea-padding-block - Field block padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-textarea-gap - Space between label, field, hint, count, and error. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-textarea-min-size - Minimum field height and button size. The field falls back to `--minnow-size-control-min` (40px), its buttons to `--minnow-target-size-min` (24 × 24).
 * @cssprop --minnow-textarea-font-size - Typed text; never below 16px. Falls back to `--minnow-font-size-md`.
 * @cssprop --minnow-textarea-icon-size - Error icon. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-textarea-hint-fg - Hint text and adornments. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-textarea-error-fg - Error text and icon. Falls back to `--minnow-color-danger-icon`.
 * @cssprop --minnow-textarea-bg-disabled - Disabled field background. Falls back to `--minnow-color-disabled-bg`.
 * @cssprop --minnow-textarea-fg-disabled - Disabled text and edge. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-textarea-bg-readonly - Read-only field background. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-textarea-filled-bg - `variant="filled"`: field background. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-textarea-underline-width - `variant="filled"` and `"underlined"`: width of the bottom edge. Falls back to `--minnow-border-width-strong`.
 * @cssprop --minnow-textarea-count-fg - The count. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-textarea-count-fg-limit - The count at the limit. Falls back to `--minnow-color-danger-icon`.
 * @cssprop --minnow-textarea-max-block-size - `resize="auto"`: a height cap in length units, for when `max-rows` isn't set (`max-rows` wins). Falls back to `none`.
 * @cssprop --minnow-textarea-count-font-size - The count's text size. Falls back to `--minnow-type-body-sm-font-size`.
 * @cssprop --minnow-textarea-count-line-height - The count's line height. Falls back to `--minnow-type-body-sm-line-height`.
 * @cssprop --minnow-textarea-count-font-weight - The count's weight. Falls back to `--minnow-type-body-sm-font-weight`.
 * @cssprop --minnow-textarea-count-letter-spacing - The count's letter spacing. Falls back to `--minnow-type-body-sm-letter-spacing`.
 * @cssprop --minnow-textarea-focus-ring-color - Focus ring color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-textarea-focus-ring-width - Focus ring width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-textarea-focus-ring-offset - Focus ring offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-textarea')
export class MinnowTextarea extends TextFieldMixin(FormControlMixin(LitElement)) {
  static override styles = styles;

  /** Focus goes to the inner native textarea: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /** The initial value (the `value` attribute), restored on form reset (decision F). */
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

  /** Minimum number of characters (UTF-16 code units), or -1. */
  @property({ attribute: 'minlength', converter: length, reflect: true }) minLength = -1;

  /** Maximum number of characters (UTF-16 code units), or -1. Shows the count (decision B). */
  @property({ attribute: 'maxlength', converter: length, reflect: true }) maxLength = -1;

  /** Lines tall; the minimum while growing (decision C). */
  @property({ converter: rowsConverter, reflect: true }) rows = 3;

  /** `resize="auto"`: lines before the field scrolls, or `undefined` for no limit (decision C). */
  @property({ attribute: 'max-rows', converter: maxRowsConverter, reflect: true })
  maxRows?: number;

  private resizeValue: MinnowTextareaResize = 'auto';

  /** `auto` (default) grows with the content, `vertical` adds a handle, `none` is fixed (C). */
  @property({ reflect: true })
  get resize(): MinnowTextareaResize {
    return this.resizeValue;
  }
  set resize(value: MinnowTextareaResize) {
    const old = this.resizeValue;
    this.resizeValue = toResize(value);
    this.requestUpdate('resize', old);
  }

  /** Hides the character count that `maxlength` shows (decision B). */
  @property({ type: Boolean, reflect: true, attribute: 'hide-count' }) hideCount = false;

  /**
   * Overrides the count's text for this field (decision G). Unset, the count uses the locale's
   * `characterCount` and `charactersLeft` terms ("120 of 500 characters", "20 characters left").
   */
  @property({ attribute: false }) countFormatter?: MinnowTextareaCountFormatter;

  /**
   * The field's look: `outlined` (default), `filled`, or `underlined`. Appearance only. Reflects.
   * Other values read as `outlined` and log one warning per page (CLAUDE.md section 6, Variants).
   */
  @property({
    reflect: true,
    converter: variantConverter('minnow-textarea', FIELD_VARIANTS, 'outlined'),
  })
  variant: MinnowFieldVariant = 'outlined';

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** The announced count (decision B), and the timer that sets it after typing pauses. */
  private statusText = '';
  private statusTimer: ReturnType<typeof setTimeout> | undefined;

  /**
   * @internal A native `<textarea>` doesn't block implicit submission, so a form with one Input
   * and a Textarea still submits on Enter in the Input.
   */
  override get [blocksImplicitSubmission](): boolean {
    return false;
  }

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...FORWARDED];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (FORWARDED.includes(name)) this.requestUpdate();
  }

  /** The inner native textarea, once rendered. */
  private get textarea(): HTMLTextAreaElement | null {
    const field = this.nativeField;
    return field instanceof HTMLTextAreaElement ? field : null;
  }

  /** Whether the count is shown: `maxlength` is set and `hide-count` is not (decision B). */
  private get showCount(): boolean {
    return this.maxLength >= 0 && !this.hideCount;
  }

  /** The count's three texts (decision B): `countFormatter`, else "120 / 500" and the terms. */
  private countText(): MinnowTextareaCountText {
    const count = this.value.length;
    const max = this.maxLength;
    const left = Math.max(0, max - count);
    if (this.countFormatter) return this.countFormatter(count, max, left);
    return {
      visible: `${count} / ${max}`,
      described: this.localize.term('characterCount', count, max),
      announced: this.localize.term('charactersLeft', left),
    };
  }

  /** @internal The element a `<minnow-tooltip>` describes (description controller). */
  [ariaTarget](): Element | null {
    return this.textarea;
  }

  /**
   * @internal Toolbar hook (toolbar.spec.md, decision E): the textarea keeps every key, as a
   * native `<textarea>` does in a toolbar (its arrows move between lines and characters).
   */
  [toolbarItem](): ToolbarItemHandle {
    return { keeps: () => true };
  }

  /** The count's described form, read between the hint and the error (decision B). */
  protected override extraDescription(): Array<[HTMLElement | null, boolean]> {
    const described = this.renderRoot.querySelector<HTMLElement>('[part="count"] [data-described]');
    return [[described, this.showCount]];
  }

  // Selection API, mirrored from the inner textarea (as Input).

  /** Selects all the text. */
  select(): void {
    this.textarea?.select();
  }

  /** Sets the selection, as on a native textarea. */
  setSelectionRange(
    start: number | null,
    end: number | null,
    direction?: 'forward' | 'backward' | 'none',
  ): void {
    this.textarea?.setSelectionRange(start, end, direction);
  }

  /** Replaces a range of text, as on a native textarea; updates `value` without events. */
  setRangeText(replacement: string, start?: number, end?: number, mode?: SelectionMode): void {
    const textarea = this.textarea;
    if (!textarea) return;
    if (start === undefined || end === undefined) textarea.setRangeText(replacement);
    else textarea.setRangeText(replacement, start, end, mode);
    this.value = textarea.value;
  }

  /** Start of the selection (or the caret position), as on a native textarea. */
  get selectionStart(): number | null {
    return this.textarea?.selectionStart ?? null;
  }
  set selectionStart(value: number | null) {
    if (this.textarea) this.textarea.selectionStart = value ?? 0;
  }

  /** End of the selection, as on a native textarea. */
  get selectionEnd(): number | null {
    return this.textarea?.selectionEnd ?? null;
  }
  set selectionEnd(value: number | null) {
    if (this.textarea) this.textarea.selectionEnd = value ?? 0;
  }

  /** Direction of the selection, as on a native textarea. */
  get selectionDirection(): 'forward' | 'backward' | 'none' | null {
    return this.textarea?.selectionDirection ?? null;
  }
  set selectionDirection(value: 'forward' | 'backward' | 'none' | null) {
    if (this.textarea && value) this.textarea.selectionDirection = value;
  }

  /** @internal Form reset: the default value, user validity cleared. */
  override formResetCallback(): void {
    super.formResetCallback();
    this.dirty = false;
    this.valueValue = '';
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

  /** Copies what affects validity onto the inner textarea, so validity is current before a render. */
  protected override validationTarget(): HTMLTextAreaElement | null {
    const textarea = this.textarea;
    if (!textarea) return null;
    if (textarea.value !== this.value) textarea.value = this.value;
    textarea.required = this.required;
    textarea.readOnly = this.readOnly;
    textarea.disabled = this.isDisabled;
    if (this.minLength >= 0) textarea.minLength = this.minLength;
    else textarea.removeAttribute('minlength');
    if (this.maxLength >= 0) textarea.maxLength = this.maxLength;
    else textarea.removeAttribute('maxlength');
    return textarea;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.statusTimer);
  }

  /** Sets the status a frame after clearing it, so a repeat is announced (Copy Button's rule). */
  private setStatus(text: string): void {
    this.statusText = '';
    this.requestUpdate();
    if (text === '') return;
    requestAnimationFrame(() => {
      this.statusText = text;
      this.requestUpdate();
    });
  }

  /** Whether the count is near enough the limit to announce: 10% or less left (decision B). */
  private get nearLimit(): boolean {
    return this.showCount && this.maxLength - this.value.length <= this.maxLength * ANNOUNCE_SHARE;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.setCustomState('at-limit', this.maxLength >= 0 && this.value.length >= this.maxLength);
  }

  /** After typing pauses, announces what's left when near the limit (decision B). */
  private scheduleStatus(): void {
    clearTimeout(this.statusTimer);
    this.statusTimer = setTimeout(() => {
      if (!this.matches(':focus-within') || !this.nearLimit) return;
      this.setStatus(this.countText().announced);
    }, STATUS_DELAY);
  }

  /** @internal Test hook: speaks the pending status now instead of after the delay. */
  [statusTick](): void {
    clearTimeout(this.statusTimer);
    if (this.nearLimit) {
      this.statusText = this.countText().announced;
      this.requestUpdate();
    }
  }

  private readonly handleInput = (event: Event): void => {
    this.valueValue = (event.target as HTMLTextAreaElement).value;
    this.dirty = true;
    this.requestUpdate('value');
    if (this.showCount) this.scheduleStatus();
  };

  /** Leaving the field cancels a pending announcement and empties the region. */
  private readonly handleBlur = (): void => {
    clearTimeout(this.statusTimer);
    if (this.statusText) this.setStatus('');
  };

  /** The inner `change` stops at the shadow root; re-dispatch it on the host (decision H). */
  private readonly handleChange = (): void => {
    this.userValidity = true;
    this.requestUpdate();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  protected override render() {
    const attr = (name: string) => this.getAttribute(name) ?? nothing;
    const showCount = this.showCount;
    const count = showCount ? this.countText() : null;
    return html`<div part="base">
      <label part="label" for="input" ?hidden=${!this.hasLabel && !this.label}>
        <slot name="label" @slotchange=${this.handleSlotChange}>${this.label ?? ''}</slot>
      </label>
      <div part="field" @pointerdown=${this.handleFieldPointerdown}>
        <span part="start" ?hidden=${!this.hasStart}>
          <slot name="start" @slotchange=${this.handleSlotChange}></slot>
        </span>
        <textarea
          part="input"
          id="input"
          rows=${this.rows}
          style=${styleMap({
            '--_rows': String(this.rows),
            '--_max-rows-size': this.maxRows === undefined ? undefined : `${this.maxRows}lh`,
          })}
          .value=${live(this.value)}
          ?disabled=${this.isDisabled}
          ?readonly=${this.readOnly}
          ?required=${this.required}
          minlength=${this.minLength >= 0 ? this.minLength : nothing}
          maxlength=${this.maxLength >= 0 ? this.maxLength : nothing}
          placeholder=${this.placeholder || nothing}
          autocomplete=${this.autocomplete || nothing}
          inputmode=${attr('inputmode')}
          enterkeyhint=${attr('enterkeyhint')}
          spellcheck=${attr('spellcheck')}
          autocapitalize=${attr('autocapitalize')}
          autocorrect=${attr('autocorrect')}
          @input=${this.handleInput}
          @change=${this.handleChange}
          @blur=${this.handleBlur}
        ></textarea>
        <span part="end" ?hidden=${!this.hasEnd}>
          <slot name="end" @slotchange=${this.handleSlotChange}></slot>
        </span>
      </div>
      <div style="display:flex; justify-content: space-between;">
        <span part="hint" ?hidden=${!this.hasHint}>
          <slot name="hint" @slotchange=${this.handleSlotChange}>${this.hint ?? ''}</slot>
        </span>
        <span part="count" ?hidden=${!showCount} @pointerdown=${this.handleFieldPointerdown}>
          <span aria-hidden="true" dir=${this.countFormatter ? nothing : 'ltr'}
            >${count?.visible ?? ''}</span
          ><span class="visually-hidden" data-described>${count?.described ?? ''}</span>
        </span>
      </div>

      ${this.renderError()}
      <div part="status" role="status">${this.statusText}</div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-textarea': MinnowTextarea;
  }
}
