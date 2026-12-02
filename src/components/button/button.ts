import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { FormAssociatedMixin } from '../../internal/form-associated.js';
import { resetForm, submitForm } from '../../internal/form-actions.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { styles } from './button.styles.js';

/** Values accepted by `MinnowButton.type`. */
export type MinnowButtonType = 'submit' | 'reset' | 'button';

/** Detail of the `minnow-toggle` event. */
export interface MinnowToggleEventDetail {
  pressed: boolean;
}

/**
 * A button that performs an action, submits or resets a form, or toggles a pressed state.
 * Implements the WAI-ARIA APG Button pattern with a native `<button>` in its shadow root.
 *
 * @summary Button. Spec: src/components/button/button.spec.md
 *
 * @slot - Button label. Main source of the accessible name.
 * @slot start - Leading adornment, e.g. an icon. Give decorative icons `aria-hidden="true"`.
 * @slot end - Trailing adornment, e.g. an icon or count.
 *
 * @attr {boolean} disabled - Disables the button: removes it from the tab order and blocks activation.
 * @attr {string} name - Name sent with the form data when this button submits the form.
 * @prop {boolean} disabled - Disables the button: removes it from the tab order and blocks activation.
 * @prop {string} name - Name sent with the form data when this button submits the form.
 * @prop {HTMLFormElement | null} form - The form this button belongs to, or `null`.
 *
 * @fires {CustomEvent<MinnowToggleEventDetail>} minnow-toggle - The user toggled a `toggle` button. `detail: { pressed: boolean }`.
 *
 * @csspart base - The native `<button>`.
 * @csspart start - Container for the `start` slot.
 * @csspart label - Container for the default slot.
 * @csspart end - Container for the `end` slot.
 *
 * @cssprop --minnow-button-bg - Background. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-button-bg-hover - Background on hover. Falls back to `--minnow-color-action-bg-hover`.
 * @cssprop --minnow-button-bg-active - Background while being pressed (`:active`). Falls back to `--minnow-color-action-bg-pressed`.
 * @cssprop --minnow-button-bg-pressed - Background of a pressed toggle. Falls back to `--minnow-color-action-bg-pressed`.
 * @cssprop --minnow-button-fg - Text and `currentColor` icon color. Falls back to `--minnow-color-action-fg`.
 * @cssprop --minnow-button-bg-disabled - Background when disabled. Falls back to `--minnow-color-disabled-bg`.
 * @cssprop --minnow-button-fg-disabled - Text color when disabled. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-button-padding-block - Block padding. Falls back to `--minnow-space-1` (`--minnow-size-control-min` sets the height).
 * @cssprop --minnow-button-padding-inline - Inline padding. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-button-gap - Space between `start`, label, and `end`. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-button-radius - Corner radius. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-button-font-weight - Label weight. Falls back to `--minnow-font-weight-strong`.
 * @cssprop --minnow-button-border-width - Border width; also the pressed ring width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-button-border-color - Border color. Transparent by default; `ButtonBorder` in forced colors.
 * @cssprop --minnow-button-border-color-pressed - Inner ring color of a pressed toggle. Falls back to `--minnow-color-action-fg`.
 * @cssprop --minnow-button-focus-ring-color - Focus outline color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-button-focus-ring-width - Focus outline width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-button-focus-ring-offset - Focus outline offset. Falls back to `--minnow-focus-ring-offset`.
 * @cssprop --minnow-button-min-size - Minimum block and inline size. Falls back to `--minnow-size-control-min` (40px; never set it below the 24px target, `--minnow-target-size-min`).
 * @cssprop --minnow-button-shadow - The key's edge and top highlight. Falls back to `--minnow-shadow-control`; none in forced colors.
 * @cssprop --minnow-button-shadow-active - The collapsed edge while pressed, and on a pressed toggle. Falls back to `--minnow-shadow-control-pressed`.
 */
@customElement('minnow-button')
export class MinnowButton extends FormAssociatedMixin(LitElement) {
  static override styles = styles;

  /** Focus goes to the inner native `<button>`: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // Form association (`formAssociated`, `internals`, `disabled`, `name`, `form`, the
  // fieldset-disabled state, the form callbacks, and click suppression while disabled) comes
  // from FormAssociatedMixin (src/internal/form-associated.ts). The button submits a value
  // only while it submits its form (submitForm), so it does not use FormControlMixin.

  /** Whether the `start` / `end` slots have content; empty containers are hidden. */
  @state() private hasStart = false;
  @state() private hasEnd = false;

  /** What a click does in a form. Defaults to `'button'`, unlike native `<button>`. */
  @property({ reflect: true }) type: MinnowButtonType = 'button';

  /** Value sent with `name` when this button submits the form. */
  @property({ reflect: true }) value = '';

  /** Accessible name when the visible content is not enough, e.g. icon-only buttons. */
  @property() label?: string;

  /** Makes this a toggle button that exposes and flips `pressed`. */
  @property({ type: Boolean, reflect: true }) toggle = false;

  /** Toggle state. Ignored unless `toggle` is set. Setting it in code fires no event. */
  @property({ type: Boolean, reflect: true }) pressed = false;

  /**
   * Activation by click, Enter, or Space: the native button fires `click` for all three.
   * Toggles first, then performs the form action for `type`.
   */
  private readonly handleActivate = (): void => {
    if (this.isDisabled) return;

    if (this.toggle) {
      this.pressed = !this.pressed;
      this.dispatchEvent(
        new CustomEvent<MinnowToggleEventDetail>('minnow-toggle', {
          detail: { pressed: this.pressed },
          bubbles: true,
          composed: true,
        }),
      );
    }

    if (this.type === 'submit') submitForm(this.internals, this.name, this.value);
    else if (this.type === 'reset') resetForm(this.internals);
  };

  /**
   * @internal Package-internal hook for the description controller
   * (src/internal/describedby-controller.ts): descriptions such as a `minnow-tooltip` attach to
   * the inner native button, which is the element with the button role.
   */
  [descriptionTarget](): Element | null {
    return this.renderRoot?.querySelector('[part="base"]') ?? null;
  }

  private readonly handleSlotChange = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    const filled = slot.assignedNodes({ flatten: true }).length > 0;
    if (slot.name === 'start') this.hasStart = filled;
    else if (slot.name === 'end') this.hasEnd = filled;
  };

  override render() {
    // The inner button is always type="button": it has no form owner in the shadow root, and
    // the host performs submit/reset itself.
    return html`
      <button
        part="base"
        type="button"
        ?disabled=${this.isDisabled}
        aria-label=${this.label || nothing}
        aria-pressed=${this.toggle ? String(this.pressed) : nothing}
        @click=${this.handleActivate}
      >
        <span part="start" ?hidden=${!this.hasStart}>
          <slot name="start" @slotchange=${this.handleSlotChange}></slot>
        </span>
        <span part="label"><slot></slot></span>
        <span part="end" ?hidden=${!this.hasEnd}>
          <slot name="end" @slotchange=${this.handleSlotChange}></slot>
        </span>
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-button': MinnowButton;
  }
  interface HTMLElementEventMap {
    'minnow-toggle': CustomEvent<MinnowToggleEventDetail>;
  }
}
