import { css } from 'lit';
import { textFieldStyles } from '../../internal/text-field.styles.js';

/**
 * Styles for minnow-spinbutton. The field's layout, states, focus, forced colors, and motion are
 * the shared text field's (`src/internal/text-field.styles.ts`, shared with Input). Its tokens
 * fall back to Input's, then Input's semantic fallbacks (spec, decision L), so a theme for Input
 * covers this field too. Spinbutton adds: the field's width (`--minnow-size-spinbutton`), the
 * engines' spin arrows hidden, the number centered in tabular figures, and the − / + buttons in
 * the text color (unavailable ones in the disabled color). In right-to-left the − button is on
 * the right, at the inline start.
 */
const tokens = css`
  :host {
    --_gap: var(--minnow-spinbutton-gap, var(--minnow-input-gap, var(--minnow-space-2)));
    --_fg: var(--minnow-spinbutton-fg, var(--minnow-input-fg, var(--minnow-color-text)));
    --_bg: var(--minnow-spinbutton-bg, var(--minnow-input-bg, var(--minnow-color-surface)));
    --_bg-readonly: var(
      --minnow-spinbutton-bg-readonly,
      var(--minnow-input-bg-readonly, var(--minnow-color-surface-raised))
    );
    --_bg-disabled: var(
      --minnow-spinbutton-bg-disabled,
      var(--minnow-input-bg-disabled, var(--minnow-color-disabled-bg))
    );
    --_fg-disabled: var(
      --minnow-spinbutton-fg-disabled,
      var(--minnow-input-fg-disabled, var(--minnow-color-disabled-fg))
    );
    --_placeholder-fg: var(
      --minnow-spinbutton-placeholder-fg,
      var(--minnow-input-placeholder-fg, var(--minnow-color-text-subtle))
    );
    --_hint-fg: var(
      --minnow-spinbutton-hint-fg,
      var(--minnow-input-hint-fg, var(--minnow-color-text-subtle))
    );
    --_error-fg: var(
      --minnow-spinbutton-error-fg,
      var(--minnow-input-error-fg, var(--minnow-color-danger-icon))
    );
    --_border-width: var(
      --minnow-spinbutton-border-width,
      var(--minnow-input-border-width, var(--minnow-border-width))
    );
    --_border-color: var(
      --minnow-spinbutton-border-color,
      var(--minnow-input-border-color, var(--minnow-color-border))
    );
    --_border-color-hover: var(
      --minnow-spinbutton-border-color-hover,
      var(--minnow-input-border-color-hover, var(--minnow-color-action-bg))
    );
    --_border-color-invalid: var(
      --minnow-spinbutton-border-color-invalid,
      var(--minnow-input-border-color-invalid, var(--minnow-color-danger-border))
    );
    --_radius: var(
      --minnow-spinbutton-radius,
      var(--minnow-input-radius, var(--minnow-radius-control))
    );
    /* The buttons inside the field (clear, show password, step) are 6px buttons until a theme
       sets the field's own radius; then they follow it. */
    --_button-radius: var(
      --minnow-spinbutton-radius,
      var(--minnow-input-radius, var(--minnow-radius-button))
    );
    --_padding-inline: var(
      --minnow-spinbutton-padding-inline,
      var(--minnow-input-padding-inline, var(--minnow-space-3))
    );
    --_padding-block: var(
      --minnow-spinbutton-padding-block,
      var(--minnow-input-padding-block, var(--minnow-space-1))
    );
    --_min-size: var(
      --minnow-spinbutton-min-size,
      var(--minnow-input-min-size, var(--minnow-target-size-min))
    );
    --_control-min-size: var(
      --minnow-spinbutton-min-size,
      var(--minnow-input-min-size, var(--minnow-size-control-min))
    );
    --_font-size: var(
      --minnow-spinbutton-font-size,
      var(--minnow-input-font-size, var(--minnow-font-size-md))
    );
    --_icon-size: var(
      --minnow-spinbutton-icon-size,
      var(--minnow-input-icon-size, var(--minnow-control-size))
    );
    --_button-bg-hover: var(
      --minnow-spinbutton-button-bg-hover,
      var(--minnow-input-button-bg-hover, var(--minnow-color-surface-hover))
    );
    --_ring-color: var(
      --minnow-spinbutton-focus-ring-color,
      var(--minnow-input-focus-ring-color, var(--minnow-focus-ring-color))
    );
    --_ring-width: var(
      --minnow-spinbutton-focus-ring-width,
      var(--minnow-input-focus-ring-width, var(--minnow-focus-ring-width))
    );
    --_ring-offset: var(
      --minnow-spinbutton-focus-ring-offset,
      var(--minnow-input-focus-ring-offset, var(--minnow-focus-ring-offset))
    );
    --_button-fg: var(
      --minnow-spinbutton-button-fg,
      var(--minnow-input-fg, var(--minnow-color-text))
    );
  }
`;

const own = css`
  /* The engines' own spin arrows are hidden: Minnow draws named buttons (decision E). */
  [part='input']::-webkit-inner-spin-button,
  [part='input']::-webkit-outer-spin-button {
    appearance: none;
    margin: var(--minnow-space-0);
  }

  [part='input'] {
    -moz-appearance: textfield;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  /* The field keeps a number's width (a few digits and both buttons), never wider than its
     container; the label and hint above and below it keep the full width. */
  [part='field'] {
    inline-size: var(--minnow-spinbutton-inline-size, var(--minnow-size-spinbutton));
    max-inline-size: 100%;
  }

  /* The buttons are the main controls here, so they use the text color, not the hint's. */
  .field-button {
    color: var(--_button-fg);
  }

  /* At a limit, or read-only: shown unavailable, still discoverable (aria-disabled). */
  .field-button[aria-disabled='true'] {
    color: var(--_fg-disabled);
    cursor: default;
  }

  /* Drawn first, at the inline start; after the input in the DOM, so delegated focus lands on
     the input (spinbutton.ts, render). */
  [part='decrement-button'] {
    order: -2;
    margin-inline-start: calc(-1 * var(--minnow-space-1));
  }

  [part='start'] {
    order: -1;
  }

  [part='increment-button'] {
    margin-inline-end: calc(-1 * var(--minnow-space-1));
  }

  @media (forced-colors: active) {
    :host {
      --_button-fg: ButtonText;
    }
  }

  /* The status region announces button presses; it is read, not seen. 1px is part of the
     visually-hidden technique, not a theme value (as Copy Button's status). */
  .status {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

export const styles = [tokens, textFieldStyles, own];
