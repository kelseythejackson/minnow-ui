import { css } from 'lit';

/**
 * Styles for minnow-file-upload. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only.
 *
 * Layout follows direction B, "panel" (file-upload.visual.md; spec decision K): the label, the
 * panel (`drop-zone`), then the error. The panel is one grid: the header (icon tile, status line
 * over the hint, "Choose files") sits between padding tracks, and the file rows and rejections
 * span the whole width, so their dividers reach the panel's edges with no margins. Padding and
 * gaps are tracks. The strong edge (drag-over, invalid) is the border plus an outline just inside
 * it, so the layout doesn't move when it thickens.
 *
 * Narrow (the component under 30rem: a container query on the host, visual spec assumption 6):
 * the button moves under the status line and fills the width. Touch (`pointer: coarse`): the empty
 * status line says "No files chosen", as files can't be dragged in (assumption 5).
 *
 * "Choose files" is Button's `primary` variant and reads Button's tokens (`--minnow-button-*`),
 * with the action color as the fallback (decision K). The label, status line, and file names
 * inherit the page's font; the hint, error, rejections, sizes, and extension tiles read type-role
 * tokens through component tokens (CLAUDE.md section 4): body-sm for the hint, error, and
 * rejections, caption for the sizes and tiles.
 *
 * States: hover (the panel's edge turns the action color, as Input's field), `:state(dragover)`
 * (selected fill, strong edge, status text), `:state(user-invalid)` (strong danger edge), and
 * `:state(disabled)`. Drag-over and invalid change the border's width, not only its color.
 *
 * Focus: on "Choose files" and each remove button, a gap in the surface color, then the ring
 * (visual spec 6.2), so the ring shows against the emerald button and the dragged-over fill.
 *
 * Motion: the panel's border and fill, the icon tile, and the buttons' colors ease over
 * `--minnow-motion-duration-short` (0s under reduced motion). Nothing moves or scales.
 *
 * Forced colors: Canvas / CanvasText with a ButtonText edge, Highlight on hover and drag-over,
 * tiles drawn as outlines instead of fills, GrayText while disabled; `box-shadow: none` is set
 * directly (CLAUDE.md section 5, Forced colors row).
 */
export const styles = css`
  :host {
    display: block;
    container: minnow-file-upload / inline-size;
    /* Inline-size containment gives the host no width of its own, so a shrink-to-fit parent
       (a centered flex column) made it 0px wide: keep a minimum, capped by the container. */
    min-inline-size: min(
      var(--minnow-file-upload-min-inline-size, var(--minnow-size-file-upload)),
      100%
    );
    --_gap: var(--minnow-file-upload-gap, var(--minnow-space-2));
    --_fg: var(--minnow-color-text);
    --_hint-fg: var(--minnow-color-text-subtle);
    --_error-fg: var(--minnow-color-danger-fg);
    --_error-icon: var(--minnow-color-danger-border);
    --_fg-disabled: var(--minnow-color-disabled-fg);
    --_zone-bg: var(--minnow-file-upload-zone-bg, var(--minnow-color-surface));
    --_zone-bg-dragover: var(
      --minnow-file-upload-zone-bg-dragover,
      var(--minnow-color-selected-bg)
    );
    --_zone-bg-disabled: var(--minnow-color-disabled-bg);
    --_zone-border-color: var(--minnow-file-upload-zone-border-color, var(--minnow-color-border));
    --_zone-border-color-hover: var(
      --minnow-file-upload-zone-border-color-hover,
      var(--minnow-color-action-bg)
    );
    --_zone-border-color-dragover: var(
      --minnow-file-upload-zone-border-color-dragover,
      var(--minnow-color-action-bg)
    );
    --_zone-border-color-invalid: var(--minnow-color-danger-border);
    --_zone-border-color-disabled: var(--minnow-color-border-subtle);
    --_zone-border-width: var(--minnow-file-upload-zone-border-width, var(--minnow-border-width));
    --_zone-border-width-strong: var(--minnow-border-width-strong);
    --_zone-border-style: var(--minnow-file-upload-zone-border-style, solid);
    --_zone-radius: var(--minnow-file-upload-zone-radius, var(--minnow-radius-box));
    --_zone-padding-block: var(--minnow-file-upload-zone-padding-block, var(--minnow-space-4));
    --_zone-padding-inline: var(--minnow-file-upload-zone-padding-inline, var(--minnow-space-4));
    --_inner-gap: var(--minnow-space-3);
    --_icon-bg: var(--minnow-file-upload-icon-bg, var(--minnow-color-selected-bg));
    --_icon-color: var(--minnow-file-upload-icon-color, var(--minnow-color-selected-fg));
    --_icon-tile-size: var(--minnow-file-upload-icon-tile-size, var(--minnow-size-control-min));
    --_icon-size: var(--minnow-file-upload-icon-size, var(--minnow-scale-size-24));
    --_drop-text-color: var(--minnow-file-upload-drop-text-color, var(--minnow-color-text));
    --_drop-text-color-dragover: var(
      --minnow-file-upload-drop-text-color-dragover,
      var(--minnow-color-selected-fg)
    );
    --_divider: var(--minnow-file-upload-item-divider-color, var(--minnow-color-border-subtle));
    --_item-padding-block: var(--minnow-file-upload-item-padding-block, var(--minnow-space-2));
    --_item-padding-inline: var(--minnow-file-upload-item-padding-inline, var(--minnow-space-4));
    --_type-bg: var(--minnow-file-upload-type-bg, var(--minnow-color-surface-raised));
    --_type-color: var(--minnow-file-upload-type-color, var(--minnow-color-text-subtle));
    --_type-tile-size: var(--minnow-size-control-sm);
    --_size-color: var(--minnow-file-upload-file-size-color, var(--minnow-color-text-subtle));
    --_rejection-bg: var(--minnow-file-upload-rejection-bg, var(--minnow-color-danger-bg));
    --_remove-size: var(--minnow-size-control-xs);
    --_remove-bg-hover: var(--minnow-color-surface-hover);
    --_small-icon-size: var(--minnow-scale-size-16);
    --_tile-edge: transparent;
    --_ring-color: var(--minnow-focus-ring-color);
    --_ring-width: var(--minnow-focus-ring-width);
    --_ring-offset: var(--minnow-focus-ring-offset);
    --_ring-gap: var(--minnow-color-surface);
    --_duration: var(--minnow-motion-duration-short);
    --_easing: var(--minnow-motion-easing);
    color: var(--_fg);
  }

  :host([hidden]) {
    display: none;
  }

  [hidden] {
    display: none !important;
  }

  [part='base'] {
    display: flex;
    flex-direction: column;
    gap: var(--_gap);
  }

  [part='label'] {
    align-self: start;
    font-weight: var(--minnow-font-weight-medium);
  }

  /* hide-label keeps the label as the trigger's name, and the status region is read, not seen.
     1px is part of the visually-hidden technique, not a theme value (as Copy Button's status). */
  :host([hide-label]) [part='label'],
  [part='status'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Padding and gaps are grid tracks: [pad] icon [gap] text/hint [gap] button [pad]. */
  [part='drop-zone'] {
    --_strong-extra: calc(var(--_zone-border-width-strong) - var(--_zone-border-width));
    display: grid;
    grid-template-columns:
      var(--_zone-padding-inline) auto var(--_inner-gap) minmax(0, 1fr) var(--_inner-gap)
      auto var(--_zone-padding-inline);
    grid-template-rows: var(--_zone-padding-block) auto auto var(--_zone-padding-block) auto auto;
    grid-template-areas:
      '. . . . . . .'
      '. icon . text . button .'
      '. icon . hint . button .'
      '. . . . . . .'
      'list list list list list list list'
      'rejections rejections rejections rejections rejections rejections rejections';
    overflow: hidden;
    border-width: var(--_zone-border-width);
    border-style: var(--_zone-border-style);
    border-color: var(--_zone-border-color);
    border-radius: var(--_zone-radius);
    /* The strong states thicken the edge with an outline just inside the border, so nothing
       moves (and no layout change is animated). */
    outline: var(--_strong-extra) solid transparent;
    outline-offset: calc(-1 * var(--_zone-border-width-strong));
    background-color: var(--_zone-bg);
    cursor: pointer;
    transition-property: background-color, border-color, outline-color;
    transition-duration: var(--_duration);
    transition-timing-function: var(--_easing);
  }

  @container minnow-file-upload (inline-size < 30rem) {
    [part='drop-zone'] {
      grid-template-columns:
        var(--_zone-padding-inline) auto var(--_inner-gap) minmax(0, 1fr)
        var(--_zone-padding-inline);
      grid-template-rows:
        var(--_zone-padding-block) auto auto var(--_inner-gap) auto var(--_zone-padding-block)
        auto auto;
      grid-template-areas:
        '. . . . .'
        '. icon . text .'
        '. icon . hint .'
        '. . . . .'
        '. button button button .'
        '. . . . .'
        'list list list list list'
        'rejections rejections rejections rejections rejections';
    }

    [part='button'] {
      justify-self: stretch;
      white-space: normal;
    }
  }

  @media (hover: hover) {
    :host(:not(:state(disabled)):not(:state(dragover))) [part='drop-zone']:hover {
      border-color: var(--_zone-border-color-hover);
    }
  }

  :host(:state(user-invalid)) [part='drop-zone'] {
    border-color: var(--_zone-border-color-invalid);
    outline-color: var(--_zone-border-color-invalid);
  }

  :host(:state(dragover)) [part='drop-zone'] {
    border-color: var(--_zone-border-color-dragover);
    outline-color: var(--_zone-border-color-dragover);
    background-color: var(--_zone-bg-dragover);
  }

  :host(:state(disabled)) [part='drop-zone'] {
    border-color: var(--_zone-border-color-disabled);
    outline-color: transparent;
    background-color: var(--_zone-bg-disabled);
    cursor: default;
  }

  [part='icon'] {
    grid-area: icon;
    align-self: center;
    display: grid;
    place-items: center;
    inline-size: var(--_icon-tile-size);
    block-size: var(--_icon-tile-size);
    border-radius: var(--_zone-radius);
    outline: var(--minnow-border-width) solid var(--_tile-edge);
    outline-offset: calc(-1 * var(--minnow-border-width));
    background-color: var(--_icon-bg);
    color: var(--_icon-color);
    transition-property: background-color;
    transition-duration: var(--_duration);
    transition-timing-function: var(--_easing);
  }

  [part='icon'] svg {
    display: block;
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
  }

  :host(:state(dragover)) [part='icon'] {
    background-color: var(--_zone-bg);
  }

  [part='drop-text'] {
    grid-area: text;
    align-self: end;
    color: var(--_drop-text-color);
    font-weight: var(--minnow-type-label-md-font-weight);
    line-height: var(--minnow-type-label-md-line-height);
    overflow-wrap: anywhere;
  }

  /* With no hint, the status line takes both rows and centers on the icon. */
  [part='drop-zone']:has([part='hint'][hidden]) [part='drop-text'] {
    grid-row: 2 / 4;
    align-self: center;
  }

  :host(:state(dragover)) [part='drop-text'] {
    color: var(--_drop-text-color-dragover);
  }

  /* On touch the empty status line says "No files chosen" instead of the drop text. */
  .coarse {
    display: none;
  }

  @media (pointer: coarse) {
    .fine {
      display: none;
    }

    .coarse {
      display: inline;
    }
  }

  [part='hint'] {
    grid-area: hint;
    align-self: start;
    color: var(--_hint-fg);
    font-size: var(--minnow-file-upload-hint-font-size, var(--minnow-type-body-sm-font-size));
    line-height: var(--minnow-file-upload-hint-line-height, var(--minnow-type-body-sm-line-height));
    font-weight: var(--minnow-file-upload-hint-font-weight, var(--minnow-type-body-sm-font-weight));
    letter-spacing: var(
      --minnow-file-upload-hint-letter-spacing,
      var(--minnow-type-body-sm-letter-spacing)
    );
  }

  /* "Choose files": Button's primary variant, through Button's tokens. */
  [part='button'] {
    grid-area: button;
    align-self: center;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--minnow-button-gap, var(--minnow-space-2));
    box-sizing: border-box;
    min-inline-size: var(--minnow-button-min-size, var(--minnow-size-control-min));
    min-block-size: var(--minnow-button-min-size, var(--minnow-size-control-min));
    margin: var(--minnow-space-0);
    padding-block: var(--minnow-button-padding-block, var(--minnow-space-1));
    padding-inline: var(--minnow-button-padding-inline, var(--minnow-space-4));
    border-width: var(--minnow-button-border-width, var(--minnow-border-width));
    border-style: solid;
    border-color: var(--minnow-button-border-color, transparent);
    border-radius: var(--minnow-button-radius, var(--minnow-radius-button));
    background-color: var(--minnow-button-bg, var(--minnow-color-action-bg));
    box-shadow: var(--minnow-button-shadow, none);
    color: var(--minnow-button-fg, var(--minnow-color-action-fg));
    font: inherit;
    font-size: var(--minnow-button-font-size, inherit);
    line-height: var(--minnow-button-line-height, var(--minnow-type-label-md-line-height));
    font-weight: var(--minnow-button-font-weight, var(--minnow-font-weight-medium));
    letter-spacing: inherit;
    text-align: center;
    white-space: nowrap;
    cursor: pointer;
    transition-property: background-color, border-color, color, box-shadow;
    transition-duration: var(--_duration);
    transition-timing-function: var(--_easing);
  }

  @media (hover: hover) {
    [part='button']:not(:disabled):hover {
      background-color: var(--minnow-button-bg-hover, var(--minnow-color-action-bg-hover));
    }
  }

  [part='button']:not(:disabled):active {
    background-color: var(--minnow-button-bg-active, var(--minnow-color-action-bg-pressed));
    box-shadow: var(--minnow-button-shadow-active, none);
  }

  [part='button']:disabled {
    background-color: var(--minnow-button-bg-disabled, var(--minnow-color-disabled-bg));
    color: var(--minnow-button-fg-disabled, var(--minnow-color-disabled-fg));
    box-shadow: none;
    cursor: not-allowed;
  }

  /* Replaced only where a ring is drawn (CLAUDE.md 3.5). */
  [part='button']:focus-visible,
  [part='remove']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-button-focus-ring-width, var(--_ring-width));
    outline-color: var(--minnow-button-focus-ring-color, var(--_ring-color));
    outline-offset: var(--minnow-button-focus-ring-offset, var(--_ring-offset));
    box-shadow: 0 0 0 var(--_ring-offset) var(--_ring-gap);
  }

  [part='button']:focus:not(:focus-visible),
  [part='remove']:focus:not(:focus-visible) {
    outline-style: none;
  }

  /* role="list" in the markup keeps these lists in Safari, which drops list semantics from a
     list without markers (utilities.spec.md, reset lists). */
  [part='list'],
  [part='rejections'] {
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    list-style: none;
    cursor: auto;
  }

  [part='list'] {
    grid-area: list;
  }

  [part='rejections'] {
    grid-area: rejections;
  }

  [part='item'],
  [part='rejections'] > li {
    display: grid;
    align-items: center;
    column-gap: var(--_inner-gap);
    box-sizing: border-box;
    min-block-size: var(--minnow-size-control-min);
    padding-block: var(--_item-padding-block);
    padding-inline: var(--_item-padding-inline);
    border-block-start: var(--minnow-border-width) solid var(--_divider);
  }

  [part='item'] {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'type name remove'
      'type size remove';
  }

  [part='file-type'] {
    grid-area: type;
    display: grid;
    place-items: center;
    box-sizing: border-box;
    min-inline-size: var(--_type-tile-size);
    min-block-size: var(--_type-tile-size);
    padding-inline: var(--minnow-space-1);
    border-radius: var(--minnow-radius-md);
    outline: var(--minnow-border-width) solid var(--_tile-edge);
    outline-offset: calc(-1 * var(--minnow-border-width));
    background-color: var(--_type-bg);
    color: var(--_type-color);
    font-size: var(--minnow-type-caption-font-size);
    line-height: var(--minnow-type-caption-line-height);
    font-weight: var(--minnow-font-weight-strong);
    letter-spacing: var(--minnow-type-caption-letter-spacing);
  }

  [part='file-name'] {
    grid-area: name;
    overflow-wrap: anywhere;
  }

  [part='file-size'] {
    grid-area: size;
    color: var(--_size-color);
    font-size: var(--minnow-file-upload-file-size-font-size, var(--minnow-type-caption-font-size));
    line-height: var(
      --minnow-file-upload-file-size-line-height,
      var(--minnow-type-caption-line-height)
    );
    font-weight: var(
      --minnow-file-upload-file-size-font-weight,
      var(--minnow-type-caption-font-weight)
    );
    letter-spacing: var(
      --minnow-file-upload-file-size-letter-spacing,
      var(--minnow-type-caption-letter-spacing)
    );
  }

  [part='remove'] {
    grid-area: remove;
    display: grid;
    place-items: center;
    inline-size: var(--_remove-size);
    block-size: var(--_remove-size);
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    border: none;
    border-radius: var(--minnow-radius-md);
    background: none;
    color: var(--_hint-fg);
    cursor: pointer;
    transition-property: background-color, color;
    transition-duration: var(--_duration);
    transition-timing-function: var(--_easing);
  }

  [part='remove'] svg,
  [part='error-icon'] svg,
  .rejection-icon svg {
    display: block;
    inline-size: var(--_small-icon-size);
    block-size: var(--_small-icon-size);
  }

  @media (hover: hover) {
    [part='remove']:not(:disabled):hover {
      background-color: var(--_remove-bg-hover);
      color: var(--_fg);
    }
  }

  [part='remove']:disabled {
    cursor: default;
  }

  /* Rejections and the error: body-sm through the error tokens, an icon on the first line. */
  [part='rejections'] > li,
  [part='error'] {
    color: var(--_error-fg);
    font-size: var(--minnow-file-upload-error-font-size, var(--minnow-type-body-sm-font-size));
    line-height: var(
      --minnow-file-upload-error-line-height,
      var(--minnow-type-body-sm-line-height)
    );
    font-weight: var(
      --minnow-file-upload-error-font-weight,
      var(--minnow-type-body-sm-font-weight)
    );
    letter-spacing: var(
      --minnow-file-upload-error-letter-spacing,
      var(--minnow-type-body-sm-letter-spacing)
    );
    overflow-wrap: anywhere;
  }

  [part='rejections'] > li {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    column-gap: var(--minnow-space-1);
    background-color: var(--_rejection-bg);
  }

  [part='error'] {
    display: flex;
    align-items: start;
    gap: var(--minnow-space-1);
  }

  [part='error-icon'],
  .rejection-icon {
    display: inline-flex;
    flex: none;
    margin-block-start: calc((1lh - var(--_small-icon-size)) / 2);
    color: var(--_error-icon);
  }

  :host(:state(disabled)) [part='label'],
  :host(:state(disabled)) [part='drop-text'],
  :host(:state(disabled)) [part='hint'],
  :host(:state(disabled)) [part='icon'],
  :host(:state(disabled)) [part='file-name'],
  :host(:state(disabled)) [part='file-size'],
  :host(:state(disabled)) [part='file-type'],
  :host(:state(disabled)) [part='remove'] {
    color: var(--_fg-disabled);
  }

  @media (forced-colors: active) {
    :host {
      --_fg: CanvasText;
      --_hint-fg: CanvasText;
      --_error-fg: CanvasText;
      --_error-icon: CanvasText;
      --_fg-disabled: GrayText;
      --_zone-bg: Canvas;
      --_zone-bg-dragover: Canvas;
      --_zone-bg-disabled: Canvas;
      --_zone-border-color: ButtonText;
      --_zone-border-color-hover: Highlight;
      --_zone-border-color-dragover: Highlight;
      --_zone-border-color-invalid: CanvasText;
      --_zone-border-color-disabled: GrayText;
      --_icon-bg: Canvas;
      --_icon-color: CanvasText;
      --_drop-text-color: CanvasText;
      --_drop-text-color-dragover: CanvasText;
      --_divider: CanvasText;
      --_type-bg: Canvas;
      --_type-color: CanvasText;
      --_size-color: CanvasText;
      --_rejection-bg: Canvas;
      --_remove-bg-hover: Canvas;
      --_tile-edge: CanvasText;
      --_ring-color: Highlight;
      --_ring-gap: Canvas;
      --minnow-button-border-color: ButtonBorder;
      --minnow-button-fg-disabled: GrayText;
    }

    [part='button'],
    [part='remove'],
    [part='button']:focus-visible,
    [part='remove']:focus-visible {
      box-shadow: none;
    }
  }
`;
