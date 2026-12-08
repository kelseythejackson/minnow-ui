import { LitElement, html, nothing } from 'lit';
import type { ComplexAttributeConverter, PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { warnUnknownVariant } from '../../internal/variant.js';
import { styles } from './badge.styles.js';

/** A badge's tone. Appearance only (badge.spec.md, API). Unset is neutral. */
export const BADGE_VARIANTS = ['info', 'success', 'warning', 'danger'] as const;

/** `info`, `success`, `warning`, or `danger`; `undefined` (no attribute) is neutral. */
export type MinnowBadgeVariant = (typeof BADGE_VARIANTS)[number];

/** The attention motions (badge.spec.md, decision K). */
export const BADGE_ATTENTIONS = ['pulse', 'bounce'] as const;

/** `pulse` or `bounce`; `undefined` (no attribute) is no motion. */
export type MinnowBadgeAttention = (typeof BADGE_ATTENTIONS)[number];

/** Overrides the `badgeOverflow` term for one badge: the shown text above `max`, given it formatted. */
export type MinnowBadgeOverflowFormatter = (max: string) => string;

/** The default `max`. */
const DEFAULT_MAX = 99;

/**
 * An enumerated attribute with no named default: a missing attribute is `undefined` (nothing is
 * reflected); an unknown value reads as `undefined` and warns once per page (CLAUDE.md section 6,
 * Variants; Tag's converter).
 */
function optionalEnum<T extends string>(
  values: readonly T[],
  attribute: string,
  fallback: string,
): ComplexAttributeConverter<T | undefined> {
  return {
    fromAttribute(value: string | null): T | undefined {
      if (value === null) return undefined;
      if ((values as readonly string[]).includes(value)) return value as T;
      warnUnknownVariant('minnow-badge', value, values, fallback, attribute);
      return undefined;
    },
    toAttribute(value: T | undefined): string | null {
      return value ?? null;
    },
  };
}

/** A whole number of zero or more, or `undefined` for anything else (badge.spec.md, API). */
function wholeNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.floor(n);
}

const countAttribute: ComplexAttributeConverter<number | undefined> = {
  fromAttribute: (value: string | null) => wholeNumber(value),
  toAttribute: (value: number | undefined) => (value === undefined ? null : String(value)),
};

/** Warnings are logged once per page, not once per badge. */
const warned = { textless: false };

/** Visually hidden, read: a class rather than a part, since it is not themable. */
const READ = 'read';

/**
 * A small, rounded label for a count or a short status, in the shared tones. It has no role and
 * takes no focus: inside a button, heading, or list row, its text becomes part of that element's
 * name, so make it read well after it ("Inbox, 3 unread"). There is no WAI-ARIA APG pattern for
 * badges (badge.spec.md, APG pattern link).
 *
 * @summary Badge. Spec: src/components/badge/badge.spec.md
 *
 * @attr {'info' | 'success' | 'warning' | 'danger'} variant - Tone, appearance only. No attribute is neutral. An unknown value reads as neutral and logs one warning per page. Reflects.
 * @attr {boolean} solid - The tone's solid fill instead of its soft tint. Reflects.
 * @attr {boolean} dot - A small solid circle. The text (or `label`) is read but not shown. Reflects.
 * @attr {boolean} corner - Places the badge on the block-start, inline-end corner of its containing block (give the target `position: relative`), with an outline in the page colour. Takes no pointer events. Reflects.
 * @attr {'pulse' | 'bounce'} attention - Draws attention three times (4.5s), then stops. Under reduced motion, a ring fades in and out in place. Setting it again restarts it. Reflects.
 * @attr {number} count - Shows this number, formatted for the page's language, in place of the slotted text. Not a number or negative: unset.
 * @attr {number} max - Above it, the badge shows the overflow text ("99+") and reads the full count, or `label`. Default 99. The overflow text keeps the order of the language its term comes from, so the built-in "99+" is not drawn "+99" on a right-to-left page; text from `overflowFormatter` takes the page's direction.
 * @attr {boolean} show-zero - Shows a `count` of 0. Without it, the badge is hidden at 0.
 * @attr {string} label - Text read instead of what's shown ("125 unread"); the shown text is then hidden from assistive technology. A dot's text alternative.
 *
 * @slot - The text: short and plain, such as "Beta" or "3".
 * @slot start - A decorative icon before the text; give it `aria-hidden="true"`.
 * @slot end - A decorative icon after the text; give it `aria-hidden="true"`.
 *
 * @csspart base - The badge: fill, edge, radius, and text.
 * @csspart ring - The attention ring, present only with `attention`.
 *
 * @cssprop --minnow-badge-bg - Fill. Falls back to `--minnow-color-surface-hover`, the variant's `--minnow-color-<tone>-bg`, or with `solid` or `dot` the tone's solid fill (info: `--minnow-color-info-border`); `Canvas` in forced colors (a dot: `CanvasText`).
 * @cssprop --minnow-badge-fg - Text. Falls back to `--minnow-color-text`, the variant's `--minnow-color-<tone>-fg`, or with `solid` the tone's solid text (info: `--minnow-color-text-inverse`); `CanvasText` in forced colors.
 * @cssprop --minnow-badge-border-color - Edge. Falls back to `transparent`; `CanvasText` in forced colors.
 * @cssprop --minnow-badge-border-width - Edge width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-badge-radius - Corners. Falls back to half the one-line height: a pill on one line, rounded corners when the text wraps.
 * @cssprop --minnow-badge-padding-inline - Inline padding. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-badge-gap - Space between an icon and the text. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-badge-font-size - Text size. Falls back to `--minnow-type-label-sm-font-size`.
 * @cssprop --minnow-badge-line-height - Text line height. Falls back to `--minnow-type-label-sm-line-height`.
 * @cssprop --minnow-badge-font-weight - Text weight. Falls back to `--minnow-type-label-sm-font-weight`.
 * @cssprop --minnow-badge-letter-spacing - Text letter spacing. Falls back to `--minnow-type-label-sm-letter-spacing`.
 * @cssprop --minnow-badge-dot-size - The dot's diameter. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-badge-pulse-color - The attention ring. Falls back to the variant's `--minnow-color-<tone>-border`, else `--minnow-color-border`; `CanvasText` in forced colors.
 * @cssprop --minnow-badge-ring-offset - Gap between the badge and the attention ring. Falls back to `--minnow-focus-ring-offset`.
 * @cssprop --minnow-badge-bounce-distance - How far `attention="bounce"` lifts the badge. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-badge-corner-outline-color - The outline around a `corner` badge. Falls back to `--minnow-color-surface`; `Canvas` in forced colors.
 * @cssprop --minnow-badge-corner-outline-width - Its width. Falls back to twice `--minnow-border-width`.
 */
@customElement('minnow-badge')
export class MinnowBadge extends LitElement {
  static override styles = styles;

  private readonly internals: ElementInternals = this.attachInternals();

  private readonly localize = new LocalizeController(this);

  /**
   * The slotted text, shown as a copy while `label` is set. `aria-hidden` on a shadow wrapper
   * around a slot doesn't take slotted text out of a containing button's name in Chromium
   * (measured 2026-12-07: "Chat 2 2 unread"), so the slot isn't rendered then, and unassigned
   * children are left out of the tree. Read from the light DOM in `willUpdate`.
   */
  @state() private slottedText = '';

  /** Keeps the copy in step with the light DOM while `label` is set. */
  private readonly textObserver = new MutationObserver(() => this.requestUpdate());

  /** Tone, appearance only: `info`, `success`, `warning`, `danger`, or `undefined` (neutral). */
  @property({ reflect: true, converter: optionalEnum(BADGE_VARIANTS, 'variant', 'neutral') })
  variant: MinnowBadgeVariant | undefined;

  /** The tone's solid fill instead of its soft tint. */
  @property({ type: Boolean, reflect: true }) solid = false;

  /** A small solid circle; the text, or `label`, is read but not shown. */
  @property({ type: Boolean, reflect: true }) dot = false;

  /** Places the badge on its containing block's block-start, inline-end corner. */
  @property({ type: Boolean, reflect: true }) corner = false;

  /** `pulse` or `bounce`: three runs, then still. `undefined` is no motion. */
  @property({ reflect: true, converter: optionalEnum(BADGE_ATTENTIONS, 'attention', 'none') })
  attention: MinnowBadgeAttention | undefined;

  /** A number shown in place of the slotted text. `undefined` until set. */
  @property({ converter: countAttribute }) count: number | undefined;

  /** Above it, the overflow text is shown and the full count read. Default 99. */
  @property({ type: Number, useDefault: true }) max = DEFAULT_MAX;

  /** Shows a `count` of 0; otherwise the badge is hidden at 0. */
  @property({ type: Boolean, attribute: 'show-zero' }) showZero = false;

  /** Text read instead of what's shown. `undefined` until set. */
  @property() label: string | undefined;

  /**
   * Overrides the `badgeOverflow` term for this badge (English: `${max}+`, "99+"). Given `max`,
   * formatted for the page's language. `undefined` until set.
   */
  @property({ attribute: false }) overflowFormatter: MinnowBadgeOverflowFormatter | undefined;

  /** Runs the current `attention` again from the start. Does nothing without `attention`. */
  replayAttention(): void {
    if (!this.attention || !this.shadowRoot) return;
    for (const part of this.shadowRoot.querySelectorAll('[part]')) {
      for (const animation of part.getAnimations()) {
        animation.cancel();
        animation.play();
      }
    }
  }

  /** `count` as a whole number of zero or more, or `undefined`. */
  private get countValue(): number | undefined {
    return wholeNumber(this.count);
  }

  /** `max` as a whole number of zero or more, else 99. */
  private get maxValue(): number {
    return wholeNumber(this.max) ?? DEFAULT_MAX;
  }

  private format(n: number): string {
    try {
      return new Intl.NumberFormat(this.localize.lang).format(n);
    } catch {
      return new Intl.NumberFormat().format(n);
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.observeText();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.textObserver.disconnect();
  }

  /** Observes the light DOM only while connected with `label` set and no `count`. */
  private observeText(): void {
    this.textObserver.disconnect();
    if (this.isConnected && this.label !== undefined && this.count === undefined) {
      this.textObserver.observe(this, { childList: true, characterData: true, subtree: true });
    }
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('label') || changed.has('count')) this.observeText();
    this.slottedText = this.label === undefined ? '' : this.readSlottedText().replace(/\s+/g, ' ');
    const count = this.countValue;
    const empty = count === 0 && !this.showZero;
    const capped = count !== undefined && count > this.maxValue;
    this.toggleState('empty', empty);
    this.toggleState('capped', capped);
  }

  protected override updated(changed: PropertyValues<this>): void {
    // Setting `attention` again (removing and re-adding it) restarts it (decision M). A first
    // value starts on its own, as the ring renders with its animation.
    if (changed.has('attention') && changed.get('attention') !== undefined) {
      this.replayAttention();
    }
    if (
      this.dot &&
      this.label === undefined &&
      this.countValue === undefined &&
      this.readSlottedText() === '' &&
      !warned.textless
    ) {
      warned.textless = true;
      console.warn(
        '<minnow-badge>: a dot has no text. Give it a label or slotted text, so its meaning is not colour alone (WCAG 1.4.1).',
      );
    }
  }

  private toggleState(name: string, on: boolean): void {
    if (on) this.internals.states.add(name);
    else this.internals.states.delete(name);
  }

  /** The default slot's text: the light-DOM children that aren't in a named slot. */
  private readSlottedText(): string {
    let text = '';
    for (const node of this.childNodes) {
      if (node instanceof Element && node.hasAttribute('slot')) continue;
      text += node.textContent ?? '';
    }
    return text.trim();
  }

  protected override render() {
    const count = this.countValue;
    const capped = count !== undefined && count > this.maxValue;
    // A capped count's text keeps the order its term was written in: the built-in "99+" isn't
    // drawn "+99" on a right-to-left page. An `overflowFormatter`'s text keeps the page's
    // direction (Textarea's count rule). Digits alone read the same either way.
    const shownDir =
      capped && !this.overflowFormatter ? this.localize.termDirection('badgeOverflow') : undefined;
    let shown: unknown =
      this.label === undefined
        ? html`<slot @slotchange=${() => this.requestUpdate()}></slot>`
        : this.slottedText;
    if (count !== undefined) {
      shown = capped
        ? (this.overflowFormatter ?? ((max: string) => this.localize.term('badgeOverflow', max)))(
            this.format(this.maxValue),
          )
        : this.format(count);
    }
    // What's read in place of what's shown: `label`, else the full count when it is capped.
    const read = this.label ?? (capped ? this.format(count) : undefined);
    const shownClass = `text${count === undefined ? '' : ' count'}${this.dot ? ` ${READ}` : ''}`;
    return html`<span part="base"
      >${this.attention ? html`<span part="ring" aria-hidden="true"></span>` : nothing}<slot
        name="start"
      ></slot
      ><span
        class=${shownClass}
        dir=${shownDir ?? nothing}
        aria-hidden=${read === undefined ? nothing : 'true'}
        >${shown}</span
      >${read === undefined ? nothing : html`<span class=${READ}>${read}</span>`}<slot
        name="end"
      ></slot
    ></span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-badge': MinnowBadge;
  }
}
