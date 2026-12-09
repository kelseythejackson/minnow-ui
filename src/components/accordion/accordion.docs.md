# Accordion

`<minnow-accordion>` stacks sections that each show and hide their content under a header
button. It implements the
[WAI-ARIA APG Accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/): every
header is a button inside a real heading, so screen reader users can jump between sections by
heading and hear whether each one is expanded. Each section is a `<minnow-accordion-item>`, a
[disclosure](/components/disclosure/) that the accordion gives a heading level and, if you ask,
keeps to one open at a time.

Specification and design decisions: [`accordion.spec.md`](./accordion.spec.md).

```html
<!-- example: hero -->
<section class="mn-stack mn-gap--2 mn-width--full">
  <h3 style="margin: 0">Shipping and returns</h3>
  <minnow-accordion heading-level="4">
    <minnow-accordion-item open>
      <span slot="summary">How long does shipping take?</span>
      <p>Orders ship in 2–3 working days. Tracking arrives by email.</p>
    </minnow-accordion-item>
    <minnow-accordion-item>
      <span slot="summary">Can I return an item?</span>
      <p>Yes, free of charge within 30 days.</p>
    </minnow-accordion-item>
    <minnow-accordion-item>
      <span slot="summary">Do you ship abroad?</span>
      <p>We ship across Europe and to the United States. Duties are shown at checkout.</p>
    </minnow-accordion-item>
    <minnow-accordion-item>
      <span slot="summary">Can I change my order?</span>
      <p>Until it ships. Reply to your order email and we’ll update it.</p>
    </minnow-accordion-item>
  </minnow-accordion>
</section>
```

## Usage

With a bundler:

```js
import 'minnow/accordion'; // registers <minnow-accordion> and <minnow-accordion-item>
```

```html
<minnow-accordion heading-level="3">
  <minnow-accordion-item>
    <span slot="summary">Shipping</span>
    <p>Orders ship in 2–3 working days.</p>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Returns</span>
    <p>Free returns within 30 days.</p>
  </minnow-accordion-item>
</minnow-accordion>
```

Put each section's title in the `summary` slot and its content in the default slot. Set
`heading-level` to fit where the accordion sits in the page outline. Each header's icon sits at
its end; `icon-placement="start"` moves it before the title.

### Accordion, Disclosure, or `<details>`?

- **One show-and-hide section** on its own: use [`<minnow-disclosure>`](/components/disclosure/).
- **Several sections that title parts of a page** (FAQs, settings, a long form split into
  steps): use `<minnow-accordion>`. Its headers are headings, so they appear in the page outline
  and in screen readers' heading lists.
- **Native `<details name="…">`** also makes an exclusive accordion with no script. Its
  `summary` can't sit inside a heading, though, and VoiceOver calls it a "disclosure triangle"
  rather than a button. Use it when none of that matters to you.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Sections

Several sections can be open at once. That is the default, and usually the easiest for people
to use: they can compare sections without losing their place.

```html
<!-- example: default -->
<minnow-accordion>
  <minnow-accordion-item>
    <span slot="summary">Shipping</span>
    <p>Orders ship in 2–3 working days. Tracking arrives by email.</p>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Returns</span>
    <p>Free returns within 30 days. <a href="#returns">Read the policy</a>.</p>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Warranty</span>
    <p>Two years on every product.</p>
  </minnow-accordion-item>
</minnow-accordion>
```

### Icon at the start

The icon sits at the end of each header by default. Set `icon-placement="start"` to put it
before the title: the icons then line up in a column, which suits sidebars and tree-style
navigation. An item's own `icon-placement` wins over its accordion's.

```html
<!-- example: icon-placement -->
<minnow-accordion icon-placement="start">
  <minnow-accordion-item open>
    <span slot="summary">Getting started</span>
    <p>Install, then import the components you use.</p>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Theming</span>
    <p>Tokens first, then parts.</p>
  </minnow-accordion-item>
</minnow-accordion>
```

### Open from the start

Add `open` to an item to show it when the page loads.

```html
<!-- example: open -->
<minnow-accordion>
  <minnow-accordion-item open>
    <span slot="summary">What's new</span>
    <p>A dark theme, and copy buttons on every code sample.</p>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Known issues</span>
    <p>None this week.</p>
  </minnow-accordion-item>
</minnow-accordion>
```

### One open at a time

`exclusive` keeps only one section open: opening one closes the other. It also applies when
code opens a section. Use it when sections are alternatives, such as payment methods, not
when people may want to compare them.

```html
<!-- example: exclusive -->
<section class="mn-stack mn-gap--2 mn-width--full">
  <h3 style="margin: 0">Payment</h3>
  <minnow-accordion exclusive heading-level="4">
    <minnow-accordion-item open>
      <span slot="summary">Pay by card</span>
      <div class="mn-stack mn-gap--3">
        <p>Visa, Mastercard, and American Express. You enter your card on the next screen.</p>
        <div><minnow-button variant="primary">Continue</minnow-button></div>
      </div>
    </minnow-accordion-item>
    <minnow-accordion-item>
      <span slot="summary">Pay by bank transfer</span>
      <div class="mn-stack mn-gap--3">
        <p>We email the bank details after you order. Your berth is held for three days.</p>
        <div><minnow-button variant="primary">Continue</minnow-button></div>
      </div>
    </minnow-accordion-item>
    <minnow-accordion-item>
      <span slot="summary">Pay at the harbour office</span>
      <div class="mn-stack mn-gap--3">
        <p>Cash or card when you check in, before 18:00.</p>
        <div><minnow-button variant="primary">Continue</minnow-button></div>
      </div>
    </minnow-accordion-item>
  </minnow-accordion>
</section>
```

### Heading level

The headers are real headings. Pick the level that fits the outline: here the accordion sits
under an `h2`, so its headers are level 3, the default. An item's own `heading-level` wins.

```html
<!-- example: heading-level -->
<section aria-labelledby="faq-title">
  <h2 id="faq-title">Frequently asked questions</h2>
  <minnow-accordion heading-level="3">
    <minnow-accordion-item>
      <span slot="summary">Can I change my order?</span>
      <p>Yes, until it ships.</p>
    </minnow-accordion-item>
    <minnow-accordion-item>
      <span slot="summary">Do you ship abroad?</span>
      <p>To most of Europe.</p>
    </minnow-accordion-item>
  </minnow-accordion>
</section>
```

### Region panels

`regions` makes each panel a landmark named by its header, so screen reader users can move
between panels and hear where they are. It helps most when panels hold headings or forms. With
more than about six panels open at once, the landmarks become noise, so leave it off.

```html
<!-- example: regions -->
<minnow-accordion regions heading-level="3">
  <minnow-accordion-item open>
    <span slot="summary">Billing address</span>
    <h4 style="margin-block: 0 0.5rem">Street</h4>
    <p>12 Harbour Road</p>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Delivery address</span>
    <p>Same as billing.</p>
  </minnow-accordion-item>
</minnow-accordion>
```

### A form in sections

The APG's own example: a long form split into sections. Fields inside closed sections still
belong to the form and are submitted with it.

```html
<!-- example: form -->
<form
  class="mn-stack mn-gap--3 mn-align--stretch mn-nowrap mn-width--full"
  onsubmit="event.preventDefault()"
>
  <minnow-accordion>
    <minnow-accordion-item>
      <span slot="summary"
        >1. Personal information
        <span class="mn-fg--subtle mn-text--sm mn-weight--normal"
          >Done · Ada Moreno, ada@example.com</span
        ></span
      >
      <div class="mn-stack">
        <minnow-input
          name="name"
          autocomplete="name"
          value="Ada Moreno"
          label="Name"
        ></minnow-input>
        <minnow-input
          name="email"
          type="email"
          autocomplete="email"
          value="ada@example.com"
          label="Email"
        ></minnow-input>
      </div>
    </minnow-accordion-item>
    <minnow-accordion-item open>
      <span slot="summary">2. Delivery</span>
      <div class="mn-stack">
        <minnow-input
          name="street"
          autocomplete="street-address"
          value="14 Quay Street"
          label="Street"
        ></minnow-input>
        <minnow-input
          name="town"
          autocomplete="address-level2"
          value="Penzance"
          label="Town"
        ></minnow-input>
        <div>
          <minnow-button variant="primary" type="submit">Continue to payment</minnow-button>
        </div>
      </div>
    </minnow-accordion-item>
    <minnow-accordion-item>
      <span slot="summary"
        >3. Payment
        <span class="mn-fg--subtle mn-text--sm mn-weight--normal">Not started</span></span
      >
      <p>Finish the delivery step first.</p>
    </minnow-accordion-item>
  </minnow-accordion>
</form>
```

When a section holds a required field, keep it open, or open it in code when the field is
invalid: people can't fix a field they can't see.

### Nested

An accordion inside a panel coordinates only its own items. Give it the next heading level. Nested
accordions read like a tree, so this example puts the icons at the start, where each level's icons
line up.

```html
<!-- example: nested -->
<minnow-accordion icon-placement="start">
  <minnow-accordion-item open>
    <span slot="summary">Account</span>
    <minnow-accordion heading-level="4" icon-placement="start">
      <minnow-accordion-item>
        <span slot="summary">Password</span>
        <p>Last changed in March.</p>
      </minnow-accordion-item>
      <minnow-accordion-item>
        <span slot="summary">Two-step sign-in</span>
        <p>On, with an authenticator app.</p>
      </minnow-accordion-item>
    </minnow-accordion>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Notifications</span>
    <p>Email only.</p>
  </minnow-accordion-item>
</minnow-accordion>
```

### Theming with tokens

The accordion's own tokens style the box. The headers and panels are disclosures, so
`--minnow-disclosure-*` tokens on the accordion or its items style them, and override the
accordion's defaults.

```html
<!-- example: theming-tokens -->
<style>
  .faq-accordion {
    --minnow-accordion-radius: 0.75rem;
    --minnow-accordion-bg: var(--minnow-color-surface-raised);
    --minnow-disclosure-padding-block: 1rem;
  }
</style>
<minnow-accordion class="faq-accordion">
  <minnow-accordion-item>
    <span slot="summary">Roomier headers</span>
    <p>Rounder corners, a raised background, and taller headers.</p>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Same structure</span>
    <p>Headings and buttons are unchanged.</p>
  </minnow-accordion-item>
</minnow-accordion>
```

When you change colors, check that header text still has at least 4.5:1 against the background.

### Theming with parts

Style the box through the accordion's `base` part, and headers or panels through each item's
parts (`heading`, `button`, `icon`, `summary`, `content`).

```html
<!-- example: theming-parts -->
<style>
  .quiet-accordion::part(base) {
    border-inline: none;
    border-radius: 0;
  }
  .quiet-accordion minnow-accordion-item::part(summary) {
    font-weight: 500;
  }
</style>
<minnow-accordion class="quiet-accordion">
  <minnow-accordion-item>
    <span slot="summary">No side edges</span>
    <p>Only the dividers and the top and bottom edges remain.</p>
  </minnow-accordion-item>
  <minnow-accordion-item>
    <span slot="summary">Lighter titles</span>
    <p>A medium weight for the summaries.</p>
  </minnow-accordion-item>
</minnow-accordion>
```

### Listening for changes

Items fire the [open contract](/components/disclosure/) events, which bubble through the
accordion. In an exclusive accordion, the item that closes because another opened fires
`minnow-close` too, after the other's `minnow-open`. Changes made in code fire nothing.

```js
const accordion = document.querySelector('minnow-accordion');
accordion.addEventListener('minnow-open', (event) => {
  console.log('Opened:', event.target.querySelector('[slot="summary"]').textContent);
});
accordion.addEventListener('minnow-before-open', (event) => {
  if (!userIsSignedIn()) event.preventDefault(); // keep it closed
});
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary for `<minnow-accordion>`:

| Property        | Attribute        | Type                         | Default | Description                                                                                                                       |
| --------------- | ---------------- | ---------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `headingLevel`  | `heading-level`  | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `3`     | Heading level of every header. An item's own `heading-level` wins; other values fall back to 3.                                   |
| `exclusive`     | `exclusive`      | `boolean`                    | `false` | Only one item open at a time. Reflects.                                                                                           |
| `regions`       | `regions`        | `boolean`                    | `false` | Every open panel becomes a region landmark named by its header. Reflects.                                                         |
| `iconPlacement` | `icon-placement` | `'end' \| 'start'`           | `'end'` | Where every header's icon sits: at its end, or before the title. An item's own `icon-placement` wins; other values read as `end`. |

No events of its own: items' events bubble through it. Slot: the items. Part: `base`. Tokens:
`--minnow-accordion-border-width`, `--minnow-accordion-border-color`,
`--minnow-accordion-radius`, `--minnow-accordion-bg`.

## API: minnow-accordion-item

`<minnow-accordion-item>` has the whole [`<minnow-disclosure>`](/components/disclosure/) API:
`open`, `label`, `heading-level`, `region`, `icon-placement`, `show()`, `hide()`, `toggle()`, the
open contract's events, the `summary` and default slots, its parts, and its `--minnow-disclosure-*`
tokens. Its accordion sets its `icon-placement` (as a reflected attribute) unless you wrote one.

## Accessibility notes

- **Headers are headings.** Each header button sits alone inside a real `h1`–`h6`, so screen
  reader users can list and jump between sections by heading. Choose the level that fits the
  page: one below the heading the accordion sits under.
- **Name sections in the summary.** It names the header button and the heading; keep it short.
  Put links, buttons, and other rich content in the panel, not in the summary.
- **Several open is the default** because it lets people compare sections. Use `exclusive` only
  when sections are true alternatives.
- **Closed sections are found by find-in-page.** Searching the page opens the section with the
  match (and, in an exclusive accordion, closes the other). Safari doesn't scroll to the match
  yet.
- **Region panels** are opt-in; see the example for when they help.
- **Focus** stays on the header you activate. If code closes a section while focus is inside it,
  focus moves to that section's header.
- **Removing a section:** if focus is inside a section you remove, move focus to the next header
  first.
- **Keyboard:** Enter and Space open and close; Tab moves through the headers and the content of
  open sections. There are no arrow keys between headers: the current APG pattern doesn't
  include them.
- **Safari:** with default settings Safari leaves buttons out of the Tab order, as it does for
  native buttons; keyboard users who turn on "Press Tab to highlight each item" reach the
  headers as usual.
- **Forced colors** (Windows Contrast themes): the box and dividers use the text color; the
  open state is shown by the icon's direction, not by color.

## Known limits

- **Items must be direct children** of the accordion. Wrapping them in other elements stops
  coordination and headings.
- **No "always one open" mode.** An exclusive accordion can be fully closed by closing the open
  section.
- **No arrow-key navigation**, by design (see Accessibility notes).
- **Inserting an open item** into an exclusive accordion before the open one keeps the inserted
  one open; native `<details name>` keeps the existing one.

## Do and don't

- **Do** set `heading-level` to fit the page outline.
- **Do** keep summaries short and plain.
- **Do** keep sections with required or invalid fields open.
- **Do** keep the icon at the end for content sections, and use `icon-placement="start"` for
  sidebars and tree-style navigation, where the icons line up in a column.
- **Don't** use `exclusive` when people may want to compare sections.
- **Don't** put links or buttons in the summary.
- **Don't** wrap items in other elements inside the accordion.
