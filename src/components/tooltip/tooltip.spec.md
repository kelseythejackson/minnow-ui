# `minnow-tooltip` specification

**Status:** Stage 2 approved 2026-11-12. Stages 3–6 built 2026-11-12: automated tests pass in
Chromium, Firefox, and WebKit; the Firefox and WebKit accessibility trees and all manual checks
are Stage 9 and not yet done. Stage 7 tests written 2026-11-12. Stage 8 docs 2026-11-12. Stage 9 manual script written 2026-11-12; results not yet recorded
**Approval:** Kelsey Jackson, 2026-11-12: decisions A–K approved as proposed, one at a time,
including the two open-contract conflicts (F: hover and focus are user actions; G: Escape
cannot be cancelled). See "Reviewer decisions".

## APG pattern link

- Pattern: [Tooltip Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) (fetched
  2026-11-12).
- **Status of the pattern:** the page says "This design pattern is work in progress; it does
  not yet have task force consensus", and it has **no example** ("Work to develop a tooltip
  example is tracked by issue 127"). Both linked issues were open when fetched: w3c/aria-practices
  [#128 "Draft tooltip design pattern"](https://github.com/w3c/aria-practices/issues/128) (open
  since 2016, last updated 2025-06-16, 71 comments) and
  [#127 "Develop example of tooltip design pattern"](https://github.com/w3c/aria-practices/issues/127)
  (open since 2016, last updated 2026-02-18, 55 comments). The latest #128 discussion is about
  screen readers not reading tooltip descriptions on non-interactive triggers (an icon with
  `role="note"`), with the advice to use an interactive role.
- **What that means for this spec:** the pattern is followed where it is stated (role,
  `aria-describedby`, Escape, focus stays on the trigger, hover and blur rules), but it is not a
  settled contract, and there is no reference implementation to copy. Where it is silent, this
  spec follows the normative sources: WCAG 2.2 SC 1.4.13 and the ARIA `tooltip` role. Every
  behaviour rule below names its source. If the APG pattern changes, this spec is reviewed.
- Pattern content (verbatim facts): a tooltip "displays information related to an element when
  the element receives keyboard focus or the mouse hovers over it. It typically appears after a
  small delay and disappears when Escape is pressed or on mouse out. Tooltip widgets do not
  receive focus. A hover that contains focusable elements can be made using a non-modal
  dialog." Keyboard: Escape dismisses. Focus stays on the trigger; a focus-opened tooltip is
  dismissed on blur; a hover-opened tooltip "remains open as long as the cursor is over the
  trigger or the tooltip". The container has role `tooltip`; the trigger references it with
  `aria-describedby`.
- Other sources (fetched 2026-11-12):
  - [WCAG 2.2 SC 1.4.13 Content on Hover or Focus](https://www.w3.org/TR/WCAG22/#content-on-hover-or-focus)
    (AA): additional content shown on hover or focus must be **Dismissible** (a mechanism to
    dismiss it without moving pointer hover or keyboard focus, unless it communicates an input
    error or does not obscure other content), **Hoverable** (if hover can trigger it, the pointer
    can move over it without it disappearing), and **Persistent** (visible until the trigger is
    removed, the user dismisses it, or it is no longer valid). Exception: content whose
    presentation is controlled by the user agent, such as the `title` attribute's tooltip.
    [Understanding 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html):
    Escape is the worked example of dismissal; content triggered by hover "should also be able to
    be triggered by keyboard focus" (SC 2.1.1).
  - [ARIA `tooltip` role](https://w3c.github.io/aria/#tooltip) (editor's draft, the link the APG
    uses): "A contextual popup that displays a description for an element"; superclass `section`;
    **Name From: prohibited** (`aria-label`, `aria-labelledby` prohibited); "Authors SHOULD ensure
    that elements with the role tooltip are referenced through the use of aria-describedby before
    or at the time the tooltip is displayed." A note says "Typical tooltip delays last from one
    to five seconds" (non-normative).
- Product requirements: none provided. Beyond the pattern, this component establishes two
  shared foundations (docs/backlog.md): the **description controller** that Button and Checkbox
  deferred to, and the **anchored popup** that Select, Menu Button, and Combobox will use.

### Native options

- **`title` attribute** (HTML Standard 3.2.6.1, fetched): "advisory information ... such as
  would be appropriate for a tooltip". The spec itself says relying on it "is currently
  discouraged as many user agents do not expose the attribute in an accessible manner ... (e.g.,
  requiring a pointing device ... which excludes keyboard-only users and touch-only users)". Its
  tooltip is styled by the browser and exempt from 1.4.13. Supported everywhere. Not enough:
  no keyboard trigger, no touch, no styling, no rich text.
- **Popover API** (HTML Standard 6.12, fetched): `popover="manual"` and `"auto"`, `showPopover()`,
  `hidePopover()`, `togglePopover()`, top-layer rendering. Supported everywhere (Chrome 114,
  Firefox 125, Safari 17; MDN browser-compat-data 8.1.9).
  - `showPopover({ source })` sets the popover's **implicit anchor element** to `source` (HTML
    "show popover" steps: "Set element's implicit anchor element to source"): Chrome 137,
    Firefox 144, Safari 26. Usable with `position-anchor: auto` (Chrome 127, Firefox 147,
    Safari 26). This anchors by element reference, so it works when the trigger is in another
    tree (a Minnow component's shadow root), where `anchor-name` matching is tree-scoped.
  - **`popover="hint"`** (a lower-priority popover meant for tooltips): Chrome 151 and Firefox
    153 (older partial implementations before that), **Safari 27.3, which is in beta**. Not in
    Safari's last two versions (27.1–27.2), so not usable everywhere yet (decision C).
- **Interest invokers** (`interestfor`, `interest-delay`, `:interest-source`): **Chrome 142
  only**; Firefox and Safari: no. Not usable (they would provide hover and focus triggering and
  delays natively). Revisit when they ship in every target.
- **What Minnow adds:** keyboard and pointer triggering in every engine, 1.4.13 behaviour,
  the description relationship across shadow roots (the reason it exists, per CLAUDE.md
  section 5), anchoring and flipping, one-at-a-time, and Minnow's tokens.
- Where browsers diverge (all **verify**, stage named):
  - Screen reader support for a description set through `ariaDescribedByElements` pointing
    out of a shadow root: Stage 9 (CLAUDE.md 3.7 matrix).
  - Whether the description computed from a host with role `tooltip` includes its slotted text
    (flat tree) in every engine: Stage 4 (Chromium via CDP), Stage 9.
  - Escape while a tooltip is open inside a modal `<dialog>`: whether the dialog also closes:
    Stage 5.

## Deviations

| Deviation                                                                                                            | Reason                                                                                                                                                                                                                              | Source / evidence                                              |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Opens on keyboard focus only (the trigger matches `:focus-visible`), not on focus from a mouse click or a touch tap. | The pattern says the tooltip shows when the element "receives keyboard focus". A click on a button that is already hovered would otherwise reopen a tooltip the user just dismissed, and on touch there is no hover to move off it. | APG About section.                                             |
| No visible tooltip on touch (decision E). The description is still exposed to screen readers.                        | Touch has no hover and no way to "move off"; a tap activates the trigger. The docs say tooltips must not hold information needed to use the control.                                                                                | 1.4.13 covers hover and focus; the pattern is silent on touch. |
| Only one tooltip is visible at a time.                                                                               | Not in the pattern. Two tooltips would overlap and only one trigger has hover or focus.                                                                                                                                             | Not in the pattern; a Minnow rule.                             |
| The trigger must be an interactive element (a native control, link, or Minnow control).                              | The pattern is silent. Descriptions on non-interactive elements are not read reliably (#128 discussion), and they cannot receive keyboard focus, which 1.4.13 and 2.1.1 need.                                                       | APG issue #128; Understanding 1.4.13.                          |
| `minnow-before-close` cannot cancel an Escape dismissal (decision G).                                                | 1.4.13 requires a dismiss mechanism that always works. This is an exception to open contract rule 4.                                                                                                                                | WCAG 2.2 SC 1.4.13 Dismissible.                                |

## Roles, states, and properties

| Item             | Value(s)                                       | Set on                                                          | Driven by (property / condition)                                                                                                                                                                                                                                                 | Requirement                                                            |
| ---------------- | ---------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Role             | `tooltip`                                      | Host, `internals.role` (set once)                               | Always (decision A)                                                                                                                                                                                                                                                              | APG: container has role `tooltip`                                      |
| Name             | none                                           | n/a                                                             | Never set: ARIA prohibits naming a tooltip                                                                                                                                                                                                                                       | ARIA: Name From prohibited                                             |
| Text             | The tooltip's text content                     | Default slot (light DOM), inside the shadow popover             | Author content: text and inline phrasing only                                                                                                                                                                                                                                    | ARIA: displays a description                                           |
| Description link | The trigger's focusable element → tooltip host | The trigger's description target (see "Description controller") | Set while the tooltip is connected and has a trigger, **whether or not it is visible**, through `ariaDescribedByElements` (or the trigger component's hook). While closed the **host itself** is `display: none`, so the description still resolves (see the Stage 4 note below) | APG; ARIA: referenced "before or at the time the tooltip is displayed" |
| Visibility       | Popover shown / hidden                         | Shadow `<div part="base" popover="manual">`                     | `open` property                                                                                                                                                                                                                                                                  | APG                                                                    |
| Host semantics   | Role from `ElementInternals` only              | Host                                                            | Never as `role` / `aria-*` attributes (CLAUDE.md 3.3)                                                                                                                                                                                                                            | n/a                                                                    |

**Stage 4 measurement (2026-11-12, Chromium tree via CDP), decided with Kelsey Jackson:** with
the host visible and only its inner popover hidden, every trigger's description was empty while
closed (descendants hidden inside a referenced element are skipped). A directly referenced
element that is itself hidden does contribute its text, and Chromium does not fall back to
`ariaDescription` when a reflected reference resolves to nothing. So the host is `display: none`
while closed and shown while open; the reflected link stays set throughout, and the description
is available whether or not the tooltip is visible. Firefox and WebKit: Stage 9. The open state
also merges with an author's `aria-describedby` (their elements are kept; the string attribute
becomes empty), which settles the related Stage 4 verify item.

The tooltip never receives focus and contains nothing focusable (pattern). No `aria-expanded`,
`aria-haspopup`, or `aria-controls` on the trigger: a tooltip is a description, not a popup
the trigger controls.

## Keyboard

| Key                  | Action                                                                               | Provided natively? | Test                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------ | ------------------ | -------------------------------------------------------------------------------------------------- |
| Tab (to the trigger) | Keyboard focus on the trigger opens the tooltip (after the focus delay, decision D)  | No                 | Real Tab to a native button and to a `minnow-button`: tooltip shows; focus stays on the trigger    |
| Tab (away)           | Blur closes a focus-opened tooltip unless the pointer is over the trigger or tooltip | No                 | Tab away: closes; with the pointer over the tooltip: stays                                         |
| Escape               | Dismisses the open tooltip without moving focus or the pointer                       | No                 | Real Escape with focus on the trigger, and with only the pointer hovering: closes; focus unchanged |

Escape is the only key in the pattern. After an Escape dismissal, the tooltip does not reopen
until the trigger loses and regains focus or hover (otherwise it would reappear at once).

## Focus rules

- Focusable element: none. The tooltip is never focused and has no focusable content
  (pattern: "Tooltip widgets do not receive focus").
- Focus stays on the trigger while the tooltip is shown (pattern).
- Open contract rule 5 (focus on close) never applies: focus is never inside the tooltip.
- No focus indicator of its own; the trigger's focus ring stays visible (the tooltip is
  offset from the trigger by the offset token so it does not cover the ring).

## Behaviour rules

Each rule maps to WCAG 2.2 SC 1.4.13 (D = Dismissible, H = Hoverable, P = Persistent) or
says why it is outside it.

| #   | Rule                                                                                                                                                                                                                          | 1.4.13                                               | Source                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------- |
| B1  | **Opens on hover**: the pointer (`pointerType` mouse or pen) enters the trigger and stays for the hover delay (decision D).                                                                                                   | Trigger (scope)                                      | APG; ARIA note on delays                        |
| B2  | **Opens on keyboard focus**: the trigger's focusable element gains focus and matches `:focus-visible`; after the focus delay (decision D).                                                                                    | Trigger; 2.1.1 parity                                | APG; Understanding 1.4.13                       |
| B3  | **Hoverable**: the pointer can move from the trigger onto the tooltip and stay there without it closing. Leaving the trigger starts the close delay; entering the tooltip within it cancels the close.                        | H                                                    | 1.4.13; APG ("over the trigger or the tooltip") |
| B4  | **Closes when both triggers are gone**: closes after the close delay once the pointer has left both trigger and tooltip **and** the trigger does not have keyboard focus; closes on blur once the pointer is not over either. | P                                                    | APG; 1.4.13 Persistent                          |
| B5  | **Escape dismisses** the open tooltip from anywhere (a document-level `keydown` listener while open), without moving focus or the pointer, and cannot be cancelled (decision G).                                              | D                                                    | APG; 1.4.13 Dismissible                         |
| B6  | **Stays until dismissed**: no timeout; it does not close on its own.                                                                                                                                                          | P                                                    | 1.4.13 Persistent                               |
| B7  | **Scroll**: does not close on scroll. While the trigger is scrolled out of view the tooltip is not shown (`position-visibility: anchors-visible`), and it reappears when the trigger does, if still hovered or focused.       | P ("no longer valid" while the trigger is invisible) | 1.4.13                                          |
| B8  | **Touch** (decision E): `pointerType` touch never opens it; a tap's focus does not match `:focus-visible`, so focus does not open it either.                                                                                  | Outside (no hover)                                   | Deviations                                      |
| B9  | **One at a time**: opening a tooltip closes any other open Minnow tooltip at once (no close delay).                                                                                                                           | Supports D                                           | Deviations                                      |
| B10 | **Trigger removed or disabled**: closes; the description link is removed when the tooltip or trigger disconnects.                                                                                                             | P ("trigger removed")                                | 1.4.13                                          |
| B11 | **No interactive content**: the tooltip holds text and inline phrasing only. For links, buttons, or form controls, use a Disclosure, or a non-modal Dialog when Minnow has one.                                               | Outside                                              | APG ("can be made using a non-modal dialog")    |

## Flagged risks

| Source (section 5 row or "new")                                                      | Difficulty                                                                                                                                                                                                                                                                                                                                                                                                                | Mitigation                                                                                                                                                                                                                                                                                                                  | Status                     |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| All                                                                                  | IDREFs cannot cross shadow boundaries; the trigger's focusable element is often inside a Minnow component's shadow root                                                                                                                                                                                                                                                                                                   | The description controller sets element reflection from the trigger's inner element **outward** to the light-DOM tooltip host (shadow → ancestor tree is in scope; MDN, "Reflected element reference scope", fetched 2026-11-12). The tooltip host must be in the same tree as the trigger's host, or an ancestor tree      | Designed                   |
| Tooltip                                                                              | `aria-describedby` from trigger to tooltip; top-layer positioning                                                                                                                                                                                                                                                                                                                                                         | Section 5 row as written: the tooltip owns the relationship through the shared controller; Popover API (`manual`, decision C); Escape dismiss and hoverable content (1.4.13)                                                                                                                                                | Designed                   |
| All (testing)                                                                        | The accessibility tree cannot be checked automatically; axe and Playwright's snapshot do not see `ElementInternals` roles (the tooltip's role)                                                                                                                                                                                                                                                                            | Chromium tree via CDP (description on the trigger, role on the host); Stage 9 for Firefox and WebKit; a test asserts axe's blind spot                                                                                                                                                                                       | Known                      |
| Open-state components                                                                | Rendering before events; focus on close                                                                                                                                                                                                                                                                                                                                                                                   | Reuse `src/internal/open-contract.ts` (`requestOpen()` renders before dispatching). Focus on close does not apply                                                                                                                                                                                                           | Shared code exists         |
| New                                                                                  | Setting `ariaDescribedByElements` replaces the trigger's existing descriptions (and clears an author's `aria-describedby` string attribute)                                                                                                                                                                                                                                                                               | The controller reads the current elements first, appends the tooltip, and on disconnect removes only its own entry (docs/shadow-dom-a11y.md section 5). Whether an author's string IDs survive as resolved elements: **verify** in Stage 4                                                                                  | Designed; verify           |
| New                                                                                  | Screen reader support for a reflected description pointing out of a shadow root is unproven                                                                                                                                                                                                                                                                                                                               | Stage 9 matrix records it per pairing; fallback is `ariaDescription` (decision K)                                                                                                                                                                                                                                           | Stage 9                    |
| New                                                                                  | Anchoring across trees: `anchor-name` is tree-scoped, and the trigger is often in another shadow root                                                                                                                                                                                                                                                                                                                     | Anchor by element reference: `showPopover({ source })` sets the implicit anchor, and `position-anchor: auto` uses it (see "Anchored popup foundation")                                                                                                                                                                      | Designed                   |
| New                                                                                  | Firefox places an anchored popover mirrored to the far side of the viewport (often off-screen) when the popover is RTL and the document is LTR, i.e. an RTL section in an LTR page. Every placement is affected. A whole-page RTL (`<html dir="rtl">`) is correct, as are Chromium and WebKit in both cases (measured 2026-11-12, Stage 6). Explicit `justify-self` and physical `position-area` keywords do not avoid it | Known defect, decided with Kelsey Jackson 2026-11-12: no JavaScript positioning (select.spec.md decision J). A test asserts correct placement in Chromium and WebKit and the defect in Firefox, so a Firefox fix is noticed. Docs note the limit. CLAUDE.md section 5 row at Stage 10 (diff first). Firefox bug to be filed | Known defect               |
| New                                                                                  | B7: Firefox 159 and Safari 27.2 report support for `position-visibility: anchors-visible` but keep showing a popover whose anchor is clipped by its scroll container (measured 2026-11-12, Stage 7; Chromium hides it). The tooltip floats at the container edge, pointing at nothing. It still follows the trigger on scroll and never closes on scroll                                                                  | Known defect, decided with Kelsey Jackson 2026-11-12: no JavaScript added. Tests in `tooltip.test.ts` and `anchored-popup.test.ts` assert B7 in Chromium and the defect in Firefox and WebKit, so a fix is noticed. Docs note the limit. CLAUDE.md section 5 row at Stage 10 (diff first). Browser bugs to be filed         | Known defect               |
| New                                                                                  | Escape inside a modal `<dialog>` might close the dialog too                                                                                                                                                                                                                                                                                                                                                               | The Escape handler runs only while a tooltip is open and stops the event after dismissing it. Stage 5 test inside a `<dialog>`                                                                                                                                                                                              | Verify (Stage 5)           |
| New                                                                                  | Open contract rule 4 (cancelable `minnow-before-close`) would let an author block the Escape dismissal 1.4.13 requires                                                                                                                                                                                                                                                                                                    | Decision G                                                                                                                                                                                                                                                                                                                  | Decided (G)                |
| New                                                                                  | Open contract rules 2–3: are hover and focus "user actions" (a delayed open is a timer firing after the user's hover)?                                                                                                                                                                                                                                                                                                    | Decision F                                                                                                                                                                                                                                                                                                                  | Decided (F)                |
| Button, Checkbox                                                                     | Both specs deferred descriptions to this controller                                                                                                                                                                                                                                                                                                                                                                       | Each exposes a package-internal description hook (see "What triggers must expose"); decision I decides whether that is in this build                                                                                                                                                                                        | Decided (I): in this build |
| Button, button-based widgets                                                         | Safari's default Tab order skips buttons, so a keyboard user may never focus a button trigger in Safari                                                                                                                                                                                                                                                                                                                   | Same as native; the tooltip opens whenever the trigger does get keyboard focus (Option+Tab, or the Safari setting)                                                                                                                                                                                                          | Known                      |
| Checkbox, Switch, Select, Disclosure, Dialog, Accordion, Tabs, Menu Button, Combobox | n/a                                                                                                                                                                                                                                                                                                                                                                                                                       | Not this pattern; Select, Menu Button, and Combobox adopt the anchored popup foundation                                                                                                                                                                                                                                     | n/a                        |

## Semantics placement decision

- Branch: **B, role on the host via `ElementInternals`** (decision A, approved). HTML has no
  native tooltip element (`title` is an attribute rendered by the browser), so Branch A is not
  available.
- Why the host, and not an element in the shadow root: the trigger must reference the element
  with role `tooltip`. A reference may point to the same tree or an ancestor tree only. The
  trigger's focusable element is in the document or in another component's shadow root; the
  tooltip's own shadow root is a sibling of both, so an element inside it would be out of scope.
  The tooltip host is in the light DOM, in the same tree as the trigger's host, so it is in scope
  from the trigger's inner element too.
- The host carries the role and its description text (default slot). The visible box is a
  shadow `<div part="base" popover="manual">` wrapping the slot, so the `popover` attribute is
  never written on the host.
- Name: none (prohibited for `tooltip`). An author's `aria-label` on the host is not supported.
- Cross-tree relationships: trigger focusable element → tooltip host (description), set by
  element reflection pointing outward or within one tree; popover → trigger (implicit anchor,
  by element reference).

## Attachment (decision B)

- **Decision B (approved): a reference to a sibling.** The tooltip names its trigger:
  `<minnow-button id="save" label="Save">…</minnow-button>`
  `<minnow-tooltip for="save">Saves the draft without publishing</minnow-tooltip>`.
  `for` is an ID in the same tree (like `<label for>`; property `htmlFor`); the `trigger`
  property sets an element directly and wins over `for`. The tooltip host sits in the same tree
  as the trigger's host, which is what the description link needs. Re-resolved when `for`
  changes and when the tooltip connects.
- Alternative: wrapping, `<minnow-tooltip><button slot="trigger">…</button>Text</minnow-tooltip>`.
  The trigger is then a light-DOM child of the tooltip host, and the host with role `tooltip`
  would contain the trigger, so its text (the button's name) would join the description; the
  role would have to move to a separate light-DOM text element the author writes.

## Description controller (shared, `src/internal/describedby-controller.ts`)

Owned by Tooltip; reused by any later component that describes another element (Select,
Combobox, form-error messages).

- **Which element carries what:** the tooltip host carries role `tooltip` and its text (slotted,
  light DOM). The trigger's **description target** carries the reference.
- **Which tree:** the tooltip host is in the trigger host's tree (same tree, or an ancestor
  tree of the trigger's own shadow root).
- **How the reference is made:** element reflection, `target.ariaDescribedByElements =
[...existing, tooltipHost]` (Chrome 135, Firefox 136, Safari 16.4; MDN browser-compat-data
  8.1.9). Allowed direction: from an element to an element in the same tree or **any ancestor
  tree**, never into a child or sibling shadow root (MDN). The trigger's inner element is in a
  shadow root whose ancestor tree holds the tooltip host, so the reference is in scope.
- **Lifecycle:** set on connect and when the trigger changes; removed on disconnect and when
  the trigger changes; only the tooltip's own entry is removed. Set whether or not the tooltip
  is visible, so screen readers can read the description on focus (ARIA: referenced "before or
  at the time the tooltip is displayed").
- **Fallback (decision K):** if `ariaDescribedByElements` is not supported (not the case in any
  target today), or as a belt for screen readers that ignore reflected descriptions: set
  `ariaDescription` (a string; `Element.ariaDescription` is in Chrome 83, Firefox 119, Safari
  17.4) on the description target to the tooltip's text. Not on `ElementInternals`, which Safari
  does not support.

### What triggers must expose

The controller finds the description target through a package-internal hook, a symbol-keyed
method so it is not public API:

| Trigger                     | Description target                 | Change needed                                                                                      |
| --------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------- |
| A native element            | The element itself                 | None                                                                                               |
| `minnow-button`             | The inner `<button part="base">`   | Implement the hook, returning the inner button (decision I)                                        |
| `minnow-checkbox`           | The inner `<input part="control">` | Implement the hook, returning the inner input (decision I)                                         |
| `minnow-disclosure`         | The inner `<button part="button">` | Implement the hook (follow-up; not asked here)                                                     |
| `minnow-switch` (host role) | The host's `ElementInternals`      | Hook sets `internals.ariaDescribedByElements`; never the host attribute (CLAUDE.md 3.3). Follow-up |

Button's and Checkbox's Deviations ("Description has no public API in this version") are
resolved by this: authors write a `minnow-tooltip`, or their own element plus the controller,
rather than a property on Button or Checkbox.

## Anchored popup foundation (shared, `src/internal/anchored-popup.ts` and `tokens.css`)

Designed so **Select's listbox adopts it unchanged** (select.spec.md decision J: Popover API
plus CSS anchor positioning, no JavaScript positioning, and the two semantic tokens), and so
Menu Button and Combobox can too.

- **Popover mode:** `popover="manual"` on a shadow element (decision C). Minnow handles
  dismissal (Escape, pointer, blur), so the browser's light dismiss is not wanted.
- **Show / hide:** `showAnchored(popover, source)` calls `popover.showPopover({ source })`, which
  sets the implicit anchor element to `source` (the trigger element, in any tree);
  `hideAnchored(popover)` calls `hidePopover()`. Select passes its combobox trigger, which is in
  the same shadow root as its listbox.
- **CSS features used** (a shared `css` fragment applied to the popover element), with support
  from MDN browser-compat-data 8.1.9 (2026-11-12):
  | Feature                                                                                                                                                                   | Chrome | Firefox | Safari | In last two of every target? |
  | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------- | ------ | ---------------------------- |
  | `showPopover({ source })`                                                                                                                                                 | 137    | 144     | 26     | Yes                          |
  | `position-anchor: auto` (implicit anchor)                                                                                                                                 | 127    | 147     | 26     | Yes                          |
  | `position-area` (logical keywords)                                                                                                                                        | 129    | 147     | 26     | Yes                          |
  | `position-area` `self-*` keywords: BCD figures not yet fetched; works in this repo's Playwright Chromium, Firefox, and WebKit (Stage 6 tests). Re-check in BCD at Stage 9 |
  | `position-try-fallbacks: flip-block, flip-inline`                                                                                                                         | 128    | 147     | 26     | Yes                          |
  | `position-visibility: anchors-visible`                                                                                                                                    | 125    | 147     | 26.2   | Yes                          |
  | `anchor-size()`                                                                                                                                                           | 125    | 147     | 26     | Yes                          |
  | `position-anchor` is set explicitly to `auto` (Select's flagged risk: do not rely on the                                                                                  |
  | initial value, which differs in older versions). `anchor-name` is not used, which avoids                                                                                  |
  | tree-scoped name matching across shadow roots.                                                                                                                            |
- **Placement:** a `position-area` from a `placement` value, using the `self-*` keywords
  (`self-block-start`, ...). They resolve against the popover's own writing mode, inherited from
  its host. Plain logical keywords resolve against the top layer's containing block, which
  always has the document's direction, so an `inline-end` tooltip in an RTL section sat on the
  wrong side (found and fixed in Stage 6). Defaults: `block-start` for
  Tooltip, `block-end` for Select. **Flipping:** `position-try-fallbacks: flip-block,
flip-inline`. **Offset:** a margin on the anchor side, set by each component from its own token
  (Tooltip: `--minnow-tooltip-offset`, falling back to `--minnow-space-1`); flipping swaps the
  margins with the position. **Size:** not in the foundation. Built only for what Tooltip uses
  (decided with Kelsey Jackson 2026-11-12): Select adds `max-block-size:
var(--minnow-popup-max-block-size)` with `overflow: auto`, and `min-inline-size:
anchor-size(inline)`, when it adopts the foundation.
- **Elevation:** `box-shadow: var(--minnow-shadow-raised)`; in forced colors the shadow is
  dropped and a `CanvasText` border carries the edge.
- **Tokens** added to `tokens.css` by this build (approved in select.spec.md decision J):
  `--minnow-shadow-raised` (global `--minnow-scale-shadow-8`) and
  `--minnow-popup-max-block-size` (global `--minnow-scale-size-320`, 20rem). Plus one new semantic token for Tooltip,
  `--minnow-popup-max-inline-size` (decision H, also `--minnow-scale-size-320`). Values are
  placeholders like the others.
- **Not in the foundation:** dismissal rules, delays, and events (each component's own), and
  the description link (the description controller).

## Open contract (CLAUDE.md section 6, disclosure.spec.md)

| Rule                                           | How Tooltip follows it                                                                                                                                                                                                 | Fit                                                           |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1. `open` property and attribute, reflects     | `open` shows or hides the popover. Setting it shows the tooltip anchored to the current trigger                                                                                                                        | Fits                                                          |
| 2. `minnow-open` / `minnow-close` after render | Fired after the popover is shown and positioned / hidden                                                                                                                                                               | Fits                                                          |
| 3. User actions only                           | Hover (after the delay), keyboard focus, pointer leave, blur, and Escape are user actions; `open` in code and the methods fire nothing. **Flag (decision F):** a delayed open is a timer firing after the user's hover | Fits (decision F, approved: hover and focus are user actions) |
| 4. Cancelable before-events                    | `minnow-before-open` cancelable. `minnow-before-close` cancelable for pointer leave and blur, but **not for Escape**, which 1.4.13 requires to always work. **Flag (decision G):** an exception to rule 4              | Exception (decision G, approved): Escape is not cancelable    |
| 5. Focus on close                              | Never applies: focus is never inside a tooltip                                                                                                                                                                         | Fits                                                          |
| 6. `show()`, `hide()`, `toggle(force?)`        | As specified; `show()` anchors to the current trigger, and does nothing without one                                                                                                                                    | Fits                                                          |

Events fire on hover often; the docs advise listening sparingly. One-at-a-time (B9) closes the
previous tooltip with a `minnow-close` only when that close was itself caused by the user's
hover or focus moving (it was).

## API

### Properties and attributes

| Property     | Attribute     | Type                                    | Default | Reflects      | Native equivalent | Description                                                                                      |
| ------------ | ------------- | --------------------------------------- | ------- | ------------- | ----------------- | ------------------------------------------------------------------------------------------------ |
| `htmlFor`    | `for`         | `string`                                | `''`    | Yes           | `label.htmlFor`   | ID of the trigger, in the same tree                                                              |
| `trigger`    | none          | `Element \| null`                       | `null`  | n/a           | none              | The trigger element; wins over `for`. Read it to get the resolved trigger                        |
| `open`       | `open`        | `boolean`                               | `false` | Yes           | `details.open`    | Whether the tooltip is shown. Open contract rule 1                                               |
| `placement`  | `placement`   | `'top' \| 'bottom' \| 'start' \| 'end'` | `'top'` | Yes (styling) | none              | Preferred side; `start` / `end` follow the direction; flips when there is no room (amendment P1) |
| `hoverDelay` | `hover-delay` | `number` (ms)                           | `500`   | No            | none              | Delay before a hover opens it (decision D)                                                       |
| `focusDelay` | `focus-delay` | `number` (ms)                           | `0`     | No            | none              | Delay before keyboard focus opens it (decision D)                                                |
| `closeDelay` | `close-delay` | `number` (ms)                           | `150`   | No            | none              | Grace period after the pointer leaves, so it can move onto the tooltip (B3; decision D)          |

Methods: `show()`, `hide()`, `toggle(force?)` (open contract rule 6).

Not included: `aria-label` / name (prohibited), interactive content, arrow / caret (can be added
later as a part), custom positioning callbacks.

### Events

| Event                          | Detail     | Cancelable                          | Fired when                                                               |
| ------------------------------ | ---------- | ----------------------------------- | ------------------------------------------------------------------------ |
| `minnow-before-open`           | `{ open }` | Yes                                 | Before a hover or keyboard focus opens it (decision F)                   |
| `minnow-before-close`          | `{ open }` | Yes, except for Escape (decision G) | Before pointer leave, blur, Escape, or another tooltip opening closes it |
| `minnow-open` / `minnow-close` | `{ open }` | No                                  | After it is shown and positioned / hidden by a user action               |

### Slots

| Slot      | Purpose      | Notes                                                                                                  |
| --------- | ------------ | ------------------------------------------------------------------------------------------------------ |
| (default) | Tooltip text | Text and inline phrasing only. No links, buttons, or form controls (B11); the docs point to Disclosure |

### Parts

| Part   | Element                  | Description                               |
| ------ | ------------------------ | ----------------------------------------- |
| `base` | `<div popover="manual">` | The visible tooltip box, in the top layer |

### Tokens

| Component token                    | Semantic fallback                                               | Used for                        |
| ---------------------------------- | --------------------------------------------------------------- | ------------------------------- |
| `--minnow-tooltip-bg`              | `--minnow-color-surface-inverse`                                | Background                      |
| `--minnow-tooltip-fg`              | `--minnow-color-text-inverse`                                   | Text                            |
| `--minnow-tooltip-border-width`    | `--minnow-border-width`                                         | Border                          |
| `--minnow-tooltip-border-color`    | `--minnow-color-surface-inverse`                                | Border (3:1 against the page)   |
| `--minnow-tooltip-radius`          | `--minnow-radius-box`                                           | Corners                         |
| `--minnow-tooltip-padding-block`   | `--minnow-space-1`                                              | Block padding                   |
| `--minnow-tooltip-padding-inline`  | `--minnow-space-2`                                              | Inline padding                  |
| `--minnow-tooltip-offset`          | `--minnow-space-1`                                              | Gap between trigger and tooltip |
| `--minnow-tooltip-max-inline-size` | `--minnow-popup-max-inline-size` (**new semantic, decision H**) | Line length before wrapping     |
| `--minnow-tooltip-shadow`          | `--minnow-shadow-raised` (**approved in select.spec.md J**)     | Elevation                       |

Contrast with the Ink tokens: text-inverse on surface-inverse 18.73:1 (light) and 17.33:1
(dark); the border, in the inverse surface color, 18.73:1 against the light page (`tokens.css`
header). The colors are inverted so the tooltip reads as a separate layer. Forced colors: `Canvas` background, `CanvasText` text and border,
no shadow. RTL: logical placement and padding. Reduced motion: no animation in this version; any
fade added later is removed under `prefers-reduced-motion: reduce`.

### Form behavior

- Form-associated: **no**. A tooltip has no value.

## Reviewer decisions

Recorded 2026-11-12, one decision at a time: Kelsey Jackson approved the proposed default (in
bold) for every decision, A–K. Follow-ups outside this spec, each shown as a diff before
editing:

- CLAUDE.md section 6: the open contract gains Tooltip's exception (decision G: an Escape
  dismissal's `minnow-before-close` is not cancelable, for WCAG 1.4.13), at Stage 10.
- CLAUDE.md section 5: rows for the "New" flagged risks, at Stage 10.
- `tokens.css`: the three tokens from decision H, in Stage 6 of this build.
- Button and Checkbox: the package-internal description hook (decision I), in this build. The
  build session's guardrails must allow those two files, and their existing tests must pass
  unchanged.
- select.spec.md: when Select is built, its decision J wording ("CSS anchor positioning") is
  met by this foundation's implicit anchor (`showPopover({ source })` with
  `position-anchor: auto`, no `anchor-name`). Select adopts the foundation unchanged; only its
  description of the mechanism needs updating then.
- docs/backlog.md: Tooltip's status, and the anchored popup and description controller as
  established, at Stage 10.

- **A. Placement.** _Approved: default._ **Role `tooltip` on the host through `ElementInternals`; the visible box is a
  shadow `<div popover="manual">`.** The host must carry the role so the trigger's reference is
  in scope. Alternative: write the `popover` attribute on the host itself (one element, but
  Minnow then writes a non-ARIA attribute on the host and the host's display is controlled by
  the popover).
- **B. Attachment.** _Approved: default._ **A reference to a sibling (`for` / `trigger`).** Alternative: wrap the
  trigger in a `trigger` slot, which needs the role on a separate author-written element so the
  trigger's text does not join the description.
- **C. Popover mode.** _Approved: default._ **`popover="manual"`, with Minnow handling dismissal and one-at-a-time.**
  `hint` is not in Safari's last two versions (27.3 is beta). Alternative: `hint` where
  supported and `manual` in Safari, which means two code paths until Safari 27.3 ships.
- **D. Delays.** _Approved: default._ **Hover 500 ms, keyboard focus 0 ms, close grace 150 ms, as attributes
  `hover-delay`, `focus-delay`, `close-delay`.** Alternative: fixed internal values with no
  attributes.
- **E. Touch.** _Approved: default._ **No visible tooltip on touch**; the description is still read by screen
  readers, and the docs say tooltips must not hold needed information. Alternative: show on
  long-press (no platform convention for it; how it interacts with each browser's long-press behaviour would need testing).
- **F. Contract rules 2–3 (events on hover).** _Approved: default._ **Hover and keyboard focus count as user
  actions, so the events fire (after the delay for hover).** This is how the contract reads,
  but a delayed open is a timer firing after the user's action, so you should confirm it.
  Alternative: Tooltip fires no open-contract events at all (an exception to section 6).
- **G. Contract rule 4 vs 1.4.13.** _Approved: default._ **`minnow-before-close` is not cancelable when the close is
  an Escape dismissal; it stays cancelable for pointer leave and blur.** An exception to rule 4,
  recorded in CLAUDE.md section 6 at Stage 10 (diff first). Alternative: keep Escape cancelable
  and document that cancelling it fails 1.4.13.
- **H. Tokens.** _Approved: default._ **Add the two tokens approved in select.spec.md decision J
  (`--minnow-shadow-raised`, `--minnow-popup-max-block-size`) and a new
  `--minnow-popup-max-inline-size` to `tokens.css` in this build.** Alternative: only the two
  approved ones, with Tooltip's line length from an existing size token.
- **I. Retrofit scope.** _Approved: default._ **Add the description hook to Button and Checkbox in this build**
  (both specs deferred description to this controller, and Tooltip's tests need a Minnow
  trigger). Switch and Disclosure follow up. Alternative: Tooltip ships for native triggers
  only; Button and Checkbox get the hook in a follow-up PR.
- **J. Placement default.** _Approved: default._ **`block-start` (above the trigger), flipping below when there is
  no room**, which keeps the tooltip off content the user is moving towards. Alternative:
  `block-end`.
- **K. Description fallback.** _Approved: default._ **Also set `ariaDescription` to the tooltip text when reflection
  is unsupported** (no target today; defensive). Alternative: no fallback, documenting the
  supported browsers.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-12 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. Create `tooltip-example.html` in the repository root from the "Plain HTML setup" page in
   `tooltip.docs.md`, and paste **all** examples from that file into `<main>`, in order.
3. After the last example, also paste this snippet. It adds cases the docs don't show: an
   existing description, a checkbox trigger, a modal dialog, a long description, a scrolling
   container, and a right-to-left section in a left-to-right page.

   ```html
   <h2>Extra cases</h2>
   <p>
     <button type="button" id="sr-del" aria-describedby="sr-del-hint">Delete draft</button>
     <span id="sr-del-hint">Cannot be undone.</span>
     <minnow-tooltip for="sr-del">Deletes the draft from all your devices.</minnow-tooltip>
   </p>
   <p>
     <minnow-checkbox id="sr-share">Share usage data</minnow-checkbox>
     <minnow-tooltip for="sr-share">Anonymous. You can stop at any time.</minnow-tooltip>
   </p>
   <p>
     <button type="button" onclick="document.querySelector('#sr-dialog').showModal()">
       Open dialog
     </button>
   </p>
   <dialog id="sr-dialog" aria-labelledby="sr-dialog-title">
     <h2 id="sr-dialog-title">Edit post</h2>
     <button type="button" id="sr-dialog-save">Save</button>
     <minnow-tooltip for="sr-dialog-save">Saves and keeps this dialog open.</minnow-tooltip>
     <button type="button" onclick="this.closest('dialog').close()">Close</button>
   </dialog>
   <p>
     <button type="button" id="sr-long">Export</button>
     <minnow-tooltip for="sr-long">
       Exports every project in this workspace, including archived projects, as a ZIP file of CSV
       files. Large workspaces can take several minutes.
     </minnow-tooltip>
   </p>
   <div style="block-size: 8rem; overflow: auto; border: 1px solid">
     <p style="margin-block: 3rem">
       <button type="button" id="sr-scroll">Inside a scroll box</button>
       <minnow-tooltip for="sr-scroll" placement="end">Scroll the box.</minnow-tooltip>
     </p>
     <div style="block-size: 20rem"></div>
   </div>
   <div dir="rtl" lang="ar">
     <button type="button" id="sr-mixed">إرسال</button>
     <minnow-tooltip for="sr-mixed" placement="end">يرسل الرسالة الآن.</minnow-tooltip>
   </div>
   ```

4. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/tooltip-example.html`.
5. Reload the page before each pairing. Move the mouse pointer to an empty corner of the window
   and leave it there for the screen reader steps, so hover doesn't open tooltips.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Wording, order, and timing
differ between screen readers and versions: many read the description after a short pause, and
VoiceOver may read it as a hint, only after a pause or on request. Record what is actually
spoken and when. A row passes when every item in "Must convey" is announced and nothing extra
or wrong is announced: the description read twice, the tooltip text read as a separate item
while it is closed, the name repeated as the description, or focus moving away from the
trigger.

### Scenarios (same for every pairing)

| #   | Element (example)                                       | Must convey                                                                                                                                                                                          |
| --- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | "Save" (native button), focused with the keyboard       | Name "Save"; role button; description "Saves a draft. Nothing is published." The tooltip appears on screen next to the button.                                                                       |
| T2  | "Publish" (`minnow-button`), focused                    | Name "Publish"; role button; description "Makes the post visible to everyone." Exactly one button.                                                                                                   |
| T3  | "Delete" (icon-only native button), focused             | Name "Delete"; role button; description "Moves the file to the trash for 30 days." The name is not read as the description, and the icon is silent.                                                  |
| T4  | "Archive" (icon-only `minnow-button`), focused          | Name "Archive"; role button; description "Hides it from the inbox. Find it under Archived."                                                                                                          |
| T5  | T1 again: **not announced twice**                       | On focus the description is read once. Nothing more is announced when the tooltip appears (it is not a live region). Moving focus away and back reads it once again, not twice.                      |
| T6  | Reading mode past "Save" and "Publish", tooltips closed | Reading line by line (browse mode / virtual cursor) passes the buttons without reading the tooltip text as separate content. Record whether the description is read with the button in reading mode. |
| T7  | Escape on "Save" (T1 state, tooltip open)               | The tooltip disappears. Focus stays on "Save" (ask the screen reader for the focused element). Nothing else happens on the page. Record anything spoken.                                             |
| T8  | Escape in the dialog: "Open dialog", then "Save"        | First Escape closes only the tooltip; the dialog stays open and focus stays on "Save". A second Escape closes the dialog.                                                                            |
| T9  | "Delete draft" (existing `aria-describedby`)            | Name "Delete draft"; role button; both descriptions, in this order: "Cannot be undone." then "Deletes the draft from all your devices."                                                              |
| T10 | "Share usage data" (`minnow-checkbox`)                  | Name "Share usage data"; role checkbox; not checked; description "Anonymous. You can stop at any time." Toggling still announces the state change.                                                   |
| T11 | "Bold" (delays example)                                 | Name "Bold"; role button; description "Ctrl+B".                                                                                                                                                      |
| T12 | Arabic "حفظ" (RTL example)                              | Name "حفظ"; role button; description "يحفظ مسودة دون نشرها." (if an Arabic voice is installed).                                                                                                      |
| T13 | Elements list / rotor                                   | Every trigger appears once, with the names above. Tooltips do not appear as buttons, form controls, or focusable items.                                                                              |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox; NVDA is in browse mode. `B` jumps to the next
button; `F` to the next form field; `Insert` is the NVDA key; `Insert+Tab` reports the focused
element. Leave NVDA's "Report object descriptions" setting at its default and record it.

| #   | Steps                                                                                                                                                                                           | Actual announcement | Result |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| T1  | Click on the page heading; press `Tab` until "Save"                                                                                                                                             |                     |        |
| T2  | `Tab` to "Publish"                                                                                                                                                                              |                     |        |
| T3  | `Tab` to "Delete"                                                                                                                                                                               |                     |        |
| T4  | `Tab` to "Archive"                                                                                                                                                                              |                     |        |
| T5  | `Shift+Tab` back to "Save"; wait 3 seconds; `Tab` away and `Shift+Tab` back                                                                                                                     |                     |        |
| T6  | `Escape` to leave focus mode if needed; go to the top (`Ctrl+Home`); `Down Arrow` line by line past "Save" and "Publish"                                                                        |                     |        |
| T7  | `Tab` to "Save"; check the tooltip is visible; press `Escape`; press `Insert+Tab`. Note: in focus mode NVDA may use `Escape` itself to switch to browse mode; record whether the tooltip closed |                     |        |
| T8  | `Tab` to "Open dialog", `Enter`; `Tab` to "Save" in the dialog; `Escape`; `Insert+Tab`; `Escape` again                                                                                          |                     |        |
| T9  | `Tab` to "Delete draft"                                                                                                                                                                         |                     |        |
| T10 | `Tab` to "Share usage data"; press `Space`                                                                                                                                                      |                     |        |
| T11 | `Tab` to "Bold"                                                                                                                                                                                 |                     |        |
| T12 | `Tab` to the Arabic button                                                                                                                                                                      |                     |        |
| T13 | Press `Insert+F7`; check "Buttons" and "Form fields"                                                                                                                                            |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_; "Report object descriptions": \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings, Advanced,
turn on "Press Tab to highlight each item on a webpage" (otherwise `Tab` skips buttons;
`Option+Tab` also works). `VO` = `Control+Option`. `VO+Shift+H` reads the help (description) of
the item in the VoiceOver cursor. VoiceOver focus follows keyboard focus by default; record if
that setting is changed.

| #   | Steps                                                                                              | Actual announcement | Result |
| --- | -------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| T1  | `Tab` to "Save"; wait 3 seconds; then `VO+Shift+H`                                                 |                     |        |
| T2  | `Tab` to "Publish"; wait 3 seconds                                                                 |                     |        |
| T3  | `Tab` to "Delete"; wait 3 seconds                                                                  |                     |        |
| T4  | `Tab` to "Archive"; wait 3 seconds                                                                 |                     |        |
| T5  | `Shift+Tab` back to "Save"; wait 3 seconds; `Tab` away and `Shift+Tab` back                        |                     |        |
| T6  | `VO+Home`; `VO+Right Arrow` through "Save", "Publish", and the items between them                  |                     |        |
| T7  | `Tab` to "Save"; check the tooltip is visible; press `Escape`; `VO+F3` (describe the focused item) |                     |        |
| T8  | `Tab` to "Open dialog", `Space`; `Tab` to "Save" in the dialog; `Escape`; `VO+F3`; `Escape` again  |                     |        |
| T9  | `Tab` to "Delete draft"; wait 3 seconds                                                            |                     |        |
| T10 | `Tab` to "Share usage data"; wait 3 seconds; press `Space`                                         |                     |        |
| T11 | `Tab` to "Bold"; wait 3 seconds                                                                    |                     |        |
| T12 | `Tab` to the Arabic button; wait 3 seconds                                                         |                     |        |
| T13 | `VO+U`; rotate to "Form Controls" (and "Buttons" if present)                                       |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver) with Hints on (VoiceOver,
Verbosity, Speak Hints); open the test page in Safari (use the computer's LAN address instead of
`localhost`). Swipe right / left moves between items; double-tap activates. No tooltip appears on
touch (decision E); the description must still be spoken.

| #   | Steps                                                                                                        | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| T1  | Swipe right until "Save"; wait for the hint. Confirm no tooltip appears                                      |                     |        |
| T2  | Swipe right to "Publish"; wait                                                                               |                     |        |
| T3  | Swipe right to "Delete"; wait                                                                                |                     |        |
| T4  | Swipe right to "Archive"; wait                                                                               |                     |        |
| T5  | Swipe left back to "Save"; wait; swipe away and back                                                         |                     |        |
| T6  | Swipe right through every item from "Save" to "Publish": the tooltip text is not a separate item             |                     |        |
| T7  | n/a without a hardware keyboard. If one is connected: focus "Save" with `Tab` and press `Escape`, and record |                     |        |
| T8  | Double-tap "Open dialog"; swipe to "Save"; double-tap "Close"                                                |                     |        |
| T9  | Swipe right to "Delete draft"; wait                                                                          |                     |        |
| T10 | Swipe right to "Share usage data"; wait; double-tap                                                          |                     |        |
| T11 | Swipe right to "Bold"; wait                                                                                  |                     |        |
| T12 | Swipe right to the Arabic button; wait                                                                       |                     |        |
| T13 | Rotor (two-finger rotate) to "Buttons", then "Form Controls"; swipe down through each                        |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

### WCAG 1.4.13 pass (Content on Hover or Focus)

D = dismissible, H = hoverable, P = persistent. Use "Save", "Export" (long text), and "Inside a
scroll box". Run in each desktop browser.

| #   | Mode              | How to check                                                                                                                                                                                                                                                                                    | Chrome | Edge | Firefox | Safari (macOS) |
| --- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- |
| W1  | Mouse             | Rest the pointer on "Save": the tooltip appears after about half a second, not instantly. Move the pointer slowly onto the tooltip and select some of its text (H): it stays. Move off both: it closes shortly after (P ends only then).                                                        |        |      |         |                |
| W2  | Mouse             | With the tooltip open and the pointer still on "Save", press `Escape` (D): it closes without moving the pointer, and it doesn't reappear until the pointer leaves and comes back. Leave it open for 30 seconds without moving: it stays (P).                                                    |        |      |         |                |
| W3  | Mouse             | Hover "Save", then move straight to "Publish": only one tooltip is visible at a time. Clicking "Save" with the mouse does not keep a tooltip open after the pointer leaves.                                                                                                                     |        |      |         |                |
| W4  | Keyboard only     | Unplug or ignore the mouse. `Tab` to "Save": the tooltip appears at once; the button's focus ring is fully visible, not covered. `Escape` (D): it closes and focus stays. `Shift+Tab` and `Tab` back: it reappears. Wait 30 seconds: it stays (P). `Tab` away: it closes.                       |        |      |         |                |
| W5  | Keyboard only     | Focus "Save" with the keyboard, then hover the tooltip with the pointer and press `Tab`: it stays while the pointer is on it, and closes when the pointer leaves.                                                                                                                               |        |      |         |                |
| W6  | 200% zoom         | Browser zoom 200% (`Ctrl/Cmd` `+`). Repeat W1 and W4 on "Export" and on a button at the right edge of the window: the text wraps (no line wider than the window), nothing is clipped, the tooltip flips when there is no room, and it does not cover its trigger.                               |        |      |         |                |
| W7  | 200% zoom, 320 px | Also narrow the window to 320 CSS px wide (DevTools responsive mode): the tooltip for "Export" stays inside the window with no horizontal scrolling.                                                                                                                                            |        |      |         |                |
| W8  | Screen magnifier  | Windows Magnifier (`Win` `+`) full screen at 300%, or macOS Zoom (Accessibility, Zoom, full screen) at a similar level. Hover "Export": move the pointer onto the tooltip and pan along it to read the whole text (H); it stays (P); `Escape` closes it (D).                                    |        |      |         |                |
| W9  | Scrolling         | Open the tooltip in the scroll box (hover or keyboard), then scroll the box: it moves with its button and does not close. Scroll the button out of the box: **Chromium hides the tooltip; Firefox and Safari keep it at the box edge (known defect, Flagged risks)**. Scroll back: it is shown. |        |      |         |                |

### Checklist

| Check              | How to check                                                                                                                                                                                                                                                             | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Every example's tooltip looks the same: light background, gray border, rounded corners, small shadow, text in the page font. The themed example is dark with white text and wider padding.                                                                               |        |      |         |                |              |
| Placement          | Placement example: "Above" above, "Below" below, "Before" to the left, "After" to the right (LTR), each centred on its button with a small gap. Scroll a button to the top of the window: its tooltip flips below.                                                       |        |      |         |                |              |
| Pointer            | W1–W3 above. A disabled button never shows a tooltip (add `disabled` to "Save" in DevTools).                                                                                                                                                                             |        |      |         |                |              |
| Keyboard           | W4–W5 above. In Safari, with the Tab setting off, `Option+Tab` reaches "Save" and opens its tooltip.                                                                                                                                                                     |        |      |         |                |              |
| Focus visible      | Keyboard focus on each trigger shows its focus ring, not covered by the tooltip, on every placement.                                                                                                                                                                     |        |      |         |                |              |
| Top layer          | The tooltip in the dialog appears above the dialog and its backdrop. No tooltip is cut off by a parent with `overflow: hidden` (the scroll box).                                                                                                                         |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. The tooltip has a solid border in the text color, the theme's background and text colors, and no shadow. Safari: record "n/a".                                                                              |        |      |         |                |              |
| RTL                | RTL example (`dir="rtl"` section): "حفظ" tooltip is to the **left** of the button. Extra-cases Arabic button (`inline-end`): left in Chrome and Safari; **Firefox places it far away (known defect)**. Then set `dir="rtl"` on `<html>` in DevTools: correct everywhere. |        |      |         |                |              |
| 200% zoom / reflow | W6–W7 above.                                                                                                                                                                                                                                                             |        |      |         |                |              |
| Reduced motion     | Turn on the OS "reduce motion" setting: the tooltip still appears and disappears without animation (it has none either way).                                                                                                                                             |        |      |         |                |              |
| Touch              | Tap each trigger: no tooltip appears, and each button still works. No tooltip is left open after tapping.                                                                                                                                                                |        |      |         |                |              |
| Events             | Events example: hovering or tabbing to "Help" increases "Shown N times" by one each time it opens.                                                                                                                                                                       |        |      |         |                |              |
| Form behavior      | n/a: not form-associated.                                                                                                                                                                                                                                                | n/a    | n/a  | n/a     | n/a            | n/a          |

Defects and workarounds: Firefox, RTL section in an LTR page: the tooltip is placed mirrored,
often off-screen (Flagged risks; known defect, no workaround). Found by an automated test in
Stage 6; the manual RTL row above is still to be checked. Firefox and Safari: B7, a tooltip whose trigger
is scrolled out of its scroll container stays shown (Flagged risks; known defect, no workaround).
Found by an automated test in Stage 7.

## Amendment P1 (2026-12-07): placement words

Approved by Kelsey Jackson, 2026-12-07, in chat ("apply this placement language to tooltip and
popover"), following drawer.spec.md decision B. `placement` takes `top | bottom | start | end`;
the default is `top` (was `block-start`). `start` and `end` are the inline sides and follow the writing
direction; `top` and `bottom` are the block sides. Behavior is unchanged: the public word maps to
the same logical side through `placementSide()` in `src/internal/anchored-popup.ts`, and the
shadow element's `data-placement` keeps the logical side the shared anchored-popup styles read.
The old words are not accepted: the package is unreleased (0.0.0), so there is no release to
carry both names (CLAUDE.md section 6). Tooltip's tests, docs, and manifest use the new words.
