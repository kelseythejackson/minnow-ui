/**
 * Moving the active option in a list of options (listbox.spec.md decision A). Shared by Select's
 * popup list and Listbox, and later Combobox. Pure functions over the option count and a
 * "disabled" test, so each owner keeps its own options and state; disabled options are never
 * the target (native, select.spec.md and listbox.spec.md, Keyboard).
 */

/** Options moved by Page Up / Page Down (select.spec.md, Keyboard; listbox.spec.md decision). */
export const LIST_PAGE_SIZE = 10;

/** Whether the option at an index is disabled. */
export type IsDisabled = (index: number) => boolean;

/** Index of the first or last enabled option, or -1 when every option is disabled. */
export function edgeEnabledIndex(
  count: number,
  isDisabled: IsDisabled,
  edge: 'first' | 'last',
): number {
  for (let k = 0; k < count; k++) {
    const i = edge === 'first' ? k : count - 1 - k;
    if (!isDisabled(i)) return i;
  }
  return -1;
}

/**
 * The next enabled option from `from` in direction `step`, or `from` when there is none (the
 * arrows stop at the ends; they don't wrap). With `from` -1 and `step` 1, the first enabled option.
 */
export function nextEnabledIndex(
  count: number,
  isDisabled: IsDisabled,
  from: number,
  step: 1 | -1,
): number {
  for (let i = from + step; i >= 0 && i < count; i += step) {
    if (!isDisabled(i)) return i;
  }
  return from;
}

/**
 * Page Up / Page Down: up to `pageSize` options away, clamped to the ends, stepping back past
 * disabled options toward `from`.
 */
export function pageIndex(
  count: number,
  isDisabled: IsDisabled,
  from: number,
  step: 1 | -1,
  pageSize = LIST_PAGE_SIZE,
): number {
  let i = Math.min(Math.max(from + step * pageSize, 0), count - 1);
  while (i !== from && isDisabled(i)) i -= step;
  return i;
}

/**
 * Browsers do not scroll to an `aria-activedescendant` target, so the owner scrolls the active
 * option into view when it changes (APG scrollable listbox example).
 */
export function scrollOptionIntoView(option: Element | null | undefined): void {
  option?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
