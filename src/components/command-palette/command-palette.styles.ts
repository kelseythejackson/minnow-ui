import { css } from 'lit';
import { textFieldStyles } from '../../internal/text-field.styles.js';

/**
 * Styles for minnow-command-palette (command-palette.visual.md), layered after Dialog's
 * (`dialog.styles.ts`) and the shared text field's (`text-field.styles.ts`). Every value is a
 * component token with a semantic fallback (CLAUDE.md section 4); system colors appear only as
 * token values inside the forced-colors block, and `box-shadow: none` is set directly there.
 * Logical properties only.
 *
 * Box: Dialog's box, read through `--minnow-command-palette-*` tokens that fall back to Dialog's,
 * so a Dialog theme carries over (spec, Tokens). Its edge falls back to `--minnow-color-border`,
 * not Dialog's `transparent` (amendment V1). It sits a fixed distance from the viewport's top,
 * not centered, so only its bottom edge moves as results change (spec risk "dialog height
 * jumping"); Dialog's height cap keeps it inside the viewport.
 *
 * Inside (amendment V2): `--minnow-command-palette-padding` around the field, the list, and the
 * footer, and the same space between the field and the list. The footer runs edge to edge under
 * a `border-subtle` line.
 *
 * Field: the shared text field (label, bordered box, focus ring, placeholder, `start`), with
 * `--minnow-command-palette-field-*` tokens falling back to Input's, then the semantic tokens,
 * as Combobox's field does. The input always has focus while open, so its ring is always drawn
 * (visual spec, assumption 6).
 *
 * List: scrolls past `--minnow-command-palette-listbox-max-block-size`; the active item is
 * scrolled into view by the palette. Items and groups style themselves (`itemStyles`,
 * `groupStyles`).
 *
 * Loading line: a 40% segment slides across the box over the motion duration, as Progress's
 * indeterminate bar; under reduced motion it stays at the inline start and fades (Progress's
 * rule, decision H). It overlaps the space under the field, so showing it moves nothing.
 */
const tokens = css`
  :host {
    --_gap: var(--minnow-input-gap, var(--minnow-space-2));
    --_fg: var(--minnow-command-palette-field-fg, var(--minnow-input-fg, var(--minnow-color-text)));
    --_bg: var(
      --minnow-command-palette-field-bg,
      var(--minnow-input-bg, var(--minnow-color-surface))
    );
    --_bg-readonly: var(--minnow-input-bg-readonly, var(--minnow-color-surface-raised));
    --_bg-disabled: var(--minnow-input-bg-disabled, var(--minnow-color-disabled-bg));
    --_fg-disabled: var(--minnow-input-fg-disabled, var(--minnow-color-disabled-fg));
    --_placeholder-fg: var(
      --minnow-command-palette-field-placeholder-fg,
      var(--minnow-input-placeholder-fg, var(--minnow-color-text-subtle))
    );
    --_hint-fg: var(--minnow-input-hint-fg, var(--minnow-color-text-subtle));
    --_error-fg: var(--minnow-input-error-fg, var(--minnow-color-danger-icon));
    --_border-width: var(--minnow-input-border-width, var(--minnow-border-width));
    --_border-color: var(
      --minnow-command-palette-field-border-color,
      var(--minnow-input-border-color, var(--minnow-color-border))
    );
    --_border-color-hover: var(
      --minnow-command-palette-field-border-color-hover,
      var(--minnow-input-border-color-hover, var(--minnow-color-action-bg))
    );
    --_border-color-invalid: var(
      --minnow-input-border-color-invalid,
      var(--minnow-color-danger-border)
    );
    --_radius: var(
      --minnow-command-palette-field-radius,
      var(--minnow-input-radius, var(--minnow-radius-control))
    );
    --_button-radius: var(--minnow-input-radius, var(--minnow-radius-button));
    --_padding-inline: var(--minnow-input-padding-inline, var(--minnow-space-3));
    --_padding-block: var(--minnow-input-padding-block, var(--minnow-space-1));
    --_min-size: var(--minnow-input-min-size, var(--minnow-target-size-min));
    --_control-min-size: var(--minnow-input-min-size, var(--minnow-size-control-min));
    --_font-size: var(--minnow-input-font-size, var(--minnow-font-size-md));
    --_icon-size: var(--minnow-input-icon-size, var(--minnow-control-size));
    --_button-bg-hover: var(--minnow-input-button-bg-hover, var(--minnow-color-surface-hover));
    --_ring-color: var(
      --minnow-command-palette-field-focus-ring-color,
      var(--minnow-input-focus-ring-color, var(--minnow-focus-ring-color))
    );
    --_ring-width: var(--minnow-input-focus-ring-width, var(--minnow-focus-ring-width));
    --_ring-offset: var(--minnow-input-focus-ring-offset, var(--minnow-focus-ring-offset));

    --_box-padding: var(--minnow-command-palette-padding, var(--minnow-space-3));
    --_subtle-fg: var(--minnow-color-text-subtle);
    --_line: var(--minnow-color-action-bg);
    --_footer-line: var(--minnow-color-border-subtle);
    --_dir: 1;
  }

  :host(:dir(rtl)) {
    --_dir: -1;
  }
`;

const own = css`
  /* Dialog's host rule: the shared text field's display: block doesn't apply to a palette, whose
     only content is in the top layer. */
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  [part='dialog'] {
    inline-size: min(
      100% - 2 * var(--minnow-space-4),
      var(--minnow-command-palette-inline-size, var(--minnow-size-dialog))
    );
    margin-block: var(--minnow-command-palette-offset-block-start, var(--minnow-space-8)) auto;
    margin-inline: auto;
    border-color: var(
      --minnow-command-palette-border-color,
      var(--minnow-dialog-border-color, var(--minnow-color-border))
    );
    border-radius: var(
      --minnow-command-palette-radius,
      var(--minnow-dialog-radius, var(--minnow-radius-popup))
    );
    background-color: var(
      --minnow-command-palette-bg,
      var(--minnow-dialog-bg, var(--minnow-color-surface))
    );
    color: var(--minnow-command-palette-fg, var(--minnow-dialog-fg, var(--minnow-color-text)));
    box-shadow: var(
      --minnow-command-palette-shadow,
      var(--minnow-dialog-shadow, var(--minnow-shadow-raised))
    );
  }

  [part='dialog']::backdrop {
    background-color: var(
      --minnow-command-palette-backdrop,
      var(--minnow-dialog-backdrop, var(--minnow-color-backdrop))
    );
  }

  [part='base'] {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: var(--_box-padding);
    min-block-size: var(--minnow-space-0);
    padding: var(--_box-padding);
  }

  /* With show-label, the label sits above the field, closer to it than the list is. */
  [part='label'] {
    margin-block-end: calc(var(--minnow-space-2) - var(--_box-padding));
  }

  [part='field'] {
    flex: none;
  }

  [part='listbox'] {
    flex: 0 1 auto;
    min-block-size: var(--minnow-space-0);
    max-block-size: var(
      --minnow-command-palette-listbox-max-block-size,
      var(--minnow-popup-max-block-size)
    );
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  [part='empty'] {
    padding-block: var(--minnow-space-6);
    color: var(--minnow-command-palette-empty-fg, var(--_subtle-fg));
    font-size: var(--minnow-type-body-sm-font-size);
    line-height: var(--minnow-type-body-sm-line-height);
    text-align: center;
  }

  /* Takes no space of its own: it sits in the gap under the field, half the gap below it. */
  [part='progress'] {
    position: relative;
    flex: none;
    block-size: var(--minnow-indicator-width);
    margin-block: calc(-1 * (var(--_box-padding) + var(--minnow-indicator-width)) / 2);
    overflow: hidden;
    border-radius: var(--minnow-radius-full);
  }

  [part='progress']::before {
    content: '';
    position: absolute;
    inset-block: var(--minnow-space-0);
    inset-inline-start: var(--minnow-space-0);
    inline-size: 40%;
    border-radius: inherit;
    background-color: var(--_line);
    animation: minnow-command-palette-sweep
      var(--minnow-command-palette-motion-duration, var(--minnow-motion-duration-loop)) linear
      infinite;
  }

  @keyframes minnow-command-palette-sweep {
    from {
      translate: calc(var(--_dir) * -100%) 0;
    }
    to {
      translate: calc(var(--_dir) * 250%) 0;
    }
  }

  /* Reduced motion: nothing moves; the segment stays at the inline start and fades. */
  @media (prefers-reduced-motion: reduce) {
    [part='progress']::before {
      translate: none;
      animation: minnow-command-palette-fade
        var(--minnow-command-palette-motion-duration, var(--minnow-motion-duration-loop))
        ease-in-out infinite alternate;
    }
  }

  @keyframes minnow-command-palette-fade {
    from {
      opacity: 1;
    }
    to {
      opacity: 0.4;
    }
  }

  /* The footer runs edge to edge under a subtle line (Dialog's footer rule is replaced). */
  [part='footer'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-start;
    gap: var(--minnow-space-2) var(--minnow-space-4);
    margin-inline: calc(-1 * var(--_box-padding));
    margin-block-end: calc(-1 * var(--_box-padding));
    padding-block: var(--minnow-space-2);
    padding-inline: var(--_box-padding);
    border-block-start: var(--minnow-border-width) solid var(--_footer-line);
    color: var(--_subtle-fg);
    font-size: var(--minnow-type-body-sm-font-size);
    line-height: var(--minnow-type-body-sm-line-height);
  }

  /* Visually hidden, still the accessible name (CLAUDE.md section 6, Labels). 1px is part of the
     technique, not a theme value (as Copy Button's status). */
  :host(:not([show-label])) [part='label'],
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
      --minnow-command-palette-border-color: CanvasText;
      --minnow-command-palette-empty-fg: CanvasText;
      --_subtle-fg: CanvasText;
      --_line: CanvasText;
      --_footer-line: CanvasText;
    }

    /* Set directly, not through a token (CLAUDE.md 5, forced colors row). */
    [part='dialog'] {
      box-shadow: none;
    }

    /* A drawn line: without this, its background is forced to Canvas (Progress's rule). */
    [part='progress']::before {
      forced-color-adjust: none;
    }
  }
`;

export const commandPaletteStyles = [tokens, textFieldStyles, own];

/**
 * Styles for minnow-command-palette-item: Combobox's option (visual spec, assumption 5) with the
 * item's slots. At least 24px tall; the `start` icon, then the name with the description under
 * it, then the `end` hint at the inline end, vertically centered. Active: a solid highlight in
 * the action colors, 3:1 or more against the list (not color alone). Hover (on devices
 * that hover) outlines an enabled item in the field's edge color without moving the active item.
 * Disabled items use the disabled color. Filtered-out items leave the layout and the tree.
 *
 * The item reads the tokens a page sets on the palette (they inherit through the light DOM).
 * Forced colors: the active row is Highlight with every part in HighlightText, and opts out of
 * forced-color adjustment so the text backplate doesn't hide it (Tree view's rule); disabled
 * items GrayText.
 */
export const itemStyles = css`
  :host {
    --_fg-active: var(--minnow-command-palette-item-fg-active, var(--minnow-color-action-fg));
    --_secondary-fg: var(
      --minnow-command-palette-item-description-fg,
      var(--minnow-color-text-subtle)
    );
    --_fg-disabled: var(--minnow-input-fg-disabled, var(--minnow-color-disabled-fg));
    --_radius: var(
      --minnow-command-palette-field-radius,
      var(--minnow-input-radius, var(--minnow-radius-control))
    );
    --_outline: var(
      --minnow-command-palette-field-border-color,
      var(--minnow-input-border-color, var(--minnow-color-border))
    );
    display: block;
  }

  :host([hidden]),
  :host(:state(filtered)) {
    display: none;
  }

  [part='base'] {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--minnow-space-3);
    box-sizing: border-box;
    min-block-size: var(--minnow-target-size-min);
    padding-block: var(--minnow-command-palette-item-padding-block, var(--minnow-space-2));
    padding-inline: var(--minnow-command-palette-item-padding-inline, var(--minnow-space-3));
    border-radius: var(--_radius);
    overflow-wrap: anywhere;
    cursor: pointer;
  }

  [part='start'],
  [part='end'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: var(--minnow-space-1);
  }

  [part='label'] {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-inline-size: var(--minnow-space-0);
  }

  [part='description'],
  [part='end'] {
    color: var(--_secondary-fg);
    font-size: var(
      --minnow-command-palette-item-description-font-size,
      var(--minnow-type-body-sm-font-size)
    );
    line-height: var(
      --minnow-command-palette-item-description-line-height,
      var(--minnow-type-body-sm-line-height)
    );
  }

  @media (hover: hover) {
    :host(:not(:state(disabled))) [part='base']:hover {
      outline-style: solid;
      outline-width: var(--minnow-border-width);
      outline-color: var(--_outline);
      outline-offset: calc(-1 * var(--minnow-border-width));
    }
  }

  /* The active item: a solid highlight in the action colors, 3:1 or more against the list; its
     description and shortcut hint take the highlight's text color. */
  :host(:state(active)) {
    --_secondary-fg: var(--_fg-active);
  }

  :host(:state(active)) [part='base'] {
    background-color: var(--minnow-command-palette-item-bg-active, var(--minnow-color-action-bg));
    color: var(--_fg-active);
  }

  :host(:state(disabled)) {
    --_secondary-fg: var(--_fg-disabled);
  }

  :host(:state(disabled)) [part='base'] {
    color: var(--_fg-disabled);
    cursor: default;
  }

  /* An active disabled item keeps the disabled text, so it still reads as unavailable, and shows
     it is active with a ring inside its edge instead of the highlight. */
  :host(:state(active):state(disabled)) [part='base'] {
    background-color: transparent;
    outline: var(--minnow-focus-ring-width) solid var(--minnow-focus-ring-color);
    outline-offset: calc(-1 * var(--minnow-focus-ring-width));
  }

  @media (forced-colors: active) {
    :host {
      --minnow-command-palette-item-bg-active: Highlight;
      --minnow-command-palette-item-fg-active: HighlightText;
      --minnow-command-palette-item-description-fg: CanvasText;
      --_fg-disabled: GrayText;
    }

    :host(:state(active)) {
      --_secondary-fg: HighlightText;
    }

    /* Highlight / HighlightText are already system colors; without this, Chromium paints its
       text backplate (Canvas) behind the text (CLAUDE.md 5, forced colors row). */
    :host(:state(active)) [part='base'] {
      forced-color-adjust: none;
    }
  }
`;

/**
 * Styles for minnow-command-palette-group: Combobox's group heading (small, strong, subtle) over
 * its items. A group whose items are all filtered out hides with its heading (decision G).
 */
export const groupStyles = css`
  :host {
    display: block;
  }

  :host([hidden]),
  :host(:state(filtered)) {
    display: none;
  }

  [part='label'] {
    padding-block: var(--minnow-space-2);
    padding-inline: var(--minnow-command-palette-item-padding-inline, var(--minnow-space-3));
    color: var(--minnow-command-palette-group-label-fg, var(--minnow-color-text-subtle));
    font-size: var(--minnow-font-size-sm);
    font-weight: var(--minnow-font-weight-strong);
  }

  @media (forced-colors: active) {
    :host {
      --minnow-command-palette-group-label-fg: CanvasText;
    }
  }
`;
