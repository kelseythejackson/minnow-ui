import { html, svg } from 'lit';
import type { SVGTemplateResult, TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

/**
 * Minnow's built-in icon set (icon.spec.md decision E, amendments V1–V3; drawings in
 * icon.visual.md section 2.5 and the Figma "Icon – spec mockup" page). House style: 16×16 viewBox,
 * stroke 1.5, round caps and joins, no fill, `currentColor`. Marks that must read as dots, and
 * `play`, are filled shapes with no stroke.
 *
 * `minnow-icon` renders these by name; components render the templates directly (no
 * `<minnow-icon>` element inside them) and move over one at a time. Replaces `tone-icons.ts` once
 * Alert, Toast, and Tag have moved.
 */
export const ICON_NAMES = [
  'check',
  'close',
  'plus',
  'minus',
  'chevron-up',
  'chevron-down',
  'chevron-start',
  'chevron-end',
  'arrow-up',
  'arrow-down',
  'arrow-start',
  'arrow-end',
  'sort',
  'info',
  'success',
  'warning',
  'danger',
  'copy',
  'download',
  'upload',
  'external',
  'new-tab',
  'eye',
  'eye-off',
  'person',
  'more',
  'grip',
  'play',
  'pause',
] as const;

/** A built-in icon's name. */
export type MinnowIconName = (typeof ICON_NAMES)[number];

/** Directional icons, flipped in right-to-left (decision G). `play` keeps its direction. */
export const MIRRORED_ICONS: ReadonlySet<MinnowIconName> = new Set<MinnowIconName>([
  'chevron-start',
  'chevron-end',
  'arrow-start',
  'arrow-end',
  'external',
  'new-tab',
]);

/** True for a name in the built-in set. */
export function isIconName(name: string): name is MinnowIconName {
  return (ICON_NAMES as readonly string[]).includes(name);
}

const EYE = svg`<path d="M1.5 8C3.3 4.7 5.6 3 8 3s4.7 1.7 6.5 5c-1.8 3.3-4.1 5-6.5 5S3.3 11.3 1.5 8z" /><circle cx="8" cy="8" r="2" />`;

/** The shapes inside each icon's `<svg>`. */
const SHAPES: Record<MinnowIconName, SVGTemplateResult> = {
  check: svg`<path d="M3.5 8.5l3 3 6-7" />`,
  close: svg`<path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />`,
  plus: svg`<path d="M3.5 8h9M8 3.5v9" />`,
  minus: svg`<path d="M3.5 8h9" />`,
  'chevron-up': svg`<path d="M4 10l4-4 4 4" />`,
  'chevron-down': svg`<path d="M4 6l4 4 4-4" />`,
  'chevron-start': svg`<path d="M10 4L6 8l4 4" />`,
  'chevron-end': svg`<path d="M6 4l4 4-4 4" />`,
  'arrow-up': svg`<path d="M8 13V3" /><path d="M4 7l4-4 4 4" />`,
  'arrow-down': svg`<path d="M8 3v10" /><path d="M4 9l4 4 4-4" />`,
  'arrow-start': svg`<path d="M13 8H3" /><path d="M7 4L3 8l4 4" />`,
  'arrow-end': svg`<path d="M3 8h10" /><path d="M9 4l4 4-4 4" />`,
  sort: svg`<path d="M5 6l3-3 3 3" /><path d="M5 10l3 3 3-3" />`,
  info: svg`<circle cx="8" cy="8" r="6.25" /><path d="M8 7.25v4" /><circle cx="8" cy="4.75" r="0.75" fill="currentColor" stroke="none" />`,
  success: svg`<circle cx="8" cy="8" r="6.25" /><path d="M5.25 8.25l1.75 1.75 3.75-4" />`,
  warning: svg`<path d="M8 2.25l6.25 11H1.75z" /><path d="M8 6.5v3" /><circle cx="8" cy="11.5" r="0.75" fill="currentColor" stroke="none" />`,
  danger: svg`<path d="M5.5 1.75h5l3.75 3.75v5l-3.75 3.75h-5L1.75 10.5v-5z" /><path d="M6 6l4 4M10 6l-4 4" />`,
  copy: svg`<rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5" />`,
  download: svg`<path d="M8 2.5v8" /><path d="M4.5 7L8 10.5 11.5 7" /><path d="M2.5 13.5h11" />`,
  upload: svg`<path d="M8 10.5v-8" /><path d="M4.5 6L8 2.5 11.5 6" /><path d="M2.5 13.5h11" />`,
  external: svg`<path d="M4.5 11.5l7-7" /><path d="M5.5 4.5h6v6" />`,
  'new-tab': svg`<path d="M9 2.5h4.5V7" /><path d="M13.5 2.5l-6 6" /><path d="M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />`,
  eye: EYE,
  'eye-off': svg`${EYE}<path d="M2.5 2.5l11 11" />`,
  person: svg`<circle cx="8" cy="5.5" r="2.5" /><path d="M3 13.5c0-2.6 2.2-4.25 5-4.25s5 1.65 5 4.25" />`,
  more: svg`<circle cx="3" cy="8" r="1.25" fill="currentColor" stroke="none" /><circle cx="8" cy="8" r="1.25" fill="currentColor" stroke="none" /><circle cx="13" cy="8" r="1.25" fill="currentColor" stroke="none" />`,
  grip: svg`<path d="M6 4L2 8l4 4" /><path d="M10 4l4 4-4 4" />`,
  play: svg`<path d="M5 3.5v9l7-4.5z" fill="currentColor" />`,
  pause: svg`<path d="M5.5 3.5v9M10.5 3.5v9" />`,
};

/** Options for `iconTemplate()`. */
export interface IconTemplateOptions {
  /** The `part` name to give the `<svg>`, if any. */
  part?: string;
  /** Stroke width in viewBox units. Default 1.5 (amendment V3: Checkbox's check keeps 2). */
  strokeWidth?: number;
}

/**
 * A built-in icon as a decorative `<svg>`: `aria-hidden="true"` and `focusable="false"`. The
 * caller names the control or message it sits in; a named icon is `minnow-icon`'s `label`.
 */
export function iconTemplate(
  name: MinnowIconName,
  options: IconTemplateOptions = {},
): TemplateResult {
  return html`<svg
    part=${ifDefined(options.part)}
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width=${options.strokeWidth ?? 1.5}
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    ${SHAPES[name]}
  </svg>`;
}
