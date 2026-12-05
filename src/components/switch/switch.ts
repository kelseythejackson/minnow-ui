import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import { CheckedStateMixin } from '../../internal/checked-state.js';
import { toolbarItem, type ToolbarItemHandle } from '../../internal/toolbar-item.js';
import { styles } from './switch.styles.js';

/**
 * Sets the host's role. A module function rather than an assignment in the constructor, which
 * the manifest analyzer would list as a public `role` field.
 */
function setSwitchRole(internals: ElementInternals): void {
  internals.role = 'switch';
}

/**
 * A switch that turns an option on or off and takes part in forms. Implements the WAI-ARIA APG
 * Switch pattern with `role="switch"` and its states on the host through `ElementInternals`.
 *
 * @summary Switch. Spec: src/components/switch/switch.spec.md
 *
 * @slot - Label, for markup; wins over the `label` attribute. Names the switch; clicking it toggles the switch.
 *
 * @attr {boolean} checked - Initial on/off state (`defaultChecked`), restored on form reset. The live state is the `checked` property.
 * @attr {string} value - Value submitted with `name` when on. Defaults to `on`.
 * @attr {boolean} disabled - Disables the switch: removes it from the tab order, blocks toggling, and leaves it out of the form data and validation.
 * @attr {boolean} required - The switch must be on for its form to submit.
 * @attr {string} name - Form field name. Nothing is submitted while it is empty.
 * @attr {string} label - The visible label as plain text; the default slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the switch's accessible name.
 * @prop {boolean} checked - Live on/off state. Starts from `defaultChecked`; has no attribute (the `checked` attribute sets `defaultChecked`).
 * @prop {boolean} defaultChecked - Initial on/off state, restored on form reset. Set by the `checked` attribute. Until the state is dirty, `checked` follows it at once.
 * @prop {boolean} disabled - Disables the switch: removes it from the tab order, blocks toggling, and leaves it out of the form data and validation.
 * @prop {boolean} required - The switch must be on for its form to submit.
 * @prop {string} name - Form field name. Nothing is submitted while it is empty.
 * @prop {string} value - Value submitted with `name` when on. Defaults to `on`.
 * @prop {HTMLFormElement | null} form - The owning form, or `null`. Use the `form` attribute to associate with a form by ID.
 *
 * @fires {Event} input - The user toggled the switch. Native-shaped `Event` (bubbles, composed).
 * @fires {Event} change - The user toggled the switch, after `input`. Native-shaped `Event` (bubbles, not composed).
 *
 * @csspart base - Lays out the track and the label text; the pointer target.
 * @csspart track - The switch graphic's container.
 * @csspart thumb - The knob: at inline-start when off, inline-end when on.
 * @csspart label - Container for the default slot.
 *
 * @cssprop --minnow-switch-track-inline-size - Track width. Falls back to `--minnow-size-switch-inline` (40px).
 * @cssprop --minnow-switch-track-block-size - Track height. Falls back to `--minnow-size-switch-block` (22px).
 * @cssprop --minnow-switch-thumb-size - Thumb inline and block size. Falls back to `--minnow-size-switch-thumb` (18px).
 * @cssprop --minnow-switch-radius - Track and thumb corners. Falls back to `--minnow-radius-full`.
 * @cssprop --minnow-switch-border-width - Track border, and the gap between thumb and border. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-switch-border-color - Track border when off. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-switch-border-color-hover - Track border on hover when off. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-switch-track-bg - Track fill when off. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-switch-track-bg-checked - Track fill and border when on. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-switch-track-bg-checked-hover - Track fill and border when on, on hover. Falls back to `--minnow-color-action-bg-hover`.
 * @cssprop --minnow-switch-thumb-bg - Thumb fill when off. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-switch-thumb-bg-checked - Thumb fill when on. Falls back to `--minnow-color-action-fg`.
 * @cssprop --minnow-switch-fg - Label text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-switch-bg-disabled - Track fill when disabled. Falls back to `--minnow-color-disabled-bg`.
 * @cssprop --minnow-switch-fg-disabled - Label text, track border, and thumb when disabled. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-switch-gap - Space between track and label. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-switch-min-size - Minimum block and inline size of `base` (24×24 CSS px target). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-switch-focus-ring-color - Focus outline color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-switch-focus-ring-width - Focus outline width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-switch-focus-ring-offset - Focus outline offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-switch')
export class MinnowSwitch extends CheckedStateMixin(LitElement) {
  static override styles = styles;

  /**
   * The visible label as plain text; the default slot, for markup, wins over it (CLAUDE.md section 6,
   * Labels). It is the slot's fallback content.
   */
  @property() label?: string;

  /** Hides the label visually; it stays the accessible name. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-label' }) hideLabel = false;

  /**
   * Set when the user toggles the switch or a form submission finds it invalid, and cleared by
   * form reset. `aria-invalid` is exposed only after that (HTML-AAM rule for native controls).
   */
  private userValidity = false;

  /** Space went down on this switch; it activates on keyup, as native controls do. */
  private spaceDown = false;

  constructor() {
    super();
    // The host is the switch (spec, decision A). Role and states only through ElementInternals.
    setSwitchRole(this.internals);
    this.addEventListener('invalid', this.handleInvalid);
    // Registered first, so the toggle happens before author listeners on the host run.
    this.addEventListener('click', this.handleClick);
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('keyup', this.handleKeyup);
    this.addEventListener('blur', this.handleBlur);
  }

  /** The hidden native checkbox that supplies validity (spec, decision D). */
  private get validationInput(): HTMLInputElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement>('input') ?? null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    const internals = this.internals;
    internals.ariaChecked = String(this.checked);
    internals.ariaDisabled = this.isDisabled ? 'true' : null;
    internals.ariaRequired = this.required ? 'true' : null;
    // Explicit 'false' until user-invalid: Chromium otherwise exposes the host's validity as
    // invalid from the start, which HTML-AAM forbids for native controls (measured in Stage 4).
    internals.ariaInvalid = String(this.userValidity && !internals.validity.valid);
    // Focusable while enabled, removed from focus and the tab order while disabled. tabindex
    // is not a role or aria-* attribute (CLAUDE.md 3.3); it is the one attribute Minnow sets.
    if (this.isDisabled) {
      this.removeAttribute('tabindex');
      // Decision G (match native): a native checkbox loses focus when disabled. Chromium and
      // Firefox do that when tabindex goes; WebKit keeps focus on the host, so blur it.
      if (this.matches(':focus')) this.blur();
    } else if (!this.inToolbar) {
      this.setAttribute('tabindex', '0');
    }
  }

  /** Set while a `<minnow-toolbar>` manages this switch's `tabindex` (toolbar.spec.md, decision I). */
  private inToolbar = false;

  /**
   * @internal Toolbar hook: the toolbar sets the roving `tabindex` (`0` or `-1`) instead of the
   * switch's own `0`; a disabled switch still has none.
   */
  [toolbarItem](): ToolbarItemHandle {
    this.inToolbar = true;
    return {
      setStop: (isStop) => {
        if (this.isDisabled) this.removeAttribute('tabindex');
        else this.setAttribute('tabindex', isStop ? '0' : '-1');
      },
      leave: () => {
        this.inToolbar = false;
        this.requestUpdate();
      },
    };
  }

  /** @internal Form reset also clears user validity (native). */
  override formResetCallback(): void {
    this.userValidity = false;
    super.formResetCallback();
  }

  /** Copies the state that affects validity onto the hidden checkbox (spec, Form behavior). */
  protected override validationTarget(): HTMLInputElement | null {
    const input = this.validationInput;
    if (!input) return null;
    input.checked = this.checked;
    input.required = this.required;
    input.disabled = this.isDisabled;
    return input;
  }

  /** The hidden checkbox is not rendered, so the browser's message points at the switch. */
  protected override validationAnchor(): HTMLElement {
    return this;
  }

  /**
   * Activation (spec, decision C): pointer clicks, an external `<label for>`, `host.click()`,
   * and Space / Enter (which dispatch `click`) all arrive here. A click cancelled before this
   * listener does not toggle. The mixin's capture listener already stops clicks while disabled.
   */
  private readonly handleClick = (event: MouseEvent): void => {
    if (event.defaultPrevented || this.isDisabled) return;
    this.checked = !this.checked;
    this.userValidity = true;
    // Native-shaped events (spec, decision H): `input` crosses shadow roots, `change` does not.
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  /** Keys that start an activation; anything typed in slotted content is ignored. */
  private isOwnKey(event: KeyboardEvent): boolean {
    return (
      event.composedPath()[0] === this &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey &&
      !this.isDisabled
    );
  }

  /** Space: prevent the page scroll now, activate on keyup. Enter: activate now (decision B). */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (!this.isOwnKey(event)) return;
    if (event.key === ' ') {
      event.preventDefault();
      this.spaceDown = true;
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) this.click();
    }
  };

  private readonly handleKeyup = (event: KeyboardEvent): void => {
    if (event.key !== ' ' || !this.spaceDown) return;
    this.spaceDown = false;
    if (!this.isOwnKey(event)) return;
    event.preventDefault();
    this.click();
  };

  /** Moving focus away between Space down and up cancels the activation, as natively. */
  private readonly handleBlur = (): void => {
    this.spaceDown = false;
  };

  private readonly handleInvalid = (): void => {
    if (this.userValidity) return;
    this.userValidity = true;
    this.requestUpdate();
  };

  override render() {
    // Shadow content is decorative: role="switch" has presentational children, and the track
    // is aria-hidden so it never joins the name. The hidden input is for validation only.
    return html`
      <span part="base">
        <span part="track" aria-hidden="true"><span part="thumb"></span></span>
        <span part="label"><slot>${this.label ?? ''}</slot></span>
        <input type="checkbox" hidden tabindex="-1" aria-hidden="true" />
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-switch': MinnowSwitch;
  }
}
