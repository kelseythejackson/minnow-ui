import { html, nothing } from 'lit';
import type { CSSResultGroup, PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { actAfterClick } from '../../internal/activation.js';
import { scrollOptionIntoView } from '../../internal/listbox-model.js';
import { LocalizeController } from '../../internal/localize.js';
import { startsWithMatch } from '../../internal/word-match.js';
import { MinnowDialogBase } from '../dialog/dialog-base.js';
import { styles as dialogStyles } from '../dialog/dialog.styles.js';
import { commandPaletteStyles } from './command-palette.styles.js';
import { MinnowCommandPaletteItem, itemText, paletteItemState } from './command-palette-item.js';
import { MinnowCommandPaletteGroup, paletteGroupState } from './command-palette-group.js';

export { MinnowCommandPaletteItem, MinnowCommandPaletteGroup };
export type { MinnowDialogCloseEventDetail } from '../dialog/dialog-base.js';

/** Whether an item matches the text in the field (decision G). */
export type MinnowCommandPaletteFilter = (item: MinnowCommandPaletteItem, query: string) => boolean;

/** The results status's words for a number of matching items (decision H). */
export type MinnowCommandPaletteResultsFormatter = (count: number) => string;

/** Detail of `minnow-select`: the item the person chose (decision F). */
export interface MinnowCommandPaletteSelectEventDetail {
  item: MinnowCommandPaletteItem;
  value: string;
}

/** Detail of `minnow-search`: the settled text in the field (decision G). */
export interface MinnowCommandPaletteSearchEventDetail {
  query: string;
}

/** The items of a palette: its item children and those of its group children, in tree order. */
function itemsOf(host: Element): MinnowCommandPaletteItem[] {
  const items: MinnowCommandPaletteItem[] = [];
  for (const child of host.children) {
    if (child instanceof MinnowCommandPaletteItem) items.push(child);
    else if (child instanceof MinnowCommandPaletteGroup) {
      for (const inner of child.children) {
        if (inner instanceof MinnowCommandPaletteItem) items.push(inner);
      }
    }
  }
  return items;
}

/** @internal Test hook: speaks the pending results status now instead of after the delay. */
export const statusTick = Symbol('minnow.commandPalette.statusTick');

/**
 * A string attribute that reads `undefined` once removed (Lit's default gives `null`), so a removed
 * attribute falls back as an unset one does (CLAUDE.md section 5, reflected properties).
 */
const optionalString = {
  fromAttribute: (value: string | null): string | undefined => value ?? undefined,
};

/** How long typing must pause before the results status speaks (Combobox decision J). */
export const STATUS_DELAY = 1000;

/**
 * The built-in filter (decision G): the item's name, or a word in it or in its `keywords`, starts
 * with the text, ignoring case and accents (Combobox's rule).
 */
function builtInFilter(item: MinnowCommandPaletteItem, query: string): boolean {
  return startsWithMatch(itemText(item), query) || startsWithMatch(item.keywords, query);
}

/**
 * Dispatches `minnow-select` on the chosen item. A module function, so the manifest analyzer
 * doesn't record an unnamed event (CLAUDE.md section 5, docs tooling); documented with `@fires`.
 */
function dispatchSelect(item: MinnowCommandPaletteItem, value: string): void {
  item.dispatchEvent(
    new CustomEvent<MinnowCommandPaletteSelectEventDetail>('minnow-select', {
      detail: { item, value },
      bubbles: true,
      composed: true,
    }),
  );
}

/** Dispatches `minnow-search` on the palette (decision G). */
function dispatchSearch(host: HTMLElement, query: string): void {
  host.dispatchEvent(
    new CustomEvent<MinnowCommandPaletteSearchEventDetail>('minnow-search', {
      detail: { query },
      bubbles: true,
      composed: true,
    }),
  );
}

/** The group around an item, if any. */
function groupOf(item: MinnowCommandPaletteItem): MinnowCommandPaletteGroup | null {
  const parent = item.parentElement;
  return parent instanceof MinnowCommandPaletteGroup ? parent : null;
}

/** Disabled by its own `disabled` or by its group's. */
function isDisabled(item: MinnowCommandPaletteItem): boolean {
  return item.disabled || (groupOf(item)?.disabled ?? false);
}

/**
 * A searchable list of commands in a modal dialog (command-palette.spec.md decision A). Implements
 * the WAI-ARIA APG Combobox pattern (a field with an always-shown listbox) inside the Dialog
 * (Modal) pattern, on `<minnow-dialog>`'s base (decision B): the page behind is inert, Escape
 * closes it, and focus returns to the invoker. Opened from code (`show()`), never by a built-in
 * hotkey (decision L).
 *
 * Semantics (decision C, CLAUDE.md 3.3): the dialog, the field (`role="combobox"`), the listbox,
 * and the status are in the shadow root; the items and groups stay in the light DOM with their
 * roles in their own `ElementInternals`, and the field points at the active item with
 * `ariaActiveDescendantElement`.
 *
 * @summary Command palette. Spec: src/components/command-palette/command-palette.spec.md
 *
 * @omit close-label no-close-button
 *
 * @attr {boolean} open - Whether it is open, always modally. Reflects. Setting it, `show()`, `hide()`, and `toggle()` fire no events.
 * @attr {string} label - Names the dialog, the field, and the list. Default: the locale's `commandPalette` term ("Command palette" in English).
 * @attr {boolean} show-label - Shows the label above the field; it is visually hidden by default. Reflects.
 * @attr {string} placeholder - The field's placeholder; never its name. Default: the locale's `searchCommands` term ("Search commands" in English).
 * @attr {string} query - The field's text. Setting it filters, with no events. Cleared on each open unless `keep-query`.
 * @attr {boolean} keep-query - Keeps the text and the active item between openings. Reflects.
 * @attr {boolean} loading - Results are on their way: the list is busy and the status says so. Reflects.
 *
 * @prop {MinnowCommandPaletteFilter | null | undefined} filter - Replaces the built-in filter (the name, or a word in it or in `keywords`, starts with the text); `null` shows the items as given, for results from a server.
 * @prop {MinnowCommandPaletteResultsFormatter | undefined} resultsFormatter - The results status's words. Default: the locale's `results` term ("1 result", "5 results", "No results").
 * @prop {MinnowCommandPaletteItem[]} items - Every item, in order, groups included. Read-only.
 * @prop {MinnowCommandPaletteItem[]} matchingItems - The items shown for the current text. Read-only.
 * @prop {MinnowCommandPaletteItem | null} activeItem - The highlighted item. Read-only.
 * @prop {string} returnValue - The `value` of the item last chosen, or the value `requestClose()` was given, or `''`.
 *
 * @slot - `minnow-command-palette-item` and `minnow-command-palette-group` elements only.
 * @slot label - Markup for the label; wins over the `label` attribute.
 * @slot start - A leading adornment in the field, such as a search icon.
 * @slot empty - Shown when nothing matches and it isn't loading. Default: the locale's `noResults` term ("No results").
 * @slot footer - Hints or links under the list.
 *
 * @fires {CustomEvent<MinnowCommandPaletteSelectEventDetail>} minnow-select - The person chose an item (Enter or a click), after the palette closed and focus returned. Dispatched on the item; bubbles through the palette. `detail: { item, value }`.
 * @fires {CustomEvent<MinnowCommandPaletteSearchEventDetail>} minnow-search - The person changed the text, after the list was filtered; not during IME composition. `detail: { query }`.
 * @fires {CustomEvent<MinnowDialogCloseEventDetail>} minnow-before-close - The person is about to close it (Escape, a backdrop click, choosing an item, or `requestClose()`). Cancelable, except for an Escape the browser won't let be cancelled; cancelling keeps it open. `detail: { open: false, returnValue }`, the chosen item's `value` when an item was chosen.
 * @fires {CustomEvent<MinnowDialogCloseEventDetail>} minnow-close - It closed and focus was restored. `detail: { open: false, returnValue }`.
 *
 * @csspart dialog - The native `<dialog>`: the modal box.
 * @csspart base - Lays out the field, the list, and the footer.
 * @csspart label - The field's label; visually hidden unless `show-label`.
 * @csspart field - The bordered field box.
 * @csspart start - Wraps the `start` slot.
 * @csspart input - The search field (`role="combobox"`).
 * @csspart listbox - The scrolling list.
 * @csspart empty - Wraps the `empty` slot.
 * @csspart progress - The loading line.
 * @csspart footer - Wraps the `footer` slot.
 * @csspart status - The visually hidden results status.
 *
 * @cssprop --minnow-command-palette-bg - Background. Falls back to `--minnow-dialog-bg`, then `--minnow-color-surface`.
 * @cssprop --minnow-command-palette-fg - Text. Falls back to `--minnow-dialog-fg`, then `--minnow-color-text`.
 * @cssprop --minnow-command-palette-radius - Corners. Falls back to `--minnow-dialog-radius`, then `--minnow-radius-popup`.
 * @cssprop --minnow-command-palette-shadow - Elevation. Falls back to `--minnow-dialog-shadow`, then `--minnow-shadow-raised`; removed in forced colors.
 * @cssprop --minnow-command-palette-border-color - Border. Falls back to `--minnow-dialog-border-color`, then `--minnow-color-border`; `CanvasText` in forced colors.
 * @cssprop --minnow-command-palette-backdrop - The backdrop color. Falls back to `--minnow-dialog-backdrop`, then `--minnow-color-backdrop`.
 * @cssprop --minnow-command-palette-padding - Space around the field, the list, and the footer. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-command-palette-inline-size - Width. Falls back to `--minnow-size-dialog`.
 * @cssprop --minnow-command-palette-offset-block-start - Distance from the top of the viewport. Falls back to `--minnow-space-8`.
 * @cssprop --minnow-command-palette-listbox-max-block-size - The tallest the list grows before it scrolls. Falls back to `--minnow-popup-max-block-size`.
 * @cssprop --minnow-command-palette-field-bg - The field's background. Falls back to `--minnow-input-bg`, then `--minnow-color-surface`. Other field values (padding, height, font size) come from Input's tokens.
 * @cssprop --minnow-command-palette-field-fg - The typed text. Falls back to `--minnow-input-fg`, then `--minnow-color-text`.
 * @cssprop --minnow-command-palette-field-placeholder-fg - The placeholder. Falls back to `--minnow-input-placeholder-fg`, then `--minnow-color-text-subtle`.
 * @cssprop --minnow-command-palette-field-border-color - The field's edge, and the outline on a hovered item. Falls back to `--minnow-input-border-color`, then `--minnow-color-border`.
 * @cssprop --minnow-command-palette-field-border-color-hover - The field's edge on hover. Falls back to `--minnow-input-border-color-hover`, then `--minnow-color-action-bg`.
 * @cssprop --minnow-command-palette-field-radius - The field's corners, and the items'. Falls back to `--minnow-input-radius`, then `--minnow-radius-control`.
 * @cssprop --minnow-command-palette-field-focus-ring-color - The field's focus ring. Falls back to `--minnow-input-focus-ring-color`, then `--minnow-focus-ring-color`.
 * @cssprop --minnow-command-palette-item-padding-block - Space above and below an item's content. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-command-palette-item-padding-inline - Space at an item's and a group heading's inline edges. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-command-palette-item-indicator-color - The active item's bar. Falls back to `--minnow-color-action-bg`; `HighlightText` in forced colors.
 * @cssprop --minnow-command-palette-item-indicator-width - The active item's bar. Falls back to `--minnow-indicator-width`.
 * @cssprop --minnow-command-palette-item-description-font-size - Descriptions and shortcut hints. Falls back to `--minnow-type-body-sm-font-size`.
 * @cssprop --minnow-command-palette-item-description-line-height - Descriptions and shortcut hints. Falls back to `--minnow-type-body-sm-line-height`.
 * @cssprop --minnow-command-palette-item-bg-active - The active item's background. Falls back to `--minnow-color-selected-bg`.
 * @cssprop --minnow-command-palette-item-fg-active - The active item's text. Falls back to `--minnow-color-selected-fg`.
 * @cssprop --minnow-command-palette-item-description-fg - Description and shortcut hint text. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-command-palette-group-label-fg - Group headings. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-command-palette-empty-fg - The empty state. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-command-palette-motion-duration - The loading line. Falls back to `--minnow-motion-duration-loop`; fades instead of moving under reduced motion.
 */
@customElement('minnow-command-palette')
export class MinnowCommandPalette extends MinnowDialogBase {
  static override styles: CSSResultGroup = [dialogStyles, ...commandPaletteStyles];

  /**
   * Names the dialog, the field, and the list; visible only with `show-label`.
   * Default: the locale's `commandPalette` term ("Command palette" in English).
   */
  @property() override label?: string;

  /** Shows the label above the field; it is visually hidden by default. Reflects. */
  @property({ type: Boolean, reflect: true, attribute: 'show-label' }) showLabel = false;

  /** The field's placeholder; never its name. Default: the `searchCommands` term. */
  @property({ converter: optionalString }) placeholder?: string;

  /** The field's text. Setting it filters, with no events. Cleared on each open unless `keepQuery`. */
  @property({ useDefault: true }) query = '';

  /** Keeps the text and the active item between openings. Reflects. */
  @property({ type: Boolean, reflect: true, attribute: 'keep-query' }) keepQuery = false;

  /** Results are on their way: the list is busy and the status says so. Reflects. */
  @property({ type: Boolean, reflect: true }) loading = false;

  /** Replaces the built-in filter; `null` shows the items as given (decision G). */
  @property({ attribute: false }) filter: MinnowCommandPaletteFilter | null | undefined = undefined;

  /** The results status's words. Default: the `results` term (decision H). */
  @property({ attribute: false }) resultsFormatter?: MinnowCommandPaletteResultsFormatter;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly terms = new LocalizeController(this);

  /** The highlighted item, kept while it is still an enabled match. */
  @state() private active: MinnowCommandPaletteItem | null = null;

  /** Whether the `footer` slot has content, read before each render (CLAUDE.md 5, slotted content). */
  @state() private footerFilled = false;

  /** Whether the `start` slot has content; read as `footerFilled` is. */
  @state() private startFilled = false;

  /** The results status's text (rendered into the `status` region). */
  @state() private statusText = '';

  /** Pending results status (Combobox decision J's delay). */
  private statusTimer: ReturnType<typeof setTimeout> | undefined;

  /** An IME is composing: the query and the list wait for it to end (spec, Input risk). */
  private composing = false;

  /**
   * Items, groups, and their text and attributes, which decide the matches, the active item, and
   * the items' names. One observer on the palette covers items inside groups too.
   */
  private readonly observer = new MutationObserver(() => this.requestUpdate());

  /** Every item, in order, groups included. */
  get items(): MinnowCommandPaletteItem[] {
    return itemsOf(this);
  }

  /**
   * The items shown for the current text: every item with `filter = null` or no text, else those
   * the filter (`filter`, or the built-in word-start rule) keeps, in the author's order.
   */
  get matchingItems(): MinnowCommandPaletteItem[] {
    const items = this.items;
    const query = this.query ?? '';
    if (this.filter === null || query.trim() === '') return items;
    const test = this.filter ?? builtInFilter;
    return items.filter((item) => test(item, query));
  }

  /** The highlighted item. */
  get activeItem(): MinnowCommandPaletteItem | null {
    return this.active;
  }

  /** The palette's name: `label`, else the `commandPalette` term (decision D). */
  private get name(): string {
    return this.label || this.terms.term('commandPalette');
  }

  /** The dialog is named by the field's label, so slotted label markup names it too (decision D). */
  protected override get dialogName(): { label?: string; labelledBy?: string } {
    return { labelledBy: 'label' };
  }

  /** On open, the field, with any kept text selected (spec, Focus rules). */
  protected override initialFocusTarget(): HTMLElement | null {
    const input = this.input;
    input?.select();
    return input;
  }

  /** Focuses the field while open (spec, Methods); closed, the palette has nothing to focus. */
  override focus(options?: FocusOptions): void {
    if (this.open) this.input?.focus(options);
    else super.focus(options);
  }

  /** Escape and a backdrop click close it (decision E: light dismiss on). */
  protected override closedByValue(): 'any' | 'closerequest' {
    return 'any';
  }

  override connectedCallback(): void {
    // Items and groups may be parsed after the palette connects (CLAUDE.md 5, child upgrade order).
    customElements.upgrade(this);
    super.connectedCallback();
    this.observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['disabled', 'value', 'keywords', 'slot', 'label'],
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
    clearTimeout(this.statusTimer);
  }

  /** The search field in the shadow root. */
  private get input(): HTMLInputElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement>('[part="input"]') ?? null;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    this.footerFilled = [...this.children].some((c) => c.slot === 'footer');
    this.startFilled = [...this.children].some((c) => c.slot === 'start');
    if (changed.has('open') && this.open) {
      // Each opening starts afresh unless keep-query (decision I).
      if (!this.keepQuery) {
        this.query = '';
        this.active = null;
      }
      clearTimeout(this.statusTimer);
      this.statusText = '';
    }
    // The active item: kept while it is an enabled match, else the first enabled match
    // (automatic selection; spec, Keyboard and Focus rules).
    const enabled = this.matchingItems.filter((i) => !isDisabled(i));
    if (!this.active || !enabled.includes(this.active)) this.active = enabled[0] ?? null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    const matching = new Set(this.matchingItems);
    for (const item of this.items) {
      item[paletteItemState]({
        active: item === this.active,
        filtered: !matching.has(item),
        groupDisabled: groupOf(item)?.disabled ?? false,
      });
    }
    for (const child of this.children) {
      if (!(child instanceof MinnowCommandPaletteGroup)) continue;
      const shown = [...child.children].some(
        (c) => c instanceof MinnowCommandPaletteItem && matching.has(c),
      );
      child[paletteGroupState](!shown);
    }
    // The active item is in the light DOM, an ancestor tree of the field: element reflection
    // reaches it where an ID can't (decision C, CLAUDE.md 3.3).
    const input = this.input;
    if (input && input.ariaActiveDescendantElement !== this.active) {
      input.ariaActiveDescendantElement = this.active;
    }
    if (changed.has('active' as keyof MinnowCommandPalette)) scrollOptionIntoView(this.active);
    // Results that arrive after typing (a server's) are announced once they are in (decision H).
    if (changed.has('loading') && changed.get('loading') === true && !this.loading && this.open) {
      this.scheduleStatus();
    }
  }

  /** The enabled items shown now, in order: what the arrows move through. */
  private get navigable(): MinnowCommandPaletteItem[] {
    return this.matchingItems.filter((i) => !isDisabled(i));
  }

  /** Typing filters; the first enabled match becomes active; then `minnow-search` (decision G). */
  private readonly handleInput = (event: Event): void => {
    if (this.composing) return;
    this.applyQuery((event.target as HTMLInputElement).value);
  };

  private readonly handleCompositionStart = (): void => {
    this.composing = true;
  };

  private readonly handleCompositionEnd = (event: CompositionEvent): void => {
    this.composing = false;
    this.applyQuery((event.target as HTMLInputElement).value);
  };

  /** The settled text: filter, make the first enabled match active, render, then tell the page. */
  private applyQuery(query: string): void {
    this.query = query;
    this.active = null;
    this.setStatus('');
    // Render now, so minnow-search listeners see the filtered list (decision G: "after filtering").
    this.performUpdate();
    dispatchSearch(this, query);
    this.scheduleStatus();
  }

  /**
   * Down / Up move through the enabled items, wrapping; Enter chooses the active item. Every
   * other key is the field's (spec, Keyboard): Escape is the dialog's close request, Tab the
   * modal dialog's, and the caret and editing keys the field's.
   */
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.composing || event.isComposing) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (this.active) this.choose(this.active);
    }
  };

  /** Makes the next or previous enabled item active, wrapping at the ends. */
  private move(step: 1 | -1): void {
    const list = this.navigable;
    if (list.length === 0) return;
    const at = this.active ? list.indexOf(this.active) : -1;
    const next =
      at === -1 ? (step === 1 ? 0 : list.length - 1) : (at + step + list.length) % list.length;
    this.active = list[next];
  }

  /**
   * Chooses an item (decision F): a cancelable `minnow-before-close` with the item's value, the
   * close and focus's return, then `minnow-select` on the item. Cancelling the close keeps the
   * palette open, and the item is still chosen.
   */
  private choose(item: MinnowCommandPaletteItem): void {
    if (isDisabled(item)) return;
    const value = item.value;
    this.requestClose(value);
    dispatchSelect(item, value);
  }

  /** A press on the list keeps focus in the field (Combobox; spec, Focus rules). */
  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button === 0) event.preventDefault();
  };

  /** A click on an enabled item chooses it, unless the page cancelled the click. */
  private readonly handleClick = (event: MouseEvent): void => {
    const item = event
      .composedPath()
      .find((n): n is MinnowCommandPaletteItem => n instanceof MinnowCommandPaletteItem);
    if (!item || isDisabled(item) || !this.items.includes(item)) return;
    actAfterClick(event, () => this.choose(item));
  };

  /** Sets the status a frame after clearing it, so a repeat is announced (Copy Button's rule). */
  private setStatus(text: string): void {
    clearTimeout(this.statusTimer);
    this.statusText = '';
    if (text === '') return;
    requestAnimationFrame(() => {
      this.statusText = text;
    });
  }

  /** The status's words now: the `loading` term while loading, else the results count. */
  private get resultsText(): string {
    if (this.loading) return this.terms.term('loading');
    const count = this.matchingItems.length;
    return this.resultsFormatter?.(count) ?? this.terms.term('results', count);
  }

  /** After typing pauses, says how many items match (Combobox decision J's rule). */
  private scheduleStatus(): void {
    clearTimeout(this.statusTimer);
    this.statusTimer = setTimeout(() => {
      if (this.open) this.setStatus(this.resultsText);
    }, STATUS_DELAY);
  }

  /** @internal Test hook: speaks the pending status now instead of after the delay. */
  [statusTick](): void {
    clearTimeout(this.statusTimer);
    if (this.open) this.statusText = this.resultsText;
  }

  /** What goes inside the base's `<dialog>`: the field, the list, and the footer. */
  protected override renderContent() {
    const name = this.name;
    const empty = this.matchingItems.length === 0 && !this.loading;
    return html`
      <div part="base">
        <label part="label" id="label" for="input"><slot name="label">${name}</slot></label>
        <div part="field">
          <span part="start" ?hidden=${!this.startFilled}><slot name="start"></slot></span>
          <input
            part="input"
            id="input"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="listbox"
            aria-autocomplete="list"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder=${this.placeholder ?? this.terms.term('searchCommands')}
            .value=${live(this.query ?? '')}
            @input=${this.handleInput}
            @keydown=${this.handleKeyDown}
            @compositionstart=${this.handleCompositionStart}
            @compositionend=${this.handleCompositionEnd}
          />
        </div>
        <div part="progress" ?hidden=${!this.loading}></div>
        <div
          part="listbox"
          id="listbox"
          ?hidden=${this.matchingItems.length === 0}
          role="listbox"
          aria-labelledby="label"
          aria-busy=${this.loading ? 'true' : nothing}
          @pointerdown=${this.handlePointerDown}
          @click=${this.handleClick}
        >
          <slot></slot>
        </div>
        <div part="empty" ?hidden=${!empty}>
          <slot name="empty">${this.terms.term('noResults')}</slot>
        </div>
        <div part="footer" ?hidden=${!this.footerFilled}><slot name="footer"></slot></div>
        <div part="status" role="status">${this.statusText}</div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-command-palette': MinnowCommandPalette;
  }
  interface HTMLElementEventMap {
    'minnow-search': CustomEvent<MinnowCommandPaletteSearchEventDetail>;
  }
}
