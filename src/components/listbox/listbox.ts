import { LitElement, html, nothing } from 'lit';
import type { PropertyValues, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import {
  edgeEnabledIndex,
  nextEnabledIndex,
  pageIndex,
  scrollOptionIntoView,
} from '../../internal/listbox-model.js';
import { clickDefaultButton, whenKeyUnhandled } from '../../internal/text-field.js';
import { TypeAhead } from '../../internal/type-ahead.js';
import {
  MinnowOption,
  OPTION_CHANGE_EVENT,
  optionInternals,
  optionText,
  type OptionChangeDetail,
} from '../select/option.js';
import { MinnowOptionGroup, OPTION_GROUP_CHANGE_EVENT } from './option-group.js';
import { styles } from './listbox.styles.js';

export { MinnowOption, MinnowOptionGroup };

/** Values accepted by `MinnowListbox.activation` (decision D). */
export type MinnowListboxActivation = 'automatic' | 'manual';

/**
 * The options of a listbox: its `minnow-option` children and those of its `minnow-option-group`
 * children, in tree order.
 */
function optionsOf(host: Element): MinnowOption[] {
  const options: MinnowOption[] = [];
  for (const child of host.children) {
    if (child instanceof MinnowOption) options.push(child);
    else if (child instanceof MinnowOptionGroup) {
      for (const inner of child.children) if (inner instanceof MinnowOption) options.push(inner);
    }
  }
  return options;
}

/** Disabled by its own `disabled` or by a disabled group around it (native `optgroup`). */
function optionDisabled(option: MinnowOption): boolean {
  const parent = option.parentElement;
  return option.disabled || (parent instanceof MinnowOptionGroup && parent.disabled);
}

/**
 * Dispatches the native-shaped value events after a user change (decision J): `input` crosses
 * shadow roots, `change` does not. A module function, as for the other components.
 */
function dispatchValueEvents(host: HTMLElement): void {
  host.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  host.dispatchEvent(new Event('change', { bubbles: true }));
}

/** The check mark shown in selected options (decision F: selection not by color alone). */
const check = html`<span part="check" aria-hidden="true"
  ><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
    <path d="M3.5 8.5l3 3 6-7" stroke-linecap="round" stroke-linejoin="round" /></svg
></span>`;

/**
 * A list of options from which the user selects one, or several with `multiple`. Takes part in
 * forms. Implements the WAI-ARIA APG Listbox pattern with the listbox, its label, its groups, and
 * its options all in the shadow root, linked by same-tree IDs (listbox.spec.md decision A); the
 * `minnow-option` and `minnow-option-group` children are data, mirrored into it.
 *
 * @summary Listbox. Spec: src/components/listbox/listbox.spec.md
 *
 * @slot - `minnow-option` and `minnow-option-group` elements. Data only: hidden and mirrored into the list. Other content is ignored.
 * @slot label - Visible label, for markup; wins over the `label` attribute. Names the listbox.
 *
 * @attr {boolean} multiple - Lets the user select several options (Space toggles, Shift extends, Control or Command + A selects all).
 * @attr {'automatic' | 'manual'} activation - With one selection: `automatic` selects the option the arrows move to; `manual` moves without selecting, and Space or Enter selects. Ignored with `multiple`.
 * @attr {boolean} disabled - Disables the listbox: removes it from the tab order and leaves it out of the form data and validation.
 * @attr {boolean} required - At least one option must be selected for the form to submit.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty; with `multiple`, each selected option is submitted under it.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the listbox's accessible name.
 * @prop {string} value - The value of the first selected option, or `''`. Setting it selects the first option with that value, and only it; a value no option has selects nothing.
 * @prop {MinnowOption[]} options - The options, in tree order (grouped ones included). Read-only.
 * @prop {MinnowOption[]} selectedOptions - The selected options, in tree order. Read-only.
 * @prop {boolean} multiple - Lets the user select several options.
 * @prop {'automatic' | 'manual'} activation - With one selection, whether selection follows the arrows.
 * @prop {boolean} disabled - Disables the listbox: removes it from the tab order and leaves it out of the form data and validation.
 * @prop {boolean} required - At least one option must be selected for the form to submit.
 * @prop {string} name - Form field name. Nothing is submitted while it is empty.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`. Use the `form` attribute to associate with a form by ID.
 * @prop {NodeList} labels - `<label>` elements associated with the listbox (for example `<label for>`).
 * @prop {ValidityState} validity - The listbox's validity state.
 * @prop {string} validationMessage - The browser's validation message, or `''` when valid.
 * @prop {boolean} willValidate - Whether the listbox takes part in constraint validation (`false` while disabled).
 *
 * @fires {Event} input - The user changed the selection. Native-shaped `Event` (bubbles, composed).
 * @fires {Event} change - The user changed the selection, after `input`. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - Root; the label above the listbox.
 * @csspart label - The visible label (`<label>` around the `label` slot). Hidden when the slot is empty.
 * @csspart listbox - The listbox: carries the focus outline and scrolls.
 * @csspart group - Each group of options.
 * @csspart group-label - Each group's visible heading, which names it.
 * @csspart option - Each option. Also `option-active` (the active option), `option-selected`, and `option-disabled`.
 * @csspart check - The selected indicator in each selected option.
 *
 * @cssprop --minnow-listbox-bg - Listbox background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-listbox-fg - Option, group heading, and label text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-listbox-border-color - Listbox border (3:1 against the page); CanvasText in forced colors. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-listbox-border-color-hover - Outline of a hovered option. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-listbox-border-width - Listbox border and hover outline width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-listbox-radius - Listbox and option corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-listbox-padding - Space between the listbox edge and the options. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-listbox-gap - Space between the label and the listbox. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-listbox-max-block-size - Listbox height before it scrolls. Falls back to `--minnow-size-listbox` (16rem).
 * @cssprop --minnow-listbox-option-padding-inline - Option and group heading inline padding. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-listbox-option-padding-block - Option and group heading block padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-listbox-option-min-size - Minimum option height (24 CSS px target). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-listbox-option-bg-selected - Selected option background; Highlight in forced colors. Falls back to `--minnow-color-selected-bg`.
 * @cssprop --minnow-listbox-option-fg-selected - Selected option text and check mark; HighlightText in forced colors. Falls back to `--minnow-color-selected-fg`.
 * @cssprop --minnow-listbox-group-label-fg - Group heading text. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-listbox-fg-disabled - Disabled options, and a disabled listbox's text, border, and label. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-listbox-bg-disabled - A disabled listbox's background. Falls back to `--minnow-color-disabled-bg`.
 * @cssprop --minnow-listbox-focus-ring-color - The listbox's focus ring and the active option's outline. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-listbox-focus-ring-width - Width of both. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-listbox-focus-ring-offset - The listbox's focus ring offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-listbox')
export class MinnowListbox extends FormControlMixin(LitElement) {
  static override styles = styles;

  /** `focus()` and a `<label for>` reach the listbox, the only focusable shadow element. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /** Lets the user select several options (decisions B, C). */
  @property({ type: Boolean, reflect: true }) multiple = false;

  /** With one selection, whether selection follows the arrows (decision D). */
  @property({ reflect: true }) activation: MinnowListboxActivation = 'automatic';

  /** At least one option must be selected for the form to submit. */
  @property({ type: Boolean, reflect: true }) required = false;

  /**
   * The visible label as plain text; the `label` slot, for markup, wins over it (CLAUDE.md section
   * 6, Labels).
   */
  @property() label?: string;

  /** Hides the label visually; it stays the accessible name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

  /**
   * The active option (`aria-activedescendant`), kept as an element so it survives options being
   * added or removed; `activeIndex` is its place now.
   */
  private activeOption: MinnowOption | null = null;

  /** Where the active option was, so a removed one is replaced by the next (Focus rules). */
  private lastActiveIndex = -1;

  /** The most recently selected option, where Shift ranges start (decisions B, C). */
  private anchorOption: MinnowOption | null = null;

  /** The active option last scrolled into view, so it is scrolled only when it changes. */
  private scrolledOption: MinnowOption | null = null;

  private readonly typeAhead = new TypeAhead();

  /** Set once the user has interacted or a submit was attempted (decision I; Select F). */
  private userValidity = false;

  /** Whether the `label` slot has content (read in `willUpdate`, CLAUDE.md 5, slotted content). */
  @state() private hasLabel = false;

  constructor() {
    super();
    this.addEventListener(OPTION_CHANGE_EVENT, this.handleOptionChange as EventListener);
    this.addEventListener(OPTION_GROUP_CHANGE_EVENT, this.handleChildrenChange);
    this.addEventListener('invalid', this.handleInvalid);
  }

  /** The options, in tree order (grouped ones included). */
  get options(): MinnowOption[] {
    return optionsOf(this);
  }

  /** The selected options, in tree order. */
  get selectedOptions(): MinnowOption[] {
    return this.options.filter((o) => o.selected);
  }

  /** The first selected option's value, or `''` (native `select.value`). */
  get value(): string {
    return this.selectedOptions[0]?.value ?? '';
  }
  set value(value: string) {
    // Native setter: deselect all, then select the first option with that value, if any.
    const options = this.options;
    for (const option of options) optionInternals.setSelectedness(option, false);
    const match = options.find((o) => o.value === String(value));
    if (match) optionInternals.setSelectedness(match, true);
    this.requestUpdate();
  }

  /** Selects every enabled option (with `multiple`). No events. */
  selectAll(): void {
    if (!this.multiple) return;
    for (const option of this.options) {
      if (!optionDisabled(option)) optionInternals.setSelectedness(option, true);
    }
    this.requestUpdate();
  }

  /** Deselects every option. No events. */
  deselectAll(): void {
    for (const option of this.options) optionInternals.setSelectedness(option, false);
    this.requestUpdate();
  }

  /** The active option's index in `options`, or -1. */
  protected get activeIndex(): number {
    return this.activeOption ? this.options.indexOf(this.activeOption) : -1;
  }
  protected set activeIndex(index: number) {
    this.activeOption = this.options[index] ?? null;
  }

  /** The listbox element in the shadow root. */
  protected get listbox(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('[part="listbox"]') ?? null;
  }

  private get validationSelect(): HTMLSelectElement | null {
    return this.renderRoot?.querySelector<HTMLSelectElement>('select') ?? null;
  }

  /** @internal Description target for `<minnow-tooltip>`: the listbox. */
  [descriptionTarget](): Element | null {
    return this.listbox;
  }

  /**
   * Native selectedness for a single select with a display size above 1 (decision E): only the
   * last selected option stays selected; none selected is allowed.
   */
  private resetSelectedness(): void {
    if (this.multiple) return;
    const selected = this.selectedOptions;
    for (const option of selected.slice(0, -1)) optionInternals.setSelectedness(option, false);
  }

  /** An option changed: in single mode, selecting one deselects the others (native). */
  private readonly handleOptionChange = (event: CustomEvent<OptionChangeDetail>): void => {
    const { option, selectedSet } = event.detail;
    if (selectedSet && option.selected && !this.multiple) {
      for (const other of this.options) {
        if (other !== option) optionInternals.setSelectedness(other, false);
      }
    }
    this.requestUpdate();
  };

  /** Whether option `i` is disabled, itself or by its group. */
  private readonly isOptionDisabled = (i: number): boolean => {
    const option = this.options[i];
    return option === undefined || optionDisabled(option);
  };

  /**
   * The active option on entering (APG, Keyboard): the selected option (single), the first
   * selected option (multiple), else the first enabled option. Selection is unchanged (E).
   */
  private initialActiveIndex(): number {
    const options = this.options;
    const selected = options.findIndex((o) => o.selected && !optionDisabled(o));
    return selected >= 0
      ? selected
      : edgeEnabledIndex(options.length, this.isOptionDisabled, 'first');
  }

  /** Moves the active option; `select` also selects it alone (single, automatic). */
  private moveTo(index: number, select: boolean): void {
    if (index < 0) return;
    this.activeIndex = index;
    if (select) this.selectOnly(index);
    this.requestUpdate();
  }

  /** Selects option `index` and only it (single mode). */
  private selectOnly(index: number): void {
    const options = this.options;
    if (optionDisabled(options[index])) return;
    for (const [i, option] of options.entries())
      optionInternals.setSelectedness(option, i === index);
    this.anchorOption = options[index];
  }

  /** Multiple: adds the enabled options from `a` to `b` (either order) to the selection. */
  private selectRange(a: number, b: number): void {
    const options = this.options;
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
      if (!optionDisabled(options[i])) optionInternals.setSelectedness(options[i], true);
    }
  }

  /** Multiple: toggles option `index`; a newly selected option becomes the anchor. */
  private toggleOption(index: number): void {
    const option = this.options[index];
    if (!option || optionDisabled(option)) return;
    optionInternals.setSelectedness(option, !option.selected);
    if (option.selected) this.anchorOption = option;
  }

  /** Index of the range anchor: the most recently selected option still here, else the active. */
  private anchorIndex(): number {
    const index = this.anchorOption ? this.options.indexOf(this.anchorOption) : -1;
    return index >= 0 ? index : this.activeIndex;
  }

  /**
   * Runs a user action and, if it changed which options are selected, renders and fires `input`
   * then `change` (decision J). Every user action marks the control user-interacted.
   */
  private userChange(action: () => void): void {
    const before = this.options.map((o) => o.selected).join();
    action();
    this.userValidity = true;
    this.requestUpdate();
    if (this.options.map((o) => o.selected).join() === before) return;
    this.performUpdate();
    dispatchValueEvents(this);
  }

  /** Type-ahead: the first match after the active option; -1 if none. */
  private typeAheadMatch(event: KeyboardEvent): number {
    const options = this.options;
    return this.typeAhead.type(
      event.key,
      options.map((o) => optionText(o)),
      this.activeIndex,
      this.isOptionDisabled,
    );
  }

  /** Set between a pointer press on the listbox and the focus it causes. */
  private pointerPressed = false;

  /** A press focuses the listbox; the click then picks the active option (decision C). */
  private readonly handlePointerdown = (): void => {
    this.pointerPressed = true;
    setTimeout(() => (this.pointerPressed = false));
  };

  /**
   * Entering the listbox from the keyboard or script puts the active option where APG says
   * (Focus rules). A pointer press doesn't, so the list doesn't scroll away from the option
   * being clicked; with no active option yet, the click sets it.
   */
  private readonly handleFocus = (): void => {
    if (this.pointerPressed) return;
    this.activeIndex = this.initialActiveIndex();
    this.requestUpdate();
  };

  /** Every key in the spec's keyboard table. DOM focus stays on the listbox. */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (this.isDisabled || event.altKey) return;
    const { key, shiftKey } = event;
    const mod = event.ctrlKey || event.metaKey;
    const count = this.options.length;
    const active = this.activeIndex;
    const multiple = this.multiple;
    // Single, automatic: selection follows the active option (decision D).
    const follows = !multiple && this.activation === 'automatic';
    let target = -1;
    if (!mod) {
      switch (key) {
        case 'ArrowDown':
          target = nextEnabledIndex(count, this.isOptionDisabled, active, 1);
          break;
        case 'ArrowUp':
          target =
            active < 0
              ? edgeEnabledIndex(count, this.isOptionDisabled, 'first')
              : nextEnabledIndex(count, this.isOptionDisabled, active, -1);
          break;
        case 'Home':
          target = edgeEnabledIndex(count, this.isOptionDisabled, 'first');
          break;
        case 'End':
          target = edgeEnabledIndex(count, this.isOptionDisabled, 'last');
          break;
        case 'PageDown':
          target = pageIndex(count, this.isOptionDisabled, Math.max(active, 0), 1);
          break;
        case 'PageUp':
          target = pageIndex(count, this.isOptionDisabled, Math.max(active, 0), -1);
          break;
      }
    }
    if (target >= 0 || (!mod && /^(Arrow(Up|Down)|Home|End|Page(Up|Down))$/.test(key))) {
      event.preventDefault();
      if (target < 0) return;
      if (multiple && shiftKey && (key === 'ArrowDown' || key === 'ArrowUp')) {
        // Shift + Up / Down: move and select the target (the rearrangeable example, decision B).
        this.userChange(() => {
          this.moveTo(target, false);
          if (target !== active) this.selectRange(target, target);
          this.anchorOption = this.options[target];
        });
      } else if (follows) {
        this.userChange(() => this.moveTo(target, true));
      } else {
        this.moveTo(target, false);
      }
      return;
    }
    if (key === ' ' && !mod) {
      event.preventDefault();
      if (active < 0) return;
      if (!multiple) this.userChange(() => this.selectOnly(active));
      else if (shiftKey) this.userChange(() => this.selectRange(this.anchorIndex(), active));
      else this.userChange(() => this.toggleOption(active));
      return;
    }
    if (key === 'Enter' && !mod && !shiftKey) {
      if (!multiple && this.activation === 'manual' && active >= 0) {
        event.preventDefault();
        this.userChange(() => this.selectOnly(active));
        return;
      }
      // Otherwise Enter clicks the form's default button, as native in Chromium and WebKit
      // (measured; Radio Group), unless the page handled the key.
      whenKeyUnhandled(event, () => {
        const form = this.form;
        if (form) clickDefaultButton(form);
      });
      return;
    }
    if (multiple && mod && shiftKey && (key === 'Home' || key === 'End')) {
      // Control / Command + Shift + Home / End: select to the first / last and move there.
      event.preventDefault();
      const edge = edgeEnabledIndex(
        count,
        this.isOptionDisabled,
        key === 'Home' ? 'first' : 'last',
      );
      if (edge < 0 || active < 0) return;
      this.userChange(() => {
        this.selectRange(active, edge);
        this.anchorOption = this.options[active];
        this.moveTo(edge, false);
      });
      return;
    }
    if (multiple && mod && !shiftKey && key.toLowerCase() === 'a') {
      // Control / Command + A: select all, or unselect all when all are selected.
      event.preventDefault();
      const enabled = this.options.filter((o) => !optionDisabled(o));
      const all = enabled.length > 0 && enabled.every((o) => o.selected);
      this.userChange(() => {
        for (const option of enabled) optionInternals.setSelectedness(option, !all);
      });
      return;
    }
    if (TypeAhead.isTypeAheadKey(event)) {
      const match = this.typeAheadMatch(event);
      if (match < 0) return;
      if (follows) this.userChange(() => this.moveTo(match, true));
      else this.moveTo(match, false);
    }
  };

  /**
   * Clicks (decision C). Single: select the option. Multiple: toggle it (with or without Control /
   * Command), or with Shift select the range from the anchor. The option becomes active; a
   * disabled option does nothing.
   */
  private readonly handleClick = (event: MouseEvent): void => {
    if (this.isDisabled) return;
    const target = (event.target as Element).closest('[role="option"]');
    if (!target) return;
    const index = Number(target.id.replace('option-', ''));
    if (this.isOptionDisabled(index)) return;
    if (!this.multiple) {
      this.userChange(() => this.moveTo(index, true));
    } else if (event.shiftKey) {
      this.userChange(() => {
        this.selectRange(this.anchorIndex(), index);
        this.moveTo(index, false);
      });
    } else {
      this.userChange(() => {
        this.toggleOption(index);
        this.moveTo(index, false);
      });
    }
  };

  /** Options or groups were added, removed, or changed. */
  private readonly handleChildrenChange = (): void => {
    this.resetSelectedness();
    this.requestUpdate();
  };

  private readonly handleInvalid = (): void => {
    if (this.userValidity) return;
    this.userValidity = true;
    this.requestUpdate();
  };

  private readonly handleLabelSlotChange = (): void => {
    this.requestUpdate();
  };

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.typeAhead.reset();
  }

  override connectedCallback(): void {
    // Children inserted with the listbox connect before they upgrade (CLAUDE.md section 5).
    customElements.upgrade(this);
    super.connectedCallback();
    this.resetSelectedness();
  }

  /** @internal Form reset: default selection, user validity cleared (native). */
  override formResetCallback(): void {
    this.userValidity = false;
    for (const option of this.options) optionInternals.resetToDefault(option);
    this.resetSelectedness();
    this.requestUpdate();
  }

  /** @internal Restores the saved selection: a value (single) or the values (multiple). */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    const values =
      state instanceof FormData
        ? state.getAll(this.name).map(String)
        : typeof state === 'string'
          ? [state]
          : [];
    const options = this.options;
    if (!values.some((v) => options.some((o) => o.value === v))) return;
    for (const option of options) optionInternals.setSelectedness(option, false);
    for (const value of this.multiple ? values : values.slice(0, 1)) {
      const match = options.find((o) => o.value === value);
      if (match) optionInternals.setSelectedness(match, true);
    }
    this.requestUpdate();
  }

  /**
   * Single: the selected option's value. Multiple: one entry per selected option under `name`
   * (decision I), so nothing is submitted while `name` is empty, as native.
   */
  protected override formValue(): FormValue {
    const selected = this.selectedOptions;
    if (selected.length === 0) return { value: null };
    if (!this.multiple) return { value: selected[0].value, state: selected[0].value };
    if (!this.name) return { value: null };
    const data = new FormData();
    for (const option of selected) data.append(this.name, option.value);
    return { value: data, state: data };
  }

  /** Copies what affects validity onto the hidden native select (decision I; Select F). */
  protected override validationTarget(): HTMLSelectElement | null {
    const select = this.validationSelect;
    if (!select) return null;
    select.multiple = this.multiple;
    // A display size above 1, as the listbox: native selects nothing by default, and `required`
    // means "something selected" (a size-1 select would select its first option itself).
    select.size = 2;
    select.required = this.required;
    select.disabled = this.isDisabled;
    const options = this.options;
    for (let i = 0; i < select.options.length; i++) {
      select.options[i].selected = options[i]?.selected ?? false;
    }
    return select;
  }

  /** The hidden select is not rendered, so the browser's message points at the listbox. */
  protected override validationAnchor(): HTMLElement {
    return this.listbox ?? this;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Read the label slot's content from the light DOM, so the first render is right.
    this.hasLabel = Array.from(this.children).some((c) => c.slot === 'label');
    if (changed.has('multiple') && !this.multiple) this.resetSelectedness();
    this.keepActiveOption();
  }

  /**
   * Focus rules: a removed active option is replaced by the option now in its place (the next),
   * else the last; a disabled one by the next enabled option, else the previous. Not while the
   * listbox has never been entered (no active option).
   */
  private keepActiveOption(): void {
    const options = this.options;
    let index = this.activeIndex;
    if (this.activeOption && index < 0) {
      index = Math.min(this.lastActiveIndex, options.length - 1);
      this.activeOption = options[index] ?? null;
    }
    if (index >= 0 && optionDisabled(options[index])) {
      const next = nextEnabledIndex(options.length, this.isOptionDisabled, index, 1);
      const replacement =
        next !== index ? next : nextEnabledIndex(options.length, this.isOptionDisabled, index, -1);
      index = replacement !== index ? replacement : -1;
      this.activeOption = options[index] ?? null;
    }
    this.lastActiveIndex = index;
  }

  protected override updated(changed: PropertyValues<this>): void {
    // The mixin syncs value and validity first, so aria-invalid below reads current validity.
    super.updated(changed);
    const listbox = this.listbox;
    // Exposed only once user-invalid (HTML-AAM rule for native controls). Chromium exposes a
    // form-associated host as invalid before any interaction (CLAUDE.md 5), so the host says
    // 'false' until then, as Select and Switch.
    const userInvalid = this.userValidity && !this.internals.validity.valid;
    this.internals.ariaInvalid = String(userInvalid);
    if (userInvalid) listbox?.setAttribute('aria-invalid', 'true');
    else listbox?.removeAttribute('aria-invalid');
    // A disabled control drops focus (match native; WebKit keeps it when tabindex goes).
    if (this.isDisabled && listbox && this.shadowRoot?.activeElement === listbox) listbox.blur();
    // Browsers don't scroll to an aria-activedescendant target (Focus rules).
    if (this.activeOption !== this.scrolledOption) {
      this.scrolledOption = this.activeOption;
      const index = this.activeIndex;
      if (index >= 0) scrollOptionIntoView(this.renderRoot.querySelector(`#option-${index}`));
    }
  }

  /** One mirrored option. `index` is its place in `options`. */
  private renderOption(option: MinnowOption, index: number): TemplateResult {
    const disabled = optionDisabled(option);
    const selected = option.selected;
    const parts = [
      'option',
      option === this.activeOption ? 'option-active' : '',
      selected ? 'option-selected' : '',
      disabled ? 'option-disabled' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return html`<div
      part=${parts}
      id="option-${index}"
      role="option"
      aria-selected=${selected ? 'true' : 'false'}
      aria-disabled=${disabled ? 'true' : nothing}
    >
      ${selected ? check : nothing}<span>${optionText(option)}</span>
    </div>`;
  }

  /** The options and groups, mirrored in tree order. */
  private renderItems(): TemplateResult[] {
    const items: TemplateResult[] = [];
    let index = 0;
    let groupIndex = 0;
    for (const child of this.children) {
      if (child instanceof MinnowOption) {
        items.push(this.renderOption(child, index++));
      } else if (child instanceof MinnowOptionGroup) {
        const id = `group-label-${groupIndex++}`;
        const options = Array.from(child.children).filter(
          (c): c is MinnowOption => c instanceof MinnowOption,
        );
        items.push(
          html`<div part="group" role="group" aria-labelledby=${id}>
            <div part="group-label" id=${id}>${child.label}</div>
            ${options.map((option) => this.renderOption(option, index++))}
          </div>`,
        );
      }
    }
    return items;
  }

  override render() {
    const disabled = this.isDisabled;
    const labelled = this.hasLabel || Boolean(this.label);
    const active = this.activeIndex;
    this.lastActiveIndex = active;
    return html`<div part="base">
      <label part="label" id="label" ?hidden=${!labelled}
        ><slot name="label" @slotchange=${this.handleLabelSlotChange}
          >${this.label ?? ''}</slot
        ></label
      >
      <div
        part="listbox"
        role="listbox"
        tabindex=${disabled ? nothing : '0'}
        aria-labelledby=${labelled ? 'label' : nothing}
        aria-multiselectable=${this.multiple ? 'true' : nothing}
        aria-activedescendant=${active >= 0 && !disabled ? `option-${active}` : nothing}
        aria-required=${this.required ? 'true' : nothing}
        aria-disabled=${disabled ? 'true' : nothing}
        @pointerdown=${this.handlePointerdown}
        @focus=${this.handleFocus}
        @keydown=${this.handleKeydown}
        @click=${this.handleClick}
      >
        ${this.renderItems()}
      </div>
      <slot hidden @slotchange=${this.handleChildrenChange}></slot>
      <select hidden tabindex="-1" aria-hidden="true">
        ${this.options.map((option) => html`<option .value=${option.value}></option>`)}
      </select>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-listbox': MinnowListbox;
  }
}
