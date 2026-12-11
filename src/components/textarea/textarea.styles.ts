import { css } from 'lit';
import { textFieldStyles, textFieldVariantStyles } from '../../internal/text-field.styles.js';

/**
 * Styles for minnow-textarea. The field's layout, states, focus, forced colors, and motion are the
 * shared text field's (`src/internal/text-field.styles.ts`, shared with Input and Spinbutton);
 * this file maps Textarea's tokens onto it, each with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4), and adds what only Textarea has: rows, growing and
 * the resize modes (decision C), adornments beside the first line, and the count (decision B),
 * in the danger color at the limit (the numbers carry it; forced colors keep CanvasText).
 */
const tokens = css`
  :host {
    --_gap: var(--minnow-textarea-gap, var(--minnow-space-2));
    --_fg: var(--minnow-textarea-fg, var(--minnow-color-text));
    --_bg: var(--minnow-textarea-bg, var(--minnow-color-surface));
    --_bg-readonly: var(--minnow-textarea-bg-readonly, var(--minnow-color-surface-raised));
    --_bg-disabled: var(--minnow-textarea-bg-disabled, var(--minnow-color-disabled-bg));
    --_fg-disabled: var(--minnow-textarea-fg-disabled, var(--minnow-color-disabled-fg));
    --_placeholder-fg: var(--minnow-textarea-placeholder-fg, var(--minnow-color-text-subtle));
    --_hint-fg: var(--minnow-textarea-hint-fg, var(--minnow-color-text-subtle));
    --_error-fg: var(--minnow-textarea-error-fg, var(--minnow-color-danger-icon));
    --_border-width: var(--minnow-textarea-border-width, var(--minnow-border-width));
    --_border-color: var(--minnow-textarea-border-color, var(--minnow-color-border));
    --_border-color-hover: var(--minnow-textarea-border-color-hover, var(--minnow-color-action-bg));
    --_border-color-invalid: var(
      --minnow-textarea-border-color-invalid,
      var(--minnow-color-danger-border)
    );
    --_radius: var(--minnow-textarea-radius, var(--minnow-radius-control));
    /* The buttons inside the field (clear, show password, step) are 6px buttons until a theme
       sets the field's own radius; then they follow it. */
    --_button-radius: var(--minnow-textarea-radius, var(--minnow-radius-button));
    --_padding-inline: var(--minnow-textarea-padding-inline, var(--minnow-space-3));
    --_padding-block: var(--minnow-textarea-padding-block, var(--minnow-space-2));
    --_min-size: var(--minnow-textarea-min-size, var(--minnow-target-size-min));
    --_control-min-size: var(--minnow-textarea-min-size, var(--minnow-size-control-min));
    --_font-size: var(--minnow-textarea-font-size, var(--minnow-font-size-md));
    --_icon-size: var(--minnow-textarea-icon-size, var(--minnow-control-size));
    --_ring-color: var(--minnow-textarea-focus-ring-color, var(--minnow-focus-ring-color));
    --_ring-width: var(--minnow-textarea-focus-ring-width, var(--minnow-focus-ring-width));
    --_ring-offset: var(--minnow-textarea-focus-ring-offset, var(--minnow-focus-ring-offset));
    --_filled-bg: var(--minnow-textarea-filled-bg, var(--minnow-color-surface-raised));
    --_underline-width: var(--minnow-textarea-underline-width, var(--minnow-border-width-strong));
    --_count-fg: var(--minnow-textarea-count-fg, var(--minnow-color-text-subtle));
    --_count-fg-limit: var(--minnow-textarea-count-fg-limit, var(--minnow-color-danger-icon));
    --_max-block-size: var(--minnow-textarea-max-block-size, none);
  }
`;

const own = css`
  :host {
    /* The count is secondary text: the body-sm type role (CLAUDE.md section 4). */
    --_count-font-size: var(
      --minnow-textarea-count-font-size,
      var(--minnow-type-body-sm-font-size)
    );
    --_count-line-height: var(
      --minnow-textarea-count-line-height,
      var(--minnow-type-body-sm-line-height)
    );
    --_count-font-weight: var(
      --minnow-textarea-count-font-weight,
      var(--minnow-type-body-sm-font-weight)
    );
    --_count-letter-spacing: var(
      --minnow-textarea-count-letter-spacing,
      var(--minnow-type-body-sm-letter-spacing)
    );
  }

  /* Adornments sit beside the first line, not the middle of a tall field (spec, Slots). */
  [part='field'] {
    align-items: start;
  }

  [part='start'],
  [part='end'] {
    min-block-size: 1lh;
  }

  /*
   * The textarea: rows lines tall at least (decision C). The field draws the padding, so the
   * textarea's own box is its lines (content-box); --_rows and --_max-rows come from the element.
   */
  [part='input'] {
    display: block;
    box-sizing: content-box;
    min-block-size: calc(var(--_rows) * 1lh);
    resize: none;
    overflow-wrap: break-word;
  }

  /* auto: grows with its content up to max-rows lines (or the token cap), then scrolls. */
  :host(:not([resize='vertical']):not([resize='none'])) [part='input'] {
    field-sizing: content;
    max-block-size: var(--_max-rows-size, var(--_max-block-size));
  }

  /* vertical: rows lines, with a resize handle; none: rows lines, fixed. Both scroll. */
  :host([resize='vertical']) [part='input'],
  :host([resize='none']) [part='input'] {
    block-size: calc(var(--_rows) * 1lh);
  }

  :host([resize='vertical']) [part='input'] {
    resize: vertical;
  }

  /* Read-only and disabled fields can't be resized (native: still resizable, but nothing to edit). */
  :host([readonly]) [part='input'],
  :host(:state(disabled)) [part='input'] {
    resize: none;
  }

  /* One row below the field: the hint, then the count at the inline end, with or without a hint
     (decision B). Hidden while it has neither, so the base's gap isn't doubled. */
  .below {
    display: flex;
    align-items: baseline;
    gap: var(--_gap);
  }

  .below[hidden] {
    display: none;
  }

  [part='count'] {
    margin-inline-start: auto;
    color: var(--_count-fg);
    font-size: var(--_count-font-size);
    line-height: var(--_count-line-height);
    font-weight: var(--_count-font-weight);
    letter-spacing: var(--_count-letter-spacing);
    font-variant-numeric: tabular-nums;
    cursor: text;
  }

  :host(:state(at-limit)) [part='count'] {
    color: var(--_count-fg-limit);
  }

  :host(:state(disabled)) [part='count'] {
    color: var(--_fg-disabled);
    cursor: default;
  }

  /* The count's described form and the announcement: read, not shown (decision B). 1px is part
     of the visually-hidden technique, not a theme value (as Copy Button's status). */
  .visually-hidden,
  [part='status'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    :host {
      --_count-fg: CanvasText;
      --_count-fg-limit: CanvasText;
    }
  }
`;

export const styles = [tokens, textFieldStyles, textFieldVariantStyles, own];
