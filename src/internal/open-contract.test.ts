import { LitElement, html } from 'lit';
import { customElement } from 'lit/decorators.js';
import { expect, fixture } from '@open-wc/testing';
import { OpenContractMixin } from './open-contract.js';

/** A minimal open-state element: content hidden while closed. */
@customElement('open-contract-test')
class OpenContractTest extends OpenContractMixin(LitElement) {
  /** Stands in for a user action in a component. */
  userRequest(next: boolean, cancelable?: boolean): boolean {
    return this.requestOpen(next, cancelable);
  }

  override render() {
    return html`<div part="content" ?hidden=${!this.open}>Content</div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'open-contract-test': OpenContractTest;
  }
}

const content = (el: OpenContractTest) => el.shadowRoot!.querySelector('[part="content"]')!;

/** Records every open-contract event with its flags and detail. */
function recordEvents(el: HTMLElement) {
  const log: string[] = [];
  for (const type of ['minnow-before-open', 'minnow-before-close', 'minnow-open', 'minnow-close']) {
    el.addEventListener(type, (e) => {
      const ce = e as CustomEvent<{ open: boolean }>;
      log.push(
        `${type} open=${ce.detail.open} bubbles=${e.bubbles} composed=${e.composed} cancelable=${e.cancelable}`,
      );
    });
  }
  return log;
}

describe('open-contract', () => {
  it('Rule 1: open defaults to false and reflects both ways', async () => {
    const el = await fixture<OpenContractTest>(html`<open-contract-test></open-contract-test>`);
    await expect([el.open, el.hasAttribute('open')]).to.deep.equal([false, false]);
    el.open = true;
    await el.updateComplete;
    await expect(el.hasAttribute('open')).to.equal(true);
    el.removeAttribute('open');
    await expect(el.open).to.equal(false);
  });

  it('Rule 6: show, hide, and toggle(force?) set the state without events', async () => {
    const el = await fixture<OpenContractTest>(html`<open-contract-test></open-contract-test>`);
    const log = recordEvents(el);
    el.show();
    await expect(el.open).to.equal(true);
    el.hide();
    await expect(el.open).to.equal(false);
    await expect([el.toggle(), el.toggle(), el.toggle(false), el.toggle(true)]).to.deep.equal([
      true,
      false,
      false,
      true,
    ]);
    await el.updateComplete;
    await expect(log).to.deep.equal([]);
  });

  it('Rules 2–4: a user request fires the before-event, renders, then the after-event', async () => {
    const el = await fixture<OpenContractTest>(html`<open-contract-test></open-contract-test>`);
    const log = recordEvents(el);
    el.addEventListener('minnow-open', () =>
      log.push(`rendered=${!content(el).hasAttribute('hidden')}`),
    );
    await expect(el.userRequest(true)).to.equal(true);
    await expect(el.userRequest(false)).to.equal(true);
    await expect(log).to.deep.equal([
      'minnow-before-open open=true bubbles=true composed=true cancelable=true',
      'minnow-open open=true bubbles=true composed=true cancelable=false',
      'rendered=true',
      'minnow-before-close open=false bubbles=true composed=true cancelable=true',
      'minnow-close open=false bubbles=true composed=true cancelable=false',
    ]);
  });

  it('Rule 4: cancelling the before-event keeps the state and fires no after-event', async () => {
    const el = await fixture<OpenContractTest>(html`<open-contract-test></open-contract-test>`);
    const log = recordEvents(el);
    el.addEventListener('minnow-before-open', (e) => e.preventDefault());
    await expect(el.userRequest(true)).to.equal(false);
    await expect([el.open, log.length]).to.deep.equal([false, 1]);
  });

  it('a request for the current state fires nothing', async () => {
    const el = await fixture<OpenContractTest>(html`<open-contract-test></open-contract-test>`);
    const log = recordEvents(el);
    await expect(el.userRequest(false)).to.equal(false);
    await expect(log).to.deep.equal([]);
  });

  it('cancelable: false makes the before-event non-cancelable; preventDefault cannot stop it', async () => {
    const el = await fixture<OpenContractTest>(
      html`<open-contract-test open></open-contract-test>`,
    );
    const log = recordEvents(el);
    el.addEventListener('minnow-before-close', (e) => e.preventDefault());
    await expect(el.userRequest(false, false)).to.equal(true);
    await expect(el.open).to.equal(false);
    await expect(log[0]).to.equal(
      'minnow-before-close open=false bubbles=true composed=true cancelable=false',
    );
  });
});
