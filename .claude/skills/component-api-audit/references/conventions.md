# Naming and API conventions

Condensed from CLAUDE.md sections 2, 4, and 6. When this file and CLAUDE.md disagree, CLAUDE.md
wins; update this file.

## Names

| Thing            | Pattern                                                                | Example                               |
| ---------------- | ---------------------------------------------------------------------- | ------------------------------------- |
| Element          | `minnow-<component>`                                                   | `minnow-button`                       |
| Class            | `Minnow<Component>`                                                    | `MinnowButton`                        |
| Sub-element      | `minnow-<parent>-<child>` (shared ones drop the parent; see CLAUDE.md) | `minnow-tab-panel`                    |
| Attribute        | kebab-case; mirror the native name where one exists                    | `start-label`, `disabled`             |
| Custom event     | `minnow-<verb>`; cancelable "before" event `minnow-before-<verb>`      | `minnow-toggle`, `minnow-before-open` |
| Component token  | `--minnow-<component>-<property>[-<state>]`                            | `--minnow-button-bg-hover`            |
| Private property | `--_minnow-<component>-<group>-<name>`                                 | `--_minnow-button-tone-bg`            |
| Part             | lowercase, root always `base`                                          | `base`, `label`, `start`              |
| Custom state     | lowercase word                                                         | `:state(checked)`                     |
| Enum type        | `const` array plus derived union, both exported                        | `BUTTON_SIZES`, `MinnowButtonSize`    |

## Attribute and property patterns

| Kind                                | Declaration                                                                              | Reflect?                                         | Default                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------- |
| Boolean state used in styling       | `@property({ type: Boolean, reflect: true })`                                            | Yes                                              | `false` (never default a boolean attribute to `true`)                           |
| Native-mirrored primitive           | `@property({ reflect: true })`                                                           | Yes if native reflects (`type`, `name`, `value`) | Native default unless a decision says otherwise (Button's `type` is `'button'`) |
| Appearance enum (`variant`, `size`) | `@property({ reflect: true, converter: variantConverter(tag, VALUES, fallback, attr) })` | Yes (styling)                                    | The unattributed base style                                                     |
| Accessible-name string (`label`)    | `@property() label?: string`                                                             | No                                               | `undefined`                                                                     |
| Override for a built-in term        | `@property({ attribute: 'copied-label' }) copiedLabel?: string`                          | No                                               | `undefined` (reads the locale term)                                             |
| Number                              | `@property({ type: Number, reflect: true })`                                             | Only if native reflects                          | Native default                                                                  |
| Object, array, element reference    | `@property({ attribute: false })`                                                        | Never (no attribute)                             | `[]` / `undefined`                                                              |
| Read-only state                     | `get form()` returning from `internals`                                                  | n/a                                              | n/a                                                                             |
| Internal render state               | `@state() private`                                                                       | n/a                                              | n/a                                                                             |

Rules behind the table:

- Reflect only when styling needs the attribute or native HTML reflects it. Reflection writes to
  the author's markup, so each reflected property should earn it.
- A reflected property's initial value is `undefined`, not `null`, or Lit rewrites the
  author's attribute (`value="2.50"` became `"2.5"` in Spinbutton).
- An enum attribute with an unknown value reads as the default and warns once per page through
  `src/internal/variant.ts`; it never throws.
- Aliases (Button's `small` for `s`) are allowed only by an approved decision; every alias is
  one more value to document, style, and test.
- `variant` is appearance only. Anything that changes behavior, semantics, or API is its own
  attribute. One attribute per axis unless CLAUDE.md records an exception.
- No `size` attribute except where CLAUDE.md records one (Button). Size otherwise comes from
  tokens.
- Content that could be markup is a slot, not a prop, except labels and hints, which take both
  a string attribute and a slot (the slot wins; the attribute is the slot's fallback text).
- Every string the component shows or announces is a locale term with a per-element override
  property (`src/internal/localize.ts`).

## Events

| Event                                         | Shape                                                                    | When                                             |
| --------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------ |
| Native composed (`click`, `focus`, `keydown`) | pass through                                                             | never re-emit                                    |
| `minnow-<verb>`                               | `CustomEvent`, `bubbles: true, composed: true`, `detail` holds the state | user action only; never for code changes         |
| `minnow-before-<verb>`                        | as above, `cancelable: true`                                             | before a user-driven change that a page may veto |
| Native-shaped `input` / `change`              | `Event`; `input` bubbles and composes, `change` bubbles only             | form controls without an inner native control    |
| Timed action the user controls                | same event, `cause` in `detail`                                          | Carousel's rotation                              |

Dispatch from a module-level function and document with `@fires {CustomEvent<Detail>} name`.
When an event name already exists in `HTMLElementEventMap` with another detail type, export the
detail type only (section 5, event typing).

## Defaults that match the platform

A component should behave like the native element it stands in for, unless a decision in the
spec says otherwise:

- `preventDefault()` on the triggering event cancels the component's action.
- `el.click()` on the host activates it.
- `<label for>` focuses and activates it.
- `el.focus()` reaches the main control (`delegatesFocus`, main control first in the shadow root).
- A disabled `<fieldset>` disables it.
