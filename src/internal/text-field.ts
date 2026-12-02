import { LitElement, html, svg } from 'lit';
import type { PropertyValues, TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import type { Constructor } from './form-associated.js';
import type { FormControlInterface } from './form-control.js';

/**
 * The text field shared by Input, Spinbutton, Combobox, and Textarea (spinbutton.spec.md,
 * decision J; textarea.spec.md, decision A): the shared
 * properties (`readonly`, `required`, `placeholder`, `autocomplete`, `label`, `error`), which
 * slots have content, the user-invalid rule and the error message, the description (hint, then
 * error, then anything a tooltip added), Enter's implicit submission, and the field's pointer
 * handling. Styles: `text-field.styles.ts`.
 *
 * A component using it renders `[part="input"]` (the native field: an `<input>`, or Textarea's
 * `<textarea>`), `[part="field"]` with `@pointerdown=${this.handleFieldPointerdown}`,
 * `[part="hint"]`, and `this.renderError()`; a single-line field calls
 * `this.handleFieldEnter(event)` from its input's `keydown`; it sets `this.userValidity` after the
 * user commits a change. Extra description elements (Textarea's count) come from
 * `extraDescription()`, read between the hint and the error.
 */

/**
 * Marks a host whose field blocks implicit submission, as a native text or number field does
 * (HTML: a form submits on Enter with no submit button only when it has one such field).
 */
export const blocksImplicitSubmission = Symbol('minnow.blocksImplicitSubmission');

/** The error's icon, so the error isn't shown by color alone (WCAG 1.4.1). */
export const errorIcon = svg`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 4.75V8.5"/><path d="M8 11.1v.15"/></svg>`;

/** A string attribute that is removed, not written as `""`, when the property is empty. */
export const optionalString = {
  fromAttribute: (value: string | null): string => value ?? '',
  toAttribute: (value: string): string | null => (value === '' ? null : value),
};

/**
 * Runs `action` once `event` has reached every listener (a one-time `window` listener), unless a
 * listener cancelled it. When a listener stopped it, the window listener stays and discards the
 * next keydown, so `action` never runs for this one. For keys whose native action a shadow
 * control has to supply itself (Enter's implicit submission), so the page can still prevent it.
 */
export function whenKeyUnhandled(event: KeyboardEvent, action: () => void): void {
  window.addEventListener(
    'keydown',
    (reached) => {
      if (reached === event && !reached.defaultPrevented) action();
    },
    { once: true },
  );
}

/**
 * Clicks the form's default button (its first submit button, counting
 * `<minnow-button type="submit">`) unless it is disabled. Returns whether the form has one, so a
 * caller knows whether to fall back to its own rule.
 */
export function clickDefaultButton(form: HTMLFormElement): boolean {
  const owned = (el: Element) => (el as Element & { form?: HTMLFormElement | null }).form === form;
  const submitter = [
    ...form.ownerDocument.querySelectorAll<HTMLElement>(
      'button, input[type="submit" i], input[type="image" i], minnow-button',
    ),
  ].find((el) => {
    if (!owned(el)) return false;
    if (el instanceof HTMLButtonElement) return el.type === 'submit';
    if (el instanceof HTMLInputElement) return true;
    return el.getAttribute('type') === 'submit';
  });
  if (!submitter) return false;
  const disabled =
    (submitter as HTMLElement & { disabled?: boolean }).disabled === true ||
    submitter.matches(':disabled');
  // A <minnow-button> acts on clicks on its inner native button, not on its host (it forwards
  // nothing from the host), so click that one (found 2026-11-30).
  const target =
    submitter.localName === 'minnow-button'
      ? (submitter.shadowRoot?.querySelector<HTMLElement>('button') ?? submitter)
      : submitter;
  if (!disabled) target.click();
  return true;
}

/** Public and protected surface added by `TextFieldMixin`. */
export declare class TextFieldInterface {
  readOnly: boolean;
  required: boolean;
  placeholder: string;
  autocomplete: string;
  label?: string;
  hideLabel: boolean;
  hint?: string;
  error: string;
  get [blocksImplicitSubmission](): boolean;

  protected userValidity: boolean;
  protected hasLabel: boolean;
  protected hasHint: boolean;
  protected hasStart: boolean;
  protected hasEnd: boolean;
  protected get nativeField(): HTMLInputElement | HTMLTextAreaElement | null;
  protected get fieldInput(): HTMLInputElement | null;
  protected extraDescription(): Array<[HTMLElement | null, boolean]>;
  protected get shownError(): string;
  protected handleFieldEnter(event: KeyboardEvent): boolean;
  protected renderError(): TemplateResult;
  protected readonly handleFieldPointerdown: (event: PointerEvent) => void;
  protected readonly keepFocus: (event: PointerEvent) => void;
  protected readonly handleSlotChange: () => void;
}

export function TextFieldMixin<T extends Constructor<LitElement & FormControlInterface>>(
  Base: T,
): Constructor<TextFieldInterface> & T {
  class TextField extends Base {
    /** Focusable and submitted, but not editable; not validated. */
    @property({ type: Boolean, reflect: true, attribute: 'readonly' }) readOnly = false;

    /** The field must have a value for its form to submit. */
    @property({ type: Boolean, reflect: true }) required = false;

    /** Example text shown while empty. Never the field's name. */
    @property({ converter: optionalString, reflect: true }) placeholder = '';

    /** Autofill hint (`email`, `name`, `current-password`, ...). */
    @property({ converter: optionalString, reflect: true }) autocomplete = '';

    /**
     * The visible label as plain text; the `label` slot, for markup, wins over it (CLAUDE.md
     * section 6, Labels). It is the slot's fallback content, in the same `<label>`.
     */
    @property() label?: string;

    /**
     * The hint as plain text; the `hint` slot, for markup, wins over it (CLAUDE.md section 6,
     * Hints). It is the slot's fallback content, so it describes the control the same way.
     */
    @property() hint?: string;

    /** Hides the label visually; it stays the field's accessible name. */
    @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

    /** An author's error message: shown, read with the field, and the form won't submit. */
    @property({ converter: optionalString, reflect: true }) error = '';

    /**
     * @internal See `blocksImplicitSubmission`. True for a single-line field; Textarea returns
     * false, as a native `<textarea>` doesn't block implicit submission.
     */
    get [blocksImplicitSubmission](): boolean {
      return true;
    }

    /** Set once the user has committed a change or tried to submit (user-invalid rule). */
    protected userValidity = false;

    /** The author's own `setCustomValidity()` message; `error` wins over it. */
    private authorValidity = '';

    // Which slots have content, read from the light-DOM children in willUpdate (CLAUDE.md 5).
    protected hasLabel = false;
    protected hasHint = false;
    protected hasStart = false;
    protected hasEnd = false;

    override connectedCallback(): void {
      super.connectedCallback();
      // The same listener each time, so reconnecting doesn't add a second one.
      this.addEventListener('invalid', this.handleInvalid);
    }

    /** The native field (an `<input>` or a `<textarea>`), once rendered. */
    protected get nativeField(): HTMLInputElement | HTMLTextAreaElement | null {
      return (
        this.renderRoot?.querySelector<HTMLInputElement | HTMLTextAreaElement>('[part="input"]') ??
        null
      );
    }

    /** The single-line components' native `<input>` (Input, Spinbutton, Combobox), once rendered. */
    protected get fieldInput(): HTMLInputElement | null {
      const field = this.nativeField;
      return field instanceof HTMLInputElement ? field : null;
    }

    /**
     * Description elements read between the hint and the error, each with whether it is shown
     * now (Textarea's count). Every listed element is the component's own, so it is removed when
     * not shown; others (a tooltip's) are kept.
     */
    protected extraDescription(): Array<[HTMLElement | null, boolean]> {
      return [];
    }

    /** Sets a custom validation message; an `error` attribute, when set, wins. */
    override setCustomValidity(message: string): void {
      this.authorValidity = String(message);
      super.setCustomValidity(this.error || this.authorValidity);
    }

    /** @internal Form reset: the user-invalid state is cleared (the component resets its value). */
    override formResetCallback(): void {
      super.formResetCallback();
      this.userValidity = false;
    }

    protected override willUpdate(changed: PropertyValues<this>): void {
      super.willUpdate(changed);
      const slotted = (name: string) =>
        [...this.children].some((c) => c.getAttribute('slot') === name);
      this.hasLabel = slotted('label');
      this.hasHint = slotted('hint') || Boolean(this.hint);
      this.hasStart = slotted('start');
      this.hasEnd = slotted('end');
      if (changed.has('error')) super.setCustomValidity(this.error || this.authorValidity);
    }

    /** The message shown under the field: the author's `error`, or the browser's once user-invalid. */
    protected get shownError(): string {
      if (this.error) return this.error;
      if (!this.userValidity || this.isDisabled || this.readOnly) return '';
      return this.internals.validationMessage;
    }

    protected override updated(changed: PropertyValues<this>): void {
      // The mixin syncs value and validity first, so the error and aria-invalid read them current.
      super.updated(changed);
      const input = this.nativeField;
      if (!input) return;
      const message = this.shownError;
      const error = this.renderRoot.querySelector<HTMLElement>('[part="error"]');
      const errorText = this.renderRoot.querySelector<HTMLElement>('[part="error"] [data-text]');
      if (error && errorText && errorText.textContent !== message) {
        errorText.textContent = message;
        error.hidden = !message;
      }
      const invalid = message !== '';
      input.setAttribute('aria-invalid', String(invalid));
      // Chromium exposes a form-associated host as invalid from its validity before any
      // interaction (CLAUDE.md 5, form-associated hosts), so the host says 'false' until then.
      this.internals.ariaInvalid = String(invalid);
      this.setCustomState('user-invalid', invalid);
      this.syncDescription(input, error && message ? error : null);
    }

    /**
     * The field's description: the hint, then any extra description (Textarea's count), then
     * the error, then anything else (a tooltip added through the description controller), by
     * element reflection.
     */
    private syncDescription(
      input: HTMLInputElement | HTMLTextAreaElement,
      error: HTMLElement | null,
    ): void {
      const hint = this.renderRoot.querySelector<HTMLElement>('[part="hint"]');
      const extra = this.extraDescription();
      const ownAll = [
        hint,
        ...extra.map(([e]) => e),
        this.renderRoot.querySelector<HTMLElement>('[part="error"]'),
      ];
      const own = [
        this.hasHint ? hint : null,
        ...extra.map(([e, shown]) => (shown ? e : null)),
        error,
      ].filter((e): e is HTMLElement => e !== null);
      const others = (input.ariaDescribedByElements ?? []).filter(
        (e) => !ownAll.includes(e as HTMLElement),
      );
      const next = [...own, ...others];
      const current = input.ariaDescribedByElements ?? [];
      if (next.length !== current.length || next.some((e, i) => e !== current[i])) {
        input.ariaDescribedByElements = next.length ? next : null;
      }
    }

    private readonly handleInvalid = (): void => {
      if (this.userValidity) return;
      this.userValidity = true;
      this.requestUpdate();
    };

    protected readonly handleSlotChange = (): void => {
      this.requestUpdate();
    };

    /**
     * Enter on the field: implicit submission (a shadow field has no form owner), decided after
     * the event has reached every listener, so a page listener that cancels Enter
     * (`preventDefault`) or stops it keeps the form from submitting, as natively. Returns whether
     * the key was Enter.
     */
    protected handleFieldEnter(event: KeyboardEvent): boolean {
      if (event.key !== 'Enter' || event.isComposing || event.repeat) return false;
      whenKeyUnhandled(event, () => this.implicitSubmit());
      return true;
    }

    /**
     * HTML implicit submission: click the form's default button; with none, submit only when
     * this is the form's one field that blocks implicit submission.
     */
    private implicitSubmit(): void {
      const form = this.form;
      if (!form || clickDefaultButton(form)) return;
      const blocking = [...form.elements].filter(
        (el) =>
          (el as Partial<TextFieldInterface>)[blocksImplicitSubmission] === true ||
          (el instanceof HTMLInputElement &&
            /^(text|search|url|tel|email|password|date|month|week|time|datetime-local|number)$/.test(
              el.type,
            )),
      );
      if (blocking.length === 1) form.requestSubmit();
    }

    /** A click on the field's box (not on the input or a control in it) focuses the input. */
    protected readonly handleFieldPointerdown = (event: PointerEvent): void => {
      const input = this.nativeField;
      if (!input || this.isDisabled || event.button !== 0) return;
      const field = event.currentTarget as HTMLElement;
      const interactive = event
        .composedPath()
        .some(
          (node) =>
            node instanceof HTMLElement &&
            node !== field &&
            node.matches('input, button, a[href], select, textarea, [tabindex], [contenteditable]'),
        );
      if (interactive) return;
      event.preventDefault();
      input.focus();
    };

    /** A field button keeps focus in the field (it is not a Tab stop either). */
    protected readonly keepFocus = (event: PointerEvent): void => {
      if (event.button === 0 && this.shadowRoot?.activeElement === this.nativeField) {
        event.preventDefault();
      }
    };

    /** The error message: hidden until there is one; its text is set in `updated`. */
    protected renderError(): TemplateResult {
      return html`<div part="error" hidden>
        <span part="error-icon" aria-hidden="true">${errorIcon}</span><span data-text></span>
      </div>`;
    }
  }

  return TextField as unknown as Constructor<TextFieldInterface> & T;
}
