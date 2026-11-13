import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import type { Constructor } from './form-associated.js';
import { FormControlMixin, type FormControlInterface, type FormValue } from './form-control.js';

/**
 * Checked state for two-state form controls (Checkbox, Switch), on top of `FormControlMixin`
 * (src/internal/form-control.ts). Mirrors a native checkbox:
 *
 * - `checked` is the live state and has no attribute. `defaultChecked` reflects the `checked`
 *   attribute. Until the state is dirty (changed by the user or by script), `checked` follows
 *   `defaultChecked` at once; form reset restores it and clears the dirty flag.
 * - `required` and `value` (default `'on'`); the form gets `name=value` only while checked.
 * - Back/forward and autofill restore checkedness from the saved state (`'on'` / `'off'`).
 * - `:state(checked)` for styling (CLAUDE.md section 4).
 *
 * Subclasses:
 * - override `liveChecked()` when an inner native control holds the live state while it is
 *   rendered (Checkbox's input toggles before click listeners run);
 * - change `checked` for user toggles with the setter, which marks the state dirty.
 *
 * Built for Switch decision E (switch.spec.md) from the logic first written in checkbox.ts.
 */

/** Public and protected surface added by `CheckedStateMixin`, beyond `FormControlMixin`. */
export declare class CheckedStateInterface extends FormControlInterface {
  /** Live checked state. */
  checked: boolean;
  /** Initial checked state; reflects the `checked` attribute. */
  defaultChecked: boolean;
  /** Must be checked for the form to submit. */
  required: boolean;
  /** Value submitted with `name` while checked. */
  value: string;

  /** Restores checkedness from the saved state (`'on'` / `'off'`); `reason` is not needed. */
  formStateRestoreCallback(
    state: File | string | FormData | null,
    reason?: 'autocomplete' | 'restore',
  ): void;

  /** `checked` was set in code and has not been rendered yet. */
  protected checkedPendingRender: boolean;
  protected liveChecked(): boolean | null;
}

export function CheckedStateMixin<T extends Constructor<LitElement>>(
  Base: T,
): Constructor<CheckedStateInterface> & T {
  class CheckedState extends FormControlMixin(Base) {
    private checkedValue = false;
    private defaultCheckedValue = false;

    /**
     * Set once the live state has been changed by the user or by script. From then on, the
     * `checked` attribute no longer changes `checked` (native dirty checkedness flag).
     */
    private checkedDirty = false;

    /** `checked` was set in code and has not been rendered yet. */
    protected checkedPendingRender = false;

    /**
     * Live checked state. Starts from `defaultChecked`; has no attribute (the `checked`
     * attribute sets `defaultChecked`, as natively).
     */
    @property({ attribute: false })
    get checked(): boolean {
      const live = this.checkedPendingRender ? null : this.liveChecked();
      return live ?? this.checkedValue;
    }
    set checked(value: boolean) {
      const old = this.checked;
      this.checkedValue = Boolean(value);
      this.checkedDirty = true;
      this.checkedPendingRender = true;
      this.requestUpdate('checked', old);
      // Always render, even when the value equals what an inner control shows, so the pending
      // flag is cleared in updated() and the getter reads the live state again.
      this.requestUpdate();
      // Form value and validity are current at once, as natively (e.g. before requestSubmit()).
      this.syncFormState();
    }

    /**
     * Initial checked state, restored on form reset. Set by the `checked` attribute. Until the
     * state is dirty, `checked` follows it at once (native).
     */
    @property({ type: Boolean, attribute: 'checked', reflect: true })
    get defaultChecked(): boolean {
      return this.defaultCheckedValue;
    }
    set defaultChecked(value: boolean) {
      const old = this.defaultCheckedValue;
      this.defaultCheckedValue = Boolean(value);
      this.requestUpdate('defaultChecked', old);
      if (!this.checkedDirty) this.applyDefaultChecked();
    }

    /** Must be checked for the form to submit. */
    @property({ type: Boolean, reflect: true }) required = false;

    /** Value submitted with `name` when checked. */
    @property({ reflect: true }) value = 'on';

    /**
     * The live state held by an inner native control, or `null` to use the stored state.
     * Not consulted while a value set in code is waiting to render.
     */
    protected liveChecked(): boolean | null {
      return null;
    }

    /** @internal Form reset: back to `defaultChecked`, and the `checked` attribute applies again. */
    override formResetCallback(): void {
      this.checkedDirty = false;
      this.applyDefaultChecked();
    }

    /** @internal Back/forward and autofill restore the saved checkedness (native). */
    override formStateRestoreCallback(state: File | string | FormData | null): void {
      this.checked = state === 'on';
    }

    /** Submits `name=value` only when checked; the restore state records checkedness. */
    protected override formValue(): FormValue {
      return this.checked ? { value: this.value, state: 'on' } : { value: null, state: 'off' };
    }

    protected override updated(changed: PropertyValues<this>): void {
      this.checkedPendingRender = false;
      super.updated(changed);
      this.setCustomState('checked', this.checked);
    }

    /** Sets the live state to the default without marking it dirty (attribute change, reset). */
    private applyDefaultChecked(): void {
      const old = this.checked;
      this.checkedValue = this.defaultCheckedValue;
      this.checkedPendingRender = true;
      this.requestUpdate('checked', old);
      this.requestUpdate();
      this.syncFormState();
    }
  }

  return CheckedState as unknown as Constructor<CheckedStateInterface> & T;
}
