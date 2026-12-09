# Localization (locale registry) specification

**Status:** built 2026-12-01 (design approved); CLAUDE.md diff applied 2026-12-01
**Approval:** Kelsey Jackson, 2026-12-01, in chat: "Approve as drafted" (decisions A–H, each the
recommended option).
**Requested:** 2026-12-01 ("Locale registry"), from the competitive review's recommendation 6:
"Centralize built-in strings: a locale registry that falls back to the document `lang`, keeping
the per-element attributes." This changes the defaults of public properties in 12 components, so
it is drafted for approval first, as a component's Stage 2 is.

## The built-in text today

Every string a component shows or announces on its own, with how it can be changed now (one
element at a time):

| Component            | Text (English)                                             | Override today                                      |
| -------------------- | ---------------------------------------------------------- | --------------------------------------------------- |
| Breadcrumb           | "Breadcrumb" (the `nav`'s name)                            | `label`                                             |
| Carousel             | "carousel" (role description)                              | `role-description`                                  |
|                      | "slide" (slide role description)                           | `slide-role-description`                            |
|                      | "Previous slide", "Next slide"                             | `previous-label`, `next-label`                      |
|                      | "Start automatic slide show", "Stop automatic slide show"  | `start-label`, `stop-label`                         |
|                      | "Choose slide to display" (the tab list's name)            | `picker-label`                                      |
|                      | "3 of 5" (an unnamed slide)                                | `slideLabelFormatter`                               |
| Combobox             | "Choose an option from the list." (`restrict` error)       | `restrict-message`                                  |
|                      | "No suggestions", "1 suggestion", "5 suggestions" (status) | `resultsFormatter`                                  |
| Copy Button          | "Copy" (name with no label), "Copied", "Couldn't copy"     | `label`, `copied-label`, `error-label`              |
| Dialog, Alert Dialog | "Close" (the close button)                                 | `close-label`                                       |
| Input                | "Show password", "Clear"                                   | `reveal-label`, `clear-label`                       |
| Link                 | "(opens in a new tab)", "(external site)", "(download)"    | `new-tab-label`, `external-label`, `download-label` |
| Multi-Thumb Slider   | "Minimum", "Maximum" (the thumbs' names)                   | `lower-label`, `upper-label`                        |
| Progress             | "Loading" (name with no label)                             | `label` (with `hide-label`)                         |
| Spinbutton           | "Increase", "Decrease"                                     | `increment-label`, `decrement-label`                |
| Table                | "Sorted by Age, ascending" (status)                        | `sortFormatter`                                     |
| Textarea             | "120 of 500 characters", "20 characters left" (count)      | `countFormatter`                                    |

Not in scope: text authors write (labels, hints, errors they set), the browser's own validation
messages (already in the browser's language), and value formatters that have no default
(`valueFormatter` on Slider, Multi-Thumb Slider, Spinbutton, and Window Splitter).

## How others do it

- **Shoelace / Web Awesome:** a shared registry (`registerTranslation()`) of translation objects
  keyed by language code (`$code`, `$name`, `$dir`, then terms; a term is a string or a function
  for counts and parameters). Each element resolves its language from its own `lang`, then the
  nearest ancestor's, then `<html lang>`, falling back from a region (`fr-CA`) to the language
  (`fr`) to English, and re-renders when `<html lang>` changes. Translations ship as separate
  modules.
- **Spectrum Web Components:** language comes from the surrounding `<sp-theme lang>`.
- **Material Web:** no registry; every string is an attribute.

## Reviewer decisions

Approved as drafted on 2026-12-01: each decision below is the recommended option (bold).

- **A. A registry, Shoelace's shape.** **`registerTranslation(...translations)`, exported from
  `minnow` and `minnow/localize`. A translation is an object: `$code` (a language tag, `fr` or
  `fr-CA`), `$name` (its own name, "Français"), then any of the terms in decision D.** Terms left
  out fall back (decision B). Registering a code again merges the new terms over the old.
  - Alternative: no registry; keep the per-element attributes only (Material Web's way).
- **B. Which language an element uses.** **Its own `lang`, else the nearest ancestor's `lang`
  (crossing shadow roots through their hosts), else `<html lang>`, else `en`. Then the
  translation for that exact code, else its language without the region (`fr-CA` → `fr`), else
  English, term by term.** Elements re-render when `<html lang>` changes or a translation is
  registered. A `lang` changed on another ancestor after render is picked up on the element's next
  update (documented).
- **C. Precedence.** **The element's own attribute (`close-label="Fermer"`) or formatter property
  wins, then the registry, then English.** The 26 overrides stay as they are, so nothing an author
  set changes.
  - **This changes the properties' defaults:** `closeLabel` and the others read `undefined` until
    set (meaning "use the locale"), not the English text. Minnow isn't published yet, so no one
    depends on the old defaults; the changeset says so anyway. The docs give each property's
    English default as the `en` term.
  - The formatter properties (`resultsFormatter`, `sortFormatter`, `slideLabelFormatter`) also
    default to `undefined`, and fall back to the term.
- **D. Terms.** **One flat set, named by what they say, shared where components say the same
  thing:**

  | Term                | English                                                                            | Used by                            |
  | ------------------- | ---------------------------------------------------------------------------------- | ---------------------------------- |
  | `breadcrumb`        | Breadcrumb                                                                         | Breadcrumb                         |
  | `carousel`          | carousel                                                                           | Carousel (role description)        |
  | `slide`             | slide                                                                              | Carousel (role description)        |
  | `previousSlide`     | Previous slide                                                                     | Carousel                           |
  | `nextSlide`         | Next slide                                                                         | Carousel                           |
  | `startSlideShow`    | Start automatic slide show                                                         | Carousel                           |
  | `stopSlideShow`     | Stop automatic slide show                                                          | Carousel                           |
  | `chooseSlide`       | Choose slide to display                                                            | Carousel                           |
  | `slideOf`           | `(n, total) => \`${n} of ${total}\``                                               | Carousel                           |
  | `chooseFromList`    | Choose an option from the list.                                                    | Combobox                           |
  | `suggestions`       | `(count) => …` ("No suggestions", "1 suggestion", "5 suggestions")                 | Combobox                           |
  | `copy`              | Copy                                                                               | Copy Button                        |
  | `copied`            | Copied                                                                             | Copy Button                        |
  | `copyFailed`        | Couldn't copy                                                                      | Copy Button                        |
  | `close`             | Close                                                                              | Dialog, Alert Dialog               |
  | `showPassword`      | Show password                                                                      | Input                              |
  | `clear`             | Clear                                                                              | Input                              |
  | `opensInNewTab`     | (opens in a new tab)                                                               | Link                               |
  | `externalSite`      | (external site)                                                                    | Link                               |
  | `download`          | (download)                                                                         | Link                               |
  | `minimum`           | Minimum                                                                            | Multi-Thumb Slider                 |
  | `maximum`           | Maximum                                                                            | Multi-Thumb Slider                 |
  | `increase`          | Increase                                                                           | Spinbutton                         |
  | `decrease`          | Decrease                                                                           | Spinbutton                         |
  | `sortedBy`          | `(header, direction) => …` ("Sorted by Age, ascending")                            | Table                              |
  | `characterCount`    | `(count, max) => …` ("120 of 500 characters")                                      | Textarea (added 2026-12-01)        |
  | `charactersLeft`    | `(remaining) => …` ("20 characters left", "No characters left")                    | Textarea (added 2026-12-01)        |
  | `comparisonDivider` | Comparison divider                                                                 | Comparison                         |
  | `comparisonBefore`  | Before                                                                             | Comparison                         |
  | `comparisonAfter`   | After                                                                              | Comparison                         |
  | `comparisonValue`   | `(before, after, beforeLabel, afterLabel) => …` ("Before 60%, After 40%")          | Comparison                         |
  | `loading`           | Loading                                                                            | Progress (added 2026-12-02)        |
  | `chooseFiles`       | `(multiple) => …` ("Choose files", "Choose file")                                  | File Upload (added 2026-12-05)     |
  | `replaceFile`       | Replace file                                                                       | File Upload (added 2026-12-05)     |
  | `dropFiles`         | `(multiple) => …` ("Drop files here", "Drop a file here")                          | File Upload (added 2026-12-05)     |
  | `dropToAdd`         | `(count?) => …` ("Drop to add 3 files", "Drop to add files")                       | File Upload (added 2026-12-05)     |
  | `noFileChosen`      | `(multiple) => …` ("No files chosen", "No file chosen")                            | File Upload (added 2026-12-05)     |
  | `filesChosen`       | `(count) => …` ("3 files chosen")                                                  | File Upload (added 2026-12-05)     |
  | `chosenFiles`       | Chosen files                                                                       | File Upload (added 2026-12-05)     |
  | `removeFile`        | `(name) => …` ("Remove report.pdf")                                                | File Upload (added 2026-12-05)     |
  | `filesAdded`        | `(count) => …` ("2 files added")                                                   | File Upload (added 2026-12-05)     |
  | `fileRemoved`       | `(name) => …` ("report.pdf removed")                                               | File Upload (added 2026-12-05)     |
  | `fileAlreadyChosen` | `(name) => …` ("report.pdf is already chosen")                                     | File Upload (added 2026-12-05)     |
  | `fileRejected`      | `(name, reason, limit) => …` ("notes.txt wasn't added: not an accepted file type") | File Upload (added 2026-12-05)     |
  | `removeTag`         | `(label) => …` ("Remove Apples")                                                   | Tag (added 2026-12-06)             |
  | `tagRemoved`        | `(label) => …` ("Apples removed")                                                  | Tag (added 2026-12-06)             |
  | `notifications`     | `(hotkey) => …` ("Notifications (F8)")                                             | Toast (added 2026-12-07)           |
  | `closeToast`        | `(text) => …` ("Close: Message sent")                                              | Toast (added 2026-12-07)           |
  | `badgeOverflow`     | `(max) => …` ("99+")                                                               | Badge (added 2026-12-07)           |
  | `pagination`        | Pagination                                                                         | Pagination (added 2026-12-08)      |
  | `page`              | `(page) => …` ("Page 3")                                                           | Pagination (added 2026-12-08)      |
  | `previous`          | Previous                                                                           | Pagination (added 2026-12-08)      |
  | `next`              | Next                                                                               | Pagination (added 2026-12-08)      |
  | `previousPage`      | Previous page                                                                      | Pagination (added 2026-12-08)      |
  | `nextPage`          | Next page                                                                          | Pagination (added 2026-12-08)      |
  | `pageOf`            | `(page, total) => …` ("Page 3 of 20")                                              | Pagination (added 2026-12-08)      |
  | `commandPalette`    | Command palette                                                                    | Command Palette (added 2026-12-08) |
  | `searchCommands`    | Search commands…                                                                   | Command Palette (added 2026-12-08) |
  | `noResults`         | No results                                                                         | Command Palette (added 2026-12-08) |
  | `results`           | `(count) => …` ("No results", "1 result", "5 results")                             | Command Palette (added 2026-12-08) |
  | `moreControls`      | More controls                                                                      | Toolbar (added 2026-12-08)         |

  Functions take the numbers or words they need, so a translation can handle plurals and word
  order (`Intl.PluralRules` is available to them).

  A term's writing direction is that of the translation that supplies it
  (`LocalizeController.termDirection(key)`, added 2026-12-08): the built-in English is left to
  right even on a right-to-left page. Components use it for text of digits and symbols whose
  order the page's direction would otherwise decide (Badge's "99+"; badge.spec.md).

- **E. Shared code.** **`src/internal/localize.ts`: the registry, and a Lit reactive controller
  (`LocalizeController`) each of the 12 components adds, with `term(key, ...args)`.** The
  registry lives on `globalThis` under `Symbol.for('minnow.translations')`, so a page that loads
  more than one copy of Minnow (the CDN bundle and a component module, or two micro-frontends)
  shares one registry.
- **F. Translations shipped.** **English only, built in.** Shipping other languages means someone
  fluent reviews each one, and a wrong or awkward screen reader announcement is worse than an
  English one the page can fix. The docs show a complete French example to copy. Community
  translations can come later as `minnow/translations/<code>`.
- **G. Docs and tests.**
  - **Docs:** a "Translating Minnow" page in the docs (in Get started's section), with the term
    table, a full example, how the language is chosen, and the per-element overrides. Each of the
    12 components' docs points to it next to its label attributes.
  - **Tests:** the controller's own tests (resolution order, region fallback, merging, the shared
    registry, re-rendering on `<html lang>` change and on registration), and one test per
    component that a registered translation reaches its text and that its attribute still wins.
- **H. Recording it.** **This spec in `docs/`, a changeset, and, as a diff for approval at the
  end, CLAUDE.md section 6: a "Built-in text" rule (every string a component shows or announces
  on its own is a registry term with an attribute or formatter override) and a section 5 note if
  anything is found while building.**

### API summary

```js
import { registerTranslation } from 'minnow'; // or 'minnow/localize'

registerTranslation({
  $code: 'fr',
  $name: 'Français',
  close: 'Fermer',
  opensInNewTab: '(s’ouvre dans un nouvel onglet)',
  suggestions: (count) =>
    count === 0 ? 'Aucune suggestion' : count === 1 ? '1 suggestion' : `${count} suggestions`,
  // …
});
```

```html
<html lang="fr">
  …
  <minnow-dialog label="Paramètres">…</minnow-dialog>
  <!-- "Fermer" -->
  <minnow-dialog label="Settings" lang="en">…</minnow-dialog>
  <!-- "Close" -->
  <minnow-dialog label="Paramètres" close-label="Quitter">…</minnow-dialog>
  <!-- "Quitter" -->
</html>
```

Types: `MinnowTranslation` (every term optional except `$code` and `$name`) and
`MinnowTranslationTerms`, exported from `minnow`.

## Build results (2026-12-01)

- **The registry:** `src/internal/localize.ts`: the built-in English, `registerTranslation()`
  (codes lowercased; a second registration merges), `languageOf()` (own `lang`, ancestors across
  shadow roots, `<html lang>`, English), `lookup()` (exact code, then the language, then English,
  term by term), and `LocalizeController` (`term(key, ...args)`). The registry and the set of
  connected hosts live on `globalThis[Symbol.for('minnow.translations')]`; one `MutationObserver`
  on `<html lang>` and every registration re-render the connected hosts.
- **Public API:** `registerTranslation`, `MinnowTranslation`, and `MinnowTranslationTerms` from
  `minnow` and a new `minnow/localize` entry (`src/localize.ts`); the CDN build adds
  `dist/cdn/localize.js`, sharing the registry with autoloaded elements (checked by
  `npm run check:cdn`).
- **The 12 components:** each of the 26 overrides defaults to `undefined` and falls back to its term
  (decision C); the three formatters too, through a small helper where one is used twice
  (Combobox's `resultsText()`). The two default formatter functions (Combobox, Table) are gone.
  Every property's JSDoc names its term and the English text, so the manifest and the site's API
  tables say where the default comes from; the docs' hand-written API tables say "locale: `term`".
- **Tests:** `src/internal/localize.test.ts`, 14 tests, passing in Chromium, Firefox, and WebKit:
  - language resolution (own, ancestor, across a shadow root, `<html lang>`, English);
  - term-by-term fallback through a region, merging, and an unknown language;
  - the shared registry;
  - re-rendering on `<html lang>` changes and on registration;
  - one test per component with a full French translation, each also checking that the
    component's attribute still wins.

  Seven older tests that read the English defaults or the default formatters now check
  `undefined` and the terms instead. The full suite passes: 2048 per engine, with Firefox's 2 known
  drag skips. One Firefox run failed Tree view's hover test; it passed alone three times and in the
  next full run (the background-tab hover timing seen before).

- **Docs:** "Translating Minnow" (`/localization/`, after Get started in the sidebar): registering,
  the CDN, which language a component uses, the per-element overrides, and every term. The
  translation sections of Breadcrumb, Dialog, Copy Button, Table, and Link point to it.
- **Found, not fixed (docs site):** Expressive Code, the docs site's code highlighter, makes every
  code block that scrolls sideways a `region` with no name, so a page with two or more wide code
  blocks fails axe's `landmark-unique` (this page has three). It's site-wide and comes from the
  highlighter, not Minnow; a follow-up.
- **Changeset:** `.changeset/localization.md` (minor), which calls out the property defaults
  changing to `undefined`.
- **CLAUDE.md:** a section 6 "Built-in text" rule, drafted as a diff for approval
  (`l10n-claude.diff` in the session scratchpad); applied 2026-12-01.
