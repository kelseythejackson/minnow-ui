import { LitElement, html } from 'lit';
import { customElement } from 'lit/decorators.js';
import { expect, fixture } from '@open-wc/testing';

/** Trivial element used only to prove the test harness works end to end. */
@customElement('minnow-smoke-test')
class MinnowSmokeTest extends LitElement {
  override render() {
    return html`<button part="base">Smoke</button>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-smoke-test': MinnowSmokeTest;
  }
}

describe('test harness smoke test', () => {
  it('renders a LitElement with fixture()', async () => {
    const el = await fixture<MinnowSmokeTest>(html`<minnow-smoke-test></minnow-smoke-test>`);
    expect(el).to.be.instanceOf(MinnowSmokeTest);
    // @open-wc/semantic-dom-diff types `.equal()` as returning a Promise, so await it.
    await expect(el.shadowRoot?.querySelector('button')?.textContent).to.equal('Smoke');
  });

  it('is accessible', async () => {
    const el = await fixture<MinnowSmokeTest>(html`<minnow-smoke-test></minnow-smoke-test>`);
    await expect(el).to.be.accessible();
  });
});
