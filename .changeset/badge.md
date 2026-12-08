---
'minnow': minor
---

Add `<minnow-badge>`: a small label for a count or a short status, such as "3" on an inbox button
or "Beta" beside a heading. Its text becomes part of what it sits in; `label` reads instead of what
is shown ("125 unread"). `variant` sets the tone (`info`, `success`, `warning`, `danger`, or
neutral), `solid` the solid fill, and `dot` a small circle whose text is read but not shown.
`count` and `max` (default 99) show a number capped as "99+" while the full count is read; a
count of 0 hides the badge unless `show-zero`. `corner` places it on its container's corner, and
`attention` (`pulse` or `bounce`) runs three times, then stays still. Slots: default, `start`, and `end`.
Adds the `minnow/badge` export.
