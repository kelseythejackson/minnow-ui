import { LitElement, html, nothing } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import {
  defaultPageStep,
  defaultValue as rangeDefault,
  fraction,
  normalizeBounds,
  numberOr,
  optionalNumber,
  rangeKeyDelta,
  sanitize,
  type RangeBounds,
} from '../../internal/range.js';
import { toolbarItem, type ToolbarItemHandle } from '../../internal/toolbar-item.js';
import { styles } from './slider.styles.js';

/** A slider's orientation (spec, decision H). */
export type MinnowSliderOrientation = 'horizontal' | 'vertical';

/**
 * A slider for choosing a number within a range, that takes part in forms. Implements the
 * WAI-ARIA APG Slider pattern with a native `<input type="range">` in its shadow root, adding
 * Page Up / Page Down, the same arrow directions in every browser, value text, and a look that
 * follows Minnow's tokens.
 *
 * @summary Slider. Spec: src/components/slider/slider.spec.md
 *
 * @slot label - Visible label, for markup; wins over the `label` attribute. Names the slider.
 * @slot hint - For markup; wins over the `hint` attribute. Instructions, or what the ends mean. Describes the slider.
 * @slot start - Before the track: an icon or word for the low end. Decorative content must be `aria-hidden`.
 * @slot end - After the track: an icon or word for the high end.
 *
 * @attr {number} value - The starting value (`defaultValue`), restored on form reset. Without it, the midpoint.
 * @attr {number} min - The lowest value. Default 0.
 * @attr {number} max - The highest value. Default 100.
 * @attr {number} step - Values are `min` plus a whole number of steps. Default 1.
 * @attr {number} page-step - How far Page Up and Page Down move. Default: a tenth of the range, in whole steps.
 * @attr {string} orientation - `horizontal` (default) or `vertical` (the minimum at the bottom).
 * @attr {string} value-text - Words for the current value, read instead of the number and shown as the value.
 * @attr {boolean} hide-value - Hides the visible value.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the slider's accessible name.
 * @attr {string} hint - The hint as plain text (instructions, what the ends mean); the `hint` slot wins over it, for markup. Describes the slider.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {boolean} disabled - Disables the slider: out of the tab order, not adjustable, not submitted.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`.
 *
 * @fires {Event} input - The value changed: each key, and while dragging. Passes through from the native input.
 * @fires {Event} change - The user committed a value: after each key, and when a drag ends. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - Root: header, track row, hint.
 * @csspart header - The row with the label and, at its end, the visible value.
 * @csspart label - The `<label>` around the `label` slot.
 * @csspart value - The visible value (the value text, or the number); hidden from screen readers, which read the slider's own value.
 * @csspart track - The row with `start`, the slider, and `end`.
 * @csspart input - The native `<input type="range">`. Its track, fill, and thumb are drawn from the tokens below (they are engine pseudo-elements, not parts).
 * @csspart start - Area before the track; hidden when empty.
 * @csspart end - Area after the track; hidden when empty.
 * @csspart hint - The hint text, around the `hint` slot.
 *
 * @cssprop --minnow-slider-track-size - Track thickness. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-slider-track-bg - Unfilled part of the track. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-slider-track-border-color - Track edge (3:1 against the page). Falls back to `--minnow-color-border`.
 * @cssprop --minnow-slider-fill - Filled part, from the minimum to the thumb (3:1 against the track). Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-slider-thumb-size - Thumb diameter. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-slider-thumb-bg - Thumb. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-slider-thumb-border-color - Thumb edge (3:1). Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-slider-thumb-border-width - Thumb edge width. Falls back to `--minnow-scale-border-width-2`.
 * @cssprop --minnow-slider-min-size - The slider's block size: a 24px target around the thumb. Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-slider-min-inline-size - Shortest horizontal track. Falls back to `--minnow-size-meter`.
 * @cssprop --minnow-slider-vertical-block-size - Length of a vertical track. Falls back to `--minnow-size-meter`.
 * @cssprop --minnow-slider-gap - Space between the rows, and between the adornments and the track. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-slider-value-fg - Visible value. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-slider-hint-fg - Hint and adornments. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-slider-fg-disabled - Disabled track edge, fill, thumb edge, and text. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-slider-focus-ring-color - Focus ring color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-slider-focus-ring-width - Focus ring width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-slider-focus-ring-offset - Focus ring offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-slider')
export class MinnowSlider extends FormControlMixin(LitElement) {
  static override styles = styles;

  /** Focus goes to the inner native input (the thumb): one tab stop, no host `tabindex`. */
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

  /** The starting value (the `value` attribute), or `undefined` for the midpoint (decision B). */
  @property({ attribute: 'value', converter: optionalNumber, reflect: true })
  defaultValue: number | undefined = undefined;

  /** How far Page Up / Page Down move; `undefined` for a tenth of the range (decision C). */
  @property({ attribute: 'page-step', converter: optionalNumber }) pageStep: number | undefined =
    undefined;

  /** `horizontal` (default) or `vertical`, the minimum at the bottom (decision H). */
  @property({ reflect: true }) orientation: MinnowSliderOrientation = 'horizontal';

  /** Words for the current value: read instead of the number, and shown (decision E). */
  @property({ attribute: 'value-text' }) valueText?: string;

  /** Builds the value text from the value; used when `value-text` isn't set (decision E). */
  @property({ attribute: false }) valueFormatter?: (value: number) => string;

  /** Hides the visible value (decision F). */
  @property({ type: Boolean, reflect: true, attribute: 'hide-value' }) hideValue = false;

  /**
   * The visible label as plain text; the `label` slot, for markup, wins over it (CLAUDE.md
   * section 6, Labels). It is the slot's fallback content, in the same `<label>`.
   */
  @property() label?: string;

  /**
   * The hint as plain text; the `hint` slot, for markup, wins over it (CLAUDE.md section 6,
   * Hints). It is the slot's fallback content, so it describes the control the same way.
   */
  @property() hint?: string;

  /** Hides the label visually; it stays the slider's accessible name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

  private valueValue = 0;
  /** Set once the value changes by the user or code; until then `value` follows the default. */
  private dirty = false;

  /** The bounds and step as the native input uses them. */
  protected get bounds(): RangeBounds {
    return normalizeBounds(this.min, this.max, this.step);
  }

  /** The live value: clamped to `min`–`max` and snapped to `step`. Setting it fires no events. */
  get value(): number {
    const bounds = this.bounds;
    if (this.dirty) return sanitize(this.valueValue, bounds);
    return this.defaultValue === undefined
      ? rangeDefault(bounds)
      : sanitize(this.defaultValue, bounds);
  }
  set value(value: number) {
    const old = this.value;
    this.valueValue = Number(value);
    this.dirty = true;
    this.requestUpdate('value', old);
  }

  /** The Page Up / Page Down amount in use. */
  get effectivePageStep(): number {
    const bounds = this.bounds;
    const page = this.pageStep;
    return page !== undefined && page > 0 ? page : defaultPageStep(bounds);
  }

  // Which slots have content, read from the light-DOM children in willUpdate (CLAUDE.md 5).
  private hasLabel = false;
  private hasHint = false;
  private hasStart = false;
  private hasEnd = false;

  /** The inner native range, once rendered. */
  private get input(): HTMLInputElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement>('[part="input"]') ?? null;
  }

  /** @internal The element a `<minnow-tooltip>` describes (description controller). */
  [descriptionTarget](): Element | null {
    return this.input;
  }

  /** The words for the current value: `value-text`, else the formatter's, else none (E). */
  get currentValueText(): string | undefined {
    if (this.valueText) return this.valueText;
    const text = this.valueFormatter?.(this.value);
    return text ? String(text) : undefined;
  }

  /** Moves up by `n` steps (native `stepUp`); no events. */
  stepUp(n = 1): void {
    this.value = this.value + n * this.bounds.step;
  }

  /** Moves down by `n` steps (native `stepDown`); no events. */
  stepDown(n = 1): void {
    this.value = this.value - n * this.bounds.step;
  }

  /** @internal Form reset: the default value (native). */
  override formResetCallback(): void {
    this.dirty = false;
    this.valueValue = 0;
    this.requestUpdate();
  }

  /** @internal Restores a saved value, clamped and stepped. */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    if (typeof state === 'string' && state.trim() !== '' && Number.isFinite(Number(state))) {
      this.value = Number(state);
    }
  }

  /** The value as the native range submits it. */
  protected override formValue(): FormValue {
    const value = String(this.value);
    return { value, state: value };
  }

  /**
   * The inner range, so `setCustomValidity()` works (a range is otherwise always valid: its
   * value is always clamped and stepped). State is copied first so validity is current before
   * a render.
   */
  protected override validationTarget(): HTMLInputElement | null {
    const input = this.input;
    if (!input) return null;
    const { min, max, step } = this.bounds;
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(this.value);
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
    const input = this.input;
    if (!input) return;
    // The description: the hint, kept ahead of anything a tooltip added (as Input).
    const hint = this.renderRoot.querySelector<HTMLElement>('[part="hint"]');
    const others = (input.ariaDescribedByElements ?? []).filter((e) => e !== hint);
    const next = [...(this.hasHint && hint ? [hint] : []), ...others];
    const current = input.ariaDescribedByElements ?? [];
    if (next.length !== current.length || next.some((e, i) => e !== current[i])) {
      input.ariaDescribedByElements = next.length ? next : null;
    }
  }

  private readonly handleInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    this.inputSinceChange = true;
    this.valueValue = Number(input.value);
    this.dirty = true;
    this.requestUpdate('value');
  };

  /** Whether the value changed (an `input`) since the last `change`. */
  private inputSinceChange = false;

  /**
   * The inner `change` stops at the shadow root; re-dispatch it on the host (decision J), only
   * after an `input`: after Minnow sets the range's value (Page keys, arrows in right-to-left),
   * Firefox fires a native `change` with no `input` on the next key that changes nothing
   * (measured 2026-11-30; CLAUDE.md section 5, Slider row).
   */
  private readonly handleChange = (): void => {
    if (!this.inputSinceChange) return;
    this.inputSinceChange = false;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  /**
   * Keys the native range gets wrong or doesn't have (spec, Keyboard and decision D):
   * - Page Up / Page Down move by `page-step` (native moves one step);
   * - Left and Right follow the track: in right-to-left, Right decreases; vertical, Right
   *   increases. Handled in every engine so WebKit (RTL) and Firefox and WebKit (vertical)
   *   match Chromium.
   * Up, Down, Home, and End stay native.
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || this.isDisabled) return;
    const input = event.currentTarget as HTMLInputElement;
    const delta = rangeKeyDelta(event.key, {
      step: this.bounds.step,
      pageStep: this.effectivePageStep,
      rightToLeft: this.orientation === 'horizontal' && getComputedStyle(input).direction === 'rtl',
    });
    if (delta === null) return;
    event.preventDefault();
    const next = sanitize(this.value + delta, this.bounds);
    if (next === this.value) return; // at the end of the range: nothing changes, nothing fires
    // Set the native input and fire its events, so everything after looks like a native key:
    // handleInput updates `value`; handleChange re-dispatches `change` on the host.
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
  };

  /**
   * @internal Toolbar hook (toolbar.spec.md, decision E): the slider keeps Left, Right, Home, and
   * End; in a vertical toolbar, Up and Down move between the controls.
   */
  [toolbarItem](): ToolbarItemHandle {
    return { keeps: ({ event }) => /^(ArrowLeft|ArrowRight|Home|End)$/.test(event.key) };
  }

  protected override render() {
    const { min, max, step } = this.bounds;
    const value = this.value;
    const text = this.currentValueText;
    const vertical = this.orientation === 'vertical';
    const labelled = this.hasLabel || Boolean(this.label);
    const shown = text ?? String(value);
    return html`<div part="base">
      <div part="header" ?hidden=${(!labelled || this.hideLabel) && this.hideValue}>
        <label part="label" for="input" ?hidden=${!labelled}>
          <slot name="label" @slotchange=${this.handleSlotChange}>${this.label ?? ''}</slot>
        </label>
        <output part="value" aria-hidden="true" ?hidden=${this.hideValue}>${shown}</output>
      </div>
      <div part="track">
        <span part="start" ?hidden=${!this.hasStart}>
          <slot name="start" @slotchange=${this.handleSlotChange}></slot>
        </span>
        <input
          part="input"
          id="input"
          type="range"
          min=${min}
          max=${max}
          step=${step}
          .value=${live(String(value))}
          ?disabled=${this.isDisabled}
          aria-valuetext=${text ?? nothing}
          aria-orientation=${vertical ? 'vertical' : nothing}
          style=${`--_fill: ${fraction(value, this.bounds)}`}
          @input=${this.handleInput}
          @change=${this.handleChange}
          @keydown=${this.handleKeydown}
        />
        <span part="end" ?hidden=${!this.hasEnd}>
          <slot name="end" @slotchange=${this.handleSlotChange}></slot>
        </span>
      </div>
      <div part="hint" ?hidden=${!this.hasHint}>
        <slot name="hint" @slotchange=${this.handleSlotChange}>${this.hint ?? ''}</slot>
      </div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-slider': MinnowSlider;
  }
}
