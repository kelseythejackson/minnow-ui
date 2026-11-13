import { LitElement, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import { OpenContractMixin, type MinnowOpenEventDetail } from '../../internal/open-contract.js';
import { styles } from './disclosure.styles.js';

export type { MinnowOpenEventDetail } from '../../internal/open-contract.js';

/**
 * Shows and hides content with a button. Implements the WAI-ARIA APG Disclosure pattern with a
 * native `<button aria-expanded>` in its shadow root, and establishes Minnow's open contract.
 *
 * @summary Disclosure. Spec: src/components/disclosure/disclosure.spec.md
 *
 * @slot summary - The button's label. Phrasing content only.
 * @slot - The content that is shown and hidden.
 *
 * @fires minnow-before-open - The user is about to open it. Cancelable. `detail: { open: true }`.
 * @fires minnow-before-close - The user is about to close it. Cancelable. `detail: { open: false }`.
 * @fires minnow-open - The user opened it; the content is rendered. `detail: { open: true }`.
 * @fires minnow-close - The user closed it. `detail: { open: false }`.
 *
 * @csspart base - Root; wraps the button and the content.
 * @csspart button - The native disclosure button; carries the focus outline.
 * @csspart icon - The marker: points to inline-end when closed and down when open.
 * @csspart summary - Container for the `summary` slot.
 * @csspart content - The container that is shown and hidden; the button's `aria-controls` target.
 *
 * @cssprop --minnow-disclosure-fg - Button text and icon. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-disclosure-bg - Button background. Transparent by default.
 * @cssprop --minnow-disclosure-bg-hover - Button background on hover. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-disclosure-radius - Button corners. Falls back to `--minnow-radius-md`.
 * @cssprop --minnow-disclosure-padding-block - Button block padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-disclosure-padding-inline - Button inline padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-disclosure-gap - Space between the icon and the summary. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-disclosure-icon-size - Icon size. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-disclosure-content-padding - Content padding while open. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-disclosure-min-size - Minimum block and inline size of the button (24×24 CSS px target). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-disclosure-focus-ring-color - Focus outline color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-disclosure-focus-ring-width - Focus outline width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-disclosure-focus-ring-offset - Focus outline offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-disclosure')
export class MinnowDisclosure extends OpenContractMixin(LitElement) {
  static override styles = styles;

  /** Focus goes to the inner native button: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /** Accessible name of the button when the summary is not enough. */
  @property() label?: string;

  /** Focus was inside the content when it started to close (open contract rule 5). */
  private focusWasInContent = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Checked before rendering: once the content is hidden, the browser moves focus out of it.
    this.focusWasInContent =
      changed.has('open') && changed.get('open') === true && !this.open && this.focusIsInContent();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    // Rule 5 (CLAUDE.md 3.5): closing with focus inside moves focus to the button, the
    // documented target, whatever closed it (the user, code, or a parent such as Accordion).
    if (this.focusWasInContent) {
      this.focusWasInContent = false;
      this.renderRoot.querySelector<HTMLButtonElement>('[part="button"]')?.focus();
    }
  }

  /** Whether focus is on slotted content (a light-DOM child that is not the summary). */
  private focusIsInContent(): boolean {
    const active = document.activeElement;
    if (!active || active === this || !this.contains(active)) return false;
    for (let node: Element | null = active; node && node !== this; node = node.parentElement) {
      if (node.parentElement === this) return node.getAttribute('slot') !== 'summary';
    }
    return false;
  }

  /** Enter, Space, and pointer clicks all arrive as `click` on the native button. */
  private readonly handleClick = (): void => {
    this.requestOpen(!this.open);
  };

  /**
   * Find-in-page found a match in the closed content (spec, decision D). The browser reveals
   * it; this is a user action, so the open contract's events fire. If a `minnow-before-open`
   * listener cancels, the content is hidden again.
   */
  private readonly handleBeforeMatch = (event: Event): void => {
    if (!this.requestOpen(true) && !this.open) {
      (event.currentTarget as HTMLElement).setAttribute('hidden', 'until-found');
    }
  };

  override render() {
    // The button and the content container are in the same shadow root, so aria-controls is a
    // plain ID (spec, decision C). Closed content is hidden="until-found": not rendered, not
    // focusable, not in the accessibility tree, but searchable by find-in-page (decision D).
    return html`
      <div part="base">
        <button
          part="button"
          type="button"
          aria-expanded=${String(this.open)}
          aria-controls="content"
          aria-label=${this.label || nothing}
          @click=${this.handleClick}
        >
          <span part="icon" aria-hidden="true">
            <svg viewBox="0 0 16 16" focusable="false" fill="currentColor">
              <path class="closed-ltr" d="M6 3.5 10.5 8 6 12.5z"></path>
              <path class="closed-rtl" d="M10 3.5 5.5 8 10 12.5z"></path>
              <path class="open" d="M3.5 6 8 10.5 12.5 6z"></path>
            </svg>
          </span>
          <span part="summary"><slot name="summary"></slot></span>
        </button>
        <div
          part="content"
          id="content"
          hidden=${this.open ? nothing : 'until-found'}
          @beforematch=${this.handleBeforeMatch}
        >
          <slot></slot>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-disclosure': MinnowDisclosure;
  }
  interface HTMLElementEventMap {
    'minnow-before-open': CustomEvent<MinnowOpenEventDetail>;
    'minnow-before-close': CustomEvent<MinnowOpenEventDetail>;
    'minnow-open': CustomEvent<MinnowOpenEventDetail>;
    'minnow-close': CustomEvent<MinnowOpenEventDetail>;
  }
}
