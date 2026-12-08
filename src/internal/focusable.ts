/**
 * Tab-order helpers shared by components that choose initial focus inside slotted content:
 * Dialog (dialog.spec.md decision F) and Popover (popover.spec.md decision E).
 */

/** Elements that are in the Tab order by default (tabindex="-1" opts them out). */
const TABBABLE =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, ' +
  'iframe, [contenteditable=""], [contenteditable="true"], [tabindex]';

/** Whether `el` could take focus from Tab: native tabbables, and hosts that delegate focus. */
export function isTabbable(el: Element): boolean {
  if (el.getAttribute('tabindex') === '-1') return false;
  if (el.matches(TABBABLE)) return !(el as HTMLButtonElement).disabled;
  return el.shadowRoot?.delegatesFocus === true;
}
