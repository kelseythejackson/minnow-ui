import { LitElement, html, nothing, svg } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { keyed } from 'lit/directives/keyed.js';
import { LocalizeController } from '../../internal/localize.js';
import { variantConverter } from '../../internal/variant.js';
import { styles } from './avatar.styles.js';

/** An avatar's shape (avatar.spec.md, decision G). Not a variant: its own axis. */
export const AVATAR_SHAPES = ['circle', 'square'] as const;

/** `circle` (default) or `square`. */
export type MinnowAvatarShape = (typeof AVATAR_SHAPES)[number];

/** The image's loading values, as native `img.loading` (avatar.spec.md, decision D). */
export const AVATAR_LOADINGS = ['eager', 'lazy'] as const;

/** `eager` (default, as native) or `lazy`. */
export type MinnowAvatarLoading = (typeof AVATAR_LOADINGS)[number];

/**
 * What the avatar shows (avatar.spec.md, Custom states): no `src`, waiting for the image, the
 * image shown, or the image failed (the fallback stays).
 */
export type MinnowAvatarStatus = 'empty' | 'loading' | 'loaded' | 'error';

/**
 * Initials from a name (avatar.spec.md, decision C): the first grapheme of the first word and of
 * the last word, or of the only word, upper-cased for the language. Graphemes, so a combining
 * mark or an emoji sequence stays whole; the language, so Turkish "i" becomes "İ". Exported for
 * tests.
 */
export function deriveInitials(name: string, lang: string): string {
  const words = name.trim().split(/\s+/u).filter(Boolean);
  if (words.length === 0) return '';
  const segmenter = new Intl.Segmenter(lang, { granularity: 'grapheme' });
  const first = (word: string): string =>
    segmenter.segment(word)[Symbol.iterator]().next().value?.segment ?? '';
  const picked =
    words.length > 1 ? first(words[0]) + first(words[words.length - 1]) : first(words[0]);
  try {
    return picked.toLocaleUpperCase(lang);
  } catch {
    return picked.toUpperCase();
  }
}

/** The built-in person icon: outline, 16×16 viewBox, 1.5 stroke, `currentColor` (house style). */
const personIcon = svg`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="5.5" r="2.5"></circle><path d="M3 13.5c0-2.6 2.2-4.25 5-4.25s5 1.65 5 4.25"></path></svg>`;

/** Native-shaped, non-bubbling `load` and `error`, as a native `<img>` fires (decision F). */
function fireLoad(host: HTMLElement): void {
  host.dispatchEvent(new Event('load'));
}
function fireError(host: HTMLElement): void {
  host.dispatchEvent(new Event('error'));
}

const STATUSES: readonly MinnowAvatarStatus[] = ['empty', 'loading', 'loaded', 'error'];

/**
 * A small round or rounded-square picture of a person, team, or account. It shows the image from
 * `src` once it loads, else `initials`, else a slotted icon, else initials derived from `label`,
 * else a person icon, and is named once by `label` in every state. Without `label` it is
 * decorative. It takes no focus and does nothing when pressed: wrap it in a link or button, which
 * it then names. There is no WAI-ARIA APG pattern for avatars (avatar.spec.md, APG pattern link).
 *
 * @summary Avatar. Spec: src/components/avatar/avatar.spec.md
 *
 * @attr {string} label - The avatar's name ("Kelsey Jackson"), read once in every state. Unset or empty: decorative, hidden from assistive technology.
 * @attr {string} src - Image URL. Reflects.
 * @attr {string} srcset - Density candidates (`1x`, `2x`) for a sharp image. Reflects.
 * @attr {'eager' | 'lazy'} loading - As native `img.loading`. Default `eager`; an unknown value reads as `eager` and logs one warning per page. Reflects.
 * @attr {string} referrerpolicy - As native `img.referrerPolicy`. Reflects.
 * @attr {string} initials - Fallback text, shown as given; one or two characters. Unset: derived from `label`.
 * @attr {'circle' | 'square'} shape - Circle (default) or rounded square. An unknown value reads as `circle` and logs one warning per page. Reflects.
 *
 * @fires {Event} load - The image for the current `src` loaded. Doesn't bubble, as native.
 * @fires {Event} error - The image for the current `src` failed; the fallback stays. Doesn't bubble, as native.
 *
 * @slot icon - An icon shown in place of initials taken from `label`, or of the built-in person icon (`initials`, when set, still wins); give it `aria-hidden="true"`.
 * @slot badge - One `minnow-badge` (a dot or a count), without `corner`. The avatar places it on the shape's edge.
 *
 * @csspart base - The shape: size, fill, radius, and clipping. Has `role="img"` when named.
 * @csspart image - The photo.
 * @csspart initials - The initials.
 * @csspart icon - Wraps the `icon` slot and the built-in icon.
 * @csspart badge - Wraps the `badge` slot, placed on the shape's edge, with an outline in the page colour.
 *
 * @cssprop --minnow-avatar-size - Inline and block size. Falls back to `--minnow-size-avatar` (2.5rem).
 * @cssprop --minnow-avatar-bg - Fill behind the initials and icon. Falls back to `--minnow-color-surface-hover`; `Canvas` in forced colors.
 * @cssprop --minnow-avatar-fg - Initials and icon. Falls back to `--minnow-color-text`; `CanvasText` in forced colors.
 * @cssprop --minnow-avatar-border-color - Edge. Falls back to `transparent`; `CanvasText` in forced colors.
 * @cssprop --minnow-avatar-border-width - Edge width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-avatar-radius - Corners. Falls back to `--minnow-radius-full`, or `--minnow-radius-box` with `shape="square"`.
 * @cssprop --minnow-avatar-font-size - Initials. Falls back to 0.4 × the size, never below `--minnow-type-caption-font-size`.
 * @cssprop --minnow-avatar-font-weight - Initials. Falls back to `--minnow-type-label-md-font-weight`.
 * @cssprop --minnow-avatar-icon-size - Icon. Falls back to 0.6 × the size.
 * @cssprop --minnow-avatar-motion-duration - The image's fade-in. Falls back to `--minnow-motion-duration-short` (zero under reduced motion).
 * @cssprop --minnow-avatar-badge-outline-color - Outline around the slotted badge. Falls back to `--minnow-color-surface`; `Canvas` in forced colors.
 * @cssprop --minnow-avatar-badge-outline-width - Its width. Falls back to twice `--minnow-border-width`.
 */
@customElement('minnow-avatar')
export class MinnowAvatar extends LitElement {
  static override styles = styles;

  /** Custom states: `:state(empty | loading | loaded | error)`. */
  protected readonly internals: ElementInternals = this.attachInternals();

  /** The element's language, for initials; re-renders when `<html lang>` changes. */
  private readonly localize = new LocalizeController(this);

  /** The load state of the image for `imageKey`. */
  @state() private loadState: 'loading' | 'loaded' | 'error' = 'loading';

  /** Identifies the image being loaded (`src` and `srcset`); events for an older one are ignored. */
  private imageKey = '';

  /** Whether a child is assigned to the `badge` slot; read from the light DOM in `willUpdate`. */
  @state() private hasBadge = false;

  /** Whether a child is assigned to the `icon` slot; read from the light DOM in `willUpdate`. */
  @state() private hasIcon = false;

  /** Re-renders when children or their `slot` attributes change (an icon added or removed). */
  private readonly childObserver = new MutationObserver(() => this.requestUpdate());

  // Properties without a default start `undefined`, so nothing is reflected onto the host before
  // an author sets it; `loading` and `shape` use `useDefault`, so their defaults aren't written
  // either (CLAUDE.md section 5, reflected properties).

  /** The avatar's name, read once in every state. Unset or empty: decorative. */
  @property() label: string | undefined;

  /** Image URL. */
  @property({ reflect: true }) src: string | undefined;

  /** Density candidates (`1x`, `2x`). */
  @property({ reflect: true }) srcset: string | undefined;

  /** As native `img.loading`: `eager` (default) or `lazy`. */
  @property({
    reflect: true,
    useDefault: true,
    converter: variantConverter('minnow-avatar', AVATAR_LOADINGS, 'eager', 'loading'),
  })
  loading: MinnowAvatarLoading = 'eager';

  /** As native `img.referrerPolicy`. */
  @property({ attribute: 'referrerpolicy', reflect: true }) referrerPolicy:
    ReferrerPolicy | undefined;

  /** Fallback text, shown as given. Unset: derived from `label`. */
  @property() initials: string | undefined;

  /** `circle` (default) or `square`. */
  @property({
    reflect: true,
    useDefault: true,
    converter: variantConverter('minnow-avatar', AVATAR_SHAPES, 'circle', 'shape'),
  })
  shape: MinnowAvatarShape = 'circle';

  /**
   * What the avatar shows now: `empty` (no `src`), `loading`, `loaded`, or `error`, the same as
   * its custom states (`:state(loaded)`). Read it after `updateComplete`.
   */
  get status(): MinnowAvatarStatus {
    return this.hasImage ? this.loadState : 'empty';
  }

  private get hasImage(): boolean {
    return Boolean(this.src || this.srcset);
  }

  /** The name, trimmed; empty means decorative. */
  private get name(): string {
    return this.label?.trim() ?? '';
  }

  /**
   * The initials shown: `initials` as given; else none when an icon is slotted, so the author's
   * icon replaces initials taken from the label (amendment J1); else derived from `label`.
   */
  private get shownInitials(): string {
    const given = this.initials?.trim();
    if (given) return given;
    if (this.hasIcon) return '';
    return this.name ? deriveInitials(this.name, this.localize.lang) : '';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // The icon slot isn't rendered while initials are shown, so its `slotchange` can't report an
    // icon added later: watch the light DOM instead (amendment J1).
    this.childObserver.observe(this, {
      childList: true,
      attributes: true,
      attributeFilter: ['slot'],
      subtree: true,
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.childObserver.disconnect();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('src') || changed.has('srcset')) {
      const key = `${this.src ?? ''}\n${this.srcset ?? ''}`;
      if (key !== this.imageKey) {
        this.imageKey = key;
        this.loadState = 'loading';
      }
    }
    this.hasBadge = [...this.children].some((child) => child.slot === 'badge');
    this.hasIcon = [...this.children].some((child) => child.slot === 'icon');
  }

  protected override updated(): void {
    for (const s of STATUSES) {
      if (s === this.status) this.internals.states.add(s);
      else this.internals.states.delete(s);
    }
  }

  private readonly onImageLoad = (event: Event): void => {
    if ((event.target as HTMLImageElement).dataset.key !== this.imageKey) return;
    this.loadState = 'loaded';
    fireLoad(this);
  };

  private readonly onImageError = (event: Event): void => {
    if ((event.target as HTMLImageElement).dataset.key !== this.imageKey) return;
    this.loadState = 'error';
    fireError(this);
  };

  protected override render() {
    const name = this.name;
    const initials = this.shownInitials;
    // One named element, its children presentational (decision B). Decorative: no role, and every
    // child hidden, so nothing is read.
    const fallback = initials
      ? html`<span part="initials" aria-hidden="true">${initials}</span>`
      : html`<span part="icon" aria-hidden="true"><slot name="icon">${personIcon}</slot></span>`;
    // A fresh <img> per image (keyed), stacked above the fallback at opacity 0 until it loads: a
    // lazy image with display: none never loads (measured in all three engines). Removed on error.
    const image =
      this.hasImage && this.loadState !== 'error'
        ? keyed(
            this.imageKey,
            html`<img
              part="image"
              alt=""
              data-key=${this.imageKey}
              src=${ifDefined(this.src || undefined)}
              srcset=${ifDefined(this.srcset || undefined)}
              loading=${this.loading}
              referrerpolicy=${ifDefined(this.referrerPolicy || undefined)}
              @load=${this.onImageLoad}
              @error=${this.onImageError}
            />`,
          )
        : nothing;
    return html`<span
        part="base"
        role=${ifDefined(name ? 'img' : undefined)}
        aria-label=${ifDefined(name || undefined)}
        >${fallback}${image}</span
      ><span part="badge" ?hidden=${!this.hasBadge}
        ><slot name="badge" @slotchange=${() => this.requestUpdate()}></slot
      ></span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-avatar': MinnowAvatar;
  }
}
