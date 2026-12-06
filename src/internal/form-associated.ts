import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import { isDisabledByFieldset } from './fieldset-disabled.js';

/**
 * Core form association for components whose native control lives in a shadow root and so
 * has no form owner (CLAUDE.md sections 5 and 6, "Forms"). Used by every form-associated
 * component: action controls (Button) directly, value controls through `FormControlMixin`
 * (src/internal/form-control.ts), which adds value and validation on top.
 *
 * Provides: `static formAssociated`, a protected `ElementInternals`, `disabled` and `name`
 * (both reflected), the owning `form`, disabled-by-fieldset handling, the form callbacks
 * (reset and restore are no-ops to override), suppression of clicks while disabled, and the
 * `:state(disabled)` custom state.
 *
 * It sets no form value: the element submits nothing unless a subclass calls
 * `internals.setFormValue` (Button does so only while it submits its form).
 */

// Mixin constructors must accept any arguments (TypeScript mixin pattern).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Constructor<T> = new (...args: any[]) => T;

/** Public and protected surface added by `FormAssociatedMixin`. */
export declare class FormAssociatedInterface {
  static formAssociated: boolean;

  /** Disables the control. */
  disabled: boolean;
  /** Form field name. */
  name: string;

  /** The owning form, or `null`. */
  get form(): HTMLFormElement | null;

  formDisabledCallback(disabled: boolean): void;
  formResetCallback(): void;
  formStateRestoreCallback(
    state: File | string | FormData | null,
    reason: 'autocomplete' | 'restore',
  ): void;

  protected readonly internals: ElementInternals;
  /** Disabled by its own `disabled` property or by an ancestor `<fieldset disabled>`. */
  protected get isDisabled(): boolean;
  protected setCustomState(name: string, on: boolean): void;
}

export function FormAssociatedMixin<T extends Constructor<LitElement>>(
  Base: T,
): Constructor<FormAssociatedInterface> & T {
  class FormAssociated extends Base {
    /** Form-associated, so the host takes part in its form (CLAUDE.md section 5). */
    static formAssociated = true;

    protected readonly internals: ElementInternals = this.attachInternals();

    /** Disabled by an ancestor `<fieldset disabled>`. Recomputed before each render. */
    private formDisabled = false;

    /** Disables the control: removes it from the tab order and blocks activation. */
    @property({ type: Boolean, reflect: true }) disabled = false;

    /**
     * Form field name. `useDefault`: the empty default is not reflected, so the host gets no
     * `name=""` nobody wrote (CLAUDE.md section 5, reflected properties).
     */
    @property({ reflect: true, useDefault: true }) name = '';

    override connectedCallback(): void {
      super.connectedCallback();
      // Capture phase on the host runs before listeners on slotted content and on the host.
      // Adding the same listener again on reconnection is a no-op.
      this.addEventListener('click', this.suppressClickWhenDisabled, { capture: true });
    }

    /** The owning form, or `null`. */
    get form(): HTMLFormElement | null {
      return this.internals.form;
    }

    protected get isDisabled(): boolean {
      return this.disabled || this.formDisabled;
    }

    /**
     * @internal Form-associated custom element callback. The argument also reflects the host's
     * own `disabled` attribute, so it is not stored; the fieldset state is recomputed from the
     * DOM in `willUpdate` (see src/internal/fieldset-disabled.ts).
     */
    formDisabledCallback(): void {
      this.requestUpdate();
    }

    /** @internal No-op; value controls override it to restore their default value. */
    formResetCallback(): void {}

    /** @internal No-op; value controls override it to restore a saved value. */
    formStateRestoreCallback(): void {}

    /** Adds or removes a custom state for `:state(...)` styling (CLAUDE.md section 4). */
    protected setCustomState(name: string, on: boolean): void {
      if (on) this.internals.states.add(name);
      else this.internals.states.delete(name);
    }

    protected override willUpdate(changed: PropertyValues<this>): void {
      super.willUpdate(changed);
      this.formDisabled = isDisabledByFieldset(this);
    }

    protected override updated(changed: PropertyValues<this>): void {
      super.updated(changed);
      this.setCustomState('disabled', this.isDisabled);
    }

    /** Clicks on slotted content or the host can reach listeners while disabled. Stop them. */
    private readonly suppressClickWhenDisabled = (event: MouseEvent): void => {
      if (!this.isDisabled) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
  }

  return FormAssociated as unknown as Constructor<FormAssociatedInterface> & T;
}
