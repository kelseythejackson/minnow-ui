import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { setRovingStop } from '../../internal/roving-tabindex.js';
import { TypeAhead } from '../../internal/type-ahead.js';
import {
  MinnowTreeItem,
  TREE_ITEM_SELECT_EVENT,
  treeItemRequestOpen,
  treeItemState,
} from './tree-item.js';
import { treeStyles } from './treeview.styles.js';

export { MinnowTreeItem };

/** Values accepted by `MinnowTree.selection` (decision F). */
export type MinnowTreeSelection = 'none' | 'single' | 'multiple';

/** Detail of the tree's `minnow-select` and `minnow-activate` (decision G): the item acted on. */
export interface MinnowTreeItemEventDetail {
  item: MinnowTreeItem;
}

/**
 * Sets the host's role. A module function rather than an assignment in the class, which the
 * manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setTreeRole(internals: ElementInternals): void {
  internals.role = 'tree';
}

/** Dispatches `minnow-select` or `minnow-activate` (decision G). A module function, as the others. */
function dispatchItemEvent(
  host: HTMLElement,
  type: 'minnow-select' | 'minnow-activate',
  item: MinnowTreeItem,
): void {
  host.dispatchEvent(
    new CustomEvent<MinnowTreeItemEventDetail>(type, {
      detail: { item },
      bubbles: true,
      composed: true,
    }),
  );
}

/** Accepted values for `selection`; anything else reads as `none`. */
function toSelection(value: unknown): MinnowTreeSelection {
  return value === 'single' || value === 'multiple' ? value : 'none';
}

/** Every item under `root`, in tree order (depth first). */
function itemsUnder(root: Element): MinnowTreeItem[] {
  const out: MinnowTreeItem[] = [];
  const walk = (parent: Element) => {
    for (const child of parent.children) {
      if (child instanceof MinnowTreeItem) {
        out.push(child);
        walk(child);
      }
    }
  };
  walk(root);
  return out;
}

/**
 * A hierarchical list whose branches open and close, with optional single or multiple selection.
 * Implements the WAI-ARIA APG Tree View pattern: the tree and its items take their roles and states
 * through `ElementInternals`, and each parent item keeps its children in a shadow `group`
 * (treeview.spec.md decisions C, D).
 *
 * @summary Tree view. Spec: src/components/treeview/treeview.spec.md
 *
 * @slot - The root `minnow-tree-item`s.
 *
 * @attr {string} label - The tree's name, when there is no visible heading to point at (an invisible name).
 * @attr {string} labelledby - The ID of a visible heading in the same tree; names the tree and wins over `label`.
 * @attr {'none' | 'single' | 'multiple'} selection - Whether items can be selected: none (default), one, or several.
 * @prop {MinnowTreeItem[]} items - Every item, in tree order. Read-only.
 * @prop {MinnowTreeItem[]} selectedItems - The selected items, in tree order. Read-only.
 *
 * @fires {CustomEvent<MinnowTreeItemEventDetail>} minnow-select - The user changed the selection. `detail: { item }`, the item acted on.
 * @fires {CustomEvent<MinnowTreeItemEventDetail>} minnow-activate - The user pressed Enter on, or clicked, an end node. `detail: { item }`.
 *
 * @csspart base - The tree's container.
 *
 * @cssprop --minnow-tree-fg - Text. Falls back to `--minnow-color-text`. The other `--minnow-tree-*` tokens style the items (see `minnow-tree-item`).
 */
@customElement('minnow-tree')
export class MinnowTree extends LitElement {
  static override styles = treeStyles;

  /** The tree's name, when there is no visible heading (decision J). */
  @property() label?: string;

  /** The ID of a visible heading in the same tree; wins over `label` (decision J). */
  @property() labelledby?: string;

  private selectionValue: MinnowTreeSelection = 'none';

  /** `none` (default), `single`, or `multiple` (decision F); other values read as `none`. */
  @property({ reflect: true })
  get selection(): MinnowTreeSelection {
    return this.selectionValue;
  }
  set selection(value: MinnowTreeSelection) {
    const old = this.selectionValue;
    this.selectionValue = toSelection(value);
    this.requestUpdate('selection', old);
  }

  /** The tree's role and states (decision C). */
  private readonly internals: ElementInternals = this.attachInternals();

  /** Items added, removed, or moved anywhere in the tree (decision D). */
  private readonly observer = new MutationObserver(() => {
    this.syncItems();
    this.syncStop();
  });

  /** The item that is the tree's Tab stop (roving tabindex). */
  private stopItem: MinnowTreeItem | null = null;

  /** The stop's place among the visible items, so a removed stop is replaced by the next. */
  private stopIndex = 0;

  /** The most recently selected item, where Shift ranges start (multiple selection). */
  private anchorItem: MinnowTreeItem | null = null;

  private readonly typeAhead = new TypeAhead();

  constructor() {
    super();
    setTreeRole(this.internals);
    this.addEventListener(TREE_ITEM_SELECT_EVENT, this.handleItemSelected);
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('click', this.handleClick);
    this.addEventListener('focusin', this.handleFocusIn);
    // Opening or closing a branch changes which items are visible.
    this.addEventListener('minnow-open', this.handleBranchChange);
    this.addEventListener('minnow-close', this.handleBranchChange);
  }

  /** The items a user can reach: roots, and the children of open parents, in order. */
  get visibleItems(): MinnowTreeItem[] {
    const out: MinnowTreeItem[] = [];
    const walk = (parent: Element) => {
      for (const child of parent.children) {
        if (!(child instanceof MinnowTreeItem) || child.hidden) continue;
        out.push(child);
        if (child.open) walk(child);
      }
    };
    walk(this);
    return out;
  }

  private readonly handleBranchChange = (): void => {
    this.syncStop();
  };

  /**
   * Keeps exactly one visible item as the Tab stop (roving tabindex): the current stop while it is
   * visible; else, on first sync, the (first) selected item or the first item; else the item now
   * at the removed stop's place, or the last. If focus was on a stop that went away, it moves to
   * the new stop (focus rules).
   */
  private syncStop(): void {
    const visible = this.visibleItems;
    let stop = this.stopItem;
    const lost = stop !== null && !visible.includes(stop);
    if (!stop || lost) {
      const selected = visible.find((i) => i.selected);
      stop = lost
        ? (visible[Math.min(this.stopIndex, visible.length - 1)] ?? null)
        : (selected ?? visible[0] ?? null);
    }
    this.stopItem = stop;
    this.stopIndex = stop ? visible.indexOf(stop) : 0;
    setRovingStop(this.items, stop ?? undefined);
    if (lost && stop && (document.activeElement === document.body || !document.activeElement)) {
      stop.focus();
    }
  }

  /** Moves focus to `item` and makes it the Tab stop. */
  private focusItem(item: MinnowTreeItem | undefined): void {
    if (!item) return;
    this.stopItem = item;
    this.stopIndex = this.visibleItems.indexOf(item);
    setRovingStop(this.items, item);
    item.focus();
  }

  /** Focus landing on an item (a click, `focus()`) makes it the Tab stop. */
  private readonly handleFocusIn = (event: FocusEvent): void => {
    const item = event.target;
    if (!(item instanceof MinnowTreeItem) || item === this.stopItem) return;
    this.stopItem = item;
    this.stopIndex = this.visibleItems.indexOf(item);
    setRovingStop(this.items, item);
  };

  /** The item an event belongs to: the innermost item in its path. */
  private itemOf(event: Event): MinnowTreeItem | null {
    return (
      event.composedPath().find((n): n is MinnowTreeItem => n instanceof MinnowTreeItem) ?? null
    );
  }

  /** The item's parent item, or null for a root item. */
  private parentOf(item: MinnowTreeItem): MinnowTreeItem | null {
    const parent = item.parentElement;
    return parent instanceof MinnowTreeItem ? parent : null;
  }

  /**
   * Runs a user selection change and fires `minnow-select` when the selection changed (decision G).
   * `item` is the item acted on.
   */
  private userSelect(item: MinnowTreeItem, change: () => void): void {
    const before = this.items.map((i) => i.selected).join();
    change();
    if (this.items.map((i) => i.selected).join() === before) return;
    dispatchItemEvent(this, 'minnow-select', item);
  }

  /** Single selection: select `item` only. */
  private selectOnly(item: MinnowTreeItem): void {
    if (item.disabled) return;
    for (const other of this.items) if (other !== item && other.selected) other.selected = false;
    item.selected = true;
    this.anchorItem = item;
  }

  /** Multiple selection: toggle `item`; a newly selected item becomes the anchor. */
  private toggleSelected(item: MinnowTreeItem): void {
    if (item.disabled) return;
    item.selected = !item.selected;
    if (item.selected) this.anchorItem = item;
  }

  /** Multiple selection: add the enabled visible items from `a` to `b` (either order). */
  private selectRange(a: MinnowTreeItem, b: MinnowTreeItem): void {
    const visible = this.visibleItems;
    const i = visible.indexOf(a);
    const j = visible.indexOf(b);
    if (i < 0 || j < 0) return;
    for (const item of visible.slice(Math.min(i, j), Math.max(i, j) + 1)) {
      if (!item.disabled) item.selected = true;
    }
  }

  /**
   * The default action (decision G): a parent opens or closes; an end node fires
   * `minnow-activate`. In single selection, the item is selected first.
   */
  private activate(item: MinnowTreeItem, select: () => void): void {
    if (this.selection !== 'none') this.userSelect(item, select);
    if (item.isParent) {
      item[treeItemRequestOpen](!item.open);
    } else if (!item.disabled) {
      dispatchItemEvent(this, 'minnow-activate', item);
    }
  }

  /** Every key in the spec's keyboard summary. Focus is on an item host. */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    const item = this.itemOf(event);
    if (!item || event.altKey) return;
    const { key, shiftKey } = event;
    const mod = event.ctrlKey || event.metaKey;
    const visible = this.visibleItems;
    const at = visible.indexOf(item);
    const multiple = this.selection === 'multiple';
    const handled = (): void => event.preventDefault();

    if (!mod && (key === 'ArrowDown' || key === 'ArrowUp')) {
      handled();
      const target = visible[at + (key === 'ArrowDown' ? 1 : -1)];
      if (!target) return;
      this.focusItem(target);
      if (multiple && shiftKey && !target.disabled) {
        this.userSelect(target, () => {
          target.selected = true;
          this.anchorItem = target;
        });
      }
      return;
    }
    if (!mod && !shiftKey && key === 'ArrowRight') {
      handled();
      if (!item.isParent) return;
      if (!item.open) item[treeItemRequestOpen](true);
      else this.focusItem(item.items.find((c) => !c.hidden));
      return;
    }
    if (!mod && !shiftKey && key === 'ArrowLeft') {
      handled();
      if (item.isParent && item.open) item[treeItemRequestOpen](false);
      else this.focusItem(this.parentOf(item) ?? undefined);
      return;
    }
    if (key === 'Home' || key === 'End') {
      handled();
      const target = key === 'Home' ? visible[0] : visible[visible.length - 1];
      if (multiple && mod && shiftKey && target) {
        this.userSelect(item, () => {
          this.selectRange(item, target);
          this.anchorItem = item;
        });
      }
      if (!mod || shiftKey) this.focusItem(target);
      return;
    }
    if (key === 'Enter' && !mod) {
      handled();
      this.activate(item, () => {
        if (this.selection === 'single') this.selectOnly(item);
      });
      return;
    }
    if (key === ' ' && !mod) {
      handled();
      if (this.selection === 'single') this.userSelect(item, () => this.selectOnly(item));
      else if (multiple && shiftKey) {
        const anchor =
          this.anchorItem && visible.includes(this.anchorItem) ? this.anchorItem : item;
        this.userSelect(item, () => this.selectRange(anchor, item));
      } else if (multiple) this.userSelect(item, () => this.toggleSelected(item));
      return;
    }
    if (multiple && mod && !shiftKey && key.toLowerCase() === 'a') {
      handled();
      const enabled = this.items.filter((i) => !i.disabled);
      const all = enabled.length > 0 && enabled.every((i) => i.selected);
      this.userSelect(item, () => {
        for (const i of enabled) i.selected = !all;
      });
      return;
    }
    if (key === '*' && !mod) {
      // Opens every closed sibling at the focused item's level; focus stays (APG, decision E).
      handled();
      const parent = item.parentElement;
      const siblings = parent ? [...parent.children] : [];
      for (const sibling of siblings) {
        if (sibling instanceof MinnowTreeItem && sibling.isParent && !sibling.open) {
          sibling[treeItemRequestOpen](true);
        }
      }
      return;
    }
    if (TypeAhead.isTypeAheadKey(event)) {
      const match = this.typeAhead.type(
        event.key,
        visible.map((i) => i.labelText),
        at,
      );
      if (match >= 0) {
        handled();
        this.focusItem(visible[match]);
      }
    }
  };

  /**
   * Clicks (decisions E, F, G). The chevron opens or closes the branch only. Elsewhere on a row:
   * the default action, with single selection selecting the item, and multiple selection toggling
   * it (Shift: the range from the anchor).
   */
  private readonly handleClick = (event: MouseEvent): void => {
    const item = this.itemOf(event);
    if (!item) return;
    const path = event.composedPath();
    const onRow = path.some(
      (n) =>
        n instanceof HTMLElement &&
        n.getAttribute('part') === 'row' &&
        n.getRootNode() === item.shadowRoot,
    );
    if (!onRow) return;
    const onChevron = path.some(
      (n) => n instanceof HTMLElement && n.getAttribute('part') === 'chevron',
    );
    if (onChevron) {
      item[treeItemRequestOpen](!item.open);
      return;
    }
    const multiple = this.selection === 'multiple';
    this.activate(item, () => {
      if (this.selection === 'single') this.selectOnly(item);
      else if (multiple && event.shiftKey && this.anchorItem)
        this.selectRange(this.anchorItem, item);
      else if (multiple) this.toggleSelected(item);
    });
  };

  /** Single selection: an item selected in code or markup deselects the others. */
  private readonly handleItemSelected = (event: Event): void => {
    if (this.selection !== 'single') return;
    const chosen = event.target;
    for (const item of this.items) if (item !== chosen && item.selected) item.selected = false;
  };

  /**
   * Gives every item its declared level, position among its siblings, and set size (decision D),
   * and whether it is selectable (F). In single selection, only the last selected item stays
   * selected (as a native single list).
   */
  private syncItems(): void {
    const selectable = this.selection !== 'none';
    const visit = (parent: Element, level: number) => {
      const siblings = [...parent.children].filter(
        (c): c is MinnowTreeItem => c instanceof MinnowTreeItem,
      );
      siblings.forEach((item, i) => {
        item[treeItemState]({ level, posInSet: i + 1, setSize: siblings.length, selectable });
        visit(item, level + 1);
      });
    };
    visit(this, 1);
    if (this.selection === 'single') {
      const selected = this.selectedItems;
      for (const item of selected.slice(0, -1)) item.selected = false;
    }
  }

  /** The tree's name (decision J): `labelledby`'s heading, else `label`. */
  private syncName(): void {
    const id = this.labelledby;
    const root = this.getRootNode() as Document | ShadowRoot;
    const heading = id ? root.getElementById?.(id) : null;
    if (heading) {
      this.internals.ariaLabel = null;
      const current = this.internals.ariaLabelledByElements ?? [];
      if (current.length !== 1 || current[0] !== heading) {
        this.internals.ariaLabelledByElements = [heading];
      }
    } else {
      this.internals.ariaLabelledByElements = null;
      this.internals.ariaLabel = this.label ?? null;
    }
    this.internals.ariaMultiSelectable = this.selection === 'multiple' ? 'true' : null;
  }

  /** Every item, in tree order. */
  get items(): MinnowTreeItem[] {
    return itemsUnder(this);
  }

  /** The selected items, in tree order. */
  get selectedItems(): MinnowTreeItem[] {
    return this.items.filter((i) => i.selected);
  }

  /** Opens every parent item, without events. */
  expandAll(): void {
    for (const item of this.items) if (item.isParent) item.show();
  }

  /** Closes every parent item, without events. */
  collapseAll(): void {
    for (const item of this.items) item.hide();
  }

  override connectedCallback(): void {
    // Items inserted with the tree connect before they upgrade (CLAUDE.md section 5).
    customElements.upgrade(this);
    super.connectedCallback();
    this.observer.observe(this, { childList: true, subtree: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
    this.typeAhead.reset();
  }

  protected override updated(): void {
    this.syncName();
    this.syncItems();
    this.syncStop();
  }

  override render() {
    return html`<div part="base"><slot></slot></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-tree': MinnowTree;
  }
  interface HTMLElementEventMap {
    'minnow-activate': CustomEvent<MinnowTreeItemEventDetail>;
  }
}
