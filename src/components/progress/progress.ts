import { LitElement, html, nothing, svg, type ComplexAttributeConverter } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { styles } from './progress.styles.js';

/** How the indicator is drawn (decision J). */
export const PROGRESS_SHAPES = ['bar', 'ring'] as const;

/** `bar` (default) or `ring`. Appearance only: the semantics are the same. */
export type MinnowProgressShape = (typeof PROGRESS_SHAPES)[number];

/** Unknown `shape` values already warned about on this page (once per page). */
let warnedShape = false;

/** Forgets the unknown-shape warning. Tests only. */
export function resetProgressShapeWarning(): void {
  warnedShape = false;
}

const shapeConverter: ComplexAttributeConverter<MinnowProgressShape> = {
  fromAttribute(value: string | null): MinnowProgressShape {
    if (value === null) return 'bar';
    if ((PROGRESS_SHAPES as readonly string[]).includes(value)) return value as MinnowProgressShape;
    if (!warnedShape) {
      warnedShape = true;
      console.warn(
        `<minnow-progress>: unknown shape "${value}". Use "bar", "ring"; showing "bar".`,
      );
    }
    return 'bar';
  },
  toAttribute: (value: MinnowProgressShape): string => value,
};

/**
 * `value` is unset (indeterminate) until a number is given: a removed attribute reads as
 * `undefined`, never `null` (CLAUDE.md section 5, reflected properties). An unparsable value is
 * determinate 0, as on a native `<progress>`.
 */
const valueConverter: ComplexAttributeConverter<number | undefined> = {
  fromAttribute: (value: string | null) => (value === null ? undefined : Number(value)),
};

/**
 * Shows how far along a task is, or that something is loading when that isn't known. A native
 * `<progress>` in the shadow root carries the `progressbar` role, value, and name for screen
 * readers (visually hidden); a bar or ring drawn from tokens looks the same in every engine.
 * No APG pattern: it follows the ARIA `progressbar` role, and Meter.
 *
 * @summary Progress. Spec: src/components/progress/progress.spec.md
 *
 * @attr {number} value - How far along, from 0 to `max`. Leave it out for an indeterminate bar (still loading, amount unknown).
 * @attr {number} max - The value when done. Defaults to 1, as a native `<progress>`; set 100 for percentages.
 * @attr {'bar' | 'ring'} shape - `bar` (default) or `ring`, a spinner. Unknown values read as `bar`.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup. Without either, the name is the locale's `loading` term ("Loading").
 * @attr {boolean} hide-label - Hides the label visually; it stays the accessible name.
 * @attr {string} value-text - Words for the value, read instead of a percentage and shown beside the indicator.
 * @slot label - The visible label, for markup; wins over the `label` attribute. Names the progress bar.
 *
 * @csspart base - Wraps the label, the indicator, and the value text.
 * @csspart label - Wraps the `label` slot; hidden when empty.
 * @csspart native - The native `<progress>`, visually hidden; it carries the role, value, and name.
 * @csspart track - The indicator's background: a `<div>` for the bar, an SVG `<circle>` for the ring.
 * @csspart fill - The filled part: the value's share, or the moving segment while indeterminate. A `<div>` for the bar, an SVG `<circle>` for the ring.
 * @csspart value - The visible value text, when `value-text` is set; hidden from screen readers, which get it from `aria-valuetext`.
 *
 * @cssstate indeterminate - No value is set: the amount of progress is unknown.
 *
 * @cssprop --minnow-progress-track-bg - The track. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-progress-track-border - The bar's edge, 3:1 against the page. Falls back to `--minnow-color-border`; `CanvasText` in forced colors.
 * @cssprop --minnow-progress-fill - The fill, 3:1 against the track. Falls back to `--minnow-color-action-bg`; `CanvasText` in forced colors.
 * @cssprop --minnow-progress-block-size - The bar's thickness. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-progress-min-inline-size - The bar's shortest width, when nothing else sizes it. Falls back to `--minnow-size-meter` (10rem).
 * @cssprop --minnow-progress-radius - The bar's corners. Falls back to `--minnow-radius-full`.
 * @cssprop --minnow-progress-ring-size - The ring's diameter. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-progress-ring-width - The ring's stroke. Falls back to `--minnow-border-width-strong`.
 * @cssprop --minnow-progress-gap - Space between the label, the indicator, and the value text. Falls back to `--minnow-space-1` (rows) and `--minnow-space-2` (beside).
 * @cssprop --minnow-progress-duration - One loop of the indeterminate animation (or, under reduced motion, of its fade). Falls back to `--minnow-motion-duration-loop` (1.5s).
 */
@customElement('minnow-progress')
export class MinnowProgress extends LitElement {
  static override styles = styles;

  private readonly internals = this.attachInternals();
  private readonly localize = new LocalizeController(this);

  /**
   * How far along, clamped to 0–`max`. `undefined` (no attribute) means indeterminate: the
   * amount is unknown (decision C).
   */
  @property({ converter: valueConverter }) value?: number;

  /** The value when done. Defaults to 1, as the native `<progress>`; invalid or 0 and below read as 1. */
  @property({ type: Number }) max = 1;

  /** `bar` (default) or `ring`. Reflects; unknown values read as `bar` and warn once per page. */
  @property({ reflect: true, converter: shapeConverter }) shape: MinnowProgressShape = 'bar';

  /**
   * The visible label as plain text; the `label` slot, for markup, wins over it (CLAUDE.md
   * section 6, Labels). Without either, the name is the locale's `loading` term ("Loading").
   */
  @property() label?: string;

  /** Hides the label visually; it stays the accessible name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

  /** Words for the value, read instead of a percentage and shown beside the indicator. */
  @property({ attribute: 'value-text' }) valueText?: string;

  /** Whether the `label` slot has content (read before each render: CLAUDE.md section 5). */
  @state() private hasLabel = false;

  /** Whether no value is set, so the amount of progress is unknown. */
  get indeterminate(): boolean {
    return this.value === undefined || this.value === null;
  }

  /** The native `<progress>` rules: `max` invalid or ≤ 0 reads 1; the value clamped, NaN as 0. */
  private get range(): { max: number; value: number } {
    const max = Number.isFinite(this.max) && this.max > 0 ? this.max : 1;
    const raw = Number.isFinite(this.value) ? (this.value as number) : 0;
    return { max, value: Math.min(Math.max(raw, 0), max) };
  }

  /** The value's share of `max`, 0–100, for the drawn fill. */
  private get percent(): number {
    const { max, value } = this.range;
    return (value / max) * 100;
  }

  protected override willUpdate(): void {
    this.hasLabel = [...this.children].some((child) => child.slot === 'label');
    if (this.indeterminate) this.internals.states.add('indeterminate');
    else this.internals.states.delete('indeterminate');
  }

  /** A label added or removed later: render again, which re-reads it. */
  private readonly handleLabelChange = (): void => {
    this.requestUpdate();
  };

  private renderIndicator() {
    const fill = this.indeterminate ? nothing : `--_value: ${this.percent}`;
    if (this.shape === 'ring') {
      // No viewBox: user units are CSS pixels, so the stroke width is the token's. pathLength
      // makes the fill's dash a percentage of the circle.
      return html`<svg class="ring" aria-hidden="true" style=${fill}>
        ${svg`<circle part="track" pathLength="100"></circle>
          <circle part="fill" pathLength="100"></circle>`}
      </svg>`;
    }
    return html`<div part="track" aria-hidden="true">
      <div part="fill" style=${fill}></div>
    </div>`;
  }

  protected override render() {
    const { max, value } = this.range;
    // Semantics (decision B): the native <progress> carries the role, value, and name; visually
    // hidden, not removed, so it stays in the accessibility tree (measured in Stage 1). No value
    // attribute while indeterminate, so no aria-valuenow (ARIA). Name (decision D): the label
    // slot's wrapper by aria-labelledby (same tree, as Meter), else the `loading` term.
    const labelled = this.hasLabel || Boolean(this.label);
    return html`
      <div part="base">
        <span part="label" id="label" ?hidden=${!labelled}
          ><slot name="label" @slotchange=${this.handleLabelChange}>${this.label ?? ''}</slot></span
        >
        <progress
          part="native"
          value=${this.indeterminate ? nothing : value}
          max=${max}
          aria-labelledby=${labelled ? 'label' : nothing}
          aria-label=${labelled ? nothing : this.localize.term('loading')}
          aria-valuetext=${this.valueText || nothing}
        ></progress>
        ${this.renderIndicator()}
        ${
          this.valueText
            ? html`<span part="value" aria-hidden="true">${this.valueText}</span>`
            : nothing
        }
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-progress': MinnowProgress;
  }
}
