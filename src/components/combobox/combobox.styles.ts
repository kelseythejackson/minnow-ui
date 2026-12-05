import { css } from 'lit';
import { textFieldStyles } from '../../internal/text-field.styles.js';

/**
 * Styles for minnow-combobox. Every value is a component token with a semantic fallback
 * (CLAUDE.md section 4); system colors appear only as token values inside the forced-colors
 * block. Logical properties only.
 *
 * The field (label, bordered box, focus ring, hint, error, hover, disabled, read-only,
 * user-invalid, forced colors, motion) is the shared text field's
 * (`src/internal/text-field.styles.ts`). Its tokens fall back to Input's, then the semantic
 * tokens, as Spinbutton's do, so a theme for Input covers this field too. The Open button is a
 * `.field-button` with the chevron in the text color; the field's edge takes the hover color
 * while the list is open.
 *
 * The list is Select's: a raised popup under the field (anchored popup, start-aligned, as wide
 * as the field, scrolling), with options at least 24px tall, the active option a tinted
 * background with a bar at its inline-start edge (not color alone), disabled options in the
 * disabled color, and group headings small and subtle. Hover outlines an option without moving
 * the active one. The results status is visually hidden.
 *
 * Forced colors: the list's edge CanvasText and no shadow; the active option Highlight /
 * HighlightText with the bar in HighlightText; disabled options GrayText.
 */
const tokens = css`
  :host {
    --_gap: var(--minnow-combobox-gap, var(--minnow-input-gap, var(--minnow-space-2)));
    --_fg: var(--minnow-combobox-fg, var(--minnow-input-fg, var(--minnow-color-text)));
    --_bg: var(--minnow-combobox-bg, var(--minnow-input-bg, var(--minnow-color-surface)));
    --_bg-readonly: var(
      --minnow-combobox-bg-readonly,
      var(--minnow-input-bg-readonly, var(--minnow-color-surface-raised))
    );
    --_bg-disabled: var(
      --minnow-combobox-bg-disabled,
      var(--minnow-input-bg-disabled, var(--minnow-color-disabled-bg))
    );
    --_fg-disabled: var(
      --minnow-combobox-fg-disabled,
      var(--minnow-input-fg-disabled, var(--minnow-color-disabled-fg))
    );
    --_placeholder-fg: var(
      --minnow-combobox-placeholder-fg,
      var(--minnow-input-placeholder-fg, var(--minnow-color-text-subtle))
    );
    --_hint-fg: var(
      --minnow-combobox-hint-fg,
      var(--minnow-input-hint-fg, var(--minnow-color-text-subtle))
    );
    --_error-fg: var(
      --minnow-combobox-error-fg,
      var(--minnow-input-error-fg, var(--minnow-color-danger-icon))
    );
    --_border-width: var(
      --minnow-combobox-border-width,
      var(--minnow-input-border-width, var(--minnow-border-width))
    );
    --_border-color: var(
      --minnow-combobox-border-color,
      var(--minnow-input-border-color, var(--minnow-color-border))
    );
    --_border-color-hover: var(
      --minnow-combobox-border-color-hover,
      var(--minnow-input-border-color-hover, var(--minnow-color-action-bg))
    );
    --_border-color-invalid: var(
      --minnow-combobox-border-color-invalid,
      var(--minnow-input-border-color-invalid, var(--minnow-color-danger-border))
    );
    --_radius: var(
      --minnow-combobox-radius,
      var(--minnow-input-radius, var(--minnow-radius-control))
    );
    /* The buttons inside the field (clear, show password, step) are 6px buttons until a theme
       sets the field's own radius; then they follow it. */
    --_button-radius: var(
      --minnow-combobox-radius,
      var(--minnow-input-radius, var(--minnow-radius-button))
    );
    --_padding-inline: var(
      --minnow-combobox-padding-inline,
      var(--minnow-input-padding-inline, var(--minnow-space-3))
    );
    --_padding-block: var(
      --minnow-combobox-padding-block,
      var(--minnow-input-padding-block, var(--minnow-space-1))
    );
    /* Options and group labels keep the roomier padding; the field's height comes from
       --_control-min-size. */
    --_option-padding-block: var(
      --minnow-combobox-padding-block,
      var(--minnow-input-padding-block, var(--minnow-space-2))
    );
    --_min-size: var(
      --minnow-combobox-min-size,
      var(--minnow-input-min-size, var(--minnow-target-size-min))
    );
    --_control-min-size: var(
      --minnow-combobox-min-size,
      var(--minnow-input-min-size, var(--minnow-size-control-min))
    );
    --_font-size: var(
      --minnow-combobox-font-size,
      var(--minnow-input-font-size, var(--minnow-font-size-md))
    );
    --_icon-size: var(
      --minnow-combobox-icon-size,
      var(--minnow-input-icon-size, var(--minnow-control-size))
    );
    --_button-bg-hover: var(
      --minnow-combobox-button-bg-hover,
      var(--minnow-input-button-bg-hover, var(--minnow-color-surface-hover))
    );
    --_ring-color: var(
      --minnow-combobox-focus-ring-color,
      var(--minnow-input-focus-ring-color, var(--minnow-focus-ring-color))
    );
    --_ring-width: var(
      --minnow-combobox-focus-ring-width,
      var(--minnow-input-focus-ring-width, var(--minnow-focus-ring-width))
    );
    --_ring-offset: var(
      --minnow-combobox-focus-ring-offset,
      var(--minnow-input-focus-ring-offset, var(--minnow-focus-ring-offset))
    );
    --_button-fg: var(
      --minnow-combobox-button-fg,
      var(--minnow-input-fg, var(--minnow-color-text))
    );
  }
`;

const own = css`
  /* The Open button is a main control here: the text color, as Spinbutton's buttons. */
  .field-button {
    color: var(--_button-fg);
  }

  [part='icon'] {
    display: inline-flex;
  }

  [part='icon'] svg {
    display: block;
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
  }

  :host([open]) [part='field'] {
    border-color: var(--_border-color-hover);
  }

  [part='listbox'] {
    --_minnow-popup-max-block-size: var(
      --minnow-combobox-listbox-max-block-size,
      var(--minnow-popup-max-block-size)
    );
    box-sizing: border-box;
    margin-block-start: var(--minnow-combobox-listbox-offset, var(--minnow-space-1));
    padding: var(--minnow-combobox-listbox-padding, var(--minnow-space-1));
    border-style: solid;
    border-width: var(--_border-width);
    border-color: var(--minnow-combobox-listbox-border-color, var(--minnow-color-border-subtle));
    border-radius: var(--minnow-combobox-listbox-radius, var(--minnow-radius-popup));
    background-color: var(--minnow-combobox-listbox-bg, var(--minnow-color-surface));
    color: var(--_fg);
    box-shadow: var(--minnow-combobox-listbox-shadow, var(--minnow-shadow-raised));
    font: inherit;
    letter-spacing: inherit;
  }

  [part='group-label'] {
    padding-block: var(--_option-padding-block);
    padding-inline: var(--_padding-inline);
    color: var(--minnow-combobox-group-label-fg, var(--minnow-color-text-subtle));
    font-size: var(--minnow-font-size-sm);
    font-weight: var(--minnow-font-weight-strong);
  }

  [part~='option'] {
    position: relative;
    display: flex;
    align-items: center;
    box-sizing: border-box;
    min-block-size: var(--_min-size);
    padding-block: var(--_option-padding-block);
    padding-inline: var(--_padding-inline);
    border-radius: var(--_radius);
    overflow-wrap: anywhere;
    cursor: pointer;
  }

  @media (hover: hover) {
    [part~='option']:not([part~='option-disabled']):hover {
      outline-style: solid;
      outline-width: var(--_border-width);
      outline-color: var(--_border-color-hover);
      outline-offset: calc(-1 * var(--_border-width));
    }
  }

  [part~='option-active'] {
    background-color: var(--minnow-combobox-option-bg-active, var(--minnow-color-selected-bg));
    color: var(--minnow-combobox-option-fg-active, var(--minnow-color-selected-fg));
  }

  /* The indicator bar: inset from the option's block edges, rounded, at inline-start. */
  [part~='option-active']::before {
    content: '';
    position: absolute;
    inset-block: var(--minnow-space-2);
    inset-inline-start: var(--minnow-space-0);
    inline-size: var(--minnow-combobox-option-indicator-width, var(--minnow-indicator-width));
    border-radius: var(--minnow-radius-full);
    background-color: var(--minnow-combobox-option-indicator-color, var(--minnow-color-action-bg));
  }

  [part~='option-disabled'] {
    color: var(--_fg-disabled);
    cursor: default;
  }

  /* The live region: out of sight, still in the accessibility tree. The 1px box is the
     visually-hidden technique, not a theme value (as Copy Button's status). */
  [part='status'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* System colors are set only as token values (CLAUDE.md section 4). */
  @media (forced-colors: active) {
    :host {
      --minnow-combobox-option-bg-active: Highlight;
      --minnow-combobox-option-fg-active: HighlightText;
      --minnow-combobox-option-indicator-color: HighlightText;
      --minnow-combobox-listbox-border-color: CanvasText;
      --minnow-combobox-listbox-shadow: none;
    }

    /* Set directly, not through a token (CLAUDE.md 5, forced colors row). */
    [part='listbox'] {
      box-shadow: none;
    }
  }
`;

export const styles = [tokens, textFieldStyles, own];
