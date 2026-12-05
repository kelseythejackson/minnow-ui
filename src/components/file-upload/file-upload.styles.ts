import { css } from 'lit';

/**
 * Styles for minnow-file-upload. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only.
 *
 * Layout and states follow direction B, "panel" (file-upload.visual.md; spec decision K). Parts are
 * styled in Stage 6.
 */
export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  [hidden] {
    display: none !important;
  }

  /* Stage 4: only what the semantics need. hide-label keeps the label as the trigger's name, and
     the status region is read, not seen. 1px is part of the visually-hidden technique, not a
     theme value (as Copy Button's status). */
  :host([hide-label]) [part='label'],
  [part='status'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;
