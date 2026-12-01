import { LitElement, html } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { OpenContractMixin } from '../../internal/open-contract.js';
import { MinnowTreegridCell, treegridCellState } from './treegrid-cell.js';
import { rowStyles } from './treegrid.styles.js';

/** What a treegrid tells its row (see `treegridRowState`). */
export interface TreegridRowState {
  /** 1 for root rows. */
  level: number;
  /** One-based position among its sibling rows. */
  posInSet: number;
  /** The number of its sibling rows, itself included. */
  setSize: number;
  /** Whether the treegrid has selection (`single` or `multiple`), so the row exposes `aria-selected`. */
  selectable: boolean;
}

/**
 * @internal
 * Package-internal hook (not public API) for `<minnow-treegrid>`, as Tree's `treeItemState`: the
 * treegrid gives each body row its declared level, position, and set size and whether it is
 * selectable (decisions B, G).
 */
export const treegridRowState = Symbol('minnow.treegridRowState');

/**
 * @internal
 * Package-internal notification from a row to its treegrid: its `selected` was set, so a single-
 * selection treegrid can deselect the others. Dispatched on the row, bubbling, not composed.
 */
export const TREEGRID_ROW_SELECT_EVENT = 'minnow-internal-treegrid-row-select';

/**
 * @internal
 * Package-internal hook for `<minnow-treegrid>`: makes the row itself the treegrid's Tab stop
 * (`tabindex="0"` on the shadow row) or not (`-1`), for its roving tabindex (decision C).
 */
export const treegridRowStop = Symbol('minnow.treegridRowStop');

/**
 * @internal
 * Package-internal hook for `<minnow-treegrid>`: opens or closes the row's branch as a user
 * action, through the open contract's cancelable events (decision E). Returns whether it changed.
 */
export const treegridRowRequestOpen = Symbol('minnow.treegridRowRequestOpen');

/** Tells the treegrid that `row` was selected. A module function, as the other internal events. */
function notifySelected(row: HTMLElement): void {
  row.dispatchEvent(new Event(TREEGRID_ROW_SELECT_EVENT, { bubbles: true }));
}

/**
 * One row of a `<minnow-treegrid>` (treegrid.spec.md decisions A, B). Its `minnow-treegrid-cell`s
 * are its cells, and its child `minnow-treegrid-row`s are its children, shown while it is open.
 * Both are assigned to their slots by script (manual slot assignment), so the author writes no
 * `slot` attributes.
 *
 * The host has no role: a row can't contain rows, so the `row` role and its states sit on a shadow
 * element around the cells, and the child rows follow it in a sibling container (decision B).
 *
 * @summary Treegrid row. Spec: src/components/treegrid/treegrid.spec.md
 *
 * @slot - Its `minnow-treegrid-cell`s, then its child `minnow-treegrid-row`s; the cells go to the row, the child rows to the group.
 *
 * @attr {boolean} open - Its branch is open. Reflects. Ignored on leaves.
 * @attr {boolean} selected - Selected, when the treegrid has `selection`. Reflects. Setting it fires nothing.
 * @attr {boolean} disabled - Focusable, but can't be selected or activated.
 * @attr {boolean} branch - A parent before it has child rows (children loaded when it opens).
 * @attr {boolean} busy - Its children are loading.
 * @attr {boolean} header - The column header row. Only on the treegrid's first row.
 * @prop {number} level - Its depth: 1 for root rows. Read-only.
 * @prop {MinnowTreegridRow[]} rows - Its child rows. Read-only.
 * @prop {MinnowTreegridCell[]} cells - Its cells. Read-only.
 *
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - The user is about to open its branch. Cancelable. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - The user is about to close its branch. Cancelable. `detail: { open: false }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The user opened its branch. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The user closed its branch. `detail: { open: false }`.
 *
 * @csspart base - The row's wrapper (`display: contents`).
 * @csspart row - The row itself: its cells, focus, and selection styling.
 * @csspart group - The container of its child rows (`display: contents`).
 */
@customElement('minnow-treegrid-row')
export class MinnowTreegridRow extends OpenContractMixin(LitElement) {
  static override styles = rowStyles;

  /** Cells and child rows are assigned to their slots by script (decision B). */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    slotAssignment: 'manual',
  };

  /** Selected, when the treegrid has `selection` (decision G). Setting it fires nothing. */
  @property({ type: Boolean, reflect: true }) selected = false;

  /** Focusable, but can't be selected or activated (Treeview's decision H). */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** A parent before it has child rows (decision E). */
  @property({ type: Boolean, reflect: true }) branch = false;

  /** Its children are loading (decision E). */
  @property({ type: Boolean, reflect: true }) busy = false;

  /** The column header row; only on the treegrid's first row (decision J). */
  @property({ type: Boolean, reflect: true }) header = false;

  /** Declared structure from the treegrid; `null` until it has synced (and on the header row). */
  private state: TreegridRowState | null = null;

  /** The row's own internals, for the `selectable` custom state (decision L). */
  private readonly internals: ElementInternals = this.attachInternals();

  /** @internal Treegrid hook: level, position, set size, and whether rows are selectable. */
  [treegridRowState](state: TreegridRowState | null): void {
    const old = this.state;
    const same =
      old !== null &&
      state !== null &&
      old.level === state.level &&
      old.posInSet === state.posInSet &&
      old.setSize === state.setSize &&
      old.selectable === state.selectable;
    if (same || (old === null && state === null)) return;
    this.state = state;
    // A custom state, so selection is styled only while the treegrid has selection (decision L).
    if (state?.selectable) this.internals.states.add('selectable');
    else this.internals.states.delete('selectable');
    this.requestUpdate();
  }

  /** Whether the row itself is the treegrid's Tab stop (set through `treegridRowStop`). */
  private rowStop = false;

  /** @internal Treegrid hook: the row itself is, or isn't, the Tab stop (decision C). */
  [treegridRowStop](isStop: boolean): void {
    this.rowStop = isStop;
    // Written at once as well as on render, so the treegrid can focus the row straight away.
    const row = this.rowElement;
    if (row && !this.isHeader) row.setAttribute('tabindex', isStop ? '0' : '-1');
  }

  /** @internal Treegrid hook: a user open or close (decision E). Returns whether it changed. */
  [treegridRowRequestOpen](next: boolean): boolean {
    if (!this.isParent) return false;
    return this.requestOpen(next);
  }

  /** @internal The shadow element with the `row` role, which takes focus (decision B). */
  get rowElement(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="row"]') ?? null;
  }

  /** Focuses the row (its shadow `row` element). The header row takes no focus. */
  override focus(options?: FocusOptions): void {
    if (this.isHeader) return;
    this.rowElement?.focus(options);
  }

  /**
   * @internal Whether this is the column header row: `header` on the treegrid's first row only
   * (decision J). A `header` attribute anywhere else is ignored.
   */
  get isHeader(): boolean {
    if (!this.header || this.parentElement instanceof MinnowTreegridRow) return false;
    const first = [...(this.parentElement?.children ?? [])].find(
      (c) => c instanceof MinnowTreegridRow,
    );
    return first === this;
  }

  /** Its child rows. */
  get rows(): MinnowTreegridRow[] {
    return [...this.children].filter((c): c is MinnowTreegridRow => c instanceof MinnowTreegridRow);
  }

  /** Its cells. */
  get cells(): MinnowTreegridCell[] {
    return [...this.children].filter(
      (c): c is MinnowTreegridCell => c instanceof MinnowTreegridCell,
    );
  }

  /** Its depth: 1 for root rows. */
  get level(): number {
    let level = 1;
    for (let p = this.parentElement; p instanceof MinnowTreegridRow; p = p.parentElement) level++;
    return level;
  }

  /** @internal Whether it is a parent: it has child rows, or is marked `branch`. */
  get isParent(): boolean {
    return !this.isHeader && (this.branch || this.rows.length > 0);
  }

  /** Assigns cells and child rows to their slots (decision B). */
  private assignSlots(): void {
    const root = this.shadowRoot;
    if (!root) return;
    root.querySelector<HTMLSlotElement>('slot[name="cells"]')?.assign(...this.cells);
    root.querySelector<HTMLSlotElement>('slot[name="rows"]')?.assign(...this.rows);
  }

  /** Children added or removed: re-assign and re-render. */
  private readonly observer = new MutationObserver(() => {
    this.assignSlots();
    this.requestUpdate();
  });

  override connectedCallback(): void {
    super.connectedCallback();
    this.observer.observe(this, { childList: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  /** Set in `willUpdate` when the branch closes with focus in a descendant row. */
  private focusInsideClosing = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (changed.has('open') && !this.open && changed.get('open') === true) {
      const active = document.activeElement;
      this.focusInsideClosing =
        active !== null && this.rows.some((child) => child === active || child.contains(active));
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.assignSlots();
    // Focus is never lost (CLAUDE.md 3.5): a branch that closed around the focused row or cell
    // gives focus to this row (decision E; detected in willUpdate, before the group was hidden).
    if (this.focusInsideClosing) {
      this.focusInsideClosing = false;
      this.focus();
    }
    if (changed.has('selected') && this.selected && changed.get('selected') === false) {
      notifySelected(this);
    }
    // The cells' roles, and the first cell's indent, chevron, and busy indicator (decisions J, L).
    const header = this.isHeader;
    const parent = this.isParent;
    // A custom state for the header row's styling (decision J: header counts on the first row only).
    if (header) this.internals.states.add('header');
    else this.internals.states.delete('header');
    this.cells.forEach((cell, i) => {
      cell[treegridCellState]({
        header,
        first: i === 0,
        depth: header ? 0 : this.level - 1,
        parent,
        open: parent && this.open,
        busy: this.busy,
      });
    });
  }

  override render() {
    // States on the shadow row (decision B): structure on body rows only; expanded on parents
    // only, never on leaves; selected only while the treegrid has selection.
    const body = this.isHeader ? null : this.state;
    const parent = this.isParent;
    return html`<div part="base">
      <div
        part="row"
        role="row"
        tabindex=${ifDefined(this.isHeader ? undefined : this.rowStop ? '0' : '-1')}
        aria-level=${ifDefined(body?.level)}
        aria-posinset=${ifDefined(body?.posInSet)}
        aria-setsize=${ifDefined(body?.setSize)}
        aria-expanded=${ifDefined(parent ? String(this.open) : undefined)}
        aria-selected=${ifDefined(body?.selectable ? String(this.selected) : undefined)}
        aria-disabled=${ifDefined(this.disabled ? 'true' : undefined)}
        aria-busy=${ifDefined(this.busy ? 'true' : undefined)}
      >
        <slot name="cells"></slot>
      </div>
      <div part="group" ?hidden=${!this.isParent || !this.open}><slot name="rows"></slot></div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-treegrid-row': MinnowTreegridRow;
  }
}
