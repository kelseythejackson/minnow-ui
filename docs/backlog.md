# Minnow build backlog

Drafted 2026-11-12. This expands CLAUDE.md section 9 with dependencies and a build order chosen
so that no component waits on one scheduled after it. It **proposes a reorder**; CLAUDE.md
section 9 is unchanged and wins until the two are reconciled (see "Follow-ups").

## Status

| Component          | Status                                                                                                                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Button             | Built and merged                                                                                                                                                                                                                                                                                                   |
| Checkbox           | Built and merged; Stage 9 manual results and Stage 10 reviewer approval pending                                                                                                                                                                                                                                    |
| Select             | Stages 1–8 done 2026-11-12; Stage 9 script written, manual results and Stage 10 approval pending                                                                                                                                                                                                                   |
| Switch             | Stages 1–8 done and committed 2026-11-12; Stage 9 manual results and Stage 10 reviewer approval pending                                                                                                                                                                                                            |
| Disclosure         | Stages 1–8 done and committed 2026-11-12; Stage 9 manual results and Stage 10 reviewer approval pending                                                                                                                                                                                                            |
| Accordion          | Stages 1–8 done 2026-11-29; Stage 9 next                                                                                                                                                                                                                                                                           |
| Tabs               | Stages 1–8 done 2026-11-29; Stage 9 next                                                                                                                                                                                                                                                                           |
| Dialog             | Stages 1–8 done 2026-11-29; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Tooltip            | Stages 1–8 done and committed 2026-11-12; Stage 9 manual results and Stage 10 reviewer approval pending                                                                                                                                                                                                            |
| Menu Button        | Stages 1–8 done 2026-11-29; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Combobox           | Stages 1–8 done 2026-11-30; Stage 9 pending (manual); Stage 10 dry run done, CLAUDE.md applied                                                                                                                                                                                                                     |
| Table              | Stages 1–8 done 2026-11-30; Stage 9 pending (manual); Stage 10 dry run done, CLAUDE.md applied                                                                                                                                                                                                                     |
| Alert              | Stages 1–8 done 2026-11-29; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Alert Dialog       | Stages 1–8 done 2026-11-29; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Input              | Stages 1–8 done 2026-11-29; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Link               | Stages 1–8 done 2026-12-01; Stage 9 pending (manual); Stage 10 dry run done, CLAUDE.md applied                                                                                                                                                                                                                     |
| Landmarks          | Dropped 2026-12-01 (landmarks.spec.md); guide written; CLAUDE.md applied                                                                                                                                                                                                                                           |
| Breadcrumb         | Stages 1–8 done 2026-11-29 (revised for items); Stage 9 plan written, manual pass next                                                                                                                                                                                                                             |
| Meter              | Stages 1–8 done 2026-11-29; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Utility classes    | Built 2026-11-29 (`src/utilities/`); Stage 9 checks for visually hidden and prose pending                                                                                                                                                                                                                          |
| Slider             | Stages 1–8 done 2026-11-30; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Multi-Thumb Slider | Stages 1–8 done 2026-11-30; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Spinbutton         | Stages 1–8 done 2026-11-30; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Window Splitter    | Stages 1–8 done 2026-11-30; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Radio Group        | Stages 1–8 done 2026-11-30; Stage 9 pending (manual); Stage 10 dry run done, section 5 applied                                                                                                                                                                                                                     |
| Toolbar            | Stages 1–8 done 2026-11-30; Stage 9 pending (manual); Stage 10 dry run done, section 5 applied                                                                                                                                                                                                                     |
| Menubar            | Stages 1–8 done 2026-11-30; Stage 9 pending (manual); Stage 10 dry run done, CLAUDE.md applied                                                                                                                                                                                                                     |
| Feed               | Stages 1–8 done 2026-11-30; Stage 9 plan written, manual pass next                                                                                                                                                                                                                                                 |
| Carousel           | Stages 1–8 done 2026-11-30; Stage 9 pending (manual); Stage 10 dry run done, CLAUDE.md applied                                                                                                                                                                                                                     |
| Listbox            | Stages 1–8 done 2026-11-30; Stage 9 pending (manual); Stage 10 dry run done, CLAUDE.md applied                                                                                                                                                                                                                     |
| Treeview           | Stages 1–8 done 2026-11-30; Stage 9 pending (manual); Stage 10 dry run done, CLAUDE.md applied                                                                                                                                                                                                                     |
| Treegrid           | Stages 1–8 done 2026-12-01; Stage 9 pending (manual); Stage 10 dry run done, CLAUDE.md applied                                                                                                                                                                                                                     |
| Textarea           | Stage 9 plan written 2026-12-01 (`textarea-example.html`); manual pass next                                                                                                                                                                                                                                        |
| Variant mechanism  | Phase 1 built 2026-12-01: `variant.ts`, Alert on it, Input's field variants; phase 2 (Spinbutton, Combobox) next                                                                                                                                                                                                   |
| Type roles         | Phase 1 built 2026-12-01: role tokens and `mn-type--<role>` utilities; components adopt them in phase 2                                                                                                                                                                                                            |
| Character count    | Approved 2026-12-01 (same plan, Input decision G); phase 2, shared by Input and Textarea                                                                                                                                                                                                                           |
| Progress           | Stage 8 done 2026-12-02; Stage 9 (manual screen reader pass) next                                                                                                                                                                                                                                                  |
| Comparison         | Stages 1–8 done 2026-12-01 (CLAUDE.md section 9, row 36); Stage 9 plan written, manual pass next                                                                                                                                                                                                                   |
| Random Content     | Stages 1–8 done 2026-12-06 (CLAUDE.md section 9, row 49); Stage 9 plan written (`random-content-example.html`), manual pass next; Stage 10 dry run done                                                                                                                                                            |
| Popover            | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| Toast              | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| Drawer             | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| Badge              | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| Tag                | Stage 2 approved 2026-12-06 (`tag.spec.md`, decisions A–I); Stage 2b approved 2026-12-06 (`tag.visual.md`, Figma "Tag – spec mockup"; amendments V1–V3); Stages 3–8 (scaffold through docs) done 2026-12-06; Stage 9 (cross-browser and screen readers) next: test page `tag-example.html`, steps in `tag.spec.md` |
| Avatar             | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| Icon               | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| Pagination         | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| File Upload        | Stage 2 approved 2026-12-05 (`file-upload.spec.md`, decisions A–K); visual direction B (`file-upload.visual.md`); Stages 3–8 (scaffold through docs) done 2026-12-05; Stage 9 pre-pass done, manual pass and screen readers waiting                                                                                |
| Command Palette    | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| Date Picker        | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |
| Data Grid          | Not started (added 2026-12-01 from the competitive review)                                                                                                                                                                                                                                                         |

## What blocks what: shared foundations

Components rarely depend on each other directly. They depend on shared contracts and code that
the first component to need them establishes. These are the real bottlenecks.

| Foundation                                                                                                                                                      | Established by                                               | Needed by                                                                                                    | Status                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form association (`form-associated.ts`, `form-actions.ts`, `fieldset-disabled.ts`)                                                                              | Button                                                       | Every form control                                                                                           | Done                                                                                                                                                                                      |
| Form value and validation (`form-control.ts`); checked state (`checked-state.ts`)                                                                               | Checkbox; checked state extracted with Switch                | Switch, Select, Combobox, Radio Group, Slider, Multi-Thumb Slider, Spinbutton, Listbox                       | Done. Switch added the optional `validationAnchor()` hook that Select will reuse                                                                                                          |
| Open contract: the reflected `open` property, `show()` / `hide()` / `toggle()`, cancelable `minnow-before-*`, `minnow-open` / `minnow-close`, focus on close    | Disclosure                                                   | Accordion, Dialog, Tooltip, Select, Menu Button, Combobox, Alert Dialog, Menubar, Treeview (expanding nodes) | Established 2026-11-12: `src/internal/open-contract.ts`; rules in `disclosure.spec.md` and CLAUDE.md section 6                                                                            |
| Anchored popup: Popover API, CSS anchor positioning, popup tokens (`--minnow-shadow-raised`, `--minnow-popup-max-block-size`, `--minnow-popup-max-inline-size`) | Tooltip                                                      | Select, Menu Button, Combobox, Menubar                                                                       | Established 2026-11-12: `src/internal/anchored-popup.ts`; Select added opt-in list rules (start alignment, anchor width, scrolling). Three engine defects recorded in CLAUDE.md section 5 |
| Description controller (cross-root `aria-describedby`)                                                                                                          | Tooltip                                                      | Select, Combobox                                                                                             | Established 2026-11-12: `src/internal/describedby-controller.ts`; Button, Checkbox, and Select have the hook                                                                              |
| Element-reflection links (`ariaControlsElements`, `ariaLabelledByElements`)                                                                                     | Tabs (Accordion no longer needs them: Disclosure decision C) | Nothing else in this backlog                                                                                 | Established 2026-11-29: tab ↔ panel links in `src/components/tabs/tabs.ts`                                                                                                                |
| Roving tabindex controller                                                                                                                                      | Tabs                                                         | Menu Button, Radio Group, Toolbar, Menubar, Carousel, Treeview                                               | Established 2026-11-29: `src/internal/roving-tabindex.ts`                                                                                                                                 |
| Type-ahead                                                                                                                                                      | Select                                                       | Menu Button, Listbox, Menubar, Treeview                                                                      | Established 2026-11-12: `src/internal/type-ahead.ts` (with tests); header names Menu Button as the next user                                                                              |
| Listbox with `aria-activedescendant`, and `minnow-option`                                                                                                       | Select                                                       | Listbox, Combobox                                                                                            | Established 2026-11-12: `src/components/select/option.ts` and the shadow listbox in `select.ts`                                                                                           |
| Modal top layer and focus restoration (native `<dialog>`)                                                                                                       | Dialog                                                       | Alert Dialog                                                                                                 | Established 2026-11-29: `dialog.ts` (focus on open and close, `method="dialog"` across the shadow boundary); rules in `dialog.spec.md`                                                    |
| Live-region announcements (`role="alert"` / `status` inserted so every screen reader speaks them)                                                               | Alert (Copy Button's status region is the first instance)    | Alert Dialog, Carousel (slide changes), Feed (loading)                                                       | Not started. Generalize from Copy Button's clear-then-set technique (CLAUDE.md section 5, Copy Button row)                                                                                |
| Range value model: `min` / `max` / `step`, `aria-valuenow` / `aria-valuetext`, arrow, Page Up / Down, Home / End keys                                           | Slider (Meter shares the read-only half)                     | Multi-Thumb Slider, Spinbutton, Window Splitter                                                              | Not started                                                                                                                                                                               |
| Tree model: levels, expand and collapse, `aria-level` / `aria-setsize` / `aria-posinset`                                                                        | Treeview                                                     | Treegrid                                                                                                     | Not started                                                                                                                                                                               |
| Grid navigation: two-dimensional arrow keys over cells                                                                                                          | Treegrid (no Grid component is planned; see Follow-ups)      | Date Picker (calendar), Data Grid                                                                            | Not started                                                                                                                                                                               |
| Notification queue: a toast region, ordering, and timing people can extend or stop                                                                              | Toast                                                        | Nothing else in this backlog                                                                                 | Not started (added 2026-12-01)                                                                                                                                                            |
| Icons: decorative versus named, one drawing set                                                                                                                 | Icon                                                         | Link, Treeview, Treegrid, Carousel (they draw their own today)                                               | Not started (added 2026-12-01)                                                                                                                                                            |
| Large grids: `aria-rowcount` / `aria-rowindex`, virtualized rows, cell editing                                                                                  | Data Grid                                                    | Nothing else in this backlog                                                                                 | Not started (added 2026-12-01)                                                                                                                                                            |
| Variants: `variantConverter()`, the shared vocabulary, token-only variant blocks (`src/internal/variant.ts`)                                                    | Input (field variants), with Alert moved onto it             | Spinbutton, Combobox, Textarea, Button (emphasis), Copy Button, Menu Button, Toast, Badge, Tag               | Approved 2026-12-01 (`docs/text-field-type-variant.plan.md`, section 3); not started                                                                                                      |
| Type roles: `--minnow-type-<role>-*` tokens, `mn-type--<role>` utilities, `typeRole()` CSS helper (`src/internal/type-role.ts`)                                 | Utilities, then Input's hint and error                       | Every component with hint, error, count, or tooltip text                                                     | Approved 2026-12-01 (same plan, section 2); not started                                                                                                                                   |

## Dependency graph

```mermaid
graph LR
  Button[Button: done] --> MenuButton[Menu Button]
  Checkbox[Checkbox: done] --> Switch
  Checkbox --> Select
  Disclosure --> Accordion
  Disclosure --> Dialog
  Disclosure --> Tooltip
  Tooltip --> Select
  Tooltip --> MenuButton
  Tabs --> MenuButton
  Select --> MenuButton
  Select --> Combobox
  Dialog --> AlertDialog[Alert Dialog]
  Alert --> AlertDialog
  Alert --> Carousel
  Checkbox --> Slider
  Slider --> MultiThumb[Multi-Thumb Slider]
  Slider --> Spinbutton
  Slider --> WindowSplitter[Window Splitter]
  Meter -.-> Slider
  Checkbox --> RadioGroup[Radio Group]
  Tabs --> RadioGroup
  RadioGroup --> Toolbar
  MenuButton --> Toolbar
  Spinbutton -.-> Toolbar
  MenuButton --> Menubar
  Card[Card: done] --> Feed
  Tabs --> Carousel
  Select --> Listbox
  Listbox --> Combobox
  Tabs --> Treeview
  Select --> Treeview
  Disclosure --> Treeview
  Treeview --> Treegrid
  Link -.-> Breadcrumb
  Landmarks -.-> Breadcrumb
  Table -.-> Treegrid
  Input --> Textarea
  Meter -.-> Progress
  Tooltip --> Popover
  Disclosure --> Popover
  Alert --> Toast
  Dialog --> Drawer
  Button --> Tag
  Link -.-> Pagination
  Breadcrumb -.-> Pagination
  Input --> FileUpload[File Upload]
  Dialog --> CommandPalette[Command Palette]
  Combobox --> CommandPalette
  Popover -.-> DatePicker[Date Picker]
  Dialog --> DatePicker
  Treegrid --> DatePicker
  Table --> DataGrid[Data Grid]
  Treegrid --> DataGrid
  Pagination -.-> DataGrid
```

Dotted arrows are soft: the later component reuses something but could be built first.

The longest chains are **Disclosure → Tooltip → Select → Treeview → Treegrid** and
**Disclosure → Tooltip → Select → Listbox → Combobox**. Anything that delays a
component on that chain delays everything after it. Switch, Accordion, Alert Dialog, Breadcrumb,
Multi-Thumb Slider, Window Splitter, Menubar, Feed, and Carousel are leaves: nothing waits on
them, so they can be built whenever there is capacity.

## Build order

| #   | Component          | Needs first                                                           | Establishes                                                                                                     | Unblocks                                                                   |
| --- | ------------------ | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1   | Button (done)      | Nothing                                                               | Form association, tokens, test setup                                                                            | Menu Button                                                                |
| 2   | Checkbox (done)    | Button's form association                                             | Form value and validation mixin                                                                                 | Switch, Select, Combobox                                                   |
| 3   | Switch             | Checkbox                                                              | First host-role control (`ElementInternals` role and states)                                                    | Nothing (leaf)                                                             |
| 4   | Disclosure         | Nothing                                                               | Open contract                                                                                                   | Accordion, Dialog, Tooltip, and everything with a popup                    |
| 5   | Tooltip            | Disclosure                                                            | Anchored popup, description controller                                                                          | Select, Menu Button, Combobox; description support for Button and Checkbox |
| 6   | Select             | Checkbox, Disclosure, Tooltip                                         | Type-ahead, listbox with active descendant, `minnow-option`                                                     | Menu Button, Combobox                                                      |
| 7   | Accordion          | Disclosure                                                            | Parent/child coordination, heading-wrapped header (adds `heading-level` to Disclosure)                          | Nothing (leaf)                                                             |
| 8   | Tabs               | Nothing (reuses Accordion's links if built after it)                  | Roving tabindex controller                                                                                      | Menu Button                                                                |
| 9   | Dialog             | Disclosure                                                            | Modal top layer, focus restoration                                                                              | Nothing (leaf)                                                             |
| 10  | Menu Button        | Button, Tooltip, Tabs, Select                                         | Menu with roving focus in a popup                                                                               | Menubar, Toolbar                                                           |
| 11  | Alert              | Nothing                                                               | Live-region announcements                                                                                       | Alert Dialog, Carousel                                                     |
| 12  | Alert Dialog       | Dialog, Alert                                                         | `alertdialog` role, message as the description                                                                  | Nothing (leaf)                                                             |
| 13  | Link               | Nothing                                                               | Link semantics with a consistent visited, focus, and current-page style                                         | Breadcrumb (soft)                                                          |
| 14  | Landmarks          | Nothing                                                               | Labelled landmark regions                                                                                       | Breadcrumb (soft)                                                          |
| 15  | Breadcrumb         | Link, Landmarks (soft)                                                | `nav` landmark with `aria-current="page"`; separators hidden from screen readers                                | Nothing (leaf)                                                             |
| 16  | Meter              | Nothing                                                               | Read-only range value (`aria-valuenow`, `aria-valuetext`)                                                       | Slider (soft)                                                              |
| 17  | Slider             | Checkbox's form control                                               | Range value model and keys; pointer dragging                                                                    | Multi-Thumb Slider, Spinbutton, Window Splitter                            |
| 18  | Multi-Thumb Slider | Slider                                                                | Two values in one form control                                                                                  | Nothing (leaf)                                                             |
| 19  | Spinbutton         | Slider's range model, Checkbox's form control                         | Text entry with stepping                                                                                        | Toolbar (soft)                                                             |
| 20  | Window Splitter    | Slider's range model                                                  | Focusable `separator` that resizes a pane                                                                       | Nothing (leaf)                                                             |
| 21  | Radio Group        | Checkbox's checked state, Tabs' roving tabindex                       | Group-level form value across shadow roots                                                                      | Toolbar                                                                    |
| 22  | Toolbar            | Tabs' roving tabindex; Button, Radio Group, Menu Button (as contents) | Nested composites inside one roving set                                                                         | Nothing (leaf)                                                             |
| 23  | Menubar            | Menu Button                                                           | Submenus, menus side by side                                                                                    | Nothing (leaf)                                                             |
| 24  | Feed               | Card                                                                  | `feed` of `article`s, Page Up / Page Down, `aria-busy` while loading                                            | Nothing (leaf)                                                             |
| 25  | Carousel           | Button, Tabs, Alert                                                   | Rotation that pauses on focus and hover, and for reduced motion                                                 | Nothing (leaf)                                                             |
| 26  | Listbox            | Select                                                                | Standalone listbox, multi-select                                                                                | Combobox                                                                   |
| 27  | Combobox           | Select, Listbox                                                       | Editable combobox with filtering                                                                                | Nothing (leaf)                                                             |
| 28  | Table              | Nothing                                                               | Table semantics (rows, cells, headers); `aria-sort`                                                             | Treegrid (soft)                                                            |
| 29  | Treeview           | Tabs, Select, Disclosure                                              | Tree model                                                                                                      | Treegrid                                                                   |
| 30  | Treegrid           | Treeview, Table (soft)                                                | Grid navigation                                                                                                 | Data Grid (soft, grid navigation)                                          |
| 31  | Textarea           | Input's text field                                                    | Multi-line text field (label, hint, error, character count); a native-element exception (Stage 1 names the gap) | Nothing (leaf)                                                             |
| 32  | Progress           | Meter (soft)                                                          | `progressbar`, determinate and indeterminate, and a spinner; a native-element exception (`<progress>`)          | Button loading state, File Upload, Toast (soft)                            |
| 33  | Popover            | Disclosure's open contract, Tooltip's anchored popup                  | Non-modal anchored panel with light dismiss and focus return                                                    | Date Picker (soft), Command Palette (soft)                                 |
| 34  | Toast              | Alert's live regions, Button                                          | A notification region and queue; timing users can extend or stop (WCAG 2.2.1)                                   | Nothing (leaf)                                                             |
| 35  | Drawer             | Dialog's base                                                         | Edge-anchored panel, modal or not                                                                               | Nothing (leaf)                                                             |
| 36  | Badge              | Nothing                                                               | Short status or count label; may be a utility class instead (Stage 1 decides)                                   | Nothing (leaf)                                                             |
| 37  | Tag                | Button (remove control)                                               | Removable tags with focus moved after removal                                                                   | Combobox multi-select (soft)                                               |
| 38  | Avatar             | Nothing                                                               | Image with an initials fallback; may be a utility class instead (Stage 1 decides)                               | Nothing (leaf)                                                             |
| 39  | Icon               | Nothing                                                               | Decorative versus named icons, an icon set or registry                                                          | Link, Treeview, Treegrid, Carousel (soft: their drawn icons)               |
| 40  | Pagination         | Link (soft), Breadcrumb's `nav` pattern                               | Page links in a named `nav` with `aria-current="page"`                                                          | Data Grid (soft)                                                           |
| 41  | File Upload        | Button, Input's field, Checkbox's form control                        | File choice with drop, list, and validity; a native-element exception (`<input type="file">`)                   | Nothing (leaf)                                                             |
| 42  | Command Palette    | Dialog, Combobox                                                      | Combobox in a modal dialog with grouped commands; may be a documented pattern instead (Stage 1 decides)         | Nothing (leaf)                                                             |
| 43  | Date Picker        | Dialog or Popover, Spinbutton (soft), Treegrid's grid navigation      | Calendar grid (APG Date Picker Dialog and Combobox date picker examples)                                        | Nothing (leaf)                                                             |
| 44  | Data Grid          | Table, Treegrid's grid navigation, Pagination (soft)                  | APG Grid: cell navigation, selection, editing, virtualization (`aria-rowcount` / `aria-rowindex`)               | Nothing (last)                                                             |

Changes from CLAUDE.md section 9:

- **Tooltip moves from 8th to 5th.** It establishes the anchored popup that Select, Menu Button,
  and Combobox all need, so leaving it late holds up three components.
- **Select is added at 6th**, directly after Tooltip, as approved in its spec (decision H).
- **Accordion, Tabs, and Dialog move after Select.** Nothing on the long chain needs them.
  Tabs must still come before Menu Button.
- Switch stays 3rd because it is small and reuses the Checkbox machinery while it is fresh, but
  it is a leaf and can move anywhere.

## Working in parallel

If more than one person or session is building, these groups have no unmet dependencies inside
them and can run at the same time:

| Wave | Can start once                         | Components                                                                                                                |
| ---- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1    | Now                                    | Switch, Disclosure, Tabs                                                                                                  |
| 2    | Disclosure is merged                   | Tooltip, Accordion, Dialog                                                                                                |
| 3    | Tooltip is merged                      | Select, then Menu Button (also needs Tabs)                                                                                |
| 4    | Select is merged                       | Listbox, then Combobox; Treeview                                                                                          |
| 5    | Now (nothing unmet)                    | Alert, Link, Landmarks, Table, Breadcrumb, Meter, Slider, Feed                                                            |
| 6    | Slider is merged                       | Multi-Thumb Slider, Spinbutton, Window Splitter                                                                           |
| 7    | Alert is merged                        | Alert Dialog, Carousel                                                                                                    |
| 8    | Menu Button and Radio Group are merged | Toolbar, Menubar                                                                                                          |
| 9    | Treeview is merged                     | Treegrid                                                                                                                  |
| 10   | Now (added 2026-12-01; nothing unmet)  | Textarea, Progress, Popover, Toast, Drawer, Badge, Tag, Avatar, Icon, Pagination, File Upload, Command Palette, Data Grid |
| 11   | Popover is merged                      | Date Picker (it can use Dialog instead, and start now)                                                                    |

Every component PR touches the same shared files: `CLAUDE.md` section 5, `src/tokens/tokens.css`,
`src/index.ts`, and the `exports` map in `package.json`. Merge one component at a time and
rebase the others to avoid conflicts there.

## Risks to the order

- **Tooltip is on the long chain and its APG pattern may be unsettled.** From memory, the APG
  marks the Tooltip pattern as work in progress; **verify** in Tooltip's Stage 1. If the Tooltip
  spec stalls, build the anchored popup foundation on its own (styles and tokens in
  `src/internal/` and `tokens.css`) so Select is not held up, and let Tooltip adopt it later.
- **The open contract is decided in Disclosure but used by six components.** Decided
  2026-11-12 (Disclosure decisions E–I), with each rule checked against a modal dialog, a hover
  tooltip, and a select listbox. Dialog's two misfits (Escape cannot always be cancelled;
  `show()` is modal) are recorded in `disclosure.spec.md` for Dialog's spec.
- **Focus when a focused control becomes disabled** (Button audit H1, Checkbox decision G):
  decided 2026-11-12 in Switch decision G, for every control: match the native control, and the
  docs tell authors to move focus first. CLAUDE.md section 3.5 gained the matching exception on 2026-11-12.

## Follow-ups

Each change to CLAUDE.md is shown as a diff for approval before editing.

- CLAUDE.md section 9: replace the table with the build order above, or link to this file.
- CLAUDE.md section 9 gained a Select row (before Combobox) on 2026-11-12; the full reorder
  above is still to be reconciled. Sections 2, 3.3, 5, and 6 gained the Tooltip and Select
  notes the same day.
- Button and Checkbox descriptions: code and tests done 2026-11-12 with Tooltip. Still open:
  their docs ("not supported yet") and specs ("deferred") need updating.
- Checkbox: record Stage 9 manual results and Stage 10 approval.
- 2026-11-29: Alert through Treegrid (rows 11–30) added from the APG pattern list. Link,
  Landmarks, and Table were added at the user's request although CLAUDE.md section 1 lists
  native elements and page layout as non-goals; section 1 gained the exception on 2026-11-29,
  and each one's Stage 1 must name the gap it fills over the native elements. Treegrid needs
  two-dimensional grid navigation, and the APG Grid pattern is not on the list; Treegrid
  establishes it for now.
- 2026-12-01: Textarea through Data Grid (rows 31–44) added from the competitive review (the
  components Shoelace / Web Awesome, Spectrum, Fluent, Ionic, or Material Web have and Minnow
  doesn't), in the order of its roadmap: the common gaps first, the date picker and data grid
  last. Textarea, Progress, and File Upload re-implement native elements, so each Stage 1 must name
  the gap it fills, as Link's did (CLAUDE.md section 1). Badge and Avatar may be utility classes
  and Command Palette a documented composition; their Stage 1 decides.
- 2026-12-01: the no-build CDN files (competitive review recommendation 3) are built:
  `scripts/build-cdn.mjs` writes `dist/cdn/` (`minnow.js`, per-element modules with shared chunks,
  `autoloader.js`, and the CSS), and `scripts/check-cdn.mjs` loads them from a pretend CDN origin
  in Chromium, Firefox, and WebKit. They go live with the first npm release.
- 2026-12-01: the locale registry (competitive review recommendation 6) is built:
  `registerTranslation()` and 25 terms for the 12 components with built-in text
  (`docs/localization.spec.md`, `/localization/` on the docs site). Follow-up: the docs site's code
  highlighter (Expressive Code) makes wide code blocks unnamed regions, which fails axe's
  `landmark-unique` on pages with two or more.
- Not blocking any build: replace placeholder token values. (The `LICENSE` file, MIT, was added
  2026-12-01; see `docs/decisions.md`.)
- 2026-12-01: `docs/text-field-type-variant.plan.md` approved as drafted. Phases: 1, the variant
  mechanism (with Input's field variants) and the type roles, in parallel; 2, Spinbutton and
  Combobox variants and the character count; 3, Textarea; 4, roles in other components,
  `mn-prose` on roles, and Button / Copy Button / Menu Button emphasis variants. Still open: the
  visual regression tool (the plan's question 8). `docs/design-system-guide.md` section 3.2 says
  Minnow components have no `variant` attribute; it is already out of date (Alert) and changes
  again in phase 1.
