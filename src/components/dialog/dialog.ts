import { customElement, property } from 'lit/decorators.js';
import { MinnowDialogBase } from './dialog-base.js';

export type { MinnowDialogCloseEventDetail } from './dialog-base.js';

/**
 * A modal dialog. Implements the WAI-ARIA APG Dialog (Modal) pattern by wrapping a native
 * `<dialog>` opened with `showModal()`: the page behind is inert, Tab stays inside, and Escape
 * closes it. Follows Minnow's open contract; `show()` and `open` both open it modally.
 *
 * @summary Dialog. Spec: src/components/dialog/dialog.spec.md
 *
 * @attr {boolean} open - Whether it is open, always modally. Reflects. Setting it, `show()`, `hide()`, and `toggle()` fire no events.
 *
 * @slot heading - The visible title, usually an `h2`. Names the dialog.
 * @slot - The body. Scrolls when tall.
 * @slot footer - Actions, such as Cancel and Save.
 *
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - The user is about to close it (Escape, the close button, a backdrop click with `light-dismiss`, a `method="dialog"` form, or `requestClose()`). Cancelable, except for an Escape the browser won't let be cancelled. `detail: { open: false, returnValue }`.
 * @fires {CustomEvent<MinnowDialogCloseEventDetail>} minnow-close - The user closed it, and focus was restored. `detail: { open: false, returnValue }`.
 *
 * @csspart dialog - The native `<dialog>` box.
 * @csspart header - Holds the heading and the close button.
 * @csspart heading - Wraps the `heading` slot; the dialog's name.
 * @csspart close-button - The built-in close button.
 * @csspart body - Wraps the default slot; scrolls. While its content overflows, it is a Tab stop with a focus ring, so keyboard users can scroll it.
 * @csspart footer - Wraps the `footer` slot; hidden when empty.
 *
 * @cssprop --minnow-dialog-bg - Background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-dialog-fg - Text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-dialog-radius - Corners. Falls back to `--minnow-radius-popup`.
 * @cssprop --minnow-dialog-padding - Inner spacing at the edges. Falls back to `--minnow-space-6`.
 * @cssprop --minnow-dialog-gap - Space between the header, body, and footer. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-dialog-inline-size - Preferred width; never wider than the viewport minus `--minnow-space-4` on each side. Falls back to `--minnow-size-dialog`.
 * @cssprop --minnow-dialog-max-block-size - Tallest it gets before the body scrolls. Defaults to the viewport height minus `--minnow-space-6` on each side.
 * @cssprop --minnow-dialog-shadow - Elevation. Falls back to `--minnow-shadow-raised`; removed in forced colors.
 * @cssprop --minnow-dialog-backdrop - The backdrop color. Falls back to `--minnow-color-backdrop`.
 * @cssprop --minnow-dialog-border-color - Edge. Transparent by default; `CanvasText` in forced colors.
 * @cssprop --minnow-dialog-focus-ring-color - The focus outline of the close button and of a scrolling body. Falls back to `--minnow-focus-ring-color`.
 */
@customElement('minnow-dialog')
export class MinnowDialog extends MinnowDialogBase {
  /** A click on the backdrop closes it, as a user action (native `closedby="any"`). Reflects. */
  @property({ type: Boolean, reflect: true, attribute: 'light-dismiss' }) lightDismiss = false;

  protected override closedByValue(): 'any' | 'closerequest' {
    return this.lightDismiss ? 'any' : 'closerequest';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-dialog': MinnowDialog;
  }
}
