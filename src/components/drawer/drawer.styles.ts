import { css } from 'lit';

/**
 * Styles for minnow-drawer, layered after Dialog's (`dialog.styles.ts`), which lay out the
 * header, body, and footer. Values are `--minnow-drawer-*` tokens with semantic fallbacks
 * (drawer.spec.md, Tokens; drawer.visual.md); system colors only in the forced-colors block.
 *
 * Tokens: Drawer reads its own tokens, never Dialog's, so a page can style the two apart. The
 * panel's own box is styled directly; for the parts inside, whose rules are Dialog's, the panel
 * sets Dialog's padding, gap, and focus-ring properties from Drawer's tokens, which also stops
 * a page's `--minnow-dialog-*` values from reaching a drawer.
 *
 * Geometry (decisions B and E, amendment V2): the panel is flush with its edge and runs the full
 * length of it. `end` is the default and the fallback, so an unknown `placement` attribute (which
 * matches none of the other blocks) draws at the end, as the property reads. Its size on the
 * drawer's axis is the token, never more than the viewport minus `--minnow-space-8`: a width for
 * `start` / `end`, and for `top` / `bottom` the most height, sized to the content below it. The
 * logical insets follow the host's direction in the top layer (measured 2026-12-07).
 *
 * Edge (amendment V1): a border only on the side facing the page, and the corners away from the
 * edge rounded; the corners on the edge are square.
 *
 * Safe areas (decision H): `env(safe-area-inset-*)` on each edge the panel touches. Those names
 * are physical, so the inline sides swap in right-to-left.
 *
 * Motion (decision D): the panel slides in from beyond its edge and the backdrop fades in over
 * `--minnow-drawer-motion-duration`, from `@starting-style`. Closing transitions `display` and
 * `overlay` too, so it slides out where `overlay` can be transitioned (Chromium) and disappears
 * at once elsewhere; nothing waits for it. `translate` has no logical form, so its inline sign
 * flips in right-to-left. Reduced motion zeroes the duration token (tokens.css).
 *
 * Forced colors: the inner edge is `CanvasText` and the shadow is removed, set directly (CLAUDE.md
 * section 5, Forced colors row); this sheet comes after Dialog's, so it repeats both.
 */
export const drawerStyles = css`
  :host([hidden]) {
    display: none;
  }

  [part='dialog'] {
    --_minnow-drawer-size: min(
      100% - var(--minnow-space-8),
      var(--minnow-drawer-size, var(--minnow-size-drawer))
    );
    /* Beyond the edge, with room for the shadow, so nothing shows before the slide starts. */
    --_minnow-drawer-away: calc(100% + var(--minnow-space-8));
    --_minnow-drawer-offset: var(--_minnow-drawer-away) 0;
    --_minnow-drawer-duration: var(
      --minnow-drawer-motion-duration,
      var(--minnow-motion-duration-medium)
    );

    /* Dialog's rules for the parts inside read these. */
    --minnow-dialog-padding: var(--minnow-drawer-padding, var(--minnow-space-6));
    --minnow-dialog-gap: var(--minnow-drawer-gap, var(--minnow-space-4));
    --minnow-dialog-focus-ring-color: var(
      --minnow-drawer-focus-ring-color,
      var(--minnow-focus-ring-color)
    );

    position: fixed;
    inset: auto;
    inset-block: var(--minnow-space-0);
    inset-inline-end: var(--minnow-space-0);
    inline-size: var(--_minnow-drawer-size);
    block-size: auto;
    max-inline-size: none;
    max-block-size: none;
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    padding-block: env(safe-area-inset-top, var(--minnow-space-0))
      env(safe-area-inset-bottom, var(--minnow-space-0));
    padding-inline-end: env(safe-area-inset-right, var(--minnow-space-0));
    border-style: solid;
    border-width: var(--minnow-space-0);
    border-inline-start-width: var(--minnow-border-width);
    border-color: var(--minnow-drawer-border-color, var(--minnow-color-border));
    border-radius: var(--minnow-space-0);
    border-start-start-radius: var(--minnow-drawer-radius, var(--minnow-radius-popup));
    border-end-start-radius: var(--minnow-drawer-radius, var(--minnow-radius-popup));
    background-color: var(--minnow-drawer-bg, var(--minnow-color-surface));
    color: var(--minnow-drawer-fg, var(--minnow-color-text));
    box-shadow: var(--minnow-drawer-shadow, var(--minnow-shadow-raised));
    translate: var(--_minnow-drawer-offset);
    transition-property: translate, display, overlay;
    transition-duration: var(--_minnow-drawer-duration);
    transition-timing-function: var(--minnow-motion-easing);
    transition-behavior: allow-discrete;
  }

  [part='dialog'][open] {
    translate: 0 0;
  }

  @starting-style {
    [part='dialog'][open] {
      translate: var(--_minnow-drawer-offset);
    }
  }

  [part='dialog']::backdrop {
    background-color: var(--minnow-drawer-backdrop, var(--minnow-color-backdrop));
    opacity: 0;
    transition-property: opacity, display, overlay;
    transition-duration: var(--_minnow-drawer-duration);
    transition-timing-function: var(--minnow-motion-easing);
    transition-behavior: allow-discrete;
  }

  [part='dialog'][open]::backdrop {
    opacity: 1;
  }

  @starting-style {
    [part='dialog'][open]::backdrop {
      opacity: 0;
    }
  }

  /* start: the other inline edge. */
  :host([placement='start']) [part='dialog'] {
    --_minnow-drawer-offset: calc(-1 * var(--_minnow-drawer-away)) 0;
    inset-inline-end: auto;
    inset-inline-start: var(--minnow-space-0);
    padding-inline-end: var(--minnow-space-0);
    padding-inline-start: env(safe-area-inset-left, var(--minnow-space-0));
    border-inline-start-width: var(--minnow-space-0);
    border-inline-end-width: var(--minnow-border-width);
    border-start-start-radius: var(--minnow-space-0);
    border-end-start-radius: var(--minnow-space-0);
    border-start-end-radius: var(--minnow-drawer-radius, var(--minnow-radius-popup));
    border-end-end-radius: var(--minnow-drawer-radius, var(--minnow-radius-popup));
  }

  /* top and bottom: the full width, as tall as the content up to the size. */
  :host([placement='top']) [part='dialog'],
  :host([placement='bottom']) [part='dialog'] {
    inset-block: auto;
    inset-inline: var(--minnow-space-0);
    inline-size: auto;
    max-block-size: var(--_minnow-drawer-size);
    padding-inline: env(safe-area-inset-left, var(--minnow-space-0))
      env(safe-area-inset-right, var(--minnow-space-0));
    border-inline-start-width: var(--minnow-space-0);
    border-start-start-radius: var(--minnow-space-0);
    border-end-start-radius: var(--minnow-space-0);
  }

  :host([placement='top']) [part='dialog'] {
    --_minnow-drawer-offset: 0 calc(-1 * var(--_minnow-drawer-away));
    inset-block-start: var(--minnow-space-0);
    padding-block-end: var(--minnow-space-0);
    border-block-end-width: var(--minnow-border-width);
    border-end-start-radius: var(--minnow-drawer-radius, var(--minnow-radius-popup));
    border-end-end-radius: var(--minnow-drawer-radius, var(--minnow-radius-popup));
  }

  :host([placement='bottom']) [part='dialog'] {
    --_minnow-drawer-offset: 0 var(--_minnow-drawer-away);
    inset-block-end: var(--minnow-space-0);
    padding-block-start: var(--minnow-space-0);
    border-block-start-width: var(--minnow-border-width);
    border-start-start-radius: var(--minnow-drawer-radius, var(--minnow-radius-popup));
    border-start-end-radius: var(--minnow-drawer-radius, var(--minnow-radius-popup));
  }

  /* Right-to-left: the physical slide and safe-area sides swap. */
  :host(:dir(rtl)) [part='dialog'] {
    --_minnow-drawer-offset: calc(-1 * var(--_minnow-drawer-away)) 0;
    padding-inline-end: env(safe-area-inset-left, var(--minnow-space-0));
  }

  :host([placement='start']:dir(rtl)) [part='dialog'] {
    --_minnow-drawer-offset: var(--_minnow-drawer-away) 0;
    padding-inline-end: var(--minnow-space-0);
    padding-inline-start: env(safe-area-inset-right, var(--minnow-space-0));
  }

  :host([placement='top']:dir(rtl)) [part='dialog'],
  :host([placement='bottom']:dir(rtl)) [part='dialog'] {
    padding-inline: env(safe-area-inset-right, var(--minnow-space-0))
      env(safe-area-inset-left, var(--minnow-space-0));
  }

  :host([placement='top']:dir(rtl)) [part='dialog'] {
    --_minnow-drawer-offset: 0 calc(-1 * var(--_minnow-drawer-away));
  }

  :host([placement='bottom']:dir(rtl)) [part='dialog'] {
    --_minnow-drawer-offset: 0 var(--_minnow-drawer-away);
  }

  @media (forced-colors: active) {
    [part='dialog'] {
      border-color: CanvasText;
      box-shadow: none;
    }
  }
`;
