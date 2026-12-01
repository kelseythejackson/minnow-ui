/**
 * The package-internal contract between `<minnow-toolbar>` and the controls inside it
 * (toolbar.spec.md, decision I; as Card's `feedArticle`). Not public API.
 *
 * A toolbar roves focus over its items with a roving tabindex. Most items need nothing: the
 * toolbar sets their host's `tabindex` (`0` for the stop, `-1` for the rest), which also takes a
 * shadow host's whole shadow tree out of the Tab order (measured, toolbar.spec.md Stage 1). A
 * control whose keys, focus stops, or `tabindex` need more implements `[toolbarItem]()`: the
 * toolbar calls it when the control joins (with the toolbar's orientation) and calls `leave()` on
 * the handle it returns when the control leaves.
 */

export const toolbarItem = Symbol('minnow.toolbarItem');

export type ToolbarOrientation = 'horizontal' | 'vertical';

/** What a toolbar tells a control when it joins. */
export interface ToolbarContext {
  orientation: ToolbarOrientation;
}

/**
 * A key the toolbar would handle: its moving pair of arrows, or Home / End. `step` is +1 for the
 * next control and -1 for the previous one (after right-to-left), or 0 for Home / End.
 */
export interface ToolbarKey {
  event: KeyboardEvent;
  step: -1 | 0 | 1;
}

/** What a control gives back when it joins a toolbar. Every member is optional. */
export interface ToolbarItemHandle {
  /** The elements focus moves between, in order (default: the host). Disabled ones left out. */
  stops?(): HTMLElement[];
  /** Whether the control uses this key now (so the toolbar leaves it alone). Default: no. */
  keeps?(key: ToolbarKey): boolean;
  /**
   * Makes the control the toolbar's Tab stop, or takes it out of the Tab order (default: the
   * host's `tabindex`, `0` or `-1`).
   */
  setStop?(isStop: boolean): void;
  /** The control left the toolbar: undo what joining changed. */
  leave?(): void;
}

/** A control that takes part in a toolbar through the hook. */
export interface ToolbarItem extends HTMLElement {
  [toolbarItem](context: ToolbarContext): ToolbarItemHandle;
}

export function isToolbarItem(element: Element): element is ToolbarItem {
  return typeof (element as Partial<ToolbarItem>)[toolbarItem] === 'function';
}

/**
 * Whether a text field's caret is at the edge it would leave through: the start for `step` -1,
 * the end for +1, with nothing selected (decision E). Fields whose caret can't be read (a number
 * field) count as at the edge.
 */
export function caretAtEdge(field: HTMLInputElement | HTMLTextAreaElement, step: number): boolean {
  let start: number | null;
  let end: number | null;
  try {
    start = field.selectionStart;
    end = field.selectionEnd;
  } catch {
    return true;
  }
  if (start === null || end === null) return true;
  if (start !== end) return false;
  return step < 0 ? start === 0 : end === field.value.length;
}
