import { LitElement } from 'lit';
import type { PropertyValues } from 'lit';
import {
  FormAssociatedMixin,
  type Constructor,
  type FormAssociatedInterface,
} from './form-associated.js';

/**
 * Value and validation for form controls (Checkbox, Switch, and later value-bearing
 * controls), on top of `FormAssociatedMixin` (src/internal/form-associated.ts). Mirrors the
 * native validation API (`validity`, `checkValidity()`, `setCustomValidity()`, ...) and keeps
 * the form value and validity in `ElementInternals` current.
 *
 * Subclasses:
 * - override `formValue()` to return what the form submits;
 * - override `validationTarget()` to return the inner native control after copying the
 *   host's validation-relevant state onto it, so its localized validity is mirrored;
 * - optionally override `validationAnchor()` to point the browser's validation message at
 *   another element (default: the validation target), e.g. the host when the target is hidden;
 * - override `formResetCallback()` / `formStateRestoreCallback()` to reset or restore value;
 * - call `syncFormState()` whenever value or validity may have changed outside an update.
 */

/** Value and restore state passed to `ElementInternals.setFormValue`. */
export interface FormValue {
  value: File | string | FormData | null;
  state?: File | string | FormData | null;
}

/** A native control whose constraint validation the host mirrors. */
export type ValidationTarget = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Public and protected surface added by `FormControlMixin`, beyond the core. */
export declare class FormControlInterface extends FormAssociatedInterface {
  /** `<label>` elements associated with the control. */
  get labels(): NodeList;
  /** The control's validity state. */
  get validity(): ValidityState;
  /** The browser's validation message, or `''` when valid. */
  get validationMessage(): string;
  /** Whether the control takes part in constraint validation. */
  get willValidate(): boolean;
  /** Returns `true` if valid; otherwise fires `invalid` and returns `false`. */
  checkValidity(): boolean;
  /** Like `checkValidity()`, and also shows the browser's validation message. */
  reportValidity(): boolean;
  /** Sets a custom validation message; an empty string clears it. */
  setCustomValidity(message: string): void;

  protected formValue(): FormValue;
  protected validationTarget(): ValidationTarget | null;
  protected validationAnchor(target: ValidationTarget): HTMLElement;
  protected syncFormState(): void;
}

export function FormControlMixin<T extends Constructor<LitElement>>(
  Base: T,
): Constructor<FormControlInterface> & T {
  class FormControl extends FormAssociatedMixin(Base) {
    private customValidityMessage = '';

    /** `<label>` elements associated with the control. */
    get labels(): NodeList {
      return this.internals.labels;
    }

    /** The control's validity state, current even right after a property change. */
    get validity(): ValidityState {
      this.syncFormState();
      return this.internals.validity;
    }

    /** The browser's validation message, or `''` when valid. */
    get validationMessage(): string {
      this.syncFormState();
      return this.internals.validationMessage;
    }

    /** Whether the control takes part in constraint validation (`false` while disabled). */
    get willValidate(): boolean {
      return this.internals.willValidate;
    }

    /** Returns `true` if valid; otherwise fires `invalid` on the host and returns `false`. */
    checkValidity(): boolean {
      this.syncFormState();
      return this.internals.checkValidity();
    }

    /** Like `checkValidity()`, and also shows the browser's validation message. */
    reportValidity(): boolean {
      this.syncFormState();
      return this.internals.reportValidity();
    }

    /** Sets a custom validation message (`customError`); an empty string clears it. */
    setCustomValidity(message: string): void {
      this.customValidityMessage = String(message);
      this.syncFormState();
    }

    /** What the form submits. Default: nothing. */
    protected formValue(): FormValue {
      return { value: null };
    }

    /** The inner native control to mirror validity from, or `null` for no validation. */
    protected validationTarget(): ValidationTarget | null {
      return null;
    }

    /**
     * The element the browser's validation message points at: the host itself or any
     * shadow-including descendant (`ElementInternals.setValidity()`). Defaults to the
     * validation target.
     */
    protected validationAnchor(target: ValidationTarget): HTMLElement {
      return target;
    }

    /**
     * Pushes the current value and validity to `ElementInternals`. Runs after every update and
     * before any validity read, so validity is current even right after a property change.
     */
    protected syncFormState(): void {
      const { value, state } = this.formValue();
      this.internals.setFormValue(value, state);

      const target = this.validationTarget();
      if (!target) return;
      target.setCustomValidity(this.customValidityMessage);
      // A disabled target is barred from validation and has no message, and setValidity()
      // throws when flags are set without one. The host is disabled too, so it is barred.
      if (!target.willValidate || target.validity.valid) {
        this.internals.setValidity({});
      } else {
        this.internals.setValidity(
          target.validity,
          target.validationMessage,
          this.validationAnchor(target),
        );
      }
    }

    protected override updated(changed: PropertyValues<this>): void {
      super.updated(changed);
      this.syncFormState();
    }
  }

  return FormControl as unknown as Constructor<FormControlInterface> & T;
}
