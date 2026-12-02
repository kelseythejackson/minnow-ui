import { css } from 'lit';

/**
 * Styles for minnow-accordion. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only, so the accordion mirrors in RTL.
 *
 * Look: a box with an edge, a divider between items, and full-width headers. A button sizes to
 * its content, so the accordion sets Disclosure's `--minnow-disclosure-button-inline-size`.
 *
 * Item defaults: the headers and panels are Disclosure's, themed with `--minnow-disclosure-*`
 * tokens. The accordion sets defaults for them on its slotted items (spec, Tokens). Styles
 * from outside the shadow root win over `::slotted()`, so an author's value on an item or a
 * page-wide value still applies.
 *
 * - Headers: roomier padding, and square corners so the hover color meets the dividers.
 * - Focus: the ring is drawn inside the button (a negative offset), so the box's edge and the
 *   neighboring items never cover it.
 *
 * Motion: none of its own; Disclosure's hover color, opening, and closing ease over motion
 * tokens, 0s under prefers-reduced-motion (disclosure.spec.md, amendment M1–M7).
 *
 * Forced colors: the edge and dividers become `CanvasText`, set as token values.
 */
export const styles = css`
  :host {
    display: block;
    /* Internal: the box's radius minus its edge, for the outer headers' corners. */
    --_minnow-accordion-inner-radius: calc(
      var(--minnow-accordion-radius, var(--minnow-radius-box)) - var(
          --minnow-accordion-border-width,
          var(--minnow-border-width)
        )
    );
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    border-width: var(--minnow-accordion-border-width, var(--minnow-border-width));
    border-style: solid;
    border-color: var(--minnow-accordion-border-color, var(--minnow-color-border-subtle));
    border-radius: var(--minnow-accordion-radius, var(--minnow-radius-box));
    background-color: var(--minnow-accordion-bg, var(--minnow-color-surface));
  }

  ::slotted(minnow-accordion-item) {
    --minnow-disclosure-button-inline-size: 100%;
    --minnow-disclosure-padding-block: var(--minnow-space-3);
    --minnow-disclosure-padding-inline: var(--minnow-space-4);
    --minnow-disclosure-content-padding: var(--minnow-space-4);
    --minnow-disclosure-radius: var(--minnow-radius-none);
    --minnow-disclosure-focus-ring-offset: calc(
      -1 * (var(--minnow-focus-ring-width) + var(--minnow-focus-ring-offset))
    );
  }

  /*
   * The outer headers follow the box's rounded corners (its radius minus its edge), so the hover
   * color stays inside them without clipping the panels. Both sides round equally, so the
   * physical corner order of the shorthand mirrors correctly in RTL.
   */
  ::slotted(minnow-accordion-item:first-child) {
    --minnow-disclosure-radius: var(--_minnow-accordion-inner-radius)
      var(--_minnow-accordion-inner-radius) var(--minnow-radius-none) var(--minnow-radius-none);
  }

  ::slotted(minnow-accordion-item:last-child:not([open])) {
    --minnow-disclosure-radius: var(--minnow-radius-none) var(--minnow-radius-none)
      var(--_minnow-accordion-inner-radius) var(--_minnow-accordion-inner-radius);
  }

  ::slotted(minnow-accordion-item:only-child:not([open])) {
    --minnow-disclosure-radius: var(--_minnow-accordion-inner-radius);
  }

  /* A divider above every item but the first. */
  ::slotted(minnow-accordion-item:not(:first-child)) {
    border-block-start-width: var(--minnow-accordion-border-width, var(--minnow-border-width));
    border-block-start-style: solid;
    border-block-start-color: var(
      --minnow-accordion-border-color,
      var(--minnow-color-border-subtle)
    );
  }

  @media (forced-colors: active) {
    :host {
      --minnow-accordion-border-color: CanvasText;
    }
  }
`;
