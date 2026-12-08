import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { itemStyles } from './command-palette.styles.js';

/** Collapses whitespace, as an accessible name is read. */
const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

/** The item's own text: its children outside a named slot, whitespace collapsed. */
export function itemText(item: Element): string {
  let text = '';
  for (const node of item.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) text += node.textContent ?? '';
    else if (node instanceof Element && !node.hasAttribute('slot')) text += node.textContent ?? '';
  }
  return collapse(text);
}

/** The text of the children in one named slot. */
function slotText(item: Element, name: string): string {
  let text = '';
  for (const child of item.children) if (child.slot === name) text += ` ${child.textContent ?? ''}`;
  return collapse(text);
}

/**
 * Sets the item's role. A module function, so the manifest analyzer doesn't record a public
 * `role` field (CLAUDE.md section 5, docs tooling).
 */
function setOptionRole(internals: ElementInternals): void {
  internals.role = 'option';
}

/**
 * @internal Package-internal hook: the palette tells each item whether it is the active item,
 * hidden by the filter, or disabled by its group. Not public API.
 */
export const paletteItemState = Symbol('minnow.commandPaletteItemState');

/** What a palette tells its item (see `paletteItemState`). */
export interface PaletteItemState {
  active: boolean;
  filtered: boolean;
  groupDisabled: boolean;
}

/**
 * A string attribute that reads `undefined` once removed (Lit's default gives `null`), so a removed
 * attribute falls back as an unset one does (CLAUDE.md section 5, reflected properties).
 */
const optionalString = {
  fromAttribute: (value: string | null): string | undefined => value ?? undefined,
};

/** Adds or removes a custom state. */
function toggleState(internals: ElementInternals, name: string, on: boolean): void {
  if (on) internals.states.add(name);
  else internals.states.delete(name);
}

/**
 * One command in a `<minnow-command-palette>` (command-palette.spec.md decision C). The item stays
 * in the light DOM with the `option` role in its own `ElementInternals`, so it can hold an icon, a
 * description, and a shortcut hint; the palette's field points at the active item by element
 * reflection (`ariaActiveDescendantElement`).
 *
 * Its name is every visible part, in order, separated by commas: the default slot's text, then the
 * description, then the `end` hint ("Open file, Browse the disk, Ctrl O"; amendment S1). Named from
 * content, the parts would run together ("Open file Browse the diskCtrl O", measured in Chromium);
 * named from the default slot alone, axe's `label-content-name-mismatch` (WCAG 2.5.3) fails every
 * item with a description or hint (measured in all three engines). `keyshortcuts` sets its
 * `aria-keyshortcuts`.
 *
 * @summary Command palette item. Spec: src/components/command-palette/command-palette.spec.md
 *
 * @slot - The command's name.
 * @slot start - A leading icon.
 * @slot description - Secondary text under the name; part of the item's accessible name, after the name.
 * @slot end - A visible shortcut hint, usually a `<kbd>`; the last part of the item's accessible name. Set `keyshortcuts` too, so assistive technology knows it is a shortcut.
 *
 * @attr {string} value - Identifies the command in `minnow-select` and becomes the palette's `returnValue`. Without it, the name (whitespace collapsed) is the value.
 * @attr {string} keywords - Space-separated extra words the filter matches (aliases); never shown or announced.
 * @attr {string} keyshortcuts - The command's own shortcut in `aria-keyshortcuts` syntax (`Control+O`); exposed to assistive technology, not bound (decision K).
 * @attr {boolean} disabled - Shown, skipped by the arrow keys, never chosen. Reflects.
 *
 * @prop {string} value - The `value` attribute, else the name with whitespace collapsed. Setting it sets the attribute.
 *
 * @csspart base - The row.
 * @csspart start - Wraps the `start` slot.
 * @csspart label - Wraps the name and the description.
 * @csspart description - Wraps the `description` slot.
 * @csspart end - Wraps the `end` slot.
 */
@customElement('minnow-command-palette-item')
export class MinnowCommandPaletteItem extends LitElement {
  static override styles = itemStyles;

  /** Space-separated extra words the filter matches; never shown or announced. */
  @property({ useDefault: true }) keywords = '';

  /** The command's own shortcut, in `aria-keyshortcuts` syntax. Exposed, not bound. */
  @property({ converter: optionalString }) keyshortcuts?: string;

  /** Shown, skipped by the arrow keys, never chosen. Reflects. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** Role, name, and states. Named `internals` so axe can read them (CLAUDE.md section 5). */
  protected readonly internals: ElementInternals;

  /** Set by the palette (`paletteItemState`). */
  private paletteState: PaletteItemState = { active: false, filtered: false, groupDisabled: false };

  /** Text changes inside the item change its name and description. */
  private readonly observer = new MutationObserver(() => this.syncText());

  constructor() {
    super();
    this.internals = this.attachInternals();
    setOptionRole(this.internals);
  }

  /** The `value` attribute, else the name with whitespace collapsed. Setting sets the attribute. */
  get value(): string {
    return this.getAttribute('value') ?? itemText(this);
  }
  set value(value: string) {
    this.setAttribute('value', String(value));
  }

  /** Disabled by its own `disabled` or by its group's. */
  private get effectivelyDisabled(): boolean {
    return this.disabled || this.paletteState.groupDisabled;
  }

  /** @internal Palette hook: active, filtered, and group-disabled. */
  [paletteItemState](state: PaletteItemState): void {
    const old = this.paletteState;
    if (
      old.active === state.active &&
      old.filtered === state.filtered &&
      old.groupDisabled === state.groupDisabled
    ) {
      return;
    }
    this.paletteState = { ...state };
    this.syncStates();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['slot'],
    });
    this.syncText();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  protected override updated(): void {
    this.syncStates();
    const shortcuts = this.keyshortcuts || null;
    if (this.internals.ariaKeyShortcuts !== shortcuts) this.internals.ariaKeyShortcuts = shortcuts;
  }

  /** The name: the default slot's, the description's, and the `end` hint's text (amendment S1). */
  private syncText(): void {
    const parts = [itemText(this), slotText(this, 'description'), slotText(this, 'end')];
    const name = parts.filter(Boolean).join(', ') || null;
    if (this.internals.ariaLabel !== name) this.internals.ariaLabel = name;
  }

  private syncStates(): void {
    const { active, filtered } = this.paletteState;
    const disabled = this.effectivelyDisabled;
    this.internals.ariaSelected = active ? 'true' : null;
    this.internals.ariaDisabled = disabled ? 'true' : null;
    toggleState(this.internals, 'active', active);
    toggleState(this.internals, 'filtered', filtered);
    toggleState(this.internals, 'disabled', disabled);
  }

  override render() {
    return html`<div part="base">
      <span part="start"><slot name="start"></slot></span>
      <span part="label">
        <slot></slot>
        <span part="description"><slot name="description"></slot></span>
      </span>
      <span part="end"><slot name="end"></slot></span>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-command-palette-item': MinnowCommandPaletteItem;
  }
}
