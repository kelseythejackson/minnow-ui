# Command Palette

`<minnow-command-palette>` is a searchable list of commands in a modal dialog. People open it,
type a few letters, and press Enter to run a command, without leaving the keyboard. It puts the
[WAI-ARIA APG Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) (a field
with a list that is always shown) inside the
[Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). It is built on
the same native `<dialog>` as [Dialog](/components/dialog/): while it is open the page behind
can't be clicked, focused, or read by screen readers, and Escape closes it.

Commands are `<minnow-command-palette-item>` elements, optionally in
`<minnow-command-palette-group>` elements with a heading. Each item can have an icon, a
description, and a shortcut hint, written as markup.

Specification and design decisions: [`command-palette.spec.md`](./command-palette.spec.md).

```html
<!-- example: hero -->
<minnow-button id="hero-open">Commands</minnow-button>

<minnow-command-palette id="hero-palette" label="Commands">
  <minnow-command-palette-group label="File">
    <minnow-command-palette-item>
      <minnow-icon slot="start" name="upload"></minnow-icon>
      Open file
      <span slot="description">Choose a file from your computer</span>
    </minnow-command-palette-item>
    <minnow-command-palette-item>
      <minnow-icon slot="start" name="download"></minnow-icon>
      Export
      <span slot="description">Save a copy as a PDF</span>
    </minnow-command-palette-item>
  </minnow-command-palette-group>
  <minnow-command-palette-group label="Edit">
    <minnow-command-palette-item>
      <minnow-icon slot="start" name="copy"></minnow-icon>
      Copy link
    </minnow-command-palette-item>
  </minnow-command-palette-group>
</minnow-command-palette>

<script>
  document
    .querySelector('#hero-open')
    .addEventListener('click', () => document.querySelector('#hero-palette').show());
</script>
```

## Usage

With a bundler:

```js
import 'minnow/command-palette'; // registers the palette, its items, and its groups
```

```html
<minnow-button id="open-commands">Commands</minnow-button>

<minnow-command-palette id="commands">
  <minnow-command-palette-item value="new">New document</minnow-command-palette-item>
  <minnow-command-palette-item value="open">Open…</minnow-command-palette-item>
</minnow-command-palette>
```

Open it from code with `show()`. When someone chooses an item, the palette closes, focus goes
back to the element that opened it, and then the item fires `minnow-select`, which bubbles to the
palette with the item's `value`. Run the command there.

The palette has no built-in shortcut to open it. If you add one (Ctrl + K is common), keep a
visible button as well, so people who don't know the shortcut can still find it (see
[Open with Ctrl + K](#open-with-ctrl--k)).

### Command Palette or something else?

- **Command Palette** suits an application with many actions, for people who know roughly what
  they want: "new document", "switch theme". It is a shortcut to commands that are also somewhere
  else on the page.
- **[Combobox](/components/combobox/)** suits choosing a value for a form field from suggestions,
  in the page.
- **[Menu Button](/components/menu-button/)** and **[Menubar](/components/menubar/)** suit a short,
  fixed set of actions that people browse rather than search.
- A site search that shows result pages is a search form and a results page, not a palette.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Default

The field takes focus when it opens. Typing narrows the list to items whose name, or a word in
it, starts with what was typed, and the first match is highlighted. The arrow keys move the
highlight, Enter runs it, and Escape or a click outside closes the palette.

```html
<!-- example: default -->
<minnow-button id="default-open">Commands</minnow-button>
<p id="default-result" role="status"></p>

<minnow-command-palette id="default-palette">
  <minnow-command-palette-item value="new">New document</minnow-command-palette-item>
  <minnow-command-palette-item value="open">Open…</minnow-command-palette-item>
  <minnow-command-palette-item value="print">Print</minnow-command-palette-item>
  <minnow-command-palette-item value="theme">Switch theme</minnow-command-palette-item>
  <minnow-command-palette-item value="help">Keyboard shortcuts</minnow-command-palette-item>
</minnow-command-palette>

<script>
  {
    const palette = document.querySelector('#default-palette');
    document.querySelector('#default-open').addEventListener('click', () => palette.show());
    palette.addEventListener('minnow-select', (event) => {
      document.querySelector('#default-result').textContent = `Ran: ${event.detail.value}`;
    });
  }
</script>
```

Without a `value`, an item's value is its name. Set `value` when the name may change or be
translated.

### Groups, icons, descriptions, and shortcuts

Groups add a heading, and a group whose items all fail the filter disappears with its heading.
An item's `start` slot takes an icon, `description` a line of secondary text, and `end` a
shortcut hint. Every visible part is in the item's accessible name, separated by commas ("Open
file, Choose a file from your computer, Ctrl O"), so what people see is what a screen reader or
voice control user can say. Mark icons `aria-hidden` (Icon is decorative without a `label`).

`keywords` adds words the filter matches but that are never shown or announced: here "load"
finds Open file. `keyshortcuts` tells assistive technology the command's own shortcut, in
`aria-keyshortcuts` syntax; the palette doesn't bind it. Disabled items are shown, skipped by the
arrow keys, and never chosen; `disabled` on a group disables all its items.

```html
<!-- example: rich -->
<minnow-button id="rich-open">Commands</minnow-button>
<p id="rich-result" role="status"></p>

<minnow-command-palette id="rich-palette" label="Commands">
  <minnow-command-palette-group label="File">
    <minnow-command-palette-item value="open" keywords="load browse" keyshortcuts="Control+O">
      <minnow-icon slot="start" name="upload"></minnow-icon>
      Open file
      <span slot="description">Choose a file from your computer</span>
      <kbd slot="end" dir="ltr">Ctrl O</kbd>
    </minnow-command-palette-item>
    <minnow-command-palette-item value="export" keyshortcuts="Control+Shift+E">
      <minnow-icon slot="start" name="download"></minnow-icon>
      Export
      <span slot="description">Save a copy as a PDF</span>
      <kbd slot="end" dir="ltr">Ctrl Shift E</kbd>
    </minnow-command-palette-item>
    <minnow-command-palette-item value="share" disabled>
      <minnow-icon slot="start" name="new-tab"></minnow-icon>
      Share
      <span slot="description">Sign in to share</span>
    </minnow-command-palette-item>
  </minnow-command-palette-group>
  <minnow-command-palette-group label="Edit">
    <minnow-command-palette-item value="copy" keywords="duplicate" keyshortcuts="Control+C">
      <minnow-icon slot="start" name="copy"></minnow-icon>
      Copy
      <kbd slot="end" dir="ltr">Ctrl C</kbd>
    </minnow-command-palette-item>
  </minnow-command-palette-group>
</minnow-command-palette>

<script>
  {
    const palette = document.querySelector('#rich-palette');
    document.querySelector('#rich-open').addEventListener('click', () => palette.show());
    palette.addEventListener('minnow-select', (event) => {
      document.querySelector('#rich-result').textContent = `Ran: ${event.detail.value}`;
    });
  }
</script>
```

Write each shortcut hint with `dir="ltr"`, so its keys keep their order in right-to-left pages.
Use the platform's names: "⌘ O" on macOS, "Ctrl O" elsewhere.

### Visible label, a search icon, and a footer

The label is hidden by default, since the dialog's purpose is clear; it still names the dialog,
the field, and the list. `show-label` shows it. The `start` slot puts an adornment in the field,
and the `footer` slot shows hints or links under the list.

```html
<!-- example: label-footer -->
<minnow-button id="footer-open">Jump to</minnow-button>

<minnow-command-palette id="footer-palette" label="Jump to a project" show-label>
  <svg slot="start" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
    <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.5" />
    <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.5" />
  </svg>
  <minnow-command-palette-item>Website redesign</minnow-command-palette-item>
  <minnow-command-palette-item>Annual report</minnow-command-palette-item>
  <minnow-command-palette-item>Mobile app</minnow-command-palette-item>
  <p slot="footer">
    <kbd>↑</kbd> <kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close
  </p>
</minnow-command-palette>

<script>
  document
    .querySelector('#footer-open')
    .addEventListener('click', () => document.querySelector('#footer-palette').show());
</script>
```

Footer content that can take focus (a link) is reached with Tab from the field.

### Open with Ctrl + K

The page owns its shortcuts: listen for the keys you choose, and leave out the ones screen
readers and browsers use. Keep the visible button.

```html
<!-- example: hotkey -->
<minnow-button id="hotkey-open">Search commands <kbd dir="ltr">Ctrl K</kbd></minnow-button>

<minnow-command-palette id="hotkey-palette">
  <minnow-command-palette-item>Go to dashboard</minnow-command-palette-item>
  <minnow-command-palette-item>Go to settings</minnow-command-palette-item>
  <minnow-command-palette-item>Sign out</minnow-command-palette-item>
</minnow-command-palette>

<script>
  {
    const palette = document.querySelector('#hotkey-palette');
    document.querySelector('#hotkey-open').addEventListener('click', () => palette.show());
    document.addEventListener('keydown', (event) => {
      const mod = navigator.platform.startsWith('Mac') ? event.metaKey : event.ctrlKey;
      if (mod && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
        if (event.defaultPrevented) return; // something on the page used it
        event.preventDefault(); // Ctrl + K focuses the browser's search box otherwise
        palette.toggle();
      }
    });
  }
</script>
```

`toggle()` closes it again on a second press. `show()`, `hide()`, and `toggle()` fire no events.

### Navigate to a page

An item can't be a link (a list option isn't one). Navigate in `minnow-select` instead.

```html
<!-- example: navigate -->
<minnow-button id="nav-open">Go to…</minnow-button>

<minnow-command-palette id="nav-palette" label="Go to page">
  <minnow-command-palette-item value="#pricing">Pricing</minnow-command-palette-item>
  <minnow-command-palette-item value="#docs">Documentation</minnow-command-palette-item>
  <minnow-command-palette-item value="#contact">Contact</minnow-command-palette-item>
</minnow-command-palette>

<script>
  {
    const palette = document.querySelector('#nav-palette');
    document.querySelector('#nav-open').addEventListener('click', () => palette.show());
    palette.addEventListener('minnow-select', (event) => {
      location.hash = event.detail.value;
    });
  }
</script>
```

### Results from a server

Set `filter` to `null` to show the items as you give them, and replace them in `minnow-search`,
which fires after each change to the text (not while an input method is composing). Set
`loading` while a request is on its way: the list is marked busy, a line moves under the field,
and screen readers hear "Loading". When `loading` turns off, they hear how many results there
are. Here a short delay stands in for the request.

```html
<!-- example: server -->
<minnow-button id="server-open">Find a person</minnow-button>
<p id="server-result" role="status"></p>

<minnow-command-palette id="server-palette" label="Find a person" placeholder="Type a name…">
  <p slot="empty">No one by that name.</p>
</minnow-command-palette>

<script>
  {
    const palette = document.querySelector('#server-palette');
    const people = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Katherine Johnson'];
    const empty = palette.querySelector('[slot="empty"]');
    const show = (names) =>
      palette.replaceChildren(
        empty,
        ...names.map((name) =>
          Object.assign(document.createElement('minnow-command-palette-item'), {
            textContent: name,
          }),
        ),
      );
    palette.filter = null;
    show(people);
    let request = 0;
    palette.addEventListener('minnow-search', (event) => {
      const text = event.detail.query.trim().toLowerCase();
      const id = ++request;
      palette.loading = true;
      setTimeout(() => {
        if (id !== request) return; // a newer request is on its way
        show(people.filter((name) => name.toLowerCase().includes(text)));
        palette.loading = false;
      }, 400);
    });
    document.querySelector('#server-open').addEventListener('click', () => {
      request++; // drop a request still on its way
      palette.loading = false;
      show(people); // each opening starts with an empty field
      palette.show();
    });
    palette.addEventListener('minnow-select', (event) => {
      document.querySelector('#server-result').textContent = `Chose ${event.detail.value}`;
    });
  }
</script>
```

The `empty` slot replaces "No results" when nothing matches and the palette isn't loading.

### Your own filter

`filter` takes a function `(item, query) => boolean`. It can show or hide items but not reorder
them, so the list doesn't jump as people type. This one matches anywhere in the name.

```html
<!-- example: custom-filter -->
<minnow-button id="filter-open">Colors</minnow-button>

<minnow-command-palette id="filter-palette" label="Colors">
  <minnow-command-palette-item>Light blue</minnow-command-palette-item>
  <minnow-command-palette-item>Dark blue</minnow-command-palette-item>
  <minnow-command-palette-item>Sea green</minnow-command-palette-item>
  <minnow-command-palette-item>Forest green</minnow-command-palette-item>
</minnow-command-palette>

<script>
  {
    const palette = document.querySelector('#filter-palette');
    palette.filter = (item, query) =>
      item.textContent.toLowerCase().includes(query.trim().toLowerCase());
    document.querySelector('#filter-open').addEventListener('click', () => palette.show());
  }
</script>
```

### A command that asks a question (steps)

To show a second list after a choice, cancel `minnow-before-close`: the palette stays open, and
`minnow-select` still fires. Replace the items, clear `query`, and change `label` and
`placeholder` to say what is being chosen. Backspace in an empty field going back a step is
yours to add, as here.

```html
<!-- example: steps -->
<minnow-button id="steps-open">Commands</minnow-button>
<p id="steps-result" role="status"></p>

<minnow-command-palette id="steps-palette" label="Commands"></minnow-command-palette>

<script>
  {
    const palette = document.querySelector('#steps-palette');
    const item = (text, value = text) =>
      Object.assign(document.createElement('minnow-command-palette-item'), {
        textContent: text,
        value,
      });
    const commands = () => [item('Switch theme…', 'theme'), item('Print', 'print')];
    const themes = () => [item('Light'), item('Dark'), item('Use the system setting', 'system')];
    let step = 'commands';
    const go = (next) => {
      step = next;
      palette.replaceChildren(...(next === 'commands' ? commands() : themes()));
      palette.label = next === 'commands' ? 'Commands' : 'Theme';
      palette.placeholder = next === 'commands' ? undefined : 'Choose a theme…';
      palette.query = '';
    };
    go('commands');
    palette.addEventListener('minnow-before-close', (event) => {
      if (step === 'commands' && event.detail.returnValue === 'theme') event.preventDefault();
    });
    palette.addEventListener('minnow-select', (event) => {
      if (step === 'commands' && event.detail.value === 'theme') return go('themes');
      document.querySelector('#steps-result').textContent = `Chose ${event.detail.value}`;
    });
    palette.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' && palette.query === '' && step !== 'commands') {
        go('commands');
      }
    });
    document.querySelector('#steps-open').addEventListener('click', () => {
      go('commands'); // each opening starts at the first step
      palette.show();
    });
  }
</script>
```

Reset the steps when it opens, not in `minnow-close`: `minnow-select` is dispatched on the
chosen item after the palette closes, so an item removed in `minnow-close` never sends it.

Changing `label` changes the name, which screen readers read when focus enters the field again;
the results status ("3 results") tells them the list changed.

### Keep the text between openings

Each opening starts with an empty field and the first item highlighted. `keep-query` keeps the
text and the highlight instead, with the text selected so typing replaces it.

```html
<!-- example: keep-query -->
<minnow-button id="keep-open">Recent search</minnow-button>

<minnow-command-palette id="keep-palette" keep-query>
  <minnow-command-palette-item>Invoices</minnow-command-palette-item>
  <minnow-command-palette-item>Invites</minnow-command-palette-item>
  <minnow-command-palette-item>Inventory</minnow-command-palette-item>
</minnow-command-palette>

<script>
  document
    .querySelector('#keep-open')
    .addEventListener('click', () => document.querySelector('#keep-palette').show());
</script>
```

### Another language

Every word the palette adds can be changed: its name (`label`), the placeholder, the empty state
(`empty` slot), and the results status (`resultsFormatter`). Or register a translation for the
`commandPalette`, `searchCommands`, `noResults`, and `results` terms once for the whole page (see
[Localization](/localization/)).

```html
<!-- example: localized -->
<minnow-button id="ar-open">الأوامر</minnow-button>

<div dir="rtl" lang="ar">
  <minnow-command-palette id="ar-palette" label="الأوامر" placeholder="ابحث في الأوامر…">
    <minnow-command-palette-item value="new">مستند جديد</minnow-command-palette-item>
    <minnow-command-palette-item value="print">طباعة</minnow-command-palette-item>
    <minnow-command-palette-item value="settings">الإعدادات</minnow-command-palette-item>
    <p slot="empty">لا توجد نتائج</p>
  </minnow-command-palette>
</div>

<script>
  {
    const palette = document.querySelector('#ar-palette');
    palette.resultsFormatter = (count) => (count === 0 ? 'لا توجد نتائج' : `${count} نتائج`);
    document.querySelector('#ar-open').addEventListener('click', () => palette.show());
  }
</script>
```

### Stop the page scrolling

The page behind is inert but can still scroll. To stop that, add this to your page's CSS; it
works because `open` reflects on the element.

```css
:root:has(minnow-command-palette[open]) {
  overflow: hidden;
}
```

### Hide it before it loads

Until the script defines the elements, the items' text shows in the page. Hide it:

```css
minnow-command-palette:not(:defined) {
  display: none;
}
```

### Theming with tokens

The box's tokens fall back to Dialog's, and the field's to Input's, so a theme for those carries
over. Set palette tokens to change only the palette.

```html
<!-- example: theming-tokens -->
<style>
  .themed-palette {
    --minnow-command-palette-inline-size: 40rem;
    --minnow-command-palette-radius: 1rem;
    --minnow-command-palette-field-radius: 0.75rem;
    --minnow-command-palette-item-bg-active: #1c43b3;
    --minnow-command-palette-item-fg-active: #ffffff;
  }
</style>
<minnow-button id="themed-open">Commands</minnow-button>

<minnow-command-palette id="themed-palette" class="themed-palette">
  <minnow-command-palette-item>New document</minnow-command-palette-item>
  <minnow-command-palette-item>Open…</minnow-command-palette-item>
  <minnow-command-palette-item>Print</minnow-command-palette-item>
</minnow-command-palette>

<script>
  document
    .querySelector('#themed-open')
    .addEventListener('click', () => document.querySelector('#themed-palette').show());
</script>
```

When you change colors, check that text meets 4.5:1 on the box and on the highlighted item, and
that the field's edge, the focus ring, and the highlighted item's bar meet 3:1.

### Theming with parts

```html
<!-- example: theming-parts -->
<style>
  .tall-palette::part(listbox) {
    max-block-size: 28rem;
  }
  .tall-palette::part(footer) {
    font-style: italic;
  }
</style>
<minnow-button id="parts-open">Commands</minnow-button>

<minnow-command-palette id="parts-palette" class="tall-palette">
  <minnow-command-palette-item>New document</minnow-command-palette-item>
  <minnow-command-palette-item>Open…</minnow-command-palette-item>
  <p slot="footer">Tip: type a few letters of any word.</p>
</minnow-command-palette>

<script>
  document
    .querySelector('#parts-open')
    .addEventListener('click', () => document.querySelector('#parts-palette').show());
</script>
```

## Keyboard

Focus stays in the field the whole time the palette is open.

| Key                       | Action                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| Typing                    | Narrows the list; the first enabled match is highlighted                                 |
| Down Arrow                | Highlights the next enabled item, wrapping to the first                                  |
| Up Arrow                  | Highlights the previous enabled item, wrapping to the last                               |
| Enter                     | Runs the highlighted item: the palette closes, focus returns, then `minnow-select` fires |
| Escape                    | Closes the palette; focus returns to what opened it                                      |
| Tab / Shift + Tab         | Moves between the field and any focusable footer content; never reaches the page behind  |
| Left / Right / Home / End | Move the cursor in the field; the highlight stays                                        |
| Backspace / Delete        | Edit the text; the list narrows again and its first match is highlighted                 |

Disabled items are skipped. A click on an item runs it, as Enter does; the field keeps focus.

## API

Generated from `custom-elements.json` (`npm run docs:manifest`) on the docs site. Summary:

- **Properties and attributes:** `open`, `label`, `show-label`, `placeholder`, `query`,
  `keep-query`, `loading`; `filter`, `resultsFormatter`; read-only `items`, `matchingItems`,
  `activeItem`, `returnValue`.
- **Methods:** `show()`, `hide()`, `toggle(force?)` (no events), `requestClose(returnValue?)`
  (as a user close), `focus()` (the field, while open).
- **Events:** `minnow-search` (`{ query }`), `minnow-before-close` and `minnow-close`
  (`{ open, returnValue }`), and `minnow-select` (`{ item, value }`, from the item).
- **Slots:** default (items and groups), `label`, `start`, `empty`, `footer`.
- **Parts:** `dialog`, `base`, `label`, `field`, `start`, `input`, `listbox`, `empty`,
  `progress`, `footer`, `status`.

## API: minnow-command-palette-item

Attributes `value`, `keywords`, `keyshortcuts`, `disabled`; slots default, `start`,
`description`, `end`; parts `base`, `start`, `label`, `description`, `end`.

## API: minnow-command-palette-group

Attributes `label`, `disabled`; slots default and `label`; parts `base`, `label`.

## Accessibility notes

- **Roles:** the dialog holds a field that is a `combobox`, controlling a `listbox` of
  `option`s, in `group`s named by their headings. `label` (or "Command palette") names all three.
  The placeholder is never the name.
- **Focus stays in the field.** The highlighted item is announced through
  `aria-activedescendant` and scrolled into view. Support varies between screen readers;
  [Screen reader support](/accessibility/screen-readers/) lists results for each pairing.
- **Item names** are every visible part, separated by commas: the name, the description, then
  the shortcut hint. An icon is not part of it; mark it `aria-hidden` or use an unlabeled Icon.
- **Results status:** a second after people stop typing, a polite status says how many results
  there are ("5 results", "No results"), or "Loading" while `loading` is set. Change the words
  with `resultsFormatter`.
- **Choosing:** the palette closes and focus returns before `minnow-select` fires, so a command
  that opens a dialog or moves focus works as expected.
- **Every command elsewhere too.** A palette is a shortcut. People who don't know it exists, and
  people without JavaScript, need each command somewhere else on the page.
- **A visible way to open it.** Keep a button even if you add a keyboard shortcut, and don't use
  a shortcut that screen readers or browsers use.
- **The page behind is inert** while it is open, and a click outside closes it. There is no close
  button: Escape and a click outside close it, and choosing an item does.
- **Forced colors:** the box has a solid edge, and the highlighted item uses the system highlight
  colors.
- **Highlight, not color alone:** the highlighted item is a solid fill in the action color, at least 3:1 against the list.
- **Reduced motion:** the loading line fades instead of moving. Opening and closing don't animate.
- **Safari:** with default settings Safari leaves buttons and links out of the Tab order, so Tab
  may skip footer content there.

## Known limits

- **Many items:** every item is rendered. Up to a few hundred is fine; beyond that, filter on the
  server (`filter = null`).
- **No ranking or fuzzy matching**, and matched text isn't highlighted. A `filter` function can
  hide items but not reorder them.
- **No built-in steps.** For a command that asks a question, use the recipe above.
- **No built-in shortcut** to open it, and item shortcuts aren't bound; the page owns its keys.
- **Items can't be links.** Navigate in `minnow-select`.
- **No invoker attributes.** `commandfor` and `popovertarget` don't open it yet; call `show()`.
- **Removing an open palette** from the page closes it without events.
- **Don't remove items in `minnow-close`.** `minnow-select` comes after it and is dispatched on
  the chosen item, so a removed item's event never reaches the palette or the page.
- **Firefox and Safari** haven't yet been checked with screen readers for the highlighted item.

## Do and don't

- **Do** keep every command reachable somewhere else on the page.
- **Do** give items short names that start with the word people will type ("Print", not "Send
  the document to a printer"), and add `keywords` for other words they might use.
- **Do** set `value` on items whose names may change or be translated.
- **Do** write shortcut hints with `dir="ltr"`, and set `keyshortcuts` to match.
- **Don't** open the palette on page load or from a shortcut people didn't ask for.
- **Don't** put form fields, buttons, or links inside items; an item is one command.
- **Don't** take over shortcuts that screen readers or browsers use for your opening shortcut.
- **Don't** use a palette instead of a [Combobox](/components/combobox/) for a form field.
