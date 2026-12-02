import { LitElement, html, nothing, svg } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { LocalizeController } from '../../internal/localize.js';
import { numberOr, rangeKeyDelta } from '../../internal/range.js';
import { styles } from './comparison.styles.js';

/** The comparison's orientations (spec, decision C). */
export const MINNOW_COMPARISON_ORIENTATIONS = ['horizontal', 'vertical'] as const;

/** `horizontal`: the versions side by side. `vertical`: stacked, before on top (decision C). */
export type MinnowComparisonOrientation = (typeof MINNOW_COMPARISON_ORIENTATIONS)[number];

/** Builds the value text from the position (spec, API). */
export type MinnowComparisonValueFormatter = (position: number) => string;

/** An unknown orientation reads as `horizontal` (spec, API). */
const orientationConverter = {
  fromAttribute: (value: string | null): MinnowComparisonOrientation =>
    value === 'vertical' ? 'vertical' : 'horizontal',
  toAttribute: (value: MinnowComparisonOrientation): string => value,
};

/** The divider's position: a whole number from 0 to 100; not a number reads as 50 (decision B). */
export function sanitizePosition(value: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 50;
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** The default grip: two arrows pointing apart (decorative; the divider is `aria-hidden`). */
const grip = svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" /></svg>`;

/**
 * Two versions of the same picture in one frame, with a divider the user moves to show more of
 * one and less of the other. The divider is a native `<input type="range">` laid over the frame
 * (the WAI-ARIA APG Slider pattern; there is no comparison pattern), so a click anywhere moves
 * it there and touch screen readers can adjust it.
 *
 * @summary Comparison. Spec: src/components/comparison/comparison.spec.md
 *
 * @slot before - The before version, on the start side (or top). Sets the frame's size; its alt text should name the version.
 * @slot after - The after version, laid over the before version and clipped at the divider.
 * @slot before-label - The before caption, for markup; wins over the `before-label` attribute.
 * @slot after-label - The after caption, for markup; wins over the `after-label` attribute.
 * @slot handle - Replaces the default grip on the divider. Decorative.
 *
 * @attr {number} position - Where the divider sits, in percent from the start edge (the top when vertical): how much of the before version shows. 0–100, default 50.
 * @attr {string} orientation - `horizontal` (default): side by side. `vertical`: stacked, before on top.
 * @attr {string} before-label - The before caption as plain text; also used in the value text.
 * @attr {string} after-label - The after caption as plain text; also used in the value text.
 * @attr {string} label - The divider's accessible name. Default: the `comparisonDivider` term, "Comparison divider".
 *
 * @fires {Event} input - The position changed: each key, and while dragging. Passes through from the native range.
 * @fires {Event} change - The user moved the divider: after each key, and when a drag or click ends. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - The frame: both versions, the divider, and the range.
 * @csspart before - Around the `before` slot.
 * @csspart after - Around the `after` slot; clipped at the position.
 * @csspart before-label - The before caption, in the top-start corner.
 * @csspart after-label - The after caption: top-end corner, or bottom-start when vertical.
 * @csspart divider - The visible line at the position.
 * @csspart handle - The grip on the divider, around the `handle` slot; carries the focus ring.
 * @csspart input - The native `<input type="range">` over the whole frame, transparent.
 *
 * @cssprop --minnow-comparison-radius - The frame's corners. Falls back to `--minnow-radius-none`.
 * @cssprop --minnow-comparison-divider-width - The line. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-comparison-divider-color - The line. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-comparison-divider-edge-color - The edge each side of the line, so it shows on light and dark pictures. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-comparison-handle-size - The grip, and the thumb's width along the track (at least 24px). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-comparison-handle-bg - The grip's fill. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-comparison-handle-fg - The grip's icon and edge. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-comparison-label-bg - Caption background. Falls back to `--minnow-color-surface-inverse`.
 * @cssprop --minnow-comparison-label-fg - Caption text. Falls back to `--minnow-color-text-inverse`.
 * @cssprop --minnow-comparison-label-font-size - Caption text size. Falls back to `--minnow-type-label-sm-font-size`.
 * @cssprop --minnow-comparison-label-line-height - Caption line height. Falls back to `--minnow-type-label-sm-line-height`.
 * @cssprop --minnow-comparison-label-font-weight - Caption weight. Falls back to `--minnow-type-label-sm-font-weight`.
 * @cssprop --minnow-comparison-label-letter-spacing - Caption letter spacing. Falls back to `--minnow-type-label-sm-letter-spacing`.
 * @cssprop --minnow-comparison-label-padding - Inside a caption. Falls back to `--minnow-space-1` (block) and `--minnow-space-2` (inline).
 * @cssprop --minnow-comparison-label-inset - A caption's distance from the frame's corner. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-comparison-label-radius - Caption corners. Falls back to `--minnow-radius-sm`.
 * @cssprop --minnow-comparison-focus-ring-color - Focus ring color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-comparison-focus-ring-width - Focus ring width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-comparison-focus-ring-offset - Focus ring offset. Falls back to `--minnow-focus-ring-offset`.
 * @cssprop --minnow-comparison-focus-ring-inner-color - A second ring inside the focus ring, so one keeps 3:1 against any picture. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-comparison-motion-duration - The captions' fade. Falls back to `--minnow-motion-duration-short`.
 */
@customElement('minnow-comparison')
export class MinnowComparison extends LitElement {
  static override styles = styles;

  /** Focus goes to the inner native range: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /**
   * Where the divider sits, in percent from the start edge (the top when vertical): how much of
   * the before version shows (decision B). Clamped to 0–100 and rounded. Setting it fires no
   * events.
   */
  @property({ converter: numberOr(50), reflect: true }) position = 50;

  /** `horizontal` (default) or `vertical`, before on top (decision C). */
  @property({ converter: orientationConverter, reflect: true })
  orientation: MinnowComparisonOrientation = 'horizontal';

  /** The before caption as plain text; the `before-label` slot wins (decision H). */
  @property({ attribute: 'before-label' }) beforeLabel?: string;

  /** The after caption as plain text; the `after-label` slot wins (decision H). */
  @property({ attribute: 'after-label' }) afterLabel?: string;

  /**
   * The divider's accessible name. Reads `undefined` until set; the built-in term is
   * `comparisonDivider`, "Comparison divider" (CLAUDE.md section 6, Built-in text).
   */
  @property() label?: string;

  /**
   * Words for the position, read instead of the built-in value text. Reads `undefined` until
   * set; the built-in term is `comparisonValue`, "Before 60%, After 40%".
   */
  @property({ attribute: false }) valueFormatter?: MinnowComparisonValueFormatter;

  private readonly localize = new LocalizeController(this);

  // Which caption slots have content, read from the light-DOM children in willUpdate (CLAUDE.md 5).
  private beforeSlotText: string | undefined;
  private afterSlotText: string | undefined;

  /** The inner native range, once rendered. */
  private get input(): HTMLInputElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement>('[part="input"]') ?? null;
  }

  /** @internal The element a `<minnow-tooltip>` describes (description controller). */
  [descriptionTarget](): Element | null {
    return this.input;
  }

  /** The before caption's text: the slot's, else the attribute, else the `comparisonBefore` term. */
  private get beforeCaption(): string {
    return this.beforeSlotText || this.beforeLabel || this.localize.term('comparisonBefore');
  }

  /** The after caption's text: the slot's, else the attribute, else the `comparisonAfter` term. */
  private get afterCaption(): string {
    return this.afterSlotText || this.afterLabel || this.localize.term('comparisonAfter');
  }

  /** The words a screen reader reads for the position: the formatter's, else the built-in term. */
  private get currentValueText(): string {
    const position = this.position;
    const formatted = this.valueFormatter?.(position);
    if (formatted) return String(formatted);
    return this.localize.term(
      'comparisonValue',
      position,
      100 - position,
      this.beforeCaption,
      this.afterCaption,
    );
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Clamped and rounded (decision B); a changed value reflects back to the attribute.
    const position = sanitizePosition(this.position);
    if (position !== this.position) this.position = position;
    const slotText = (name: string): string | undefined => {
      const nodes = [...this.children].filter((c) => c.getAttribute('slot') === name);
      if (!nodes.length) return undefined;
      return nodes
        .map((n) => n.textContent ?? '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
    };
    this.beforeSlotText = slotText('before-label');
    this.afterSlotText = slotText('after-label');
  }

  private readonly handleInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    this.inputSinceChange = true;
    this.position = sanitizePosition(Number(input.value));
  };

  /** Whether the position changed (an `input`) since the last `change`. */
  private inputSinceChange = false;

  /**
   * The inner `change` stops at the shadow root; re-dispatch it on the host (decision I), only
   * after an `input` (Firefox fires a `change` with no `input` after script sets a range's value;
   * CLAUDE.md section 5, Slider row).
   */
  private readonly handleChange = (): void => {
    if (!this.inputSinceChange) return;
    this.inputSinceChange = false;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  /**
   * Keys the native range gets wrong or doesn't have (spec, Keyboard; decisions E and F):
   * - Page Up / Page Down move 10 (native: engine-dependent);
   * - Left / Right move the divider the way they point: in right-to-left, Right decreases
   *   (`rangeKeyDelta()`, shared with Slider); vertical, Right increases, as Slider;
   * - vertical: Up moves the divider up (decreases), Down moves it down (increases), in every
   *   engine (Chromium already does; Firefox and WebKit increase on Up, measured in Stage 1).
   * Horizontal Up / Down, Home, and End stay native. Keys with Alt, Control, or Meta are left
   * alone; Shift + Arrow is not added (decision F), so it moves one step, as native.
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const input = event.currentTarget as HTMLInputElement;
    const vertical = this.orientation === 'vertical';
    let delta: number | null;
    if (vertical && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      delta = event.key === 'ArrowDown' ? 1 : -1;
    } else {
      delta = rangeKeyDelta(event.key, {
        step: 1,
        pageStep: 10,
        rightToLeft: !vertical && getComputedStyle(input).direction === 'rtl',
      });
    }
    if (delta === null) return;
    event.preventDefault();
    const next = sanitizePosition(this.position + delta);
    if (next === this.position) return; // at an end: nothing changes, nothing fires
    // Set the native range and fire its events, so everything after looks like a native key:
    // handleInput updates `position`; handleChange re-dispatches `change` on the host.
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
  };

  protected override render() {
    const position = this.position;
    const vertical = this.orientation === 'vertical';
    const hasBefore = this.beforeSlotText !== undefined || Boolean(this.beforeLabel);
    const hasAfter = this.afterSlotText !== undefined || Boolean(this.afterLabel);
    // Captions fade while their side shows less than 10% (decision H); they stay in the tree.
    return html`<div part="base" style=${`--_position: ${position}%`}>
      <span part="before-label" ?hidden=${!hasBefore} ?data-faded=${position < 10}>
        <slot name="before-label" @slotchange=${this.handleSlotChange}
          >${this.beforeLabel ?? ''}</slot
        >
      </span>
      <div part="before"><slot name="before"></slot></div>
      <span part="after-label" ?hidden=${!hasAfter} ?data-faded=${position > 90}>
        <slot name="after-label" @slotchange=${this.handleSlotChange}
          >${this.afterLabel ?? ''}</slot
        >
      </span>
      <div part="after"><slot name="after"></slot></div>
      <input
        part="input"
        type="range"
        min="0"
        max="100"
        step="1"
        .value=${live(String(position))}
        aria-label=${this.label || this.localize.term('comparisonDivider')}
        aria-valuetext=${this.currentValueText}
        aria-orientation=${vertical ? 'vertical' : nothing}
        @input=${this.handleInput}
        @change=${this.handleChange}
        @keydown=${this.handleKeydown}
      />
      <div part="divider" aria-hidden="true">
        <div part="handle"><slot name="handle">${grip}</slot></div>
      </div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-comparison': MinnowComparison;
  }
}
