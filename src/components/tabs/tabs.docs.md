# Tabs

`<minnow-tabs>` shows one panel at a time, chosen by a row of tabs. It implements the
[WAI-ARIA APG Tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/): the tabs form one
tablist that keyboard users enter with a single Tab press and move through with the arrow keys,
and screen readers announce each tab's position and whether it is selected. Put
`<minnow-tab>` elements in the `tab` slot and `<minnow-tab-panel>` elements in the default slot;
the first tab shows the first panel, and so on.

Specification and design decisions: [`tabs.spec.md`](./tabs.spec.md).

```html
<!-- example: hero -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <div class="mn-stack mn-gap--1">
    <h3 style="margin: 0">Order 1042</h3>
    <span class="mn-fg--subtle mn-text--sm">Placed 2 December · Paid by card</span>
  </div>
  <minnow-tabs label="Order 1042">
    <minnow-tab slot="tab">Summary</minnow-tab>
    <minnow-tab slot="tab" selected>Items <span slot="end">(3)</span></minnow-tab>
    <minnow-tab slot="tab">Delivery</minnow-tab>
    <minnow-tab-panel><p>3 items, $125.00 with free delivery.</p></minnow-tab-panel>
    <minnow-tab-panel>
      <ul class="mn-reset-list mn-stack mn-gap--3">
        <li class="mn-split mn-align--center">
          <span class="mn-cluster mn-gap--3 mn-align--center">
            <span
              class="mn-rounded--md"
              style="inline-size: 2.5rem; block-size: 2.5rem; background: var(--minnow-color-warning-bg)"
              aria-hidden="true"
            ></span>
            Rain jacket
          </span>
          <span>$89.00</span>
        </li>
        <li class="mn-split mn-align--center">
          <span class="mn-cluster mn-gap--3 mn-align--center">
            <span
              class="mn-rounded--md"
              style="inline-size: 2.5rem; block-size: 2.5rem; background: var(--minnow-color-info-bg)"
              aria-hidden="true"
            ></span>
            Wool socks
          </span>
          <span>$14.00</span>
        </li>
        <li class="mn-split mn-align--center">
          <span class="mn-cluster mn-gap--3 mn-align--center">
            <span
              class="mn-rounded--md"
              style="inline-size: 2.5rem; block-size: 2.5rem; background: var(--minnow-color-success-bg)"
              aria-hidden="true"
            ></span>
            Water bottle
          </span>
          <span>$22.00</span>
        </li>
      </ul>
    </minnow-tab-panel>
    <minnow-tab-panel><p>Arrives Thursday by standard post.</p></minnow-tab-panel>
  </minnow-tabs>
</section>
```

## Usage

With a bundler:

```js
import 'minnow/tabs'; // registers <minnow-tabs>, <minnow-tab>, and <minnow-tab-panel>
```

```html
<minnow-tabs label="Product details">
  <minnow-tab slot="tab">Overview</minnow-tab>
  <minnow-tab slot="tab">Specs</minnow-tab>
  <minnow-tab-panel>About this product.</minnow-tab-panel>
  <minnow-tab-panel>Size and weight.</minnow-tab-panel>
</minnow-tabs>
```

Name the set with `label`, or with `labelledby` pointing at a visible heading. Tabs and panels
pair by order. The first tab is selected unless you mark another with `selected`.

### Tabs or Accordion?

- **Tabs** suit a few related views of one thing, where people look at one at a time: a
  product's overview, specs, and reviews. The tab names should be short enough to fit in a row.
- **[Accordion](/components/accordion/)** suits many sections, long titles, narrow screens, or
  content people want to compare, because several sections can be open at once.
- If people need to see all the content at once, use neither: headings and plain sections are
  easier to scan, search, and print.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Tabs

The arrow keys move between tabs and select them; Tab moves on to the panel.

```html
<!-- example: default -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <div class="mn-stack mn-gap--1">
    <h3 style="margin: 0">Lightweight rain jacket</h3>
    <span>$89.00</span>
  </div>
  <minnow-tabs label="Product details">
    <minnow-tab slot="tab">Overview</minnow-tab>
    <minnow-tab slot="tab">Specs</minnow-tab>
    <minnow-tab slot="tab">Reviews (12)</minnow-tab>
    <minnow-tab-panel>
      <p>A lightweight jacket for wind and light rain. Packs into its own pocket.</p>
    </minnow-tab-panel>
    <minnow-tab-panel>
      <p>Weight 280 g. Recycled nylon shell. Taped seams.</p>
    </minnow-tab-panel>
    <minnow-tab-panel>
      <p>4.6 out of 5, from 12 reviews.</p>
    </minnow-tab-panel>
  </minnow-tabs>
</section>
```

### Icons and counts

Put icons in a tab's `start` slot and counts in its `end` slot. Hide decorative icons from
screen readers. For a tab that shows only an icon, give it a `label`.

```html
<!-- example: adornments -->
<minnow-tabs label="Mail">
  <minnow-tab slot="tab">
    <svg
      slot="start"
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <path d="M2 3h12v10H2zM3 4v1l5 3 5-3V4z" />
    </svg>
    Inbox
    <span slot="end">(3)</span>
  </minnow-tab>
  <minnow-tab slot="tab" label="Starred">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 1.5l2 4.2 4.6.6-3.4 3.2.9 4.5L8 11.8 3.9 14l.9-4.5L1.4 6.3 6 5.7z" />
    </svg>
  </minnow-tab>
  <minnow-tab-panel><p>Three unread messages.</p></minnow-tab-panel>
  <minnow-tab-panel><p>No starred messages.</p></minnow-tab-panel>
</minnow-tabs>
```

### Vertical

`orientation="vertical"` puts the tabs in a column beside the panels; Up and Down move between
them. It suits settings pages with several sections.

```html
<!-- example: vertical -->
<minnow-tabs label="Settings" orientation="vertical" class="mn-width--full">
  <minnow-tab slot="tab">General</minnow-tab>
  <minnow-tab slot="tab">Privacy</minnow-tab>
  <minnow-tab slot="tab">Notifications</minnow-tab>
  <minnow-tab-panel>
    <div class="mn-stack mn-gap--3">
      <minnow-select name="language" label="Language">
        <minnow-option selected>English (UK)</minnow-option>
        <minnow-option>English (US)</minnow-option>
        <minnow-option>Français</minnow-option>
      </minnow-select>
      <minnow-select name="time-zone" label="Time zone">
        <minnow-option selected>London (GMT)</minnow-option>
        <minnow-option>Paris (CET)</minnow-option>
        <minnow-option>New York (EST)</minnow-option>
      </minnow-select>
    </div>
  </minnow-tab-panel>
  <minnow-tab-panel>
    <minnow-switch name="profile-public" label="Show my boat on the berth map"></minnow-switch>
  </minnow-tab-panel>
  <minnow-tab-panel>
    <minnow-switch name="tide-alerts" checked label="Tide alerts by email"></minnow-switch>
  </minnow-tab-panel>
</minnow-tabs>
```

### Named by a heading

When the tabs have a visible title, point `labelledby` at it instead of repeating it in `label`.

```html
<!-- example: labelledby -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <h3 id="plan-title" style="margin: 0">Choose a plan</h3>
  <minnow-tabs labelledby="plan-title">
    <minnow-tab slot="tab">Monthly</minnow-tab>
    <minnow-tab slot="tab" selected>Yearly</minnow-tab>
    <minnow-tab-panel>
      <div class="mn-stack mn-gap--2">
        <p><span class="mn-text--2xl mn-weight--strong">€9</span> a month</p>
        <p class="mn-fg--subtle">Cancel any time.</p>
        <div><minnow-button variant="primary">Choose Monthly</minnow-button></div>
      </div>
    </minnow-tab-panel>
    <minnow-tab-panel>
      <div class="mn-stack mn-gap--2">
        <p><span class="mn-text--2xl mn-weight--strong">€90</span> a year</p>
        <p class="mn-fg--subtle">Two months free compared with monthly.</p>
        <div><minnow-button variant="primary">Choose Yearly</minnow-button></div>
      </div>
    </minnow-tab-panel>
  </minnow-tabs>
</section>
```

The second tab starts selected here, because it has `selected`.

### Manual activation

With `activation="manual"`, the arrow keys only move focus; Enter or Space selects. Use it when
showing a panel is slow (for example, it loads data or draws a chart), so people can move past
tabs without waiting.

```html
<!-- example: manual -->
<minnow-tabs label="Reports" activation="manual">
  <minnow-tab slot="tab">Daily</minnow-tab>
  <minnow-tab slot="tab">Weekly</minnow-tab>
  <minnow-tab slot="tab">Monthly</minnow-tab>
  <minnow-tab-panel><p>Today's sales and visits.</p></minnow-tab-panel>
  <minnow-tab-panel><p>This week compared with last week.</p></minnow-tab-panel>
  <minnow-tab-panel><p>This month by day.</p></minnow-tab-panel>
</minnow-tabs>
```

### Disabled tab

A disabled tab can still be reached with the arrow keys, so people know it exists, but it can't
be selected. Say why somewhere nearby.

```html
<!-- example: disabled -->
<div>
  <minnow-tabs label="Order">
    <minnow-tab slot="tab">Items</minnow-tab>
    <minnow-tab slot="tab">Delivery</minnow-tab>
    <minnow-tab slot="tab" disabled>Invoice</minnow-tab>
    <minnow-tab-panel><p>Two items in your order.</p></minnow-tab-panel>
    <minnow-tab-panel><p>Arrives Thursday.</p></minnow-tab-panel>
    <minnow-tab-panel><p>Available once the order ships.</p></minnow-tab-panel>
  </minnow-tabs>
  <p style="font-size: 0.875em">The invoice is available once the order ships.</p>
</div>
```

### Theming with tokens

```html
<!-- example: theming-tokens -->
<style>
  .bold-tabs {
    --minnow-tab-indicator-width: 2px;
    --minnow-tab-padding-inline: 1rem;
    --minnow-tabs-gap: 0.5rem;
    --minnow-tab-panel-padding: 1.5rem 0.5rem;
  }
</style>
<minnow-tabs class="bold-tabs" label="Plans">
  <minnow-tab slot="tab">Starter</minnow-tab>
  <minnow-tab slot="tab">Team</minnow-tab>
  <minnow-tab-panel><p>One person, unlimited projects.</p></minnow-tab-panel>
  <minnow-tab-panel><p>Up to ten people.</p></minnow-tab-panel>
</minnow-tabs>
```

When you change colors, check that both selected and unselected tab text still have at least
4.5:1 against what is behind them (the selected tab's key, and the track), and that the selected
tab's edge (`--minnow-tab-indicator-color`) keeps 3:1 against the track (`--minnow-tabs-bg`).

### Theming with parts

```html
<!-- example: theming-parts -->
<style>
  .boxed-tabs::part(panels) {
    border: 1px solid var(--minnow-color-border-subtle);
    border-block-start: none;
  }
  .boxed-tabs::part(tablist) {
    border-block-end-color: var(--minnow-color-border);
  }
</style>
<minnow-tabs class="boxed-tabs" label="Account">
  <minnow-tab slot="tab">Profile</minnow-tab>
  <minnow-tab slot="tab">Security</minnow-tab>
  <minnow-tab-panel><p>Name and photo.</p></minnow-tab-panel>
  <minnow-tab-panel><p>Password and two-step sign-in.</p></minnow-tab-panel>
</minnow-tabs>
```

### Listening for changes

`minnow-select` fires after the user selects a tab and its panel is shown;
`minnow-before-select` fires before, and canceling it keeps the current tab. Selecting in code
(setting a tab's `selected`) fires neither.

You can also veto a selection by canceling the tab's `click` (`event.preventDefault()`), as on
a [Button](/components/button/); a page `click` listener on the tab still reads the old
`selected`. A canceled key (`keydown`) is left to whoever canceled it: the tabs don't move or
select.

```js
const tabs = document.querySelector('minnow-tabs');
tabs.addEventListener('minnow-select', (event) => {
  console.log('Selected:', event.detail.index, event.detail.tab.textContent.trim());
});
tabs.addEventListener('minnow-before-select', (event) => {
  if (formHasUnsavedChanges()) event.preventDefault(); // stay on this tab
});
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary for `<minnow-tabs>`:

| Property        | Attribute     | Type                         | Default        | Description                                                                                   |
| --------------- | ------------- | ---------------------------- | -------------- | --------------------------------------------------------------------------------------------- |
| `activation`    | `activation`  | `'automatic' \| 'manual'`    | `'automatic'`  | Whether the arrow keys also select. Reflects. An unknown value acts as `automatic` and warns. |
| `orientation`   | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Layout and arrow keys. Reflects. An unknown value acts as `horizontal` and warns.             |
| `label`         | `label`       | `string`                     | none           | The tablist's name.                                                                           |
| `labelledby`    | `labelledby`  | `string`                     | none           | ID of a visible element that names the tablist. Wins over `label`.                            |
| `selectedIndex` | none          | `number`                     | read-only      | Index of the selected tab, or -1.                                                             |

Events: `minnow-before-select` (cancelable) and `minnow-select`, both with
`detail: { tab, index }`.

## API: minnow-tab

| Property   | Attribute  | Type      | Default | Description                                      |
| ---------- | ---------- | --------- | ------- | ------------------------------------------------ |
| `selected` | `selected` | `boolean` | `false` | Selects this tab. Reflects.                      |
| `disabled` | `disabled` | `boolean` | `false` | Can be focused but not selected. Reflects.       |
| `label`    | `label`    | `string`  | none    | Name for an icon-only tab; replaces the content. |

## API: minnow-tab-panel

No properties. The default slot holds the panel's content.

## Accessibility notes

- **Name the set.** Use `label`, or `labelledby` pointing at a visible heading, so screen readers
  say what the tabs are for. The console warns once when a tablist has no name.
- **One Tab stop.** Tab enters the tablist at the selected tab; the arrow keys move between tabs
  (Up and Down when vertical); Home and End go to the first and last. Tab again moves to the
  panel, which is focusable so people can reach its text even when it has no links.
- **Automatic or manual.** By default the arrow keys also select, which is right when panels
  appear instantly, as they do when their content is already on the page. Use
  `activation="manual"` when showing a panel takes time.
- **Selection is shown by shape and darker text**, not by color alone: the tabs sit on a track,
  and the selected tab is a raised key with an edge at 3:1 against the track. In Windows Contrast
  themes the edge is 2px in the system highlight color.
- **Right-to-left:** the tabs start on the right and the arrow keys follow the reading
  direction.
- **Disabled tabs** stay reachable with the arrow keys and are announced as unavailable. Say
  nearby why they can't be selected.
- **Hidden panels are not rendered:** screen readers and Tab skip them, and the browser's
  find-in-page doesn't search them. Fields in hidden panels are still submitted with their form,
  so make sure people can see and fix any field that fails validation.
- **Removing a tab** that has focus moves focus to the tab that replaces it. If you remove the
  last tab, move focus somewhere sensible first.
- **Colors:** the tablist is a track (`--minnow-tabs-bg`) and the selected tab a raised key
  (`--minnow-tab-bg-selected`); tab text uses the text tokens. Panels paint no background of their
  own: they use the page's background and text color, like text does.
- **Safari:** with default settings Safari leaves links out of the Tab order, so Tab may skip a
  panel's links there. The tabs and panels themselves are always reachable.

## Known limits

- **Pairing is by order.** Keep tabs and panels in the same order; an extra tab or panel is left
  unlinked, and the console warns once.
- **No closable tabs** (Delete key) and no tabs with popup menus.
- **`labelledby` is read when it or the tabs change.** If the heading it points to is added to
  the page later, set `labelledby` again after adding it.
- **A stopped tab click selects nothing.** A `click` whose propagation a page stops on the tab
  never reaches the tabs, so nothing is selected or fired. (A stopped click on a Button still
  acts, a moment later; there the action belongs to the clicked element.) A `window` click
  listener added after the tabs' runs too late to cancel a selection.
- **Find-in-page can't open a hidden panel**, unlike [Disclosure](/components/disclosure/) and
  Accordion sections.

## Do and don't

- **Do** name every set of tabs.
- **Do** keep tab names short, and keep the tabs and panels in the same order.
- **Do** use manual activation when panels are slow to show.
- **Don't** use tabs for steps in a process (use a form with clear steps instead) or for site
  navigation (use links).
- **Don't** put links, buttons, or other controls inside a tab.
- **Don't** hide content people need to compare at the same time; use an accordion or plain
  sections.
