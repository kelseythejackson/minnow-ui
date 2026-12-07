# `minnow-tag` specification

**Status:** Approved 2026-12-06 (Stage 2), amended 2026-12-06 by Stage 2b (amendments V1–V3,
below); Stage 2b done (`tag.visual.md`); Stage 3 (scaffold) done 2026-12-06 (see "Stage 3
results"); Stage 4 (semantics) done 2026-12-06 (see "Stage 4 results"); Stage 5 (keyboard
and focus) done 2026-12-06 (see "Stage 5 results"); Stage 6 (styling) done 2026-12-06
(see "Stage 6 results"); Stage 7 (tests) done 2026-12-06 (see "Stage 7 results"); Stage 8 (docs)
done 2026-12-06 (see "Stage 8 results"); Stage 9 (cross-browser and screen readers) next
**Approval:** Kelsey Jackson, 2026-12-06, in chat: "Approve as drafted" (decisions A–I, each the
recommended option).
**Requested:** 2026-12-06 (`/component-spec-audit tag`). Backlog row 41 (CLAUDE.md section 9):
"Removable tags; focus kept after removal". `docs/backlog.md`: depends on Button (the remove
control); Combobox multi-select may use it later (soft).

## Assumptions

- WCAG 2.2 AA; last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3 with
  shadow DOM (CLAUDE.md section 2).
- A tag **shows** a value the page already holds (an applied filter, a chosen keyword, a
  recipient) and lets the user ask to remove it. It does not add values: typing to create tags
  belongs to Combobox's multi-select (Considered and left out).
- Items marked **measured** were run on 2026-12-06 with Playwright 1.65 in Chromium, Firefox, and
  WebKit, with axe-core from `node_modules` (scripts: the session scratchpad, `tag-probe.mjs` and
  `tag-probe2.mjs`). They used stand-in elements with the proposed structure, not Minnow code.
- Read: CLAUDE.md, `docs/backlog.md`, `docs/templates/component.spec.md`,
  `file-upload.spec.md` (its remove buttons and focus rule cite "Tag's planned rule"),
  `random-content.spec.md` (temporary `tabindex="-1"`), `src/internal/variant.ts`,
  `localize.ts`, `roving-tabindex.ts`, `activation.ts`, `src/tokens/tokens.css`.
- Not read: the Figma file (Stage 2b comes after approval).

## Summary

|                 |                                                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Elements        | `minnow-tag`, `minnow-tag-group` (decision A)                                                                                                                             |
| Classes         | `MinnowTag`, `MinnowTagGroup`                                                                                                                                             |
| APG pattern     | None. Parts follow [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) (the remove control) and the ARIA `list` / `listitem` roles (the group); no keys of its own |
| Native element  | None for a tag; `<ul>` / `<li>` for the group (see the placement decision for why the list role is set through `ElementInternals`)                                        |
| Form-associated | No (decision I)                                                                                                                                                           |
| Open contract   | No                                                                                                                                                                        |

**Purpose.** A short label for a value, with an optional "Remove" button. Tags sit in a group
that is a labelled list, so a screen reader hears how many there are. When the user removes a
tag, focus goes to a predictable place instead of the page body, and the removal is announced.

**Use cases**

- Applied filters above search results ("Size: M ×", "Colour: red ×"), each removable.
- Keywords or categories on a record, some removable and some fixed.
- Recipients or assignees chosen elsewhere on the page.
- Later: the chosen values inside Combobox's multi-select (soft dependency, `docs/backlog.md`).

**Non-goals**

- Creating tags by typing (a "tag input"). Use Combobox (its multi-select, when built).
- Selectable or toggleable tags ("filter chips"). Use `minnow-button` with `aria-pressed`, a
  Checkbox, or a Listbox: each already has the right role and state.
- Tags that are links. Use `minnow-link`; a link and a remove button in one small box are two
  targets with competing names.
- Counts and short statuses ("3 new", "Beta"). That's Badge (row 40), whose Stage 1 decides
  whether it is a component or a utility class (decision G).
- Removing the element. The page does that (decision B).

## APG pattern link

- Pattern: none. APG has no tag, chip, or token pattern (patterns index read 2026-12-06).
- Patterns its parts follow: [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) for the
  remove control (Enter and Space activate). The group is a plain list, which isn't a composite
  widget, so it has no keyboard table of its own.
- Native element: none for a tag. The group's semantics are a native `<ul>`, but a native list
  can't be used across the shadow boundary without failing axe (measured, placement decision).
- What the native elements already do: a native `<button>` is focusable, activates on Enter and
  Space, and is named by its text or `aria-label`; a list exposes its item count to screen
  readers (**verify** per screen reader in Stage 9).
- Where browsers diverge:
  - Removing a focused element: Chromium fires `blur` and `focusout` (with `relatedTarget`
    `null`); Firefox and WebKit fire neither. In all three, `document.activeElement` is `<body>`
    by the time `disconnectedCallback` and a `MutationObserver` callback run (**measured**). So
    the group can't rely on `focusout` to learn that a focused tag went away.
  - Safari's defaults leave buttons out of the Tab order and don't focus them on click (CLAUDE.md
    section 5, "Button, button-based widgets"); the remove buttons follow native behaviour there.

## Deviations

There's no APG pattern to deviate from. What the component deliberately does not do:

| Not done                                                      | Reason                                                                                                                                                                                                                                                        | Source / evidence                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| No arrow-key navigation (no grid, no roving tabindex)         | A list isn't a composite widget; each remove button is an ordinary button, reached with Tab as anywhere else. A grid would add keys most users don't expect from a row of labels, and reading a grid in browse mode is less reliable than a list (decision D) | CLAUDE.md 3.2 and 3.4 (no extras without a reason) |
| No Backspace or Delete to remove                              | Enter and Space on "Remove Apples" already remove it; Delete on a focused button is a key no native button has (decision D)                                                                                                                                   | CLAUDE.md 3.4                                      |
| The tag doesn't remove itself                                 | Frameworks own their DOM; an element that deletes itself breaks a framework's next render. The page removes it on `minnow-remove` (decision B)                                                                                                                | CLAUDE.md section 1 (works in any framework)       |
| The group's list role is set on the host, not a shadow `<ul>` | A shadow `<ul>` around a slot, or a shadow `role="list"` around one, fails axe on every author's page, though the browser's tree is right (**measured**, placement decision)                                                                                  | `tag-probe2.mjs`                                   |

## Roles, states, and properties

| Item                    | Value(s)                                                                              | Set on                                                                                                  | Driven by                                                      | Requirement                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Group role              | `list`                                                                                | `minnow-tag-group` host, `internals.role`                                                               | Always                                                         | ARIA `list`                                                                           |
| Group name              | The `label` attribute, else the author's `aria-label` / `aria-labelledby` on the host | Host: `internals.ariaLabel` from `label`; author attributes apply directly (the host carries the role)  | `label`                                                        | A list's name is optional in ARIA; the docs require one when there are several groups |
| Tag role                | `listitem` inside a group; none outside one                                           | `minnow-tag` host, `internals.role`, set by the tag itself on connect from its parent (Stage 4 results) | Parent is a `minnow-tag-group`                                 | ARIA `listitem` requires a `list` parent                                              |
| Tag text                | Slotted text                                                                          | Light DOM (default slot)                                                                                | Author                                                         | The list item's content                                                               |
| Remove control role     | `button`                                                                              | Shadow `<button part="remove">`                                                                         | `removable`                                                    | APG Button                                                                            |
| Remove control name     | "Remove Apples" (the `removeTag` term with the tag's text), or `remove-label`         | Shadow `<button>` `aria-label`                                                                          | Tag text (read from light DOM in `willUpdate`), `remove-label` | Every button has a name; the tag's text in it tells several buttons apart             |
| Remove control disabled | `disabled`                                                                            | Shadow `<button disabled>`                                                                              | `disabled`                                                     | Native                                                                                |
| Remove icon             | `aria-hidden="true"` SVG                                                              | Shadow `<svg part="remove-icon">`                                                                       | Always, when removable                                         | Decorative                                                                            |
| Removal status          | `role="status"` (polite, atomic), "Apples removed"                                    | Shadow `<span role="status">` in the group, visually hidden (no part, as the Parts table says)          | A tag removed after its `minnow-remove` (decision F)           | WCAG 4.1.3                                                                            |
| Busy, selected, pressed | Not offered                                                                           | —                                                                                                       | —                                                              | Non-goals                                                                             |

## Keyboard

| Key                                                | Action                                                                                  | Provided natively? | Test                                                                                             |
| -------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------ |
| Tab / Shift + Tab                                  | Moves to the next / previous remove button; non-removable and disabled tags are skipped | Yes                | Tab through a group of removable, fixed, and disabled tags; parity with native buttons in WebKit |
| Enter on a remove button                           | Fires `minnow-remove`; once the page removes the tag, focus moves (Focus rules)         | Yes (`click`)      | Event fired once; focus target for first, middle, last, and only tag                             |
| Space on a remove button                           | As Enter                                                                                | Yes (`click`)      | As Enter                                                                                         |
| Any key on a remove button, page cancelled `click` | Nothing                                                                                 | —                  | `preventDefault()` on `click` fires no `minnow-remove`                                           |

## Focus rules

- Focusable elements: each removable, enabled tag's remove button. The tag host uses
  `delegatesFocus: true`, so `tag.focus()` reaches its button; a tag that isn't removable has
  nothing to focus, and `focus()` does nothing (as a `<span>`).
- Tab order: one stop per remove button, in DOM order. The group itself isn't a Tab stop.
- On activation: nothing moves until the page removes the tag. If the page doesn't (it cancelled,
  or confirms first), focus stays on the button.
- After a tag is removed following its `minnow-remove`, and focus was on it or is now on
  `<body>` (decision E):
  1. the next tag in the group with an enabled remove button; else
  2. the previous one; else
  3. the group host, given a temporary `tabindex="-1"` that is removed on `blur` (Random Content's
     rule, decision C there). The group is a named list, so the user hears where they are. The
     group draws the focus ring around its `base` while it has focus, and an empty group's `base`
     keeps `--minnow-tag-min-block-size` so the ring has a shape (amendment V3).
- The group finds out from its own `MutationObserver` (`childList`): the record's
  `previousSibling` / `nextSibling` give the neighbours at the moment of removal, walking on past
  nodes that are also gone. It can't use `focusout`, which only Chromium fires (**measured**).
- A tag removed in code with no `minnow-remove` before it: nothing moves and nothing is announced
  (events and side effects follow user actions only, CLAUDE.md section 6). If focus was in it,
  the page moves it (documented, as CLAUDE.md 3.5's "disabled while focused" exception).
- A standalone tag (no group): the page moves focus; the docs say to put tags in a group.
- Disabled while focused: native button behaviour (CLAUDE.md 3.5 exception).
- Indicator: Button's `:focus-visible` ring (`--minnow-focus-ring-*`), 3:1 against the tag's
  background in every tone, light and dark (checked in Stage 2b).

## Flagged risks

| Source (section 5 row or "new")                 | Difficulty                                                                                                                                                                                                | Mitigation                                                                                                                                                                                                                                                                         | Status                  |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| All (IDREFs)                                    | None needed: the button's name is an `aria-label` in its own shadow root; the group's name is on its own host                                                                                             | —                                                                                                                                                                                                                                                                                  | n/a                     |
| All (testing)                                   | Roles set through `ElementInternals` can't be checked in every engine; axe's role blind spots                                                                                                             | Chromium's tree through CDP for name, role, and item structure; a test asserts the measured axe results below so a change in axe is noticed; Firefox and WebKit trees in Stage 9                                                                                                   | Planned                 |
| new: focus on removal                           | Chromium fires `blur` / `focusout` when a focused element is removed; Firefox and WebKit don't; `activeElement` is `<body>` in all three by `disconnectedCallback` (**measured**)                         | The group marks a tag "removal requested" on its `minnow-remove`, and acts in its `MutationObserver` when that tag leaves (Focus rules). Added to CLAUDE.md section 5 (Tag row, Stage 5)                                                                                           | Measured; Stage 5 tests |
| new: list semantics across the shadow boundary  | A shadow `<ul>` with a slot fails axe's `list` rule; a shadow `role="list"` with a slot fails `aria-required-children`; the host `list` role passes; Chromium's tree is right in all three (**measured**) | Host `list` role through `ElementInternals` (placement decision). The status region then sits inside the list in Chromium's tree (`status` child of `list`, **measured**): Stage 4 checks the item count each screen reader gives ("list, 3 items"), Stage 9 confirms (decision C) | Measured; risk open     |
| All (slotted content)                           | The remove button's name uses the tag's text, which must be right at first paint and follow later text changes                                                                                            | Read the light-DOM text in `willUpdate`; a `MutationObserver` (`characterData`, `childList`, `subtree`) on the tag only requests an update, created only while `removable`                                                                                                         | Planned                 |
| All (child upgrade order)                       | A group inserted with its tags connects before they upgrade                                                                                                                                               | Each tag sets its own `listitem` role from its parent in `connectedCallback`, so upgrade order doesn't matter (Stage 4 results)                                                                                                                                                    | Planned                 |
| Button (activation)                             | An action run in the inner button's own listener can't be cancelled by the page                                                                                                                           | Fire `minnow-remove` through `actAfterClick()` (`src/internal/activation.ts`), so `preventDefault()` on `click` cancels it                                                                                                                                                         | Planned                 |
| Button, button-based widgets (Safari Tab order) | Safari's defaults skip buttons in the Tab order and don't focus them on click                                                                                                                             | Match native; tests compare with a native button in the same engine; docs note the Safari setting                                                                                                                                                                                  | Known                   |
| All (delegated focus)                           | `delegatesFocus` focuses the first focusable shadow element                                                                                                                                               | The remove button is the only focusable element in the tag's shadow root                                                                                                                                                                                                           | Planned                 |
| Copy Button (live region)                       | A status in a shadow root may not be announced everywhere; the same message twice may be read once                                                                                                        | Render the region empty; clear it, then set it a frame later (Copy Button's rule); Stage 9 records the announcements                                                                                                                                                               | Planned                 |
| new: focus and announcement together            | Moving focus to "Remove Pears" and announcing "Apples removed" at once: a screen reader may read one and drop the other (**verify**)                                                                      | Move focus first, set the status a frame later (Copy Button's timing); Stage 9 records the order per screen reader                                                                                                                                                                 | Risk open               |
| All (reflected properties)                      | Defaults written onto hosts nobody set them on                                                                                                                                                            | `variant` and `value` use `useDefault: true`                                                                                                                                                                                                                                       | Planned                 |
| Forced colors                                   | WebKit keeps a token-supplied `box-shadow`; a tone shown only by background disappears                                                                                                                    | No shadows; tags keep a border in forced colors (`CanvasText`), the remove icon `ButtonText`, disabled `GrayText`                                                                                                                                                                  | Planned                 |
| All (testing, Linux)                            | Dark-theme axe checks with plain buttons as filler fail in CI's WebKit                                                                                                                                    | Use `FILLER_BUTTONS` in dark-theme tests                                                                                                                                                                                                                                           | Known                   |
| new: the page removes the tag later             | A page that confirms with a server removes the tag after a delay; by then the user may have moved on                                                                                                      | Move focus only if it is still on that tag's button or on `<body>`; announce in any case                                                                                                                                                                                           | Planned                 |

## Semantics placement decision

- **Tag:** no native element. The tag host has no role on its own (a labelled `<span>`'s
  semantics), and `listitem` through `internals.role` while its parent is a `minnow-tag-group` (set by the
  tag on connect, Stage 4 results), so a standalone tag never has a `listitem` role without a list. The remove control is a
  native `<button>` in the tag's shadow root (branch A for that part).
- **Group:** branch B, the `list` role on the host through `internals.role`. A native `<ul>`
  provides the semantics, but it can't hold the author's tags: they're the host's light-DOM
  children, slotted into the shadow root, and both shadow-list forms fail axe on the author's page
  (**measured**: `list` and `aria-required-children`), though Chromium's tree is right for both.
  The host role passes axe in all three engines (**measured**) and lets an author's own
  `aria-labelledby` on the host name the list.
- Accessible names:
  - Group: `label` → `internals.ariaLabel`; an author `aria-label` or `aria-labelledby` on the
    host wins (it's the element with the role).
  - Remove button: `remove-label` if set, else the `removeTag` term with the tag's trimmed text
    ("Remove Apples").
- Cross-tree relationships: none. The status region is in the group's shadow root, so it needs no
  reference.

## API

### `minnow-tag` properties and attributes

| Property      | Attribute      | Type                                | Default                     | Reflects              | Native equivalent | Description                                                                                                                                   |
| ------------- | -------------- | ----------------------------------- | --------------------------- | --------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `removable`   | `removable`    | `boolean`                           | `false`                     | yes (styling)         | none              | Shows the remove button                                                                                                                       |
| `disabled`    | `disabled`     | `boolean`                           | `false`                     | yes (styling, native) | `disabled`        | Disables the remove button and dims the tag                                                                                                   |
| `variant`     | `variant`      | `MinnowTagVariant` (`TAG_VARIANTS`) | `'neutral'` read when unset | yes (`useDefault`)    | none              | Tone, appearance only: unset (neutral), `info`, `success`, `warning`, `danger`. Unknown values read as the default and warn once (decision H) |
| `value`       | `value`        | `string`                            | `''`                        | no (`useDefault`)     | `value`           | An identifier for the page, sent in `minnow-remove`'s detail; not shown or announced                                                          |
| `removeLabel` | `remove-label` | `string \| undefined`               | `undefined`                 | no                    | none              | The remove button's whole name, overriding the `removeTag` term for this tag ("Remove filter: size M")                                        |

`variant` has no `neutral` value to write: the unattributed tag is neutral, as every Minnow
variant's default is (CLAUDE.md section 6). The type is
`export const TAG_VARIANTS = ['info', 'success', 'warning', 'danger'] as const` plus the derived
union, with `undefined` for the default (the converter's fallback).

### `minnow-tag-group` properties and attributes

| Property          | Attribute | Type                                     | Default     | Reflects | Native equivalent | Description                                                                                                       |
| ----------------- | --------- | ---------------------------------------- | ----------- | -------- | ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `label`           | `label`   | `string`                                 | `''`        | no       | none              | The list's accessible name, not shown (as Feed's). Use a visible heading and `aria-labelledby` where there is one |
| `statusFormatter` | —         | `(label: string) => string \| undefined` | `undefined` | n/a      | none              | Overrides the `tagRemoved` term for this group ("Apples removed")                                                 |

### Methods

| Method    | On  | Signature                  | Returns | Fires events? | Description                                                              |
| --------- | --- | -------------------------- | ------- | ------------- | ------------------------------------------------------------------------ |
| `focus()` | tag | `(options?: FocusOptions)` | `void`  | no            | Focuses the remove button (`delegatesFocus`); nothing when not removable |

No `remove()` override: `Element.remove()` keeps its native meaning (it takes the element out,
with no event and no focus move).

### Events

Native events that pass through from the remove button: `click`, `focus`, `blur`, `keydown`.

| Event           | Type / detail                                        | Bubbles | Composed | Cancelable | Fired when                                                                                                                      |
| --------------- | ---------------------------------------------------- | ------- | -------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `minnow-remove` | `CustomEvent<MinnowTagRemoveEventDetail>` on the tag | yes     | yes      | no         | The user activates an enabled remove button, after `click` (unless `click` was cancelled). The page removes the tag in response |

```ts
export interface MinnowTagRemoveEventDetail {
  /** The tag's `value`. */
  value: string;
}
declare global {
  interface HTMLElementEventMap {
    'minnow-remove': CustomEvent<MinnowTagRemoveEventDetail>;
  }
}
```

Not cancelable: the event has no default action to cancel (the page does the removing). A page
that wants to confirm first just doesn't remove the tag yet.

### Slots

| Slot      | On    | Expected content                                    | Fallback | Empty behavior                                                                    |
| --------- | ----- | --------------------------------------------------- | -------- | --------------------------------------------------------------------------------- |
| (default) | tag   | Short plain text (phrasing, no interactive content) | none     | A tag with no text warns once per page; its remove button would be "Remove" alone |
| `start`   | tag   | A decorative icon or small avatar                   | none     | `[part='start']` hidden, no gap                                                   |
| (default) | group | `minnow-tag` elements                               | none     | An empty group is an empty named list                                             |

### Parts

| Part          | On    | Element                          | Description                                |
| ------------- | ----- | -------------------------------- | ------------------------------------------ |
| `base`        | tag   | `<span>`                         | The tag's box: background, border, radius  |
| `start`       | tag   | `<span>` around the `start` slot | Icon area                                  |
| `label`       | tag   | `<span>` around the default slot | The text                                   |
| `remove`      | tag   | `<button>`                       | The remove button                          |
| `remove-icon` | tag   | `<svg>`                          | The × inside it                            |
| `base`        | group | `<div>` around the slot          | The wrapping row of tags (flex, wrap, gap) |

The group's status region is visually hidden and has no part.

### Custom states and host selectors

| Selector             | On  | When it matches             | Use                                  |
| -------------------- | --- | --------------------------- | ------------------------------------ |
| `:host([removable])` | tag | Remove button shown         | Padding at the inline end            |
| `:host([disabled])`  | tag | Disabled                    | Disabled colors                      |
| `:host([variant=…])` | tag | A tone                      | Token-only blocks                    |
| `:state(in-group)`   | tag | Inside a `minnow-tag-group` | None by default; for authors' styles |

### Tokens

Component tokens, each falling back to a semantic token. The type-role and size tokens are
existing ones in `tokens.css`; Stage 2b fills the values and contrast.

| Component token                                                                  | Semantic fallback                                                                   | Used for                                        | Forced-colors value |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------- |
| `--minnow-tag-bg`                                                                | `--minnow-color-surface-raised`; tones `--minnow-color-<tone>-bg`                   | Background                                      | `Canvas`            |
| `--minnow-tag-fg`                                                                | `--minnow-color-text`; tones `--minnow-color-<tone>-fg`                             | Text and icon                                   | `CanvasText`        |
| `--minnow-tag-border-color`                                                      | `--minnow-color-border` (amendment V2); tones `--minnow-color-<tone>-border`        | Edge                                            | `CanvasText`        |
| `--minnow-tag-border-width`                                                      | `--minnow-border-width` (**verify** the token name in Stage 2b)                     | Edge                                            | at least 1px        |
| `--minnow-tag-radius`                                                            | half of `--minnow-tag-min-block-size` (Stage 6 results; was `--minnow-radius-full`) | Shape                                           | —                   |
| `--minnow-tag-min-block-size`                                                    | `--minnow-size-control-xs` (24px)                                                   | Height, so the remove target is 24×24           | —                   |
| `--minnow-tag-padding-inline`                                                    | `--minnow-space-2`                                                                  | Inline padding                                  | —                   |
| `--minnow-tag-gap`                                                               | `--minnow-space-1`                                                                  | Between icon, text, and button                  | —                   |
| `--minnow-tag-font-size` (and `-line-height`, `-font-weight`, `-letter-spacing`) | `--minnow-type-label-sm-*`                                                          | Text (secondary text role, CLAUDE.md section 4) | —                   |
| `--minnow-tag-remove-color`                                                      | `--minnow-tag-fg`                                                                   | The ×                                           | `ButtonText`        |
| `--minnow-tag-remove-bg-hover`                                                   | `--minnow-tag-fg` (amendment V1)                                                    | Button hover and active circle                  | `Highlight`         |
| `--minnow-tag-remove-color-hover`                                                | `--minnow-tag-bg` (amendment V1)                                                    | The × on hover and active                       | `HighlightText`     |
| `--minnow-tag-remove-radius`                                                     | `--minnow-radius-full`                                                              | Button shape                                    | —                   |
| `--minnow-tag-remove-size`                                                       | `--minnow-size-control-xs`                                                          | Button target (never below 24px)                | —                   |
| `--minnow-tag-disabled-bg` / `-fg`                                               | `--minnow-color-disabled-bg` / `-fg`                                                | Disabled                                        | `GrayText`          |
| `--minnow-tag-group-gap`                                                         | `--minnow-space-2`                                                                  | Between tags (both axes)                        | —                   |
| `--minnow-tag-group-radius`                                                      | `--minnow-radius-box` (amendment V3)                                                | The group's focus ring when it takes focus      | —                   |

The focus ring reads the shared `--minnow-focus-ring-*` tokens. No `size` attribute (CLAUDE.md
section 6); a denser tag is a token change that can't go below the 24px target.

### Form behavior

- Form-associated: no (decision I). A tag shows a value the page holds; the field that chose it
  (Combobox, Checkbox, a filter form) is what submits.
- `<fieldset disabled>`: no effect (not form-associated). Use `disabled`.

## Built-in text

| Term (new in `MinnowTranslationTerms`)  | English            | Used for           | Override                       |
| --------------------------------------- | ------------------ | ------------------ | ------------------------------ |
| `removeTag: (label: string) => string`  | `Remove ${label}`  | Remove button name | `remove-label` on the tag      |
| `tagRemoved: (label: string) => string` | `${label} removed` | Group status       | `statusFormatter` on the group |

File Upload's `removeFile` / `fileRemoved` read the same; Stage 3 decides whether the two pairs
merge into one (Open question 6).

## Lifecycle and reactivity

- Shadow roots: open. Tag: `delegatesFocus: true` (the button is its only focusable element).
  Group: no `delegatesFocus` (it is focused only as decision E's last resort, through its own
  temporary `tabindex`).
- Constructors: `attachInternals()` and host listeners only.
- Tag `connectedCallback`: the `listitem` role and `:state(in-group)` when its parent is a
  `minnow-tag-group`; `disconnectedCallback` clears both (Stage 4 results).
- Group `connectedCallback`: start the `childList` `MutationObserver`.
  `disconnectedCallback`: disconnect it and clear the pending-removal set.
- Group listens for `minnow-remove` (bubbling) to mark that tag "removal requested"; the mark is
  dropped when the tag is reconnected (a framework moving it), or when the group disconnects.
- Tag: reads its text in `willUpdate`; its text observer exists only while `removable` and
  connected.
- `slotchange` on the group only requests an update (CLAUDE.md section 5, slotted content).

## Theming, right-to-left, and motion

- Theming: the tokens above; `::part(base)`, `::part(remove)`, `::part(label)`.
- Variants: tone only (`info | success | warning | danger`), token-only blocks; forced colors
  after them. Tone isn't shown by color alone in forced colors or to screen readers, so the docs
  say the text must carry any meaning a tone has (WCAG 1.4.1), with an icon in `start` where it
  helps.
- Right-to-left: logical properties; the remove button at the inline end; the × doesn't mirror.
- Reduced motion: nothing moves. The remove button's hover color eases with
  `--minnow-motion-duration-*`, which reduced motion zeroes.
- Reflow: the group wraps; a long tag wraps its text inside the tag rather than overflowing
  (checked at 320px and 200% zoom in Stage 6).

## Browser support and progressive enhancement

- Platform features: `ElementInternals` roles (Chromium, Firefox, WebKit; used throughout
  Minnow), custom states (`:state()`), `MutationObserver`. No popover or anchor positioning.
- Before definition: the text shows as inline text; the `mn-defined` utility hides it until
  defined if a page prefers.
- Without JavaScript: the text is readable; no remove button and no list semantics.

## Considered and left out

| Feature                                    | Why not                                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Typing to add tags                         | Combobox's multi-select (non-goals)                                                                           |
| Selectable / pressed tags                  | Button with `aria-pressed`, Checkbox, or Listbox carry the role and state (non-goals)                         |
| Self-removal on click                      | Breaks frameworks that own the DOM (decision B)                                                               |
| Cancelable `minnow-before-remove`          | No default action to cancel when the page removes the tag (decision B)                                        |
| Backspace / Delete to remove               | Not a native button key; Enter and Space already remove (decision D)                                          |
| Arrow keys / grid navigation               | A list isn't a composite widget (decision D)                                                                  |
| `size` attribute                           | CLAUDE.md section 6 allows it only for Button and Menu Button; tokens cover density                           |
| `pill` attribute                           | The tag is already fully rounded by default; `--minnow-tag-radius` changes it                                 |
| Removal animation                          | The page removes the element, so there's nothing to animate out; an author's own exit animation can run first |
| A visible group label                      | The page's own heading, referenced with `aria-labelledby`, is more flexible than a built-in one               |
| Tooltip on a tag (`[descriptionTarget]()`) | Tags should be short enough to read; a truncated tag is a content problem. Can be added later without a break |

## Decisions (approved 2026-12-06, the recommended option in each)

1. **Decision A: two elements.** Recommendation: `minnow-tag` plus `minnow-tag-group` (the group
   gives the list role and name, focus after removal, and the announcement). Alternative: a tag
   only, with the page handling focus and announcements, which loses the backlog's "focus kept
   after removal".
2. **Decision B: who removes the tag.** Recommendation: the tag fires `minnow-remove` (not
   cancelable) and the page removes it; plain HTML needs one line
   (`group.addEventListener('minnow-remove', (e) => e.target.remove())`), shown in the docs.
   Alternative: the tag removes itself unless a cancelable `minnow-before-remove` is cancelled,
   which works in plain HTML with no script but makes every React, Vue, or Angular user cancel
   it to avoid breaking their next render.
3. **Decision C: where the list role lives.** Recommendation: on the group host through
   `ElementInternals` (passes axe in all three engines, **measured**), with the status region
   inside the host's shadow root, where Chromium puts it in the list (**measured**); Stage 4
   checks the item count each screen reader reads, and if one counts the status, the status moves
   out (decision F's alternative). Alternative: a shadow `<ul>` with a slot, correct in Chromium's
   tree but failing axe's `list` rule on every page that uses it.
4. **Decision D: keyboard.** Recommendation: every enabled remove button is a Tab stop; no arrow
   keys, no Delete. Alternative: one Tab stop and arrow keys (a grid), which shortens Tab through
   long groups but is a composite widget with keys users don't expect from a list.
5. **Decision E: focus after removal.** Recommendation: next tag's remove button, else previous,
   else the group (temporary `tabindex="-1"`), only for a removal that followed `minnow-remove`
   and only while focus is still there or on `<body>`. Alternative: always the group, which is
   simpler but makes keyboard users Tab back through the list after every removal.
6. **Decision F: announce the removal.** Recommendation: a polite status "Apples removed" in the
   group, set a frame after focus moves, through the new `tagRemoved` term (`statusFormatter`
   overrides). Alternative: no status, relying on focus landing on "Remove Pears", which doesn't
   say anything was removed. Also: merge Tag's and File Upload's remove terms into one shared
   pair (`removeItem` / `itemRemoved`)? Recommendation: keep them separate, so each can be
   translated in its own context.
7. **Decision G: fixed (non-removable) tags.** Recommendation: offer them (`removable` defaults to
   `false`), so a record's keywords look the same whether or not each can be removed; Badge's
   Stage 1 then decides whether a count or status label is a separate component or a utility
   class. Alternative: Tag is always removable and fixed labels are Badge's job.
8. **Decision H: tones.** Recommendation: `variant` with the shared tone vocabulary
   (`info | success | warning | danger`; unset is neutral), no container variants. Alternative:
   also `outlined | filled`, a second axis that would need its own attribute.
9. **Decision I: not form-associated.** Recommendation: as drafted. Alternative: a form-associated
   group submitting each tag's `value`, which overlaps Combobox's multi-select.

## Stage 2b amendments (approved 2026-12-06)

Found while drawing the visual spec (`tag.visual.md`, open items 1–3). Approval: Kelsey Jackson,
2026-12-06, in chat: "Approve 1–3".

- **V1. Remove button hover and active.** The circle fills with the tag's text colour and the ×
  takes the tag's background: `--minnow-tag-remove-bg-hover` falls back to `--minnow-tag-fg`
  (was `--minnow-color-surface-hover`, 1.06–1.13:1 against the tags), and the new
  `--minnow-tag-remove-color-hover` falls back to `--minnow-tag-bg` (6.26:1 or more, light; 7.36:1
  or more, dark). Forced colors: `Highlight` / `HighlightText`.
- **V2. Neutral edge.** `--minnow-tag-border-color` falls back to `--minnow-color-border` (3.46:1
  light, 4.15:1 dark against the page) instead of `--minnow-color-border-subtle` (1.37:1 / 1.40:1),
  so a neutral tag has a visible shape, as the tones do.
- **V3. The group's focus ring.** When the group takes focus after the last tag is removed
  (decision E), it draws the shared focus ring around its `base` with the new
  `--minnow-tag-group-radius` (falls back to `--minnow-radius-box`); an empty group's `base` keeps
  `--minnow-tag-min-block-size` (24px).

## Spec readiness: 8/10

Complete and backed by measurements of the risky parts (focus on removal, list semantics across
the shadow boundary); two **verify** items (screen reader item count with the status inside the
list, and the order of the focus and status announcements) depend on Stage 4 and Stage 9 rather
than on the API.

## Stage 3 results (2026-12-06)

- **Files:** `tag.ts` (`MinnowTag`, `TAG_VARIANTS`, `MinnowTagVariant`,
  `MinnowTagRemoveEventDetail`), `tag-group.ts` (`MinnowTagGroup`,
  `MinnowTagGroupStatusFormatter`), `tag-item.ts` (the package-internal `tagItem` hook and
  `isTagItem()`), `tag.styles.ts` (`styles`, `groupStyles`: display and `[hidden]` only),
  `tag.test.ts`. Exported from `minnow` and as `minnow/tag`; the new terms `removeTag` and
  `tagRemoved` are in `MinnowTranslationTerms`, the built-in English, and
  `docs/localization.spec.md`.
- **Renders:** the tag's `base` and `label` parts around the default slot (`delegatesFocus: true`);
  the group's `base` around its slot. No roles, remove button, `start` part, or styles yet
  (Stages 4–6).
- **Refinements to the approved text** (no API change), for the reviewer:
  - `variant` starts as `undefined` (neutral) with no `useDefault`: an `undefined` property writes
    no attribute (CLAUDE.md section 5, reflected properties), and `variantConverter()` needs a named
    fallback value that neutral doesn't have, so `tag.ts` has its own converter, built on
    `warnUnknownVariant()`.
  - `value` doesn't reflect, so it needs no `useDefault`.
  - Importing `minnow/tag` registers both elements: `tag.ts` imports `tag-group.ts`, and the group
    finds tags through `tag-item.ts` rather than importing the tag back (no import cycle).
- **Checks:** `npm run typecheck` and `npm run build` pass; `tag.test.ts` passes 7 tests in
  Chromium, Firefox, and WebKit (registration, defaults, no host attributes, attributes and
  reflection, unknown variant warning once, the hook, the English terms); `localize.test.ts`
  passes. `npm run lint`: ESLint passes; the Prettier check flags only
  `.impeccable/hook.cache.json`, a git-ignored file from another tool, not part of this change.

## Stage 4 results (2026-12-06)

Semantics in place: the group's `list` role and name, each tag's `listitem` role and
`:state(in-group)`, the `start` part, the named remove button, and the empty status region.
Clicking a remove button, focus after removal, and the announcement come in Stage 5.

**Chromium's accessibility tree, via CDP** (`Accessibility.getFullAXTree`; `tag.ts` bundled with
esbuild into a Playwright page; generic, ignored, text, and list-marker nodes omitted; script: the
session scratchpad, `tag-ax.mjs`):

```text
main
  list "Filters"                         (aria-labelledby on the host, to an <h2>)
    listitem
      button "Remove Colour: red"
    listitem
      button "Remove Size: M" [disabled]
    listitem                             (a fixed tag: its text only)
    status [live=polite atomic]
  list "Keywords"                        (label attribute)
    listitem
      button "Remove keyword Beta"       (remove-label)
    status [live=polite atomic]
  list "Empty"
    status [live=polite atomic]
  button "Remove Solo"                   (a standalone tag: no role of its own)
```

- The × and an `aria-hidden` start icon aren't in the tree; the start slot's content isn't part of
  the remove button's name.
- **axe:** no violations in Chromium, Firefox, or WebKit for the page above (**measured**) and for
  each state in the tests.
- **Item count with the status region inside the list (decision C's open risk):** CDP doesn't
  report a list's item count or a list item's set size (CLAUDE.md section 5, All (testing)), so what
  each screen reader says ("list, 3 items" or 4) can only be heard in Stage 9. If one counts the
  status, decision F's alternative applies (the status moves out of the list).
- Firefox and WebKit trees are Stage 9 checks; their DOM, internals, and axe results are tested.

**Refinement to the approved text** (no API change), for the reviewer: **each tag sets its own
`listitem` role** from its parent in `connectedCallback`, instead of the group applying it through
the `tagItem` hook. `tag.ts` defines the group first (it imports `tag-group.ts`), so a group already
in the page upgrades before its tags and would miss them. The hook now returns the tag's remove
button when it can take focus, for Stage 5's focus rule.

**Tests (13 new, 20 in all, passing in Chromium, Firefox, and WebKit):** the list item role and
in-group state inside a group, none outside, released when moved out; the remove button only when
removable, its type, its name from the collapsed text, the decorative ×; the name following a text
change; `remove-label`; disabled; the `tagItem` hook; the start part shown only with content and
left out of the name; the empty-text warning once per page; the group's role, name, and empty
status region; axe for a heading-named group with removable, disabled, and fixed tags, every tone,
`remove-label` with a start icon, an empty group, and standalone tags. The full suite passes (2,498
tests per engine; Firefox's 5 known drag skips).

## Stage 5 results (2026-12-06)

Removal, keyboard, and focus are in place: the remove button fires `minnow-remove` through
`actAfterClick()`, the group moves focus after a removal (decision E), and announces it a frame
later (decision F). Every row of the Keyboard table and every Focus rule has a test.

**How it works**

- **Tag:** the remove button's `click` listener calls `actAfterClick()`, which fires
  `minnow-remove` (`detail: { value }`, bubbling, composed, not cancelable) once the click has
  reached the page's listeners, unless one cancelled it. Enter and Space reach it as the native
  button's `click`. A module-level `dispatchRemove()` keeps the event in the manifest from `@fires`.
- **Group:** its own `minnow-remove` listener (registered in the constructor, so before a page
  listener on the group) marks the tag pending, with its text (the package-internal `tagLabel`
  hook, new in `tag-item.ts`) and the group's other children after and before it. A `childList`
  `MutationObserver` sees the tag leave. If focus has fallen to the body, it focuses the first
  candidate's remove button that takes focus, else the group with a temporary `tabindex="-1"`
  removed on `blur`. Then the status is emptied and filled a frame later.

**Refinements to the approved text** (no API change), for the reviewer:

1. **Neighbours.** The Focus rules said to walk on from the mutation record's siblings past nodes
   that are also gone, but a removed node has no siblings to walk from. The group tries the
   record's next siblings (walked live while they're still its children), then the children that
   were after the tag when its event fired, then the same before it. This covers several tags
   removed at once.
2. **A page listener on the tag itself** removes the tag before the event reaches the group. The
   event's path still runs through the group's shadow slot (`minnow-tag > slot > div > #shadow-root
   > minnow-tag-group`, **measured** in Chromium), so the group accepts a tag that's already gone
   > when only its own shadow tree lies between them in the path. The record's siblings then do the
   > work, with no fallback list.
3. **Several removals before the observer runs:** the last one's message is announced. Each
   newer removal cancels the pending frame of an older one.
4. **The tag checks `disabled` and `removable` again** when the action runs, so a tag disabled by
   a page `click` listener fires nothing.

**Tests (15 new, 35 in all, passing in Chromium, Firefox, and WebKit):**

- Click: `minnow-remove` once, after page `click` listeners, with the value, bubbling, composed,
  not cancelable; the tag stays until the page removes it. A cancelled `click` fires nothing.
- Enter and Space each fire it once. A disabled tag fires nothing.
- `focus()` reaches the remove button; on a fixed tag it does nothing.
- Tab and Shift + Tab: one stop per enabled remove button, fixed and disabled tags skipped. This
  test runs only where a native button is a Tab stop, so it returns early in Playwright's WebKit
  (Safari's defaults, CLAUDE.md section 5).
- Focus after removal: first, middle, and last tag; fixed, disabled, and hidden neighbours skipped;
  the only removable tag sends focus to the group, whose `tabindex` goes on `blur`; a page
  listener on the tag itself; a later removal (focus still on the button moves; focus moved on
  stays, and it is still announced); a tag removed in code with no event, and a tag moved rather
  than removed, move and announce nothing.
- Status: empty until a removal, then "Colour: red removed" (text collapsed); `statusFormatter`;
  a newer removal replaces the message.

Not asserted: that the status is emptied before it is filled. The frame passes before
`sendKeys()` resolves. Stage 9 checks whether the same message twice is announced.

**Full suite:** passes in all three engines (Firefox 2,508 with its 5 known drag skips, WebKit
2,513). ESLint and the type check pass on the changed files. The manifest is regenerated:
`minnow-tag` lists `minnow-remove`.

**Still open for Stage 9:** whether each screen reader reads the new focus target and the "Apples
removed" status, and in which order (the Flagged risks row "focus and announcement together").

## Stage 6 results (2026-12-06)

Styles are in `tag.styles.ts`, from component tokens with semantic fallbacks, as the Tokens table
and `tag.visual.md` give them (amendments V1–V3 included). Tones set private
`--_minnow-tag-tone-*` properties, so the component tokens still win; forced colors come after the
tone blocks. Logical properties only; no shadow.

**Rendered** in Chromium through Playwright (light, dark, right-to-left, forced colors, and a
320px row; script: the session scratchpad, `tag-shot.mjs`). Every tag is 24px tall, and every
remove circle is 24×24, in every theme and direction.

**Differences from the approved visual spec** (recorded in `tag.visual.md`, section 9, for the
reviewer):

1. **Corners are half the minimum height (12px), not `--minnow-radius-full`.** One line looks the
   same (a pill). With `radius-full`, a tag whose text wraps became a stadium, and its first and
   last letters ran into the round ends in the 320px render. Half the height gives a rounded box
   when the tag grows. `--minnow-tag-radius` still overrides it.
2. **The label has 2px of block padding** (`calc(var(--minnow-space-1) / 2)`): there's no 2px
   token. One line still fits in 24px (17.5px + 4px inside 22px). Wrapped lines no longer touch the
   edge.
3. **The remove circle covers the tag's edge.** It's pulled over the edge by the border's width at
   the block and inline ends, so a removable tag stays 24px tall and its 24px circle is the end cap
   (section 2.3 of the visual spec says the circle is the end of the tag; with the 1px edge, a 24px
   button inside the edge would have made the tag 26px).

**Tests (14 new, 49 in all, passing in Chromium, Firefox, and WebKit):**

- No raw colors or lengths in either stylesheet (apart from the visually-hidden 1px).
- 24px tall under `line-height: 2`; the remove button 24×24 and flush with the tag's end; 8px
  padding on a fixed tag, none at the end of a removable one; 14px / 500 text.
- The remove target stays 24px when `--minnow-tag-remove-size` is set smaller.
- Light and dark: each tone's background, text, edge, and × come from its tokens; text 4.5:1 and
  the focus ring 3:1 against the tag.
- Disabled: the disabled colors replace the tone, the edge takes the text color, `not-allowed`.
- Hover fills the circle with the text color and draws the × in the background; a disabled button
  has no fill.
- Keyboard focus draws a 2px solid ring with a 2px offset in the focus-ring color. Like the Tab
  order test, it returns early where native buttons aren't Tab stops (Playwright's WebKit).
- Right-to-left: the remove button sits at the inline end.
- Reflow: in a 160px row, long text and an unbroken word wrap inside the tag; nothing overflows.
- Reduced motion: the fill eases over 0.12s, and 0s when reduced.
- Forced colors: Canvas / CanvasText with a 1px CanvasText edge for a tone, a ButtonText ×, and a
  GrayText disabled tag.
- Group: flex, wrapping, 8px gaps both ways, 24px when empty; the focus ring around its `base`
  (6px corners) when it takes focus after the last removal, with the host's own outline removed.

**Full suite:** five runs. Four passed in every engine (Firefox with 4 or 5 of its known drag
skips). The first had one failure that wasn't captured; none of the other runs repeated it, and
it can't be tied to Tag. If it shows again, it should be captured and named.
ESLint and the type check pass; the manifest is regenerated (the group now documents the shared
focus-ring and minimum-height tokens it reads).

**Still for Stage 9:** forced colors on a real Windows Contrast theme (the × on a Highlight
circle); 200% zoom in each browser (the tokens are rem-based, so it was not run here); the
neutral tag's shape on real displays.

## Stage 7 results (2026-12-06)

`tag.test.ts` has 63 tests (14 new in Stage 7), passing in Chromium, Firefox, and WebKit. The full
suite passed twice in a row (Chromium and WebKit 2,541; Firefox 2,536 with its 5 known drag
skips). ESLint and the type check pass. Tag isn't form-associated (decision I), so there are no
form tests.

**New in Stage 7**

- Properties set in code: `removable` (the button comes and goes, and its name follows text only
  while shown), `disabled`, `variant`, and `remove-label` set and cleared; `value` sent in
  `minnow-remove`, empty when unset, not reflected; removing `variant` goes back to neutral; the
  group's `label` set and cleared, not reflected; an author's `aria-labelledby` on the group.
- Locale: a registered language names the remove button and words the status.
- Lifecycle: a group taken off the page forgets its pending removals.
- axe with the token sheet loaded, so contrast is checked (the Stage 4 axe tests ran unstyled):
  every tone removable, disabled, and fixed with a start icon, in light and dark, each also
  hovered, after a removal (focus moved, status filled), and with the group focused; right to left
  in Arabic; forced colors.
- axe's measured list results (decision C): a shadow `<ul>` around the slot fails only `list`, and
  a shadow `role="list"` fails only `aria-required-children`. If these start passing, the
  placement can be revisited.

**Found:** in forced colors, WebKit's emulated palette draws GrayText as `#c0c0c0` (1.81:1 on
Canvas). axe reports a disabled tag's text because the text isn't inside the disabled button. The
forced-colors axe run leaves disabled tags out, and the styling test asserts their GrayText.
GrayText is the system's own color, as it is for native disabled controls; Stage 9 checks it on a
real Windows Contrast theme.

**Coverage: Roles, states, and properties**

| Row                     | Tests                                                                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Group role              | "is a list named by label, with an empty status region"; Chromium tree (Stage 4 results); axe's list rules                                      |
| Group name              | "is a list named by label…"; "label names the list and clearing it removes the name"; "an author's aria-labelledby on the host names the list…" |
| Tag role                | "is a list item inside a group and has no role on its own"                                                                                      |
| Tag text                | "renders a remove button only when removable, named from the text"; "keeps the remove button name in step with the text"                        |
| Remove control role     | "renders a remove button only when removable…"; "removable shows and hides the remove button…"                                                  |
| Remove control name     | the two above; "uses remove-label as the whole name when set"; "…in the page's language"; "shows the start part only with content…"             |
| Remove control disabled | "disables the remove button when disabled"; "disabled, variant, and remove-label update when set in code"                                       |
| Remove icon             | "renders a remove button only when removable…" (`aria-hidden`)                                                                                  |
| Removal status          | "is empty until a removal, then says…"; "statusFormatter overrides the term…"; "…in the page's language"; the focus-after-removal tests         |

**Coverage: Keyboard**

| Row                             | Tests                                                                                                                  |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Tab / Shift + Tab               | "Tab and Shift+Tab: one stop per enabled remove button…" (returns early in Playwright's WebKit, Safari's defaults)     |
| Enter                           | "Enter and Space on the remove button each fire minnow-remove once"; every focus-after-removal test (removal by Enter) |
| Space                           | "Enter and Space…"                                                                                                     |
| Any key, page cancelled `click` | "A cancelled click fires no minnow-remove"                                                                             |

**Coverage: Focus rules, API, and styling**

- Focus rules: first, middle, last, and only tag; fixed, disabled, and hidden neighbours; the
  group's temporary `tabindex`; a later removal; removal in code; a moved tag; a listener on the
  tag; `focus()`; the focus ring on the button and on the group.
- `minnow-remove`: shape (bubbles, composed, not cancelable), order after `click`, detail value.
- Every property and attribute: the scaffold tests (attributes and defaults), plus the Stage 7
  tests (set in code). Every part and token: the Stage 6 styling tests.

## Stage 8 results (2026-12-06)

- **`tag.docs.md`:** usage (plain HTML and React 19), when to use something else, and examples for
  applied filters, fixed tags, every tone, a start icon, disabled, confirming before removing (a
  delayed removal), your own words (`remove-label`, `statusFormatter`), narrow spaces,
  right-to-left, and theming with tokens. Then the keyboard table, the API of both elements,
  accessibility notes, known limits, and do and don't.
- **Docs site:** Tag moved from the planned list to the Content group in
  `site/src/data/components.mjs`, with its keys, semantics, and a preview. The illustration
  already existed. `npm run docs:build` passes; the page lists both API tables, generated from the
  manifest.
- **JSDoc:** the two group hooks (`[tagItem]`, `[tagLabel]`) are marked `@internal`, so they're no
  longer listed as public members in `custom-elements.json`. Every attribute, event, slot, part,
  and token of both elements has a description.
- **Framework typings:** `npm run build:types` and `npm run check:types` pass (React, Preact,
  Solid, Vue, Svelte, and editor data list both elements and `minnow-remove`).
- **Checked in the built site** (Chromium, the Browser pane): every example renders (10 groups),
  no duplicate IDs (the first example's group was renamed from `applied-filters`, which clashed
  with its heading's anchor), no console errors. Enter on "Remove Colour: red" removed it, moved
  focus to "Remove Size: M" with the ring showing, and set the status to "Colour: red removed".
  Light, dark, narrow, and right-to-left examples looked right.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-06 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `tag-example.html` in the repository root was generated on 2026-12-06 from the ten examples in
   `tag.docs.md`, in order (script: `gen-tag-page.py` in the session scratchpad). Two sections
   were added: a tag on its own, with no group, and a native baseline, a `<ul>` of items with
   native remove buttons that moves focus and announces the same way. Each example has an `<h2>`
   ("Example: default"); "Start here" and "End here" fields give Tab fixed ends; a Theme menu at
   the top switches light and dark.
3. Automated pre-pass on that page, 2026-12-06: axe reports nothing in Chromium, Firefox, or
   WebKit, in light or dark; no console errors; every group has the expected tags.
4. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/tag-example.html` (on iOS, the computer's LAN address).
5. **Reload the page before each pairing**: removed tags don't come back.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate; record exactly what is spoken. A
row passes when the name, role, and state are conveyed and each announcement is spoken once. Extra
or wrong includes:

- **the item count off by one** ("list, 5 items" for four tags): the status region inside the list
  counted as an item (decision C's open risk; if so, decision F's alternative moves it out)
- the × read as its own item, or "times" / "multiplication" read in a button's name
- a tone read as a color ("green"), or a decorative `start` icon read
- after a removal: the "… removed" status not spoken, spoken twice, or the new focus not read
  (record the order: status first or focus first)
- the status text ("Colour: red removed") read twice in a row while browsing later (once is
  expected: it stays in the hidden region until the next removal, as in the native baseline)

### Scenarios (same for every pairing)

| #   | Element (example)                                                | Must convey                                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": browse into the group from its heading                | "Applied filters", list, **4 items**; each item's text, then "Remove <text>", button. Record the count spoken                                                                                                                     |
| S2  | "default": Tab to the first remove button                        | "Remove Colour: red", button (and, if the reader says so, in list "Applied filters")                                                                                                                                              |
| S3  | "default": Enter on "Remove Colour: red"                         | "Colour: red removed" spoken; focus on "Remove Size: M", which is read. Record both and their order                                                                                                                               |
| S4  | "default": Space on "Remove Size: M"                             | "Size: M removed"; focus on "Remove In stock"                                                                                                                                                                                     |
| S5  | "default": Tab to "Remove Under $50" (the last); Enter           | "Under $50 removed"; focus back on "Remove In stock" (the previous one)                                                                                                                                                           |
| S6  | "default": Enter on "Remove In stock" (the only one left)        | "In stock removed"; focus on the group, read as "Applied filters", list (0 items or empty). Then Tab moves on to "Remove Ana Lima" ("icon"), the next remove button (Chromium, **measured**)                                      |
| S7  | "fixed": browse it; then Tab through it                          | "Keywords", list, 3 items, each text; no buttons. Tab doesn't stop in it                                                                                                                                                          |
| S8  | "tones": browse it                                               | "Order status", list, 5 items: "Draft", "In review", "Paid", "Ships late", "Payment failed". No color words                                                                                                                       |
| S9  | "icon": browse it; Tab to the first button                       | Items "Ana Lima", "Sam Okafor" with no icon read; button "Remove Ana Lima"                                                                                                                                                        |
| S10 | "disabled": browse it; then Tab through it                       | "Remove Owner (can't be removed)", button, dimmed or unavailable; Tab skips it (two stops: "Remove Design", "Remove Engineering")                                                                                                 |
| S11 | "confirm": Enter on "Remove Red shoes"; Cancel; then again; OK   | The browser's confirm dialog is read; after Cancel, focus is back on "Remove Red shoes", nothing announced; after OK, half a second later, "Red shoes removed" and focus on "Remove Garden chairs"                                |
| S12 | "confirm": Enter on "Remove Garden chairs"; OK; Tab away at once | Focus stays where Tab put it (it isn't pulled back); "Garden chairs removed" is still spoken about half a second later                                                                                                            |
| S13 | "words": Tab to the first button; Enter                          | "Remove keyword Beta", button; then "Keyword Beta removed"; focus on "Remove keyword Release"                                                                                                                                     |
| S14 | "rtl": browse it; Tab to a button                                | List "عوامل التصفية" (Arabic voice if installed), 2 items; button "Remove اللون: أحمر" (English "Remove": no Arabic translation is registered)                                                                                    |
| S15 | "theming-tokens": browse it                                      | "Themed", list, 2 items; nothing read differs from S1's tags                                                                                                                                                                      |
| S16 | Extra, tag on its own: browse; Enter on "Remove Ana Lima"        | "Owner:", "Ana Lima", "Remove Ana Lima", button, **not** in a list; "Team lead" as text. After Enter the tag goes; nothing is announced; record where focus lands (expected: the page)                                            |
| S17 | Baseline, native list: browse it; Enter on "Remove Colour: red"  | Record exactly what is said. S1 and S3 should convey the same things (count, names, status, new focus)                                                                                                                            |
| S18 | Tab from "Start here" to "End here" (after a reload)             | Only remove buttons stop, in order, disabled ones skipped (Safari: only with "Press Tab to highlight each item" on). Record the count: 23 stops (20 tag buttons, then the baseline's 3), then "End here" (Chromium, **measured**) |
| S19 | Elements list / rotor                                            | Each remove button once, with its name ("Remove Ana Lima" twice: "icon" and the extra section); the named lists ("Applied filters", "Keywords", …) in the lists view                                                              |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. In browse mode, `H` moves to each example's
heading, `L` to the next list, `Down Arrow` reads on. `Tab` moves between buttons (NVDA switches
to focus mode on a button); `Enter` or `Space` activates. `Insert` is the NVDA key.

| #   | Steps                                                                 | Actual announcement | Result |
| --- | --------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `H` to "Example: default"; `L` into the list; `Down Arrow` through it |                     |        |
| S2  | `Tab` to "Remove Colour: red"                                         |                     |        |
| S3  | `Enter`                                                               |                     |        |
| S4  | `Space`                                                               |                     |        |
| S5  | `Tab` to "Remove Under $50"; `Enter`                                  |                     |        |
| S6  | `Enter` on "Remove In stock"; then `Tab`                              |                     |        |
| S7  | `H` to "Example: fixed"; `Down Arrow` through; `Tab` from its heading |                     |        |
| S8  | `H` to "Example: tones"; `Down Arrow` through                         |                     |        |
| S9  | `H` to "Example: icon"; `Down Arrow` through; `Tab`                   |                     |        |
| S10 | `H` to "Example: disabled"; `Down Arrow` through; `Tab` through       |                     |        |
| S11 | `Tab` to "Remove Red shoes"; `Enter`; Cancel; `Enter`; OK             |                     |        |
| S12 | `Enter` on "Remove Garden chairs"; OK; `Tab` at once                  |                     |        |
| S13 | `Tab` to "Remove keyword Beta"; `Enter`                               |                     |        |
| S14 | `H` to "Example: rtl"; `Down Arrow` through; `Tab`                    |                     |        |
| S15 | `H` to "Example: theming-tokens"; `Down Arrow` through                |                     |        |
| S16 | `H` to "Extra: a tag on its own"; `Down Arrow`; `Tab`; `Enter`        |                     |        |
| S17 | `H` to "Baseline"; `Down Arrow` through; `Tab`; `Enter`               |                     |        |
| S18 | Reload; click "Start here"; `Tab` repeatedly to "End here"            |                     |        |
| S19 | `Insert+F7`: "Buttons", then "Lists" (if offered)                     |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (Settings, Advanced), as the remove buttons are native buttons
(CLAUDE.md section 5, Button row); record S18 with it off as well. `VO` = `Control+Option`;
`VO+Space` activates; `VO+Command+H` moves to the next heading.

| #   | Steps                                                                | Actual announcement | Result |
| --- | -------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Command+H` to "Example: default"; `VO+Right Arrow` through       |                     |        |
| S2  | `Tab` to "Remove Colour: red"                                        |                     |        |
| S3  | `Return` (also `VO+Space` after a reload)                            |                     |        |
| S4  | `Space`                                                              |                     |        |
| S5  | `Tab` to "Remove Under $50"; `Return`                                |                     |        |
| S6  | `Return` on "Remove In stock"; then `Tab`                            |                     |        |
| S7  | `VO+Right Arrow` through "Example: fixed"; `Tab` from its heading    |                     |        |
| S8  | `VO+Right Arrow` through "Example: tones"                            |                     |        |
| S9  | `VO+Right Arrow` through "Example: icon"; `Tab`                      |                     |        |
| S10 | `VO+Right Arrow` through "Example: disabled"; `Tab` through          |                     |        |
| S11 | `Tab` to "Remove Red shoes"; `Return`; Cancel; `Return`; OK          |                     |        |
| S12 | `Return` on "Remove Garden chairs"; OK; `Tab` at once                |                     |        |
| S13 | `Tab` to "Remove keyword Beta"; `Return`                             |                     |        |
| S14 | `VO+Right Arrow` through "Example: rtl"; `Tab`                       |                     |        |
| S15 | `VO+Right Arrow` through "Example: theming-tokens"                   |                     |        |
| S16 | `VO+Right Arrow` through "Extra: a tag on its own"; `Tab`; `Return`  |                     |        |
| S17 | `VO+Right Arrow` through "Baseline"; `Tab`; `Return`                 |                     |        |
| S18 | Reload; click "Start here"; `Tab` repeatedly to "End here"           |                     |        |
| S19 | `VO+U`: rotate to "Form Controls" (buttons), then "Lists" if offered |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari. Swipe
right / left moves between items; double-tap activates; the rotor (two-finger twist) offers
Headings and Form Controls. There is no Tab: S18 is "n/a"; "Tab away" in S12 is a swipe away.

| #   | Steps                                                          | Actual announcement | Result |
| --- | -------------------------------------------------------------- | ------------------- | ------ |
| S1  | Rotor to Headings, "Example: default"; swipe right through     |                     |        |
| S2  | Swipe to "Remove Colour: red"                                  |                     |        |
| S3  | Double-tap                                                     |                     |        |
| S4  | Double-tap the focused "Remove Size: M"                        |                     |        |
| S5  | Swipe to "Remove Under $50"; double-tap                        |                     |        |
| S6  | Double-tap "Remove In stock"; swipe right                      |                     |        |
| S7  | Swipe through "Example: fixed"                                 |                     |        |
| S8  | Swipe through "Example: tones"                                 |                     |        |
| S9  | Swipe through "Example: icon"                                  |                     |        |
| S10 | Swipe through "Example: disabled"; double-tap the disabled one |                     |        |
| S11 | Double-tap "Remove Red shoes"; Cancel; again; OK               |                     |        |
| S12 | Double-tap "Remove Garden chairs"; OK; swipe away at once      |                     |        |
| S13 | Swipe to "Remove keyword Beta"; double-tap                     |                     |        |
| S14 | Swipe through "Example: rtl"                                   |                     |        |
| S15 | Swipe through "Example: theming-tokens"                        |                     |        |
| S16 | Swipe through "Extra: a tag on its own"; double-tap "Remove"   |                     |        |
| S17 | Swipe through "Baseline"; double-tap "Remove Colour: red"      |                     |        |
| S18 | n/a on touch (record "n/a")                                    |                     |        |
| S19 | Rotor to "Form Controls"; swipe down through them              |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. Record
each browser's version under the table. -->

| Check              | How to check                                                                                                                                                                                                                   | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Every example: pill-shaped tags 24px tall, text centred, × circle at the end; tones tinted; "disabled" dimmed; the same in every browser, light and dark (Theme menu)                                                          |        |      |         |                |              |
| Tab order          | S18: only remove buttons stop, disabled skipped. Safari: none with default settings, all with "Press Tab to highlight each item" on (as a native button)                                                                       |        |      |         |                |              |
| Remove and focus   | "default": removing the first, middle, and last tag, then the only one, puts focus where S3–S6 say, with the ring showing after a key press; nothing on the page jumps                                                         |        |      |         |                |              |
| Click to remove    | Click a × with the mouse: the tag goes; focus goes to the next ×, without a ring (it shows only after a key)                                                                                                                   |        |      |         |                |              |
| Delayed removal    | "confirm" (S11, S12): focus waits on the button; after OK it moves only if you haven't moved it                                                                                                                                |        |      |         |                |              |
| Hover              | Pointing at a × fills its circle with the text color and turns the × the tag's color; not on "disabled"; no hover stays behind after a tap on iOS                                                                              |        |      |         |                |              |
| Focus ring         | Tab to a ×: a ring with a gap around the circle, visible on every tone, light and dark; after S6, a ring around the whole (empty) group                                                                                        |        |      |         |                |              |
| Touch target       | iOS: each × is easy to hit without hitting its neighbour (24×24, 8px apart). Others: "n/a"                                                                                                                                     |        |      |         |                |              |
| Right-to-left      | "rtl": the × at the left end, not mirrored; tags flow from the right                                                                                                                                                           |        |      |         |                |              |
| Reduced motion     | With "Reduce motion" on (OS setting), the hover fill changes at once                                                                                                                                                           |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Tag edges, text, and × in system colors; hover in the Highlight color with the × readable; disabled tags in the gray-text color; focus rings shown. Others: "n/a" |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: tags wrap onto more rows, long text wraps inside its tag ("narrow"), nothing overflows sideways                                                                  |        |      |         |                |              |

Versions tested: Chrome \_\_\_, Edge \_\_\_, Firefox \_\_\_, Safari (macOS) \_\_\_, Safari (iOS)
\_\_\_

Defects and workarounds: <list, or "none">
