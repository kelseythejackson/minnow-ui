# Badge

`<minnow-badge>` is a small, rounded label for a count or a short status: "3" on an inbox button,
"Beta" beside a heading, "Overdue" in a table cell, or a dot on an icon button meaning "new". It
comes in the shared tones, soft or solid, and can draw attention to itself briefly.

A badge has no role and takes no focus. Its text becomes part of whatever it sits in, so a button
reading "Inbox" with a badge reading "3" is announced as "Inbox 3". Use `label` to say more than
the badge shows.

Specification and design decisions: [`badge.spec.md`](./badge.spec.md). Visual specification:
[`badge.visual.md`](./badge.visual.md).

## Usage

With a bundler:

```js
import 'minnow/badge';
```

```html
<h2>Reports <minnow-badge variant="info">Beta</minnow-badge></h2>

<minnow-button>
  Inbox <minnow-badge slot="end" count="125" label="125 unread"></minnow-badge>
</minnow-button>
```

The button above shows "Inbox 99+" and is announced "Inbox 125 unread". Put a badge in a
button's `end` slot, which keeps a gap between the label and the badge.

### Badge or something else?

- **Badge** for a count or a status that is only shown: nothing happens when it's pressed.
- **[Tag](/components/tag/)** for a value that can be removed, such as an applied filter, or a
  keyword on a record.
- **[Button](/components/button/)** with `toggle` for a filter people turn on and off.
- **[Alert](/components/alert/)** to announce something that changed.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Statuses

```html
<!-- example: statuses -->
<p>
  <minnow-badge>Draft</minnow-badge>
  <minnow-badge variant="info">Beta</minnow-badge>
  <minnow-badge variant="success">Paid</minnow-badge>
  <minnow-badge variant="warning">Due soon</minnow-badge>
  <minnow-badge variant="danger">Overdue</minnow-badge>
</p>
```

No `variant` is neutral. A tone is decoration: it isn't announced and disappears in forced colors,
so the words must say the status.

### Solid

`solid` uses the tone's strong fill, for a badge that must stand out against busy content.

```html
<!-- example: solid -->
<p>
  <minnow-badge solid>Draft</minnow-badge>
  <minnow-badge variant="info" solid>Beta</minnow-badge>
  <minnow-badge variant="success" solid>Paid</minnow-badge>
  <minnow-badge variant="warning" solid>Due soon</minnow-badge>
  <minnow-badge variant="danger" solid>Overdue</minnow-badge>
</p>
```

### Counts

`count` shows a number, formatted for the page's language ("1,250", or "1.250" in German). Above
`max` (99 unless you set it), the badge shows "99+" and reads the full number, or your `label`.

```html
<!-- example: counts -->
<p>
  <minnow-button
    >Inbox <minnow-badge slot="end" count="3" label="3 unread"></minnow-badge
  ></minnow-button>
  <minnow-button
    >Inbox <minnow-badge slot="end" count="125" label="125 unread"></minnow-badge
  ></minnow-button>
  <minnow-button
    >Tasks <minnow-badge slot="end" count="1250" max="9999" variant="info"></minnow-badge
  ></minnow-button>
</p>
```

At 0 the badge hides itself; add `show-zero` to show "0". A count is rendered inside the badge,
so it isn't in the page's text (copy-paste and find-in-page miss it). If the number must be in the
page's text, write it as the badge's content and cap it yourself.

### Dots

`dot` draws a small solid circle. It shows no text, so give it words to read, as content or
`label`: a colour alone means nothing to many people (WCAG 1.4.1). A dot with neither logs a
warning.

```html
<!-- example: dots -->
<p>
  <minnow-button
    >Messages <minnow-badge slot="end" dot variant="danger">new</minnow-badge></minnow-button
  >
  Kim <minnow-badge dot variant="success" label="online"></minnow-badge>
</p>
```

### On a corner

`corner` puts the badge on the top inline-end corner of its containing block, centred on it, with
an outline in the page colour so it stands out from what it overlaps. Give the target
`position: relative`, and keep it out of any box that clips (`overflow: hidden`). The badge takes
no pointer events, so it never gets in the way of the control's own clicks.

```html
<!-- example: on-a-corner -->
<span style="position: relative; display: inline-block; inline-size: fit-content">
  <minnow-button>Alerts</minnow-button>
  <minnow-badge corner variant="danger" solid count="3" label="3 new"></minnow-badge>
</span>
```

Put the badge after the control, as above, so it's read after the control's name. Right-to-left,
it moves to the top-left corner.

### Attention

`attention="pulse"` sends a ring out from the badge, and `attention="bounce"` hops it up and back.
Each runs three times (4.5 seconds), then stops, so nobody needs a way to pause it. With reduced
motion set, nothing moves: a ring fades in and out in place.

```html
<!-- example: attention -->
<p>
  <minnow-badge variant="danger" solid attention="pulse" count="1" label="1 new"></minnow-badge>
  <minnow-badge variant="info" attention="bounce">Updated</minnow-badge>
  <minnow-button id="replay">Show again</minnow-button>
</p>
<script>
  document.querySelector('#replay').addEventListener('click', () => {
    for (const badge of document.querySelectorAll('minnow-badge[attention]'))
      badge.replayAttention();
  });
</script>
```

A changed `count` doesn't run it again: call `replayAttention()`, or set `attention` again, when
the change is news. Motion is never the only sign: if the change matters, announce it (below).

### Announcing a change

A badge doesn't announce anything when its count changes, because most changes aren't news. When
one is, announce it yourself in a polite status region (here a visually hidden one), or with a
polite [Alert](/components/alert/) where the message should also be seen:

```html
<!-- example: announcing-a-change -->
<minnow-button
  >Inbox <minnow-badge slot="end" id="inbox-count" count="3" label="3 unread"></minnow-badge
></minnow-button>
<minnow-button id="new-mail">Get mail</minnow-button>
<div role="status" class="mn-visually-hidden" id="inbox-status"></div>
<script>
  document.querySelector('#new-mail').addEventListener('click', () => {
    const badge = document.querySelector('#inbox-count');
    badge.count += 1;
    badge.label = `${badge.count} unread`;
    document.querySelector('#inbox-status').textContent = `New message. ${badge.count} unread.`;
  });
</script>
```

### With an icon

Put a decorative icon in the `start` or `end` slot and hide it from screen readers.

```html
<!-- example: with-an-icon -->
<minnow-badge variant="success">
  <svg
    slot="start"
    aria-hidden="true"
    viewBox="0 0 16 16"
    width="12"
    height="12"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
  >
    <path d="M3 8.5l3 3 7-7" />
  </svg>
  Verified
</minnow-badge>
```

### Narrow spaces

A long status wraps inside the badge instead of running out of its container. Counts never wrap.

```html
<!-- example: narrow-spaces -->
<div style="max-inline-size: 12rem">
  <minnow-badge variant="warning">Partially refunded, awaiting bank confirmation</minnow-badge>
</div>
```

### Right-to-left

```html
<!-- example: right-to-left -->
<p dir="rtl" lang="ar">الرسائل <minnow-badge count="12" variant="danger" solid></minnow-badge></p>
```

The count is formatted for the badge's language, and the corner placement mirrors.

### Your own words

The overflow text comes from the `badgeOverflow` term ("99+"). Translate it for every badge with
`registerTranslation()`, or for one badge with `overflowFormatter`:

```html
<!-- example: your-own-words -->
<minnow-badge count="250" id="mas"></minnow-badge>
<script type="module">
  document.querySelector('#mas').overflowFormatter = (max) => `más de ${max}`;
</script>
```

### Theming with tokens

```html
<!-- example: theming-with-tokens -->
<style>
  .brand-badge {
    --minnow-badge-bg: var(--minnow-color-action-bg);
    --minnow-badge-fg: var(--minnow-color-action-fg);
    --minnow-badge-padding-inline: var(--minnow-space-2);
  }
</style>
<minnow-badge class="brand-badge">Pro</minnow-badge>
```

Check that your colours keep text at 4.5:1 and a dot at 3:1 against the page.

## Keyboard

None. A badge isn't a Tab stop and handles no keys; a badge inside a control leaves that control's
keys alone.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property            | Attribute   | Type                                           | Default | Description                                                                 |
| ------------------- | ----------- | ---------------------------------------------- | ------- | --------------------------------------------------------------------------- |
| `variant`           | `variant`   | `'info' \| 'success' \| 'warning' \| 'danger'` | none    | Tone, appearance only; none is neutral. Reflects.                           |
| `solid`             | `solid`     | `boolean`                                      | `false` | The tone's solid fill. Reflects.                                            |
| `dot`               | `dot`       | `boolean`                                      | `false` | A small solid circle; the text is read, not shown. Reflects.                |
| `corner`            | `corner`    | `boolean`                                      | `false` | On the containing block's top inline-end corner, outlined. Reflects.        |
| `attention`         | `attention` | `'pulse' \| 'bounce'`                          | none    | Three runs, then still; a ring fade under reduced motion. Reflects.         |
| `count`             | `count`     | `number`                                       | none    | A number shown in place of the content, formatted for the language.         |
| `max`               | `max`       | `number`                                       | `99`    | Above it, "99+" is shown and the full count (or `label`) read.              |
| `showZero`          | `show-zero` | `boolean`                                      | `false` | Shows a count of 0; otherwise the badge hides at 0.                         |
| `label`             | `label`     | `string`                                       | none    | Text read instead of what's shown ("125 unread"); a dot's text alternative. |
| `overflowFormatter` | none        | `(max: string) => string`                      | none    | Words the overflow text for this badge.                                     |

Method: `replayAttention()` runs `attention` again from the start. No events. Slots: default (the
text), `start` and `end` (decorative icons). Parts: `base`, `ring`. Custom states:
`:state(empty)` (a hidden 0), `:state(capped)` (above `max`).

## Accessibility notes

- **Part of its container's name:** a badge has no role. Inside a button, link, heading, or cell,
  its text is read with the rest ("Inbox 3"), so make it read well there. `label` replaces what's
  read, and the shown text is then hidden from screen readers ("Inbox 125 unread", not
  "Inbox 99+").
- **Not colour alone:** tones aren't announced, and a dot shows no text. Say the meaning in words,
  and give every dot a `label` or content.
- **Contrast:** soft badge text is at least 6.26:1, solid at least 5.08:1, and a dot at least
  4.61:1 against the page, in both themes.
- **Changes aren't announced.** Announce the ones that matter yourself (above).
- **Motion** stops by itself within 5 seconds, and nothing moves or scales under reduced motion.
- **Targets:** a badge never makes a control smaller or larger, and a corner badge takes no clicks.

## Known limits

- **A count isn't page text:** `count` renders inside the badge, so find-in-page, copy-paste, and
  `innerText` miss it. Write the number as content when that matters.
- **With `label`, rich content is flattened:** the badge shows its content's text, not its markup,
  so keep the content to plain text.
- **No announcements** and no role: by design.
- **A corner badge needs a positioned target** that doesn't clip.
- **Before the script loads,** content shows as plain text and a `count` shows nothing. Hide
  undefined badges with `minnow-badge:not(:defined) { display: none; }` if that matters.

## Do and don't

- **Do** keep badge text short: a number or a word or two.
- **Do** give counts on controls a `label` that reads well after the control's name.
- **Do** give every dot a `label` or content.
- **Don't** put links or controls inside a badge, or make a badge pressable: use a
  [Button](/components/button/) or a [Tag](/components/tag/).
- **Don't** use attention motion for every change, or as the only sign of one.
- **Don't** rely on colour alone to tell statuses apart.
