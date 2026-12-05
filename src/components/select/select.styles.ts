import { css } from 'lit';

/**
 * Styles for minnow-select. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values
 * inside the forced-colors block. Logical properties only. Positioning of the listbox comes
 * from `anchoredPopupStyles` (src/internal/anchored-popup.ts), applied before these styles,
 * with the list opt-ins from decision P: start alignment, anchor width, and scrolling.
 *
 * State styling: `:host([open])`, `:host(:state(disabled))` (set by the shared mixin), and the
 * option part names (`option-active`, `option-selected`, `option-disabled`). Pointer hover on
 * an option does not move the active option; it draws an inset outline in the trigger's hover
 * border color.
 *
 * The committed option's check mark is generated content with empty alternative text
 * (`content: '✓' / ''`), so it is not part of the option's accessible name, and it uses
 * currentColor, so it stays visible in forced colors.
 *
 * The active option has a tinted background and an indicator bar at its inline-start edge
 * (a `::before`, so it flips sides in RTL), so it is not shown by color alone.
 *
 * Motion: only the combobox border eases, over `--minnow-motion-duration-short` (0s under
 * prefers-reduced-motion). Moving the active option is never animated, so keyboard movement
 * is instant.
 *
 * Forced colors: trigger border ButtonText; active option Highlight / HighlightText with the
 * indicator in HighlightText; disabled text GrayText; listbox border CanvasText and no shadow
 * (the border carries the edge).
 */
export const styles = css`
  :host {
    display: inline-block;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: inline-flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--minnow-select-gap, var(--minnow-space-2));
    color: var(--minnow-select-fg, var(--minnow-color-text));
  }

  [part='label'] {
    font-weight: var(--minnow-font-weight-medium);
  }

  [part='label'][hidden] {
    display: none;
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

  [part='trigger'] {
    display: flex;
    align-items: center;
    gap: var(--minnow-select-gap, var(--minnow-space-2));
    box-sizing: border-box;
    min-block-size: var(--minnow-select-min-size, var(--minnow-size-control-min));
    min-inline-size: var(--minnow-select-min-size, var(--minnow-target-size-min));
    padding-block: var(--minnow-select-padding-block, var(--minnow-space-1));
    padding-inline: var(--minnow-select-padding-inline, var(--minnow-space-3));
    border-style: solid;
    border-width: var(--minnow-select-border-width, var(--minnow-border-width));
    border-color: var(--minnow-select-border-color, var(--minnow-color-border));
    border-radius: var(--minnow-select-radius, var(--minnow-radius-control));
    background-color: var(--minnow-select-bg, var(--minnow-color-surface));
    color: var(--minnow-select-fg, var(--minnow-color-text));
    cursor: pointer;
    user-select: none;
    transition-property: border-color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='value'] {
    flex: 1;
    min-inline-size: var(--minnow-space-0);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  [part='icon'] {
    display: inline-flex;
    flex: none;
    inline-size: var(--minnow-select-icon-size, var(--minnow-control-size));
    block-size: var(--minnow-select-icon-size, var(--minnow-control-size));
  }

  [part='icon'] svg {
    display: block;
    inline-size: inherit;
    block-size: inherit;
  }

  /* Hover only on devices that hover, so touch does not leave a sticky hover color. */
  @media (hover: hover) {
    :host(:not(:state(disabled))) [part='trigger']:hover {
      border-color: var(--minnow-select-border-color-hover, var(--minnow-color-action-bg));
    }

    [part~='option']:not([part~='option-disabled']):hover {
      outline-style: solid;
      outline-width: var(--minnow-select-border-width, var(--minnow-border-width));
      outline-color: var(--minnow-select-border-color-hover, var(--minnow-color-action-bg));
      outline-offset: calc(-1 * var(--minnow-select-border-width, var(--minnow-border-width)));
    }
  }

  :host([open]) [part='trigger'] {
    border-color: var(--minnow-select-border-color-hover, var(--minnow-color-action-bg));
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  [part='trigger']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-select-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-select-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-select-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  [part='trigger']:focus:not(:focus-visible) {
    outline-style: none;
  }

  :host(:state(disabled)) [part='trigger'] {
    border-color: var(--minnow-select-fg-disabled, var(--minnow-color-disabled-fg));
    background-color: var(--minnow-select-bg-disabled, var(--minnow-color-disabled-bg));
    color: var(--minnow-select-fg-disabled, var(--minnow-color-disabled-fg));
    cursor: default;
  }

  :host(:state(disabled)) [part='label'] {
    color: var(--minnow-select-fg-disabled, var(--minnow-color-disabled-fg));
  }

  [part='listbox'] {
    --_minnow-popup-max-block-size: var(
      --minnow-select-listbox-max-block-size,
      var(--minnow-popup-max-block-size)
    );
    box-sizing: border-box;
    margin-block-start: var(--minnow-select-listbox-offset, var(--minnow-space-1));
    padding: var(--minnow-select-listbox-padding, var(--minnow-space-1));
    border-style: solid;
    border-width: var(--minnow-select-border-width, var(--minnow-border-width));
    border-color: var(--minnow-select-listbox-border-color, var(--minnow-color-border-subtle));
    border-radius: var(--minnow-select-listbox-radius, var(--minnow-radius-popup));
    background-color: var(--minnow-select-listbox-bg, var(--minnow-color-surface));
    color: var(--minnow-select-fg, var(--minnow-color-text));
    box-shadow: var(--minnow-select-listbox-shadow, var(--minnow-shadow-raised));
    font: inherit;
    letter-spacing: inherit;
  }

  [part~='option'] {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--minnow-select-gap, var(--minnow-space-2));
    box-sizing: border-box;
    min-block-size: var(--minnow-select-min-size, var(--minnow-target-size-min));
    padding-block: var(--minnow-select-padding-block, var(--minnow-space-2));
    padding-inline: var(--minnow-select-padding-inline, var(--minnow-space-3));
    border-radius: var(--minnow-select-option-radius, var(--minnow-radius-control));
    cursor: pointer;
  }

  [part~='option-selected']::after {
    content: '✓' / '';
    flex: none;
    color: currentColor;
  }

  [part~='option-active'] {
    background-color: var(--minnow-select-option-bg-active, var(--minnow-color-selected-bg));
    color: var(--minnow-select-option-fg-active, var(--minnow-color-selected-fg));
  }

  /* The indicator bar: inset from the option's block edges, rounded, at inline-start. */
  [part~='option-active']::before {
    content: '';
    position: absolute;
    inset-block: var(--minnow-space-2);
    inset-inline-start: var(--minnow-space-0);
    inline-size: var(--minnow-select-option-indicator-width, var(--minnow-indicator-width));
    border-radius: var(--minnow-radius-full);
    background-color: var(--minnow-select-option-indicator-color, var(--minnow-color-action-bg));
  }

  [part~='option-disabled'] {
    color: var(--minnow-select-fg-disabled, var(--minnow-color-disabled-fg));
    cursor: default;
  }

  /* System colors are set only as token values (CLAUDE.md section 4). */
  @media (forced-colors: active) {
    :host {
      --minnow-select-border-color: ButtonText;
      --minnow-select-border-color-hover: ButtonText;
      --minnow-select-option-bg-active: Highlight;
      --minnow-select-option-fg-active: HighlightText;
      --minnow-select-option-indicator-color: HighlightText;
      --minnow-select-listbox-border-color: CanvasText;
      --minnow-select-fg-disabled: GrayText;
      --minnow-select-listbox-shadow: none;
    }
  }
`;
