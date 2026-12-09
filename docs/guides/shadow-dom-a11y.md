# Shadow DOM and accessibility

This guide expands CLAUDE.md sections 3 and 5. It does not override them. If anything here
seems to conflict with CLAUDE.md, CLAUDE.md wins: flag the conflict instead of picking a side.

Browser support statements marked **verify** were not confirmed when this guide was written
(2026-11-11). Check them against MDN / browser-compat-data and record the result in the
component's `<name>.spec.md` before relying on them.

## 1. Why IDREFs cannot cross shadow boundaries

ARIA relationship attributes (`aria-labelledby`, `aria-describedby`, `aria-controls`,
`aria-activedescendant`, ...) and `<label for>` take ID strings. An ID is only looked up in
the tree that contains the referencing element: the document, or one shadow root. Each shadow
root is its own ID scope, so an ID in the page is invisible from inside a shadow root, and an
ID inside a shadow root is invisible from the page.

> "Attribute element `id` references are only in-scope for target elements declared in the
> same DOM or shadow DOM as the element."
> — MDN, [Reflected attributes](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Reflected_attributes#element_id_reference_scope)

```html
<label for="agree">I agree</label>
<minnow-checkbox id="agree"></minnow-checkbox>
<!-- The label targets the host. The <input> inside the shadow root has no id in the page's
     scope, so the label's text is not computed as the input's accessible name. -->
```

The relationship silently fails: no error is thrown, and the accessibility tree just lacks the
name, description, or controlled element. That is why section 3.3 requires IDREF-linked
elements to be in the same tree, and why every component spec must state where each
relationship lives.

The long-term platform fix is **Reference Target**, which lets a shadow root name the internal
element that receives references to its host (including `<label for>`). See the
[WICG explainer](https://github.com/WICG/webcomponents/blob/gh-pages/proposals/reference-target-explainer.md).
As of Nolan Lawson's May 2025 update to
[Shadow DOM and accessibility: the trouble with ARIA](https://nolanlawson.com/2022/11/28/shadow-dom-and-accessibility-the-trouble-with-aria/)
it had not shipped unflagged in any browser. **Verify** current status; do not depend on it.

## 2. The semantics placement rule

From section 3.3. Decide per element, and record the decision in `<name>.spec.md`.

### Branch A: a native element exists, so render it in the shadow root

Example: `minnow-button` renders a native `<button>`. The browser supplies role, focus,
keyboard activation, and disabled behavior. The host forwards the accessible name to it.

```ts
@customElement('minnow-button')
export class MinnowButton extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  /** Accessible name when the button has no visible text (icon-only). @attr label */
  @property() label?: string;
  @property({ type: Boolean, reflect: true }) disabled = false;

  render() {
    return html`
      <button part="base" ?disabled=${this.disabled} aria-label=${this.label ?? nothing}>
        <slot name="start"></slot><slot></slot><slot name="end"></slot>
      </button>
    `;
  }
}
```

- Slotted text names the inner `<button>`: slotted nodes count as its content for name computation.
- `label` is the string fallback from the section 5 "All" row for icon-only buttons.
- `aria-label` here sits on the _shadow_ `<button>`, not on the host, so it does not break the rule.

Checkbox also follows Branch A (see section 5 row below).

### Branch B: no native element, so put role and states on the host with `ElementInternals`

Example: `minnow-switch`. HTML has no cross-browser switch element, so the host itself is the
switch.

```ts
@customElement('minnow-switch')
export class MinnowSwitch extends LitElement {
  static formAssociated = true;
  private internals = this.attachInternals();

  @property({ type: Boolean, reflect: true }) checked = false;
  @property({ type: Boolean, reflect: true }) disabled = false;

  constructor() {
    super();
    this.internals.role = 'switch';
  }

  updated() {
    this.internals.ariaChecked = String(this.checked);
    this.internals.ariaDisabled = String(this.disabled);
    this.internals.setFormValue(this.checked ? 'on' : null);
  }

  render() {
    return html`<span part="base"><span part="thumb"></span></span><slot></slot>`;
  }
}
```

No `role` or `aria-*` attribute ever appears on `<minnow-switch>` in the DOM. Values set through
`ElementInternals` are the element's _default_ semantics; an author who writes their own
`aria-*` attribute on the host can still override them, which is intended.

Note: in Branch B we own the whole behavior: focusability (`tabindex` management), keyboard
(Space toggles per the APG Switch pattern), and forced-colors styling (see `docs/guides/theming.md`
section 6, because browsers do not apply native system colors to ARIA roles).

## 3. Using `ElementInternals` for role and states

`attachInternals()` returns an object that implements `ARIAMixin`: every ARIA attribute has a
property (`role`, `ariaChecked`, `ariaExpanded`, `ariaSelected`, `ariaDisabled`, `ariaLabel`,
...). Rules for Minnow:

1. Call `attachInternals()` once, in a field initializer or the constructor, and keep it
   private. Shared logic belongs in a controller in `src/internal/`.
2. Set `internals.role` once, in the constructor. Role does not change at runtime.
3. Set states in `updated()` from properties, so the accessibility tree always mirrors the
   property. ARIA states are strings: `String(this.checked)`, or `'mixed'` for indeterminate.
4. Pair visual state with `internals.states` so CSS can use `:state(...)`
   (see `docs/guides/theming.md` section 4).
5. For form-associated components, the same object provides `setFormValue`, `setValidity`,
   `form`, and `labels` (CLAUDE.md section 6, "Forms").
6. Do not use `internals` on a component that renders a native element (Branch A) to add a
   role to the host as well; that would produce two nested controls.

Support: `attachInternals()` and ARIA properties on `ElementInternals` are available in current
Chrome, Edge, Firefox, and Safari. **Verify** the minimum versions against the browser
targets in CLAUDE.md section 2.

## 4. ARIA element reflection

Element reflection replaces ID strings with element references:

```ts
tab.internals.ariaControlsElements = [panel]; // instead of aria-controls="panel-1"
panel.internals.ariaLabelledByElements = [tab]; // instead of aria-labelledby="tab-1"
button.ariaDescribedByElements = [hint]; // on a plain Element too
```

Properties: `ariaActiveDescendantElement`, `ariaControlsElements`, `ariaDescribedByElements`,
`ariaDetailsElements`, `ariaErrorMessageElements`, `ariaFlowToElements`,
`ariaLabelledByElements`, `ariaOwnsElements`. They exist on `Element` and on
`ElementInternals`. No IDs are required.

**Scope rule.** A reference may point to an element in the same tree **or any ancestor tree**,
never into a descendant or sibling shadow root:

> "To be in scope a target element must be in the same DOM as the referencing element, or a
> parent DOM. Elements in other DOMs, including shadow DOMs that are children or peers of the
> referring DOM, are out of scope."
> — MDN, [Reflected element reference scope](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Reflected_attributes#reflected_element_reference_scope)

| From                     | To                               | Works?               |
| ------------------------ | -------------------------------- | -------------------- |
| Light DOM element        | Light DOM element                | Yes                  |
| Element in a shadow root | Light DOM (or any ancestor tree) | Yes                  |
| Light DOM element        | Element inside a shadow root     | No, silently dropped |
| Element in shadow root A | Element in sibling shadow root B | No                   |

So design relationships to point _outward_ (shadow → light) or _sideways within one tree_.

**Browser support.**

- `ElementInternals.ariaControlsElements` and `ElementInternals.ariaLabelledByElements` are
  marked **Baseline 2025 (newly available)** by MDN
  ([1](https://developer.mozilla.org/en-US/docs/Web/API/ElementInternals/ariaControlsElements),
  [2](https://developer.mozilla.org/en-US/docs/Web/API/ElementInternals/ariaLabelledByElements)):
  "Since April 2025, this feature works across the latest devices and browser versions."
  Exact per-browser versions: **verify**.
- The other properties, and the `Element` (non-internals) versions: assumed to share that
  Baseline status but not checked. **Verify** each one you use.
- Screen reader support for reflected relationships is separate from API support. Record it
  in the section 3.7 matrix for every component that uses reflection.

Set reflection from the shared controller (section 5, "All" row) so feature detection and
re-linking on slot changes live in one place.

## 5. Worked mitigations for the CLAUDE.md section 5 table

### All: IDREFs cannot cross shadow boundaries

1. Apply the placement rule so most relationships are inside one tree.
2. For the rest, a shared controller in `src/internal/` sets element reflection and re-runs on
   `slotchange` and when the referenced element changes.
3. Offer a string prop (`label`) as a fallback name source when no reference is possible.

```ts
// src/internal/aria-relation-controller.ts (sketch)
export class AriaRelationController implements ReactiveController {
  constructor(
    private host: ReactiveControllerHost & HTMLElement,
    private apply: () => void, // sets e.g. internals.ariaControlsElements
  ) {
    host.addController(this);
  }
  hostConnected() {
    this.apply();
  }
  hostUpdated() {
    this.apply();
  }
}
```

### Button: shadow `<button>` cannot submit the host's form

The inner `<button>` belongs to the shadow root, which has no `<form>`. The host is
form-associated and performs the action itself:

```ts
private onClick() {
  if (this.disabled) return;
  const form = this.internals.form;
  if (!form) return;
  if (this.type === 'submit') form.requestSubmit();
  if (this.type === 'reset') form.reset();
}
```

`requestSubmit()` runs constraint validation and fires `submit`, like a native submit button.
Implicit submission (Enter in a text field) only finds native submit buttons, so Minnow
text-entry components handle Enter themselves and call `form.requestSubmit()`. To pass the
submitter, a native `requestSubmit(submitter)` requires a native submit button in the form;
passing a custom element throws. **Verify** whether any submitter information is needed and
document the limitation in the Button spec.

### Checkbox: label association and form participation (Branch A)

Following section 3.3 and the section 5 row:

```ts
render() {
  return html`
    <label part="base">
      <input
        part="input"
        type="checkbox"
        .checked=${live(this.checked)}
        .indeterminate=${this.indeterminate}
        ?disabled=${this.disabled}
        aria-label=${this.label ?? nothing}
        @change=${this.onChange}
      />
      <span part="control"></span>
      <span part="label"><slot></slot></span>
    </label>
  `;
}
```

- **Primary name:** slotted text inside the shadow `<label>` (same tree as the input).
  This is the pattern used by Shoelace `sl-checkbox`
  ([source](https://github.com/shoelace-style/shoelace/blob/next/src/components/checkbox/checkbox.component.ts)).
- **Form:** host has `static formAssociated = true` and calls `setFormValue`; Material Web
  `md-checkbox` uses the same split of native input plus form-associated host
  ([source](https://github.com/material-components/material-web/blob/main/checkbox/internal/checkbox.ts)).
- **External `<label for>`:** form-associated custom elements are labelable
  ([HTML spec](https://html.spec.whatwg.org/multipage/forms.html#category-label)), so the
  label focuses and activates the host. Its text does not become the inner input's name until
  Reference Target ships. Document this in the docs page ("put label text in the default
  slot") and record what each screen reader announces.
- **`delegatesFocus: true`** so focusing the host focuses the input.
- **Host `aria-label`:** an author-supplied `aria-label` on a host with no role may be flagged
  by axe or ignored by assistive technology (**verify**). Prefer the `label` prop, which is
  forwarded to the inner input as above.

### Switch: no cross-browser native switch (Branch B)

Use the Branch B example in section 2 of this guide, plus:

- Form-associated, sharing the checkbox form mixin.
- `<label for>` targets the host, which is itself the switch, so the label can name it.
  Whether each browser computes that name for a host with an internals role: **verify** in
  every engine and screen reader.
- WebKit has added a `switch` attribute for `<input type="checkbox">`. Status and support in
  other engines: **verify** before reconsidering Branch A.

### Tabs and Accordion: `aria-controls` / `aria-labelledby` between tab and panel

**Tabs.** `minnow-tab` and `minnow-tab-panel` are light-DOM siblings, each with a host role
(`tab`, `tabpanel`). The parent `minnow-tabs` (host role `tablist`) links them by element
reflection; both ends are in the same tree, so they are in scope. No IDs.

```ts
// in minnow-tabs, after slotchange
tabs.forEach((tab, i) => {
  const panel = panels[i];
  tab.internals.ariaControlsElements = [panel];
  panel.internals.ariaLabelledByElements = [tab];
});
```

The `internals` object is private to each element; expose a package-internal method
(e.g. `_linkPanel(panel)`) rather than a public property. The APG Tabs pattern states both
relationships ([source](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)).

**Accordion.** Per the APG Accordion pattern, each header contains a button with
`aria-expanded` and `aria-controls`
([source](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)). A native `<button>` exists, so
it renders in the header's shadow root (Branch A). Its panel is in the light DOM, an ancestor
tree, so `button.ariaControlsElements = [panel]` is in scope.

The reverse link (panel `role="region"` labeled by the button) points into a shadow root and
is out of scope. APG marks the `region` role and its label as optional, so the default is to
omit them. If a product needs regions, the candidate is labeling the panel with the header
_host_; whether name computation follows that into the host's shadow content is unverified,
so it must be tested in every engine and screen reader first (**verify**).

### Dialog: focus trap, inertness, naming from slotted heading

- Render a native `<dialog>` in the shadow root and open it with `showModal()`. This gives
  top-layer rendering, makes the rest of the page inert, and handles Esc via the `cancel`
  event, so Minnow writes no focus trap.
- **Name:** the slotted heading is in the light DOM, an ancestor tree of the shadow
  `<dialog>`, so `dialog.ariaLabelledByElements = [heading]` is in scope. Fall back to the
  `label` prop (`aria-label` on the shadow `<dialog>`) when there is no heading.
- **Initial focus:** native rules choose the first focusable element, which may be slotted.
  Support `autofocus` on slotted content and test it in all three engines, because how
  browsers search slotted and shadow content for the initial focus target can differ
  (**verify**).
- **Restore focus:** record `document.activeElement` (resolved through shadow roots, see Menu
  Button) before `showModal()`, and focus it again on `close`.

### Tooltip: `aria-describedby` from trigger to tooltip

The trigger is the author's element; the tooltip is a light-DOM `minnow-tooltip`. The tooltip
owns the relationship through the shared controller:

```ts
trigger.ariaDescribedByElements = [...(trigger.ariaDescribedByElements ?? []), this];
```

- Both are usually in the same tree. If the trigger is inside another component's shadow root,
  the tooltip is in an ancestor tree and still in scope. If the tooltip were inside a shadow
  root and the trigger outside, it would be out of scope: document "tooltip must be in the
  same tree as, or an ancestor tree of, its trigger".
- Remove only our own entry on disconnect; keep the author's other descriptions.
- Show with the Popover API (`popover="manual"`) for top-layer rendering. Popover support is
  broad in current engines; CSS anchor positioning support varies (**verify** both), so keep a
  JS positioning fallback.
- WCAG 1.4.13: dismiss on Esc without moving focus; keep it open while the pointer is over
  the tooltip itself; do not hide it on a timer.

### Menu Button: roving focus across slotted items; `activeElement` retargeting

- Items (`minnow-menu-item`) are light-DOM hosts with `internals.role = 'menuitem'` (Branch B;
  there is no native menu item element). Roving tabindex: the active item has `tabindex="0"`,
  others `-1`. `tabindex` is not an ARIA attribute, so setting it on the host is allowed.
- `document.activeElement` returns the outermost shadow host, not the real focused element.
  The controller walks down:

```ts
export function deepActiveElement(root: Document | ShadowRoot = document): Element | null {
  let el = root.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}
```

- Store the invoker before opening, and return focus to it when the menu closes (CLAUDE.md
  section 3.5).

### Combobox: `aria-activedescendant` from input to options

- `aria-activedescendant` must reference an element in scope. The input and the listbox render
  in the **same shadow root**, so a plain ID works and no reflection is needed.
- Authors provide options as light-DOM data elements; the combobox mirrors them into
  shadow `role="option"` elements with generated IDs. Light-DOM options would be out of scope
  for a shadow input's string `aria-activedescendant`. (Reflection via
  `ariaActiveDescendantElement` toward the light DOM would be in scope, but screen reader
  support for activedescendant is already uneven; mirroring avoids stacking two risks.)
- The extra screen reader matrix in the spec records announcement of the active option,
  selection, and listbox open/close in each pairing.

## 6. Checklist for a new relationship

1. Can the placement rule put both ends in one tree? Do that.
2. Otherwise, does the reference point outward or within one tree? Use element reflection
   from the shared controller.
3. Otherwise, provide a string prop fallback and record the gap in the spec.
4. Add a test that reads the relationship back, and record screen reader results.
5. If this is a new kind of difficulty, add a row to CLAUDE.md section 5 in the same PR.
