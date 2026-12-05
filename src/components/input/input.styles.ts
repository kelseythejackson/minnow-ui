import { css } from 'lit';
import { textFieldStyles, textFieldVariantStyles } from '../../internal/text-field.styles.js';

/**
 * Styles for minnow-input. The field's layout, states, focus, forced colors, and motion are the
 * shared text field's (`src/internal/text-field.styles.ts`, shared with Spinbutton); this file
 * maps Input's tokens onto it, each with a semantic fallback from src/tokens/tokens.css
 * (CLAUDE.md section 4), and adds what only Input has: hiding the engines' own search and
 * password buttons, and the clear and show-password buttons.
 */
const tokens = css`
  :host {
    --_gap: var(--minnow-input-gap, var(--minnow-space-2));
    --_fg: var(--minnow-input-fg, var(--minnow-color-text));
    --_bg: var(--minnow-input-bg, var(--minnow-color-surface));
    --_bg-readonly: var(--minnow-input-bg-readonly, var(--minnow-color-surface-raised));
    --_bg-disabled: var(--minnow-input-bg-disabled, var(--minnow-color-disabled-bg));
    --_fg-disabled: var(--minnow-input-fg-disabled, var(--minnow-color-disabled-fg));
    --_placeholder-fg: var(--minnow-input-placeholder-fg, var(--minnow-color-text-subtle));
    --_hint-fg: var(--minnow-input-hint-fg, var(--minnow-color-text-subtle));
    --_error-fg: var(--minnow-input-error-fg, var(--minnow-color-danger-icon));
    --_border-width: var(--minnow-input-border-width, var(--minnow-border-width));
    --_border-color: var(--minnow-input-border-color, var(--minnow-color-border));
    --_border-color-hover: var(--minnow-input-border-color-hover, var(--minnow-color-action-bg));
    --_border-color-invalid: var(
      --minnow-input-border-color-invalid,
      var(--minnow-color-danger-border)
    );
    --_radius: var(--minnow-input-radius, var(--minnow-radius-control));
    /* The buttons inside the field (clear, show password, step) are 6px buttons until a theme
       sets the field's own radius; then they follow it. */
    --_button-radius: var(--minnow-input-radius, var(--minnow-radius-button));
    --_padding-inline: var(--minnow-input-padding-inline, var(--minnow-space-3));
    --_padding-block: var(--minnow-input-padding-block, var(--minnow-space-1));
    --_min-size: var(--minnow-input-min-size, var(--minnow-target-size-min));
    --_control-min-size: var(--minnow-input-min-size, var(--minnow-size-control-min));
    --_font-size: var(--minnow-input-font-size, var(--minnow-font-size-md));
    --_icon-size: var(--minnow-input-icon-size, var(--minnow-control-size));
    --_button-bg-hover: var(--minnow-input-button-bg-hover, var(--minnow-color-surface-hover));
    --_ring-color: var(--minnow-input-focus-ring-color, var(--minnow-focus-ring-color));
    --_ring-width: var(--minnow-input-focus-ring-width, var(--minnow-focus-ring-width));
    --_ring-offset: var(--minnow-input-focus-ring-offset, var(--minnow-focus-ring-offset));
    --_filled-bg: var(--minnow-input-filled-bg, var(--minnow-color-surface-raised));
    --_underline-width: var(--minnow-input-underline-width, var(--minnow-border-width-strong));
  }
`;

const own = css`
  /* One clear and one reveal button: the engines' own are hidden (decisions E and F). */
  [part='input']::-webkit-search-cancel-button,
  [part='input']::-webkit-search-decoration {
    appearance: none;
    display: none;
  }

  [part='input']::-ms-reveal,
  [part='input']::-ms-clear {
    display: none;
  }

  [part='clear-button'],
  [part='reveal-button'] {
    margin-inline-end: calc(-1 * var(--minnow-space-1));
  }

  [part='reveal-button'][aria-pressed='true'] {
    color: var(--_fg);
  }
`;

export const styles = [tokens, textFieldStyles, textFieldVariantStyles, own];
