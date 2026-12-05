import { LitElement, html, svg } from 'lit';
import type { PropertyValues, SVGTemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { styles } from './alert.styles.js';
import { resolveVariant, variantConverter } from '../../internal/variant.js';

/** The alert's tone: color, border, and icon. Visual only (alert.spec.md decision F). */
export type MinnowAlertVariant = 'info' | 'success' | 'warning' | 'danger';

const VARIANTS: readonly MinnowAlertVariant[] = ['info', 'success', 'warning', 'danger'];

/**
 * Decorative icons, one shape per variant, so the tone isn't shown by color alone (decision G).
 * 16×16, drawn in `currentColor`.
 */
const ICONS: Record<MinnowAlertVariant, SVGTemplateResult> = {
  info: svg`<circle cx="8" cy="8" r="6.25" /><path d="M8 7.25v4" /><circle cx="8" cy="4.75" r="0.75" fill="currentColor" stroke="none" />`,
  success: svg`<circle cx="8" cy="8" r="6.25" /><path d="M5.25 8.25l1.75 1.75 3.75-4" />`,
  warning: svg`<path d="M8 2.25l6.25 11H1.75z" stroke-linejoin="round" /><path d="M8 6.5v3" /><circle cx="8" cy="11.5" r="0.75" fill="currentColor" stroke="none" />`,
  danger: svg`<path d="M5.5 1.75h5l3.75 3.75v5l-3.75 3.75h-5L1.75 10.5v-5z" stroke-linejoin="round" /><path d="M6 6l4 4M10 6l-4 4" />`,
};

/**
 * Sets the host's role: `alert`, or `status` with `polite` (decisions B and C). A module
 * function rather than an assignment in the class, which the manifest analyzer would list as
 * a public `role` field (CLAUDE.md section 5).
 */
function applyRole(internals: ElementInternals, polite: boolean): void {
  internals.role = polite ? 'status' : 'alert';
}

/**
 * A brief, important message that gets attention without moving focus. Implements the WAI-ARIA
 * APG Alert pattern: the element is a live region (`role="alert"`, or `role="status"` with
 * `polite`), set through `ElementInternals`, so screen readers announce its message when it
 * appears or changes.
 *
 * @summary Alert. Spec: src/components/alert/alert.spec.md
 *
 * @slot - The message. Text only: no links or buttons.
 * @slot heading - An optional short title, read with the message.
 * @slot icon - Replaces the variant's icon. Give it `aria-hidden="true"`.
 *
 * @csspart base - The box.
 * @csspart icon - The icon, hidden from screen readers.
 * @csspart content - The heading and message.
 * @csspart heading - Wraps the `heading` slot; hidden when empty.
 * @csspart message - Wraps the default slot.
 *
 * @cssprop --minnow-alert-bg - Background. Falls back to the variant's `--minnow-color-<tone>-bg`.
 * @cssprop --minnow-alert-fg - Text. Falls back to the variant's `--minnow-color-<tone>-fg`.
 * @cssprop --minnow-alert-border-color - Edge. Falls back to the variant's `--minnow-color-<tone>-border`; `CanvasText` in forced colors.
 * @cssprop --minnow-alert-icon-color - Icon. Falls back to the variant's `--minnow-color-<tone>-icon`; `CanvasText` in forced colors.
 * @cssprop --minnow-alert-radius - Corners. Falls back to `--minnow-radius-panel`.
 * @cssprop --minnow-alert-padding - Inner spacing. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-alert-gap - Space between the icon and the text. Falls back to `--minnow-space-3`.
 */
@customElement('minnow-alert')
export class MinnowAlert extends LitElement {
  static override styles = styles;

  private readonly internals: ElementInternals = this.attachInternals();

  /**
   * The tone: `info`, `success`, `warning`, or `danger`. Visual only. Reflects. A missing or
   * unknown attribute value reads as `info`, as native enumerated attributes read their default;
   * an unknown value also logs one console warning per page.
   */
  @property({ reflect: true, converter: variantConverter('minnow-alert', VARIANTS, 'info') })
  variant: MinnowAlertVariant = 'info';

  /** Uses `role="status"`, which waits for the screen reader to finish, instead of `alert`. Reflects. */
  @property({ type: Boolean, reflect: true }) polite = false;

  /** Whether the `heading` slot has content. */
  @state() private hasHeading = false;

  /**
   * The content is hidden for one frame, then shown, so screen readers announce it: revealing
   * content inside an existing live region is announced; inserting a filled one generally isn't
   * (decision D).
   */
  @state() private concealed = false;

  /** Increments with each reveal, so an older pending frame doesn't end a newer one. */
  private revealId = 0;

  constructor() {
    super();
    applyRole(this.internals, this.polite);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Decision D: an alert added after the page has loaded is revealed a frame later, so it is
    // announced. One in the initial markup is shown at once: screen readers don't announce
    // alerts present at load, and MDN says the role isn't meant for them.
    if (document.readyState !== 'loading') this.reveal();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.revealId++;
    this.concealed = false;
  }

  /**
   * Makes screen readers read the current content again, for example when the same message
   * happens twice and the text doesn't change (decision E). Hides the content for one frame, then
   * shows it.
   */
  announce(): void {
    if (this.isConnected) this.reveal();
  }

  private reveal(): void {
    const id = ++this.revealId;
    this.concealed = true;
    requestAnimationFrame(() => {
      // Render the hidden state first, then reveal a frame later (two frames in all), so the
      // browser sees the content leave and come back.
      requestAnimationFrame(() => {
        if (id === this.revealId) this.concealed = false;
      });
    });
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (changed.has('polite')) applyRole(this.internals, this.polite);
  }

  private readonly handleHeadingChange = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    this.hasHeading = slot
      .assignedNodes({ flatten: true })
      .some((n) => n.nodeType === Node.ELEMENT_NODE || n.textContent?.trim());
  };

  protected override render() {
    const variant = resolveVariant(VARIANTS, this.variant, 'info');
    return html`
      <div part="base">
        <span part="icon" aria-hidden="true">
          <slot name="icon">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            >
              ${ICONS[variant]}
            </svg>
          </slot>
        </span>
        <div part="content" ?hidden=${this.concealed}>
          <div part="heading" ?hidden=${!this.hasHeading}>
            <slot name="heading" @slotchange=${this.handleHeadingChange}></slot>
          </div>
          <div part="message"><slot></slot></div>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-alert': MinnowAlert;
  }
}
