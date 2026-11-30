import { LitElement, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import { styles } from './card.styles.js';

/** A heading in the card's own content (light DOM). */
const HEADING = ':is(h1, h2, h3, h4, h5, h6, [role="heading"])';

/**
 * Sets or clears the host's role. A module function rather than an assignment in the class,
 * which the manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setCardRole(internals: ElementInternals, role: 'article' | null): void {
  internals.role = role;
}

/** The missing-heading warning is logged once per page, not once per card. */
const warned = { heading: false };

/**
 * A plain content container: a heading, optional media, a body, and actions, in that reading
 * order. The author writes the heading and any link; Card adds no link or keyboard behavior.
 * There is no WAI-ARIA APG card pattern (card.spec.md, Deviations). To make the whole card
 * clickable, use the stretched-link recipe in the docs on the heading's link.
 *
 * @summary Card. Spec: src/components/card/card.spec.md
 *
 * @attr {boolean} article - Gives the card the `article` role, named by its first heading. For self-contained content such as posts or products. Reflects.
 *
 * @slot heading - The card's heading (`h1`–`h6`, at the level that fits the page), usually containing its link. A console warning is logged, once per page, when a card has no heading.
 * @slot media - An image, picture, or video. Read after the heading.
 * @slot - The body: description and metadata.
 * @slot actions - Secondary buttons and links.
 *
 * @csspart base - The card's box.
 * @csspart heading - Wrapper of the `heading` slot.
 * @csspart media - Wrapper of the `media` slot.
 * @csspart body - Wrapper of the default slot.
 * @csspart actions - Wrapper of the `actions` slot.
 *
 * @cssprop --minnow-card-bg - Background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-card-fg - Text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-card-border-width - Edge width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-card-border-color - Edge. Falls back to `--minnow-color-border-subtle`; `CanvasText` in forced colors.
 * @cssprop --minnow-card-border-color-hover - Edge on hover, used by the stretched-link recipe. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-card-radius - Corners. Falls back to `--minnow-radius-popup`.
 * @cssprop --minnow-card-padding - Inner spacing. Falls back to `--minnow-space-6`.
 * @cssprop --minnow-card-gap - Space between sections. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-card-shadow - Optional elevation. None by default.
 */
@customElement('minnow-card')
export class MinnowCard extends LitElement {
  static override styles = styles;

  private readonly internals: ElementInternals = this.attachInternals();

  /** Finds the heading again when the card's content changes. */
  private readonly contentObserver = new MutationObserver(() => this.handleContentChange());

  /** Gives the card the `article` role, named by its first heading. */
  @property({ type: Boolean, reflect: true }) article = false;

  /** Which slots have content; empty sections are hidden and take no space. */
  @state() private filled = { heading: false, media: false, body: false, actions: false };

  override connectedCallback(): void {
    super.connectedCallback();
    this.contentObserver.observe(this, { childList: true, subtree: true });
    this.handleContentChange();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.contentObserver.disconnect();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('article')) this.syncArticle();
  }

  override render() {
    return html`
      <div part="base">
        <div part="heading" ?hidden=${!this.filled.heading}>
          <slot name="heading" @slotchange=${this.handleSlotChange}></slot>
        </div>
        <div part="media" ?hidden=${!this.filled.media}>
          <slot name="media" @slotchange=${this.handleSlotChange}></slot>
        </div>
        <div part="body" ?hidden=${!this.filled.body}>
          <slot @slotchange=${this.handleSlotChange}></slot>
        </div>
        <div part="actions" ?hidden=${!this.filled.actions}>
          <slot name="actions" @slotchange=${this.handleSlotChange}></slot>
        </div>
      </div>
    `;
  }

  private readonly handleSlotChange = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    // White space between elements is not content.
    const has = slot
      .assignedNodes({ flatten: true })
      .some((n) => n.nodeType === Node.ELEMENT_NODE || n.textContent?.trim());
    const key = (slot.name || 'body') as keyof MinnowCard['filled'];
    if (this.filled[key] !== has) this.filled = { ...this.filled, [key]: has };
  };

  /** The card's first heading, in its own content. */
  private get heading(): Element | null {
    return this.querySelector(HEADING);
  }

  private handleContentChange(): void {
    this.syncArticle();
    this.scheduleHeadingCheck();
  }

  /** Role `article`, named by the first heading, only when `article` is set (card.spec.md). */
  private syncArticle(): void {
    const heading = this.article ? this.heading : null;
    setCardRole(this.internals, this.article ? 'article' : null);
    // The heading is light DOM, the same tree as the host, so element reflection is allowed.
    this.internals.ariaLabelledByElements = heading ? [heading] : null;
  }

  /**
   * Checks for a heading once the content has settled: after parsing, or a task after a change,
   * so a card whose image arrives before its heading is not reported.
   */
  private scheduleHeadingCheck(): void {
    if (warned.heading) return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.warnIfNoHeading(), { once: true });
    } else {
      setTimeout(() => this.warnIfNoHeading());
    }
  }

  /** A card without a heading is left out of the page's outline; say so once per page. */
  private warnIfNoHeading(): void {
    if (warned.heading || !this.isConnected || this.heading) return;
    if (!this.textContent?.trim() && !this.children.length) return; // empty: nothing to report yet
    warned.heading = true;
    console.warn(
      'minnow-card: this card has no heading. Put an h1–h6 in the "heading" slot, at the level ' +
        "that fits where the cards sit on the page, so each card is in the page's heading outline.",
      this,
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-card': MinnowCard;
  }
}
