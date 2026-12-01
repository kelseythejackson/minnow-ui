# Alert Dialog

`<minnow-alert-dialog>` interrupts to ask for a response: "Discard your notes?", "Couldn't
upload. Try again?". It implements the
[WAI-ARIA APG Alert Dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/) on
the native `<dialog>` element. It behaves like [Dialog](/components/dialog/), modal, with the
page behind inert, but screen readers announce it as an alert and read its message right away,
and a click outside never closes it.

Specification and design decisions: [`alert-dialog.spec.md`](./alert-dialog.spec.md).

## Usage

With a bundler:

```js
import 'minnow/alert-dialog'; // registers <minnow-alert-dialog>
```

```html
<minnow-alert-dialog no-close-button>
  <h2 slot="heading">Discard notes?</h2>
  <p>Your notes will be deleted. You can't undo this.</p>
  <minnow-button slot="footer" data-value="cancel">Cancel</minnow-button>
  <minnow-button slot="footer" data-value="discard">Discard</minnow-button>
</minnow-alert-dialog>
```

Put the title in the `heading` slot, the message in the default slot (screen readers read it as
the dialog's description), and the responses in the `footer` slot, **least destructive first**:
the first footer control gets focus when the dialog opens. Open it with `show()`, and close it
from your buttons with `requestClose(value)`.

### Alert Dialog, Dialog, or Alert?

- **Alert Dialog** suits a short, urgent question the user must answer before going on:
  confirming something that can't be undone, or acknowledging an error.
- **[Dialog](/components/dialog/)** suits a task: a form, settings, details. It can close on a
  click outside (`light-dismiss`).
- **[Alert](/components/alert/)** suits a message that needs no answer. It doesn't interrupt or
  take focus.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Confirm a destructive action

Cancel comes first, so it has focus when the dialog opens: a quick Enter cancels rather than
deletes.

```html
<!-- example: confirm -->
<minnow-button id="discard-open">Discard notes</minnow-button>
<p id="discard-result" role="status"></p>

<minnow-alert-dialog id="discard-dialog" no-close-button>
  <h2 slot="heading">Discard notes?</h2>
  <p>Your notes will be deleted. You can't undo this.</p>
  <minnow-button slot="footer" data-value="cancel">Cancel</minnow-button>
  <minnow-button slot="footer" data-value="discard">Discard</minnow-button>
</minnow-alert-dialog>

<script>
  const discardDialog = document.querySelector('#discard-dialog');
  document.querySelector('#discard-open').addEventListener('click', () => discardDialog.show());
  for (const button of discardDialog.querySelectorAll('[data-value]')) {
    button.addEventListener('click', () => discardDialog.requestClose(button.dataset.value));
  }
  discardDialog.addEventListener('minnow-close', (event) => {
    const value = event.detail.returnValue || 'cancel';
    document.querySelector('#discard-result').textContent = `You chose: ${value}`;
  });
</script>
```

Escape closes it too, with an empty `returnValue`; treat that as Cancel.

### Acknowledge an error

```html
<!-- example: error -->
<minnow-button id="upload-open">Upload report</minnow-button>

<minnow-alert-dialog id="upload-dialog" no-close-button>
  <h2 slot="heading">Couldn't upload</h2>
  <p>“Report.pdf” is larger than 20 MB. Choose a smaller file and try again.</p>
  <minnow-button slot="footer" id="upload-ok">OK</minnow-button>
</minnow-alert-dialog>

<script>
  const uploadDialog = document.querySelector('#upload-dialog');
  document.querySelector('#upload-open').addEventListener('click', () => uploadDialog.show());
  document.querySelector('#upload-ok').addEventListener('click', () => uploadDialog.requestClose());
</script>
```

### Confirm by typing

A `<form method="dialog">` closes it with the submit button's `value` as `returnValue`, and the
browser checks the field first. Use native buttons to submit it (a Minnow submit button sends no
value; see Dialog's known limits).

```html
<!-- example: form -->
<minnow-button id="project-open">Delete project</minnow-button>
<p id="project-result" role="status"></p>

<minnow-alert-dialog id="project-dialog" no-close-button>
  <h2 slot="heading">Delete “Atlas”?</h2>
  <form method="dialog" id="project-form">
    <p>This deletes the project and its 128 files. Type <strong>Atlas</strong> to confirm.</p>
    <minnow-input
      name="name"
      required
      pattern="Atlas"
      autocomplete="off"
      label="Project name"
    ></minnow-input>
  </form>
  <button slot="footer" form="project-form" value="cancel" formnovalidate>Cancel</button>
  <button slot="footer" form="project-form" value="delete">Delete project</button>
</minnow-alert-dialog>

<script>
  const projectDialog = document.querySelector('#project-dialog');
  document.querySelector('#project-open').addEventListener('click', () => {
    document.querySelector('#project-form').reset();
    projectDialog.show();
  });
  projectDialog.addEventListener('minnow-close', (event) => {
    document.querySelector('#project-result').textContent =
      event.detail.returnValue === 'delete' ? 'Project deleted.' : 'Kept the project.';
  });
</script>
```

Here Cancel gets focus first, not the field: the footer comes first. Put `autofocus` on the
field if typing is what most people will do next.

### From a menu

Choosing a [Menu Button](/components/menu-button/) item closes the menu and focuses the button
before the item's code runs, so when the alert dialog closes, focus returns to the menu button.

```html
<!-- example: menu -->
<minnow-menu-button>
  <span slot="button">File</span>
  <minnow-menu-item>Rename…</minnow-menu-item>
  <minnow-menu-item id="menu-delete">Delete…</minnow-menu-item>
</minnow-menu-button>

<minnow-alert-dialog id="menu-dialog" no-close-button>
  <h2 slot="heading">Delete “Report.pdf”?</h2>
  <p>It will be moved to the trash.</p>
  <minnow-button slot="footer" id="menu-cancel">Cancel</minnow-button>
  <minnow-button slot="footer" id="menu-confirm">Delete</minnow-button>
</minnow-alert-dialog>

<script>
  const menuDialog = document.querySelector('#menu-dialog');
  document.querySelector('#menu-delete').addEventListener('click', () => menuDialog.show());
  document
    .querySelector('#menu-cancel')
    .addEventListener('click', () => menuDialog.requestClose('cancel'));
  document
    .querySelector('#menu-confirm')
    .addEventListener('click', () => menuDialog.requestClose('delete'));
</script>
```

### No visible heading

Give it a `label` instead. The message still describes it.

```html
<!-- example: label -->
<minnow-button id="leave-open">Leave page</minnow-button>

<minnow-alert-dialog id="leave-dialog" label="Leave page?" no-close-button>
  <p>You have unsaved changes. Leave anyway?</p>
  <minnow-button slot="footer" id="leave-stay">Stay</minnow-button>
  <minnow-button slot="footer" id="leave-go">Leave</minnow-button>
</minnow-alert-dialog>

<script>
  const leaveDialog = document.querySelector('#leave-dialog');
  document.querySelector('#leave-open').addEventListener('click', () => leaveDialog.show());
  document
    .querySelector('#leave-stay')
    .addEventListener('click', () => leaveDialog.requestClose('stay'));
  document
    .querySelector('#leave-go')
    .addEventListener('click', () => leaveDialog.requestClose('leave'));
</script>
```

### Right-to-left

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <minnow-button id="rtl-open">حذف</minnow-button>
  <minnow-alert-dialog id="rtl-dialog" close-label="إغلاق">
    <h2 slot="heading">حذف الملف؟</h2>
    <p>لا يمكن التراجع عن هذا الإجراء.</p>
    <minnow-button slot="footer" id="rtl-cancel">إلغاء</minnow-button>
  </minnow-alert-dialog>
</div>

<script>
  const rtlDialog = document.querySelector('#rtl-dialog');
  document.querySelector('#rtl-open').addEventListener('click', () => rtlDialog.show());
  document.querySelector('#rtl-cancel').addEventListener('click', () => rtlDialog.requestClose());
</script>
```

### Theming

An alert dialog uses Dialog's tokens (`--minnow-dialog-*`), so a theme for dialogs applies to
both. Set them on one alert dialog to style only that one.

```html
<!-- example: theming -->
<style>
  .narrow-alert {
    --minnow-dialog-inline-size: 22rem;
    --minnow-dialog-radius: 4px;
  }
</style>
<minnow-button id="narrow-open">Sign out</minnow-button>
<minnow-alert-dialog id="narrow-dialog" class="narrow-alert" no-close-button>
  <h2 slot="heading">Sign out?</h2>
  <p>You'll need your password to sign in again.</p>
  <minnow-button slot="footer" id="narrow-cancel">Cancel</minnow-button>
  <minnow-button slot="footer" id="narrow-ok">Sign out</minnow-button>
</minnow-alert-dialog>
<script>
  const narrowDialog = document.querySelector('#narrow-dialog');
  document.querySelector('#narrow-open').addEventListener('click', () => narrowDialog.show());
  document
    .querySelector('#narrow-cancel')
    .addEventListener('click', () => narrowDialog.requestClose());
  document
    .querySelector('#narrow-ok')
    .addEventListener('click', () => narrowDialog.requestClose('sign-out'));
</script>
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. It has Dialog's API without `light-dismiss`:

| Property        | Attribute         | Type      | Default         | Description                                   |
| --------------- | ----------------- | --------- | --------------- | --------------------------------------------- |
| `open`          | `open`            | `boolean` | `false`         | Whether it is open, always modally. Reflects. |
| `label`         | `label`           | `string`  | none            | The name when there is no visible heading.    |
| `closeLabel`    | `close-label`     | `string`  | locale: `close` | The close button's name.                      |
| `noCloseButton` | `no-close-button` | `boolean` | `false`         | Removes the built-in close button. Reflects.  |
| `returnValue`   | none              | `string`  | `''`            | The value it last closed with.                |

Methods: `show()`, `hide()`, and `toggle(force?)` open and close it without events;
`requestClose(returnValue?)` closes it as the user would.

Events: `minnow-before-close` (cancelable, except for an Escape the browser won't let be
cancelled) and `minnow-close`, with `detail: { open: false, returnValue }`. Opening fires none.

| Slot      | Description                                         |
| --------- | --------------------------------------------------- |
| `heading` | The title, usually an `h2`. Names the alert dialog. |
| (default) | The message. Read as the description.               |
| `footer`  | The responses, least destructive first.             |

## Accessibility notes

- **Announced as an alert dialog**, with its title and then its message; some screen readers
  also play an alert sound.
- **Focus on open** goes to an element with `autofocus`, otherwise the first control in the
  footer, then in the message, then the close button. Put Cancel first.
- **Focus on close** returns to the element that opened it, including a menu button when it was
  opened from a menu item.
- **Escape closes it**, with an empty `returnValue`; a click outside never does, since a stray
  click isn't an answer.
- **The page behind is inert**, and Tab never reaches it. As with Dialog, Tab doesn't wrap inside
  the dialog: past the last control it visits the browser's own controls, then comes back.
- **Keep the message short.** It is read in full when the dialog opens.
- **Safari:** with default settings Safari leaves buttons out of the Tab order, so Tab skips the
  footer buttons there. Escape and Enter on the focused button still work.

## Known limits

- **No light dismiss**, by design.
- **No variants or icons**: the words on the buttons say what's destructive.
- Everything in Dialog's known limits applies: modal only, no built-in scroll lock, no invoker
  attributes, and a Minnow submit button sends no value to a `method="dialog"` form.

## Do and don't

- **Do** put the least destructive action first, and name actions by what they do ("Discard",
  not "Yes").
- **Do** keep the title a short question and the message one or two sentences.
- **Don't** use an alert dialog for information that needs no answer; use an Alert.
- **Don't** use it for a long form or a task; use a Dialog.
- **Don't** open one the user didn't cause.
