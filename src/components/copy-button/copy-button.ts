import { LitElement, html, nothing, svg } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { actAfterClick, forwardHostClick } from '../../internal/activation.js';
import type { PropertyValues } from 'lit';
import { FormAssociatedMixin } from '../../internal/form-associated.js';
import { ariaTarget } from '../../internal/describedby-controller.js';
import { toolbarItem, type ToolbarItemHandle } from '../../internal/toolbar-item.js';
import { styles } from './copy-button.styles.js';

/** Detail of the `minnow-copy` event. */
export interface MinnowCopyEventDetail {
  /** The text written to the clipboard. */
  value: string;
}

/** Detail of the `minnow-copy-error` event. */
export interface MinnowCopyErrorEventDetail {
  /** Why copying failed: the clipboard's rejection, or an `Error` when there was nothing to copy. */
  error: unknown;
}

/** Where the button is in its feedback cycle. */
type Feedback = 'idle' | 'copied' | 'error';

/** The missing-name warning is logged once per page, not once per button. */
const warned = { name: false };

/** Built-in icons: 16×16, drawn in `currentColor`, decorative (their wrapper is `aria-hidden`). */
const icon = (content: unknown) =>
  html`<svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    focusable="false"
  >
    ${content}
  </svg>`;
const COPY_ICON = icon(
  svg`<rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5" />`,
);
const SUCCESS_ICON = icon(svg`<path d="m3 8.5 3.25 3.25L13 5" />`);
const ERROR_ICON = icon(
  svg`<circle cx="8" cy="8" r="5.75" /><path d="M8 5v3.5" /><circle cx="8" cy="11" r=".25" />`,
);

/**
 * True for elements whose text is their `value`: native form controls and `<minnow-input>`,
 * whose text lives in its shadow root (its light-DOM text is the label and hint).
 */
function hasValue(el: Element): el is Element & { value: string } {
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    (el.localName === 'minnow-input' &&
      typeof (el as Element & { value?: unknown }).value === 'string')
  );
}

/**
 * A button that copies text to the clipboard, shows the result for a moment, and announces it
 * in a status live region. Implements the WAI-ARIA APG Button pattern with a native `<button>`
 * in its shadow root.
 *
 * @summary Copy button. Spec: src/components/copy-button/copy-button.spec.md
 *
 * @slot - Visible label ("Copy code"). Main source of the accessible name; never changes.
 * @slot copy-icon - Replaces the built-in copy icon.
 * @slot success-icon - Replaces the built-in check icon shown after a successful copy.
 * @slot error-icon - Replaces the built-in alert icon shown after a failed copy.
 *
 * Copy from `value`, from the element whose ID is in `from`, or from `fromElement`. The button
 * announces "Copied" or "Couldn't copy" in a status live region and shows a check or alert icon
 * for `feedback-duration` milliseconds. Its accessible name never changes. Copying needs a
 * secure context (HTTPS or localhost) and, in an iframe, the `clipboard-write` permission.
 *
 * @attr {boolean} disabled - Disables the button: removes it from the tab order and blocks activation. A disabled ancestor `<fieldset>` disables it too.
 * @attr {string} name - Has no effect. The button joins its form only so a disabled `<fieldset>` can disable it, and it never sends a value.
 * @prop {boolean} disabled - Disables the button: removes it from the tab order and blocks activation. A disabled ancestor `<fieldset>` disables it too.
 * @prop {string} name - Has no effect. The button joins its form only so a disabled `<fieldset>` can disable it, and it never sends a value.
 * @prop {HTMLFormElement | null} form - The form this button belongs to, or `null`. Nothing is submitted.
 *
 * @fires {CustomEvent<MinnowCopyEventDetail>} minnow-copy - The user copied text. `detail: { value: string }`.
 * @fires {CustomEvent<MinnowCopyErrorEventDetail>} minnow-copy-error - The user's copy failed. `detail: { error: unknown }`.
 *
 * @csspart base - The native `<button>`.
 * @csspart icon - Container for whichever icon is showing.
 * @csspart label - Container for the default slot; hidden when empty.
 * @csspart status - The `role="status"` live region. Visually hidden by default.
 *
 * @cssprop --minnow-copy-button-bg - Background. Falls back to `--minnow-color-surface-key` (none in a toolbar).
 * @cssprop --minnow-copy-button-shadow - An optional shadow. None by default, and always none in forced colors.
 * @cssprop --minnow-copy-button-shadow-active - An optional shadow while pressed. None by default.
 * @cssprop --minnow-copy-button-bg-hover - Background on hover. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-copy-button-fg - Text and `currentColor` icon color. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-copy-button-fg-disabled - Text and icon color when disabled. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-copy-button-border-width - Edge width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-copy-button-border-color - Edge color. Falls back to `--minnow-color-border-subtle` (none in a toolbar); `ButtonBorder` in forced colors.
 * @cssprop --minnow-copy-button-radius - Corner radius. Falls back to `--minnow-radius-button`.
 * @cssprop --minnow-copy-button-padding-block - Block padding. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-copy-button-padding-inline - Inline padding. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-copy-button-gap - Space between icon and label. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-copy-button-icon-size - Icon width and height. Defaults to `1em`.
 * @cssprop --minnow-copy-button-min-size - Minimum block and inline size (24×24 CSS px target). Falls back to `--minnow-target-size-min` (`--minnow-size-control-min`, 40px, in a toolbar).
 * @cssprop --minnow-copy-button-focus-ring-color - Focus outline color. Falls back to `--minnow-focus-ring-color`.
 */
@customElement('minnow-copy-button')
export class MinnowCopyButton extends FormAssociatedMixin(LitElement) {
  static override styles = styles;

  /** Focus goes to the inner native `<button>`: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // Form association comes from FormAssociatedMixin only so that a `<fieldset disabled>`
  // disables the button, as it does a native `<button type="button">` (spec decision 3).
  // No form value is ever set. The mixin's `name` property has no effect here; the manifest
  // lists it, so the class JSDoc says so.

  /** Text to copy. When it is non-empty it wins over `from` and `fromElement`. Never submitted. */
  @property() value = '';

  /**
   * ID of the element to copy from, in the button's own tree. Copies the `value` of an
   * `input`, `textarea`, `select`, or `minnow-input`, and the `textContent` of anything else.
   */
  @property() from = '';

  /** The element to copy from, for elements in another tree. Wins over `from`. */
  @property({ attribute: false }) fromElement: Element | null = null;

  /** Accessible name for an icon-only button. Name what is copied ("Copy install command"). */
  @property() label?: string;

  /** How long, in milliseconds, the success or error state and its status text stay. */
  @property({ type: Number, attribute: 'feedback-duration' }) feedbackDuration = 2000;

  /** Status text announced after a successful copy. Default: the locale's `copied` term. */
  @property({ attribute: 'copied-label' }) copiedLabel?: string;

  /** Status text announced after a failed copy. Default: the locale's `copyFailed` term. */
  @property({ attribute: 'error-label' }) errorLabel?: string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /**
   * @internal Package-internal hook for the description controller
   * (src/internal/describedby-controller.ts): descriptions such as a `minnow-tooltip` attach to
   * the inner native button, which is the element with the button role.
   */
  [ariaTarget](): Element | null {
    return this.renderRoot?.querySelector('[part="base"]') ?? null;
  }

  /** Where the button is in its feedback cycle; drives the icon and the custom states. */
  @state() private feedback: Feedback = 'idle';

  /** Text in the status live region. Empty except during feedback. */
  @state() private statusText = '';

  /** Whether the default slot has visible text or elements (otherwise the label part hides). */
  @state() private hasLabel = false;

  /** Ends the feedback after `feedbackDuration`. */
  private feedbackTimer?: ReturnType<typeof setTimeout>;

  /** Counts copy attempts, so a late frame or a late clipboard answer never shows stale text. */
  private attempt = 0;

  override connectedCallback(): void {
    super.connectedCallback();
    // Capture phase, after the mixin's disabled check (registered first in super).
    this.addEventListener('click', this.forwardHostClick, { capture: true });
    this.scheduleNameCheck();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.endFeedback();
  }

  /** @internal A form reset ends any feedback and clears the status. */
  override formResetCallback(): void {
    this.endFeedback();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.setCustomState('copied', this.feedback === 'copied');
    this.setCustomState('error', this.feedback === 'error');
  }

  /**
   * @internal Toolbar hook (toolbar.spec.md, decisions I and M): while in a toolbar the button is
   * quiet (`:state(in-toolbar)`, read by its styles). The toolbar roves the host's `tabindex`.
   */
  [toolbarItem](): ToolbarItemHandle {
    this.internals.states.add('in-toolbar');
    return { leave: () => this.internals.states.delete('in-toolbar') };
  }

  override render() {
    // With no visible text and no `label`, the name falls back to "Copy" (spec decision 5).
    const name = this.label || (this.hasLabel ? undefined : this.localize.term('copy'));
    // The status region sits after the button, never inside it, so it is not part of the name.
    return html`
      <button
        part="base"
        type="button"
        ?disabled=${this.isDisabled}
        aria-label=${name ?? nothing}
        @click=${this.handleClick}
      >
        <span part="icon" aria-hidden="true">
          <span data-icon="copy" ?hidden=${this.feedback !== 'idle'}>
            <slot name="copy-icon">${COPY_ICON}</slot>
          </span>
          <span data-icon="success" ?hidden=${this.feedback !== 'copied'}>
            <slot name="success-icon">${SUCCESS_ICON}</slot>
          </span>
          <span data-icon="error" ?hidden=${this.feedback !== 'error'}>
            <slot name="error-icon">${ERROR_ICON}</slot>
          </span>
        </span>
        <span part="label" ?hidden=${!this.hasLabel}>
          <slot @slotchange=${this.handleSlotChange}></slot>
        </span>
      </button>
      <span part="status" role="status">${this.statusText}</span>
    `;
  }

  private readonly handleSlotChange = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    // White space between elements is not a label.
    this.hasLabel = slot
      .assignedNodes({ flatten: true })
      .some((n) => n.nodeType === Node.ELEMENT_NODE || n.textContent?.trim());
  };

  /** `el.click()` and `<label for>` copy (src/internal/activation.ts). */
  private readonly forwardHostClick = (event: MouseEvent): void => {
    forwardHostClick(this, event, () =>
      this.renderRoot?.querySelector<HTMLButtonElement>('[part="base"]'),
    );
  };

  /**
   * Activation by click, Enter, Space, or `click()` (the native button fires `click` for all).
   * The copy waits until the page's listeners have seen the click, so `preventDefault()` on it
   * cancels the copy; it still runs inside the click's dispatch, while the user activation lasts.
   */
  private readonly handleClick = (event: MouseEvent): void => {
    actAfterClick(event, () => this.copy());
  };

  /** `writeText` is called before anything else asynchronous, while the user activation lasts. */
  private copy(): void {
    if (this.isDisabled) return;
    const attempt = ++this.attempt;
    const text = this.textToCopy();

    if (!text) {
      this.fail(attempt, new Error('minnow-copy-button: there is nothing to copy.'));
      return;
    }
    if (!navigator.clipboard?.writeText) {
      this.fail(attempt, new Error('minnow-copy-button: the clipboard is not available here.'));
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => this.succeed(attempt, text),
      (error: unknown) => this.fail(attempt, error),
    );
  }

  /** `value`, else the source element's value or text; `''` when there is nothing. */
  private textToCopy(): string {
    if (this.value) return this.value;
    const root = this.getRootNode() as Document | ShadowRoot;
    const source = this.fromElement ?? (this.from ? root.getElementById?.(this.from) : null);
    if (!source) return '';
    return hasValue(source) ? source.value : (source.textContent ?? '');
  }

  private succeed(attempt: number, value: string): void {
    if (attempt !== this.attempt) return;
    this.showFeedback(attempt, 'copied', this.copiedLabel ?? this.localize.term('copied'));
    this.dispatchEvent(
      new CustomEvent<MinnowCopyEventDetail>('minnow-copy', {
        detail: { value },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private fail(attempt: number, error: unknown): void {
    if (attempt !== this.attempt) return;
    this.showFeedback(attempt, 'error', this.errorLabel ?? this.localize.term('copyFailed'));
    this.dispatchEvent(
      new CustomEvent<MinnowCopyErrorEventDetail>('minnow-copy-error', {
        detail: { error },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Shows the result and announces it. The status is emptied first and filled a frame later, so
   * the same message twice in a row is a new change each time (spec, Focus rules).
   */
  private showFeedback(attempt: number, feedback: Feedback, message: string): void {
    clearTimeout(this.feedbackTimer);
    this.feedback = feedback;
    this.statusText = '';
    requestAnimationFrame(() => {
      if (attempt !== this.attempt) return;
      this.statusText = message;
      // The duration counts from when the message appears. Started at the copy instead, a
      // duration shorter than the wait for this frame (a busy page) ended the feedback first,
      // and the message was never shown or announced.
      this.feedbackTimer = setTimeout(() => {
        if (attempt === this.attempt) this.endFeedback();
      }, this.feedbackDuration);
    });
  }

  private endFeedback(): void {
    clearTimeout(this.feedbackTimer);
    this.attempt++;
    this.feedback = 'idle';
    this.statusText = '';
  }

  /** Checks the name once the content has settled: after parsing, or a task after connecting. */
  private scheduleNameCheck(): void {
    if (warned.name) return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.warnIfNoName(), { once: true });
    } else {
      setTimeout(() => this.warnIfNoName());
    }
  }

  /** An icon-only button with no `label` is called just "Copy"; say so once per page. */
  private warnIfNoName(): void {
    if (warned.name || !this.isConnected || this.label || this.hasLabel) return;
    warned.name = true;
    console.warn(
      'minnow-copy-button: this button has no text and no label, so it is called just "Copy". ' +
        'Add text, or a label that says what it copies ("Copy install command").',
      this,
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-copy-button': MinnowCopyButton;
  }
  interface HTMLElementEventMap {
    'minnow-copy': CustomEvent<MinnowCopyEventDetail>;
    'minnow-copy-error': CustomEvent<MinnowCopyErrorEventDetail>;
  }
}
