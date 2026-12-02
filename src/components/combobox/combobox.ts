import { LitElement, html, nothing } from 'lit';
import type { PropertyValues, TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { live } from 'lit/directives/live.js';
import { FormControlMixin } from '../../internal/form-control.js';
import type { FormValue } from '../../internal/form-control.js';
import { OpenContractMixin } from '../../internal/open-contract.js';
import { hideAnchored, showAnchored, anchoredPopupStyles } from '../../internal/anchored-popup.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { scrollOptionIntoView } from '../../internal/listbox-model.js';
import { caretAtEdge, toolbarItem, type ToolbarItemHandle } from '../../internal/toolbar-item.js';
import { optionalString, TextFieldMixin } from '../../internal/text-field.js';
import { MinnowOption, OPTION_CHANGE_EVENT, optionText } from '../select/option.js';
import { MinnowOptionGroup, OPTION_GROUP_CHANGE_EVENT } from '../listbox/option-group.js';
import { styles } from './combobox.styles.js';

export { MinnowOption, MinnowOptionGroup };

/** Values accepted by `MinnowCombobox.completion` (decision B). */
export type MinnowComboboxCompletion = 'list' | 'both' | 'none';

/** A filter: whether an option with this text matches what the user typed (decision C). */
export type MinnowComboboxFilter = (optionText: string, typedText: string) => boolean;

/** Detail of the combobox's `minnow-select` event: the option the user accepted (decision M). */
export interface MinnowComboboxSelectEventDetail {
  option: MinnowOption;
}

/**
 * Dispatches the native-shaped value events after a user change (decision M): `input` crosses
 * shadow roots, `change` does not. A module function, as for the other components.
 */
function dispatchInput(host: HTMLElement): void {
  host.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
}
function dispatchChange(host: HTMLElement): void {
  host.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Dispatches `minnow-select` for an accepted option (decision M). */
function dispatchSelect(host: HTMLElement, option: MinnowOption): void {
  host.dispatchEvent(
    new CustomEvent<MinnowComboboxSelectEventDetail>('minnow-select', {
      detail: { option },
      bubbles: true,
      composed: true,
    }),
  );
}

/**
 * @internal
 * Package-internal test hook: speaks the pending results status at once (as Carousel's
 * `rotationTick`). Not public API.
 */
export const statusTick = Symbol('minnow.combobox.statusTick');

/** How long typing must pause before the results status speaks (decision J). */
export const STATUS_DELAY = 1000;

/** Accepted values for `completion`; anything else reads as `list`. */
function toCompletion(value: unknown): MinnowComboboxCompletion {
  return value === 'both' || value === 'none' ? value : 'list';
}

/** Compares ignoring case and accents ("é" matches "E"), in the page's language (decision C). */
const collator = new Intl.Collator(undefined, { sensitivity: 'base', usage: 'search' });

/** Starts of words: after whitespace or common punctuation. */
const WORD_START = /(?:^|[\s\-\u2013\u2014(),./&+])(?=\S)/g;

/**
 * The built-in filter (decision C): the option's text, or any word in it, starts with the typed
 * text, ignoring case and accents.
 */
export function startsWithMatch(optionText: string, typedText: string): boolean {
  const typed = typedText.trim();
  if (typed === '') return true;
  for (const match of optionText.matchAll(WORD_START)) {
    const start = match.index + match[0].length;
    if (collator.compare(optionText.slice(start, start + typed.length), typed) === 0) return true;
  }
  return false;
}

/** Disabled by its own `disabled` or by a disabled group around it (as Listbox). */
function optionDisabled(option: MinnowOption): boolean {
  const parent = option.parentElement;
  return option.disabled || (parent instanceof MinnowOptionGroup && parent.disabled);
}

/**
 * The options of a combobox: its `minnow-option` children and those of its `minnow-option-group`
 * children, in tree order (as Listbox).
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

/**
 * A text field with a list of suggestions that filters as the user types. Takes part in forms.
 * Implements the WAI-ARIA APG Combobox pattern (editable, with a listbox popup): the native input
 * with the combobox role, its label, the Open button, and the listbox with its options are all in
 * the shadow root, linked by same-tree IDs (combobox.spec.md decision A). The `minnow-option` and
 * `minnow-option-group` children are data, mirrored into the list.
 *
 * @summary Combobox. Spec: src/components/combobox/combobox.spec.md
 *
 * @slot - `minnow-option` and `minnow-option-group` elements. Data only: hidden and mirrored into the list.
 * @slot label - Visible label, for markup; wins over the `label` attribute. Names the field and the list.
 * @slot hint - For markup; wins over the `hint` attribute. Describes the field.
 * @slot start - Leading adornment inside the field (a search icon).
 *
 * @attr {'list' | 'both' | 'none'} completion - `list` filters the options as the user types; `both` also completes the first match inline; `none` never filters.
 * @attr {boolean} auto-select - With `completion="list"`: highlights the first match, accepted on Enter or when focus leaves.
 * @attr {boolean} restrict - Only an option's text is a valid value.
 * @attr {string} restrict-message - The validation message for `restrict`. Default: the locale's `chooseFromList` term ("Choose an option from the list." in English).
 * @attr {string} button-label - The Open button's name, when it should differ from the label.
 * @attr {string} value - The initial text (`defaultValue`), restored on form reset.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {boolean} disabled - Disables the field: out of the tab order, not editable, not submitted or validated.
 * @attr {boolean} readonly - Focusable and submitted, but not editable, and the list doesn't open.
 * @attr {boolean} required - The field must have a value for its form to submit.
 * @attr {string} placeholder - Example text shown while empty. Never the field's name.
 * @attr {string} autocomplete - Autofill hint; `off` unless set, so the browser's suggestions don't cover the list.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the field's accessible name.
 * @attr {string} hint - The hint as plain text; the `hint` slot wins over it, for markup. Describes the field.
 * @attr {string} error - Error message shown under the field and read with it; the form won't submit while it is set.
 * @attr {boolean} open - Whether the list is shown. Reflects.
 * @prop {string} value - The field's text. Setting it fires no events.
 * @prop {MinnowComboboxFilter | null} filter - Replaces the built-in filter; `null` shows the options as given.
 * @prop {(count: number) => string} resultsFormatter - The words of the results status. Default: the locale's `suggestions` term ("5 suggestions" in English).
 * @prop {MinnowOption[]} options - The options, in tree order (grouped ones included). Read-only.
 * @prop {MinnowOption | null} selectedOption - The option whose text is exactly the field's text (the one the user accepted first), or `null`. The form gets its `value`. Read-only.
 * @prop {MinnowOption[]} matchingOptions - The options that match the field's text now (all of them with `completion="none"`, `filter = null`, or an empty field). Read-only.
 *
 * @fires {Event} input - The text changed as the user typed (from the inner input), or an option was accepted. Native-shaped `Event`.
 * @fires {Event} change - An option was accepted, or focus left after an edit. Native-shaped `Event` (bubbles, not composed).
 * @fires {CustomEvent<MinnowComboboxSelectEventDetail>} minnow-select - The user accepted an option (key, click, or leaving the field), after `input` and `change`. `detail: { option }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - The user is about to open the list. Cancelable. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - The user is about to close the list. Cancelable, except when focus is leaving. `detail: { open: false }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The user opened the list. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The user closed the list. `detail: { open: false }`.
 *
 * @csspart base - Root: label, field, hint, error, and the list.
 * @csspart label - The `<label>` around the `label` slot.
 * @csspart field - The bordered box around the adornment, the input, and the Open button; draws the focus ring.
 * @csspart input - The native `<input>` with the combobox role.
 * @csspart start - Leading adornment area; hidden when empty.
 * @csspart button - The Open button (not a Tab stop; for pointer and touch).
 * @csspart icon - The Open button's chevron.
 * @csspart listbox - The list of options, shown in the top layer under the field.
 * @csspart group - Each group of options.
 * @csspart group-label - Each group's heading.
 * @csspart option - Each option. Also `option-active` and `option-disabled`.
 * @csspart status - The visually hidden results status.
 * @csspart hint - The hint text, around the `hint` slot.
 * @csspart error - The error message with its icon; shown only while there is an error.
 * @csspart error-icon - The error's icon, so the error is not shown by color alone.
 *
 * @cssprop --minnow-combobox-bg - Field background. Falls back to `--minnow-input-bg`, then `--minnow-color-surface`.
 * @cssprop --minnow-combobox-fg - Typed text and label. Falls back to `--minnow-input-fg`, then `--minnow-color-text`.
 * @cssprop --minnow-combobox-placeholder-fg - Placeholder text. Falls back to `--minnow-input-placeholder-fg`, then `--minnow-color-text-subtle`.
 * @cssprop --minnow-combobox-border-color - Field edge (3:1 against the page). Falls back to `--minnow-input-border-color`, then `--minnow-color-border`.
 * @cssprop --minnow-combobox-border-color-hover - Field edge on hover and while the list is open; hovered option outline. Falls back to `--minnow-input-border-color-hover`, then `--minnow-color-action-bg`.
 * @cssprop --minnow-combobox-border-color-invalid - Field edge when invalid. Falls back to `--minnow-input-border-color-invalid`, then `--minnow-color-danger-border`.
 * @cssprop --minnow-combobox-border-width - Field and list edge width. Falls back to `--minnow-input-border-width`, then `--minnow-border-width`.
 * @cssprop --minnow-combobox-radius - Field and option corners. Falls back to `--minnow-input-radius`, then `--minnow-radius-control`.
 * @cssprop --minnow-combobox-padding-inline - Field and option inline padding. Falls back to `--minnow-input-padding-inline`, then `--minnow-space-3`.
 * @cssprop --minnow-combobox-padding-block - Field and option block padding. Falls back to `--minnow-input-padding-block`, then `--minnow-space-1` for the field and `--minnow-space-2` for options.
 * @cssprop --minnow-combobox-min-size - Minimum field height, Open button, and option height. Falls back to `--minnow-input-min-size`, then `--minnow-size-control-min` (40px) for the field and `--minnow-target-size-min` (24 × 24) for the button and options.
 * @cssprop --minnow-combobox-font-size - Typed text; never below 16px. Falls back to `--minnow-input-font-size`, then `--minnow-font-size-md`.
 * @cssprop --minnow-combobox-icon-size - The chevron and error icon. Falls back to `--minnow-input-icon-size`, then `--minnow-control-size`.
 * @cssprop --minnow-combobox-gap - Space between label, field, hint, and error. Falls back to `--minnow-input-gap`, then `--minnow-space-2`.
 * @cssprop --minnow-combobox-hint-fg - Hint text and the adornment. Falls back to `--minnow-input-hint-fg`, then `--minnow-color-text-subtle`.
 * @cssprop --minnow-combobox-error-fg - Error text and icon. Falls back to `--minnow-input-error-fg`, then `--minnow-color-danger-icon`.
 * @cssprop --minnow-combobox-bg-disabled - Disabled field background. Falls back to `--minnow-input-bg-disabled`, then `--minnow-color-disabled-bg`.
 * @cssprop --minnow-combobox-fg-disabled - Disabled text and edge; disabled options. Falls back to `--minnow-input-fg-disabled`, then `--minnow-color-disabled-fg`.
 * @cssprop --minnow-combobox-bg-readonly - Read-only field background. Falls back to `--minnow-input-bg-readonly`, then `--minnow-color-surface-raised`.
 * @cssprop --minnow-combobox-button-fg - The Open button's chevron. Falls back to `--minnow-input-fg`, then `--minnow-color-text`.
 * @cssprop --minnow-combobox-button-bg-hover - The Open button on hover. Falls back to `--minnow-input-button-bg-hover`, then `--minnow-color-surface-hover`.
 * @cssprop --minnow-combobox-focus-ring-color - Focus ring color. Falls back to `--minnow-input-focus-ring-color`, then `--minnow-focus-ring-color`.
 * @cssprop --minnow-combobox-focus-ring-width - Focus ring width. Falls back to `--minnow-input-focus-ring-width`, then `--minnow-focus-ring-width`.
 * @cssprop --minnow-combobox-focus-ring-offset - Focus ring offset. Falls back to `--minnow-input-focus-ring-offset`, then `--minnow-focus-ring-offset`.
 * @cssprop --minnow-combobox-listbox-bg - List background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-combobox-listbox-border-color - List edge; CanvasText in forced colors. Falls back to `--minnow-color-border-subtle`.
 * @cssprop --minnow-combobox-listbox-radius - List corners. Falls back to `--minnow-radius-popup`.
 * @cssprop --minnow-combobox-listbox-padding - Space between the list edge and the options. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-combobox-listbox-shadow - List elevation; none in forced colors. Falls back to `--minnow-shadow-raised`.
 * @cssprop --minnow-combobox-listbox-max-block-size - List height before it scrolls; never taller than the space available. Falls back to `--minnow-popup-max-block-size`.
 * @cssprop --minnow-combobox-listbox-offset - Gap between the field and the list. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-combobox-option-bg-active - Active option background; Highlight in forced colors. Falls back to `--minnow-color-selected-bg`.
 * @cssprop --minnow-combobox-option-fg-active - Active option text; HighlightText in forced colors. Falls back to `--minnow-color-selected-fg`.
 * @cssprop --minnow-combobox-option-indicator-color - Bar at the active option's inline-start edge. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-combobox-option-indicator-width - Width of that bar. Falls back to `--minnow-indicator-width`.
 * @cssprop --minnow-combobox-group-label-fg - Group heading text. Falls back to `--minnow-color-text-subtle`.
 */
@customElement('minnow-combobox')
export class MinnowCombobox extends OpenContractMixin(
  TextFieldMixin(FormControlMixin(LitElement)),
) {
  static override styles = [anchoredPopupStyles, ...styles];

  /** Focus goes to the inner input, the first focusable shadow element (CLAUDE.md 5). */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private completionValue: MinnowComboboxCompletion = 'list';

  /** `list` (default), `both`, or `none` (decision B); other values read as `list`. */
  @property({ reflect: true })
  get completion(): MinnowComboboxCompletion {
    return this.completionValue;
  }
  set completion(value: MinnowComboboxCompletion) {
    const old = this.completionValue;
    this.completionValue = toCompletion(value);
    this.requestUpdate('completion', old);
  }

  /** With `completion="list"`: highlight the first match (decision B). */
  @property({ type: Boolean, reflect: true, attribute: 'auto-select' }) autoSelect = false;

  /** Only an option's text is valid (decision D). */
  @property({ type: Boolean, reflect: true }) restrict = false;

  /** The validation message for `restrict` (decision D). */
  @property({ attribute: 'restrict-message' }) restrictMessage?: string;

  /** The Open button's name, when it should differ from the label (decision I). */
  @property({ attribute: 'button-label' }) buttonLabel?: string;

  /** The initial text (the `value` attribute), restored on form reset. */
  @property({ attribute: 'value', converter: optionalString, reflect: true }) defaultValue = '';

  /** Replaces the built-in filter; `null` shows the options as given (decision C). */
  @property({ attribute: false }) filter: MinnowComboboxFilter | null | undefined = undefined;

  /** The words of the results status (decision J). */
  @property({ attribute: false }) resultsFormatter?: (count: number) => string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** The results status: `resultsFormatter`, else the locale's `suggestions` term. */
  private resultsText(count: number): string {
    return this.resultsFormatter
      ? this.resultsFormatter(count)
      : this.localize.term('suggestions', count);
  }

  /**
   * The active option (`aria-activedescendant`), kept as an element so it survives the list being
   * filtered or changed. Moved by keys in Stage 5.
   */
  protected activeOption: MinnowOption | null = null;

  /** The option the user last accepted, preferred when several have the field's text (D). */
  private acceptedOption: MinnowOption | null = null;

  /**
   * The text the user typed, which filters the list; with inline completion (`both`) the field
   * holds more than this. `null` when the text was set otherwise (code, an accepted option), and
   * the field's text filters.
   */
  private typed: string | null = null;

  /** The active option was chosen by the combobox (automatic selection), not by the arrows. */
  private autoActive = false;

  /** The text when the field was entered or last committed, to decide `change` on leaving. */
  private committedValue = '';

  /** An IME is composing: no completion and no keys until it ends. */
  private composing = false;

  /** The results status text (decision J), and the timer that sets it. */
  private statusText = '';
  private statusTimer: ReturnType<typeof setTimeout> | undefined;

  private valueValue = '';
  /** Set once the text is changed by the user or by code; until then `value` follows `defaultValue`. */
  private dirty = false;

  /** The field's text. Setting it fires no events. */
  get value(): string {
    return this.dirty ? this.valueValue : this.defaultValue;
  }
  set value(value: string) {
    const old = this.value;
    this.valueValue = value === null || value === undefined ? '' : String(value);
    this.dirty = true;
    this.typed = null;
    this.requestUpdate('value', old);
  }

  /** The options, in tree order (grouped ones included). */
  get options(): MinnowOption[] {
    return optionsOf(this);
  }

  /**
   * The option whose text is exactly the field's text (the one the user accepted, if it still
   * is), or `null` (decision D). Its `value` is what the form gets.
   */
  get selectedOption(): MinnowOption | null {
    const text = this.value;
    if (text === '') return null;
    const accepted = this.acceptedOption;
    if (accepted && accepted.isConnected && optionText(accepted) === text) return accepted;
    return this.options.find((o) => !optionDisabled(o) && optionText(o) === text) ?? null;
  }

  /**
   * The options that match the field's text now (decisions B, C): every option with
   * `completion="none"`, with `filter = null`, or with nothing typed; otherwise those the filter
   * accepts. Disabled options are listed (and skipped by the keys).
   */
  get matchingOptions(): MinnowOption[] {
    const options = this.options;
    const typed = this.typed ?? this.value;
    if (this.completion === 'none' || this.filter === null || typed === '') return options;
    const test = this.filter ?? startsWithMatch;
    return options.filter((o) => test(optionText(o), typed));
  }

  /** @internal The element a `<minnow-tooltip>` describes: the input. */
  [descriptionTarget](): Element | null {
    return this.fieldInput;
  }

  /** Opens without events; never while disabled or read-only (as Select, decision N there). */
  override show(): void {
    if (!this.isDisabled && !this.readOnly) super.show();
  }

  /** Toggles without events; stays closed while disabled or read-only. */
  override toggle(force?: boolean): boolean {
    return this.isDisabled || this.readOnly ? false : super.toggle(force);
  }

  /** Selects all the text, as on a native input. */
  select(): void {
    this.fieldInput?.select();
  }

  /**
   * The selected option's value when the field holds its text, else the text, submitted even when
   * empty (native; decision D). The text is the restore state, so it comes back as typed.
   */
  protected override formValue(): FormValue {
    const text = this.value;
    return { value: this.selectedOption?.value ?? text, state: text };
  }

  /** Copies what affects validity onto the inner input, as Input. */
  protected override validationTarget(): HTMLInputElement | null {
    const input = this.fieldInput;
    if (!input) return null;
    if (input.value !== this.value) input.value = this.value;
    input.required = this.required;
    input.readOnly = this.readOnly;
    input.disabled = this.isDisabled;
    return input;
  }

  /**
   * `restrict` (decision D): text that is no option's text (ignoring case) is `badInput`, with
   * `restrict-message`, unless something else already makes the field invalid.
   */
  protected override syncFormState(): void {
    super.syncFormState();
    const input = this.fieldInput;
    if (!this.restrict || !input || this.isDisabled || this.readOnly) return;
    if (!this.internals.validity.valid) return;
    const text = this.value.trim();
    if (text === '') return;
    const known = this.options.some(
      (o) => !optionDisabled(o) && collator.compare(optionText(o), text) === 0,
    );
    if (!known)
      this.internals.setValidity(
        { badInput: true },
        this.restrictMessage ?? this.localize.term('chooseFromList'),
        input,
      );
  }

  /** @internal Form reset: the default text, nothing accepted, the list closed. */
  override formResetCallback(): void {
    super.formResetCallback();
    this.dirty = false;
    this.valueValue = '';
    this.acceptedOption = null;
    this.activeOption = null;
    this.typed = null;
    this.open = false;
    this.setStatus('');
    this.requestUpdate();
  }

  /** @internal Restores the saved text (back/forward, session restore). */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  constructor() {
    super();
    this.addEventListener('focusin', this.handleFocusIn);
    this.addEventListener('focusout', this.handleFocusOut);
    this.addEventListener(OPTION_CHANGE_EVENT, this.handleChildrenChange);
    this.addEventListener(OPTION_GROUP_CHANGE_EVENT, this.handleChildrenChange);
  }

  override connectedCallback(): void {
    // Children inserted with the combobox connect before they upgrade (CLAUDE.md section 5).
    customElements.upgrade(this);
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.statusTimer);
  }

  /** @internal Toolbar hook (as Input): the field keeps Up / Down, Home / End, and the caret keys away from the edges. */
  [toolbarItem](): ToolbarItemHandle {
    return {
      keeps: ({ event, step }) => {
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') return true;
        const input = this.fieldInput;
        return step === 0 || (input !== null && !caretAtEdge(input, step));
      },
    };
  }

  /** The enabled options in the list now, in order: what the arrows move through. */
  private get navigable(): MinnowOption[] {
    return this.matchingOptions.filter((o) => !optionDisabled(o));
  }

  /** Makes `option` active (or none); `auto` marks automatic selection (decision B). */
  private setActive(option: MinnowOption | null, auto = false): void {
    this.activeOption = option;
    this.autoActive = option !== null && auto;
    this.requestUpdate();
  }

  /** Whether the first match is highlighted automatically: `both`, or `list` with `auto-select`. */
  private get autoSelecting(): boolean {
    return this.completion === 'both' || (this.completion === 'list' && this.autoSelect);
  }

  /**
   * Opens as a user action (cancelable `minnow-before-open`). Returns whether it is open. Never
   * opens while disabled, read-only, or with nothing to show.
   */
  private userOpen(): boolean {
    if (this.isDisabled || this.readOnly || this.matchingOptions.length === 0) return false;
    if (this.open) return true;
    return this.requestOpen(true);
  }

  /** Closes as a user action; `leaving` (Tab, focus loss) makes it not cancelable (as Select). */
  private userClose(leaving = false, afterApply?: () => void): boolean {
    if (!this.open) {
      afterApply?.();
      return true;
    }
    return this.requestOpen(false, !leaving, afterApply);
  }

  /** Sets the status a frame after clearing it, so a repeat is announced (Copy Button's rule). */
  private setStatus(text: string): void {
    clearTimeout(this.statusTimer);
    this.statusText = '';
    this.requestUpdate();
    if (text === '') return;
    requestAnimationFrame(() => {
      this.statusText = text;
      this.requestUpdate();
    });
  }

  /**
   * After typing settles, says how many options match (decision J): while the list is shown, or
   * when it closed for having no matches.
   */
  private scheduleStatus(): void {
    clearTimeout(this.statusTimer);
    this.statusTimer = setTimeout(() => {
      if (!this.matches(':focus-within') || this.completion === 'none') return;
      if (!this.open && (this.value === '' || this.matchingOptions.length > 0)) return;
      this.setStatus(this.resultsText(this.navigable.length));
    }, STATUS_DELAY);
  }

  /** @internal Test hook: speaks the pending status now instead of after the delay. */
  [statusTick](): void {
    clearTimeout(this.statusTimer);
    if (this.open || (this.value !== '' && this.matchingOptions.length === 0)) {
      this.statusText = this.resultsText(this.navigable.length);
      this.requestUpdate();
    }
  }

  /**
   * Accepts `option` (decision M): the field gets its text, the list closes, then `input` and
   * `change` (when the text changed) and `minnow-select`. Caret at the end while focused.
   */
  private accept(option: MinnowOption, leaving = false): void {
    if (optionDisabled(option)) return;
    this.userClose(leaving, () => {
      const text = optionText(option);
      const changed = text !== this.value;
      this.valueValue = text;
      this.dirty = true;
      this.typed = null;
      this.acceptedOption = option;
      this.activeOption = null;
      this.autoActive = false;
      this.userValidity = true;
      this.requestUpdate();
      this.performUpdate();
      const input = this.fieldInput;
      if (input && this.shadowRoot?.activeElement === input) {
        input.setSelectionRange(text.length, text.length);
      }
      if (changed) dispatchInput(this);
      if (changed || this.committedValue !== text) {
        this.committedValue = text;
        dispatchChange(this);
      }
      dispatchSelect(this, option);
    });
  }

  /** Commits the text as `change` when it differs from the last commit (as a native field). */
  private commitText(): void {
    if (this.value === this.committedValue) return;
    this.committedValue = this.value;
    this.userValidity = true;
    this.requestUpdate();
    dispatchChange(this);
  }

  /**
   * Typing (decisions B, C, H): the typed text filters; with matches the list opens (and the
   * first is highlighted when auto-selecting); without, it closes. In `both`, text added at the
   * end is completed inline with the first option that starts with it.
   */
  private readonly handleInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    this.valueValue = input.value;
    this.dirty = true;
    this.typed = input.value;
    this.acceptedOption = null;
    this.setStatus('');
    if (this.composing) {
      this.requestUpdate('value');
      return;
    }
    this.afterTyping(event as InputEvent);
  };

  /** What typing does once the text is final (not composing). */
  private afterTyping(event: InputEvent | null): void {
    const input = this.fieldInput;
    if (!input) return;
    const typed = input.value;
    this.requestUpdate('value');
    if (typed === '' || this.readOnly) {
      this.setActive(null);
      this.userClose();
      this.scheduleStatus();
      return;
    }
    const first = this.navigable[0] ?? null;
    if (this.matchingOptions.length === 0) {
      this.setActive(null);
      this.userClose();
    } else if (this.userOpen() && this.autoSelecting) {
      this.setActive(first, true);
    } else {
      this.setActive(null);
    }
    // Inline completion: only when text was added at the end, never while deleting.
    const added = event === null || (event.inputType ?? '').startsWith('insert');
    const atEnd = input.selectionStart === typed.length && input.selectionEnd === typed.length;
    if (this.completion === 'both' && this.open && first && added && atEnd) {
      const text = optionText(first);
      if (
        text.length > typed.length &&
        collator.compare(text.slice(0, typed.length), typed) === 0
      ) {
        const completed = typed + text.slice(typed.length);
        input.value = completed;
        input.setSelectionRange(typed.length, completed.length, 'backward');
        this.valueValue = completed;
        this.requestUpdate('value');
      }
    }
    this.scheduleStatus();
  }

  private readonly handleCompositionStart = (): void => {
    this.composing = true;
  };

  private readonly handleCompositionEnd = (): void => {
    this.composing = false;
    this.afterTyping(null);
  };

  /** The next or previous navigable option from the active one, wrapping (decision G). */
  private step(dir: 1 | -1): MinnowOption | null {
    const list = this.navigable;
    if (list.length === 0) return null;
    const at = this.activeOption ? list.indexOf(this.activeOption) : -1;
    if (at < 0) return dir === 1 ? list[0] : list[list.length - 1];
    return list[(at + dir + list.length) % list.length];
  }

  /** Every key in the spec's keyboard summary. DOM focus stays in the input. */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (this.composing || event.isComposing || this.isDisabled) return;
    const { key, altKey } = event;
    const modified = event.ctrlKey || event.metaKey;
    if ((key === 'ArrowDown' || key === 'ArrowUp') && !modified) {
      if (this.readOnly) return;
      event.preventDefault();
      if (altKey) {
        // Alt + Down opens with no active option; Alt + Up closes, the text unchanged.
        if (key === 'ArrowDown') {
          this.userOpen();
          return;
        }
        this.setActive(null);
        this.userClose();
        return;
      }
      if (!this.userOpen()) return;
      // From nothing active, the first (Down) or last (Up) option; from an automatic highlight
      // or an active option, the next or previous one, wrapping (the pattern, decision G).
      this.setActive(this.step(key === 'ArrowDown' ? 1 : -1));
      return;
    }
    if (key === 'Enter' && !modified && !altKey) {
      if (this.open && this.activeOption) {
        event.preventDefault();
        this.accept(this.activeOption);
        return;
      }
      if (this.open) {
        event.preventDefault();
        this.setActive(null);
        this.userClose();
        return;
      }
      if (event.repeat) return;
      this.commitText();
      this.handleFieldEnter(event);
      return;
    }
    if (key === 'Escape') {
      if (this.open) {
        // Consumed while it closes the list, so an enclosing dialog stays open.
        event.preventDefault();
        event.stopPropagation();
        this.setActive(null);
        this.dropCompletion();
        this.userClose();
        return;
      }
      if (this.value !== '' && !this.readOnly) {
        // Consumed only when there is text to clear, as Input (a dialog closes on an empty field).
        event.preventDefault();
        this.clearText();
      }
      return;
    }
    // Editing and caret keys return to the text: the active option is dropped.
    if (
      this.activeOption &&
      !this.autoActive &&
      (key.length === 1 || /^(ArrowLeft|ArrowRight|Home|End|Backspace|Delete)$/.test(key))
    ) {
      this.setActive(null);
    }
  };

  /** Escape on an open list in `both`: the completion (the selected text after the caret) goes. */
  private dropCompletion(): void {
    const input = this.fieldInput;
    if (!input || this.completion !== 'both' || this.typed === null) return;
    if (input.value !== this.typed) {
      input.value = this.typed;
      this.valueValue = this.typed;
      this.requestUpdate('value');
      dispatchInput(this);
    }
  }

  /** Escape on a closed field with text clears it (decision F), with `input` and `change`. */
  private clearText(): void {
    this.valueValue = '';
    this.dirty = true;
    this.typed = null;
    this.acceptedOption = null;
    const input = this.fieldInput;
    if (input) input.value = '';
    this.requestUpdate('value');
    dispatchInput(this);
    this.commitText();
  }

  private readonly handleFocusIn = (): void => {
    if (!this.hasFocusInside) {
      this.hasFocusInside = true;
      this.committedValue = this.value;
    }
  };

  private hasFocusInside = false;

  /**
   * Focus leaving the combobox (decision L): an automatic highlight is accepted; otherwise the
   * list closes and the text stays; with `restrict`, text matching an option in another case
   * becomes the option's text. Then `change` if the text changed since it was entered.
   */
  private readonly handleFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (next && (next === this || this.contains(next) || this.shadowRoot?.contains(next))) return;
    this.hasFocusInside = false;
    clearTimeout(this.statusTimer);
    const active = this.activeOption;
    if (this.open && active && this.autoSelecting && this.autoActive) {
      this.accept(active, true);
      return;
    }
    this.setActive(null);
    this.userClose(true);
    if (this.restrict && this.value.trim() !== '') {
      const match = this.options.find(
        (o) => !optionDisabled(o) && collator.compare(optionText(o), this.value.trim()) === 0,
      );
      if (match && optionText(match) !== this.value) {
        this.accept(match, true);
        return;
      }
    }
    this.commitText();
  };

  /** Keeps focus in the input when the list is pressed (as Select). */
  private readonly handleListboxPointerdown = (event: PointerEvent): void => {
    event.preventDefault();
  };

  /** A click on an enabled option accepts it. */
  private readonly handleListboxClick = (event: MouseEvent): void => {
    const target = (event.target as Element).closest('[role="option"]');
    if (!target) return;
    const option = this.options[Number(target.id.replace('option-', ''))];
    if (option && !optionDisabled(option)) this.accept(option);
  };

  /** The Open button toggles the list (decision I) and leaves focus in the input. */
  private readonly handleButtonClick = (): void => {
    if (this.isDisabled || this.readOnly) return;
    this.fieldInput?.focus();
    if (this.open) {
      this.setActive(null);
      this.userClose();
    } else {
      // Show every option for the current text, with nothing active.
      this.typed = this.selectedOption ? '' : this.typed;
      this.userOpen();
    }
  };

  /**
   * Options or groups were added, removed, or changed: render the list again. While the user is
   * typing in the field, options that arrive later (a server's reply, `filter = null`) open the
   * list as typing would, and a list left with no matches closes.
   */
  private readonly handleChildrenChange = (): void => {
    this.requestUpdate();
    if (!this.hasFocusInside || this.typed === null || this.typed === '' || this.composing) return;
    if (this.matchingOptions.length === 0) {
      if (this.open) {
        this.setActive(null);
        this.userClose();
      }
    } else if (!this.open && this.userOpen() && this.autoSelecting) {
      this.setActive(this.navigable[0] ?? null, true);
    }
    this.scheduleStatus();
  };

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Never open while disabled or read-only (closes, without events, when that changes).
    if (this.open && (this.isDisabled || this.readOnly)) this.open = false;
    // The active option must be a matching, enabled option, and only while open.
    const active = this.activeOption;
    if (
      active &&
      (!this.open || optionDisabled(active) || !this.matchingOptions.includes(active))
    ) {
      this.activeOption = null;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncPopover();
    // Browsers don't scroll to an aria-activedescendant target (APG examples).
    const active = this.activeOption;
    if (active && this.open) {
      scrollOptionIntoView(
        this.renderRoot.querySelector(`#option-${this.options.indexOf(active)}`),
      );
    }
  }

  /** Shows or hides the list to match `open`, anchored to the field (as Select). */
  private syncPopover(): void {
    const listbox = this.renderRoot.querySelector<HTMLElement>('[part="listbox"]');
    const field = this.renderRoot.querySelector<HTMLElement>('[part="field"]');
    if (!listbox || !field) return;
    if (this.open && this.isConnected) showAnchored(listbox, field);
    else hideAnchored(listbox);
  }

  /** One mirrored option. `index` is its place in `options`, for its same-tree ID. */
  private renderOption(option: MinnowOption, index: number): TemplateResult {
    const active = option === this.activeOption;
    const disabled = optionDisabled(option);
    const parts = ['option', active ? 'option-active' : '', disabled ? 'option-disabled' : '']
      .filter(Boolean)
      .join(' ');
    return html`<div
      part=${parts}
      id="option-${index}"
      role="option"
      aria-selected=${active ? 'true' : 'false'}
      aria-disabled=${disabled ? 'true' : nothing}
    >
      ${optionText(option)}
    </div>`;
  }

  /** The matching options and the groups that hold any, mirrored in tree order (decision O). */
  private renderItems(): TemplateResult[] {
    const options = this.options;
    const matching = new Set(this.matchingOptions);
    const items: TemplateResult[] = [];
    let groupIndex = 0;
    for (const child of this.children) {
      if (child instanceof MinnowOption) {
        if (matching.has(child)) items.push(this.renderOption(child, options.indexOf(child)));
      } else if (child instanceof MinnowOptionGroup) {
        const id = `group-label-${groupIndex++}`;
        const shown = [...child.children].filter(
          (c): c is MinnowOption => c instanceof MinnowOption && matching.has(c),
        );
        if (shown.length === 0) continue;
        items.push(
          html`<div part="group" role="group" aria-labelledby=${id}>
            <div part="group-label" id=${id}>${child.label}</div>
            ${shown.map((option) => this.renderOption(option, options.indexOf(option)))}
          </div>`,
        );
      }
    }
    return items;
  }

  protected override render() {
    const disabled = this.isDisabled;
    const labelled = this.hasLabel || Boolean(this.label);
    const active = this.open && this.activeOption ? this.options.indexOf(this.activeOption) : -1;
    return html`<div part="base">
      <label part="label" for="input" id="label" ?hidden=${!labelled}>
        <slot name="label" @slotchange=${this.handleSlotChange}>${this.label ?? ''}</slot>
      </label>
      <div part="field" @pointerdown=${this.handleFieldPointerdown}>
        <span part="start" ?hidden=${!this.hasStart}>
          <slot name="start" @slotchange=${this.handleSlotChange}></slot>
        </span>
        <input
          part="input"
          id="input"
          type="text"
          role="combobox"
          aria-autocomplete=${this.completion}
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-controls="listbox"
          aria-activedescendant=${active >= 0 ? `option-${active}` : nothing}
          .value=${live(this.value)}
          ?disabled=${disabled}
          ?readonly=${this.readOnly}
          ?required=${this.required}
          placeholder=${this.placeholder || nothing}
          autocomplete=${this.autocomplete || 'off'}
          @input=${this.handleInput}
          @keydown=${this.handleKeydown}
          @compositionstart=${this.handleCompositionStart}
          @compositionend=${this.handleCompositionEnd}
        />
        <button
          part="button"
          class="field-button"
          type="button"
          tabindex="-1"
          aria-controls="listbox"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-label=${this.buttonLabel || nothing}
          aria-labelledby=${!this.buttonLabel && labelled ? 'label' : nothing}
          ?disabled=${disabled}
          @pointerdown=${this.keepFocus}
          @click=${this.handleButtonClick}
        >
          <span part="icon" aria-hidden="true"
            ><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M4 6l4 4 4-4" stroke-linecap="round" stroke-linejoin="round" /></svg
          ></span>
        </button>
      </div>
      <div part="hint" ?hidden=${!this.hasHint}>
        <slot name="hint" @slotchange=${this.handleSlotChange}>${this.hint ?? ''}</slot>
      </div>
      ${this.renderError()}
      <div
        part="listbox"
        id="listbox"
        role="listbox"
        popover="manual"
        data-placement="block-end"
        data-align="start"
        data-match-anchor-width
        data-scroll
        aria-labelledby=${labelled ? 'label' : nothing}
        @pointerdown=${this.handleListboxPointerdown}
        @click=${this.handleListboxClick}
      >
        ${this.renderItems()}
      </div>
      <div part="status" role="status">${this.statusText}</div>
      <slot hidden @slotchange=${this.handleChildrenChange}></slot>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-combobox': MinnowCombobox;
  }
}
