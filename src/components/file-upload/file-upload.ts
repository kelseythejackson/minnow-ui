import { LitElement, html, nothing, svg, type ComplexAttributeConverter } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { actAfterClick, forwardHostClick } from '../../internal/activation.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { FieldMixin, errorIcon } from '../../internal/field.js';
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

/** What the status says after a change, as `statusFormatter` receives it. */
export type MinnowFileUploadStatus =
  | { kind: 'added'; count: number }
  | { kind: 'removed'; name: string }
  | { kind: 'duplicate'; name: string };

/** The status text in place of the `filesAdded`, `fileRemoved`, and `fileAlreadyChosen` terms. */
export type MinnowFileUploadStatusFormatter = (status: MinnowFileUploadStatus) => string;

/**
 * A refused file's text in place of the `fileRejected` term: the file, the reason, and the limit
 * as shown ("10 MB", "3"; `''` for `type`).
 */
export type MinnowFileUploadRejectionFormatter = (
  file: File,
  reason: MinnowFileRejectReason,
  limit: string,
) => string;

/** @internal Test hook: shows the pending status now instead of a frame later. */
export const statusTick = Symbol('minnow.fileUpload.statusTick');

/**
 * Whether `file` matches `accept`, as HTML describes it for the picker: `.ext` matches the name's
 * end without regard to case, `type/*` the MIME type's prefix, and anything else the whole MIME
 * type. A file with no type passes only through an extension. An empty `accept` takes any file.
 */
export function acceptsFile(accept: string, file: File): boolean {
  const tokens = accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (!type) return false;
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

/** The same file chosen twice: same name, size, and modification time (decision E). */
const sameFile = (a: File, b: File): boolean =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/** A `FileList` holding `files`, in order. */
const toFileList = (files: readonly File[]): FileList => {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  return transfer.files;
};

/** Whether a drag carries files (not text or a link). */
const carriesFiles = (event: DragEvent): boolean =>
  [...(event.dataTransfer?.types ?? [])].includes('Files');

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
 * @csspart remove - The button that removes a file, named for its file ("Remove report.pdf").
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
 * @cssprop --minnow-file-upload-min-inline-size - The narrowest the element gets when nothing gives it a width (a centred flex column, an inline-block parent); never wider than its container. Falls back to `--minnow-size-file-upload` (20rem).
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
 * @cssprop --minnow-file-upload-hint-font-size - The hint's size (also `-line-height`, `-font-weight`, `-letter-spacing`). Falls back to `--minnow-type-body-sm-font-size`.
 * @cssprop --minnow-file-upload-error-font-size - The error's and the rejections' size (also `-line-height`, `-font-weight`, `-letter-spacing`). Falls back to `--minnow-type-body-sm-font-size`.
 * @cssprop --minnow-file-upload-rejection-bg - A refused file's row. Falls back to `--minnow-color-danger-bg`.
 *
 * @prop {(status: MinnowFileUploadStatus) => string} statusFormatter - The status announced after a change: `{ kind: 'added', count }`, `{ kind: 'removed', name }`, or `{ kind: 'duplicate', name }`. Default: the locale's `filesAdded` ("2 files added"), `fileRemoved` ("report.pdf removed"), and `fileAlreadyChosen` ("report.pdf is already chosen") terms.
 * @prop {(file: File, reason: 'type' | 'size' | 'count', limit: string) => string} rejectionFormatter - A refused file's text, listed and announced. Default: the locale's `fileRejected` term ("notes.txt wasn't added: larger than 10 MB").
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

  /**
   * The status announced after a change, in place of the locale's `filesAdded` ("2 files
   * added"), `fileRemoved` ("report.pdf removed"), and `fileAlreadyChosen` ("report.pdf is
   * already chosen") terms. `undefined` until set.
   */
  @property({ attribute: false }) statusFormatter?: MinnowFileUploadStatusFormatter;

  /**
   * A refused file's text, listed and announced, in place of the locale's `fileRejected` term
   * ("notes.txt wasn't added: larger than 10 MB"). `undefined` until set.
   */
  @property({ attribute: false }) rejectionFormatter?: MinnowFileUploadRejectionFormatter;

  private readonly localize = new LocalizeController(this);

  /** Files refused by the last pick or drop; cleared by the next change (decision E). */
  @state() private rejections: Array<{ file: File; reason: MinnowFileRejectReason }> = [];

  /** The live region's text: emptied, then set a frame later (Copy Button's rule). */
  @state() private statusText = '';
  private pendingStatus: string | null = null;
  private statusFrame = 0;

  /** Files are being dragged over the panel; enters minus leaves, as children are crossed. */
  @state() private dragging = false;
  private dragDepth = 0;
  private dragCount: number | undefined = undefined;

  /** Where focus goes after a removal re-renders: an index into the list, or -1 for the trigger. */
  private focusAfterRender: number | null = null;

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

  override connectedCallback(): void {
    super.connectedCallback();
    // Capture phase, after the mixin's disabled check (registered first in super).
    this.addEventListener('click', this.forwardHostClick, { capture: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    cancelAnimationFrame(this.statusFrame);
    this.pendingStatus = null;
    this.endDrag();
  }

  /**
   * Opens the picker, as `input.showPicker()`: throws `NotAllowedError` without a user
   * activation, and `InvalidStateError` while disabled.
   */
  showPicker(): void {
    const input = this.validationTarget();
    if (!input) throw new DOMException('Not rendered yet', 'InvalidStateError');
    input.showPicker();
  }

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
    // No state to restore: native file inputs aren't restored either (spec, Form behavior).
    return { value: data, state: null };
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

  /** @internal Form reset: no files and no refusals, as a native file input; nothing fires. */
  override formResetCallback(): void {
    super.formResetCallback();
    this.rejections = [];
    this.files = emptyFiles();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.setCustomState('has-files', this.chosen.length > 0);
    this.setCustomState('dragover', this.dragging);
    if (this.focusAfterRender !== null) {
      const index = this.focusAfterRender;
      this.focusAfterRender = null;
      const removes = this.renderRoot.querySelectorAll<HTMLElement>('[part="remove"]');
      (removes[index] ?? this.describedControl)?.focus();
    }
  }

  /** @internal Test hook: shows the pending status now instead of a frame later. */
  [statusTick](): void {
    if (this.pendingStatus === null) return;
    cancelAnimationFrame(this.statusFrame);
    this.statusText = this.pendingStatus;
    this.pendingStatus = null;
  }

  /** `el.click()` and `<label for>` act as a click on "Choose files" (activation.ts). */
  private readonly forwardHostClick = (event: MouseEvent): void => {
    forwardHostClick(this, event, () => this.describedControl);
  };

  /** "Choose files": opens the picker once the page's listeners have seen the click. */
  private readonly handleButtonClick = (event: MouseEvent): void => {
    actAfterClick(event, () => this.openPicker());
  };

  /**
   * A click on the panel's empty area opens the picker and focuses the trigger (decision C); a
   * click on a button, the list, or a control or link in slotted content does what it does.
   */
  private readonly handleZoneClick = (event: MouseEvent): void => {
    if (this.isDisabled || event.defaultPrevented) return;
    const inside = event
      .composedPath()
      .some(
        (node) =>
          node instanceof Element &&
          (['a', 'button', 'input', 'select', 'textarea'].includes(node.localName) ||
            node.getAttribute('part') === 'list'),
      );
    if (inside) return;
    this.describedControl?.focus();
    this.openPicker();
  };

  private openPicker(): void {
    if (this.isDisabled) return;
    this.validationTarget()?.click();
  }

  /** The inner input's own events: its files aren't the host's, so they stop here (decision F). */
  private readonly stopInnerEvent = (event: Event): void => {
    event.stopPropagation();
  };

  private readonly handlePicked = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const picked = [...(input.files ?? [])];
    if (picked.length) this.addFiles(picked, []);
  };

  /** The picker closed without a choice: `cancel` on the host, as native. */
  private readonly handleCancel = (event: Event): void => {
    event.stopPropagation();
    this.dispatchEvent(new Event('cancel', { bubbles: true }));
  };

  private readonly handleRemoveClick = (event: MouseEvent): void => {
    const button = event.currentTarget as HTMLElement;
    const hadFocus = this.shadowRoot?.activeElement === button;
    const index = [...this.renderRoot.querySelectorAll('[part="remove"]')].indexOf(button);
    actAfterClick(event, () => this.removeAt(index, hadFocus));
  };

  /**
   * Removes one file. Focus, if it was on that file's button, goes to the next file's button,
   * else the previous one's, else "Choose files" (spec, Focus rules).
   */
  private removeAt(index: number, moveFocus: boolean): void {
    const file = this.chosen[index];
    if (this.isDisabled || !file) return;
    const rest = [...this.chosen].filter((_, i) => i !== index);
    if (moveFocus) this.focusAfterRender = rest.length ? Math.min(index, rest.length - 1) : -1;
    this.rejections = [];
    this.commit(rest);
    this.announce(this.statusOf({ kind: 'removed', name: file.name }));
  }

  /**
   * Adds picked or dropped files under the limits (decision E): refused files never get in; with
   * `multiple` new files join the list (a file already chosen is skipped), else one replaces it.
   */
  private addFiles(incoming: readonly File[], folders: readonly File[]): void {
    const rejected: Array<{ file: File; reason: MinnowFileRejectReason }> = folders.map((file) => ({
      file,
      reason: 'type',
    }));
    const added: File[] = [];
    const duplicates: File[] = [];
    if (!this.multiple && incoming.length > 1) {
      for (const file of incoming) rejected.push({ file, reason: 'count' });
    } else {
      const kept = this.multiple ? [...this.chosen] : [];
      const limit = this.multiple ? this.maxFiles : 1;
      for (const file of incoming) {
        if (!acceptsFile(this.accept, file)) rejected.push({ file, reason: 'type' });
        else if (this.maxFileSize !== undefined && file.size > this.maxFileSize) {
          rejected.push({ file, reason: 'size' });
        } else if ([...kept, ...added].some((f) => sameFile(f, file))) duplicates.push(file);
        else if (limit !== undefined && kept.length + added.length >= limit) {
          rejected.push({ file, reason: 'count' });
        } else added.push(file);
      }
      if (added.length) this.commit([...kept, ...added]);
    }
    this.rejections = rejected;
    const messages = [
      added.length ? this.statusOf({ kind: 'added', count: added.length }) : '',
      ...duplicates.map((f) => this.statusOf({ kind: 'duplicate', name: f.name })),
      ...rejected.map((r) => this.rejectionText(r.file, r.reason)),
    ].filter(Boolean);
    if (messages.length) this.announce(messages.join('. '));
    if (rejected.length) {
      this.dispatchEvent(
        new CustomEvent<MinnowFileUploadRejectEventDetail>('minnow-reject', {
          detail: { rejected },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /** Sets the files from a user change: user-invalid timing, then `input` and `change`. */
  private commit(files: readonly File[]): void {
    this.files = toFileList(files);
    this.userValidity = true;
    this.syncFormState();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Empties the live region, then sets it a frame later, so a repeat is a new change. */
  private announce(message: string): void {
    cancelAnimationFrame(this.statusFrame);
    this.statusText = '';
    this.pendingStatus = message;
    this.statusFrame = requestAnimationFrame(() => this[statusTick]());
  }

  private statusOf(status: MinnowFileUploadStatus): string {
    if (this.statusFormatter) return this.statusFormatter(status);
    if (status.kind === 'added') return this.localize.term('filesAdded', status.count);
    if (status.kind === 'removed') return this.localize.term('fileRemoved', status.name);
    return this.localize.term('fileAlreadyChosen', status.name);
  }

  private rejectionText(file: File, reason: MinnowFileRejectReason): string {
    const lang = this.localize.lang;
    const limit =
      reason === 'size' && this.maxFileSize !== undefined
        ? formatSize(this.maxFileSize, lang)
        : reason === 'count'
          ? new Intl.NumberFormat(lang).format(this.multiple ? (this.maxFiles ?? 1) : 1)
          : '';
    if (this.rejectionFormatter) return this.rejectionFormatter(file, reason, limit);
    return this.localize.term('fileRejected', file.name, reason, limit);
  }

  // Dropping. `dragover` and `drop` are cancelled on the panel only, and also while disabled, so
  // a file dropped on a disabled field isn't opened by the browser (spec, flagged risks).

  private readonly handleDragEnter = (event: DragEvent): void => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    this.dragDepth += 1;
    if (this.isDisabled || this.dragging) return;
    const items = [...(event.dataTransfer?.items ?? [])].filter((i) => i.kind === 'file');
    this.dragCount = items.length || undefined;
    this.dragging = true;
  };

  private readonly handleDragOver = (event: DragEvent): void => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = this.isDisabled ? 'none' : 'copy';
  };

  private readonly handleDragLeave = (event: DragEvent): void => {
    if (!carriesFiles(event)) return;
    this.dragDepth = Math.max(0, this.dragDepth - 1);
    if (this.dragDepth === 0) this.endDrag();
  };

  private readonly handleDrop = (event: DragEvent): void => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    this.endDrag();
    if (this.isDisabled || !event.dataTransfer) return;
    // A dropped folder arrives as a File that can't be read: refused as `type`. Entries are read
    // during the drop event; they're gone afterwards.
    const files: File[] = [];
    const folders: File[] = [];
    const items = [...event.dataTransfer.items].filter((i) => i.kind === 'file');
    if (items.length) {
      for (const item of items) {
        const file = item.getAsFile();
        if (!file) continue;
        const entry = item.webkitGetAsEntry?.();
        (entry?.isDirectory ? folders : files).push(file);
      }
    } else files.push(...event.dataTransfer.files);
    if (files.length || folders.length) this.addFiles(files, folders);
  };

  private endDrag(): void {
    this.dragDepth = 0;
    this.dragCount = undefined;
    this.dragging = false;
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
      <div
        part="drop-zone"
        @click=${this.handleZoneClick}
        @dragenter=${this.handleDragEnter}
        @dragover=${this.handleDragOver}
        @dragleave=${this.handleDragLeave}
        @drop=${this.handleDrop}
      >
        <span part="icon" aria-hidden="true">${uploadIcon}</span>
        <span part="drop-text">
          ${
            this.dragging
              ? this.localize.term('dropToAdd', this.dragCount)
              : hasFiles
                ? this.localize.term('filesChosen', files.length)
                : html`<span class="fine"
                      ><slot name="drop-text"
                        >${this.localize.term('dropFiles', this.multiple)}</slot
                      ></span
                    ><span class="coarse"
                      >${this.localize.term('noFileChosen', this.multiple)}</span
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
          @click=${this.handleButtonClick}
        >
          <span id="button-text"><slot name="button">${buttonText}</slot></span>
        </button>
        ${
          hasFiles
            ? html`<ul part="list" role="list" aria-label=${this.localize.term('chosenFiles')}>
                ${repeat(
                  files,
                  (file) => file,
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
                        @click=${this.handleRemoveClick}
                      >
                        <span aria-hidden="true">${removeIcon}</span>
                      </button>
                    </li>`,
                )}
              </ul>`
            : nothing
        }
        ${
          this.rejections.length
            ? html`<ul part="rejections" role="list">
                ${this.rejections.map(
                  (r) =>
                    html`<li>
                      <span class="rejection-icon" aria-hidden="true">${errorIcon}</span
                      ><span>${this.rejectionText(r.file, r.reason)}</span>
                    </li>`,
                )}
              </ul>`
            : nothing
        }
      </div>
      ${this.renderError()}
      <span data-selection hidden>${this.selectionText()}</span>
      <div part="status" role="status">${this.statusText}</div>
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
        @input=${this.stopInnerEvent}
        @change=${this.handlePicked}
        @cancel=${this.handleCancel}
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
