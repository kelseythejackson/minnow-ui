import { LitElement, html, nothing } from 'lit';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { customElement, property } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import { OpenContractMixin, type MinnowOpenEventDetail } from '../../internal/open-contract.js';
import { ICON_PLACEMENTS, warnUnknownVariant } from '../../internal/variant.js';
import type { MinnowIconPlacement } from '../../internal/variant.js';
import { styles } from './disclosure.styles.js';

export type { MinnowOpenEventDetail } from '../../internal/open-contract.js';
export type { MinnowIconPlacement } from '../../internal/variant.js';

/** Values accepted by `headingLevel`. */
export type MinnowHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** The content container's two tags: a plain `div`, or a `section` landmark with `region`. */
const DIV = unsafeStatic('div');
const SECTION = unsafeStatic('section');

/** The native heading tags, so `unsafeStatic` only ever sees one of these six strings. */
const HEADING_TAGS = new Map(
  ([1, 2, 3, 4, 5, 6] as const).map((level) => [level, unsafeStatic(`h${level}`)]),
);

/**
 * Shows and hides content with a button. Implements the WAI-ARIA APG Disclosure pattern with a
 * native `<button aria-expanded>` in its shadow root, and establishes Minnow's open contract.
 *
 * @summary Disclosure. Spec: src/components/disclosure/disclosure.spec.md
 *
 * @slot summary - The button's label. Phrasing content only.
 * @slot - The content that is shown and hidden.
 *
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - The user is about to open it. Cancelable. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - The user is about to close it. Cancelable. `detail: { open: false }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The user opened it; the content is rendered. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The user closed it. `detail: { open: false }`.
 *
 * @csspart base - Root; wraps the button and the content.
 * @csspart heading - The native heading (`h1`–`h6`) around the button, when `heading-level` is set.
 * @csspart button - The native disclosure button; carries the focus outline.
 * @csspart icon - The marker: points to inline-end when closed and down when open. At the button's start, or its end with `icon-placement="end"`.
 * @csspart summary - Container for the `summary` slot.
 * @csspart content - The container that is shown and hidden (a `<section>` with `region`); the button's `aria-controls` target.
 *
 * @cssprop --minnow-disclosure-fg - Button text and icon. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-disclosure-bg - Button background. Transparent by default.
 * @cssprop --minnow-disclosure-bg-hover - Button background on hover. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-disclosure-radius - Button corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-disclosure-font-weight - Summary weight. Falls back to `--minnow-font-weight-strong`.
 * @cssprop --minnow-disclosure-padding-block - Button block padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-disclosure-padding-inline - Button inline padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-disclosure-gap - Space between the icon and the summary. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-disclosure-icon-size - Icon size. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-disclosure-content-padding - Content padding while open. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-disclosure-button-inline-size - Width of the button. Defaults to `auto` (the width of its content); an accordion sets `100%`.
 * @cssprop --minnow-disclosure-min-size - Minimum block and inline size of the button (24×24 CSS px target). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-disclosure-focus-ring-color - Focus outline color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-disclosure-focus-ring-width - Focus outline width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-disclosure-focus-ring-offset - Focus outline offset. Falls back to `--minnow-focus-ring-offset`.
 * @cssprop --minnow-disclosure-motion-duration - How long opening and closing take (the content's height, opacity, and padding). Falls back to `--minnow-motion-duration-medium`; `0s` turns the animation off. Always 0s under `prefers-reduced-motion: reduce`, and no animation in forced colors.
 * @cssprop --minnow-disclosure-motion-easing - The opening and closing curve. Falls back to `--minnow-motion-easing`.
 */
@customElement('minnow-disclosure')
export class MinnowDisclosure extends OpenContractMixin(LitElement) {
  static override styles = styles;

  /** Focus goes to the inner native button: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /** Accessible name of the button when the summary is not enough. */
  @property() label?: string;

  /**
   * Wraps the button in a heading of this level (1–6), for a disclosure that titles a section.
   * An accordion sets it on its items. No heading when unset.
   */
  @property({ type: Number, attribute: 'heading-level' }) headingLevel?: MinnowHeadingLevel;

  /** While open, makes the content a `<section>` landmark (role `region`), named by the button. */
  @property({ type: Boolean, reflect: true }) region = false;

  /**
   * Where the icon sits in the button: `start` (before the summary) or `end` (at the button's
   * end; the left in right-to-left). Unset means `start` on a disclosure; an accordion sets its
   * own on its items (`end` unless the accordion says otherwise). Other values read as unset and
   * log one warning per page. Stays unset until set, so nothing is written on the host.
   */
  @property({ attribute: 'icon-placement', reflect: true }) iconPlacement?: MinnowIconPlacement;

  /** The placement an unset or unknown `iconPlacement` shows, for the warning's text. */
  protected get defaultIconPlacement(): MinnowIconPlacement {
    return 'start';
  }

  /** Focus was inside the content when it started to close (open contract rule 5). */
  private focusWasInContent = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    const placement = this.iconPlacement;
    if (
      changed.has('iconPlacement') &&
      placement !== undefined &&
      !ICON_PLACEMENTS.includes(placement)
    ) {
      warnUnknownVariant(
        this.localName,
        String(placement),
        ICON_PLACEMENTS,
        this.defaultIconPlacement,
        'icon-placement',
      );
    }
    // Checked before rendering: once the content is hidden, the browser moves focus out of it.
    this.focusWasInContent =
      changed.has('open') && changed.get('open') === true && !this.open && this.focusIsInContent();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    // Rule 5 (CLAUDE.md 3.5): closing with focus inside moves focus to the button, the
    // documented target, whatever closed it (the user, code, or a parent such as Accordion).
    if (this.focusWasInContent) {
      this.focusWasInContent = false;
      this.renderRoot.querySelector<HTMLButtonElement>('[part="button"]')?.focus();
    }
  }

  /** Whether focus is on slotted content (a light-DOM child that is not the summary). */
  private focusIsInContent(): boolean {
    const active = document.activeElement;
    if (!active || active === this || !this.contains(active)) return false;
    for (let node: Element | null = active; node && node !== this; node = node.parentElement) {
      if (node.parentElement === this) return node.getAttribute('slot') !== 'summary';
    }
    return false;
  }

  /** Enter, Space, and pointer clicks all arrive as `click` on the native button. */
  private readonly handleClick = (): void => {
    this.requestOpen(!this.open);
  };

  /**
   * Find-in-page found a match in the closed content (spec, decision D). The browser reveals
   * it; this is a user action, so the open contract's events fire. If a `minnow-before-open`
   * listener cancels, the content is hidden again.
   */
  private readonly handleBeforeMatch = (event: Event): void => {
    if (!this.requestOpen(true) && !this.open) {
      (event.currentTarget as HTMLElement).setAttribute('hidden', 'until-found');
    }
  };

  override render() {
    // The button and the content container are in the same shadow root, so aria-controls and
    // the region's aria-labelledby are plain IDs (spec, decision C). Closed content is
    // hidden="until-found": not rendered, not focusable, not in the accessibility tree, but
    // searchable by find-in-page (decision D).
    const button = html`
      <button
        part="button"
        id="button"
        type="button"
        aria-expanded=${String(this.open)}
        aria-controls="content"
        aria-label=${this.label || nothing}
        @click=${this.handleClick}
      >
        <span part="icon" aria-hidden="true">
          <svg viewBox="0 0 16 16" focusable="false" fill="currentColor">
            <path class="closed-ltr" d="M6 3.5 10.5 8 6 12.5z"></path>
            <path class="closed-rtl" d="M10 3.5 5.5 8 10 12.5z"></path>
            <path class="open" d="M3.5 6 8 10.5 12.5 6z"></path>
          </svg>
        </span>
        <span part="summary"><slot name="summary"></slot></span>
      </button>
    `;
    // With a heading level, the button is the only element inside a native heading (APG
    // Accordion; accordion.spec.md decision B: a native hN measured the same as role="heading").
    const tag = this.headingLevel === undefined ? undefined : HEADING_TAGS.get(this.headingLevel);
    const header = tag ? staticHtml`<${tag} part="heading">${button}</${tag}>` : button;
    // With `region`, open content is a native <section> named by the button, which is a region
    // landmark (CLAUDE.md 3.2: native before ARIA, as for the heading). Closed, it stays an
    // unnamed div: Chromium still exposes a named hidden="until-found" container as an empty
    // region (measured 2026-11-29), which would clutter the landmarks list.
    const landmark = this.region && this.open;
    // A region's <section> is a new element each time it opens, so it animates in from
    // @starting-style; \`data-enter\` limits that to openings after the first render, so content
    // that is open when the page loads doesn't fade in (spec, amendment M6).
    const container = landmark ? SECTION : DIV;
    return html`
      <div part="base">
        ${header}
        ${staticHtml`<${container}
          part="content"
          id="content"
          aria-labelledby=${landmark ? 'button' : nothing}
          hidden=${this.open ? nothing : 'until-found'}
          data-enter=${landmark && this.hasUpdated ? '' : nothing}
          @beforematch=${this.handleBeforeMatch}
        >
          <slot></slot>
        </${container}>`}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-disclosure': MinnowDisclosure;
  }
  interface HTMLElementEventMap {
    'minnow-before-open': CustomEvent<MinnowOpenEventDetail>;
    'minnow-before-close': CustomEvent<MinnowOpenEventDetail>;
    'minnow-open': CustomEvent<MinnowOpenEventDetail>;
    'minnow-close': CustomEvent<MinnowOpenEventDetail>;
  }
}
