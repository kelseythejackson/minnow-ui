# Text Field, Type Scale, and Variant attribute: implementation plan

**Status:** approved 2026-12-01 (Open question 8 still open, see Reviewer decisions). Phase 1
built 2026-12-01 (section 8).
**Approval:** Kelsey Jackson, 2026-12-01, in chat: "approve as drafted" (each open question's
recommended option; the five conflict resolutions as recommended). Each feature still goes through
the CLAUDE.md section 7 stages, and its API needs a reviewer's approval (Stage 2) before coding.
**Requested:** 2026-12-01, in chat: an implementation plan for a Text Field component, a Type
Scale system, and a Variant attribute mechanism.

## Overview and assumptions

- **Framework:** Lit 3.3, TypeScript strict, open shadow DOM, form-associated custom elements
  through `ElementInternals` (CLAUDE.md section 2). No framework wrappers. Framework typings come
  from `custom-elements.json` (`docs/framework-types.spec.md`).
- **Theming:** three tiers of CSS custom properties, all `--minnow-` prefixed: global (raw
  values), semantic (roles), component (hooks, unset by default). Components read component
  tokens with a semantic fallback. `::part()` comes second; selectors that reach into shadow roots
  are never used (CLAUDE.md section 4, `docs/guides/theming.md`).
- **Utilities:** plain CSS classes `mn-<utility>[--<modifier>][@<bp>]` in `src/utilities/`, with
  breakpoints `sm` 40em, `md` 48em, `lg` 64em, `xl` 80em (`utilities.spec.md`).
- **Starting point.** All three features are partly built already, so this plan covers what is
  missing and doesn't rebuild what exists:

| Feature    | Already in the repository                                                                                                                                                                                                                                                                                                                                 | Missing                                                                                                                                                            |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Text Field | `<minnow-input>` (backlog 15): text, email, url, tel, password, search; label, hint, error; required, minlength, maxlength, pattern, placeholder, readonly, disabled; user-invalid timing; password reveal; search clear; implicit submission. `<minnow-spinbutton>` covers `number`. Shared field code: `TextFieldMixin` in `src/internal/text-field.ts` | Multi-line (Textarea, backlog 31), a character count (Input decision G: "later"), field variants, Stage 9 results (autofill decides the exception)                 |
| Type Scale | Size, line-height, letter-spacing, and weight tokens (`--minnow-font-size-xs`…`3xl`, `--minnow-line-height-*`, `--minnow-letter-spacing-*`, `--minnow-font-weight-*`); utilities `mn-text--*`, `mn-leading--*`, `mn-tracking--*`, `mn-weight--*` with breakpoints; `mn-prose` heading sizes                                                               | **Roles** (display, headline, title, body, label, caption) that bundle the four properties; display sizes; fluid sizes; a rule for which component parts use roles |
| Variant    | One component has a `variant`: Alert (`info`, `success`, `warning`, `danger`), with an unknown value falling back to `info`                                                                                                                                                                                                                               | A library-wide naming rule and vocabulary, a shared converter, typing and docs rules, and an evolution policy; the field variants (outlined, filled, underlined)   |

## Conflicts with CLAUDE.md, flagged before planning

CLAUDE.md says to stop and flag any conflict between a request and its rules. The plan below
resolves each one as recommended, and none is applied until the team decides (see Open
questions).

1. **A new Text Field element would duplicate Input.** Input already does everything the request
   lists except multi-line, character count, and variants. **Recommended:** no
   `<minnow-text-field>`; "Text Field" names the family Input, Textarea, and Spinbutton, which
   share `TextFieldMixin`.
2. **`number` is out of Input's scope** (Input spec, Scope: "Spinbutton owns numeric entry and
   its keys"). **Recommended:** keep it that way; docs send `number` to Spinbutton.
3. **Token names without the `minnow-` prefix** (the request's example `--type-body-md-size`).
   CLAUDE.md sections 2 and 4 require `--minnow-`. **Recommended:**
   `--minnow-type-body-md-font-size`.
4. **Components "inherit font from the page"** (CLAUDE.md section 4). Applying a type scale to
   components overrides that. Input already does so for one property: its field font size
   falls back to `--minnow-font-size-md` (1rem), so iOS Safari doesn't zoom. **Recommended:**
   control text keeps inheriting; only secondary text parts (hint, error, caption-like parts)
   read role tokens. This needs a one-line amendment to section 4 (Open question 4).
5. **Sizes.** Input reviewer decision H chose "one size, like every Minnow component". Combining
   sizes with variants would reverse that. **Recommended:** variants only; sizes stay a token
   matter (`--minnow-input-padding-block`, …). If sizes come later, they get their own `size`
   attribute.

---

## 1. Text Field

### 1.1 Scope

| Request                                 | Covered by                                                   | Work in this plan                           |
| --------------------------------------- | ------------------------------------------------------------ | ------------------------------------------- |
| text, email, password, search, url, tel | `<minnow-input type>`                                        | Field variants (section 3); character count |
| number                                  | `<minnow-spinbutton>`                                        | Field variants                              |
| Multi-line                              | Textarea (backlog 31, not started)                           | New component, through all ten stages       |
| Date, time, file                        | Native elements; Date Picker (46) and File Upload (44) later | None                                        |

### 1.2 States

Every state is already styled once, in `src/internal/text-field.styles.ts` (shared by Input,
Spinbutton, and Combobox), from private `--_*` properties that each component maps from its own
tokens. Variants (section 3) only change those properties, so they never multiply state rules.

| State     | Trigger                                                                  | Shown by                                                                                                             | Exposed as                                                 |
| --------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Default   | —                                                                        | Border `--minnow-input-border-color` → `--minnow-color-border` (3:1)                                                 | —                                                          |
| Hover     | Pointer over the field, on devices that hover; not disabled or read-only | `--minnow-input-border-color-hover` (default: the action color)                                                      | `:hover` on `part="field"` inside `@media (hover: hover)`  |
| Focus     | Focus in the inner `<input>`                                             | The field draws the ring from `--minnow-input-focus-ring-*` (`:has()`), 3:1; Highlight in forced colors              | Focus on the inner input                                   |
| Disabled  | `disabled`, or an ancestor `<fieldset disabled>`                         | `--minnow-input-bg-disabled` / `-fg-disabled`; not focusable; not submitted                                          | `:state(disabled)` (covers the fieldset case)              |
| Read-only | `readonly`                                                               | `--minnow-input-bg-readonly` (raised surface); focusable, selectable, submitted, no hover change                     | `[readonly]` on the host                                   |
| Error     | User-invalid (decision D), or an author's `error` text (shown at once)   | `--minnow-input-border-color-invalid`, error icon (`part="error-icon"`), message (`part="error"`); never color alone | `:state(user-invalid)`; `aria-invalid="true"` on the input |

Textarea adds the same six, plus a resize handle that keeps the 24×24 target size.

### 1.3 Attributes (family-wide)

Existing on Input and Spinbutton unless marked **new**:

| Attribute                                                                                       | Type                                                                                                    | Notes                                                                                                                                            |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `label` / `label` slot                                                                          | string / markup                                                                                         | The visible label, always above the field (no floating label: Input's Deviations). The slot wins when both are set (CLAUDE.md section 6, Labels) |
| `hide-label`                                                                                    | boolean                                                                                                 | Visually hidden, still the accessible name                                                                                                       |
| `hint` / `hint` slot                                                                            | string / markup                                                                                         | "Helper text" in the request. Part of the field's description                                                                                    |
| `error`                                                                                         | string                                                                                                  | Author's message; sets `setCustomValidity`, so the form won't submit while it is set                                                             |
| `placeholder`                                                                                   | string                                                                                                  | Never the name; docs warn it fails 4.5:1 in most designs                                                                                         |
| `value`                                                                                         | string                                                                                                  | Attribute = default value; property = live value, not reflected (decision K)                                                                     |
| `required`, `minlength`, `maxlength`, `pattern`, `readonly`, `disabled`, `name`, `autocomplete` | native types                                                                                            | Forwarded to the inner input; validity through `ElementInternals`                                                                                |
| `show-count` **new**                                                                            | boolean                                                                                                 | Shows "12 / 80" under the field when `maxlength` is set (section 1.6)                                                                            |
| `count-label` **new**                                                                           | string                                                                                                  | Overrides the count's localized term for one element (CLAUDE.md section 6, Built-in text)                                                        |
| `variant` **new**                                                                               | `'outlined' \| 'filled' \| 'underlined'`                                                                | Section 3. Default `outlined`, the current look                                                                                                  |
| Textarea only **new**                                                                           | `rows` (number, default 3), `resize` (`'vertical' \| 'none'`, default `vertical`), `autogrow` (boolean) | `autogrow` uses `field-sizing: content` where supported, else a script fallback (Open question 2)                                                |

### 1.4 Accessibility requirements

No APG pattern exists for a text field; the native element is the reference (CLAUDE.md 3.2).

- **Semantics placement:** branch A. A native `<input>` (or `<textarea>`) in the shadow root
  carries the role (`textbox`, `searchbox` for search), name, description, `required`,
  `readonly`, `disabled`, and `aria-invalid`. Nothing is set on the host.
- **Label association:** a shadow `<label for>` around the label slot, so label and input are in
  one tree. An external `<label for="host">` focuses but doesn't name the input until Reference
  Target ships (CLAUDE.md section 5, Checkbox row); the docs say to use `label`.
- **Description:** `aria-describedby` on the input points at the hint, then the error message,
  then the count (all shadow elements). `aria-errormessage` isn't used (weaker support).
- **Error announcement:** an error under the field is read with the field's description on the
  next focus. On a submit attempt, focus moves to the first invalid field, as for native fields,
  so its error is read. No live region by default. **Open:** errors that arrive later from the
  server while focus is elsewhere (Open question 3).
- **Character count:** announced politely, only after typing pauses (Copy Button's live-region
  rule: clear, then set one frame later), and only within the last 20% of `maxlength` and at
  the limit, so every keystroke isn't read.
- **Keyboard:** native editing keys; Enter follows HTML implicit submission (Input decision I;
  Textarea inserts a newline and never submits); Escape clears a search field when it has text
  (decision F). Textarea: Tab moves focus and never inserts a tab character.
- **Target size and zoom:** field at least `--minnow-target-size-min`; font never below 1rem
  (iOS zoom); reflows at 320 CSS px.
- **Forced colors:** every variant draws a visible boundary in `FieldText` / `ButtonBorder`;
  invalid uses the icon plus a thicker border, not color.

### 1.5 Public API additions

Events stay native-shaped: `input` passes through from the inner control (composed), `change`
is re-dispatched on the host (decision J). No `minnow-` events.

| Kind         | Name                                                                                                                                                 | Applies to                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Attribute    | `variant`, `show-count`, `count-label`                                                                                                               | Input, Textarea; `variant` also on Spinbutton and Combobox |
| Part         | `count`                                                                                                                                              | Input, Textarea                                            |
| Custom state | `:state(at-limit)` when the value length equals `maxlength`                                                                                          | Input, Textarea                                            |
| Tokens       | `--minnow-<field>-count-fg`, `--minnow-<field>-filled-bg`, `--minnow-<field>-underline-width`                                                        | per component; section 3.4 for the variant tokens          |
| Locale term  | `characterCount` → `"{count} of {max} characters"` (screen reader) and `"{count} / {max}"` (visible)                                                 | `src/internal/localize.ts`                                 |
| Textarea     | `minnow-textarea`, class `MinnowTextarea`; slots `label`, `hint`; parts `base`, `label`, `field`, `textarea`, `hint`, `error`, `error-icon`, `count` | new                                                        |

### 1.6 Files and naming

```
src/
  components/textarea/            # new, backlog 31; full ten stages
    textarea.ts                   # MinnowTextarea extends TextFieldMixin(FormControl(LitElement))
    textarea.styles.ts
    textarea.test.ts
    textarea.spec.md              # Stage 1 must name the gap over native <textarea>
    textarea.docs.md
  internal/
    text-field.ts                 # existing; gains the character count controller
    text-field.styles.ts          # existing: shared field CSS for Input, Spinbutton, Combobox;
                                  #   gains the variant token blocks and the count part
    variant.ts                    # new: section 3.2
.changeset/
  textarea.md
  field-variants.md
  input-character-count.md
```

The character count lives in `text-field.ts` so Input and Textarea share it, not as a third copy.

---

## 2. Type Scale

### 2.1 The scale

Roles bundle size, line height, weight, and letter spacing. Sizes at a 16px root; every size is
in `rem`, so it follows the user's text size and 200% zoom.

| Role          | Size (min → max)            | Line height | Weight | Letter spacing | Use                                                    |
| ------------- | --------------------------- | ----------- | ------ | -------------- | ------------------------------------------------------ |
| `display-lg`  | 2.25rem → 3rem (36→48px)    | 1.1         | 600    | tight          | Marketing heroes; once per page                        |
| `display-md`  | 2rem → 2.5rem (32→40px)     | 1.1         | 600    | tight          | Landing sections                                       |
| `headline-lg` | 1.75rem → 2rem (28→32px)    | 1.2         | 600    | tight          | Page title (`h1` in apps)                              |
| `headline-md` | 1.375rem → 1.5rem (22→24px) | 1.2         | 600    | normal         | Section title (`h2`)                                   |
| `headline-sm` | 1.25rem (20px)              | 1.3         | 600    | normal         | Subsection (`h3`)                                      |
| `title-md`    | 1.125rem (18px)             | 1.4         | 600    | normal         | Card and dialog headings (`h4`)                        |
| `title-sm`    | 1rem (16px)                 | 1.4         | 600    | normal         | Small headings, table group headers                    |
| `body-lg`     | 1.125rem (18px)             | 1.5         | 400    | normal         | Long-form reading, lead paragraphs                     |
| `body-md`     | 1rem (16px)                 | 1.5         | 400    | normal         | Default text; field text                               |
| `body-sm`     | 0.875rem (14px)             | 1.5         | 400    | normal         | Dense UIs, hints                                       |
| `label-md`    | 1rem (16px)                 | 1.25        | 600    | normal         | Control and field labels                               |
| `label-sm`    | 0.875rem (14px)             | 1.25        | 600    | normal         | Compact labels, tabs in toolbars                       |
| `caption`     | 0.75rem (12px)              | 1.4         | 400    | wide           | Non-essential metadata only (timestamps); never errors |

Rules: weights resolve through `--minnow-font-weight-normal` / `-strong`, so a theme that changes
weights changes the roles too. `caption` is never used for information a user must read to
complete a task (errors, prices, legal text).

### 2.2 Token structure

Three tiers, as for color:

```css
/* Global: new raw steps only (existing: --minnow-scale-font-12 … -32, leading 120/150/175) */
--minnow-scale-font-22: 1.375rem;
--minnow-scale-font-28: 1.75rem;
--minnow-scale-font-36: 2.25rem;
--minnow-scale-font-40: 2.5rem;
--minnow-scale-font-48: 3rem;
--minnow-scale-leading-110: 1.1;
--minnow-scale-leading-125: 1.25;
--minnow-scale-leading-130: 1.3;
--minnow-scale-leading-140: 1.4;

/* Semantic: one set of four per role, --minnow-type-<role>-<property> */
--minnow-type-body-md-font-size: var(--minnow-font-size-md);
--minnow-type-body-md-line-height: var(--minnow-line-height-normal);
--minnow-type-body-md-font-weight: var(--minnow-font-weight-normal);
--minnow-type-body-md-letter-spacing: var(--minnow-letter-spacing-normal);

/* Component: unset hooks, read with a role fallback (section 2.4) */
font-size: var(--minnow-input-hint-font-size, var(--minnow-type-body-sm-font-size));
```

- Role tokens point at the existing `--minnow-font-size-*` steps where one exists, so the
  current utilities and the roles can't drift apart.
- No `font` shorthand token: the shorthand resets `font-family` and other properties, which
  breaks "inherit the page's font".
- Families stay the page's (`--minnow-font-family-code` stays the only family token).
- 13 roles × 4 properties = 52 semantic tokens. The token reference page (`/theming/tokens/`)
  generates a role table with a live sample of each.

### 2.3 Responsive behavior

**Recommended: fluid sizes for display and headline roles only**, with `clamp()` between a
`rem` minimum and maximum and a `rem + vw` preferred value:

```css
--minnow-type-display-lg-font-size: clamp(
  var(--minnow-scale-font-36),
  1.5rem + 2.5vw,
  var(--minnow-scale-font-48)
);
```

- The preferred value keeps a `rem` term, so text still grows with browser zoom and text size
  (WCAG 1.4.4); `vw` alone would not. Stage 9 checks 200% zoom at 1280px.
- Minimum reached at 40em (`sm`), maximum at 80em (`xl`): the slope is chosen so the ends match
  the utility breakpoints.
- Body, label, and caption roles are fixed: reading sizes shouldn't change with the window.
- Stepped alternative (Open question 5): redefine the role tokens inside `@media (min-width: 48em)`.
  Simpler to read, jumps at the breakpoint. Utilities already allow stepped choices per element
  (`mn-type--headline-md mn-type--headline-lg@md`).

### 2.4 How the scale is applied

Three routes, in order of preference:

1. **Utility classes** (page content). New in `src/utilities/style.css`:
   `mn-type--<role>` sets all four properties from the role tokens, with `@sm`…`@xl` variants
   like the other text utilities. `mn-prose` headings move to roles (`h1` → `headline-lg`,
   `h2` → `headline-md`, `h3` → `headline-sm`, `h4` → `title-md`, `h5`/`h6` → `title-sm`), which
   is a visible change and needs a changeset.

   ```html
   <h1 class="mn-type--headline-lg">Account settings</h1>
   <p class="mn-type--body-sm mn-fg--subtle">Last saved 2 minutes ago</p>
   ```

2. **Component tokens** (inside components). A part whose text has a fixed role reads a
   component token with the role as fallback. Control text keeps inheriting the page (CLAUDE.md
   section 4); Input's field keeps its 1rem floor for iOS.

   | Component part                                                    | Role                                     |
   | ----------------------------------------------------------------- | ---------------------------------------- |
   | Field labels (Input, Textarea, Select, Spinbutton, Slider, Meter) | `label-md`                               |
   | Hints, character count                                            | `body-sm`                                |
   | Error messages                                                    | `body-sm` (never `caption`)              |
   | Tooltip text                                                      | `body-sm`                                |
   | Dialog and Alert Dialog title (if Minnow draws it)                | none: the author's heading keeps its own |
   | Button, Checkbox, Switch, Tabs labels                             | inherit (no change)                      |

3. **A shared CSS helper** (internal, not exported): `src/internal/type-role.ts` exports
   `typeRole('body-sm', 'input-hint')`, a Lit `css` fragment that writes the four declarations
   with the component tokens and role fallbacks, so 30 components don't hand-write 4 × N
   `var()` chains. It is CSS only; no JavaScript mixin is needed because nothing about type
   changes at run time.

---

## 3. Variant attribute

### 3.1 Naming standard

- **`variant` means appearance only**: the same behavior, semantics, and API in another visual
  treatment. Anything that changes behavior or semantics is its own attribute (`toggle`,
  `polite`, `type`).
- **One attribute, one axis.** A component with two independent appearance axes gives the
  second its own name rather than combining values (`variant="filled-small"` is never allowed).
- **Values are lowercase single words, from a shared vocabulary**, so the same word means the
  same thing on every component:

| Axis            | Attribute                | Values (default first)                                              | Components                                                                          |
| --------------- | ------------------------ | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Container style | `variant`                | `outlined`, `filled`, `underlined`                                  | Input, Textarea, Spinbutton, Combobox (shared field styles); later Select's trigger |
| Emphasis        | `variant`                | `primary`, `secondary`, `tertiary`                                  | Button, Copy Button, Menu Button (only if approved: Open question 6)                |
| Tone            | `variant` today on Alert | `info`, `success`, `warning`, `danger`, plus `neutral` where needed | Alert; later Toast, Badge, Tag                                                      |

Tone is the one misfit: Alert already calls it `variant`. Renaming it to `tone` is a breaking
change (Open question 7). New tone-bearing components follow whatever is decided there.

### 3.2 Definition and validation

Generalize Alert's pattern into `src/internal/variant.ts`:

```ts
export const FIELD_VARIANTS = ['outlined', 'filled', 'underlined'] as const;
export type MinnowFieldVariant = (typeof FIELD_VARIANTS)[number];

/** Attribute converter: an unknown value reads as the default, warned once per page per tag. */
export function variantConverter<T extends string>(values: readonly T[], fallback: T, tag: string) {
  return {
    fromAttribute: (value: string | null): T =>
      values.includes(value as T) ? (value as T) : (warnOnce(tag, value), fallback),
    toAttribute: (value: T) => value,
  };
}
```

```ts
// input.ts
/** `outlined` (default), `filled`, or `underlined`. Appearance only. */
@property({ reflect: true, converter: variantConverter(FIELD_VARIANTS, 'outlined', 'minnow-input') })
variant: MinnowFieldVariant = 'outlined';
```

- **Reflects** (it is used for styling; CLAUDE.md section 6).
- **Default = no attribute.** The base styles are the default variant; each other variant is a
  `:host([variant='filled'])` rule that only sets tokens. An unknown or misspelled value matches
  no rule, so it looks like the default, and the property also reads as the default. This is how
  Alert works today.
- **Warn once** in the console for an unknown value (as Card warns once for a missing heading),
  naming the element and the accepted values.
- `render()` never branches on the variant unless the variant changes structure (none of the
  field variants do).

### 3.3 Interaction with states and sizes

- **A variant is a set of token values.** States (hover, focus, disabled, read-only, invalid)
  are written once and read the same tokens, so 3 variants × 6 states is 3 small token blocks,
  not 18 rules.
- **Order in the stylesheet:** base and states, then variant token blocks, then
  `@media (forced-colors: active)` token blocks, so forced colors always win over a variant.
- **Invariants every variant must keep:** a 3:1 field boundary against the page (WCAG 1.4.11),
  the same focus ring, the error icon and a non-color invalid indicator, the 24×24 target, and
  disabled distinct from read-only.
- **Field variants, specifically:**

  | Variant      | Boundary                                                                 | Background                      | Notes                                                                                                                               |
  | ------------ | ------------------------------------------------------------------------ | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
  | `outlined`   | Full border, `--minnow-color-border` (3:1)                               | `--minnow-color-surface`        | Current look                                                                                                                        |
  | `filled`     | Block-end border, `--minnow-color-border` (3:1)                          | `--minnow-color-surface-raised` | The fill alone is far under 3:1 against the page, so the block-end border is what meets 1.4.11                                      |
  | `underlined` | Block-end border only, thicker (`--minnow-<field>-underline-width`, 2px) | transparent                     | Padding-inline 0; less recognizable as a field in usability research (**verify**); docs recommend it for dense, familiar forms only |

- **Sizes:** none (Input decision H). If the team adds sizes, `size` is a separate attribute
  and a separate token block; variant blocks never set padding or font size, only color,
  border, and background, so the two axes can't fight.

### 3.4 Tokens

Each variant sets existing component tokens where they fit (`--minnow-input-bg`,
`--minnow-input-border-width`, `--minnow-input-radius`), plus three new ones per field
component: `--minnow-<field>-filled-bg`, `--minnow-<field>-underline-width`,
`--minnow-<field>-underline-color`. Authors can restyle a variant with these without `::part()`.

### 3.5 TypeScript and documentation

- **Types:** a `const` array and a union derived from it (above), exported from `src/index.ts`
  (`MinnowFieldVariant`, like `MinnowAlertVariant`). Shared vocabularies share one type.
- **JSDoc:** the property's comment lists the values and the default; the manifest records
  `type: MinnowFieldVariant`. `scripts/build-types.mjs` already emits `"variant"?:
MinnowAlertVariant` into the framework typings; **check** that the VS Code and JetBrains data
  expand the alias into the value list (editors show values only if they are written out). If
  not, the generator resolves aliases from the `.d.ts` files.
- **Docs:** every docs page with a variant has a "Variants" section with one example per value
  (and per value in the dark theme, RTL, and forced colors in the test matrix), plus "when to
  use" for each. The site generates a variant table from the manifest.

### 3.6 Adding variants without breaking consumers

| Change                                 | Semver | Rule                                                                                                                                    |
| -------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Add a value                            | Minor  | Older Minnow versions fall back to the default for it (the converter), so markup written for the new version still works on the old one |
| Change a variant's look (same meaning) | Minor  | Changeset says what changed visually; contrast rechecked                                                                                |
| Change the default                     | Major  | Every page without the attribute changes                                                                                                |
| Rename or remove a value               | Major  | First a minor release that accepts both names (the old one maps to the new and warns once); remove the old name in the next major       |
| Rename the attribute                   | Major  | Same two-step path                                                                                                                      |

TypeScript note: widening a union is source-compatible for code that passes values, but breaks
an exhaustive `switch` over the type with `never` checks. The changeset says so.

**Should a new look be a variant at all?** Only if it needs a structural or multi-token change
that authors can't make with tokens (the underlined field removes three borders and the inline
padding). Pure color changes stay tokens and classes in the consumer's own design system
(`docs/guides/design-system-guide.md`, section 3.2).

---

## 4. Roadmap

| Phase                         | Work                                                                                                                                                                             | Depends on | Done when                                                                                       |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| **0. Decisions**              | Answer the open questions below; amend CLAUDE.md sections 4 and 6 (type roles in components, variant rules); add backlog rows                                                    | —          | Reviewer approval recorded in this file                                                         |
| **1. MVP: variant mechanism** | `src/internal/variant.ts`; move Alert onto it with no API change; variant blocks in `text-field.styles.ts`; `variant` on Input (all three values)                                | Phase 0    | Input variants pass the state × variant test matrix; Alert's tests unchanged and green          |
| **1. MVP: type roles**        | Global steps, 52 role tokens, `mn-type--<role>` utilities with breakpoints, token reference table                                                                                | Phase 0    | Utilities' computed-style tests pass; tokens documented; no component changes yet               |
| **2. Field family**           | `variant` on Spinbutton and Combobox; character count in `text-field.ts` (Input decision G); Input's and Spinbutton's labels, hints, and errors read role tokens                 | Phase 1    | Count announcement checked in Stage 9; no visual change at default tokens except where intended |
| **3. Textarea**               | Backlog 31 through all ten stages, built on `TextFieldMixin`, `text-field.styles.ts`, and the count                                                                              | Phase 2    | CLAUDE.md section 8 checklist complete                                                          |
| **4. Spread**                 | Roles in the other components' secondary text (table in 2.4); `mn-prose` on roles; fluid display/headline; Select's trigger adopts field variants; emphasis variants if approved | Phases 1–3 | Changesets for each visible change; Stage 9 for zoom and reflow                                 |

Phase 1's two tracks are independent and can run in parallel.

## 5. Testing strategy

- **Unit (Web Test Runner, Chromium, Firefox, WebKit):**
  - Variant: each value reflects and styles; an unknown value reads as the default, matches no
    variant rule, and warns once; the property → attribute and attribute → property paths;
    Alert's existing tests unchanged.
  - Field: every state × every variant (6 × 3) asserts computed border, background, and the
    error icon's presence; forced colors (emulated) shows a boundary in every variant;
    `fieldset disabled`; reset restores the default value; the count's text, `:state(at-limit)`,
    and the announcement's timing (a `statusTick`-style hook, as Combobox); IME composition never
    triggers a count announcement mid-word.
  - Type: each `mn-type--<role>` sets four computed values; breakpoint variants at the four
    widths; the fluid sizes at 320, 640, 1280, and 1920 px viewports equal the clamp ends;
    role tokens follow a theme override of `--minnow-font-weight-strong`.
  - Set motion durations to `0s` in color assertions (CLAUDE.md section 5, testing row).
- **Accessibility (automated):** axe for every state × variant in light, dark, and RTL; CDP in
  Chromium for name, role, description (hint + error + count), required, and invalid. Contrast
  is computed in tests for each variant's boundary against `--minnow-color-surface` (3:1) and
  each role's text against its background (4.5:1).
- **Visual regression (new to the repository):** Playwright screenshots of the docs examples
  (`site/`) per variant, state, theme, and RTL, in all three engines, compared to stored
  baselines. Run in CI on pull requests that touch `src/components/*/**.styles.ts`,
  `src/tokens/`, or `src/utilities/`. Tool choice is Open question 8.
- **Manual (Stage 9):** NVDA + Firefox, VoiceOver + Safari (macOS), VoiceOver iOS: field name,
  hint, error, and count announcements in each variant; autofill and password managers (Input's
  flagged risk, still deciding its exception); iOS zoom; 200% zoom and 320px reflow with fluid
  headlines; Windows Contrast themes for every variant.

## 6. Open questions

1. **Text Field naming.** Confirm no `<minnow-text-field>`: "Text Field" is the Input, Textarea,
   and Spinbutton family. (Recommended: confirm.)
2. **Textarea `autogrow`.** `field-sizing: content` is not in every target engine (**verify**
   current Safari and Firefox). Ship it only where supported, add a script fallback, or leave it
   out of the first release? (Recommended: supported engines only, documented.)
3. **Late error announcements.** When the server returns an error after submit and focus has
   moved on, should Input announce the new `error` through a polite live region, or should docs
   prescribe an error summary at the top of the form that receives focus? (Recommended: error
   summary pattern in docs; no live region in the component.)
4. **CLAUDE.md section 4 amendment.** "Inherit font from the page" becomes "Control text inherits
   the page's font; secondary text parts (hints, errors, counts, tooltips) read type role tokens
   through component tokens." Approve the wording?
5. **Responsive type.** Fluid `clamp()` for display and headline roles, or stepped values at
   breakpoints? (Recommended: fluid.)
6. **Emphasis variants on Button.** Ship `variant="secondary | tertiary"`, or keep emphasis a
   consumer token concern, as the design system guide teaches today? (Recommended: ship them;
   secondary and tertiary are needed by Dialog footers and Toolbar, and every consumer rebuilds
   them.)
7. **Alert's `variant` vs `tone`.** Keep `variant` for tone (no break; a second appearance axis
   on Alert would then need another name), or add `tone`, accept both for one minor release, and
   drop `variant` on Alert in the next major? (Recommended: keep `variant` until 1.0; decide
   before 1.0 since the package is 0.x.)
8. **Visual regression tooling.** Playwright's own `toHaveScreenshot` in a separate runner, or a
   hosted service? Baselines differ by OS font rendering, so CI must pin one OS image.
9. **Character count default.** Off by default (`show-count`), or on whenever `maxlength` is set?
   (Recommended: off; a hidden limit is still enforced natively.)
10. **Sizes.** Reconfirm Input decision H (one size) now that variants arrive, so the variant
    work doesn't assume a size axis.

## 7. Reviewer decisions

Approved as drafted on 2026-12-01: each decision is the plan's recommended option.

- **Conflicts 1–5:** resolved as recommended. No `<minnow-text-field>`; `number` stays with
  Spinbutton; tokens are `--minnow-type-<role>-<property>`; CLAUDE.md section 4 amended (below);
  one size per component (Input decision H) stands.
- **1. Text Field naming.** "Text Field" is the Input, Textarea, and Spinbutton family. No new
  element.
- **2. Textarea `autogrow`.** Only in engines with `field-sizing: content`; documented, no script
  fallback.
- **3. Late error announcements.** No live region in the component; the docs prescribe an error
  summary at the top of the form that receives focus.
- **4. CLAUDE.md section 4.** Amended 2026-12-01: control text inherits the page's font;
  secondary text parts read type role tokens through component tokens.
- **5. Responsive type.** Fluid `clamp()` for display and headline roles; other roles fixed.
- **6. Emphasis variants.** Button gets `variant="primary | secondary | tertiary"` (default
  `primary`), then Copy Button and Menu Button. Phase 4.
- **7. Alert.** Keeps `variant` for tone until 1.0; `tone` is decided before 1.0.
- **8. Visual regression tooling.** **Still open:** the plan gave no recommendation. It blocks
  only the visual regression part of the testing strategy, not phases 1–3, whose unit, axe, and
  manual tests stand.
- **9. Character count.** Off by default; `show-count` turns it on.
- **10. Sizes.** Input decision H reconfirmed: one size, no `size` attribute.

Applied with this approval: CLAUDE.md sections 4 and 6, and `docs/backlog.md` (Status rows,
shared foundations, Follow-ups).

## 8. Build log

### Phase 1 (2026-12-01)

- **Variant mechanism:** `src/internal/variant.ts` (`variantConverter`, `resolveVariant`, one
  warning per page per element) with unit tests. Alert moved onto it with no API change; an
  unknown variant now also warns.
- **Field variants on Input:** `variant` (`outlined`, `filled`, `underlined`), tokens
  `--minnow-input-filled-bg` and `--minnow-input-underline-width`, semantic
  `--minnow-border-width-strong`. The shared field draws through `--_field-*` properties;
  `textFieldVariantStyles` holds the variant blocks. `--minnow-<field>-underline-color` (section
  3.4) was dropped: the bottom edge is the field's border, already colored by the border tokens.
  Details: `input.spec.md`, "Later changes (2026-12-01)".
- **Type roles:** global steps (font 22, 28, 36, 40, 48; four fluid sizes; leading 110, 125,
  130, 140), 52 role tokens, `mn-type--<role>` with breakpoint variants. The role table on the
  token reference page is left for phase 4 with `mn-prose`; roles are listed in the utilities
  page and `docs/guides/theming.md` section 8.
- **Found:** role tokens follow a semantic step only when it is overridden on `:root` (`var()`
  resolves where the role is declared); section 2.1's "a theme that changes weights changes the
  roles too" holds for `:root` overrides only. Documented in `docs/guides/theming.md` and tested.
- **Resolved from section 3.5:** editor data didn't expand aliased unions (Alert's variant had no
  completions either); `scripts/build-types.mjs` now resolves them.
- **Tests:** full suite green in Chromium, Firefox, and WebKit.
