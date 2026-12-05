import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import type { PropertyValues } from 'lit';
import { CheckedStateMixin } from '../../internal/checked-state.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { styles } from './checkbox.styles.js';

/**
 * A checkbox with checked, unchecked, and mixed (indeterminate) states that takes part in
 * forms. Implements the WAI-ARIA APG Checkbox pattern with a native `<input type="checkbox">`
 * in its shadow root.
 *
 * @summary Checkbox. Spec: src/components/checkbox/checkbox.spec.md
 *
 * @slot - Label, for markup; wins over the `label` attribute. Names the checkbox; clicking it toggles the checkbox.
 *
 * @attr {boolean} indeterminate - Shows the mixed state. Not reflected: the property changes without changing the attribute.
 * @attr {boolean} disabled - Disables the checkbox: removes it from the tab order, blocks activation, and leaves it out of the form data and validation.
 * @attr {boolean} required - The checkbox must be checked for its form to submit.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {string} label - The visible label as plain text; the default slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the checkbox's accessible name.
 * @prop {boolean} required - The checkbox must be checked for its form to submit.
 * @prop {boolean} disabled - Disables the checkbox: removes it from the tab order, blocks activation, and leaves it out of the form data and validation.
 * @prop {string} name - Form field name. Nothing is submitted while it is empty.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`. Use the `form` attribute to associate with a form by ID.
 *
 * @fires {Event} change - The user toggled the checkbox. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - The `<label>` that wraps the box and the label text; the pointer target.
 * @csspart control - The native `<input type="checkbox">`, drawn as the box.
 * @csspart indicator - The checkmark or dash drawn over the box.
 * @csspart label - Container for the default slot.
 *
 * @cssprop --minnow-checkbox-size - Box inline and block size. Falls back to `--minnow-size-check` (18px).
 * @cssprop --minnow-checkbox-radius - Box corner radius. Falls back to `--minnow-radius-box`.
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
export class MinnowCheckbox extends CheckedStateMixin(LitElement) {
  static override styles = styles;

  /** Focus goes to the inner native input: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // `checked`, `defaultChecked` (the `checked` attribute), the dirty flag, `required`,
  // `value`, the form value, reset, and restore come from CheckedStateMixin
  // (src/internal/checked-state.ts). This class adds the inner native input.

  private indeterminateValue = false;
  private indeterminatePendingRender = false;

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

  /**
   * The visible label as plain text; the default slot, for markup, wins over it (CLAUDE.md section 6,
   * Labels). It is the slot's fallback content.
   */
  @property() label?: string;

  /** Hides the label visually; it stays the accessible name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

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
    this.indeterminatePendingRender = false;
    super.updated(changed);
    this.setCustomState('indeterminate', this.indeterminate);
  }

  /**
   * Once rendered, the inner input is the source of truth unless code has set a value it has
   * not received yet. So during a click, every listener (even a capture listener on the
   * document) sees the toggled state, and a cancelled click reverts it, as natively.
   * (`indeterminate` is not reset on form reset: native.)
   */
  protected override liveChecked(): boolean | null {
    return this.input?.checked ?? null;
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

  /**
   * @internal Package-internal hook for the description controller
   * (src/internal/describedby-controller.ts): descriptions such as a `minnow-tooltip` attach to
   * the inner native checkbox, which is the element with the checkbox role.
   */
  [descriptionTarget](): Element | null {
    return this.input;
  }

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
        <span part="label"><slot>${this.label ?? ''}</slot></span>
      </label>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-checkbox': MinnowCheckbox;
  }
}
