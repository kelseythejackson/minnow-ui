import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { MinnowFileUpload, acceptsFile, statusTick } from './file-upload.js';
import type { MinnowFileUploadRejectEventDetail } from './file-upload.js';
import { lookup } from '../../internal/localize.js';
import '../tooltip/tooltip.js';

// Stage 3 smoke test: the element registers, renders, and holds the approved API's defaults.
// Semantics, keyboard, styling, and form tests come with Stages 4–7. Assertions compare
// strings, numbers, or booleans, never DOM nodes (CLAUDE.md section 5).

const fileList = (...names: string[]): FileList => {
  const transfer = new DataTransfer();
  for (const name of names) transfer.items.add(new File(['x'], name, { type: 'text/plain' }));
  return transfer.files;
};

describe('minnow-file-upload (scaffold)', () => {
  it('registers, renders its base part, and starts with the approved defaults', async () => {
    const el = await fixture<MinnowFileUpload>(html`<minnow-file-upload></minnow-file-upload>`);

    await expect(customElements.get('minnow-file-upload') === MinnowFileUpload).to.equal(true);
    await expect(el instanceof MinnowFileUpload).to.equal(true);
    await expect(el.shadowRoot!.querySelector('[part="base"]') !== null).to.equal(true);
    await expect(
      (MinnowFileUpload as unknown as { formAssociated: boolean }).formAssociated,
    ).to.equal(true);

    await expect(el.files.length).to.equal(0);
    await expect(el.value).to.equal('');
    await expect(el.accept).to.equal('');
    await expect(el.multiple).to.equal(false);
    await expect(el.maxFileSize).to.equal(undefined);
    await expect(el.maxFiles).to.equal(undefined);
    await expect(el.capture).to.equal(undefined);
    await expect(el.required).to.equal(false);
    await expect(el.disabled).to.equal(false);
    await expect(el.name).to.equal('');
    await expect(el.label).to.equal(undefined);
    await expect(el.hideLabel).to.equal(false);
    await expect(el.hint).to.equal(undefined);
    await expect(el.error).to.equal('');
    // No role or aria-* written on the host (CLAUDE.md 3.3).
    await expect(
      el
        .getAttributeNames()
        .filter((n) => n === 'role' || n.startsWith('aria-'))
        .join(),
    ).to.equal('');
  });

  it('reads attributes, ignoring unusable limits and capture values', async () => {
    const el = await fixture<MinnowFileUpload>(html`
      <minnow-file-upload
        accept=".pdf,image/*"
        multiple
        max-file-size="1048576"
        max-files="3"
        capture="environment"
        required
        name="docs"
        label="Attachments"
        hint="PDF or PNG"
      ></minnow-file-upload>
    `);
    await expect(el.accept).to.equal('.pdf,image/*');
    await expect(el.multiple).to.equal(true);
    await expect(el.maxFileSize).to.equal(1048576);
    await expect(el.maxFiles).to.equal(3);
    await expect(el.capture).to.equal('environment');
    await expect(el.required).to.equal(true);
    await expect(el.name).to.equal('docs');
    await expect(el.label).to.equal('Attachments');
    await expect(el.hint).to.equal('PDF or PNG');

    el.setAttribute('max-file-size', '0');
    el.setAttribute('max-files', 'many');
    el.setAttribute('capture', 'sideways');
    await expect(el.maxFileSize).to.equal(undefined);
    await expect(el.maxFiles).to.equal(undefined);
    await expect(el.capture).to.equal(undefined);
  });

  it('holds files set from code; value follows native, and setting it to "" clears', async () => {
    const el = await fixture<MinnowFileUpload>(
      html`<minnow-file-upload multiple></minnow-file-upload>`,
    );
    el.files = fileList('report.pdf', 'photo.png');
    await expect(el.files.length).to.equal(2);
    await expect(el.value).to.equal('C:\\fakepath\\report.pdf');

    el.value = 'other.txt';
    await expect(el.files.length).to.equal(2);

    el.value = '';
    await expect(el.files.length).to.equal(0);
    await expect(el.value).to.equal('');
  });
});

// Stage 4: semantics. Name, role, and state are asserted in the DOM in every engine (and in
// Chromium's tree through CDP by hand, file-upload.spec.md); axe covers each state.

const upload = async (markup: string): Promise<MinnowFileUpload> => {
  const wrapper = await fixture<HTMLElement>(`<div>${markup}</div>`);
  const el = wrapper.querySelector('minnow-file-upload')!;
  await el.updateComplete;
  return el;
};

const part = (el: MinnowFileUpload, name: string): HTMLElement =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

const text = (node: Element | null | undefined): string =>
  (node?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** The text a slot shows: its assigned nodes, else its fallback. */
const slotText = (slot: HTMLSlotElement | null): string => {
  if (!slot) return '';
  const assigned = slot.assignedNodes({ flatten: true });
  return assigned.length
    ? assigned
        .map((n) => n.textContent ?? '')
        .join('')
        .trim()
    : text(slot);
};

/** The trigger's name as aria-labelledby builds it: the label, then the button text. */
const triggerName = (el: MinnowFileUpload): string => {
  const button = part(el, 'button');
  return (button.getAttribute('aria-labelledby') ?? '')
    .split(' ')
    .map((id) => el.shadowRoot!.getElementById(id))
    .map((node) => slotText(node?.querySelector('slot') ?? null))
    .filter(Boolean)
    .join(' ');
};

/** The trigger's description, element by element. */
const description = (el: MinnowFileUpload): string[] =>
  (part(el, 'button').ariaDescribedByElements ?? []).map((e) =>
    e.querySelector('slot') ? slotText(e.querySelector('slot')) : text(e),
  );

describe('minnow-file-upload semantics', () => {
  it('renders a native trigger button named by the label, then its text', async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    const button = part(el, 'button');
    await expect(button.localName).to.equal('button');
    await expect(button.getAttribute('type')).to.equal('button');
    await expect(triggerName(el)).to.equal('Photo Choose file');
    await expect(el.shadowRoot!.activeElement === null).to.equal(true);
    el.focus();
    await expect(el.shadowRoot!.activeElement?.getAttribute('part') ?? '').to.equal('button');
  });

  it('names the trigger from the label slot, and from the button slot', async () => {
    const el = await upload(`
      <minnow-file-upload multiple>
        <span slot="label">Attachments</span>
        <span slot="button">Browse</span>
      </minnow-file-upload>
    `);
    await expect(triggerName(el)).to.equal('Attachments Browse');
  });

  it('says "Choose files" with multiple and "Replace file" once a single file is chosen', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    await expect(triggerName(el)).to.equal('Docs Choose files');
    el.files = fileList('a.pdf');
    await el.updateComplete;
    await expect(triggerName(el)).to.equal('Docs Choose files');
    el.multiple = false;
    await el.updateComplete;
    await expect(triggerName(el)).to.equal('Docs Replace file');
  });

  it('keeps a hidden label as the name', async () => {
    const el = await upload(`<minnow-file-upload label="Photo" hide-label></minnow-file-upload>`);
    await expect(triggerName(el)).to.equal('Photo Choose file');
    await expect(getComputedStyle(part(el, 'label')).position).to.equal('absolute');
  });

  it('describes the trigger with the hint, then the selection', async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" hint="PDF, up to 10 MB" multiple></minnow-file-upload>`,
    );
    await expect(description(el).join(' | ')).to.equal('PDF, up to 10 MB | No files chosen');
    el.files = fileList('a.pdf', 'b.pdf');
    await el.updateComplete;
    await expect(description(el).join(' | ')).to.equal('PDF, up to 10 MB | 2 files chosen');
    // The selection is read through the description only, never twice in browse mode.
    await expect((el.shadowRoot!.querySelector('[data-selection]') as HTMLElement).hidden).to.equal(
      true,
    );
  });

  it('describes with "No file chosen" without a hint, and a formatter replaces it', async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    await expect(description(el).join(' | ')).to.equal('No file chosen');
    el.selectionFormatter = (count, multiple) => `${count} of ${multiple ? 'many' : 'one'}`;
    await el.updateComplete;
    await expect(description(el).join(' | ')).to.equal('0 of one');
  });

  it('adds the error after the selection, and marks the trigger invalid', async () => {
    const el = await upload(
      `<minnow-file-upload label="Photo" hint="PNG" error="Choose a photo"></minnow-file-upload>`,
    );
    await expect(description(el).join(' | ')).to.equal('PNG | No file chosen | Choose a photo');
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('true');
    await expect(el.matches(':state(user-invalid)')).to.equal(true);
    el.error = '';
    await el.updateComplete;
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('false');
    await expect(part(el, 'error').hidden).to.equal(true);
  });

  it('keeps a tooltip description after its own', async () => {
    const el = await upload(`
      <minnow-file-upload id="up" label="Photo" hint="PNG"></minnow-file-upload>
      <minnow-tooltip for="up">Shown on your profile</minnow-tooltip>
    `);
    const tooltip = el.parentElement!.querySelector('minnow-tooltip')!;
    await tooltip.updateComplete;
    await el.updateComplete;
    const elements = part(el, 'button').ariaDescribedByElements ?? [];
    await expect(elements.length).to.equal(3);
    await expect(elements[2] === tooltip).to.equal(true);
    el.hint = 'JPEG';
    await el.updateComplete;
    await expect((part(el, 'button').ariaDescribedByElements ?? []).length).to.equal(3);
  });

  it('is required through validity, and invalid only after a submit attempt', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form><minnow-file-upload label="Photo" name="photo" required></minnow-file-upload></form>
    `);
    const el = form.querySelector('minnow-file-upload')!;
    await el.updateComplete;
    // No aria-required: ARIA doesn't allow it on a button, and Chromium exposes none on a native
    // required file input either (measured); the error after a submit attempt says it.
    await expect(part(el, 'button').hasAttribute('aria-required')).to.equal(false);
    await expect(el.validity.valueMissing).to.equal(true);
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('false');
    await expect(form.checkValidity()).to.equal(false);
    await el.updateComplete;
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('true');
    await expect(text(part(el, 'error'))).to.equal(el.validationMessage);
    el.files = fileList('me.png');
    await el.updateComplete;
    await expect(el.validity.valid).to.equal(true);
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('false');
  });

  it('lists chosen files in a named list, each with a named remove button', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    await expect(el.shadowRoot!.querySelector('[part="list"]') === null).to.equal(true);
    el.files = fileList('report.pdf', 'README');
    await el.updateComplete;
    const list = part(el, 'list');
    await expect(list.localName).to.equal('ul');
    await expect(list.getAttribute('aria-label')).to.equal('Chosen files');
    const items = [...list.querySelectorAll('[part="item"]')];
    await expect(items.map((i) => i.localName).join()).to.equal('li,li');
    await expect(items.map((i) => text(i.querySelector('[part="file-name"]'))).join()).to.equal(
      'report.pdf,README',
    );
    await expect(
      items.map((i) => i.querySelector('[part="remove"]')!.getAttribute('aria-label')).join(),
    ).to.equal('Remove report.pdf,Remove README');
    await expect(
      items.map((i) => i.querySelector('[part="file-type"]')!.getAttribute('aria-hidden')).join(),
    ).to.equal('true,true');
    await expect(text(items[0].querySelector('[part="file-type"]'))).to.equal('PDF');
    await expect(text(items[1].querySelector('[part="file-type"]'))).to.equal('');
    await expect(el.matches(':state(has-files)')).to.equal(true);
  });

  it("formats sizes in the element's language, in decimal units", async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(512)], 'small.txt'));
    transfer.items.add(new File([new Uint8Array(2_400_000)], 'big.bin'));
    el.files = transfer.files;
    await el.updateComplete;
    const sizes = [...el.shadowRoot!.querySelectorAll('[part="file-size"]')].map(text);
    await expect(sizes.join(' | ')).to.equal('512 bytes | 2.4 MB');
    el.lang = 'de';
    el.requestUpdate();
    await el.updateComplete;
    await expect(text(el.shadowRoot!.querySelectorAll('[part="file-size"]')[1])).to.equal('2,4 MB');
  });

  it('shows the status line: the drop text, then the count', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    await expect(slotText(part(el, 'drop-text').querySelector('slot'))).to.equal('Drop files here');
    el.files = fileList('a.pdf');
    await el.updateComplete;
    await expect(text(part(el, 'drop-text'))).to.equal('1 file chosen');
  });

  it('renders an empty status region, a role-less drop zone, and a hidden icon', async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    const status = part(el, 'status');
    await expect(status.getAttribute('role')).to.equal('status');
    await expect(status.textContent).to.equal('');
    await expect(part(el, 'drop-zone').hasAttribute('role')).to.equal(false);
    await expect(part(el, 'icon').getAttribute('aria-hidden')).to.equal('true');
  });

  it('keeps the native input hidden, out of the Tab order, with the constraints', async () => {
    const el = await upload(
      `<minnow-file-upload label="Photo" accept="image/*" capture="user" multiple required></minnow-file-upload>`,
    );
    const input = part(el, 'input') as HTMLInputElement;
    await expect(input.type).to.equal('file');
    await expect(input.hidden).to.equal(true);
    await expect(input.tabIndex).to.equal(-1);
    await expect(input.accept).to.equal('image/*');
    await expect(input.getAttribute('capture')).to.equal('user');
    await expect(input.multiple).to.equal(true);
    await expect(input.required).to.equal(true);
    el.files = fileList('a.png');
    await el.updateComplete;
    await expect(input.files?.length ?? 0).to.equal(1);
  });

  it('disables the trigger and every remove button, itself or through a fieldset', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <fieldset>
          <minnow-file-upload label="Docs" multiple></minnow-file-upload>
        </fieldset>
      </form>
    `);
    const el = form.querySelector('minnow-file-upload')!;
    el.files = fileList('a.pdf', 'b.pdf');
    el.disabled = true;
    await el.updateComplete;
    const buttons = () => [...el.shadowRoot!.querySelectorAll('button')];
    await expect(buttons().every((b) => b.disabled)).to.equal(true);
    await expect(el.matches(':state(disabled)')).to.equal(true);
    el.disabled = false;
    await el.updateComplete;
    await expect(buttons().some((b) => b.disabled)).to.equal(false);
    form.querySelector('fieldset')!.disabled = true;
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(buttons().every((b) => b.disabled)).to.equal(true);
  });

  it('writes no role or aria-* on the host in any state', async () => {
    const el = await upload(
      `<minnow-file-upload label="Photo" required error="Bad" multiple></minnow-file-upload>`,
    );
    el.files = fileList('a.png');
    await el.updateComplete;
    await expect(
      el
        .getAttributeNames()
        .filter((n) => n === 'role' || n.startsWith('aria-'))
        .join(),
    ).to.equal('');
  });
});

describe('minnow-file-upload form value', () => {
  it('submits each file under its name, or one empty file, as native', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form><minnow-file-upload name="docs" multiple></minnow-file-upload></form>
    `);
    const el = form.querySelector('minnow-file-upload')!;
    await el.updateComplete;
    let entries = new FormData(form).getAll('docs') as File[];
    await expect(entries.length).to.equal(1);
    await expect(entries[0].name).to.equal('');
    await expect(entries[0].size).to.equal(0);
    await expect(entries[0].type).to.equal('application/octet-stream');
    el.files = fileList('a.pdf', 'b.pdf');
    await el.updateComplete;
    entries = new FormData(form).getAll('docs') as File[];
    await expect(entries.map((f) => f.name).join()).to.equal('a.pdf,b.pdf');
  });

  it('clears on form reset', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form><minnow-file-upload name="docs" multiple></minnow-file-upload></form>
    `);
    const el = form.querySelector('minnow-file-upload')!;
    el.files = fileList('a.pdf');
    await el.updateComplete;
    form.reset();
    await el.updateComplete;
    await expect(el.files.length).to.equal(0);
    await expect(el.matches(':state(has-files)')).to.equal(false);
  });
});

describe('minnow-file-upload axe', () => {
  const variants: Array<[string, string]> = [
    ['label attribute', `<minnow-file-upload label="Photo"></minnow-file-upload>`],
    ['label slot', `<minnow-file-upload><span slot="label">Photo</span></minnow-file-upload>`],
    ['hidden label', `<minnow-file-upload label="Photo" hide-label></minnow-file-upload>`],
    [
      'hint and error',
      `<minnow-file-upload label="Photo" hint="PNG" error="Choose a photo"></minnow-file-upload>`,
    ],
    ['required', `<minnow-file-upload label="Photo" required></minnow-file-upload>`],
    ['disabled', `<minnow-file-upload label="Photo" disabled></minnow-file-upload>`],
    ['multiple', `<minnow-file-upload label="Docs" multiple></minnow-file-upload>`],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await upload(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }

  it('passes with files chosen, enabled and disabled', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    el.files = fileList('report.pdf', 'photo.png');
    await el.updateComplete;
    await expect(el.parentElement).to.be.accessible();
    el.disabled = true;
    await el.updateComplete;
    await expect(el.parentElement).to.be.accessible();
  });
});

// Stage 5: keyboard, focus, and the user's changes (pick, drop, remove). The picker can't be
// driven in tests: the hidden input's click() is stubbed, and a pick is simulated by setting its
// files and dispatching its change event (spec, flagged risks). Drops use synthetic DragEvents.

const file = (name: string, size = 1, type = ''): File =>
  new File([new Uint8Array(size)], name, { type, lastModified: 1 });

/** Stubs the hidden input's click(); returns how many times the picker would have opened. */
const stubPicker = (el: MinnowFileUpload): { opened: number } => {
  const calls = { opened: 0 };
  (part(el, 'input') as HTMLInputElement).click = () => {
    calls.opened += 1;
  };
  return calls;
};

/** The user picks `files` in the picker. */
const pick = (el: MinnowFileUpload, ...files: File[]): void => {
  const input = part(el, 'input') as HTMLInputElement;
  input.files = toList(files);
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
};

const toList = (files: File[]): FileList => {
  const transfer = new DataTransfer();
  for (const f of files) transfer.items.add(f);
  return transfer.files;
};

const drag = (target: Element, type: string, files: File[] = [], text = false): DragEvent => {
  const dataTransfer = new DataTransfer();
  if (text) dataTransfer.setData('text/plain', 'hello');
  for (const f of files) dataTransfer.items.add(f);
  const event = new DragEvent(type, {
    bubbles: true,
    composed: true,
    cancelable: true,
    dataTransfer,
  });
  target.dispatchEvent(event);
  return event;
};

/** Records the host's events by type, in order. */
const record = (el: MinnowFileUpload, ...types: string[]): string[] => {
  const log: string[] = [];
  for (const type of types) el.addEventListener(type, () => log.push(type));
  return log;
};

const names = (el: MinnowFileUpload): string => [...el.files].map((f) => f.name).join();

const focused = (el: MinnowFileUpload): string => {
  const active = el.shadowRoot!.activeElement;
  if (!active) return document.activeElement?.id ? `#${document.activeElement.id}` : 'none';
  return active.getAttribute('aria-label') ?? active.getAttribute('part') ?? active.localName;
};

describe('minnow-file-upload accept matching', () => {
  it('matches extensions, MIME wildcards, and exact types as HTML describes', async () => {
    await expect(acceptsFile('', file('a.exe'))).to.equal(true);
    await expect(acceptsFile('.pdf', file('Report.PDF'))).to.equal(true);
    await expect(acceptsFile('.pdf', file('report.pdf.txt'))).to.equal(false);
    await expect(acceptsFile('image/*', file('a.png', 1, 'image/png'))).to.equal(true);
    await expect(acceptsFile('image/*', file('a.pdf', 1, 'application/pdf'))).to.equal(false);
    await expect(acceptsFile('application/pdf', file('a', 1, 'application/pdf'))).to.equal(true);
    await expect(acceptsFile(' .PNG , image/jpeg ', file('x.png'))).to.equal(true);
    // A file with no type passes only on an extension.
    await expect(acceptsFile('image/*', file('photo'))).to.equal(false);
  });
});

describe('minnow-file-upload keyboard and focus', () => {
  it('Tab moves through "Choose files", then each remove button, as native buttons do', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <input id="a" /><button id="native">Native</button>
        <input id="before" />
        <minnow-file-upload label="Docs" multiple></minnow-file-upload>
        <input id="after" />
      </div>
    `);
    const el = wrapper.querySelector('minnow-file-upload')!;
    el.files = fileList('a.pdf', 'b.pdf');
    await el.updateComplete;
    await expect(el.hasAttribute('tabindex')).to.equal(false);

    wrapper.querySelector<HTMLInputElement>('#a')!.focus();
    await sendKeys({ press: 'Tab' });
    const nativeIsTabbable = document.activeElement?.id === 'native';

    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    const stops: string[] = [];
    for (let i = 0; i < 4; i++) {
      await sendKeys({ press: 'Tab' });
      stops.push(focused(el));
    }
    // WebKit (Safari defaults) leaves native buttons out of the Tab order: so does this.
    await expect(nativeIsTabbable ? stops.join(' > ') : stops[0]).to.equal(
      nativeIsTabbable ? 'button > Remove a.pdf > Remove b.pdf > #after' : '#after',
    );
    if (!nativeIsTabbable) return;
    await sendKeys({ press: 'Shift+Tab' });
    await expect(focused(el)).to.equal('Remove b.pdf');
  });

  it('focus() lands on "Choose files", before the remove buttons', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    el.files = fileList('a.pdf');
    await el.updateComplete;
    el.focus();
    await expect(focused(el)).to.equal('button');
  });

  for (const key of ['Enter', ' ']) {
    it(`${key === ' ' ? 'Space' : key} on "Choose files" opens the picker once`, async () => {
      const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
      const picker = stubPicker(el);
      el.focus();
      await sendKeys({ press: key === ' ' ? 'Space' : key });
      await expect(picker.opened).to.equal(1);
    });
  }

  it('el.click() opens the picker; preventDefault() on click cancels it', async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    const picker = stubPicker(el);
    const clicks = record(el, 'click');
    el.click();
    await expect(picker.opened).to.equal(1);
    await expect(clicks.length).to.equal(1);
    el.addEventListener('click', (e) => e.preventDefault(), { once: true });
    part(el, 'button').click();
    await expect(picker.opened).to.equal(1);
  });

  it('a <label for> click opens the picker', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <label for="up">Outside label</label>
        <minnow-file-upload id="up" label="Photo"></minnow-file-upload>
      </div>
    `);
    const el = wrapper.querySelector('minnow-file-upload')!;
    await el.updateComplete;
    const picker = stubPicker(el);
    wrapper.querySelector('label')!.click();
    await expect(picker.opened).to.equal(1);
  });

  it("a click on the panel opens the picker and focuses the trigger; buttons and the list don't", async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    el.files = fileList('a.pdf');
    await el.updateComplete;
    const picker = stubPicker(el);
    part(el, 'icon').click();
    await expect(picker.opened).to.equal(1);
    await expect(focused(el)).to.equal('button');
    part(el, 'file-name').click();
    await expect(picker.opened).to.equal(1);
  });

  it('opens nothing while disabled', async () => {
    const el = await upload(`<minnow-file-upload label="Photo" disabled></minnow-file-upload>`);
    const picker = stubPicker(el);
    el.click();
    part(el, 'drop-zone').click();
    await expect(picker.opened).to.equal(0);
  });

  const removal: Array<[string, string[], number, string, string]> = [
    ['first', ['a', 'b', 'c'], 0, 'b,c', 'Remove b'],
    ['middle', ['a', 'b', 'c'], 1, 'a,c', 'Remove c'],
    ['last', ['a', 'b', 'c'], 2, 'a,b', 'Remove b'],
    ['only', ['a'], 0, '', 'button'],
  ];
  for (const [which, start, index, left, target] of removal) {
    it(`Enter on the ${which} file's remove button removes it and focuses ${target}`, async () => {
      const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
      el.files = fileList(...start);
      await el.updateComplete;
      const log = record(el, 'input', 'change');
      el.shadowRoot!.querySelectorAll<HTMLElement>('[part="remove"]')[index].focus();
      await sendKeys({ press: 'Enter' });
      await el.updateComplete;
      await expect(names(el)).to.equal(left);
      await expect(focused(el)).to.equal(target);
      await expect(log.join()).to.equal('input,change');
    });
  }

  it('Space on a remove button removes the file', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    el.files = fileList('a', 'b');
    await el.updateComplete;
    el.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!.focus();
    await sendKeys({ press: 'Space' });
    await el.updateComplete;
    await expect(names(el)).to.equal('b');
  });

  it('a canceled click on a remove button removes nothing', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    el.files = fileList('a', 'b');
    await el.updateComplete;
    el.addEventListener('click', (e) => e.preventDefault(), { once: true });
    el.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!.click();
    await el.updateComplete;
    await expect(names(el)).to.equal('a,b');
  });
});

describe('minnow-file-upload picking', () => {
  it("a pick fires input then change; the inner input's own input never reaches the page", async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    const log = record(el, 'input', 'change');
    let inputValidity = '';
    el.addEventListener('input', () => {
      inputValidity = names(el);
    });
    pick(el, file('me.png'));
    await expect(log.join()).to.equal('input,change');
    await expect(inputValidity).to.equal('me.png');
  });

  it('with multiple a second pick adds; without, it replaces', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    pick(el, file('a'));
    pick(el, file('b'), file('c'));
    await expect(names(el)).to.equal('a,b,c');
    el.multiple = false;
    await el.updateComplete;
    pick(el, file('d'));
    await expect(names(el)).to.equal('d');
  });

  it('skips a file already chosen and says so, firing nothing', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    pick(el, file('a'));
    const log = record(el, 'input', 'change', 'minnow-reject');
    pick(el, file('a'));
    el[statusTick]();
    await el.updateComplete;
    await expect(names(el)).to.equal('a');
    await expect(log.join()).to.equal('');
    await expect(text(part(el, 'status'))).to.equal('a is already chosen');
  });

  it('refuses files outside accept, over max-file-size, and past max-files', async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" multiple accept=".pdf" max-file-size="10000000" max-files="2"></minnow-file-upload>`,
    );
    const log = record(el, 'input', 'change', 'minnow-reject');
    let detail: MinnowFileUploadRejectEventDetail | undefined;
    el.addEventListener('minnow-reject', (e) => {
      detail = e.detail;
    });
    pick(
      el,
      file('a.pdf'),
      file('notes.txt'),
      file('big.pdf', 10_000_001),
      file('b.pdf'),
      file('c.pdf'),
    );
    await el.updateComplete;
    await expect(names(el)).to.equal('a.pdf,b.pdf');
    await expect(log.join()).to.equal('input,change,minnow-reject');
    await expect(detail!.rejected.map((r) => `${r.file.name}:${r.reason}`).join()).to.equal(
      'notes.txt:type,big.pdf:size,c.pdf:count',
    );
    const listed = [...part(el, 'rejections').querySelectorAll('li')].map(text);
    await expect(listed.join(' | ')).to.equal(
      "notes.txt wasn't added: not an accepted file type | big.pdf wasn't added: larger than 10 MB | c.pdf wasn't added: no more than 2 files",
    );
    el[statusTick]();
    await el.updateComplete;
    await expect(text(part(el, 'status'))).to.equal(`2 files added. ${listed.join('. ')}`);
  });

  it('fires only minnow-reject when nothing was added, and the next change clears the refusals', async () => {
    const el = await upload(
      `<minnow-file-upload label="Photo" accept="image/*"></minnow-file-upload>`,
    );
    const log = record(el, 'input', 'change', 'minnow-reject');
    pick(el, file('a.txt', 1, 'text/plain'));
    await el.updateComplete;
    await expect(log.join()).to.equal('minnow-reject');
    await expect(el.files.length).to.equal(0);
    await expect(el.shadowRoot!.querySelector('[part="rejections"]') !== null).to.equal(true);
    // The inner input doesn't keep the refused file.
    await expect((part(el, 'input') as HTMLInputElement).files?.length ?? 0).to.equal(0);
    pick(el, file('a.png', 1, 'image/png'));
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelector('[part="rejections"]') === null).to.equal(true);
  });

  it('the formatters replace the status and rejection text', async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" multiple accept=".pdf"></minnow-file-upload>`,
    );
    el.statusFormatter = (s) => (s.kind === 'added' ? `+${s.count}` : `${s.kind} ${s.name}`);
    el.rejectionFormatter = (f, reason, limit) => `${f.name}/${reason}/${limit}`;
    pick(el, file('a.pdf'), file('b.txt'));
    el[statusTick]();
    await el.updateComplete;
    await expect(text(part(el, 'status'))).to.equal('+1. b.txt/type/');
    el.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!.click();
    el[statusTick]();
    await el.updateComplete;
    await expect(text(part(el, 'status'))).to.equal('removed a.pdf');
  });

  it('announces a removal, emptying the region first so a repeat is announced', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    el.files = fileList('a', 'b');
    await el.updateComplete;
    el.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!.click();
    await el.updateComplete;
    await expect(text(part(el, 'status'))).to.equal('');
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(text(part(el, 'status'))).to.equal('a removed');
  });

  it("re-dispatches the picker's cancel on the host", async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    const log = record(el, 'cancel');
    part(el, 'input').dispatchEvent(new Event('cancel', { bubbles: true }));
    await expect(log.join()).to.equal('cancel');
  });

  it('becomes user-invalid after the user removes the last file of a required field', async () => {
    const el = await upload(`<minnow-file-upload label="Photo" required></minnow-file-upload>`);
    pick(el, file('a.png'));
    await el.updateComplete;
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('false');
    el.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!.click();
    await el.updateComplete;
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('true');
  });

  it('fires nothing for files set from code or a form reset', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form><minnow-file-upload name="f" multiple></minnow-file-upload></form>
    `);
    const el = form.querySelector('minnow-file-upload')!;
    const log = record(el, 'input', 'change', 'minnow-reject');
    el.files = fileList('a');
    form.reset();
    await el.updateComplete;
    await expect(log.join()).to.equal('');
  });
});

describe('minnow-file-upload dropping', () => {
  it('shows the drag-over state across children and adds dropped files', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    const zone = part(el, 'drop-zone');
    const files = [file('a.pdf'), file('b.pdf')];
    await expect(drag(zone, 'dragenter', files).defaultPrevented).to.equal(true);
    drag(part(el, 'icon'), 'dragenter', files);
    drag(zone, 'dragleave', files);
    await el.updateComplete;
    await expect(el.matches(':state(dragover)')).to.equal(true);
    await expect(text(part(el, 'drop-text'))).to.equal('Drop to add 2 files');
    await expect(drag(zone, 'dragover', files).defaultPrevented).to.equal(true);
    const log = record(el, 'input', 'change');
    await expect(drag(zone, 'drop', files).defaultPrevented).to.equal(true);
    await el.updateComplete;
    await expect(names(el)).to.equal('a.pdf,b.pdf');
    await expect(log.join()).to.equal('input,change');
    await expect(el.matches(':state(dragover)')).to.equal(false);
  });

  it('leaving the panel ends the drag-over state', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    const zone = part(el, 'drop-zone');
    drag(zone, 'dragenter', [file('a')]);
    drag(zone, 'dragleave', [file('a')]);
    await el.updateComplete;
    await expect(el.matches(':state(dragover)')).to.equal(false);
  });

  it('refuses several dropped files without multiple, with reason count', async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    let reasons = '';
    el.addEventListener('minnow-reject', (e) => {
      reasons = e.detail.rejected.map((r) => r.reason).join();
    });
    drag(part(el, 'drop-zone'), 'drop', [file('a'), file('b')]);
    await expect(el.files.length).to.equal(0);
    await expect(reasons).to.equal('count,count');
  });

  it('ignores drags of text, leaving them to the page', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    const zone = part(el, 'drop-zone');
    await expect(drag(zone, 'dragenter', [], true).defaultPrevented).to.equal(false);
    await expect(drag(zone, 'dragover', [], true).defaultPrevented).to.equal(false);
    await expect(drag(zone, 'drop', [], true).defaultPrevented).to.equal(false);
  });

  it("while disabled, cancels the drop (so the browser doesn't open the file) and adds nothing", async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" multiple disabled></minnow-file-upload>`,
    );
    const zone = part(el, 'drop-zone');
    drag(zone, 'dragenter', [file('a')]);
    await el.updateComplete;
    await expect(el.matches(':state(dragover)')).to.equal(false);
    await expect(drag(zone, 'drop', [file('a')]).defaultPrevented).to.equal(true);
    await expect(el.files.length).to.equal(0);
  });

  it("doesn't move focus on a drop", async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div><input id="other" /><minnow-file-upload label="Docs" multiple></minnow-file-upload></div>
    `);
    const el = wrapper.querySelector('minnow-file-upload')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#other')!.focus();
    drag(part(el, 'drop-zone'), 'drop', [file('a')]);
    await el.updateComplete;
    await expect(document.activeElement?.id).to.equal('other');
  });
});

// Stage 6: styling. Values are checked through computed styles against the tokens (tokens.css is
// loaded for the whole block, CLAUDE.md section 5); one instance stays connected so WebKit
// re-evaluates the shared stylesheet's media queries (section 5, shadow stylesheet media).

describe('minnow-file-upload styling', () => {
  let keeper: HTMLElement;

  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
    document.body.style.lineHeight = '1.5';
    keeper = document.createElement('minnow-file-upload');
    keeper.setAttribute('label', 'Keeper');
    document.body.append(keeper);
  });

  after(() => {
    keeper.remove();
    document.body.style.removeProperty('line-height');
  });

  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  const cs = (el: Element) => getComputedStyle(el);

  /** A CSS color or variable, resolved to rgb() through a probe. */
  const resolve = (value: string): string => {
    const probe = document.createElement('div');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  };

  /** A length or variable, resolved to px through a probe. */
  const length = (value: string): number => {
    const probe = document.createElement('div');
    probe.style.inlineSize = value;
    document.body.append(probe);
    const px = probe.getBoundingClientRect().width;
    probe.remove();
    return px;
  };

  /** Disables the transitions, so colors read final values (CLAUDE.md section 5). */
  const still = (el: MinnowFileUpload) =>
    el.style.setProperty('--minnow-motion-duration-short', '0s');

  const sized = async (markup: string, width = '40rem'): Promise<MinnowFileUpload> => {
    const el = await upload(`<div style="inline-size: ${width}">${markup}</div>`);
    still(el);
    await el.updateComplete;
    return el;
  };

  it('draws the panel from the tokens: surface, a 3:1 border, the box radius', async () => {
    const el = await sized(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    const zone = cs(part(el, 'drop-zone'));
    await expect(zone.backgroundColor).to.equal(resolve('var(--minnow-color-surface)'));
    await expect(zone.borderTopColor).to.equal(resolve('var(--minnow-color-border)'));
    await expect(zone.borderTopStyle).to.equal('solid');
    await expect(parseFloat(zone.borderTopWidth)).to.equal(length('var(--minnow-border-width)'));
    await expect(parseFloat(zone.borderStartStartRadius)).to.equal(
      length('var(--minnow-radius-box)'),
    );
  });

  it('keeps a minimum width in a shrink-to-fit parent, capped by a narrower container', async () => {
    // Inline-size containment gives the host no width of its own: in a centered flex column (the
    // docs site's example frame) it was 0px wide.
    const centered = await upload(
      `<form style="display: flex; flex-direction: column; align-items: center; inline-size: 40rem">
        <minnow-file-upload label="CV"></minnow-file-upload>
      </form>`,
    );
    await centered.updateComplete;
    await expect(centered.getBoundingClientRect().width).to.equal(
      length('var(--minnow-size-file-upload)'),
    );
    centered.style.setProperty('--minnow-file-upload-min-inline-size', '300px');
    await expect(centered.getBoundingClientRect().width).to.equal(300);

    const narrow = await upload(
      `<div style="display: flex; flex-direction: column; align-items: center; inline-size: 200px">
        <minnow-file-upload label="CV"></minnow-file-upload>
      </div>`,
    );
    await narrow.updateComplete;
    await expect(narrow.getBoundingClientRect().width).to.equal(200);
  });

  it('component tokens win over the semantic fallbacks', async () => {
    const el = await sized(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    el.style.setProperty('--minnow-file-upload-zone-bg', 'rgb(1, 2, 3)');
    el.style.setProperty('--minnow-file-upload-icon-tile-size', '50px');
    el.style.setProperty('--minnow-button-bg', 'rgb(4, 5, 6)');
    await expect(cs(part(el, 'drop-zone')).backgroundColor).to.equal('rgb(1, 2, 3)');
    await expect(part(el, 'icon').getBoundingClientRect().width).to.equal(50);
    await expect(cs(part(el, 'button')).backgroundColor).to.equal('rgb(4, 5, 6)');
  });

  it('wide: icon, status and hint, then the button at the inline end, in both directions', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const el = await sized(
        `<minnow-file-upload label="Docs" hint="PDF" dir="${dir}"></minnow-file-upload>`,
      );
      const icon = part(el, 'icon').getBoundingClientRect();
      const text = part(el, 'drop-text').getBoundingClientRect();
      const hint = part(el, 'hint').getBoundingClientRect();
      const button = part(el, 'button').getBoundingClientRect();
      const order =
        dir === 'ltr'
          ? icon.right <= text.left && text.right <= button.left
          : icon.left >= text.right && text.left >= button.right;
      await expect(`${dir}:${order}:${hint.top >= text.bottom - 1}`).to.equal(`${dir}:true:true`);
    }
  });

  it('narrow (under 30rem): the button sits under the status line and fills the width', async () => {
    const el = await sized(
      `<minnow-file-upload label="Docs" hint="PDF"></minnow-file-upload>`,
      '20rem',
    );
    const zone = part(el, 'drop-zone').getBoundingClientRect();
    const hint = part(el, 'hint').getBoundingClientRect();
    const button = part(el, 'button').getBoundingClientRect();
    const padding = length('var(--minnow-space-4)');
    await expect(button.top >= hint.bottom).to.equal(true);
    await expect(Math.round(button.width)).to.equal(Math.round(zone.width - 2 * padding - 2));
  });

  it('no hint: the status line centers on the icon', async () => {
    const el = await sized(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    const icon = part(el, 'icon').getBoundingClientRect();
    const text = part(el, 'drop-text').getBoundingClientRect();
    const mid = (r: DOMRect) => r.top + r.height / 2;
    await expect(Math.abs(mid(icon) - mid(text)) <= 1).to.equal(true);
  });

  it("the trigger is Button's primary look, 40px tall; remove targets are 24×24", async () => {
    const el = await sized(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    el.files = fileList('a.pdf');
    await el.updateComplete;
    const button = part(el, 'button');
    await expect(cs(button).backgroundColor).to.equal(resolve('var(--minnow-color-action-bg)'));
    await expect(cs(button).color).to.equal(resolve('var(--minnow-color-action-fg)'));
    await expect(button.getBoundingClientRect().height).to.equal(
      length('var(--minnow-size-control-min)'),
    );
    const remove = part(el, 'remove').getBoundingClientRect();
    await expect(`${remove.width}x${remove.height}`).to.equal('24x24');
    await expect(part(el, 'item').getBoundingClientRect().height >= 40).to.equal(true);
  });

  it('secondary text reads the type roles: body-sm hint and error, caption sizes', async () => {
    const el = await sized(
      `<minnow-file-upload label="Docs" hint="PDF" error="Bad" multiple></minnow-file-upload>`,
    );
    el.files = fileList('a.pdf');
    await el.updateComplete;
    const sm = length('var(--minnow-type-body-sm-font-size)');
    const caption = length('var(--minnow-type-caption-font-size)');
    await expect(parseFloat(cs(part(el, 'hint')).fontSize)).to.equal(sm);
    await expect(parseFloat(cs(part(el, 'error')).fontSize)).to.equal(sm);
    await expect(parseFloat(cs(part(el, 'file-size')).fontSize)).to.equal(caption);
    await expect(parseFloat(cs(part(el, 'file-type')).fontSize)).to.equal(caption);
    // File names never go below 1rem.
    await expect(parseFloat(cs(part(el, 'file-name')).fontSize) >= 16).to.equal(true);
    el.style.setProperty('--minnow-file-upload-hint-font-size', '20px');
    await expect(cs(part(el, 'hint')).fontSize).to.equal('20px');
  });

  it('long names wrap instead of overflowing', async () => {
    const el = await sized(
      `<minnow-file-upload label="Docs" multiple></minnow-file-upload>`,
      '20rem',
    );
    el.files = fileList(`${'a'.repeat(120)}.pdf`);
    await el.updateComplete;
    const name = part(el, 'file-name');
    await expect(name.scrollWidth <= name.clientWidth).to.equal(true);
    await expect(part(el, 'drop-zone').scrollWidth <= part(el, 'drop-zone').clientWidth).to.equal(
      true,
    );
  });

  it('drag-over: selected fill and a strong edge, without moving the content', async () => {
    const el = await sized(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    const zone = part(el, 'drop-zone');
    const before = part(el, 'button').getBoundingClientRect().top;
    drag(zone, 'dragenter', [file('a')]);
    await el.updateComplete;
    await expect(cs(zone).backgroundColor).to.equal(resolve('var(--minnow-color-selected-bg)'));
    await expect(cs(zone).borderTopColor).to.equal(resolve('var(--minnow-color-action-bg)'));
    await expect(cs(zone).outlineColor).to.equal(resolve('var(--minnow-color-action-bg)'));
    await expect(parseFloat(cs(zone).borderTopWidth) + parseFloat(cs(zone).outlineWidth)).to.equal(
      length('var(--minnow-border-width-strong)'),
    );
    await expect(cs(part(el, 'drop-text')).color).to.equal(
      resolve('var(--minnow-color-selected-fg)'),
    );
    await expect(part(el, 'button').getBoundingClientRect().top).to.equal(before);
  });

  it('user-invalid: a strong danger edge', async () => {
    const el = await sized(`<minnow-file-upload label="Docs" error="Bad"></minnow-file-upload>`);
    const zone = cs(part(el, 'drop-zone'));
    await expect(zone.borderTopColor).to.equal(resolve('var(--minnow-color-danger-border)'));
    await expect(zone.outlineColor).to.equal(resolve('var(--minnow-color-danger-border)'));
    await expect(parseFloat(zone.outlineWidth) > 0).to.equal(true);
  });

  it('disabled: the disabled surface, a subtle edge, and disabled text', async () => {
    const el = await sized(`<minnow-file-upload label="Docs" disabled></minnow-file-upload>`);
    const zone = cs(part(el, 'drop-zone'));
    await expect(zone.backgroundColor).to.equal(resolve('var(--minnow-color-disabled-bg)'));
    await expect(zone.borderTopColor).to.equal(resolve('var(--minnow-color-border-subtle)'));
    await expect(cs(part(el, 'label')).color).to.equal(resolve('var(--minnow-color-disabled-fg)'));
    await expect(cs(part(el, 'button')).backgroundColor).to.equal(
      resolve('var(--minnow-color-disabled-bg)'),
    );
  });

  it('rejections: the danger background and text, with an icon', async () => {
    const el = await sized(`<minnow-file-upload label="Docs" accept=".pdf"></minnow-file-upload>`);
    pick(el, file('a.txt'));
    await el.updateComplete;
    const row = part(el, 'rejections').querySelector('li')!;
    await expect(cs(row).backgroundColor).to.equal(resolve('var(--minnow-color-danger-bg)'));
    await expect(cs(row).color).to.equal(resolve('var(--minnow-color-danger-fg)'));
    await expect(row.querySelector('svg') !== null).to.equal(true);
  });

  it('dark theme: the panel and text follow the tokens', async () => {
    document.documentElement.setAttribute('data-minnow-theme', 'dark');
    const el = await sized(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    await expect(cs(part(el, 'drop-zone')).backgroundColor).to.equal(
      resolve('var(--minnow-color-surface)'),
    );
    await expect(cs(part(el, 'drop-text')).color).to.equal(resolve('var(--minnow-color-text)'));
  });

  it('keyboard focus draws the ring on "Choose files" and on remove buttons', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <input id="before" /><minnow-file-upload label="Docs" multiple></minnow-file-upload>
      </div>
    `);
    const el = wrapper.querySelector('minnow-file-upload')!;
    el.files = fileList('a.pdf');
    await el.updateComplete;
    const before = wrapper.querySelector<HTMLInputElement>('#before')!;
    before.focus();
    await sendKeys({ press: 'Tab' });
    // WebKit (Safari defaults) doesn't Tab to buttons; focus the trigger from a key instead.
    if (el.shadowRoot!.activeElement === null) return;
    const ring = (node: HTMLElement) =>
      `${cs(node).outlineStyle}:${cs(node).outlineColor}:${parseFloat(cs(node).outlineWidth)}`;
    const expected = `solid:${resolve('var(--minnow-focus-ring-color)')}:${length('var(--minnow-focus-ring-width)')}`;
    await expect(ring(part(el, 'button'))).to.equal(expected);
    await sendKeys({ press: 'Tab' });
    await expect(ring(part(el, 'remove'))).to.equal(expected);
  });

  it('no ring after a mouse-style focus from script', async () => {
    const el = await sized(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    part(el, 'button').focus({ focusVisible: false });
    if (part(el, 'button').matches(':focus-visible')) return;
    await expect(cs(part(el, 'button')).outlineStyle).to.equal('none');
  });

  it('reduced motion: nothing eases', async () => {
    const supported = await emulateMedia({ reducedMotion: 'reduce' }).then(
      () => true,
      () => false,
    );
    if (!supported) return;
    const el = await upload(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    await expect(
      [
        cs(part(el, 'drop-zone')).transitionDuration,
        cs(part(el, 'button')).transitionDuration,
      ].join(),
    ).to.equal('0s,0s');
  });

  it("eases the panel's border and fill with full motion", async () => {
    const el = await upload(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    await expect(cs(part(el, 'drop-zone')).transitionDuration).to.not.equal('0s');
  });

  it('forced colors: system colors, no shadows, tiles drawn as outlines', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const el = await sized(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    el.files = fileList('a.pdf');
    await el.updateComplete;
    await expect(cs(part(el, 'drop-zone')).borderTopColor).to.equal(resolve('ButtonText'));
    await expect(cs(part(el, 'button')).boxShadow).to.equal('none');
    await expect(cs(part(el, 'icon')).outlineColor).to.equal(resolve('CanvasText'));
    await expect(cs(part(el, 'icon')).outlineStyle).to.equal('solid');
    drag(part(el, 'drop-zone'), 'dragenter', [file('b')]);
    await el.updateComplete;
    await expect(cs(part(el, 'drop-zone')).borderTopColor).to.equal(resolve('Highlight'));
  });

  it('passes axe in every state: light, dark, right to left, and narrow', async () => {
    for (const theme of ['light', 'dark']) {
      for (const dir of ['ltr', 'rtl']) {
        document.documentElement.setAttribute('data-minnow-theme', theme);
        const wrapper = await fixture<HTMLDivElement>(
          html`<div style="background: var(--minnow-color-surface); padding: 1rem"></div>`,
        );
        wrapper.dir = dir;
        wrapper.innerHTML = `
          <minnow-file-upload label="Docs" hint="PDF" multiple accept=".pdf"></minnow-file-upload>
          <minnow-file-upload label="Photo" error="Choose a photo"></minnow-file-upload>
          <minnow-file-upload label="Disabled" disabled multiple></minnow-file-upload>
          <div style="inline-size: 20rem"><minnow-file-upload label="Narrow" multiple></minnow-file-upload></div>`;
        const all = [...wrapper.querySelectorAll('minnow-file-upload')];
        const [docs, , disabled, narrow] = all;
        all.forEach(still);
        for (const el of [docs, disabled, narrow]) el.files = fileList('report.pdf');
        await docs.updateComplete;
        pick(docs, file('notes.txt'));
        drag(part(narrow, 'drop-zone'), 'dragenter', [file('b')]);
        await narrow.updateComplete;
        await disabled.updateComplete;
        await expect(wrapper).to.be.accessible();
      }
    }
  });
});

// Stage 7: every property, attribute, method, event, slot, and part, and the form contract, each
// mapped to at least one test (the role/state and keyboard rows are covered above; see
// file-upload.spec.md, "Stage 7 results").

describe('minnow-file-upload properties and attributes', () => {
  it('reflects accept, multiple, capture, required, hide-label, error, and disabled', async () => {
    const el = await upload(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    el.accept = '.pdf';
    el.multiple = true;
    el.capture = 'environment';
    el.required = true;
    el.hideLabel = true;
    el.error = 'Bad';
    el.disabled = true;
    await el.updateComplete;
    const attrs = ['accept', 'multiple', 'capture', 'required', 'hide-label', 'error', 'disabled'];
    await expect(attrs.map((a) => el.getAttribute(a) ?? 'none').join('|')).to.equal(
      ['.pdf', '', 'environment', '', '', 'Bad', ''].join('|'),
    );
    await expect(attrs.every((a) => el.hasAttribute(a))).to.equal(true);
    el.error = '';
    el.capture = undefined;
    await el.updateComplete;
    await expect(`${el.hasAttribute('error')},${el.hasAttribute('capture')}`).to.equal(
      'false,false',
    );
  });

  it("doesn't reflect max-file-size or max-files set from code", async () => {
    const el = await upload(`<minnow-file-upload label="Docs"></minnow-file-upload>`);
    el.maxFileSize = 100;
    el.maxFiles = 2;
    await el.updateComplete;
    await expect(`${el.hasAttribute('max-file-size')},${el.hasAttribute('max-files')}`).to.equal(
      'false,false',
    );
  });

  it('accepts a file exactly at max-file-size and refuses one byte over', async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" multiple max-file-size="10"></minnow-file-upload>`,
    );
    pick(el, file('ten', 10), file('eleven', 11));
    await expect(names(el)).to.equal('ten');
  });

  it('ignores max-files without multiple: a pick still replaces the file', async () => {
    const el = await upload(
      `<minnow-file-upload label="Photo" max-files="3"></minnow-file-upload>`,
    );
    pick(el, file('a'));
    pick(el, file('b'));
    await expect(names(el)).to.equal('b');
  });

  it("doesn't re-check chosen files when a limit or multiple changes", async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    pick(el, file('a.txt', 50), file('b.txt', 50));
    el.accept = '.pdf';
    el.maxFileSize = 10;
    el.maxFiles = 1;
    el.multiple = false;
    await el.updateComplete;
    await expect(names(el)).to.equal('a.txt,b.txt');
    await expect(el.shadowRoot!.querySelector('[part="rejections"]') === null).to.equal(true);
  });

  it('takes label text from the label slot over the attribute', async () => {
    const el = await upload(
      `<minnow-file-upload label="Attribute"><b slot="label">Slotted</b></minnow-file-upload>`,
    );
    await expect(triggerName(el)).to.equal('Slotted Choose file');
  });

  it('takes the hint from the hint slot over the attribute', async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" hint="Attribute"><i slot="hint">Slotted hint</i></minnow-file-upload>`,
    );
    await expect(description(el)[0]).to.equal('Slotted hint');
  });

  it('shows author drop-text and button slot content, whatever the state', async () => {
    const el = await upload(`
      <minnow-file-upload label="Docs">
        <span slot="drop-text">Drag your CV here</span>
        <span slot="button">Browse</span>
      </minnow-file-upload>
    `);
    await expect(slotText(part(el, 'drop-text').querySelector('slot'))).to.equal(
      'Drag your CV here',
    );
    el.files = fileList('cv.pdf');
    await el.updateComplete;
    await expect(triggerName(el)).to.equal('Docs Browse');
  });

  it('renders every documented part', async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" hint="PDF" error="Bad" multiple accept=".pdf"></minnow-file-upload>`,
    );
    pick(el, file('a.pdf'), file('b.txt'));
    await el.updateComplete;
    const parts = [
      'base',
      'label',
      'hint',
      'drop-zone',
      'icon',
      'drop-text',
      'button',
      'list',
      'item',
      'file-type',
      'file-name',
      'file-size',
      'remove',
      'rejections',
      'error',
      'status',
      'input',
    ];
    await expect(
      parts.filter((name) => !el.shadowRoot!.querySelector(`[part="${name}"]`)).join(),
    ).to.equal('');
  });

  it('the locale terms cover the unknown drag count and single forms', async () => {
    await expect(lookup('en', 'dropToAdd')()).to.equal('Drop to add files');
    await expect(lookup('en', 'dropToAdd')(1)).to.equal('Drop to add 1 file');
    await expect(lookup('en', 'filesAdded')(1)).to.equal('1 file added');
    await expect(lookup('en', 'fileRejected')('a.png', 'count', '1')).to.equal(
      "a.png wasn't added: no more than 1 files",
    );
  });
});

describe('minnow-file-upload events', () => {
  it('input is composed, change and cancel are not, minnow-reject is; none is cancelable', async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" multiple accept=".pdf"></minnow-file-upload>`,
    );
    const shapes: string[] = [];
    for (const type of ['input', 'change', 'minnow-reject', 'cancel']) {
      el.addEventListener(type, (e) =>
        shapes.push(
          `${type}:${e.bubbles}:${e.composed}:${e.cancelable}:${e instanceof CustomEvent}`,
        ),
      );
    }
    pick(el, file('a.pdf'), file('b.txt'));
    part(el, 'input').dispatchEvent(new Event('cancel', { bubbles: true }));
    await expect(shapes.join(' ')).to.equal(
      'input:true:true:false:false change:true:false:false:false minnow-reject:true:true:false:true cancel:true:false:false:false',
    );
  });

  it('files and validity are current when input fires', async () => {
    const el = await upload(`<minnow-file-upload label="Photo" required></minnow-file-upload>`);
    let seen = '';
    el.addEventListener('input', () => {
      seen = `${el.files.length}:${el.validity.valid}:${el.value}`;
    });
    pick(el, file('me.png'));
    await expect(seen).to.equal('1:true:C:\\fakepath\\me.png');
  });

  it('a click whose propagation a page stopped still opens the picker, after dispatch', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><minnow-file-upload label="Photo"></minnow-file-upload></div>`,
    );
    const el = wrapper.querySelector('minnow-file-upload')!;
    await el.updateComplete;
    const picker = stubPicker(el);
    wrapper.addEventListener('click', (e) => e.stopPropagation());
    part(el, 'button').click();
    await expect(picker.opened).to.equal(0);
    await new Promise((r) => setTimeout(r));
    await expect(picker.opened).to.equal(1);
  });

  it("reconnecting doesn't double the host click forwarding or the picker", async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    const parent = el.parentElement!;
    el.remove();
    parent.append(el);
    await el.updateComplete;
    const picker = stubPicker(el);
    const clicks = record(el, 'click');
    el.click();
    await expect(`${picker.opened}:${clicks.length}`).to.equal('1:1');
  });

  it('disconnecting mid-drag ends the drag-over state', async () => {
    const el = await upload(`<minnow-file-upload label="Docs" multiple></minnow-file-upload>`);
    drag(part(el, 'drop-zone'), 'dragenter', [file('a')]);
    await el.updateComplete;
    const parent = el.parentElement!;
    el.remove();
    parent.append(el);
    await el.updateComplete;
    await expect(el.matches(':state(dragover)')).to.equal(false);
    // The next drag starts from zero: one leave ends it.
    drag(part(el, 'drop-zone'), 'dragenter', [file('a')]);
    drag(part(el, 'drop-zone'), 'dragleave', [file('a')]);
    await el.updateComplete;
    await expect(el.matches(':state(dragover)')).to.equal(false);
  });

  it('announces each duplicate and each refusal in one message', async () => {
    const el = await upload(
      `<minnow-file-upload label="Docs" multiple accept=".pdf"></minnow-file-upload>`,
    );
    pick(el, file('a.pdf'));
    pick(el, file('a.pdf'), file('c.txt'), file('d.pdf'));
    el[statusTick]();
    await el.updateComplete;
    await expect(text(part(el, 'status'))).to.equal(
      "1 file added. a.pdf is already chosen. c.txt wasn't added: not an accepted file type",
    );
    // A tick with nothing pending changes nothing.
    el[statusTick]();
    await expect(text(part(el, 'status'))).to.equal(
      "1 file added. a.pdf is already chosen. c.txt wasn't added: not an accepted file type",
    );
  });
});

describe('minnow-file-upload methods', () => {
  it("showPicker() opens the inner input's picker", async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    let opened = 0;
    (part(el, 'input') as HTMLInputElement).showPicker = () => {
      opened += 1;
    };
    el.showPicker();
    await expect(opened).to.equal(1);
  });

  it('showPicker() throws while disabled, and otherwise does what a native input does', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <input type="file" disabled />
        <minnow-file-upload label="Photo" disabled></minnow-file-upload>
      </div>
    `);
    const native = wrapper.querySelector('input')!;
    const el = wrapper.querySelector('minnow-file-upload')!;
    await el.updateComplete;
    const outcome = (open: () => void): string => {
      try {
        open();
        return 'opened';
      } catch (e) {
        return (e as DOMException).name;
      }
    };
    await expect(outcome(() => el.showPicker())).to.equal('InvalidStateError');
    await expect(outcome(() => el.showPicker())).to.equal(outcome(() => native.showPicker()));
    // Enabled: it calls the inner input's showPicker(), which opens or throws NotAllowedError
    // (no user activation; a showPicker() call uses up the runner's transient one) exactly as a
    // native input does.
    el.disabled = false;
    await el.updateComplete;
    const inner = part(el, 'input') as HTMLInputElement;
    const real = inner.showPicker.bind(inner);
    let calls = 0;
    inner.showPicker = () => {
      calls += 1;
      real();
    };
    const result = outcome(() => el.showPicker());
    await expect(`${calls}:${['opened', 'NotAllowedError'].includes(result)}`).to.equal('1:true');
  });

  it('checkValidity() fires invalid and reportValidity() makes it user-invalid', async () => {
    const el = await upload(`<minnow-file-upload label="Photo" required></minnow-file-upload>`);
    const log = record(el, 'invalid');
    await expect(el.checkValidity()).to.equal(false);
    await expect(log.join()).to.equal('invalid');
    await expect(el.reportValidity()).to.equal(false);
    await el.updateComplete;
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('true');
  });

  it('setCustomValidity() sets customError; an error attribute wins over it', async () => {
    const el = await upload(`<minnow-file-upload label="Photo"></minnow-file-upload>`);
    el.setCustomValidity('Too blurry');
    await expect(`${el.validity.customError}:${el.validationMessage}`).to.equal('true:Too blurry');
    el.error = 'Wrong format';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('Wrong format');
    el.error = '';
    await el.updateComplete;
    await expect(el.validationMessage).to.equal('Too blurry');
    el.setCustomValidity('');
    await expect(el.validity.valid).to.equal(true);
  });
});

describe('minnow-file-upload form contract', () => {
  it('submits nothing without a name, and nothing while disabled', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <minnow-file-upload id="unnamed"></minnow-file-upload>
        <minnow-file-upload id="off" name="off" disabled></minnow-file-upload>
      </form>
    `);
    const [unnamed, off] = [...form.querySelectorAll('minnow-file-upload')];
    unnamed.files = fileList('a');
    off.files = fileList('b');
    await unnamed.updateComplete;
    await off.updateComplete;
    await expect([...new FormData(form).keys()].join()).to.equal('');
  });

  it('is barred from validation while disabled, itself or by a fieldset', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <fieldset><minnow-file-upload name="f" required></minnow-file-upload></fieldset>
      </form>
    `);
    const el = form.querySelector('minnow-file-upload')!;
    await el.updateComplete;
    await expect(`${el.willValidate}:${form.checkValidity()}`).to.equal('true:false');
    form.querySelector('fieldset')!.disabled = true;
    await el.updateComplete;
    await expect(`${el.willValidate}:${form.checkValidity()}`).to.equal('false:true');
  });

  it('exposes form and labels like a native control', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <label for="up">Outside</label><minnow-file-upload id="up" name="f"></minnow-file-upload>
      </form>
    `);
    const el = form.querySelector('minnow-file-upload')!;
    await expect(el.form === form).to.equal(true);
    await expect([...el.labels].map((l) => l.textContent).join()).to.equal('Outside');
  });

  it('a form reset clears refusals and user-invalid, and fires nothing', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form><minnow-file-upload name="f" required accept=".pdf"></minnow-file-upload></form>
    `);
    const el = form.querySelector('minnow-file-upload')!;
    await el.updateComplete;
    pick(el, file('a.txt'));
    form.checkValidity();
    await el.updateComplete;
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('true');
    form.reset();
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelector('[part="rejections"]') === null).to.equal(true);
    await expect(part(el, 'button').getAttribute('aria-invalid')).to.equal('false');
  });
});
