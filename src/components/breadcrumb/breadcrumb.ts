import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { breadcrumbStyles } from './breadcrumb.styles.js';
import { MinnowBreadcrumbItem, setImpliedCurrent } from './breadcrumb-item.js';

/** The named slot each item is assigned to; its list item renders that slot (decision B). */
const crumbSlot = (index: number) => `crumb-${index}`;

/**
 * A trail of links to the current page's parent pages. Implements the WAI-ARIA APG Breadcrumb
 * pattern with native elements: a `<nav>` landmark labelled "Breadcrumb" around an ordered list,
 * one item per `<minnow-breadcrumb-item>`. The item marked `current`, or else the last one, is
 * the current page. Separators are drawn, never read.
 *
 * @summary Breadcrumb. Spec: src/components/breadcrumb/breadcrumb.spec.md
 *
 * @slot - The `<minnow-breadcrumb-item>` elements, in order. Each is moved into its own list item.
 *
 * @csspart base - The `<nav>` landmark.
 * @csspart list - The `<ol>`.
 * @csspart item - Each crumb's `<li>`.
 * @csspart separator - The drawn separator before each crumb after the first; hidden from screen readers.
 *
 * @cssprop --minnow-breadcrumb-gap - Space on each side of a separator. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-breadcrumb-separator-size - The chevron's box. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-breadcrumb-separator-color - The chevron. Falls back to `--minnow-color-text-subtle`; `CanvasText` in forced colors.
 * @cssprop --minnow-breadcrumb-link-color - Links to parent pages. Falls back to `--minnow-color-text`; `LinkText` in forced colors.
 * @cssprop --minnow-breadcrumb-current-color - The current page. Falls back to `--minnow-color-text-subtle`; `CanvasText` in forced colors.
 * @cssprop --minnow-breadcrumb-focus-ring-color - Link focus outline. Falls back to `--minnow-focus-ring-color`.
 */
@customElement('minnow-breadcrumb')
export class MinnowBreadcrumb extends LitElement {
  static override styles = breadcrumbStyles;

  /**
   * The landmark's name, to tell two breadcrumbs apart or to translate it. Default: the locale's
   * `breadcrumb` term ("Breadcrumb" in English).
   */
  @property() label?: string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** How many items there are, which decides how many list items render. */
  @state() private count = 0;

  /** Items added, removed, or re-slotted, or an item's `current` changing. */
  private readonly observer = new MutationObserver(() => this.requestUpdate());

  override connectedCallback(): void {
    super.connectedCallback();
    // CLAUDE.md section 5, All (child upgrade order): markup inserted in one go connects this
    // element before its items upgrade, and `instanceof` would find none.
    customElements.upgrade(this);
    this.observer.observe(this, {
      childList: true,
      attributes: true,
      subtree: true,
      attributeFilter: ['current', 'slot'],
    });
    // The observer is off while disconnected: re-read the items, which may have changed.
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  /** The items: `minnow-breadcrumb-item` children, in order. */
  private get items(): MinnowBreadcrumbItem[] {
    return [...this.children].filter(
      (child): child is MinnowBreadcrumbItem => child instanceof MinnowBreadcrumbItem,
    );
  }

  /**
   * Before every render (CLAUDE.md section 5, All (slotted content)): give each item its own
   * slot, and tell the last item it's current when none is marked (decision C).
   */
  protected override willUpdate(): void {
    const items = this.items;
    items.forEach((item, i) => {
      const name = crumbSlot(i);
      if (item.slot !== name) item.slot = name;
    });
    this.count = items.length;
    const marked = items.some((item) => item.current);
    items.forEach((item, i) => item[setImpliedCurrent](!marked && i === items.length - 1));
    // Our own slot writes above queue mutation records; they describe what we just did.
    this.observer.takeRecords();
  }

  protected override render() {
    // Branch A (spec, Semantics placement): native nav, ol, and li; each item is slotted into a
    // list item and renders its own link, so the flat tree is navigation > list > listitem > link.
    const items = Array.from({ length: this.count }, (_, i) => i);
    return html`
      <nav part="base" aria-label=${(this.label ?? this.localize.term('breadcrumb')) || nothing}>
        <ol part="list">
          ${items.map(
            (i) =>
              html`<li part="item">
                ${i > 0 ? html`<span part="separator" aria-hidden="true"></span>` : nothing}
                <slot name=${crumbSlot(i)}></slot>
              </li>`,
          )}
        </ol>
      </nav>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-breadcrumb': MinnowBreadcrumb;
  }
}
