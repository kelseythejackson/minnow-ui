import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { PauseController } from './pause.js';

/**
 * Automatic rotation: Carousel's timing rules (carousel.spec.md decision D), shared with Random
 * Content (random-content.spec.md decision M). The owner keeps its own control, if it has one
 * (Carousel's rotation button; Random Content's page provides it, decision N), and its own events.
 *
 * Rules:
 * - Only while `autoplay` is set and `canRotate()` says there is somewhere to go.
 * - Starts stopped when the user prefers reduced motion (checked once, at the first connection).
 * - Pauses while the mouse is over the host (not touch) and while the page is hidden, tracked by
 *   the `PauseController` shared with Toast (`pause.ts`, which says why hovering starts with
 *   `pointermove`).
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

export class RotationController implements ReactiveController {
  /** `pause()` (or reduced motion at the first connection) stopped rotation. */
  private stopped = false;

  /** `play()` started rotation: focus and hover no longer pause it. */
  private forced = false;

  /** `focus: 'stop'`: focus entered, so rotation is stopped until `play()`. */
  private focusStopped = false;

  /** Hover, focus inside, and a hidden page (`focus: 'pause'` counts focus inside). */
  private readonly pauses = new PauseController({
    // With `focus: 'stop'`, only focus entering matters (onFocusEnter), not focus leaving.
    onChange: (changed) => {
      if (changed !== 'focus' || this.options.focus === 'pause') this.host.requestUpdate();
    },
    onFocusEnter: () => {
      if (this.options.focus !== 'stop') return;
      if (!this.forced) this.focusStopped = true;
      this.host.requestUpdate();
    },
  });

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
    this.pauses.connect(this.host);
    if (!this.started) {
      this.started = true;
      this.stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }

  hostDisconnected(): void {
    this.pauses.disconnect();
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
      (this.forced ||
        (!this.pauses.hovered && (this.options.focus === 'stop' || !this.pauses.focusInside))) &&
      !this.pauses.pageHidden &&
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
}
