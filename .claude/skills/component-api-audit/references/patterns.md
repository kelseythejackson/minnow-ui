# Implementation patterns

Templates for the fixes an audit usually asks for. Replace `example` / `Example` with the
component's name. Each pattern names a component that already uses it; read that one before
copying, since the live code is the source of truth.

## Contents

1. Enumerated appearance attribute (`variant`, `size`)
2. Boolean appearance attribute (`pill`)
3. Event dispatch
4. Honoring `preventDefault()` on the trigger
5. Forwarding `el.click()` to the inner control
6. Form association
7. Accessible name, description, and built-in text
8. Slot state
9. Styling: tokens, private properties, states, forced colors
10. JSDoc block

## 1. Enumerated appearance attribute (Button: `variant`, `size`)

```ts
import { variantConverter } from '../../internal/variant.js';

export const EXAMPLE_VARIANTS = ['default', 'primary', 'danger'] as const;
export type MinnowExampleVariant = (typeof EXAMPLE_VARIANTS)[number];

/** Appearance only: same behavior and semantics in each. An unknown value shows `default`. */
@property({ reflect: true, converter: variantConverter('minnow-example', EXAMPLE_VARIANTS, 'default') })
variant: MinnowExampleVariant = 'default';

// A second enum names its attribute so the warning says which one:
@property({ reflect: true, converter: variantConverter('minnow-example', EXAMPLE_SIZES, 'm', 'size') })
size: MinnowExampleSize = 'm';
```

Re-export both types from `src/index.ts` (`type MinnowExampleVariant`), or `check:types` fails.

```css
/* Base: the default value's private properties. Values set tokens only. */
:host {
  --_minnow-example-tone-bg: var(--minnow-color-neutral-solid-bg);
  --_minnow-example-tone-fg: var(--minnow-color-neutral-solid-fg);
}
:host([variant='danger']) {
  --_minnow-example-tone-bg: var(--minnow-color-danger-solid-bg);
  --_minnow-example-tone-fg: var(--minnow-color-danger-solid-fg);
}
/* Aliases share a block */
:host([size='s']),
:host([size='small']) {
  --_minnow-example-size-block: var(--minnow-size-control-sm);
}
/* Parts read component token, then private property */
[part='base'] {
  background-color: var(--minnow-example-bg, var(--_minnow-example-tone-bg));
}
/* Forced colors come after the variant blocks */
```

A private property that should mean "inherit" at the default is set to `initial`, not
`inherit`: on a custom property, `inherit` takes the parent's custom property, while `initial`
makes the `var()` invalid at computed-value time, so the real property inherits.

## 2. Boolean appearance attribute (Button: `pill`)

```ts
/** Fully rounds the ends. Appearance only. */
@property({ type: Boolean, reflect: true }) pill = false;
```

```css
:host([pill]) [part='base'] {
  border-radius: var(--minnow-radius-full); /* the explicit attribute beats the radius token */
}
```

## 3. Event dispatch (Carousel, Combobox)

```ts
/** Detail of `minnow-example-change`. */
export interface MinnowExampleChangeEventDetail {
  value: string;
}

/** A module function, so the manifest analyzer records a named event (CLAUDE.md section 5). */
function dispatchChange(host: HTMLElement, value: string): void {
  host.dispatchEvent(
    new CustomEvent<MinnowExampleChangeEventDetail>('minnow-change', {
      detail: { value },
      bubbles: true,
      composed: true,
    }),
  );
}
```

Call it from user-action handlers only. Programmatic property changes fire nothing.

## 4. Honoring `preventDefault()` on the trigger (Button, Menu Button)

Problem: an action that runs in the inner element's own `click` listener runs before any page
listener, so a page can't cancel it. Defer it until the click has reached the page:

```ts
private readonly handleClick = (event: MouseEvent): void => {
  let settled = false;
  const settle = (): void => {
    if (settled) return;
    settled = true;
    window.removeEventListener('click', onWindowClick);
    if (!event.defaultPrevented) this.activate();
  };
  const onWindowClick = (e: Event): void => {
    if (e === event) settle();
  };
  window.addEventListener('click', onWindowClick); // synchronous: done when click() returns
  setTimeout(settle); // a stopped click never reaches window; native still acts
};
```

Document the side effects: page `click` listeners now read the state before it changes, and a
`window` listener added after Minnow's runs too late to cancel.

**Caveat: actions that need a user gesture.** Writing to the clipboard, opening a popup, or
entering fullscreen only works during or just after the user's click (transient activation).
The `window` path runs inside the click's dispatch, so it's fine. The `setTimeout` fallback
(a click whose propagation a page stopped) runs after dispatch; Chromium and Firefox still allow
it within their activation window, but Safari may refuse a clipboard write there. For such
actions, either run the action from the fallback only after checking it still has activation
(`navigator.userActivation?.isActive`), and report failure through the component's error state,
or skip the fallback and document that a stopped click doesn't act. Confirm in Safari in Stage 9.

## 5. Forwarding `el.click()` to the inner control (Button, Checkbox)

```ts
override connectedCallback(): void {
  super.connectedCallback();
  // Capture phase, after FormAssociatedMixin's disabled check (registered first in super).
  this.addEventListener('click', this.forwardHostClick, { capture: true });
}

private readonly forwardHostClick = (event: MouseEvent): void => {
  if (event.composedPath()[0] !== this) return; // only clicks aimed at the host itself
  event.stopImmediatePropagation(); // page listeners see the forwarded click once
  this.renderRoot?.querySelector<HTMLElement>('[part="base"]')?.click();
};
```

## 6. Form association (Button, Checkbox, Switch)

```ts
import { FormAssociatedMixin } from '../../internal/form-associated.js'; // actions
import { FormControlMixin } from '../../internal/form-control.js'; // value controls

export class MinnowExample extends FormControlMixin(LitElement) {
  // Provides formAssociated, internals, disabled, name, form, fieldset-disabled (computed in
  // willUpdate), reset/restore hooks, click suppression while disabled, :state(disabled).
}
```

Use `isDisabled` (own or fieldset) for logic, never `disabled` alone. Validity comes from a
hidden native control (`validationTarget()`), anchored to the visible one (`validationAnchor()`).

## 7. Accessible name, description, and built-in text

```ts
/** Accessible name when the visible content isn't enough, e.g. icon-only. */
@property() label?: string;

/** @internal Lets <minnow-tooltip> describe the element with the role. */
[descriptionTarget](): Element | null {
  return this.renderRoot?.querySelector('[part="base"]') ?? null;
}

private readonly localize = new LocalizeController(this);
/** Name of the clear button. Falls back to the `clear` term ("Clear"). */
@property({ attribute: 'clear-label' }) clearLabel?: string;
// render: aria-label=${this.clearLabel ?? this.localize.term('clear')}
```

A host role, when there is no native element, is set once from a module function
(`setSwitchRole(internals)` in Switch), never as a `role` attribute.

## 8. Slot state (Dialog base: `readSlotContent()` in `willUpdate`)

Button sets its state from `slotchange` instead, which is right by first paint only because its
first paint comes after both microtasks (CLAUDE.md section 5, slotted content audit). New
components use the `willUpdate` form:

```ts
@state() private hasStart = false;

protected override willUpdate(changed: PropertyValues<this>): void {
  super.willUpdate(changed);
  this.hasStart = this.querySelector(':scope > [slot="start"]') !== null; // right on first paint
}
// <slot name="start" @slotchange=${() => this.requestUpdate()}>
```

## 9. Styling checklist in code

```css
[part='base'] {
  padding-inline: var(--minnow-example-padding-inline, var(--minnow-space-4)); /* logical */
  border-radius: var(--minnow-example-radius, var(--minnow-radius-control));
}
:host([disabled]) [part='base'] { … }          /* or :state(disabled) */
@media (forced-colors: active) {
  :host { --minnow-example-border-color: ButtonBorder; } /* system colors as token values */
  [part='base'] { box-shadow: none; }                    /* set directly, not via a token */
}
```

Motion reads `--minnow-motion-duration-*`, which reduced motion sets to 0s.

## 10. JSDoc block

```ts
/**
 * One sentence: what it is. Implements the WAI-ARIA APG <Pattern> pattern with <how>.
 *
 * @summary <Name>. Spec: src/components/<name>/<name>.spec.md
 *
 * @slot - Primary content. Main source of the accessible name.
 * @slot start - Leading adornment. Give decorative icons `aria-hidden="true"`.
 *
 * @attr {'default' | 'primary' | 'danger'} variant - Appearance. Default `default`.
 *
 * @fires {CustomEvent<MinnowExampleChangeEventDetail>} minnow-change - The user changed it.
 * @fires {Event} change - After a user change, like the native control.
 *
 * @csspart base - The native `<button>`.
 *
 * @cssprop --minnow-example-bg - Background. Falls back to the variant's `-solid-bg`.
 */
```
