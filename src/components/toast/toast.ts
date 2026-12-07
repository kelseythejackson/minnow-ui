import { LitElement, html, nothing } from 'lit';
import type { ComplexAttributeConverter, PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { warnUnknownVariant } from '../../internal/variant.js';
import { LiveRevealController } from '../../internal/live-reveal.js';
import { toneIcon } from '../../internal/tone-icons.js';
import { actAfterClick } from '../../internal/activation.js';
import { PauseController, composedContains } from '../../internal/pause.js';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import {
  isToastItem,
  isToastRegionItem,
  regionMove,
  toastChanged,
  toastHotkeyOrigin,
  toastPaused,
  toastQueued,
  toastRemoveOnClose,
  toastShown,
  toastTimeout,
  toastTimer,
  type ToastTimerState,
} from './toast-item.js';
import { styles } from './toast.styles.js';
// Registers `<minnow-toast-region>` with the toast, so `minnow/toast` defines both
// (toast.spec.md, Summary).
import './toast-region.js';

/** A toast's tone: color and icon, appearance only (toast.spec.md, API). Unset is neutral. */
export const TOAST_VARIANTS = ['info', 'success', 'warning', 'danger'] as const;

/** `info`, `success`, `warning`, or `danger`; `undefined` (no attribute) is neutral. */
export type MinnowToastVariant = (typeof TOAST_VARIANTS)[number];

/** What closed the toast. Closing from code (`hide()`) fires nothing. */
export type MinnowToastCloseCause = 'close-button' | 'escape' | 'timeout';

/**
 * Detail of a toast's `minnow-before-close` and `minnow-close`. The event names are declared in
 * `HTMLElementEventMap` by Disclosure (CLAUDE.md section 5, event typing).
 */
export interface MinnowToastCloseEventDetail {
  open: false;
  cause: MinnowToastCloseCause;
}

/**
 * Builds the close button's name from the toast's text (its heading, else its message);
 * `undefined` uses the term.
 */
export type MinnowToastCloseFormatter = (text: string) => string | undefined;

/** The `variant` converter: missing is neutral; unknown reads as neutral and warns once. */
const variantAttribute: ComplexAttributeConverter<MinnowToastVariant | undefined> = {
  fromAttribute(value: string | null): MinnowToastVariant | undefined {
    if (value === null) return undefined;
    if ((TOAST_VARIANTS as readonly string[]).includes(value)) return value as MinnowToastVariant;
    warnUnknownVariant('minnow-toast', value, TOAST_VARIANTS, 'neutral');
    return undefined;
  },
  toAttribute(value: MinnowToastVariant | undefined): string | null {
    return value ?? null;
  },
};

/** The shortest `duration` other than `0` (decision D, WCAG 2.2.1). */
const MIN_DURATION = 5000;

/** The least time left after a pause ends, so a toast never closes the moment the user leaves. */
const MIN_RESUME = 1000;

/**
 * Fires a toast's close event. A module function, so the manifest analyzer records the event from
 * `@fires` rather than an unnamed one (CLAUDE.md section 5, docs tooling).
 */
function dispatchClose(
  toast: HTMLElement,
  type: 'minnow-before-close' | 'minnow-close',
  cause: MinnowToastCloseCause,
): boolean {
  return toast.dispatchEvent(
    new CustomEvent<MinnowToastCloseEventDetail>(type, {
      detail: { open: false, cause },
      bubbles: true,
      composed: true,
      cancelable: type === 'minnow-before-close',
    }),
  );
}

/** Elements that take focus from Tab, for `focus()` on the actions. */
const TABBABLE =
  'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** Whether `el` can take keyboard focus (as Dialog's initial focus decides it). */
function isTabbable(el: Element): boolean {
  if (el.getAttribute('tabindex') === '-1') return false;
  if (el.matches(TABBABLE)) return !(el as HTMLButtonElement).disabled;
  return el.shadowRoot?.delegatesFocus === true;
}

/** The close button's × (16×16, Dialog's close icon; toast.visual.md section 2.5). */
const closeIcon = html`<svg
  aria-hidden="true"
  viewBox="0 0 16 16"
  focusable="false"
  fill="none"
  stroke="currentColor"
  stroke-width="1.75"
  stroke-linecap="round"
>
  <path d="M4 4l8 8M12 4l-8 8" />
</svg>`;

/**
 * A short notification in a `<minnow-toast-region>`. Its message is announced through a live
 * region (`status`, or `alert` when `assertive`); it closes after `duration` unless it has actions,
 * and its timer pauses while the pointer or focus is in the region or the page is hidden. There is
 * no WAI-ARIA APG pattern for toasts (toast.spec.md, Deviations).
 *
 * @summary Toast. Spec: src/components/toast/toast.spec.md
 *
 * @attr {boolean} open - Shown. Reflects.
 * @attr {'info' | 'success' | 'warning' | 'danger'} variant - Tone: color and icon. No attribute is neutral. An unknown value reads as neutral and logs one warning per page. Reflects.
 * @attr {boolean} assertive - Announces with `role="alert"`, interrupting, instead of `status`. For failures only. Reflects.
 * @attr {number} duration - Milliseconds shown before closing, counted while not paused. 1–4999 become 5000; `0` stays until closed. Ignored while the `actions` slot has content.
 *
 * @fires {CustomEvent<MinnowToastCloseEventDetail>} minnow-before-close - Before the close button, Escape, or the timer closes it. Cancelable: the toast stays open.
 * @fires {CustomEvent<MinnowToastCloseEventDetail>} minnow-close - After it has closed and rendered.
 *
 * @slot - The message: text and inline markup, no controls.
 * @slot heading - A short title, read before the message.
 * @slot actions - One or two buttons, such as Undo. A toast with actions doesn't time out.
 * @slot icon - Replaces the tone's icon; give it `aria-hidden="true"`.
 *
 * @csspart base - The box.
 * @csspart icon - The icon.
 * @csspart message - The live region: heading and message.
 * @csspart heading - Wraps the `heading` slot; hidden when empty.
 * @csspart content - Wraps the default slot.
 * @csspart actions - Wraps the `actions` slot; hidden when empty.
 * @csspart close - The close button.
 *
 * @cssstate paused - Its timer is paused: the pointer or focus is in its region (or in the toast, outside a region), or the page is hidden.
 * @cssstate queued - Open, but waiting behind its region's `max`; not drawn until its turn.
 *
 * @cssprop --minnow-toast-bg - Background. Falls back to `--minnow-color-surface-raised`, or the variant's `--minnow-color-<tone>-bg`; `Canvas` in forced colors.
 * @cssprop --minnow-toast-fg - Text. Falls back to `--minnow-color-text`, or the variant's `--minnow-color-<tone>-fg`; `CanvasText` in forced colors.
 * @cssprop --minnow-toast-border-color - Edge. Falls back to `--minnow-color-border`, or the variant's `--minnow-color-<tone>-border`; `CanvasText` in forced colors.
 * @cssprop --minnow-toast-icon-color - Icon. Falls back to the variant's `--minnow-color-<tone>-icon`; `CanvasText` in forced colors.
 * @cssprop --minnow-toast-radius - Corners. Falls back to `--minnow-radius-panel`.
 * @cssprop --minnow-toast-shadow - Elevation. Falls back to `--minnow-shadow-raised`; none in forced colors.
 * @cssprop --minnow-toast-padding - Inner spacing. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-toast-gap - Between the icon, text, and close button, and above the actions. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-toast-heading-font-size - Heading size. Falls back to `--minnow-type-label-md-font-size`.
 * @cssprop --minnow-toast-heading-line-height - Heading line height. Falls back to `--minnow-type-label-md-line-height`.
 * @cssprop --minnow-toast-heading-font-weight - Heading weight. Falls back to `--minnow-type-label-md-font-weight`.
 * @cssprop --minnow-toast-heading-letter-spacing - Heading letter spacing. Falls back to `--minnow-type-label-md-letter-spacing`.
 * @cssprop --minnow-toast-close-color - The ×. Falls back to `--minnow-toast-fg`; `ButtonText` in forced colors.
 * @cssprop --minnow-toast-close-bg-hover - The close button's fill on hover and press. Falls back to `--minnow-toast-fg`; `Highlight` in forced colors.
 * @cssprop --minnow-toast-close-color-hover - The × on hover and press. Falls back to `--minnow-toast-bg`; `HighlightText` in forced colors.
 * @cssprop --minnow-toast-close-size - The close button's size. Falls back to `--minnow-target-size-min` (24px), and is never smaller.
 * @cssprop --minnow-toast-focus-ring-color - The close button's focus ring. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-toast-motion-duration - Fade and slide in, fade out. Falls back to `--minnow-motion-duration-medium`, which reduced motion sets to 0.
 */
@customElement('minnow-toast')
export class MinnowToast extends LitElement {
  static override styles = styles;

  private readonly internals: ElementInternals = this.attachInternals();

  private readonly localize = new LocalizeController(this);

  /** Whether the `heading` slot has content; read from the light DOM in `willUpdate`. */
  @state() private hasHeading = false;

  /** Whether the `actions` slot has content; read from the light DOM in `willUpdate`. */
  @state() private hasActions = false;

  /** Whether the `icon` slot has content; read from the light DOM in `willUpdate`. */
  @state() private hasIcon = false;

  /** Open but waiting behind its region's `max` (`:state(queued)`); set by the region. */
  private queued = false;

  /**
   * Hides the message for one frame when the toast is shown, so it is announced: the live region
   * exists before its content appears (decision C, Alert's reveal).
   */
  private readonly revealer = new LiveRevealController(this);

  /** Keeps the close button's name in step with the text. */
  private readonly textObserver = new MutationObserver(() => this.requestUpdate());

  /** The region's pause state (hover, focus, page hidden), set by the region. */
  private regionPaused = false;

  /** Hover and focus on the toast itself, for a toast outside a region (decision D). */
  private readonly pauses = new PauseController({ onChange: () => this.syncTimer() });

  /** Milliseconds left on the timer; `undefined` while the toast isn't timed. */
  private remaining: number | undefined = undefined;

  /** When the running countdown started (`performance.now()`), and its timeout. */
  private countdownStart = 0;
  private countdown: ReturnType<typeof setTimeout> | undefined = undefined;

  /** Where focus came from when it first entered the toast (`focusin`'s `relatedTarget`). */
  private focusOrigin: Element | null = null;

  /** Where focus goes after this render, when it was inside the toast as it closed. */
  private focusAfterClose: (() => void) | null = null;

  /** @internal Set by `region.toast()`: the toast removes itself once it has closed. */
  [toastRemoveOnClose] = false;

  /** Shown. Open contract (CLAUDE.md section 6). */
  @property({ type: Boolean, reflect: true }) open = false;

  /** Tone, appearance only: `info`, `success`, `warning`, `danger`, or `undefined` (neutral). */
  @property({ reflect: true, converter: variantAttribute }) variant: MinnowToastVariant | undefined;

  /** Announces with `role="alert"` instead of `status`. */
  @property({ type: Boolean, reflect: true }) assertive = false;

  /** Milliseconds shown before closing; `0` stays until closed. */
  @property({ type: Number }) duration = 6000;

  /**
   * Builds the close button's whole name from the toast's text, overriding the `closeToast` term
   * (English: "Close: Message sent"). `undefined` until set.
   */
  @property({ attribute: false }) closeFormatter: MinnowToastCloseFormatter | undefined;

  /**
   * Opens the toast; if it is already shown, its message is announced again and its timer starts
   * over. No events.
   */
  show(): void {
    if (this.open && this.isConnected && !this.queued) {
      this.revealer.reveal();
      this.restartTimer();
    }
    this.open = true;
  }

  /** Closes the toast. No events. */
  hide(): void {
    this.open = false;
  }

  /** Toggles, or sets `open` to `force`. No events. Returns the new state. */
  toggle(force?: boolean): boolean {
    this.open = force ?? !this.open;
    return this.open;
  }

  /**
   * Focuses the toast's first action, else its close button. Nothing while it isn't shown.
   */
  override focus(options?: FocusOptions): void {
    if (!this[toastShown]()) return;
    for (const action of this.querySelectorAll(':scope > [slot="actions"]')) {
      for (const el of [action, ...action.querySelectorAll('*')]) {
        if (!isTabbable(el)) continue;
        (el as HTMLElement).focus(options);
        if (composedContains(el, deepActiveElement())) return;
      }
    }
    this.closeButton()?.focus(options);
  }

  /** @internal Region hook: open and not waiting behind `max`. */
  [toastShown](): boolean {
    return this.open && !this.queued && this.isConnected;
  }

  /** @internal Region hook: the region's pause state. */
  [toastPaused](paused: boolean): void {
    if (paused === this.regionPaused) return;
    this.regionPaused = paused;
    this.syncTimer();
  }

  /** @internal Test hook: the timer's state. */
  [toastTimer](): ToastTimerState {
    const running = this.countdown !== undefined;
    const remaining =
      this.remaining === undefined
        ? undefined
        : running
          ? Math.max(0, this.remaining - (performance.now() - this.countdownStart))
          : this.remaining;
    return { remaining, running };
  }

  /** @internal Test hook: closes as the timer would. */
  [toastTimeout](): void {
    this.handleTimeout();
  }

  /** @internal Region hook (toast-item.ts): whether the toast waits behind the region's `max`. */
  [toastQueued](queued: boolean): void {
    if (queued === this.queued) return;
    this.queued = queued;
    if (queued) this.internals.states.add('queued');
    else this.internals.states.delete('queued');
    // A toast that stops waiting appears now, so it is announced now and its time starts now.
    if (!queued && this.open) this.revealer.reveal();
    this.restartTimer();
  }

  /** @internal Lets `moveBefore()` move the toast with its region, keeping its state. */
  connectedMoveCallback(): void {}

  override connectedCallback(): void {
    super.connectedCallback();
    this.textObserver.observe(this, { childList: true, characterData: true, subtree: true });
    this.pauses.connect(this);
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('focusin', this.handleFocusin);
    // A toast put back on the page while open is a new message (Alert's rule), except when its
    // region is only moving into or out of a modal dialog (decision E).
    if (this.hasUpdated && this.open && !regionMove.active) this.announceIfShown();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.textObserver.disconnect();
    this.pauses.disconnect();
    this.removeEventListener('keydown', this.handleKeydown);
    this.removeEventListener('focusin', this.handleFocusin);
    this.stopCountdown();
    // A toast moved with its region (WebKit, no moveBefore) keeps its time left.
    if (!regionMove.active) this.remaining = undefined;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Slot content is read from the light DOM, so the first render is right (CLAUDE.md section 5).
    this.hasHeading = this.querySelector(':scope > [slot="heading"]') !== null;
    this.hasActions = this.querySelector(':scope > [slot="actions"]') !== null;
    this.hasIcon = this.querySelector(':scope > [slot="icon"]') !== null;
    if (changed.has('open')) {
      if (this.open) this.announceIfShown();
      else {
        this.revealer.cancel();
        this.prepareFocusAfterClose();
      }
      // The region recomputes which toasts show (`max`) and whether its popover is open.
      const region = this.parentElement;
      if (isToastRegionItem(region)) region[toastChanged]();
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('open') || changed.has('duration')) this.restartTimer();
    else this.syncTimer();
    if (this.focusAfterClose) {
      const move = this.focusAfterClose;
      this.focusAfterClose = null;
      move();
    }
    if (changed.has('open') && !this.open && this[toastRemoveOnClose]) {
      // After the close events, which `requestClose()` fires right after this render.
      queueMicrotask(() => {
        if (!this.open) this.remove();
      });
    }
  }

  /** The close button in the shadow root. */
  private closeButton(): HTMLButtonElement | null {
    return this.renderRoot?.querySelector<HTMLButtonElement>('[part="close"]') ?? null;
  }

  /**
   * The user, Escape, or the timer asks to close: `minnow-before-close` (cancelable), then the
   * close, rendered, then `minnow-close`. Cancelled, a timed toast waits a whole `duration` again.
   */
  private requestClose(cause: MinnowToastCloseCause): boolean {
    if (!this.open) return false;
    if (!dispatchClose(this, 'minnow-before-close', cause)) {
      this.restartTimer();
      return false;
    }
    this.open = false;
    // Render now, so `minnow-close` listeners see the toast closed and focus moved.
    this.performUpdate();
    dispatchClose(this, 'minnow-close', cause);
    return true;
  }

  /** Enter, Space, and clicks reach the close button as a native `click`. */
  private readonly handleCloseClick = (event: MouseEvent): void => {
    actAfterClick(event, () => this.requestClose('close-button'));
  };

  /**
   * Escape inside the toast closes it. Consumed only when it closes, so a modal dialog behind
   * stays open; a cancelled close lets it through (toast.spec.md, Keyboard).
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    if (!this[toastShown]()) return;
    if (this.requestClose('escape')) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /** Remembers where focus came from when it first enters the toast. */
  private readonly handleFocusin = (event: FocusEvent): void => {
    const from = event.relatedTarget as Element | null;
    if (from && !composedContains(this, from)) this.focusOrigin = from;
  };

  /**
   * Called as the toast closes. If focus is inside it, decides where focus goes after the render
   * hides it: the next shown toast, else the previous one, else where the hotkey came from, else
   * where focus came from, else nowhere (the body; toast.spec.md, Focus rules).
   */
  private prepareFocusAfterClose(): void {
    if (!composedContains(this, deepActiveElement())) return;
    const region = this.parentElement;
    const siblings = region ? [...region.children].filter(isToastItem) : [];
    const index = siblings.indexOf(this);
    const shown = (t: (typeof siblings)[number]) => t !== (this as unknown) && t[toastShown]();
    const next = siblings.slice(index + 1).find(shown);
    const previous = siblings.slice(0, Math.max(0, index)).reverse().find(shown);
    const origin = isToastRegionItem(region) ? region[toastHotkeyOrigin]() : null;
    const candidates: (() => boolean)[] = [];
    for (const toast of [next, previous]) {
      if (toast)
        candidates.push(() => (toast.focus(), composedContains(toast, deepActiveElement())));
    }
    for (const el of [origin, this.focusOrigin]) {
      if (el?.isConnected && el instanceof HTMLElement) {
        candidates.push(() => (el.focus(), composedContains(el, deepActiveElement())));
      }
    }
    this.focusAfterClose = () => {
      for (const tryFocus of candidates) if (tryFocus()) return;
      // Nothing to go to: leave focus where the browser puts it (the body), documented.
      const active = deepActiveElement();
      if (active instanceof HTMLElement && composedContains(this, active)) active.blur();
    };
  }

  /** How long the toast stays, or `0` for until closed (decision D). */
  private effectiveDuration(): number {
    const d = Number(this.duration);
    if (!Number.isFinite(d) || d < 0) return 6000;
    if (d === 0) return 0;
    return Math.max(MIN_DURATION, d);
  }

  /** Whether the toast closes by itself: shown, a duration, and no actions (decision D). */
  private isTimed(): boolean {
    return this[toastShown]() && this.effectiveDuration() > 0 && !this.hasActions;
  }

  /** Starts the timer over with the whole duration. */
  private restartTimer(): void {
    this.stopCountdown();
    this.remaining = undefined;
    this.syncTimer();
  }

  /** Runs or pauses the countdown to match the toast's state and the pause conditions. */
  private syncTimer(): void {
    const timed = this.isTimed();
    const paused = this.regionPaused || this.pauses.paused;
    if (!timed) {
      this.stopCountdown();
      this.remaining = undefined;
      this.internals.states.delete('paused');
      return;
    }
    this.remaining ??= this.effectiveDuration();
    if (paused) {
      this.stopCountdown();
      this.internals.states.add('paused');
      return;
    }
    this.internals.states.delete('paused');
    if (this.countdown !== undefined) return;
    this.remaining = Math.max(MIN_RESUME, this.remaining);
    this.countdownStart = performance.now();
    this.countdown = setTimeout(this.handleTimeout, this.remaining);
  }

  /** Stops the countdown, keeping the time left. */
  private stopCountdown(): void {
    if (this.countdown === undefined) return;
    clearTimeout(this.countdown);
    this.countdown = undefined;
    if (this.remaining !== undefined) {
      this.remaining = Math.max(0, this.remaining - (performance.now() - this.countdownStart));
    }
  }

  private readonly handleTimeout = (): void => {
    this.countdown = undefined;
    this.remaining = undefined;
    if (!this.requestClose('timeout')) this.syncTimer();
  };

  /**
   * Starts the reveal for a toast that is shown, so its message is announced. A toast in the
   * markup while the page loads is shown at once: screen readers don't announce live regions
   * present at load (Alert decision D).
   */
  private announceIfShown(): void {
    if (!this.queued && this.isConnected && document.readyState !== 'loading') {
      this.revealer.reveal();
    }
  }

  /**
   * The text the close button is named after: the heading when there is one, else the message
   * (decision G), whitespace collapsed.
   */
  private readText(): string {
    const heading = this.querySelector(':scope > [slot="heading"]');
    if (heading) {
      const text = (heading.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (text) return text;
    }
    let text = '';
    for (const node of this.childNodes) {
      if (node instanceof Element && node.hasAttribute('slot')) continue;
      text += node.textContent ?? '';
    }
    return text.replace(/\s+/g, ' ').trim();
  }

  private closeName(): string {
    const text = this.readText();
    return this.closeFormatter?.(text) ?? this.localize.term('closeToast', text).trim();
  }

  protected override render() {
    const update = () => this.requestUpdate();
    const concealed = this.revealer.concealed;
    // The live region holds only the heading and message; the actions and the close button sit
    // outside it, so they aren't read as part of every announcement (decision C).
    const hasIcon = Boolean(this.variant) || this.hasIcon;
    return html`<div part="base" ?data-icon=${hasIcon} ?data-heading=${this.hasHeading}>
      <span part="icon" aria-hidden="true" ?hidden=${!hasIcon}
        ><slot name="icon" @slotchange=${update}
          >${this.variant ? toneIcon(this.variant) : nothing}</slot
        ></span
      >
      <div part="message" role=${this.assertive ? 'alert' : 'status'}>
        <div part="heading" ?hidden=${!this.hasHeading || concealed}>
          <slot name="heading" @slotchange=${update}></slot>
        </div>
        <div part="content" ?hidden=${concealed}><slot @slotchange=${update}></slot></div>
      </div>
      <div part="actions" ?hidden=${!this.hasActions}>
        <slot name="actions" @slotchange=${update}></slot>
      </div>
      <button
        part="close"
        type="button"
        aria-label=${this.closeName()}
        @click=${this.handleCloseClick}
      >
        ${closeIcon}
      </button>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-toast': MinnowToast;
  }
}
