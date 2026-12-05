import { css } from 'lit';

/**
 * Styles for minnow-file-upload. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only.
 *
 * Layout and states follow direction B, "panel" (file-upload.visual.md; spec decision K). Stage 3
 * scaffold: only the host rules so far; parts are styled in Stage 6.
 */
export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }
`;
