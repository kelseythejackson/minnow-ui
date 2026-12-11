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
- Layout primitives as components (`<minnow-stack>`, `<minnow-grid>`), page templates, or
  product-specific components. Layout and style helpers ship as CSS utility classes instead (see
  "Utility classes" below).
  Exception: Card, a plain content container whose value is consistent structure (heading
  first in reading order), an optional `article` role, and theming, not page layout
  (`card.spec.md`).
- Re-implementing a native element that already behaves consistently and needs no extra features.
  Exceptions (added 2026-11-29): Link, Landmarks, Table, and Input. Each one's Stage 1 must name
  the gap it fills over the native elements, or the component is dropped. Landmarks was dropped at
  Stage 1 (2026-12-01): the native elements cover every role, through shadow DOM too, and axe
  checks the authoring rules, so a guide (`/accessibility/landmarks/`) replaces it
  (`landmarks.spec.md`). Exceptions added 2026-12-01 from the competitive review: Textarea,
  Progress, and File Upload, on the same condition.

**Utility classes** (added 2026-11-29)
- Plain CSS in `src/utilities/` (`layout.css`, `style.css`, `utilities.docs.md`), exported as
  `minnow/utilities/layout.css` and `minnow/utilities/style.css`. No JavaScript, no shadow DOM.
- Class names: `mn-<utility>` with BEM-style modifiers (`mn-stack`, `mn-stack--gap-4`); responsive
  variants add the breakpoint last (`mn-grid--cols-3@md`, the `@` escaped in CSS).
- Values come from tokens only, with the same fallback rule as components. Specificity: one class;
  `:where()` for element resets; `!important` only in `mn-visually-hidden`, which must win.
- Each utility has a docs example and a test (computed style, and axe where it touches
  semantics: visually hidden, native resets, prose).

## 2. Tech stack and conventions

- Lit 3.3, TypeScript strict mode, shadow DOM (open mode) for every component.
- Decorators: `experimentalDecorators: true`, `useDefineForClassFields: false`.
- Browsers: last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS).
- Tests: Web Test Runner + Playwright (Chromium, Firefox, WebKit), `@open-wc/testing`, axe-core.
- API docs generated from JSDoc into a Custom Elements Manifest.

**Naming**
- Element: `minnow-<component-name>` (lowercase, hyphenated). Class: `MinnowComponentName`.
- Sub-elements: `minnow-<parent>-<child>` (e.g. `minnow-tab`, `minnow-tab-panel`).
  Exception: `minnow-option` (`src/components/select/option.ts`) is shared by Select, Listbox,
  and Combobox, so it has no parent name (select.spec.md decision C).
  Exception: `minnow-option-group` (`src/components/listbox/option-group.ts`) is Listbox's now,
  and Select's and Combobox's later, so it has no parent name (listbox.spec.md decision G).
  Exception: `minnow-menu-item` and `minnow-menu-group` (`src/components/menu-button/`) are
  shared by Menu Button and Menubar, so they have no parent name (menu-button.spec.md
  decision B).
  Exception: `minnow-menu` (`src/components/menubar/menu.ts`) is a menubar's menu and submenus
  now, and Menu Button's submenus and context menus later, so it has no parent name
  (menubar.spec.md decision B).
  Exception: Tree view's folder and files are `treeview`, its elements `minnow-tree` and
  `minnow-tree-item` (treeview.spec.md decision A); its docs-site entry names the element with
  `tag`.
- Events: `minnow-<verb>` (see section 6). CSS custom properties: `--minnow-<component>-<property>`.

**Structure**
```
src/
  components/<name>/
    <name>.ts            # class, registration, JSDoc for manifest
    <name>.styles.ts     # css`` only
    <name>.test.ts       # unit, keyboard, axe tests
    <name>.spec.md       # stage 1–2 output: APG research + API contract
    <name>.visual.md     # stage 2b output: visual mockup spec; Figma "<Component> – spec mockup" page
    <name>.docs.md       # usage, examples, a11y notes
  internal/              # shared controllers and mixins (not exported)
  utilities/             # layout.css, style.css, utilities.docs.md, utilities.test.ts
  tokens/tokens.css      # global design tokens
docs/                    # plans, decisions, and backlog
  guides/                # long-form guides linked from this file, synced to the docs site
  templates/             # component.spec.md, component.visual.md
demos/                   # <name>-example.html Stage 9 test pages; index.html (npm run demos:index)
```

(Amended 2026-12-08: the example pages moved from the repository root to `demos/`, and the synced
guides into `docs/guides/`; `docs/information-architecture.plan.md`, Phase 3.) Serve the repository
root (`python3 -m http.server 8000`) and open `http://localhost:8000/demos/`: the pages load
`/dist/` and `/src/` by absolute path.

**Commands** (npm)
- `npm run build`: empty `dist/` (`npm run clean`), then compile `src/` to `dist/` (ESM + declarations)
  via `tsconfig.build.json`; tests excluded. Source maps embed their sources (`src/` isn't
  published), and there are no declaration maps.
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
- `npm run build:cdn`: build, then write the no-build files to `dist/cdn/` (`scripts/build-cdn.mjs`);
  `npm run check:cdn` loads them in Chromium, Firefox, and WebKit.
- `npm run demos:index`: rewrite `demos/index.html`, the list of every `demos/*-example.html`
  page (`scripts/demos-index.mjs`); run it after adding a test page.
- `npm run build:types`: generate the framework typings (`dist/types/`) and editor data from
  `custom-elements.json` (`scripts/build-types.mjs`); `npm run check:types` compiles
  `type-tests/` against React, Preact, Solid, Vue, and Svelte's own types.
- `npm run check:package`: after `build:cdn` and `build:types`, pack the tarball and check it: publint,
  arethetypeswrong (ESM), its contents, and an empty project that imports, type-checks, and bundles
  it (`scripts/check-package.mjs`).

## 3. Accessibility requirements

1. **APG first.** Each component names the APG pattern it implements and links it in
   `<name>.spec.md`. Deviations must be listed there with a reason. A component with no APG
   pattern (Card, Comparison, Random Content) links the patterns its parts follow (Card: Link,
   Feed; Comparison: Slider; Random Content: Carousel's rotation control) and lists what it does
   not do instead.
2. **Native before ARIA.** Use a native element when one provides the semantics.
   Add ARIA only for states or roles HTML cannot express.
3. **Semantics placement rule.**
   - Native element exists: render it in the shadow root; forward the accessible name to it.
     When the author's own element must stay in the light DOM, wrap it instead and write only what
     the spec approves onto it: Table's `<table>` (the parser drops rows inside a custom element)
     and Link's `<a>` (a shadow `<a>` isn't in `document.links` and isn't a link without
     JavaScript; section 5, Table and Link rows).
   - No native element: set the role and states on the host with `ElementInternals`
     (`internals.role`, `internals.ariaChecked`, ...). Never sprout `role`/`aria-*` attributes on the host.
   - Composite widget whose ARIA relationships must stay in one tree (a combobox with
     `aria-activedescendant`), or whose host must hold children that can't sit inside its role (a
     treegrid row holding its child rows, since a row can't contain rows): render the widget's
     ARIA elements in the shadow root, with `role`/`aria-*` on those shadow elements, never on the
     host (section 5, Combobox and Treegrid rows).
     Its options may stay the author's light-DOM elements (each with its role in its own
     `ElementInternals`) when they hold markup a mirror can't copy: the shadow combobox points at the
     active one with `ariaActiveDescendantElement`, which may reference an ancestor tree (Command
     Palette, command-palette.spec.md decision C; the property exists in all three engines and
     Chromium's tree resolves it, measured 2026-12-08; Firefox's and WebKit's trees are checked in
     Stage 9, since they can't be read automatically).
   - Elements linked by IDREF (`aria-controls`, `aria-labelledby`, `aria-activedescendant`,
     `aria-describedby`, `<label for>`) must be in the same tree. See `docs/guides/shadow-dom-a11y.md`.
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
   Exception (added 2026-12-05): Random Content's `autoplay` has no built-in pause control; the
   page provides a visible one next to the element, in the same order in the DOM as on screen (WCAG 2.2.2; the examples put it after, below the items), the docs make it a requirement,
   and every autoplay example includes one (random-content.spec.md decision N).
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
- `:host` sets `display` and honors `[hidden]`. Control text inherits the page's font (amended
  2026-12-01): secondary text parts (hints, errors, character counts, tooltip text) read type
  role tokens through component tokens, `--minnow-<component>-<part>-font-size` falling back to
  `--minnow-type-<role>-font-size` (and the same for line height, weight, and letter spacing).
  Field text never goes below 1rem (iOS zoom). Roles and their tokens:
  `docs/text-field-type-variant.plan.md`, section 2.
- Details: `docs/guides/theming.md`.

## 5. Known shadow DOM and cross-browser difficulties

| Pattern | Difficulty | Mitigation |
|---|---|---|
| All | IDREFs cannot cross shadow boundaries | Placement rule (section 3.3); set ARIA element-reflection properties (`ariaDescribedByElements`, ...) from a shared controller; fall back to string props (`label`) |
| All form-associated | Lit renders before reflecting `disabled`, so a `formDisabledCallback` fired by that reflection is dropped and the inner control stays disabled | Do not store the callback argument; compute fieldset-disabled in `willUpdate` with `src/internal/fieldset-disabled.ts`; the callback only calls `requestUpdate()` |
| All (testing) | The accessibility tree cannot be checked automatically: Playwright 1.65 removed `page.accessibility` (the test runner's `a11ySnapshot` fails), and `ariaSnapshot` is computed by Playwright, not the engine. `ariaSnapshot` does not see roles set through `ElementInternals`. axe-core 4.14's `getRole` does return them (measured 2026-11-12 in all three engines), but only for internals stored under the property names `internals`, `_internals`, or `internals_` (or the symbols `internals` / `privateInternals`); stored under any other name, axe sees no role or name and reports a named icon-only button as nameless (found 2026-12-08 in Icon, read from axe's source and measured in all three engines). axe still passes a nameless host-role switch (cause unverified). Keyboard modality in tests: Firefox and WebKit ignore a modifier-only key press, and Firefox decides `:focus-visible` for script focus from how the previous element was focused; `sendMouse` resolves before `pointerenter` is delivered. WebKit: `internals.states.has()` read from a test returned `false` after an asynchronous update while `:state()` matched (found in Copy Button, cause unverified). Chromium's scroll anchoring moves the page when shown content changes size, so `scrollY` can change after a key whose default was canceled (found in Tabs). CDP's `Accessibility.getFullAXTree` doesn't report `aria-current` or `aria-valuetext` at all, even on a plain `<a aria-current="page">` or `<div role="progressbar" aria-valuetext>` (measured 2026-11-29, Breadcrumb and Meter), nor `aria-posinset` or `aria-setsize` on a feed's articles (measured 2026-11-30, Feed), nor `aria-sort` on a table header (measured 2026-11-30, Table). In Playwright's WebKit the arrow keys don't scroll a focused scroller at all, even a plain light-DOM `<div tabindex="0">` (Chromium does; measured 2026-11-30, Table). WebKit doesn't match `:focus-visible` on a native range focused by script, where Chromium and Firefox do (found 2026-12-01 in Comparison) | DOM-level tests plus axe; Chromium's real tree via CDP for name, role, and state (not `aria-current`, `aria-valuetext`, `aria-posinset`, `aria-setsize`, or `aria-sort`: assert the attribute in the DOM, or the `ElementInternals` value, and confirm the announcement in Stage 9); Firefox and WebKit trees checked in Stage 9; a test asserts axe's blind spot so a fix in axe is noticed. A test that waits on real timers (type-ahead's 500ms buffer, feedback cycles) raises its own `this.timeout()` when its waits come near mocha's 2s, since a full three-engine run is slower than a file alone (Menubar's type-ahead test, three 600ms pauses, timed out only in full runs; found 2026-12-02). Simulate keyboard focus with a real `Tab` from a temporary element; wait two frames after `sendMouse`. Aim `sendMouse` at an element's center, not a few pixels in from its corner: Firefox hit-tests the rounded shape, so a larger radius moved the pointer off a disclosure button (found 2026-12-02). Assert custom states with `el.matches(':state(x)')`. Compare strings, numbers, or booleans, never DOM nodes: a failed assertion that prints a node stalls the test file with no report. For "doesn't scroll" checks, assert the key event's `defaultPrevented`, not `scrollY`. A color that eases (a transition) reads as the old value right after a state change: set the component's motion duration to `0s` in tests that read colors; axe run during a fade-in measures text blended with the page (a toast's danger text read 3.85:1; found 2026-12-07 in Toast), so run it with motion at `0s` too. Firefox's `input.autocomplete` property reads `''` for address tokens such as `address-level2`: assert the attribute (found in Input). Firefox moves a native range by dragging only in the foreground tab; a full run puts test files in side-by-side tabs, so a drag test skips only when the drag never committed (no `change`): there the range doesn't move, or moves a little, and sometimes `pointerdown` doesn't arrive (passes alone and with `--concurrency 1`; found in Slider and Multi-Thumb Slider). `getComputedStyle()` can't read engine pseudo-elements such as `::-webkit-slider-thumb`: check what is drawn on them (a thumb's focus ring) in screenshots, and test what the element itself shows (found in Multi-Thumb Slider). Load `tokens.css` for the whole test file when sizes come from tokens: without it a component can have no size, and pointer tests miss. WebKit has no `forced-color-adjust` (computed `''`): check the property only where `CSS.supports()` says it exists. `requestSubmit()` on an invalid form makes Firefox show its validation bubble, which stays and takes the next mouse click in a later test: use `form.checkValidity()`, which fires the same `invalid` events without it (found in Spinbutton). CDP reports `valuemin=0 valuemax=0` for a spinbutton with no limits (a native number field or an ARIA one): assert the attributes are absent and confirm what is read in Stage 9. Arrow-key scrolling: assert parity with a native focused scroller in the same engine, and check Safari in Stage 9. A focus ring drawn from a range's `:focus-visible`: assert parity with a native range focused the same way in the same engine |
| All (testing, shadow stylesheet media) | In Playwright's WebKit, a component's shared (constructable) stylesheet whose shadow roots have all been disconnected keeps its old media-query result when the emulated media changes, so an element created afterwards is styled for the old media (a `prefers-reduced-motion` block inside the component); Chromium and Firefox re-evaluate. `matchMedia()` doesn't refresh it (measured 2026-12-02, found in Progress) | A test file that emulates media for rules inside a component's own styles keeps one instance connected for the whole file. Whether Safari does the same when a person changes the setting with no instance on the page is a Stage 9 check |
| All (testing, Linux) | CI runs the tests in Playwright's Linux builds (`ubuntu-latest`), which differ from macOS: WebKit draws a native `<button>` in a dark color scheme as white on `#c0c0c0` (1.81:1), so axe fails dark-theme tests whose filler content is a plain button; WebKit flips a capped anchored list above its anchor near the viewport bottom (the macOS `position-try-order` defect is absent), and its user agent still says Macintosh; an element's box can be fractional (110.66px) while `scrollWidth` is a whole number (111); axe over many states takes about 3s in WebKit. None of it showed on macOS, because CI stopped at Lint until 2026-12-06 (measured in `mcr.microsoft.com/playwright:v1.65.0-noble`, 2026-12-06) | Style filler buttons in dark-theme tests from tokens (`FILLER_BUTTONS` in the Card, Dialog, and Alert Dialog tests); a test asserting an engine defect accepts the fixed behavior where the Linux build has it, since the user agent can't tell them apart; compare a box with `scrollWidth` after `Math.ceil()`; a test that runs axe over many states raises its own `this.timeout()`. Reproduce CI failures in that Docker image before changing a component |
| Button (sizes) | `font: inherit` on the inner `<button>` also inherits the page's line height, which a native button resets: on the docs site (1.65) `size="xs"` was 30px, not 24px, and `s` 33px; the size tests passed because the test page has a normal line height (found 2026-12-05) | The label's line height is `--minnow-button-line-height`, falling back to `--minnow-type-label-md-line-height` (1.25); `xs` has no block padding. Size tests run under `line-height: 2`. Components that reuse Button's styles (Menu Button) get the same |
| Button | Shadow `<button>` cannot submit the host's form; no implicit (Enter) submission | Form-associated host calls `form.requestSubmit()`; text-entry components handle Enter themselves |
| Button, Copy Button, Menu Button | The action ran in the inner `<button>`'s own `click` listener, before any page listener, so `preventDefault()` on `click` didn't cancel the toggle or submit; a click aimed at the host (`el.click()`, `<label for>`) never reached the inner button, so it did nothing (found 2026-12-05) | The action runs from a one-time `window` `click` listener (synchronous, so `click()` has acted when it returns) and only if the click wasn't canceled; a click whose propagation was stopped is settled by a timer after dispatch and still acts, as natively. A capture listener forwards host-targeted clicks to the inner button (Checkbox's rule). Page `click` listeners read the state before the action. Shared in `src/internal/activation.ts` (Tabs selects through `actAfterClick()` too, tabs.spec.md decision I); Copy Button's late (stopped-click) write may be refused by Safari and shows the error state. Pagination's links use it too: a stopped click settles after the browser has started following the link, which can no longer be canceled, so it chooses nothing (`event.eventPhase === Event.NONE`; found 2026-12-08) |
| Button | Native invoker and `form*` attributes (`popovertarget`, `commandfor`, `formaction`, ...) do nothing on a shadow `<button>`; `SubmitEvent.submitter` is `null` | Not supported; documented as a limit. `src/internal/form-actions.ts` sets the form value around `requestSubmit()` so `name=value` is still sent |
| Button, button-based widgets | WebKit (Safari defaults) leaves buttons out of the Tab order and does not focus them on click or `<label>` activation | Match native `<button>`; tests compare with a native button in the same engine instead of asserting focus; docs and screen reader scripts note the Safari setting |
| Checkbox | Label association and form participation | Native `<input type="checkbox">` in the shadow root (section 3.3), wrapped in a shadow `<label>` around the default slot; host is form-associated (a labelable element); the `label` attribute is the label slot's fallback text, so it names the inner input through the same shadow `<label>` (an `aria-label` on the host is not forwarded, and axe reports the input unnamed); an external `<label for>` focuses and, through host click forwarding, toggles, but does not name the inner input until Reference Target ships; verify naming in each screen reader |
| Checkbox, Switch | Native `change` is not composed, so the inner control's `change` stops at the shadow root; Switch has no inner control to emit events at all | Host dispatches a native-shaped `change` (`Event`, bubbles, not composed) after each user toggle. Checkbox's composed `input` passes through from its inner input; Switch dispatches `input` (bubbles, composed) itself, before `change` |
| Checkbox | Clicks aimed at the host (external `<label for>`, `host.click()`) never reach the inner control; a click on text in a shadow `<label>` reaches host listeners twice | A capture listener on the host forwards host-targeted clicks to the inner control; the shadow `<label>` stops its own click so the host sees one. Capture listeners on ancestors still see the original host-targeted click (documented limitation). Not needed for Switch, where the host is the control |
| Checkbox | The native control toggles before click listeners run, so host properties synced afterwards are stale during the click, and a re-render then can undo the toggle | Host `checked` / `indeterminate` read the inner input unless a code change is waiting to render; a canceled click restores both natively |
| Checkbox | Enter on a native checkbox submits its form in Firefox only; a shadow checkbox has no form owner | No Enter action (APG); documented as a difference from native in Firefox |
| Switch | No cross-browser native switch (`<input switch>` is Safari-only); label association and form participation | Role and states on the host via `ElementInternals`; host `tabindex` managed by Minnow; Space and Enter dispatch `click`, which toggles. Form-associated, so an external `<label for>` names and activates it, and author `aria-*` on the host (including `aria-describedby`) apply to the switch. Shares checked state with Checkbox (`checked-state.ts`); validity from a hidden native checkbox, anchored to the host with `validationAnchor()`. Verify naming and the switch role in each screen reader |
| Form-associated hosts (Switch, Select) | Chromium exposes a form-associated host (for Select, the generic host) as invalid from its validity before any interaction (HTML-AAM forbids this for native controls) | Set `internals.ariaInvalid` to `'false'` until the control is user-invalid (after a user toggle or a submit attempt) |
| Host-role controls (Switch) | WebKit keeps focus on a host whose `tabindex` is removed, unlike a native control being disabled | Blur the host when it becomes disabled while focused (match native) |
| Host-role controls (Switch) | WebKit focuses a `tabindex` host on click and `<label for>`, and keeps it in the Tab order, where Safari's defaults neither focus nor tab to a native checkbox | Keep the host focusable and in the Tab order so keyboard users always have a route (WCAG 2.1.1); documented; tests assert native parity in Chromium and Firefox and the difference in WebKit |
| Switch | Toggling happens in the host's own `click` listener, so page `click` listeners on the switch run after `input` and `change`, and canceling `click` there does not revert the toggle | Documented as known differences from a native checkbox; tests assert the order and the cancellation rule |
| Tabs, Accordion | `aria-controls` / `aria-labelledby` between tab and panel | Tab and panel are light-DOM siblings with host roles; parent links them with `internals.ariaControlsElements` / `ariaLabelledByElements` (no IDs; supported in Chromium, Firefox, and WebKit, measured 2026-11-29). Accordion composes Disclosure: the header `<button>` and the panel container are both in the disclosure's shadow root (content slotted), so `aria-controls`, and an optional `region` labeled by the button, are same-tree IDs with no element reflection; panel `region` labeling is optional per APG |
| Disclosure | Native `<details>` / `<summary>`: `summary` has no ARIA role (VoiceOver: "disclosure triangle"), cannot sit inside a heading (Accordion needs a button in a heading), and `toggle` is asynchronous and fires for script changes | A shadow `<button aria-expanded aria-controls>`; Minnow's open contract (section 6) instead of `toggle`; docs recommend native `<details>` when none of this matters |
| Disclosure | Find-in-page with `hidden="until-found"` through a shadow boundary. `window.find()` does not reveal even native closed content in Chromium or WebKit, so only Firefox can be tested automatically; Safari's support is partial (no scroll to the match) | The shadow content container uses `hidden="until-found"`; `beforematch` (verified in Firefox to fire on the shadow container) opens it through the open contract. Tests assert parity with native `<details>` per engine; Ctrl+F in Chrome and Safari is a Stage 9 manual check |
| Open-state components | Lit renders asynchronously, so events "after render" would come a microtask later than the user action; closing hidden content with focus inside drops focus to `<body>` | `requestOpen()` flushes the render with `performUpdate()` before dispatching `minnow-open` / `minnow-close`; detect focus inside the content in `willUpdate` (before it is hidden) and focus the documented target in `updated` |
| All (docs tooling) | The manifest analyzer records an unnamed event when `dispatchEvent` builds the name at run time, and a public `role` field for `x.role =` in a constructor; its module order varies between runs, so an unchanged API could produce a different `custom-elements.json` (found 2026-11-29); a subclass lists every member it inherits, used or not, with the base's description (Command Palette listed Dialog's `close-label` and `no-close-button`, and a `label` description about a heading; found 2026-12-08) | Dispatch through a module-level helper and document events with `@fires`; set `ElementInternals` roles in a module-level function; `custom-elements-manifest.config.js` sorts modules by path, so the same sources always give the same file. `@omit <name> …` in a class's JSDoc drops inherited attributes and members it doesn't use (the config's `omitInherited` plugin), and a redeclared property takes the subclass's own description. The docs site's example frame lays examples out in a row that shrinks them to fit, so an example that should fill the width (a Window Splitter) puts `mn-width--full` on its box (found 2026-11-30). The site's page sync assumes an entry's element is `minnow-<name>`; an entry whose element differs sets `tag` (Tree view: `minnow-tree`), and a sub-element's API goes in its own `## API: minnow-<tag>` section, which the sync generates from the manifest (an `###` table inside `## API` is dropped on the site; found 2026-11-30). JSDoc's contributor notes (decisions, amendments, spec and CLAUDE.md references, stages, "measured") reached the site's API tables and editor hovers, and a `@summary` of "<Name>. Spec: <path>" became the hover text (found 2026-12-09): the config's `stripContributorNotes` plugin removes them from the manifest, so put a reference in parentheses where it can be stripped, and write the text around it for readers |
| All (event typing) | `HTMLElementEventMap` takes one entry per event name, but some names are shared with different details (`minnow-select`: Tabs, Menu Button, Carousel, Combobox, Tree view, Treegrid, and Command Palette; `minnow-activate`: Tree view and Treegrid; `minnow-close`: Disclosure and Dialog) | The first component declares the map entry; later ones export their detail type only, and tests cast through `unknown` |
| All (slotted content) | `slotchange` fires after the first render, so state read from it is wrong during that render: a dialog inserted and opened in one task had a hidden footer and no name | Read slot content from the light-DOM children in `willUpdate`; `slotchange` only requests a render (dialog base). Audited 2026-11-29: Button, Card, Copy Button, Alert, and Select are right by the first paint, which runs after both microtasks |
| All (child upgrade order) | Markup inserted in one go connects a parent before its children upgrade, so `instanceof` lookups in `connectedCallback` find none (Tabs' `selectedIndex` was -1; Accordion's `exclusive` and `heading-level` weren't applied) | Call `customElements.upgrade(this)` at the start of `connectedCallback` in parents that read their children there |
| All (focusing slotted components) | A slotted Lit component inserted in the same task hasn't rendered its inner control, so focusing it fails (a footer `minnow-button` in a dialog) | The dialog base waits for unrendered candidates' `updateComplete` and tries once more, unless focus has moved on |
| All (delegated focus) | With `delegatesFocus`, `focus()` and a `<label for>` on the host focus the first focusable element in the shadow root, including one with `tabindex="-1"`: Spinbutton's − button came before its input (found 2026-11-30). In Chromium and Firefox a click on non-focusable shadow content (a legend, a hint) also focuses that first element, where a native fieldset focuses nothing (measured in Radio Group) | Put the main control first among the shadow root's focusable elements in DOM order; draw side controls in place with CSS `order`; test `focus()` and a `<label for>`. When the target depends on state (Radio Group: the checked radio), don't use `delegatesFocus`: override `focus()`, and focus the target from a click aimed at the host |
| All (reflected properties) | A reflected property whose initial value is `null` (not `undefined`) queues a reflection in the constructor; when the author's attribute is then applied, the update writes the property back, rewriting the attribute as typed (`value="2.50"` became `"2.5"`; found in Spinbutton) | Store `undefined` until set (an accessor returning `null` for it), so the first render has nothing to reflect. A non-null default (a string or enum) uses Lit's `useDefault: true`, which neither reflects the default nor rewrites an author's attribute, and restores the default when the attribute is removed: Button's `type="button" value="" variant="default" size="m"` and every form control's `name=""` were written onto hosts nobody had set them on, and an unknown `variant="ghost"` was rewritten to `"default"`. A hand-written accessor alone doesn't help: Lit 3.3 marks a wrapped accessor changed on the first update whenever its getter returns something other than `undefined`, so it reflects (found 2026-12-05). Removing a string attribute sets its property to `null`, not `undefined` (Lit's default converter), so code testing `!== undefined` treats a removed `name` or `src` as set: Icon drew a built-in called "null" and fetched the URL "null". An optional string property whose absence matters reads a removed attribute as `undefined` through a converter (`fromAttribute: (v) => v ?? undefined`; found 2026-12-08 in Icon) |
| All (scrolling regions) | A part that scrolls (`overflow: auto`) with nothing focusable inside can't be scrolled from the keyboard in Safari, which doesn't make scrollers focusable (Chromium and Firefox do), and axe reports it (`scrollable-region-focusable`); found in Window Splitter's panes | While the part overflows and holds nothing focusable (counting hosts that delegate focus), give it `tabindex="0"` and a focus ring; remove it when it stops overflowing, gains a focusable element, or is hidden. Re-check with a `ResizeObserver` on the part and its slotted content. Shared in `src/internal/scroll-region.ts` (Window Splitter's panes, Table's scroll container); Table also makes the part a `region` named by the table's caption while it is a stop |
| All (pointer capture) | `setPointerCapture()` throws `NotFoundError` for a pointer that isn't active, such as a `pointerdown` made by script; an unguarded call ends the handler (found in Window Splitter) | Guard the call; the drag still follows moves over the element without capture |
| All (visually hidden native controls) | WebKit's native appearance keeps a form control such as `<meter>` larger than the 1px visually-hidden box (found in Meter) | Add `appearance: none` and zero margin, padding, and border to the visually-hidden rule for native controls; Copy Button's status region is text and doesn't need it |
| All (inline-size containers) | `container-type: inline-size` on a host gives it no width of its own, so a shrink-to-fit parent (a centered flex column, an inline-block) draws it 0px wide; File Upload's form on the docs site collapsed and its error wrapped one letter per line (found 2026-12-05) | A host that is its own size container sets `min-inline-size: min(<component token> → <size token>, 100%)`, as Meter's track does; test it in a centered flex column and in a container narrower than the minimum |
| Utilities (`mn-defined`) | In WebKit under Playwright, a custom element inside `mn-defined` (`:where(.mn-defined) :not(:defined)`) that was inserted through the `@open-wc/testing` fixture's wrapper stayed `visibility: hidden` after it was defined, even two frames later. The same markup in `<body>`, a template clone, a Lit render, and an `innerHTML` insertion all updated (measured 2026-11-29; cause unverified) | The FOUCE test inserts into `<body>` and removes the element afterwards; Safari is checked by hand in Stage 9 (utilities.spec.md, Build results) |
| Dialog | Focus trap, inertness, naming from slotted heading | Wrap native `<dialog>` + `showModal()`; name via `label` prop or element reflection; test initial focus with slotted content |
| Alert Dialog | `role="alertdialog"` on a native `<dialog>`; sharing Dialog's behavior without `light-dismiss` | Allowed by ARIA in HTML; Chromium exposes a modal alertdialog with the slotted message as its description (CDP 2026-11-29). Dialog's behavior lives in `src/components/dialog/dialog-base.ts` (internal); both elements extend it through protected hooks |
| Meter | A drawn bar has no intrinsic width (a native `<meter>` has one), so in a shrink-to-fit container (a flex row) the meter collapsed to its label; a long value text squeezed the bar | The track has a minimum width, `--minnow-meter-min-inline-size` → `--minnow-size-meter` (10rem); the value text's column is `fit-content(40%)` and wraps |
| Progress | ARIA requires a `progressbar` name, yet axe passes a nameless native `<progress>` (it flags only a nameless `role="progressbar"`); author `aria-valuenow` / `aria-valuemin` / `aria-valuemax` on a native `<progress>` override its own values in Chromium's tree, with no axe report; an indeterminate bar has no value and must expose none; each engine draws and animates its own indeterminate bar, and the page can't control that motion (measured 2026-12-02) | A native `<progress>` in the shadow root, visually hidden (Meter's rule), with `value` written only while determinate and no `aria-value*`; named by the label, else the locale's `loading` term; a test asserts axe's blind spot. The drawn bar or SVG ring animates from `--minnow-motion-duration-loop`, which reduced motion doesn't zero: the component swaps the movement for an opacity fade (docs/guides/theming.md, section 5). A region's `aria-describedby` pointing at the host reads the label and value text in Chromium ("Uploading 3 of 10 files"), where a native `<progress>` gives only its value |
| Slider | A native `<input type="range">` (kept so touch screen readers can adjust it; APG warns that an ARIA slider may not be): Page Up / Page Down move one step in Chromium, Firefox, and WebKit; Right Arrow increases in WebKit in right-to-left (decreases in Chromium and Firefox) and, in a vertical range, increases in Chromium and decreases in Firefox and WebKit (measured); the track and thumb exist only as engine pseudo-elements, and only Firefox has a fill pseudo-element; Chromium puts a vertical range's track at the block start of its box; with Safari's defaults a range is not a Tab stop and is not focused by a click (like a button); after script sets a range's value, Firefox fires a native `change` with no `input` on the next key that changes nothing (found 2026-11-30) | Minnow handles Page Up / Page Down (`page-step`, default a tenth of the range) and Left / Right (they follow the track: Right decreases in right-to-left, increases when vertical), sets the native input, and fires its native `input` and `change`; `appearance: none` with the track and thumb drawn through `::-webkit-slider-*` and `::-moz-range-*`, and the fill a gradient stopping at the thumb's center from a `--_fill` fraction; a block-start margin centers the vertical track (the thumb's horizontal centering rule already applies, the block axis being horizontal); tests compare Tab and click focus with a native range in the same engine; the host passes `change` on only after an `input`. Range math and key rules (`rangeKeyDelta()`) in `src/internal/range.ts`, shared with Multi-Thumb Slider and tested against a native range |
| Multi-Thumb Slider | Two native ranges stacked on one track: APG wants each thumb's bounds to follow the other's value, but changing a range's `min` / `max` rescales its track, so its thumb would jump; only one input can take a pointer at each point, so pressing the track away from a thumb does nothing; when the thumbs hold the same value, the top input's thumb is grabbed and its bounds may stop it moving the way the user drags; after a range's `max` is lowered below its value and raised again, WebKit restores the `value` attribute where Chromium and Firefox keep the clamped value (measured 2026-11-30) | Each input is sized to its own sub-range (the low one from the track start to the high value minus the gap, the high one from the low value plus the gap to the end), so its thumb sits where it would on the whole track and the native bounds stop it at the other thumb; the inputs take no pointer events and their thumbs do; Minnow handles a press away from a lone thumb: the nearer thumb moves there and drags, and where both thumbs are under the pointer the first movement picks one (toward the minimum, the low thumb); every bounds change sets each input's `value` property. Shared range code with Slider |
| Tooltip | `aria-describedby` from trigger to tooltip; top-layer positioning; a description that resolves while closed | Host has role `tooltip` (ElementInternals) and is `display: none` while closed (a hidden element referenced directly still gives its text; hiding only the inner popover gave an empty description in Chromium). The description controller links it. Shadow `popover="manual"` placed by the anchored popup. Escape: a document capture `keydown` listener exists only while open, stops the event (a modal `<dialog>` stays open), and is not cancelable (section 6 exception). `:focus-visible` decides keyboard focus. A trigger's host can be wider than its control (a flex column stretches it; a label sits above a field), so the tooltip anchors to the one element it describes when that has a box, else to the trigger (found 2026-12-08 on an icon-only Menu Button) |
| Popover | A shadow `<dialog>` shown with `showPopover()` takes focus at once in all three engines (the dialog focusing steps), even from code, and Chromium exposes it as modal (`modal=true`) though nothing else is inert, as for a light-DOM `<dialog popover>`, manual or auto. Chromium and Firefox put a popover shown with `showPopover({ source })` right after its source in the Tab order, slotted content included; WebKit does so only for light-DOM content and keeps DOM order for slotted content. The trigger's `aria-expanded` and `aria-controls` must sit on its focusable element, which may be inside a Minnow component's shadow root or be the author's own native button (measured 2026-12-07) | The panel is a shadow `<div role="dialog" popover="manual">` (popover.spec.md amendment C1): it takes no focus on show and is exposed as non-modal. Docs place the popover right after its trigger, so the Tab order is right in WebKit too; a test compares it with a plain shadow popover shown with the same source, so a WebKit fix is noticed. The trigger's element comes from the `[ariaTarget]()` hook (renamed from `descriptionTarget`, decision G), `aria-controls` by element reflection, appended and removed by entry; `aria-expanded` is written onto an author's native button as an approved exception, left alone with a warning when the author already wrote one, and removed only if Minnow wrote it. Focus leaving closes it only for a `focusout` whose `relatedTarget` is outside the panel and the trigger (null is left to the press-outside rule). A centered (`anchor-center`) panel that would cross the viewport's edge is shifted back inside, flush with the edge, in all three engines (measured 2026-12-07); `inset-inline: var(--minnow-space-4)` on the position area's cross axis (`inset-block` for inline placements) keeps it 16px inside (amendment V1) |
| Description controller (all components) | Setting `ariaDescribedByElements` replaces existing descriptions and empties an author's `aria-describedby` string attribute; references may only point to the same tree or an ancestor tree; Chromium does not fall back to `ariaDescription` when a reference resolves to nothing | `src/internal/describedby-controller.ts`: read the current list, append, remove only its own entry. Set on the trigger's inner element (a `[ariaTarget]()` hook in Button, Checkbox, and Select), pointing outward; the hook may return several elements (Multi-Thumb Slider: both thumbs), and Tooltip adds itself to and removes itself from each. The described element must be in the trigger host's tree or an ancestor. `ariaDescription` only where reflection is missing |
| Anchored popups (Tooltip, Select, Menu Button, Menubar, Combobox) | `anchor-name` is tree-scoped; logical `position-area` keywords resolve against the top layer's containing block; Firefox mirrors a popover that is RTL in an LTR document; Firefox and Safari ignore `position-visibility: anchors-visible` for an anchor clipped by a scroll container; WebKit ignores `position-try-order`, so a capped list near the viewport bottom opens squeezed below; `position-try-order: most-block-size` opens a list on the side with more room even when it fits below (found in Menu Button) | `src/internal/anchored-popup.ts`: implicit anchor (`showPopover({ source })`, `position-anchor: auto`), `self-*` keywords, opt-in list rules (`data-align`, `data-match-anchor-width`, `data-scroll`). The three engine defects are known (no JavaScript positioning, Select decision J); tests assert them so a fix is noticed. Menu Button defaults its height to the space available (`100dvh` capped by the popup), not the 20rem popup token. Menubar's menus are themselves popovers (`popover="manual"` on `minnow-menu`), so the same rules sit under `:host`, with the side placement as a custom state; in Firefox a right-to-left submenu is mirrored off-screen (found 2026-11-30) |
| Menu Button | Roving focus across slotted items; `activeElement` retargeting; an item's action (opening a dialog) runs while focus is on an item about to be hidden, so the dialog would restore focus to it; a host bubble listener for `minnow-select` runs before page listeners on the same host; Tab from an item in a top-layer menu | Items are light-DOM hosts with `tabindex="-1"`, focused by script; `deepActiveElement()`. A capture `click` listener on the host closes the menu and focuses the button before the item's listeners run; the choice (a checkbox or radio item's `checked`, then `minnow-select`) runs through `chooseAfterClick()` (`src/internal/menu-activation.ts`, on the Button click row's `actAfterClick()`), so a canceled `click` chooses nothing and a stopped one is chosen just after it (found 2026-12-05; Menubar shares it). The host is form-associated with no value, so a `<fieldset disabled>` disables it and `el.click()` / `<label for>` open it, as a native button. Tab: focus the button, then let Tab's default run (measured in all three engines) |
| Select | Naming and description through the shadow root: an external `<label for>` focuses but does not name; author `aria-label` / `aria-describedby` on the host are not forwarded | Shadow `<label>` around the `label` slot referenced by `aria-labelledby` (Chromium names it from the slotted text, measured via CDP); the `label` attribute is the `label` slot's fallback text, in the same `<label>`; `<minnow-tooltip>` describes it through the `[ariaTarget]()` hook |
| Select | No visible native control to supply validity and anchor the browser's message | Hidden native `<select>` as `validationTarget()`; `validationAnchor()` returns the combobox |
| Select | APG commit rules: focus leaving commits the active option; the HTML pick algorithm would fire events when the current option is re-picked; the custom list replaces the platform picker on touch | Commit on focus loss (decision K; hover never moves the active option); `input` / `change` only when the value changes (G); custom list everywhere until Firefox ships customizable select (M); touch checked in Stage 9 |
| Select | Escape inside a modal `<dialog>`; with a `<minnow-tooltip>` on the select both listen for Escape | Consume Escape only while the list is open (tested: the dialog stays open). With a tooltip, the first Escape closes the tooltip, the second the list (documented, tested) |
| Open-state components (Select) | Cancelable `minnow-before-close` cannot be honored when focus is already leaving; code could open a disabled control; `input` / `change` must come before `minnow-close` | `requestOpen(next, false, afterApply)`: not cancelable for Tab and focus loss; `afterApply` commits and fires `input` / `change` before the after-event. Opening while disabled keeps `open` false |
| Combobox | `aria-activedescendant` from input to options; uneven screen reader support. A native `<input list>` resolves its `<datalist>` inside a shadow root in all three engines, and Chromium exposes it as a combobox with no `aria-expanded`; its picker can't be styled and its keys differ (headless runs disagreed: WebKit picked an option on Down + Enter, Chromium and Firefox submitted; measured 2026-11-30). Inline completion must never run while an IME composes, nor after a deletion. A page that filters on a server sends options after the `input` event, so the list was computed before they arrived. A shadow input's `restrict` check has no native constraint to use. The open contract renders and runs `afterApply` before `minnow-close`, so a choice's events come before it (found 2026-11-30) | Input and listbox render in the same shadow root; options mirrored from light-DOM data elements; moving the active option shared with Select and Listbox (`src/internal/listbox-model.ts`); extra screen reader matrix. The field is Input's text field (`TextFieldMixin`, label, hint, error, implicit submission), with the combobox role on the native input. Completion runs only for an `insert` `inputType` with the caret at the end, and waits for `compositionend`. Options that change while the user is typing open or close the list as typing would. `restrict` sets `badInput` through `internals.setValidity()` after the shared sync, so other errors win. A choice fires `input`, `change`, then `minnow-select`, then `minnow-close` (as Select). Escape on an open list is consumed with `stopPropagation` (as Select); clearing a closed field only with `preventDefault` (as Input). The results status uses Copy Button's live-region rule, a second after typing stops, with a `statusTick` test hook |
| Input | A shadow `<input>` has no form owner, so Enter submits nothing (measured in Chromium, Firefox, and WebKit); Escape clears `type="search"` in Chromium and Firefox but not WebKit (measured); Chromium and WebKit draw their own search ×, and Edge its own show-password button; browser autofill and password managers may not reach a field in a shadow root (unverified) | Enter follows HTML implicit submission (the default button, counting `<minnow-button type="submit">`, else submit when it is the only field that blocks implicit submission, counting Input and Spinbutton but not Textarea, as natively; shared in `src/internal/text-field.ts`), decided by a one-time `window` keydown listener so a page's `preventDefault()` or `stopPropagation()` still wins, and never while composing; Input clears search fields on Escape in every engine and consumes Escape only when there is text to clear (so a dialog still closes); the engine buttons are hidden; autofill is checked in Stage 9 against a native baseline, and the docs recommend a native `<input>` for sign-in forms until it passes |
| Spinbutton | A native `<input type="number">` ignores Home, End, Page Up, and Page Down (measured in Chromium, Firefox, and WebKit); Chromium steps a focused number field on the mouse wheel, so scrolling the page over it changes the number; letters and commas are dropped as typed in Chromium and WebKit but kept by Firefox, whose value is then `''` with `badInput`; the engines' spin arrows are small, unnamed, and differ | Minnow handles Home / End (only with that limit; Shift and no limit stay text keys) and the Page keys, then fires `input` and `change` on the field; named − / + shadow buttons (`tabindex="-1"`, `aria-disabled` at a limit) replace the engine arrows; the field is read-only for the one wheel event (canceling the event would also stop the page scrolling; measured); typing is left to each engine and documented. The field, label, hint, error, and Enter come from the text field shared with Input (`src/internal/text-field.ts`) |
| Textarea | `maxlength` counts UTF-16 code units, so an emoji counts two; `wrap="hard"` line breaks are added only when the browser submits a native textarea itself (Firefox also drops trailing spaces; measured 2026-12-01); a native textarea in a form doesn't block implicit submission; `field-sizing: content` grows without limit, and CSS can't take the smaller of a length and `none`; a visible count such as "10 / 40" is drawn "40 / 10" in right-to-left by the bidi algorithm; a count read as "10 slash 40"; announcing on every keystroke is noise (found 2026-12-01) | The shared text field (`src/internal/text-field.ts`) takes a `<textarea>` (`nativeField`; `fieldInput` stays the single-line `<input>`), adds description elements between the hint and the error through `extraDescription()`, and lets a component override `blocksImplicitSubmission` (Textarea: `false`). The count is in code units, as `maxlength` (documented); `wrap="hard"` is not supported (documented; use a native textarea). Rows are `calc(rows * 1lh)` on a content-box textarea, growing with `field-sizing: content` up to `max-rows` lines; `--minnow-textarea-max-block-size` applies only without `max-rows`. The visible count is `aria-hidden` and `dir="ltr"` (a `countFormatter`'s text keeps the page's direction); the field is described by a visually hidden "10 of 40 characters"; a polite status says what's left a second after typing pauses with 10% or less left, only while focused (Copy Button's clear-then-set rule; a limit under 10 is announced only at 0). In a toolbar it keeps every key, as a native textarea. Tests that measure lines set a page line height (the field inherits `normal` otherwise) |
| Copy Button | A status live region inside a shadow root may not be announced by every screen reader (Chromium exposes it as a polite, atomic status, measured via CDP 2026-11-29; announcements unverified), and the same message twice may be announced once; Playwright grants clipboard permission in Chromium only; `navigator.clipboard.writeText()` needs a secure context, a user activation, and `clipboard-write` in iframes | Render the `role="status"` region empty before any copy; clear it, then set it one frame later; stub `writeText` in unit tests and check real copying in Stage 9; any clipboard failure shows the error state and fires `minnow-copy-error`. Confirm the announcements in Stage 9 (copy-button.spec.md, Flagged risks) |
| Alert | A live region must exist before its content changes: an alert inserted with its message already inside is generally not announced, and alerts present at page load aren't announced. A live role set through `ElementInternals` must still behave as a live region | Role on the host through `ElementInternals` (`alert`, or `status` with `polite`); Chromium exposes it like a native `role="alert"` (live, atomic; measured via CDP 2026-11-29). An alert connected after load hides its content and reveals it two frames later, so the insertion is announced; one connected while the document is loading is shown at once. `announce()` repeats a message. Tests stub `document.readyState` to cover the loading case. Announcements are confirmed in Stage 9 |
| Card | A whole-card click area needs a pseudo-element on the card's link, but `::slotted()` cannot select descendants, so shadow styles cannot stretch an author's link inside a slotted heading; the stretched area would also cover body text and links | Card stays a plain container: the author's heading and link are light DOM, so the docs give a CSS recipe (stretched `::after` on the heading link, body and actions raised above it); `:host` is `position: relative` so the recipe's area covers the card. Card warns once per page when its content has no heading |
| Feed | Each card's article role and states live in the card's own `ElementInternals`, out of the feed's reach; `MutationObserver` callbacks run in the order the observers were created, so a card moved into a feed created earlier was numbered by the new feed and then released by the old one, losing its article role; an `IntersectionObserver` reports the end in view when the page loads, which would fire `minnow-load` with no user action; Control + End / Home need the nearest focusable element outside the feed across shadow roots; APG requires `aria-busy` never to be left true | A package-internal `feedArticle` symbol on Card (as Breadcrumb's `setImpliedCurrent`) sets the role, position, set size, description, and a `tabindex` it gives back; a feed releases only cards that are not now in another feed; the end watch is armed by the first scroll, wheel, or touch move; Control + End / Home walk document order, counting hosts that delegate focus; `aria-busy` is set only inside `updateArticles()`, cleared in `finally` |
| Window Splitter | No native element and no APG example: a focusable `separator` is the widget; ARIA gives a value only to a focusable separator, so a disabled one (no `tabindex`) loses its value in Chromium's tree; a collapsed pane hidden in a grid moves the other items into its track; the arrows move the splitter on screen, so whether a key grows the primary pane depends on its side and the writing direction (measured 2026-11-30) | A shadow `<div role="separator" tabindex="0">` between two pane slots (the composite branch of section 3.3), named and linked to the primary pane by element reflection; disabled is `aria-disabled` and no `tabindex`; the grid uses named areas so a hidden pane leaves its place empty; the key direction comes from the primary pane's side and the computed direction, tested in all four combinations; a click without a drag collapses and restores the pane (WCAG 2.5.7) |
| Comparison | No APG pattern and no native element: the control is a range over a picture, and its thumb must sit exactly on the divider, but a range puts its thumb's center at `thumb / 2 + (100% − thumb) × value`; in a `writing-mode: vertical-lr` range, logical insets follow the range's own writing mode, so `inset-inline` is its top and bottom (a vertical range's overhang went sideways; found 2026-12-01); a vertical range increases downward, where APG's Up Arrow increases; `clip-path: inset()` has no logical form; the range is invisible, so its focus ring must be drawn elsewhere | A native `<input type="range">` (0–100, step 1) in the shadow root, transparent over the whole frame (branch A of section 3.3, as Slider), overhanging the frame by half a thumb at each end so the thumb's center is the divider at every value; the vertical range swaps its insets; Minnow handles the Page keys and Left / Right through `rangeKeyDelta()`, and Up / Down when vertical, so the divider moves the way the arrow points (comparison.spec.md, deviations); right-to-left and vertical each have their own `inset()` rule; the range comes before the divider in the shadow root, so `[part='input']:focus-visible + [part='divider']` draws the ring on the handle. `input` passes through from the range and `change` is re-dispatched on the host only after an `input` (Slider's rule) |
| Radio Group | Native radios group only within one tree: radios each in their own shadow root don't uncheck each other, share no arrow keys or Tab stop, and aren't submitted (measured in all three engines). Native radios differ by engine: WebKit doesn't wrap the arrows, doesn't flip Left / Right in right-to-left, and moves with Control, Alt, or Meta + arrow, which Chromium and Firefox ignore; Enter on a radio clicks the form's submit button in all three. A `<fieldset>` (`group`) can't carry `aria-required` or `aria-invalid` (measured 2026-11-30) | The group renders every native radio in its own shadow `<fieldset role="radiogroup">` and shows each light-DOM `<minnow-radio>` (no shadow root) in its radio's `<label>` by manual slot assignment, so no `slot` attributes are written on the author's elements; Minnow handles the plain arrows in every engine (wrap, skip disabled, follow the direction) by focusing the target and calling its `click()`, so `click`, `input`, and `change` fire as natively and a canceled `click` still reverts; modified arrows are left to the engine; Enter clicks the default button through `clickDefaultButton()` and `whenKeyUnhandled()` (`src/internal/text-field.ts`, shared with Input and Spinbutton) |
| All (roving over shadow hosts) | A host with `tabindex="-1"` takes its whole shadow tree out of the Tab order, whether or not it delegates focus, and `host.focus()` still reaches the inner control (measured in all three engines). A host without `delegatesFocus` given `tabindex="0"` is focused itself instead of its inner control; and Chromium drops focus to the body when `tabindex` is removed from such a host while its shadow content has focus (the retargeted active element stops being focusable). Switch writes its own `tabindex="0"` on every render (measured 2026-11-30, found in Toolbar). The same `-1` on a host also takes its slotted light-DOM children out of the Tab order: a treegrid cell with `tabindex="-1"` hid its own buttons from Tab in Chromium and Firefox (found 2026-12-01, Treegrid) | Rove the host's `tabindex` (`0` / `-1`) for hosts that delegate focus and for native controls; for a host that doesn't (Radio Group), rove the `tabindex` of its inner controls and never touch the host's; Switch stops writing its own while a parent manages it. All through the package-internal `toolbarItem` contract (`src/internal/toolbar-item.ts`). A host whose slotted content must stay in the Tab order gets no `tabindex` at all while it isn't the stop (Treegrid's cells holding widgets) |
| Toolbar | Its items are other components, which already use arrow keys: Radio Group all four, Menu Button and Select Up / Down (and Select Home / End), Slider Left / Right; Input and Spinbutton use the caret keys without canceling them, so `defaultPrevented` can't tell the toolbar a text field used a key (measured 2026-11-30). APG wants a radio group inside a toolbar to move without checking and leave Left / Right to the toolbar | Each Minnow control says through its `toolbarItem` hook which keys it keeps (`keeps()`), where focus can rest (`stops()`), and how it is the Tab stop (`setStop()`); controls without the hook keep keys they canceled, and native ones keep their own (a text field's caret away from its edges, a range's arrows, a select's every key). Radio Group's toolbar mode: each radio a stop, the other pair of arrows moves without checking, Enter checks. Menu Button and Select don't open on Up / Down in a vertical toolbar. Keys with a modifier are left alone. The hook also gives Button and Menu Button their quiet look (`:state(in-toolbar)`, only without a `variant`). `overflow="expand"` (2026-12-08): children are placed in the row or the overflow by manual slot assignment, measured in a frame after a `ResizeObserver` on the host and each child reports, since placing them inside the observer's callback resizes the host it observes (a loop error); the separator where the row breaks is assigned to neither slot |
| Menubar | A submenu inside its parent item enters the item's and the menu's accessible names (Chromium: "File File New Open recent…"); hiding a `popover="manual"` menu leaves its open submenus showing; Tab from an item in a top-layer menu leaves focus nowhere (measured in all three engines, as Menu Button found); a menu and its submenus are separate popovers that must stack in order (measured 2026-11-30) | Each `minnow-menu` is the next sibling of its item (APG's structure), labeled by it and controlled from it by element reflection (`submenuLink` hook on the item); opening a menu opens the menus it sits in first, so it stacks above them; closing hides its submenus deepest first, at once; Tab focuses the menubar item and closes every menu before Tab's default runs. One `keydown` listener on the menubar handles every key (keys bubble from the deepest item). Item activation is shared with Menu Button in `src/internal/menu-activation.ts` |
| Carousel | CSS carousels (`::scroll-marker`, `::scroll-button()`, `scroll-marker-group`, `interactivity: inert`) are Chromium-only, and a scroll-snap track keeps off-screen slides in the accessibility tree and Tab order; slides are light-DOM elements that need roles, role descriptions, and names; a tabpanel slide can't be labeled by a tab in the carousel's shadow root (a reference into a shadow tree); APG's two examples disagree on restarting rotation after focus leaves; two user changes in one update both reported the final slide when the event read the index after rendering (measured and found 2026-11-30) | Only the shown slide renders (`display: none` on the others through a custom state); `minnow-carousel-slide` takes its role, role description, and name through its own `ElementInternals` from a package-internal `slideState` hook; a tabpanel slide is named like its tab; the slides sit in an always-present shadow live region (`off` while rotating, `polite` otherwise); rotation stops on focus until the rotation button (the pattern's text); each `minnow-select` captures its slide when the change is made; a `rotationTick` test hook advances rotation without waiting. The timer and pausing are shared with Random Content in `src/internal/rotation.ts` (`focus: 'stop'` here, `'pause'` there) |
| Listbox | A native `<select multiple>` doesn't behave the same across engines: plain arrows replace the selection; moving without selecting is Meta + arrow in Chromium (macOS), Control + arrow in Firefox, and impossible in WebKit; toggling is Meta / Control + Space, and impossible in WebKit; select all is Meta + A in Chromium. Enter on a native listbox clicks the form's default button in Chromium and WebKit, not Firefox. Options inside a `minnow-option-group` notify their parent element, the group, not the listbox. A pointer press focuses the listbox before the click, so resetting the active option on focus scrolled the list away from the clicked option. On macOS, Control + click is a right click in Chromium (a context menu, no `click`). In forced colors, an inset outline at a selected option's edge meets the white Canvas and disappears (measured and found 2026-11-30) | APG's recommended multi-select keys in every engine; a plain click toggles, Shift + click selects a range, and Command (macOS) / Control + click toggles; Enter clicks the default button through `whenKeyUnhandled()` and `clickDefaultButton()`, as Radio Group; the group passes its options' notifications on; focus from a pointer press keeps the active option; tests use Meta + click on macOS; the forced-colors active outline is inset a further ring's width, inside the Highlight. Options mirrored as Select (decision A); validity from a hidden native `<select size="2">` (`multiple` when the listbox is), so nothing is selected by default and `required` means "something selected" |
| Table | Rows written inside a custom element are dropped by the HTML parser (in all three engines), so an author's table must be a whole native `<table>` in the light DOM; shadow styles can't reach a slotted table's cells (`::slotted()` matches only the table itself); `aria-sort` belongs on the author's native `<th>`, which has no `ElementInternals`; reordering rows with `append()` drops focus inside them, and `moveBefore()` (which keeps it) exists in Chromium and Firefox but not WebKit (measured 2026-11-30) | `<minnow-table>` wraps the author's `<table>` (slotted through a shadow scroll container) and keeps its native semantics; one zero-specificity stylesheet (every selector in `:where()`) is adopted once into the table's root, the document or a shadow root, and reads private properties the host sets from the tokens; Minnow writes a sort `<button>` and `aria-sort` only into `th[data-sort]` (table.spec.md decision C, approved as an exception to keeping the author's markup untouched); rows move with `moveBefore()` where it exists, else focus lost from a moved row is put back; a cancelable `minnow-before-sort` lets a framework sort its own data |
| Link | A link drawn in a shadow root (Breadcrumb's items) is missing from `document.links` before and after the element is defined, and isn't a link before its script runs (measured in Chromium, Firefox, and WebKit, 2026-12-01); a "new tab" description in the shadow root can't be referenced from the author's light-DOM `<a>`; hidden text written into the author's markup must win over the page's CSS; Lit doesn't re-render a reconnected element, so writes taken back on disconnect weren't written again (found 2026-12-01) | `<minnow-link>` wraps the author's `<a href>` (approved, link.spec.md decision B) and styles it with `::slotted(a)`, which loses to the page's own rules (`::slotted(a:focus-visible)` works in all three engines). The new-tab, external, and download hints are text appended inside the `<a>` (part of its name, in links lists, no ID reference) with an `aria-hidden` icon; they're styled through `element.style`, which beats author rules as `!important` does in the utilities and is allowed under a Content Security Policy that blocks `style` attributes, with sizes from tokens. `aria-current` is written only from `current` and removed only if Minnow wrote it. Arrows mirror from the `<a>`'s computed direction on each sync. Components that write into light DOM sync in `connectedCallback` as well as `updated()`. Whether Breadcrumb's items move to this model is a follow-up |
| Tree view | A tree item's name from content includes its children's text, and children outside a `group` report level 1 (Chromium, measured 2026-11-30); an item's own label and its child items are both its light-DOM children; level, position, and set size computed through a shadow `group` and slot are measured only in Chromium | Each `minnow-tree-item` host has `treeitem` through its internals; its shadow root holds the row (chevron, label slot) and, for parents, a `role="group"` around the child slot, `hidden` while closed (Chromium: the item named by its own label, children at level 2). Manual slot assignment sends child items to the group and everything else to the label, with no `slot` attributes on the author's elements. The tree declares `ariaLevel`, `ariaPosInSet`, and `ariaSetSize` on every item through a package-internal hook (`treeItemState`), as APG's 1b example. The item hosts rove `tabindex` (the host is the treeitem, focused itself, no `delegatesFocus`); a branch closing with focus inside focuses its item (detected in `willUpdate`) |
| Treegrid | ARIA allows no row inside a row, but nested markup puts child rows inside their parent row's host; columns must line up across rows that are in different shadow roots; rows and cells both take focus, and a cell's widgets are the author's elements in other rows' cells; with `min-inline-size: 0` on cells and `overflow-wrap: anywhere`, a narrow grid broke words letter by letter (measured and found 2026-12-01) | The row host has no role: its shadow root holds `<div role="row">` around the cells' slot, with the row's states as attributes there (section 3.3, composite branch), then the child rows in a sibling container, `hidden` while closed. The row host, its wrapper, and the child container are `display: contents`, so each shadow row is a grid item of the treegrid's base with `grid-template-columns: subgrid` (columns aligned in Chromium, Firefox, and WebKit; Chromium reports the rows flat under the treegrid). Level, position, and set size are declared from the nesting (`treegridRowState`), as Tree view. One roving stop over rows (the shadow row) and cells (the cell host, or its single widget); the stop row's widgets keep their own `tabindex` and the others get `-1`, given back later (approved, treegrid.spec.md decision D), Minnow controls through `toolbarItem`. Cells keep their minimum content width and use `overflow-wrap: break-word`, so a narrow grid scrolls sideways inside its base (WCAG 1.4.10's exception for data grids). Left and Right swap in right-to-left |
| Random Content | Unchosen items are left out of a manual slot: they leave the flat tree, the accessibility tree (Chromium, CDP), the Tab order, and find-in-page, but stay in their form (a `required` empty field there makes the form invalid where nobody can see it) and still load eager images; markup parsed before the element is defined renders every item, so Chromium and Firefox start its lazy images too; an `aria-describedby` pointing into an unchosen item gives no description in Chromium, unlike a `display: none` element (measured 2026-12-06). A `display: contents` host with `tabindex="-1"` can't take focus in any engine, and focus on an element that stops being assigned stays on it, unseen (measured 2026-12-06, Stage 5) | Manual slot assignment, nothing written onto the items; docs: lazy images only, and no form controls, autoplay media, iframes, or ID references into items; load the module early, and hide the undefined element with the no-JS recipe (`display: none`), not `mn-defined` (`visibility: hidden` still lays out). Tests assert that lazy images in unchosen items don't load and that the form limit holds, so a change is noticed. When a code change hides the focused item, focus moves to the new item's first control, else to the new item with a temporary `tabindex="-1"` removed on `blur` (random-content.spec.md decision C, amended). The entrance animation's single keyframe sets `offset: 0` (a lone keyframe without one is the end keyframe, so the item faded out), and its end is read from `animation.finished`: the `finish` event arrives a frame later (found 2026-12-06, Stage 6). Hover pausing (shared with Carousel in `rotation.ts`, and with Toast through `PauseController` in `pause.ts`) starts on `pointermove`, not `pointerenter`: content scrolled or laid out under a resting pointer gets `pointerenter` and `:hover` with no `pointermove` (measured in Chromium; the regression test fails in all three engines with `pointerenter`), and a stale pointer position kept the docs example paused with nobody pointing at it (found 2026-12-06) |
| Tag | Focus after a removal the page makes: Chromium fires `blur` / `focusout` when a focused element is removed, Firefox and WebKit don't, and `activeElement` is `<body>` in all three by the time the tag disconnects; a page listener on the tag itself removes it before the event reaches the group, so `parentNode` no longer shows it was the group's child (measured 2026-12-06) | The group marks the tag on `minnow-remove` and acts in a `childList` `MutationObserver`, moving focus only if it fell to the body; a tag already gone counts as the group's child when only the group's own shadow tree lies between them in the event's path (`minnow-tag > slot > … > minnow-tag-group`); neighbors come from the mutation record, then from the children recorded when the event fired (tag.spec.md, Stage 5 results) |
| Badge | `aria-hidden` on a shadow wrapper around a slot doesn't take the slotted text out of a containing button's name in Chromium: a badge with `label` over slotted "2" in a button read "Chat 2 2 unread" (CDP, measured 2026-12-07); shadow text under the same wrapper (a capped "99+") is left out as expected. Text rendered from `count` is in the shadow root, so `innerText`, find-in-page, and copy-paste miss it (measured in all three engines) | While `label` is set and there's no `count`, the default slot isn't rendered: an `aria-hidden` copy of the content's text is shown, kept current by a `MutationObserver`, and the unassigned children leave the tree (Random Content's rule). Documented: rich content is flattened then, and a count that must be page text is written as content (badge.spec.md, Build results). A capped count's "99+" was drawn "+99" in right-to-left (the neutral "+" follows the page's direction; found 2026-12-08): the shown text takes the direction of the language its term comes from (`LocalizeController.termDirection()`), and an `overflowFormatter`'s text the page's |
| Toast | A popover outside an open modal `<dialog>` is inert in all three engines, even in the top layer (no focus, no clicks; Chromium drops it from the accessibility tree), whether shown before or after the dialog; moving a popover closes it; `moveBefore()` exists in Chromium and Firefox, not WebKit, and without it a move disconnects and reconnects every custom element inside; a live role on a shadow element around slotted content is exposed with the slotted text in Chromium (CDP); Chromium fires a native dialog's `close` event later than a zero timeout after `close()`; a dialog opened from a toast's action hands focus back to it while it is still inside the closing dialog, and WebKit leaves focus on the body with no `focusout`; an element inside a popover closed by a move can't take focus until it is shown again (measured 2026-12-07) | The region moves into the topmost modal dialog (a Minnow dialog's package-internal `toasts` slot, recorded in `src/internal/modal-layer.ts`; a native `dialog:modal` as a plain child, found when a toast is shown) and back before a comment marker, with `moveBefore()` where it exists and `connectedMoveCallback()` defined so nothing resets; the popover is shown again after each move; a module flag keeps a WebKit move from re-announcing the toasts. Focus is put back after the popover is shown again: the focused element when the move dropped it, or the element last focused inside the region when a closing dialog left focus on the body (forgotten when focus lands elsewhere). Tests wait for the native `close` event, not a timeout. Closing motion differs (measured 2026-12-07): Chromium fades every closing toast, WebKit all but the last (its popover leaves the top layer at once), Firefox none (no `display` transition); `CSS.supports('transition-property', 'overlay')` is true everywhere (any name parses), so it can't detect this; `CSS.supports('overlay', 'auto')` is true only in Chromium (measured 2026-12-07, Drawer), but WebKit's partial fade doesn't follow it either. Motion only, documented as a limit. At 320px a bottom region entirely hid a focused field near the bottom of the screen (WCAG 2.4.11; measured 2026-12-07 in all three engines): while it would, the region is drawn at the other block edge, judged from the mirror image of where it is drawn so it can't flip back and forth (toast.spec.md, amendment S1). Live region: `role="status"` / `"alert"` on a shadow wrapper around the heading and message slots only, with Alert's reveal shared in `src/internal/live-reveal.ts` |
| Drawer | A modal `<dialog>` in a shadow root, pinned to an edge with logical insets: in the top layer the insets follow the host's direction in all three engines, so `start` / `end` mirror in right-to-left with no script; the opening slide (`@starting-style`) runs in all three, but the closing slide needs `overlay` and `display` in the transition, and only Chromium transitions `overlay`, so Firefox and WebKit remove the panel at once; `translate` and `env(safe-area-inset-*)` have no logical form; Dialog's height cap `100dvh - 2 * var(--minnow-space-6)` is invalid without `tokens.css`, so in a test page without it nothing overflows (measured 2026-12-07) | `<minnow-drawer>` extends the Dialog base (`MinnowDialogBase`, whose `styles` is a `CSSResultGroup`) and adds its own sheet after Dialog's; the panel sets Dialog's padding, gap, and focus-ring properties from Drawer's tokens, so a page's `--minnow-dialog-*` values don't reach it. Closing motion is CSS only and never delays the close (focus returns and the page is usable at once); the difference is documented, and a test asserts the closing slide runs exactly where `CSS.supports('overlay', 'auto')` is true, so an engine that gains it is noticed. `translate` signs and the safe-area sides swap under `:host(:dir(rtl))`; vertical writing modes aren't supported (documented). Drawer's test file loads `tokens.css` for the whole file and sets `--minnow-drawer-motion-duration: 0s` except in the motion tests; safe-area padding is checked on a notched device in Stage 9 |
| Command Palette | A palette needs Dialog's behavior but its own content, and the dialog base drew its header, body, and footer inside a private `<dialog>` with private close handlers; a light-DOM `option` named from its content runs its parts together ("Open file Browse the diskCtrl O", Chromium), and named from its main text alone, axe 4.14's `label-content-name-mismatch` (WCAG 2.5.3, ACT 2ee8b8, enabled by default) fails every item whose description or shortcut hint is visible but not in the name (measured in all three engines); setting `ariaActiveDescendantElement` writes `aria-activedescendant=""` on the element (HTML's reflection rule); WebKit reads an unset `internals.ariaDescription` as `undefined`, the others `null` (measured 2026-12-08) | `MinnowDialogBase` has three protected hooks: `dialogName` (`aria-label` or `aria-labelledby` a shadow element; the "no name" warning reads it), `renderContent()` (what goes inside the `<dialog>`, before the toasts slot), and `initialFocusTarget()` (focused on open ahead of Dialog decision F's search; the palette's field), so the palette keeps the base's dialog, closes, and toasts. An item's name is every visible part, comma-separated ("Open file, Browse the disk, Ctrl O"), with no separate description (command-palette.spec.md amendment S1); axe accepts it. Tests assert the reflected attribute is `''` and compare unset internals values with `?? null`. Firefox's and WebKit's trees are a Stage 9 check |
| Forced colors (all components; found in Card) | CSS Color Adjustment computes `box-shadow` to `none`, and Chromium and Firefox do so, but WebKit under Playwright's forced-colors emulation keeps an author's shadow when it comes through a component token. Chromium paints its text backplate (Canvas) behind text on an author's Highlight background, so HighlightText on a selected row disappears (found 2026-11-30 in Tree view) | Inside `@media (forced-colors: active)`, set `box-shadow: none` directly on the element, not through a token an author can override; verify on a real Windows Contrast theme in Stage 9. A row drawn in Highlight / HighlightText (already system colors) sets `forced-color-adjust: none` on itself, tested where the property exists. Select's and Listbox's Highlight rows are worth checking for the same in Stage 9 |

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
  property changes. A component's own timed action that the user can see and control (Carousel's
  automatic rotation) fires the same event with a `cause` in its detail, so pages can tell it from
  the user's (carousel.spec.md decision G). A component that chooses its own initial content
  (Random Content's first choice) fires its select event once, after the first render that shows
  the choice, with `cause: 'initial'`; listeners attached after that miss it, so its docs also
  give the property to read after `updateComplete` (added 2026-12-05, random-content.spec.md
  decision J). Exception (added 2026-12-07): Avatar re-dispatches its shadow image's `load` and
  `error` as native-shaped `Event`s (not bubbling, not composed) on the host, as a native `<img>`
  fires them (avatar.spec.md decision F). Icon does the same for an icon loaded from `src` or a
  library (added 2026-12-08, icon.spec.md decision F).
- **Native-shaped form events.** A form control with no inner native control to emit them
  dispatches `input` (`Event`, bubbles, composed), then `change` (`Event`, bubbles, not
  composed) on the host after a user change, matching native. These are not `minnow-` events
  (Checkbox, Switch, Select decision G, Listbox). A control that isn't form-associated but is
  built on a native control (Comparison's range) does the same: the native `input` passes
  through and `change` is re-dispatched on the host, with no `minnow-` pair.
- **Open contract.** Every component with an open state (Disclosure, Accordion, Dialog,
  Tooltip, Select, Menu Button, Menubar's `minnow-menu`, Combobox, a tree's `minnow-tree-item`, a treegrid's `minnow-treegrid-row`, Toolbar's `overflow="expand"`): `open` is a boolean property and attribute,
  default `false`, that reflects; `show()`, `hide()`, and `toggle(force?)` set it without
  events. A user action fires cancelable `minnow-before-open` / `minnow-before-close` (exceptions:
  Tooltip's Escape dismissal, which WCAG 1.4.13 requires to always work, tooltip.spec.md
  decision G; Select's close when focus is already leaving, select.spec.md decision O) before
  the change, then `minnow-open` / `minnow-close` once it has rendered, all with
  `detail: { open }`; changes made in code fire nothing. If focus is inside the content when
  it closes, it moves to the documented target. Shared code: `src/internal/open-contract.ts`;
  rules and per-component misfits: `disclosure.spec.md`.
- **Variants** (added 2026-12-01). `variant` is appearance only: the same behavior, semantics,
  and API in another treatment; anything else is its own attribute. One attribute per axis, never
  combined values (`filled-small`). Values are lowercase words from the shared vocabulary
  (container: `outlined | filled | underlined`; emphasis: `primary | secondary | tertiary`; tone:
  `info | success | warning | danger`). The property reflects, the default is the unattributed
  base style, and each other value is a `:host([variant='…'])` block that sets tokens only, so
  states are written once and forced colors come after the variant blocks. An unknown value reads
  as the default and warns once per page (`src/internal/variant.ts`, built in the plan's phase 1; Alert moves onto it). Types: a `const` array and
  a union derived from it, exported (`MinnowFieldVariant`). Adding a value is minor; changing the
  default, renaming, or removing a value is major, after a minor release that accepts both names.
  No `size` attribute (Input decision H). Details: `docs/text-field-type-variant.plan.md`,
  section 3. Exceptions for Button (approved 2026-12-05, button.spec.md decisions 11 and 12):
  its `variant` is `default` (dark, unattributed) | `primary` | `success` | `warning` | `danger`,
  emphasis and tone in one attribute; and it has a `size` attribute, `xs | s | m | l | xl` with
  the aliases `small | medium | large`, default `m` (40px, the page's font size). Menu Button's
  trigger takes the same `variant`, `size`, and `pill` (approved 2026-12-05, menu-button.spec.md
  decision O).
- **Slots.** Default slot for primary content; named slots `start` / `end` for adornments.
  Do not use props for content that could be markup (exceptions: labels and hints, below).
- **Labels** (added 2026-11-30). A labeled control (Input, Textarea, Spinbutton, Combobox, Select,
  Listbox, Slider, Multi-Thumb Slider, Meter, Checkbox, Switch) takes its visible label from a `label`
  attribute (plain text) or, for markup, its label slot (`label`; the default slot in Checkbox and
  Switch), which wins when both are set. The attribute's text is the slot's fallback content, so
  either way the label is the same visible element and names the control the same way. `hide-label`
  hides it visually and keeps it as the accessible name (for a control whose purpose is clear from
  its surroundings). Components that name something without a label of its own (Button's icon-only
  `label`, Dialog, Feed) keep `label` as an invisible name.
- **Hints** (added 2026-11-30). A control with a hint (Input, Textarea, Spinbutton, Combobox,
  Slider, Multi-Thumb Slider) takes it from a `hint` attribute (plain text) or, for markup, the
  `hint` slot, which wins when both are set. As with labels, the attribute's text is the slot's fallback content,
  so it is the same element and describes the control the same way.
- **Built-in text** (added 2026-12-01). Every string a component shows or announces on its own
  (a button's name, a status, a hint) is a term in the locale registry
  (`src/internal/localize.ts`, read through `LocalizeController.term()`), with an attribute or a
  formatter property on the component that overrides it for one element. That property reads
  `undefined` until set; its JSDoc names the term and the English text. New terms are added to
  `MinnowTranslationTerms`, the built-in English, and the docs' term table
  (`docs/localization.spec.md`).
- **Forms.** Any control with a value or submit behavior sets `static formAssociated = true`
  and uses `ElementInternals` for value, validity, `formDisabledCallback`,
  `formResetCallback`, and `formStateRestoreCallback`.
- **Docs.** Every public property, attribute, event, slot, part, and custom property has
  JSDoc (`@attr`, `@fires`, `@slot`, `@csspart`, `@cssprop`). Undocumented API is private.
  `@fires` names the event's type (`@fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - …`,
  `{Event}` for native-shaped `input` and `change`): the framework typings and editor data are
  generated from it (`docs/framework-types.spec.md`).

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

**Stage 2b — Visual mockup**
- Input: approved API, `src/tokens/tokens.css`.
- Actions: write `<name>.visual.md` from `docs/templates/component.visual.md` (assumptions,
  style guide with token values, every state, breakpoints and variants, wireframe, computed
  contrast, focus, targets, theming hooks); build the "<Component> – spec mockup" page in the
  Minnow UI Figma file. Values come from `tokens.css`, not Figma. A new token or behavior the
  drawing needs is an open item amending the spec, not adopted silently.
- Done: every state drawn in both themes and the narrow layout; open items approved by a human
  reviewer. Components built before 2026-12-05 need none retroactively.

**Stage 3 — Scaffold**
- Input: approved API and visual spec.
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
- [ ] Visual spec approved; the built styles match it, or differences are recorded in it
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

## 9. Backlog

Row numbers are stable IDs: specs cite them, and they never change. Rows are listed roughly in
build order, but a row may be built earlier once its dependencies are met; each row's
dependencies and the order of the remaining work are in `docs/backlog.md`, which uses these
numbers (reconciled 2026-12-08).

| # | Component | Why here |
|---|---|---|
| 1 | Button | Most used; other components compose it; establishes form association, tokens, tests |
| 2 | Checkbox | First value-bearing form control; establishes the form mixin |
| 3 | Switch | Reuses the checkbox form machinery; first host-role control |
| 4 | Disclosure | Simplest show/hide; establishes the `open` API and events |
| 5 | Card | No APG pattern: a plain content container (heading, media, body, actions); depends only on tokens and Button, so it is next (card.spec.md) |
| 6 | Copy Button | Button pattern plus a clipboard write and a status live region; depends only on Button and the description controller; the docs site's copy controls switch to it (copy-button.spec.md decision 6) |
| 7 | Accordion | Composes Disclosure; first parent/child coordination |
| 8 | Tabs | First composite widget; establishes the roving tabindex controller |
| 9 | Dialog | First overlay; establishes focus restoration and top-layer use |
| 10 | Tooltip | First anchored popover; establishes the cross-root description controller |
| 11 | Menu Button | Combines Button, popover, and roving focus |
| 12 | Select | Select-only combobox: first listbox with `aria-activedescendant`, type-ahead, and `minnow-option`; after Tooltip (select.spec.md decision H) |
| 13 | Alert | Live-region announcements; Alert Dialog and Carousel reuse them |
| 14 | Alert Dialog | Dialog plus Alert: the alertdialog role with its message as the description |
| 15 | Input | Single-line text field (text, email, url, tel, password, search): native `<input>` with label, hint, and error wired up; Spinbutton and Combobox reuse its field |
| 16 | Link | Native-first link with consistent focus, visited, and current-page styles |
| 17 | Landmarks | Dropped 2026-12-01 for a guide (`landmarks.spec.md`); native elements cover it |
| 18 | Breadcrumb | Links in a nav with aria-current; after Link and Landmarks |
| 19 | Meter | Read-only range value; the first half of Slider's range model |
| 20 | Slider | Establishes the range value model (min, max, step, keys) and pointer dragging |
| 21 | Multi-Thumb Slider | Slider with two values in one form control |
| 22 | Spinbutton | Slider's range model in a text field |
| 23 | Window Splitter | Slider's range model on a focusable separator |
| 24 | Radio Group | Checkbox's checked state plus Tabs' roving tabindex across shadow roots |
| 25 | Toolbar | Roving tabindex over nested controls (Button, Radio Group, Menu Button) |
| 26 | Menubar | Composes Menu Button; adds submenus |
| 27 | Feed | Card articles in a feed, Page Up / Page Down |
| 28 | Carousel | Button, Tabs (slide picker), and Alert (announcements) |
| 29 | Listbox | Standalone listbox and multi-select from Select's minnow-option |
| 30 | Combobox | Hardest pattern; depends on Select and Listbox |
| 31 | Table | Native table semantics plus sortable headers (aria-sort); before Treegrid |
| 32 | Treeview | Roving tabindex, type-ahead, and the open contract for branches |
| 33 | Treegrid | Treeview plus grid navigation |
| 34 | Textarea | Input's text field, multi-line; a native-element exception (section 1) |
| 35 | Progress | Progress bar and spinner (`progressbar`); after Meter; a native-element exception (section 1) |
| 36 | Comparison | Slider's range model over two stacked versions (before and after); built 2026-12-01 on request, ahead of its row |
| 37 | Popover | Non-modal anchored panel: Disclosure's open contract on Tooltip's anchored popup |
| 38 | Toast | Notifications in one region, from Alert's live regions; timing people can extend or stop |
| 39 | Drawer | Dialog's base, anchored to an edge |
| 40 | Badge | Short status or count label; a component (decided 2026-12-07, `badge.spec.md`) |
| 41 | Tag | Removable tags; focus kept after removal |
| 42 | Avatar | Image with an initials fallback; a component (decided 2026-12-07, `avatar.spec.md`) |
| 43 | Icon | One icon set, decorative or named; the drawn icons elsewhere can adopt it |
| 44 | Pagination | Page links in a named nav with aria-current; after Link |
| 45 | File Upload | File choice with drop, list, and validity; a native-element exception (section 1) |
| 46 | Command Palette | Combobox in a modal Dialog with rich command items; a component (decided 2026-12-08, `command-palette.spec.md`) |
| 47 | Date Picker | Calendar (#56) in a Dialog or Popover with Input's text field for typed entry; built after Calendar (amended 2026-12-08, `docs/robustness-backlog.plan.md`) |
| 48 | Data Grid | APG Grid: cells, selection, editing, virtualization; after Table and Treegrid; last |
| 49 | Random Content | Shows one or more children chosen at random, with optional rotation (Carousel's timing rules, shared; the page provides the pause control); approved 2026-12-05 on request, ahead of its row (random-content.spec.md) |
| 50 | Format module and announcer | `minnow/format` (cached `Intl` formatting by the element's language) and `minnow/announce` (a page-level live region); modules, not elements; first, since the rows below use them (added 2026-12-08, `docs/robustness-backlog.plan.md` F1, F2) |
| 51 | Field parity | `hint` and `error` on Select, Listbox, Checkbox, and Switch, `error` on Slider and Multi-Thumb Slider, `readonly` decided per control; an amendment, not a component; before Error Summary (F3) |
| 52 | Format Number | Locale-aware number, currency, percent, and unit text; on the format module; Stage 1 decides where its text lives (C1) |
| 53 | Format Date | Wraps the author's `<time>`, as Link wraps `<a>`; locale and time-zone formatting (C2) |
| 54 | Relative Time | Wraps `<time>`; "3 minutes ago", kept current, never announced (C3) |
| 55 | Error Summary | Lists invalid fields with links after a failed submit and takes focus; sits beside the controls, never wraps them (design-system-guide 3.5); after Field parity and the announcer (C4) |
| 56 | Calendar | APG Date Picker's grid as an inline form control (`input` / `change`, not `minnow-select`); Date Picker (#47) composes it, so it is built first (F5, C5) |
| 57 | Time Picker | Combobox of times with typed entry; re-implements `<input type="time">`, so a native-element exception (section 1) only if its Stage 1 earns it (C6) |
| 58 | Color Picker | A pointer square for saturation and brightness over two visually hidden native ranges (Multi-Thumb Slider's stacked-range rule), hue and alpha sliders, typed entry in `hex`, `rgb`, `hsl`, or `oklch`, and swatches; inline or in a Popover. Re-implements `<input type="color">`, so a native-element exception (section 1) only if its Stage 1 earns it (added 2026-12-08, `docs/robustness-backlog.plan.md` C7) |
| 59 | Steps | Progress through a multi-step process (`minnow-steps`, `minnow-step`; the "stepper" of other libraries, a name Minnow's search already gives Spinbutton): an ordered list in a named nav with `aria-current="step"`, each step's status in text, completed steps as links or buttons; Pagination's selection model. Indicator only: the page shows the step's content (added 2026-12-08, `docs/robustness-backlog.plan.md` C8) |
| 60 | Timeline | Dated events in order (`minnow-timeline`, `minnow-timeline-item`): list semantics, `<time>` for each date, status in text, not color alone. Mostly arrangement, so its Stage 1 decides between a component and utility classes, as Badge's and Avatar's did (C9) |
| 61 | Scroller | A scroll container for overflowing content (`minnow-scroller`): a Tab stop and a named region only while it overflows and holds nothing focusable (`src/internal/scroll-region.ts`, the section 5 scrolling-regions rule), with fading edges where there is more to see; scrolling keys stay native. Not a layout primitive: its Stage 1 names the gap over a plain `overflow: auto` (Safari's keyboard access, a name, the cues) (added 2026-12-08, `docs/robustness-backlog.plan.md` C10) |
