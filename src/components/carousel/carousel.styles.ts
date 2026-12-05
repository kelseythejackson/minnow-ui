import { css } from 'lit';

/**
 * Styles for minnow-carousel and minnow-carousel-slide. Every value is a component token with a
 * semantic fallback (CLAUDE.md section 4); system colors appear only as token values inside the
 * forced-colors blocks. Logical properties only.
 *
 * Layout: the controls row (rotation, previous, next, then the picker), then the shown slide, in
 * the same order as the reading and Tab order (APG: the controls come first).
 *
 * Buttons (decision F): icon buttons drawn with Button's `--minnow-button-*` tokens, so they match
 * `<minnow-button>`; at least 24 × 24 CSS px (`--minnow-button-min-size`), with Button's focus
 * ring. The previous and next chevrons are mirrored in right-to-left.
 *
 * Picker: each tab is a 24px target with a dot (`--minnow-carousel-tab-size`) drawn inside it, in
 * `--minnow-carousel-tab-color`, and the selected one in `--minnow-carousel-tab-color-selected`
 * and larger (so the state isn't color alone).
 *
 * Motion (decision H): a newly shown slide fades in over `--minnow-carousel-transition` (0s under
 * reduced motion, as every motion token).
 *
 * Forced colors: buttons get Button's treatment (a visible edge); dots are ButtonText, the
 * selected one Highlight.
 */
export const styles = css`
  :host {
    display: block;
    --_gap: var(--minnow-carousel-gap, var(--minnow-space-2));
    --_tab-size: var(--minnow-carousel-tab-size, var(--minnow-space-3));
    --_tab-color: var(--minnow-carousel-tab-color, var(--minnow-color-border));
    --_tab-selected: var(--minnow-carousel-tab-color-selected, var(--minnow-color-action-bg));
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: flex;
    flex-direction: column;
    gap: var(--_gap);
  }

  [part='controls'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--_gap);
  }

  [part='rotation'],
  [part='previous'],
  [part='next'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-inline-size: var(--minnow-button-min-size, var(--minnow-target-size-min));
    min-block-size: var(--minnow-button-min-size, var(--minnow-target-size-min));
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-2);
    border-width: var(--minnow-button-border-width, var(--minnow-border-width));
    border-style: solid;
    border-color: var(--minnow-button-border-color, transparent);
    border-radius: var(--minnow-button-radius, var(--minnow-radius-button));
    background-color: var(--minnow-button-bg, var(--minnow-color-neutral-solid-bg));
    color: var(--minnow-button-fg, var(--minnow-color-neutral-solid-fg));
    font: inherit;
    cursor: pointer;
    transition-property: background-color, border-color, color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='rotation'] svg,
  [part='previous'] svg,
  [part='next'] svg {
    display: block;
    inline-size: var(--minnow-control-size);
    block-size: var(--minnow-control-size);
  }

  :host(:dir(rtl)) [part='previous'] svg,
  :host(:dir(rtl)) [part='next'] svg {
    transform: scaleX(-1);
  }

  @media (hover: hover) {
    [part='rotation']:hover,
    [part='previous']:hover,
    [part='next']:hover {
      background-color: var(--minnow-button-bg-hover, var(--minnow-color-neutral-solid-bg-hover));
    }
  }

  [part='rotation']:active,
  [part='previous']:active,
  [part='next']:active {
    background-color: var(--minnow-button-bg-active, var(--minnow-color-neutral-solid-bg-pressed));
  }

  [part='rotation']:focus-visible,
  [part='previous']:focus-visible,
  [part='next']:focus-visible,
  [part='tab']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-button-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-button-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-button-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  :is([part='rotation'], [part='previous'], [part='next'], [part='tab']):focus:not(:focus-visible) {
    outline-style: none;
  }

  [part='picker'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }

  /* A 24px target with the dot drawn inside it (WCAG 2.5.8). */
  [part='tab'] {
    display: inline-grid;
    place-items: center;
    box-sizing: border-box;
    min-inline-size: var(--minnow-target-size-min);
    min-block-size: var(--minnow-target-size-min);
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    border: none;
    border-radius: var(--minnow-radius-full);
    background: none;
    cursor: pointer;
  }

  [part='tab']::before {
    content: '';
    inline-size: var(--_tab-size);
    block-size: var(--_tab-size);
    box-sizing: border-box;
    border-radius: var(--minnow-radius-full);
    border: var(--minnow-border-width) solid var(--_tab-color);
    background-color: transparent;
  }

  [part='tab'][aria-selected='true']::before {
    inline-size: calc(var(--_tab-size) * 1.5);
    block-size: calc(var(--_tab-size) * 1.5);
    border-color: var(--_tab-selected);
    background-color: var(--_tab-selected);
  }

  @media (forced-colors: active) {
    :host {
      --minnow-button-border-color: ButtonBorder;
      --_tab-color: ButtonText;
      --_tab-selected: Highlight;
    }

    [part='tab']::before {
      forced-color-adjust: none;
    }
  }
`;

export const slideStyles = css`
  :host {
    display: block;
    transition-property: opacity;
    transition-duration: var(--minnow-carousel-transition, var(--minnow-motion-duration-medium));
    transition-timing-function: var(--minnow-motion-easing);
  }

  :host([hidden]) {
    display: none;
  }

  /* Only the shown slide renders (decision E). */
  :host(:not(:state(shown))) {
    display: none;
  }

  /* A newly shown slide fades in (decision H); the token is 0s under reduced motion. */
  @starting-style {
    :host(:state(shown)) {
      opacity: 0;
    }
  }
`;
