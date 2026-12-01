import { ReactiveElement } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/**
 * @internal
 * Package-internal notification from a radio to its parent group: a property changed, so the
 * group renders again. Not public API: dispatched on the parent only, without bubbling (as
 * Select's option, select.spec.md).
 */
export const RADIO_CHANGE_EVENT = 'minnow-internal-radio-change';

/** Tells the parent element that a radio changed. A module function, so the manifest analyzer records no event. */
function notifyParent(radio: MinnowRadio): void {
  radio.parentElement?.dispatchEvent(new Event(RADIO_CHANGE_EVENT));
}

/**
 * One radio of a `<minnow-radio-group>`. A data element: the group renders the native radio in its
 * own shadow root and shows this element (with its content) in that radio's label
 * (radio-group.spec.md decision B). It has no shadow root, styles, or behavior of its own. As
 * `defaultChecked` on a native radio, the `checked` attribute marks the default; the live state is
 * the group's `value` (decision C).
 *
 * @summary Radio, one option of a Radio Group. Spec: src/components/radio-group/radio-group.spec.md
 *
 * @slot - The radio's label, for markup; wins over the `label` attribute.
 *
 * @attr {string} value - What the form submits when this radio is checked.
 * @attr {boolean} checked - Checked at the start and after a form reset (the default). The live state is the group's `value`.
 * @attr {boolean} disabled - This radio can't be checked or focused; the arrow keys skip it.
 * @attr {string} label - The radio's label as plain text, when it has no content.
 * @attr {string} hint - A line under this radio's label that describes it.
 */
@customElement('minnow-radio')
export class MinnowRadio extends ReactiveElement {
  /** What the form submits when this radio is checked. */
  @property({ reflect: true }) value = '';

  /** Checked at the start and after a form reset (the default); the live state is the group's `value`. */
  @property({ type: Boolean, reflect: true }) checked = false;

  /** This radio can't be checked or focused; the arrow keys skip it. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** The radio's label as plain text, when it has no content (CLAUDE.md section 6, Labels). */
  @property() label?: string;

  /** A line under this radio's label that describes it (decision E). */
  @property() hint?: string;

  /** No shadow root: the content shows where the group puts this element (its radio's label). */
  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  protected override updated(): void {
    notifyParent(this);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-radio': MinnowRadio;
  }
}
