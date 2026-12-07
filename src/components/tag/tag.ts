import { LitElement, html, nothing, svg } from 'lit';
import type { ComplexAttributeConverter, PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { warnUnknownVariant } from '../../internal/variant.js';
import { tagItem, tagLabel } from './tag-item.js';
import { actAfterClick } from '../../internal/activation.js';
import { styles } from './tag.styles.js';
// Registers `<minnow-tag-group>` with the tag, so `minnow/tag` defines both (tag.spec.md,
// decision A). The group doesn't import this module back: it finds tags through `tag-item.ts`.
import './tag-group.js';

/** A tag's tone. Appearance only (tag.spec.md, decision H). Unset is neutral. */
export const TAG_VARIANTS = ['info', 'success', 'warning', 'danger'] as const;

/** `info`, `success`, `warning`, or `danger`; `undefined` (no attribute) is neutral. */
export type MinnowTagVariant = (typeof TAG_VARIANTS)[number];

/** Detail of `minnow-remove`. */
export interface MinnowTagRemoveEventDetail {
  /** The tag's `value`. */
  value: string;
}

/**
 * The `variant` converter: a missing attribute is the neutral default (`undefined`, so nothing is
 * reflected); an unknown value reads as neutral and warns once per page (CLAUDE.md section 6,
 * Variants). `variantConverter()` needs a named fallback value, and neutral has none.
 */
const variantAttribute: ComplexAttributeConverter<MinnowTagVariant | undefined> = {
  fromAttribute(value: string | null): MinnowTagVariant | undefined {
    if (value === null) return undefined;
    if ((TAG_VARIANTS as readonly string[]).includes(value)) return value as MinnowTagVariant;
    warnUnknownVariant('minnow-tag', value, TAG_VARIANTS, 'neutral');
    return undefined;
  },
  toAttribute(value: MinnowTagVariant | undefined): string | null {
    return value ?? null;
  },
};

/** The house × (16×16 viewBox, 1.5 stroke, round caps; tag.visual.md section 2.5). */
const removeIcon = svg`<svg part="remove-icon" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>`;

/**
 * Sets or clears the host's role. A module function rather than an assignment in the class,
 * which the manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setTagRole(internals: ElementInternals, inGroup: boolean): void {
  internals.role = inGroup ? 'listitem' : null;
}

/** The empty-text warning is logged once per page, not once per tag. */
const warned = { empty: false };

/**
 * Fires `minnow-remove` on `tag`. A module-level helper so the manifest analyzer records the event
 * from `@fires` rather than an unnamed one (CLAUDE.md section 5, docs tooling).
 */
function dispatchRemove(tag: HTMLElement, value: string): void {
  tag.dispatchEvent(
    new CustomEvent<MinnowTagRemoveEventDetail>('minnow-remove', {
      bubbles: true,
      composed: true,
      detail: { value },
    }),
  );
}

/**
 * A short label for a value, with an optional remove button. Put tags in a
 * `<minnow-tag-group>`, which makes them a named list and moves focus when one is removed. The tag
 * doesn't remove itself: it fires `minnow-remove`, and the page removes it (tag.spec.md,
 * decision B). There is no WAI-ARIA APG pattern for tags (tag.spec.md, Deviations).
 *
 * @summary Tag. Spec: src/components/tag/tag.spec.md
 *
 * @attr {boolean} removable - Shows the remove button. Reflects.
 * @attr {boolean} disabled - Disables the remove button and dims the tag. Reflects.
 * @attr {'info' | 'success' | 'warning' | 'danger'} variant - Tone, appearance only. No attribute is neutral. An unknown value reads as neutral and logs one warning per page. Reflects.
 * @attr {string} value - An identifier for the page, sent in `minnow-remove`'s detail. Not shown or announced.
 * @attr {string} remove-label - The remove button's whole accessible name, overriding the `removeTag` term ("Remove Apples") for this tag.
 *
 * @fires {CustomEvent<MinnowTagRemoveEventDetail>} minnow-remove - The user activated the remove button (after `click`, unless `click` was cancelled). Not cancelable: the page removes the tag in response.
 *
 * @slot - The tag's text: short, plain text with no interactive content.
 * @slot start - A decorative icon or small avatar before the text.
 *
 * @csspart base - The tag's box: background, border, radius.
 * @csspart start - Wrapper of the `start` slot.
 * @csspart label - Wrapper of the default slot.
 * @csspart remove - The remove button.
 * @csspart remove-icon - The × inside the remove button.
 *
 * @cssprop --minnow-tag-bg - Background. Falls back to `--minnow-color-surface-raised`, or the variant's `--minnow-color-<tone>-bg`; `Canvas` in forced colors.
 * @cssprop --minnow-tag-fg - Text and ×. Falls back to `--minnow-color-text`, or the variant's `--minnow-color-<tone>-fg`; `CanvasText` in forced colors.
 * @cssprop --minnow-tag-border-color - Edge. Falls back to `--minnow-color-border`, or the variant's `--minnow-color-<tone>-border`; `CanvasText` in forced colors.
 * @cssprop --minnow-tag-border-width - Edge width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-tag-radius - Corners. Falls back to half of `--minnow-tag-min-block-size` (12px): a pill on one line, a rounded box when the text wraps.
 * @cssprop --minnow-tag-min-block-size - Minimum height. Falls back to `--minnow-size-control-xs` (24px).
 * @cssprop --minnow-tag-padding-inline - Inline padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-tag-gap - Space between the icon, the text, and the remove button. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-tag-font-size - Text size. Falls back to `--minnow-type-label-sm-font-size`.
 * @cssprop --minnow-tag-line-height - Text line height. Falls back to `--minnow-type-label-sm-line-height`.
 * @cssprop --minnow-tag-font-weight - Text weight. Falls back to `--minnow-type-label-sm-font-weight`.
 * @cssprop --minnow-tag-letter-spacing - Text letter spacing. Falls back to `--minnow-type-label-sm-letter-spacing`.
 * @cssprop --minnow-tag-remove-color - The ×. Falls back to `--minnow-tag-fg`; `ButtonText` in forced colors.
 * @cssprop --minnow-tag-remove-bg-hover - The remove button's circle on hover and while pressed. Falls back to `--minnow-tag-fg`; `Highlight` in forced colors.
 * @cssprop --minnow-tag-remove-color-hover - The × on hover and while pressed. Falls back to `--minnow-tag-bg`; `HighlightText` in forced colors.
 * @cssprop --minnow-tag-remove-radius - The remove button's corners. Falls back to `--minnow-radius-full`.
 * @cssprop --minnow-tag-remove-size - The remove button's size, never below 24px. Falls back to `--minnow-size-control-xs`.
 * @cssprop --minnow-tag-disabled-bg - Disabled background. Falls back to `--minnow-color-disabled-bg`.
 * @cssprop --minnow-tag-disabled-fg - Disabled text and edge. Falls back to `--minnow-color-disabled-fg`; `GrayText` in forced colors.
 * @cssprop --minnow-tag-focus-ring-color - The remove button's focus ring. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-tag-focus-ring-width - Focus ring width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-tag-focus-ring-offset - Focus ring offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-tag')
export class MinnowTag extends LitElement {
  static override styles = styles;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private readonly internals: ElementInternals = this.attachInternals();

  private readonly localize = new LocalizeController(this);

  /** The tag's text, for the remove button's name; read from the light DOM in `willUpdate`. */
  @state() private text = '';

  /** Whether anything is in the `start` slot; read from the light DOM in `willUpdate`. */
  @state() private hasStart = false;

  /** Keeps the remove button's name in step with the text while removable. */
  private readonly textObserver = new MutationObserver(() => this.requestUpdate());

  @query('[part="remove"]') private readonly removeButton!: HTMLButtonElement | null;

  /** Shows the remove button. */
  @property({ type: Boolean, reflect: true }) removable = false;

  /** Disables the remove button and dims the tag. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** Tone, appearance only: `info`, `success`, `warning`, `danger`, or `undefined` (neutral). */
  @property({ reflect: true, converter: variantAttribute }) variant: MinnowTagVariant | undefined;

  /** An identifier for the page, sent in `minnow-remove`'s detail. Not shown or announced. */
  @property() value = '';

  /**
   * The remove button's whole accessible name for this tag, overriding the `removeTag` term
   * (English: "Remove Apples"). `undefined` until set.
   */
  @property({ attribute: 'remove-label' }) removeLabel: string | undefined;

  /** @internal Group hook (tag-item.ts): the tag's text, whitespace collapsed. */
  [tagLabel](): string {
    return this.readText();
  }

  /** @internal Group hook (tag-item.ts): the remove button if it can take focus, else `null`. */
  [tagItem](): HTMLButtonElement | null {
    return this.removable && !this.disabled ? this.removeButton : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A tag in a group is one of its list items (tag.spec.md, Roles; Stage 4 results: the tag
    // reads its parent itself, as the group can upgrade before its tags do).
    const inGroup = this.parentElement?.localName === 'minnow-tag-group';
    setTagRole(this.internals, inGroup);
    if (inGroup) this.internals.states.add('in-group');
    else this.internals.states.delete('in-group');
    this.observeText();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    setTagRole(this.internals, false);
    this.internals.states.delete('in-group');
    this.textObserver.disconnect();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Slot content is read from the light DOM, so the first render is right (CLAUDE.md section 5).
    this.text = this.readText();
    this.hasStart = this.querySelector(':scope > [slot="start"]') !== null;
    if (changed.has('removable')) this.observeText();
  }

  protected override updated(): void {
    if (this.text === '' && !warned.empty) {
      warned.empty = true;
      console.warn(
        '<minnow-tag>: a tag has no text. Its remove button is named "Remove" alone; give every tag a short label.',
      );
    }
  }

  /** The default slot's text: the light-DOM children that aren't in a named slot. */
  private readText(): string {
    let text = '';
    for (const node of this.childNodes) {
      if (node instanceof Element && node.hasAttribute('slot')) continue;
      text += node.textContent ?? '';
    }
    return text.replace(/\s+/g, ' ').trim();
  }

  /** Observes the text only while removable and connected (tag.spec.md, Flagged risks). */
  private observeText(): void {
    this.textObserver.disconnect();
    if (this.removable && this.isConnected) {
      this.textObserver.observe(this, { childList: true, characterData: true, subtree: true });
    }
  }

  /**
   * Enter, Space, and clicks reach here as the native button's `click`. `minnow-remove` fires once
   * the click has reached the page's listeners, unless one cancelled it (tag.spec.md, Keyboard;
   * CLAUDE.md section 5, Button click row). The page removes the tag (decision B).
   */
  private readonly handleRemoveClick = (event: MouseEvent): void => {
    actAfterClick(event, () => {
      if (this.disabled || !this.removable) return;
      dispatchRemove(this, this.value);
    });
  };

  private removeName(): string {
    return this.removeLabel ?? this.localize.term('removeTag', this.text).trim();
  }

  protected override render() {
    return html`<span part="base"
      ><span part="start" ?hidden=${!this.hasStart}
        ><slot name="start" @slotchange=${() => this.requestUpdate()}></slot></span
      ><span part="label"><slot @slotchange=${() => this.requestUpdate()}></slot></span>${
        this.removable
          ? html`<button
              part="remove"
              type="button"
              aria-label=${this.removeName()}
              ?disabled=${this.disabled}
              @click=${this.handleRemoveClick}
            >
              ${removeIcon}
            </button>`
          : nothing
      }</span
    >`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-tag': MinnowTag;
  }
  interface HTMLElementEventMap {
    'minnow-remove': CustomEvent<MinnowTagRemoveEventDetail>;
  }
}
