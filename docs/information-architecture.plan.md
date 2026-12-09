# Information architecture plan

Status: proposal, 2026-12-08. Phases 1, 2, and 3 were built on request on 2026-12-08 (see the
"as built" notes in section 6); the rest is not adopted until a human reviewer approves it. Where
a recommendation would change a rule in CLAUDE.md, it says so; CLAUDE.md wins until it is
amended.

## 0. Where Minnow is today

Minnow already has most of an information architecture. This plan fills the gaps; it does not
start over.

| Piece         | Today                                                                                                                                              | Gap                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Taxonomy      | 7 function-based sidebar groups in `site/src/data/components.mjs`                                                                                  | "Content" holds 13 unlike things (Table, Avatar, Window Splitter, Badge); no secondary facets |
| API metadata  | JSDoc → `custom-elements.json` (attributes, properties, events, slots, parts, custom properties) → site API tables, framework typings, editor data | No status, version added, or deprecation                                                      |
| Site metadata | `components.mjs`: summary, APG pattern, native element, forms, keys, semantics, preview                                                            | Keys and semantics are hand-copied from each spec (drift risk); no relationships, no aliases  |
| Docs pages    | `<name>.docs.md` with the same six sections in all 46 components, generated into Starlight                                                         | No "Related" section on any page; nothing says when to use X instead of Y                     |
| Site sections | Get started, Components, Theming, Accessibility (top bar); Frameworks, Localization, Design system, Contribute outside it                          | No Guides section, no changelog, Contribute has one page                                      |
| Versioning    | Changesets (decision 5 in `docs/decisions.md`)                                                                                                     | No changelog page; no per-component history                                                   |
| Repo layout   | `src/components/<name>/` per CLAUDE.md section 2                                                                                                   | 40 `*-example.html` files at the repository root; `landmarks/` and `video/` hold only a spec  |

The highest-impact work is the relationship and status metadata, because it changes what a
developer can find on every page, and it costs a few fields and one sync step.

## 1. Categorization model

### Recommendation: primary group by job, secondary facets by property

Group components by **the job the developer is doing** (choose a value, show and hide, tell the
user something), not by atomic level or domain.

- **Why not atomic (atoms, molecules, organisms)?** The levels describe how a component is built,
  not what someone is looking for. Nobody searches for "molecules", and the line moves: Copy
  Button is a Button plus a live region, Command Palette is a Combobox inside a Dialog. Minnow's
  composition is already recorded in specs; it shouldn't also be the navigation.
- **Why not domain (commerce, admin)?** Non-goal in CLAUDE.md section 1: no product-specific
  components.
- **Why job-based?** It matches how APG itself is organized and how developers arrive ("I need a
  dropdown", "I need to show an error"). Minnow's current groups are already this; they need one
  split and a few moves.

Each component has exactly **one** group (one place in the sidebar) and any number of **facets**
(filters on the component index, chips on the page).

### Proposed groups

| Group         | Components                                                                                                                                    | Change from today                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Actions       | Button, Copy Button, Menu Button, Toolbar, Menubar                                                                                            | none                                            |
| Form controls | Checkbox, Switch, Radio Group, Select, Listbox, Combobox, Input, Textarea, Spinbutton, Slider, Multi-Thumb Slider, File Upload; _Date Picker_ | sidebar sub-headings: Choice, Text, Range, File |
| Show and hide | Disclosure, Accordion, Tabs                                                                                                                   | none                                            |
| Overlays      | Tooltip, Popover, Dialog, Drawer, Command Palette                                                                                             | none                                            |
| Feedback      | Alert, Alert Dialog, Toast, Meter, Progress                                                                                                   | none                                            |
| Navigation    | Link, Breadcrumb, Pagination                                                                                                                  | none                                            |
| Data          | Table, Tree view, Treegrid; _Data Grid_                                                                                                       | split out of Content                            |
| Content       | Card, Feed, Carousel, Comparison, Random Content, Window Splitter                                                                             | Content, smaller                                |
| Indicators    | Badge, Tag, Avatar, Icon                                                                                                                      | split out of Content                            |

Alert Dialog stays in Feedback (its job is an urgent message) and gets a `related` link from
Dialog. Menubar stays in Actions and gets the `navigation` facet, since it's often used as site
navigation (and the docs should say when not to).

### Facets

| Facet      | Values                                                                     | Source                                                                           |
| ---------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `form`     | form-associated (sends a value), form-aware (disabled by a fieldset), none | derived: `static formAssociated` in the manifest, plus the existing `forms` text |
| `native`   | wraps a native element, host role, composite in shadow root                | `components.mjs` `native`, normalized                                            |
| `overlay`  | top layer, inline                                                          | declared                                                                         |
| `keyboard` | composite (roving or active-descendant), single stop, none                 | derived from `keys` / `noKeys`                                                   |
| `status`   | stable, beta, experimental, deprecated                                     | new field (section 3)                                                            |

## 2. Folder and naming structure

CLAUDE.md section 2 is right and stays. Three changes, two of which need a CLAUDE.md amendment
(marked ⚑).

```
minnow-ui/
  src/
    components/<name>/
      <name>.ts               # class, registration, JSDoc (now with @status / @since)
      <sub-element>.ts        # minnow-<parent>-<child>, or a shared name per section 2's exceptions
      <name>.styles.ts
      <name>.test.ts
      <name>.spec.md          # stages 1–2, plus Stage 9 results (source of keys and semantics)
      <name>.visual.md        # stage 2b
      <name>.docs.md          # usage, examples, a11y notes, do/don't — and "## Related" (new)
    internal/
    utilities/
    tokens/tokens.css
  demos/                      # ⚑ was the repository root: <name>.html, one per component
    index.html                # links every demo, generated from components.mjs
  docs/
    guides/                   # ⚑ long-form guides synced to the site (theming, shadow-dom-a11y,
                              #   design-system-guide, localization)
    plans/                    # *.plan.md, *.spec.md for cross-cutting work (this file)
    decisions.md
    templates/
  site/
    src/data/components.mjs   # site metadata: group, facets, status, related, aliases
    src/data/generated/       # git-ignored output of docs:sync
    scripts/sync-content.mjs  # also validates metadata (section 6, phase 1)
  .changeset/                 # one file per PR; summaries name the component(s)
  custom-elements.json        # generated; the machine-readable source for API metadata
```

Naming rules to add, all consistent with what exists:

- Demo files: `demos/<name>.html`, the same `<name>` as the folder. No other spelling.
- Changeset summaries start with the component's folder name in brackets:
  `[select] Type-ahead skips disabled options.` so a per-component history can be filtered from
  them (section 5).
- A component that was dropped or not yet built keeps its folder with only a spec (as
  `landmarks/`, `video/`), and its status is recorded in `components.mjs` (`dropped`, `planned`),
  so the folder list never disagrees with the site.

## 3. Component metadata schema

Metadata lives in two places, split by who reads it. Rule: **anything a tool or IDE should see
goes in JSDoc and the manifest; anything only the docs site uses goes in `components.mjs`.** Never
both.

### 3a. In JSDoc → `custom-elements.json` (existing, plus three tags)

| Field                   | Tag                                      | Example                                                   | Notes                                                                                                                              |
| ----------------------- | ---------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Attributes / properties | `@attr`, `@prop`, typed fields           | `@attr {boolean} open`                                    | existing                                                                                                                           |
| Events                  | `@fires {Type} name - …`                 | `@fires {CustomEvent<MinnowOpenEventDetail>} minnow-open` | existing                                                                                                                           |
| Slots                   | `@slot name - …`                         | `@slot hint - …`                                          | existing                                                                                                                           |
| CSS parts               | `@csspart name - …`                      | `@csspart base`                                           | existing; public API                                                                                                               |
| CSS custom properties   | `@cssprop --minnow-… - …`                |                                                           | existing                                                                                                                           |
| Methods                 | JSDoc on public methods                  | `show()`, `hide()`, `toggle()`                            | existing                                                                                                                           |
| **Status**              | `@status stable \| beta \| experimental` | `@status beta`                                            | new; custom tag, an analyzer plugin copies it to the declaration                                                                   |
| **Version added**       | `@since 0.4.0`                           | on the class, and on members added later                  | new; the manifest keeps it per member                                                                                              |
| **Deprecation**         | `@deprecated Use <minnow-x> instead.`    | on a class or a member                                    | the manifest schema has a `deprecated` field; the analyzer reads the tag. Flows to framework typings, so editors strike it through |

`@status` and `@since` on members let the API table show "added in 0.4" next to an attribute.

### 3b. In `site/src/data/components.mjs` (existing, plus five fields)

| Field            | Type                                                                 | Required                 | Example                    | Notes                                                   |
| ---------------- | -------------------------------------------------------------------- | ------------------------ | -------------------------- | ------------------------------------------------------- |
| `name`           | string                                                               | yes                      | `'select'`                 | folder name; existing                                   |
| `title`          | string                                                               | yes                      | `'Select'`                 | existing                                                |
| `tag`            | string                                                               | when not `minnow-<name>` | `'minnow-tree'`            | existing                                                |
| `group`          | one of the groups in section 1                                       | yes                      | `'Form controls'`          | existing                                                |
| `subgroup`       | string                                                               | no                       | `'Choice'`                 | new; sidebar sub-heading                                |
| `summary`        | string, one sentence                                                 | yes                      |                            | existing                                                |
| `aliases`        | string[]                                                             | yes (may be empty)       | `['dropdown', 'picker']`   | **new**; shown as "Also called" and indexed by search   |
| `facets`         | object                                                               | derived where possible   | `{ overlay: 'top-layer' }` | **new**; only the facets that can't be derived          |
| `status`         | `stable \| beta \| experimental \| deprecated \| planned \| dropped` | yes                      | `'beta'`                   | **new**; `planned` replaces the separate `planned` list |
| `related`        | `{ name, rel, when? }[]`                                             | yes (may be empty)       | see section 5              | **new**                                                 |
| `pattern`        | `{ name, url }`                                                      | yes                      | APG link                   | existing                                                |
| `native`         | string                                                               | yes                      | `'<button>'`               | existing                                                |
| `forms`          | string                                                               | yes                      |                            | existing                                                |
| `keys`, `noKeys` | rows                                                                 | yes                      |                            | existing; to be generated from the spec (phase 3)       |
| `semantics`      | rows                                                                 | yes                      |                            | existing; to be generated from the spec (phase 3)       |
| `preview`        | markup or null                                                       | yes                      |                            | existing                                                |

`status` in `components.mjs` must match `@status` in the manifest; the sync step checks it (one
source would be better, but the site needs `planned` and `dropped` entries that have no class).

**Status definitions**

| Status            | Meaning                                                  | Breaking changes                                           |
| ----------------- | -------------------------------------------------------- | ---------------------------------------------------------- |
| experimental      | built through Stage 7; API may change                    | any minor release, with a changeset                        |
| beta              | Stages 1–8 done; Stage 9 not complete                    | minor release, with a changeset and a migration note       |
| stable            | all 10 stages and the PR checklist (CLAUDE.md section 8) | major release only                                         |
| deprecated        | replaced or withdrawn; still ships                       | removed in the next major; `related` names the replacement |
| planned / dropped | no code (site only)                                      | —                                                          |

Today, Stage 9 is incomplete for most components (screen reader results are partial), so most
would honestly be `beta`. That is useful information for adopters, and it makes Stage 9 visible.

## 4. Documentation structure

```
Home
Get started
  Installation (npm, CDN, per-component imports)
  Plain HTML
  Frameworks            React, Preact, Solid, Vue, Svelte, Angular (existing page)
  Forms                 form association, validation, reset, fieldset disabling, known limits
  Localization
  Browser support       the support matrix; Safari's Tab-key setting
Components
  Overview              index with group sections and facet filters
  <9 groups, section 1>
  Planned
Guides  (new)
  Choosing a component  Select vs Listbox vs Combobox vs Radio Group;
                        Tooltip vs Popover vs Dialog vs Drawer;
                        Alert vs Toast vs Alert Dialog; Meter vs Progress;
                        Table vs Tree view vs Treegrid; Disclosure vs Accordion vs Tabs
  Recipes               whole-card link, toolbar of controls, menu opening a dialog,
                        toast after a form submit
  Migrating             from native elements; from other libraries (later)
Theming
  Guide, Tokens, Parts, Utilities (layout, style), Dark mode, Forced colors
Accessibility
  Overview, Keyboard, Screen readers, Landmarks (existing)
Contribute
  Build stages (CLAUDE.md section 7), Templates, Shadow DOM and accessibility,
  Known difficulties (CLAUDE.md section 5), Testing, Decisions
Changelog  (new; from Changesets)
```

The component page keeps its existing order (facts strip, Usage, Examples, Keyboard, Contract,
Do and don't, Accessibility notes, Known limits, API) and gains:

- a **status badge** and **"Added in"** in the facts strip;
- **"Also called"** under the title (the `aliases`);
- **"Related"** before API (section 5), generated from metadata, not written in `docs.md`;
- **"History"**: changes filtered from the changelog for this component.

The "Choosing a component" pages are the single highest-value new content: the confusable pairs
above are where developers pick wrong, and each spec already records why the components differ.

## 5. Discoverability and relationships

### Relationship types

| `rel`         | Meaning                                       | Example                                                                           | Shown on page as                               |
| ------------- | --------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| `composes`    | uses the other component inside it            | Copy Button → Button; Accordion → Disclosure                                      | "Built from" (and "Used by" on the other page) |
| `extends`     | shares a base class or internal contract      | Drawer, Alert Dialog, Command Palette → Dialog                                    | "Built from"                                   |
| `contains`    | its sub-elements, including shared ones       | Select → `minnow-option`; Listbox → `minnow-option-group`                         | "Parts" with links to each API section         |
| `alternative` | does a similar job; `when` says how to choose | Select ↔ Combobox: "Combobox when people type to filter or enter their own value" | "Consider instead"                             |
| `pairs-with`  | commonly used together                        | Toolbar ↔ Menu Button; Form controls ↔ Tooltip                                    | "Works well with"                              |
| `replaced-by` | deprecation target                            | (none yet)                                                                        | a deprecation notice at the top                |

`composes` and `extends` are mostly derivable: a component module importing another
component's module is `composes`; a class extending another's base is `extends`. Phase 3 adds a
check that compares the declared list with the import graph, so neither drifts. `alternative`
and `pairs-with` need judgment, so they are written by hand, and `alternative` must have `when`.

Relationships are declared on one side only; the sync step generates the reverse ("Used by",
symmetric alternatives).

### Example

```js
{
  name: 'combobox',
  group: 'Form controls',
  subgroup: 'Choice',
  status: 'beta',
  aliases: ['autocomplete', 'typeahead', 'autosuggest', 'searchable select'],
  related: [
    { name: 'input', rel: 'extends' },
    { name: 'select', rel: 'alternative', when: 'Select when the list is short and fixed, and nobody types' },
    { name: 'listbox', rel: 'alternative', when: 'Listbox when the options should always be visible' },
    { name: 'command-palette', rel: 'alternative', when: 'Command Palette to run actions, not choose a value' },
  ],
}
```

### Aliases (search)

Most misses come from other libraries' names. Seed list:

| Search term                  | Minnow component                            |
| ---------------------------- | ------------------------------------------- |
| dropdown                     | Select, Menu Button                         |
| autocomplete, typeahead      | Combobox                                    |
| modal                        | Dialog                                      |
| sheet, side panel, offcanvas | Drawer                                      |
| snackbar, notification       | Toast                                       |
| toggle                       | Switch                                      |
| chip, pill                   | Tag                                         |
| spinner, loader              | Progress                                    |
| collapse, expander           | Disclosure                                  |
| range                        | Slider                                      |
| number input, stepper        | Spinbutton (and Steps, once built)          |
| splitter, resizable panes    | Window Splitter                             |
| before/after, image compare  | Comparison                                  |
| context menu                 | Menu Button (later Menubar's `minnow-menu`) |
| dropzone                     | File Upload                                 |
| tree                         | Tree view                                   |

Rendered as visible "Also called" text, Pagefind indexes them with no configuration.

### Deprecation flow

1. `@deprecated` on the class or member (manifest, typings, editor strike-through).
2. `status: 'deprecated'` and a `replaced-by` relation in `components.mjs`.
3. A one-time console warning per page, through the same mechanism as the unknown-variant warning
   (`src/internal/variant.ts`).
4. A changeset with a migration note; the page shows a notice linking the replacement.
5. Removed in the next major.

## 6. Implementation plan

Ordered by impact for the effort. Each phase is one or two PRs.

### Phase 1 — Relationships, status, aliases (highest impact)

1. Add `status`, `aliases`, `related`, `subgroup` to every entry in `components.mjs`; fold
   `planned` into `components` with `status: 'planned'`.
2. Regroup: split Content into Data, Content, Indicators; add Form controls sub-headings; add the
   two group icons in `site/src/assets/nav/groups/`.
3. In `sync-content.mjs`: render the status badge, "Also called", and "Related" (with reverse
   links); **fail the sync** on an unknown group, an unknown `related.name`, an `alternative`
   without `when`, or a missing `status`.
4. Restart `docs:dev` after editing `components.mjs` (the sidebar is otherwise stale).

Done: every component page shows status, aliases, and at least one relation; the sync fails on a
bad entry.

#### Phase 1 as built (2026-12-08)

Built as above, with these differences:

- **Status is worked out, not declared.** No component has Stage 9 results recorded, so every one
  would have been typed as `beta`. Instead `sync-content.mjs` derives it: `stable` once the spec
  records every screen reader pairing's scenarios with no failures, else `beta`. An entry may
  declare only `experimental` or `deprecated`; declaring `stable` fails the sync. The result is
  written to `site/src/data/generated/status.json`, which `PageTitle.astro` reads. All 46
  components are `beta` today. This settles open question 2.
- **`planned` stays a separate list.** Folding it into `components` would have changed six
  consumers that assume every entry is built; the list's comment now names its status instead.
- **`contains` was left out.** Sub-elements already have their own API sections; shared ones
  (`minnow-option`) are covered by the alternatives between Select, Listbox, and Combobox.
- **`alternative` texts start with the other component's title** ("Combobox when people type…"),
  which the sync checks and turns into the link, so each line reads as one sentence.
- **File Upload has no relation.** No other component does its job or is built from it; the
  sync checks that each entry is valid, not that it has one. Every other page has a Related
  section.
- Status definitions are on Get started, "Component status"; the header's status pill links there.
- The Data and Indicators sidebar icons were drawn in the existing 16px line style but are not yet
  on the Figma "Sidebar group icons" page.

### Phase 2 — Status in the manifest, changelog, choosers

1. Add `@status` and `@since` to every component class; an analyzer plugin in
   `custom-elements-manifest.config.js` (beside `omitInherited`) copies `@status` to the
   declaration. Check `status` agrees between manifest and `components.mjs`.
2. Pass `deprecated` through `scripts/build-types.mjs` into the framework typings and editor
   data; a `type-tests/` case asserts a deprecated attribute is marked.
3. Changelog page from Changesets; per-component History filtered by the `[name]` prefix;
   document the prefix in the changeset README.
4. Write the six "Choosing a component" guides from the specs' existing reasoning.
5. Component index: facet filters (form, overlay, status) as a small client script over the
   generated data (no framework).

#### Phase 2 as built (2026-12-08)

Built as above, with these differences:

- **No `@status` or `@since` tags.** Status is worked out (phase 1), so a `@status` tag would be a
  second source. Nothing is released yet (the package is 0.0.0, with 51 pending changesets), so
  every `@since` would have read the same guessed version. Instead "Added in" is worked out from
  `CHANGELOG.md` once `changeset version` writes it: the first version whose notes name the
  component. Per-member `@since` stays in phase 4.
- **Deprecation uses the analyzer's own `@deprecated`.** It reads the tag on a class, and on a
  member when the comment is above the member's decorator. `scripts/build-types.mjs` carries it
  into the typings (`@deprecated`, which editors strike through, including on the tag in every
  framework's element list), web-types (`deprecated: true`), and VS Code's data (a
  "**Deprecated.**" lead, since its format has no field). `npm run check:types` checks every
  deprecation in the manifest reaches all three; tested by deprecating Avatar and its `shape`,
  then reverted. The sync fails when a class's `@deprecated` and its `status: 'deprecated'` in
  `components.mjs` disagree, and API tables lead deprecated rows with "Deprecated.".
- **No `[name]` prefix in changeset summaries.** A change belongs to every component whose
  element it names (`<minnow-accordion>`, or `minnow-option` for Select), read in
  `site/scripts/changelog.mjs`, so the 51 existing changesets work without edits. The rule is in
  `.changeset/README.md`. A passing mention files a change under that component too, which is
  why History is headed "Changes that name `<minnow-x>`".
- **Ten components had no changeset** (Avatar, Badge, Command Palette, Drawer, File Upload, Icon,
  Pagination, Popover, Tag, Toast); one each was added from their docs and JSDoc, so every
  component page now has History.
- **Guides** are hand-written in `site/src/content/docs/guides/`, listed in
  `site/src/data/guides.mjs` (sidebar, a Guides header section, and a "Compare in a guide" link in
  each named component's Related section). The sync fails on a missing page or unknown component.
  The old `guides/` entries in `.gitignore`, `.prettierignore`, and the sync's clean-up were from
  an earlier generated folder and are gone.
- **Index filters**: "take part in forms" (from the manifest's `formAssociated`), "show content
  over the page" (a new `overlay: true` on 11 entries), and status (shown only once statuses
  differ). The filters are hidden until the script runs; a polite status says how many match. The
  home page's hard-coded "Thirty-six built, twelve planned" is now counted.

### Phase 3 — Drift checks and repository tidy-up

1. Generate `keys` and `semantics` rows from the spec tables, or add a test that fails when they
   differ; then delete the hand-copied rows.
2. Derive `composes` / `extends` from the source import graph and check the declared relations.
3. ⚑ Move the root `*-example.html` files to `demos/`, generate `demos/index.html`; amend
   CLAUDE.md section 2.
4. ⚑ Move synced guides into `docs/guides/` and update the paths in `sync-content.mjs`; amend
   CLAUDE.md.
5. Publish Contribute: templates and decisions. (Build stages, known difficulties, and testing were
   proposed too; they stay private, decided 2026-12-08. Templates and decisions were later taken
   off the site too, the same day.)

#### Phase 3 as built (2026-12-08)

All five items are built. Items 3 and 4 (⚑) were approved on 2026-12-08 (open question 3), and
CLAUDE.md section 2 is amended to match.

- **Demos** (item 3). The 35 `*-example.html` test pages moved from the repository root to
  `demos/`, keeping their names: the `-example` suffix is how 40-odd specs, the backlog, and
  `.impeccable/config.json` cite them, and those references now say `demos/<name>-example.html`
  (and `http://localhost:8000/demos/…`). The pages load `/dist/` and `/src/` by absolute path, so
  they work unchanged when the repository root is served. `demos/index.html` is generated by
  `scripts/demos-index.mjs` (`npm run demos:index`, formatted with Prettier so lint passes) from
  each page's `<title>`, not from `components.mjs`: Utilities has a page and isn't a component, and
  not every component has one. The section 2 proposal's rename to `demos/<name>.html` was not done.
- **Guides** (item 4). `docs/theming.md`, `docs/shadow-dom-a11y.md`, and
  `docs/design-system-guide.md` moved to `docs/guides/`; the sync reads them there, and every
  reference (CLAUDE.md, specs, docs, JSDoc and its manifest text) says `docs/guides/…`.
  `docs/decisions.md` stays in `docs/` (it's a record, not a guide); `docs/plans/` was not created.

- **Drift checks** (`site/scripts/drift.mjs`, run by the sync's `validateMeta()`, so the docs
  build fails on drift). The `keys` and `semantics` rows stay hand-written: they summarize what was
  built, where the spec tables are Stage 1 research, partly prose, and amended by later stages, so
  generating the rows from them would lose the decisions. Only the direction that misleads readers
  is checked: the site may leave out what a spec lists, but not claim what it doesn't.
  - Keys: every key a Keyboard row names appears in the spec's `## Keyboard` section (key names
    normalized: Return → Enter, "arrow keys" → all four, A–Z and type-ahead → characters).
  - Semantics: every ARIA role a Role row names (before its first comma, semicolon, or
    parenthesis) and every role or `aria-*` attribute another row names appears in the spec's
    `## Roles, states, and properties` section, as the attribute, its reflected property
    (`ariaActiveDescendantElement`), or a states-table row (`| Orientation |`). Common words that
    are also roles (`group`, `list`, `link`, `tree`, …) count only in Role rows.
- **Relations from imports** (same file). A component that imports another component's module at
  run time (not `import type`, not tests) must declare it as `composes` or `extends`; shared
  sub-elements (`minnow-option`, `minnow-option-group`, `minnow-menu-item`, `minnow-menu-group`,
  `minnow-menu`) don't count. A declared `composes` / `extends` needs code behind it: a direct
  import, or an internal module the two share that fewer than eight components use (Copy Button and
  Button share `form-associated`, the text fields share `text-field`, the sliders `range`). Every
  current entry passes; injected mistakes (an extra key, an unlisted role, a dropped or invented
  relation) each fail with a message naming the row.
- **Contribute** (generated, git-ignored, so the source stays in `docs/guides/`): Shadow DOM and
  accessibility only. Templates and Decisions were published, then taken off the site the same day,
  along with the build stages, testing, known difficulties, and everything about the Figma mockups:
  they're the maintainer's own process, and the Figma file is private (decided 2026-12-08).

### Phase 4 — Later

- An Angular type test, if adopters ask (the frameworks page already covers Angular's syntax).
- Per-member `@since` shown in API tables.
- "Migrating from other libraries" pages, using the competitive benchmarks the
  `component-spec-audit` skill already produces.

### Tooling

| Tool                              | Use                                            | Verdict                                                                                                                                                                                                        |
| --------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Custom Elements Manifest analyzer | source of API metadata, status, deprecation    | keep; add the `@status` plugin                                                                                                                                                                                 |
| Web Test Runner + Playwright      | tests, including the metadata and drift checks | keep                                                                                                                                                                                                           |
| Astro Starlight + Pagefind        | docs, live examples, search                    | keep; aliases improve search with no config                                                                                                                                                                    |
| Changesets                        | versions, changelog, per-component history     | keep; add the summary prefix                                                                                                                                                                                   |
| Storybook                         | isolated demos, controls                       | **don't add**: the docs site already runs live examples in plain HTML; Storybook would be a second set of examples and a second navigation to keep in step, with framework tooling in a framework-free library |
| `lit-analyzer` / `ts-lit-plugin`  | template type checks against the manifest      | optional; cheap if ESLint's Lit rules miss binding errors                                                                                                                                                      |

## 7. Open questions for the reviewer

1. Are the nine groups right, especially Indicators as its own group versus Badge in Feedback?
2. Should most components be marked `beta` until Stage 9 is recorded, or `stable` once Stages
   1–8 pass?
3. ~~Approve the two CLAUDE.md amendments (⚑): `demos/` and `docs/guides/`.~~ Approved and
   built 2026-12-08.
