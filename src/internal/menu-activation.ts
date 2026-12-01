import type { MinnowMenuItem } from '../components/menu-button/menu-item.js';
import type { MinnowMenuSelectEventDetail } from '../components/menu-button/menu-button.js';

/**
 * Item activation shared by Menu Button and Menubar (menubar.spec.md, decision G; menu-button.spec.md
 * decisions E and F): an item's label for type-ahead, toggling a checkbox or radio item, and
 * firing `minnow-select` once the activating click has reached every page listener.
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
 * Fires `minnow-select` on `host` for `item` once `click` reaches the window, the end of its path,
 * so it follows every page `click` listener. A page listener that stopped the click's propagation
 * also stops `minnow-select` (documented); the one-time listener then sees a different click and
 * does nothing.
 */
export function selectAfterClick(host: HTMLElement, item: MinnowMenuItem, click: Event): void {
  window.addEventListener(
    'click',
    (event) => {
      if (event === click) dispatchSelect(host, item);
    },
    { once: true },
  );
}
