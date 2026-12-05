import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { MinnowFileUpload } from './file-upload.js';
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
