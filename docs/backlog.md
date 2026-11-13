# Minnow build backlog

Drafted 2026-11-12. This expands CLAUDE.md section 9 with dependencies and a build order chosen
so that no component waits on one scheduled after it. It **proposes a reorder**; CLAUDE.md
section 9 is unchanged and wins until the two are reconciled (see "Follow-ups").

## Status

| Component   | Status                                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------------- |
| Button      | Built and merged                                                                                               |
| Checkbox    | Built and merged; Stage 9 manual results and Stage 10 reviewer approval pending                                |
| Select      | Stages 1–8 done 2026-11-12 (uncommitted); Stage 9 script written, manual results and Stage 10 approval pending |
| Switch      | Stages 1–8 done and committed 2026-11-12; Stage 9 manual results and Stage 10 reviewer approval pending        |
| Disclosure  | Stages 1–8 done and committed 2026-11-12; Stage 9 manual results and Stage 10 reviewer approval pending        |
| Accordion   | Not started                                                                                                    |
| Tabs        | Not started                                                                                                    |
| Dialog      | Not started                                                                                                    |
| Tooltip     | Stages 1–8 done and committed 2026-11-12; Stage 9 manual results and Stage 10 reviewer approval pending        |
| Menu Button | Not started                                                                                                    |
| Combobox    | Not started                                                                                                    |

## What blocks what: shared foundations

Components rarely depend on each other directly. They depend on shared contracts and code that
the first component to need them establishes. These are the real bottlenecks.

| Foundation                                                                                                                                                      | Established by                                               | Needed by                                                 | Status                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form association (`form-associated.ts`, `form-actions.ts`, `fieldset-disabled.ts`)                                                                              | Button                                                       | Every form control                                        | Done                                                                                                                                                                                      |
| Form value and validation (`form-control.ts`); checked state (`checked-state.ts`)                                                                               | Checkbox; checked state extracted with Switch                | Switch, Select, Combobox                                  | Done. Switch added the optional `validationAnchor()` hook that Select will reuse                                                                                                          |
| Open contract: the reflected `open` property, `show()` / `hide()` / `toggle()`, cancelable `minnow-before-*`, `minnow-open` / `minnow-close`, focus on close    | Disclosure                                                   | Accordion, Dialog, Tooltip, Select, Menu Button, Combobox | Established 2026-11-12: `src/internal/open-contract.ts`; rules in `disclosure.spec.md` and CLAUDE.md section 6                                                                            |
| Anchored popup: Popover API, CSS anchor positioning, popup tokens (`--minnow-shadow-raised`, `--minnow-popup-max-block-size`, `--minnow-popup-max-inline-size`) | Tooltip                                                      | Select, Menu Button, Combobox                             | Established 2026-11-12: `src/internal/anchored-popup.ts`; Select added opt-in list rules (start alignment, anchor width, scrolling). Three engine defects recorded in CLAUDE.md section 5 |
| Description controller (cross-root `aria-describedby`)                                                                                                          | Tooltip                                                      | Select, Combobox                                          | Established 2026-11-12: `src/internal/describedby-controller.ts`; Button, Checkbox, and Select have the hook                                                                              |
| Element-reflection links (`ariaControlsElements`, `ariaLabelledByElements`)                                                                                     | Tabs (Accordion no longer needs them: Disclosure decision C) | Nothing else in this backlog                              | Not started                                                                                                                                                                               |
| Roving tabindex controller                                                                                                                                      | Tabs                                                         | Menu Button                                               | Not started                                                                                                                                                                               |
| Type-ahead                                                                                                                                                      | Select                                                       | Menu Button                                               | Established 2026-11-12: `src/internal/type-ahead.ts` (with tests); header names Menu Button as the next user                                                                              |
| Listbox with `aria-activedescendant`, and `minnow-option`                                                                                                       | Select                                                       | Combobox                                                  | Established 2026-11-12: `src/components/select/option.ts` and the shadow listbox in `select.ts`                                                                                           |
| Modal top layer and focus restoration (native `<dialog>`)                                                                                                       | Dialog                                                       | Nothing else in this backlog                              | Not started                                                                                                                                                                               |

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
```

The longest chain is **Disclosure → Tooltip → Select → Combobox**. Anything that delays a
component on that chain delays everything after it. Switch, Accordion, Dialog, and Menu Button
are leaves: nothing waits on them, so they can be built whenever there is capacity.

## Build order

| #   | Component       | Needs first                                          | Establishes                                                                            | Unblocks                                                                   |
| --- | --------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1   | Button (done)   | Nothing                                              | Form association, tokens, test setup                                                   | Menu Button                                                                |
| 2   | Checkbox (done) | Button's form association                            | Form value and validation mixin                                                        | Switch, Select, Combobox                                                   |
| 3   | Switch          | Checkbox                                             | First host-role control (`ElementInternals` role and states)                           | Nothing (leaf)                                                             |
| 4   | Disclosure      | Nothing                                              | Open contract                                                                          | Accordion, Dialog, Tooltip, and everything with a popup                    |
| 5   | Tooltip         | Disclosure                                           | Anchored popup, description controller                                                 | Select, Menu Button, Combobox; description support for Button and Checkbox |
| 6   | Select          | Checkbox, Disclosure, Tooltip                        | Type-ahead, listbox with active descendant, `minnow-option`                            | Menu Button, Combobox                                                      |
| 7   | Accordion       | Disclosure                                           | Parent/child coordination, heading-wrapped header (adds `heading-level` to Disclosure) | Nothing (leaf)                                                             |
| 8   | Tabs            | Nothing (reuses Accordion's links if built after it) | Roving tabindex controller                                                             | Menu Button                                                                |
| 9   | Dialog          | Disclosure                                           | Modal top layer, focus restoration                                                     | Nothing (leaf)                                                             |
| 10  | Menu Button     | Button, Tooltip, Tabs, Select                        | Menu with roving focus in a popup                                                      | Nothing (leaf)                                                             |
| 11  | Combobox        | Select and everything above                          | Editable combobox with filtering                                                       | Nothing (last)                                                             |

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

| Wave | Can start once       | Components                                 |
| ---- | -------------------- | ------------------------------------------ |
| 1    | Now                  | Switch, Disclosure, Tabs                   |
| 2    | Disclosure is merged | Tooltip, Accordion, Dialog                 |
| 3    | Tooltip is merged    | Select, then Menu Button (also needs Tabs) |
| 4    | Select is merged     | Combobox                                   |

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
- Not blocking any build: replace placeholder token values; add the `LICENSE` file (see
  `docs/decisions.md`).
