# Utilities

Minnow's utility classes are plain CSS for page layout and common styles: stacks, clusters,
grids, gaps, text sizes, colors, resets, prose, and visually hidden text. There's no JavaScript
and no shadow DOM, and every value comes from Minnow's [tokens](/theming/tokens/), so a theme
changes the utilities along with the components.

Specification and design decisions: [`utilities.spec.md`](./utilities.spec.md).

## Setup

Load the tokens, then either utility file, or both. Each works on its own.

```html
<link rel="stylesheet" href="/node_modules/minnow/src/tokens/tokens.css" />
<link rel="stylesheet" href="/node_modules/minnow/src/utilities/layout.css" />
<link rel="stylesheet" href="/node_modules/minnow/src/utilities/style.css" />
```

With a bundler:

```js
import 'minnow/tokens.css';
import 'minnow/utilities/layout.css';
import 'minnow/utilities/style.css';
```

### Names

Every class is `mn-<utility>`, with a modifier after two hyphens and a breakpoint after `@`:

| Class                | Means                                     |
| -------------------- | ----------------------------------------- |
| `mn-stack`           | A stack with its default gap              |
| `mn-gap--6`          | Gap set to `--minnow-space-6`             |
| `mn-grid--cols-3@md` | Three columns from the `md` breakpoint up |

Some layouts take a setting through a custom property instead of a class, such as
`--mn-flank-size` or `--mn-grid-min`. Set it in a `style` attribute or your own CSS.

### Breakpoints

Mobile first: a class with `@md` applies from that width up. Widths are in `em`, so they follow
the reader's text size.

| Suffix | From          |
| ------ | ------------- |
| `@sm`  | 40em (640px)  |
| `@md`  | 48em (768px)  |
| `@lg`  | 64em (1024px) |
| `@xl`  | 80em (1280px) |

Responsive variants exist where layouts usually change with width: alignment, flex direction and
wrapping, gaps, grid columns and rows, justify content, text size and alignment, and visually
hidden.

### Your CSS wins

Every utility has the specificity of one class, and the rules a utility applies to children
(prose, flank, frame) use `:where()`, which adds none. So any class of yours overrides a utility
when your stylesheet loads after it, without `!important`. The one exception is
`mn-visually-hidden`, which must win over any display or size rule.

### Spacing

There are no margin or padding utilities. Layouts space their children with `gap`; padding
belongs to your component or page CSS. Examples on this page set padding inline only to show the
boxes.

## Layout examples

### Stack

A column with space between its children. `mn-stack` uses `--minnow-space-4`; add a gap class to
change it. `mn-stack--split-after-n` pushes everything after the nth child to the end, such as a
card footer.

```html
<!-- example: stack -->
<div class="mn-stack mn-gap--3" style="max-inline-size: 20rem">
  <h3 class="mn-text--lg">Plan</h3>
  <p>Unlimited projects, five members.</p>
  <minnow-button>Choose plan</minnow-button>
</div>
```

```html
<!-- example: stack-split -->
<div
  class="mn-stack mn-stack--split-after-2 mn-border mn-rounded--box"
  style="block-size: 14rem; max-inline-size: 16rem; padding: var(--minnow-space-4)"
>
  <h3 class="mn-text--lg">Team</h3>
  <p>Shared billing and roles.</p>
  <minnow-button>Upgrade</minnow-button>
</div>
```

### Cluster

A row of items that wraps, centered on the cross axis, with a small gap. For tags, buttons, and
metadata.

```html
<!-- example: cluster -->
<div class="mn-cluster">
  <minnow-button>Save</minnow-button>
  <minnow-button>Save as draft</minnow-button>
  <minnow-button>Cancel</minnow-button>
</div>
```

### Split

Two groups pushed to opposite ends, wrapping when there isn't room.

```html
<!-- example: split -->
<div class="mn-split" style="inline-size: 100%">
  <strong>3 items selected</strong>
  <div class="mn-cluster">
    <minnow-button>Move</minnow-button>
    <minnow-button>Delete</minnow-button>
  </div>
</div>
```

### Flank

Two children: one sized to `--mn-flank-size` (or its content), the other taking the rest. When
the fluid side would be narrower than `--mn-flank-min` (50% by default), they stack. Add
`mn-flank--end` to put the sized side at the end. No media query is needed.

```html
<!-- example: flank -->
<div class="mn-flank" style="--mn-flank-size: 12rem; inline-size: 100%">
  <nav
    aria-label="Sections"
    class="mn-bg--raised mn-rounded--box"
    style="padding: var(--minnow-space-3)"
  >
    Sections
  </nav>
  <div class="mn-border mn-rounded--box" style="padding: var(--minnow-space-3)">
    Main content. Narrow the window and the sections move above it.
  </div>
</div>
```

### Frame

A fixed aspect ratio. A single image, video, or iframe inside fills the frame and is cropped to
fit. Ratios: `1x1`, `4x3`, `3x2`, `16x9` (the default), `21x9`, or set `--mn-frame-ratio`.

```html
<!-- example: frame -->
<div class="mn-frame mn-frame--4x3 mn-rounded--box" style="inline-size: 16rem">
  <img
    alt="A gradient from blue to green"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3ClinearGradient id='g'%3E%3Cstop stop-color='%231c43b3'/%3E%3Cstop offset='1' stop-color='%23186433'/%3E%3C/linearGradient%3E%3Crect width='4' height='3' fill='url(%23g)'/%3E%3C/svg%3E"
  />
</div>
```

### Grid

Equal columns with `mn-grid--cols-{1–6, 12}` and rows with `mn-grid--rows-{1–6}`. Or let the
browser decide: `mn-grid--fit` and `mn-grid--fill` make as many columns as fit, each at least
`--mn-grid-min` wide (16rem by default) and never wider than the container.

```html
<!-- example: grid-responsive -->
<ul
  class="mn-reset-list mn-grid mn-grid--cols-1 mn-grid--cols-2@sm mn-grid--cols-4@lg"
  role="list"
  style="inline-size: 100%"
>
  <li class="mn-bg--raised mn-rounded--box" style="padding: var(--minnow-space-3)">One</li>
  <li class="mn-bg--raised mn-rounded--box" style="padding: var(--minnow-space-3)">Two</li>
  <li class="mn-bg--raised mn-rounded--box" style="padding: var(--minnow-space-3)">Three</li>
  <li class="mn-bg--raised mn-rounded--box" style="padding: var(--minnow-space-3)">Four</li>
</ul>
```

```html
<!-- example: grid-fit -->
<div class="mn-grid mn-grid--fit mn-gap--3" style="--mn-grid-min: 10rem; inline-size: 100%">
  <div class="mn-border mn-rounded--box" style="padding: var(--minnow-space-3)">Fits</div>
  <div class="mn-border mn-rounded--box" style="padding: var(--minnow-space-3)">as many</div>
  <div class="mn-border mn-rounded--box" style="padding: var(--minnow-space-3)">columns</div>
  <div class="mn-border mn-rounded--box" style="padding: var(--minnow-space-3)">
    as there's room for
  </div>
</div>
```

### Flex, wrapping, alignment, and justify

Building blocks for your own layouts: `mn-flex`, `mn-inline-flex`, `mn-flex--row`,
`mn-flex--column`, `mn-wrap`, `mn-nowrap`, `mn-wrap-reverse`; `mn-align--{start, center, end,
stretch, baseline}` and `mn-align-self--*` on the cross axis; `mn-justify--{start, center, end,
between, around, evenly}` on the main axis.

```html
<!-- example: flex -->
<div
  class="mn-flex mn-flex--column mn-flex--row@md mn-align--center mn-justify--between mn-gap--4"
  style="inline-size: 100%"
>
  <span class="mn-text--xl mn-weight--strong">Minnow</span>
  <span class="mn-fg--subtle">A column on narrow screens, a row from md up.</span>
</div>
```

### Gaps

`mn-gap--{0, 1, 2, 3, 4, 6, 8}`, or one axis with `mn-row-gap--*` and `mn-column-gap--*`. Each
is the space token of the same number. A gap class overrides a layout's default gap.

```html
<!-- example: gaps -->
<div class="mn-cluster mn-gap--8"><span>Wide</span><span>gaps</span><span>here</span></div>
```

### Widths

`mn-width--{xs, sm, md, lg, xl}` sets a width that never overflows its container
(`min(100%, …)`), for a form or a panel. `mn-max-width--{xs, sm, md, lg, xl}` caps the width
instead, for text or a notice that can be narrower. The sizes are the width tokens: 16, 20, 24, 32,
and 36rem. `mn-width--full` fills the container; `mn-max-width--measure` keeps text at a comfortable
line length (65ch).

```html
<!-- example: widths -->
<div class="mn-stack mn-gap--2">
  <div class="mn-width--xs mn-bg--raised mn-border mn-rounded--sm">xs: 16rem</div>
  <div class="mn-width--md mn-bg--raised mn-border mn-rounded--sm">md: 24rem</div>
  <div class="mn-width--xl mn-bg--raised mn-border mn-rounded--sm">xl: 36rem</div>
  <p class="mn-max-width--measure" style="margin: 0">
    A paragraph capped at the measure keeps its lines short enough to read comfortably, however wide
    its container is.
  </p>
</div>
```

## Style examples

### Color

`mn-bg--{surface, raised, inverse, selected, info, success, warning, danger}` set a background
and a matching text color, so the pair always meets 4.5:1. `mn-fg--{default, subtle, inverse,
link, info, success, warning, danger}` set only the text color, each at 4.5:1 or more on the
page surface. `mn-border` draws a border with the token width and color; `mn-border--{subtle,
strong, info, success, warning, danger}` change its color.

```html
<!-- example: color -->
<div class="mn-stack mn-gap--2" style="inline-size: 100%">
  <p
    class="mn-bg--info mn-border mn-border--info mn-rounded--box"
    style="padding: var(--minnow-space-3)"
  >
    Your trial ends in 3 days.
  </p>
  <p
    class="mn-bg--danger mn-border mn-border--danger mn-rounded--box"
    style="padding: var(--minnow-space-3)"
  >
    Payment failed.
  </p>
  <p>
    <span class="mn-fg--subtle">Last saved</span> <span class="mn-fg--success">2 minutes ago</span>
  </p>
</div>
```

Color says nothing to people who can't see it: put the meaning in the words too, as above.

### Native resets

Opt-in resets that remove the browser's chrome from one element: `mn-reset-button`,
`mn-reset-input`, `mn-reset-list`, and `mn-reset-fieldset`. They keep the element's meaning, and
reset buttons and inputs keep Minnow's focus ring. There's no global reset.

```html
<!-- example: resets -->
<nav aria-label="Footer">
  <ul class="mn-reset-list mn-cluster mn-gap--4" role="list">
    <li><a href="#about">About</a></li>
    <li><a href="#help">Help</a></li>
    <li><button class="mn-reset-button mn-fg--link" type="button">Cookie settings</button></li>
  </ul>
</nav>
```

Safari stops treating a list as a list when its markers are removed, so add `role="list"` to a
reset list whose count matters.

### Prose

`mn-prose` styles long-form content: headings, paragraph spacing, lists, links, code, quotes,
tables, and images, with lines capped at `--minnow-measure` (65ch). Its styles have no
specificity, so your own classes inside it win. Links are underlined, with a visited color and a
focus ring.

```html
<!-- example: prose -->
<article class="mn-prose">
  <h2>Release notes</h2>
  <p>
    This release adds <a href="#utilities">utility classes</a> for layout and style, and a
    <code>--minnow-measure</code> token.
  </p>
  <ul>
    <li>Stacks, clusters, and grids</li>
    <li>Text sizes from the type tokens</li>
  </ul>
  <blockquote>Layouts space their children with gap, not margins.</blockquote>
</article>
```

### Reducing FOUC and FOUCE

A flash of unstyled content (FOUC) happens before styles load; a flash of undefined custom
elements (FOUCE) happens before components register, when their light-DOM content shows raw.

- **`mn-defined`** on a container hides any custom element inside it until it's defined,
  keeping its space so nothing jumps. Put it around the parts of the page that use components,
  not on `<body>`: if a script fails, everything inside stays hidden.
- **`mn-loading`** on `<html>` turns component motion off while the page loads, so nothing
  animates into place. Remove it once the page has loaded:

```html
<html class="mn-loading">
  <!-- ... -->
  <script>
    addEventListener('load', () => document.documentElement.classList.remove('mn-loading'));
  </script>
</html>
```

```html
<!-- example: defined -->
<div class="mn-defined mn-cluster">
  <minnow-button>Defined: shown</minnow-button>
  <minnow-not-yet-defined>Never defined: hidden</minnow-not-yet-defined>
</div>
```

For fonts, use `font-display: swap` (or `optional`) and preload the fonts the first screen
needs; load Minnow's scripts as modules in the `<head>` so components register early.

### Rounding

`mn-rounded--{none, sm, md, lg, full}` from the radius scale, and `mn-rounded--{box, control,
popup}` from the semantic radius tokens, so they match the components.

```html
<!-- example: rounding -->
<div class="mn-cluster mn-gap--4">
  <span class="mn-bg--raised mn-border mn-rounded--control" style="padding: var(--minnow-space-2)"
    >control</span
  >
  <span class="mn-bg--raised mn-border mn-rounded--box" style="padding: var(--minnow-space-2)"
    >box</span
  >
  <span class="mn-bg--raised mn-border mn-rounded--full" style="padding: var(--minnow-space-2)"
    >full</span
  >
</div>
```

### Type roles

`mn-type--<role>` sets size, line height, weight, and letter spacing together, from the
`--minnow-type-<role>-*` tokens. Roles, largest first: `display-lg`, `display-md`, `headline-lg`,
`headline-md`, `headline-sm`, `title-md`, `title-sm`, `body-lg`, `body-md`, `body-sm`, `label-md`,
`label-sm`, and `caption`. Display and headline sizes grow smoothly with the window between 40em
and 80em, and still grow with browser zoom; the others are fixed. Each role has breakpoint
variants (`mn-type--headline-md@lg`).

```html
<!-- example: type-roles -->
<div class="mn-stack mn-gap--2">
  <p class="mn-type--display-md">Display</p>
  <p class="mn-type--headline-lg">Headline</p>
  <p class="mn-type--title-md">Title</p>
  <p class="mn-type--body-md">Body text for reading.</p>
  <p class="mn-type--label-md">Label</p>
  <p class="mn-type--caption mn-fg--subtle">Caption: updated 2 minutes ago</p>
</div>
```

A role is a look, not a heading level: pick the element for the page outline (`h2`) and the role
for its size. A page rule with more than one class or element (a docs site's `.content h2`) wins
over the utility, as with every utility. Keep `caption` for text nobody needs to finish a task, never for errors or prices.

### Text

Size `mn-text--{xs, sm, md, lg, xl, 2xl, 3xl}`, weight `mn-weight--{normal, strong}`, line
height `mn-leading--{tight, normal, loose}`, letter spacing `mn-tracking--{tight, normal, wide}`,
and alignment `mn-text-align--{start, center, end}`, which follows the writing direction.

```html
<!-- example: text -->
<div class="mn-stack mn-gap--1">
  <p class="mn-text--sm mn-tracking--wide mn-fg--subtle">CHANGELOG</p>
  <p class="mn-text--2xl mn-text--3xl@md mn-weight--strong mn-leading--tight">Version 1.0</p>
  <p class="mn-leading--loose">Bigger headings from md up.</p>
</div>
```

`mn-truncate` cuts one line with an ellipsis; `mn-clamp--{2, 3, 4}` cut after that many lines.
The text stays in the page for screen readers and search, but sighted users can't read the rest,
so make it available, such as on the item's own page. A `title` attribute isn't enough: touch and
keyboard users can't see it.

```html
<!-- example: truncate -->
<div class="mn-stack mn-gap--2" style="max-inline-size: 16rem">
  <p class="mn-truncate">A long file name that doesn't fit on one line.pdf</p>
  <p class="mn-clamp--2">
    A summary that runs to several lines is cut after the second one, with an ellipsis at the end of
    what's shown.
  </p>
</div>
```

### Visually hidden

`mn-visually-hidden` hides content from sight and keeps it for screen readers, such as a name
for an icon-only control or extra context for a link. `mn-visually-hidden--focusable` shows the
content while it, or something inside it, has focus: use it for skip links.

```html
<!-- example: visually-hidden -->
<a class="mn-visually-hidden--focusable" href="#main">Skip to content</a>
<a href="#report">Download<span class="mn-visually-hidden"> the 2026 report (PDF)</span></a>
```

Press Tab into the example to see the skip link. Give its target `tabindex="-1"`
(`<main id="main" tabindex="-1">`) so focus moves there in every browser; the
[Landmarks guide](/accessibility/landmarks/) has the whole page. `mn-visually-hidden@md` hides from a breakpoint
up, such as a label shown on small screens and replaced by an icon on wide ones.

## Accessibility notes

- **Layouts don't change reading or focus order.** There's no `row-reverse` class, and grids
  place items in source order. Keep the DOM order the order people should read in (WCAG 1.3.2,
  2.4.3).
- **Visually hidden text is still read.** Don't hide anything sighted users need, and don't hide
  focusable content without `--focusable`.
- **Resets keep the focus ring and the element's role.** A reset list needs `role="list"` in
  Safari when its count matters.
- **Truncated and clamped text is hidden from sight**: make the full text available.
- **Color pairs meet 4.5:1** in the light and dark themes; never rely on color alone.
- **Windows Contrast themes**: `mn-border` borders stay; backgrounds become the system colors.
- **Motion**: utilities add none; `mn-loading` removes component motion while the page loads.
- **Zoom and reflow**: breakpoints are in `em`, so zooming text moves to the narrower layout.

## Known limits

- **No margin or padding utilities**, by design (gap spaces layouts).
- **Responsive variants** exist only for the classes listed under Breakpoints.
- **Media queries, not container queries**: a layout responds to the window, not its container.
  `mn-flank` and `mn-grid--fit` adapt to their container without breakpoints.
- **Utilities don't reach inside components.** Style components with their tokens and parts.

## Do and don't

- **Do** use layout utilities for page structure and components for interactive parts.
- **Do** set a layout's custom property (`--mn-flank-size`) rather than adding your own CSS to
  its children.
- **Don't** stack many utilities to build a component's look; write a class, or use a component.
- **Don't** use visual order to tell a different story than the DOM order.
