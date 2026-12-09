# Toast

`<minnow-toast>` is a short notification that appears in a corner of the screen and goes away on
its own: "Draft saved", "Message archived. Undo", "Couldn't sync". Screen readers announce it
without moving focus. Toasts live in one `<minnow-toast-region>` per page, which stacks them,
shows a few at a time, and gives keyboard users a way in (F8).

A toast gives people time to read it. It stays at least 5 seconds (6 by default), waits while the
pointer or focus is on the toasts or the page is in the background, and never times out when it
has a button to press.

Specification and design decisions: [`toast.spec.md`](./toast.spec.md). Visual specification:
[`toast.visual.md`](./toast.visual.md).

```html
<!-- example: hero -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--center">
    <strong>November occupancy</strong>
    <div class="mn-cluster mn-gap--2">
      <minnow-button id="hero-save">Save draft</minnow-button>
      <minnow-button id="hero-export" variant="primary">Export report</minnow-button>
    </div>
  </div>
  <p class="mn-fg--subtle">Berths 86% occupied, visitor nights up 12% on last year.</p>
</section>
<minnow-toast-region id="hero-toasts"></minnow-toast-region>
<script>
  {
    const region = document.querySelector('#hero-toasts');
    const show = (id, ...args) =>
      document.querySelector(id).addEventListener('click', () => region.toast(...args));
    show('#hero-save', 'Draft saved.');
    show('#hero-export', 'November occupancy is ready to download.', {
      variant: 'success',
      heading: 'Export finished',
    });
  }
</script>
```

## Usage

With a bundler:

```js
import 'minnow/toast'; // registers <minnow-toast> and <minnow-toast-region>
```

Put one region on the page, near the end of `<body>`, and show toasts from your code:

```html
<minnow-toast-region></minnow-toast-region>
<script type="module">
  const region = document.querySelector('minnow-toast-region');
  region.toast('Draft saved.');
  region.toast('Report ready.', { variant: 'success', heading: 'Export finished' });
</script>
```

`region.toast()` makes a text toast and removes it once it has closed. For a toast with markup or
buttons, write a `<minnow-toast>` inside the region and call `show()`, or give it `open`:

```html
<minnow-toast-region>
  <minnow-toast variant="info">
    <span slot="heading">New version</span>
    Reload to get the latest changes.
    <minnow-button slot="actions" size="s">Reload</minnow-button>
  </minnow-toast>
</minnow-toast-region>
```

In a framework, render the toasts inside the region from your data with `open` set, and remove
each one from your data in its `minnow-close` handler.

### Toast or something else?

- **Toast** for news about something the person just did, or something that happened in the
  background, that they can miss without harm: saved, sent, copied, undo.
- **[Alert](/components/alert/)** for a message that stays on the page, next to what it's about: a
  form's errors, a banner about the account.
- **[Alert Dialog](/components/alert-dialog/)** when the person must respond before going on: "Delete
  this file?"
- **[Copy Button](/components/copy-button/)** already says "Copied" itself; it doesn't need a toast.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it. Each example has
its own region so it can be copied alone; on a real page, use one.

## Examples

### A text toast

Press the button. The toast appears at the bottom corner and is read out ("Draft saved."); focus
stays on the button. It closes after 6 seconds, or when its × is pressed. Point at it, or press
F8 to move focus into it, and it waits.

```html
<!-- example: default -->
<minnow-button id="save-draft">Save draft</minnow-button>
<minnow-toast-region id="draft-toasts"></minnow-toast-region>
<script>
  document.querySelector('#save-draft').addEventListener('click', () => {
    document.querySelector('#draft-toasts').toast('Draft saved.');
  });
</script>
```

### Tones and headings

`variant` sets a tone: `info`, `success`, `warning`, or `danger`. Each tone has its own icon
shape, so it isn't color alone, but the icon isn't announced: the words must say what happened. A
`heading` is read before the message, and names the close button ("Close: Export finished").

```html
<!-- example: tones -->
<div class="mn-cluster mn-gap--2">
  <minnow-button data-tone="">Neutral</minnow-button>
  <minnow-button data-tone="info">Info</minnow-button>
  <minnow-button data-tone="success">Success</minnow-button>
  <minnow-button data-tone="warning">Warning</minnow-button>
  <minnow-button data-tone="danger">Danger</minnow-button>
</div>
<minnow-toast-region id="tone-toasts" max="5"></minnow-toast-region>
<script>
  {
    const region = document.querySelector('#tone-toasts');
    const messages = {
      '': ['Draft saved.'],
      info: ['Reload to get the latest changes.', 'New version'],
      success: ['Your report is ready to download.', 'Export finished'],
      warning: ['Storage is 90% full.', 'Running out of space'],
      danger: ["The file couldn't be uploaded. Try again.", 'Upload failed'],
    };
    for (const button of document.querySelectorAll('[data-tone]')) {
      button.addEventListener('click', () => {
        const [message, heading] = messages[button.dataset.tone];
        region.toast(message, { variant: button.dataset.tone || undefined, heading });
      });
    }
  }
</script>
```

### With an Undo button

Buttons go in the `actions` slot: one or two, short. A toast with actions stays until it's
closed, so nobody runs out of time to press Undo. Keyboard users reach it with F8, and Escape
closes it and puts focus back where it was.

Make what the button does available somewhere else too (the archive in this example), because a
toast can be closed without anyone reading it.

```html
<!-- example: actions -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Inbox</strong>
  <ul id="inbox" class="mn-reset-list mn-stack mn-gap--3">
    <li class="mn-split mn-align--center mn-nowrap">
      <div class="mn-stack mn-gap--1">
        <strong>Grace Hopper</strong>
        <span class="mn-fg--subtle mn-text--sm">Lamp posts on pontoon C</span>
      </div>
      <minnow-button size="s" label="Archive message from Grace Hopper" class="archive"
        ><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M1 2h14v4H1zM2 7h12v8H2zm4 2v2h4V9z" /></svg
      ></minnow-button>
    </li>
    <li class="mn-split mn-align--center mn-nowrap">
      <div class="mn-stack mn-gap--1">
        <strong>Sam Rivera</strong>
        <span class="mn-fg--subtle mn-text--sm">Invoice for berth B12</span>
      </div>
      <minnow-button size="s" label="Archive message from Sam Rivera" class="archive"
        ><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M1 2h14v4H1zM2 7h12v8H2zm4 2v2h4V9z" /></svg
      ></minnow-button>
    </li>
  </ul>
</section>
<minnow-toast-region id="undo-toasts"></minnow-toast-region>
<script>
  for (const button of document.querySelectorAll('#inbox .archive')) {
    button.addEventListener('click', () => {
      const row = button.closest('li');
      const next = row.nextElementSibling ?? row.previousElementSibling;
      row.hidden = true;
      next?.querySelector('.archive').focus();
      const toast = document.createElement('minnow-toast');
      toast.innerHTML =
        'Message archived.<minnow-button slot="actions" size="s">Undo</minnow-button>';
      toast.querySelector('minnow-button').addEventListener('click', async () => {
        // hide() moves focus on first (to the next toast, else back where it came from).
        toast.hide();
        await toast.updateComplete;
        toast.remove();
        row.hidden = false;
        document.querySelector('#undo-toasts').toast('Message restored.');
      });
      // A toast you append stays on the page after it closes: remove it yourself.
      toast.addEventListener('minnow-close', () => toast.remove());
      document.querySelector('#undo-toasts').append(toast);
      toast.show();
    });
  }
</script>
```

`hide()` fires no events, so the `minnow-close` listener above runs only when the person closes
the toast (×, Escape); the Undo handler removes the toast itself once it has closed.

### Failures that interrupt

`assertive` announces with `role="alert"`, which interrupts whatever the screen reader is saying.
Keep it for failures the person needs to know about now. Everything else stays polite
(`role="status"`), read when the screen reader is next quiet.

```html
<!-- example: assertive -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--center">
    <div class="mn-stack mn-gap--1">
      <strong>Berth bookings</strong>
      <span class="mn-fg--subtle mn-text--sm">Last synced 2 hours ago</span>
    </div>
    <minnow-button id="sync">Sync now</minnow-button>
  </div>
</section>
<minnow-toast-region id="sync-toasts"></minnow-toast-region>
<script>
  document.querySelector('#sync').addEventListener('click', () => {
    const toast = document
      .querySelector('#sync-toasts')
      .toast('Couldn’t sync. Check your connection.', { variant: 'danger', assertive: true });
    const retry = document.createElement('minnow-button');
    retry.slot = 'actions';
    retry.size = 's';
    retry.textContent = 'Retry';
    retry.addEventListener('click', () => toast.hide());
    toast.append(retry);
  });
</script>
```

### Placement

`placement` puts the region in a corner or at the middle of the top or bottom edge:
`top-start`, `top-center`, `top-end`, `bottom-start`, `bottom-center`, or `bottom-end` (the
default). `start` and `end` follow the writing direction. On narrow screens (below 40em) every
placement spans the width at its edge. The region takes its direction from where it is: put it
inside the element whose direction it should follow, or set `dir` on the page.

Choose a place where toasts won't cover what people are working on, such as a chat's message
field at the bottom. If a toast would hide the element that has focus entirely (on a phone, a
field at the bottom of the screen), the region moves to the other edge, top or bottom, until it
wouldn't; the region then matches `:state(flipped)`. It doesn't move while focus is in a toast,
or for something it covers only in part.

```html
<!-- example: placement -->
<div class="mn-cluster mn-gap--2">
  <label for="where">Placement</label>
  <select id="where">
    <option>top-start</option>
    <option>top-center</option>
    <option>top-end</option>
    <option>bottom-start</option>
    <option>bottom-center</option>
    <option selected>bottom-end</option>
  </select>
  <minnow-button id="show-placed">Show a toast</minnow-button>
</div>
<minnow-toast-region id="placed-toasts"></minnow-toast-region>
<script>
  {
    const region = document.querySelector('#placed-toasts');
    document.querySelector('#where').addEventListener('change', (event) => {
      region.placement = event.target.value;
    });
    document.querySelector('#show-placed').addEventListener('click', () => {
      region.toast(`Shown at ${region.placement}.`);
    });
  }
</script>
```

### How long, and how many

`duration` is in milliseconds. Values below 5000 become 5000, so there is always time to read;
give long messages more. `duration="0"` keeps a toast until it's closed. The region shows `max`
toasts at a time (3 by default); later ones wait their turn, and their time starts when they're
shown.

```html
<!-- example: timing -->
<div class="mn-cluster mn-gap--2">
  <minnow-button id="many">Show five toasts</minnow-button>
  <minnow-button id="stays">Show one that stays</minnow-button>
</div>
<minnow-toast-region id="timed-toasts" max="2"></minnow-toast-region>
<script>
  {
    const region = document.querySelector('#timed-toasts');
    document.querySelector('#many').addEventListener('click', () => {
      for (let i = 1; i <= 5; i++) region.toast(`Upload ${i} of 5 finished.`);
    });
    document.querySelector('#stays').addEventListener('click', () => {
      region.toast('Offline. Changes are saved on this device until you reconnect.', {
        variant: 'warning',
        duration: 0,
      });
    });
  }
</script>
```

### Inside a dialog

While a modal dialog is open, everything outside it is inert, so a toast shown there couldn't be
read, focused, or closed. The region moves itself into the topmost open
[Dialog](/components/dialog/) (or native modal `<dialog>`) and moves back when it closes. Nothing
on the screen changes, and focus stays where it was.

```html
<!-- example: dialog -->
<minnow-button id="open-settings">Settings</minnow-button>
<minnow-dialog id="settings">
  <h2 slot="heading">Settings</h2>
  <div class="mn-stack mn-gap--2">
    <minnow-switch
      id="booking-emails"
      checked
      label="Email me when a booking changes"
    ></minnow-switch>
    <p class="mn-fg--subtle mn-text--sm">Changes are saved as you make them.</p>
  </div>
</minnow-dialog>
<minnow-toast-region id="dialog-toasts"></minnow-toast-region>
<script>
  document.querySelector('#open-settings').addEventListener('click', () => {
    document.querySelector('#settings').show();
  });
  document.querySelector('#booking-emails').addEventListener('change', () => {
    document.querySelector('#dialog-toasts').toast('Setting saved.', { variant: 'success' });
  });
</script>
```

### Knowing why a toast closed

`minnow-before-close` and `minnow-close` say what closed the toast in `detail.cause`:
`close-button`, `escape`, or `timeout`. Cancel `minnow-before-close` to keep it open; a timed
toast then waits a whole `duration` again. `show()`, `hide()`, and `toggle(force?)` from your
code change `open` and fire neither; `toggle()` returns the new state.

```html
<!-- example: events -->
<minnow-button id="show-logged">Show a toast</minnow-button>
<p id="close-log">No toast closed yet.</p>
<minnow-toast-region id="logged-toasts"></minnow-toast-region>
<script>
  {
    const region = document.querySelector('#logged-toasts');
    region.addEventListener('minnow-close', (event) => {
      document.querySelector('#close-log').textContent = `Closed by: ${event.detail.cause}.`;
    });
    document.querySelector('#show-logged').addEventListener('click', () => {
      region.toast('Close me with the ×, Escape, or by waiting.');
    });
  }
</script>
```

### Your own words

The region is named "Notifications (F8)", from its hotkey; `label` replaces the name. `hotkey`
takes another key (any `KeyboardEvent.key` that isn't a single character, such as `F6`), or `""`
to turn it off. The close button is named "Close: " and the toast's heading, else its message;
`closeFormatter` on a toast rewords it. For another language, register a translation instead
([Localization](/localization/)).

```html
<!-- example: words -->
<minnow-button id="show-worded">Show a toast</minnow-button>
<minnow-toast-region id="worded-toasts" label="Order updates (F9)" hotkey="F9">
</minnow-toast-region>
<script>
  document.querySelector('#show-worded').addEventListener('click', () => {
    const toast = document.querySelector('#worded-toasts').toast('Order 1042 has shipped.');
    toast.closeFormatter = (text) => `Dismiss: ${text}`;
  });
</script>
```

If you change the hotkey, say so in `label`, as this example does: the name is where screen
reader users find it.

### Theming with tokens

Every color, size, and gap is a token. Tokens set on a toast win over its tone; tokens set on the
region reach every toast in it. The close button never gets smaller than 24×24, whatever
`--minnow-toast-close-size` says.

```html
<!-- example: theming-tokens -->
<style>
  .compact-toasts {
    --minnow-toast-inline-size: 20rem;
    --minnow-toast-padding: var(--minnow-space-3);
    --minnow-toast-region-gap: var(--minnow-space-1);
    --minnow-toast-radius: var(--minnow-radius-box);
  }
  .brand-toast {
    --minnow-toast-bg: var(--minnow-color-action-bg);
    --minnow-toast-fg: var(--minnow-color-action-fg);
    --minnow-toast-border-color: var(--minnow-color-action-bg);
  }
</style>
<minnow-button id="show-themed">Show themed toasts</minnow-button>
<minnow-toast-region id="themed-toasts" class="compact-toasts"></minnow-toast-region>
<script>
  document.querySelector('#show-themed').addEventListener('click', () => {
    const region = document.querySelector('#themed-toasts');
    region.toast('Compact.');
    region.toast('Brand colors.').classList.add('brand-toast');
  });
</script>
```

Check contrast when you change colors: text 4.5:1 against the toast's background, and the focus
ring 3:1.

For styling by state, a toast matches `:state(paused)` while its time stands still and
`:state(queued)` while it waits behind `max`; the region matches `:state(in-dialog)` while it is
inside a modal dialog and `:state(flipped)` while it is drawn at the other edge. A paused toast looks the same by default.

## Keyboard

Showing a toast never moves focus. Keyboard users go to the toasts when they choose to:

| Key                        | Where                | Action                                                                                 |
| -------------------------- | -------------------- | -------------------------------------------------------------------------------------- |
| F8 (`hotkey`)              | Anywhere on the page | Focuses the newest toast's first button (its action, else ×). Nothing if none is shown |
| Escape                     | In a toast           | Closes it; focus goes to the next toast, else back where F8 was pressed                |
| Tab / Shift + Tab          | In the region        | Through the toasts' buttons in order, then on out of the region                        |
| Enter or Space on a button | ×, or an action      | As a native button: × closes the toast                                                 |

While focus is in the region, every toast's time stands still. Escape closes the toast only when
focus is in it; in a dialog, the next Escape closes the dialog.

Safari doesn't move to buttons with Tab unless "Press Tab to highlight each item on a webpage" is
on (or Option + Tab is used); F8 reaches the toasts there.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property         | Attribute   | Type                                           | Default | Description                                                                    |
| ---------------- | ----------- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| `open`           | `open`      | `boolean`                                      | `false` | Shown. Reflects.                                                               |
| `variant`        | `variant`   | `'info' \| 'success' \| 'warning' \| 'danger'` | none    | Tone: color and icon; none is neutral. Reflects.                               |
| `assertive`      | `assertive` | `boolean`                                      | `false` | Announces with `role="alert"`, interrupting. For failures only. Reflects.      |
| `duration`       | `duration`  | `number`                                       | `6000`  | Milliseconds shown; at least 5000; `0` stays. Ignored while there are actions. |
| `closeFormatter` | none        | `(text: string) => string`                     | none    | Words the close button's name from the heading or message.                     |

Methods: `show()`, `hide()`, `toggle(force?)` (no events), and `focus()` (the first action, else
×). Events: `minnow-before-close` (cancelable) and `minnow-close`, with `detail.cause`. Slots:
default (the message), `heading`, `actions`, `icon`. Parts: `base`, `icon`, `message`, `heading`,
`content`, `actions`, `close`. Custom states: `:state(paused)`, `:state(queued)`.

## API: minnow-toast-region

| Property    | Attribute   | Type     | Default        | Description                                               |
| ----------- | ----------- | -------- | -------------- | --------------------------------------------------------- |
| `label`     | `label`     | `string` | none           | The region's name, instead of "Notifications (F8)".       |
| `placement` | `placement` | `string` | `'bottom-end'` | The corner or edge. Reflects.                             |
| `max`       | `max`       | `number` | `3`            | How many toasts show at once.                             |
| `hotkey`    | `hotkey`    | `string` | `'F8'`         | The key that focuses the newest toast; `""` turns it off. |

Method: `toast(message, { variant, assertive, duration, heading })` returns the new toast. Slot:
default (`<minnow-toast>` elements). Part: `base`. Custom states: `:state(in-dialog)`, `:state(flipped)`.

## Accessibility notes

- **Announced, not focused:** each toast's heading and message are a live region, polite
  (`status`) or, with `assertive`, interrupting (`alert`). Buttons and the × aren't read as part
  of the message. Focus never moves when a toast appears.
- **A landmark while shown:** the region is a named landmark ("Notifications (F8)", region) only
  while it has a toast to show, so landmark lists aren't cluttered with an empty one.
- **Time to read and act** (WCAG 2.2.1): at least 5 seconds; paused while the pointer moves over
  the toasts, while focus is in them, and while the page is in the background, resuming with at
  least a second left. A toast with actions never times out.
- **Reachable:** F8 from anywhere, then Tab and Escape. Closing a focused toast moves focus to the
  next one, else back where it came from, so focus is never lost.
- **Focus stays visible** (WCAG 2.4.11): where the toasts would entirely hide the element that
  has focus, the region moves to the other edge until they wouldn't.
- **In dialogs:** the region moves into an open modal dialog, so its toasts can still be read and
  pressed.
- **Not color alone:** each tone has its own icon shape; in forced colors the toast uses the
  system's colors and the icon shape remains. Put the meaning in the words as well.
- **Targets:** the × is 24×24 or larger.
- **Motion:** toasts slide in and fade; with reduced motion they appear and go at once.
- **Reflow:** below 40em the toasts span the screen's width; long words wrap.

## Known limits

- **One region per page.** Two regions both listening for F8 would fight over it.
- **Text only in the message:** no links or buttons in the default slot, since they would be
  announced as part of the message and fall outside the Tab order people expect. Put buttons in
  `actions`.
- **Toasts from `toast()` don't fade out:** they're removed as soon as they close. Toasts you
  write into the page fade.
- **Fading out differs by browser:** Chrome and Edge fade every closing toast; Safari fades all
  but the last; Firefox closes toasts at once. Showing a toast slides and fades in everywhere.
- **No swipe to dismiss, and no countdown bar.** People close a toast with × or Escape.
- **Not in non-modal popovers:** the region follows modal dialogs only.
- **Screen reader announcements** from a live region inside a component are being confirmed in
  each screen reader (Stage 9); the results are under Contract.

## Do and don't

- **Do** put one region on the page and show every toast through it.
- **Do** keep messages short: a few words, a sentence at most.
- **Do** make anything a toast offers (Undo, Retry, View) possible elsewhere on the page too.
- **Do** keep `assertive` for failures.
- **Don't** use a toast for errors the person must fix, such as a form's errors: show them next to
  the field, or use an [Alert](/components/alert/).
- **Don't** show a toast for every small change, or several at once: they become noise, and
  screen readers read each one.
- **Don't** put links or buttons in the message, or more than two buttons in `actions`.
- **Don't** rely on the tone's color or icon alone.
