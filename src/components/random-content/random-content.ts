import { LitElement, html } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { RotationController, rotationTick } from '../../internal/rotation.js';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import { variantConverter } from '../../internal/variant.js';
import { styles } from './random-content.styles.js';

/** Package-internal test hook, shared with Carousel (`src/internal/rotation.ts`). */
export { rotationTick };

/** How the next set is chosen (random-content.spec.md, Modes). */
export const RANDOM_CONTENT_MODES = ['unique', 'random', 'sequence'] as const;

/** `unique` (default), `random`, or `sequence`. Behavior, not appearance. */
export type MinnowRandomContentMode = (typeof RANDOM_CONTENT_MODES)[number];

/** How newly shown items enter after a change. `start` / `end` follow the writing direction. */
export const RANDOM_CONTENT_ANIMATIONS = [
  'none',
  'fade',
  'fade-up',
  'fade-down',
  'fade-start',
  'fade-end',
] as const;

/** `none` (default), `fade`, `fade-up`, `fade-down`, `fade-start`, or `fade-end`. */
export type MinnowRandomContentAnimation = (typeof RANDOM_CONTENT_ANIMATIONS)[number];

/**
 * Detail of `minnow-select` on Random Content. The event name is already declared in
 * `HTMLElementEventMap` by Tabs, so only the detail type is exported (CLAUDE.md section 5, event
 * typing).
 */
export interface MinnowRandomContentSelectEventDetail {
  /** The newly shown items, in document order. */
  items: Element[];
  /** Index of the first of them among the eligible children. */
  index: number;
  /** What made the change: the first choice, or automatic rotation. */
  cause: 'initial' | 'rotation';
}

/** Elements that take focus, for moving focus into newly shown items (decision C). */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"]), summary, iframe, audio[controls], video[controls]';

/** Whether `node` is `container` or inside it, through shadow roots. */
function composedContains(container: Node, node: Node | null): boolean {
  for (let n = node; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
    if (n === container) return true;
  }
  return false;
}

/** A CSS time (`200ms`, `0.2s`) in milliseconds; `NaN` when empty or not a time. */
function parseDuration(value: string): number {
  const match = /^(-?[\d.]+)(ms|s)$/.exec(value.trim());
  if (!match) return Number.NaN;
  return Number(match[1]) * (match[2] === 's' ? 1000 : 1);
}

/**
 * Where a directional entrance starts, as a `translate` value: up and down are physical; start
 * and end follow the item's direction. `null` for the plain fade.
 */
function entranceTranslate(
  animation: MinnowRandomContentAnimation,
  distance: string,
  rtl: boolean,
): string | null {
  const back = `calc(-1 * ${distance})`;
  switch (animation) {
    case 'fade-up':
      return `0 ${distance}`;
    case 'fade-down':
      return `0 ${back}`;
    case 'fade-start':
      return rtl ? `${distance} 0` : `${back} 0`;
    case 'fade-end':
      return rtl ? `${back} 0` : `${distance} 0`;
    default:
      return null;
  }
}

/** Element children that can be items (spec, Modes: eligible children). */
function eligibleItems(host: Element): Element[] {
  return Array.from(host.children).filter(
    (child) => !['template', 'script', 'style'].includes(child.localName),
  );
}

/** `size` items starting at `start`, wrapping; the window's start first. */
function windowAt(items: Element[], start: number, size: number): Element[] {
  return Array.from({ length: size }, (_, i) => items[(start + i) % items.length]);
}

function inDocumentOrder(items: Element[], set: Element[]): Element[] {
  return items.filter((item) => set.includes(item));
}

function sameMembers(a: Element[], b: Element[]): boolean {
  return a.length === b.length && a.every((item) => b.includes(item));
}

/** Sets or clears a custom state (`:state(x)`). */
function setState(internals: ElementInternals, name: string, on: boolean): void {
  if (on) internals.states.add(name);
  else internals.states.delete(name);
}

/** Warnings are logged once per page, not once per element. */
const warned = { index: false, count: false };

function warnIndex(index: number, length: number): void {
  if (warned.index) return;
  warned.index = true;
  console.warn(
    `<minnow-random-content>: selected-index ${index} is out of range (${length} items); ignored.`,
  );
}

function warnCount(count: unknown): void {
  if (warned.count) return;
  warned.count = true;
  console.warn(`<minnow-random-content>: count "${String(count)}" is not a number; showing 1.`);
}

/** Forgets the once-per-page warnings. Tests only. */
export function resetRandomContentWarnings(): void {
  warned.index = false;
  warned.count = false;
}

/** Dispatches `minnow-select` (a module-level helper, so the manifest names the event). */
function dispatchSelect(host: HTMLElement, detail: MinnowRandomContentSelectEventDetail): void {
  host.dispatchEvent(
    new CustomEvent<MinnowRandomContentSelectEventDetail>('minnow-select', {
      detail,
      bubbles: true,
      composed: true,
    }),
  );
}

/**
 * Shows one or more of its children, chosen at random, and optionally moves to another set on a
 * timer. Unchosen children aren't rendered, so they are out of the accessibility tree and the
 * Tab order, and nothing is written onto the author's elements. There is no WAI-ARIA APG pattern;
 * rotation follows Carousel's rules (random-content.spec.md).
 *
 * With `autoplay`, the page must provide a visible control, next to the element, that calls
 * `pause()` and `play()` (WCAG 2.2.2; decision N).
 *
 * @summary Random Content. Spec: src/components/random-content/random-content.spec.md
 *
 * @attr {number} count - How many items are shown at once, clamped to the number of items. Default `1`.
 * @attr {'unique' | 'random' | 'sequence'} mode - How the next set is chosen. Default `unique`. Reflects.
 * @attr {boolean} autoplay - Moves to the next set every `interval`. The page must provide a pause control. Reflects.
 * @attr {number} interval - Milliseconds per set while rotating; at least 2000. Default `6000`.
 * @attr {'none' | 'fade' | 'fade-up' | 'fade-down' | 'fade-start' | 'fade-end'} animation - How newly shown items enter after a change. Default `none`. Reflects.
 * @attr {number} selected-index - Index of the first shown item. Setting it shows that item instead of the mode's choice.
 *
 * @fires {CustomEvent<MinnowRandomContentSelectEventDetail>} minnow-select - The first choice is shown (`cause: 'initial'`, once), or automatic rotation shows a new set (`cause: 'rotation'`). `detail: { items, index, cause }`.
 *
 * @slot - Two or more interchangeable items. Only the chosen ones are rendered.
 *
 * @csspart base - Root, around the slot that holds the chosen items; `display: contents`.
 *
 * @cssprop --minnow-random-content-animation-duration - Entrance animation length; 0s skips it. Falls back to `--minnow-motion-duration-medium`.
 * @cssprop --minnow-random-content-animation-easing - Entrance animation easing. Falls back to `--minnow-motion-easing`.
 * @cssprop --minnow-random-content-animation-distance - How far a directional animation travels. Falls back to `--minnow-space-2`.
 */
@customElement('minnow-random-content')
export class MinnowRandomContent extends LitElement {
  static override styles = styles;

  /** Chosen items are assigned to the slot by script, so the author's elements get no attribute. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    slotAssignment: 'manual',
  };

  /** How many items are shown at once, clamped to [1, `items.length`]. */
  @property({ type: Number }) count = 1;

  /** How the next set is chosen. An unknown value reads as `unique` and warns once per page. */
  @property({
    reflect: true,
    useDefault: true,
    converter: variantConverter('minnow-random-content', RANDOM_CONTENT_MODES, 'unique', 'mode'),
  })
  mode: MinnowRandomContentMode = 'unique';

  /** Moves to the next set every `interval`. The page must provide a pause control (decision N). */
  @property({ type: Boolean, reflect: true }) autoplay = false;

  /** Milliseconds per set while rotating; at least 2000. */
  @property({ type: Number }) interval = 6000;

  /** How newly shown items enter after a change. Not on the first choice; none under reduced motion. */
  @property({
    reflect: true,
    useDefault: true,
    converter: variantConverter(
      'minnow-random-content',
      RANDOM_CONTENT_ANIMATIONS,
      'none',
      'animation',
    ),
  })
  animation: MinnowRandomContentAnimation = 'none';

  /**
   * Index of the set's first item among `items`; `-1` until chosen or with no items. Setting it
   * shows that item and, with `count` above 1, the items after it, wrapping (they still show in
   * document order). An out-of-range value is ignored with one warning per page. Not reflected.
   */
  @property({ type: Number, attribute: 'selected-index' })
  get selectedIndex(): number {
    if (this.shown.length) return eligibleItems(this).indexOf(this.shown[0]);
    return this.chosen ? -1 : (this.requestedIndex ?? -1);
  }
  set selectedIndex(value: number) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return;
    const index = Math.trunc(Number(value));
    if (!this.chosen) {
      // Checked against the items at the first choice (a selected-index attribute wins).
      this.requestedIndex = index;
      return;
    }
    const items = eligibleItems(this);
    if (index < 0 || index >= items.length) {
      warnIndex(index, items.length);
      return;
    }
    this.setShown(windowAt(items, index, this.sizeFor(items)));
  }

  /** The function used to choose, returning a number in [0, 1). For seeded tests and screenshots. */
  @property({ attribute: false }) random: () => number = Math.random;

  private readonly internals: ElementInternals = this.attachInternals();

  /** Children added or removed: re-check the shown set (manual slots get no `slotchange` for them). */
  private readonly childObserver = new MutationObserver(() => this.requestUpdate());

  /** The shown items in set order: a window's start first, a random set in document order. */
  private shown: Element[] = [];

  /** Index of the set's first item at the last change, so `sequence` can continue after a removal. */
  private lastStart = 0;

  /** Set once the first choice is made; the choice is kept on reconnection (spec, Lifecycle). */
  private chosen = false;

  /** A `selected-index` given before the first choice. */
  private requestedIndex: number | undefined;

  /** The first choice is waiting for its `minnow-select` (`cause: 'initial'`, decision J2). */
  private initialPending = false;

  /**
   * Rotation (decision M, Carousel's timing rules): focus inside and hover pause it and it resumes
   * when they end; a hidden page pauses it; it starts paused under reduced motion. The page's own
   * control calls `pause()` and `play()` (decision N).
   */
  private readonly rotation = new RotationController(this, {
    canRotate: () => {
      const items = eligibleItems(this);
      return this.chosen && items.length > this.sizeFor(items);
    },
    advance: () => this.advanceRotation(),
    focus: 'pause',
  });

  /** The item that last had focus, to move focus on if a change hides or removes it (decision C). */
  private focusedItem: Element | null = null;

  /** Set in `willUpdate` when the item holding focus is about to stop being shown. */
  private refocus = false;

  /** Set after the first choice is on screen; later changes play the entrance animation. */
  private shownOnce = false;

  /** Entrance animations still running (`:state(entering)`). */
  private readonly running = new Set<Animation>();

  /** Rotating right now (false while paused by focus, hover, `pause()`, reduced motion, or a hidden page). */
  get playing(): boolean {
    return this.rotation.playing;
  }

  /** The eligible children, in document order: element children except `<template>`, `<script>`, and `<style>`. */
  get items(): Element[] {
    return eligibleItems(this);
  }

  /** The shown items, in document order. */
  get selectedItems(): Element[] {
    return inDocumentOrder(eligibleItems(this), this.shown);
  }

  /**
   * Shows the next set by `mode` and returns the newly shown items, in document order. Does
   * nothing before the first choice. Fires nothing.
   */
  next(): Element[] {
    const items = eligibleItems(this);
    if (!this.chosen || items.length === 0) return [];
    const size = this.sizeFor(items);
    const before = new Set(this.shown);
    let set: Element[];
    if (this.mode === 'sequence') {
      // The next set starts after the shown one, which may hold a different number of items
      // than `count` now asks for.
      const start = this.shown.length ? items.indexOf(this.shown[0]) : this.lastStart;
      const step = this.shown.length || size;
      set = windowAt(items, (start + step) % items.length, size);
    } else {
      set = this.randomSet(items, size, [], this.mode === 'unique' ? this.shown : null);
    }
    this.setShown(set);
    return inDocumentOrder(
      items,
      set.filter((item) => !before.has(item)),
    );
  }

  /** Starts or resumes rotation (with `autoplay`); overrides hover and focus pausing until `pause()`. Fires nothing. */
  play(): void {
    this.rotation.play();
  }

  /** Stops rotation until `play()`. Fires nothing. */
  pause(): void {
    this.rotation.pause();
  }

  /** @internal Advances rotation as the timer would (tests). */
  [rotationTick](): void {
    this.rotation.tick();
  }

  /** One rotation step: the next set by `mode`, then `minnow-select` with `cause: 'rotation'`. */
  private advanceRotation(): void {
    const added = this.next();
    if (added.length === 0) return;
    // The set shown now, not when the event fires (two quick changes are two events).
    const index = eligibleItems(this).indexOf(added[0]);
    void this.updateComplete.then(() =>
      dispatchSelect(this, { items: added, index, cause: 'rotation' }),
    );
  }

  private readonly handleFocusin = (event: FocusEvent): void => {
    const path = event.composedPath();
    this.focusedItem = eligibleItems(this).find((item) => path.includes(item)) ?? null;
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.childObserver.observe(this, { childList: true });
    this.addEventListener('focusin', this.handleFocusin);
    // Children may have changed while it was disconnected.
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.childObserver.disconnect();
    // Finish running entrances at once; their `finish` events come later, so clear the state now.
    const running = [...this.running];
    this.running.clear();
    for (const animation of running) animation.finish();
    setState(this.internals, 'entering', false);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('count') && !Number.isFinite(this.count)) warnCount(this.count);
    const items = eligibleItems(this);
    if (!this.chosen) {
      if (items.length) this.chooseFirst(items);
    } else {
      // Shown items the author removed (or moved out) leave the set; refill it by `mode`.
      const kept = this.shown.filter((item) => items.includes(item));
      if (kept.length !== this.shown.length || (this.shown.length === 0 && items.length)) {
        this.shown = this.refill(items, kept);
      }
    }
    if (this.shown.length) this.lastStart = items.indexOf(this.shown[0]);
    // Focus rule (decision C): detected before the slot changes, applied in `updated`.
    const focused = this.focusedItem;
    if (focused) {
      const active = deepActiveElement();
      if (!items.includes(focused)) {
        // Removed with focus inside: focus has gone to the body.
        if (!active || active === document.body) this.refocus = true;
        this.focusedItem = null;
      } else if (composedContains(focused, active) && !this.shown.includes(focused)) {
        this.refocus = true;
      }
    }
  }

  protected override updated(): void {
    const slot = this.renderRoot.querySelector('slot');
    if (slot) {
      const ordered = this.selectedItems;
      const assigned = slot.assignedElements();
      if (assigned.length !== ordered.length || assigned.some((node, i) => node !== ordered[i])) {
        slot.assign(...ordered);
        // A change finishes running entrances at once (spec, Entrance animation), then the newly
        // shown items enter (not on the first choice).
        for (const animation of [...this.running]) animation.finish();
        const entering = ordered.filter((item) => !assigned.includes(item));
        if (this.shownOnce && entering.length) this.playEntrance(entering);
      }
      if (ordered.length) this.shownOnce = true;
    }
    setState(this.internals, 'empty', eligibleItems(this).length === 0);
    setState(this.internals, 'playing', this.rotation.playing);
    if (this.refocus) {
      this.refocus = false;
      this.focusedItem = null;
      this.focusIncoming();
    }
    if (this.initialPending && this.shown.length) {
      this.initialPending = false;
      dispatchSelect(this, {
        items: this.selectedItems,
        index: this.selectedIndex,
        cause: 'initial',
      });
    }
  }

  /**
   * Focus after a change hid the focused item (decision C, amended 2026-12-06): the first
   * focusable element of the shown items; if they have none, the first shown item itself, with a
   * `tabindex="-1"` that Minnow writes and removes again on `blur`. Not the host: it is
   * `display: contents`, which can't take focus in Chromium, Firefox, or WebKit (measured).
   */
  private focusIncoming(): void {
    const shown = this.selectedItems;
    for (const item of shown) {
      for (const candidate of [item, ...item.querySelectorAll('*')]) {
        if (!(candidate instanceof HTMLElement)) continue;
        if (!candidate.matches(FOCUSABLE) && !candidate.shadowRoot?.delegatesFocus) continue;
        candidate.focus();
        if (composedContains(candidate, deepActiveElement())) return;
      }
    }
    const target = shown[0];
    if (!(target instanceof HTMLElement || target instanceof SVGElement)) return;
    if (!target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
    }
    target.focus();
  }

  /**
   * The entrance animation (spec, Entrance animation): Web Animations on each newly shown item, so
   * nothing is written onto it. One keyframe at offset 0, `opacity: 0` (and a `translate` for the
   * directional values), animating to the item's own values. Skipped for `none`, under reduced
   * motion, and when the duration token computes to 0s or is missing. An inline item gets the
   * plain fade (`translate` does nothing on an inline box).
   */
  private playEntrance(items: Element[]): void {
    if (this.animation === 'none') return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const style = getComputedStyle(this);
    const duration = parseDuration(
      style.getPropertyValue('--_minnow-random-content-animation-duration'),
    );
    if (!(duration > 0)) return;
    const easing =
      style.getPropertyValue('--_minnow-random-content-animation-easing').trim() || 'ease';
    const distance =
      style.getPropertyValue('--_minnow-random-content-animation-distance').trim() || '0px';
    for (const item of items) {
      const itemStyle = getComputedStyle(item);
      // `offset: 0`: a lone keyframe without one is the end keyframe, which would fade the item out.
      const from: Keyframe = { offset: 0, opacity: 0 };
      if (itemStyle.display !== 'inline') {
        const translate = entranceTranslate(
          this.animation,
          distance,
          itemStyle.direction === 'rtl',
        );
        if (translate) from['translate'] = translate;
      }
      let animation: Animation;
      try {
        animation = item.animate([from], { duration, easing });
      } catch {
        // An easing the engine can't parse (a mistyped token) falls back to the default.
        animation = item.animate([from], { duration });
      }
      this.running.add(animation);
      const done = () => {
        this.running.delete(animation);
        setState(this.internals, 'entering', this.running.size > 0);
      };
      // Settles when the animation finishes; rejects (AbortError) when it is cancelled.
      animation.finished.then(done, done);
    }
    setState(this.internals, 'entering', this.running.size > 0);
  }

  /** `count` as a whole number in [1, items.length]; anything that isn't a number reads as 1. */
  private sizeFor(items: Element[]): number {
    const count = Number.isFinite(this.count) ? Math.trunc(this.count) : 1;
    return Math.max(1, Math.min(count, items.length));
  }

  private setShown(set: Element[]): void {
    this.shown = set;
    this.requestUpdate();
  }

  /** The first choice: a `selected-index` wins, then `mode` (spec, Lifecycle). */
  private chooseFirst(items: Element[]): void {
    this.chosen = true;
    this.initialPending = true;
    const size = this.sizeFor(items);
    const requested = this.requestedIndex;
    this.requestedIndex = undefined;
    if (requested !== undefined) {
      if (requested >= 0 && requested < items.length) {
        this.shown = windowAt(items, requested, size);
        return;
      }
      warnIndex(requested, items.length);
    }
    this.shown =
      this.mode === 'sequence' ? windowAt(items, 0, size) : this.randomSet(items, size, [], null);
  }

  /** A new set after shown items were removed: keep the rest, and fill up to `count` by `mode`. */
  private refill(items: Element[], kept: Element[]): Element[] {
    if (items.length === 0) return [];
    const size = this.sizeFor(items);
    if (this.mode === 'sequence') {
      const start = kept.length ? items.indexOf(kept[0]) : this.lastStart % items.length;
      return windowAt(items, start, size);
    }
    return this.randomSet(items, size, kept, null);
  }

  /**
   * `size` distinct items at random, in document order, always including `keep`. With `avoid`
   * (`unique` mode), never exactly that set when another one exists: one item is swapped out.
   */
  private randomSet(
    items: Element[],
    size: number,
    keep: Element[],
    avoid: Element[] | null,
  ): Element[] {
    const pool = items.filter((item) => !keep.includes(item));
    const picked = [...keep];
    while (picked.length < size && pool.length) {
      picked.push(pool.splice(this.pick(pool.length), 1)[0]);
    }
    if (avoid && sameMembers(picked, avoid) && items.length > size) {
      const outside = items.filter((item) => !picked.includes(item));
      picked.splice(this.pick(picked.length), 1, outside[this.pick(outside.length)]);
    }
    return inDocumentOrder(items, picked);
  }

  /** A whole number in [0, n) from `random`, clamped in case it returns 1 or out of range. */
  private pick(n: number): number {
    const r = Number(this.random());
    const i = Math.floor((Number.isFinite(r) ? r : 0) * n);
    return Math.max(0, Math.min(n - 1, i));
  }

  override render() {
    return html`<div part="base"><slot></slot></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-random-content': MinnowRandomContent;
  }
}
