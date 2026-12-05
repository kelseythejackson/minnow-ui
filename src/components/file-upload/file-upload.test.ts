import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { MinnowFileUpload } from './file-upload.js';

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
