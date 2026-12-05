import { css } from 'lit';

/**
 * The text field's styles, shared by Input and Spinbutton (spinbutton.spec.md, decision J). Every
 * value comes from a private custom property that the component maps from its own tokens, with
 * semantic fallbacks, in its `:host` rule (listed before these styles): `--_gap`, `--_fg`,
 * `--_bg`, `--_bg-readonly`, `--_bg-disabled`, `--_fg-disabled`, `--_placeholder-fg`,
 * `--_hint-fg`, `--_error-fg`, `--_border-width`, `--_border-color`, `--_border-color-hover`,
 * `--_border-color-invalid`, `--_radius`, `--_button-radius` (the field's buttons),
 * `--_padding-inline`, `--_padding-block`, `--_min-size` (the field's buttons),
 * `--_control-min-size` (the field's block size),
 * `--_font-size`, `--_icon-size`, `--_button-bg-hover`, `--_ring-color`, `--_ring-width`,
 * `--_ring-offset`. Logical properties only, so `start` and `end` follow the direction.
 *
 * Layout: the label, then the field (a bordered box with the adornments, the native input, and
 * the field's buttons, `.field-button`), then the hint and the error message.
 *
 * Focus: the field draws the ring while the input has focus (`:has()`); the input's own outline
 * is removed only because of that replacement (CLAUDE.md 3.5). Field buttons draw their own ring
 * on `:focus-visible`.
 *
 * States: hover (edge color, on devices that hover), `:state(disabled)`, `[readonly]` (raised
 * surface), and `:state(user-invalid)` (danger edge, plus the message and its icon, so it is not
 * shown by color alone). The typed text is never smaller than 1rem, so Safari on iOS does not
 * zoom in on focus.
 *
 * Forced colors: Field / FieldText with a ButtonText edge (GrayText disabled); the error edge and
 * icon use CanvasText, and the message text carries the meaning; the focus ring is Highlight. No
 * shadows are used.
 *
 * Motion: only the edge color eases, over the short duration (0s under reduced motion).
 *
 * The field's edges, background, corners, and inline padding go through `--_field-*` private
 * properties that default to the values above, so `textFieldVariantStyles` (below) can change
 * them per variant without touching any state rule.
 */
export const textFieldStyles = css`
  :host {
    display: block;
    --_field-edge-block-start: var(--_border-width);
    --_field-edge-inline: var(--_border-width);
    --_field-edge-block-end: var(--_border-width);
    --_field-bg: var(--_bg);
    --_field-radius-start: var(--_radius);
    --_field-radius-end: var(--_radius);
    --_field-padding-inline: var(--_padding-inline);
  }

  :host([hidden]) {
    display: none;
  }

  /* Two attribute selectors, so a part's own display rule never shows a hidden part. */
  [part][hidden] {
    display: none;
  }

  [part='base'] {
    display: flex;
    flex-direction: column;
    gap: var(--_gap);
    color: var(--_fg);
  }

  [part='label'] {
    align-self: start;
    cursor: default;
    font-weight: var(--minnow-font-weight-medium);
  }

  /* hide-label: the label stays the accessible name but isn't shown (CLAUDE.md section 6, Labels).
     1px is part of the visually-hidden technique, not a theme value (as Copy Button's status). */
  :host([hide-label]) [part='label'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  [part='field'] {
    display: flex;
    align-items: center;
    gap: var(--_gap);
    box-sizing: border-box;
    min-block-size: var(--_control-min-size);
    padding-block: var(--_padding-block);
    padding-inline: var(--_field-padding-inline);
    border-style: solid;
    border-block-start-width: var(--_field-edge-block-start);
    border-inline-width: var(--_field-edge-inline);
    border-block-end-width: var(--_field-edge-block-end);
    border-color: var(--_border-color);
    border-start-start-radius: var(--_field-radius-start);
    border-start-end-radius: var(--_field-radius-start);
    border-end-start-radius: var(--_field-radius-end);
    border-end-end-radius: var(--_field-radius-end);
    background-color: var(--_field-bg);
    cursor: text;
    transition-property: border-color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='input'] {
    flex: 1;
    min-inline-size: var(--minnow-space-0);
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    /* Never below 16px, even if the token is set smaller: Safari on iOS zooms in on smaller
       text when the field takes focus (input.spec.md, Flagged risks). */
    font-size: max(var(--minnow-scale-font-16), var(--_font-size));
    letter-spacing: inherit;
    appearance: none;
  }

  [part='input']::placeholder {
    color: var(--_placeholder-fg);
    opacity: 1;
  }

  /* The field draws the ring instead (below), so the input's own outline is not needed. */
  [part='input']:focus {
    outline: none;
  }

  [part='field']:has([part='input']:focus) {
    outline-style: solid;
    outline-width: var(--_ring-width);
    outline-color: var(--_ring-color);
    outline-offset: var(--_ring-offset);
  }

  [part='start'],
  [part='end'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: var(--_gap);
    color: var(--_hint-fg);
  }

  .field-button {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-inline-size: var(--_min-size);
    min-block-size: var(--_min-size);
    margin-block: calc(-1 * var(--minnow-space-1));
    padding: var(--minnow-space-0);
    border: none;
    border-radius: var(--_button-radius, var(--minnow-radius-button));
    background: none;
    color: var(--_hint-fg);
    font: inherit;
    cursor: pointer;
  }

  .field-button svg,
  [part='error-icon'] svg {
    display: block;
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
  }

  .field-button:focus-visible {
    outline-style: solid;
    outline-width: var(--_ring-width);
    outline-color: var(--_ring-color);
    outline-offset: var(--minnow-space-0);
  }

  .field-button:focus:not(:focus-visible) {
    outline-style: none;
  }

  @media (hover: hover) {
    :host(:not(:state(disabled)):not([readonly])) [part='field']:hover {
      border-color: var(--_border-color-hover);
    }

    .field-button:not(:disabled):not([aria-disabled='true']):hover {
      background-color: var(--_button-bg-hover);
      color: var(--_fg);
    }
  }

  [part='hint'] {
    color: var(--_hint-fg);
  }

  [part='error'] {
    display: flex;
    align-items: start;
    gap: var(--minnow-space-1);
    color: var(--_error-fg);
  }

  /* The icon sits on the first line of the message. */
  [part='error-icon'] {
    display: inline-flex;
    flex: none;
    margin-block-start: calc((1lh - var(--_icon-size)) / 2);
  }

  :host(:state(user-invalid)) [part='field'] {
    border-color: var(--_border-color-invalid);
  }

  :host([readonly]) [part='field'] {
    background-color: var(--_bg-readonly);
    cursor: default;
  }

  :host(:state(disabled)) [part='field'] {
    border-color: var(--_fg-disabled);
    background-color: var(--_bg-disabled);
    color: var(--_fg-disabled);
    cursor: default;
  }

  :host(:state(disabled)) [part='label'],
  :host(:state(disabled)) [part='hint'],
  :host(:state(disabled)) [part='start'],
  :host(:state(disabled)) [part='end'],
  :host(:state(disabled)) .field-button {
    color: var(--_fg-disabled);
  }

  :host(:state(disabled)) .field-button {
    cursor: default;
  }

  @media (forced-colors: active) {
    :host {
      --_bg: Field;
      --_fg: FieldText;
      --_border-color: ButtonText;
      --_border-color-hover: Highlight;
      --_border-color-invalid: CanvasText;
      --_error-fg: CanvasText;
      --_hint-fg: CanvasText;
      --_placeholder-fg: GrayText;
      --_bg-readonly: Field;
      --_bg-disabled: Field;
      --_fg-disabled: GrayText;
      --_ring-color: Highlight;
      --_button-bg-hover: Field;
    }

    [part='field'] {
      box-shadow: none;
    }
  }
`;

/**
 * Field variants (CLAUDE.md section 6, Variants; docs/text-field-type-variant.plan.md, section 3).
 * `outlined` is the base style above. Each other variant sets only the `--_field-*` properties,
 * so hover, focus, read-only, disabled, and invalid look the same in every variant, and forced
 * colors (last) win. The component maps `--_filled-bg` and `--_underline-width` from its tokens.
 *
 * - `filled`: a raised background, square bottom corners, and only a bottom edge. The fill is
 *   far under 3:1 against the page, so the bottom edge (`--_border-color`, 3:1) is the boundary.
 * - `underlined`: no background, corners, or inline padding; only a bottom edge.
 */
export const textFieldVariantStyles = css`
  :host([variant='filled']) {
    --_field-edge-block-start: var(--minnow-space-0);
    --_field-edge-inline: var(--minnow-space-0);
    --_field-edge-block-end: var(--_underline-width);
    --_field-bg: var(--_filled-bg);
    --_field-radius-end: var(--minnow-radius-none);
  }

  :host([variant='underlined']) {
    --_field-edge-block-start: var(--minnow-space-0);
    --_field-edge-inline: var(--minnow-space-0);
    --_field-edge-block-end: var(--_underline-width);
    --_field-bg: transparent;
    --_field-radius-start: var(--minnow-radius-none);
    --_field-radius-end: var(--minnow-radius-none);
    --_field-padding-inline: var(--minnow-space-0);
  }

  @media (forced-colors: active) {
    :host([variant='filled']) {
      --_field-bg: Field;
    }
  }
`;
