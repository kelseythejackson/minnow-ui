import { LitElement } from 'lit';
import type { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import type { Constructor } from './form-associated.js';
import type { FormControlInterface } from './form-control.js';
import { FieldMixin, optionalString, type FieldInterface } from './field.js';

export { errorIcon, optionalString } from './field.js';

/**
 * The text field shared by Input, Spinbutton, Combobox, and Textarea (spinbutton.spec.md,
 * decision J; textarea.spec.md, decision A), built on `FieldMixin` (src/internal/field.ts: label,
 * hint, `required`, `error`, the user-invalid rule, and the description). It adds `readonly`,
 * `placeholder`, `autocomplete`, the start and end slots, Enter's implicit submission, and the
 * field's pointer handling. Styles: `text-field.styles.ts`.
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
  // A <minnow-button> forwards a click on its host to its inner button, so it activates like a
  // native one.
  if (!disabled) submitter.click();
  return true;
}

/** Public and protected surface added by `TextFieldMixin`. */
export declare class TextFieldInterface extends FieldInterface {
  readOnly: boolean;
  placeholder: string;
  autocomplete: string;
  get [blocksImplicitSubmission](): boolean;

  protected hasStart: boolean;
  protected hasEnd: boolean;
  protected get nativeField(): HTMLInputElement | HTMLTextAreaElement | null;
  protected get fieldInput(): HTMLInputElement | null;
  protected handleFieldEnter(event: KeyboardEvent): boolean;
  protected readonly handleFieldPointerdown: (event: PointerEvent) => void;
  protected readonly keepFocus: (event: PointerEvent) => void;
}

export function TextFieldMixin<T extends Constructor<LitElement & FormControlInterface>>(
  Base: T,
): Constructor<TextFieldInterface> & T {
  class TextField extends FieldMixin(Base) {
    /** Focusable and submitted, but not editable; not validated. */
    @property({ type: Boolean, reflect: true, attribute: 'readonly' }) readOnly = false;

    /** Example text shown while empty. Never the field's name. */
    @property({ converter: optionalString, reflect: true }) placeholder = '';

    /** Autofill hint (`email`, `name`, `current-password`, ...). */
    @property({ converter: optionalString, reflect: true }) autocomplete = '';

    /**
     * @internal See `blocksImplicitSubmission`. True for a single-line field; Textarea returns
     * false, as a native `<textarea>` doesn't block implicit submission.
     */
    get [blocksImplicitSubmission](): boolean {
      return true;
    }

    // Which adornment slots have content, read from the light-DOM children in willUpdate
    // (CLAUDE.md 5). Label and hint: FieldMixin.
    protected hasStart = false;
    protected hasEnd = false;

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

    /** The native field carries the name, description, and `aria-invalid`. */
    protected override get describedControl(): HTMLElement | null {
      return this.nativeField;
    }

    /** A read-only field isn't validated, so it shows no browser message. */
    protected override get validationSuppressed(): boolean {
      return super.validationSuppressed || this.readOnly;
    }

    protected override willUpdate(changed: PropertyValues<this>): void {
      super.willUpdate(changed);
      const slotted = (name: string) =>
        [...this.children].some((c) => c.getAttribute('slot') === name);
      this.hasStart = slotted('start');
      this.hasEnd = slotted('end');
    }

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
  }

  return TextField as unknown as Constructor<TextFieldInterface> & T;
}
