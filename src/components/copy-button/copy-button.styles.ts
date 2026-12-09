import { css } from 'lit';

/**
 * Styles for minnow-copy-button. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only, so the icon and label mirror in RTL.
 *
 * Look (spec decision 1): quiet, because copying is almost always a secondary action: a flat
 * key on `--minnow-color-surface-key` with a subtle edge and no shadow by default. It keeps its compact size (it often sits in a code block), not Button's 40px.
 * Icon-only buttons are square.
 *
 * State (decision 2): the icon's shape shows the result (copy, check, alert), never a color, so
 * it survives grayscale themes and forced colors. The status text is visually hidden; authors
 * can show it with `::part(status)`.
 *
 * In a toolbar (toolbar.spec.md decision M, extended to Copy Button 2026-12-08): the toolbar's
 * hook sets :state(in-toolbar), and the button is quiet like Button there: no fill or edge at
 * rest, the hover background on hover, 40px tall to line up with its neighbors, and the icon after
 * the label in the subtle text color. Private `--_minnow-copy-button-*` properties carry the
 * defaults, so the component tokens still win.
 *
 * Motion: colors ease, and the success or error icon fades in, over
 * `--minnow-motion-duration-short`, which is 0s under prefers-reduced-motion.
 */
export const styles = css`
  :host {
    display: inline-block;
    --_minnow-copy-button-bg: var(--minnow-color-surface-key);
    --_minnow-copy-button-border-color: var(--minnow-color-border-subtle);
    --_minnow-copy-button-min-size: var(--minnow-target-size-min);
  }

  :host(:state(in-toolbar)) {
    --_minnow-copy-button-bg: transparent;
    --_minnow-copy-button-border-color: transparent;
    --_minnow-copy-button-min-size: var(--minnow-size-control-min);
  }

  /* Quiet: the icon follows the label, as the toolbar's Buttons (drawn order only; it is
     aria-hidden), in the subtle text color unless disabled. */
  :host(:state(in-toolbar)) [part='icon'] {
    order: 1;
  }

  :host(:state(in-toolbar)) [part='base']:not(:disabled) [part='icon'] {
    color: var(--minnow-color-text-subtle);
  }

  [part='base'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--minnow-copy-button-gap, var(--minnow-space-2));
    box-sizing: border-box;
    min-inline-size: var(--minnow-copy-button-min-size, var(--_minnow-copy-button-min-size));
    min-block-size: var(--minnow-copy-button-min-size, var(--_minnow-copy-button-min-size));
    margin: var(--minnow-space-0);
    padding-block: var(--minnow-copy-button-padding-block, var(--minnow-space-1));
    padding-inline: var(--minnow-copy-button-padding-inline, var(--minnow-space-3));
    border-width: var(--minnow-copy-button-border-width, var(--minnow-border-width));
    border-style: solid;
    border-color: var(--minnow-copy-button-border-color, var(--_minnow-copy-button-border-color));
    border-radius: var(--minnow-copy-button-radius, var(--minnow-radius-button));
    background-color: var(--minnow-copy-button-bg, var(--_minnow-copy-button-bg));
    box-shadow: var(--minnow-copy-button-shadow, none);
    color: var(--minnow-copy-button-fg, var(--minnow-color-text));
    font: inherit;
    letter-spacing: inherit;
    line-height: inherit;
    text-align: center;
    cursor: pointer;
    transition-property: background-color, border-color, color, box-shadow;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  /* Icon only: block padding on every side, so the button is square. */
  [part='base']:has([part='label'][hidden]) {
    padding-inline: var(--minnow-copy-button-padding-block, var(--minnow-space-1));
  }

  [part='icon'],
  [part='label'] {
    display: inline-flex;
    align-items: center;
  }

  [data-icon] {
    display: inline-flex;
  }

  [part='icon'] svg,
  [part='icon'] ::slotted(*) {
    display: block;
    inline-size: var(--minnow-copy-button-icon-size, 1em);
    block-size: var(--minnow-copy-button-icon-size, 1em);
  }

  /* The result icon fades in; the copy icon returns without one. */
  :host(:state(copied)) [data-icon='success'],
  :host(:state(error)) [data-icon='error'] {
    animation: minnow-copy-button-arrive var(--minnow-motion-duration-short)
      var(--minnow-motion-easing);
  }

  @keyframes minnow-copy-button-arrive {
    from {
      opacity: 0;
    }
  }

  /* Hover only on devices that hover, so touch does not leave a sticky hover color. */
  @media (hover: hover) {
    [part='base']:hover:not(:disabled) {
      background-color: var(--minnow-copy-button-bg-hover, var(--minnow-color-surface-hover));
    }
  }

  [part='base']:active:not(:disabled) {
    box-shadow: var(--minnow-copy-button-shadow-active, none);
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  [part='base']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-focus-ring-width);
    outline-color: var(--minnow-copy-button-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-focus-ring-offset);
  }

  [part='base']:focus:not(:focus-visible) {
    outline-style: none;
  }

  /* Disabled: own attribute or a disabled ancestor fieldset (the inner button carries both). */
  [part='base']:disabled {
    color: var(--minnow-copy-button-fg-disabled, var(--minnow-color-disabled-fg));
    box-shadow: none;
    cursor: not-allowed;
  }

  /*
   * The live region: out of sight, still in the accessibility tree (decision 2). The 1px box is
   * the visually-hidden technique (some screen readers skip a zero-size element), not a theme
   * value, so it has no token.
   */
  [part='status'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /*
   * Forced colors: the native button already gets ButtonText / ButtonFace, and the icons follow
   * through currentColor. Give it a ButtonBorder edge and GrayText when disabled. System colors
   * are set only as token values (CLAUDE.md section 4); the key shadow is removed directly
   * (CLAUDE.md section 5, Forced colors row).
   */
  @media (forced-colors: active) {
    :host {
      --minnow-copy-button-border-color: ButtonBorder;
      --minnow-copy-button-fg-disabled: GrayText;
    }

    [part='base'] {
      box-shadow: none;
    }

    :host(:state(in-toolbar)) [part='base'] [part='icon'] {
      color: inherit;
    }
  }

  /* Last, so it wins over the display rules above. */
  :host([hidden]),
  [hidden] {
    display: none;
  }
`;
