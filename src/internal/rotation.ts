import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * Automatic rotation: Carousel's timing rules (carousel.spec.md decision D), shared with Random
 * Content (random-content.spec.md decision M). The owner keeps its own control, if it has one
 * (Carousel's rotation button; Random Content's page provides it, decision N), and its own events.
 *
 * Rules:
 * - Only while `autoplay` is set and `canRotate()` says there is somewhere to go.
 * - Starts stopped when the user prefers reduced motion (checked once, at the first connection).
 * - Pauses while the mouse is over the host (not touch) and while the page is hidden. Hovering
 *   starts with a `pointermove` over the host, not `pointerenter`: content scrolled or laid out
 *   under a pointer that stays still gets `pointerenter` (and `:hover`) with no `pointermove`, and
 *   a stale pointer position (the mouse left the page without a `pointerleave`) would otherwise
 *   pause rotation with nobody pointing at it (found 2026-12-06 on the docs site).
 * - Focus entering the host: with `focus: 'stop'` (Carousel), rotation stops until `play()`
 *   (APG: until the rotation button starts it); with `focus: 'pause'` (Random Content, which has
 *   no button of its own), it pauses while focus is inside and resumes when focus leaves.
 * - `pause()` stops it until `play()`; `play()` overrides focus and hover pausing until `pause()`.
 * - The timer restarts after every host update, so each step gets the whole interval, and stops
 *   whenever rotation isn't playing or the host is disconnected.
 */

/**
 * @internal
 * Package-internal hook (not public API) for tests: advances rotation as the timer would, so tests
 * needn't wait for `interval`. Carousel and Random Content implement it.
 */
export const rotationTick = Symbol('minnow.rotationTick');

/** The shortest interval allowed between automatic changes (Carousel decision D). */
export const MIN_ROTATION_INTERVAL = 2000;

/** The host's own properties the controller reads. */
export interface RotationHost extends ReactiveControllerHost, HTMLElement {
  autoplay: boolean;
  interval: number;
}

export interface RotationOptions {
  /** Whether there is another slide or set to move to. */
  canRotate: () => boolean;
  /** Moves one step and fires the host's own event (called by the timer and `rotationTick`). */
  advance: () => void;
  /** What focus entering the host does: stop rotation until `play()`, or pause while inside. */
  focus: 'stop' | 'pause';
}

/** Whether `node` is `container` or inside it, through shadow roots. */
function composedContains(container: Node, node: Node | null): boolean {
  for (let n = node; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
    if (n === container) return true;
  }
  return false;
}

export class RotationController implements ReactiveController {
  /** `pause()` (or reduced motion at the first connection) stopped rotation. */
  private stopped = false;

  /** `play()` started rotation: focus and hover no longer pause it. */
  private forced = false;

  /** `focus: 'stop'`: focus entered, so rotation is stopped until `play()`. */
  private focusStopped = false;

  /** `focus: 'pause'`: focus is inside the host. */
  private focusInside = false;

  private hovered = false;

  private pageHidden = false;

  /** Reduced motion is checked once, at the first connection. */
  private started = false;

  private timer: ReturnType<typeof setTimeout> | undefined = undefined;

  constructor(
    private readonly host: RotationHost,
    private readonly options: RotationOptions,
  ) {
    host.addController(this);
  }

  hostConnected(): void {
    this.host.addEventListener('focusin', this.handleFocusin);
    this.host.addEventListener('focusout', this.handleFocusout);
    this.host.addEventListener('pointermove', this.handlePointermove);
    this.host.addEventListener('pointerleave', this.handlePointerleave);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.pageHidden = document.hidden;
    if (!this.started) {
      this.started = true;
      this.stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }

  hostDisconnected(): void {
    this.host.removeEventListener('focusin', this.handleFocusin);
    this.host.removeEventListener('focusout', this.handleFocusout);
    this.host.removeEventListener('pointermove', this.handlePointermove);
    this.host.removeEventListener('pointerleave', this.handlePointerleave);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.hovered = false;
    this.focusInside = false;
    this.clearTimer();
  }

  hostUpdated(): void {
    this.clearTimer();
    if (!this.playing) return;
    const interval = Number.isFinite(this.host.interval) ? this.host.interval : 0;
    this.timer = setTimeout(() => this.tick(), Math.max(MIN_ROTATION_INTERVAL, interval));
  }

  /** Rotation is on: `autoplay`, not stopped by `pause()` or (with `focus: 'stop'`) by focus. */
  get on(): boolean {
    return this.host.autoplay && !this.stopped && (this.forced || !this.focusStopped);
  }

  /** Rotating right now: on, not paused by hover, focus inside, or a hidden page; somewhere to go. */
  get playing(): boolean {
    return (
      this.on &&
      (this.forced || (!this.hovered && !this.focusInside)) &&
      !this.pageHidden &&
      this.host.isConnected &&
      this.options.canRotate()
    );
  }

  /** The timer's step: moves on only while playing. */
  tick(): void {
    if (this.playing) this.options.advance();
  }

  /** Starts rotation; focus and hover no longer pause it until `pause()`. Fires nothing. */
  play(): void {
    this.stopped = false;
    this.forced = true;
    this.focusStopped = false;
    this.host.requestUpdate();
  }

  /** Stops rotation until `play()`. Fires nothing. */
  pause(): void {
    this.stopped = true;
    this.forced = false;
    this.host.requestUpdate();
  }

  private clearTimer(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }

  private readonly handleFocusin = (): void => {
    if (this.options.focus === 'stop') {
      if (!this.forced) this.focusStopped = true;
    } else {
      this.focusInside = true;
    }
    this.host.requestUpdate();
  };

  private readonly handleFocusout = (event: FocusEvent): void => {
    if (this.options.focus !== 'pause') return;
    // Focus moving to another element inside the host keeps it paused.
    if (composedContains(this.host, event.relatedTarget as Node | null)) return;
    this.focusInside = false;
    this.host.requestUpdate();
  };

  /** A pointer moving over the host (not touch) pauses; moves fire often, so update only once. */
  private readonly handlePointermove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || this.hovered) return;
    this.hovered = true;
    this.host.requestUpdate();
  };

  private readonly handlePointerleave = (): void => {
    if (!this.hovered) return;
    this.hovered = false;
    this.host.requestUpdate();
  };

  private readonly handleVisibility = (): void => {
    this.pageHidden = document.hidden;
    this.host.requestUpdate();
  };
}
