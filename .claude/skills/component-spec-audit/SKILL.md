---
name: component-spec-audit
description: Write a complete specification for a new Minnow web component (Mode 1), or run a full readiness audit of an existing one (Mode 2), each with a competitive benchmark against Web Awesome / Shoelace, Material Web, Ionic, FAST / Fluent, Carbon, Spectrum, Ant Design, Radix, and native HTML, ending in a prioritized action list and a 1–10 readiness rating. Use this when someone asks to spec, design the API of, or start Stage 1–2 for a component; asks for a full audit, readiness review, ship check, or "how does X compare to Shoelace / Material / other libraries"; or asks whether a component is ready to release. Also use it whenever someone asks to review, audit, assess, harden, or "find gaps in" a Minnow component, asks what attributes, slots, or events a component is missing, or asks whether a component follows the library's conventions, even if they don't say "audit".
---

# Component spec and audit

A reusable instruction set for Minnow, a framework-agnostic library of accessible web components
built with Lit. It has two modes and one shared benchmark step:

| Mode                 | Input                                                 | Output                                                                                                    |
| -------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **1. Spec**          | A component name and a sentence or two on its purpose | A specification that can be saved as `src/components/<name>/<name>.spec.md` and taken to Stage 2 approval |
| **2. Audit**         | Component source code, or a path to it                | A findings table, a benchmark, a prioritized action list, and a readiness rating                          |
| **Benchmark** (both) | The component's purpose                               | Gaps, strengths, patterns to adopt, and naming differences, with the library versions cited               |

The skill is self-contained: it works when pasted into an assistant with no repository access.
When the assistant can read the repository, the repository wins over this file (see "Sources of
truth").

---

## 0. Before you start

### 0.1 Inputs

Ask for an input only when you can't do the work without it:

| Mode  | Essential (ask if missing)                             | Assumed if not given (state the assumption)                                                                                                                                       |
| ----- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec  | Component name; what it's for (one sentence is enough) | WCAG 2.2 AA; last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3 with shadow DOM; the APG pattern that best matches the purpose; the libraries in section 4.2 |
| Audit | The source (pasted code or a readable path)            | Same as above; the files next to it (`.styles.ts`, `.test.ts`, `.spec.md`, `.docs.md`) are read if reachable, otherwise their absence is noted, not scored as a failure           |

Open every output with an **Assumptions** block listing what you assumed and what you could not
read or run.

### 0.2 Sources of truth

In order of authority:

1. The repository's `CLAUDE.md` (sections 1–8) and the component's own `<name>.spec.md`
   decisions. An approved decision there beats a general rule here. When a request conflicts with
   `CLAUDE.md`, stop, quote the rule, and ask before going on.
2. `docs/templates/component.spec.md`, `docs/shadow-dom-a11y.md`, `docs/theming.md`,
   `docs/localization.spec.md`, and the shared code in `src/internal/` it names.
3. The **Library profile** in section 1 of this file, a condensed copy for use without
   repository access. If it disagrees with the repository, the repository is right; say so in the
   output.
4. WAI-ARIA APG (https://www.w3.org/WAI/ARIA/apg/patterns/), HTML (WHATWG), ARIA 1.2, HTML-AAM,
   WCAG 2.2.

### 0.3 Evidence and honesty

Label each claim with how you know it:

| Label         | Meaning                                                                    |
| ------------- | -------------------------------------------------------------------------- |
| **measured**  | You ran it: a browser snippet, a test run, an accessibility tree dump      |
| **tested**    | An existing test covers it (cite the test name)                            |
| **from code** | You read the code path (cite file and line)                                |
| **docs**      | A library's or a spec's documentation says so (cite URL and the date read) |
| **verify**    | Recalled, inferred, or not checked. Never present it as fact               |

Rules:

- Never invent API details for another library. If you aren't sure an attribute, event, or part
  exists, write "not checked" or mark it **verify**.
- State the version of every library you compare against, and whether you read its docs, its
  source, or are recalling.
- Behavior beats JSDoc: docs drift. Where you can run code, measure.
- Automated checks can't read the accessibility tree in every engine (CLAUDE.md section 5,
  "All (testing)"). Screen reader results come only from a person running the matrix; never
  fill those cells yourself.

---

## 1. Library profile (condensed)

Use this when you can't read `CLAUDE.md`. It is the checklist both modes apply.

### 1.1 Stack

- Lit 3.3, TypeScript strict, `experimentalDecorators: true`, `useDefineForClassFields: false`.
- Shadow DOM, open mode, for every component. Light-DOM exceptions only where the spec approves
  them (Table wraps the author's `<table>`, Link wraps the author's `<a>`).
- Tests: Web Test Runner + Playwright in Chromium, Firefox, WebKit; `@open-wc/testing`; axe-core.
- Docs: JSDoc → Custom Elements Manifest (`custom-elements.json`) → docs site, framework typings
  (React, Preact, Solid, Vue, Svelte), and editor data.

### 1.2 Naming

| Thing            | Pattern                                                                                      | Example                              |
| ---------------- | -------------------------------------------------------------------------------------------- | ------------------------------------ |
| Element          | `minnow-<component>` (always contains a hyphen)                                              | `minnow-switch`                      |
| Class            | `Minnow<Component>`                                                                          | `MinnowSwitch`                       |
| Sub-element      | `minnow-<parent>-<child>`; shared ones drop the parent (`minnow-option`, `minnow-menu-item`) | `minnow-tab-panel`                   |
| Attribute        | kebab-case; mirror the native name where one exists                                          | `disabled`, `page-step`              |
| Custom event     | `minnow-<verb>`; cancelable `minnow-before-<verb>`                                           | `minnow-open`, `minnow-before-close` |
| Component token  | `--minnow-<component>-<property>[-<state>]`                                                  | `--minnow-button-bg-hover`           |
| Private property | `--_minnow-<component>-<group>-<name>`                                                       | `--_minnow-button-tone-bg`           |
| Part             | lowercase; the root is always `base`                                                         | `base`, `label`, `control`           |
| Custom state     | lowercase word, `:state(x)`                                                                  | `:state(checked)`                    |
| Enum type        | exported `const` array plus derived union                                                    | `BUTTON_SIZES`, `MinnowButtonSize`   |

### 1.3 Accessibility rules

1. **APG first.** Name and link the pattern; list every deviation with a reason. A component with
   no pattern links the patterns its parts follow and lists what it doesn't do.
2. **Native before ARIA.** Use the native element when it provides the semantics.
3. **Placement rule.**
   - Native element exists → render it in the shadow root and forward the name to it.
   - No native element → role and states on the host through `ElementInternals`
     (`internals.role`, `internals.ariaChecked`). Never write `role` or `aria-*` attributes on
     the host.
   - Composite whose ARIA links must share one tree (`aria-activedescendant`), or whose host would
     hold children its role can't contain → ARIA elements in the shadow root.
   - IDREFs can't cross shadow boundaries: use element reflection
     (`ariaDescribedByElements`, `ariaControlsElements`) or keep both ends in one tree.
4. **Keyboard.** Every key in the APG table, no extras without a documented reason. Roving
   tabindex unless the pattern requires `aria-activedescendant`.
5. **Focus.** Visible `:focus-visible` at 3:1; never lost when content closes or is removed;
   overlays restore focus to the invoker.
6. **WCAG 2.2 AA floor:** contrast, 24×24 CSS px targets, reflow, `prefers-reduced-motion`,
   `forced-colors`, right-to-left.
7. **Screen readers:** NVDA + Firefox, VoiceOver + Safari (macOS), and VoiceOver iOS or TalkBack,
   recorded in the spec before merge.

### 1.4 API rules

- Primitives get an attribute; reflect only for styling or where native HTML reflects. Objects
  and arrays are property-only. Booleans default to `false`. A reflected property starts as
  `undefined`, not `null` (a `null` start rewrites the author's attribute).
- Mirror native names: `disabled`, `name`, `value`, `type`, `checked`, `open`, `required`.
- Native composed events (`click`, `focus`, `keydown`, `input` from an inner input) pass
  through and are never re-emitted.
- Custom events: `CustomEvent`, `bubbles: true, composed: true`, state in `detail`, fired on user
  action only, never on property changes from code.
- Form controls with no inner native control dispatch native-shaped `input` (`Event`, bubbles,
  composed) then `change` (`Event`, bubbles, not composed).
- **Open contract** for anything with an open state: reflected `open`; `show()`, `hide()`,
  `toggle(force?)` change it silently; a user action fires cancelable `minnow-before-open` /
  `minnow-before-close`, then `minnow-open` / `minnow-close` after rendering, `detail: { open }`.
- **Variants:** `variant` is appearance only, one attribute per axis, shared vocabulary
  (container `outlined | filled | underlined`; emphasis `primary | secondary | tertiary`; tone
  `info | success | warning | danger`). Unknown values fall back to the default and warn once. No
  `size` attribute unless CLAUDE.md records an exception (Button, Menu Button).
- **Slots:** default slot for primary content, `start` / `end` for adornments. Content that could
  be markup is a slot, except labels and hints, which take both a `label` / `hint` attribute and
  a slot (the slot wins; the attribute is its fallback text). `hide-label` keeps the name and
  hides the text.
- **Built-in text** (button names, statuses) is a locale term with a per-element override.
- **Forms:** any control with a value or submit behavior is `static formAssociated = true` with
  `ElementInternals` for value, validity, `formDisabledCallback`, `formResetCallback`,
  `formStateRestoreCallback`.
- **Docs:** every public property, attribute, event, slot, part, and token has JSDoc (`@attr`,
  `@fires {Type} name`, `@slot`, `@csspart`, `@cssprop`). Undocumented API is private.
- **Platform parity:** `preventDefault()` on the triggering event cancels the action;
  `el.click()` and an external `<label for>` act like a user click; `el.focus()` reaches the main
  control; a disabled `<fieldset>` disables it.

### 1.5 Styling rules

- Three token tiers: global → semantic → component. Components read component tokens with a
  semantic fallback, never raw values. System colors (`CanvasText`, `ButtonText`) are allowed as
  token values inside `@media (forced-colors: active)`.
- Every structural shadow element has a `part`; parts are public API.
- Theming order: tokens, then `::part()`, never selectors that pierce internals.
- State styling through host attributes or `:state()`.
- Logical properties only (`inline-size`, `padding-inline`, `inset-inline-start`).
- `:host` sets `display` and honors `[hidden]`. Control text inherits the page font; secondary
  text reads type-role tokens; field text never below 1rem.
- Forced colors: `box-shadow: none` set directly, not through a token.
- Reduced motion: durations come from motion tokens that reduced motion zeroes; looping motion is
  swapped for a non-moving alternative.

### 1.6 Build stages (for context)

1 Research → 2 API (human approval required) → 3 Scaffold → 4 Semantics → 5 Keyboard and focus →
6 Styling → 7 Tests → 8 Docs → 9 Cross-browser and screen readers → 10 Review. Mode 1 produces
Stage 1–2 output. Mode 2 judges how far through the stages a component really is.

---

## 2. Mode 1: Spec a new component

### 2.1 Procedure

1. **Gate on scope.** Check the component against the library's non-goals: no layout primitives,
   no page templates, no framework wrappers, and no re-implementation of a native element that
   already works, unless the spec names the gap it fills. If it fails, say so first and propose
   the alternative (a utility class, a docs guide, a native element). Landmarks was dropped this
   way.
2. **Pick the pattern.** Find the APG pattern and read its examples. If none fits, say so and
   name the patterns its parts follow.
3. **Native baseline.** Name the native element (if any), what it already does (role, keys,
   focus, form behavior), and where engines diverge. Mark unmeasured divergences **verify**.
4. **Known difficulties.** List every CLAUDE.md section 5 row that applies, always including the
   "All" rows. Without repository access, use the checklist in section 2.3.
5. **Placement.** Choose the section 1.3 branch and say why. List every cross-tree relationship
   and how it's set.
6. **API.** Fill each table in the template. Reuse shared vocabulary (`variant` values, the open
   contract, `label` / `hint`) before inventing anything. Each new name gets a line saying why
   it isn't an existing name.
7. **Benchmark.** Run section 4. Fold real gaps into the API, or list them under "Considered and
   left out" with the reason.
8. **Open questions.** Every decision a reviewer must make, each with a recommendation and the
   alternative.
9. **Rate** spec readiness for Stage 2 approval (section 5.2).

### 2.2 Spec output template

Headings match `docs/templates/component.spec.md`, so the output can be saved as the
component's spec. The outer fence below has four backticks so the snippet inside keeps its own.

````markdown
# `minnow-<name>` specification

**Status:** Stage 2 awaiting approval
**Approval:** <reviewer, date: left blank for the reviewer>

## Assumptions

- <WCAG level, browsers, anything not given; files you could not read>

## Summary

|                 |                                                            |
| --------------- | ---------------------------------------------------------- |
| Element         | `minnow-<name>` (sub-elements: `minnow-<name>-<child>`, …) |
| Class           | `Minnow<Name>`                                             |
| APG pattern     | [<pattern>](url), or "none: parts follow <patterns>"       |
| Native element  | `<element>` or none; the gap this fills over it            |
| Form-associated | yes / no                                                   |
| Open contract   | yes / no                                                   |

**Purpose.** <one paragraph>

**Use cases**

- <concrete case>

**Non-goals**

- <what it deliberately doesn't do, and what to use instead>

## APG pattern link

- Pattern: [<name>](url)
- Examples read: <urls>
- Native element: <element or "none">
- What the native element already does: <role, keyboard, focus, form>
- Where browsers diverge: <with source; unmeasured items marked **verify**>

## Prior art

<the section 4.4 benchmark tables>

## Deviations

| Deviation | Reason | Source / evidence |
| --------- | ------ | ----------------- |

## Roles, states, and properties

| Item | Value(s) | Set on (shadow element / host via ElementInternals) | Driven by | APG requirement |
| ---- | -------- | --------------------------------------------------- | --------- | --------------- |

## Keyboard

| Key | Action | Provided natively? | Test |
| --- | ------ | ------------------ | ---- |

## Focus rules

- Focusable element: <host with delegatesFocus | shadow element | host with tabindex | roving items>
- Tab order: <one stop / each item>
- On activation / open: <target>
- On close / removal of focused content: <documented target>
- Restoration: <invoker, for overlays>
- Indicator: `:focus-visible`, 3:1 against adjacent colors

## Flagged risks

| Source (section 5 row or "new") | Difficulty | Mitigation | Status |
| ------------------------------- | ---------- | ---------- | ------ |
| All                             |            |            |        |

## Semantics placement decision

- Branch: <native in shadow root | host role via ElementInternals | composite in shadow root>
- Why:
- Accessible name source(s): <label slot / `label` attribute / slotted content / element reflection>
- Cross-tree relationships: <each one, which tree each end is in, how it is set>

## API

### Properties and attributes

One table covers both. Property-only members show "—" in the Attribute column. Lit observes
every attribute declared here, so "Observed" is yes for every row with an attribute.

| Property | Attribute | Type | Default | Reflects | Observed | Native equivalent | Description |
| -------- | --------- | ---- | ------- | -------- | -------- | ----------------- | ----------- |

### Methods

| Method    | Signature                  | Returns | Fires events? | Description |
| --------- | -------------------------- | ------- | ------------- | ----------- |
| `focus()` | `(options?: FocusOptions)` | `void`  | no            | <target>    |

### Events

Native events that pass through (listed so authors know, not re-emitted): <click, input, …>

| Event | Type / detail | Bubbles | Composed | Cancelable | Fired when |
| ----- | ------------- | ------- | -------- | ---------- | ---------- |

```ts
export interface Minnow<Name><Verb>EventDetail {
  // state after the change
}
declare global {
  interface HTMLElementEventMap {
    'minnow-<verb>': CustomEvent<Minnow<Name><Verb>EventDetail>;
  }
}
```

(If another component already declares that event name, export the detail type only.)

### Slots

| Slot      | Expected content | Fallback | Empty behavior |
| --------- | ---------------- | -------- | -------------- |
| (default) |                  |          |                |

### Parts

| Part   | Element | Description |
| ------ | ------- | ----------- |
| `base` |         | Root        |

### Custom states and host selectors

| Selector            | When it matches | Use |
| ------------------- | --------------- | --- |
| `:host([disabled])` |                 |     |
| `:state(<x>)`       |                 |     |

### Tokens

| Component token | Semantic fallback | Used for | Forced-colors value |
| --------------- | ----------------- | -------- | ------------------- |

### Form behavior

- Form-associated: <yes / no, why>
- Value submitted: <name=value rules>
- Validity: <constraints; validation target and anchor>
- `formDisabledCallback`: <computed in willUpdate from fieldset state>
- `formResetCallback`: <reset to>
- `formStateRestoreCallback`: <restore from>
- Implicit submission (Enter): <as native / n/a>

## Lifecycle and reactivity

- Shadow root: open; `delegatesFocus`: <yes / no and why>
- Constructor: `attachInternals()` and listeners on the host only; no attribute or child reads
- `connectedCallback`: <`customElements.upgrade(this)` if it reads children; light-DOM syncs>
- `disconnectedCallback`: <every window/document listener, observer, timer, and controller released>
- Attribute changes: <what each one re-renders or recomputes; derived state in `willUpdate`>
- Slot changes: <read light-DOM children in `willUpdate`; `slotchange` only requests an update>
- Children added or removed: <MutationObserver / slotchange, and what it recomputes>

## Theming, right-to-left, and motion

- Theming surface: <tokens and parts that cover color, spacing, radius, type, motion>
- Variants: <values from the shared vocabulary, or none>
- Right-to-left: <logical properties; keys that flip; icons that mirror>
- Reduced motion: <what moves and what replaces it>
- Forced colors: <system colors used; `box-shadow: none`>

## Browser support and progressive enhancement

- Platform features used and their support: <ElementInternals, custom states, popover, anchor positioning, …>; mark unmeasured items **verify**
- Before definition (`:not(:defined)`): <what shows; `mn-defined` utility>
- Without JavaScript: <what the author's light DOM still does>
- Known engine differences and the chosen behavior:

## Considered and left out

| Feature | Seen in | Why not |
| ------- | ------- | ------- |

## Open questions for the reviewer

1. <question>. Recommendation: <…>. Alternative: <…>.

## Spec readiness: <n>/10

<one sentence>

## Screen reader results

(Stage 9: filled in by a person running the matrix.)

## Cross-browser results

(Stage 9.)
````

### 2.3 Risk checklist (without repository access)

Check each of these for every new component; each is a recorded difficulty in this library.

- IDREFs across shadow roots; element reflection replaces author `aria-describedby`.
- Form association: inner native controls have no form owner (Enter, submit, label naming).
- `formDisabledCallback` arrives before Lit reflects `disabled`.
- Native `change` isn't composed; native `input` is.
- `el.click()` and `<label for>` on the host don't reach an inner control without forwarding.
- An action run in the inner element's own listener can't be cancelled by the page.
- `delegatesFocus` focuses the first focusable shadow element, even one with `tabindex="-1"`.
- `slotchange` fires after the first render; children upgrade after the parent connects.
- Safari leaves buttons and ranges out of the Tab order by default.
- `tabindex="-1"` on a host removes its whole shadow tree and slotted children from Tab order.
- Anchored popovers: tree-scoped `anchor-name`, engine gaps in `position-try`.
- Live regions must exist before their content changes.
- Forced colors: WebKit keeps a token-supplied `box-shadow`.
- Reduced motion: looping animations need a non-moving alternative, not a zero duration.

---

## 3. Mode 2: Audit an existing component

### 3.1 Procedure

1. **Collect.** Read `<name>.ts`, `.styles.ts`, `.test.ts`, `.spec.md`, `.docs.md`, the
   component's entry in `custom-elements.json`, and any shared code it imports from
   `src/internal/`. List what you couldn't read.
2. **Measure where you can.** In a browser: create the element, then check its accessibility
   tree (Chromium CDP), keyboard, `el.click()`, `preventDefault()` on `click`, `<fieldset
disabled>`, `FormData`, RTL, and forced colors. Without a browser, mark findings **from code**.
3. **Walk every area in 3.2**, including the ones that look fine. Record "pass" with the reason.
4. **Benchmark** (section 4).
5. **Prioritize** (3.4) and **rate** (5.1).

Status values:

| Status      | Meaning                                                                  |
| ----------- | ------------------------------------------------------------------------ |
| **pass**    | Meets the rule, with evidence                                            |
| **warning** | Works in the common case; a gap, an untested path, stale docs, or a risk |
| **fail**    | Breaks a rule here or in CLAUDE.md, breaks native parity, or fails users |

### 3.2 Audit checklist

Each row becomes at least one line in the findings table. Cite the evidence label.

**Accessibility**

| Check             | What passes                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Semantic HTML     | Native element used where one exists (rendered in the shadow root or wrapped per the spec)                                                                                                        |
| ARIA correctness  | Role and states per the placement rule; no `role` / `aria-*` attributes written on the host; no redundant ARIA on native elements; required states present (e.g. `aria-expanded`, `aria-checked`) |
| Accessible name   | Named from a label slot / `label` attribute / content; what the docs say about host `aria-label` is true                                                                                          |
| Label association | Label in the same tree as the control; external `<label for>` behavior documented                                                                                                                 |
| Descriptions      | Hint and error linked; Tooltip can describe it (`[descriptionTarget]()` hook)                                                                                                                     |
| Keyboard          | Every APG key, real key events in tests; no unexplained extras; modified keys left alone                                                                                                          |
| Focus             | `:focus-visible` ring at 3:1 in every variant; never lost on close or removal; overlays restore                                                                                                   |
| Contrast hooks    | Text, borders, and focus ring colors are tokens whose defaults meet 4.5:1 / 3:1                                                                                                                   |
| Live regions      | Status changes announced through a region that existed before the change                                                                                                                          |
| Target size       | 24×24 CSS px at every size and density                                                                                                                                                            |
| Reduced motion    | No essential motion; animations stop or fade under `prefers-reduced-motion`                                                                                                                       |
| Forced colors     | System colors only; every state still distinguishable; no reliance on `box-shadow`                                                                                                                |
| Color alone       | No state shown only by color                                                                                                                                                                      |

**Slots**

| Check            | What passes                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------- |
| Naming           | Default slot for primary content; `start` / `end` for adornments; `label` / `hint` per the rule               |
| Fallback content | Attribute text is the slot's fallback, so one element either way                                              |
| Slot changes     | State read from light-DOM children in `willUpdate`; `slotchange` only requests an update; first paint correct |
| Empty slots      | Empty adornment containers hidden; no empty boxes or gaps                                                     |
| Light DOM        | Author content stays light DOM, styled by the page; no `slot` attributes written onto author elements         |

**CSS custom properties**

| Check         | What passes                                                                      |
| ------------- | -------------------------------------------------------------------------------- |
| Prefix        | `--minnow-<component>-*` public, `--_minnow-*` private                           |
| Fallbacks     | Every component token falls back to a semantic token; no raw values in styles    |
| Documentation | Every public token has `@cssprop` with its fallback, matching the code           |
| Coverage      | Color, background, border, radius, spacing, type, focus ring, motion, each state |

**CSS parts**

| Check     | What passes                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| Stability | Root is `base`; names unchanged since last release (renames are breaking)                                      |
| Naming    | Lowercase, by role (`label`, `control`, `indicator`), not by tag                                               |
| Exposure  | Every structural element has a part; nothing exposed that pins down structure the component may need to change |

**Attributes and properties**

| Check         | What passes                                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reflection    | Reflects only for styling or native parity                                                                                                              |
| Type coercion | `type: Number` / `Boolean` declared; numbers driving layout or timing clamped; enums go through the variant converter (unknown → default + one warning) |
| Booleans      | Default `false`; presence means true (`disabled="false"` is true, as in HTML)                                                                           |
| Sync          | Attribute and property agree after either changes; a `null` initial value doesn't rewrite the author's attribute                                        |
| Defaults      | Match the native element unless a spec decision says otherwise                                                                                          |
| Native names  | `disabled`, `name`, `value`, `type`, `checked`, `open`, `required` mirrored                                                                             |
| Inherited API | Mixin attributes that do nothing for this component are flagged                                                                                         |
| Read-only     | Derived state is a getter (`form`, `labels`, `validity`)                                                                                                |

**Events**

| Check                   | What passes                                                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Naming                  | `minnow-<verb>`, `minnow-before-<verb>` for cancelable; native-shaped `input` / `change` for form controls                        |
| Payload                 | `@fires {CustomEvent<Detail>}`; detail type exported; `HTMLElementEventMap` entry (or detail-only export when the name is shared) |
| Flags                   | `bubbles: true, composed: true`; `change` not composed                                                                            |
| Cancelable              | Before-events honored; `preventDefault()` on `click` cancels the action                                                           |
| User action only        | Nothing fires for property changes from code                                                                                      |
| Duplicates and leaks    | Native events seen once; no internal events escape the shadow root; no re-emitted `click` / `focus`                               |
| Programmatic activation | `el.click()` and `<label for>` act like a user click                                                                              |

**Lifecycle**

| Check          | What passes                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Constructor    | Only `attachInternals()`, controllers, and host listeners; no reads of attributes or children                                                                |
| Cleanup        | Every `window` / `document` listener, observer, timer, and `requestAnimationFrame` released in `disconnectedCallback` or a controller's `hostDisconnected`   |
| Reconnection   | Moving the element (disconnect then connect) restores listeners and light-DOM writes                                                                         |
| Upgrade safety | Properties set before definition are picked up (Lit's property upgrade, or `_upgradeProperty`); parents reading children call `customElements.upgrade(this)` |
| Async render   | Events that must follow the render flush it first; focus moves wait for `updateComplete`                                                                     |

**Shadow DOM and encapsulation**

| Check                | What passes                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| Mode                 | Open; `delegatesFocus` used (or not) for a stated reason                                                      |
| Placement trade-offs | Choice recorded in the spec with what it costs (lost `<label for>` naming, no `document.links`, IDREF limits) |
| Styles               | Shared `static styles` (one constructable sheet per class); no `<style>` per instance                         |
| Light-DOM writes     | Only what the spec approves; undone only if the component wrote it                                            |

**Performance**

| Check               | What passes                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Render batching     | Changes batched by Lit; no `requestUpdate()` in `updated()` loops; `performUpdate()` only where an event must follow the render |
| Unnecessary renders | Derived values computed in `willUpdate`; `@state` for private state; no new objects/arrays as property values each render       |
| Observers           | One observer per instance at most, disconnected when not needed                                                                 |
| Large lists         | Keyed `repeat()`; known size limits stated; virtualization noted if hundreds of items are plausible                             |
| Startup             | No layout reads in `connectedCallback` that force reflow per instance                                                           |

**Testing and documentation**

| Check            | What passes                                                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Coverage         | Every role/state row and keyboard row maps to a test; axe per state and variant; form tests if form-associated; three engines |
| Native baselines | Tests compare with the native element in the same engine where behavior should match                                          |
| Manifest         | `custom-elements.json` lists every attribute, property, event (with type), slot, part, and token; no protected members leaked |
| Docs page        | Example per state and variant, copy-paste runnable; accessibility notes; known limits still true                              |
| Spec             | Stage 9 screen reader and cross-browser tables filled                                                                         |

**Framework interop**

| Check                   | What passes                                                                                                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plain HTML              | Works with markup only; attributes cover all primitive configuration                                                                                                                   |
| React 19+               | Properties set as properties; `on…` props attach custom-event listeners (check the event-name casing against React's custom-element docs, **verify**); React 18 needs a ref or wrapper |
| Vue 3                   | `isCustomElement` configured; `.prop` modifier for objects; `@minnow-open` listens                                                                                                     |
| Angular                 | `CUSTOM_ELEMENTS_SCHEMA`; `[prop]` binds properties; `(minnow-open)` listens                                                                                                           |
| Svelte / Solid / Preact | Covered by generated typings (`npm run check:types`)                                                                                                                                   |
| Typings                 | Generated framework types and editor data include every attribute and event                                                                                                            |
| Event names             | Kebab-case events work in every framework listed; no camelCase event names                                                                                                             |

### 3.3 Audit output template

```markdown
# `minnow-<name>` audit (<YYYY-MM-DD>)

## Assumptions

- Target: WCAG 2.2 AA; browsers: <…>
- Read: <files>. Not read: <files>. Measured: <what> / none (findings are from code).

## Summary

<2–3 sentences: what it is, its biggest strength, its biggest risk>

## Findings

| Area                    | Status | Finding                                                                | Recommendation                                    |
| ----------------------- | ------ | ---------------------------------------------------------------------- | ------------------------------------------------- |
| Accessibility: ARIA     | fail   | `aria-pressed` written as a host attribute (`toggle.ts:88`, from code) | Set `internals.ariaPressed`; remove the attribute |
| Accessibility: keyboard | pass   | All APG keys tested with real key events (`toggle.test.ts`, tested)    | —                                                 |
| …                       |        |                                                                        |                                                   |

## Competitive benchmark

<section 4.4 tables>

## Prioritized actions

### Critical

1. <action>: <why, and the finding it fixes>

### High

1.

### Medium

1.

### Low

1.

## Readiness: <n>/10

<one sentence>
```

Every area in 3.2 appears at least once in the Findings table. Group rows by area in the
checklist order. Keep each Finding to one or two sentences with its evidence label and location;
put code sketches after the table, only where they make a recommendation clearer.

### 3.4 Priority

| Priority     | Use for                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Critical** | An accessibility failure that blocks a task (no name, unreachable by keyboard, focus lost, wrong role); value lost or wrong in a form submit; broken in a supported engine; a security issue                     |
| **High**     | Native parity broken in a way users or authors hit (cancel doesn't cancel, `el.click()` does nothing); an APG key missing; a public-API inconsistency that will be breaking to fix later; untested core behavior |
| **Medium**   | A common need with a workaround; incomplete theming surface; stale docs; missing tests for edge cases; interop friction                                                                                          |
| **Low**      | Polish, naming nits, extra examples                                                                                                                                                                              |

A **fix** to behavior needs no API approval. **New or changed API** needs a Stage 2 amendment in
the spec and a reviewer's approval; say which each action is.

---

## 4. Competitive benchmark (both modes)

### 4.1 Rules

- Compare behavior and API, not visual design.
- For each library: package, version you looked at, and how (docs read on <date>, source read,
  or recalled). Recalled is always **verify**.
- Don't fill a cell from a guess. Write "not checked" or "not offered (docs, <date>)".
- A library that offers more isn't automatically better: note when a feature conflicts with APG,
  native semantics, or a Minnow rule, and say so.
- React libraries (Radix, Ant Design) aren't web components: compare behavior, keys, and API
  shape, not the element model.

### 4.2 Reference libraries

The versions are the baseline when this skill was written (December 2026). Confirm the current
version from npm or the project's releases before citing it, and write the version you used.

| Library          | Package                                               | Baseline version          | Prefix    | Notes                                                                                   |
| ---------------- | ----------------------------------------------------- | ------------------------- | --------- | --------------------------------------------------------------------------------------- |
| Web Awesome      | `@awesome.me/webawesome`                              | 3.x (**verify**)          | `wa-`     | Shoelace's successor; closest model to Minnow (Lit, shadow DOM, parts, form-associated) |
| Shoelace         | `@shoelace-style/shoelace`                            | 2.x                       | `sl-`     | Archived May 2026 (recorded in `comparison.spec.md`); still a useful API reference      |
| Material Web     | `@material/web`                                       | 2.x (**verify**)          | `md-`     | Lit-based; in maintenance mode since 2024 (**verify**)                                  |
| Ionic            | `@ionic/core`                                         | 8.x (**verify**)          | `ion-`    | Mobile-first; Stencil; platform modes                                                   |
| FAST / Fluent    | `@microsoft/fast-element`, `@fluentui/web-components` | 2.x / 3.x (**verify**)    | `fluent-` | Fluent's web components are built on FAST Element                                       |
| Carbon           | `@carbon/web-components`                              | 2.x (**verify**)          | `cds-`    | IBM; Lit-based                                                                          |
| Spectrum         | `@spectrum-web-components/*`                          | 1.x (**verify**)          | `sp-`     | Adobe; Lit-based; per-component packages                                                |
| Ant Design       | `antd`                                                | 5.x or later (**verify**) | —         | React; wide feature set, a good source of "gaps" lists                                  |
| Radix Primitives | `@radix-ui/react-*`                                   | 1.x (**verify**)          | —         | React; headless; strong keyboard and focus behavior                                     |
| Native HTML      | WHATWG HTML, MDN, Baseline                            | living standard           | —         | Always the first comparison when a native element exists                                |

Optional when relevant: Lion (`@lion/ui`, accessibility-focused), PatternFly Elements (`pf-`),
React Aria (behavior reference for complex widgets). Same version rules.

### 4.3 What to compare

For the component's closest equivalent in each library:

- Element model: one element or several; light or shadow DOM; form-associated or not.
- Semantics: role and where it's set; how it's named; descriptions.
- Keyboard and focus: keys supported beyond or short of APG; focus restoration.
- API: attribute names, variants and sizes, slots, parts, events and their names, methods.
- Theming: tokens offered, parts offered.
- Forms: value, validity, reset, built-in error message.
- Built-in text and localization.
- Documented accessibility notes or known issues.

### 4.4 Benchmark output

```markdown
### Libraries compared

| Library | Component | Version | Source (docs / source / recalled) | Date read |
| ------- | --------- | ------- | --------------------------------- | --------- |

### Feature matrix

| Feature or behavior | Minnow             | Web Awesome | Material | …   | Native | Certainty              |
| ------------------- | ------------------ | ----------- | -------- | --- | ------ | ---------------------- |
| <feature>           | yes / no / partial |             |          |     |        | docs / source / verify |

### Gaps (they have, Minnow lacks)

| Gap | Offered by | Worth adding? | Why |
| --- | ---------- | ------------- | --- |

### Where Minnow is stronger

- <behavior>: <how others fall short, with evidence>

### Patterns worth adopting

- <pattern> (from <library>): <one-line justification tied to a user need or a Minnow rule>

### Naming and API differences

| Concept | Minnow | Common name elsewhere | Recommendation (keep / alias / rename) |
| ------- | ------ | --------------------- | -------------------------------------- |
```

A rename recommendation must account for Minnow's rules: native names win, the shared variant
vocabulary wins, and a rename is a breaking change that needs a minor release accepting both
names first.

---

## 5. Readiness ratings

### 5.1 Audit readiness (1–10)

Start from the highest band whose description fits, then apply the caps.

| Score | Description                                                                                               |
| ----- | --------------------------------------------------------------------------------------------------------- |
| 10    | All ten build stages done: screen reader matrix and cross-browser results recorded, no findings above Low |
| 9     | As 10, with a few Low findings or one Medium docs gap                                                     |
| 8     | Stages 1–8 complete and tested in three engines; Stage 9 partly recorded; Medium findings only            |
| 7     | Behavior and accessibility correct and tested; gaps in theming, docs, or interop (Medium)                 |
| 5–6   | Works in the common case; at least one High finding, or tests that don't cover core rows                  |
| 3–4   | At least one Critical finding, or large parts of the checklist unaddressed                                |
| 1–2   | Scaffold only, or broken for keyboard or screen reader users                                              |

Caps: any open **Critical** → at most 4. Any open **High** → at most 7. Screen reader results
not recorded → at most 8. Audit made only from code with nothing measured or tested → say so in
the justification sentence.

Format: `Readiness: 6/10. Correct semantics and keys, but a cancelled click still toggles (High),
which blocks release.`

### 5.2 Spec readiness for Stage 2 approval (1–10)

| Score | Description                                                                                                                                    |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 9–10  | Every template section filled from cited sources; deviations justified; risks mapped to mitigations; open questions each have a recommendation |
| 7–8   | Complete, with a few **verify** items that don't affect the API                                                                                |
| 5–6   | API drafted, but placement, keyboard, or form behavior still open                                                                              |
| 1–4   | Scope or pattern unresolved; not ready for review                                                                                              |

---

## 6. Style for all output

- Markdown headings and tables; one idea per row; short sentences.
- Code (TypeScript) only where it makes an API or a fix clearer: event detail types, a property
  declaration, a five-line fix. No full implementations in a spec.
- Use the library's names exactly (`minnow-<verb>`, `--minnow-<component>-*`, `part="base"`).
- Logical direction words (start / end, not left / right) when describing layout.
- Dates as YYYY-MM-DD.
- End every audit with the prioritized action list and the readiness line; end every spec with
  open questions and the spec readiness line.
- Never claim screen reader or cross-browser results you didn't observe.
