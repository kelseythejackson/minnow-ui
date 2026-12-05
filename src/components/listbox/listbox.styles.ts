import { css } from 'lit';

/**
 * Styles for minnow-listbox. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only.
 *
 * Layout: the label above the listbox; the listbox scrolls past `--minnow-listbox-max-block-size`
 * (decision L). Each option is a two-column grid: the check mark's column at inline-start (kept
 * empty on unselected options, so the text lines up), then the text.
 *
 * States (part names set by the listbox, and `:state(disabled)` from the shared mixin):
 * - selected (`option-selected`): a tinted background and the check mark, so it isn't color alone;
 * - active (`option-active`): an inset outline in the focus-ring color, only while the listbox has
 *   focus (from a click too, since the arrows then move from it); the listbox itself gets the
 *   focus ring only for keyboard focus (`:focus-visible`);
 * - hover (devices that hover): an inset outline in the hover color, as Select; it never moves the
 *   active option;
 * - disabled options and a disabled listbox: the disabled colors, default cursor.
 *
 * Motion: none. Selecting and moving are instant.
 *
 * Forced colors: listbox border CanvasText; selected options Highlight / HighlightText (the check
 * mark is currentColor); the active outline and hover outline CanvasText, the active one inset a
 * further ring's width so it sits inside a selected option's Highlight; disabled text GrayText.
 */
export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--minnow-listbox-gap, var(--minnow-space-2));
    color: var(--minnow-listbox-fg, var(--minnow-color-text));
  }

  [part='label'] {
    font-weight: var(--minnow-font-weight-medium);
  }

  [part='label'][hidden] {
    display: none;
  }

  /* hide-label: the label stays the accessible name but isn't shown (CLAUDE.md section 6, Labels).
     1px is part of the visually-hidden technique, not a theme value (as Select). */
  :host([hide-label]) [part='label'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  [part='listbox'] {
    box-sizing: border-box;
    max-block-size: var(--minnow-listbox-max-block-size, var(--minnow-size-listbox));
    overflow-y: auto;
    padding: var(--minnow-listbox-padding, var(--minnow-space-1));
    border-style: solid;
    border-width: var(--minnow-listbox-border-width, var(--minnow-border-width));
    border-color: var(--minnow-listbox-border-color, var(--minnow-color-border));
    border-radius: var(--minnow-listbox-radius, var(--minnow-radius-control));
    background-color: var(--minnow-listbox-bg, var(--minnow-color-surface));
    color: var(--minnow-listbox-fg, var(--minnow-color-text));
    user-select: none;
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  [part='listbox']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-listbox-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-listbox-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-listbox-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  [part='listbox']:focus:not(:focus-visible) {
    outline-style: none;
  }

  [part='group-label'] {
    padding-block: var(--minnow-listbox-option-padding-block, var(--minnow-space-2));
    padding-inline: var(--minnow-listbox-option-padding-inline, var(--minnow-space-3));
    color: var(--minnow-listbox-group-label-fg, var(--minnow-color-text-subtle));
    font-size: var(--minnow-font-size-sm);
    font-weight: var(--minnow-font-weight-strong);
  }

  [part~='option'] {
    display: grid;
    grid-template-columns: var(--minnow-control-size) 1fr;
    align-items: center;
    column-gap: var(--minnow-space-2);
    box-sizing: border-box;
    min-block-size: var(--minnow-listbox-option-min-size, var(--minnow-target-size-min));
    padding-block: var(--minnow-listbox-option-padding-block, var(--minnow-space-2));
    padding-inline: var(--minnow-listbox-option-padding-inline, var(--minnow-space-3));
    border-radius: var(--minnow-listbox-radius, var(--minnow-radius-control));
    cursor: pointer;
  }

  /* Text sits in the second column whether or not the check mark is there. */
  [part~='option'] > span:not([part]) {
    grid-column: 2;
    min-inline-size: var(--minnow-space-0);
    overflow-wrap: anywhere;
  }

  [part='check'] {
    grid-column: 1;
    display: inline-flex;
  }

  [part='check'] svg {
    display: block;
    inline-size: var(--minnow-control-size);
    block-size: var(--minnow-control-size);
  }

  [part~='option-selected'] {
    background-color: var(--minnow-listbox-option-bg-selected, var(--minnow-color-selected-bg));
    color: var(--minnow-listbox-option-fg-selected, var(--minnow-color-selected-fg));
  }

  /* Hover only on devices that hover, so touch does not leave a sticky outline. */
  @media (hover: hover) {
    :host(:not(:state(disabled))) [part~='option']:not([part~='option-disabled']):hover {
      outline-style: solid;
      outline-width: var(--minnow-listbox-border-width, var(--minnow-border-width));
      outline-color: var(--minnow-listbox-border-color-hover, var(--minnow-color-action-bg));
      outline-offset: calc(-1 * var(--minnow-listbox-border-width, var(--minnow-border-width)));
    }
  }

  /* The active option, while the listbox has focus: drawn after hover so it wins. */
  [part='listbox']:focus [part~='option-active'] {
    outline-style: solid;
    outline-width: var(--minnow-listbox-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-listbox-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: calc(
      -1 * var(--minnow-listbox-focus-ring-width, var(--minnow-focus-ring-width))
    );
  }

  [part~='option-disabled'] {
    color: var(--minnow-listbox-fg-disabled, var(--minnow-color-disabled-fg));
    cursor: default;
  }

  :host(:state(disabled)) [part='listbox'] {
    border-color: var(--minnow-listbox-fg-disabled, var(--minnow-color-disabled-fg));
    background-color: var(--minnow-listbox-bg-disabled, var(--minnow-color-disabled-bg));
    color: var(--minnow-listbox-fg-disabled, var(--minnow-color-disabled-fg));
  }

  :host(:state(disabled)) [part~='option'],
  :host(:state(disabled)) [part='label'],
  :host(:state(disabled)) [part='group-label'] {
    color: var(--minnow-listbox-fg-disabled, var(--minnow-color-disabled-fg));
    cursor: default;
  }

  /* System colors are set only as token values (CLAUDE.md section 4). */
  @media (forced-colors: active) {
    :host {
      --minnow-listbox-border-color: CanvasText;
      --minnow-listbox-border-color-hover: CanvasText;
      --minnow-listbox-option-bg-selected: Highlight;
      --minnow-listbox-option-fg-selected: HighlightText;
      --minnow-listbox-focus-ring-color: CanvasText;
      --minnow-listbox-fg-disabled: GrayText;
    }

    /* The active outline sits on a Highlight background when the option is also selected. */
    /* Drawn a ring's width further in, so it sits inside a selected option's Highlight
       background (contrast with Highlight) rather than at its edge against Canvas. */
    [part='listbox']:focus [part~='option-active'] {
      outline-offset: calc(
        -2 * var(--minnow-listbox-focus-ring-width, var(--minnow-focus-ring-width))
      );
    }
  }
`;
