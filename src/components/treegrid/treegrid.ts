import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { pageIndex } from '../../internal/listbox-model.js';
import { isToolbarItem, toolbarItem } from '../../internal/toolbar-item.js';
import type { ToolbarItemHandle } from '../../internal/toolbar-item.js';
import { MinnowTreegridCell } from './treegrid-cell.js';
import {
  MinnowTreegridRow,
  TREEGRID_ROW_SELECT_EVENT,
  treegridRowRequestOpen,
  treegridRowState,
  treegridRowStop,
} from './treegrid-row.js';
import { gridStyles } from './treegrid.styles.js';

export { MinnowTreegridCell, MinnowTreegridRow };

/** Values accepted by `MinnowTreegrid.selection` (decision G). */
export type MinnowTreegridSelection = 'none' | 'single' | 'multiple';

/**
 * Detail of the treegrid's `minnow-select` (decision H): the row acted on. Its own type, as the
 * event name is shared (CLAUDE.md section 5, event typing).
 */
export interface MinnowTreegridSelectEventDetail {
  row: MinnowTreegridRow;
}

/**
 * Detail of the treegrid's `minnow-activate` (decision H): the row, and the cell when Enter was
 * pressed on a cell (`null` on the row itself).
 */
export interface MinnowTreegridActivateEventDetail {
  row: MinnowTreegridRow;
  cell: MinnowTreegridCell | null;
}

/**
 * Sets the host's role. A module function rather than an assignment in the class, which the
 * manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setTreegridRole(internals: ElementInternals): void {
  internals.role = 'treegrid';
}

/** Dispatches `minnow-select` (decision H). A module function, as the other components' events. */
function dispatchSelect(host: HTMLElement, row: MinnowTreegridRow): void {
  host.dispatchEvent(
    new CustomEvent<MinnowTreegridSelectEventDetail>('minnow-select', {
      detail: { row },
      bubbles: true,
      composed: true,
    }),
  );
}

/** Dispatches `minnow-activate` (decision H). */
function dispatchActivate(
  host: HTMLElement,
  row: MinnowTreegridRow,
  cell: MinnowTreegridCell | null,
): void {
  host.dispatchEvent(
    new CustomEvent<MinnowTreegridActivateEventDetail>('minnow-activate', {
      detail: { row, cell },
      bubbles: true,
      composed: true,
    }),
  );
}

/** Native elements that take focus (decision D). `[tabindex]` is checked on its own. */
const NATIVE_FOCUSABLE =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, iframe, summary, ' +
  '[contenteditable]:not([contenteditable="false"])';

/** Where focus rests in the treegrid: a row itself (`cell` null), or one of its cells. */
interface Stop {
  row: MinnowTreegridRow;
  cell: MinnowTreegridCell | null;
}

/** Accepted values for `selection`; anything else reads as `none`. */
function toSelection(value: unknown): MinnowTreegridSelection {
  return value === 'single' || value === 'multiple' ? value : 'none';
}

/** Every body row under `root`, in tree order (depth first); `visible` skips closed branches. */
function rowsUnder(root: Element, visible: boolean): MinnowTreegridRow[] {
  const out: MinnowTreegridRow[] = [];
  const walk = (parent: Element) => {
    for (const child of parent.children) {
      if (!(child instanceof MinnowTreegridRow) || child.isHeader) continue;
      if (visible && child.hidden) continue;
      out.push(child);
      if (!visible || child.open) walk(child);
    }
  };
  walk(root);
  return out;
}

/**
 * A grid of rows whose branches open and close, with focusable rows and cells and optional single
 * or multiple row selection. Implements the WAI-ARIA APG Treegrid pattern: rows are nested as the
 * hierarchy is, each row's `row` role sits in its own shadow root, and the columns line up through
 * CSS subgrid (treegrid.spec.md decisions A, B, K).
 *
 * @summary Treegrid. Spec: src/components/treegrid/treegrid.spec.md
 *
 * @slot - The root `minnow-treegrid-row`s, the first optionally a `header` row.
 *
 * @attr {string} label - The treegrid's name, when there is no visible heading to point at (an invisible name).
 * @attr {string} labelledby - The ID of a visible heading in the same tree; names the treegrid and wins over `label`.
 * @attr {'none' | 'single' | 'multiple'} selection - Whether rows can be selected: none (default), one, or several.
 * @prop {MinnowTreegridRow[]} rows - Every body row (not the header row), in tree order. Read-only.
 * @prop {MinnowTreegridRow[]} visibleRows - The body rows not inside a closed branch, in tree order. Read-only.
 * @prop {MinnowTreegridRow[]} selectedRows - The selected rows, in tree order. Read-only.
 *
 * @fires {CustomEvent<MinnowTreegridSelectEventDetail>} minnow-select - The user changed the selection. `detail: { row }`, the row acted on.
 * @fires {CustomEvent<MinnowTreegridActivateEventDetail>} minnow-activate - The user pressed Enter on a leaf row, or on a cell without a widget in one. `detail: { row, cell }`.
 *
 * @csspart base - The grid and its scroll container.
 *
 * @cssprop --minnow-treegrid-columns - The grid's column template. Falls back to one `auto` column per cell of the first row.
 * @cssprop --minnow-treegrid-max-block-size - Height at which the grid scrolls. Falls back to `none`.
 * @cssprop --minnow-treegrid-radius - The grid's corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-treegrid-fg - Text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-treegrid-bg - Background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-treegrid-header-fg - Header row text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-treegrid-header-bg - Header row background. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-treegrid-border-color - Row borders; CanvasText in forced colors. Falls back to `--minnow-color-border-subtle`.
 * @cssprop --minnow-treegrid-border-width - Row borders. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-treegrid-bg-hover - A body row on hover. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-treegrid-bg-selected - Selected row; Highlight in forced colors. Falls back to `--minnow-color-selected-bg`.
 * @cssprop --minnow-treegrid-fg-selected - Selected row text; HighlightText in forced colors. Falls back to `--minnow-color-selected-fg`.
 * @cssprop --minnow-treegrid-indicator-color - Bar at a selected row's inline-start edge. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-treegrid-indicator-width - Width of that bar. Falls back to `--minnow-indicator-width`.
 * @cssprop --minnow-treegrid-fg-disabled - Disabled rows; GrayText in forced colors. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-treegrid-indent - Indent per level, in the first cell. Falls back to `--minnow-space-6` (24px).
 * @cssprop --minnow-treegrid-cell-padding-block - Cell block padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-treegrid-cell-padding-inline - Cell inline padding. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-treegrid-row-min-size - Minimum row height (24 CSS px target). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-treegrid-chevron-size - The chevron and busy indicator drawings (the chevron's target stays 24px). Falls back to `--minnow-control-size`.
 * @cssprop --minnow-treegrid-focus-ring-color - Row and cell focus; CanvasText in forced colors. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-treegrid-focus-ring-width - Their width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-treegrid-focus-ring-offset - The cell ring's inset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-treegrid')
export class MinnowTreegrid extends LitElement {
  static override styles = gridStyles;

  /** The treegrid's name, when there is no visible heading (decision M). */
  @property() label?: string;

  /** The ID of a visible heading in the same tree; wins over `label` (decision M). */
  @property() labelledby?: string;

  private selectionValue: MinnowTreegridSelection = 'none';

  /** `none` (default), `single`, or `multiple` (decision G); other values read as `none`. */
  @property({ reflect: true })
  get selection(): MinnowTreegridSelection {
    return this.selectionValue;
  }
  set selection(value: MinnowTreegridSelection) {
    const old = this.selectionValue;
    this.selectionValue = toSelection(value);
    this.requestUpdate('selection', old);
  }

  /** The treegrid's role and states (decision B). */
  private readonly internals: ElementInternals = this.attachInternals();

  /** Rows added, removed, or moved anywhere in the treegrid: re-sync the structure. */
  private readonly observer = new MutationObserver(() => this.requestUpdate());

  /** Where focus rests: the treegrid's Tab stop (roving tabindex, decision C). */
  private stop: Stop | null = null;

  /** The stop row's place among the visible rows, so a removed stop is replaced by the next. */
  private stopIndex = 0;

  /** The most recently selected row, where Shift ranges start (multiple selection). */
  private anchorRow: MinnowTreegridRow | null = null;

  /** Author widgets in cells whose `tabindex` Minnow manages, with their own value (decision D). */
  private readonly ownTabindex = new Map<HTMLElement, string | null>();

  /** Minnow controls in cells that manage their own Tab stop (`toolbarItem`), decision D. */
  private readonly handles = new Map<HTMLElement, ToolbarItemHandle>();

  constructor() {
    super();
    setTreegridRole(this.internals);
    this.addEventListener(TREEGRID_ROW_SELECT_EVENT, this.handleRowSelected);
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('click', this.handleClick);
    this.addEventListener('focusin', this.handleFocusIn);
    // Opening or closing a branch changes which rows are visible.
    this.addEventListener('minnow-open', this.handleBranchChange);
    this.addEventListener('minnow-close', this.handleBranchChange);
  }

  private readonly handleBranchChange = (): void => {
    this.syncStop();
  };

  /**
   * The widgets in a cell (decision D): native focusable elements, elements with a non-negative
   * `tabindex` of their own, and Minnow controls (a `toolbarItem` hook, or a shadow root that
   * delegates focus), not looking inside a widget.
   */
  private widgetsIn(cell: MinnowTreegridCell): HTMLElement[] {
    const out: HTMLElement[] = [];
    const walk = (parent: Element) => {
      for (const child of parent.children) {
        if (!(child instanceof HTMLElement)) continue;
        const own = this.ownTabindex.has(child)
          ? this.ownTabindex.get(child)
          : child.getAttribute('tabindex');
        const widget =
          isToolbarItem(child) ||
          child.shadowRoot?.delegatesFocus === true ||
          (own !== null && own !== undefined && Number(own) >= 0) ||
          child.matches(NATIVE_FOCUSABLE);
        if (widget && !child.matches(':disabled')) out.push(child);
        else walk(child);
      }
    };
    walk(cell);
    return out;
  }

  /** What takes focus for a stop: the row, a cell's single widget, or the cell (decision D). */
  private targetOf(stop: Stop): HTMLElement {
    if (!stop.cell) return stop.row;
    const widgets = this.widgetsIn(stop.cell);
    if (widgets.length !== 1) return stop.cell;
    const widget = widgets[0];
    return (isToolbarItem(widget) ? this.handleOf(widget).stops?.()[0] : undefined) ?? widget;
  }

  /** The `toolbarItem` handle of a Minnow control in a cell, joined once. */
  private handleOf(widget: HTMLElement & { [toolbarItem]?: unknown }): ToolbarItemHandle {
    let handle = this.handles.get(widget);
    if (!handle) {
      handle = isToolbarItem(widget) ? widget[toolbarItem]({ orientation: 'horizontal' }) : {};
      this.handles.set(widget, handle);
    }
    return handle;
  }

  /**
   * Puts a widget in the Tab order (its row has focus) or takes it out (decision D): a Minnow
   * control through its `toolbarItem` hook, anything else by `tabindex`, putting back the
   * author's own value.
   */
  private setWidgetTabbable(widget: HTMLElement, on: boolean): void {
    if (isToolbarItem(widget)) {
      const handle = this.handleOf(widget);
      if (handle.setStop) {
        handle.setStop(on);
        return;
      }
    }
    if (!this.ownTabindex.has(widget))
      this.ownTabindex.set(widget, widget.getAttribute('tabindex'));
    const own = this.ownTabindex.get(widget) ?? null;
    if (on) {
      if (own === null) widget.removeAttribute('tabindex');
      else widget.setAttribute('tabindex', own);
    } else if (widget.getAttribute('tabindex') !== '-1') {
      widget.setAttribute('tabindex', '-1');
    }
  }

  /** Widgets that left the treegrid get their own `tabindex` back, and leave Minnow controls. */
  private releaseWidgets(current: Set<HTMLElement>): void {
    for (const [widget, own] of this.ownTabindex) {
      if (current.has(widget)) continue;
      this.ownTabindex.delete(widget);
      if (own === null) widget.removeAttribute('tabindex');
      else widget.setAttribute('tabindex', own);
    }
    for (const [widget, handle] of this.handles) {
      if (current.has(widget)) continue;
      this.handles.delete(widget);
      handle.leave?.();
    }
  }

  /**
   * Keeps one place as the treegrid's Tab stop (roving tabindex, decision C), and the stop row's
   * widgets in the Tab order (decision D). The stop stays while visible; else, on first sync, the
   * first selected row or the first row; else, for a row in a closed branch, its nearest visible
   * ancestor; else the row now at the removed stop's place, or the last. If focus was on a stop
   * that went away, it moves to the new stop (focus rules).
   */
  private syncStop(): void {
    const visible = this.visibleRows;
    let stop = this.stop;
    const lost = stop !== null && !visible.includes(stop.row);
    if (stop && stop.cell && stop.cell.parentElement !== stop.row)
      stop = { row: stop.row, cell: null };
    if (!stop || lost) {
      let row: MinnowTreegridRow | null = null;
      if (stop && lost && this.contains(stop.row)) {
        for (let p = stop.row.parentElement; p instanceof MinnowTreegridRow; p = p.parentElement) {
          if (visible.includes(p)) {
            row = p;
            break;
          }
        }
      }
      row ??= lost
        ? (visible[Math.min(this.stopIndex, visible.length - 1)] ?? null)
        : (visible.find((r) => r.selected) ?? visible[0] ?? null);
      stop = row ? { row, cell: null } : null;
    }
    this.stop = stop;
    this.stopIndex = stop ? visible.indexOf(stop.row) : 0;
    this.applyStop();
    if (lost && stop && (document.activeElement === document.body || !document.activeElement)) {
      this.targetOf(stop).focus();
    }
  }

  /** Writes the roving `tabindex` for the current stop on rows, cells, and widgets. */
  private applyStop(): void {
    const stop = this.stop;
    const current = new Set<HTMLElement>();
    for (const row of this.rows) {
      row[treegridRowStop](stop !== null && stop.row === row && stop.cell === null);
      const inStopRow = stop !== null && stop.row === row;
      for (const cell of row.cells) {
        const widgets = this.widgetsIn(cell);
        // A cell host with tabindex -1 would take its slotted widgets out of the Tab order
        // (CLAUDE.md 5, roving over shadow hosts), so a cell holding widgets in the stop row has
        // none unless it is the stop itself (0, which keeps its widgets after it).
        const value =
          widgets.length === 1
            ? null
            : stop?.cell === cell
              ? '0'
              : inStopRow && widgets.length > 1
                ? null
                : '-1';
        if (value === null) cell.removeAttribute('tabindex');
        else if (cell.getAttribute('tabindex') !== value) cell.setAttribute('tabindex', value);
        for (const widget of widgets) {
          current.add(widget);
          this.setWidgetTabbable(widget, inStopRow);
        }
      }
    }
    this.releaseWidgets(current);
  }

  /** Moves focus to a row or cell and makes it the Tab stop. */
  private focusStop(stop: Stop | null): void {
    if (!stop) return;
    this.stop = stop;
    this.stopIndex = this.visibleRows.indexOf(stop.row);
    this.applyStop();
    this.targetOf(stop).focus();
  }

  /** The row and cell an event belongs to: the innermost of each in its path. */
  private stopOf(event: Event): Stop | null {
    const path = event.composedPath();
    const row = path.find((n): n is MinnowTreegridRow => n instanceof MinnowTreegridRow);
    if (!row || row.isHeader || !this.contains(row)) return null;
    const cell = path.find((n): n is MinnowTreegridCell => n instanceof MinnowTreegridCell) ?? null;
    return { row, cell: cell && cell.parentElement === row ? cell : null };
  }

  /** Focus landing on a row, a cell, or a widget (a click, `focus()`) makes it the Tab stop. */
  private readonly handleFocusIn = (event: FocusEvent): void => {
    const stop = this.stopOf(event);
    if (!stop || (stop.row === this.stop?.row && stop.cell === this.stop?.cell)) return;
    this.stop = stop;
    this.stopIndex = this.visibleRows.indexOf(stop.row);
    this.applyStop();
  };

  /** The row's parent row, or null for a root row. */
  private parentOf(row: MinnowTreegridRow): MinnowTreegridRow | null {
    const parent = row.parentElement;
    return parent instanceof MinnowTreegridRow ? parent : null;
  }

  /**
   * Runs a user selection change and fires `minnow-select` when the selection changed (decision
   * H). `row` is the row acted on.
   */
  private userSelect(row: MinnowTreegridRow, change: () => void): void {
    const before = this.rows.map((r) => r.selected).join();
    change();
    if (this.rows.map((r) => r.selected).join() === before) return;
    dispatchSelect(this, row);
  }

  /** Single selection: select `row` only. */
  private selectOnly(row: MinnowTreegridRow): void {
    if (row.disabled) return;
    for (const other of this.rows) if (other !== row && other.selected) other.selected = false;
    row.selected = true;
    this.anchorRow = row;
  }

  /** Multiple selection: toggle `row`; a newly selected row becomes the anchor. */
  private toggleSelected(row: MinnowTreegridRow): void {
    if (row.disabled) return;
    row.selected = !row.selected;
    if (row.selected) this.anchorRow = row;
  }

  /** Multiple selection: add the enabled visible rows from `a` to `b` (either order). */
  private selectRange(a: MinnowTreegridRow, b: MinnowTreegridRow): void {
    const visible = this.visibleRows;
    const i = visible.indexOf(a);
    const j = visible.indexOf(b);
    if (i < 0 || j < 0) return;
    for (const row of visible.slice(Math.min(i, j), Math.max(i, j) + 1)) {
      if (!row.disabled) row.selected = true;
    }
  }

  /**
   * Space on a row, or on a cell without a widget (decision G): single selects; multiple toggles,
   * or with Shift selects the range from the anchor (on a row), or the row (on a cell).
   */
  private spaceSelect(row: MinnowTreegridRow, shiftKey: boolean, onCell: boolean): void {
    if (this.selection === 'single') this.userSelect(row, () => this.selectOnly(row));
    else if (this.selection === 'multiple' && shiftKey && onCell) {
      this.userSelect(row, () => {
        if (row.disabled) return;
        row.selected = true;
        this.anchorRow = row;
      });
    } else if (this.selection === 'multiple' && shiftKey) {
      const visible = this.visibleRows;
      const anchor = this.anchorRow && visible.includes(this.anchorRow) ? this.anchorRow : row;
      this.userSelect(row, () => this.selectRange(anchor, row));
    } else if (this.selection === 'multiple') this.userSelect(row, () => this.toggleSelected(row));
  }

  /**
   * Enter (decision H): a parent opens or closes; a leaf is selected (single selection) and fires
   * `minnow-activate`, with the cell when Enter was on one. Disabled rows don't activate.
   */
  private activate(row: MinnowTreegridRow, cell: MinnowTreegridCell | null): void {
    if (row.isParent) {
      row[treegridRowRequestOpen](!row.open);
      return;
    }
    if (row.disabled) return;
    if (this.selection === 'single') this.userSelect(row, () => this.selectOnly(row));
    dispatchActivate(this, row, cell);
  }

  /** Rows that fit in the scroll container (or the viewport), less one: a page (decision I). */
  private pageSize(row: MinnowTreegridRow): number {
    const base = this.shadowRoot?.querySelector<HTMLElement>('[part="base"]');
    const height =
      base && base.scrollHeight > base.clientHeight ? base.clientHeight : window.innerHeight;
    const rowHeight = row.rowElement?.getBoundingClientRect().height || 1;
    return Math.max(1, Math.floor(height / rowHeight) - 1);
  }

  /** Every key in the spec's keyboard summary. Focus is on a row, a cell, or a cell's widget. */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey) return;
    const at = this.stopOf(event);
    if (!at) return;
    const { row, cell } = at;
    const { shiftKey } = event;
    const mod = event.ctrlKey || event.metaKey;
    const onWidget = cell !== null && event.composedPath()[0] !== cell;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const key =
      event.key === 'ArrowRight' && rtl
        ? 'ArrowLeft'
        : event.key === 'ArrowLeft' && rtl
          ? 'ArrowRight'
          : event.key;
    const visible = this.visibleRows;
    const index = visible.indexOf(row);
    const column = cell ? row.cells.indexOf(cell) : -1;
    const multiple = this.selection === 'multiple';
    const handled = (): void => event.preventDefault();
    /** The same column (or the row itself) in another visible row. */
    const inRow = (target: MinnowTreegridRow | undefined): Stop | null =>
      target
        ? {
            row: target,
            cell: cell ? (target.cells[Math.min(column, target.cells.length - 1)] ?? null) : null,
          }
        : null;

    if (!mod && (key === 'ArrowDown' || key === 'ArrowUp')) {
      handled();
      const target = visible[index + (key === 'ArrowDown' ? 1 : -1)];
      if (!target) return;
      this.focusStop(inRow(target));
      if (multiple && shiftKey && !cell && !target.disabled) {
        this.userSelect(target, () => {
          target.selected = true;
          this.anchorRow = target;
        });
      }
      return;
    }
    if (!mod && !shiftKey && key === 'ArrowRight') {
      handled();
      if (cell) {
        const next = row.cells[column + 1];
        if (next) this.focusStop({ row, cell: next });
      } else if (row.isParent && !row.open) row[treegridRowRequestOpen](true);
      else if (row.cells[0]) this.focusStop({ row, cell: row.cells[0] });
      return;
    }
    if (!mod && !shiftKey && key === 'ArrowLeft') {
      handled();
      if (cell) this.focusStop({ row, cell: row.cells[column - 1] ?? null });
      else if (row.isParent && row.open) row[treegridRowRequestOpen](false);
      else {
        const parent = this.parentOf(row);
        if (parent) this.focusStop({ row: parent, cell: null });
      }
      return;
    }
    if (!mod && (key === 'PageDown' || key === 'PageUp')) {
      handled();
      const step = key === 'PageDown' ? 1 : -1;
      const to = pageIndex(visible.length, () => false, index, step, this.pageSize(row));
      if (to !== index) this.focusStop(inRow(visible[to]));
      return;
    }
    if (key === 'Home' || key === 'End') {
      handled();
      const first = key === 'Home';
      if (cell && !mod) {
        const cells = row.cells;
        this.focusStop({ row, cell: first ? cells[0] : cells[cells.length - 1] });
        return;
      }
      const target = first ? visible[0] : visible[visible.length - 1];
      if (multiple && mod && shiftKey && !cell && target) {
        this.userSelect(row, () => {
          this.selectRange(row, target);
          this.anchorRow = row;
        });
      }
      this.focusStop(inRow(target));
      return;
    }
    if (onWidget) return; // A widget keeps its own Enter and Space (decision D).
    if (key === 'Enter' && !mod) {
      handled();
      this.activate(row, cell);
      return;
    }
    if (key === ' ' && !mod) {
      handled();
      this.spaceSelect(row, shiftKey, cell !== null);
      return;
    }
    if (multiple && mod && !shiftKey && key.toLowerCase() === 'a') {
      handled();
      const enabled = this.rows.filter((r) => !r.disabled);
      const all = enabled.length > 0 && enabled.every((r) => r.selected);
      this.userSelect(row, () => {
        for (const r of enabled) r.selected = !all;
      });
    }
  };

  /**
   * Clicks (decisions E, G, H). The chevron opens or closes the branch only. Elsewhere in a body
   * row: focus the cell (or its single widget), and select the row: single selects; multiple
   * toggles (Shift: the range from the anchor). A click on a widget is the widget's own.
   */
  private readonly handleClick = (event: MouseEvent): void => {
    const at = this.stopOf(event);
    if (!at) return;
    const { row, cell } = at;
    const path = event.composedPath();
    const onToggle = path.some(
      (n) => n instanceof HTMLElement && n.getAttribute('part') === 'toggle',
    );
    if (onToggle) {
      row[treegridRowRequestOpen](!row.open);
      return;
    }
    if (cell) {
      const widgets = this.widgetsIn(cell);
      if (path.some((n) => n instanceof HTMLElement && widgets.includes(n))) return;
      const target = this.targetOf({ row, cell });
      if (!path.includes(target)) this.focusStop({ row, cell });
    }
    const multiple = this.selection === 'multiple';
    if (this.selection === 'single') this.userSelect(row, () => this.selectOnly(row));
    else if (multiple && event.shiftKey && this.anchorRow) {
      const anchor = this.anchorRow;
      this.userSelect(row, () => this.selectRange(anchor, row));
    } else if (multiple) this.userSelect(row, () => this.toggleSelected(row));
  };

  /** Single selection: a row selected in code or markup deselects the others. */
  private readonly handleRowSelected = (event: Event): void => {
    if (this.selection !== 'single') return;
    const chosen = event.target;
    for (const row of this.rows) if (row !== chosen && row.selected) row.selected = false;
  };

  /** The treegrid's name (decision M): `labelledby`'s heading, else `label`. */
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

  /**
   * Gives every body row its declared level, position among its sibling rows, and set size, and
   * whether it is selectable (decisions B, G); the header row gets none. In single selection, only
   * the last selected row stays selected (as a native single list).
   */
  private syncRows(): void {
    const selectable = this.selection !== 'none';
    const visit = (parent: Element, level: number) => {
      const rows = [...parent.children].filter(
        (c): c is MinnowTreegridRow => c instanceof MinnowTreegridRow,
      );
      const header = rows.find((r) => r.isHeader);
      header?.[treegridRowState](null);
      const siblings = rows.filter((r) => r !== header);
      siblings.forEach((row, i) => {
        row[treegridRowState]({ level, posInSet: i + 1, setSize: siblings.length, selectable });
        visit(row, level + 1);
      });
    };
    visit(this, 1);
    if (this.selection === 'single') {
      for (const row of this.selectedRows.slice(0, -1)) row.selected = false;
    }
  }

  /** Every body row (not the header row), in tree order. */
  get rows(): MinnowTreegridRow[] {
    return rowsUnder(this, false);
  }

  /** The body rows not inside a closed branch, in tree order. */
  get visibleRows(): MinnowTreegridRow[] {
    return rowsUnder(this, true);
  }

  /** The selected rows, in tree order. */
  get selectedRows(): MinnowTreegridRow[] {
    return this.rows.filter((row) => row.selected);
  }

  /** Opens every parent row, without events. */
  expandAll(): void {
    for (const row of this.rows) if (row.isParent) row.show();
  }

  /** Closes every parent row, without events. */
  collapseAll(): void {
    for (const row of this.rows) row.hide();
  }

  override connectedCallback(): void {
    // Rows inserted with the treegrid connect before they upgrade (CLAUDE.md section 5).
    customElements.upgrade(this);
    super.connectedCallback();
    this.observer.observe(this, { childList: true, subtree: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
    this.releaseWidgets(new Set());
  }

  /** The number of columns: the cells of the first row (decision K). */
  private get columnCount(): number {
    const first = [...this.children].find((c) => c instanceof MinnowTreegridRow);
    return Math.max(1, first instanceof MinnowTreegridRow ? first.cells.length : 1);
  }

  protected override updated(): void {
    this.syncName();
    this.syncRows();
    this.syncStop();
  }

  override render() {
    return html`<div part="base" style="--_columns: repeat(${this.columnCount}, auto)">
      <slot></slot>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-treegrid': MinnowTreegrid;
  }
}
