import { LitElement, html, nothing, svg } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import { MinnowCarouselSlide, SLIDE_CHANGE_EVENT, slideState } from './carousel-slide.js';
import { styles } from './carousel.styles.js';

export { MinnowCarouselSlide };

/** The slide picker: none (previous and next only) or tabs. */
export type MinnowCarouselPicker = 'none' | 'tabs';

/** Detail of the carousel's `minnow-select`: the slide shown, its index, and what showed it. */
export interface MinnowCarouselSelectEventDetail {
  slide: MinnowCarouselSlide;
  index: number;
  cause: 'user' | 'rotation';
}

/** Decorative icons (the buttons are named by their labels). */
const icons = {
  previous: svg`<path d="M10 3.5L5.5 8l4.5 4.5" />`,
  next: svg`<path d="M6 3.5L10.5 8 6 12.5" />`,
  play: svg`<path d="M5 3.5v9l7-4.5z" fill="currentColor" stroke="none" />`,
  pause: svg`<path d="M5.5 3.5v9M10.5 3.5v9" />`,
};

const icon = (path: unknown) =>
  html`<svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    ${path}
  </svg>`;

/**
 * Dispatches `minnow-select`. A module function, so the manifest analyzer records no unnamed event
 * (CLAUDE.md section 5); the event is documented with `@fires`.
 */
function dispatchSelect(host: HTMLElement, detail: MinnowCarouselSelectEventDetail): void {
  host.dispatchEvent(
    new CustomEvent<MinnowCarouselSelectEventDetail>('minnow-select', {
      detail,
      bubbles: true,
      composed: true,
    }),
  );
}

/**
 * @internal
 * Package-internal hook (not public API) for tests: advances rotation as the timer would, so tests
 * needn't wait for `interval`.
 */
export const rotationTick = Symbol('minnow.rotationTick');

/** The shortest interval allowed between automatic slide changes (decision D). */
const MIN_INTERVAL = 2000;

/** Dispatches `minnow-toggle` (the user started or stopped rotation). A module function, as above. */
function dispatchToggle(host: HTMLElement, pressed: boolean): void {
  host.dispatchEvent(
    new CustomEvent<{ pressed: boolean }>('minnow-toggle', {
      detail: { pressed },
      bubbles: true,
      composed: true,
    }),
  );
}

/** Whether `node` is `container` or inside it, through shadow roots. */
function composedContains(container: Node, node: Node | null): boolean {
  for (let n = node; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
    if (n === container) return true;
  }
  return false;
}

/**
 * Sets the host's role. A module function rather than an assignment in the class, which the
 * manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setCarouselRole(internals: ElementInternals, group: boolean): void {
  internals.role = group ? 'group' : 'region';
}

/**
 * A set of slides shown one at a time, with previous and next buttons, an optional tab picker, and
 * optional automatic rotation with a button to stop and start it. Implements the WAI-ARIA APG
 * Carousel pattern: a `region` (or `group`) described as "carousel", slides described as "slide"
 * (or tab panels), and a live region announcing a new slide while it isn't rotating
 * (carousel.spec.md).
 *
 * @summary Carousel. Spec: src/components/carousel/carousel.spec.md
 *
 * @slot - The `minnow-carousel-slide` elements.
 *
 * @attr {string} label - The carousel's name, without the word "carousel".
 * @attr {string} labelledby - ID of a visible label in the carousel's tree; wins over `label`.
 * @attr {number} index - The shown slide (0-based). Setting it shows that slide, without events.
 * @attr {boolean} autoplay - Rotates automatically, with a button to stop and start it. Starts paused when the user prefers reduced motion.
 * @attr {number} interval - Milliseconds per slide while rotating. Default 6000; at least 2000.
 * @attr {'none' | 'tabs'} picker - A tab picker for choosing a slide. Default `none`.
 * @attr {boolean} group - Uses the `group` role instead of a `region` landmark.
 * @attr {string} role-description - The word for "carousel" in the page's language. Default: the locale's `carousel` term ("carousel" in English).
 * @attr {string} slide-role-description - The word for "slide" in the page's language. Default: the locale's `slide` term ("slide" in English).
 * @attr {string} previous-label - The previous button's name. Default: the locale's `previousSlide` term ("Previous slide" in English).
 * @attr {string} next-label - The next button's name. Default: the locale's `nextSlide` term ("Next slide" in English).
 * @attr {string} start-label - The rotation button's name while stopped. Default: the locale's `startSlideShow` term ("Start automatic slide show" in English).
 * @attr {string} stop-label - The rotation button's name while rotating. Default: the locale's `stopSlideShow` term ("Stop automatic slide show" in English).
 * @attr {string} picker-label - The tab picker's name. Default: the locale's `chooseSlide` term ("Choose slide to display" in English).
 *
 * @fires {CustomEvent<MinnowCarouselSelectEventDetail>} minnow-select - A different slide is shown by the user or by automatic rotation. `detail: { slide, index, cause }`.
 * @fires {CustomEvent<MinnowToggleEventDetail>} minnow-toggle - The user started or stopped rotation with the rotation button. `detail: { pressed }`.
 *
 * @csspart base - The carousel.
 * @csspart controls - The row of buttons (and the picker).
 * @csspart rotation - The button that stops and starts rotation (with `autoplay`).
 * @csspart previous - The previous button.
 * @csspart next - The next button.
 * @csspart picker - The tab picker (`picker="tabs"`).
 * @csspart tab - Each tab in the picker.
 * @csspart slides - The slides' container (a live region while not rotating).
 *
 * The buttons read Button's `--minnow-button-*` tokens (background, text, border, radius, hover, active, focus ring, minimum size).
 *
 * @cssprop --minnow-carousel-gap - Space between the controls, and between the controls and the slide. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-carousel-tab-size - A picker dot's size (its target stays at least 24px; the selected dot is half again as large). Falls back to `--minnow-space-3`.
 * @cssprop --minnow-carousel-tab-color - A picker dot's edge. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-carousel-tab-color-selected - The selected picker dot. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-carousel-transition - How long a newly shown slide takes to fade in. Falls back to `--minnow-motion-duration-medium` (0s under reduced motion).
 */
@customElement('minnow-carousel')
export class MinnowCarousel extends LitElement {
  static override styles = styles;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The carousel's name, without the word "carousel" (decision I). */
  @property() label?: string;

  /** ID of a visible label in the carousel's tree; wins over `label`. */
  @property() labelledby?: string;

  /** The shown slide (0-based). */
  @property({ type: Number }) index = 0;

  /** Rotates automatically, with a rotation button (decision D). */
  @property({ type: Boolean, reflect: true }) autoplay = false;

  /** Milliseconds per slide while rotating (at least 2000). */
  @property({ type: Number }) interval = 6000;

  /** A tab picker for choosing a slide (decision C). */
  @property({ reflect: true }) picker: MinnowCarouselPicker = 'none';

  /** Uses the `group` role instead of a `region` landmark (decision K). */
  @property({ type: Boolean, reflect: true }) group = false;

  /** The word for "carousel" in the page's language (decision J). */
  @property({ attribute: 'role-description' }) roleDescription?: string;

  /** The word for "slide" in the page's language. */
  @property({ attribute: 'slide-role-description' }) slideRoleDescription?: string;

  /** The previous button's name. */
  @property({ attribute: 'previous-label' }) previousLabel?: string;

  /** The next button's name. */
  @property({ attribute: 'next-label' }) nextLabel?: string;

  /** The rotation button's name while stopped (APG: named by what it will do). */
  @property({ attribute: 'start-label' }) startLabel?: string;

  /** The rotation button's name while rotating. */
  @property({ attribute: 'stop-label' }) stopLabel?: string;

  /** The tab picker's name. */
  @property({ attribute: 'picker-label' }) pickerLabel?: string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** Names a slide that has no `label` (and its tab): "3 of 5" by default. */
  @property({ attribute: false }) slideLabelFormatter?: (n: number, total: number) => string;

  constructor() {
    super();
    setCarouselRole(this.internals, false);
  }

  /** Slides come and go: show and name them again. */
  private readonly observer = new MutationObserver(() => this.requestUpdate());

  /** Slides that took the carousel's state, so ones that leave get their own back. */
  private managed = new Set<MinnowCarouselSlide>();

  // ---- Rotation state (decision D) ----

  /** The user (or `pause()`) stopped rotation; starts true under reduced motion. */
  @state() private stopped = false;

  /** The user (or `play()`) started rotation: focus and hover no longer pause it (APG). */
  @state() private forced = false;

  /** Keyboard focus entered the carousel: stopped until the rotation button starts it again. */
  @state() private focusStopped = false;

  /** The mouse is over the carousel. */
  @state() private hovered = false;

  /** The page is hidden. */
  @state() private pageHidden = false;

  /** Set once rotation has been decided at the first connection (reduced motion). */
  private rotationStarted = false;

  private timer: ReturnType<typeof setTimeout> | undefined = undefined;

  /** The slide that last had focus, to move focus on if it's hidden or removed (decision M). */
  private focusedSlide: MinnowCarouselSlide | null = null;

  override connectedCallback(): void {
    // Slides inserted with the carousel upgrade after it connects (CLAUDE.md 5).
    customElements.upgrade(this);
    super.connectedCallback();
    this.observer.observe(this, { childList: true });
    this.addEventListener(SLIDE_CHANGE_EVENT, this.handleSlideChange);
    this.addEventListener('focusin', this.handleFocusin);
    this.addEventListener('pointerenter', this.handlePointerenter);
    this.addEventListener('pointerleave', this.handlePointerleave);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.pageHidden = document.hidden;
    if (!this.rotationStarted) {
      this.rotationStarted = true;
      // Starts paused when the user prefers reduced motion (APG examples).
      this.stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.clearTimer();
  }

  /** Whether rotation is on: `autoplay`, not stopped by the user or focus (hover pauses only). */
  private get rotationOn(): boolean {
    return this.autoplay && !this.stopped && (this.forced || !this.focusStopped);
  }

  /** Rotating right now: on, and not paused by hover or a hidden page; more than one slide. */
  get playing(): boolean {
    return (
      this.rotationOn &&
      (this.forced || !this.hovered) &&
      !this.pageHidden &&
      this.isConnected &&
      this.slides.length > 1
    );
  }

  /** Restarts the timer for the shown slide while playing; stops it otherwise. */
  private syncTimer(): void {
    this.clearTimer();
    if (!this.playing) return;
    const interval = Math.max(MIN_INTERVAL, Number.isFinite(this.interval) ? this.interval : 0);
    this.timer = setTimeout(() => this[rotationTick](), interval);
  }

  private clearTimer(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** @internal The timer's tick: the next slide, `minnow-select` with `cause: 'rotation'`. */
  [rotationTick](): void {
    if (!this.playing) return;
    this.goTo(this.index + 1);
    const index = this.index;
    const slide = this.slides[index];
    void this.updateComplete.then(() => {
      if (slide) dispatchSelect(this, { slide, index, cause: 'rotation' });
    });
  }

  /** The rotation button: stop, or start (overriding focus and hover); `minnow-toggle`. */
  private readonly handleRotationClick = (): void => {
    if (this.rotationOn) this.pause();
    else this.play();
    void this.updateComplete.then(() => dispatchToggle(this, this.rotationOn));
  };

  private readonly handleFocusin = (event: FocusEvent): void => {
    // Keyboard (or any) focus entering stops rotation until the button starts it (decision D).
    if (!this.forced) this.focusStopped = true;
    const slide = this.slides.find((s) => event.composedPath().includes(s));
    this.focusedSlide = slide ?? null;
  };

  private readonly handlePointerenter = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') this.hovered = true;
  };

  private readonly handlePointerleave = (): void => {
    this.hovered = false;
  };

  private readonly handleVisibility = (): void => {
    this.pageHidden = document.hidden;
  };

  private readonly handleSlideChange = (): void => {
    this.requestUpdate();
  };

  /** A slide's name: its `label`, else "3 of 5" (decision J). */
  private slideName(slide: MinnowCarouselSlide, i: number, total: number): string {
    return (
      slide.label ||
      (this.slideLabelFormatter
        ? this.slideLabelFormatter(i + 1, total)
        : this.localize.term('slideOf', i + 1, total))
    );
  }

  /** Set in `willUpdate` when the slide holding focus is about to be hidden. */
  private refocus = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Focus rule (decision M): the shown slide changing, or leaving, with focus inside it moves
    // focus to the next button. Detected before the slide hides.
    const active = deepActiveElement();
    const focused = this.focusedSlide;
    if (focused && composedContains(focused, active)) {
      const shown = this.slides[this.index];
      if (shown !== focused) this.refocus = true;
    } else if (focused && !this.contains(focused)) {
      // Removed with focus inside (focus has gone to the body).
      if (!active || active === document.body) this.refocus = true;
      this.focusedSlide = null;
    }
    // Keep the index on a slide (wrapping, as goTo()).
    const count = this.slides.length;
    if (count > 0 && (this.index < 0 || this.index >= count || !Number.isInteger(this.index))) {
      this.index = ((Math.trunc(this.index) % count) + count) % count;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    setCarouselRole(this.internals, this.group);
    this.internals.ariaRoleDescription =
      (this.roleDescription ?? this.localize.term('carousel')) || null;
    this.syncName();
    this.syncSlides();
    this.syncTimer();
    if (this.refocus) {
      this.refocus = false;
      this.focusedSlide = null;
      this.renderRoot.querySelector<HTMLElement>('[part~="next"]')?.focus();
    }
  }

  /** The carousel's name: the `labelledby` element, else `label` (decision I), as Toolbar. */
  private syncName(): void {
    const root = this.getRootNode() as Document | ShadowRoot;
    const title = this.labelledby ? root.getElementById?.(this.labelledby) : null;
    this.internals.ariaLabelledByElements = title ? [title] : null;
    this.internals.ariaLabel = title ? null : (this.label ?? null);
  }

  /** Each slide's role, name, and whether it shows; tabs control their slides. */
  private syncSlides(): void {
    const slides = this.slides;
    const tabbed = this.picker === 'tabs';
    slides.forEach((slide, i) =>
      slide[slideState]({
        role: tabbed ? 'tabpanel' : 'group',
        roleDescription: tabbed
          ? null
          : (this.slideRoleDescription ?? this.localize.term('slide')) || null,
        name: this.slideName(slide, i, slides.length),
        shown: i === this.index,
      }),
    );
    for (const slide of this.managed) if (!slides.includes(slide)) slide[slideState](null);
    this.managed = new Set(slides);
    const tabs = [...(this.renderRoot?.querySelectorAll<HTMLElement>('[part~="tab"]') ?? [])];
    tabs.forEach((tab, i) => {
      tab.ariaControlsElements = slides[i] ? [slides[i]] : null;
    });
  }

  /** The user showed another slide: show it and fire `minnow-select` (decision G). */
  private userShow(target: number): void {
    const before = this.index;
    this.goTo(target);
    if (this.index === before) return;
    // The slide shown now, not when the event fires (two quick clicks are two changes).
    const index = this.index;
    const slide = this.slides[index];
    void this.updateComplete.then(() => {
      if (slide) dispatchSelect(this, { slide, index, cause: 'user' });
    });
  }

  /** The slides, in order. */
  get slides(): MinnowCarouselSlide[] {
    return [...this.children].filter(
      (c): c is MinnowCarouselSlide => c instanceof MinnowCarouselSlide,
    );
  }

  /** Shows the next slide (wrapping), without events. */
  next(): void {
    this.goTo(this.index + 1);
  }

  /** Shows the previous slide (wrapping), without events. */
  previous(): void {
    this.goTo(this.index - 1);
  }

  /** Shows slide `index` (wrapping), without events. */
  goTo(index: number): void {
    const count = this.slides.length;
    if (count === 0) return;
    this.index = ((Math.trunc(index) % count) + count) % count;
  }

  /** Starts rotation as the rotation button does (focus and hover no longer pause it), without events. */
  play(): void {
    this.stopped = false;
    this.forced = true;
    this.focusStopped = false;
  }

  /** Stops rotation as the rotation button does, without events. */
  pause(): void {
    this.stopped = true;
    this.forced = false;
  }

  /** The picker's keys (Tabs): Left / Right (wrapping, swapped in right-to-left), Home / End. */
  private readonly handlePickerKeydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const count = this.slides.length;
    const rtl = getComputedStyle(this).direction === 'rtl';
    let target = -1;
    if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = count - 1;
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) target = this.index + 1;
    else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) target = this.index - 1;
    if (target < 0 && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (count === 0) return;
    event.preventDefault();
    this.userShow(target);
    void this.updateComplete.then(() => {
      this.renderRoot.querySelectorAll<HTMLElement>('[part~="tab"]')[this.index]?.focus();
    });
  };

  override render() {
    const slides = this.slides;
    const on = this.rotationOn;
    // Semantics placement (spec): the controls are native buttons, before the slides; the picker
    // is a tablist of shadow tabs (the composite branch); the slides' container is the live
    // region, off while rotating (APG).
    return html`<div part="base">
      <div part="controls">
        ${
          this.autoplay
            ? html`<button
                part="rotation"
                type="button"
                aria-label=${
                  on
                    ? (this.stopLabel ?? this.localize.term('stopSlideShow'))
                    : (this.startLabel ?? this.localize.term('startSlideShow'))
                }
                @click=${this.handleRotationClick}
              >
                ${icon(on ? icons.pause : icons.play)}
              </button>`
            : nothing
        }
        <button
          part="previous"
          type="button"
          aria-label=${this.previousLabel ?? this.localize.term('previousSlide')}
          @click=${() => this.userShow(this.index - 1)}
        >
          ${icon(icons.previous)}
        </button>
        <button
          part="next"
          type="button"
          aria-label=${this.nextLabel ?? this.localize.term('nextSlide')}
          @click=${() => this.userShow(this.index + 1)}
        >
          ${icon(icons.next)}
        </button>
        ${
          this.picker === 'tabs'
            ? html`<div
                part="picker"
                role="tablist"
                aria-label=${this.pickerLabel ?? this.localize.term('chooseSlide')}
                @keydown=${this.handlePickerKeydown}
              >
                ${slides.map(
                  (slide, i) =>
                    html`<button
                      part="tab"
                      type="button"
                      role="tab"
                      aria-selected=${i === this.index ? 'true' : 'false'}
                      tabindex=${i === this.index ? '0' : '-1'}
                      aria-label=${this.slideName(slide, i, slides.length)}
                      @click=${() => this.userShow(i)}
                    ></button>`,
                )}
              </div>`
            : nothing
        }
      </div>
      <div part="slides" aria-live=${on ? 'off' : 'polite'} aria-atomic="false">
        <slot></slot>
      </div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-carousel': MinnowCarousel;
  }
}
