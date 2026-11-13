import { LitElement, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import type { PropertyValues } from 'lit';
import { FormControlMixin } from '../../internal/form-control.js';
import { styles } from './checkbox.styles.js';

/**
 * A checkbox with checked, unchecked, and mixed (indeterminate) states that takes part in
 * forms. Implements the WAI-ARIA APG Checkbox pattern with a native `<input type="checkbox">`
 * in its shadow root.
 *
 * @summary Checkbox. Spec: src/components/checkbox/checkbox.spec.md
 *
 * @slot - Label text. Names the checkbox; clicking it toggles the checkbox.
 *
 * @attr {boolean} checked - Initial checked state (`defaultChecked`), restored on form reset. The live state is the `checked` property.
 * @attr {boolean} indeterminate - Shows the mixed state. Not reflected: the property changes without changing the attribute.
 * @attr {boolean} disabled - Disables the checkbox: removes it from the tab order, blocks activation, and leaves it out of the form data and validation.
 * @attr {boolean} required - The checkbox must be checked for its form to submit.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {string} value - Value submitted with `name` when checked. Defaults to `on`.
 * @attr {string} label - Accessible name when there is no visible label text.
 * @prop {boolean} disabled - Disables the checkbox: removes it from the tab order, blocks activation, and leaves it out of the form data and validation.
 * @prop {string} name - Form field name. Nothing is submitted while it is empty.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`. Use the `form` attribute to associate with a form by ID.
 *
 * @fires change - The user toggled the checkbox. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - The `<label>` that wraps the box and the label text; the pointer target.
 * @csspart control - The native `<input type="checkbox">`, drawn as the box.
 * @csspart indicator - The checkmark or dash drawn over the box.
 * @csspart label - Container for the default slot.
 *
 * @cssprop --minnow-checkbox-size - Box inline and block size. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-checkbox-radius - Box corner radius. Falls back to `--minnow-radius-sm`.
 * @cssprop --minnow-checkbox-border-width - Box border width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-checkbox-border-color - Box border when unchecked. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-checkbox-border-color-hover - Box border when unchecked, on hover. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-checkbox-bg - Box background when unchecked. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-checkbox-bg-checked - Box background and border when checked or indeterminate. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-checkbox-bg-checked-hover - Box background and border when checked or indeterminate, on hover. Falls back to `--minnow-color-action-bg-hover`.
 * @cssprop --minnow-checkbox-indicator-color - Checkmark and dash. Falls back to `--minnow-color-action-fg`.
 * @cssprop --minnow-checkbox-fg - Label text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-checkbox-border-color-disabled - Box border when disabled. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-checkbox-bg-disabled - Box background when disabled. Falls back to `--minnow-color-disabled-bg`.
 * @cssprop --minnow-checkbox-fg-disabled - Label text and indicator when disabled. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-checkbox-gap - Space between the box and the label. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-checkbox-min-size - Minimum block and inline size of `base` (24×24 CSS px target). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-checkbox-focus-ring-color - Focus outline color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-checkbox-focus-ring-width - Focus outline width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-checkbox-focus-ring-offset - Focus outline offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-checkbox')
export class MinnowCheckbox extends FormControlMixin(LitElement) {
  static override styles = styles;

  /** Focus goes to the inner native input: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private checkedValue = false;
  private indeterminateValue = false;

  /** `checked` changed in code and the inner input has not been re-rendered yet. */
  private checkedPendingRender = false;
  private indeterminatePendingRender = false;

  /**
   * Set once the live state has been changed by the user or by script. From then on, the
   * `checked` attribute no longer changes `checked` (native dirty checkedness flag).
   */
  private checkedDirty = false;

  /**
   * Live checked state. Starts from `defaultChecked`; has no attribute (the `checked`
   * attribute sets `defaultChecked`, as natively).
   */
  @property({ attribute: false })
  get checked(): boolean {
    // Once rendered, the inner input is the source of truth unless code has set a value it
    // has not received yet. So during a click, every listener (even a capture listener on
    // the document) sees the toggled state, and a cancelled click reverts it, as natively.
    const input = this.input;
    return input && !this.checkedPendingRender ? input.checked : this.checkedValue;
  }
  set checked(value: boolean) {
    const old = this.checked;
    this.checkedValue = Boolean(value);
    this.checkedDirty = true;
    this.checkedPendingRender = true;
    this.requestUpdate('checked', old);
    // Always render, even when the value equals what the input shows, so the pending flag
    // is cleared in updated() and the getter reads the input again.
    this.requestUpdate();
    // Form value and validity are current at once, as natively (e.g. before requestSubmit()).
    this.syncFormState();
  }

  private defaultCheckedValue = false;

  /**
   * Initial checked state, restored on form reset. Set by the `checked` attribute. Until the
   * state is dirty, `checked` follows it at once (native).
   */
  @property({ type: Boolean, attribute: 'checked', reflect: true })
  get defaultChecked(): boolean {
    return this.defaultCheckedValue;
  }
  set defaultChecked(value: boolean) {
    const old = this.defaultCheckedValue;
    this.defaultCheckedValue = Boolean(value);
    this.requestUpdate('defaultChecked', old);
    if (!this.checkedDirty) this.applyDefaultChecked();
  }

  /** Shows the mixed state. Cleared when the user toggles. Not submitted and not reset. */
  @property({ type: Boolean })
  get indeterminate(): boolean {
    const input = this.input;
    return input && !this.indeterminatePendingRender
      ? input.indeterminate
      : this.indeterminateValue;
  }
  set indeterminate(value: boolean) {
    const old = this.indeterminate;
    this.indeterminateValue = Boolean(value);
    this.indeterminatePendingRender = true;
    this.requestUpdate('indeterminate', old);
    this.requestUpdate();
  }

  /** The checkbox must be checked for its form to submit. */
  @property({ type: Boolean, reflect: true }) required = false;

  /** Value submitted with `name` when checked. */
  @property({ reflect: true }) value = 'on';

  /** Accessible name when there is no visible label text. */
  @property() label?: string;

  /** The inner native checkbox, once rendered. */
  private get input(): HTMLInputElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement>('[part="control"]') ?? null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Capture phase, after the mixin's disabled check (registered first).
    this.addEventListener('click', this.forwardHostClick, { capture: true });
  }

  protected override updated(changed: PropertyValues<this>): void {
    this.checkedPendingRender = false;
    this.indeterminatePendingRender = false;
    super.updated(changed);
    this.setCustomState('checked', this.checked);
    this.setCustomState('indeterminate', this.indeterminate);
  }

  /**
   * @internal Form reset: back to `defaultChecked`, and the `checked` attribute applies again.
   * `indeterminate` is not reset (native).
   */
  override formResetCallback(): void {
    this.checkedDirty = false;
    this.applyDefaultChecked();
  }

  /** Sets the live state to the default without marking it dirty (attribute change, reset). */
  private applyDefaultChecked(): void {
    const old = this.checked;
    this.checkedValue = this.defaultCheckedValue;
    this.checkedPendingRender = true;
    this.requestUpdate('checked', old);
    // Always render, even when the value equals what the input shows, so the pending flag
    // is cleared in updated() and the getter reads the input again.
    this.requestUpdate();
    this.syncFormState();
  }

  /** @internal Back/forward and autofill restore the saved checkedness (native). */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    this.checked = state === 'on';
  }

  /** Submits `name=value` only when checked; the restore state records checkedness. */
  protected override formValue() {
    return this.checked ? { value: this.value, state: 'on' } : { value: null, state: 'off' };
  }

  /**
   * Copies the state that affects validity onto the inner input first, so validity is
   * current even before the next render (e.g. `el.checked = true; el.checkValidity()`).
   * `checked` is copied only when code changed it: during a user click the input already
   * holds the new state, and copying the old one would undo the toggle.
   */
  protected override validationTarget(): HTMLInputElement | null {
    const input = this.input;
    if (!input) return null;
    if (this.checkedPendingRender) input.checked = this.checked;
    input.required = this.required;
    return input;
  }

  /**
   * A click aimed at the host itself (an external `<label for>`, `host.click()`, or a click
   * on bare slotted text) does not reach the inner input. Replace it with a click on the
   * input, which toggles natively and reaches host listeners once (spec, decision D).
   */
  private readonly forwardHostClick = (event: MouseEvent): void => {
    if (event.composedPath()[0] !== this) return;
    event.stopImmediatePropagation();
    this.input?.click();
  };

  /**
   * Shadow content other than the input (the label text, the indicator) gets its own click
   * before the label re-dispatches it to the input. Stop that first click at the label, so
   * host listeners see one click per activation, like a native checkbox.
   */
  private readonly handleLabelClick = (event: MouseEvent): void => {
    if (event.composedPath()[0] !== this.input) event.stopPropagation();
  };

  /** User toggle (click, Space, label): `input` fires after the native state changed. */
  private readonly handleInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    this.checked = input.checked;
    this.indeterminate = input.indeterminate;
  };

  /** The native `change` is not composed and stops at the shadow root; re-fire it on the host. */
  private readonly handleChange = (): void => {
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  override render() {
    // The input has no name, value, or form owner in the shadow root; the host reports value
    // and validity through ElementInternals (src/internal/form-control.ts).
    return html`
      <label part="base" @click=${this.handleLabelClick}>
        <input
          part="control"
          type="checkbox"
          .checked=${live(this.checked)}
          .indeterminate=${live(this.indeterminate)}
          ?disabled=${this.isDisabled}
          ?required=${this.required}
          aria-label=${this.label || nothing}
          @input=${this.handleInput}
          @change=${this.handleChange}
        />
        <span part="indicator" aria-hidden="true">
          <svg
            viewBox="0 0 16 16"
            focusable="false"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline class="check" points="3.5 8.5 6.5 11.5 12.5 4.5"></polyline>
            <line class="dash" x1="4" y1="8" x2="12" y2="8"></line>
          </svg>
        </span>
        <span part="label"><slot></slot></span>
      </label>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-checkbox': MinnowCheckbox;
  }
}
