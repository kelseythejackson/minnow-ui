import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import {
  addDescription,
  descriptionTarget,
  removeDescription,
  resolveDescriptionTarget,
} from './describedby-controller.js';

/** The ids of the elements a target is described by. */
const describedBy = (target: Element) => (target.ariaDescribedByElements ?? []).map((e) => e.id);

/** A host whose focusable element is in its shadow root, with the package-internal hook. */
class DescribedByTestHost extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = '<button id="inner">Inner</button>';
  }
  [descriptionTarget](): Element | null {
    return this.shadowRoot!.querySelector('#inner');
  }
}
customElements.define('describedby-test-host', DescribedByTestHost);

/** A host that has not rendered its target yet. */
class DescribedByEmptyHost extends HTMLElement {
  [descriptionTarget](): Element | null {
    return null;
  }
}
customElements.define('describedby-empty-host', DescribedByEmptyHost);

describe('describedby-controller', () => {
  describe('resolveDescriptionTarget', () => {
    it('returns a plain element itself', async () => {
      const el = await fixture(html`<button>Save</button>`);
      await expect(resolveDescriptionTarget(el) === el).to.equal(true);
    });

    it("returns a host's hook result, or null when it has none yet", async () => {
      const host = await fixture<DescribedByTestHost>(
        html`<describedby-test-host></describedby-test-host>`,
      );
      await expect(resolveDescriptionTarget(host)?.id).to.equal('inner');
      const empty = await fixture(html`<describedby-empty-host></describedby-empty-host>`);
      await expect(resolveDescriptionTarget(empty)).to.equal(null);
    });
  });

  describe('addDescription / removeDescription', () => {
    it("appends to the target's existing descriptions, once, and returns the target", async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="b" aria-describedby="one">Delete</button>
          <p id="one">Cannot be undone.</p>
          <p id="two">Deletes the file.</p>
        </div>
      `);
      const [button, two] = ['#b', '#two'].map((s) => wrapper.querySelector(s)!);
      await expect(addDescription(button, two) === button).to.equal(true);
      addDescription(button, two);
      await expect(describedBy(button)).to.deep.equal(['one', 'two']);
    });

    it('removes only its own description, and clears the list when it was the last', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="b">Save</button>
          <p id="one">One</p>
          <p id="two">Two</p>
        </div>
      `);
      const [button, one, two] = ['#b', '#one', '#two'].map((s) => wrapper.querySelector(s)!);
      addDescription(button, one);
      addDescription(button, two);
      removeDescription(button, one);
      await expect(describedBy(button)).to.deep.equal(['two']);
      removeDescription(button, two);
      await expect(button.ariaDescribedByElements).to.equal(null);
    });

    it('sets the description on the inner element of a shadow host, pointing out to the light DOM', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <describedby-test-host></describedby-test-host>
          <p id="desc">Help</p>
        </div>
      `);
      const host = wrapper.querySelector<DescribedByTestHost>('describedby-test-host')!;
      const desc = wrapper.querySelector('#desc')!;
      const target = addDescription(host, desc)!;
      await expect(target.id).to.equal('inner');
      await expect(describedBy(target)).to.deep.equal(['desc']); // ancestor tree: in scope
      await expect(host.getAttributeNames().filter((n) => n.startsWith('aria-'))).to.deep.equal([]);
    });

    it('returns null and changes nothing when the host has no target yet', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <describedby-empty-host></describedby-empty-host>
          <p id="desc">Help</p>
        </div>
      `);
      const host = wrapper.querySelector('describedby-empty-host')!;
      await expect(addDescription(host, wrapper.querySelector('#desc')!)).to.equal(null);
      await expect(host.ariaDescribedByElements ?? null).to.equal(null);
    });

    it('falls back to ariaDescription where element reflection is unsupported (decision K)', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="b">Save</button>
          <p id="desc">Saves the draft</p>
        </div>
      `);
      const [button, desc] = ['#b', '#desc'].map((s) => wrapper.querySelector(s)!);
      // Simulate a browser without reflection by hiding the property on its prototype.
      let proto: object | null = button;
      while (proto && !Object.prototype.hasOwnProperty.call(proto, 'ariaDescribedByElements')) {
        proto = Object.getPrototypeOf(proto) as object | null;
      }
      const descriptor = Object.getOwnPropertyDescriptor(proto!, 'ariaDescribedByElements')!;
      delete (proto as Record<string, unknown>).ariaDescribedByElements;
      try {
        await expect('ariaDescribedByElements' in button).to.equal(false);
        addDescription(button, desc);
        await expect(button.ariaDescription).to.equal('Saves the draft');
        removeDescription(button, desc);
        await expect(button.ariaDescription).to.equal(null);
      } finally {
        Object.defineProperty(proto!, 'ariaDescribedByElements', descriptor);
      }
    });
  });
});
