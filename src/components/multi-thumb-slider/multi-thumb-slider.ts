import { LitElement, html, nothing } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { live } from 'lit/directives/live.js';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import {
  defaultPageStep,
  fraction,
  normalizeBounds,
  numberOr,
  optionalNumber,
  rangeKeyDelta,
  sanitize,
  type RangeBounds,
} from '../../internal/range.js';
import { styles } from './multi-thumb-slider.styles.js';

/** Which thumb: the low value or the high value. */
export type MinnowMultiThumbSliderThumb = 'lower' | 'upper';

/**
 * A slider with two thumbs for choosing a range (a minimum and a maximum), that takes part in
 * forms. Implements the WAI-ARIA APG Slider (Multi-Thumb) pattern with two native
 * `<input type="range">` in a shadow `<fieldset>`: each thumb's bounds follow the other thumb,
 * and the thumbs never pass each other. Keys, value words, and the look work as in
 * `<minnow-slider>`.
 *
 * @summary Multi-Thumb Slider. Spec: src/components/multi-thumb-slider/multi-thumb-slider.spec.md
 *
 * @slot label - Visible label, for markup; wins over the `label` attribute. In the group's legend: names the group and starts each thumb's name.
 * @slot hint - For markup; wins over the `hint` attribute. Instructions, or what the ends mean. Describes both thumbs.
 * @slot start - Before the track: an icon or word for the low end. Decorative content must be `aria-hidden`.
 * @slot end - After the track: an icon or word for the high end.
 *
 * @attr {number} lower-value - The starting low value (`defaultLowerValue`), restored on form reset. Default: `min`.
 * @attr {number} upper-value - The starting high value (`defaultUpperValue`), restored on form reset. Default: `max`.
 * @attr {number} min - The lowest value. Default 0.
 * @attr {number} max - The highest value. Default 100.
 * @attr {number} step - Values are `min` plus a whole number of steps. Default 1.
 * @attr {number} page-step - How far Page Up and Page Down move. Default: a tenth of the range, in whole steps.
 * @attr {number} min-gap - The smallest distance between the two values, in whole steps. Default 0 (the thumbs may meet).
 * @attr {string} lower-label - The low thumb's own word, after the label in its name. Default: the locale's `minimum` term ("Minimum" in English).
 * @attr {string} upper-label - The high thumb's own word. Default: the locale's `maximum` term ("Maximum" in English).
 * @attr {boolean} hide-value - Hides the visible values.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the group's name and starts each thumb's name.
 * @attr {string} hint - The hint as plain text (instructions, what the ends mean); the `hint` slot wins over it, for markup. Describes both thumbs.
 * @attr {string} name - Form field name: both values are submitted under it, low first.
 * @attr {string} lower-name - Submits the low value under this name instead.
 * @attr {string} upper-name - Submits the high value under this name instead.
 * @attr {boolean} disabled - Disables both thumbs: out of the tab order, not adjustable, not submitted.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`.
 *
 * @fires {Event} input - A value changed: each key, while dragging, and when the track is pressed. Passes through from the thumb.
 * @fires {Event} change - The user committed a value: after each key, and when a drag ends. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - Root: the `<fieldset>` grouping the thumbs.
 * @csspart label - The `<legend>`: the label (the `label` slot, or the `label` attribute's text) and, at its end, the visible values.
 * @csspart value - The visible pair of values, inside the legend; hidden from screen readers, which read each thumb's own value.
 * @csspart track - The row with `start`, the rail and thumbs, and `end`.
 * @csspart rail - The drawn track, with the fill between the thumbs.
 * @csspart lower - The low thumb's native `<input type="range">`.
 * @csspart upper - The high thumb's native `<input type="range">`.
 * @csspart start - Area before the track; hidden when empty.
 * @csspart end - Area after the track; hidden when empty.
 * @csspart hint - The hint text, around the `hint` slot.
 *
 * Each token falls back to the matching `--minnow-slider-*` token, then to Slider's semantic fallback, so theming Slider themes this slider too.
 *
 * @cssprop --minnow-multi-thumb-slider-track-size - Track thickness. Falls back to `--minnow-slider-track-size`, then `--minnow-space-1`.
 * @cssprop --minnow-multi-thumb-slider-track-bg - Track outside the selected range. Falls back to `--minnow-slider-track-bg`, then `--minnow-color-surface-hover`.
 * @cssprop --minnow-multi-thumb-slider-track-border-color - Track edge (3:1 against the page). Falls back to `--minnow-slider-track-border-color`, then `--minnow-color-border`.
 * @cssprop --minnow-multi-thumb-slider-fill - The selected range, between the thumbs (3:1 against the track). Falls back to `--minnow-slider-fill`, then `--minnow-color-action-bg`.
 * @cssprop --minnow-multi-thumb-slider-thumb-size - Thumb diameter. Falls back to `--minnow-slider-thumb-size`, then `--minnow-control-size`.
 * @cssprop --minnow-multi-thumb-slider-thumb-bg - Thumbs. Falls back to `--minnow-slider-thumb-bg`, then `--minnow-color-surface`.
 * @cssprop --minnow-multi-thumb-slider-thumb-border-color - Thumb edges (3:1). Falls back to `--minnow-slider-thumb-border-color`, then `--minnow-color-action-bg`.
 * @cssprop --minnow-multi-thumb-slider-thumb-border-width - Thumb edge width. Falls back to `--minnow-slider-thumb-border-width`, then `--minnow-scale-border-width-2`.
 * @cssprop --minnow-multi-thumb-slider-min-size - The rail's block size: a 24px target around each thumb. Falls back to `--minnow-slider-min-size`, then `--minnow-target-size-min`.
 * @cssprop --minnow-multi-thumb-slider-min-inline-size - Shortest track. Falls back to `--minnow-slider-min-inline-size`, then `--minnow-size-meter`.
 * @cssprop --minnow-multi-thumb-slider-gap - Space between the rows, and between the adornments and the track. Falls back to `--minnow-slider-gap`, then `--minnow-space-2`.
 * @cssprop --minnow-multi-thumb-slider-value-fg - Visible values. Falls back to `--minnow-slider-value-fg`, then `--minnow-color-text`.
 * @cssprop --minnow-multi-thumb-slider-hint-fg - Hint and adornments. Falls back to `--minnow-slider-hint-fg`, then `--minnow-color-text-subtle`.
 * @cssprop --minnow-multi-thumb-slider-fg-disabled - Disabled track edge, fill, thumb edges, and text. Falls back to `--minnow-slider-fg-disabled`, then `--minnow-color-disabled-fg`.
 * @cssprop --minnow-multi-thumb-slider-focus-ring-color - Focus ring color. Falls back to `--minnow-slider-focus-ring-color`, then `--minnow-focus-ring-color`.
 * @cssprop --minnow-multi-thumb-slider-focus-ring-width - Focus ring width. Falls back to `--minnow-slider-focus-ring-width`, then `--minnow-focus-ring-width`.
 * @cssprop --minnow-multi-thumb-slider-focus-ring-offset - Focus ring offset. Falls back to `--minnow-slider-focus-ring-offset`, then `--minnow-focus-ring-offset`.
 */
@customElement('minnow-multi-thumb-slider')
export class MinnowMultiThumbSlider extends FormControlMixin(LitElement) {
  static override styles = styles;

  /** Focus goes to the lower thumb (the first inner native input); no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /** The lowest value. */
  @property({ converter: numberOr(0), reflect: true }) min = 0;

  /** The highest value. */
  @property({ converter: numberOr(100), reflect: true }) max = 100;

  /** Values are `min` plus a whole number of steps. */
  @property({ converter: numberOr(1), reflect: true }) step = 1;

  /** The starting low value (the `lower-value` attribute), or `undefined` for `min` (decision B). */
  @property({ attribute: 'lower-value', converter: optionalNumber, reflect: true })
  defaultLowerValue: number | undefined = undefined;

  /** The starting high value (the `upper-value` attribute), or `undefined` for `max` (decision B). */
  @property({ attribute: 'upper-value', converter: optionalNumber, reflect: true })
  defaultUpperValue: number | undefined = undefined;

  /** How far Page Up / Page Down move; `undefined` for a tenth of the range. */
  @property({ attribute: 'page-step', converter: optionalNumber }) pageStep: number | undefined =
    undefined;

  /** The smallest distance between the values, snapped to whole steps (decision F). */
  @property({ attribute: 'min-gap', converter: numberOr(0), reflect: true }) minGap = 0;

  /** The low thumb's own word in its name (decision C). */
  @property({ attribute: 'lower-label' }) lowerLabel?: string;

  /** The high thumb's own word in its name (decision C). */
  @property({ attribute: 'upper-label' }) upperLabel?: string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** Words for a value, spoken and shown (decision G). */
  @property({ attribute: false }) valueFormatter?: (
    value: number,
    thumb: MinnowMultiThumbSliderThumb,
  ) => string;

  /** Hides the visible values (decision G). */
  @property({ type: Boolean, reflect: true, attribute: 'hide-value' }) hideValue = false;

  /**
   * The visible label as plain text; the `label` slot, for markup, wins over it (CLAUDE.md
   * section 6, Labels). It is the slot's fallback content, in the legend.
   */
  @property() label?: string;

  /**
   * The hint as plain text; the `hint` slot, for markup, wins over it (CLAUDE.md section 6,
   * Hints). It is the slot's fallback content, so it describes the control the same way.
   */
  @property() hint?: string;

  /** Hides the label visually; it stays the group's name and starts each thumb's name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

  /** Submits the low value under this name instead of `name` (decision E). */
  @property({ attribute: 'lower-name' }) lowerName?: string;

  /** Submits the high value under this name instead of `name` (decision E). */
  @property({ attribute: 'upper-name' }) upperName?: string;

  /** The values set by the user or code; `undefined` follows the default. */
  private lowerRaw: number | undefined = undefined;
  private upperRaw: number | undefined = undefined;

  /** The bounds and step as the native inputs use them. */
  protected get bounds(): RangeBounds {
    return normalizeBounds(this.min, this.max, this.step);
  }

  /** The gap in use: `min-gap` snapped to whole steps, never negative or wider than the range. */
  get effectiveGap(): number {
    const { min, max, step } = this.bounds;
    const gap = Number.isFinite(this.minGap) ? Math.max(0, this.minGap) : 0;
    const top = sanitize(max, this.bounds);
    return Math.min(Math.ceil(gap / step - 1e-9) * step, top - min);
  }

  /**
   * The live pair: each value in range and on a step, the low one first, at least the gap apart.
   * The low value wins when they must move apart (it stays; the high one moves up, or both
   * move down at the top of the range).
   */
  private get pair(): [number, number] {
    const bounds = this.bounds;
    const top = sanitize(bounds.max, bounds);
    let lo = sanitize(this.lowerRaw ?? this.defaultLowerValue ?? bounds.min, bounds);
    let hi = sanitize(this.upperRaw ?? this.defaultUpperValue ?? top, bounds);
    if (hi < lo) [lo, hi] = [hi, lo];
    const gap = this.effectiveGap;
    if (hi - lo < gap) {
      hi = Math.min(lo + gap, top);
      lo = Math.max(hi - gap, bounds.min);
    }
    return [lo, hi];
  }

  /** The live low value. Setting it clamps it against the high value; fires no events. */
  get lowerValue(): number {
    return this.pair[0];
  }
  set lowerValue(value: number) {
    const [oldLo, hi] = this.pair;
    const bounds = this.bounds;
    const limit = hi - this.effectiveGap;
    this.lowerRaw = Math.min(sanitize(Number(value), bounds), limit);
    this.upperRaw = hi;
    this.requestUpdate('lowerValue', oldLo);
  }

  /** The live high value. Setting it clamps it against the low value; fires no events. */
  get upperValue(): number {
    return this.pair[1];
  }
  set upperValue(value: number) {
    const [lo, oldHi] = this.pair;
    const bounds = this.bounds;
    const limit = lo + this.effectiveGap;
    this.upperRaw = Math.max(sanitize(Number(value), bounds), limit);
    this.lowerRaw = lo;
    this.requestUpdate('upperValue', oldHi);
  }

  /** Sets both values at once, so the new pair isn't clamped against the old one (decision B). */
  setValues(lower: number, upper: number): void {
    const [oldLo, oldHi] = this.pair;
    this.lowerRaw = Number(lower);
    this.upperRaw = Number(upper);
    this.requestUpdate('lowerValue', oldLo);
    this.requestUpdate('upperValue', oldHi);
  }

  /** The Page Up / Page Down amount in use. */
  get effectivePageStep(): number {
    const page = this.pageStep;
    return page !== undefined && page > 0 ? page : defaultPageStep(this.bounds);
  }

  /** Moves a thumb up by `n` steps; no events. */
  stepUp(thumb: MinnowMultiThumbSliderThumb, n = 1): void {
    const { step } = this.bounds;
    if (thumb === 'lower') this.lowerValue = this.lowerValue + n * step;
    else this.upperValue = this.upperValue + n * step;
  }

  /** Moves a thumb down by `n` steps; no events. */
  stepDown(thumb: MinnowMultiThumbSliderThumb, n = 1): void {
    this.stepUp(thumb, -n);
  }

  /** @internal Form reset: the default values. */
  override formResetCallback(): void {
    this.lowerRaw = undefined;
    this.upperRaw = undefined;
    this.requestUpdate();
  }

  /** @internal Restores a saved pair (`"low,high"`), clamped, stepped, and ordered. */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    if (typeof state !== 'string') return;
    const [lo, hi] = state.split(',').map(Number);
    if (Number.isFinite(lo) && Number.isFinite(hi)) this.setValues(lo, hi);
  }

  /** Both values under `name` (low first), or under `lower-name` / `upper-name` (decision E). */
  protected override formValue(): FormValue {
    const [lo, hi] = this.pair;
    const data = new FormData();
    const lowerName = this.lowerName || this.name;
    const upperName = this.upperName || this.name;
    if (lowerName) data.append(lowerName, String(lo));
    if (upperName) data.append(upperName, String(hi));
    return { value: data, state: `${lo},${hi}` };
  }

  // Which slots have content, read from the light-DOM children in willUpdate (CLAUDE.md 5).
  private hasLabel = false;
  private hasHint = false;
  private hasStart = false;
  private hasEnd = false;

  /** A thumb's inner native range, once rendered. */
  private thumbInput(thumb: MinnowMultiThumbSliderThumb): HTMLInputElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement>(`[part="${thumb}"]`) ?? null;
  }

  /** @internal Both thumbs carry a `<minnow-tooltip>`'s description (decision K). */
  [descriptionTarget](): Element[] | null {
    const lower = this.thumbInput('lower');
    const upper = this.thumbInput('upper');
    return lower && upper ? [lower, upper] : null;
  }

  /** The words for a thumb's value from `valueFormatter`, or none (decision G). */
  valueTextFor(thumb: MinnowMultiThumbSliderThumb): string | undefined {
    const value = thumb === 'lower' ? this.lowerValue : this.upperValue;
    const text = this.valueFormatter?.(value, thumb);
    return text ? String(text) : undefined;
  }

  /**
   * The low thumb's range, so `setCustomValidity()` works and the browser's message points at a
   * thumb (a range is otherwise always valid). State is copied first so validity is current
   * before a render.
   */
  protected override validationTarget(): HTMLInputElement | null {
    const input = this.thumbInput('lower');
    if (!input) return null;
    const [lo, hi] = this.pair;
    const { min, step } = this.bounds;
    input.min = String(min);
    input.max = String(hi - this.effectiveGap);
    input.step = String(step);
    input.value = String(lo);
    input.disabled = this.isDisabled;
    return input;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    const slotted = (name: string) =>
      [...this.children].some((c) => c.getAttribute('slot') === name);
    this.hasLabel = slotted('label');
    this.hasHint = slotted('hint') || Boolean(this.hint);
    this.hasStart = slotted('start');
    this.hasEnd = slotted('end');
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    // Each thumb is described by the hint, kept ahead of anything a tooltip added (as Slider).
    const hint = this.renderRoot.querySelector<HTMLElement>('[part="hint"]');
    for (const thumb of ['lower', 'upper'] as const) {
      const input = this.thumbInput(thumb);
      if (!input) continue;
      const others = (input.ariaDescribedByElements ?? []).filter((e) => e !== hint);
      const next = [...(this.hasHint && hint ? [hint] : []), ...others];
      const current = input.ariaDescribedByElements ?? [];
      if (next.length !== current.length || next.some((e, i) => e !== current[i])) {
        input.ariaDescribedByElements = next.length ? next : null;
      }
    }
  }

  /** A thumb moved: keep its value (the native input already stops at the other thumb). */
  private readonly handleInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    this.inputSinceChange.add(input);
    const value = Number(input.value);
    if (input.getAttribute('part') === 'lower') this.lowerValue = value;
    else this.upperValue = value;
  };

  /** The thumbs whose value changed (an `input`) since their last `change`. */
  private readonly inputSinceChange = new WeakSet<HTMLInputElement>();

  /**
   * The inner `change` stops at the shadow root; re-dispatch it on the host (as Slider), only
   * after an `input`: after Minnow sets a range's value, Firefox fires a native `change` with no
   * `input` on the next key that changes nothing (measured; CLAUDE.md section 5, Slider row).
   */
  private readonly handleChange = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    if (!this.inputSinceChange.has(input)) return;
    this.inputSinceChange.delete(input);
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
  };

  /** The rail (the whole track's box), once rendered. */
  private get rail(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('[part="rail"]') ?? null;
  }

  /**
   * Moves a thumb's native input to `value` (the input clamps and steps it to its own bounds,
   * which stop at the other thumb) and fires its `input` when it changed, so everything after
   * looks like the user moved it natively. Returns whether it changed.
   */
  private moveThumb(input: HTMLInputElement, value: number): boolean {
    const before = input.value;
    input.value = String(value);
    if (input.value === before) return false;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    return true;
  }

  /**
   * Keys the native range gets wrong or doesn't have, as Slider (shared `rangeKeyDelta`, decision
   * J): Page Up / Page Down by the page step, Left and Right following the track. Each stops at
   * the other thumb (its native bounds). Up, Down, Home, and End stay native: Home and End go to
   * the thumb's own bounds.
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || this.isDisabled) return;
    const input = event.currentTarget as HTMLInputElement;
    const delta = rangeKeyDelta(event.key, {
      step: this.bounds.step,
      pageStep: this.effectivePageStep,
      rightToLeft: getComputedStyle(input).direction === 'rtl',
    });
    if (delta === null) return;
    event.preventDefault();
    if (this.moveThumb(input, Number(input.value) + delta)) {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  /** A press handled by Minnow: the thumb it moves (`null` until the first movement decides). */
  private drag: {
    pointerId: number;
    thumb: MinnowMultiThumbSliderThumb | null;
    startValue: number;
    changed: boolean;
  } | null = null;

  /** Geometry of the rail for pointer math: where a thumb's centre is for each value. */
  private railGeometry(): { start: number; travel: number; thumb: number; rtl: boolean } | null {
    const rail = this.rail;
    const sizer = this.renderRoot?.querySelector<HTMLElement>('.thumb-size');
    if (!rail || !sizer) return null;
    const rect = rail.getBoundingClientRect();
    const thumb = sizer.getBoundingClientRect().width;
    const rtl = getComputedStyle(rail).direction === 'rtl';
    return { start: rtl ? rect.right : rect.left, travel: rect.width - thumb, thumb, rtl };
  }

  /** The value under the pointer (unclamped to steps; the native input steps it). */
  private valueAt(clientX: number): number {
    const g = this.railGeometry();
    const { min, max } = this.bounds;
    if (!g || g.travel <= 0) return min;
    const pos = g.rtl ? g.start - clientX : clientX - g.start;
    const f = Math.min(Math.max((pos - g.thumb / 2) / g.travel, 0), 1);
    return min + f * (max - min);
  }

  /** Whether `clientX` is over both thumbs at once (they meet, or nearly). */
  private overBothThumbs(clientX: number): boolean {
    const g = this.railGeometry();
    if (!g) return false;
    const [lo, hi] = this.pair;
    const pos = g.rtl ? g.start - clientX : clientX - g.start;
    const centre = (v: number) => g.thumb / 2 + g.travel * fraction(v, this.bounds);
    return Math.abs(pos - centre(lo)) <= g.thumb / 2 && Math.abs(pos - centre(hi)) <= g.thumb / 2;
  }

  /**
   * Pointer on the rail (decision I). A thumb pressed on its own is left to the native range. A
   * press anywhere else on the rail moves the nearer thumb there and drags it (the stacked
   * inputs lose native click-to-jump). Where both thumbs are under the pointer, the native top
   * thumb might not be able to move the way the user drags (measured), so the first movement
   * picks the thumb: toward the minimum, the low one; toward the maximum, the high one.
   */
  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (this.isDisabled || event.button !== 0 || !event.isPrimary) return;
    const onThumb = (event.target as Element).localName === 'input';
    const both = this.overBothThumbs(event.clientX);
    if (onThumb && !both) return; // native drag
    event.preventDefault();
    const rail = event.currentTarget as HTMLElement;
    rail.setPointerCapture(event.pointerId);
    const value = this.valueAt(event.clientX);
    if (both) {
      this.drag = { pointerId: event.pointerId, thumb: null, startValue: value, changed: false };
      const top = onThumb ? (event.target as HTMLInputElement) : this.thumbInput('upper');
      top?.focus({ preventScroll: true });
      return;
    }
    const [lo, hi] = this.pair;
    const dLo = Math.abs(value - lo);
    const dHi = Math.abs(value - hi);
    const thumb: MinnowMultiThumbSliderThumb =
      dLo < dHi ? 'lower' : dHi < dLo ? 'upper' : value < lo ? 'lower' : 'upper';
    const input = this.thumbInput(thumb);
    if (!input) return;
    input.focus({ preventScroll: true });
    this.drag = {
      pointerId: event.pointerId,
      thumb,
      startValue: value,
      changed: this.moveThumb(input, value),
    };
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const value = this.valueAt(event.clientX);
    if (drag.thumb === null) {
      if (value === drag.startValue) return;
      drag.thumb = value < drag.startValue ? 'lower' : 'upper';
      this.thumbInput(drag.thumb)?.focus({ preventScroll: true });
    }
    const input = this.thumbInput(drag.thumb);
    if (input && this.moveThumb(input, value)) drag.changed = true;
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.drag = null;
    if (drag.changed && drag.thumb) {
      this.thumbInput(drag.thumb)?.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  protected override render() {
    const bounds = this.bounds;
    const { min, max, step } = bounds;
    const [lo, hi] = this.pair;
    const gap = this.effectiveGap;
    const lowerText = this.valueTextFor('lower');
    const upperText = this.valueTextFor('upper');
    const shown = `${lowerText ?? lo} – ${upperText ?? hi}`;
    const named = this.label !== undefined && this.label !== '';
    const thumb = (
      which: MinnowMultiThumbSliderThumb,
      value: number,
      floor: number,
      ceiling: number,
      text: string | undefined,
    ) =>
      html`<input
        part=${which}
        type="range"
        min=${floor}
        max=${ceiling}
        step=${step}
        .value=${live(String(value))}
        ?disabled=${this.isDisabled}
        aria-labelledby=${`legend ${which}-word`}
        aria-valuetext=${text ?? nothing}
        @input=${this.handleInput}
        @change=${this.handleChange}
        @keydown=${this.handleKeydown}
      />`;
    // The thumbs' own bounds follow each other (APG: dependent aria-valuemin / -max), through
    // the native min and max (spec, Stage 1: measured).
    return html`<fieldset
      part="base"
      ?disabled=${this.isDisabled}
      style=${[
        `--_lo: ${fraction(lo, bounds)}`,
        `--_hi: ${fraction(hi, bounds)}`,
        `--_lo-max: ${fraction(hi - gap, bounds)}`,
        `--_up-min: ${fraction(lo + gap, bounds)}`,
      ].join('; ')}
    >
      <legend part="label" id="legend" ?hidden=${!named && !this.hasLabel && this.hideValue}>
        <span class="label-text ${this.hideLabel ? 'visually-hidden' : ''}"
          ><slot name="label" @slotchange=${this.handleSlotChange}>${this.label ?? ''}</slot></span
        >
        <output part="value" aria-hidden="true" ?hidden=${this.hideValue}>${shown}</output>
      </legend>
      <span id="lower-word" hidden>${this.lowerLabel ?? this.localize.term('minimum')}</span>
      <span id="upper-word" hidden>${this.upperLabel ?? this.localize.term('maximum')}</span>
      <div part="track">
        <span part="start" ?hidden=${!this.hasStart}>
          <slot name="start" @slotchange=${this.handleSlotChange}></slot>
        </span>
        <div
          part="rail"
          @pointerdown=${this.handlePointerDown}
          @pointermove=${this.handlePointerMove}
          @pointerup=${this.handlePointerUp}
          @pointercancel=${this.handlePointerUp}
        >
          <span class="thumb-size" aria-hidden="true"></span>
          ${thumb('lower', lo, min, hi - gap, lowerText)}
          ${thumb('upper', hi, lo + gap, max, upperText)}
        </div>
        <span part="end" ?hidden=${!this.hasEnd}>
          <slot name="end" @slotchange=${this.handleSlotChange}></slot>
        </span>
      </div>
      <div part="hint" ?hidden=${!this.hasHint}>
        <slot name="hint" @slotchange=${this.handleSlotChange}>${this.hint ?? ''}</slot>
      </div>
    </fieldset>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-multi-thumb-slider': MinnowMultiThumbSlider;
  }
}
