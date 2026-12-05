import { LitElement, html, svg } from 'lit';
import type { PropertyValues, TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import type { Constructor } from './form-associated.js';
import type { FormControlInterface } from './form-control.js';

/**
 * The field around a form control, shared by the text fields (through `TextFieldMixin`,
 * src/internal/text-field.ts) and File Upload (file-upload.spec.md, decision D): the shared
 * properties (`required`, `label`, `hint`, `hide-label`, `error`), which label and hint slots
 * have content, the user-invalid rule and the error message, and the control's description
 * (hint, then any extra description, then the error, then anything a tooltip added).
 *
 * A component using it renders `[part="hint"]` and `this.renderError()`, and returns the element
 * that carries the field's name, description, and `aria-invalid` from `describedControl` (a text
 * field's native input; File Upload's button). It sets `this.userValidity` after the user commits
 * a change. Extra description elements (Textarea's count, File Upload's selection) come from
 * `extraDescription()`, read between the hint and the error.
 */

/** The error's icon, so the error isn't shown by color alone (WCAG 1.4.1). */
export const errorIcon = svg`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 4.75V8.5"/><path d="M8 11.1v.15"/></svg>`;

/** A string attribute that is removed, not written as `""`, when the property is empty. */
export const optionalString = {
  fromAttribute: (value: string | null): string => value ?? '',
  toAttribute: (value: string): string | null => (value === '' ? null : value),
};

/** Public and protected surface added by `FieldMixin`. */
export declare class FieldInterface {
  required: boolean;
  label?: string;
  hideLabel: boolean;
  hint?: string;
  error: string;

  protected userValidity: boolean;
  protected hasLabel: boolean;
  protected hasHint: boolean;
  protected get describedControl(): HTMLElement | null;
  protected get validationSuppressed(): boolean;
  protected extraDescription(): Array<[HTMLElement | null, boolean]>;
  protected get shownError(): string;
  protected renderError(): TemplateResult;
  protected readonly handleSlotChange: () => void;
}

export function FieldMixin<T extends Constructor<LitElement & FormControlInterface>>(
  Base: T,
): Constructor<FieldInterface> & T {
  class Field extends Base {
    /** The control must have a value for its form to submit. */
    @property({ type: Boolean, reflect: true }) required = false;

    /**
     * The visible label as plain text; the `label` slot, for markup, wins over it (CLAUDE.md
     * section 6, Labels). It is the slot's fallback content, in the same element.
     */
    @property() label?: string;

    /**
     * The hint as plain text; the `hint` slot, for markup, wins over it (CLAUDE.md section 6,
     * Hints). It is the slot's fallback content, so it describes the control the same way.
     */
    @property() hint?: string;

    /** Hides the label visually; it stays the control's accessible name. */
    @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

    /** An author's error message: shown, read with the control, and the form won't submit. */
    @property({ converter: optionalString, reflect: true }) error = '';

    /** Set once the user has committed a change or tried to submit (user-invalid rule). */
    protected userValidity = false;

    /** The author's own `setCustomValidity()` message; `error` wins over it. */
    private authorValidity = '';

    // Which slots have content, read from the light-DOM children in willUpdate (CLAUDE.md 5).
    protected hasLabel = false;
    protected hasHint = false;

    override connectedCallback(): void {
      super.connectedCallback();
      // The same listener each time, so reconnecting doesn't add a second one.
      this.addEventListener('invalid', this.handleInvalid);
    }

    /** The element that carries the name, description, and `aria-invalid`, once rendered. */
    protected get describedControl(): HTMLElement | null {
      return null;
    }

    /** No browser message is shown while true (disabled; a text field adds read-only). */
    protected get validationSuppressed(): boolean {
      return this.isDisabled;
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
      if (changed.has('error')) super.setCustomValidity(this.error || this.authorValidity);
    }

    /** The message shown: the author's `error`, or the browser's once user-invalid. */
    protected get shownError(): string {
      if (this.error) return this.error;
      if (!this.userValidity || this.validationSuppressed) return '';
      return this.internals.validationMessage;
    }

    protected override updated(changed: PropertyValues<this>): void {
      // The form mixin syncs value and validity first, so the error and aria-invalid read them
      // current.
      super.updated(changed);
      const control = this.describedControl;
      if (!control) return;
      const message = this.shownError;
      const error = this.renderRoot.querySelector<HTMLElement>('[part="error"]');
      const errorText = this.renderRoot.querySelector<HTMLElement>('[part="error"] [data-text]');
      if (error && errorText && errorText.textContent !== message) {
        errorText.textContent = message;
        error.hidden = !message;
      }
      const invalid = message !== '';
      control.setAttribute('aria-invalid', String(invalid));
      // Chromium exposes a form-associated host as invalid from its validity before any
      // interaction (CLAUDE.md 5, form-associated hosts), so the host says 'false' until then.
      this.internals.ariaInvalid = String(invalid);
      this.setCustomState('user-invalid', invalid);
      this.syncDescription(control, error && message ? error : null);
    }

    /**
     * The control's description: the hint, then any extra description, then the error, then
     * anything else (a tooltip added through the description controller), by element reflection.
     */
    private syncDescription(control: HTMLElement, error: HTMLElement | null): void {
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
      const others = (control.ariaDescribedByElements ?? []).filter(
        (e) => !ownAll.includes(e as HTMLElement),
      );
      const next = [...own, ...others];
      const current = control.ariaDescribedByElements ?? [];
      if (next.length !== current.length || next.some((e, i) => e !== current[i])) {
        control.ariaDescribedByElements = next.length ? next : null;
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

    /** The error message: hidden until there is one; its text is set in `updated`. */
    protected renderError(): TemplateResult {
      return html`<div part="error" hidden>
        <span part="error-icon" aria-hidden="true">${errorIcon}</span><span data-text></span>
      </div>`;
    }
  }

  return Field as unknown as Constructor<FieldInterface> & T;
}
