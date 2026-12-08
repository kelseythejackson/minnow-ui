import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { groupStyles } from './command-palette.styles.js';

/**
 * Sets the group's role. A module function, so the manifest analyzer doesn't record a public
 * `role` field (CLAUDE.md section 5, docs tooling).
 */
function setGroupRole(internals: ElementInternals): void {
  internals.role = 'group';
}

/**
 * @internal Package-internal hook: the palette tells the group whether all its items are hidden by
 * the filter, so the heading hides with them (decision G). Not public API.
 */
export const paletteGroupState = Symbol('minnow.commandPaletteGroupState');

/**
 * A labelled group of `<minnow-command-palette-item>` elements in a `<minnow-command-palette>`
 * (command-palette.spec.md). Stays in the light DOM, as its items do, with the `group` role in its
 * own `ElementInternals`, named by its heading.
 *
 * @summary Command palette group. Spec: src/components/command-palette/command-palette.spec.md
 *
 * @slot - `minnow-command-palette-item` elements.
 * @slot label - Markup for the heading; wins over the `label` attribute.
 *
 * @attr {string} label - The group's visible heading and accessible name.
 * @attr {boolean} disabled - Every item in the group is disabled. Reflects.
 *
 * @csspart base - The group.
 * @csspart label - The heading.
 */
@customElement('minnow-command-palette-group')
export class MinnowCommandPaletteGroup extends LitElement {
  static override styles = groupStyles;

  /** The group's visible heading and accessible name. */
  @property({ useDefault: true }) label = '';

  /** Every item in the group is disabled. Reflects. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** Role and name. Named `internals` so axe can read them (CLAUDE.md section 5). */
  protected readonly internals: ElementInternals;

  /** A `label` slot's text changes the group's name. */
  private readonly observer = new MutationObserver(() => this.syncName());

  constructor() {
    super();
    this.internals = this.attachInternals();
    setGroupRole(this.internals);
  }

  /** @internal Palette hook: every item is filtered out. */
  [paletteGroupState](filtered: boolean): void {
    if (filtered) this.internals.states.add('filtered');
    else this.internals.states.delete('filtered');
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
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  protected override updated(): void {
    this.syncName();
  }

  /** The `label` slot's text, else the `label` attribute. */
  private syncName(): void {
    let text = '';
    for (const child of this.children) if (child.slot === 'label') text += ` ${child.textContent}`;
    const name = text.replace(/\s+/g, ' ').trim() || this.label.trim() || null;
    if (this.internals.ariaLabel !== name) this.internals.ariaLabel = name;
  }

  override render() {
    // The heading stays in the tree, as in APG's grouped listbox example (a presentational heading
    // that also names the group). aria-hidden on this wrapper wouldn't hide slotted label markup in
    // Chromium anyway (CLAUDE.md section 5, Badge).
    return html`<div part="base">
      <div part="label"><slot name="label">${this.label}</slot></div>
      <slot></slot>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-command-palette-group': MinnowCommandPaletteGroup;
  }
}
