import { css } from 'lit';

/**
 * Styles for minnow-radio-group. Every value is a component token falling back to the matching
 * Checkbox token, then Checkbox's semantic fallback (decision J), so a Checkbox theme covers
 * radios too; the hint and error colors fall back as Input's do. Each is read once into a private
 * `--_*` property on `:host`. Logical properties only.
 *
 * Layout: the shadow fieldset is reset (no border, margin, or padding); the legend (the label),
 * the hint, the radios, and the error stack in a column. The radios are a column, or a wrapping
 * row with `orientation="horizontal"`, spaced by `--_row-gap`. Each radio row (`part="radio"`, the
 * `<label>`) is a grid: the control in the first column, the label beside it, and the radio's hint
 * under the label. The row is at least 24px tall (WCAG 2.5.8) and is the pointer target.
 *
 * Look: the native input is the circle (`appearance: none`, `--minnow-radius-full`); the dot
 * (`part="indicator"`) sits over it and shows when the input is `:checked`. Checked: the circle
 * fills with `--_bg-checked` and the dot takes `--_indicator` (as Checkbox's box and mark).
 *
 * Focus: a ring around the whole row, the radio and its label (APG's example; CLAUDE.md 3.5).
 *
 * Disabled: a disabled radio (or the whole group) takes the disabled colors; the group's label and
 * hint too when the group is disabled. User-invalid shows only the error message (the circles
 * keep their colors).
 *
 * Forced colors: circles Canvas with a ButtonText edge, the checked dot CanvasText (state shown by
 * the dot, not the fill), disabled GrayText, the focus ring Highlight. The dot opts out of the
 * adjustment, which would otherwise paint its background Canvas.
 *
 * Motion: the circle's fill and edge ease over `--minnow-motion-duration-short` (0s under
 * prefers-reduced-motion, src/tokens/tokens.css).
 */
export const styles = css`
  :host {
    display: block;
    --_size: var(
      --minnow-radio-group-control-size,
      var(--minnow-checkbox-size, var(--minnow-control-size))
    );
    --_dot: var(--minnow-radio-group-indicator-size, calc(var(--_size) / 2));
    --_border-width: var(
      --minnow-radio-group-border-width,
      var(--minnow-checkbox-border-width, var(--minnow-border-width))
    );
    --_border: var(
      --minnow-radio-group-border-color,
      var(--minnow-checkbox-border-color, var(--minnow-color-border))
    );
    --_border-hover: var(
      --minnow-radio-group-border-color-hover,
      var(--minnow-checkbox-border-color-hover, var(--minnow-color-action-bg))
    );
    --_bg: var(--minnow-radio-group-bg, var(--minnow-checkbox-bg, var(--minnow-color-surface)));
    --_bg-checked: var(
      --minnow-radio-group-bg-checked,
      var(--minnow-checkbox-bg-checked, var(--minnow-color-action-bg))
    );
    --_bg-checked-hover: var(
      --minnow-radio-group-bg-checked-hover,
      var(--minnow-checkbox-bg-checked-hover, var(--minnow-color-action-bg-hover))
    );
    --_indicator: var(
      --minnow-radio-group-indicator-color,
      var(--minnow-checkbox-indicator-color, var(--minnow-color-action-fg))
    );
    --_fg: var(--minnow-radio-group-fg, var(--minnow-checkbox-fg, var(--minnow-color-text)));
    --_border-disabled: var(
      --minnow-radio-group-border-color-disabled,
      var(--minnow-checkbox-border-color-disabled, var(--minnow-color-disabled-fg))
    );
    --_bg-disabled: var(
      --minnow-radio-group-bg-disabled,
      var(--minnow-checkbox-bg-disabled, var(--minnow-color-disabled-bg))
    );
    --_fg-disabled: var(
      --minnow-radio-group-fg-disabled,
      var(--minnow-checkbox-fg-disabled, var(--minnow-color-disabled-fg))
    );
    --_gap: var(--minnow-radio-group-gap, var(--minnow-checkbox-gap, var(--minnow-space-2)));
    --_row-gap: var(--minnow-radio-group-row-gap, var(--minnow-space-2));
    --_min-size: var(
      --minnow-radio-group-min-size,
      var(--minnow-checkbox-min-size, var(--minnow-target-size-min))
    );
    --_hint-fg: var(--minnow-radio-group-hint-fg, var(--minnow-color-text-subtle));
    --_error-fg: var(--minnow-radio-group-error-fg, var(--minnow-color-danger-icon));
    --_ring-color: var(
      --minnow-radio-group-focus-ring-color,
      var(--minnow-checkbox-focus-ring-color, var(--minnow-focus-ring-color))
    );
    --_ring-width: var(
      --minnow-radio-group-focus-ring-width,
      var(--minnow-checkbox-focus-ring-width, var(--minnow-focus-ring-width))
    );
    --_ring-offset: var(
      --minnow-radio-group-focus-ring-offset,
      var(--minnow-checkbox-focus-ring-offset, var(--minnow-focus-ring-offset))
    );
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
    min-inline-size: 0;
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    border: 0;
    color: var(--_fg);
  }

  [part='label'] {
    padding: var(--minnow-space-0);
  }

  /*
   * hide-label: the label stays the group's name. 1px is part of the visually-hidden technique
   * (some screen readers skip a zero-size element), not a theme value, so it has no token.
   */
  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* A legend holding only the hidden label takes no row. */
  :host([hide-label]) [part='label'] {
    position: absolute;
  }

  [part='hint'],
  [part='radio-hint'] {
    color: var(--_hint-fg);
  }

  [part='radios'] {
    display: flex;
    flex-direction: column;
    align-items: start;
    gap: var(--_row-gap);
  }

  :host([orientation='horizontal']) [part='radios'] {
    flex-direction: row;
    flex-wrap: wrap;
  }

  [part='radio'] {
    display: grid;
    grid-template-columns: var(--_min-size) auto;
    grid-template-areas:
      'control label'
      '. hint';
    align-items: center;
    column-gap: var(--_gap);
    box-sizing: border-box;
    min-block-size: var(--_min-size);
    padding-inline-end: var(--_gap);
    border-radius: var(--minnow-radius-box);
    cursor: pointer;
  }

  [part='control'],
  [part='indicator'] {
    grid-area: control;
    justify-self: center;
  }

  [part='control'] {
    appearance: none;
    box-sizing: border-box;
    inline-size: var(--_size);
    block-size: var(--_size);
    margin: var(--minnow-space-0);
    border-width: var(--_border-width);
    border-style: solid;
    border-color: var(--_border);
    border-radius: var(--minnow-radius-full);
    background-color: var(--_bg);
    cursor: inherit;
    transition-property: background-color, border-color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  /* The dot, over the circle; clicks pass through it to the input. */
  [part='indicator'] {
    display: none;
    inline-size: var(--_dot);
    block-size: var(--_dot);
    border-radius: var(--minnow-radius-full);
    background-color: var(--_indicator);
    pointer-events: none;
  }

  [part='control']:checked {
    border-color: var(--_bg-checked);
    background-color: var(--_bg-checked);
  }

  [part='control']:checked + [part='indicator'] {
    display: block;
  }

  [part='radio-label'] {
    grid-area: label;
  }

  [part='radio-hint'] {
    grid-area: hint;
  }

  /* Hover only on devices that hover, so touch doesn't leave a sticky hover color. */
  @media (hover: hover) {
    [part='radio']:hover [part='control']:not(:disabled) {
      border-color: var(--_border-hover);
    }

    [part='radio']:hover [part='control']:checked:not(:disabled) {
      border-color: var(--_bg-checked-hover);
      background-color: var(--_bg-checked-hover);
    }
  }

  /* Focus: a ring around the radio and its label (APG's example), replacing the UA ring. */
  [part='radio']:has([part='control']:focus-visible) {
    outline-style: solid;
    outline-width: var(--_ring-width);
    outline-color: var(--_ring-color);
    outline-offset: var(--_ring-offset);
  }

  [part='control']:focus {
    outline-style: none;
  }

  /* Disabled: a radio, or every radio when the group is. After the checked rules, so it wins. */
  [part='radio']:has([part='control']:disabled) {
    color: var(--_fg-disabled);
    cursor: not-allowed;
  }

  [part='radio']:has([part='control']:disabled) [part='radio-hint'],
  :host(:state(disabled)) [part='label'],
  :host(:state(disabled)) [part='hint'] {
    color: var(--_fg-disabled);
  }

  [part='control']:disabled {
    border-color: var(--_border-disabled);
    background-color: var(--_bg-disabled);
  }

  [part='control']:disabled + [part='indicator'] {
    background-color: var(--_fg-disabled);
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
    margin-block-start: calc((1lh - var(--_size)) / 2);
  }

  [part='error-icon'] svg {
    display: block;
    inline-size: var(--_size);
    block-size: var(--_size);
  }

  /* System colors only, as token values (CLAUDE.md section 4). */
  @media (forced-colors: active) {
    :host {
      --_border: ButtonText;
      --_border-hover: Highlight;
      --_bg: Canvas;
      --_bg-checked: Canvas;
      --_bg-checked-hover: Canvas;
      --_indicator: CanvasText;
      --_border-disabled: GrayText;
      --_bg-disabled: Canvas;
      --_fg-disabled: GrayText;
      --_hint-fg: CanvasText;
      --_error-fg: CanvasText;
      --_ring-color: Highlight;
    }

    /* The checked rule paints the edge with the checked fill; keep the edge. */
    [part='control']:checked:not(:disabled) {
      border-color: var(--_border);
    }

    [part='indicator'] {
      forced-color-adjust: none;
    }
  }
`;
