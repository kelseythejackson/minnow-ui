import { LitElement, html } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { groupStyles } from './tag.styles.js';
import { isTagItem, tagItem, tagLabel } from './tag-item.js';
import type { TagItem } from './tag-item.js';

/**
 * Gives the host its `list` role. A module function rather than an assignment in the class, which
 * the manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setGroupRole(internals: ElementInternals): void {
  internals.role = 'list';
}

/**
 * Overrides the built-in "<label> removed" status for one group (the `tagRemoved` term), given
 * the removed tag's text. Return `undefined` to use the term.
 */
export type MinnowTagGroupStatusFormatter = (label: string) => string | undefined;

/** A tag whose `minnow-remove` fired and that the page hasn't removed yet. */
interface PendingRemoval {
  /** Its text when the event fired, for the status. */
  label: string;
  /** The group's other children after and before it then, nearest first: the fallback when the
   *  mutation record's own neighbours have gone too (several tags removed at once). */
  after: Element[];
  before: Element[];
}

/** Whether nothing has focus: where focus lands when the focused element is removed. */
function focusDropped(): boolean {
  const active = document.activeElement;
  return active === null || active === document.body;
}

/**
 * A named list of `<minnow-tag>` elements that wraps onto as many rows as it needs. When the user
 * removes a tag, the group moves focus to the next tag's remove button, else the previous one's,
 * else itself, and announces the removal. There is no WAI-ARIA APG pattern for tags
 * (tag.spec.md, Deviations).
 *
 * @summary Tag group. Spec: src/components/tag/tag.spec.md
 *
 * @attr {string} label - The list's accessible name, not shown. Where the page has a visible heading, reference it with `aria-labelledby` on the group instead.
 *
 * @slot - `<minnow-tag>` elements.
 *
 * @csspart base - The wrapping row of tags.
 *
 * @cssprop --minnow-tag-group-gap - Space between tags, both axes. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-tag-group-radius - The group's focus ring corners, when it takes focus after its last tag is removed. Falls back to `--minnow-radius-box`.
 * @cssprop --minnow-tag-min-block-size - The row's minimum height, shared with the tags, so an empty focused group still has a ring with a shape. Falls back to `--minnow-size-control-xs` (24px).
 * @cssprop --minnow-tag-focus-ring-color - The group's focus ring, shared with the tags' remove buttons. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-tag-focus-ring-width - Focus ring width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-tag-focus-ring-offset - Focus ring offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-tag-group')
export class MinnowTagGroup extends LitElement {
  static override styles = groupStyles;

  private readonly internals: ElementInternals = this.attachInternals();

  private readonly localize = new LocalizeController(this);

  /** The status region's text: empty, then "Apples removed" a frame after a removal. */
  @state() private statusText = '';

  /** Tags whose `minnow-remove` fired, until the page removes them (decision E). */
  private readonly pending = new Map<TagItem, PendingRemoval>();

  /** Sees tags leave; `focusout` can't be used, as only Chromium fires it on removal. */
  private readonly childObserver = new MutationObserver((records) => this.handleMutations(records));

  /** The frame that fills the status, so a newer removal replaces an older message. */
  private statusFrame = 0;

  constructor() {
    super();
    // The list role is on the host (tag.spec.md, decision C): a shadow list around a slot fails axe
    // on the author's page, and an author's own aria-labelledby on the host names the list.
    setGroupRole(this.internals);
    // Registered first, so it runs before a page listener on the group removes the tag.
    this.addEventListener('minnow-remove', (event) => this.handleRemove(event));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.childObserver.observe(this, { childList: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.childObserver.disconnect();
    this.pending.clear();
    cancelAnimationFrame(this.statusFrame);
  }

  /** The list's accessible name, not shown. */
  @property() label = '';

  /**
   * Overrides the `tagRemoved` term for this group ("Apples removed"). `undefined` until set.
   */
  @property({ attribute: false }) statusFormatter: MinnowTagGroupStatusFormatter | undefined;

  protected override willUpdate(changed: PropertyValues<this>): void {
    // An author's aria-label or aria-labelledby on the host wins over this (it carries the role).
    if (changed.has('label')) this.internals.ariaLabel = this.label === '' ? null : this.label;
  }

  /** Marks a child tag "removal requested" (tag.spec.md, Lifecycle). */
  private handleRemove(event: Event): void {
    const tag = event.target;
    if (!(tag instanceof Node) || !isTagItem(tag)) return;
    // A page listener on the tag itself may already have removed it; the event's path still shows
    // it was this group's child, and the mutation record has its neighbours.
    const path = event.composedPath();
    const between = path.slice(path.indexOf(tag) + 1, path.indexOf(this));
    const child =
      tag.parentNode === this ||
      (tag.parentNode === null &&
        path.includes(this) &&
        between.every(
          (n) => n === this.shadowRoot || (n as Node).getRootNode?.() === this.shadowRoot,
        ));
    if (!child) return;
    const children = [...this.children];
    const index = children.indexOf(tag); // -1 when already removed: no fallback neighbours
    this.pending.set(tag, {
      label: tag[tagLabel](),
      after: index < 0 ? [] : children.slice(index + 1),
      before: index < 0 ? [] : children.slice(0, index).reverse(),
    });
  }

  /**
   * A tag removed after its `minnow-remove`: focus moves to the next tag's remove button, else the
   * previous one's, else the group, if focus fell to the body; then the removal is announced
   * (decisions E and F). A tag moved (still connected) keeps no mark; a tag removed in code with no
   * event is not in `pending`, so nothing happens.
   */
  private handleMutations(records: MutationRecord[]): void {
    let announced: string | undefined;
    for (const record of records) {
      for (const node of record.removedNodes) {
        if (!isTagItem(node)) continue;
        const removal = this.pending.get(node);
        if (!removal) continue;
        this.pending.delete(node);
        if (node.isConnected) continue; // moved, by a framework or the page: not a removal
        if (focusDropped()) {
          this.focusAfterRemoval([
            ...this.walk(record.nextSibling, 'nextSibling'),
            ...removal.after,
            ...this.walk(record.previousSibling, 'previousSibling'),
            ...removal.before,
          ]);
        }
        announced = removal.label;
      }
    }
    if (announced !== undefined) this.announce(announced);
  }

  /** The group's children from `start` on, in one direction, if `start` is still one of them. */
  private walk(start: Node | null, direction: 'nextSibling' | 'previousSibling'): Node[] {
    const nodes: Node[] = [];
    for (let node = start; node && node.parentNode === this; node = node[direction])
      nodes.push(node);
    return nodes;
  }

  /** Focuses the first candidate's remove button that takes focus, else the group itself. */
  private focusAfterRemoval(candidates: Node[]): void {
    for (const node of candidates) {
      if (node.parentNode !== this || !isTagItem(node)) continue;
      const button = node[tagItem]();
      if (!button) continue;
      button.focus();
      // A hidden tag's button doesn't take focus; try the next one.
      if ((button.getRootNode() as ShadowRoot).activeElement === button) return;
    }
    // The last resort: the group, a named list, with a temporary tabindex (Random Content's rule).
    if (!this.hasAttribute('tabindex')) {
      this.setAttribute('tabindex', '-1');
      this.addEventListener('blur', () => this.removeAttribute('tabindex'), { once: true });
    }
    this.focus();
  }

  /** Empties the status, then fills it a frame later (Copy Button's rule; decision F). */
  private announce(label: string): void {
    this.statusText = '';
    cancelAnimationFrame(this.statusFrame);
    this.statusFrame = requestAnimationFrame(() => {
      this.statusText =
        this.statusFormatter?.(label) ?? this.localize.term('tagRemoved', label).trim();
    });
  }

  protected override render() {
    // The status region exists, empty, from the first render, so a later message is announced
    // (Copy Button's rule); it is filled a frame after a removal (decision F).
    return html`<div part="base"><slot></slot></div>
      <span class="status" role="status">${this.statusText}</span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-tag-group': MinnowTagGroup;
  }
}
