import { LitElement, html, nothing } from 'lit';
import type { CSSResultGroup, PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';
import { enterModalLayer, leaveModalLayer } from '../../internal/modal-layer.js';
import { isTabbable } from '../../internal/focusable.js';
import { LocalizeController } from '../../internal/localize.js';
import { OpenContractMixin, type MinnowOpenEventDetail } from '../../internal/open-contract.js';
import { styles } from './dialog.styles.js';

/** Detail of a dialog's `minnow-before-close` and `minnow-close`. */
export interface MinnowDialogCloseEventDetail extends MinnowOpenEventDetail {
  /** The value of the button that closed it (from a `method="dialog"` form), or `''`. */
  returnValue: string;
}

/** Detail of a dialog's `minnow-before-close` and `minnow-close`. */
export interface MinnowDialogCloseEventDetail extends MinnowOpenEventDetail {
  /** The value of the button that closed it (from a `method="dialog"` form), or `''`. */
  returnValue: string;
}

/** Name warnings are logged once per page for each element type, not once per dialog. */
const warned = new Set<string>();

/**
 * Dispatches a close event. A module function, so the manifest analyzer doesn't record an
 * unnamed event (CLAUDE.md section 5, docs tooling); the events are documented with `@fires`.
 */
function dispatchClose(
  host: HTMLElement,
  type: 'minnow-before-close' | 'minnow-close',
  returnValue: string,
  cancelable: boolean,
): boolean {
  return host.dispatchEvent(
    new CustomEvent<MinnowDialogCloseEventDetail>(type, {
      detail: { open: false, returnValue },
      bubbles: true,
      composed: true,
      cancelable,
    }),
  );
}

/**
 * @internal The behavior `<minnow-dialog>` and `<minnow-alert-dialog>` share
 * (alert-dialog.spec.md decision A): a native `<dialog>` opened with `showModal()`, naming,
 * initial focus, user closes and their events, `method="dialog"` forms, removal, and the
 * scrolling body. Not registered and not exported from the package; each element documents its
 * own API. Subclasses adjust it through the protected hooks below.
 */
export class MinnowDialogBase extends OpenContractMixin(LitElement) {
  static override styles: CSSResultGroup = styles;

  /** Which closes the native dialog allows: `closerequest` (Escape), or `any` (also the backdrop). */
  protected closedByValue(): 'any' | 'closerequest' {
    return 'closerequest';
  }

  /** The native dialog's role when it isn't a plain dialog (`alertdialog`). */
  protected get dialogRole(): string | undefined {
    return undefined;
  }

  /** Whether the body (the default slot) is the dialog's description (`aria-describedby`). */
  protected get describedByBody(): boolean {
    return false;
  }

  /**
   * The element to focus on open, checked before the search for a slotted `autofocus` or first
   * tabbable control (dialog.spec.md decision F), or `null` for that search. Command Palette
   * returns its field (command-palette.spec.md, Focus rules).
   */
  protected initialFocusTarget(): HTMLElement | null {
    return null;
  }

  /** Slots searched for the first focusable control on open, in order (decision F). */
  protected get initialFocusSlots(): readonly string[] {
    return ['', 'footer'];
  }

  /**
   * How the native dialog is named: `aria-label`, or `aria-labelledby` an element in this shadow
   * root. Default: `label`, else the `heading` slot's wrapper. Command Palette names it from its
   * field's label (command-palette.spec.md decision D).
   */
  protected get dialogName(): { label?: string; labelledBy?: string } {
    if (this.label) return { label: this.label };
    return this.hasHeading ? { labelledBy: 'heading' } : {};
  }

  /**
   * What goes inside the native dialog, before the `toasts` slot. Default: the header (heading and
   * close button), the body, and the footer. A subclass that draws its own content (Command
   * Palette) keeps the base's `<dialog>`, its close handling, and the toasts slot.
   */
  protected renderContent(): unknown {
    return this.renderSections();
  }

  /** The dialog's name when it has no visible heading. */
  @property() label?: string;

  /** Name of the built-in close button. Default: the locale's `close` term ("Close" in English). */
  @property({ attribute: 'close-label' }) closeLabel?: string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** Hides the built-in close button, for dialogs whose own Cancel button is enough. Reflects. */
  @property({ type: Boolean, reflect: true, attribute: 'no-close-button' }) noCloseButton = false;

  /** The value of the button that last closed it (from a `method="dialog"` form), or `''`. */
  returnValue = '';

  /** Whether the `heading` and `footer` slots have content. */
  @state() private hasHeading = false;
  @state() private hasFooter = false;

  /**
   * Whether the body's content overflows it. A scrolling body with nothing focusable inside
   * can't be scrolled from the keyboard (WCAG 2.1.1, axe `scrollable-region-focusable`), so the
   * body joins the Tab order only while it scrolls (spec decision K).
   */
  @state() private bodyScrolls = false;

  /** Watches the body and its slotted children, whose sizes decide `bodyScrolls`. */
  private readonly resizeObserver =
    typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.measureBody());

  /** Set while the host is being removed, so that close isn't taken for a user close. */
  private closingForRemoval = false;

  /** The native dialog in the shadow root. */
  private get dialog(): HTMLDialogElement | null {
    return this.renderRoot?.querySelector('dialog') ?? null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('submit', this.handleSubmit);
    // Re-sync after a move: a dialog removed from the document leaves the top layer.
    this.requestUpdate();
    this.scheduleNameCheck();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('submit', this.handleSubmit);
    this.resizeObserver?.disconnect();
    leaveModalLayer(this);
    // A dialog removed from the document must leave the top layer; `open` stays true, so it
    // opens modally again if the host is put back.
    if (this.dialog?.open) {
      this.closingForRemoval = true;
      this.dialog.close();
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    // Open contract rule 1: `open` means modal. Setting it in code fires nothing (rule 3).
    const dialog = this.dialog;
    if (!dialog || !this.isConnected) return;
    if (this.open && !dialog.open) {
      dialog.showModal();
      this.observeBody();
      this.focusInitial();
    } else if (!this.open && dialog.open) dialog.close();
    // A page's toast region joins the topmost modal dialog through the `toasts` slot, or its
    // toasts would be inert (toast.spec.md decision E).
    if (dialog.open) enterModalLayer(this);
    else leaveModalLayer(this);
  }

  /** Observes the body and every element slotted into it, then measures. */
  private readonly observeBody = (): void => {
    const body = this.renderRoot.querySelector<HTMLElement>('[part="body"]');
    const slot = body?.querySelector('slot');
    if (!body || !slot || !this.resizeObserver) return;
    this.resizeObserver.disconnect();
    this.resizeObserver.observe(body);
    for (const child of slot.assignedElements()) this.resizeObserver.observe(child);
    this.measureBody();
  };

  private measureBody(): void {
    const body = this.renderRoot.querySelector<HTMLElement>('[part="body"]');
    if (!body) return;
    // One pixel of slack: fractional layout can leave scrollHeight a pixel over clientHeight.
    this.bodyScrolls = body.scrollHeight > body.clientHeight + 1;
  }

  /**
   * Initial focus (spec decision F): a slotted `autofocus` element, else the first tabbable
   * content (body, then footer), else the close button, else the dialog (the platform's
   * choice). The platform alone would focus the shadow close button before the slotted content.
   */
  private focusInitial(retry = false): void {
    const target = this.initialFocusTarget();
    if (target) {
      target.focus();
      if (this.focusIsInside(target)) return;
    }
    const candidates: Element[] = [];
    const auto = this.querySelector('[autofocus]');
    if (auto) candidates.push(auto);
    // Content in slot order: the default slot (children without a slot), then the footer.
    const inSlot = (name: string) =>
      [...this.children].filter((c) => (c.getAttribute('slot') ?? '') === name);
    for (const root of this.initialFocusSlots.flatMap(inSlot)) {
      for (const el of [root, ...root.querySelectorAll('*')]) {
        if (isTabbable(el)) candidates.push(el);
      }
    }
    const closeButton = this.renderRoot.querySelector<HTMLElement>('[part="close-button"]');
    if (closeButton) candidates.push(closeButton);

    for (const el of candidates) {
      (el as HTMLElement).focus({ preventScroll: false });
      if (this.focusIsInside(el)) return;
    }
    // Nothing took focus. A candidate may be a component that hasn't rendered its inner control
    // yet (a minnow-button inserted in the same task as the dialog was opened; found in Alert
    // Dialog's Stage 6). Wait for those to render and try once more, unless focus has moved on
    // from the platform's choice (the dialog itself) in the meantime.
    if (retry) return;
    const pending: Promise<unknown>[] = [];
    for (const el of candidates) {
      const lit = el as Partial<{ hasUpdated: boolean; updateComplete: Promise<unknown> }>;
      if (lit.hasUpdated === false && lit.updateComplete) pending.push(lit.updateComplete);
    }
    if (pending.length === 0) return;
    void Promise.all(pending).then(() => {
      const dialog = this.dialog;
      if (!this.open || !dialog?.open) return;
      const inShadow = this.renderRoot instanceof ShadowRoot ? this.renderRoot.activeElement : null;
      const onDialog = inShadow === dialog;
      const nowhere = document.activeElement === null || document.activeElement === document.body;
      if (onDialog || nowhere) this.focusInitial(true);
    });
  }

  /** Whether focus is on `el` or inside it (including its shadow root). */
  private focusIsInside(el: Element): boolean {
    let active = document.activeElement;
    while (active) {
      if (active === el) return true;
      active = active.shadowRoot?.activeElement ?? null;
    }
    // Shadow-root targets (the close button) are compared through this host's root.
    return this.renderRoot instanceof ShadowRoot && this.renderRoot.activeElement === el;
  }

  /**
   * Closes the dialog as if the user asked: `minnow-before-close` (cancelable), then
   * `minnow-close`. For an author's own Cancel button. Mirrors native `requestClose()`.
   * Does nothing while closed.
   *
   * @param returnValue - Becomes `returnValue` and the events' `detail.returnValue`. Default `''`.
   */
  requestClose(returnValue?: string): void {
    this.userClose(returnValue ?? '', true);
  }

  /**
   * A close the user asked for: the close button, `requestClose()`, a `method="dialog"` form,
   * Escape, or a backdrop click. `cancelable` is false only when the browser's own `cancel`
   * event can't be canceled (open contract misfit, rule 4).
   */
  private userClose(returnValue: string, cancelable: boolean): void {
    if (!this.open) return;
    if (!dispatchClose(this, 'minnow-before-close', returnValue, cancelable)) return;
    this.returnValue = returnValue;
    this.open = false;
    // Render now: the native close() restores focus to the invoker in the same turn, so
    // minnow-close listeners see the dialog closed and focus back.
    this.performUpdate();
    dispatchClose(this, 'minnow-close', returnValue, false);
  }

  /** Escape, or a backdrop click with `light-dismiss`, asks to close: the native `cancel`. */
  private readonly handleCancel = (event: Event): void => {
    // Take over the close, so it runs through the same path as every other user close.
    if (event.cancelable) event.preventDefault();
    this.userClose('', event.cancelable);
    // The browser wouldn't let the close be canceled: it closes the dialog itself, and
    // handleClose keeps `open` in step if a listener tried to keep it open.
  };

  /** The native `close` event, queued after any close; keeps `open` in step. */
  private readonly handleClose = (): void => {
    if (this.closingForRemoval) {
      this.closingForRemoval = false;
      return;
    }
    if (!this.open) return;
    // Closed by the browser without going through userClose (a non-cancelable close request
    // that a minnow-before-close listener tried to cancel).
    this.returnValue = this.dialog?.returnValue ?? '';
    this.open = false;
    dispatchClose(this, 'minnow-close', this.returnValue, false);
  };

  /**
   * A slotted `<form method="dialog">` can't reach the shadow <dialog> (its nearest ancestor
   * dialog is looked up in its own tree), so the host closes on its behalf, with the
   * submitter's value as `returnValue`, as a native dialog does (spec decision E).
   */
  private readonly handleSubmit = (event: SubmitEvent): void => {
    const form = event.target as HTMLFormElement;
    const submitter = event.submitter as HTMLButtonElement | HTMLInputElement | null;
    const method = submitter?.getAttribute('formmethod') ?? form.getAttribute('method') ?? '';
    if (method.toLowerCase() !== 'dialog') return;
    event.preventDefault();
    this.userClose(submitter?.value ?? '', true);
  };

  /**
   * Whether the `heading` and `footer` slots have content, read from the light-DOM children
   * before every render. `slotchange` alone comes too late: it fires after the first render, so
   * a dialog inserted and opened in the same task rendered its footer `hidden` (its controls
   * couldn't take initial focus) and had no name yet (found in Alert Dialog's Stage 6).
   */
  private readSlotContent(): void {
    const has = (name: string) => [...this.children].some((c) => c.slot === name);
    this.hasHeading = has('heading');
    this.hasFooter = has('footer');
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    this.readSlotContent();
  }

  /** Content added to or removed from a slot later: render again, which re-reads it. */
  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
  };

  /** Checks the name after parsing, or a task after connecting. */
  private scheduleNameCheck(): void {
    if (warned.has(this.localName)) return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.warnIfNoName(), { once: true });
    } else {
      setTimeout(() => this.warnIfNoName());
    }
  }

  private warnIfNoName(): void {
    const name = this.dialogName;
    if (warned.has(this.localName) || !this.isConnected || name.label || name.labelledBy) return;
    warned.add(this.localName);
    console.warn(
      `${this.localName}: this dialog has no name.` +
        ' Put a heading in the "heading" slot, or set ' +
        'label, so screen readers announce what the dialog is for.',
      this,
    );
  }

  override render() {
    // The header and footer are divs: a <header> or <footer> here is exposed as a page-level
    // banner / contentinfo landmark (measured in Chromium), which would clutter landmark lists.
    // The name: the heading slot's wrapper (same shadow root), or `label` when there is no
    // visible heading (spec decision B). closedby: Escape always; the backdrop only when the
    // subclass allows it (Dialog's light-dismiss, decision D).
    const name = this.dialogName;
    return html`
      <dialog
        part="dialog"
        aria-labelledby=${name.labelledBy ?? nothing}
        aria-label=${name.label || nothing}
        aria-describedby=${this.describedByBody ? 'body' : nothing}
        role=${this.dialogRole ?? nothing}
        closedby=${this.closedByValue()}
        @cancel=${this.handleCancel}
        @close=${this.handleClose}
      >
        ${this.renderContent()}
        <slot name="toasts"></slot>
      </dialog>
    `;
  }

  /** Dialog's own content: the header, the body, and the footer. */
  private renderSections() {
    return html`
      <div part="header" ?hidden=${!this.hasHeading && this.noCloseButton}>
        <div part="heading" id="heading">
          <slot name="heading" @slotchange=${this.handleSlotChange}></slot>
        </div>
        ${
          this.noCloseButton
            ? nothing
            : html`<button
                part="close-button"
                type="button"
                aria-label=${this.closeLabel ?? this.localize.term('close')}
                @click=${() => this.userClose('', true)}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  focusable="false"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="round"
                >
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>`
        }
      </div>
      <div part="body" id="body" tabindex=${this.bodyScrolls ? '0' : nothing}>
        <slot @slotchange=${this.observeBody}></slot>
      </div>
      <div part="footer" ?hidden=${!this.hasFooter}>
        <slot name="footer" @slotchange=${this.handleSlotChange}></slot>
      </div>
    `;
  }
}
