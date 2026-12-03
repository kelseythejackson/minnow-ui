import { LitElement, html } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { MinnowHeadingLevel } from '../disclosure/disclosure.js';
import {
  ICON_PLACEMENTS,
  resolveVariant,
  variantConverter,
  warnUnknownVariant,
} from '../../internal/variant.js';
import type { MinnowIconPlacement } from '../../internal/variant.js';
import { MinnowAccordionItem, siblingOpened } from './accordion-item.js';
import { styles } from './accordion.styles.js';

const HEADING_LEVELS: readonly number[] = [1, 2, 3, 4, 5, 6];

/**
 * A set of sections, each with a header button that shows and hides its panel. Implements the
 * WAI-ARIA APG Accordion pattern by coordinating `<minnow-accordion-item>` children, which are
 * disclosures whose buttons sit inside headings.
 *
 * @summary Accordion. Spec: src/components/accordion/accordion.spec.md
 *
 * @slot - The items: `<minnow-accordion-item>` elements.
 *
 * @csspart base - Wraps the items; draws the edge and the dividers.
 *
 * @cssprop --minnow-accordion-border-width - Edge and divider width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-accordion-border-color - Edge and divider color. Falls back to `--minnow-color-border-subtle`; `CanvasText` in forced colors.
 * @cssprop --minnow-accordion-radius - Outer corners. Falls back to `--minnow-radius-box`.
 * @cssprop --minnow-accordion-bg - Background. Falls back to `--minnow-color-surface`.
 */
@customElement('minnow-accordion')
export class MinnowAccordion extends LitElement {
  static override styles = styles;

  /**
   * The heading level (1–6) of every item's header. Pick the level that fits where the
   * accordion sits in the page outline. An item's own `heading-level` wins. Any other value
   * falls back to 3, so the headers never lose their headings.
   */
  @property({ type: Number, attribute: 'heading-level' }) headingLevel: MinnowHeadingLevel = 3;

  /** Only one panel open at a time: opening one closes the other. */
  @property({ type: Boolean, reflect: true }) exclusive = false;

  /** Makes every open panel a region landmark (a native `<section>`), named by its header. */
  @property({ type: Boolean, reflect: true }) regions = false;

  /**
   * Where every header's icon sits: `end` (default, at the header's end; the left in
   * right-to-left) or `start` (before the summary, as in sidebars and tree-style navigation).
   * An item's own `icon-placement` wins. Other values read as `end` and log one warning per page.
   */
  @property({
    attribute: 'icon-placement',
    converter: variantConverter('minnow-accordion', ICON_PLACEMENTS, 'end', 'icon-placement'),
  })
  iconPlacement: MinnowIconPlacement = 'end';

  /** Items whose `region` the accordion turned on, so it only turns off its own. */
  private readonly regionsApplied = new WeakSet<MinnowAccordionItem>();

  /** The icon placement the accordion last wrote on each item, to tell it from an author's. */
  private readonly placementApplied = new WeakMap<MinnowAccordionItem, MinnowIconPlacement>();

  /** Watches items being added and their `open`, `heading-level`, `region`, and `icon-placement` attributes. */
  private readonly observer = new MutationObserver((records) => this.handleMutations(records));

  override connectedCallback(): void {
    super.connectedCallback();
    // Markup inserted in one go connects this element before its items are upgraded, so the
    // first `syncItems()` would find none (found in the slotchange audit, 2026-11-29).
    customElements.upgrade(this);
    this.observer.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['open', 'heading-level', 'region', 'icon-placement'],
    });
    this.syncItems();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncItems();
  }

  override render() {
    return html`<div part="base"><slot></slot></div>`;
  }

  /** Direct `<minnow-accordion-item>` children only; nested accordions coordinate their own. */
  private get items(): MinnowAccordionItem[] {
    return [...this.children].filter(
      (child): child is MinnowAccordionItem => child instanceof MinnowAccordionItem,
    );
  }

  /**
   * Applies the heading level, regions, and icon placement to the items, and enforces exclusive mode. `opened`
   * is the item that code or markup just opened, which wins; otherwise the first open item in
   * document order stays open, as with native `<details name>`. Silent: code changes fire no
   * events (CLAUDE.md section 6).
   */
  private syncItems(opened?: MinnowAccordionItem): void {
    const items = this.items;
    // An invalid level would give the items no heading at all, which the APG requires; fall
    // back to the default instead.
    const level: MinnowHeadingLevel = HEADING_LEVELS.includes(this.headingLevel)
      ? this.headingLevel
      : 3;
    const placement = resolveVariant(ICON_PLACEMENTS, this.iconPlacement, 'end');
    for (const item of items) {
      // An item's own icon-placement wins (amendment P2). `iconPlacement` reflects, so an
      // attribute the accordion wrote is told from an author's by the value it wrote; an
      // unknown value counts as unset, and the accordion's replaces it.
      const own = item.getAttribute('icon-placement');
      const placementAuthored =
        own !== null &&
        ICON_PLACEMENTS.includes(own as MinnowIconPlacement) &&
        own !== this.placementApplied.get(item);
      if (own !== null && !ICON_PLACEMENTS.includes(own as MinnowIconPlacement)) {
        // Replaced below before the item renders, so the item itself never sees it: warn here.
        warnUnknownVariant(item.localName, own, ICON_PLACEMENTS, placement, 'icon-placement');
      }
      if (placementAuthored) {
        this.placementApplied.delete(item);
      } else if (item.iconPlacement !== placement) {
        item.iconPlacement = placement;
        this.placementApplied.set(item, placement);
      }
      // An item's own heading-level attribute wins (decision B). The property does not reflect,
      // so setting it here never looks like an author's attribute.
      if (!item.hasAttribute('heading-level') && item.headingLevel !== level) {
        item.headingLevel = level;
      }
      // `region` reflects, so remember which items the accordion turned on (decision D).
      const authored = item.hasAttribute('region') && !this.regionsApplied.has(item);
      if (this.regions && !authored && !item.region) {
        item.region = true;
        this.regionsApplied.add(item);
      } else if (!this.regions && this.regionsApplied.has(item)) {
        this.regionsApplied.delete(item);
        item.region = false;
      }
    }
    if (!this.exclusive) return;
    const open = items.filter((item) => item.open);
    if (open.length < 2) return;
    const keep = opened && opened.open ? opened : open[0];
    for (const item of open) if (item !== keep) item.open = false;
  }

  private handleMutations(records: MutationRecord[]): void {
    let opened: MinnowAccordionItem | undefined;
    for (const record of records) {
      const target = record.target;
      if (
        record.type === 'attributes' &&
        record.attributeName === 'open' &&
        target instanceof MinnowAccordionItem &&
        target.parentElement === this &&
        target.open &&
        record.oldValue === null
      ) {
        opened = target;
      }
    }
    this.syncItems(opened);
  }

  /**
   * @internal Called by an item after the user opened it and its `minnow-open` fired. In an
   * exclusive accordion, the other open item closes and fires `minnow-close` (decision C).
   */
  [siblingOpened](opened: MinnowAccordionItem): void {
    if (!this.exclusive || opened.parentElement !== this) return;
    for (const item of this.items) if (item !== opened) item.closeForSibling();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-accordion': MinnowAccordion;
  }
}
