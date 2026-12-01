import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { slideStyles } from './carousel.styles.js';

/**
 * Sets the host's role (`group` until the carousel says otherwise). A module function rather than
 * an assignment in the class, which the manifest analyzer would list as a public `role` field
 * (CLAUDE.md section 5).
 */
function setSlideRole(internals: ElementInternals): void {
  internals.role = 'group';
}

/** What a carousel tells its slide (see `slideState`). */
export interface SlideState {
  /** `group` (with the role description) or `tabpanel` (with the tab picker). */
  role: 'group' | 'tabpanel';
  /** The localized word for "slide" (none for a tabpanel). */
  roleDescription: string | null;
  /** The name to use when the slide has no `labelledby` element: its `label`, or "3 of 5". */
  name: string;
  /** Whether it is the shown slide. */
  shown: boolean;
}

/**
 * @internal
 * Package-internal hook (not public API) for `<minnow-carousel>`: sets the slide's role, role
 * description, name, and whether it shows (`:state(shown)`; the others are `display: none`, out of
 * the accessibility tree and the Tab order, decision E), or gives it back its own state (`null`)
 * when it leaves the carousel. As Card's `feedArticle`.
 */
export const slideState = Symbol('minnow.slideState');

/** @internal The event a slide dispatches on its parent when its `label` or `labelledby` changes. */
export const SLIDE_CHANGE_EVENT = 'minnow-internal-slide-change';

/** Tells the carousel a slide changed. A module function, so the manifest records no event. */
function notifyParent(slide: HTMLElement): void {
  slide.parentElement?.dispatchEvent(new Event(SLIDE_CHANGE_EVENT));
}

/**
 * One slide of a `<minnow-carousel>`. Its role (`group` with the role description "slide", or
 * `tabpanel` with the tab picker), its name, and whether it shows are set by the carousel through
 * its own `ElementInternals` (carousel.spec.md, decisions A and E).
 *
 * @summary Carousel slide. Spec: src/components/carousel/carousel.spec.md
 *
 * @slot - The slide's content.
 *
 * @attr {string} label - The slide's name (and its tab's), without the word "slide". Without it, the slide is named "3 of 5".
 * @attr {string} labelledby - ID of a visible label inside the slide (a heading); wins over `label`.
 *
 * @csspart base - The slide's content.
 */
@customElement('minnow-carousel-slide')
export class MinnowCarouselSlide extends LitElement {
  static override styles = slideStyles;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The slide's name (and its tab's), without the word "slide" (decision J). */
  @property() label?: string;

  /** ID of a visible label inside the slide; wins over `label`. */
  @property() labelledby?: string;

  constructor() {
    super();
    setSlideRole(this.internals);
  }

  private state: SlideState | null = null;

  /** @internal Carousel hook (see `slideState`). */
  [slideState](state: SlideState | null): void {
    this.state = state;
    const internals = this.internals;
    internals.role = state?.role ?? 'group';
    internals.ariaRoleDescription = state?.roleDescription ?? null;
    const labelElement = this.labelElement();
    internals.ariaLabelledByElements = labelElement ? [labelElement] : null;
    internals.ariaLabel = labelElement ? null : (state?.name ?? this.label ?? null);
    if (!state || state.shown) internals.states.add('shown');
    else internals.states.delete('shown');
  }

  /** The `labelledby` element inside the slide, if there is one. */
  private labelElement(): HTMLElement | null {
    if (!this.labelledby) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    const element = root.getElementById?.(this.labelledby) ?? null;
    return element && this.contains(element) ? element : null;
  }

  protected override updated(): void {
    // A new label or labelledby: names again with the carousel's last state.
    notifyParent(this);
    if (!this.state) this[slideState](null);
  }

  override render() {
    return html`<div part="base"><slot></slot></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-carousel-slide': MinnowCarouselSlide;
  }
}
