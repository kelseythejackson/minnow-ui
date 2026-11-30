# Build a design system on Minnow

Minnow is a component library: accessible, themeable web components that work in plain HTML and
in any framework. This guide shows how to use it as the foundation of your own design system:
your brand, your patterns, your guidelines, and your process for changing them. It assumes you
are comfortable with HTML, CSS custom properties, and a JavaScript bundler.

Examples use a fictional company, Acme, and the prefix `acme`. Replace it with your own.

## 1. Component library or design system?

A **component library** is code: reusable UI elements with an API. A **design system** is the
whole agreement about how a product looks, behaves, and evolves. The library is one layer of it.

| Layer      | What it is                                                                 | Who provides it with Minnow                                    |
| ---------- | -------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Tokens     | Named design decisions: color, space, radius, type, motion                 | Minnow defines the names and defaults; **you** set your values |
| Components | Accessible building blocks with a stable API                               | **Minnow** (button, checkbox, switch, select, disclosure, ...) |
| Patterns   | Components combined to solve a recurring task: a settings form, a site nav | **You**, composed from Minnow and native HTML                  |
| Guidelines | When to use what, content style, do/don't, accessibility notes             | **You**; Minnow's per-component docs are a starting point      |
| Governance | How changes are proposed, reviewed, versioned, and released                | **You**; Minnow's own process is a model you can copy          |

Minnow deliberately stops at the component layer. It has no layout primitives, page templates,
or product-specific components (see "Non-goals" in Minnow's `CLAUDE.md`). That boundary is the
point: Minnow owns the parts that are hardest to get right and easiest to share (keyboard
behavior, screen reader semantics, form participation, forced colors, RTL), and leaves the parts
that make your product yours to you.

What you inherit by building on Minnow:

- Each component follows a [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/) pattern,
  with every key in the pattern's keyboard table implemented and tested.
- Form controls are form-associated: they submit, reset, validate, and respond to
  `<fieldset disabled>` like native controls.
- Styles read only tokens, so one change to a semantic token restyles every component.
- Every structural shadow element has a `part`, so you can style what no token covers.

## 2. Getting started

### Step 1: Install

```sh
npm install minnow
```

Minnow's only runtime dependency is Lit. If Minnow is not on npm yet when you read this, build
it from the repository as described in [Get started](/get-started/).

### Step 2: Create a design system package

Do not import Minnow directly from every product. Put a thin package of your own between them,
so products depend on _your_ system and you control upgrades in one place.

```
acme-design-system/
  package.json          # depends on minnow
  src/
    index.ts            # registers the Minnow components you support, plus your own
    tokens/
      global.css        # your raw palette and scales (--acme-*)
      brand.css         # maps Minnow's semantic tokens to your global tokens
      type.css          # your typography (Minnow inherits the page font)
    patterns/           # documented compositions (section 4)
    components/         # your own components, if any (section 3.4)
  docs/
```

```ts
// acme-design-system/src/index.ts
// Register only what your system supports. Each Minnow component has its own entry point,
// so products do not ship components you have not approved.
import 'minnow/button';
import 'minnow/checkbox';
import 'minnow/switch';
import 'minnow/select'; // also registers <minnow-option>
import 'minnow/disclosure';
import 'minnow/tooltip';
import 'minnow/card';
import 'minnow/copy-button';

// Re-export types only. A value import from 'minnow' itself registers every component.
export type { MinnowToggleEventDetail, MinnowOpenEventDetail } from 'minnow';
```

```css
/* acme-design-system/src/tokens/index.css: products load this one file */
@import 'minnow/tokens.css'; /* Minnow's defaults first */
@import './global.css';
@import './brand.css'; /* your overrides second: same specificity, so order wins */
@import './type.css';
```

Minnow's token file defines every name the components read. Load it first, even if you
override most values, so any token you have not overridden still has a working default.

### Step 3: Understand the three token tiers

Minnow's tokens are CSS custom properties in three tiers. The full reference is the
[theming guide](/theming/guide/).

| Tier      | Example                                             | Rule                                                             |
| --------- | --------------------------------------------------- | ---------------------------------------------------------------- |
| Global    | `--minnow-color-gray-950`, `--minnow-scale-space-8` | Raw values. Components never read these.                         |
| Semantic  | `--minnow-color-action-bg`, `--minnow-space-2`      | A role in the UI. **This is where you theme.**                   |
| Component | `--minnow-button-bg`, `--minnow-select-radius`      | One property of one component. Unset by default; a hook for you. |

Every component reads its component token with a semantic fallback:

```css
/* inside minnow-button */
background: var(--minnow-button-bg, var(--minnow-color-action-bg));
```

So the most effective place for your brand is the **semantic** tier: set
`--minnow-color-action-bg` once and every button, checked checkbox, and selected option follows.

The recommended setup is: **your own global tier, Minnow's semantic tier.** Keep your palette
under your prefix, and point Minnow's roles at it. Your palette can then feed things Minnow
does not cover (charts, marketing pages) without pretending to be Minnow tokens.

### Step 4: Theme colors (light and dark)

```css
/* tokens/global.css: your raw palette. Raw values live only here. */
:root {
  --acme-color-teal-50: #f0fdfa;
  --acme-color-teal-200: #99f6e4;
  --acme-color-teal-300: #5eead4;
  --acme-color-teal-700: #0f766e;
  --acme-color-teal-800: #115e59;
  --acme-color-teal-900: #134e4a;
  --acme-color-red-700: #b91c1c;
  --acme-color-red-800: #991b1b;
  --acme-color-red-900: #7f1d1d;
  --acme-color-slate-0: #ffffff;
  --acme-color-slate-900: #0f172a;
  --acme-color-slate-950: #020617;
}
```

Minnow is light by default and switches color roles with a `data-minnow-theme` attribute
(`light`, `dark`, or `system`). Override the roles under the **same selectors** Minnow uses, or
your light values will leak into dark mode:

```css
/* tokens/brand.css */

/* Light (default) */
:root,
[data-minnow-theme='light'] {
  --minnow-color-action-bg: var(--acme-color-teal-700);
  --minnow-color-action-bg-hover: var(--acme-color-teal-800);
  --minnow-color-action-bg-pressed: var(--acme-color-teal-900);
  --minnow-color-action-fg: var(--acme-color-slate-0);
  --minnow-focus-ring-color: var(--acme-color-teal-700);
}

/* Dark */
[data-minnow-theme='dark'] {
  --minnow-color-action-bg: var(--acme-color-teal-300);
  --minnow-color-action-bg-hover: var(--acme-color-teal-200);
  --minnow-color-action-bg-pressed: var(--acme-color-teal-50);
  --minnow-color-action-fg: var(--acme-color-slate-950);
  --minnow-focus-ring-color: var(--acme-color-teal-300);
}

/* "system" follows the user's setting: repeat the dark values */
@media (prefers-color-scheme: dark) {
  [data-minnow-theme='system'] {
    --minnow-color-action-bg: var(--acme-color-teal-300);
    --minnow-color-action-bg-hover: var(--acme-color-teal-200);
    --minnow-color-action-bg-pressed: var(--acme-color-teal-50);
    --minnow-color-action-fg: var(--acme-color-slate-950);
    --minnow-focus-ring-color: var(--acme-color-teal-300);
  }
}
```

```html
<html lang="en" data-minnow-theme="system"></html>
```

Minnow does not paint the page. Set the page background and text from the same roles:

```css
html {
  background: var(--minnow-color-surface);
  color: var(--minnow-color-text);
}
```

**You own contrast for values you choose.** Minnow verifies contrast only for its defaults
(the header of `tokens.css` lists every pair it checks). Re-run the same pairs for your palette:
text and `action-fg` need 4.5:1 against their backgrounds; borders, focus rings, and the
selected-item indicator need 3:1. Put the results in your token file the same way.

### Step 5: Theme typography

Minnow components inherit the page's font. They set only weight, through
`--minnow-font-weight-normal` and `--minnow-font-weight-strong`. Your type scale is yours to
define:

```css
/* tokens/type.css */
:root {
  --acme-font-family-sans: 'Inter', system-ui, sans-serif;
  --acme-font-size-body: 1rem;
  --acme-font-size-small: 0.875rem;
  --acme-line-height-body: 1.5;

  --minnow-font-weight-normal: 400;
  --minnow-font-weight-strong: 600;
}

body {
  font-family: var(--acme-font-family-sans);
  font-size: var(--acme-font-size-body);
  line-height: var(--acme-line-height-body);
}
```

Because components inherit `font`, a smaller-text area is just a scoped rule:
`.toolbar { font-size: var(--acme-font-size-small); }`. Use `rem` for sizes so text respects
the user's browser setting and scales at 200% zoom.

### Step 6: Theme spacing and shape

Spacing (`--minnow-space-0` to `--minnow-space-8`) and radius tokens come in two forms: by size
(`--minnow-radius-sm`, `-md`, `-lg`, `-full`) and by role (`--minnow-radius-control` for
buttons and fields, `--minnow-radius-box` for checkboxes and tooltips, `--minnow-radius-popup`
for listboxes). Role tokens change a family of components at once:

```css
:root {
  --minnow-radius-control: 999px; /* pill buttons and selects */
  --minnow-radius-popup: 0.75rem;
  --minnow-space-2: 0.625rem; /* slightly roomier controls */
}
```

Do not lower `--minnow-target-size-min` below 24px. It keeps every pointer target at the WCAG
2.2 minimum even when you remove padding.

### Step 7: Verify the foundation

Before building anything on top, put one of every component on a test page in each theme
(`light`, `dark`, `system`) and check:

- Focus rings are visible on every component (Tab through the page).
- Hover, pressed, checked, selected, and disabled states are all distinguishable.
- Forced colors still work (Chromium DevTools > Rendering > Emulate CSS forced-colors). Minnow
  handles forced colors with system colors set inside its own styles, so your brand colors
  should simply disappear there; if they don't, you are overriding something you shouldn't be.
- `dir="rtl"` on `<html>` mirrors layouts correctly.

## 3. Customization workflow

### 3.1 The escalation ladder

Reach for the lowest rung that solves the problem. Each step up costs more to maintain and
moves you further from free upgrades.

| Rung | Technique              | Use it when                                                               | Stability                           |
| ---- | ---------------------- | ------------------------------------------------------------------------- | ----------------------------------- |
| 1    | Semantic tokens        | A design decision applies across components (brand color, corner style)   | Highest: token names are stable API |
| 2    | Component tokens       | One component needs a different value everywhere or in one area           | High: documented with `@cssprop`    |
| 3    | `::part()`             | You need a CSS property no token exposes (text-transform, letter-spacing) | Good: parts are public API          |
| 4    | Composition (patterns) | You need a recurring arrangement of components                            | Yours to maintain                   |
| 5    | A new component        | No composition of Minnow + native HTML can do the job                     | Yours to build, test, and document  |

Rungs you should **not** use: subclassing Minnow classes, reaching into shadow roots with
JavaScript, or injecting styles into them. Only documented properties, attributes, events,
slots, parts, and custom properties are Minnow's public API; anything else can change in a
patch release.

### 3.2 Variants without forking

Minnow components have no `variant` attribute. You create variants with scoped tokens, which
means your variant names are part of your system, not Minnow's:

```css
/* acme-design-system/src/variants.css */

/* Secondary: outlined button */
minnow-button.acme-secondary {
  --minnow-button-bg: transparent;
  --minnow-button-bg-hover: var(--minnow-color-surface-hover);
  --minnow-button-bg-active: var(--minnow-color-selected-bg);
  --minnow-button-fg: var(--minnow-color-text);
  --minnow-button-border-color: var(--minnow-color-border);
}

/* Danger: any action color inside this element turns red, including checkboxes and switches */
.acme-danger {
  --minnow-color-action-bg: var(--acme-color-red-700);
  --minnow-color-action-bg-hover: var(--acme-color-red-800);
  --minnow-color-action-bg-pressed: var(--acme-color-red-900);
}

/* Compact density for toolbars and tables */
.acme-compact {
  --minnow-button-padding-block: var(--minnow-space-1);
  --minnow-button-padding-inline: var(--minnow-space-2);
}
```

```html
<minnow-button class="acme-secondary">Cancel</minnow-button>
<div class="acme-danger">
  <minnow-button>Delete project</minnow-button>
</div>
```

Two details make this robust:

- Variants set **tokens**, not `background` or `color` directly, so hover, pressed, disabled,
  and forced-colors states keep working. Minnow's forced-colors styles replace component tokens
  with system colors; a raw `background` set through `::part()` would fight them.
- Context variants (`.acme-danger`, `.acme-compact`) work on any element because custom
  properties inherit through shadow boundaries.

Use `::part()` for the leftovers:

```css
minnow-button.acme-secondary::part(label) {
  letter-spacing: 0.01em;
}
```

### 3.3 Naming conventions

| Thing                       | Convention                                      | Example                                          |
| --------------------------- | ----------------------------------------------- | ------------------------------------------------ |
| Your custom elements        | `acme-<name>`, never `minnow-<name>`            | `acme-empty-state`                               |
| Your tokens                 | `--acme-<category>-<name>`                      | `--acme-color-teal-700`, `--acme-font-size-body` |
| Your component tokens       | `--acme-<component>-<property>`                 | `--acme-empty-state-gap`                         |
| Variant and context classes | `acme-<variant>`                                | `.acme-secondary`, `.acme-compact`               |
| Patterns (docs and code)    | Named for the user's task, not the parts        | "Settings form", not "Select-and-switch group"   |
| Events from your components | `acme-<verb>`, `CustomEvent`, state in `detail` | `acme-dismiss`                                   |

Never put new elements or tokens under the `minnow-` prefix. Minnow will add components (Tabs,
Dialog, Menu Button, and Combobox are planned), and a name you invented today could collide
with one it ships tomorrow. Overriding an _existing_ `--minnow-` token is fine: that is what
they are for.

### 3.4 Compose or create?

Default to composition. Create a new component only when all of these are true:

1. **No composition works.** You tried Minnow components plus native HTML, and the result
   cannot meet the requirement.
2. **It has behavior.** It manages state, keyboard interaction, or ARIA relationships. If it
   is only arrangement and styling, it is a pattern, not a component.
3. **It recurs.** At least two products need it now, not someday.
4. **You can meet the same bar.** You will follow the APG pattern for it, test keyboard and
   screen reader behavior, support forced colors and RTL, and document it.

Some quick calls:

| Need                                           | Answer                                                                                          |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| A "danger" button                              | Variant (tokens), section 3.2                                                                   |
| A labelled text field with help text           | Native `<input>` + `<label>` + your CSS. Minnow has no text field; native is accessible already |
| A settings section with a heading and switches | Pattern (section 4.1)                                                                           |
| An empty state with an illustration and action | Pattern, or a Card. Arrangement only                                                            |
| Tabs, a modal dialog, a menu button            | Wait for Minnow if you can (planned); otherwise a new component following the APG pattern       |
| A date picker                                  | New component; it has keyboard behavior no composition provides                                 |

### 3.5 Packaging compositions: markup, not wrappers

A tempting way to package a pattern is a custom element that renders Minnow components inside
its own shadow root, such as an `<acme-form-row>`. Avoid this for anything containing form
controls or ID references:

- A form control inside your element's shadow root has **no form owner** outside it, so it
  stops submitting with the page's `<form>`.
- `<minnow-tooltip for="...">`, `<label for="...">`, and `aria-describedby` look up IDs in
  their own tree; a shadow boundary breaks the link.
- You must re-expose every attribute, event, slot, and part, and keep up as Minnow adds more.

Package patterns at the layer where your products already compose markup instead:

- **Framework products:** a framework component (React, Vue, Svelte, Astro) that _outputs_
  Minnow elements into the page. The elements stay in the light DOM, so forms and IDs work.
- **Plain HTML or multiple frameworks:** documented HTML recipes that teams copy, or
  server-side partials.
- **A shared custom element:** if you really need one, render into the light DOM
  (`createRenderRoot() { return this; }` in Lit) and generate unique IDs per instance. It gives
  up slots and style encapsulation, so it suits small, fixed structures only.

## 4. Composition examples

Each example is a pattern you could put in your system: plain HTML and CSS, every Minnow
element in the light DOM, and layout from your own CSS (Minnow has no layout primitives by
design). All use Minnow's spacing tokens so a density change applies to patterns too.

### 4.1 Form pattern: settings form

Task: let a user change account preferences and save them. It combines native text inputs
(Minnow has no text field, and native ones are already accessible), `<minnow-select>`,
`<minnow-switch>`, `<minnow-checkbox>`, and `<minnow-button>` inside native `<fieldset>`s.

```html
<form class="acme-form" id="settings">
  <fieldset class="acme-form__group">
    <legend>Profile</legend>

    <div class="acme-field">
      <label for="display-name">Display name</label>
      <input
        id="display-name"
        name="displayName"
        autocomplete="nickname"
        required
        aria-describedby="display-name-help"
      />
      <p id="display-name-help" class="acme-field__help">Shown on your public posts.</p>
    </div>

    <minnow-select name="language">
      <span slot="label">Language</span>
      <minnow-option value="en" selected>English</minnow-option>
      <minnow-option value="fr">Français</minnow-option>
      <minnow-option value="de">Deutsch</minnow-option>
    </minnow-select>
  </fieldset>

  <fieldset class="acme-form__group">
    <legend>Notifications</legend>
    <minnow-switch name="emailDigest" checked>Weekly email digest</minnow-switch>
    <minnow-switch name="mentions">Notify me when I am mentioned</minnow-switch>
  </fieldset>

  <minnow-checkbox name="terms" required>I accept the updated terms</minnow-checkbox>

  <div class="acme-form__actions">
    <minnow-button type="submit">Save changes</minnow-button>
    <minnow-button type="reset" class="acme-secondary">Discard</minnow-button>
  </div>
</form>
```

```css
.acme-form,
.acme-form__group {
  display: grid;
  gap: var(--minnow-space-4);
  justify-items: start;
}
.acme-form__group {
  border: var(--minnow-border-width) solid var(--minnow-color-border-subtle);
  border-radius: var(--minnow-radius-md);
  padding: var(--minnow-space-4);
  margin: 0;
}
.acme-form__group legend {
  font-weight: var(--minnow-font-weight-strong);
  padding-inline: var(--minnow-space-1);
}
.acme-field {
  display: grid;
  gap: var(--minnow-space-1);
}
.acme-field input {
  font: inherit;
  min-block-size: var(--minnow-target-size-min);
  padding: var(--minnow-space-2) var(--minnow-space-3);
  border: var(--minnow-border-width) solid var(--minnow-color-border);
  border-radius: var(--minnow-radius-control);
  background: var(--minnow-color-surface);
  color: var(--minnow-color-text);
}
.acme-field input:focus-visible {
  outline: var(--minnow-focus-ring-width) solid var(--minnow-focus-ring-color);
  outline-offset: var(--minnow-focus-ring-offset);
}
.acme-field__help {
  margin: 0;
  color: var(--minnow-color-text-subtle);
}
.acme-form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--minnow-space-2);
}
```

```js
const form = document.querySelector('#settings');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  // displayName, language, and every checked switch/checkbox, exactly like native controls
  await fetch('/api/settings', { method: 'POST', body: data });
});
```

What the pattern gets for free from Minnow, and what it documents for consumers:

- `<minnow-button type="submit">` submits the form; `type="reset"` restores every Minnow
  control to its initial state. A Minnow button is not the form's default button (its native
  `<button>` is in a shadow root), so Enter in a text field follows HTML's rule for forms with
  no submit button: it submits only when the form has exactly one text field. If your product
  relies on Enter-to-submit in longer forms, handle it in the pattern and document it.
- `required` on the checkbox blocks submission and shows the browser's message, like a native
  checkbox. Switches submit their `value` (default `on`) only when checked.
- Wrapping the form in `<fieldset disabled>` disables every Minnow control in it.
- Native inputs are styled from the same tokens, so they match Minnow controls in every theme.
  Notice the input reuses `--minnow-radius-control`: your custom pill radius applies to it too.

### 4.2 Navigation pattern: disclosure navigation

Task: a sidebar or mobile navigation with collapsible groups of links. This follows the APG
[Disclosure Navigation Menu](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)
example: each group is a disclosure button, and the links are ordinary links in a list. No
`role="menu"`: site navigation is not an application menu, and screen reader users expect links.

```html
<nav class="acme-nav" aria-label="Main">
  <ul class="acme-nav__list" role="list">
    <li><a href="/">Overview</a></li>
    <li>
      <minnow-disclosure open>
        <span slot="summary">Projects</span>
        <ul class="acme-nav__list" role="list">
          <li><a href="/projects/active" aria-current="page">Active</a></li>
          <li><a href="/projects/archived">Archived</a></li>
        </ul>
      </minnow-disclosure>
    </li>
    <li>
      <minnow-disclosure>
        <span slot="summary">Settings</span>
        <ul class="acme-nav__list" role="list">
          <li><a href="/settings/profile">Profile</a></li>
          <li><a href="/settings/billing">Billing</a></li>
        </ul>
      </minnow-disclosure>
    </li>
  </ul>
</nav>
```

```css
.acme-nav__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--minnow-space-1);
}
.acme-nav minnow-disclosure .acme-nav__list {
  padding-inline-start: var(--minnow-space-4);
}
.acme-nav a {
  display: flex;
  align-items: center;
  min-block-size: var(--minnow-target-size-min);
  padding-inline: var(--minnow-space-2);
  border-radius: var(--minnow-radius-sm);
  color: var(--minnow-color-text);
  text-decoration: none;
}
.acme-nav a:hover {
  background: var(--minnow-color-surface-hover);
}
.acme-nav a[aria-current='page'] {
  background: var(--minnow-color-selected-bg);
  color: var(--minnow-color-selected-fg);
  box-shadow: inset var(--minnow-indicator-width) 0 0 var(--minnow-color-action-bg);
  /* forced colors removes box-shadow: keep a visible state there */
}
@media (forced-colors: active) {
  .acme-nav a[aria-current='page'] {
    outline: var(--minnow-border-width) solid Highlight;
  }
}
/* Align disclosure buttons with the links */
.acme-nav minnow-disclosure {
  --minnow-disclosure-padding-inline: var(--minnow-space-2);
}
```

```js
// Open the group that contains the current page, so users never land on a hidden link.
// show() sets open without firing events (Minnow's open contract).
document.querySelector('.acme-nav a[aria-current="page"]')?.closest('minnow-disclosure')?.show();
```

Notes for the pattern's documentation:

- The current page is marked with `aria-current="page"`, never with color alone.
- Keep summaries to plain text: the summary is inside a `<button>`, so no links or headings.
- `box-shadow` disappears in forced colors, so the CSS adds a forced-colors outline for the
  current link. Minnow handles this inside its components; in your own pattern CSS, it is your
  job.
- `inset … var(--minnow-indicator-width) 0 0` is a physical offset. In an RTL product, mirror
  it with `:dir(rtl)` or use a `border-inline-start` instead.

### 4.3 Data display pattern: resource cards

Task: list resources (here, API keys) with their key facts and quick actions. It combines
`<minnow-card>`, `<minnow-copy-button>`, `<minnow-tooltip>`, `<minnow-button toggle>`, and
`<minnow-disclosure>`.

```html
<section aria-labelledby="keys-heading">
  <div class="acme-section-header">
    <h2 id="keys-heading">API keys</h2>
    <minnow-button toggle id="show-revoked">Show revoked</minnow-button>
  </div>

  <ul class="acme-card-grid" role="list">
    <li>
      <minnow-card article>
        <h3 slot="heading"><a href="/keys/prod">Production</a></h3>
        <p class="acme-meta">Created 12 March · Last used 2 minutes ago</p>
        <code id="key-prod" class="acme-token">pk_live_…8f2a</code>

        <minnow-disclosure>
          <span slot="summary">Scopes</span>
          <ul>
            <li>read:orders</li>
            <li>write:orders</li>
          </ul>
        </minnow-disclosure>

        <minnow-copy-button slot="actions" from="key-prod">Copy key</minnow-copy-button>
        <minnow-button slot="actions" id="rotate-prod" class="acme-secondary">Rotate</minnow-button>
        <minnow-tooltip for="rotate-prod">
          Creates a new key. The old one keeps working for 24 hours.
        </minnow-tooltip>
      </minnow-card>
    </li>
    <!-- more cards -->
  </ul>
</section>
```

```css
.acme-section-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--minnow-space-3);
}
.acme-card-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: var(--minnow-space-4);
}
.acme-card-grid minnow-card {
  block-size: 100%; /* equal-height cards in a row */
}
.acme-meta {
  margin: 0;
  color: var(--minnow-color-text-subtle);
}
.acme-token {
  overflow-wrap: anywhere;
}
```

```js
document.querySelector('#show-revoked').addEventListener('minnow-toggle', (event) => {
  // minnow-toggle fires on user action only; detail carries the new state
  loadKeys({ includeRevoked: event.detail.pressed });
});
```

Notes for the pattern's documentation:

- The list is a real `<ul>`, so screen readers announce "list, 4 items". The `role="list"`
  keeps that in Safari, which drops list semantics when `list-style: none` is set.
- `article` on each card gives it the `article` role, named by its heading, so screen reader
  users can move between cards. Leave it off for cards that are not standalone items.
- The heading comes first in reading order even though Card can show media above it.
- The tooltip is supplementary: the button label "Rotate" still makes sense without it, and the
  tooltip never contains anything interactive. The tooltip and its trigger share a tree (the
  page), which is why this is plain markup and not a wrapper element (section 3.5).
- The toggle keeps the same label in both states ("Show revoked"); screen readers announce the
  pressed state separately.
- The grid uses `min(100%, 18rem)` so cards reflow to one column at 320px width and 400% zoom
  without horizontal scrolling.

## 5. Documentation and governance

### 5.1 What to document

Minnow documents each component in three files: a spec (research and API contract), a docs page
(usage and examples), and generated API reference. Copy that shape for every component **and
pattern** in your system.

| Page section          | Contents                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| Purpose               | One paragraph: the user task it solves                                                         |
| When to use / not use | Name the alternative ("Use Card for standalone items; use a plain list for dense data")        |
| Anatomy               | The parts, with the slot or element for each                                                   |
| Examples              | Copy-paste runnable code for each variant and state (default, disabled, error, empty, loading) |
| Do / Don't            | Short pairs with a reason (below)                                                              |
| Content guidelines    | Label length, capitalization, tone, error message wording                                      |
| Accessibility         | Keyboard table, what screen readers announce, author responsibilities                          |
| Theming               | Which tokens and variants apply; never-do overrides                                            |
| API                   | Generated, not handwritten (below)                                                             |

Write do/don't guidance as pairs, each with a reason:

> **Do:** keep a toggle button's label the same in both states ("Mute").
> **Don't:** change it to "Unmute" when pressed. Screen readers already announce "pressed", so
> users hear "Unmute, pressed" and cannot tell which state they are in.

Accessibility notes should say what the _author_ must still do, because components cannot do it
for them:

- Give every icon-only button a `label`.
- Choose heading levels that fit the page outline (`heading-level` on Disclosure and Accordion,
  the heading element in Card).
- Check contrast for any color you change.
- Move focus before disabling the focused control (Minnow matches native behavior here: focus
  goes to the page).

**Generate API reference.** Minnow ships `custom-elements.json`, a
[Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest) listing
every attribute, property, event, slot, part, and CSS custom property. Feed it to your docs tool
(Storybook's web components support, Astro, or a small script) rather than retyping tables that
drift out of date. Do the same for your own components with `@custom-elements-manifest/analyzer`
and JSDoc tags (`@attr`, `@fires`, `@slot`, `@csspart`, `@cssprop`).

**Document tokens as a table generated from the CSS**, with light and dark values and the
contrast ratio of each pair. Minnow's [token reference](/theming/tokens/) is generated this way.

### 5.2 Contributions

A light process that scales from one team to many:

1. **Propose.** An issue describing the user problem, the products that need it, and what was
   tried with existing components. Most proposals end here as "use this pattern" or "use this
   variant", which is a good outcome.
2. **Specify.** For a new component: the APG pattern it follows, a role/state table, a keyboard
   table, and the API (attributes, events, slots, parts, tokens). For a pattern: anatomy,
   markup, and accessibility notes. A human reviewer approves the API _before_ code is written.
3. **Build and test.** Keyboard tests for every row of the keyboard table, axe checks for every
   state, and the three browser engines. Minnow uses Web Test Runner with Playwright; reuse its
   setup.
4. **Verify manually.** Screen readers (NVDA + Firefox, VoiceOver + Safari, one mobile pairing),
   forced colors, 200% zoom, RTL. Record the results in the spec.
5. **Review against a checklist** (your version of Minnow's section 8 PR checklist).
6. **Record decisions.** Keep a decision log (Minnow's is `docs/decisions.md`): what was
   decided, the alternatives, and why. It answers "why is it like this?" two years later.

Name owners for each layer: who approves token changes, who approves new components, who
approves patterns. Unowned layers drift.

### 5.3 Versioning

Use [semantic versioning](https://semver.org/) and treat these as public API:

- Element names, attributes, properties, events, and their `detail` shape
- Slots and **parts** (renaming a part breaks every consumer's `::part()` rule)
- **Token names**, including your own `--acme-*` tokens and the variant class names
- Pattern markup that teams have copied

| Change                                                                              | Version                                                         |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Token value change that keeps contrast and meaning (new teal)                       | Patch or minor; announce it, since products will look different |
| New component, pattern, token, variant, part, or attribute                          | Minor                                                           |
| Renamed or removed token, part, slot, attribute, or event; changed default behavior | Major                                                           |

Minnow uses [Changesets](https://github.com/changesets/changesets): each pull request adds a
short file describing its change and its semver bump, and releases assemble them into a
changelog. It works just as well for a design system package.

**Upgrading Minnow** is a deliberate act, not a side effect:

- Depend on a caret range in your package (`"minnow": "^1.2.0"`), and products depend on
  _your_ package, never on Minnow directly. Before Minnow's 1.0, pin a tilde range
  (`~0.4.0`): in 0.x, a minor version may break.
- Read Minnow's changelog for each upgrade. Look for new tokens your theme should set and new
  parts or attributes that replace a `::part()` workaround.
- Re-run your visual and accessibility tests against every pattern before releasing.

## 6. Common pitfalls

**Theming with raw values in `::part()` instead of tokens.**
`minnow-button::part(base) { background: teal }` loses hover, pressed, disabled, and
forced-colors styling, because those states change tokens, not the part's background.
_Avoid it:_ set component or semantic tokens; use `::part()` only for properties no token
exposes.

**Overriding light tokens only.**
Your brand looks right until someone sets `data-minnow-theme="dark"`, and then light values
sit on a dark page. _Avoid it:_ mirror all three selectors (section 2, step 4) and check every
theme on one test page.

**Wrapping Minnow components in your own shadow DOM.**
Forms stop submitting and `for` references stop resolving (section 3.5). _Avoid it:_ package
patterns as markup, framework components, or light-DOM elements.

**Rebuilding what native HTML already does.**
A custom text field, link, or table rarely beats the native element, and every rebuild is
accessibility work you now own. Minnow only builds components that native HTML cannot make
consistent or accessible. _Avoid it:_ style native elements with the same tokens (the form
pattern's `<input>` does).

**Using the `minnow-` prefix for your own work.**
A future Minnow release can collide with it. _Avoid it:_ your prefix for everything you create.

**Treating the library as the system.**
Installing components gives you consistent buttons, not consistent products. Without patterns
and guidelines, every team composes forms differently. _Avoid it:_ document the five patterns
your products build most, before adding more components.

**Adding components for one product.**
A component for one screen is maintenance for everyone. _Avoid it:_ apply the "compose or
create" test (section 3.4); keep one-off UI in the product.

**Assuming accessibility is finished because components are accessible.**
Minnow guarantees each component's keyboard and screen reader behavior. It cannot choose your
heading levels, label your icon buttons, keep your custom colors at 4.5:1, or make your page
reflow. _Avoid it:_ put author responsibilities in every docs page, and test patterns, not just
components.

**Letting docs drift from code.**
Handwritten API tables go stale with the first release. _Avoid it:_ generate API and token
reference from `custom-elements.json` and the CSS.

**Silent breaking changes.**
A renamed part or token breaks consumers' CSS without a single build error. _Avoid it:_ list
parts and tokens as public API in your versioning policy and require a changeset for every
change.

**Upgrading upstream without reading the changelog.**
_Avoid it:_ upgrade Minnow in your package, on purpose, with tests (section 5.3).

## 7. Checklist: verify your design system setup

**Foundation**

- [ ] Products depend on your design system package, not on `minnow` directly
- [ ] `minnow/tokens.css` loads before your token files
- [ ] Your raw palette lives in your own global tokens (`--acme-*`); Minnow's semantic tokens
      point at them
- [ ] Color roles are set for light, dark, and `system`, under Minnow's selectors
- [ ] Contrast is recorded for every text/background (4.5:1) and non-text (3:1) pair you changed
- [ ] The page background and text use `--minnow-color-surface` and `--minnow-color-text`
- [ ] Typography is set on the page; component labels inherit it; sizes use `rem`
- [ ] `--minnow-target-size-min` is 24px or more

**Customization**

- [ ] Variants are token sets on a class, not `::part()` overrides of colors
- [ ] Every new element, token, class, and event uses your prefix, never `minnow-`
- [ ] No subclassing of Minnow classes and no styles injected into shadow roots
- [ ] Each new component passed the "compose or create" test and has an APG pattern

**Patterns**

- [ ] Your most common product tasks (forms, navigation, data display) are documented patterns
- [ ] Patterns keep Minnow elements in the light DOM, so forms and ID references work
- [ ] Pattern CSS uses Minnow tokens, handles forced colors, and uses logical properties

**Quality**

- [ ] Every component and pattern is checked with keyboard only, in each theme, in forced
      colors, at 200% zoom, and with `dir="rtl"`
- [ ] Screen reader results are recorded for your patterns

**Docs and governance**

- [ ] Each component and pattern page has purpose, when to use, examples for every state,
      do/don't pairs, and accessibility notes
- [ ] API and token reference are generated, not handwritten
- [ ] Owners are named for tokens, components, and patterns
- [ ] Tokens, parts, slots, attributes, events, and variant classes are listed as public API
- [ ] Every change ships with a changeset; Minnow upgrades are deliberate and tested
