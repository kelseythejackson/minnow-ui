import { css } from 'lit';

/**
 * Styles for minnow-disclosure. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4). Logical properties only.
 *
 * State styling uses `:host([open])` (open contract rule 1: `open` reflects). The state is
 * shown by the icon's direction, not by colour: closed points to inline-end (right in LTR, left
 * in RTL), open points down. The three shapes are separate paths, so no transform is needed.
 *
 * Closed content: `hidden="until-found"` (set in the template) gives `content-visibility:
 * hidden`, so it is not rendered, not focusable, and not in the accessibility tree. Its padding
 * applies only while open, so a closed disclosure takes no space below the button.
 *
 * Motion: only the button's hover background eases, over `--minnow-motion-duration-short`
 * (0s under prefers-reduced-motion). Opening and closing are not animated; any open/close
 * animation added later must be removed under prefers-reduced-motion and forced colors (APG
 * card example).
 *
 * Forced colors: the native button gets ButtonText / ButtonFace from the browser, and the icon
 * uses currentColor with forced-color-adjust: auto, so no forced-colors overrides are needed.
 */
export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  /* The heading only carries semantics: the button inside it keeps its own look. */
  [part='heading'] {
    margin: var(--minnow-space-0);
    font: inherit;
    letter-spacing: inherit;
  }

  [part='button'] {
    display: flex;
    align-items: center;
    gap: var(--minnow-disclosure-gap, var(--minnow-space-2));
    box-sizing: border-box;
    /* A button sizes to its content even as a flex container; an accordion sets 100%. */
    inline-size: var(--minnow-disclosure-button-inline-size, auto);
    min-block-size: var(--minnow-disclosure-min-size, var(--minnow-target-size-min));
    min-inline-size: var(--minnow-disclosure-min-size, var(--minnow-target-size-min));
    margin: var(--minnow-space-0);
    padding-block: var(--minnow-disclosure-padding-block, var(--minnow-space-2));
    padding-inline: var(--minnow-disclosure-padding-inline, var(--minnow-space-2));
    border-style: none;
    border-radius: var(--minnow-disclosure-radius, var(--minnow-radius-control));
    background-color: var(--minnow-disclosure-bg, transparent);
    color: var(--minnow-disclosure-fg, var(--minnow-color-text));
    font: inherit;
    font-weight: var(--minnow-disclosure-font-weight, var(--minnow-font-weight-strong));
    letter-spacing: inherit;
    text-align: start;
    cursor: pointer;
    transition-property: background-color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='icon'] {
    display: inline-flex;
    flex: none;
    inline-size: var(--minnow-disclosure-icon-size, var(--minnow-control-size));
    block-size: var(--minnow-disclosure-icon-size, var(--minnow-control-size));
  }

  [part='icon'] svg {
    display: block;
    inline-size: inherit;
    block-size: inherit;
    forced-color-adjust: auto;
  }

  .closed-rtl,
  .open {
    display: none;
  }

  :host(:dir(rtl)) .closed-ltr {
    display: none;
  }

  :host(:dir(rtl)) .closed-rtl {
    display: inline;
  }

  :host([open]) .closed-ltr,
  :host([open]) .closed-rtl {
    display: none;
  }

  :host([open]) .open {
    display: inline;
  }

  /* Hover only on devices that hover, so touch does not leave a sticky hover color. */
  @media (hover: hover) {
    [part='button']:hover {
      background-color: var(--minnow-disclosure-bg-hover, var(--minnow-color-surface-hover));
    }
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  [part='button']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-disclosure-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-disclosure-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-disclosure-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  [part='button']:focus:not(:focus-visible) {
    outline-style: none;
  }

  :host([open]) [part='content'] {
    padding: var(--minnow-disclosure-content-padding, var(--minnow-space-2));
  }
`;
