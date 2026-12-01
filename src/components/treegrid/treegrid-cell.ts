import { LitElement, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { cellStyles } from './treegrid.styles.js';

/**
 * Sets the host's role (treegrid.spec.md decisions B, J). A module function rather than an
 * assignment in the class, which the manifest analyzer would list as a public `role` field
 * (CLAUDE.md section 5).
 */
function setCellRole(internals: ElementInternals, role: string): void {
  if (internals.role !== role) internals.role = role;
}

/** What a row tells its cell (see `treegridCellState`). */
export interface TreegridCellState {
  /** In the column header row: a `columnheader` (decision J). */
  header: boolean;
  /** The row's first cell, which draws the indent, chevron, and busy indicator (decision L). */
  first: boolean;
  /** Levels below the root, for the indent. */
  depth: number;
  /** The row is a parent: a chevron rather than a spacer. */
  parent: boolean;
  /** The row is an open parent: the chevron points down. */
  open: boolean;
  /** The row's children are loading. */
  busy: boolean;
}

/**
 * @internal
 * Package-internal hook (not public API) for `<minnow-treegrid-row>`: the row tells each cell
 * whether it is a column header and, for its first cell, its depth and whether it is a parent or
 * busy (decisions J, L).
 */
export const treegridCellState = Symbol('minnow.treegridCellState');

const NO_STATE: TreegridCellState = {
  header: false,
  first: false,
  depth: 0,
  parent: false,
  open: false,
  busy: false,
};

/**
 * One cell of a `<minnow-treegrid-row>`. A `gridcell` through `ElementInternals`; a `rowheader`
 * with `row-header`. Cells in the header row are column headers (decision J). A row's first cell
 * draws the row's indent, its chevron (parents) or a spacer (leaves), and its busy indicator.
 *
 * @summary Treegrid cell. Spec: src/components/treegrid/treegrid.spec.md
 *
 * @slot - The cell's content: text, or a single widget such as a link or a button.
 *
 * @attr {boolean} row-header - The row's header cell (`rowheader`). Reflects.
 *
 * @csspart base - The cell's container.
 * @csspart toggle - The open / closed indicator (the first cell of a parent row).
 * @csspart spacer - Keeps a leaf row's first cell in line with its siblings'.
 * @csspart busy - The loading indicator (the first cell of a busy row).
 * @csspart content - The cell's content.
 */
@customElement('minnow-treegrid-cell')
export class MinnowTreegridCell extends LitElement {
  static override styles = cellStyles;

  /** The row's header cell (`rowheader`, decision J). */
  @property({ type: Boolean, reflect: true, attribute: 'row-header' }) rowHeader = false;

  /** The cell's role (decision B). */
  private readonly internals: ElementInternals = this.attachInternals();

  /** What its row last told it. */
  private state: TreegridCellState = NO_STATE;

  /** @internal Row hook: header, first cell, depth, parent, busy (decisions J, L). */
  [treegridCellState](state: TreegridCellState): void {
    const old = this.state;
    if (
      old.header === state.header &&
      old.first === state.first &&
      old.depth === state.depth &&
      old.parent === state.parent &&
      old.open === state.open &&
      old.busy === state.busy
    ) {
      return;
    }
    this.state = state;
    // A custom state, so the chevron turns when its row opens (decision L).
    if (state.first && state.open) this.internals.states.add('open');
    else this.internals.states.delete('open');
    this.requestUpdate();
  }

  constructor() {
    super();
    setCellRole(this.internals, 'gridcell');
  }

  protected override updated(): void {
    const role = this.state.header ? 'columnheader' : this.rowHeader ? 'rowheader' : 'gridcell';
    setCellRole(this.internals, role);
  }

  override render() {
    const { header, first, depth, parent, busy } = this.state;
    const decorated = first && !header;
    return html`<div part="base" style=${decorated ? `--_depth: ${depth}` : nothing}>
      ${
        decorated
          ? parent
            ? html`<span part="toggle" aria-hidden="true"
                ><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M6 4l4 4-4 4" stroke-linecap="round" stroke-linejoin="round" /></svg
              ></span>`
            : html`<span part="spacer" aria-hidden="true"></span>`
          : nothing
      }
      <span part="content"><slot></slot></span>
      ${
        decorated && busy
          ? html`<span part="busy" aria-hidden="true"
              ><svg viewBox="0 0 16 16" fill="currentColor">
                <circle cx="3" cy="8" r="1.5" />
                <circle cx="8" cy="8" r="1.5" />
                <circle cx="13" cy="8" r="1.5" /></svg
            ></span>`
          : nothing
      }
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-treegrid-cell': MinnowTreegridCell;
  }
}
