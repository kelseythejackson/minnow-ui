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
 * Motion: the button's hover background eases over `--minnow-motion-duration-short`. Opening
 * and closing animate (spec, "Amendment: opening and closing animation", M1–M7): the content
 * fades, its padding eases, and where `interpolate-size` exists (Chromium) its height slides
 * between 0 and `auto`, clipped, with room for a focus ring (`overflow-clip-margin`). The
 * `content-visibility: hidden` that `hidden="until-found"` gives is transitioned as a discrete
 * step, so closing content stays drawn until the animation ends; it is already out of the
 * accessibility tree and not focusable. Nothing waits for `transitionend`. With `region`, open
 * content is a new `<section>`, so `@starting-style` gives it a start (only after the first render,
 * through `data-enter`, so content open at load doesn't fade in); closing it is instant (M6).
 * Under prefers-reduced-motion every duration is 0s; forced colors has no transition (APG card
 * example).
 *
 * Forced colors: the native button gets ButtonText / ButtonFace from the browser, and the icon
 * uses currentColor with forced-color-adjust: auto, so no color overrides are needed.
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

  /* icon-placement="end" (accordion.spec.md, amendment P5): the icon moves after the summary in
     the button's flex row, and the summary takes the free space, so the icon sits at the
     button's end. The DOM order is unchanged; the icon is aria-hidden. Logical, so it mirrors. */
  :host([icon-placement='end']) [part='icon'] {
    order: 1;
  }
  :host([icon-placement='end']) [part='summary'] {
    flex: 1 1 auto;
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

  /* Opening and closing (M1–M7). */
  [part='content'] {
    --_motion: var(--minnow-disclosure-motion-duration, var(--minnow-motion-duration-medium));
    opacity: 1;
    transition-property: opacity, padding, block-size, content-visibility;
    transition-duration: var(--_motion);
    transition-timing-function: var(--minnow-disclosure-motion-easing, var(--minnow-motion-easing));
    transition-behavior: allow-discrete;
  }

  :host([open]) [part='content'] {
    padding: var(--minnow-disclosure-content-padding, var(--minnow-space-2));
  }

  :host(:not([open])) [part='content'] {
    opacity: 0;
  }

  /* Height to and from auto: Chromium only (M4); other engines fade. */
  @supports (interpolate-size: allow-keywords) {
    [part='content'] {
      interpolate-size: allow-keywords;
      block-size: auto;
      overflow: clip;
      overflow-clip-margin: calc(var(--minnow-focus-ring-width) + var(--minnow-focus-ring-offset));
    }

    :host(:not([open])) [part='content'] {
      block-size: 0;
    }
  }

  /* A region's <section> is a new element on opening: give it a start (M6). */
  @starting-style {
    :host([open]) section[part='content'][data-enter] {
      opacity: 0;
      padding-block: 0;
    }
  }

  @supports (interpolate-size: allow-keywords) {
    @starting-style {
      :host([open]) section[part='content'][data-enter] {
        block-size: 0;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part='content'] {
      --_motion: 0s;
    }
  }

  @media (forced-colors: active) {
    [part='content'] {
      transition: none;
    }
  }
`;
