/**
 * Keyboard access to a scroll container (CLAUDE.md section 5, scrolling regions). A part that
 * scrolls with nothing focusable inside can't be scrolled from the keyboard in Safari, which
 * doesn't make scrollers focusable (Chromium and Firefox do), and axe reports it
 * (`scrollable-region-focusable`). While a container overflows and holds nothing focusable, it
 * takes `tabindex="0"`; otherwise it has none, so content with links or fields adds no extra Tab
 * stop. Built for Window Splitter's panes; Table's scroll container uses it too
 * (table.spec.md decision H). Owners re-check with a `ResizeObserver` on the container and its
 * slotted content.
 */

/** Elements that take focus by Tab, as far as scroll handling needs to know. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"]), summary, iframe';

/** Whether an element is, or contains, something focusable (including components that delegate focus). */
export function containsFocusable(root: Element): boolean {
  if (root.matches(FOCUSABLE) || root.shadowRoot?.delegatesFocus) return true;
  if (root.querySelector(FOCUSABLE)) return true;
  return [...root.querySelectorAll('*')].some((el) => el.shadowRoot?.delegatesFocus === true);
}

/** Whether `container` scrolls (in either direction). */
export function overflows(container: HTMLElement): boolean {
  return (
    container.scrollHeight > container.clientHeight + 1 ||
    container.scrollWidth > container.clientWidth + 1
  );
}

/**
 * Gives `container` `tabindex="0"` while it overflows, isn't hidden, and none of `content` (its
 * slotted elements) is or holds anything focusable; removes it otherwise. Returns whether the
 * container is now a Tab stop.
 */
export function syncScrollStop(container: HTMLElement, content: readonly Element[]): boolean {
  const stop = overflows(container) && !container.hidden && !content.some(containsFocusable);
  if (stop) container.tabIndex = 0;
  else container.removeAttribute('tabindex');
  return stop;
}
