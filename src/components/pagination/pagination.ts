import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { actAfterClick } from '../../internal/activation.js';
import { iconTemplate } from '../../internal/icons.js';
import { LocalizeController } from '../../internal/localize.js';
import { clampWhole, pageRange, type PageRangeItem } from '../../internal/page-range.js';
import { styles } from './pagination.styles.js';

/**
 * Detail of the pagination's `minnow-before-select` and `minnow-select`. Tabs declares both event
 * names in `HTMLElementEventMap`, so only the detail type is exported here (CLAUDE.md section 5,
 * All (event typing)).
 */
export interface MinnowPaginationSelectEventDetail {
  /** The page chosen. */
  page: number;
  /** The page before the choice. */
  previousPage: number;
  /** The chosen page's URL in link mode; `undefined` in button mode. */
  href: string | undefined;
}

/** Builds a page's URL from its number (link mode). */
export type MinnowPaginationHrefFormatter = (page: number) => string;

/** Builds a page's accessible name from its formatted number ("Page 3"). */
export type MinnowPaginationPageFormatter = (page: string) => string;

/** Builds the compact summary and the status from the formatted page and total ("Page 3 of 20"). */
export type MinnowPaginationSummaryFormatter = (page: string, total: string) => string;

/**
 * A string attribute that reads `undefined` once removed (Lit's default gives `null`), so a
 * removed `href` leaves link mode (CLAUDE.md section 5, All (reflected properties)).
 */
const optionalString = {
  fromAttribute: (value: string | null): string | undefined => value ?? undefined,
};

/** Text read by screen readers and hidden from view. */
const READ = 'read';

const warned = { template: false };

type Side = 'previous' | 'next';

/**
 * Dispatches a selection event. A module function, so the manifest analyzer doesn't record an
 * unnamed event (CLAUDE.md section 5, docs tooling); the events are documented with `@fires`.
 */
function dispatchSelect(
  host: HTMLElement,
  type: 'minnow-before-select' | 'minnow-select',
  detail: MinnowPaginationSelectEventDetail,
): boolean {
  return host.dispatchEvent(
    new CustomEvent<MinnowPaginationSelectEventDetail>(type, {
      detail,
      bubbles: true,
      composed: true,
      cancelable: type === 'minnow-before-select',
    }),
  );
}

/** A click that opens a link elsewhere (a new tab or window, a download) or isn't the main button. */
function isModified(event: MouseEvent): boolean {
  return event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
}

/**
 * Lets people move between the pages of a long set of results: Previous, the first, last, and
 * nearby pages with ellipses between, and Next. Each page is a link to its URL (link mode, with
 * `href` or `hrefFormatter`) or a button that changes `page` in place (button mode). A `<nav>`
 * landmark around a list of native links or buttons in the shadow root; the current page has
 * `aria-current="page"`. There is no WAI-ARIA APG pagination pattern; its parts follow the Link,
 * Button, and landmark guidance (pagination.spec.md, APG pattern link).
 *
 * Light-DOM children aren't shown once the element is defined: before that, or without
 * JavaScript, they are a fallback (plain Previous and Next links).
 *
 * @summary Pagination. Spec: src/components/pagination/pagination.spec.md
 *
 * @attr {number} page - The current page, 1-based. Shown clamped to 1 to `total-pages` (rounded down); the property keeps what was set. Button mode changes it when the user chooses a page. Default 1.
 * @attr {number} total-pages - How many pages. Below 2, nothing is rendered. Default 0.
 * @attr {number} sibling-count - Pages shown on each side of the current one, 0 to 5. Default 1.
 * @attr {number} boundary-count - Pages always shown at each end, 1 to 5. Default 1.
 * @attr {string} href - URL template for link mode: `{page}` is replaced with the page number. Without `href` or `hrefFormatter`, pages are buttons.
 * @attr {string} label - The landmark's name. Default: the locale's `pagination` term ("Pagination").
 * @attr {boolean} compact - Always the compact layout: Previous, "Page 3 of 20", Next. Without it, the compact layout is used below a 33rem container width. Reflects.
 * @attr {string} previous-label - Previous's name. Default: the locale's `previousPage` term ("Previous page").
 * @attr {string} next-label - Next's name. Default: the locale's `nextPage` term ("Next page").
 * @attr {boolean} quiet - Button mode: no "Page 3 of 20" status after the user changes the page, for pages that move focus to the results themselves.
 *
 * @fires {CustomEvent<MinnowPaginationSelectEventDetail>} minnow-before-select - The user chose a page other than the current one, before anything changes. Cancelable: in link mode, cancelling stops the navigation (a router takes over); in button mode, it keeps `page`. `detail: { page, previousPage, href }`.
 * @fires {CustomEvent<MinnowPaginationSelectEventDetail>} minnow-select - Button mode: `page` changed and rendered. Link mode: just before the browser follows the link. `detail: { page, previousPage, href }`.
 *
 * @csspart base - The `<nav>` landmark.
 * @csspart list - The `<ul>` of pages.
 * @csspart item - Each page's or ellipsis's `<li>`.
 * @csspart page - Each page's link or button; the current one also has `current`.
 * @csspart current - The current page's link or button (with `page`).
 * @csspart ellipsis - The `<li>` for skipped pages; hidden from screen readers.
 * @csspart previous - The Previous link or button.
 * @csspart next - The Next link or button.
 * @csspart icon - The chevrons in Previous and Next; mirrored in right-to-left.
 * @csspart summary - "Page 3 of 20" in the compact layout.
 * @csspart status - The visually hidden status (button mode).
 *
 * @cssprop --minnow-pagination-gap - Space between items. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-pagination-item-size - Items' minimum block and inline size. Falls back to `--minnow-size-control-min`.
 * @cssprop --minnow-pagination-item-padding-inline - Item padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-pagination-item-radius - Item corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-pagination-item-color - Item text and chevrons. Falls back to `--minnow-color-text`; `LinkText` (link mode) or `ButtonText` in forced colors.
 * @cssprop --minnow-pagination-item-bg - Item fill at rest. Falls back to `transparent`.
 * @cssprop --minnow-pagination-item-bg-hover - Hovered and pressed items. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-pagination-current-bg - Current page fill. Falls back to `--minnow-color-action-bg`; `Highlight` in forced colors.
 * @cssprop --minnow-pagination-current-bg-hover - Hovered current page. Falls back to `--minnow-color-action-bg-hover`.
 * @cssprop --minnow-pagination-current-bg-pressed - Pressed current page. Falls back to `--minnow-color-action-bg-pressed`.
 * @cssprop --minnow-pagination-current-color - Current page text. Falls back to `--minnow-color-action-fg`; `HighlightText` in forced colors.
 * @cssprop --minnow-pagination-current-border-color - Current page edge. Falls back to `--minnow-color-action-bg`; `HighlightText` in forced colors.
 * @cssprop --minnow-pagination-current-font-weight - Current page weight. Falls back to `--minnow-font-weight-strong`.
 * @cssprop --minnow-pagination-ellipsis-color - The ellipsis. Falls back to `--minnow-color-text-subtle`; `CanvasText` in forced colors.
 * @cssprop --minnow-pagination-summary-color - The compact summary's text. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-pagination-summary-font-size - The compact summary's size. Falls back to `--minnow-type-label-md-font-size`.
 * @cssprop --minnow-pagination-line-height - Item text line height. Falls back to `--minnow-type-label-md-line-height`.
 * @cssprop --minnow-pagination-font-weight - Item text weight. Falls back to `--minnow-type-label-md-font-weight`.
 * @cssprop --minnow-pagination-min-inline-size - Narrowest width in a shrink-to-fit parent, capped at 100%. Falls back to `--minnow-size-pagination`.
 * @cssprop --minnow-pagination-focus-ring-color - Keyboard focus ring. Falls back to `--minnow-focus-ring-color`; `CanvasText` in forced colors.
 * @cssprop --minnow-pagination-focus-ring-width - Its width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-pagination-focus-ring-offset - Its distance from the item (keep at least 1px). Falls back to `--minnow-focus-ring-offset`.
 * @cssprop --minnow-pagination-motion-duration - Hover color ease. Falls back to `--minnow-motion-duration-short`; 0s under reduced motion.
 */
@customElement('minnow-pagination')
export class MinnowPagination extends LitElement {
  static override styles = styles;

  /** The current page, 1-based. Default 1. */
  @property({ type: Number, useDefault: true }) page = 1;

  /** How many pages. Below 2, nothing is rendered. Default 0. */
  @property({ type: Number, attribute: 'total-pages', useDefault: true }) totalPages = 0;

  /** Pages shown on each side of the current one (0–5). Default 1. */
  @property({ type: Number, attribute: 'sibling-count', useDefault: true }) siblingCount = 1;

  /** Pages always shown at each end (1–5). Default 1. */
  @property({ type: Number, attribute: 'boundary-count', useDefault: true }) boundaryCount = 1;

  /** URL template for link mode; `{page}` is replaced. `undefined` until set. */
  @property({ converter: optionalString }) href: string | undefined;

  /** Builds each page's URL; wins over `href`. Set → link mode. `undefined` until set. */
  @property({ attribute: false }) hrefFormatter: MinnowPaginationHrefFormatter | undefined;

  /** The landmark's name; else the `pagination` term ("Pagination"). `undefined` until set. */
  @property({ converter: optionalString }) label: string | undefined;

  /** Always the compact layout. */
  @property({ type: Boolean, reflect: true }) compact = false;

  /** Previous's name; else the `previousPage` term ("Previous page"). `undefined` until set. */
  @property({ attribute: 'previous-label', converter: optionalString })
  previousLabel: string | undefined;

  /** Next's name; else the `nextPage` term ("Next page"). `undefined` until set. */
  @property({ attribute: 'next-label', converter: optionalString }) nextLabel: string | undefined;

  /** Each page's name from its formatted number; else the `page` term ("Page 3"). */
  @property({ attribute: false }) pageFormatter: MinnowPaginationPageFormatter | undefined;

  /** The compact text and the status; else the `pageOf` term ("Page 3 of 20"). */
  @property({ attribute: false }) summaryFormatter: MinnowPaginationSummaryFormatter | undefined;

  /** Button mode: no status after the user changes the page. */
  @property({ type: Boolean }) quiet = false;

  private readonly internals: ElementInternals = this.attachInternals();
  private readonly localize = new LocalizeController(this);

  /** The status's text: empty, then "Page 3 of 20" a frame after a user change (decision H). */
  @state() private statusText = '';
  private statusFrame = 0;

  /** The focused control before a render, to tell whether the render removed it. */
  private focusedBefore: Element | null = null;

  /** True while `page` is being changed by the user, so `willUpdate` keeps the status. */
  private userChange = false;

  /** How many pages, as a whole number of zero or more. */
  private get total(): number {
    return clampWhole(this.totalPages, 0, Number.MAX_SAFE_INTEGER, 0);
  }

  /** The page shown: `page` clamped to 1…`total`, rounded down. */
  private get current(): number {
    return clampWhole(this.page, 1, Math.max(this.total, 1), 1);
  }

  private get linkMode(): boolean {
    return this.hrefFormatter !== undefined || this.href !== undefined;
  }

  private hrefOf(page: number): string {
    if (this.hrefFormatter) return this.hrefFormatter(page);
    const template = this.href ?? '';
    if (!template.includes('{page}') && !warned.template) {
      warned.template = true;
      console.warn(
        'minnow-pagination: `href` has no `{page}`, so every page links to the same URL. Add `{page}` where the number goes, or set `hrefFormatter`.',
      );
    }
    return template.replaceAll('{page}', String(page));
  }

  private format(n: number): string {
    try {
      return new Intl.NumberFormat(this.localize.lang).format(n);
    } catch {
      return new Intl.NumberFormat().format(n);
    }
  }

  private setState(name: string, on: boolean): void {
    if (on) this.internals.states.add(name);
    else this.internals.states.delete(name);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    cancelAnimationFrame(this.statusFrame);
    this.statusFrame = 0;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Focus rule: note the focused control before the render may remove it (CLAUDE.md section 5,
    // Open-state components).
    this.focusedBefore = this.shadowRoot?.activeElement ?? null;
    // A page set in code makes an earlier status stale: clear it, announce nothing.
    if (changed.has('page') && !this.userChange && this.statusText !== '') {
      cancelAnimationFrame(this.statusFrame);
      this.statusFrame = 0;
      this.statusText = '';
    }
  }

  protected override updated(): void {
    const focused = this.focusedBefore;
    this.focusedBefore = null;
    if (focused && !focused.isConnected) {
      // The focused control is gone (Next on the last page, a page out of the range): focus the
      // current page instead.
      this.shadowRoot?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
    }
    const total = this.total;
    const current = this.current;
    this.setState('link', this.linkMode);
    this.setState('first', total >= 2 && current === 1);
    this.setState('last', total >= 2 && current === total);
  }

  /** A page's link or button: a visually hidden name and an `aria-hidden` visible number. */
  private pageTemplate(page: number, current: boolean): TemplateResult {
    const number = this.format(page);
    const name = (this.pageFormatter ?? ((n: string) => this.localize.term('page', n)))(number);
    const parts = current ? 'page current' : 'page';
    const content = html`<span class=${READ}>${name}</span
      ><span aria-hidden="true">${number}</span>`;
    return this.linkMode
      ? html`<a
          part=${parts}
          href=${this.hrefOf(page)}
          aria-current=${current ? 'page' : nothing}
          data-page=${page}
          >${content}</a
        >`
      : html`<button
          part=${parts}
          type="button"
          aria-current=${current ? 'page' : nothing}
          data-page=${page}
        >
          ${content}
        </button>`;
  }

  /**
   * Previous or Next. At the end it points past, it isn't a control: a placeholder with the same
   * content keeps its space and is hidden from everyone (`visibility: hidden`, decision G).
   */
  private sideTemplate(side: Side, target: number, total: number): TemplateResult {
    const previous = side === 'previous';
    const name = previous
      ? (this.previousLabel ?? this.localize.term('previousPage'))
      : (this.nextLabel ?? this.localize.term('nextPage'));
    const shown = this.localize.term(side);
    const icon = iconTemplate(previous ? 'chevron-start' : 'chevron-end', { part: 'icon' });
    const content = previous
      ? html`${icon}<span class=${READ}>${name}</span><span aria-hidden="true">${shown}</span>`
      : html`<span class=${READ}>${name}</span><span aria-hidden="true">${shown}</span>${icon}`;
    if (target < 1 || target > total) {
      return html`<span part=${side} class="placeholder">${content}</span>`;
    }
    return this.linkMode
      ? html`<a
          part=${side}
          href=${this.hrefOf(target)}
          rel=${previous ? 'prev' : 'next'}
          data-page=${target}
          >${content}</a
        >`
      : html`<button part=${side} type="button" data-page=${target}>${content}</button>`;
  }

  /** "Page 3 of 20": the compact summary and the status. */
  private summaryText(): string {
    const page = this.format(this.current);
    const total = this.format(this.total);
    return this.summaryFormatter
      ? this.summaryFormatter(page, total)
      : this.localize.term('pageOf', page, total);
  }

  /**
   * A click on Previous, Next, or a page. A modified click, a click on the current page, and a
   * click a page listener cancelled choose nothing; otherwise the choice runs once the click has
   * reached the page's listeners (`actAfterClick()`, Button's rule).
   */
  private onClick(event: MouseEvent): void {
    const control = event
      .composedPath()
      .find((node): node is HTMLElement => node instanceof HTMLElement && 'page' in node.dataset);
    if (!control || isModified(event)) return;
    const page = Number(control.dataset.page);
    const previousPage = this.current;
    if (page === previousPage) return;
    const link = this.linkMode;
    const href = link ? (control.getAttribute('href') ?? undefined) : undefined;
    actAfterClick(event, () => {
      // A click whose propagation a page stopped settles after dispatch, when the browser is
      // already following the link and can't be stopped: as a native link, choose nothing.
      if (link && event.eventPhase === Event.NONE) return;
      const detail: MinnowPaginationSelectEventDetail = { page, previousPage, href };
      if (!dispatchSelect(this, 'minnow-before-select', detail)) {
        if (link) event.preventDefault();
        return;
      }
      if (link) {
        dispatchSelect(this, 'minnow-select', detail);
        return;
      }
      this.userChange = true;
      this.page = page;
      try {
        this.performUpdate();
      } finally {
        this.userChange = false;
      }
      dispatchSelect(this, 'minnow-select', detail);
      this.announce();
    });
  }

  /**
   * Says "Page 3 of 20" in the status: emptied now, filled a frame later, so the same text twice
   * is still announced (Copy Button's rule).
   */
  private announce(): void {
    if (this.quiet) return;
    cancelAnimationFrame(this.statusFrame);
    this.statusText = '';
    this.statusFrame = requestAnimationFrame(() => {
      this.statusFrame = 0;
      if (!this.quiet && !this.linkMode) this.statusText = this.summaryText();
    });
  }

  private itemTemplate(item: PageRangeItem, current: number): TemplateResult {
    return item === 'ellipsis'
      ? html`<li part="item ellipsis" aria-hidden="true">…</li>`
      : html`<li part="item">${this.pageTemplate(item, item === current)}</li>`;
  }

  protected override render() {
    const total = this.total;
    if (total < 2) return nothing;
    const current = this.current;
    const items = pageRange(
      current,
      total,
      clampWhole(this.siblingCount, 0, 5, 1),
      clampWhole(this.boundaryCount, 1, 5, 1),
    );
    // Gaps are keyed by their position before or after the current page, so a page's element is
    // kept as the window moves.
    const key = (item: PageRangeItem, i: number) =>
      item === 'ellipsis' ? `ellipsis-${items.indexOf(current) > i ? 'start' : 'end'}` : item;
    const summary = this.summaryText();
    // The built-in "Page 3 of 20" keeps the order its term was written in (Badge's rule); a
    // formatter's text keeps the page's direction.
    const summaryDir = this.summaryFormatter ? undefined : this.localize.termDirection('pageOf');
    return html`<nav
      part="base"
      @click=${(event: MouseEvent) => this.onClick(event)}
      aria-label=${(this.label ?? this.localize.term('pagination')) || nothing}
    >
      ${this.sideTemplate('previous', current - 1, total)}
      <ul part="list">
        ${repeat(items, key, (item) => this.itemTemplate(item, current))}
      </ul>
      <span part="summary" dir=${summaryDir ?? nothing}>${summary}</span>
      ${this.sideTemplate('next', current + 1, total)}
      ${this.linkMode ? nothing : html`<div part="status" class=${READ} role="status">${this.statusText}</div>`}
    </nav>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-pagination': MinnowPagination;
  }
}
