# Evaluation rubric

Score each of the eight areas 0–3, using the descriptions below. Score what the code does (tests,
measurements), not what the docs claim. When an area doesn't apply (form integration on Card),
mark it "n/a" and score the rest out of the remaining total (3 × the areas that apply). Scale the
band thresholds the same way: divide by the maximum and compare percentages.

A 3 means everything in the area's 2 column **and** the extra in its 3 column; the 3 column only
lists what's added.

## Scale

| Score | Meaning                                                                                                                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Broken or missing: a bug against native behavior, an accessibility failure, or the area isn't handled at all                     |
| 1     | Partial: works in the common case; known gaps are undocumented, or tests don't cover it                                          |
| 2     | Meets the standard: follows CLAUDE.md and `conventions.md`, tested, documented                                                   |
| 3     | Exemplary: meets the standard, and edge cases are tested against the native element in all three engines, with limits documented |

## Per-area anchors

| Area             | 0                                                                                                                                                                             | 1                                                                                                                                        | 2                                                                                  | 3                                                                            |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Slots            | Content that must be markup is a prop, or slots render empty boxes                                                                                                            | Slots exist; empty state or first-paint state is wrong                                                                                   | Default plus `start`/`end` where useful, hidden when empty, read in `willUpdate`   | Plus a slotchange audit test and fallback content where it helps             |
| Attributes       | Wrong names, booleans defaulting to `true`, or forbidden attributes                                                                                                           | Right names; reflection or defaults inconsistent; unknown values fail silently                                                           | Table in `conventions.md` followed; enums warn and fall back                       | Plus every value tested, including unknown values and aliases                |
| Properties       | Public state that should be read-only is writable, or attributes rewritten                                                                                                    | Mostly right; `null` initial values or leaked protected members                                                                          | Read-only getters, property-only objects, `undefined` until set                    | Plus manifest checked for leaks; types exported and checked                  |
| Events           | Events fire on code changes, fire twice, or don't fire on the user action; or an action the native element lets pages cancel (a submit, a checkbox toggle) can't be cancelled | Events fire correctly, but Minnow's parity rule has gaps: a non-native action can't be vetoed, or `el.click()` / `<label for>` don't act | `minnow-<verb>` from a module function; native events pass once; cancel works      | Plus order and cancellation tested, including `el.click()` and `<label for>` |
| Accessibility    | Wrong role, missing name, keys missing, focus lost, or axe violations                                                                                                         | Correct in Chromium only, or one APG key missing                                                                                         | Placement rule followed; all APG keys; focus visible and kept; axe clean per state | Plus CDP tree checks, Stage 9 screen reader results recorded                 |
| Form integration | Value missing from `FormData`, or `<fieldset disabled>` ignored                                                                                                               | Submits, but reset, restore, or validity incomplete                                                                                      | Mixin used; reset, restore, fieldset, validity, Enter as native                    | Plus native-parity tests for every form behavior in three engines            |
| Styling hooks    | Raw values, physical properties, or no parts                                                                                                                                  | Tokens exist but fall back to raw values, or states missing                                                                              | Component → semantic fallbacks; parts; forced colors, RTL, reduced motion          | Plus contrast in the token table and tests for each state's colors           |
| Docs and DX      | Public API undocumented, or docs contradict the code                                                                                                                          | JSDoc present; docs page stale or missing examples                                                                                       | Every API item in JSDoc, manifest, docs tables, and an example per state           | Plus known limits current, framework typings pass, do/don't table            |

## Bands

| Total (of 24) | Share     | Band      | Meaning                                                |
| ------------- | --------- | --------- | ------------------------------------------------------ |
| 22–24         | 90%+      | Exemplary | Ready to hold up as the reference for other components |
| 18–21         | 75–89%    | Solid     | Ship it; fix the Medium findings in the normal flow    |
| 12–17         | 50–74%    | Gaps      | Fix the High findings before the next release          |
| 0–11          | below 50% | At risk   | Treat as a rebuild through the Stage 1–10 process      |

Any 0 in Events, Accessibility, or Form integration caps the band at "Gaps", whatever the total:
those are the areas where a defect reaches end users directly.

## Calibration: Button, 2026-12-05, before the fixes

| Area             | Score | Why                                                                                           |
| ---------------- | ----- | --------------------------------------------------------------------------------------------- |
| Slots            | 2     | Default, `start`, `end`; hidden when empty; audited for first paint                           |
| Attributes       | 1     | Right names and reflection; no `variant`; invalid `type` failed silently                      |
| Properties       | 2     | `form` read-only; protected `internals`/`isDisabled` leaked into the manifest (minor)         |
| Events           | 0     | A cancelled `click` still submitted (native cancels it) and toggled; `el.click()` did nothing |
| Accessibility    | 2     | Native button, `delegatesFocus`, all keys; docs said descriptions unsupported (stale)         |
| Form integration | 3     | Submit, reset, fieldset, `name`/`value` tested in three engines                               |
| Styling hooks    | 2     | Full token set with fallbacks, parts, forced colors                                           |
| Docs and DX      | 1     | Stale description and Enter notes; cancel limit undocumented                                  |

Total 13/24, "Gaps" (and capped there by the 0 in Events). After the fixes (click behavior,
`variant`, `size`, `pill`, docs), Events rose to 3, Attributes to 2 (an invalid `type` still fails
silently), and Docs to 2: 18/24, "Solid".

## Calibration: Copy Button, 2026-12-05 (audit only, from code)

Events scored 1, not 0: its events fire correctly, and copying has no native default for a page
to cancel, so the missing veto and `el.click()` are gaps in Minnow's parity rule rather than
broken native behavior. Slots 3, Attributes 2, Properties 2, Events 1, Accessibility 2, Form
integration 3, Styling 2, Docs 1: 16/24, "Gaps" (no cap).
