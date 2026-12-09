# Dialog

`<minnow-dialog>` is a modal window over the page. It implements the
[WAI-ARIA APG Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
by wrapping the native `<dialog>` element: while it is open the page behind can't be clicked,
focused, or read by screen readers, and Escape closes it. Put a heading in the `heading` slot,
content in the default slot, and actions in the `footer` slot.

Specification and design decisions: [`dialog.spec.md`](./dialog.spec.md).

```html
<!-- example: hero -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--center">
    <div class="mn-stack mn-gap--1">
      <strong>Website redesign</strong>
      <span class="mn-fg--subtle mn-text--sm">24 files · edited yesterday</span>
    </div>
  </div>
  <div
    class="mn-split mn-align--center mn-border mn-border--danger mn-rounded--md"
    style="padding: 0.75rem 1rem"
  >
    <div class="mn-stack mn-gap--1">
      <strong>Delete this project</strong>
      <span class="mn-fg--subtle mn-text--sm">Deletes every file and comment in it.</span>
    </div>
    <minnow-button id="hero-open" variant="danger">Delete project</minnow-button>
  </div>
</section>

<minnow-dialog id="hero-dialog">
  <h2 slot="heading">Delete “Website redesign”?</h2>
  <p>Its 24 files and all their comments will be deleted. You can’t undo this.</p>
  <minnow-button slot="footer" autofocus>Cancel</minnow-button>
  <minnow-button slot="footer" variant="danger">Delete project</minnow-button>
</minnow-dialog>

<script>
  {
    const dialog = document.querySelector('#hero-dialog');
    document.querySelector('#hero-open').addEventListener('click', () => dialog.show());
    for (const button of dialog.querySelectorAll('[slot="footer"]')) {
      button.addEventListener('click', () => dialog.requestClose());
    }
  }
</script>
```

## Usage

With a bundler:

```js
import 'minnow/dialog'; // registers <minnow-dialog>
```

```html
<minnow-button id="open-delete">Delete file</minnow-button>

<minnow-dialog id="delete-dialog">
  <h2 slot="heading">Delete file?</h2>
  <p>“Report.pdf” will be deleted. You can't undo this.</p>
  <minnow-button slot="footer" id="delete-cancel">Cancel</minnow-button>
  <minnow-button slot="footer" id="delete-confirm">Delete</minnow-button>
</minnow-dialog>
```

Open it from code with `show()` or by setting `open`. Close it from your own buttons with
`requestClose(value)`, which the dialog treats as the user closing it. When it closes, focus
goes back to the element that opened it.

### Dialog or something else?

- **Dialog** suits a short task that must be finished or canceled before going on: confirming
  a destructive action, or filling in a few fields.
- **[Disclosure](/components/disclosure/)** or **[Accordion](/components/accordion/)** suit
  extra content that can stay on the page.
- **[Tooltip](/components/tooltip/)** suits a short description of a control.
- A message that needs no answer, such as "Saved", should not interrupt; show it on the page.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Confirm an action

The close button, Escape, Cancel, and Delete all close it. `minnow-close` tells you which one
through `detail.returnValue`.

```html
<!-- example: default -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Shared documents</strong>
  <ul id="confirm-files" class="mn-reset-list mn-stack mn-gap--3">
    <li class="mn-split mn-align--center mn-nowrap">
      <div class="mn-stack mn-gap--1">
        <span>Report.pdf</span>
        <span class="mn-fg--subtle mn-text--sm">1.2 MB · Ada Moreno</span>
      </div>
      <minnow-button size="s" data-file="Report.pdf">Delete</minnow-button>
    </li>
    <li class="mn-split mn-align--center mn-nowrap">
      <div class="mn-stack mn-gap--1">
        <span>Tide tables.xlsx</span>
        <span class="mn-fg--subtle mn-text--sm">84 KB · Grace Hopper</span>
      </div>
      <minnow-button size="s" data-file="Tide tables.xlsx">Delete</minnow-button>
    </li>
    <li class="mn-split mn-align--center mn-nowrap">
      <div class="mn-stack mn-gap--1">
        <span>Berth map.png</span>
        <span class="mn-fg--subtle mn-text--sm">3.4 MB · Sam Rivera</span>
      </div>
      <minnow-button size="s" data-file="Berth map.png">Delete</minnow-button>
    </li>
  </ul>
  <p id="confirm-result" role="status" class="mn-fg--subtle mn-text--sm"></p>
</section>

<minnow-dialog id="confirm-dialog">
  <h2 slot="heading">Delete file?</h2>
  <p>“<span id="confirm-name">Report.pdf</span>” will be deleted. You can’t undo this.</p>
  <minnow-button slot="footer" data-value="cancel">Cancel</minnow-button>
  <minnow-button slot="footer" data-value="delete" variant="danger">Delete</minnow-button>
</minnow-dialog>

<script>
  const confirmDialog = document.querySelector('#confirm-dialog');
  let confirmRow;
  for (const button of document.querySelectorAll('#confirm-files [data-file]')) {
    button.addEventListener('click', () => {
      confirmRow = button.closest('li');
      document.querySelector('#confirm-name').textContent = button.dataset.file;
      confirmDialog.show();
    });
  }
  for (const button of confirmDialog.querySelectorAll('[data-value]')) {
    button.addEventListener('click', () => confirmDialog.requestClose(button.dataset.value));
  }
  confirmDialog.addEventListener('minnow-close', (event) => {
    const value = event.detail.returnValue || 'dismissed';
    document.querySelector('#confirm-result').textContent = `Closed: ${value}`;
    // The row is gone, so its button can't take focus back: give it to the list.
    if (value === 'delete') {
      confirmRow.remove();
      document.querySelector('#confirm-files [data-file]')?.focus();
    }
  });
</script>
```

### Start on the safest action

For a destructive confirmation, put `autofocus` on Cancel, so a quick Enter doesn't delete
anything. Without `autofocus`, the dialog focuses the first control in its content, then in its
footer, then the close button.

```html
<!-- example: autofocus -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--center">
    <div class="mn-stack mn-gap--1">
      <strong>Notice to berth holders</strong>
      <span class="mn-fg--subtle mn-text--sm">Draft · saved 10 min ago</span>
    </div>
    <minnow-button id="discard-open">Discard draft</minnow-button>
  </div>
  <p>The fuel dock closes for maintenance on 14 December. Pontoon C stays open throughout.</p>
</section>

<minnow-dialog id="discard-dialog">
  <h2 slot="heading">Discard draft?</h2>
  <p>Your changes since the last save will be lost.</p>
  <minnow-button slot="footer" autofocus id="discard-keep">Keep editing</minnow-button>
  <minnow-button slot="footer" id="discard-yes" variant="danger">Discard</minnow-button>
</minnow-dialog>

<script>
  const discardDialog = document.querySelector('#discard-dialog');
  document.querySelector('#discard-open').addEventListener('click', () => discardDialog.show());
  document
    .querySelector('#discard-keep')
    .addEventListener('click', () => discardDialog.requestClose('keep'));
  document
    .querySelector('#discard-yes')
    .addEventListener('click', () => discardDialog.requestClose('discard'));
</script>
```

### A form

A `<form method="dialog">` inside closes the dialog when submitted, as it does in a native
`<dialog>`, and the submit button's `value` becomes `returnValue`. The browser still checks
`required` and other constraints first. Footer buttons belong to the form through its `id`.

```html
<!-- example: form -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--center">
    <div class="mn-stack mn-gap--1">
      <strong id="rename-current">Atlas</strong>
      <span class="mn-fg--subtle mn-text--sm">Project · 128 files</span>
    </div>
    <minnow-button id="rename-open">Rename</minnow-button>
  </div>
  <p id="rename-result" role="status" class="mn-fg--subtle mn-text--sm"></p>
</section>

<minnow-dialog id="rename-dialog">
  <h2 slot="heading">Rename project</h2>
  <form method="dialog" id="rename-form">
    <minnow-input name="name" required autocomplete="off" label="New name"></minnow-input>
  </form>
  <button slot="footer" form="rename-form" value="save">Save</button>
  <button slot="footer" form="rename-form" value="cancel" formnovalidate>Cancel</button>
</minnow-dialog>

<script>
  const renameDialog = document.querySelector('#rename-dialog');
  const renameForm = document.querySelector('#rename-form');
  document.querySelector('#rename-open').addEventListener('click', () => {
    renameForm.reset();
    renameDialog.show();
  });
  renameDialog.addEventListener('minnow-close', (event) => {
    if (event.detail.returnValue !== 'save') return;
    const name = new FormData(renameForm).get('name');
    document.querySelector('#rename-current').textContent = name;
    document.querySelector('#rename-result').textContent = `Renamed to ${name}`;
  });
</script>
```

Save comes first: a form's first submit button is its default button, so Enter in the field
saves (it would cancel if Cancel came first). Use native `<button>` elements to submit a
`method="dialog"` form. A
`<minnow-button type="submit">` submits it too, but the browser doesn't pass its value on, so
`returnValue` is empty; call `requestClose(value)` from a Minnow button instead.

### Long content

The body scrolls while the heading and footer stay in view. When nothing in the body can take
focus, the body itself joins the Tab order so keyboard users can scroll it with the arrow keys.
For long text you want read from the start, put `autofocus` and `tabindex="-1"` on the heading. This example caps the height with `--minnow-dialog-max-block-size` so it scrolls on any
screen.

```html
<!-- example: long -->
<minnow-button id="terms-open">Read the terms</minnow-button>

<minnow-dialog id="terms-dialog" style="--minnow-dialog-max-block-size: 24rem">
  <h2 slot="heading" autofocus tabindex="-1">Terms of service</h2>
  <p>1. You may use the service for personal and business projects.</p>
  <p>2. You keep the rights to everything you upload.</p>
  <p>3. We store your files in the region you choose when you sign up.</p>
  <p>4. You can export or delete your data at any time from Settings.</p>
  <p>5. We give 30 days' notice before changing these terms.</p>
  <p>6. Paid plans renew monthly until you cancel them.</p>
  <p>7. Refunds are available within 14 days of a payment.</p>
  <p>8. We may suspend accounts that send spam or malware.</p>
  <p>9. The service is provided as it is, without warranties.</p>
  <p>10. These terms are governed by the law of the country where you live.</p>
  <minnow-button slot="footer" id="terms-ok">I agree</minnow-button>
</minnow-dialog>

<script>
  const termsDialog = document.querySelector('#terms-dialog');
  document.querySelector('#terms-open').addEventListener('click', () => termsDialog.show());
  document
    .querySelector('#terms-ok')
    .addEventListener('click', () => termsDialog.requestClose('agree'));
</script>
```

### Close on a backdrop click

Add `light-dismiss` to let a click outside the dialog close it. It's off by default, because a
stray click shouldn't throw away a half-filled form. Use it for dialogs that only show
information.

```html
<!-- example: light-dismiss -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--center">
    <div class="mn-stack mn-gap--1">
      <strong>Notice to berth holders</strong>
      <span class="mn-fg--subtle mn-text--sm">Draft · saved 2 min ago</span>
    </div>
    <minnow-button id="shortcuts-open">Keyboard shortcuts</minnow-button>
  </div>
  <p>The fuel dock closes for maintenance on 14 December.</p>
</section>

<minnow-dialog id="shortcuts-dialog" light-dismiss>
  <h2 slot="heading">Keyboard shortcuts</h2>
  <dl class="mn-stack mn-gap--2" style="margin: 0">
    <div class="mn-split">
      <dt>Save</dt>
      <dd style="margin: 0"><kbd>Ctrl+S</kbd></dd>
    </div>
    <div class="mn-split">
      <dt>Undo</dt>
      <dd style="margin: 0"><kbd>Ctrl+Z</kbd></dd>
    </div>
    <div class="mn-split">
      <dt>Bold</dt>
      <dd style="margin: 0"><kbd>Ctrl+B</kbd></dd>
    </div>
  </dl>
</minnow-dialog>

<script>
  document
    .querySelector('#shortcuts-open')
    .addEventListener('click', () => document.querySelector('#shortcuts-dialog').show());
</script>
```

### No visible heading or close button

Give a dialog without a visible heading a `label`. `no-close-button` removes the built-in close
button when your own Cancel button is enough; Escape still closes it.

```html
<!-- example: label -->
<minnow-button id="signout-open">Sign out</minnow-button>

<minnow-dialog id="signout-dialog" label="Sign out" no-close-button>
  <p>Sign out of all devices?</p>
  <minnow-button slot="footer" id="signout-cancel">Cancel</minnow-button>
  <minnow-button slot="footer" id="signout-yes">Sign out</minnow-button>
</minnow-dialog>

<script>
  const signoutDialog = document.querySelector('#signout-dialog');
  document.querySelector('#signout-open').addEventListener('click', () => signoutDialog.show());
  document
    .querySelector('#signout-cancel')
    .addEventListener('click', () => signoutDialog.requestClose('cancel'));
  document
    .querySelector('#signout-yes')
    .addEventListener('click', () => signoutDialog.requestClose('sign-out'));
</script>
```

### Translating the close button

The close button is named "Close" in English. To translate every Minnow component at once, register a translation (see [Translating Minnow](/localization/)); `close-label` changes one element.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <minnow-button id="rtl-open">حذف الملف</minnow-button>
  <minnow-dialog id="rtl-dialog" close-label="إغلاق">
    <h2 slot="heading">حذف الملف؟</h2>
    <p>لا يمكن التراجع عن هذا الإجراء.</p>
    <minnow-button slot="footer" id="rtl-cancel">إلغاء</minnow-button>
  </minnow-dialog>
</div>

<script>
  const rtlDialog = document.querySelector('#rtl-dialog');
  document.querySelector('#rtl-open').addEventListener('click', () => rtlDialog.show());
  document
    .querySelector('#rtl-cancel')
    .addEventListener('click', () => rtlDialog.requestClose('cancel'));
</script>
```

### Keep it open

`minnow-before-close` fires before every close the user asks for, and canceling it keeps the
dialog open, for example while a form has unsaved changes. Browsers let a page cancel Escape only
after the user has interacted with the dialog, so be ready for Escape to close it anyway; the
event's `cancelable` is then `false`.

```js
const dialog = document.querySelector('minnow-dialog');
dialog.addEventListener('minnow-before-close', (event) => {
  if (formHasUnsavedChanges() && !confirm('Discard your changes?')) event.preventDefault();
});
```

### Stop the page scrolling

The page behind is inert but can still scroll. To stop that, add this to your page's CSS; it
works because `open` reflects on the element.

```css
:root:has(minnow-dialog[open]) {
  overflow: hidden;
}
```

### Theming with tokens

```html
<!-- example: theming-tokens -->
<style>
  .wide-dialog {
    --minnow-dialog-inline-size: 40rem;
    --minnow-dialog-radius: 4px;
    --minnow-dialog-padding: 2rem;
  }
</style>
<minnow-button id="wide-open">Open</minnow-button>
<minnow-dialog id="wide-dialog" class="wide-dialog">
  <h2 slot="heading">Wider, squarer, roomier</h2>
  <p>This dialog sets three component tokens.</p>
</minnow-dialog>
<script>
  document
    .querySelector('#wide-open')
    .addEventListener('click', () => document.querySelector('#wide-dialog').show());
</script>
```

When you change `--minnow-dialog-bg` or `--minnow-dialog-fg`, check that text still has at least
4.5:1 against the background.

### Theming with parts

```html
<!-- example: theming-parts -->
<style>
  .ruled-dialog::part(footer) {
    border-block-start: 1px solid var(--minnow-color-border-subtle);
    padding-block-start: 1rem;
  }
</style>
<minnow-button id="ruled-open">Open</minnow-button>
<minnow-dialog id="ruled-dialog" class="ruled-dialog">
  <h2 slot="heading">A ruled footer</h2>
  <p>The footer has a line above it.</p>
  <minnow-button slot="footer" id="ruled-ok">OK</minnow-button>
</minnow-dialog>
<script>
  const ruledDialog = document.querySelector('#ruled-dialog');
  document.querySelector('#ruled-open').addEventListener('click', () => ruledDialog.show());
  document.querySelector('#ruled-ok').addEventListener('click', () => ruledDialog.requestClose());
</script>
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property        | Attribute         | Type      | Default         | Description                                                           |
| --------------- | ----------------- | --------- | --------------- | --------------------------------------------------------------------- |
| `open`          | `open`            | `boolean` | `false`         | Whether it is open, always modally. Reflects.                         |
| `label`         | `label`           | `string`  | none            | The name when there is no visible heading.                            |
| `closeLabel`    | `close-label`     | `string`  | locale: `close` | The close button's name.                                              |
| `noCloseButton` | `no-close-button` | `boolean` | `false`         | Removes the built-in close button. Reflects.                          |
| `lightDismiss`  | `light-dismiss`   | `boolean` | `false`         | A click on the backdrop closes it. Reflects.                          |
| `returnValue`   | none              | `string`  | `''`            | The value it last closed with: a submit button's or `requestClose`'s. |

| Method                       | Description                                                                 |
| ---------------------------- | --------------------------------------------------------------------------- |
| `show()` / `hide()`          | Open or close it. No events.                                                |
| `toggle(force?)`             | Switch, or set to `force`. Returns the new state. No events.                |
| `requestClose(returnValue?)` | Close as if the user asked: fires the close events, which can keep it open. |

| Event                 | When                                                        | `detail`                       |
| --------------------- | ----------------------------------------------------------- | ------------------------------ |
| `minnow-before-close` | Before a close the user asked for. Cancelable (see Escape). | `{ open: false, returnValue }` |
| `minnow-close`        | After it closed and focus went back.                        | `{ open: false, returnValue }` |

Opening fires no events, because only code opens it.

| Slot      | Description                                           |
| --------- | ----------------------------------------------------- |
| `heading` | The visible title, usually an `h2`. Names the dialog. |
| (default) | The content. Scrolls when tall.                       |
| `footer`  | Actions. Give each one its own `slot="footer"`.       |

Parts: `dialog`, `header`, `heading`, `close-button`, `body`, `footer`.

## Accessibility notes

- **Name every dialog**, with a heading in the `heading` slot or with `label`. The console warns
  once when a dialog has neither.
- **The page behind is inert** while the dialog is open: it can't be clicked, focused, or read by
  screen readers.
- **Focus on open** goes to the element with `autofocus`, otherwise the first control in the
  content, then in the footer, then the close button. Use `autofocus` on Cancel for destructive
  actions, and on a heading with `tabindex="-1"` for long text.
- **Focus on close** returns to the element that opened the dialog. If that element was removed,
  focus goes to the page; move it somewhere sensible in `minnow-close`.
- **Tab doesn't wrap.** From the last control in the dialog, Tab moves to the browser's own
  controls (the address bar), then back into the dialog; it never reaches the page behind. This
  is how the native `<dialog>` behaves in every browser, and Minnow keeps it so keyboard users
  can always reach the browser.
- **Escape always closes.** You can delay it with `minnow-before-close` only after the user has
  interacted with the dialog.
- **A scrolling body** with nothing focusable in it becomes a Tab stop, with a focus ring, so
  keyboard users can scroll it.
- **Nested popups:** an open [Select](/components/select/) or [Tooltip](/components/tooltip/)
  inside takes the first Escape; the next one closes the dialog.
- **Windows Contrast themes:** the dialog gets a visible border, since the browser removes its
  shadow and backdrop color.
- **Safari:** with default settings Safari leaves buttons out of the Tab order, so Tab skips the
  close button and footer buttons there; Escape still closes the dialog.

## Known limits

- **Modal only.** There is no non-modal mode; use a [Disclosure](/components/disclosure/) for
  content that should stay beside the page.
- **No built-in scroll lock**; use the CSS recipe above.
- **No invoker attributes.** `commandfor` and `popovertarget` don't open it yet; call `show()`.
- **A Minnow submit button sends no value** to a `method="dialog"` form, so `returnValue` is
  empty; use native buttons or `requestClose(value)`.
- **Removing an open dialog** from the page closes it without events; it opens again if you put
  it back while `open` is still set.

## Do and don't

- **Do** give every dialog a heading or a `label`.
- **Do** keep dialogs short, with one clear task and clearly named actions ("Delete", not "OK").
- **Do** put `autofocus` on the least destructive action when the main action can't be undone.
- **Don't** open a dialog the user didn't ask for, such as on page load.
- **Don't** use `light-dismiss` on dialogs with forms.
- **Don't** wrap several footer actions in one element; give each its own `slot="footer"` so they
  are spaced.
