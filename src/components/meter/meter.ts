import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { styles } from './meter.styles.js';

/** How good the value is, by the native `<meter>` rules for `low`, `high`, and `optimum`. */
export type MinnowMeterRegion = 'none' | 'good' | 'fair' | 'poor';

/**
 * A value within a known range, such as disk use or battery level. Implements the WAI-ARIA APG
 * Meter pattern with a native `<meter>` for the semantics (visually hidden) and a drawn bar,
 * so it looks the same in every engine and is themed with tokens. Not for progress.
 *
 * @summary Meter. Spec: src/components/meter/meter.spec.md
 *
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the meter's accessible name.
 * @slot label - The visible label above the bar, for markup; wins over the `label` attribute. Names the meter.
 *
 * @csspart base - Wraps the label, the bar, and the value text.
 * @csspart native - The native `<meter>`, visually hidden; it carries the role, value, and name.
 * @csspart label - Wraps the `label` slot; hidden when empty.
 * @csspart track - The bar's background.
 * @csspart fill - The filled part; its width is the value's share of the range.
 * @csspart fill-good - Also on the fill when the value is in the optimum region.
 * @csspart fill-fair - Also on the fill when the value is in the region next to the optimum.
 * @csspart fill-poor - Also on the fill when the value is in the region farthest from the optimum.
 * @csspart value - The visible value text, when `value-text` is set; hidden from screen readers, which get it from `aria-valuetext`.
 *
 * @cssprop --minnow-meter-track-bg - The track. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-meter-track-border - The track's edge, 3:1 against the page. Falls back to `--minnow-color-border`; `CanvasText` in forced colors.
 * @cssprop --minnow-meter-fill - The fill when no region applies. Falls back to `--minnow-color-text`; `CanvasText` in forced colors.
 * @cssprop --minnow-meter-fill-good - The fill in the optimum region. Falls back to `--minnow-color-success-border`.
 * @cssprop --minnow-meter-fill-fair - The fill in the region next to the optimum. Falls back to `--minnow-color-warning-border`.
 * @cssprop --minnow-meter-fill-poor - The fill in the region farthest from the optimum. Falls back to `--minnow-color-danger-border`.
 * @cssprop --minnow-meter-min-inline-size - The bar's shortest width, when nothing else sizes it. Falls back to `--minnow-size-meter` (10rem).
 * @cssprop --minnow-meter-block-size - The bar's thickness. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-meter-radius - The bar's corners. Falls back to `--minnow-radius-full`.
 * @cssprop --minnow-meter-gap - Space between the label, the bar, and the value text. Falls back to `--minnow-space-1` (rows) and `--minnow-space-2` (bar to text).
 */
@customElement('minnow-meter')
export class MinnowMeter extends LitElement {
  static override styles = styles;

  /** The value, clamped to `min`–`max`. */
  @property({ type: Number }) value = 0;

  /** The lower bound. */
  @property({ type: Number }) min = 0;

  /** The upper bound. Defaults to 1, as the native `<meter>` does; set 100 for percentages. */
  @property({ type: Number }) max = 1;

  /** The top of the low region. */
  @property({ type: Number }) low?: number;

  /** The bottom of the high region. */
  @property({ type: Number }) high?: number;

  /** The best value; with `low` and `high`, decides which region is good. */
  @property({ type: Number }) optimum?: number;

  /**
   * The visible label as plain text; the `label` slot, for markup, wins over it (CLAUDE.md section 6,
   * Labels). It is the slot's fallback content.
   */
  @property() label?: string;

  /** Hides the label visually; it stays the accessible name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

  /** Words for the value, read instead of a percentage and shown next to the bar. */
  @property({ attribute: 'value-text' }) valueText?: string;

  /** Whether the `label` slot has content (read before each render: CLAUDE.md section 5). */
  @state() private hasLabel = false;

  protected override willUpdate(): void {
    this.hasLabel = [...this.children].some((child) => child.slot === 'label');
  }

  /** A label added or removed later: render again, which re-reads it. */
  private readonly handleLabelChange = (): void => {
    this.requestUpdate();
  };

  /** The range the native `<meter>` uses: `max` below `min` is raised to `min`. */
  private get range(): { min: number; max: number; value: number } {
    const min = Number.isFinite(this.min) ? this.min : 0;
    const max = Number.isFinite(this.max) ? Math.max(this.max, min) : Math.max(1, min);
    const raw = Number.isFinite(this.value) ? this.value : 0;
    return { min, max, value: Math.min(Math.max(raw, min), max) };
  }

  /**
   * The value's region (decision E), following the HTML "meter" rules: `low` and `high` are
   * clamped into the range, `optimum` defaults to the middle, and the region holding `optimum`
   * is good, the one next to it fair, the far one poor. With none of `low`, `high`, or `optimum`
   * set, no region applies and the fill is neutral (a native meter would draw it as good).
   */
  get region(): MinnowMeterRegion {
    if (this.low === undefined && this.high === undefined && this.optimum === undefined) {
      return 'none';
    }
    const { min, max, value } = this.range;
    const finite = (n: number | undefined) =>
      n !== undefined && Number.isFinite(n) ? n : undefined;
    const low = Math.min(Math.max(finite(this.low) ?? min, min), max);
    const high = Math.min(Math.max(finite(this.high) ?? max, low), max);
    const optimum = Math.min(Math.max(finite(this.optimum) ?? (min + max) / 2, min), max);
    if (optimum < low) return value <= low ? 'good' : value <= high ? 'fair' : 'poor';
    if (optimum > high) return value >= high ? 'good' : value >= low ? 'fair' : 'poor';
    return value >= low && value <= high ? 'good' : 'fair';
  }

  /** The value's share of the range, 0–100, for the drawn fill. */
  private get percent(): number {
    const { min, max, value } = this.range;
    return max > min ? ((value - min) / (max - min)) * 100 : 0;
  }

  protected override render() {
    const { min, max, value } = this.range;
    // Semantics (spec, decision B): the native <meter> carries the role, value, and name; it is
    // visually hidden, not removed, so it stays in the accessibility tree. The drawn bar and the
    // visible value text are aria-hidden: screen readers get the value from the <meter>.
    // Name: aria-labelledby the label slot's wrapper (same tree), like Select; a <label> around
    // the <meter> would add the meter's own value to its name (an embedded range control).
    const labelled = this.hasLabel || Boolean(this.label);
    return html`
      <div part="base">
        <span part="label" id="label" ?hidden=${!labelled}
          ><slot name="label" @slotchange=${this.handleLabelChange}>${this.label ?? ''}</slot></span
        >
        <meter
          part="native"
          .value=${value}
          min=${min}
          max=${max}
          low=${this.low ?? nothing}
          high=${this.high ?? nothing}
          optimum=${this.optimum ?? nothing}
          aria-labelledby=${labelled ? 'label' : nothing}
          aria-valuetext=${this.valueText || nothing}
        ></meter>
        <div part="track" aria-hidden="true">
          <div
            part="fill ${this.region === 'none' ? '' : `fill-${this.region}`}"
            style="inline-size: ${this.percent}%"
          ></div>
        </div>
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
    'minnow-meter': MinnowMeter;
  }
}
