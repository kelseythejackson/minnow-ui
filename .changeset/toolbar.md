---
'minnow': minor
---

Add `<minnow-toolbar>`, following the WAI-ARIA APG Toolbar pattern: the `toolbar` role on the
element (named by `label` or `labelledby`, `orientation` horizontal or vertical), and a roving
tabindex over the controls inside it, native or Minnow, at any depth, so the toolbar is one Tab
stop. Left / Right (Up / Down when vertical) move between the controls, wrapping and following the
writing direction; Home and End go to the ends; Tab returns to the control that last had focus.
Each control keeps the keys it needs: a menu or list while open, a spinbutton's steps, a slider's
arrows, a text field's caret (Left / Right move on only at the start or end of the text). Inside a
toolbar, a radio group's radios are reached one at a time, and Up / Down move between them without
checking. Separators (`role="separator"` children) are drawn as lines. Themed with
`--minnow-toolbar-*` tokens. Adds the `minnow/toolbar` export.

Switch, Radio Group, Menu Button, Select, Input, Spinbutton, and Slider gain a package-internal
hook for the toolbar; nothing changes outside a toolbar.
