/**
 * Click activation that behaves like a native button's (CLAUDE.md section 5, Button click row),
 * shared by components whose action runs from a shadow `<button>`: Button and Copy Button.
 *
 * - `forwardHostClick()`: a click aimed at the host itself (`el.click()`, an external
 *   `<label for>`) never reaches the inner button. Install it as a capture `click` listener on
 *   the host; it replaces such a click with a click on the inner button, so the element activates
 *   and page listeners see one click.
 * - `actAfterClick()`: call it from the inner button's `click` listener. It runs the action once
 *   the click has reached the page's listeners, and only if none of them cancelled it, so
 *   `preventDefault()` vetoes the action as it does a native submit.
 */

/**
 * For a capture `click` listener on `host`: replaces a click aimed at the host itself with a
 * click on `target()`. Register it after `FormAssociatedMixin`'s disabled check (that is, after
 * `super.connectedCallback()`), so a disabled host stops the click first.
 */
export function forwardHostClick(
  host: HTMLElement,
  event: MouseEvent,
  target: () => HTMLElement | null | undefined,
): void {
  if (event.composedPath()[0] !== host) return; // clicks from inside come through as they are
  event.stopImmediatePropagation();
  target()?.click();
}

/**
 * Runs `action` after `event` (a `click`) has reached the page's listeners, unless one of them
 * called `preventDefault()`.
 *
 * It runs from a one-time `window` listener, inside the click's dispatch, so the action has run
 * by the time `el.click()` returns and still has the user's activation (a clipboard write needs
 * it). A click whose propagation a page stopped never reaches `window`; a timer settles it after
 * dispatch and the action still runs, as a native button still acts. That late run is outside the
 * dispatch: an action needing activation may be refused there (Safari's clipboard), so the
 * component must handle the failure. A `window` listener the page added after this one runs
 * after the action, too late to cancel it (documented per component).
 */
export function actAfterClick(event: MouseEvent, action: () => void): void {
  let settled = false;
  const settle = (): void => {
    if (settled) return;
    settled = true;
    window.removeEventListener('click', onWindowClick);
    if (!event.defaultPrevented) action();
  };
  const onWindowClick = (e: Event): void => {
    if (e === event) settle();
  };
  window.addEventListener('click', onWindowClick);
  setTimeout(settle);
}
