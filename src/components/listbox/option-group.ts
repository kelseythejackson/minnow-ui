import { LitElement, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { OPTION_CHANGE_EVENT, type OptionChangeDetail } from '../select/option.js';

/**
 * @internal
 * Package-internal notification from a group to its parent listbox when its `label` or `disabled`
 * changes. Not public API: dispatched on the parent only, without bubbling. Options inside a group
 * notify the group (their parent element), which passes their notifications on as well.
 */
export const OPTION_GROUP_CHANGE_EVENT = 'minnow-internal-option-group-change';

/**
 * Tells the parent element that the group changed. A module function, so the manifest analyzer
 * does not record this internal event (CLAUDE.md section 5, docs tooling row).
 */
function notifyParent(group: MinnowOptionGroup): void {
  group.parentElement?.dispatchEvent(new CustomEvent(OPTION_GROUP_CHANGE_EVENT));
}

/**
 * A labelled group of `<minnow-option>` elements in a `<minnow-listbox>` (listbox.spec.md decision
 * G). A data element, like `minnow-option`: the listbox reads it and renders its own group, named
 * by its visible heading, in its shadow root, so this element renders nothing. Shared with
 * Select and Combobox later, so it has no parent name. Mirrors the native `optgroup`.
 *
 * @summary Option group. Spec: src/components/listbox/listbox.spec.md
 *
 * @slot - `minnow-option` elements.
 *
 * @attr {string} label - The group's visible heading and accessible name.
 * @attr {boolean} disabled - Every option in the group is disabled.
 */
@customElement('minnow-option-group')
export class MinnowOptionGroup extends LitElement {
  /** The group's visible heading and accessible name. */
  @property() label = '';

  /** Every option in the group is disabled. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** Options added to or removed from the group, which the listbox mirrors. */
  private readonly observer = new MutationObserver(() => notifyParent(this));

  constructor() {
    super();
    // Options notify their parent element, which is this group: pass it on to the listbox.
    this.addEventListener(OPTION_CHANGE_EVENT, ((event: CustomEvent<OptionChangeDetail>) => {
      if (event.target !== this) return;
      this.parentElement?.dispatchEvent(
        new CustomEvent<OptionChangeDetail>(OPTION_CHANGE_EVENT, { detail: event.detail }),
      );
    }) as EventListener);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.observer.observe(this, { childList: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  protected override updated(): void {
    notifyParent(this);
  }

  override render() {
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-option-group': MinnowOptionGroup;
  }
}
