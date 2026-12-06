import { css } from 'lit';

/**
 * Styles for minnow-random-content (random-content.visual.md).
 *
 * The component draws nothing but the entrance animation: the host and `base` are
 * `display: contents` in every state (decision I), so the chosen items lay themselves out in the
 * page's own layout. With `autoplay`, the pause control is the page's own element (decision N).
 *
 * The entrance animation is played from script (Web Animations), so it reads its values from the
 * private properties below: each component token falling back to its semantic token. Reduced
 * motion zeroes `--minnow-motion-duration-medium` (src/tokens/tokens.css), so nothing enters; the
 * script also checks `prefers-reduced-motion`. Nothing else is drawn, so there is nothing to
 * change in forced colors.
 */
export const styles = css`
  :host {
    display: contents;
    --_minnow-random-content-animation-duration: var(
      --minnow-random-content-animation-duration,
      var(--minnow-motion-duration-medium)
    );
    --_minnow-random-content-animation-easing: var(
      --minnow-random-content-animation-easing,
      var(--minnow-motion-easing)
    );
    --_minnow-random-content-animation-distance: var(
      --minnow-random-content-animation-distance,
      var(--minnow-space-2)
    );
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: contents;
  }
`;
