/**
 * Roving tabindex for composite widgets whose items are light-DOM hosts (CLAUDE.md 3.4:
 * composites use roving tabindex unless the pattern needs `aria-activedescendant`).
 * Established by Tabs (tabs.spec.md); Menu Button will reuse it (docs/backlog.md).
 *
 * - `nextRovingIndex()` maps a key to the item to move to: arrows by orientation and reading
 *   direction, Home / End, with or without wrapping. It returns -1 for keys it doesn't handle,
 *   so callers leave those to the browser (a horizontal list lets Up / Down scroll the page).
 * - `setRovingStop()` gives exactly one item `tabindex="0"` and the rest `-1`, so the widget is
 *   one Tab stop.
 * - `deepActiveElement()` resolves focus through shadow roots (CLAUDE.md section 5, Menu Button
 *   row: `activeElement` is retargeted to the outermost host).
 */

export type RovingOrientation = 'horizontal' | 'vertical';

export interface RovingOptions {
  orientation: RovingOrientation;
  /** Right-to-left: Left moves to the next item and Right to the previous (horizontal only). */
  rtl?: boolean;
  /** Arrows wrap from the last item to the first and back. Default true. */
  wrap?: boolean;
}

/**
 * The index to move to for `key`, or -1 when the key isn't a navigation key for this
 * orientation. `current` is the index of the focused item (-1 if none).
 */
export function nextRovingIndex(
  key: string,
  current: number,
  count: number,
  { orientation, rtl = false, wrap = true }: RovingOptions,
): number {
  if (count === 0) return -1;
  let step = 0;
  if (orientation === 'horizontal') {
    if (key === 'ArrowRight') step = rtl ? -1 : 1;
    else if (key === 'ArrowLeft') step = rtl ? 1 : -1;
  } else if (key === 'ArrowDown') step = 1;
  else if (key === 'ArrowUp') step = -1;

  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  if (step === 0) return -1;

  const from = current < 0 ? (step > 0 ? -1 : count) : current;
  const to = from + step;
  if (wrap) return (to + count) % count;
  return Math.min(Math.max(to, 0), count - 1);
}

/** Makes `stop` the single Tab stop among `items`: `tabindex="0"` on it, `-1` on the rest. */
export function setRovingStop(items: readonly HTMLElement[], stop: HTMLElement | undefined): void {
  for (const item of items) {
    const value = item === stop ? '0' : '-1';
    if (item.getAttribute('tabindex') !== value) item.setAttribute('tabindex', value);
  }
}

/** The focused element, looking inside open shadow roots. */
export function deepActiveElement(root: Document | ShadowRoot = document): Element | null {
  let active = root.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}
