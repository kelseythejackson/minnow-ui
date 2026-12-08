import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import type { Constructor } from './form-associated.js';

/**
 * The open contract (disclosure.spec.md, "Open contract", decisions E–I), established by
 * Disclosure and reused by Accordion, Dialog, Tooltip, Select, Menu Button, and Combobox.
 * Only what Disclosure uses is here; later components add their own parts (for example
 * Dialog's modal `show()`).
 *
 * - Rule 1: `open` property and attribute, default `false`, reflects.
 * - Rules 2–4: user actions go through `requestOpen()`, which fires the cancelable
 *   `minnow-before-open` / `minnow-before-close`, applies and renders the change, then fires
 *   `minnow-open` / `minnow-close`, all synchronously. Setting `open` in code or calling the
 *   methods fires nothing (CLAUDE.md section 6).
 * - Rule 6: `show()`, `hide()`, `toggle(force?)`, equal to setting `open`.
 * - Rule 5 (focus on close) depends on each component's content and target, so each component
 *   implements it.
 */

/** Detail of the open-contract events: the state applied (or about to be applied). */
export interface MinnowOpenEventDetail {
  open: boolean;
}

/** Public and protected surface added by `OpenContractMixin`. */
export declare class OpenContractInterface {
  /** Whether the content is shown. Reflects to the `open` attribute. */
  open: boolean;
  /** Opens without firing events. */
  show(): void;
  /** Closes without firing events. */
  hide(): void;
  /** Toggles, or sets to `force` when given, without firing events. Returns the new state. */
  toggle(force?: boolean): boolean;

  /**
   * Applies a change requested by the user. Returns `false` if a `minnow-before-*` listener
   * cancelled it or the state is already `next`. `cancelable: false` makes the before-event
   * non-cancelable (Tooltip's Escape dismissal, tooltip.spec.md decision G). `afterApply`, if
   * given, runs after the change is applied and rendered and before `minnow-open` /
   * `minnow-close` (Select commits its value there, select.spec.md decision O).
   */
  protected requestOpen(next: boolean, cancelable?: boolean, afterApply?: () => void): boolean;
}

/**
 * Dispatches an open-contract event. A module function, not a class method, so the manifest
 * analyzer does not record an unnamed event; each component documents its events with `@fires`.
 * Exported for Accordion, whose items fire `minnow-close` when a sibling's open closes them
 * (accordion.spec.md decision C), and for Popover, whose detail adds `cause` through `extra`
 * (popover.spec.md decision F).
 */
export function dispatchOpenEvent(
  host: HTMLElement,
  type: 'minnow-before-open' | 'minnow-before-close' | 'minnow-open' | 'minnow-close',
  open: boolean,
  cancelable: boolean,
  extra?: Record<string, unknown>,
): boolean {
  const detail: MinnowOpenEventDetail = { ...extra, open };
  return host.dispatchEvent(
    new CustomEvent<MinnowOpenEventDetail>(type, {
      detail,
      bubbles: true,
      composed: true,
      cancelable,
    }),
  );
}

export function OpenContractMixin<T extends Constructor<LitElement>>(
  Base: T,
): Constructor<OpenContractInterface> & T {
  class OpenContract extends Base {
    /** Whether the content is shown. Reflects to the `open` attribute. */
    @property({ type: Boolean, reflect: true }) open = false;

    /** Opens without firing events. */
    show(): void {
      this.open = true;
    }

    /** Closes without firing events. */
    hide(): void {
      this.open = false;
    }

    /** Toggles, or sets to `force` when given, without firing events. Returns the new state. */
    toggle(force?: boolean): boolean {
      this.open = force ?? !this.open;
      return this.open;
    }

    protected requestOpen(next: boolean, cancelable = true, afterApply?: () => void): boolean {
      if (next === this.open) return false;
      const proceed = dispatchOpenEvent(
        this,
        next ? 'minnow-before-open' : 'minnow-before-close',
        next,
        cancelable,
      );
      if (!proceed) return false;
      this.open = next;
      // Render now, so `minnow-open` / `minnow-close` listeners see the new state applied
      // (content visible, aria-expanded updated) in the same turn as the user action.
      this.performUpdate();
      afterApply?.();
      dispatchOpenEvent(this, next ? 'minnow-open' : 'minnow-close', next, false);
      return true;
    }
  }

  return OpenContract as unknown as Constructor<OpenContractInterface> & T;
}
