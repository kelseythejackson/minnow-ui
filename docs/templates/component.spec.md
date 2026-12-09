# `minnow-<name>` specification

<!--
Template for src/components/<name>/<name>.spec.md (CLAUDE.md sections 2 and 7).
Copy this file, replace every <placeholder>, and delete these comments.

Stage 1 (research) fills: APG pattern link, Roles/states/properties, Keyboard, Focus rules,
Flagged risks, and a first draft of Deviations.
Stage 2 (API) fills: Semantics placement decision and API, and finalizes Deviations.
Stage 2 is done only when a human reviewer has approved the API (record it under Approval).
Stage 9 fills the two results tables.
-->

**Status:** <Stage 1 in progress | Stage 2 awaiting approval | Approved | ...>
**Approval:** <reviewer, date> <!-- required before Stage 3 -->

## APG pattern link

- Pattern: [<pattern name>](https://www.w3.org/WAI/ARIA/apg/patterns/...)
- Examples read: <list each APG example URL>
- Native element: <the HTML element that provides these semantics, or "none">
- What the native element already does: <role, keyboard, focus, form behavior>
- Where browsers diverge: <known differences, with source; mark unconfirmed items "verify">

## Deviations

<!-- Every difference from the APG pattern, with a reason (CLAUDE.md 3.1). "None" if none. -->

| Deviation | Reason | Source / evidence |
| --------- | ------ | ----------------- |
|           |        |                   |

## Roles, states, and properties

<!-- One row per role, state, or property in the APG pattern. Every row maps to at least one
test in Stage 7. "Set on" is the element that carries it: shadow native element, or host via
ElementInternals. -->

| Item | Value(s) | Set on | Driven by (property / condition) | APG requirement |
| ---- | -------- | ------ | -------------------------------- | --------------- |
|      |          |        |                                  |                 |

## Keyboard

<!-- Copy every row of the APG keyboard table (CLAUDE.md 3.4). No extra keys without a
documented reason. Every row maps to one Stage 5 test with real key events. -->

| Key | Action | Provided natively? | Test |
| --- | ------ | ------------------ | ---- |
|     |        |                    |      |

## Focus rules

<!-- CLAUDE.md 3.5: what is focusable, focus on activation/open/close, where focus goes when
focused content is removed, restoration target for overlays, :focus-visible indicator. -->

- Focusable element: <host with delegatesFocus | shadow element | host with tabindex>
- On activation: <...>
- On removal / close: <documented target>
- Indicator: `:focus-visible` outline, at least 3:1 against adjacent colors

## Flagged risks

<!-- Every CLAUDE.md section 5 row that applies (always include "All"), plus anything new.
New difficulties must also be added to CLAUDE.md section 5 in the same PR. -->

| Source (section 5 row or "new") | Difficulty | Mitigation | Status |
| ------------------------------- | ---------- | ---------- | ------ |
| All                             |            |            |        |

## Semantics placement decision

<!-- CLAUDE.md 3.3 and docs/guides/shadow-dom-a11y.md section 2. -->

- Branch: <A: native element in shadow root | B: role and states on host via ElementInternals>
- Why: <...>
- Accessible name source(s): <slotted content | `label` prop | element reflection | ...>
- Cross-tree relationships: <each IDREF or reflected relationship, which tree each end is in,
  and how it is set>

## API

<!-- CLAUDE.md section 6. Mirror native names where a native equivalent exists. Every item
needs JSDoc (@attr, @fires, @slot, @csspart, @cssprop); undocumented API is private. -->

### Properties and attributes

| Property | Attribute | Type | Default | Reflects | Native equivalent | Description |
| -------- | --------- | ---- | ------- | -------- | ----------------- | ----------- |
|          |           |      |         |          |                   |             |

### Events

<!-- Native composed events pass through and are not listed as custom events. Custom events:
minnow-<verb>, CustomEvent, bubbles + composed, user action only. -->

| Event | Detail type | Cancelable | Fired when |
| ----- | ----------- | ---------- | ---------- |
|       |             |            |            |

### Slots

| Slot            | Purpose | Notes |
| --------------- | ------- | ----- |
| (default)       |         |       |
| `start` / `end` |         |       |

### Parts

<!-- Every structural shadow element; the root is always `base`. Parts are public API. -->

| Part   | Element | Description |
| ------ | ------- | ----------- |
| `base` |         |             |

### Tokens

<!-- Component tokens (--minnow-<name>-<property>) and the semantic token each falls back to.
No raw values (CLAUDE.md section 4). Include forced-colors values where set. -->

| Component token | Semantic fallback | Used for |
| --------------- | ----------------- | -------- |
|                 |                   |          |

### Form behavior

<!-- Required if the control has a value or submit behavior (static formAssociated = true). -->

- Form-associated: <yes / no, and why>
- Value submitted: <...>
- Validity: <...>
- `formDisabledCallback`: <...>
- `formResetCallback`: <...>
- `formStateRestoreCallback`: <...>

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Record what is announced for name, role, state, and each state
change. Note AT and browser versions. -->

| Scenario     | NVDA + Firefox | VoiceOver + Safari (macOS) | Mobile: <VoiceOver iOS / TalkBack + browser> |
| ------------ | -------------- | -------------------------- | -------------------------------------------- |
| Name         |                |                            |                                              |
| Role         |                |                            |                                              |
| State        |                |                            |                                              |
| State change |                |                            |                                              |

Versions tested: <NVDA x, Firefox x; macOS x, Safari x; iOS/Android x, ...>

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. -->

| Check                         | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ----------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states          |        |      |         |                |              |
| Keyboard                      |        |      |         |                |              |
| Focus visible                 |        |      |         |                |              |
| Forced colors                 |        |      |         |                |              |
| RTL                           |        |      |         |                |              |
| 200% zoom / reflow            |        |      |         |                |              |
| Reduced motion                |        |      |         |                |              |
| Form behavior (if applicable) |        |      |         |                |              |

Defects and workarounds: <list, or "none">
