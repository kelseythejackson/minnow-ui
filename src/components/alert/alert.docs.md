# Alert

`<minnow-alert>` shows a brief, important message, and screen readers announce it without
moving focus. It implements the
[WAI-ARIA APG Alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/): the element is a
live region (`role="alert"`, or `role="status"` with `polite`), so when it appears or its text
changes, screen readers read it out while the user keeps doing what they were doing.

Specification and design decisions: [`alert.spec.md`](./alert.spec.md).

## Usage

With a bundler:

```js
import 'minnow/alert'; // registers <minnow-alert>
```

```html
<minnow-alert variant="danger">
  <span slot="heading">Couldn't save</span>
  Check your connection and try again.
</minnow-alert>
```

Add the alert to the page when the thing it reports happens. An alert added after the page has
loaded is announced; one that is in the page's original markup is shown but not announced,
which is right for messages people find by reading the page.

### Alert, status, or something else?

- **Alert** (the default) suits a message that matters now: an error, a lost connection, a
  session about to expire. Screen readers interrupt what they're saying to read it.
- **Status** (`polite`) suits a message that can wait: "Saved", "3 results". Screen readers read
  it when they finish what they're saying. Most messages are status messages.
- **[Dialog](/components/dialog/)** suits a message the user must answer before going on.
- A message next to a form field ("Enter a valid email") belongs with the field, connected to
  it as its description, not in an alert.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Variants

`variant` sets the color and the icon: `info` (the default), `success`, `warning`, or `danger`.
Each icon has a different shape, so the tone isn't shown by color alone. Screen readers don't
read the variant, so say what kind of message it is in the words.

```html
<!-- example: variants -->
<div style="display: grid; gap: 0.75rem; max-inline-size: 36rem">
  <minnow-alert>
    <span slot="heading">Update available</span>
    Version 2.4 is ready to install.
  </minnow-alert>
  <minnow-alert variant="success" polite>Your changes were saved.</minnow-alert>
  <minnow-alert variant="warning">
    <span slot="heading">Storage almost full</span>
    You have used 92% of your space.
  </minnow-alert>
  <minnow-alert variant="danger">
    <span slot="heading">Couldn't save</span>
    Check your connection and try again.
  </minnow-alert>
</div>
```

### Show an alert when something happens

Insert the whole alert, with its message, when the event happens. Screen readers announce it.

```html
<!-- example: insert -->
<minnow-button id="save-button">Save</minnow-button>
<div id="save-messages" style="margin-block-start: 0.75rem; max-inline-size: 36rem"></div>

<script>
  document.querySelector('#save-button').addEventListener('click', () => {
    const alert = document.createElement('minnow-alert');
    alert.variant = 'danger';
    alert.textContent = "Couldn't save: the server didn't respond. Try again in a minute.";
    document.querySelector('#save-messages').replaceChildren(alert);
  });
</script>
```

### A polite status

`polite` makes it a status message: announced when the screen reader is free, without
interrupting. Changing the text of an alert that is already on the page announces the new text.

```html
<!-- example: polite -->
<minnow-button id="sync-button">Sync now</minnow-button>
<minnow-alert
  id="sync-status"
  variant="success"
  polite
  style="margin-block-start: 0.75rem; max-inline-size: 36rem"
>
  Last synced at 09:41.
</minnow-alert>

<script>
  document.querySelector('#sync-button').addEventListener('click', () => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    document.querySelector('#sync-status').textContent = `Last synced at ${time}.`;
  });
</script>
```

### The same message again

Screen readers don't announce a change that leaves the text the same. Call `announce()` to
read the current message again, for example when the same error happens twice.

```html
<!-- example: announce -->
<minnow-button id="retry-button">Try again</minnow-button>
<minnow-alert
  id="retry-alert"
  variant="danger"
  style="margin-block-start: 0.75rem; max-inline-size: 36rem"
>
  Still offline. Check your connection.
</minnow-alert>

<script>
  document
    .querySelector('#retry-button')
    .addEventListener('click', () => document.querySelector('#retry-alert').announce());
</script>
```

### Remove an alert

Alerts don't close themselves: a message that disappears on a timer can vanish before someone
has read it. To let people dismiss one, add your own button next to it, and move focus somewhere
sensible before removing both, because a removed button can't keep focus.

```html
<!-- example: dismiss -->
<div id="notice" style="display: flex; gap: 0.75rem; align-items: start; max-inline-size: 36rem">
  <minnow-alert polite style="flex: 1"
    >Maintenance is planned for Sunday, 02:00–04:00.</minnow-alert
  >
  <minnow-button id="notice-dismiss">Dismiss</minnow-button>
</div>
<p><a href="#" id="after-notice">Next link on the page</a></p>

<script>
  document.querySelector('#notice-dismiss').addEventListener('click', () => {
    document.querySelector('#after-notice').focus();
    document.querySelector('#notice').remove();
  });
</script>
```

### Custom icon

Replace the icon with the `icon` slot, and hide it from screen readers. Hide the icon entirely
with `::part(icon) { display: none; }`.

```html
<!-- example: icon -->
<minnow-alert style="max-inline-size: 36rem">
  <svg
    slot="icon"
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
  >
    <path
      d="M8 2.5a4 4 0 0 0-4 4v2.5l-1.25 2h10.5L12 9V6.5a4 4 0 0 0-4-4zM6.5 13a1.5 1.5 0 0 0 3 0"
    />
  </svg>
  You have 3 new notifications.
</minnow-alert>
```

### Right-to-left

The icon sits at the start of the line, on the right in right-to-left text.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar" style="max-inline-size: 36rem">
  <minnow-alert variant="success" polite>تم حفظ التغييرات.</minnow-alert>
</div>
```

### Theming with tokens

```html
<!-- example: theming-tokens -->
<style>
  .banner-alert {
    --minnow-alert-radius: 0;
    --minnow-alert-padding: 0.75rem 1.5rem;
    --minnow-alert-border-color: transparent;
  }
</style>
<minnow-alert class="banner-alert" variant="warning">
  <span slot="heading">Scheduled maintenance</span>
  The service will be read-only on Sunday from 02:00 to 04:00.
</minnow-alert>
```

Each variant reads the tone tokens `--minnow-color-<tone>-bg`, `-fg`, `-border`, and `-icon`
(see the [token reference](/theming/tokens/)); set those to change every alert's tone at once.
Keep text at 4.5:1 against the background, and the icon at 3:1.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property  | Attribute | Type                                           | Default  | Description                                                       |
| --------- | --------- | ---------------------------------------------- | -------- | ----------------------------------------------------------------- |
| `variant` | `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` | The tone: color, border, and icon. Visual only. Reflects.         |
| `polite`  | `polite`  | `boolean`                                      | `false`  | A status message (`role="status"`) that waits its turn. Reflects. |

Method: `announce()` makes screen readers read the current message again.

No events: an alert has no user actions.

| Slot      | Description                                     |
| --------- | ----------------------------------------------- |
| (default) | The message. Text only: no links or buttons.    |
| `heading` | An optional short title, read with the message. |
| `icon`    | Replaces the built-in icon.                     |

## Accessibility notes

- **Announced when it appears**, if it's added after the page has loaded, and whenever its text
  changes. The whole alert is read each time, heading included.
- **Never takes focus** and isn't a Tab stop. Keyboard users keep their place.
- **Alert interrupts; status waits.** Use `polite` for anything that isn't urgent. Too many
  interruptions make a page hard to use.
- **Say the kind of message in words** ("Error:", "Saved"). Color and the icon aren't read.
- **Keep it to text.** Links and buttons inside an alert are read as part of the message but are
  hard to reach; put controls next to the alert instead.
- **Don't remove it on a timer.** People who read slowly, or who were busy, would miss it.
- **Windows Contrast themes:** the border and icon use the system text color, since background
  tints disappear.

## Known limits

- **Alerts in the original page markup aren't announced**, by design: screen readers don't
  announce content present at load.
- **Moving an alert** to another place on the page announces it again.
- **No dismiss button and no timeout**; see "Remove an alert".
- **Screen reader support for live regions varies.** Most announce alerts reliably; repeated
  identical messages need `announce()`.

## Do and don't

- **Do** use `polite` for confirmations and progress.
- **Do** write messages that say what happened and what to do next.
- **Do** keep one alert per event, and replace it when the situation changes.
- **Don't** use an alert for information that is on the page from the start.
- **Don't** put links, buttons, or form fields inside an alert.
- **Don't** make alerts disappear automatically.
