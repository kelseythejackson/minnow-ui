/**
 * The range value model (CLAUDE.md section 9: Slider establishes it; Multi-Thumb Slider,
 * Spinbutton, and Window Splitter reuse it). Pure functions that follow the HTML rules for
 * `<input type="range">` (value sanitization), so a Minnow range agrees with the native one
 * underneath it.
 */

/** The bounds and step of a range, as the native input would use them. */
export interface RangeBounds {
  min: number;
  max: number;
  step: number;
}

/**
 * Normalizes bounds like the native range: a non-finite `min` is 0, a non-finite `max` is 100,
 * a `max` below `min` is `min`, and a step that isn't a positive number is 1.
 */
export function normalizeBounds(min: number, max: number, step: number): RangeBounds {
  const lo = Number.isFinite(min) ? min : 0;
  const hiRaw = Number.isFinite(max) ? max : 100;
  const hi = hiRaw < lo ? lo : hiRaw;
  const s = Number.isFinite(step) && step > 0 ? step : 1;
  return { min: lo, max: hi, step: s };
}

/** Rounds away floating-point noise from step arithmetic (0.1 + 0.2), to the step's precision. */
function tidy(value: number, step: number): number {
  const decimals = (String(step).split('.')[1] ?? '').length;
  return Number(value.toFixed(Math.min(decimals + 2, 15)));
}

/**
 * The value the native range would hold: clamped to `min`–`max`, then snapped to
 * `min + n × step`, the nearer step winning and a tie going up; a snapped value above `max`
 * steps back down. A non-finite value becomes the default (the midpoint).
 */
export function sanitize(value: number, bounds: RangeBounds): number {
  const { min, max, step } = bounds;
  if (!Number.isFinite(value)) return defaultValue(bounds);
  const clamped = Math.min(Math.max(value, min), max);
  let snapped = min + Math.round((clamped - min) / step) * step;
  if (snapped > max) snapped -= step;
  return tidy(Math.max(snapped, min), step);
}

/** The native default: the midpoint, snapped (a `max` below `min` gives `min`). */
export function defaultValue(bounds: RangeBounds): number {
  const { min, max } = bounds;
  return sanitize(max < min ? min : min + (max - min) / 2, { ...bounds });
}

/** The default Page Up / Page Down amount: a tenth of the range, a whole number of steps, at least one (slider.spec.md decision C). */
export function defaultPageStep(bounds: RangeBounds): number {
  const { min, max, step } = bounds;
  const steps = Math.max(1, Math.round((max - min) / 10 / step));
  return tidy(steps * step, step);
}

/** Where `value` sits in the range, from 0 to 1 (for drawing the fill). */
export function fraction(value: number, bounds: RangeBounds): number {
  const { min, max } = bounds;
  return max > min ? (value - min) / (max - min) : 0;
}

/** A number attribute: absent or not a number reads as `undefined` (Lit converter). */
export const optionalNumber = {
  fromAttribute: (value: string | null): number | undefined => {
    if (value === null || value.trim() === '') return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  },
  toAttribute: (value: number | undefined): string | null =>
    value === undefined ? null : String(value),
};

/** A number attribute with a fallback when absent or not a number (Lit converter). */
export const numberOr = (fallback: number) => ({
  fromAttribute: (value: string | null): number => {
    const n = value === null || value.trim() === '' ? NaN : Number(value);
    return Number.isFinite(n) ? n : fallback;
  },
  toAttribute: (value: number): string => String(value),
});

/** What a range key needs to know (slider.spec.md decisions C and D). */
export interface RangeKeyContext {
  /** One step. */
  step: number;
  /** The Page Up / Page Down amount. */
  pageStep: number;
  /** A horizontal track running right to left: Right Arrow decreases. */
  rightToLeft: boolean;
}

/**
 * The change a key makes where Minnow handles it instead of the native range: Page Up / Page
 * Down move by the page step (natively one step), and Left / Right follow the track (in
 * right-to-left, Right decreases; engines disagree). `null` for every other key: Up, Down,
 * Home, and End stay native. Shared by Slider and Multi-Thumb Slider (its spec, decision J).
 */
export function rangeKeyDelta(key: string, context: RangeKeyContext): number | null {
  switch (key) {
    case 'PageUp':
      return context.pageStep;
    case 'PageDown':
      return -context.pageStep;
    case 'ArrowRight':
    case 'ArrowLeft':
      return (key === 'ArrowRight') !== context.rightToLeft ? context.step : -context.step;
    default:
      return null;
  }
}
