# CLAUDE.md — Minnow

Governing guide for all contributors and AI assistants. Read fully before every task.
If a rule here conflicts with a request, stop and flag the conflict.

## 1. Overview

Minnow is a library of platform-agnostic web components built with Lit, accessible by
default, following the WAI-ARIA APG patterns (https://www.w3.org/WAI/ARIA/apg/patterns/).

**Goals**
- Consistent rendering and behavior across evergreen browsers.
- Fill feature gaps in native elements without losing native semantics.
- Work in plain HTML and in any framework; no framework dependency.
- Every component follows the build specification in section 7.

**Non-goals**
- Framework-specific wrappers (may come later as separate packages).
- Legacy browser support or polyfills.
- Layout primitives, page templates, or product-specific components.
- Re-implementing a native element that already behaves consistently and needs no extra features.

## 2. Tech stack and conventions

- Lit 3.3, TypeScript strict mode, shadow DOM (open mode) for every component.
- Decorators: `experimentalDecorators: true`, `useDefineForClassFields: false`.
- Browsers: last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS).
- Tests: Web Test Runner + Playwright (Chromium, Firefox, WebKit), `@open-wc/testing`, axe-core.
- API docs generated from JSDoc into a Custom Elements Manifest.

**Naming**
- Element: `minnow-<component-name>` (lowercase, hyphenated). Class: `MinnowComponentName`.
- Sub-elements: `minnow-<parent>-<child>` (e.g. `minnow-tab`, `minnow-tab-panel`).
  Exception: `minnow-option` (`src/components/select/option.ts`) is shared by Select and
  Combobox, so it has no parent name (select.spec.md decision C).
- Events: `minnow-<verb>` (see section 6). CSS custom properties: `--minnow-<component>-<property>`.

**Structure**
```
src/
  components/<name>/
    <name>.ts            # class, registration, JSDoc for manifest
    <name>.styles.ts     # css`` only
    <name>.test.ts       # unit, keyboard, axe tests
    <name>.spec.md       # stage 1–2 output: APG research + API contract
    <name>.docs.md       # usage, examples, a11y notes
  internal/              # shared controllers and mixins (not exported)
  tokens/tokens.css      # global design tokens
docs/                    # long-form guides linked from this file
```

**Commands** (npm)
- `npm run build`: compile `src/` to `dist/` (ESM + declarations) via `tsconfig.build.json`; tests excluded.
- `npm run typecheck`: type-check all sources, including tests, without emitting.
- `npm run lint`: ESLint (TypeScript + Lit rules), then Prettier check.
- `npm run format`: rewrite files with Prettier.
- `npm test`: run `src/**/*.test.ts` in Chromium, Firefox, and WebKit.
- `npm run test:watch`: re-run tests on change, Chromium only.
- `npm run docs:manifest`: generate `custom-elements.json` from `src/` JSDoc (`@attr`, `@fires`,
  `@slot`, `@csspart`, `@cssprop`) with the Custom Elements Manifest analyzer in Lit mode;
  config in `custom-elements-manifest.config.js`.
- `npm run docs:dev`: regenerate the manifest and the generated site pages (`docs:sync`), then
  serve the Astro Starlight docs site in `site/` with live reload.
- `npm run docs:build`: same generation steps, then build the static docs site to `site/dist/`.

## 3. Accessibility requirements

1. **APG first.** Each component names the APG pattern it implements and links it in
   `<name>.spec.md`. Deviations must be listed there with a reason.
2. **Native before ARIA.** Use a native element when one provides the semantics.
   Add ARIA only for states or roles HTML cannot express.
3. **Semantics placement rule.**
   - Native element exists: render it in the shadow root; forward the accessible name to it.
   - No native element: set the role and states on the host with `ElementInternals`
     (`internals.role`, `internals.ariaChecked`, ...). Never sprout `role`/`aria-*` attributes on the host.
   - Composite widget whose ARIA relationships must stay in one tree (a combobox with
     `aria-activedescendant`): render the widget's ARIA elements in the shadow root, with
     `role`/`aria-*` on those shadow elements, never on the host (section 5, Combobox row).
   - Elements linked by IDREF (`aria-controls`, `aria-labelledby`, `aria-activedescendant`,
     `aria-describedby`, `<label for>`) must be in the same tree. See `docs/shadow-dom-a11y.md`.
4. **Keyboard.** Implement every key in the APG pattern's keyboard table; no extras without
   a documented reason. Composite widgets use roving tabindex unless the pattern requires
   `aria-activedescendant`.
5. **Focus.** Visible `:focus-visible` indicator with 3:1 contrast; never remove outlines
   without replacement. Focus is never lost: when focused content is removed or closed,
   move focus to the documented target. Overlays restore focus to their invoker.
   Exception: a control disabled while it has focus behaves like its native counterpart
   (focus may move to the page body), and its docs tell authors to move focus first.
6. **WCAG 2.2 AA** is the floor: contrast, 24×24 CSS px minimum target size, reflow,
   `prefers-reduced-motion`, `forced-colors`, and RTL all supported.
7. **Screen reader testing.** Automated checks are necessary but not sufficient. Before merge,
   test manually with NVDA + Firefox, VoiceOver + Safari (macOS), and one mobile pairing
   (VoiceOver iOS or TalkBack). Record name, role, state, and state-change announcements in
   `<name>.spec.md`.

## 4. Styling and theming

- Three token tiers, all CSS custom properties: global (`--minnow-color-blue-600`),
  semantic (`--minnow-color-action-bg`), component (`--minnow-button-bg`).
  Components read component tokens with a semantic-token fallback, never raw values.
  CSS system colors (`CanvasText`, `ButtonText`, ...) are the user's palette, not raw values:
  inside `@media (forced-colors: active)`, component tokens may be set to them.
- Every structural shadow element gets a `part`. The root is always `part="base"`.
  Parts are public API; renaming one is a breaking change.
- Theming order of preference: tokens, then `::part`, never selectors that pierce internals.
- State styling uses host attributes (`:host([disabled])`) or `internals.states` (`:state(...)`).
- Use logical properties only (`inline-size`, `padding-inline`). No physical left/right.
- `:host` sets `display` and honors `[hidden]`. Inherit font from the page.
- Details: `docs/theming.md`.

## 5. Known shadow DOM and cross-browser difficulties

| Pattern | Difficulty | Mitigation |
|---|---|---|
| All | IDREFs cannot cross shadow boundaries | Placement rule (section 3.3); set ARIA element-reflection properties (`ariaDescribedByElements`, ...) from a shared controller; fall back to string props (`label`) |
| All form-associated | Lit renders before reflecting `disabled`, so a `formDisabledCallback` fired by that reflection is dropped and the inner control stays disabled | Do not store the callback argument; compute fieldset-disabled in `willUpdate` with `src/internal/fieldset-disabled.ts`; the callback only calls `requestUpdate()` |
| All (testing) | The accessibility tree cannot be checked automatically: Playwright 1.65 removed `page.accessibility` (the test runner's `a11ySnapshot` fails), and `ariaSnapshot` is computed by Playwright, not the engine. `ariaSnapshot` does not see roles set through `ElementInternals`. axe-core 4.14's `getRole` does return them (measured 2026-11-12 in all three engines), yet axe still passes a nameless host-role switch (cause unverified). Keyboard modality in tests: Firefox and WebKit ignore a modifier-only key press, and Firefox decides `:focus-visible` for script focus from how the previous element was focused; `sendMouse` resolves before `pointerenter` is delivered | DOM-level tests plus axe; Chromium's real tree via CDP for name, role, and state; Firefox and WebKit trees checked in Stage 9; a test asserts axe's blind spot so a fix in axe is noticed. Simulate keyboard focus with a real `Tab` from a temporary element; wait two frames after `sendMouse` |
| Button | Shadow `<button>` cannot submit the host's form; no implicit (Enter) submission | Form-associated host calls `form.requestSubmit()`; text-entry components handle Enter themselves |
| Button | Native invoker and `form*` attributes (`popovertarget`, `commandfor`, `formaction`, ...) do nothing on a shadow `<button>`; `SubmitEvent.submitter` is `null` | Not supported; documented as a limit. `src/internal/form-actions.ts` sets the form value around `requestSubmit()` so `name=value` is still sent |
| Button, button-based widgets | WebKit (Safari defaults) leaves buttons out of the Tab order and does not focus them on click or `<label>` activation | Match native `<button>`; tests compare with a native button in the same engine instead of asserting focus; docs and screen reader scripts note the Safari setting |
| Checkbox | Label association and form participation | Native `<input type="checkbox">` in the shadow root (section 3.3), wrapped in a shadow `<label>` around the default slot; host is form-associated (a labelable element); the `label` prop sets `aria-label` on the inner input (an `aria-label` on the host is not forwarded, and axe reports the input unnamed); an external `<label for>` focuses and, through host click forwarding, toggles, but does not name the inner input until Reference Target ships; verify naming in each screen reader |
| Checkbox, Switch | Native `change` is not composed, so the inner control's `change` stops at the shadow root; Switch has no inner control to emit events at all | Host dispatches a native-shaped `change` (`Event`, bubbles, not composed) after each user toggle. Checkbox's composed `input` passes through from its inner input; Switch dispatches `input` (bubbles, composed) itself, before `change` |
| Checkbox | Clicks aimed at the host (external `<label for>`, `host.click()`) never reach the inner control; a click on text in a shadow `<label>` reaches host listeners twice | A capture listener on the host forwards host-targeted clicks to the inner control; the shadow `<label>` stops its own click so the host sees one. Capture listeners on ancestors still see the original host-targeted click (documented limitation). Not needed for Switch, where the host is the control |
| Checkbox | The native control toggles before click listeners run, so host properties synced afterwards are stale during the click, and a re-render then can undo the toggle | Host `checked` / `indeterminate` read the inner input unless a code change is waiting to render; a cancelled click restores both natively |
| Checkbox | Enter on a native checkbox submits its form in Firefox only; a shadow checkbox has no form owner | No Enter action (APG); documented as a difference from native in Firefox |
| Switch | No cross-browser native switch (`<input switch>` is Safari-only); label association and form participation | Role and states on the host via `ElementInternals`; host `tabindex` managed by Minnow; Space and Enter dispatch `click`, which toggles. Form-associated, so an external `<label for>` names and activates it, and author `aria-*` on the host (including `aria-describedby`) apply to the switch. Shares checked state with Checkbox (`checked-state.ts`); validity from a hidden native checkbox, anchored to the host with `validationAnchor()`. Verify naming and the switch role in each screen reader |
| Form-associated hosts (Switch, Select) | Chromium exposes a form-associated host (for Select, the generic host) as invalid from its validity before any interaction (HTML-AAM forbids this for native controls) | Set `internals.ariaInvalid` to `'false'` until the control is user-invalid (after a user toggle or a submit attempt) |
| Host-role controls (Switch) | WebKit keeps focus on a host whose `tabindex` is removed, unlike a native control being disabled | Blur the host when it becomes disabled while focused (match native) |
| Host-role controls (Switch) | WebKit focuses a `tabindex` host on click and `<label for>`, and keeps it in the Tab order, where Safari's defaults neither focus nor tab to a native checkbox | Keep the host focusable and in the Tab order so keyboard users always have a route (WCAG 2.1.1); documented; tests assert native parity in Chromium and Firefox and the difference in WebKit |
| Switch | Toggling happens in the host's own `click` listener, so page `click` listeners on the switch run after `input` and `change`, and cancelling `click` there does not revert the toggle | Documented as known differences from a native checkbox; tests assert the order and the cancellation rule |
| Tabs, Accordion | `aria-controls` / `aria-labelledby` between tab and panel | Tab and panel are light-DOM siblings with host roles; parent links them with `internals.ariaControlsElements` / `ariaLabelledByElements` (no IDs). Accordion composes Disclosure: the header `<button>` and the panel container are both in the disclosure's shadow root (content slotted), so `aria-controls`, and an optional `region` labelled by the button, are same-tree IDs with no element reflection; panel `region` labelling is optional per APG |
| Disclosure | Native `<details>` / `<summary>`: `summary` has no ARIA role (VoiceOver: "disclosure triangle"), cannot sit inside a heading (Accordion needs a button in a heading), and `toggle` is asynchronous and fires for script changes | A shadow `<button aria-expanded aria-controls>`; Minnow's open contract (section 6) instead of `toggle`; docs recommend native `<details>` when none of this matters |
| Disclosure | Find-in-page with `hidden="until-found"` through a shadow boundary. `window.find()` does not reveal even native closed content in Chromium or WebKit, so only Firefox can be tested automatically; Safari's support is partial (no scroll to the match) | The shadow content container uses `hidden="until-found"`; `beforematch` (verified in Firefox to fire on the shadow container) opens it through the open contract. Tests assert parity with native `<details>` per engine; Ctrl+F in Chrome and Safari is a Stage 9 manual check |
| Open-state components | Lit renders asynchronously, so events "after render" would come a microtask later than the user action; closing hidden content with focus inside drops focus to `<body>` | `requestOpen()` flushes the render with `performUpdate()` before dispatching `minnow-open` / `minnow-close`; detect focus inside the content in `willUpdate` (before it is hidden) and focus the documented target in `updated` |
| All (docs tooling) | The manifest analyzer records an unnamed event when `dispatchEvent` builds the name at run time, and a public `role` field for `x.role =` in a constructor | Dispatch through a module-level helper and document events with `@fires`; set `ElementInternals` roles in a module-level function |
| Dialog | Focus trap, inertness, naming from slotted heading | Wrap native `<dialog>` + `showModal()`; name via `label` prop or element reflection; test initial focus with slotted content |
| Tooltip | `aria-describedby` from trigger to tooltip; top-layer positioning; a description that resolves while closed | Host has role `tooltip` (ElementInternals) and is `display: none` while closed (a hidden element referenced directly still gives its text; hiding only the inner popover gave an empty description in Chromium). The description controller links it. Shadow `popover="manual"` placed by the anchored popup. Escape: a document capture `keydown` listener exists only while open, stops the event (a modal `<dialog>` stays open), and is not cancelable (section 6 exception). `:focus-visible` decides keyboard focus |
| Description controller (all components) | Setting `ariaDescribedByElements` replaces existing descriptions and empties an author's `aria-describedby` string attribute; references may only point to the same tree or an ancestor tree; Chromium does not fall back to `ariaDescription` when a reference resolves to nothing | `src/internal/describedby-controller.ts`: read the current list, append, remove only its own entry. Set on the trigger's inner element (a `[descriptionTarget]()` hook in Button, Checkbox, and Select), pointing outward. The described element must be in the trigger host's tree or an ancestor. `ariaDescription` only where reflection is missing |
| Anchored popups (Tooltip, Select; later Menu Button, Combobox) | `anchor-name` is tree-scoped; logical `position-area` keywords resolve against the top layer's containing block; Firefox mirrors a popover that is RTL in an LTR document; Firefox and Safari ignore `position-visibility: anchors-visible` for an anchor clipped by a scroll container; WebKit ignores `position-try-order`, so a capped list near the viewport bottom opens squeezed below | `src/internal/anchored-popup.ts`: implicit anchor (`showPopover({ source })`, `position-anchor: auto`), `self-*` keywords, opt-in list rules (`data-align`, `data-match-anchor-width`, `data-scroll`). The three engine defects are known (no JavaScript positioning, Select decision J); tests assert them so a fix is noticed |
| Menu Button | Roving focus across slotted items; `activeElement` retargeting | Items are light-DOM hosts; controller resolves deep active element |
| Select | Naming and description through the shadow root: an external `<label for>` focuses but does not name; author `aria-label` / `aria-describedby` on the host are not forwarded | Shadow `<label>` around the `label` slot referenced by `aria-labelledby` (Chromium names it from the slotted text, measured via CDP); `label` prop → `aria-label`; `<minnow-tooltip>` describes it through the `[descriptionTarget]()` hook |
| Select | No visible native control to supply validity and anchor the browser's message | Hidden native `<select>` as `validationTarget()`; `validationAnchor()` returns the combobox |
| Select | APG commit rules: focus leaving commits the active option; the HTML pick algorithm would fire events when the current option is re-picked; the custom list replaces the platform picker on touch | Commit on focus loss (decision K; hover never moves the active option); `input` / `change` only when the value changes (G); custom list everywhere until Firefox ships customizable select (M); touch checked in Stage 9 |
| Select | Escape inside a modal `<dialog>`; with a `<minnow-tooltip>` on the select both listen for Escape | Consume Escape only while the list is open (tested: the dialog stays open). With a tooltip, the first Escape closes the tooltip, the second the list (documented, tested) |
| Open-state components (Select) | Cancelable `minnow-before-close` cannot be honoured when focus is already leaving; code could open a disabled control; `input` / `change` must come before `minnow-close` | `requestOpen(next, false, afterApply)`: not cancelable for Tab and focus loss; `afterApply` commits and fires `input` / `change` before the after-event. Opening while disabled keeps `open` false |
| Combobox | `aria-activedescendant` from input to options; uneven screen reader support | Input and listbox render in the same shadow root; options mirrored from light-DOM data elements; extra screen reader matrix |

New difficulties found during a build are added to this table in the same PR.

## 6. API design standards

- **Properties vs. attributes.** Primitives (string, number, boolean) get an attribute and
  reflect only when used for styling or when native HTML reflects them. Objects and arrays
  are property-only. Boolean attributes default to `false`. Attribute names are kebab-case.
- **Mirror native names** when a native equivalent exists (`disabled`, `name`, `value`,
  `type`, `checked`, `open`).
- **Events.** Let native composed events (`click`, `focus`, `keydown`) pass through; do not
  re-emit them. Custom events are `minnow-<verb>` (`minnow-toggle`, `minnow-open`), typed
  `CustomEvent`, `bubbles: true, composed: true`, state in `detail`. Cancelable "before"
  events are `minnow-before-<verb>`. Events fire on user action only, not on programmatic
  property changes.
- **Native-shaped form events.** A form control with no inner native control to emit them
  dispatches `input` (`Event`, bubbles, composed), then `change` (`Event`, bubbles, not
  composed) on the host after a user change, matching native. These are not `minnow-` events
  (Checkbox, Switch, Select decision G).
- **Open contract.** Every component with an open state (Disclosure, Accordion, Dialog,
  Tooltip, Select, Menu Button, Combobox): `open` is a boolean property and attribute,
  default `false`, that reflects; `show()`, `hide()`, and `toggle(force?)` set it without
  events. A user action fires cancelable `minnow-before-open` / `minnow-before-close` (exceptions:
  Tooltip's Escape dismissal, which WCAG 1.4.13 requires to always work, tooltip.spec.md
  decision G; Select's close when focus is already leaving, select.spec.md decision O) before
  the change, then `minnow-open` / `minnow-close` once it has rendered, all with
  `detail: { open }`; changes made in code fire nothing. If focus is inside the content when
  it closes, it moves to the documented target. Shared code: `src/internal/open-contract.ts`;
  rules and per-component misfits: `disclosure.spec.md`.
- **Slots.** Default slot for primary content; named slots `start` / `end` for adornments.
  Do not use props for content that could be markup.
- **Forms.** Any control with a value or submit behavior sets `static formAssociated = true`
  and uses `ElementInternals` for value, validity, `formDisabledCallback`,
  `formResetCallback`, and `formStateRestoreCallback`.
- **Docs.** Every public property, attribute, event, slot, part, and custom property has
  JSDoc (`@attr`, `@fires`, `@slot`, `@csspart`, `@cssprop`). Undocumented API is private.

## 7. Component build specification

Run the stages in order. Do not start a stage until the previous one meets its done criteria.
Replace `<name>` with the component and `<pattern>` with the APG pattern URL.

**Stage 1 — Research the pattern**
- Input: `<pattern>`, product requirements.
- Actions: read the APG pattern and its examples; list roles, states, properties, the
  keyboard table, and focus rules; check section 5 for known difficulties; note what the
  native element already does and where browsers diverge.
- Done: `<name>.spec.md` has the pattern link, role/state table, keyboard table, focus
  rules, and flagged risks.

**Stage 2 — Define the API**
- Input: stage 1 spec.
- Actions: specify properties, attributes, events, slots, parts, tokens, and form behavior
  per section 6; decide semantics placement per section 3.3.
- Done: API table added to `<name>.spec.md` and approved by a human reviewer before coding.

**Stage 3 — Scaffold**
- Input: approved API.
- Actions: create the folder per section 2; class with typed properties, empty render,
  registration, JSDoc stubs, one smoke test.
- Done: element registers, renders, type-checks, smoke test passes.

**Stage 4 — Semantics and ARIA**
- Input: scaffold, role/state table.
- Actions: render the native element or set host role via internals; wire every state to
  its property; forward the accessible name.
- Done: accessibility tree shows the correct name, role, and state in Chromium, Firefox,
  and WebKit; axe reports no violations.

**Stage 5 — Keyboard and focus**
- Input: keyboard table, focus rules.
- Actions: implement each key; implement focus movement and restoration; use shared
  controllers from `src/internal/` rather than new one-off logic.
- Done: one test per row of the keyboard table, all passing with real key events.

**Stage 6 — Styling and tokens**
- Input: design spec, section 4.
- Actions: add parts and component tokens; style all states (hover, focus-visible, active,
  disabled, plus pattern states); verify forced-colors, reduced motion, RTL, 200% zoom.
- Done: no raw values in styles; contrast and target size verified; all states visible in docs.

**Stage 7 — Tests**
- Input: implemented component.
- Actions: unit tests for every property and event; axe test for every state and variant;
  keyboard tests; form tests if form-associated.
- Done: tests pass in all three engines; every row of the role/state and keyboard tables
  maps to at least one test.

**Stage 8 — Documentation**
- Input: final API.
- Actions: complete JSDoc; write `<name>.docs.md` with usage, examples for each variant and
  state, accessibility notes, and do/don't guidance; regenerate the manifest.
- Done: docs build; every public API item appears; examples are copy-paste runnable.

**Stage 9 — Cross-browser and screen reader verification**
- Input: docs examples.
- Actions: manual pass in each supported browser; run the screen reader matrix in section 3.7.
- Done: results table recorded in `<name>.spec.md`; defects fixed or logged with a workaround.

**Stage 10 — Review**
- Input: complete PR.
- Actions: run the PR checklist (section 8); update section 5 if anything new was learned.
- Done: checklist complete, reviewer approved.

## 8. Definition of done and PR checklist

A component is done when all 10 stages meet their criteria and this checklist passes:

- [ ] Spec links the APG pattern; deviations are listed with reasons
- [ ] Semantics follow the placement rule; no unnecessary ARIA
- [ ] Every APG key is implemented and tested
- [ ] Focus is visible, never lost, and restored where required
- [ ] axe passes for every state and variant in Chromium, Firefox, WebKit
- [ ] Screen reader results recorded for the full matrix
- [ ] Only tokens in styles; parts documented; forced-colors, RTL, reduced motion checked
- [ ] Works in plain HTML with no framework; form behavior tested if applicable
- [ ] JSDoc complete; manifest regenerated; docs page has examples for all states
- [ ] No breaking change to public API, parts, or tokens without a changelog entry
- [ ] Section 5 updated with any new difficulty

## 9. Backlog (in build order)

| # | Component | Why here |
|---|---|---|
| 1 | Button | Most used; other components compose it; establishes form association, tokens, tests |
| 2 | Checkbox | First value-bearing form control; establishes the form mixin |
| 3 | Switch | Reuses the checkbox form machinery; first host-role control |
| 4 | Disclosure | Simplest show/hide; establishes the `open` API and events |
| 5 | Accordion | Composes Disclosure; first parent/child coordination |
| 6 | Tabs | First composite widget; establishes the roving tabindex controller |
| 7 | Dialog | First overlay; establishes focus restoration and top-layer use |
| 8 | Tooltip | First anchored popover; establishes the cross-root description controller |
| 9 | Menu Button | Combines Button, popover, and roving focus |
| 10 | Select | Select-only combobox: first listbox with `aria-activedescendant`, type-ahead, and `minnow-option`; after Tooltip (select.spec.md decision H) |
| 11 | Combobox | Hardest pattern; depends on everything above |
