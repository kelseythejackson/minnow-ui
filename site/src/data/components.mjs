// Site metadata for each component: where it sits in the navigation, the facts shown at the top
// of its page, its keyboard and semantics contract in user-facing words, the other names people
// search for it by, and how it relates to other components (docs/information-architecture.plan.md).
//
// The keyboard and semantics rows summarize the "Keyboard" and "Roles, states, and properties"
// tables in src/components/<name>/<name>.spec.md, which stay the source of truth. When a spec
// table changes, update the matching rows here in the same PR (CLAUDE.md section 8).
// Screen reader results are not listed here: site/scripts/sync-content.mjs reads them from each
// spec's "Screen reader results" tables, and works out each component's status from them.
//
// Fields added in phase 1 of the information architecture plan, checked by sync-content.mjs:
// - group: one of `groups`; subgroup: one of `subgroups[group]`, required where it has any.
// - aliases: names other libraries use, shown as "Also called" and found by the site search.
// - related: { name, rel, note?, when? }, where rel is
//     'composes'    uses the other component inside it (shown as "Built from", and "Used by" there)
//     'extends'     shares the other's base class or internal contract (the same)
//     'alternative' does a similar job; `when` says when to pick the other, and starts with its
//                   title. Declared on both sides, each with its own `when`.
//     'pairs-with'  often used together; declared once, shown on both pages ("Works well with")
//     'replaced-by' deprecated in favor of the other; needs status 'deprecated'
// - overlay (optional): true when it shows content above the page (a popup list or menu, a
//   tooltip, a dialog, a toast), for the component index's filter.
// - status (optional): 'experimental' or 'deprecated'. Without it, a component is 'stable' once
//   its spec records Stage 9 results for every screen reader pairing with no failures, else
//   'beta'. 'stable' can't be declared; it is earned.

/** Navigation groups, in sidebar order. */
export const groups = [
  'Actions',
  'Form controls',
  'Show and hide',
  'Overlays',
  'Feedback',
  'Navigation',
  'Data',
  'Content',
  'Indicators',
];

/** Sub-headings within a group, in sidebar order. Groups not listed have none. */
export const subgroups = {
  'Form controls': ['Choice', 'Text entry', 'Range', 'Files'],
};

/** Statuses a component can declare; 'stable' and 'beta' are worked out (see above). */
export const declaredStatuses = ['experimental', 'deprecated'];

/** Built components, in sidebar order within each group. */
export const components = [
  {
    name: 'button',
    title: 'Button',
    group: 'Actions',
    aliases: ['icon button', 'toggle button'],
    related: [
      {
        name: 'link',
        rel: 'alternative',
        when: 'Link when it goes to another page, or a place on this one',
      },
      {
        name: 'menu-button',
        rel: 'alternative',
        when: 'Menu Button when the button opens a list of actions',
      },
      {
        name: 'switch',
        rel: 'alternative',
        when: 'Switch for an on/off setting that takes effect at once',
      },
    ],
    summary: 'Runs an action, submits or resets a form, or turns an option on and off.',
    pattern: { name: 'Button', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/' },
    native: '<button>',
    forms: 'Submits and resets its form',
    keys: [
      [['Enter'], 'Activates the button'],
      [['Space'], 'Activates the button'],
    ],
    semantics: [
      ['Role', 'button, from a native <button> in the shadow root'],
      ['Name', 'The slotted content, or the label property'],
      ['Pressed', 'aria-pressed, only when toggle is set'],
      ['Disabled', 'Leaves the Tab order, like a native button'],
    ],
    preview: '<minnow-button>Save changes</minnow-button>',
  },
  {
    name: 'copy-button',
    title: 'Copy Button',
    group: 'Actions',
    aliases: ['copy to clipboard', 'clipboard button'],
    related: [
      {
        name: 'button',
        rel: 'extends',
        note: 'Button’s activation, plus the clipboard and a status message',
      },
    ],
    summary: 'Copies text to the clipboard and confirms it on screen and to screen readers.',
    pattern: { name: 'Button', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/' },
    native: 'None: a <button> plus the Clipboard API',
    forms: 'Sends nothing; a disabled fieldset disables it',
    keys: [
      [['Enter'], 'Copies, then announces the result'],
      [['Space'], 'Copies, then announces the result'],
    ],
    semantics: [
      ['Role', 'button, from a native <button> in the shadow root'],
      ['Name', 'The slotted text, or the label property; never changes after a copy'],
      ['Result', 'A status message, “Copied” or “Couldn’t copy”, after the button'],
      ['Icons', 'Hidden from assistive technology; the result is shown by shape'],
    ],
    preview: '<minnow-copy-button value="npm install minnow">Copy</minnow-copy-button>',
  },
  {
    name: 'menu-button',
    title: 'Menu Button',
    group: 'Actions',
    overlay: true,
    aliases: ['dropdown', 'dropdown menu', 'actions menu', 'overflow menu', 'kebab menu'],
    related: [
      { name: 'button', rel: 'extends', note: 'Button’s variants, sizes, and activation' },
      { name: 'button', rel: 'alternative', when: 'Button for a single action' },
      { name: 'select', rel: 'alternative', when: 'Select to choose a value for a form' },
      {
        name: 'menubar',
        rel: 'alternative',
        when: 'Menubar for a row of menus that stays on screen, like File and Edit',
      },
    ],
    summary: 'A button that opens a menu of actions, options, or choices.',
    pattern: {
      name: 'Menu Button',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/',
    },
    native: 'None; <select> chooses a value, it doesn’t run actions',
    forms: 'None; the button never submits a form',
    keys: [
      [['Enter', 'Space', 'Down'], 'On the button: opens the menu on the first item'],
      [['Up'], 'On the button: opens the menu on the last item'],
      [['Down', 'Up'], 'Next and previous item, wrapping'],
      [['Home', 'End'], 'First and last item'],
      [['A–Z'], 'Next item starting with the typed letters'],
      [['Enter'], 'Chooses the item and closes the menu'],
      [['Space'], 'Toggles a checkbox or radio item without closing'],
      [['Escape'], 'Closes the menu; focus returns to the button'],
      [['Tab'], 'Closes the menu and moves on'],
    ],
    semantics: [
      ['Button', 'A native <button> with aria-haspopup="menu" and aria-expanded'],
      ['Menu', 'role menu, named by the button'],
      ['Items', 'menuitem, menuitemcheckbox, or menuitemradio, with checked and disabled states'],
      ['Groups', 'role group, named by label; <hr> separators'],
    ],
    preview: null,
  },
  {
    name: 'toolbar',
    title: 'Toolbar',
    group: 'Actions',
    aliases: ['button group', 'action bar'],
    related: [
      { name: 'button', rel: 'pairs-with', note: 'Toolbar groups buttons under one Tab stop' },
      {
        name: 'menu-button',
        rel: 'pairs-with',
        note: 'Toolbar groups menu buttons under one Tab stop',
      },
      {
        name: 'radio-group',
        rel: 'pairs-with',
        note: 'In a toolbar, the arrows move between radios without checking them',
      },
    ],
    summary: 'Groups related controls into one Tab stop; the arrow keys move between them.',
    pattern: { name: 'Toolbar', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/' },
    native: 'None; the element is the toolbar, over native or Minnow controls',
    forms: 'None; each control keeps its own form behavior',
    keys: [
      [['Tab'], 'Moves focus to the control that last had focus, then out of the toolbar'],
      [['Right', 'Left'], 'The next / previous control, wrapping (Down / Up when vertical)'],
      [['Home'], 'The first control'],
      [['End'], 'The last control'],
    ],
    semantics: [
      ['Role', 'toolbar, set on the element through ElementInternals'],
      ['Name', 'The label attribute, or labelledby a visible heading'],
      ['Orientation', 'aria-orientation vertical when vertical'],
      ['Controls', 'Keep their own roles and states; one is in the Tab order at a time'],
    ],
    preview: null,
  },
  {
    name: 'menubar',
    title: 'Menubar',
    group: 'Actions',
    overlay: true,
    aliases: ['menu bar', 'application menu'],
    related: [
      { name: 'menu-button', rel: 'composes', note: 'The same menu items and groups' },
      { name: 'menu-button', rel: 'alternative', when: 'Menu Button for a single menu' },
    ],
    summary: 'A bar of menus and submenus for an application’s commands, like File and Edit.',
    pattern: { name: 'Menu and Menubar', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/menubar/' },
    native: 'None; the bar and each menu are the elements, with Menu Button’s items',
    forms: 'None; minnow-select reports the item chosen',
    keys: [
      [['Tab'], 'Moves focus to the menubar item that last had focus, then out (closing menus)'],
      [['Right', 'Left'], 'Along the menubar; in a menu, open a submenu or move to the next menu'],
      [['Down', 'Up'], 'Open a menubar item’s menu; in a menu, the next / previous item'],
      [['Enter'], 'Opens a menu or submenu, or activates the item'],
      [['Space'], 'As Enter; toggles a checkbox or radio item without closing'],
      [['Home'], 'The first item'],
      [['End'], 'The last item'],
      [['Escape'], 'Closes the menu, back to the item that opened it'],
    ],
    semantics: [
      [
        'Roles',
        'menubar, menu, and menuitem / menuitemcheckbox / menuitemradio, through ElementInternals',
      ],
      ['Name', 'The menubar: label or labelledby. Each menu: the item that opens it'],
      ['Parent items', 'aria-haspopup menu and aria-expanded, controlling the menu that follows'],
      ['States', 'Checked on checkbox and radio items; disabled items stay focusable'],
    ],
    preview: null,
  },
  {
    name: 'checkbox',
    title: 'Checkbox',
    group: 'Form controls',
    subgroup: 'Choice',
    aliases: ['check box', 'tick box'],
    related: [
      {
        name: 'switch',
        rel: 'alternative',
        when: 'Switch when the setting takes effect at once, with no submit',
      },
    ],
    summary: 'Turns an option on or off, or shows that only some options in a group are on.',
    pattern: { name: 'Checkbox', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/' },
    native: '<input type="checkbox">',
    forms: 'Value, required, reset',
    keys: [
      [['Space'], 'Checks or unchecks it; clears the mixed state'],
      [['Tab'], 'Moves focus to the checkbox, then away'],
    ],
    semantics: [
      ['Role', 'checkbox, from a native input in the shadow root'],
      [
        'Name',
        'The visible label: the text in the element, or the label attribute (hide-label hides it)',
      ],
      ['State', 'Checked, unchecked, or mixed'],
      ['Disabled', 'Leaves the Tab order and the form data'],
    ],
    preview: '<minnow-checkbox checked label="Weekly summary"></minnow-checkbox>',
  },
  {
    name: 'switch',
    title: 'Switch',
    group: 'Form controls',
    subgroup: 'Choice',
    aliases: ['toggle', 'toggle switch', 'on/off switch'],
    related: [
      {
        name: 'button',
        rel: 'alternative',
        when: 'Button with toggle for a pressed command, like Bold',
      },
      {
        name: 'checkbox',
        rel: 'alternative',
        when: 'Checkbox when the choice is sent with a form, or is one of several',
      },
    ],
    summary: 'Turns a setting on or off right away.',
    pattern: { name: 'Switch', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/switch/' },
    native: 'None; the element is the switch',
    forms: 'Value, required, reset',
    keys: [
      [['Space'], 'Turns it on or off'],
      [['Enter'], 'Turns it on or off; never submits the form'],
      [['Tab'], 'Moves focus to the switch, then away'],
    ],
    semantics: [
      ['Role', 'switch, set on the element through ElementInternals'],
      [
        'Name',
        'The visible label: the text in the element, or the label attribute (hide-label hides it); a <label for> or aria-label also work',
      ],
      ['State', 'On or off'],
      ['Disabled', 'Leaves the Tab order and the form data'],
    ],
    preview: '<minnow-switch checked label="Wi-Fi"></minnow-switch>',
  },
  {
    name: 'radio-group',
    title: 'Radio Group',
    group: 'Form controls',
    subgroup: 'Choice',
    aliases: ['radio buttons', 'radio', 'option buttons'],
    related: [
      {
        name: 'select',
        rel: 'alternative',
        when: 'Select when there are many options or little space',
      },
    ],
    summary: 'Lets people pick one option from a short list, all shown at once.',
    pattern: { name: 'Radio Group', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/radio/' },
    native: 'Native <input type="radio"> elements in a shadow fieldset, one per <minnow-radio>',
    forms: 'Submits name=value of the checked radio; required, reset, restore',
    keys: [
      [['Tab'], 'Moves focus to the checked radio (or the first), then out of the group'],
      [['Space'], 'Checks the focused radio'],
      [['Down', 'Right'], 'The next radio, checked; wraps to the first'],
      [['Up', 'Left'], 'The previous radio, checked; wraps to the last'],
      [['Enter'], 'Submits the form through its submit button, as native radios'],
    ],
    semantics: [
      ['Role', 'radiogroup (a shadow fieldset) of native radios'],
      ['Name', 'The group: its label (legend). Each radio: its content, or its label attribute'],
      ['State', 'Checked or not, with the position in the set; required and invalid on the group'],
      ['Description', 'The group’s hint and error; each radio’s own hint'],
    ],
    preview:
      '<minnow-radio-group label="Size" hide-label orientation="horizontal"><minnow-radio value="s">S</minnow-radio><minnow-radio value="m" checked>M</minnow-radio><minnow-radio value="l">L</minnow-radio></minnow-radio-group>',
  },
  {
    name: 'select',
    title: 'Select',
    group: 'Form controls',
    subgroup: 'Choice',
    overlay: true,
    aliases: ['dropdown', 'picker', 'select menu'],
    related: [
      {
        name: 'radio-group',
        rel: 'alternative',
        when: 'Radio Group when there are few options and all should be visible',
      },
      {
        name: 'combobox',
        rel: 'alternative',
        when: 'Combobox when people type to filter a long list, or enter their own value',
      },
      {
        name: 'listbox',
        rel: 'alternative',
        when: 'Listbox when the options should stay visible, or several can be chosen',
      },
      {
        name: 'menu-button',
        rel: 'alternative',
        when: 'Menu Button to run actions rather than choose a value',
      },
    ],
    summary: 'Lets people choose one option from a list that opens below the field.',
    pattern: {
      name: 'Select-only combobox',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
    },
    native: '<select>',
    forms: 'Value, required, reset',
    keys: [
      [['Down', 'Enter', 'Space'], 'Opens the list on the current value'],
      [['Up', 'Home'], 'Opens the list on the first option'],
      [['End'], 'Opens the list on the last option'],
      [['Up', 'Down', 'Home', 'End'], 'While open: moves through the options'],
      [['Page Up', 'Page Down'], 'While open: moves 10 options'],
      [['A–Z'], 'Opens the list, or jumps to the first option that matches what you type'],
      [['Enter', 'Space'], 'While open: chooses the active option'],
      [['Tab'], 'While open: chooses the active option and moves on'],
      [['Escape'], 'While open: closes without choosing'],
    ],
    semantics: [
      ['Role', 'combobox, controlling a listbox of options'],
      [
        'Name',
        'The visible label: the label slot, or the label attribute (hide-label hides it); it names the list too',
      ],
      ['Value', 'The chosen option, shown in the field'],
      ['Active option', 'aria-activedescendant; focus stays on the field'],
    ],
    preview:
      '<minnow-select label="Size"><minnow-option>Small</minnow-option><minnow-option selected>Medium</minnow-option><minnow-option>Large</minnow-option></minnow-select>',
  },
  {
    name: 'listbox',
    title: 'Listbox',
    group: 'Form controls',
    subgroup: 'Choice',
    aliases: ['list box', 'multi-select', 'selection list'],
    related: [
      {
        name: 'select',
        rel: 'alternative',
        when: 'Select for one choice from a list that stays closed until needed',
      },
      {
        name: 'combobox',
        rel: 'alternative',
        when: 'Combobox when people type to filter the options',
      },
    ],
    summary: 'A list that stays open, to select one option or, with multiple, several.',
    pattern: { name: 'Listbox', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/' },
    native: '<select size> and <select multiple>',
    forms: 'Value (one entry per selected option), required, reset, restore',
    keys: [
      [['Tab'], 'Into the list, on the selected option or the first'],
      [
        ['Up', 'Down', 'Home', 'End'],
        'Move; with one selection, select as they move (unless manual)',
      ],
      [['Page Up', 'Page Down'], 'Move 10 options'],
      [['A–Z'], 'Jumps to the next option that matches what you type'],
      [['Space'], 'Selects; with multiple, adds or removes the option'],
      [['Shift+Up', 'Shift+Down'], 'Multiple: move and select'],
      [['Shift+Space'], 'Multiple: selects from the last selected option'],
      [['Ctrl+A'], 'Multiple: selects all, or clears all'],
      [['Enter'], 'Submits the form (selects, with manual)'],
    ],
    semantics: [
      ['Role', 'listbox (multi-selectable with multiple) of options, in named groups'],
      ['Name', 'The visible label: the label slot, or the label attribute (hide-label hides it)'],
      ['State', 'Selected or not on every option; disabled; required and invalid on the list'],
      ['Active option', 'aria-activedescendant; focus stays on the list'],
    ],
    preview:
      '<minnow-listbox label="Days" hide-label multiple><minnow-option selected>Mon</minnow-option><minnow-option>Tue</minnow-option><minnow-option selected>Wed</minnow-option></minnow-listbox>',
  },
  {
    name: 'combobox',
    title: 'Combobox',
    group: 'Form controls',
    subgroup: 'Choice',
    overlay: true,
    aliases: ['autocomplete', 'typeahead', 'autosuggest', 'searchable select'],
    related: [
      { name: 'input', rel: 'extends', note: 'Input’s text field, label, hint, and error' },
      {
        name: 'select',
        rel: 'alternative',
        when: 'Select when the list is short and fixed, and nobody types',
      },
      { name: 'listbox', rel: 'alternative', when: 'Listbox when the options should stay visible' },
      {
        name: 'command-palette',
        rel: 'alternative',
        when: 'Command Palette to search for and run actions, not choose a value',
      },
      { name: 'input', rel: 'alternative', when: 'Input when there’s nothing to suggest' },
    ],
    summary: 'A text field with a list of suggestions that narrows as people type.',
    pattern: {
      name: 'Combobox (editable)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
    },
    native: '<input list> with <datalist>',
    forms: 'The text, or the chosen option’s value; required, restrict, reset, restore',
    keys: [
      [['Down', 'Up'], 'Open the list; move through the options, wrapping'],
      [['Alt+Down'], 'Opens the list without highlighting an option'],
      [['Alt+Up'], 'Closes the list; the text stays'],
      [['Enter'], 'Chooses the highlighted option; with the list closed, submits the form'],
      [['Escape'], 'Closes the list; with it closed, clears the text'],
      [['A–Z'], 'Types, and narrows the list to matching options'],
      [['Left', 'Right', 'Home', 'End'], 'Back to the text; move the cursor'],
    ],
    semantics: [
      ['Role', 'combobox (a text input) controlling a listbox of options'],
      ['Name', 'The visible label: the label slot, or the label attribute; it names the list too'],
      ['State', 'Expanded or not; autocomplete list, both, or none; required and invalid'],
      ['Active option', 'aria-activedescendant; focus stays in the field; a results status'],
    ],
    preview:
      '<minnow-combobox label="Country" hide-label value="Can"><minnow-option>Canada</minnow-option></minnow-combobox>',
  },
  {
    name: 'input',
    title: 'Input',
    group: 'Form controls',
    subgroup: 'Text entry',
    aliases: ['text field', 'text input', 'search field', 'password field'],
    related: [
      { name: 'textarea', rel: 'alternative', when: 'Textarea for answers longer than a line' },
      {
        name: 'spinbutton',
        rel: 'alternative',
        when: 'Spinbutton for a number people step up and down',
      },
      {
        name: 'combobox',
        rel: 'alternative',
        when: 'Combobox when the field suggests values from a list',
      },
    ],
    summary: 'A single-line text field with its label, hint, and error message wired up.',
    pattern: {
      name: 'None; a native text field',
      url: 'https://www.w3.org/TR/wai-aria-1.2/#textbox',
    },
    native: '<input> for text, email, url, tel, password, and search',
    forms: 'Submits name=value; validated, reset, and restored like a native input',
    keys: [
      [
        ['Enter'],
        'Submits the form: clicks the default button, or submits when it is the only field',
      ],
      [['Escape'], 'Search fields: clears the text'],
      [['Tab'], 'Moves to the field, then to the show-password button'],
    ],
    semantics: [
      ['Role', 'textbox (searchbox for search), from a native <input> in the shadow root'],
      ['Name', 'The visible label: the label slot, or the label attribute (hide-label hides it)'],
      ['Description', 'The hint, then the error message while one is shown'],
      [
        'Invalid',
        'Only once the user has left a changed field or tried to submit, or when error is set',
      ],
    ],
    preview: null,
  },
  {
    name: 'textarea',
    title: 'Textarea',
    group: 'Form controls',
    subgroup: 'Text entry',
    aliases: ['text area', 'multi-line text field', 'comment box'],
    related: [
      {
        name: 'input',
        rel: 'extends',
        note: 'Input’s label, hint, and error, around a multi-line field',
      },
      { name: 'input', rel: 'alternative', when: 'Input for a one-line answer' },
    ],
    summary:
      'A multi-line text field that grows with its text, with a label, hint, error, and character count.',
    pattern: {
      name: 'None; a native multi-line text field',
      url: 'https://www.w3.org/TR/wai-aria-1.2/#textbox',
    },
    native: "<textarea>, with the count, growing, and Input's label, hint, and error",
    forms:
      'Submits name=value, line breaks included; validated, reset, and restored like a native textarea',
    keys: [
      [['Enter'], 'Starts a new line (never submits the form)'],
      [['Tab'], 'Moves to the next element (no tab character is typed)'],
    ],
    semantics: [
      ['Role', 'textbox, multi-line, from a native <textarea> in the shadow root'],
      ['Name', 'The visible label: the label slot, or the label attribute (hide-label hides it)'],
      ['Description', 'The hint, then the count ("120 of 500 characters"), then the error'],
      ['Count', 'Announced politely near the limit, a second after typing pauses'],
    ],
    preview: null,
  },
  {
    name: 'file-upload',
    title: 'File Upload',
    group: 'Form controls',
    subgroup: 'Files',
    aliases: ['dropzone', 'file input', 'file picker', 'drag and drop upload'],
    related: [],
    summary:
      'Chooses files for a form, by button or by dropping, with a list to remove them and limits checked as they arrive.',
    pattern: {
      name: 'None; the Button pattern plus a native file input',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/',
    },
    native: '<button>, a list, and a hidden <input type="file"> for the picker and validity',
    forms:
      'Submits each file under name (an empty file when none); validated and reset like a native file input',
    keys: [
      [['Enter'], 'On "Choose files": opens the picker. On a remove button: removes that file'],
      [['Space'], 'The same as Enter'],
      [['Tab'], 'Moves through "Choose files", then each remove button'],
    ],
    semantics: [
      ['Role', 'button, from a native <button> in the shadow root; a list of the chosen files'],
      [
        'Name',
        'The label, then the button text: “Photo, Choose file” (hide-label hides the label)',
      ],
      ['Description', 'The hint, then the selection (“2 files chosen”), then the error'],
      [
        'Changes',
        'Files added, removed, and refused, announced politely; focus kept after removal',
      ],
    ],
    preview: null,
  },
  {
    name: 'slider',
    title: 'Slider',
    group: 'Form controls',
    subgroup: 'Range',
    aliases: ['range', 'range input'],
    related: [
      {
        name: 'spinbutton',
        rel: 'alternative',
        when: 'Spinbutton when the exact number matters more than the position',
      },
      {
        name: 'multi-thumb-slider',
        rel: 'alternative',
        when: 'Multi-Thumb Slider to choose a range with a lower and an upper value',
      },
    ],
    summary:
      'Lets people pick a number in a range by dragging the thumb or pressing the arrow keys.',
    pattern: { name: 'Slider', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/' },
    native: '<input type="range">, kept for screen readers and touch, drawn the same everywhere',
    forms: 'Submits name=value; reset and restored like a native range',
    keys: [
      [['Right', 'Up'], 'Increases by one step (Right decreases in right-to-left)'],
      [['Left', 'Down'], 'Decreases by one step (Left increases in right-to-left)'],
      [['Page Up'], 'Increases by a tenth of the range, or page-step'],
      [['Page Down'], 'Decreases by a tenth of the range, or page-step'],
      [['Home'], 'Goes to the minimum'],
      [['End'], 'Goes to the maximum'],
    ],
    semantics: [
      ['Role', 'slider, from a native <input type="range"> in the shadow root'],
      ['Name', 'The visible label: the label slot, or the label attribute (hide-label hides it)'],
      ['Value', 'value within min–max; value-text or valueFormatter read instead of the number'],
      ['Orientation', 'Vertical when orientation="vertical"'],
    ],
    preview: null,
  },
  {
    name: 'spinbutton',
    title: 'Spinbutton',
    group: 'Form controls',
    subgroup: 'Text entry',
    aliases: ['number input', 'number field', 'stepper', 'counter'],
    related: [
      { name: 'input', rel: 'extends', note: 'Input’s text field, label, hint, and error' },
      {
        name: 'input',
        rel: 'alternative',
        when: 'Input for digits that aren’t a quantity, like a phone number or a code',
      },
      {
        name: 'slider',
        rel: 'alternative',
        when: 'Slider when the position in the range matters more than the exact number',
      },
    ],
    summary: 'A number field with − and + buttons, for quantities people nudge or type.',
    pattern: { name: 'Spinbutton', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/' },
    native: '<input type="number"> in Input\'s field, with named buttons drawn by Minnow',
    forms: 'Submits name=value as typed; validated, reset, and restored like a native number field',
    keys: [
      [['Up'], 'Increases by one step'],
      [['Down'], 'Decreases by one step'],
      [['Page Up'], 'Increases by a larger step (a tenth of the range, or page-step)'],
      [['Page Down'], 'Decreases by a larger step'],
      [['Home'], 'Goes to the minimum, if there is one'],
      [['End'], 'Goes to the maximum, if there is one'],
      [['Enter'], 'Submits the form'],
    ],
    semantics: [
      ['Role', 'spinbutton, from a native <input type="number"> in the shadow root'],
      ['Name', 'The visible label: the label slot, or the label attribute (hide-label hides it)'],
      ['Value', 'The number, with min and max when set; valueFormatter words read instead'],
      ['Buttons', 'Named, out of the Tab order, marked unavailable at a limit'],
    ],
    preview: null,
  },
  {
    name: 'multi-thumb-slider',
    title: 'Multi-Thumb Slider',
    group: 'Form controls',
    subgroup: 'Range',
    aliases: ['range slider', 'dual slider', 'two-thumb slider'],
    related: [
      { name: 'slider', rel: 'extends', note: 'Slider’s range model, keys, and track' },
      { name: 'slider', rel: 'alternative', when: 'Slider for a single value' },
    ],
    summary: 'Lets people pick a range, such as a minimum and maximum price, with two thumbs.',
    pattern: {
      name: 'Slider (Multi-Thumb)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/',
    },
    native: 'Two <input type="range"> in a <fieldset>, each limited by the other thumb',
    forms: 'Submits both values under name, or lower-name and upper-name; reset and restored',
    keys: [
      [
        ['Right', 'Up'],
        'Increases the focused thumb by one step (Right decreases in right-to-left)',
      ],
      [['Left', 'Down'], 'Decreases it by one step (Left increases in right-to-left)'],
      [['Page Up'], 'Increases it by a tenth of the range, or page-step'],
      [['Page Down'], 'Decreases it by a tenth of the range, or page-step'],
      [['Home'], 'Low thumb: the minimum; high thumb: the low value'],
      [['End'], 'Low thumb: the high value; high thumb: the maximum'],
    ],
    semantics: [
      ['Role', 'A group (fieldset) of two sliders, native <input type="range"> in the shadow root'],
      ['Name', 'The label plus each thumb\'s word: "Price Minimum", "Price Maximum"'],
      ['Value', "Each thumb's value; its min and max follow the other thumb; valueFormatter words"],
    ],
    preview: null,
  },
  {
    name: 'disclosure',
    title: 'Disclosure',
    group: 'Show and hide',
    aliases: ['collapse', 'collapsible', 'expander', 'details', 'show more'],
    related: [
      {
        name: 'accordion',
        rel: 'alternative',
        when: 'Accordion for a set of sections, each with a heading',
      },
    ],
    summary: 'Shows or hides a section of content under a button.',
    pattern: {
      name: 'Disclosure (Show/Hide)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/',
    },
    native: '<details> when you need none of the extras',
    forms: 'None',
    keys: [
      [['Enter'], 'Opens or closes the content'],
      [['Space'], 'Opens or closes the content'],
      [['Tab'], 'Moves to the button, then into the content when open'],
    ],
    semantics: [
      ['Role', 'button, from a native <button> in the shadow root'],
      ['Name', 'The summary text, or the label property'],
      ['State', 'Expanded or collapsed (aria-expanded)'],
      ['Closed content', 'Hidden from everyone, but found by find-in-page'],
    ],
    preview: null,
  },
  {
    name: 'accordion',
    title: 'Accordion',
    group: 'Show and hide',
    aliases: ['expansion panels', 'collapsible sections'],
    related: [
      { name: 'disclosure', rel: 'composes', note: 'Each item is a disclosure' },
      {
        name: 'disclosure',
        rel: 'alternative',
        when: 'Disclosure for a single section to show and hide',
      },
      {
        name: 'tabs',
        rel: 'alternative',
        when: 'Tabs when the sections are peers and one is shown at a time',
      },
    ],
    summary: 'Stacks sections under heading buttons; one or several can be open.',
    pattern: { name: 'Accordion', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/accordion/' },
    native: '<details name> when you need no headings',
    forms: 'None; fields in panels belong to the page form',
    keys: [
      [['Enter'], 'Opens or closes the section; with exclusive, closes the open one'],
      [['Space'], 'Same as Enter'],
      [['Tab'], 'Moves through the headers and the content of open sections'],
    ],
    semantics: [
      ['Header', 'A native <button> alone inside a native heading (h1–h6)'],
      ['State', 'Expanded or collapsed (aria-expanded)'],
      ['Panels', 'Optional region landmarks while open, named by their headers'],
      ['Closed sections', 'Hidden from everyone, but found by find-in-page'],
    ],
    preview: null,
  },
  {
    name: 'tabs',
    title: 'Tabs',
    group: 'Show and hide',
    aliases: ['tab bar', 'tab list'],
    related: [
      {
        name: 'accordion',
        rel: 'alternative',
        when: 'Accordion when the sections stack, and more than one may be open',
      },
    ],
    summary: 'Shows one panel at a time, chosen from a row of tabs.',
    pattern: { name: 'Tabs', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/tabs/' },
    native: 'None',
    forms: 'None; fields in panels belong to the page form',
    keys: [
      [
        ['Right', 'Left'],
        'Next and previous tab, wrapping (swapped in right-to-left); selects it unless manual',
      ],
      [['Down', 'Up'], 'The same, when vertical'],
      [['Home', 'End'], 'First and last tab'],
      [['Enter', 'Space'], 'Selects the focused tab (manual activation)'],
      [['Tab'], 'Into the tablist at the selected tab, then to its panel'],
    ],
    semantics: [
      ['Tablist', 'role tablist, named by label or a visible heading'],
      ['Tab', 'role tab, selected or not, linked to its panel'],
      ['Panel', 'role tabpanel, named by its tab; only the selected one is shown'],
      ['Tab stop', 'One for the whole tablist (roving tabindex)'],
    ],
    preview: null,
  },
  {
    name: 'tooltip',
    title: 'Tooltip',
    group: 'Overlays',
    overlay: true,
    aliases: ['tip', 'hint'],
    related: [
      {
        name: 'popover',
        rel: 'alternative',
        when: 'Popover when the content is interactive or more than a short description',
      },
      {
        name: 'button',
        rel: 'pairs-with',
        note: 'A tooltip describes a button, such as one with only an icon',
      },
    ],
    summary: 'Describes a control in a short popup on hover and keyboard focus.',
    pattern: { name: 'Tooltip', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/' },
    native: 'None; title is not keyboard or touch accessible',
    forms: 'None',
    keys: [
      [['Tab'], 'Focusing the control shows its tooltip; moving away hides it'],
      [['Escape'], 'Hides the tooltip without moving focus'],
    ],
    semantics: [
      ['Role', 'tooltip, set on the element through ElementInternals'],
      ['Relationship', 'The control lists the tooltip as its description'],
      ['Name', 'None; ARIA does not allow naming a tooltip'],
      ['While closed', 'Still the control’s description'],
    ],
    preview: null,
  },
  {
    name: 'popover',
    title: 'Popover',
    group: 'Overlays',
    overlay: true,
    aliases: ['popup', 'flyout', 'dropdown panel'],
    related: [
      {
        name: 'tooltip',
        rel: 'alternative',
        when: 'Tooltip for a short text description of a control',
      },
      {
        name: 'dialog',
        rel: 'alternative',
        when: 'Dialog when the rest of the page must wait (modal)',
      },
    ],
    summary:
      'A non-modal panel of content and controls next to the button that opens it; closes on Escape, a press outside, or focus leaving.',
    pattern: {
      name: 'None; Disclosure for the button, Dialog for the panel',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/',
    },
    native: 'A popover in the top layer; popovertarget can’t reach a button inside a component',
    forms: 'None; controls inside belong to their own form',
    keys: [
      [['Enter'], 'On the button: opens the panel and moves focus in; closes it when open'],
      [['Space'], 'The same as Enter'],
      [['Escape'], 'Closes the panel; focus goes back to the button'],
      [['Tab'], 'Through the panel’s controls; past the last one it leaves and closes'],
    ],
    semantics: [
      ['Role', 'dialog, not modal, on the panel'],
      ['Name', 'Its heading, or label'],
      ['Button', 'aria-expanded true or false, and aria-controls pointing at the popover'],
      ['Focus', 'Into the panel on open; back to the button on close'],
    ],
    preview: null,
  },
  {
    name: 'dialog',
    title: 'Dialog',
    group: 'Overlays',
    overlay: true,
    aliases: ['modal', 'modal dialog', 'lightbox'],
    related: [
      {
        name: 'popover',
        rel: 'alternative',
        when: 'Popover when the rest of the page stays usable',
      },
      {
        name: 'drawer',
        rel: 'alternative',
        when: 'Drawer for a panel at an edge of the screen, like filters or navigation',
      },
      {
        name: 'alert-dialog',
        rel: 'alternative',
        when: 'Alert Dialog when someone must respond to an urgent message, like confirming a deletion',
      },
    ],
    summary: 'A modal window for a short task the user must finish or cancel before going on.',
    pattern: {
      name: 'Dialog (Modal)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/',
    },
    native: '<dialog> with showModal(), which it wraps',
    forms: 'A form with method="dialog" inside closes it with the submit button’s value',
    keys: [
      [['Tab', 'Shift+Tab'], 'Moves through the dialog’s controls; never reaches the page behind'],
      [['Escape'], 'Closes the dialog; focus returns to what opened it'],
    ],
    semantics: [
      ['Role', 'dialog, modal, from a native <dialog> in the shadow root'],
      ['Name', 'The slotted heading, or the label property'],
      ['Close button', 'A native <button>, named “Close” (close-label)'],
      ['Page behind', 'Inert: not clickable, focusable, or read while open'],
    ],
    preview: null,
  },
  {
    name: 'drawer',
    title: 'Drawer',
    group: 'Overlays',
    overlay: true,
    aliases: ['sheet', 'side panel', 'offcanvas', 'slide-over', 'bottom sheet'],
    related: [
      { name: 'dialog', rel: 'extends', note: 'Dialog’s modal behavior, pinned to an edge' },
      { name: 'dialog', rel: 'alternative', when: 'Dialog for a task in the middle of the screen' },
    ],
    summary:
      'A modal panel that slides in from an edge of the screen, for navigation, filters, or details.',
    pattern: {
      name: 'Dialog (Modal)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/',
    },
    native: '<dialog> with showModal(), which it wraps, pinned to an edge',
    forms: 'A form with method="dialog" inside closes it with the submit button’s value',
    keys: [
      [['Tab', 'Shift+Tab'], 'Moves through the drawer’s controls; never reaches the page behind'],
      [['Escape'], 'Closes the drawer; focus returns to what opened it'],
    ],
    semantics: [
      ['Role', 'dialog, modal, from a native <dialog> in the shadow root'],
      ['Name', 'The slotted heading, or the label property'],
      [
        'Placement',
        'Visual only: start, end, top, or bottom; start and end follow the text direction',
      ],
      ['Page behind', 'Inert: not clickable, focusable, or read while open'],
    ],
    preview: null,
  },
  {
    name: 'command-palette',
    title: 'Command Palette',
    group: 'Overlays',
    overlay: true,
    aliases: ['command menu', 'command bar', 'quick open'],
    related: [
      { name: 'dialog', rel: 'extends', note: 'A modal dialog around a filtered list of commands' },
      {
        name: 'combobox',
        rel: 'alternative',
        when: 'Combobox to choose a form value from a filtered list',
      },
    ],
    summary:
      'A searchable list of commands in a modal dialog: type a few letters, press Enter, and the command runs.',
    pattern: {
      name: 'Combobox, inside Dialog (Modal)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
    },
    native: '<dialog> with showModal(), which it wraps, and an <input> as the combobox',
    forms: 'None; choosing an item fires minnow-select and sets returnValue',
    keys: [
      [['A–Z'], 'Types, narrows the list, and highlights the first match'],
      [['Down', 'Up'], 'Moves the highlight through the enabled items, wrapping'],
      [['Enter'], 'Runs the highlighted item; the palette closes and focus returns first'],
      [['Escape'], 'Closes the palette; focus returns to what opened it'],
      [['Tab', 'Shift+Tab'], 'Moves to any footer content; never reaches the page behind'],
      [['Left', 'Right', 'Home', 'End'], 'Move the cursor; the highlight stays'],
    ],
    semantics: [
      ['Role', 'dialog, modal, holding a combobox that controls a listbox of options in groups'],
      ['Name', 'The label property, or “Command palette”; it names the dialog, field, and list'],
      ['Items', 'Each an option named by every visible part, comma-separated; shortcut exposed'],
      ['Active item', 'aria-activedescendant; focus stays in the field; a results status'],
      ['Page behind', 'Inert: not clickable, focusable, or read while open'],
    ],
    preview: null,
  },
  {
    name: 'alert',
    title: 'Alert',
    group: 'Feedback',
    aliases: ['banner', 'callout', 'notice', 'message bar'],
    related: [
      {
        name: 'toast',
        rel: 'alternative',
        when: 'Toast for a brief message about something that just happened, in one region of the screen',
      },
      {
        name: 'alert-dialog',
        rel: 'alternative',
        when: 'Alert Dialog when someone must respond before going on',
      },
    ],
    summary: 'A brief, important message that screen readers announce without moving focus.',
    pattern: { name: 'Alert', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/alert/' },
    native: 'None; role="alert" on a plain element is the only way',
    forms: 'None',
    keys: [],
    noKeys: 'No keys of its own: it never takes focus, so keyboard users keep their place.',
    semantics: [
      ['Role', 'alert, or status with polite, through ElementInternals'],
      ['Live region', 'Assertive (alert) or polite (status), read as a whole'],
      ['When announced', 'When added after the page loads, and when its text changes'],
      ['Icon', 'Decorative and hidden; a different shape per variant'],
    ],
    preview: null,
  },
  {
    name: 'alert-dialog',
    title: 'Alert Dialog',
    group: 'Feedback',
    overlay: true,
    aliases: ['confirm dialog', 'confirmation dialog'],
    related: [
      {
        name: 'dialog',
        rel: 'extends',
        note: 'Dialog’s modal behavior, with the alertdialog role',
      },
      { name: 'dialog', rel: 'alternative', when: 'Dialog for any other modal task' },
      { name: 'alert', rel: 'alternative', when: 'Alert when the message needs no response' },
    ],
    summary: 'A modal question that must be answered before going on, such as confirming a delete.',
    pattern: {
      name: 'Alert Dialog',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/',
    },
    native: '<dialog role="alertdialog"> with showModal(), which it wraps',
    forms: 'A form with method="dialog" inside closes it with the submit button’s value',
    keys: [
      [['Tab', 'Shift+Tab'], 'Moves through its controls; never reaches the page behind'],
      [['Escape'], 'Closes it; focus returns to what opened it'],
    ],
    semantics: [
      ['Role', 'alertdialog, modal, from a native <dialog> in the shadow root'],
      ['Name', 'The slotted heading, or the label property'],
      ['Description', 'The message, read when it opens'],
      ['First focus', 'The first response in the footer: put Cancel first'],
    ],
    preview: null,
  },
  {
    name: 'toast',
    title: 'Toast',
    group: 'Feedback',
    overlay: true,
    aliases: ['snackbar', 'notification', 'flash message'],
    related: [
      {
        name: 'alert',
        rel: 'alternative',
        when: 'Alert for a message that stays, in its place in the page',
      },
    ],
    summary:
      'Short notifications that screen readers announce without moving focus. They wait while people hover over or focus them.',
    pattern: {
      name: 'None; announced as in the Alert pattern',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/alert/',
    },
    native: 'None; a native popover region, with native <button>s for the close and action buttons',
    forms: 'None',
    keys: [
      [['F8'], 'From anywhere: focuses the newest toast’s first button (the hotkey attribute)'],
      [['Escape'], 'In a toast: closes it; focus goes to the next toast, else back where it was'],
      [['Tab'], 'Through the toasts’ buttons in order, then out of the region'],
    ],
    semantics: [
      ['Region', 'A landmark named “Notifications (F8)”, only while a toast is shown'],
      ['Live region', 'status (polite) around the heading and message, or alert when assertive'],
      [
        'Timing',
        'At least 5 seconds; paused for hover, focus, and a hidden page; never with actions',
      ],
      ['Close button', 'A native <button>, named “Close: ” and the heading or message'],
      ['In a dialog', 'Moves into the open modal dialog, so its toasts stay usable'],
    ],
    preview: null,
  },
  {
    name: 'meter',
    title: 'Meter',
    group: 'Feedback',
    aliases: ['gauge', 'level indicator', 'usage bar'],
    related: [
      { name: 'progress', rel: 'alternative', when: 'Progress for how far along a task is' },
    ],
    summary: 'A value within a known range, such as disk use or battery level.',
    pattern: { name: 'Meter', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/meter/' },
    native: '<meter>, kept for screen readers, with a bar drawn the same in every browser',
    forms: 'None',
    keys: [],
    noKeys: 'No keys of its own: it is information, never focused.',
    semantics: [
      ['Role', 'meter, from a native <meter> in the shadow root'],
      ['Name', 'The visible label: the label slot, or the label attribute (hide-label hides it)'],
      ['Value', 'value within min–max; value-text read instead of a percentage'],
      ['Regions', 'Good, fair, or poor by low, high, and optimum; shown by color and your words'],
    ],
    preview: null,
  },
  {
    name: 'progress',
    title: 'Progress',
    group: 'Feedback',
    aliases: ['progress bar', 'spinner', 'loader', 'loading indicator'],
    related: [
      {
        name: 'meter',
        rel: 'alternative',
        when: 'Meter for a measurement in a known range, like disk usage',
      },
    ],
    summary:
      'Shows how far along a task is, or that something is loading, as a bar or a spinning ring.',
    pattern: {
      name: 'None; the progressbar role',
      url: 'https://www.w3.org/TR/wai-aria-1.2/#progressbar',
    },
    native:
      '<progress>, kept for screen readers, with a bar or ring drawn the same in every browser',
    forms: 'None',
    keys: [],
    noKeys: 'No keys of its own: it is information, never focused.',
    semantics: [
      ['Role', 'progressbar, from a native <progress> in the shadow root'],
      ['Name', 'The visible label (label slot or attribute; hide-label hides it), else “Loading”'],
      ['Value', 'value within 0–max; value-text read instead of a percentage'],
      [
        'Indeterminate',
        'No value: no amount is read, and the bar sweeps (or fades, with reduced motion)',
      ],
    ],
    preview: null,
  },
  {
    name: 'link',
    title: 'Link',
    group: 'Navigation',
    aliases: ['anchor', 'hyperlink'],
    related: [
      {
        name: 'button',
        rel: 'alternative',
        when: 'Button when it runs an action instead of going somewhere',
      },
    ],
    summary:
      'Wraps your own link and adds hints for new tabs, other sites, and downloads, plus a current-page mark.',
    pattern: { name: 'Link', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/link/' },
    native: 'Your own <a href>, kept as written; aria-current and a hidden hint added inside it',
    forms: 'None',
    keys: [],
    noKeys: 'No keys of its own: the link is an ordinary link (Tab, Enter, the context menu).',
    semantics: [
      ['Role', 'Your native link, in the page’s own markup and its links list'],
      ['Name', 'The link text, plus a hidden hint: “(opens in a new tab)”, “(download)”…'],
      ['Current page', 'aria-current from current, or automatic with current="auto"'],
      ['Icons', 'Drawn inside the link, never read'],
    ],
    preview: null,
  },
  {
    name: 'breadcrumb',
    title: 'Breadcrumb',
    group: 'Navigation',
    aliases: ['breadcrumbs', 'breadcrumb trail'],
    related: [
      {
        name: 'link',
        rel: 'pairs-with',
        note: 'Links in the page use the same focus and visited styles',
      },
    ],
    summary: 'The trail of links to the pages above the current one.',
    pattern: { name: 'Breadcrumb', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/' },
    native: '<nav>, <ol>, <li>, and <a>, which it puts together',
    forms: 'None',
    keys: [],
    noKeys: 'No keys of its own: each item’s link is an ordinary link in the Tab order.',
    semantics: [
      ['Landmark', 'navigation, named “Breadcrumb” (or label)'],
      ['Structure', 'An ordered list, one item per crumb'],
      ['Current page', 'aria-current="page" on the item marked current, or the last one'],
      ['Separators', 'Drawn shapes, never read'],
    ],
    preview: null,
  },
  {
    name: 'card',
    title: 'Card',
    group: 'Content',
    aliases: ['tile', 'panel'],
    related: [],
    summary:
      'A box for a heading, an image, a description, and actions. The heading and its link are your own markup.',
    pattern: {
      name: 'None (its link follows Link)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/link/',
    },
    native: '<section> or <article> with a heading',
    forms: 'None',
    keys: [
      [['Tab'], 'Moves through your heading link, body links, then actions, in that order'],
      [['Enter'], 'On the heading link: follows it'],
    ],
    semantics: [
      ['Role', 'None by default; article when article is set, through ElementInternals'],
      ['Name', 'With article: the card’s first heading'],
      ['Heading and link', 'Yours, in the light DOM, with their native semantics'],
      ['Reading order', 'Heading, media, body, actions, whatever the source order'],
    ],
    preview: null,
  },
  {
    name: 'feed',
    title: 'Feed',
    group: 'Content',
    aliases: ['infinite scroll', 'activity feed', 'stream'],
    related: [
      { name: 'card', rel: 'composes', note: 'Each article is a card' },
      {
        name: 'pagination',
        rel: 'alternative',
        when: 'Pagination when people need to reach a given page',
      },
    ],
    summary: 'A stream of card articles that loads more as people read.',
    pattern: { name: 'Feed', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/feed/' },
    native: 'None: a feed of <minnow-card> articles, numbered by the feed',
    forms: 'None',
    keys: [
      [['Page Down'], 'Moves focus to the next article'],
      [['Page Up'], 'Moves focus to the previous article'],
      [['Control', 'End'], 'Moves focus to the first thing after the feed'],
      [['Control', 'Home'], 'Moves focus to the last thing before the feed'],
    ],
    semantics: [
      ['Role', 'feed on the host, through ElementInternals; each card an article'],
      ['Name', 'The labelledby title, or the label property'],
      ['Articles', 'Named by their heading, described by their body, numbered n of the set size'],
      ['Busy', 'aria-busy while updateArticles() adds or removes articles'],
    ],
    preview: null,
  },
  {
    name: 'carousel',
    title: 'Carousel',
    group: 'Content',
    aliases: ['slideshow', 'rotator', 'gallery'],
    related: [
      {
        name: 'random-content',
        rel: 'alternative',
        when: 'Random Content to show items in random order, with no picker',
      },
      {
        name: 'comparison',
        rel: 'alternative',
        when: 'Comparison to show two versions of one picture, divided by a handle',
      },
    ],
    summary: 'Slides shown one at a time, with previous, next, dots, and optional rotation.',
    pattern: { name: 'Carousel', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/carousel/' },
    native:
      'None; native buttons in the shadow root, slides with their roles through ElementInternals',
    forms: 'None; minnow-select reports the slide shown',
    keys: [
      [['Tab'], 'Through the rotation button, previous, next, the dots, then the slide'],
      [['Enter', 'Space'], 'Press a button; focus stays on it'],
      [['Right', 'Left'], 'On the dots: the next / previous slide, wrapping'],
      [['Home'], 'On the dots: the first slide'],
      [['End'], 'On the dots: the last slide'],
    ],
    semantics: [
      ['Role', 'region (or group) described as carousel'],
      ['Slides', 'group described as slide (tabpanel with dots), named by label or "2 of 3"'],
      ['Live region', 'polite while not rotating, off while rotating'],
      ['Rotation', 'Stops for focus, pauses for the mouse, starts stopped for reduced motion'],
    ],
    preview: null,
  },
  {
    name: 'table',
    title: 'Table',
    group: 'Data',
    aliases: ['data table', 'sortable table'],
    related: [
      {
        name: 'treegrid',
        rel: 'alternative',
        when: 'Treegrid when rows have child rows that expand and collapse',
      },
    ],
    summary: 'A native data table with sortable columns and a scroll area every keyboard can use.',
    pattern: { name: 'Table (sortable)', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/table/' },
    native: 'Your own <table>, kept as written; sort buttons added to th[data-sort]',
    forms: 'None; minnow-sort reports the column and direction',
    keys: [
      [['Tab'], 'To each sort button; to the scroll area while it scrolls'],
      [['Enter', 'Space'], 'On a sort button: sort by that column; again, reverse'],
      [['Up', 'Down', 'Left', 'Right'], 'In the focused scroll area: scroll the table'],
    ],
    semantics: [
      ['Role', 'Native table, rows, column and row headers, cells'],
      ['Name', 'The caption (or aria-label on the table); it names the scroll area too'],
      ['Sort', 'aria-sort on the sorted column only; a button in each sortable header'],
      ['Status', 'A polite status after each sort: "Sorted by Age, ascending"'],
    ],
    preview: null,
  },
  {
    name: 'treeview',
    tag: 'minnow-tree',
    title: 'Tree view',
    group: 'Data',
    aliases: ['tree', 'file tree', 'nested list'],
    related: [
      {
        name: 'treegrid',
        rel: 'alternative',
        when: 'Treegrid when each item has several columns of data',
      },
    ],
    summary: 'A hierarchy of items whose branches open and close, with optional selection.',
    pattern: { name: 'Tree View', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/treeview/' },
    native: 'None; tree and treeitem roles through ElementInternals, children in a shadow group',
    forms: 'None; minnow-select and minnow-activate report the item',
    keys: [
      [['Up', 'Down'], 'Previous / next visible item'],
      [['Right'], 'Opens a closed branch, then moves to its first child'],
      [['Left'], 'Closes an open branch, then moves to the parent'],
      [['Home', 'End'], 'First / last visible item'],
      [['Enter'], 'Opens or closes a branch; activates an item without children'],
      [['Space'], 'Selects (or toggles, with multiple selection)'],
      [['A–Z'], 'Jumps to the next visible item that matches what you type'],
      [['*'], 'Opens every closed branch at this level'],
    ],
    semantics: [
      ['Role', 'tree of treeitems; each branch’s children in a group'],
      ['Name', 'The tree: labelledby a heading, or label. Each item: its own text only'],
      ['State', 'Expanded on branches only; selected when selectable; disabled; busy'],
      ['Position', 'Level, position, and set size declared on every item'],
    ],
    preview: null,
  },
  {
    name: 'treegrid',
    title: 'Treegrid',
    group: 'Data',
    aliases: ['tree table', 'expandable table', 'nested rows'],
    related: [
      { name: 'table', rel: 'alternative', when: 'Table when rows don’t nest' },
      {
        name: 'treeview',
        rel: 'alternative',
        when: 'Tree view for a single column of nested items',
      },
    ],
    summary:
      'Rows of cells where any row opens to show child rows, with links and buttons in cells.',
    pattern: { name: 'Treegrid', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/' },
    native:
      'None; treegrid and cell roles through ElementInternals, each row role on a shadow element',
    forms: 'None; minnow-select and minnow-activate report the row',
    keys: [
      [['Up', 'Down'], 'Previous / next visible row, or the same column in it'],
      [['Right'], 'Opens a closed row, then moves into its cells, then along them'],
      [['Left'], 'Back along the cells, to the row, then closes it, then to the parent row'],
      [['Home', 'End'], 'First / last row; on a cell, first / last cell in the row'],
      [['Page Up', 'Page Down'], 'A screenful of rows up / down'],
      [['Enter'], 'Opens or closes a row; activates a row without children'],
      [['Space'], 'Selects (or toggles, with multiple selection)'],
      [['Tab'], 'Through the focused row’s links and buttons, then out'],
    ],
    semantics: [
      ['Role', 'treegrid of rows; gridcell, columnheader, and rowheader cells'],
      ['Name', 'The treegrid: labelledby a heading, or label. Each row: its cells’ text'],
      ['State', 'Expanded on rows with children only; selected when selectable; disabled; busy'],
      ['Position', 'Level, position, and set size declared on every row'],
    ],
    preview: null,
  },
  {
    name: 'window-splitter',
    title: 'Window Splitter',
    group: 'Content',
    aliases: ['splitter', 'resizable panes', 'split view', 'resizer'],
    related: [
      {
        name: 'treeview',
        rel: 'pairs-with',
        note: 'A tree in one pane and what it opens in the other',
      },
    ],
    summary: 'Two panes with a splitter between them that people move to resize them.',
    pattern: {
      name: 'Window Splitter',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/',
    },
    native: 'No native element: a focusable separator in the shadow root, between two pane slots',
    forms: 'None; it has no form value',
    keys: [
      [['Left', 'Right'], 'Move a vertical splitter (side-by-side panes) by step'],
      [['Up', 'Down'], 'Move a horizontal splitter (stacked panes) by step'],
      [['Home'], "The primary pane's smallest size"],
      [['End'], "The primary pane's largest size"],
      [['Enter'], 'Collapses the primary pane; again, restores it'],
    ],
    semantics: [
      ['Role', 'separator, focusable, with aria-orientation'],
      ['Name', 'The primary pane’s heading (labelledby), or the label attribute'],
      ['Value', 'The primary pane’s size in percent; 0 when collapsed; valueFormatter words'],
      ['Controls', 'The primary pane, by element reflection'],
    ],
    preview: null,
  },
  {
    name: 'comparison',
    title: 'Comparison',
    group: 'Content',
    aliases: ['before and after', 'image comparison', 'image compare slider'],
    related: [
      {
        name: 'carousel',
        rel: 'alternative',
        when: 'Carousel to show several pictures one at a time',
      },
    ],
    summary: 'Two versions of a picture in one frame, with a divider people move between them.',
    pattern: {
      name: 'Slider (no comparison pattern)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/',
    },
    native: 'A native <input type="range"> over the whole frame, in the shadow root',
    forms: 'None; it has no form value',
    keys: [
      [['Left', 'Right'], 'Move the divider left or right, the way the arrow points'],
      [['Up', 'Down'], 'Stacked: move the divider up or down. Side by side: +1 and −1'],
      [['Home'], 'Position 0: only the after version shows'],
      [['End'], 'Position 100: only the before version shows'],
      [['Page Up', 'Page Down'], '+10 and −10'],
    ],
    semantics: [
      ['Role', 'slider (a native range), with aria-orientation when stacked'],
      ['Name', 'The label attribute, else “Comparison divider”'],
      ['Value', 'The position, 0 to 100, read as “Before 60%, After 40%” from the captions'],
      ['Versions', 'The author’s pictures, with their own alt text, both always in the tree'],
    ],
    preview: null,
  },
  {
    name: 'random-content',
    title: 'Random Content',
    group: 'Content',
    aliases: ['rotating content', 'random banner'],
    related: [
      {
        name: 'carousel',
        rel: 'alternative',
        when: 'Carousel when people should be able to go to each item',
      },
    ],
    summary: 'One or more of its children, chosen at random, with optional timed rotation.',
    pattern: {
      name: 'None (rotation follows Carousel)',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/carousel/',
    },
    native: 'None; the chosen children are assigned to a slot, the rest are not rendered',
    forms: 'None; minnow-select reports the first choice and each rotation step',
    keys: [[['Tab'], 'Through the shown items’ controls only; the others are skipped']],
    semantics: [
      ['Role', 'None of its own; each item keeps its own semantics'],
      ['Unshown items', 'Not in the accessibility tree, the Tab order, or find-in-page'],
      ['Rotation', 'Pauses for focus and the mouse, starts paused for reduced motion'],
      ['Pause control', 'Your page’s own button, next to the element (WCAG 2.2.2)'],
    ],
    preview: null,
  },
  {
    name: 'tag',
    title: 'Tag',
    group: 'Indicators',
    aliases: ['chip', 'pill', 'token', 'removable label'],
    related: [
      {
        name: 'badge',
        rel: 'alternative',
        when: 'Badge for a status or count that isn’t removable or interactive',
      },
    ],
    summary:
      'A short label with an optional remove button. Tags sit in a named list, and removing one moves focus to the next tag.',
    pattern: {
      name: 'None; the Button pattern for the remove control',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/',
    },
    native: 'A native <button> for each remove control; the group is a list',
    forms: 'None; minnow-remove tells your page which tag to remove',
    keys: [
      [['Tab'], 'Moves through the remove buttons; fixed and disabled tags are skipped'],
      [['Enter'], 'On a remove button: fires minnow-remove, and focus moves once the tag is gone'],
      [['Space'], 'The same as Enter'],
    ],
    semantics: [
      ['Role', 'list for the group, listitem for each tag in it; none for a tag on its own'],
      ['Name', 'The group: its label or aria-labelledby. Remove buttons: “Remove Color: red”'],
      ['Disabled', 'The remove button leaves the Tab order, like a native button'],
      [
        'Changes',
        'Focus moves to the next remove button, else the previous, else the group; “Color: red removed” announced politely',
      ],
    ],
    preview:
      '<minnow-tag-group label="Filters"><minnow-tag removable>Color: red</minnow-tag><minnow-tag removable variant="info">Size: M</minnow-tag></minnow-tag-group>',
  },
  {
    name: 'badge',
    title: 'Badge',
    group: 'Indicators',
    aliases: ['count', 'dot', 'status label', 'notification count'],
    related: [
      { name: 'tag', rel: 'alternative', when: 'Tag for a label people can remove or act on' },
    ],
    summary:
      'A small label for a count or short status. Screen readers read it as part of the element it’s in.',
    pattern: {
      name: 'None (status text that isn’t color alone)',
      url: 'https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html',
    },
    native: 'None; a <span> is the baseline',
    forms: 'None; it has no value',
    keys: [[['Tab'], 'Never stops on a badge; it isn’t focusable']],
    semantics: [
      ['Role', 'None; its text becomes part of the button, heading, or cell it’s in'],
      ['Name', 'The label attribute, read instead of what’s shown (“125 unread” for “99+”)'],
      ['Dot', 'Shows no text; its content or label is read'],
      ['Changes', 'Not announced; the page announces the ones that matter'],
    ],
    preview:
      '<minnow-badge variant="info">Beta</minnow-badge> <minnow-badge variant="danger" solid count="125" label="125 unread"></minnow-badge> <minnow-badge variant="success" dot label="online"></minnow-badge>',
  },
  {
    name: 'avatar',
    title: 'Avatar',
    group: 'Indicators',
    aliases: ['profile picture', 'user image', 'initials'],
    related: [
      {
        name: 'icon',
        rel: 'alternative',
        when: 'Icon for a symbol rather than a person or a group',
      },
      {
        name: 'badge',
        rel: 'pairs-with',
        note: 'A badge in the avatar’s badge slot shows a status',
      },
    ],
    summary:
      'A person’s or team’s picture. Their initials show while it loads or if there’s no picture, and screen readers read the name once either way.',
    pattern: {
      name: 'None (an image with a text alternative)',
      url: 'https://www.w3.org/WAI/tutorials/images/',
    },
    native: '<img>, with a fallback and initials it doesn’t have',
    forms: 'None; it has no value',
    keys: [[['Tab'], 'Never stops on an avatar; it isn’t focusable']],
    semantics: [
      ['Role', 'img when named, on the shadow wrapper; none when decorative'],
      ['Name', 'The label attribute, the same while loading, loaded, or broken'],
      ['Decorative', 'No label: nothing is exposed, so a name written beside it isn’t read twice'],
      ['Badge', 'A slotted badge is read after the name (“Ana Silva, Online”)'],
    ],
    preview:
      '<minnow-avatar label="Ana Silva"></minnow-avatar> <minnow-avatar label="Design team" shape="square"></minnow-avatar> <minnow-avatar label="Bo Li"><minnow-badge slot="badge" dot variant="success" label="Online"></minnow-badge></minnow-avatar>',
  },
  {
    name: 'icon',
    title: 'Icon',
    group: 'Indicators',
    aliases: ['glyph', 'SVG icon', 'symbol'],
    related: [
      {
        name: 'avatar',
        rel: 'alternative',
        when: 'Avatar for a person’s or group’s picture or initials',
      },
      { name: 'button', rel: 'pairs-with', note: 'An icon-only button still needs a label' },
    ],
    summary:
      'A small picture in the text’s size and color: built in, from a file or a library, or your own SVG; decorative unless named.',
    pattern: {
      name: 'None (decorative or named images)',
      url: 'https://www.w3.org/WAI/tutorials/images/decorative/',
    },
    native: 'Inline <svg>, with sizing, mirroring, and loading it doesn’t have',
    forms: 'None; it has no value',
    keys: [[['Tab'], 'Never stops on an icon; it isn’t focusable']],
    semantics: [
      ['Role', 'img when named, on the element itself; none when decorative'],
      ['Name', 'The label attribute; blank counts as none'],
      ['Decorative', 'No label: nothing is exposed, so words beside it aren’t read twice'],
      ['Drawing', 'The SVG inside is always hidden; a slotted SVG needs aria-hidden="true"'],
    ],
    preview:
      '<minnow-icon name="info" style="font-size: 1.5rem"></minnow-icon> <minnow-icon name="warning" style="font-size: 1.5rem"></minnow-icon> <minnow-icon name="chevron-end" style="font-size: 1.5rem"></minnow-icon> <minnow-icon name="download" style="font-size: 1.5rem"></minnow-icon>',
  },
  {
    name: 'pagination',
    title: 'Pagination',
    group: 'Navigation',
    aliases: ['pager', 'page numbers'],
    related: [
      { name: 'feed', rel: 'alternative', when: 'Feed when articles load as people scroll' },
    ],
    summary:
      'Links or buttons for Previous, Next, and nearby pages, with the current page marked. A compact layout fits narrow spaces.',
    pattern: {
      name: 'None; its parts follow Link and Button, in a navigation landmark',
      url: 'https://www.w3.org/WAI/ARIA/apg/patterns/link/',
    },
    native: '<nav>, <ul>, and native <a> or <button> elements, which it puts together',
    forms: 'None; links navigate, and buttons set page and fire minnow-select',
    keys: [
      [
        ['Tab'],
        'Moves through Previous, each page, and Next; the “…” and hidden ends aren’t stops',
      ],
      [['Enter'], 'Follows the link, or chooses the page in button mode'],
      [['Space'], 'Button mode only: chooses the page'],
    ],
    semantics: [
      ['Landmark', 'navigation, named “Pagination” (or label), around a list of pages'],
      ['Names', '“Page 3”, “Previous page”, “Next page”; the visible text is part of each'],
      ['Current page', 'aria-current="page", still a link or button; not shown by color alone'],
      ['Gaps and ends', 'The “…” is hidden; Previous on page 1 and Next on the last aren’t there'],
      [
        'Changes',
        'Button mode: “Page 3 of 20” announced politely; focus moves to the current page if its control goes',
      ],
    ],
    preview:
      '<minnow-pagination page="3" total-pages="20" style="inline-size: 32rem"></minnow-pagination>',
  },
];

/**
 * Planned components, in build order (docs/backlog.md, "Remaining, in order"). Each has status
 * 'planned'. `url` is the APG pattern's page; leave it out when there is no APG pattern, and say
 * what the component follows instead in `pattern`.
 */
export const planned = [
  {
    name: 'scroller',
    title: 'Scroller',
    pattern: 'None: a scroll container you can reach and scroll from the keyboard',
    note: 'Overflowing content in a named, focusable region, with fading edges where there is more',
  },
  {
    name: 'format-number',
    title: 'Format Number',
    pattern: 'None: plain text, formatted for the page’s language',
    note: 'A number, currency, percent, or unit, formatted for the page’s language',
  },
  {
    name: 'format-date',
    title: 'Format Date',
    pattern: 'None: wraps a native <time>',
    note: 'A date or time in the page’s language and a chosen time zone',
  },
  {
    name: 'relative-time',
    title: 'Relative Time',
    pattern: 'None: wraps a native <time>',
    note: 'Times such as “3 minutes ago”, kept current and never announced',
  },
  {
    name: 'error-summary',
    title: 'Error Summary',
    pattern: 'Link',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/link/',
    note: 'After a failed submit, a list of the fields to fix, each linked to its field',
  },
  {
    name: 'calendar',
    title: 'Calendar',
    pattern: 'Date Picker Dialog (its grid)',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/',
    note: 'A month grid for choosing a date, on the page or inside Date Picker',
  },
  {
    name: 'date-picker',
    title: 'Date Picker',
    pattern: 'Date Picker Dialog',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/',
    note: 'A typed date field with Calendar in a popup',
  },
  {
    name: 'time-picker',
    title: 'Time Picker',
    pattern: 'Combobox',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
    note: 'A time of day, typed or chosen from a list of times',
  },
  {
    name: 'steps',
    title: 'Steps',
    pattern: 'Breadcrumb (its current-step model)',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/',
    note: 'Where you are in a multi-step process, with completed steps to go back to',
  },
  {
    name: 'color-picker',
    title: 'Color Picker',
    pattern: 'Slider (for its parts)',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/',
    note: 'A color with transparency, typed or picked, the same in every browser',
  },
  {
    name: 'timeline',
    title: 'Timeline',
    pattern: 'None: an ordered list of dated events',
    note: 'Dated events in order, each with its status in words',
  },
  {
    name: 'data-grid',
    title: 'Data Grid',
    pattern: 'Grid (data grid)',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/grid/',
    note: 'Rows and cells to move through, select, and edit, for large data',
  },
];

export const byName = Object.fromEntries(components.map((c) => [c.name, c]));

/** Built components in sidebar order: by group, then sub-heading, then their order above. */
export const ordered = groups.flatMap((g) => {
  const inGroup = components.filter((c) => c.group === g);
  const subs = subgroups[g];
  return subs ? subs.flatMap((sg) => inGroup.filter((c) => c.subgroup === sg)) : inGroup;
});
