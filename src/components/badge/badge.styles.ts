import { css } from 'lit';

/**
 * Styles for `<minnow-badge>` (badge.spec.md, Tokens, with amendments V1–V3; badge.visual.md). Every
 * value is a component token with a semantic fallback from src/tokens/tokens.css (CLAUDE.md
 * section 4); system colors appear only as token values inside the forced-colors block. Logical
 * properties only, except `translate`, which has no logical form and is mirrored with `:dir(rtl)`.
 *
 * Tones: each `variant` block sets the private `--_minnow-badge-tone-*` properties, soft and solid,
 * so the component tokens (`--minnow-badge-bg`, ...) still win. Unset is neutral. Info has no solid
 * tone: it uses `info-border` with `text-inverse` (badge.visual.md, assumption 5).
 *
 * Shape: one line of label-sm text (its own line height, not the page's: CLAUDE.md section 5,
 * Button sizes) inside a 1px transparent edge that forced colors draw. The radius is half the
 * one-line height, so one line is a pill and wrapped text has rounded corners (amendment V1); the
 * minimum width is the same height, so one character is a circle.
 *
 * Motion (decisions G, H; docs/guides/theming.md section 5, second exception): three runs of
 * `--minnow-motion-duration-loop`, then still. Reduced motion swaps both for a ring that fades in
 * place, 2px outside the badge (amendment V3), so nothing moves or scales.
 */
export const styles = css`
  :host {
    display: inline-flex;
    max-inline-size: 100%;
    vertical-align: middle;
    --_minnow-badge-tone-bg: var(--minnow-color-surface-hover);
    --_minnow-badge-tone-fg: var(--minnow-color-text);
    --_minnow-badge-tone-solid-bg: var(--minnow-color-neutral-solid-bg);
    --_minnow-badge-tone-solid-fg: var(--minnow-color-neutral-solid-fg);
    --_minnow-badge-tone-ring: var(--minnow-color-border);
  }

  :host([hidden]),
  :host(:state(empty)) {
    display: none;
  }

  :host([variant='info']) {
    --_minnow-badge-tone-bg: var(--minnow-color-info-bg);
    --_minnow-badge-tone-fg: var(--minnow-color-info-fg);
    --_minnow-badge-tone-solid-bg: var(--minnow-color-info-border);
    --_minnow-badge-tone-solid-fg: var(--minnow-color-text-inverse);
    --_minnow-badge-tone-ring: var(--minnow-color-info-border);
  }

  :host([variant='success']) {
    --_minnow-badge-tone-bg: var(--minnow-color-success-bg);
    --_minnow-badge-tone-fg: var(--minnow-color-success-fg);
    --_minnow-badge-tone-solid-bg: var(--minnow-color-success-solid-bg);
    --_minnow-badge-tone-solid-fg: var(--minnow-color-success-solid-fg);
    --_minnow-badge-tone-ring: var(--minnow-color-success-border);
  }

  :host([variant='warning']) {
    --_minnow-badge-tone-bg: var(--minnow-color-warning-bg);
    --_minnow-badge-tone-fg: var(--minnow-color-warning-fg);
    --_minnow-badge-tone-solid-bg: var(--minnow-color-warning-solid-bg);
    --_minnow-badge-tone-solid-fg: var(--minnow-color-warning-solid-fg);
    --_minnow-badge-tone-ring: var(--minnow-color-warning-border);
  }

  :host([variant='danger']) {
    --_minnow-badge-tone-bg: var(--minnow-color-danger-bg);
    --_minnow-badge-tone-fg: var(--minnow-color-danger-fg);
    --_minnow-badge-tone-solid-bg: var(--minnow-color-danger-solid-bg);
    --_minnow-badge-tone-solid-fg: var(--minnow-color-danger-solid-fg);
    --_minnow-badge-tone-ring: var(--minnow-color-danger-border);
  }

  :host([solid]),
  :host([dot]) {
    --_minnow-badge-tone-bg: var(--_minnow-badge-tone-solid-bg);
    --_minnow-badge-tone-fg: var(--_minnow-badge-tone-solid-fg);
  }

  [part='base'] {
    --_minnow-badge-border-width: var(--minnow-badge-border-width, var(--minnow-border-width));
    --_minnow-badge-ring-offset: var(--minnow-badge-ring-offset, var(--minnow-focus-ring-offset));
    --_minnow-badge-ring-width: calc(2 * var(--minnow-border-width));
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--minnow-badge-gap, var(--minnow-space-1));
    box-sizing: border-box;
    min-inline-size: calc(1lh + 2 * var(--_minnow-badge-border-width));
    max-inline-size: 100%;
    padding-block: 0;
    padding-inline: var(--minnow-badge-padding-inline, var(--minnow-space-1));
    border: var(--_minnow-badge-border-width) solid var(--minnow-badge-border-color, transparent);
    border-radius: var(
      --minnow-badge-radius,
      calc((1lh + 2 * var(--_minnow-badge-border-width)) / 2)
    );
    background-color: var(--minnow-badge-bg, var(--_minnow-badge-tone-bg));
    color: var(--minnow-badge-fg, var(--_minnow-badge-tone-fg));
    font-size: var(--minnow-badge-font-size, var(--minnow-type-label-sm-font-size));
    line-height: var(--minnow-badge-line-height, var(--minnow-type-label-sm-line-height));
    font-weight: var(--minnow-badge-font-weight, var(--minnow-type-label-sm-font-weight));
    letter-spacing: var(--minnow-badge-letter-spacing, var(--minnow-type-label-sm-letter-spacing));
    font-variant-numeric: tabular-nums;
  }

  /* A long status wraps inside the badge (reflow, WCAG 1.4.10; amendment V1). */
  .text {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  /* Counts never wrap. */
  .count {
    white-space: nowrap;
  }

  ::slotted([slot='start']),
  ::slotted([slot='end']) {
    flex: none;
  }

  .read {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Dot: a small solid circle; its text is read, not shown (decision C). */
  :host([dot]) [part='base'] {
    inline-size: var(--minnow-badge-dot-size, var(--minnow-space-2));
    block-size: var(--minnow-badge-dot-size, var(--minnow-space-2));
    min-inline-size: 0;
    padding: 0;
    border-radius: var(--minnow-radius-full);
  }

  :host([dot]) ::slotted([slot='start']),
  :host([dot]) ::slotted([slot='end']) {
    display: none;
  }

  /* Corner (decision L): centered on the containing block's block-start, inline-end corner, outlined
     in the page color so it separates from what it overlaps (amendment V2). */
  :host([corner]) {
    position: absolute;
    inset-block-start: 0;
    inset-inline-end: 0;
    z-index: 1;
    translate: 50% -50%;
    pointer-events: none;
  }

  :host([corner]:dir(rtl)) {
    translate: -50% -50%;
  }

  :host([corner]) [part='base'] {
    outline: var(--minnow-badge-corner-outline-width, calc(2 * var(--minnow-border-width))) solid
      var(--minnow-badge-corner-outline-color, var(--minnow-color-surface));
    outline-offset: 0;
  }

  /* The attention ring sits outside the badge by the ring offset (amendment V3). */
  [part='ring'] {
    --_minnow-badge-ring-outset: calc(
      var(--_minnow-badge-border-width) + var(--_minnow-badge-ring-offset) +
        var(--_minnow-badge-ring-width)
    );
    position: absolute;
    inset: calc(-1 * var(--_minnow-badge-ring-outset));
    box-sizing: border-box;
    border: var(--_minnow-badge-ring-width) solid
      var(--minnow-badge-pulse-color, var(--_minnow-badge-tone-ring));
    border-radius: var(--minnow-radius-full);
    opacity: 0;
    pointer-events: none;
  }

  :host([attention='pulse']) [part='ring'] {
    animation: minnow-badge-pulse var(--minnow-motion-duration-loop) var(--minnow-motion-easing) 3;
  }

  :host([attention='bounce']) [part='base'] {
    animation: minnow-badge-bounce var(--minnow-motion-duration-loop) 3;
  }

  @keyframes minnow-badge-pulse {
    from {
      scale: 1;
      opacity: 0.6;
    }
    to {
      scale: 1.6;
      opacity: 0;
    }
  }

  /* Up with the motion easing, down with ease-in, still for the last third of each run. */
  @keyframes minnow-badge-bounce {
    0% {
      transform: translateY(0);
      animation-timing-function: var(--minnow-motion-easing);
    }
    33% {
      transform: translateY(calc(-1 * var(--minnow-badge-bounce-distance, var(--minnow-space-1))));
      animation-timing-function: ease-in;
    }
    66%,
    100% {
      transform: translateY(0);
    }
  }

  @keyframes minnow-badge-fade {
    0%,
    100% {
      opacity: 0;
    }
    50% {
      opacity: 0.8;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :host([attention]) [part='base'] {
      animation: none;
    }

    :host([attention]) [part='ring'] {
      animation: minnow-badge-fade var(--minnow-motion-duration-loop) ease-in-out 3;
    }
  }

  @media (forced-colors: active) {
    [part='base'] {
      --minnow-badge-bg: Canvas;
      --minnow-badge-fg: CanvasText;
      --minnow-badge-border-color: CanvasText;
      --minnow-badge-pulse-color: CanvasText;
      --minnow-badge-corner-outline-color: Canvas;
      box-shadow: none;
    }

    :host([dot]) [part='base'] {
      --minnow-badge-bg: CanvasText;
      forced-color-adjust: none;
    }
  }
`;
