import { LitElement, html, nothing, svg, type ComplexAttributeConverter } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { FieldMixin } from '../../internal/field.js';
import { FormControlMixin, type FormValue } from '../../internal/form-control.js';
import { LocalizeController } from '../../internal/localize.js';
import { styles } from './file-upload.styles.js';

/** Why a file wasn't added (decision E). */
export const FILE_REJECT_REASONS = ['type', 'size', 'count'] as const;

/** `type` (outside `accept`), `size` (over `max-file-size`), or `count` (past `max-files`). */
export type MinnowFileRejectReason = (typeof FILE_REJECT_REASONS)[number];

/** Detail of `minnow-reject`. */
export interface MinnowFileUploadRejectEventDetail {
  /** Each file that wasn't added, and why. */
  rejected: Array<{ file: File; reason: MinnowFileRejectReason }>;
}

/** `user` (front camera) or `environment` (back camera), as the native `capture` attribute. */
export type MinnowFileUploadCapture = 'user' | 'environment';

/**
 * A positive, finite number, or `undefined` for anything else (no attribute, `0`, a negative,
 * or text): an unusable limit reads as unset (spec, Properties and attributes).
 */
const limitConverter: ComplexAttributeConverter<number | undefined> = {
  fromAttribute(value: string | null): number | undefined {
    if (value === null) return undefined;
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  },
};

/** `user` or `environment`; any other value reads as unset. */
const captureConverter: ComplexAttributeConverter<MinnowFileUploadCapture | undefined> = {
  fromAttribute: (value: string | null) =>
    value === 'user' || value === 'environment' ? value : undefined,
  toAttribute: (value: MinnowFileUploadCapture | undefined) => value ?? null,
};

/**
 * The selection's description in place of the locale's `noFileChosen` and `filesChosen` terms:
 * the number of files chosen and whether `multiple` is set.
 */
export type MinnowFileUploadSelectionFormatter = (count: number, multiple: boolean) => string;

/** An empty `FileList`, as a native file input holds before a choice. */
const emptyFiles = (): FileList => new DataTransfer().files;

/** What a native file input submits when no file is chosen (decision G). */
const emptyFile = (): File => new File([], '', { type: 'application/octet-stream' });

/** The file's extension in capitals for its tile ("PDF"), or `''` when it has none. */
const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toUpperCase() : '';
};

/** Decimal units (1 MB = 1,000,000 bytes), as macOS and the SI (spec, flagged risks). */
const SIZE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

/** A size in the element's language: "512 bytes", "2.4 MB". */
const formatSize = (bytes: number, lang: string): string => {
  let unit = 0;
  let value = bytes;
  while (value >= 1000 && unit < SIZE_UNITS.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return new Intl.NumberFormat(lang, {
    style: 'unit',
    unit: SIZE_UNITS[unit],
    unitDisplay: unit === 0 ? 'long' : 'short',
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
};

const uploadIcon = svg`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4.5 14.5v3.25c0 1.24 1 2.25 2.25 2.25h10.5c1.24 0 2.25-1 2.25-2.25V14.5"/></svg>`;

const removeIcon = svg`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="m4.5 4.5 7 7"/><path d="m11.5 4.5-7 7"/></svg>`;

/**
 * Chooses files for a form: a labelled "Choose files" button in a bordered panel that also takes
 * dropped files, the chosen files listed with a remove button each, and limits (`accept`,
 * `max-file-size`, `max-files`) checked as files arrive. A native `<button>`, a list, and a hidden
 * native `<input type="file">` in the shadow root; the files are submitted with the form. It
 * doesn't upload anything itself. No APG pattern: it follows the Button pattern, plus a native
 * file input's form behaviour.
 *
 * @summary File Upload. Spec: src/components/file-upload/file-upload.spec.md
 *
 * @attr {string} accept - File types allowed: extensions and MIME types, comma-separated (".pdf,image/*"). Passed to the picker and checked on pick and drop; other files are refused.
 * @attr {boolean} multiple - Allows more than one file; a later pick or drop adds to the list.
 * @attr {number} max-file-size - Largest file, in bytes; larger files are refused. Zero, negative, or non-numeric values read as unset.
 * @attr {number} max-files - Most files when `multiple` is set; files past it are refused. Ignored without `multiple`.
 * @attr {'user' | 'environment'} capture - On phones, opens the front (`user`) or back (`environment`) camera instead of the file picker.
 * @attr {boolean} required - At least one file is needed for the form to submit.
 * @attr {boolean} disabled - Disables picking, dropping, and removing.
 * @attr {string} name - The form field name, submitted once per file.
 * @attr {string} label - The visible label as plain text; the `label` slot wins over it, for markup.
 * @attr {boolean} hide-label - Hides the label visually; it stays the accessible name.
 * @attr {string} hint - A hint as plain text, such as "PDF or PNG, up to 10 MB each"; the `hint` slot wins over it.
 * @attr {string} error - A custom error shown under the field; blocks submission until cleared.
 *
 * @slot label - The label, for markup; wins over the `label` attribute.
 * @slot hint - The hint, for markup; wins over the `hint` attribute.
 * @slot button - The button's text. Defaults to "Choose files" ("Choose file" without `multiple`, "Replace file" once one is chosen).
 * @slot drop-text - The status line while nothing is chosen. Defaults to "Drop files here" ("Drop a file here" without `multiple`).
 *
 * @csspart base - Wraps the label, the panel, and the error.
 * @csspart label - Wraps the `label` slot.
 * @csspart hint - Wraps the `hint` slot, in the panel's header under the status line.
 * @csspart drop-zone - The panel: its border, background, and every drop target. Holds the header, the list, and the rejections.
 * @csspart icon - The upload icon on its tile, at the header's inline start. Hidden from screen readers.
 * @csspart drop-text - The status line: the drop text while empty, the chosen count, or the drag-over text.
 * @csspart button - The "Choose files" `<button>`, styled as Button's `primary` variant.
 * @csspart list - The chosen files (`<ul>`); absent while empty.
 * @csspart item - One file (`<li>`).
 * @csspart file-type - The file's extension as text on a small tile. Hidden from screen readers.
 * @csspart file-name - The file's name; long names wrap.
 * @csspart file-size - The file's formatted size.
 * @csspart remove - The button that removes a file, named "Remove <file name>".
 * @csspart rejections - Files refused by the last pick or drop, with reasons (`<ul>`); cleared on the next change.
 * @csspart error - The error, with its icon.
 * @csspart status - The visually hidden live region that announces added, removed, and refused files.
 * @csspart input - The hidden native `<input type="file">` (the picker and validity). Never shown.
 *
 * @cssstate disabled - Disabled itself or by a `<fieldset disabled>`.
 * @cssstate dragover - Files are being dragged over the panel.
 * @cssstate has-files - At least one file is chosen.
 * @cssstate user-invalid - Invalid after the user changed the files or tried to submit.
 *
 * @cssprop --minnow-file-upload-gap - Space between the label, the panel, and the error. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-file-upload-zone-bg - The panel's background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-file-upload-zone-bg-dragover - The panel's background while files are dragged over it. Falls back to `--minnow-color-selected-bg`.
 * @cssprop --minnow-file-upload-zone-border-color - The panel's border, 3:1 against the page. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-file-upload-zone-border-color-hover - The panel's border under the pointer. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-file-upload-zone-border-color-dragover - The panel's border while files are dragged over it. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-file-upload-zone-border-width - The panel's border width; the strong width while dragging over and when invalid. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-file-upload-zone-border-style - The panel's border style. Falls back to `solid`.
 * @cssprop --minnow-file-upload-zone-radius - The panel's corners. Falls back to `--minnow-radius-box`.
 * @cssprop --minnow-file-upload-zone-padding-block - The header's block padding. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-file-upload-zone-padding-inline - The header's inline padding. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-file-upload-icon-bg - The icon tile. Falls back to `--minnow-color-selected-bg`.
 * @cssprop --minnow-file-upload-icon-color - The upload icon. Falls back to `--minnow-color-selected-fg`.
 * @cssprop --minnow-file-upload-icon-tile-size - The icon tile's size. Falls back to `--minnow-size-control-min`.
 * @cssprop --minnow-file-upload-icon-size - The upload icon's size. Falls back to `--minnow-scale-size-24`.
 * @cssprop --minnow-file-upload-drop-text-color - The status line. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-file-upload-drop-text-color-dragover - The status line while files are dragged over. Falls back to `--minnow-color-selected-fg`.
 * @cssprop --minnow-file-upload-item-divider-color - The divider above each file (decorative). Falls back to `--minnow-color-border-subtle`.
 * @cssprop --minnow-file-upload-item-padding-block - A file row's block padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-file-upload-item-padding-inline - A file row's inline padding. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-file-upload-type-bg - The extension tile. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-file-upload-type-color - The extension text. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-file-upload-file-size-color - The size text. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-file-upload-file-size-font-size - The size text's size (also `-line-height`, `-font-weight`, `-letter-spacing`). Falls back to `--minnow-type-caption-font-size`.
 * @cssprop --minnow-file-upload-rejection-bg - A refused file's row. Falls back to `--minnow-color-danger-bg`.
 *
 * @prop {(count: number, multiple: boolean) => string} selectionFormatter - The selection's description, read after the hint ("No file chosen", "2 files chosen"). Default: the locale's `noFileChosen` and `filesChosen` terms.
 *
 * @fires {Event} input - The user added (picked or dropped) or removed files. Bubbles and is composed.
 * @fires {Event} change - Right after `input`. Bubbles; not composed, as native.
 * @fires {Event} cancel - The user closed the picker without choosing.
 * @fires {CustomEvent<MinnowFileUploadRejectEventDetail>} minnow-reject - A pick or drop had files that weren't added; `detail.rejected` lists each with its reason. After `input` and `change` when other files were added.
 */
@customElement('minnow-file-upload')
export class MinnowFileUpload extends FieldMixin(FormControlMixin(LitElement)) {
  static override styles = styles;

  /** Focus goes to "Choose files": one tab stop, no host `tabindex`. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private chosen: FileList = emptyFiles();

  /** File types allowed: extensions and MIME types, comma-separated. Checked on pick and drop. */
  @property({ reflect: true }) accept = '';

  /** Allows more than one file; a later pick or drop adds to the list. */
  @property({ type: Boolean, reflect: true }) multiple = false;

  /** Largest file, in bytes; `undefined` for no limit. */
  @property({ attribute: 'max-file-size', converter: limitConverter })
  maxFileSize: number | undefined = undefined;

  /** Most files when `multiple` is set; `undefined` for no limit. Ignored without `multiple`. */
  @property({ attribute: 'max-files', converter: limitConverter })
  maxFiles: number | undefined = undefined;

  /** Opens a phone's camera instead of the picker: `user` (front) or `environment` (back). */
  @property({ reflect: true, converter: captureConverter })
  capture: MinnowFileUploadCapture | undefined = undefined;

  /**
   * The selection's description in place of the locale's `noFileChosen` ("No file chosen") and
   * `filesChosen` ("2 files chosen") terms. `undefined` until set.
   */
  @property({ attribute: false }) selectionFormatter?: MinnowFileUploadSelectionFormatter;

  private readonly localize = new LocalizeController(this);

  /**
   * The chosen files. Set it with a `FileList` (for example a `DataTransfer`'s `files`); setting
   * it checks no limits and fires no events, as on a native file input.
   */
  get files(): FileList {
    return this.chosen;
  }

  set files(list: FileList) {
    this.chosen = list;
    this.requestUpdate();
  }

  /**
   * `C:\fakepath\` and the first file's name, or `''` when none is chosen, as a native file
   * input. Setting `''` clears the files; any other value is ignored.
   */
  get value(): string {
    const first = this.chosen[0];
    return first ? `C:\\fakepath\\${first.name}` : '';
  }

  set value(next: string) {
    if (next !== '') return;
    this.files = emptyFiles();
  }

  // `required`, `label`, `hint`, `hide-label`, and `error` come from FieldMixin (decision D).

  /** The trigger carries the field's name, description, and `aria-invalid` (FieldMixin). */
  protected override get describedControl(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>('[part="button"]');
  }

  /** @internal Description target for `<minnow-tooltip>`: the trigger. */
  [descriptionTarget](): Element | null {
    return this.describedControl;
  }

  /** The selection's description, read between the hint and the error. */
  protected override extraDescription(): Array<[HTMLElement | null, boolean]> {
    return [[this.renderRoot.querySelector<HTMLElement>('[data-selection]'), true]];
  }

  /** Each file under `name`, or one empty file when none is chosen, as native (decision G). */
  protected override formValue(): FormValue {
    if (!this.name) return { value: null };
    const data = new FormData();
    const files = this.chosen.length ? [...this.chosen] : [emptyFile()];
    for (const file of files) data.append(this.name, file);
    return { value: data, state: data };
  }

  /** The hidden native input, given the files and constraints, mirrors native validity. */
  protected override validationTarget(): HTMLInputElement | null {
    const input = this.renderRoot.querySelector<HTMLInputElement>('[part="input"]');
    if (!input) return null;
    if (input.files !== this.chosen) input.files = this.chosen;
    input.required = this.required;
    input.disabled = this.isDisabled;
    return input;
  }

  /** The browser's message points at the trigger: the input is never shown. */
  protected override validationAnchor(): HTMLElement {
    return this.describedControl ?? this;
  }

  /** @internal Form reset: no files, as a native file input. */
  override formResetCallback(): void {
    super.formResetCallback();
    this.files = emptyFiles();
  }

  /** @internal Restores the files the browser kept for this field (back and forward cache). */
  override formStateRestoreCallback(state: File | string | FormData | null): void {
    if (!(state instanceof FormData)) return;
    const transfer = new DataTransfer();
    for (const entry of state.values()) {
      if (entry instanceof File && entry.name !== '') transfer.items.add(entry);
    }
    this.files = transfer.files;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.setCustomState('has-files', this.chosen.length > 0);
  }

  private selectionText(): string {
    const count = this.chosen.length;
    if (this.selectionFormatter) return this.selectionFormatter(count, this.multiple);
    return count
      ? this.localize.term('filesChosen', count)
      : this.localize.term('noFileChosen', this.multiple);
  }

  override render() {
    const disabled = this.isDisabled;
    const files = [...this.chosen];
    const hasFiles = files.length > 0;
    const lang = this.localize.lang;
    const buttonText =
      hasFiles && !this.multiple
        ? this.localize.term('replaceFile')
        : this.localize.term('chooseFiles', this.multiple);
    // The trigger comes first among the focusable elements, so delegated focus reaches it
    // (CLAUDE.md 5, delegated focus). The selection text is `hidden`: read only through the
    // trigger's description, never twice in browse mode (a hidden element referenced directly
    // still gives its text).
    return html`<div part="base">
      <span part="label" id="label" ?hidden=${!this.hasLabel && !this.label}>
        <slot name="label" @slotchange=${this.handleSlotChange}>${this.label ?? ''}</slot>
      </span>
      <div part="drop-zone">
        <span part="icon" aria-hidden="true">${uploadIcon}</span>
        <span part="drop-text">
          ${
            hasFiles
              ? this.localize.term('filesChosen', files.length)
              : html`<slot name="drop-text"
                  >${this.localize.term('dropFiles', this.multiple)}</slot
                >`
          }
        </span>
        <div part="hint" ?hidden=${!this.hasHint}>
          <slot name="hint" @slotchange=${this.handleSlotChange}>${this.hint ?? ''}</slot>
        </div>
        <button
          part="button"
          type="button"
          aria-labelledby="label button-text"
          ?disabled=${disabled}
        >
          <span id="button-text"><slot name="button">${buttonText}</slot></span>
        </button>
        ${
          hasFiles
            ? html`<ul part="list" aria-label=${this.localize.term('chosenFiles')}>
                ${files.map(
                  (file) =>
                    html`<li part="item">
                      <span part="file-type" aria-hidden="true">${extensionOf(file.name)}</span>
                      <span part="file-name">${file.name}</span>
                      <span part="file-size">${formatSize(file.size, lang)}</span>
                      <button
                        part="remove"
                        type="button"
                        aria-label=${this.localize.term('removeFile', file.name)}
                        ?disabled=${disabled}
                      >
                        <span aria-hidden="true">${removeIcon}</span>
                      </button>
                    </li>`,
                )}
              </ul>`
            : nothing
        }
      </div>
      ${this.renderError()}
      <span data-selection hidden>${this.selectionText()}</span>
      <div part="status" role="status"></div>
      <input
        part="input"
        type="file"
        tabindex="-1"
        hidden
        accept=${this.accept || nothing}
        capture=${this.capture ?? nothing}
        ?multiple=${this.multiple}
        ?required=${this.required}
        ?disabled=${disabled}
      />
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-file-upload': MinnowFileUpload;
  }
  interface HTMLElementEventMap {
    'minnow-reject': CustomEvent<MinnowFileUploadRejectEventDetail>;
  }
}
