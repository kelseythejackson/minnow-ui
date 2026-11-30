import { LitElement, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { menuGroupStyles } from './menu-button.styles.js';

/** Sets the host's role and name (module function: CLAUDE.md section 5, docs tooling). */
function applyGroupSemantics(internals: ElementInternals, label: string): void {
  internals.role = 'group';
  internals.ariaLabel = label || null;
}

/**
 * A named group of items in a `<minnow-menu-button>` menu, with the role `group` (Stage 4).
 * Radio items inside it form one set: checking one unchecks the others (menu-button.spec.md
 * decision D). Shared with Menubar later, so it has no parent name (decision B).
 *
 * @summary Menu group. Spec: src/components/menu-button/menu-button.spec.md
 *
 * @slot - The group's items.
 *
 * @csspart base - The group.
 * @csspart label - The visible group heading.
 */
@customElement('minnow-menu-group')
export class MinnowMenuGroup extends LitElement {
  static override styles = menuGroupStyles;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The group's name, also shown as a small heading above its items. */
  @property() label = '';

  constructor() {
    super();
    applyGroupSemantics(this.internals, this.label);
  }

  protected override willUpdate(): void {
    applyGroupSemantics(this.internals, this.label);
  }

  protected override render() {
    // The visible heading repeats the group's name, which `aria-label` already gives, so it is
    // hidden from screen readers to avoid reading the name twice.
    return html`
      <div part="base">
        ${this.label ? html`<div part="label" aria-hidden="true">${this.label}</div>` : nothing}
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-menu-group': MinnowMenuGroup;
  }
}
