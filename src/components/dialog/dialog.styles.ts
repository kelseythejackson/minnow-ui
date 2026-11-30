import { css } from 'lit';

/**
 * Styles for minnow-dialog. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only inside the
 * forced-colors block. Logical properties only, so the close button sits at the inline end.
 *
 * Layout: the native <dialog> is a column of header, body, and footer while open (the UA keeps
 * it `display: none` while closed, so `display` is set only for `[open]`). The body scrolls; the
 * header and footer stay in place. The box never outgrows the viewport: its width is the smaller
 * of the token and the viewport minus `--minnow-space-4` on each side, and its height is capped
 * the same way with `--minnow-space-6`.
 *
 * Backdrop: `::backdrop` inherits custom properties from the dialog, so the token reaches it.
 *
 * Motion: none. Opening and closing are instant, so reduced motion needs no override.
 *
 * Forced colors: the shadow and the backdrop color are removed by the browser, so the box gets a
 * `CanvasText` border, set directly (not through a token an author could override; CLAUDE.md
 * section 5, Forced colors row).
 */
export const styles = css`
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  [part='dialog'] {
    box-sizing: border-box;
    inline-size: min(
      100% - 2 * var(--minnow-space-4),
      var(--minnow-dialog-inline-size, var(--minnow-size-dialog))
    );
    max-inline-size: none;
    max-block-size: min(
      100dvh - 2 * var(--minnow-space-6),
      var(--minnow-dialog-max-block-size, 100dvh - 2 * var(--minnow-space-6))
    );
    margin: auto;
    padding: var(--minnow-space-0);
    border: var(--minnow-border-width) solid var(--minnow-dialog-border-color, transparent);
    border-radius: var(--minnow-dialog-radius, var(--minnow-radius-popup));
    background-color: var(--minnow-dialog-bg, var(--minnow-color-surface));
    color: var(--minnow-dialog-fg, var(--minnow-color-text));
    box-shadow: var(--minnow-dialog-shadow, var(--minnow-shadow-raised));
    overflow: hidden;
  }

  [part='dialog'][open] {
    display: flex;
    flex-direction: column;
  }

  [part='dialog']::backdrop {
    background-color: var(--minnow-dialog-backdrop, var(--minnow-color-backdrop));
  }

  [part='header'] {
    display: flex;
    align-items: flex-start;
    gap: var(--minnow-dialog-gap, var(--minnow-space-4));
    padding: var(--minnow-dialog-padding, var(--minnow-space-6));
    padding-block-end: var(--minnow-space-0);
  }

  [part='heading'] {
    flex: 1 1 auto;
    min-inline-size: var(--minnow-space-0);
  }

  /* The author's heading keeps its level and size; only the browser's margins go. */
  [part='heading'] ::slotted(*) {
    margin: var(--minnow-space-0);
  }

  [part='close-button'] {
    display: inline-grid;
    place-items: center;
    flex: none;
    box-sizing: border-box;
    min-inline-size: var(--minnow-target-size-min);
    min-block-size: var(--minnow-target-size-min);
    margin-block-start: calc(-1 * var(--minnow-space-1));
    margin-inline-end: calc(-1 * var(--minnow-space-1));
    padding: var(--minnow-space-1);
    border: none;
    border-radius: var(--minnow-radius-control);
    background-color: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    transition-property: background-color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='close-button'] svg {
    display: block;
    inline-size: var(--minnow-control-size);
    block-size: var(--minnow-control-size);
  }

  @media (hover: hover) {
    [part='close-button']:hover {
      background-color: var(--minnow-color-surface-hover);
    }
  }

  [part='close-button']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-focus-ring-width);
    outline-color: var(--minnow-dialog-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-focus-ring-offset);
  }

  [part='close-button']:focus:not(:focus-visible) {
    outline-style: none;
  }

  [part='body'] {
    flex: 1 1 auto;
    min-block-size: var(--minnow-space-0);
    overflow: auto;
    padding-block: var(--minnow-dialog-gap, var(--minnow-space-4));
    padding-inline: var(--minnow-dialog-padding, var(--minnow-space-6));
  }

  /* The body is focusable only while it scrolls (keyboard scrolling); inset ring, since the
     dialog clips overflow. */
  [part='body']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-focus-ring-width);
    outline-color: var(--minnow-dialog-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: calc(-1 * var(--minnow-focus-ring-width));
  }

  [part='body']:focus:not(:focus-visible) {
    outline-style: none;
  }

  [part='body'] ::slotted(:first-child) {
    margin-block-start: var(--minnow-space-0);
  }

  [part='body'] ::slotted(:last-child) {
    margin-block-end: var(--minnow-space-0);
  }

  [part='footer'] {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--minnow-space-2);
    padding: var(--minnow-dialog-padding, var(--minnow-space-6));
    padding-block-start: var(--minnow-space-0);
  }

  /* An empty header or footer takes no space; the body then takes the full padding there. */
  [part='header'][hidden],
  [part='footer'][hidden] {
    display: none;
  }

  [part='header'][hidden] + [part='body'] {
    padding-block-start: var(--minnow-dialog-padding, var(--minnow-space-6));
  }

  [part='body']:has(+ [part='footer'][hidden]) {
    padding-block-end: var(--minnow-dialog-padding, var(--minnow-space-6));
  }

  @media (forced-colors: active) {
    [part='dialog'] {
      border-color: CanvasText;
      box-shadow: none;
    }
  }
`;
