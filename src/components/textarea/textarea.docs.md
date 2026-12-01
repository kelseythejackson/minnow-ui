# Textarea

`<minnow-textarea>` is a multi-line text field for forms: a message, a description, a comment. A
native `<textarea>` does the typing, so Enter starts a new line, Tab moves on, and spellcheck and
the platform's editing keys work as usual. Textarea adds what you'd otherwise wire up by hand: the
same label, hint, and error message as [Input](/components/input/), connected for screen readers;
a field that grows with its text; and a character count when there's a limit, announced to screen
reader users as they near it.

Specification and design decisions: [`textarea.spec.md`](./textarea.spec.md).

## Usage

With a bundler:

```js
import 'minnow/textarea'; // registers <minnow-textarea>
```

```html
<minnow-textarea
  name="message"
  label="Message"
  hint="Tell us what happened."
  maxlength="500"
></minnow-textarea>
```

Give the field a visible label with the `label` attribute, or with the `label` slot when it needs
markup (the slot wins when both are set). `hide-label` hides it but keeps it as the field's name.

The starting text goes in the `value` attribute. Text between the tags is ignored, unlike a native
`<textarea>`, because a custom element's content doesn't become its value.

### Textarea or a native `<textarea>`?

- **Textarea** when you want the label, hint, error, and count handled, a field that grows with
  its text, and the same look as Minnow's other fields.
- **A native `<textarea>`** when the server needs `wrap="hard"` line breaks (Textarea doesn't
  support them), or when you'd rather write the label and description yourself.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A field with a hint

```html
<!-- example: default -->
<div class="mn-stack mn-width--md">
  <minnow-textarea
    name="message"
    label="Message"
    hint="Tell us what happened, and what you expected instead."
  ></minnow-textarea>
</div>
```

### A character limit

`maxlength` shows a count under the field ("120 / 500") and stops typing at the limit. Screen
readers read "120 of 500 characters" with the field, and once 10% or less of the limit is left
they hear what remains ("20 characters left") a second after typing pauses. The count turns the
limit color when it's reached; the numbers say so too. Add `hide-count` to leave the count out.

```html
<!-- example: count -->
<div class="mn-stack mn-width--md">
  <minnow-textarea
    name="bio"
    label="Short bio"
    hint="Shown on your public profile."
    maxlength="160"
    value="I design accessible forms and write about the web."
  ></minnow-textarea>
</div>
```

The count is in UTF-16 code units, the same unit `maxlength` uses, so it reaches the limit
exactly when typing stops. Some emoji and other characters count as two.

With a small limit, the announcement waits until 10% or less is left: for `maxlength="5"`, that's
only "No characters left". The count itself updates on every change.

### Growing with the text

By default the field is `rows` lines tall (3) and grows as people type. `max-rows` stops it
growing; after that it scrolls.

```html
<!-- example: growing -->
<div class="mn-stack mn-width--md">
  <minnow-textarea
    name="notes"
    label="Notes"
    rows="2"
    max-rows="6"
    hint="Grows up to six lines."
  ></minnow-textarea>
</div>
```

`resize="vertical"` keeps the field `rows` lines tall and adds a handle to drag it taller;
`resize="none"` keeps it fixed. Both scroll when the text is longer.

```html
<!-- example: resize -->
<div class="mn-stack mn-width--md">
  <minnow-textarea name="r-vertical" label="Drag to resize" resize="vertical" rows="3">
  </minnow-textarea>
  <minnow-textarea name="r-none" label="Fixed height" resize="none" rows="3"> </minnow-textarea>
</div>
```

### Errors after submitting

The browser's checks (`required`, `minlength`) show their messages once the user leaves a field
they changed, or when they try to submit. Enter adds a line in a textarea; it never submits the
form. Press Submit with the field empty.

```html
<!-- example: validation -->
<form class="mn-stack mn-width--md" id="feedback-form">
  <minnow-textarea
    name="feedback"
    required
    minlength="20"
    label="Feedback"
    hint="At least 20 characters."
  ></minnow-textarea>
  <minnow-button type="submit">Send</minnow-button>
  <p id="feedback-status" role="status"></p>
</form>

<script>
  document.querySelector('#feedback-form').addEventListener('submit', (event) => {
    event.preventDefault();
    document.querySelector('#feedback-status').textContent = 'Sent.';
  });
</script>
```

### Your own error message

Set `error` for messages the browser can't know, such as a server's answer. It shows at once, is
read with the field, and keeps the form from submitting until you clear it.

```html
<!-- example: error -->
<div class="mn-stack mn-width--md">
  <minnow-textarea
    name="reply"
    label="Reply"
    value="Thanks!"
    error="Replies need a little more detail. Say what worked for you."
  ></minnow-textarea>
</div>
```

### Sending with Control or Command + Enter

Textarea has no built-in shortcut to submit, since Enter adds a line. If your app wants one, add
it yourself and say so in the hint:

```html
<!-- example: shortcut -->
<form class="mn-stack mn-width--md" id="chat-form">
  <minnow-textarea
    id="chat-message"
    name="chat"
    label="Message"
    rows="2"
    hint="Press Control + Enter (Command + Enter on a Mac) to send."
  ></minnow-textarea>
  <minnow-button type="submit">Send</minnow-button>
  <p id="chat-status" role="status"></p>
</form>

<script>
  const chatForm = document.querySelector('#chat-form');
  document.querySelector('#chat-message').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });
  chatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    document.querySelector('#chat-status').textContent = 'Sent.';
  });
</script>
```

### Variants

`variant` changes only the field's look, as on Input: `outlined` (the default), `filled`, or
`underlined`. Every state, the focus ring, and the count look the same in each.

```html
<!-- example: variants -->
<div class="mn-stack mn-width--md">
  <minnow-textarea name="v-outlined" label="Outlined" rows="2"></minnow-textarea>
  <minnow-textarea name="v-filled" variant="filled" label="Filled" rows="2"></minnow-textarea>
  <minnow-textarea
    name="v-underlined"
    variant="underlined"
    label="Underlined"
    rows="2"
  ></minnow-textarea>
</div>
```

Use one variant per form, and the same one as the form's Inputs.

### Read-only and disabled

Read-only text can be focused, selected, and copied, and it's submitted. Disabled fields can't be
focused and aren't submitted. Neither has a resize handle.

```html
<!-- example: states -->
<div class="mn-stack mn-width--md">
  <minnow-textarea
    name="terms"
    label="Terms you agreed to"
    readonly
    rows="2"
    value="You can cancel at any time. Refunds are prorated to the day."
  ></minnow-textarea>
  <minnow-textarea
    name="locked"
    label="Internal notes"
    disabled
    rows="2"
    value="Only admins can edit these."
  ></minnow-textarea>
</div>
```

### Right-to-left

The text flows from the right, the count sits at the left, and the count's numbers keep their
order ("12 / 200").

```html
<!-- example: rtl -->
<div class="mn-stack mn-width--md" dir="rtl" lang="ar">
  <minnow-textarea
    name="comment"
    label="تعليق"
    hint="اكتب رأيك هنا."
    maxlength="200"
    value="خدمة ممتازة"
  ></minnow-textarea>
</div>
```

The count's words ("12 of 200 characters", "20 characters left") come from the locale registry
(the `characterCount` and `charactersLeft` terms); see [Translating Minnow](/localization/). Set
`countFormatter` to change them for one field:

```js
document.querySelector('minnow-textarea').countFormatter = (count, max, left) => ({
  visible: `${left} left`,
  described: `${count} of ${max} characters used`,
  announced: `${left} characters left`,
});
```

### Theming with tokens

```html
<!-- example: theming -->
<style>
  .soft-textarea {
    --minnow-textarea-radius: var(--minnow-radius-lg);
    --minnow-textarea-padding-inline: var(--minnow-space-4);
    --minnow-textarea-count-fg-limit: var(--minnow-color-blue-600);
  }
</style>
<div class="mn-stack mn-width--md">
  <minnow-textarea
    class="soft-textarea"
    name="story"
    label="Your story"
    maxlength="40"
    value="Keep it short and sweet, like this one."
  ></minnow-textarea>
</div>
```

`--minnow-textarea-max-block-size` caps a growing field's height in length units (`20rem`) when
`max-rows` isn't set. The count's text reads the `body-sm` type role through
`--minnow-textarea-count-font-size` and its line-height, weight, and letter-spacing tokens.

Keep the field's edge at 3:1 against the page, and the count and its limit color at 4.5:1. The
typed text never goes below 16px, so Safari on iPhone doesn't zoom in on focus.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property         | Attribute      | Type                                     | Default        | Description                                                                          |
| ---------------- | -------------- | ---------------------------------------- | -------------- | ------------------------------------------------------------------------------------ |
| `value`          | none           | `string`                                 | `defaultValue` | The live value. Setting it fires no events.                                          |
| `defaultValue`   | `value`        | `string`                                 | `''`           | The starting value, restored on form reset. Text content is ignored.                 |
| `name`           | `name`         | `string`                                 | `''`           | Form field name.                                                                     |
| `label`          | `label`        | `string`                                 | none           | Visible label as text; the `label` slot wins. `hide-label` hides it, keeps the name. |
| `hint`           | `hint`         | `string`                                 | none           | Hint as text; the `hint` slot wins. Describes the field.                             |
| `error`          | `error`        | `string`                                 | `''`           | Your error message; blocks submission while set.                                     |
| `rows`           | `rows`         | `number`                                 | `3`            | Lines tall; the minimum while growing.                                               |
| `maxRows`        | `max-rows`     | `number \| undefined`                    | none           | `resize="auto"`: lines before it scrolls.                                            |
| `resize`         | `resize`       | `'auto' \| 'vertical' \| 'none'`         | `'auto'`       | Grows with its text, has a vertical handle, or is fixed.                             |
| `maxLength`      | `maxlength`    | `number`                                 | `-1`           | Maximum characters (code units); shows the count.                                    |
| `minLength`      | `minlength`    | `number`                                 | `-1`           | Minimum characters typed.                                                            |
| `hideCount`      | `hide-count`   | `boolean`                                | `false`        | Hides the count.                                                                     |
| `countFormatter` | none           | `(count, max, left) => {…}`              | locale terms   | The count's `visible`, `described`, and `announced` text.                            |
| `variant`        | `variant`      | `'outlined' \| 'filled' \| 'underlined'` | `'outlined'`   | The field's look.                                                                    |
| `required`       | `required`     | `boolean`                                | `false`        | Must have a value to submit.                                                         |
| `readOnly`       | `readonly`     | `boolean`                                | `false`        | Focusable and submitted, not editable.                                               |
| `disabled`       | `disabled`     | `boolean`                                | `false`        | Not focusable, not submitted.                                                        |
| `placeholder`    | `placeholder`  | `string`                                 | `''`           | An example; never the label.                                                         |
| `autocomplete`   | `autocomplete` | `string`                                 | `''`           | Autofill hint.                                                                       |

`inputmode`, `enterkeyhint`, `spellcheck`, `autocapitalize`, and `autocorrect` on the element are
passed to the field. Methods: `select()`, `setSelectionRange()`, `setRangeText()`,
`checkValidity()`, `reportValidity()`, `setCustomValidity()`; properties `validity`,
`validationMessage`, `selectionStart`, `selectionEnd`, `selectionDirection`, `form`, `labels`.
Events: `input` and `change`, shaped like a native textarea's. Slots: `label`, `hint` (each with
an attribute for plain text), `start`, `end`. Parts: `base`, `label`, `field`, `input`, `start`,
`end`, `hint`, `count`, `error`, `error-icon`, `status`.

## Accessibility notes

- **A native `<textarea>`** inside the element is what screen readers meet: a multi-line text
  field with its name, hint, count, and error.
- **Name it** with `label` or the `label` slot; `hide-label` hides the label but keeps the name. A
  `<label for>` outside the element focuses the field but doesn't name it yet.
- **The description** is read after the name: the hint, then the count ("120 of 500
  characters"), then the error. The visible "120 / 500" is hidden from screen readers, so nobody
  hears "120 slash 500".
- **The count is announced only near the limit**, a second after typing pauses, and only while
  the field has focus, so it doesn't interrupt every keystroke.
- **Enter adds a line**; Tab and Shift + Tab leave the field (no tab characters), as natively.
  Minnow adds no keys.
- **Errors appear only after the user acts**: they leave a field they changed, or try to submit.
  The error has an icon as well as color.
- **Placeholders aren't labels**: they disappear as you type.
- **Windows Contrast themes**: the field, its edge, the focus ring, the count, and the error icon
  use system colors.

## Known limits

- **No `wrap="hard"`**: the browser adds hard line breaks only when it submits a native textarea
  itself. Use a native `<textarea>` if your server needs them.
- **Text content isn't the value**: use the `value` attribute.
- **No submit shortcut**: add Control / Command + Enter yourself (see the example).
- **The count is in code units**, as `maxlength` is: some emoji count as two.
- **Autofill and password managers** may not find a field inside a shadow root in every browser,
  as with Input.

## Do and don't

- **Do** give every field a visible label, and say what to write in the hint.
- **Do** set `maxlength` when there is a real limit, so people see the count before they hit it.
- **Do** let the field grow (`resize="auto"`), with `max-rows` on long forms.
- **Don't** use a placeholder as the label.
- **Don't** set a limit just to show a count; a limit that isn't needed only gets in the way.
- **Don't** make Enter submit; people expect it to start a new line.
- **Don't** mix field variants in one form.
