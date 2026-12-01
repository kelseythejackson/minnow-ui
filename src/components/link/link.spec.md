# `minnow-link` specification

**Status:** Stage 8 done 2026-12-01 (documentation); Stage 9 plan and test page written 2026-12-01, manual pass pending (human tester); Stage 10 dry run done 2026-12-01, CLAUDE.md diff applied
**Approval:** Kelsey Jackson, 2026-12-01, in chat: "Approve as drafted" (decisions A–H, each the
recommended option, including B's and D's writes to the author's `<a>`: `aria-current` and the
hint span).
**Requested:** 2026-12-01 ("build the link"). Backlog row 16: "Native-first link with consistent
focus, visited, and current-page styles". CLAUDE.md section 1 makes Link an exception to "don't
re-implement a native element", on one condition: **this Stage 1 must name the gap it fills over
a native `<a href>`, or the component is dropped.** The section "The gap over a native link" below
answers that, and decision A in Stage 2 settles it.

Items marked **verify** were not confirmed for this draft. Items marked **measured** were tested on
2026-12-01 with Playwright in Chromium, Firefox, and WebKit (Chromium's tree through CDP), on three
links in one sentence (script: the session scratchpad, `link-probe.mjs`):

- **Model S:** the host renders a shadow `<a href>` around a slot, with `delegatesFocus`. This is
  what Breadcrumb's items do today.
- **Model W:** the host wraps the author's own light-DOM `<a href>`, styled from the shadow root
  with `::slotted(a)`.
- **Model N:** a plain native `<a href>`, as the baseline.

## APG pattern link

- Pattern: [Link](https://www.w3.org/WAI/ARIA/apg/patterns/link/) (read 2026-12-01).
  - A link is an interactive reference to a resource, on the same page or elsewhere.
  - The pattern's only note strongly encourages a native `<a href>`.
  - With `role="link"` the browser adds none of a link's behavior (navigation, the context menu);
    providing it is the author's job.
- Example: [Link Examples](https://www.w3.org/WAI/ARIA/apg/patterns/link/examples/link/) (read
  2026-12-01, last updated 4 March 2026):
  - A `span` with text, an `img` with `alt`, and a `span` named by `aria-label` whose text comes
    from CSS. Each has `role="link"` and `tabindex="0"`.
  - Its bold note: use `<a>` whenever possible, because browsers give native links features such
    as opening in a new window and copying the address.
  - Not for production; test with assistive technology first.

## What exists (measured, and in Minnow)

- **A native `<a href>` already has the role, name, keyboard behavior, and every browser
  feature:** Enter, the context menu, a new tab or window on modifier-click and middle-click,
  copying the address, the status bar, dragging, `:visited`, history, and crawling. Nothing in the
  pattern's keyboard table is missing from it.
- **Models S and W both work as links in all three engines (measured):**
  - A modifier-click opened a new page for each of the three links, and the page itself stayed
    put.
  - Keyboard focus reached each in order, and each took its own focus ring: Model S from the
    shadow `a:focus-visible`, Model W from `::slotted(a:focus-visible)` (supported in all three
    engines). The native link kept the browser's ring.
  - CDP: `link "the shadow link"`, `link "the wrapped link"`, and `link "the native link"`, each
    with its URL.
- **Model S loses things a native link has (measured):**
  - Its `<a>` is not in `document.links`, before or after the element is defined, in any engine.
    Tools that read the page's links (link checkers, keyboard-hint extensions, some crawlers) don't
    see it.
  - Before its script runs, or without JavaScript, it is not a link at all. Model W's light-DOM
    `<a>` is a link from the first paint.
  - Not measured, for Stage 9: the context menu, the status bar, dragging, and `:visited` on a
    shadow `<a>` (`getComputedStyle()` hides visited colors, so this can't be tested
    automatically).
- **In Minnow already:**
  - Tokens: `--minnow-color-link` and `--minnow-color-link-visited`, documented at 8.39:1 and
    12.42:1 on the light surface, and 8.97:1 and 5.84:1 on the dark one.
  - Utilities: `.mn-prose a` styles links inside prose (link color, underline, visited color,
    a focus ring), and `.mn-fg--link` sets the link color.
  - Breadcrumb's items use Model S, with `aria-current="page"` on the current page.

## The gap over a native link

Styling alone isn't a gap: a utility class (`.mn-prose a` today, or a `.mn-link` class) gives a
native link the tokens' colors, the focus ring, and the visited color with no JavaScript and no
shadow DOM. What a native link doesn't do, and a component could:

| Gap                                   | What native does                                                               | What a component could add                                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| New tab or window (`target="_blank"`) | Opens it silently; `rel="noopener"` is implied by modern browsers for `_blank` | Tell people before they activate it (WCAG technique G201): visible icon plus hidden text "(opens in a new tab)", localizable                   |
| External site                         | Nothing                                                                        | An optional "external" marker, with hidden text                                                                                                |
| Current page                          | Nothing; authors set `aria-current="page"` by hand                             | Set `aria-current="page"` when the link's URL matches the page's (opt-in, as path rules vary), with a current-page style                       |
| Downloads (`download`)                | Downloads silently                                                             | Announce the file type and size ("PDF, 2 MB") from attributes                                                                                  |
| Consistent styling outside prose      | Browser defaults, and different focus rings per engine                         | The same tokens and ring anywhere, with parts and component tokens. A utility class can do this too, so this alone doesn't justify a component |

If Stage 2 decides these behaviors aren't worth a component, the alternative is to drop it: add a
`.mn-link` utility class (with `--current`, `--external`, and `--new-tab` modifiers and documented
hidden-text markup) and close the backlog row.

## Roles, states, and properties

| Item        | Value(s)                                                      | APG requirement                               |
| ----------- | ------------------------------------------------------------- | --------------------------------------------- |
| Link        | role `link`: native `<a href>` (implicit)                     | Required; the pattern strongly prefers native |
| Name        | the link's text, or `alt` / `aria-label` for an image or icon | Required                                      |
| Focusable   | native (in the Tab order); `tabindex="0"` only for ARIA links | Required                                      |
| Current     | `aria-current="page"` (or `location`, `step`) when it applies | Not in the pattern; common (Breadcrumb, nav)  |
| Description | hidden text, or `aria-describedby`, for "opens in a new tab"  | Not in the pattern; WCAG technique G201       |

## Keyboard

| Key                    | Action                                                                 |
| ---------------------- | ---------------------------------------------------------------------- |
| Enter                  | Follows the link and moves focus to its target                         |
| Shift + F10 (optional) | Opens the link's context menu (native links have it; ARIA links don't) |

A native link does both already. A component adds no keys.

## Focus rules

- The link is one Tab stop: the native `<a>` itself (Model W), or the shadow `<a>` through
  `delegatesFocus` (Model S).
- A visible `:focus-visible` ring at 3:1 (CLAUDE.md 3.5), from the focus ring tokens.
- No focus management: following a link is navigation, and the browser moves focus.

## Flagged risks

| Source (section 5 row or "new")                | Difficulty                                                                                                                                                       | Mitigation (Stage 2 decides)                                                                                                                                                                    |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| new: whether to build it (CLAUDE.md section 1) | Styling is a utility class's job; only behaviors justify a component                                                                                             | Decision A: build it for the behaviors in "The gap", or drop it for a `.mn-link` utility                                                                                                        |
| new: model                                     | Model S isn't in `document.links` and isn't a link without JavaScript (measured); Model W keeps the author's link but means Minnow writes attributes on it       | Model W (as Table wraps the author's `<table>`), writing only `aria-current` and the new-tab description, with approval as Table's decision C; or Model S (as Breadcrumb), accepting the losses |
| All (IDREFs across shadow boundaries)          | A "new tab" description in the shadow root can't be referenced by `aria-describedby` from the light-DOM `<a>`                                                    | Hidden text inside the `<a>` (light DOM, so it is part of the name, as most sites do), or element reflection (`ariaDescribedByElements`) from the `<a>` to a light-DOM element; Stage 2         |
| new: `:visited` and privacy                    | Browsers limit `:visited` to color properties and hide it from `getComputedStyle()`; whether `::slotted(a:visited)` and a shadow `a:visited` apply is unmeasured | Color only, from `--minnow-color-link-visited`; check by eye in Stage 6 and Stage 9                                                                                                             |
| new: current-page matching                     | Trailing slashes, query strings, hashes, and section pages ("is /docs/ current on /docs/link/?") vary by site                                                    | Opt-in (`current="auto"`) with an exact-path rule, plus `current="page"` set by hand; Stage 2                                                                                                   |
| new: built-in text                             | "(opens in a new tab)" and download text are English                                                                                                             | Attributes to override, as Carousel's labels; or the locale registry from the competitive review, if it comes first                                                                             |
| new: Breadcrumb                                | Breadcrumb's items are Model S today, so they have Model S's losses                                                                                              | Out of scope here; if Model W is chosen, a follow-up decides whether Breadcrumb's items move to it                                                                                              |
| Forced colors                                  | Links must stay distinct in forced colors: the system `LinkText` color, and an underline so color isn't the only cue                                             | Component tokens set to `LinkText` inside `@media (forced-colors: active)`; always underline (or underline on hover with a non-color cue); Stage 2                                              |
| All (testing)                                  | The context menu, status bar, dragging, and `:visited` can't be checked automatically                                                                            | Stage 9, against a native link in the same browser                                                                                                                                              |

## Semantics placement (Stage 2 decides)

- A native element exists, so CLAUDE.md 3.3's first branch applies: the semantics are a native
  `<a href>`.
  - **Model W:** the author's light-DOM `<a>` (no shadow element carries the role).
  - **Model S:** a shadow `<a>`, with the name from slotted text (as Breadcrumb).
- Nothing as `role` / `aria-*` attributes on the host.

## Questions for Stage 2

- A. Build it, or drop it for a `.mn-link` utility.
- B. Model: W (wrap the author's `<a>`) or S (shadow `<a>`).
- C. Which behaviors: new tab, external, current page (automatic and manual), download details.
- D. How the "new tab" and download text is exposed (hidden text in the link, or a description).
- E. Underline rule, current-page style, and forced colors.
- F. Built-in text and its overrides.
- G. Whether Breadcrumb's items follow (a follow-up, not this build).

## Reviewer decisions

Approved as drafted on 2026-12-01: each decision below is the recommended option (bold).

- **A. Build it or drop it.** **Build it, for the behaviors a native link lacks: telling people
  that a link opens a new tab, marking the current page, and describing downloads.** Styling comes
  with it, but isn't the reason.
  - Alternative: drop it. Add a `.mn-link` utility class (with `--current`, `--external`, and
    `--new-tab` modifiers and documented hidden-text markup) and close the backlog row.
- **B. Model.** **Model W: `<minnow-link>` wraps the author's own `<a href>`**, its one direct
  element child. The link stays native, light DOM, in `document.links`, and works before (or
  without) JavaScript, as measured.
  - Minnow writes only what decisions C and D name onto that `<a>`. This is the same kind of
    exception as Table's decision C, and needs your approval.
  - With no `<a href>` child, or more than one, the element does nothing extra and warns once in
    the console (as Card warns about a missing heading).
  - Alternative: Model S (a shadow `<a>`, as Breadcrumb), losing `document.links` and the no-script
    link.
- **C. Behaviors.**
  - **New tab:** **automatic when the `<a>` has `target="_blank"`** (or any target other than
    `_self`, `_parent`, `_top`): a visible icon and the hint "(opens in a new tab)". Minnow doesn't
    write `rel`; browsers already treat `_blank` as `noopener`.
  - **External:** **`external` on the host** adds an "external site" icon and hint. Not
    automatic, since "external" depends on the site.
  - **Current page:** **`current` on the host, mirroring `aria-current`'s values (`page`, `step`,
    `location`, `date`, `time`, `true`), sets `aria-current` on the `<a>` and the current style.
    `current="auto"` sets `aria-current="page"` when the link's URL is the page's (same origin and
    path, ignoring one trailing slash, the query, and the hash)**, checked on connect, when `href`
    changes, and on `popstate` and `hashchange`. Single-page apps that route with `pushState` call
    `checkCurrent()`.
  - **Download:** **when the `<a>` has `download`, the hint is "(download)", plus the host's
    `file-info` text when set ("PDF, 2 MB").**
- **D. How the hints are exposed.** **Minnow appends one `<span data-minnow-link-hint>` as the
  `<a>`'s last child: an `aria-hidden` icon and visually hidden hint text.** The hint is then part
  of the link's name in every engine and every screen reader (with no ID reference across trees),
  is read in links lists, and the icon sits inside the link's underline and click area. It is
  styled by one zero-specificity stylesheet adopted into the link's root, as Table does. Minnow
  removes the span when no hint applies.
  - Alternative: `aria-description` on the `<a>` (less markup, but read later or not at all by some
    screen readers, and not in links lists).
- **E. Look.**
  - **Underlined always** (color is never the only cue, WCAG 1.4.1), with token thickness and
    offset. Hover thickens the underline.
  - **Visited:** `--minnow-link-color-visited`, color only, as browsers allow.
  - **Current:** the current color and strong weight, still underlined, plus `aria-current`.
  - **Focus:** the focus ring tokens through `::slotted(a:focus-visible)` (measured to work in all
    three engines).
  - **Forced colors:** `LinkText` for links and `CanvasText` for the focus ring; the icon follows
    the text color.
- **F. Built-in text.** **English defaults, overridable per link with `new-tab-label`,
  `external-label`, and `download-label`, as Carousel's labels.** If the locale registry from the
  competitive review is built later, these fall back to it.
- **G. Breadcrumb.** **Out of this build.** Once Link ships, a follow-up decides whether Breadcrumb's
  items move to Model W (they would gain `document.links` and the no-script link).
- **H. Names, parts, tokens.** **`<minnow-link>` (class `MinnowLink`); part `base` (the wrapper
  around the slot); the `--minnow-link-*` tokens below.** The hint span is light DOM, so it has no
  part; it takes the link's color.

### Deviations from APG

None. The pattern recommends a native link, and Model W keeps the author's.

## API (approved 2026-12-01)

```html
<p>
  Read the
  <minnow-link><a href="/docs/">documentation</a></minnow-link
  >, the
  <minnow-link><a href="https://github.com/example/minnow" target="_blank">source</a></minnow-link
  >, or the
  <minnow-link file-info="PDF, 2 MB"><a href="/guide.pdf" download>printable guide</a></minnow-link
  >.
</p>
<nav aria-label="Docs">
  <minnow-link current="auto"><a href="/docs/link/">Link</a></minnow-link>
</nav>
```

### Properties and attributes

| Property        | Attribute        | Type                                                                                  | Default                  | Reflects | Description                                                                   |
| --------------- | ---------------- | ------------------------------------------------------------------------------------- | ------------------------ | -------- | ----------------------------------------------------------------------------- |
| `current`       | `current`        | `'page' \| 'step' \| 'location' \| 'date' \| 'time' \| 'true' \| 'auto' \| undefined` | none                     | Yes      | Sets `aria-current` on the `<a>`; `auto` sets `page` when the URL matches (C) |
| `external`      | `external`       | `boolean`                                                                             | `false`                  | Yes      | Marks a link to another site: icon and hint (C)                               |
| `fileInfo`      | `file-info`      | `string`                                                                              | none                     | No       | Download details added to the hint, such as "PDF, 2 MB" (C)                   |
| `newTabLabel`   | `new-tab-label`  | `string`                                                                              | `'(opens in a new tab)'` | No       | The new-tab hint (F)                                                          |
| `externalLabel` | `external-label` | `string`                                                                              | `'(external site)'`      | No       | The external hint (F)                                                         |
| `downloadLabel` | `download-label` | `string`                                                                              | `'(download)'`           | No       | The download hint, before `file-info` (F)                                     |
| `link`          | none             | `HTMLAnchorElement \| null`                                                           | n/a                      | n/a      | Read-only: the wrapped `<a>`                                                  |

Method: `checkCurrent()` re-runs `current="auto"`'s match (for `pushState` routing).

### Events

None. The `<a>`'s own `click`, `focus`, and `keydown` pass through, as native.

### Slots and parts

- Default slot: the author's `<a href>`, its one element child.
- Part: `base` (the inline wrapper).

### Tokens

| Token                                                   | Fallback                      | Used for                               |
| ------------------------------------------------------- | ----------------------------- | -------------------------------------- |
| `--minnow-link-color`                                   | `--minnow-color-link`         | Link text and underline                |
| `--minnow-link-color-visited`                           | `--minnow-color-link-visited` | Visited links (color only)             |
| `--minnow-link-color-hover`                             | `--minnow-color-link`         | Hovered links                          |
| `--minnow-link-color-current`                           | `--minnow-color-text`         | The current page's link                |
| `--minnow-link-underline-thickness`                     | `--minnow-border-width`       | The underline                          |
| `--minnow-link-underline-thickness-hover`               | `--minnow-focus-ring-width`   | The underline on hover                 |
| `--minnow-link-underline-offset`                        | `--minnow-space-1`            | The underline's distance from the text |
| `--minnow-link-icon-size`                               | `1em`, from a size token      | The new-tab, external, download icons  |
| `--minnow-link-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`       | Keyboard focus                         |

### Semantics

- **The link:** the author's native `<a href>`, untouched except for `aria-current` (C) and the
  hint span (D), both written only while they apply and removed after.
- **Host:** no role (it is a plain inline wrapper); nothing as `role` / `aria-*` attributes on it.
- **Hint span:** `aria-hidden` icon; text hidden visually but read as part of the link's name.

### Keyboard summary

| Key                           | Action                           |
| ----------------------------- | -------------------------------- |
| Tab                           | To the link (native)             |
| Enter                         | Follows the link (native)        |
| Shift + F10, context menu key | The browser's link menu (native) |

## Stage 3 results (2026-12-01)

- **Files:**
  - `link.ts`: `MinnowLink`, registered as `minnow-link`, with `MinnowLinkCurrent` for
    `current`'s values.
  - `link.styles.ts`: structure only. The host and its `base` part are inline, so the link sits
    in running text as a native one does.
  - `link.test.ts`: one smoke test.
  - Exports: from `src/index.ts` (`MinnowLink` and `MinnowLinkCurrent`), and as `minnow/link` in
    `package.json`.
- **Class:** every property in the API is typed, with JSDoc for the manifest:
  - `current` (reflected), `external` (reflected), `fileInfo` (`file-info`), and the three
    labels (`new-tab-label`, `external-label`, `download-label`) with their English defaults;
  - `link`, read-only: the one `<a>` element child, or `null` when there is none or more than one;
  - `checkCurrent()`, a stub that re-renders until Stage 4 adds the match.
- **Render:** `<span part="base">` around the default slot. The author's `<a>` stays in the light
  DOM; nothing is written onto it yet (Stage 4 adds `aria-current` and the hint span).
- **Checks:**
  - Typecheck, ESLint, and Prettier are clean.
  - `npm run build` emits `dist/components/link/`.
  - The manifest lists `minnow-link` with 6 attributes, 1 part, and the public `link` and
    `checkCurrent()`.
  - The smoke test passes in Chromium, Firefox, and WebKit. It covers:
    - registration;
    - the author's `<a>` slotted and still in `document.links`;
    - the inline display;
    - the defaults, attribute names, and reflection;
    - `link` being `null` with no `<a>` or with two.

## Stage 4 results (2026-12-01)

- **The link (B):** the author's native `<a href>`, untouched except for the two writes below.
  The host has no role and no `role` / `aria-*` attributes (tested). A `MutationObserver` on the
  host (its children, and the `<a>`'s `href`, `target`, `download`, and `aria-current`)
  re-syncs; Minnow's own writes are dropped from its queue so they don't loop.
- **`aria-current` (C):**
  - `current` passes `aria-current`'s values on as they are (`page`, `step`, `location`,
    `date`, `time`, `true`); other values set nothing.
  - `current="auto"` sets `page` when the link's URL has the page's origin and path (one
    trailing slash, the query, and the hash ignored). It is re-checked on connect, on any
    attribute change, on `popstate` and `hashchange`, and by `checkCurrent()` (for `pushState`
    routing).
  - Minnow removes only the `aria-current` it wrote: an author's own value on the `<a>`, with no
    `current` on the host, is left alone.
- **The hint (C, D):**
  - New tab from `target` (any target but `_self`, `_parent`, `_top`), external from `external`,
    and a download from `download`, with `file-info` added as "(PDF, 2 MB)". The texts are
    read in that order, from the three label attributes.
  - One `<span data-minnow-link-hint>` is appended as the `<a>`'s last child: one `aria-hidden`
    icon (the most specific: download, then external, then new tab) and the visually hidden
    text. It is kept last when the author adds content, and removed when no hint applies.
  - **Styled through CSSOM properties (`element.style`), not an adopted stylesheet** (decision D
    named Table's adopted sheet). The visually hidden text must win over any author rule, as
    the `mn-visually-hidden` utility does with `!important`, and inline styles do. Writing them
    through `element.style` is allowed under a Content Security Policy that blocks `style`
    attributes. The icon still reads its size and gap from tokens.
  - **Two tokens added:** the semantic `--minnow-size-icon-inline` (0.875em) and
    `--minnow-space-icon-inline` (0.25em) in `tokens.css`, so the icon scales with the link's
    text; and the component token `--minnow-link-icon-gap`, which wasn't in the approved token
    table.
- **Replacing or removing:** a replaced `<a>` gets Minnow's writes taken back and the new one gets
  them; disconnecting takes them back. With no `<a>` or more than one, nothing is written and a
  console warning is logged once per page.
- **Chromium's tree, through CDP** (`cdp-link.mjs` in the session scratchpad):
  - `link "Documentation"`;
  - `link "Source (opens in a new tab)"`;
  - `link "Example (external site)"`;
  - `link "Guide (download) (PDF, 2 MB)"`;
  - `link "Get started"` (with `aria-current="page"` from `auto` in the DOM; CDP doesn't report
    `aria-current`, CLAUDE.md section 5);
  - `link "Step 2"` (`aria-current="step"`).

  All six stay in `document.links`.

- **Tests:** 12 (11 new), passing in Chromium, Firefox, and WebKit, twice in a row. They cover:
  - axe with five kinds of link in one sentence;
  - one test per row of the roles table: link, name (with the hint and the hidden icon),
    focusable, current (every value, unknown values, removal, an author's own value, `auto`
    with `checkCurrent()` and `popstate`), and the description (each hint, the icon order, the
    label overrides);
  - the hint kept last and removed; a replaced `<a>`; disconnecting; the no-link warning.
- **Checks:** typecheck, ESLint, Prettier, and the build are clean.

## Stage 5 results (2026-12-01)

- **No code changes.** The link is the author's native `<a>`, so every key in the pattern is the
  browser's own; Minnow adds no keys and moves no focus (decisions A, B).
- **Tests:** 4 new (16 in all), passing in Chromium, Firefox, and WebKit, three runs in a row. One
  per row of the keyboard table that can be automated, against a native link in the same engine:
  - **Tab:** the wrapped link is a Tab stop exactly when a native link is, and the hint adds no
    stop. In Chromium and Firefox both links are stops, in order; with Safari's defaults WebKit
    skips both (CLAUDE.md section 5), so Tab goes straight to the next field there too.
  - **Enter:** follows the link (a trusted `click` on the `<a>`), on the wrapped link and the
    native one alike.
  - **Shift + F10 / the context menu key:** the browser's own menu, which can't be opened or read
    from a test. Checked in Stage 9 against a native link.
- **Focus rules (tested):**
  - A click on the hint's icon follows the link, since the icon is inside the `<a>`.
  - Focus stays on the link while Minnow adds or removes the hint and `aria-current` (the
    target removed, then `current`, `external`, and `download` added while it has focus).
- **Checks:** typecheck, ESLint, and Prettier are clean.

## Stage 6 results (2026-12-01)

- **Styles** (`link.styles.ts`):
  - The author's `<a>` is styled through `::slotted(a)`, which loses to any rule in the page's own
    CSS, so an author's styles always win (tested). Every value is a component token with a
    semantic fallback; system colors appear only as token values in the forced-colors block.
  - **Link:** the link color, always underlined (WCAG 1.4.1), with token thickness and offset,
    and the small radius so the focus ring has rounded corners.
  - **Visited:** the visited color (color only, as browsers allow).
  - **Hover:** the hover color and a thicker underline (devices that hover).
  - **Current:** `a[aria-current]` takes the current color (the text color) and strong weight,
    still underlined.
  - **Focus:** the focus ring tokens on `::slotted(a:focus-visible)`.
  - **Forced colors:** `LinkText`, `VisitedText` for visited links, the current link `LinkText`
    too (its weight marks it), and a `CanvasText` focus ring. The icon is `currentColor`.
- **Found in the screenshots, and fixed:** in right-to-left, the new-tab and external arrows still
  pointed up and to the right. They now mirror (`scaleX(-1)`, set with the other inline styles on
  each sync from the `<a>`'s computed direction); the download arrow points down and doesn't.
- **Not drawn under the icon:** the underline stops before the icon (an inline SVG takes no text
  decoration), which matches how most sites show these icons.
- **Tokens:** 12 `--minnow-link-*`, all documented with `@cssprop`, matching the styles and the
  hint's inline styles (checked by script). Two more than the approved table: `-icon-gap`
  (Stage 4) and the hover thickness listed under its own name.
- **Contrast** (tested in light and dark): the link color is at least 4.5:1 on the surface; the
  focus ring at least 3:1. `tokens.css` documents 8.39:1 (light) and 8.97:1 (dark) for links and
  12.42:1 and 5.84:1 for visited links. Visited colors can't be read by script
  (`getComputedStyle()` hides them), so they are checked by eye in Stage 9.
- **Screenshots:** the session scratchpad has `link-{chromium,firefox,webkit}-{light,dark,forced,
rtl}.png`, each with a plain link, a new-tab link, an external link, a download, a current page,
  a hovered link, a focused link, and a link in larger text. All are as described.
- **Tests:** 6 styling tests (22 in all), passing in Chromium, Firefox, and WebKit, twice in a row.
  They cover:
  - the link color with contrast in both schemes, the underline, and the color token;
  - the page's own CSS winning over Minnow's;
  - hover thickness, and the current page's color, weight, and underline;
  - the focus ring and its contrast;
  - the icon scaling with the text (28px at 32px text) and mirroring in right-to-left, except the
    download arrow;
  - forced colors.

  The test file now loads `tokens.css` (CLAUDE.md section 5).

- **Checks:** typecheck, ESLint, Prettier, and the build are clean.

## Stage 7 results (2026-12-01)

- **Tests:** 28 in `link.test.ts`, passing in Chromium, Firefox, and WebKit, three runs in a row.
  - The full suite passes: 2034 tests per engine, with Firefox's 2 known drag skips.
  - ESLint is clean. Prettier reports only the two `.impeccable/` files, which aren't part of this
    work.
- **Found and fixed:** a link removed and put back wrote nothing again: Lit doesn't re-render on
  reconnect, so `updated()` didn't run, and disconnecting had taken the writes back.
  `connectedCallback` now syncs too.
- **Added in this stage (6 tests):**
  - every property updating the link (`file-info`, `external`, the three labels, `current`);
  - the hint written once however often it syncs, with the link still in `document.links`;
  - axe in five more variants (right-to-left, current from `auto`, overridden labels, an author's
    own `aria-current`, no link);
  - two independent links;
  - reconnecting;
  - a link that gains its `<a>` later.
- **Roles, states, and properties table → tests:**

| Row         | Test(s)                                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| Link        | "Link: the author's native `<a href>` is the link…"; CDP in Stage 4; `document.links` in the smoke and Stage 7 tests     |
| Name        | "Name: the link text, plus the hint text…"; the description tests; CDP names in Stage 4                                  |
| Focusable   | "Focusable: the native link is the Tab stop…"; the Tab test in Stage 5                                                   |
| Current     | "Current: each `aria-current` value…"; "…an author's own `aria-current`…"; "Current auto…"; every-property test          |
| Description | "Description: new tab from target, external from the host, download with file-info…"; the hint follows / is written once |

- **Keyboard table → tests:** Tab and Enter with real keys against a native link (Stage 5).
  Shift + F10 / the context menu key opens the browser's own menu, which a test can't reach:
  Stage 9.
- **Events:** none of its own; the native `click` from Enter and from the icon is tested.
- **Form tests:** not applicable (no form value).

## Stage 8 results (2026-12-01)

- **JSDoc:** every attribute, property, method, slot, part, and token is documented (a manifest
  check found nothing undocumented). The manifest lists `minnow-link` with 6 attributes, 1 part,
  12 tokens, the read-only `link`, and `checkCurrent()`.
- **`link.docs.md`:**
  - **Usage:** one `<a href>` inside; what Minnow writes and what stays the author's.
  - **Link or a plain `<a>`?** The prose utility for links that only need the look, Link for the
    hints and the current page, and a Button for actions on the page.
  - **8 runnable examples:** default; opens in a new tab; another site; downloads with
    `file-info`; the current page (`current="auto"` in a nav, which marks "Link" on its own page);
    translated hints (French); right-to-left (Arabic, with translated hints); themed.
  - **A router snippet** (not runnable, since it would change the docs page's address) for apps
    that use `pushState`: `checkCurrent()` after navigation, waiting for the element to be defined.
    It also says that `auto` ignores the hash.
  - **Reference:** the keyboard table (native keys only), the API, the 12 tokens, accessibility
    notes, known limits, and do / don't.
- **Found on the live page, and fixed:**
  - The first draft had a runnable router example whose script ran before the element was defined
    (`checkCurrent is not a function`), and whose `#inbox` / `#archive` links were both current,
    since `auto` ignores the hash. It is now the snippet above.
  - The right-to-left example read English hints in an Arabic sentence, against the page's own
    advice; it now sets Arabic labels.
  - The current-page example used class names that don't exist (`mn-cluster--gap-4`); it now
    uses `mn-cluster mn-gap--4 mn-reset-list`.
- **Site:**
  - a Navigation entry ("Link") before Breadcrumb in `site/src/data/components.mjs` (summary, no
    keys of its own, semantics), removed from the planned list;
  - a line-art illustration (lines of text with a new-tab arrow);
  - the home page now says "Thirty-two built, one planned".
  - After restarting the docs server, all 14 links on `/components/link/` work: each stays in
    `document.links`, the hints read "(opens in a new tab)", "(external site)", "(download) (PDF,
    2 MB)", and the French and Arabic labels, the Arabic arrows are mirrored, and only "Link" is
    current. This page load's console was clean; two errors left in the tab's log came from
    earlier loads (the old router example and an old Treegrid hot reload).
- **Changeset:** `.changeset/link.md` (minor).
- **Checks:** `npm run docs:build` builds 44 pages, with only the existing warnings.
  `npm run build` succeeds. ESLint and Prettier are clean for these files.

## Stage 10 checklist, dry run (2026-12-01)

This is not the Stage 10 review: Stage 9 isn't done, so Stage 10 can't start (CLAUDE.md section
7). This dry run takes the section 8 checklist early, to find gaps before the review.

Checks run:

- `npm run typecheck`: clean.
- `npm run lint`: clean for Minnow's files. Prettier warns only about the two `.impeccable/`
  design-tool files.
- `npm run build`: succeeds.
- `npm run docs:manifest`: gives the same file twice.
- The full `npm test`: Chromium and WebKit pass 2034; Firefox passes 2032, with the two native drag
  tests skipped. No failures.

| Checklist item (CLAUDE.md section 8)                                                | Status          | Evidence or gap                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met             | The APG Link pattern and its examples; decisions A–H approved; no deviations (the pattern recommends a native link). Stage 1 named the gap over a native `<a>`, as CLAUDE.md section 1 requires |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met             | The author's native `<a>`, wrapped; only `aria-current` and the hint are written onto it (approved B, D). Nothing on the host (tested). Section 3.3 now names this wrapping case                |
| Every APG key is implemented and tested                                             | Met             | Enter and Tab are the native link's, tested with real keys against a native baseline. Shift + F10 opens the browser's menu, which tests can't reach: Stage 9                                    |
| Focus is visible, never lost, and restored where required                           | Met             | The focus ring (tested, with contrast); focus stays on the link while Minnow writes to it. Nothing opens or closes                                                                              |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met             | 2 axe runs covering plain, new tab, external, download, current, right-to-left, `auto`, overridden labels, an author's `aria-current`, and no link                                              |
| Screen reader results recorded for the full matrix                                  | **Open**        | Stage 9: the plan and `link-example.html` are ready, and every result cell is empty. The pass settles the hint in links lists, visited announcements, and `aria-current` from `auto`            |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met             | 12 `--minnow-link-*` tokens and 2 new semantic tokens, documented and matching the styles; 1 part; forced colors and RTL tested; nothing animates                                               |
| Works in plain HTML with no framework; form behavior tested                         | Met             | Not form-associated. The examples run in plain HTML, and the link works before (or without) JavaScript (measured in Stage 1; the no-JavaScript check is in Stage 9)                             |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met             | Nothing undocumented in the manifest; 8 examples cover every hint, the current page, translated labels, RTL, and tokens, plus a router snippet                                                  |
| No breaking change without a changelog entry                                        | Met             | A new component; `.changeset/link.md` (minor). The two new semantic tokens are additive                                                                                                         |
| Section 5 updated with any new difficulty                                           | **Met (fixed)** | CLAUDE.md diff applied 2026-12-01 (sections 3.3 and 5)                                                                                                                                          |

**CLAUDE.md changes** (diff in the session scratchpad, `link-claude.diff`; applied 2026-12-01):

1. **Section 3.3, the native branch:** when the author's own element must stay in the light DOM,
   wrap it and write only what the spec approves onto it (Table's `<table>`, Link's `<a>`).
2. **Section 5, a new Link row:** a shadow link missing from `document.links` and without
   JavaScript (measured); the hint as text inside the author's link, styled through
   `element.style`; `::slotted(a)` losing to the page's CSS; `aria-current` ownership; mirrored
   arrows; syncing in `connectedCallback` for components that write into light DOM (the reconnect
   bug found in Stage 7); and Breadcrumb's items as a follow-up.

**Also open for the reviewer to accept:**

- the hint styled through `element.style` rather than an adopted stylesheet (decision D said
  Table's adopted sheet);
- the three tokens outside the approved table (`--minnow-link-icon-gap`, and the semantic
  `--minnow-size-icon-inline` and `--minnow-space-icon-inline`);
- the follow-up on Breadcrumb's items, which have a shadow link's losses today.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-01 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`; `dist/` was rebuilt
   2026-12-01 and exports Link).
2. `link-example.html` in the repository root was generated on 2026-12-01 from the 8 examples in
   `link.docs.md`, in order (`gen-link-page.py` in the session scratchpad). One change from the
   docs: in "current", the "Link" item points at `/link-example.html`, so `current="auto"` marks
   it on the test page as it does on the docs site. Each example has an `<h2>` label; "Start here"
   and "End here" fields give Tab fixed points. The build agent couldn't serve this page (local
   servers are blocked for it), so open it once and check that the links show their icons; the
   same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/link-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing. Links to other sites open real pages: use the browser's
   Back button, or close the new tab.

### How to read "Expected"

The link is the author's native `<a href>`; Minnow adds hidden hint text inside it (so it is part of
the link's name) and `aria-current`. Chromium's names were checked through CDP (Stage 4). A row
passes when these are conveyed:

- "link" (or "visited link") and the link text;
- the hint after the text, where there is one: "(opens in a new tab)", "(external site)",
  "(download) (PDF, 2 MB)", or the translated labels;
- "current page" (or the screen reader's word for it) on the current link only;
- nothing for the icons.

Extra or wrong includes:

- the hint read twice, or read as a separate item from the link;
- the icon read ("image", "graphic", or a file name);
- the hint missing from the links list;
- a link that isn't a Tab stop where a native link is, or an extra stop for the hint.

Open questions this pass settles:

- whether every screen reader reads the hint as part of the link (in the links list as well as
  on focus);
- whether visited links are announced as visited (NVDA does for native links);
- whether `current="auto"`'s `aria-current="page"` is announced;
- the context menu, the status bar, and dragging, which tests can't reach.

### Scenarios (same for every pairing)

| #   | Element (example)                                          | Must convey                                                                                                                               |
| --- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"; Tab                      | "Get started guide", link; "theming", link                                                                                                |
| S2  | "new-tab": Tab; Enter                                      | "release notes (opens in a new tab)", link; Enter opens a new tab (close it and come back)                                                |
| S3  | "external": Tab                                            | "ARIA Authoring Practices (external site)", link                                                                                          |
| S4  | "download": Tab                                            | "price list (download) (PDF, 2 MB)", link                                                                                                 |
| S5  | "current": Tab ×3                                          | "Guides" navigation; "Link", link, current page; "Button", link; "Breadcrumb", link (not current)                                         |
| S6  | "labels": Tab ×2                                           | "notes de version (s'ouvre dans un nouvel onglet)", link; "guide (téléchargement) (PDF, 2 Mo)", link (in French where the voice switches) |
| S7  | "rtl": Tab ×2                                              | The Arabic link names with their Arabic hints, link                                                                                       |
| S8  | Reading mode through "default" and "new-tab"               | The sentences read with each link inline, the hint read once after its link, no icon read                                                 |
| S9  | The screen reader's links list                             | Every link on the page, each with its hint; "Link" marked current where the list shows it                                                 |
| S10 | "default": Shift + F10 (or the context menu key) on a link | The browser's link menu (Open in new tab, Copy link address)                                                                              |
| S11 | Follow "Get started guide", come back, Tab to it           | "visited link" where the screen reader says it; the visited color on screen                                                               |
| S12 | Tab from "Start here" to "End here"                        | One stop per link, none for the hints or icons (Safari: turn on "Press Tab to highlight each item")                                       |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Steps start where the previous row ended unless
they say otherwise.

| #   | Steps                                                                     | Actual announcement | Result |
| --- | ------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`; `Tab`                                          |                     |        |
| S2  | `Tab`; `Enter`; close the new tab                                         |                     |        |
| S3  | `Tab`                                                                     |                     |        |
| S4  | `Tab`                                                                     |                     |        |
| S5  | `Tab` three times                                                         |                     |        |
| S6  | `Tab` twice                                                               |                     |        |
| S7  | `Tab` twice                                                               |                     |        |
| S8  | Browse mode: `H` to "Example: default"; `Down Arrow` through two examples |                     |        |
| S9  | `NVDA+F7`, Links                                                          |                     |        |
| S10 | Focus "Get started guide"; `Shift+F10`; `Escape`                          |                     |        |
| S11 | `Enter` on "Get started guide"; `Alt+Left Arrow`; `Tab` to it             |                     |        |
| S12 | Reload; click "Start here"; `Tab` repeatedly to the end                   |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`. Turn on
Safari, Settings, Advanced, "Press Tab to highlight each item" (links aren't Tab stops otherwise,
CLAUDE.md section 5); record both settings for S12.

| #   | Steps                                                     | Actual announcement | Result |
| --- | --------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`; `Tab`                          |                     |        |
| S2  | `Tab`; `Return`; close the new tab                        |                     |        |
| S3  | `Tab`                                                     |                     |        |
| S4  | `Tab`                                                     |                     |        |
| S5  | `Tab` three times                                         |                     |        |
| S6  | `Tab` twice                                               |                     |        |
| S7  | `Tab` twice                                               |                     |        |
| S8  | `VO+Right Arrow` through "Example: default" and "new-tab" |                     |        |
| S9  | `VO+U`, Links                                             |                     |        |
| S10 | Focus "Get started guide"; `VO+Shift+M`; `Escape`         |                     |        |
| S11 | `Return` on "Get started guide"; `Cmd+[`; `Tab` to it     |                     |        |
| S12 | Reload; click "Start here"; `Tab` repeatedly to the end   |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to follow.
The rotor's Links setting gives S9. S10 and S12 are "n/a"; for S10, record what a long press shows
instead (a link preview, with Open in New Tab and Copy).

| #   | Steps                                             | Actual announcement | Result |
| --- | ------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Get started guide", then "theming"      |                     |        |
| S2  | Swipe to "release notes"; double-tap; come back   |                     |        |
| S3  | Swipe to "ARIA Authoring Practices"               |                     |        |
| S4  | Swipe to "price list"                             |                     |        |
| S5  | Swipe through the "Guides" navigation             |                     |        |
| S6  | Swipe to the two French links                     |                     |        |
| S7  | Swipe to the two Arabic links                     |                     |        |
| S8  | Swipe through "default" and "new-tab" in order    |                     |        |
| S9  | Rotor: Links; swipe down through them             |                     |        |
| S10 | n/a; long press a link and record what it offers  |                     |        |
| S11 | Double-tap "Get started guide"; Back; swipe to it |                     |        |
| S12 | n/a on touch (record "n/a")                       |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                               | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Links underlined in the link color; icons after new-tab, external, and download links; "Link" bold in the nav; light and dark themes                       |        |      |         |                |              |
| Visited            | After following "Get started guide" and coming back, it shows the visited color                                                                            |        |      |         |                |              |
| Hover and focus    | Hover thickens the underline; Tab shows the focus ring (Safari: with "Press Tab to highlight each item")                                                   |        |      |         |                |              |
| Native features    | On a wrapped link: Cmd / Ctrl + click and middle click open a new tab; the context menu has Copy link; the status bar shows the address; dragging it works |        |      |         |                |              |
| Without JavaScript | Turn JavaScript off and reload: every link still works (no icons or hints, which is expected)                                                              |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Links in the link color, visited in the visited color, the focus ring visible. Others: "n/a"  |        |      |         |                |              |
| RTL                | "rtl": the arrows point toward the end of the line (left), after each link                                                                                 |        |      |         |                |              |
| Touch              | iOS: tapping follows the link; a long press shows the link preview. Others: "n/a"                                                                          |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: icons scale with the text and stay with their link; nothing scrolls sideways                 |        |      |         |                |              |

Defects and workarounds: <list, or "none">
