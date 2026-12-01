import { LitElement, html } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { MinnowCard, feedArticle } from '../card/card.js';
import { styles } from './feed.styles.js';

/**
 * Sets the host's role. A module function rather than an assignment in the class, which the
 * manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setFeedRole(internals: ElementInternals): void {
  internals.role = 'feed';
}

/** A number attribute: absent or not a number reads as `undefined`. */
const optionalNumber = {
  fromAttribute: (value: string | null) => {
    if (value === null || value.trim() === '') return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  },
  toAttribute: (value: number | undefined) => (value === undefined ? null : String(value)),
};

/** Elements that keep Page Up / Page Down for themselves (APG: a widget inside an article keeps its keys). */
const OWNS_PAGE_KEYS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/** Whether `el` can take focus with Tab: tabbable itself, or a host that delegates focus inward. */
function isTabbable(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement) || el.closest('[inert]') || el.hidden) return false;
  if ('disabled' in el && (el as HTMLElement & { disabled?: boolean }).disabled === true)
    return false;
  if (typeof el.checkVisibility === 'function' && !el.checkVisibility()) return false;
  if (el.shadowRoot?.delegatesFocus) {
    return [...el.shadowRoot.querySelectorAll('*')].some(
      (inner) => inner instanceof HTMLElement && inner.tabIndex >= 0 && isTabbable(inner),
    );
  }
  return el.tabIndex >= 0;
}

/** The nearest tabbable element after (or before) `feed` in document order, outside it. */
function tabbableBeside(feed: Element, direction: 'after' | 'before'): HTMLElement | null {
  const all = [
    ...(feed.ownerDocument.body ?? feed.ownerDocument.documentElement).querySelectorAll('*'),
  ];
  const outside = all.filter((el) => !feed.contains(el) && el !== feed);
  const following = (el: Element) =>
    Boolean(feed.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
  const candidates =
    direction === 'after'
      ? outside.filter(following)
      : outside.filter((el) => !following(el)).reverse();
  return candidates.find(isTabbable) ?? null;
}

/** The non-card warning is logged once per page. */
const warned = { nonCard: false };

/** Detail of `minnow-load`. */
export interface MinnowLoadEventDetail {
  /** How many articles the feed holds when it asks for more. */
  loaded: number;
}

/**
 * A feed: a stream of articles that loads more as the reader reaches the end. Implements the
 * WAI-ARIA APG Feed pattern: the `feed` role on the host, each `<minnow-card>` child made an
 * `article` with its position and the set size, Page Down / Page Up between articles, and
 * Control + End / Control + Home out of the feed. The feed doesn't fetch: it fires
 * `minnow-load`, and the page appends cards.
 *
 * @summary Feed. Spec: src/components/feed/feed.spec.md
 *
 * @slot - The articles: `<minnow-card>` elements, in order.
 *
 * @attr {string} label - The feed's name, when there is no visible title.
 * @attr {string} labelledby - ID of the visible title outside the feed, in the same tree; wins over `label`.
 * @attr {number} total - The total number of articles, when known: each article's set size.
 * @attr {boolean} complete - No more articles will load: no more `minnow-load`, and the set size becomes the loaded count.
 * @attr {boolean} busy - Articles are being added or removed (`aria-busy`).
 * @attr {number} load-threshold - `minnow-load` fires when focus or scrolling reaches this many articles from the end. Default 2.
 *
 * @fires {CustomEvent<MinnowLoadEventDetail>} minnow-load - The reader is near the end: fetch and append more cards. `detail: { loaded }`.
 *
 * @csspart base - The stack of articles.
 *
 * @cssprop --minnow-feed-gap - Space between articles. Falls back to `--minnow-space-4`.
 */
@customElement('minnow-feed')
export class MinnowFeed extends LitElement {
  static override styles = styles;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The feed's name, when there is no visible title (decision F). */
  @property() label?: string;

  /** ID of the visible title outside the feed, in the same tree; wins over `label`. */
  @property() labelledby?: string;

  /** The total number of articles, when known (decision C). */
  @property({ converter: optionalNumber }) total: number | undefined = undefined;

  /** No more articles will load (decision B). */
  @property({ type: Boolean, reflect: true }) complete = false;

  /** Articles are being added or removed: `aria-busy` (decision E). */
  @property({ type: Boolean, reflect: true }) busy = false;

  /** `minnow-load` fires within this many articles of the end (decision B). */
  @property({ type: Number, attribute: 'load-threshold' }) loadThreshold = 2;

  /** Cards the feed has made articles, so cards that leave get their own state back. */
  private managed = new Set<MinnowCard>();

  /** Children come and go as the page loads more; renumber on every change. */
  private readonly childObserver = new MutationObserver((records) => {
    this.recoverFocus(records);
    this.requestUpdate();
  });

  /** The article holding focus, so focus can move on if it is removed (decision I). */
  private focusedArticle: MinnowCard | null = null;
  private focusedIndex = -1;

  /** Set by the first scroll, wheel, or touch move after the feed connects. */
  private userScrolled = false;

  private readonly handleScroll = (): void => {
    if (this.userScrolled) return;
    this.userScrolled = true;
    // Re-check now that scrolling counts: the end may already be in view.
    this.observeEnd(this.articles);
  };

  /** The article count when `minnow-load` last fired; it fires again only for a new end. */
  private loadedAtLastLoad = -1;

  /** Watches the last articles: scrolling one into view asks for more (decision B). */
  private readonly endObserver =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => {
          // Only after the user has scrolled: an article already in view when the feed renders
          // isn't a user action (CLAUDE.md 6: events fire on user action only).
          if (this.userScrolled && entries.some((e) => e.isIntersecting)) this.maybeLoad();
        })
      : null;

  constructor() {
    super();
    setFeedRole(this.internals);
  }

  override connectedCallback(): void {
    // Cards inserted with the feed upgrade after it (CLAUDE.md section 5, child upgrade order).
    customElements.upgrade(this);
    super.connectedCallback();
    this.childObserver.observe(this, { childList: true });
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('focusin', this.handleFocusin);
    for (const type of ['scroll', 'wheel', 'touchmove'])
      window.addEventListener(type, this.handleScroll, { capture: true, passive: true });
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.childObserver.disconnect();
    this.endObserver?.disconnect();
    this.removeEventListener('keydown', this.handleKeydown);
    this.removeEventListener('focusin', this.handleFocusin);
    for (const type of ['scroll', 'wheel', 'touchmove'])
      window.removeEventListener(type, this.handleScroll, { capture: true });
  }

  /** Each card's set size: `total`, else the loaded count once `complete`, else -1 (C). */
  get setSize(): number {
    if (this.total !== undefined && this.total >= 0) return this.total;
    return this.complete ? this.articles.length : -1;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncName();
    this.internals.ariaBusy = String(this.busy);
    this.syncArticles();
  }

  /** The feed's name: the `labelledby` element, else `label` (decision F). */
  private syncName(): void {
    const root = this.getRootNode() as Document | ShadowRoot;
    const title = this.labelledby ? root.getElementById?.(this.labelledby) : null;
    this.internals.ariaLabelledByElements = title ? [title] : null;
    this.internals.ariaLabel = title ? null : (this.label ?? null);
  }

  /** Numbers the cards and gives cards that left the feed their own state back. */
  private syncArticles(): void {
    const cards = this.articles;
    const setsize = this.setSize;
    cards.forEach((card, i) => card[feedArticle]({ posinset: i + 1, setsize }));
    for (const card of this.managed) {
      // Release only cards that left for somewhere other than another feed: a card moved to a
      // feed that updated first already has its new place (Stage 7).
      if (!cards.includes(card) && !(card.parentElement instanceof MinnowFeed)) {
        card[feedArticle](null);
      }
    }
    this.managed = new Set(cards);
    this.observeEnd(cards);
    if (!warned.nonCard && [...this.children].some((c) => !(c instanceof MinnowCard))) {
      warned.nonCard = true;
      console.warn(
        'minnow-feed: a feed holds only <minnow-card> articles. Other children are not ' +
          'numbered or reachable with Page Down; put the content in a card, and the feed title ' +
          'before the feed (labelledby).',
        this,
      );
    }
  }

  /** The cards, in order. */
  get articles(): MinnowCard[] {
    return [...this.children].filter((c): c is MinnowCard => c instanceof MinnowCard);
  }

  /**
   * Runs a change (appending or removing cards) with `busy` set, and clears `busy` when the
   * change finishes or throws, so it is never left on (decision E; APG: "extremely important
   * that aria-busy is set to false"). Named `updateArticles`, not the spec's `update`, which is
   * Lit's own render-lifecycle method on every Lit element (departure, Stage 3).
   */
  async updateArticles(change: () => void | Promise<void>): Promise<void> {
    this.busy = true;
    try {
      await change();
    } finally {
      this.busy = false;
    }
  }

  /** The article that contains `node` (the target of an event), or -1. */
  private articleIndexOf(node: EventTarget | null): number {
    const cards = this.articles;
    if (!(node instanceof Node)) return -1;
    return cards.findIndex((card) => card === node || card.contains(node));
  }

  /**
   * APG keys (spec, Keyboard and decision G): Page Down / Page Up to the next / previous
   * article; Control + End / Control + Home to the nearest focusable element after / before the
   * feed. A key a widget inside an article already handled (or a field that uses Page keys)
   * is left alone.
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.metaKey) return;
    const path = event.composedPath();
    const index = this.articleIndexOf(path[0] ?? null);
    if (index < 0) return;
    const cards = this.articles;
    if ((event.key === 'PageDown' || event.key === 'PageUp') && !event.ctrlKey && !event.shiftKey) {
      const inner = path[0];
      if (inner instanceof Element && inner.matches(OWNS_PAGE_KEYS)) return;
      const next = cards[index + (event.key === 'PageDown' ? 1 : -1)];
      if (!next) {
        // At the last article: ask for more (the page appends; the next Page Down moves on).
        if (event.key === 'PageDown') this.maybeLoad();
        return;
      }
      event.preventDefault();
      next.focus();
      return;
    }
    if ((event.key === 'End' || event.key === 'Home') && event.ctrlKey && !event.shiftKey) {
      const target = tabbableBeside(this, event.key === 'End' ? 'after' : 'before');
      if (!target) return;
      event.preventDefault();
      target.focus();
    }
  };

  private readonly handleFocusin = (event: FocusEvent): void => {
    const index = this.articleIndexOf(event.composedPath()[0] ?? null);
    if (index < 0) return;
    this.focusedArticle = this.articles[index];
    this.focusedIndex = index;
    if (index >= this.articles.length - Math.max(1, this.loadThreshold)) this.maybeLoad();
  };

  /**
   * Fires `minnow-load` when the reader nears the end: not while `busy` or `complete`, and once
   * per end (again only after more articles arrive). Called for focus and keys, and for
   * scrolling through the IntersectionObserver once the user has scrolled.
   */
  private maybeLoad(): void {
    const loaded = this.articles.length;
    if (this.busy || this.complete || loaded === this.loadedAtLastLoad) return;
    this.loadedAtLastLoad = loaded;
    this.dispatchEvent(
      new CustomEvent<MinnowLoadEventDetail>('minnow-load', {
        detail: { loaded },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Watches the last `load-threshold` articles for scrolling into view. */
  private observeEnd(cards: MinnowCard[]): void {
    const observer = this.endObserver;
    if (!observer) return;
    observer.disconnect();
    if (this.complete) return;
    for (const card of cards.slice(-Math.max(1, this.loadThreshold))) observer.observe(card);
  }

  /**
   * Focus never drops to the page when the focused article is removed: it moves to the article
   * now in that place, or the last one (decision I; CLAUDE.md 3.5).
   */
  private recoverFocus(records: MutationRecord[]): void {
    const lost = this.focusedArticle;
    if (!lost || this.contains(lost)) return;
    const removed = records.some((r) => [...r.removedNodes].includes(lost));
    if (!removed) return;
    this.focusedArticle = null;
    const active = document.activeElement;
    if (active && active !== document.body && active !== document.documentElement) return;
    const cards = this.articles;
    const next = cards[Math.min(this.focusedIndex, cards.length - 1)];
    next?.focus();
  }

  protected override render() {
    return html`<div part="base"><slot></slot></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-feed': MinnowFeed;
  }
}
