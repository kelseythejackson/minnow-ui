import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import { isDisabledByFieldset } from '../../internal/fieldset-disabled.js';
import { resetForm, submitForm } from '../../internal/form-actions.js';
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
 * @fires minnow-toggle - The user toggled a `toggle` button. `detail: { pressed: boolean }`.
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
 * @cssprop --minnow-button-padding-block - Block padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-button-padding-inline - Inline padding. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-button-gap - Space between `start`, label, and `end`. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-button-radius - Corner radius. Falls back to `--minnow-radius-md`.
 * @cssprop --minnow-button-border-width - Border width; also the pressed ring width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-button-border-color - Border color. Transparent by default; `ButtonBorder` in forced colors.
 * @cssprop --minnow-button-border-color-pressed - Inner ring color of a pressed toggle. Falls back to `--minnow-color-action-fg`.
 * @cssprop --minnow-button-focus-ring-color - Focus outline color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-button-focus-ring-width - Focus outline width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-button-focus-ring-offset - Focus outline offset. Falls back to `--minnow-focus-ring-offset`.
 * @cssprop --minnow-button-min-size - Minimum block and inline size (24×24 CSS px target). Falls back to `--minnow-target-size-min`.
 */
@customElement('minnow-button')
export class MinnowButton extends LitElement {
  static override styles = styles;

  /** Focus goes to the inner native `<button>`: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /** Form-associated so the host can submit and reset its form (CLAUDE.md section 5). */
  static formAssociated = true;

  private readonly internals: ElementInternals = this.attachInternals();

  /** Disabled by an ancestor `<fieldset disabled>`. Recomputed before each render. */
  private formDisabled = false;

  /** Whether the `start` / `end` slots have content; empty containers are hidden. */
  @state() private hasStart = false;
  @state() private hasEnd = false;

  /** What a click does in a form. Defaults to `'button'`, unlike native `<button>`. */
  @property({ reflect: true }) type: MinnowButtonType = 'button';

  /** Disables the button: removes it from the tab order and blocks activation. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** Name sent with the form data when this button submits the form. */
  @property({ reflect: true }) name = '';

  /** Value sent with `name` when this button submits the form. */
  @property({ reflect: true }) value = '';

  /** Accessible name when the visible content is not enough, e.g. icon-only buttons. */
  @property() label?: string;

  /** Makes this a toggle button that exposes and flips `pressed`. */
  @property({ type: Boolean, reflect: true }) toggle = false;

  /** Toggle state. Ignored unless `toggle` is set. Setting it in code fires no event. */
  @property({ type: Boolean, reflect: true }) pressed = false;

  constructor() {
    super();
    // Capture phase on the host runs before listeners on slotted content and on the host.
    this.addEventListener('click', this.suppressClickWhenDisabled, { capture: true });
  }

  /** The form this button belongs to, or `null`. */
  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  /** True when disabled by its own `disabled` property or by a disabled ancestor. */
  private get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  /**
   * @internal Form-associated custom element callback. The argument also reflects the host's
   * own `disabled` attribute, so it is not stored; the fieldset state is recomputed from the
   * DOM in `willUpdate` (see src/internal/fieldset-disabled.ts).
   */
  formDisabledCallback(): void {
    this.requestUpdate();
  }

  /** @internal No value to reset; `pressed` is not form state (spec, Form behavior). */
  formResetCallback(): void {}

  /** @internal No submitted state to restore (spec, Form behavior). */
  formStateRestoreCallback(): void {}

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    this.formDisabled = isDisabledByFieldset(this);
  }

  /**
   * Clicks on slotted content or the host itself can reach listeners even when the inner
   * button is disabled (spec, Flagged risks). Stop them while disabled.
   */
  private readonly suppressClickWhenDisabled = (event: MouseEvent): void => {
    if (!this.isDisabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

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
