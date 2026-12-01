---
'minnow': minor
---

Add `<minnow-menubar>` and `<minnow-menu>`, following the WAI-ARIA APG Menu and Menubar pattern:
a persistent bar of `<minnow-menu-item>` elements, each opening the `<minnow-menu>` that follows it,
with submenus the same way inside menus. One Tab stop that remembers the last item; arrow keys
along the bar and through the menus (Right / Left open and close submenus and move between the
bar's menus), Home and End, type-ahead, Escape back to the opening item; checkbox and radio items
from Menu Button; disabled items focusable but inert. A click opens the first menu, then hover
moves between menus, as in desktop menubars. `minnow-select` on the menubar reports the item
chosen; each `<minnow-menu>` follows the open contract (`open`, `show()`, `hide()`, `toggle()`, and
the open and close events for user actions). Themed with `--minnow-menubar-*` tokens; menus reuse
Menu Button's `--minnow-menu-*` tokens. `label`, `labelledby`, and `orientation` (horizontal or
vertical). Adds the `minnow/menubar` export.

`<minnow-menu-item>` gains a `submenu-indicator` part (its chevron when it opens a submenu). Menu
Button's activation code moves to a shared internal module; its behavior is unchanged.
