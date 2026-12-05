import type { MinnowMenuItem } from '../components/menu-button/menu-item.js';
import type { MinnowMenuSelectEventDetail } from '../components/menu-button/menu-button.js';
import { actAfterClick } from './activation.js';

/**
 * Item activation shared by Menu Button and Menubar (menubar.spec.md, decision G; menu-button.spec.md
 * decisions E and F): an item's label for type-ahead, toggling a checkbox or radio item, and
 * choosing an item once the activating click has reached every page listener.
 */

/** An item's label for type-ahead: its text without the `start` / `end` slotted adornments. */
export function itemLabel(item: Element): string {
  return [...item.childNodes]
    .filter((n) => !(n instanceof Element && n.hasAttribute('slot')))
    .map((n) => n.textContent ?? '')
    .join('')
    .trim();
}

/**
 * Toggles a checkbox item, or checks a radio item and unchecks the other radio items in its group
 * (or, outside a group, in `scope`). `items` are the items that share `scope`.
 */
export function toggleItem(
  item: MinnowMenuItem,
  items: readonly MinnowMenuItem[],
  scope: Element,
): void {
  if (item.type === 'checkbox') {
    item.checked = !item.checked;
    return;
  }
  if (item.type !== 'radio') return;
  const group = item.closest('minnow-menu-group') ?? scope;
  for (const other of items) {
    if (other.type !== 'radio') continue;
    if ((other.closest('minnow-menu-group') ?? scope) !== group) continue;
    other.checked = other === item;
  }
}

/**
 * Dispatches `minnow-select` on `host`. A module function, so the manifest analyzer doesn't record
 * an unnamed event (CLAUDE.md section 5, docs tooling); each component documents it with `@fires`.
 */
export function dispatchSelect(host: HTMLElement, item: MinnowMenuItem): void {
  host.dispatchEvent(
    new CustomEvent<MinnowMenuSelectEventDetail>('minnow-select', {
      detail: { item, value: item.value, checked: item.checked },
      bubbles: true,
      composed: true,
    }),
  );
}

/**
 * Chooses `item` once `click` has reached the page's listeners (`actAfterClick()`, CLAUDE.md
 * section 5, Button click row): toggles it if it is a checkbox or radio item (`toggleItem()`
 * with `items` and `scope`), then fires `minnow-select` on `host`. A click a page cancelled with
 * `preventDefault()` chooses nothing, as a cancelled click leaves a native checkbox as it was. A
 * click whose propagation was stopped is chosen just after it, so `checked` and `minnow-select`
 * always agree. Page `click` listeners on the item read `checked` before it changes.
 */
export function chooseAfterClick(
  host: HTMLElement,
  item: MinnowMenuItem,
  items: readonly MinnowMenuItem[],
  scope: Element,
  click: MouseEvent,
): void {
  actAfterClick(click, () => {
    toggleItem(item, items, scope);
    dispatchSelect(host, item);
  });
}
