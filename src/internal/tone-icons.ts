import { html, svg } from 'lit';
import type { SVGTemplateResult, TemplateResult } from 'lit';

/** The four tones shared by Alert, Toast, and Tag (CLAUDE.md section 6, Variants). */
export type MinnowTone = 'info' | 'success' | 'warning' | 'danger';

/**
 * Decorative tone icons, one shape per tone, so the tone isn't shown by color alone
 * (alert.spec.md decision G; toast.visual.md section 2.5). 16×16, drawn in `currentColor`.
 */
const TONE_SHAPES: Record<MinnowTone, SVGTemplateResult> = {
  info: svg`<circle cx="8" cy="8" r="6.25" /><path d="M8 7.25v4" /><circle cx="8" cy="4.75" r="0.75" fill="currentColor" stroke="none" />`,
  success: svg`<circle cx="8" cy="8" r="6.25" /><path d="M5.25 8.25l1.75 1.75 3.75-4" />`,
  warning: svg`<path d="M8 2.25l6.25 11H1.75z" stroke-linejoin="round" /><path d="M8 6.5v3" /><circle cx="8" cy="11.5" r="0.75" fill="currentColor" stroke="none" />`,
  danger: svg`<path d="M5.5 1.75h5l3.75 3.75v5l-3.75 3.75h-5L1.75 10.5v-5z" stroke-linejoin="round" /><path d="M6 6l4 4M10 6l-4 4" />`,
};

/** The tone's icon as an `<svg>`; the caller hides it from screen readers. */
export function toneIcon(tone: MinnowTone): TemplateResult {
  return html`<svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
  >
    ${TONE_SHAPES[tone]}
  </svg>`;
}
