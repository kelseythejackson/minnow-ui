import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import { OpenContractMixin } from '../../internal/open-contract.js';
import { hideAnchored, showAnchored, anchoredPopupStyles } from '../../internal/anchored-popup.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { TypeAhead } from '../../internal/type-ahead.js';
import {
  edgeEnabledIndex,
  nextEnabledIndex,
  pageIndex,
  scrollOptionIntoView,
} from '../../internal/listbox-model.js';
import {
  MinnowOption,
  OPTION_CHANGE_EVENT,
  optionInternals,
  optionText,
  type OptionChangeDetail,
} from './option.js';
import {
  toolbarItem,
  type ToolbarContext,
  type ToolbarItemHandle,
} from '../../internal/toolbar-item.js';
import { styles } from './select.styles.js';

export { MinnowOption };

/**
 * Dispatches the native-shaped value events after a user commit (spec, decision G): `input`
 * crosses shadow roots, `change` does not. A module function, as for the other components.
 */
function dispatchValueEvents(host: HTMLElement): void {
  host.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  host.dispatchEvent(new Event('change', { bubbles: true }));
}

/** The options of a select: its `minnow-option` children, in tree order. */
function optionsOf(host: Element): MinnowOption[] {
  return Array.from(host.children).filter((c): c is MinnowOption => c instanceof MinnowOption);
}

/**
 * A select-only combobox: shows the chosen option and opens a list to choose another. Takes
 * part in forms. Implements the WAI-ARIA APG Combobox pattern (select-only variant) with the
 * combobox, its label, the listbox, and the options all in the shadow root, linked by
 * same-tree IDs (select.spec.md, Semantics placement decision).
 *
 * @summary Select. Spec: src/components/select/select.spec.md
 *
 * @slot - `minnow-option` elements. Data only: hidden and mirrored into the list. Other content is ignored.
 * @slot label - Visible label, for markup; wins over the `label` attribute. Names the select and its list; clicking it focuses the select without opening it.
 *
 * @attr {boolean} open - Whether the list is shown. Reflects. Stays `false` while disabled.
 * @attr {boolean} disabled - Disables the select: removes it from the tab order, blocks opening, and leaves it out of the form data and validation.
 * @attr {boolean} required - An option other than the placeholder (a first option with an empty value) must be selected for the form to submit.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the select's accessible name.
 * @prop {string} value - The value of the selected option, or `''`. Setting it selects the first option with that value; a value no option has selects nothing.
 * @prop {boolean} open - Whether the list is shown. Reflects. Stays `false` while disabled.
 * @prop {boolean} disabled - Disables the select: removes it from the tab order, blocks opening, and leaves it out of the form data and validation.
 * @prop {boolean} required - An option other than the placeholder must be selected for the form to submit.
 * @prop {string} name - Form field name. Nothing is submitted while it is empty.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`. Use the `form` attribute to associate with a form by ID.
 * @prop {NodeList} labels - `<label>` elements associated with the select (for example `<label for>`).
 * @prop {ValidityState} validity - The select's validity state.
 * @prop {string} validationMessage - The browser's validation message, or `''` when valid.
 * @prop {boolean} willValidate - Whether the select takes part in constraint validation (`false` while disabled).
 *
 * @fires {Event} input - The user committed a different option. Native-shaped `Event` (bubbles, composed).
 * @fires {Event} change - The user committed a different option, after `input`. Native-shaped `Event` (bubbles, not composed).
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - The user is about to open the list. Cancelable. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - The user is about to close the list. Cancelable, except when focus is leaving (Tab or focus loss). `detail: { open: false }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The user opened the list; it is shown with the active option in view. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The user closed the list; after `input` and `change` when a commit changed the value. `detail: { open: false }`.
 *
 * @csspart base - Root; wraps the label, the combobox, and the list.
 * @csspart label - The visible label (`<label>` around the `label` slot). Hidden when the slot is empty.
 * @csspart trigger - The combobox: shows the value and the icon; carries the focus outline.
 * @csspart value - Text of the selected option.
 * @csspart icon - The open indicator (chevron).
 * @csspart listbox - The list of options, shown in the top layer next to the combobox.
 * @csspart option - Each option. Also `option-active` (the active option while the list is open), `option-selected` (the current value; shows a check mark), and `option-disabled`.
 *
 * @cssprop --minnow-select-bg - Combobox background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-select-fg - Combobox, label, and list text, and the icon. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-select-border-color - Combobox border (3:1 against the page). Falls back to `--minnow-color-border`.
 * @cssprop --minnow-select-border-color-hover - Combobox border on hover and while open; hovered option outline. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-select-border-width - Combobox and list border width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-select-radius - Combobox corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-select-padding-inline - Combobox and option inline padding. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-select-padding-block - Combobox and option block padding. Falls back to `--minnow-space-1` for the combobox (`--minnow-size-control-min` sets its height) and `--minnow-space-2` for options.
 * @cssprop --minnow-select-gap - Space between label and combobox, and between value and icon. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-select-min-size - Minimum block size of the combobox and each option. The combobox falls back to `--minnow-size-control-min` (40px), each option to `--minnow-target-size-min` (24×24 CSS px target).
 * @cssprop --minnow-select-icon-size - Icon size. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-select-bg-disabled - Combobox background when disabled. Falls back to `--minnow-color-disabled-bg`.
 * @cssprop --minnow-select-fg-disabled - Combobox text, border, and icon, and the label, when disabled; disabled option text. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-select-listbox-bg - List background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-select-listbox-border-color - List border; CanvasText in forced colors. Falls back to `--minnow-color-border-subtle`.
 * @cssprop --minnow-select-listbox-radius - List corners. Falls back to `--minnow-radius-popup`.
 * @cssprop --minnow-select-listbox-padding - Space between the list edge and the options. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-select-listbox-shadow - List elevation; none in forced colors. Falls back to `--minnow-shadow-raised`.
 * @cssprop --minnow-select-listbox-max-block-size - List height before it scrolls; never taller than the space available. Falls back to `--minnow-popup-max-block-size`.
 * @cssprop --minnow-select-listbox-offset - Gap between the combobox and the list, so the focus ring stays visible. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-select-option-bg-active - Active option background. Falls back to `--minnow-color-selected-bg`.
 * @cssprop --minnow-select-option-fg-active - Active option text. Falls back to `--minnow-color-selected-fg`.
 * @cssprop --minnow-select-option-indicator-color - Bar at the active option's inline-start edge. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-select-option-indicator-width - Width of that bar. Falls back to `--minnow-indicator-width`.
 * @cssprop --minnow-select-option-radius - Option corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-select-focus-ring-color - Focus outline color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-select-focus-ring-width - Focus outline width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-select-focus-ring-offset - Focus outline offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-select')
export class MinnowSelect extends OpenContractMixin(FormControlMixin(LitElement)) {
  static override styles = [anchoredPopupStyles, styles];

  /** Focus goes to the inner combobox: one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /** An option other than the placeholder must be selected for the form to submit. */
  @property({ type: Boolean, reflect: true }) required = false;

  /**
   * The visible label as plain text; the `label` slot, for markup, wins over it (CLAUDE.md section 6,
   * Labels). It is the slot's fallback content.
   */
  @property() label?: string;

  /** Hides the label visually; it stays the accessible name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

  /**
   * The option shown as active while the list is open (`aria-activedescendant`), or -1. Moving
   * it never changes `value` (spec, Keyboard).
   */
  protected activeIndex = -1;

  /**
   * Set when the user picks an option or a submission finds the select invalid, and cleared by
   * form reset. `aria-invalid` is exposed only after that (HTML-AAM rule for native controls).
   */
  private userValidity = false;

  /** Whether the `label` slot has content; an empty label takes no space. */
  @state() private hasLabel = false;

  /** Type-ahead search (spec, Keyboard; shared with Menu Button later). */
  private readonly typeAhead = new TypeAhead();

  /** The active option last scrolled into view, so it is scrolled only when it changes. */
  private scrolledIndex = -1;

  constructor() {
    super();
    this.addEventListener(OPTION_CHANGE_EVENT, this.handleOptionChange as EventListener);
    this.addEventListener('invalid', this.handleInvalid);
  }

  /** The value of the selected option, or `''` when none is selected (native `select.value`). */
  get value(): string {
    return this.options[this.selectedIndex]?.value ?? '';
  }
  set value(value: string) {
    // Native setter: deselect all, then select the first option with that value, if any. The
    // selectedness setting algorithm does not run, so no match leaves nothing selected.
    const options = this.options;
    for (const option of options) optionInternals.setSelectedness(option, false);
    const match = options.find((o) => o.value === String(value));
    if (match) match.selected = true;
    this.requestUpdate();
  }

  /** The options, in tree order. */
  protected get options(): MinnowOption[] {
    return optionsOf(this);
  }

  /** Index of the selected option, or -1. */
  protected get selectedIndex(): number {
    return this.options.findIndex((o) => o.selected);
  }

  /** The combobox element in the shadow root. */
  protected get trigger(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('[part="trigger"]') ?? null;
  }

  private get listbox(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('[part="listbox"]') ?? null;
  }

  private get validationSelect(): HTMLSelectElement | null {
    return this.renderRoot?.querySelector<HTMLSelectElement>('select') ?? null;
  }

  /** @internal Description target for `<minnow-tooltip>` (spec, decision R): the combobox. */
  [descriptionTarget](): Element | null {
    return this.trigger;
  }

  /**
   * HTML "selectedness setting algorithm" for a single select with a display size of 1: keep
   * only the last selected option; if none is selected, select the first enabled option.
   */
  private resetSelectedness(): void {
    const options = this.options;
    const selected = options.filter((o) => o.selected);
    if (selected.length > 1) {
      for (const option of selected.slice(0, -1)) optionInternals.setSelectedness(option, false);
    } else if (selected.length === 0) {
      const first = options.find((o) => !o.disabled);
      if (first) optionInternals.setSelectedness(first, true);
    }
  }

  /** Index of the first or last enabled option, or -1. */
  protected edgeEnabledIndex(edge: 'first' | 'last'): number {
    const options = this.options;
    return edgeEnabledIndex(options.length, (i) => options[i].disabled, edge);
  }

  /** The active option when the list opens: the selected option, else the first enabled. */
  private initialActiveIndex(): number {
    const selected = this.selectedIndex;
    return selected >= 0 ? selected : this.edgeEnabledIndex('first');
  }

  /** An option changed: apply the native single-select rules, then re-render. */
  private readonly handleOptionChange = (event: CustomEvent<OptionChangeDetail>): void => {
    const { option, selectedSet } = event.detail;
    if (selectedSet) {
      if (option.selected) {
        for (const other of this.options) {
          if (other !== option) optionInternals.setSelectedness(other, false);
        }
      } else {
        this.resetSelectedness();
      }
    }
    this.requestUpdate();
  };

  private readonly handleSlotChange = (): void => {
    this.resetSelectedness();
    this.requestUpdate();
  };

  private readonly handleInvalid = (): void => {
    if (this.userValidity) return;
    this.userValidity = true;
    this.requestUpdate();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    // Options parsed before the select was defined, or present before the first slotchange.
    this.resetSelectedness();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.typeAhead.reset();
  }

  /** @internal Form reset: default selection, user validity cleared (native). */
  override formResetCallback(): void {
    this.userValidity = false;
    for (const option of this.options) optionInternals.resetToDefault(option);
    this.resetSelectedness();
    this.requestUpdate();
  }

  /** @internal Restores a saved value when an option still has it. */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    if (typeof state === 'string' && this.options.some((o) => o.value === state)) {
      this.value = state;
    }
  }

  /** The selected option's value; nothing when no option is selected (native). */
  protected override formValue(): FormValue {
    const index = this.selectedIndex;
    if (index < 0) return { value: null };
    const value = this.value;
    return { value, state: value };
  }

  /** Copies what affects validity onto the hidden native select (spec, decision F). */
  protected override validationTarget(): HTMLSelectElement | null {
    const select = this.validationSelect;
    if (!select) return null;
    select.required = this.required;
    select.disabled = this.isDisabled;
    select.selectedIndex = this.selectedIndex;
    return select;
  }

  /** The hidden select is not rendered, so the browser's message points at the combobox. */
  protected override validationAnchor(): HTMLElement {
    return this.trigger ?? this;
  }

  /** Opens without events. Does nothing while disabled (spec, decision N). */
  override show(): void {
    if (!this.isDisabled) super.show();
  }

  /** Toggles without events; returns the new state, which stays `false` while disabled (N). */
  override toggle(force?: boolean): boolean {
    return this.isDisabled ? false : super.toggle(force);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Decision N: never open while disabled (also closes it, without events, when it becomes
    // disabled while open). Closing forgets the active option.
    if (this.open && this.isDisabled) this.open = false;
    if (!this.open) this.activeIndex = -1;
    // Opened without a key choosing the active option (code, Down Arrow, click): start on the
    // current value, or the first enabled option (spec, Keyboard and Open contract rule 1).
    else if (this.activeIndex < 0) this.activeIndex = this.initialActiveIndex();
  }

  protected override updated(changed: PropertyValues<this>): void {
    // The mixin syncs value and validity first, so aria-invalid below reads current validity.
    super.updated(changed);
    this.syncPopover();
    this.scrollActiveIntoView();
    const trigger = this.trigger;
    // Exposed only once user-invalid (decision F; HTML-AAM rule for native controls).
    const userInvalid = this.userValidity && !this.internals.validity.valid;
    // Chromium exposes a form-associated host as invalid from its validity before any
    // interaction (CLAUDE.md 5, Host-role form controls; measured for Select in Stage 4 via
    // CDP), so the host says 'false' until user-invalid, as Switch does.
    this.internals.ariaInvalid = String(userInvalid);
    if (userInvalid) {
      trigger?.setAttribute('aria-invalid', 'true');
    } else {
      trigger?.removeAttribute('aria-invalid');
    }
    // Decision G of Switch (match native): a disabled control drops focus. Chromium and
    // Firefox do that when tabindex goes; WebKit keeps it, so blur the combobox.
    if (this.isDisabled && trigger && this.shadowRoot?.activeElement === trigger) trigger.blur();
  }

  /** Moves the active option; never changes `value` (spec, Keyboard). */
  private setActive(index: number): void {
    if (index < 0 || index === this.activeIndex) return;
    this.activeIndex = index;
    this.requestUpdate();
  }

  /** The next enabled option from `from` in direction `step`, or `from` if there is none. */
  private nextEnabled(from: number, step: 1 | -1): number {
    const options = this.options;
    return nextEnabledIndex(options.length, (i) => options[i].disabled, from, step);
  }

  /** PageUp / PageDown: up to 10 options away, or the first / last enabled option. */
  private pageFrom(from: number, step: 1 | -1): number {
    const options = this.options;
    return pageIndex(options.length, (i) => options[i].disabled, from, step);
  }

  /** Opens with `index` active, as a user action. Returns false if cancelled or disabled. */
  private openAt(index: number): boolean {
    if (this.isDisabled) return false;
    this.activeIndex = index;
    const opened = this.requestOpen(true);
    if (!opened) {
      // Open contract rule 4: a cancelled open also skips the key's other effect.
      this.activeIndex = -1;
      this.typeAhead.reset();
    }
    return opened;
  }

  /**
   * Commits option `index` and closes (spec, Keyboard; decision O). `minnow-before-close` is
   * not cancelable when focus is leaving (Tab, focus loss). The value changes, `input` and
   * `change` fire only if it is a different, enabled option (decision G), then `minnow-close`.
   * A cancelled close commits nothing.
   */
  private commit(index: number, leaving: boolean): void {
    this.requestOpen(false, !leaving, () => {
      this.userValidity = true;
      const option = this.options[index];
      const changes = option !== undefined && !option.disabled && !option.selected;
      if (changes) option.selected = true;
      this.requestUpdate();
      this.performUpdate();
      if (changes) dispatchValueEvents(this);
    });
  }

  /** Type-ahead: the first match from the option after `from`; -1 if none. */
  private typeAheadMatch(event: KeyboardEvent, from: number): number {
    const options = this.options;
    return this.typeAhead.type(
      event.key,
      options.map((o) => optionText(o)),
      from,
      (i) => options[i].disabled,
    );
  }

  /** Set while in a `<minnow-toolbar>` (toolbar.spec.md, decision I). */
  private toolbarOrientation: ToolbarContext['orientation'] | undefined = undefined;

  /**
   * @internal Toolbar hook: the open list keeps every key; closed, the select keeps Home and End
   * (they open the list on the first or last option) and the toolbar's arrows move on.
   */
  [toolbarItem](context: ToolbarContext): ToolbarItemHandle {
    this.toolbarOrientation = context.orientation;
    return {
      keeps: ({ step }) => this.open || step === 0,
      leave: () => {
        this.toolbarOrientation = undefined;
      },
    };
  }

  /** Every key in the spec's Closed and Open keyboard tables. DOM focus stays on the trigger. */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (this.isDisabled || event.ctrlKey || event.metaKey) return;
    const { key, altKey } = event;
    // In a vertical toolbar, Up and Down move between the controls (toolbar.spec.md, decision E).
    const vertical = this.toolbarOrientation === 'vertical';
    if (!this.open && vertical && (key === 'ArrowUp' || key === 'ArrowDown')) return;
    if (!this.open) {
      if (key === 'ArrowDown' || key === 'Enter' || key === ' ') {
        event.preventDefault();
        this.openAt(this.initialActiveIndex());
      } else if (key === 'ArrowUp' || key === 'Home') {
        // Up Arrow opens on the first option (decision L).
        event.preventDefault();
        this.openAt(this.edgeEnabledIndex('first'));
      } else if (key === 'End') {
        event.preventDefault();
        this.openAt(this.edgeEnabledIndex('last'));
      } else if (TypeAhead.isTypeAheadKey(event)) {
        const initial = this.initialActiveIndex();
        const match = this.typeAheadMatch(event, initial);
        this.openAt(match >= 0 ? match : initial);
      }
      return;
    }
    const active = this.activeIndex;
    switch (key) {
      case 'ArrowDown':
        event.preventDefault();
        this.setActive(this.nextEnabled(active, 1));
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (altKey) this.commit(active, false);
        else this.setActive(this.nextEnabled(active, -1));
        return;
      case 'Home':
        event.preventDefault();
        this.setActive(this.edgeEnabledIndex('first'));
        return;
      case 'End':
        event.preventDefault();
        this.setActive(this.edgeEnabledIndex('last'));
        return;
      case 'PageUp':
        event.preventDefault();
        this.setActive(this.pageFrom(active, -1));
        return;
      case 'PageDown':
        event.preventDefault();
        this.setActive(this.pageFrom(active, 1));
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.commit(active, false);
        return;
      case 'Escape':
        // Consumed only while open, so an enclosing <dialog> does not also close.
        event.preventDefault();
        event.stopPropagation();
        this.requestOpen(false);
        return;
      case 'Tab':
        // Commits and lets focus move on; the default action is not prevented.
        this.commit(active, true);
        return;
    }
    if (TypeAhead.isTypeAheadKey(event)) this.setActive(this.typeAheadMatch(event, active));
  };

  /** Focus leaving an open select commits the active option (decision K). */
  private readonly handleBlur = (): void => {
    if (this.open) this.commit(this.activeIndex, true);
  };

  /** Clicking the trigger opens on the current value, or closes without committing. */
  private readonly handleTriggerClick = (): void => {
    if (this.isDisabled) return;
    if (this.open) this.requestOpen(false);
    else this.openAt(this.initialActiveIndex());
  };

  /** Clicking an enabled option commits it; a disabled option does nothing. */
  private handleOptionClick(index: number): void {
    if (this.options[index]?.disabled) return;
    this.commit(index, false);
  }

  /** Keeps focus on the trigger when the list is clicked (spec, Focus rules). */
  private readonly handleListboxMousedown = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private readonly handleLabelSlotChange = (event: Event): void => {
    this.hasLabel = (event.target as HTMLSlotElement).assignedNodes().length > 0;
  };

  /** The visible label focuses the select without opening it, like a native label. */
  private readonly handleLabelClick = (): void => {
    this.trigger?.focus();
  };

  override render() {
    const options = this.options;
    const selectedIndex = this.selectedIndex;
    const active = this.open ? this.activeIndex : -1;
    const disabled = this.isDisabled;
    const labelled = this.hasLabel || Boolean(this.label);
    return html`
      <div part="base">
        <label part="label" id="label" ?hidden=${!labelled} @click=${this.handleLabelClick}
          ><slot name="label" @slotchange=${this.handleLabelSlotChange}
            >${this.label ?? ''}</slot
          ></label
        >
        <div
          part="trigger"
          id="trigger"
          role="combobox"
          tabindex=${disabled ? nothing : '0'}
          aria-labelledby=${labelled ? 'label' : nothing}
          aria-controls="listbox"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-haspopup="listbox"
          aria-activedescendant=${active >= 0 ? `option-${active}` : nothing}
          aria-disabled=${disabled ? 'true' : nothing}
          aria-required=${this.required ? 'true' : nothing}
          @keydown=${this.handleKeydown}
          @click=${this.handleTriggerClick}
          @blur=${this.handleBlur}
        >
          <span part="value">${selectedIndex >= 0 ? optionText(options[selectedIndex]) : ''}</span>
          <span part="icon" aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M4 6l4 4 4-4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
        </div>
        <div
          part="listbox"
          id="listbox"
          role="listbox"
          popover="manual"
          data-placement="block-end"
          data-align="start"
          data-match-anchor-width
          data-scroll
          @mousedown=${this.handleListboxMousedown}
          aria-labelledby=${labelled ? 'label' : nothing}
        >
          ${options.map((option, i) => {
            const parts = [
              'option',
              i === active ? 'option-active' : '',
              i === selectedIndex ? 'option-selected' : '',
              option.disabled ? 'option-disabled' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return html`<div
              part=${parts}
              id="option-${i}"
              role="option"
              aria-selected=${i === active ? 'true' : 'false'}
              aria-disabled=${option.disabled ? 'true' : nothing}
              @click=${() => this.handleOptionClick(i)}
            >
              ${optionText(option)}
            </div>`;
          })}
        </div>
        <slot hidden @slotchange=${this.handleSlotChange}></slot>
        <select hidden tabindex="-1" aria-hidden="true">
          ${options.map((option) => html`<option .value=${option.value}></option>`)}
        </select>
      </div>
    `;
  }

  /**
   * Browsers do not scroll to an `aria-activedescendant` target, so the active option is
   * scrolled into view when it changes (spec, Focus rules).
   */
  private scrollActiveIntoView(): void {
    if (!this.open || this.activeIndex < 0) {
      this.scrolledIndex = -1;
      return;
    }
    if (this.activeIndex === this.scrolledIndex) return;
    this.scrolledIndex = this.activeIndex;
    scrollOptionIntoView(this.renderRoot.querySelector(`#option-${this.activeIndex}`));
  }

  /** Shows or hides the popover to match `open`; the trigger is its anchor (spec, J and P). */
  private syncPopover(): void {
    const listbox = this.listbox;
    const trigger = this.trigger;
    if (!listbox || !trigger) return;
    if (this.open && this.isConnected) showAnchored(listbox, trigger);
    else hideAnchored(listbox);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-select': MinnowSelect;
  }
}
