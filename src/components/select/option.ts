import { LitElement, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/**
 * @internal
 * Package-internal notification from an option to its parent select (select.spec.md decision
 * B, Flagged risks: `slotchange` does not fire when an option's text or attributes change). Not
 * public API: dispatched on the parent only, without bubbling.
 */
export const OPTION_CHANGE_EVENT = 'minnow-internal-option-change';

/** @internal What changed: an option's selectedness was set, or anything else the parent displays. */
export interface OptionChangeDetail {
  option: MinnowOption;
  selectedSet: boolean;
}

/**
 * Tells the parent element that `option` changed. A module function, so the manifest analyzer
 * does not record this internal event (CLAUDE.md section 5, docs tooling row).
 */
function notifyParent(option: MinnowOption, selectedSet: boolean): void {
  option.parentElement?.dispatchEvent(
    new CustomEvent<OptionChangeDetail>(OPTION_CHANGE_EVENT, {
      detail: { option, selectedSet },
    }),
  );
}

/** @internal Text with ASCII whitespace stripped and collapsed, as the native option's text. */
export function optionText(option: Element): string {
  return (option.textContent ?? '').replace(/[\t\n\f\r ]+/g, ' ').trim();
}

/**
 * @internal
 * Package-internal selectedness setters for the parent select, so it can apply the native
 * selectedness rules without marking options dirty or notifying itself again.
 */
export const optionInternals = {
  setSelectedness(option: MinnowOption, value: boolean): void {
    option['selectedness'] = value;
  },
  resetToDefault(option: MinnowOption): void {
    option['selectedness'] = option.defaultSelected;
    option['dirtiness'] = false;
  },
};

/**
 * One option of a `<minnow-select>`. A data element: the select reads it and renders its own
 * option in its shadow root (select.spec.md decision B), so this element renders nothing.
 * Shared with Combobox later, so it has no parent name (decision C). Mirrors the native
 * `option`: the `selected` attribute is the default selection, `selected` is the live state.
 *
 * @summary Select option. Spec: src/components/select/select.spec.md
 *
 * @slot - The option's text, which is also its label.
 *
 * @attr {string} value - Value submitted when this option is selected. Without it, the text (whitespace collapsed) is the value.
 * @attr {boolean} selected - Default selection (`defaultSelected`), restored on form reset. The live state is the `selected` property.
 * @attr {boolean} disabled - The option cannot be chosen and is skipped by keyboard navigation and type-ahead.
 * @prop {string} value - Value submitted when this option is selected: the `value` attribute, else the text with whitespace collapsed. Setting it sets the attribute.
 * @prop {boolean} defaultSelected - Default selection, restored on form reset. Reflects to the `selected` attribute.
 * @prop {boolean} selected - Live selectedness. Setting it selects this option (and deselects the others) without firing events.
 * @prop {boolean} disabled - The option cannot be chosen and is skipped by keyboard navigation and type-ahead.
 */
@customElement('minnow-option')
export class MinnowOption extends LitElement {
  /** The option cannot be chosen and is skipped by keyboard navigation and type-ahead. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  private defaultSelectedValue = false;
  private selectedness = false;
  /** Set once the user or script has set `selected`; the attribute no longer applies then. */
  private dirtiness = false;

  /** Watches text and the `value` attribute, which the parent displays and submits. */
  private readonly observer = new MutationObserver(() => notifyParent(this, false));

  /** Default selection, restored on form reset. Reflects to the `selected` attribute. */
  @property({ type: Boolean, attribute: 'selected', reflect: true })
  get defaultSelected(): boolean {
    return this.defaultSelectedValue;
  }
  set defaultSelected(value: boolean) {
    const old = this.defaultSelectedValue;
    this.defaultSelectedValue = value;
    this.requestUpdate('defaultSelected', old);
    // Native: while not dirty, the attribute sets selectedness at once.
    if (!this.dirtiness && value !== old) {
      this.selectedness = value;
      notifyParent(this, true);
    }
  }

  /** Live selectedness. Setting it selects this option and deselects the others; no events. */
  get selected(): boolean {
    return this.selectedness;
  }
  set selected(value: boolean) {
    this.selectedness = Boolean(value);
    this.dirtiness = true;
    notifyParent(this, true);
  }

  /** The `value` attribute, else the text with whitespace collapsed. Setting sets the attribute. */
  get value(): string {
    return this.getAttribute('value') ?? optionText(this);
  }
  set value(value: string) {
    this.setAttribute('value', String(value));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.observer.observe(this, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'disabled'],
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  override render() {
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-option': MinnowOption;
  }
}
