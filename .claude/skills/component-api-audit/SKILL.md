---
name: component-api-audit
description: Audit a Minnow web component's public API (slots, attributes, properties, events, accessibility, form integration, styling hooks, docs) and score it with the shared rubric; when asked, implement the missing pieces with the library's standard patterns. Use this whenever someone asks to review, audit, assess, harden, or "find gaps in" a Minnow component, asks what attributes, slots, or events a component is missing, wants to add a variant, size, pill, loading, or similar attribute, or asks whether a component follows the library's conventions, even if they don't say "audit".
---

# Component API audit

A repeatable way to review any component in `src/components/<name>/` and, when asked, close its
gaps the same way every time. It grew out of the Button review (2026-12-05), which found two
behavior bugs that a feature checklist alone would have missed: a cancelled `click` still acted,
and `el.click()` did nothing. So the audit tests **behavior against the platform**, not only the
list of attributes.

Two modes:

- **Audit only** (the default when the request is "review", "audit", "what's missing"): produce
  the report, change nothing.
- **Audit and fix** (when the user asks for fixes): the report first, then "Implementing the
  fixes" below.

CLAUDE.md governs. When a request conflicts with it (a `size` attribute, combined variant values,
a link mode on a button), stop and flag the conflict with the rule quoted, then ask. The owner can
approve an exception; record it in CLAUDE.md and the spec's decisions, as Button's decisions 11
and 12 did.

## Files to read first

1. `CLAUDE.md`: sections 3 (accessibility), 4 (styling), 5 (rows for this component and the
   "All" rows, which also record audits already done, such as the slotted-content audit that
   cleared Button, Card, Copy Button, Alert, and Select), 6 (API standards).
2. `src/components/<name>/<name>.ts`, `.styles.ts`, `.spec.md` (its decisions, and its Stage 4,
   Stage 7, and cross-browser results, which record behavior already measured against the native
   element), `.docs.md`, and `.test.ts` (tests named "native" or "as native" are the baselines).
3. What the manifest publishes:

   ```bash
   node -e "const m=require('./custom-elements.json');for(const mod of m.modules)for(const d of mod.declarations||[])if(d.tagName==='minnow-<name>')console.log(JSON.stringify({attributes:d.attributes,members:(d.members||[]).filter(x=>x.privacy!=='private').map(x=>x.name+':'+(x.privacy||'public')),events:d.events},null,1))"
   ```

4. The native element it wraps or replaces, if any.

Reference files in this skill, read when you reach the step that needs them:

- `references/conventions.md`: naming, reflection, types, defaults (steps 2–4).
- `references/patterns.md`: code templates for each fix (implementation).
- `references/rubric.md`: the scoring scale (scoring).
- `references/tests.md`: the test checklist (verification).

## Gathering evidence

Prefer evidence over reading intent from JSDoc; the docs were stale in the Button review. In
order of strength:

1. **Measured:** run a snippet in the browser preview on the component's docs page
   (`preview_start` with the `docs` launch config, then `javascript_tool`), or a temporary test
   file run alone with `npx web-test-runner <file>` and deleted afterwards. Both are read-only
   for the repository.
2. **Tested:** an existing test that covers it (cite the test name and line).
3. **From code:** the code path, cited by file and line.

Say which kind each finding rests on. In an audit-only run without a browser, "from code" is
fine; mark the finding to be confirmed.

## Audit procedure

Work through all eight areas, even ones that look fine; record "no gap" when there isn't one.

1. **Slots.** List each `<slot>` in `render()` against the `@slot` JSDoc. Check: a default slot
   for primary content; `start` / `end` for adornments (not props); empty adornment containers
   hidden; slot state right on first paint. New code reads slot state in `willUpdate` with
   `slotchange` only requesting a render (section 5, slotted content); a component the section 5
   audit already cleared is not a finding. Missing slots are only gaps if markup is a real need;
   labels and hints already take a string attribute and a slot.

2. **Attributes.** For each `@property`, check the attribute name (kebab-case), whether it
   reflects, its type and default against `references/conventions.md`. Native names mirrored
   (`disabled`, `name`, `value`, `type`, `checked`, `open`). Enumerated values go through
   `variantConverter` so an unknown value falls back and warns once; numbers that drive timing
   or layout are clamped. Inherited attributes that do nothing for this component (a mixin's
   `name` on a control that never submits) are findings. Flag any attribute CLAUDE.md forbids
   before proposing it.

3. **Properties.** Property-only API (objects, arrays, element references) has no attribute.
   Read-only state is a getter (`form`, `labels`). A reflected property whose initial value is
   `null` rewrites the author's attribute: store `undefined` (section 5, reflected properties).
   Protected members and static options must not show as public in the manifest.

4. **Events.** Native composed events pass through, never re-emitted. Custom events are
   `minnow-<verb>`, `bubbles` and `composed`, state in `detail`, fired on user action only, and
   typed with `@fires`. A module-level dispatch function is required when an event name is built
   at run time (the manifest then records an unnamed event, section 5, docs tooling); with a
   literal name it's a style preference, not a finding. Form controls with no inner native
   control dispatch native-shaped `input` then `change`. Open-state components use the open
   contract. Then check behavior against Minnow's platform-parity rule (`conventions.md`,
   "Defaults that match the platform"):
   - **Veto:** `preventDefault()` on the triggering event (usually `click`) in a page listener
     cancels the component's action. For a native submit button or checkbox this is native
     behavior; for an action with no native default (copy, toggle-pressed) it is Minnow's rule,
     so pages can veto it the same way everywhere. If the action runs in the inner element's own
     listener, it can't be vetoed.
   - **Programmatic activation:** `el.click()` on the host, and an external `<label for>`, act as
     a user click would.
   - **Once:** page listeners see each event once.

5. **Accessibility.** Semantics placement (section 3.3): native element in the shadow root, or
   role and states through `ElementInternals`, never `role`/`aria-*` attributes on the host.
   Name: slotted content, else a `label` string; host `aria-label`/`aria-describedby` are not
   forwarded, so check what the docs tell authors. Descriptions: a `[descriptionTarget]()` hook
   lets Tooltip describe it. Keyboard: every key in the APG table, no extras. Focus:
   `delegatesFocus` with the main control first in the shadow root, visible `:focus-visible`,
   focus never lost. Target size 24×24 at every size. Color never the only cue. Stage 9 screen
   reader results recorded in the spec.

6. **Form integration** (any control with a value or submit behavior; "n/a" otherwise).
   `FormAssociatedMixin` or `FormControlMixin`; `disabled` from a `<fieldset>` computed in
   `willUpdate`; reset and restore callbacks; validity anchored to the visible control; Enter
   and implicit submission where the native control has them; `name`/`value` in `FormData`.

7. **Styling hooks.** Every value is a component token with a semantic fallback; every
   structural element has a `part` (root `part="base"`); states through host attributes or
   `:state()`; logical properties only; forced colors (system colors only as token values,
   `box-shadow: none` set directly); reduced motion; right-to-left. Variants and sizes set
   private `--_minnow-<name>-*` properties so component tokens still win.

8. **Documentation and DX.** Every public property, attribute, event, slot, part, and token has
   JSDoc (`@attr`, `@fires {Type}`, `@slot`, `@csspart`, `@cssprop`); `<name>.docs.md` and the
   spec's API tables match the code (token fallbacks included); known limits are still true
   (they often name another component's behavior, which may have changed); an example per state
   and variant; exported types for every union (`const` array plus derived type, re-exported from
   `src/index.ts`); built-in strings are locale terms.

## Scoring

Score each area 0–3 with `references/rubric.md`. Apply its two adjustments: areas marked "n/a"
leave the total (score out of 3 × the areas that apply), and a 0 in Events, Accessibility, or
Form integration caps the band. The score is a summary; the findings list is what matters.

## Report format

Use this structure so audits of different components compare. The template uses a four-backtick
fence so the code sketch inside it can keep its own fence.

````markdown
# <Component> API audit (<date>)

Mode: audit only | audit and fix
Score: <n>/<max> (<band>; capped by <area> if a cap applied; n/a: <areas>)

| Area             | Score    | Main finding |
| ---------------- | -------- | ------------ |
| Slots            | n        | …            |
| Attributes       | n        | …            |
| Properties       | n        | …            |
| Events           | n        | …            |
| Accessibility    | n        | …            |
| Form integration | n or n/a | …            |
| Styling hooks    | n        | …            |
| Docs and DX      | n        | …            |

## Confirmed bugs

<behavior that breaks the platform-parity rule or CLAUDE.md; evidence: measured | tested | from code>

## Findings

### <Area>

**<name>** (<slot | attribute | property | event | method | docs>, <High | Medium | Low>,
<bug fix | new API>; evidence: <measured | tested | from code>)
<what's wrong or missing, one or two sentences>

```ts
<short implementation sketch from references/patterns.md>
```

<developer-facing benefit>. <For attributes: reflects or not, and why.>

## Not recommended

<requests that conflict with CLAUDE.md or duplicate another component, with the rule quoted>

## Top 5

1. <name> (<bug fix | new API>, <priority>): <one line>
````

Priority: **High** for a parity bug users hit, an accessibility failure, or a gap most users hit;
**Medium** for a common need with a workaround; **Low** for polish. A **bug fix** needs no API
approval; **new API** needs a Stage 2 amendment in `<name>.spec.md` (CLAUDE.md section 7).

## Implementing the fixes

Only in "audit and fix" mode.

1. Fix bugs first: they need no API approval.
2. New API: get the owner's approval, then add a numbered decision to `<name>.spec.md` and, for
   any rule exception, a line in CLAUDE.md section 6.
3. Implement with `references/patterns.md`, sharing code in `src/internal/` rather than
   one-off logic (CLAUDE.md section 7, Stage 5). Read each pattern's caveats; the deferred
   activation pattern has one for actions that need a user gesture.
4. Add tests from `references/tests.md`.
5. Update JSDoc, `<name>.docs.md` and the spec (example and table rows, known limits);
   `docs/theming.md` for new semantic tokens; the contrast table in `tokens.css` for new colors.
6. Add a CLAUDE.md section 5 row for any new difficulty found while fixing.
7. Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run docs:manifest`,
   `npm run build:types && npm run check:types`, then `npm run docs:sync` and check the page on
   the docs site in light and dark.
