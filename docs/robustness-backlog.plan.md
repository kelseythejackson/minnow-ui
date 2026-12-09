# Library audit and robustness backlog

Drafted 2026-12-08. An audit of the 48 component folders in `src/components/`, the shared code in
`src/internal/`, and the planning docs (`CLAUDE.md`, `docs/backlog.md`,
`docs/guides/design-system-guide.md`), followed by additions to the backlog. **Approved 2026-12-08:** the component rows are CLAUDE.md
section 9 rows 50–57 (section 7 below); the utilities, Spinbutton amendment, and virtualizer are
tracked in `docs/backlog.md`.

## 1. What exists

### Components

| Area                    | Built (Stages 1–8 or further)                                                                                                  | Specced, not built                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Actions                 | Button, Copy Button, Menu Button, Toolbar                                                                                      | —                                                                                     |
| Form controls           | Checkbox, Switch, Radio Group, Input, Textarea, Spinbutton, Select, Listbox, Combobox, Slider, Multi-Thumb Slider, File Upload | —                                                                                     |
| Disclosure and overlays | Disclosure, Accordion, Dialog, Alert Dialog, Drawer, Popover, Tooltip, Command Palette                                         | —                                                                                     |
| Navigation              | Tabs, Menubar, Breadcrumb, Link, Pagination, Tree view                                                                         | —                                                                                     |
| Feedback                | Alert, Toast, Progress (bar and spinner), Meter, Badge                                                                         | —                                                                                     |
| Data display            | Table (sortable), Treegrid, Feed, Card, Carousel, Avatar, Icon, Tag, Comparison, Random Content, Window Splitter               | Video (`video.spec.md`, awaiting a section 1 decision; not in the backlog by request) |
| Planned                 | —                                                                                                                              | Date Picker (#47), Data Grid (#48)                                                    |
| Dropped                 | Landmarks (a guide replaces it)                                                                                                | —                                                                                     |

Plus CSS utility classes (`src/utilities/`), the locale registry (`minnow/localize`), framework
typings (React, Preact, Solid, Vue, Svelte), and no-build CDN files.

Status: almost every component is waiting on **Stage 9** (manual browser and screen reader pass)
and **Stage 10** review (`docs/backlog.md`, Status). By CLAUDE.md section 8, none is "done".

### Conventions that hold well

- **Naming.** `minnow-<name>`, sub-elements `minnow-<parent>-<child>`, with each exception
  (`minnow-option`, `minnow-option-group`, `minnow-menu`, `minnow-menu-item`, `minnow-tree`)
  recorded with its reason. Tokens `--minnow-<component>-<property>`; utilities `mn-*`.
- **Open contract.** Nine components share `open` / `show()` / `hide()` / `toggle()` and the
  `minnow-before-open` / `minnow-open` / `minnow-before-close` / `minnow-close` events from
  `open-contract.ts`; the two exceptions are documented.
- **Form controls.** Thirteen form-associated hosts with native-shaped `input` / `change`;
  `name`, `required`, `disabled`, and `hide-label` are uniform across them.
- **Labels.** `label` attribute plus `label` slot (slot wins) on every labeled control.
- **Built-in text.** Every built-in string is a locale term with a per-element `*Formatter`
  property (`countFormatter`, `statusFormatter`, `summaryFormatter`, ...), named consistently.
- **Shared behavior** lives in `src/internal/` (roving tabindex, type-ahead, anchored popup,
  listbox model, range math, description controller, activation, live reveal, rotation, pause).

### Consistency gaps

| #   | Gap                                                     | Where                                                                                                                                                                              | Suggested fix                                                                                                                                                                                                            |
| --- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G1  | `hint` and `error` are missing on some labeled controls | `hint`: Select, Listbox, Checkbox, Switch. `error`: those four plus Slider and Multi-Thumb Slider. Present on Input, Textarea, Spinbutton, Combobox, Radio Group, File Upload      | Field parity amendment (item F3)                                                                                                                                                                                         |
| G2  | `readonly` only on the text fields                      | Input, Textarea, Spinbutton, Combobox. Not on Select, Listbox, Slider, Radio Group (native `<select>` has none either; ARIA allows `aria-readonly` on listbox, radiogroup, slider) | Decide per control in F3; document where it is deliberately absent                                                                                                                                                       |
| G3  | Cancelable selection is uneven                          | `minnow-before-select` on Tabs and Pagination only; `minnow-select` without a "before" on Menu Button, Select, Combobox, Carousel, Tree view, Treegrid, Command Palette            | Record a rule in section 6: a "before" event where the selection changes visible state the user can't take back in one step (Tabs, Pagination, Carousel), none for value controls whose `input` / `change` already serve |
| G4  | `minnow-select` has seven detail shapes                 | Typing friction (`HTMLElementEventMap` takes one entry; section 5)                                                                                                                 | New value controls (Calendar, Time Picker) use native `input` / `change`, not `minnow-select`                                                                                                                            |
| G5  | `placement` vocabularies differ                         | Tooltip / Popover: side only (`top`, `bottom`, `start`, `end`); Drawer: edge; Toast region: compound `top-start` ... `bottom-end`                                                  | Acceptable per component, but add an alignment axis to Popover as `align` (not compound values) if one is needed, matching the one-attribute-per-axis rule                                                               |
| G6  | `Intl` formatting is duplicated                         | `new Intl.NumberFormat(...)` written separately in Pagination, Badge, and File Upload, uncached                                                                                    | Shared format module (item F1)                                                                                                                                                                                           |
| G7  | Status announcements are hand-rolled per component      | Copy Button, Textarea, Combobox, Tag Group, Toast each own a live region; authors have none to use                                                                                 | Public announcer (item F2)                                                                                                                                                                                               |
| G8  | Two backlog orders                                      | `docs/backlog.md` numbers Date Picker 43, CLAUDE.md 47; the reorder in `backlog.md` was never reconciled                                                                           | Reconciled 2026-12-08: `docs/backlog.md` uses section 9's numbers and holds the remaining order                                                                                                                          |
| G9  | Docs voice                                              | Command Palette's JSDoc says "the person", others "the user"                                                                                                                       | Editorial pass at Stage 8                                                                                                                                                                                                |

## 2. What the requested categories already cover

| Category                     | Requested                                          | Already in Minnow, or why not a component                                                                                                                                                                                       |
| ---------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout and navigation        | Tabs, accordion, modal / dialog, popover, dropdown | All built: Tabs, Accordion, Dialog, Alert Dialog, Drawer, Popover; "dropdown" is Menu Button (actions), Select (a value), or Popover (content)                                                                                  |
| Feedback                     | Toast                                              | Built (Toast)                                                                                                                                                                                                                   |
| Feedback                     | Loading                                            | Progress (bar and spinner) built; **skeleton** proposed as a utility class (U1)                                                                                                                                                 |
| Feedback                     | Empty states                                       | **Not a component.** `design-system-guide.md` 3.4 rules it a pattern ("Arrangement only"); add a docs recipe on Card                                                                                                            |
| Feedback                     | Error boundaries                                   | **Not applicable.** A framework render concept: a custom element can't catch its children's exceptions. Minnow's equivalent is that every component shows fallback content before it upgrades; document that in the no-JS guide |
| Data display                 | Pagination, sortable table                         | Built (Pagination, Table)                                                                                                                                                                                                       |
| Data display                 | Virtualized list                                   | **Internal controller, not an element** (F4): no APG pattern, and a public virtual list breaks find-in-page and screen reader counts unless the owning widget sets `aria-setsize` / `aria-posinset`                             |
| Form utilities               | Validation wrapper                                 | **Conflicts with `design-system-guide.md` 3.5**: a wrapper that renders controls in its shadow root takes them out of the page's form. Replaced by F3 (field parity) and Error Summary (C4)                                     |
| Form utilities               | Input masking                                      | **Not as a generic mask**: masks read badly in screen readers (placeholder characters, jumping caret). Proposed instead: formatted numeric entry (A1)                                                                           |
| Accessibility infrastructure | Focus trap                                         | **Not needed.** Dialog, Alert Dialog, Drawer, and Command Palette use native `showModal()` inertness; a script trap would be a regression, and non-modal panels (Popover) must not trap                                         |
| Accessibility infrastructure | Keyboard navigation helper                         | Exists internally (`roving-tabindex.ts`, `type-ahead.ts`, `toolbar-item.ts`). **Exporting it conflicts with CLAUDE.md section 2** ("internal/ ... not exported"); deferred until an outside consumer needs it (P1)              |
| Accessibility infrastructure | Live region announcer                              | Exists internally (`live-reveal.ts`); proposed public (F2)                                                                                                                                                                      |

## 3. Backlog summary

IDs: **F** foundation (module or amendment), **U** utility class, **C** component, **A**
amendment to an existing component, **P** parked.

| ID  | Name                                      | Kind                          | Priority | Size | Depends on                                                      |
| --- | ----------------------------------------- | ----------------------------- | -------- | ---- | --------------------------------------------------------------- |
| F1  | `minnow/format`                           | Module                        | High     | S    | localize                                                        |
| F2  | `minnow/announce`                         | Module                        | High     | S    | `live-reveal.ts`, `modal-layer.ts`                              |
| F3  | Field parity: `hint`, `error`, `readonly` | Amendment (6 components)      | High     | M    | `field.ts`, `text-field.ts`                                     |
| U1  | `mn-skeleton`                             | Utility class                 | Medium   | S    | tokens                                                          |
| U2  | `mn-skip-link`                            | Utility class                 | Low      | S    | `mn-visually-hidden`                                            |
| C1  | `minnow-format-number`                    | Component                     | Medium   | S    | F1                                                              |
| C2  | `minnow-format-date`                      | Component                     | Medium   | S    | F1                                                              |
| C3  | `minnow-relative-time`                    | Component                     | Medium   | S    | F1, Tooltip (soft)                                              |
| C4  | `minnow-error-summary`                    | Component                     | High     | M    | F2, F3, Link                                                    |
| F5  | Calendar model                            | Internal module               | High     | M    | F1                                                              |
| C5  | `minnow-calendar`                         | Component                     | High     | L    | F1, F5, Button, roving tabindex                                 |
| —   | Date Picker (#47, existing)               | Component                     | High     | L    | C5, Input's text field, Dialog or Popover                       |
| C6  | `minnow-time-picker`                      | Component                     | Medium   | M    | Combobox, F1                                                    |
| C7  | `minnow-color-picker`                     | Component                     | Medium   | L    | Slider, Multi-Thumb Slider, Input, Popover, Radio Group, F1, F3 |
| C8  | `minnow-steps`                            | Component                     | Medium   | M    | Pagination, Link, Icon                                          |
| C9  | `minnow-timeline`                         | Component or utility classes  | Low      | S    | Format Date (soft), Icon (soft)                                 |
| C10 | `minnow-scroller`                         | Component                     | Medium   | M    | `scroll-region.ts`, localize                                    |
| A1  | Formatted numeric entry                   | Amendment (Spinbutton, Input) | Medium   | M    | F1                                                              |
| F4  | Virtualizer                               | Internal controller           | Medium   | L    | listbox model                                                   |
| —   | Data Grid (#48, existing)                 | Component                     | Medium   | L    | F4, Table, Treegrid                                             |
| P1  | Public keyboard controllers               | Module                        | Low      | M    | section 2 change                                                |

## 4. Entries

### F1 `minnow/format`

- **Purpose:** one cached, locale-aware formatter for numbers, currency, percent, units, dates,
  relative times, and lists, read from the element's `lang` (`languageOf()`).
- **API:** `formatNumber(value, options, el)`, `formatDate(value, options, el)`,
  `formatRelativeTime(value, unit, options, el)`, `formatList(items, options, el)`; Intl
  instances cached per language and options. Exported alongside `minnow/localize`.
- **Accessibility:** formatted text is what screen readers read, so currency and units must come
  from `Intl`, not string concatenation.
- **Dependencies:** `localize.ts`. Pagination, Badge, and File Upload move onto it (G6).
- **Priority:** High. Every item in sections C1–C6 and A1 needs it; removes duplication now.
- **Size:** S.

### F2 `minnow/announce`

- **Purpose:** a page-level live region authors can call: route changes, saved states, results
  counts.
- **API:** `announce(message, { politeness: 'polite' | 'assertive' })`. One region per
  document, created on first use; follows the topmost modal dialog as Toast's region does
  (`modal-layer.ts`), since content outside a modal is inert. Repeats a message with Copy
  Button's clear-then-set rule.
- **Accessibility:** `role="status"` / `role="alert"`; announcements unverified until Stage 9.
- **Dependencies:** `live-reveal.ts`, `modal-layer.ts`. Copy Button, Textarea, Combobox, and Tag
  Group may migrate later (no behavior change).
- **Priority:** High. Small, and the most-asked-for utility in framework-agnostic libraries.
- **Size:** S.

### F3 Field parity

- **Purpose:** every labeled control describes itself the same way (G1, G2).
- **API:** add `hint` attribute and `hint` slot, and `error` attribute and `error` slot, to
  Select, Listbox, Checkbox, Switch; `error` to Slider and Multi-Thumb Slider. `readonly` decided
  per control (`aria-readonly` where ARIA allows it, documented absence otherwise).
- **Accessibility:** hint and error describe the control (description controller); error sets
  `aria-invalid` only while user-invalid (the Switch / Select rule in section 5).
- **Dependencies:** `field.ts`, `text-field.ts`, describedby controller.
- **Priority:** High. A consistency defect in shipped API; C4 depends on it.
- **Size:** M (six components, small change each).

### U1 `mn-skeleton`

- **Purpose:** loading placeholders shaped like the content to come.
- **API:** `mn-skeleton`, `mn-skeleton--text`, `mn-skeleton--circle`; size from tokens; shimmer
  off under `prefers-reduced-motion`, solid in forced colors.
- **Accessibility:** placeholders are decorative; the recipe puts `aria-busy="true"` on the
  region and, for long loads, a Progress or F2 announcement. axe test for the recipe.
- **Dependencies:** tokens, `style.css`.
- **Priority:** Medium. Common need; styling only, so a utility per section 1, not a component.
- **Size:** S.

### U2 `mn-skip-link`

- **Purpose:** a "Skip to content" link that appears on focus.
- **API:** class on a native `<a href="#main">`; position and focus ring from tokens.
- **Accessibility:** WCAG 2.4.1; visible on `:focus-visible`; target must be focusable.
- **Dependencies:** `mn-visually-hidden`; pairs with the landmarks guide.
- **Priority:** Low. Small, and a natural part of the landmarks guide.
- **Size:** S.

### C1 `minnow-format-number`

- **Purpose:** show a number, currency, percent, or unit formatted for the page's language.
- **Attributes:** `value`, `type` (`decimal` | `currency` | `percent` | `unit`), `currency`,
  `currency-display`, `unit`, `unit-display`, `notation`, `minimum-fraction-digits`,
  `maximum-fraction-digits`. **Property:** `options` (`Intl.NumberFormatOptions`, wins over
  attributes). **Slots:** default (fallback text before upgrade). **Events:** none.
- **Accessibility:** no role; plain text. Stage 1 decides where the text lives: shadow text is
  missing from find-in-page, `innerText`, and copy (Badge, section 5), so the likely answer is
  light-DOM text, an approved exception as Link's.
- **Dependencies:** F1.
- **Priority:** Medium. Common in dashboards and commerce; cheap once F1 exists.
- **Size:** S.

### C2 `minnow-format-date`

- **Purpose:** show a date or time in the page's language and a chosen time zone.
- **Model:** wraps the author's `<time datetime>` (Link's model), so the machine-readable value
  and the no-JS text stay native.
- **Attributes:** `date-style`, `time-style`, `time-zone`, `hour-cycle`, `weekday`, `era`.
  **Property:** `options` (`Intl.DateTimeFormatOptions`). **Slots:** default (the `<time>`).
  **Events:** none.
- **Accessibility:** native `<time>` semantics kept; text replaced only inside it.
- **Dependencies:** F1, Link's light-DOM write rules.
- **Priority:** Medium. Time-zone-aware display is a frequent source of bugs in apps.
- **Size:** S.

### C3 `minnow-relative-time`

- **Purpose:** "3 minutes ago" / "in 2 days", kept current.
- **Model:** wraps `<time datetime>` as C2.
- **Attributes:** `format` (`long` | `short` | `narrow`), `numeric` (`always` | `auto`), `sync`
  (boolean, default on; updates aligned to the unit: each minute under an hour, each hour under a
  day), `threshold` (after which it shows the absolute date). **Events:** none.
- **Accessibility:** **not** a live region (a minute tick must not be announced). The absolute
  date is offered through an optional `<minnow-tooltip>` recipe, never `title` alone. Timer
  pauses while the document is hidden.
- **Dependencies:** F1; Tooltip (soft).
- **Priority:** Medium. Very common in feeds and activity logs.
- **Size:** S.

### C4 `minnow-error-summary`

- **Purpose:** after a failed submit, list every invalid field with a link to it, and move focus
  to the list (the GOV.UK error summary pattern).
- **Attributes:** `for` (form ID; default the nearest ancestor form), `heading-level`, `label`
  (heading text; locale term "There is a problem"). **Slots:** `heading`, default (extra
  content). **Methods:** `refresh()`. **Events:** `minnow-open` / `minnow-close` (open
  contract, shown when errors exist).
- **Behavior:** listens for `invalid` on the form (capture), gathers in one task, renders a
  `<ul>` of links (label text + validation message) to each control host, focuses its heading.
  A link click focuses the control (`focus()`, which delegates). Sits beside the controls; never
  wraps them (design-system-guide 3.5).
- **Accessibility:** a labelled region, heading focused with `tabindex="-1"`; links in the light
  DOM so they appear in link lists; works with native controls and Minnow ones.
- **Dependencies:** F3 (consistent `error` text), F2 or Alert's reveal, Link.
- **Priority:** High. The robust answer to "validation wrapper", and no comparable library
  ships one.
- **Size:** M.

### F5 Calendar model

- **Purpose:** date math for Calendar and Date Picker without a date library.
- **Content:** month grid generation, week start from `Intl.Locale` week info (**verify** Firefox
  support; fall back to a table), min / max clamping, `isDateDisabled`, ISO parse and format,
  locale month and weekday names through F1.
- **Priority:** High (C5 waits on it). **Size:** M.

### C5 `minnow-calendar`

- **Purpose:** an inline month grid for choosing a date; Date Picker's popup content.
- **Attributes:** `value` (ISO date), `min`, `max`, `first-day-of-week`, `name`, `disabled`,
  `required`. **Properties:** `isDateDisabled(date)`, `focusedDate`. **Events:** native-shaped
  `input` / `change` (G4). **Slots:** `start` / `end` around the heading. **Parts:** `base`,
  `heading`, `grid`, `day`, `nav-button`. Form-associated.
- **Accessibility:** APG Date Picker Dialog's grid: a shadow `<table role="grid">` labelled by
  the month heading, `gridcell` with `aria-selected`, today `aria-current="date"` (CDP can't read
  it: Stage 9), polite live month heading. Keys: arrows (day / week, Left and Right swap in
  RTL), Home / End (week), Page Up / Down (month), Shift + Page Up / Down (year), Enter / Space
  (choose). Roving tabindex on days.
- **Dependencies:** F1, F5, Button (month buttons), `roving-tabindex.ts`, Treegrid's grid keys.
- **Priority:** High. Splits Date Picker's hardest part into a component that is useful alone
  (booking, scheduling).
- **Size:** L.

### Date Picker (existing row #47): amended dependencies

- Composes C5 inside a Dialog (APG's modal example) or Popover (decide in Stage 1), with Input's
  text field for typed entry parsed by locale. Moves after C5.

### C6 `minnow-time-picker`

- **Purpose:** choose a time of day, typed or from a list of increments.
- **Attributes:** `value` (`HH:MM[:SS]`), `min`, `max`, `step` (seconds, default 900),
  `hour-cycle`, `name`, `label`, `hint`, `error`, `disabled`, `readonly`, `required`.
  **Events:** native-shaped `input` / `change`. Form-associated.
- **Accessibility:** APG Combobox with list autocomplete: the field parses typed times in the
  page's language; the list shows times formatted by F1. Keys: Combobox's table.
- **Section 1:** re-implements `<input type="time">`; Stage 1 must measure the engine gaps
  (segment editing, step, styling, iOS wheel) and earn a dated exception, or be dropped.
- **Dependencies:** Combobox, F1.
- **Priority:** Medium. Pairs with Date Picker in scheduling forms.
- **Size:** M.

### C7 `minnow-color-picker`

- **Purpose:** choose a color, with transparency and typed entry, the same way in every engine.
- **The gap over `<input type="color">`:** hex only (`#rrggbb`, no alpha; the new `alpha` and
  `colorspace` attributes ship unevenly, **verify**); a different picker in each engine
  (Chromium's popup, Safari's floating macOS panel, Firefox's system dialog), none styleable;
  swatches through `<datalist>` not in Firefox; the eyedropper only in Chromium's picker.
- **Attributes:** `value`, `format` (`hex` | `rgb` | `hsl` | `oklch`), `alpha`, `inline` (else a
  swatch button opening a Popover), `eyedropper` (where `EyeDropper` exists), `label`, `hint`,
  `error`, `name`, `disabled`, `required`. **Property:** `swatches` (array of colors). **Slots:**
  `label`, `hint`, `swatches` (markup swatches). **Events:** native-shaped `input` / `change`;
  the open contract when not `inline`. **Parts:** `base`, `area`, `hue`, `alpha`, `field`,
  `swatches`, `trigger`. Form-associated.
- **Accessibility:** no APG pattern; its parts follow Slider (hue, alpha), Input (typed value),
  Radio Group (swatches), and Popover. The saturation-and-brightness square is for pointers only;
  keyboard and screen readers use two visually hidden native ranges behind it (Multi-Thumb
  Slider's stacked-range rule; native ranges because touch screen readers may not adjust an ARIA
  slider), each with value text in words ("Saturation 40%"). Color is never the only cue: the
  typed value is always visible. Forced colors: the square and sliders keep their colors
  (`forced-color-adjust: none` on the drawn gradients only) with system-color outlines.
- **Section 1:** re-implements a native element; Stage 1 must measure the gaps above and earn a
  dated exception, or be dropped.
- **Dependencies:** Slider and `range.ts`, Multi-Thumb Slider's stacked ranges, Input's text
  field, Popover, Radio Group, F1 (localized value text), F3; a new internal `color.ts`
  (parsing, conversion, gamut clamping).
- **Priority:** Medium. Theme editors and design tools need it; less common than dates.
- **Size:** L.

### C8 `minnow-steps`

- **Purpose:** show where the user is in a multi-step process (checkout, onboarding) and let them
  go back to a completed step. Other libraries call it a stepper; Minnow's search already maps
  "stepper" to Spinbutton, so this is Steps (`minnow-steps` with `minnow-step` children, as
  `minnow-tabs` / `minnow-tab`).
- **Attributes (`minnow-steps`):** `current` (index), `label` (the nav's name; locale term
  "Progress"), `orientation` (`horizontal` | `vertical`), `linear` (steps after the current one
  can't be chosen). **Formatter:** `summaryFormatter` ("Step 2 of 4: Shipping", shown in the
  narrow layout). **Events:** in button mode, cancelable `minnow-before-select`, then
  `minnow-select` with `detail: { index }`, as Pagination (G3).
- **Attributes (`minnow-step`):** `status` (`complete` | `current` | `upcoming` | `error`;
  derived from `current` unless set), `href` (link mode), `disabled`. **Slots:** default (label),
  `hint`, `icon`. **Parts:** `base`, `marker`, `connector`, `label`, `hint`.
- **Accessibility:** no APG pattern; it follows Breadcrumb's model (an ordered list in a named
  `nav`, `aria-current="step"` on the current step; CDP can't read `aria-current`, so Stage 9) and
  Link or Button for choosable steps. Each status is text ("Completed", "Error"; locale terms),
  never color or an icon alone. Upcoming steps that can't be chosen are plain text, not disabled
  controls. Tab moves through the choosable steps; no arrow keys (it's navigation, not a
  composite). The narrow layout (reflow, WCAG 1.4.10) collapses to the summary and the current
  step. Moving focus to the new step's content after a change is the page's job, documented.
- **Not included:** the step panels; a wizard's content is the page's (APG advises against tabs
  for it).
- **Dependencies:** Pagination's selection model and `actAfterClick()`, Link, Icon (soft),
  localize.
- **Priority:** Medium. Common in checkout and onboarding; all dependencies are built.
- **Size:** M.

### C9 `minnow-timeline`

- **Purpose:** a list of dated events in order (order history, activity, release notes).
- **Attributes (`minnow-timeline`):** `label`, `reversed` (newest first; the list's numbering
  follows), `layout` (`start` | `alternate`). **Attributes (`minnow-timeline-item`):** `tone`
  (shared tone vocabulary; `info` | `success` | `warning` | `danger`), `status` text. **Slots:**
  `time` (a `<time>` or `<minnow-format-date>`), `heading`, default (body), `icon`. **Parts:**
  `base`, `marker`, `connector`, `time`, `content`. **Events:** none.
- **Accessibility:** list semantics ("list, 5 items"); dates in native `<time>`; a tone has a
  visible or visually hidden status word, never color alone; markers and connectors decorative.
  Not a Feed: a timeline that loads more as the reader scrolls is a Feed of cards.
- **Component or utilities:** a timeline is mostly arrangement (`design-system-guide.md` 3.4), so
  Stage 1 decides between this component and `mn-timeline` utility classes on a native `<ol>`,
  as Badge's and Avatar's did. The case for a component: consistent heading order, the status
  text, and theming through tokens.
- **Dependencies:** Format Date (soft), Icon (soft), Badge's tone tokens.
- **Priority:** Low. Easy to compose today; most value is consistency.
- **Size:** S.

### C10 `minnow-scroller`

- **Purpose:** wrap overflowing content (wide code, a row of cards, a long log) in a container
  keyboard and screen reader users can find and scroll, with visual cues that there is more.
- **The gap over `overflow: auto`:** Safari doesn't make a scroller focusable, so with nothing
  focusable inside it can't be scrolled from the keyboard (axe `scrollable-region-focusable`); a
  focusable scroller needs a name; and nothing shows that content continues past the edge.
  Minnow already solves the first two inside Table and Window Splitter (`scroll-region.ts`).
- **Attributes:** `label` (the region's name; locale term "Scrollable content" with a once-per-page
  warning when unset), `orientation` (`horizontal` | `vertical` | `both`, default `both`),
  `no-cues`. **Methods:** `scrollToStart()`, `scrollToEnd()`. **Slots:** default. **Parts:**
  `base` (the scroll container), `content`. **States:** `:state(overflowing)`,
  `:state(at-start)`, `:state(at-end)`. **Tokens:** cue size and color, focus ring. **Events:**
  Stage 2 decides whether to re-dispatch the container's `scroll` on the host (a shadow scroller's
  `scroll` doesn't reach page listeners), as Avatar re-dispatches `load`.
- **Accessibility:** while it overflows and holds nothing focusable, the container gets
  `tabindex="0"`, a visible focus ring, and the `region` role named by `label`, as Table's
  scroller does; otherwise it adds no Tab stop and no landmark. Scrolling keys (arrows, Page Up /
  Down, Home / End, Space) are the browser's own, never re-implemented. Cues are decorative
  (`aria-hidden` gradients at the inline or block edges with more content), follow logical
  direction in right-to-left, become a solid system-color edge in forced colors, and don't animate
  under reduced motion. The cues read the scroll position from CSS `scroll-state()` container
  queries where supported (Chromium; **verify** others), else a scroll listener.
- **Not a layout primitive:** it has behavior (focusability, naming, observers), so it passes
  `design-system-guide.md` 3.4; section 1's layout non-goal is about stacks and grids.
- **Dependencies:** `scroll-region.ts`, localize. Table's scroller and Window Splitter's panes may
  adopt the cues afterwards.
- **Priority:** Medium. Small, all dependencies built, and it closes a common axe failure in
  authors' pages.
- **Size:** M (cue styling and engine checks, not the focus logic).

### A1 Formatted numeric entry

- **Purpose:** currency, percent, and unit entry without a character mask.
- **API:** Spinbutton gains `format-options` (`Intl.NumberFormatOptions` property; `currency`,
  `unit`, `type` attributes as C1); the field shows the formatted value when not focused and the
  raw number while editing. Input gets nothing new; the docs point to Spinbutton.
- **Accessibility:** `aria-valuetext` carries the formatted value; the edited text stays plain
  digits, so nothing unexpected is read.
- **Dependencies:** F1, Spinbutton.
- **Priority:** Medium. Covers most real "masking" requests safely.
- **Size:** M.

### F4 Virtualizer

- **Purpose:** render only the visible rows of long lists in Listbox, Combobox, Command Palette,
  and Data Grid.
- **API (internal):** a reactive controller with item count, estimated size, and a render
  window; the owning widget sets `aria-setsize` / `aria-posinset` (or `aria-rowcount` /
  `aria-rowindex`) and keeps the active option rendered.
- **Accessibility:** find-in-page can't reach unrendered rows; documented, and off below a
  threshold.
- **Priority:** Medium. Data Grid needs it; the list components have a documented "a few hundred
  items" limit today.
- **Size:** L.

### P1 Public keyboard controllers (parked)

- Exporting `roving-tabindex.ts` and `type-ahead.ts` would let authors build their own composites,
  but CLAUDE.md section 2 makes `src/internal/` private and they change with each new component.
  Revisit when a product team asks for one.

## 5. Sequencing

Each phase starts only when the phases it depends on are done; items inside a phase can run in
parallel.

| Phase                | Items                                                                                | Why first                                                   |
| -------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| 0. Consistency       | F3, G3 rule, F1 (with the Pagination / Badge / File Upload refactor)                 | Fixes shipped API before more components copy it            |
| 1. Infrastructure    | F2, U1, U2                                                                           | Small, no component dependencies; C4 needs F2               |
| 2. Display and forms | C1, C2, C3, C4                                                                       | All sit on F1 (and C4 on F2, F3)                            |
| 3. Date and time     | F5 → C5 → Date Picker (#47) → C6; A1 alongside; C7 (row 58) any time after F1 and F3 | Calendar before Date Picker; Time Picker reuses its parsing |
| 4. Data              | F4 → adopt in Listbox / Combobox / Command Palette → Data Grid (#48)                 | Data Grid is last in the existing backlog already           |

Separately, and ahead of all of it in value: the **Stage 9 manual passes** for the ~45
components waiting on them. New components add to that queue.

## 6. Conflicts flagged

- **Validation wrapper:** conflicts with `design-system-guide.md` 3.5; replaced by F3 and C4.
- **Empty state:** ruled a pattern in `design-system-guide.md` 3.4; a recipe instead.
- **Keyboard helper as public API:** conflicts with CLAUDE.md section 2; parked (P1).
- **Time Picker:** needs a section 1 exception (native `<input type="time">`).
- **Color Picker:** needs a section 1 exception (native `<input type="color">`).
- **Steps:** "stepper" is already Spinbutton's search alias, so the component is Steps.
- **Timeline:** may be arrangement only (`design-system-guide.md` 3.4); Stage 1 decides.
- **C1–C3 text placement:** writing into the light DOM needs an approved exception, as Link's.

## 7. CLAUDE.md change (applied 2026-12-08)

Section 9 gained these rows after row 49 (wording shortened here; CLAUDE.md has the full text):

```diff
+| 50 | Format module and announcer | `minnow/format` and `minnow/announce` (robustness-backlog.plan.md F1, F2); not elements; first, since the rows below use them |
+| 51 | Field parity | `hint`, `error`, `readonly` on Select, Listbox, Checkbox, Switch, Slider, Multi-Thumb Slider (F3); before Error Summary |
+| 52 | Format Number | Locale-aware number, currency, percent, unit text; on the format module |
+| 53 | Format Date | Wraps `<time>`; locale and time-zone formatting; on the format module |
+| 54 | Relative Time | Wraps `<time>`; "3 minutes ago", kept current, never announced |
+| 55 | Error Summary | Lists invalid fields with links after a failed submit; after Field parity and the announcer |
+| 56 | Calendar | APG Date Picker's grid as an inline form control; Date Picker (#47) composes it, so it is built first |
+| 57 | Time Picker | Combobox of times with typed entry; a native-element exception (section 1) if Stage 1 earns it |
+| 58 | Color Picker | Saturation and brightness square over native ranges, hue and alpha, typed formats, swatches; a native-element exception if Stage 1 earns it |
+| 59 | Steps | Progress through a multi-step process in a named nav with `aria-current="step"`; indicator only |
+| 60 | Timeline | Dated events in order; Stage 1 decides component or utility classes |
+| 61 | Scroller | Accessible scroll container with edge cues, on `scroll-region.ts` |
```

Row 47 (Date Picker) "Why here" became: "Calendar (#56) in a Dialog or Popover with Input's
text field; after Calendar." The utility classes (`mn-skeleton`, `mn-skip-link`), formatted
numeric entry, and the virtualizer go into `docs/backlog.md` as non-component items.
