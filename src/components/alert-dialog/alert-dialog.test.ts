import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowAlertDialog } from './alert-dialog.js';
// For the check that Dialog itself is unchanged by the shared base.
import '../dialog/dialog.js';
import '../button/button.js';

// Plain buttons the tests use as filler content. WebKit on Linux draws a native button in a
// dark color scheme as white on #c0c0c0 (1.81:1), which fails axe in the dark-theme tests;
// macOS WebKit, Chromium, and Firefox don't (CLAUDE.md section 5, "All (testing, Linux)").
const FILLER_BUTTONS = `button {
  color: var(--minnow-color-text, CanvasText);
  background: var(--minnow-color-surface, Canvas);
  border: 1px solid currentColor;
}`;

function fillerButtonStyle(): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = FILLER_BUTTONS;
  return style;
}

const nativeDialog = (el: Element) => el.shadowRoot!.querySelector('dialog')!;

/** Lit renders, then the top layer changes: a frame later. */
async function settle(el: MinnowAlertDialog): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => requestAnimationFrame(r));
}

const CONFIRM = `
  <h2 slot="heading">Discard notes?</h2>
  <p>Your notes will be deleted. You can't undo this.</p>
  <button slot="footer" id="cancel">Cancel</button>
  <button slot="footer" id="discard">Discard</button>`;

async function openAlertDialog(attrs = '', content = CONFIRM) {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `<button id="opener">Discard…</button><button id="outside">Outside</button>
    <minnow-alert-dialog ${attrs}>${content}</minnow-alert-dialog>`;
  const el = wrapper.querySelector('minnow-alert-dialog')!;
  await el.updateComplete;
  wrapper.querySelector<HTMLButtonElement>('#opener')!.focus();
  el.show();
  await settle(el);
  return { wrapper, el };
}

describe('minnow-alert-dialog (scaffold)', () => {
  it('registers, renders, and has the approved defaults', async () => {
    const el = await fixture<MinnowAlertDialog>(html`
      <minnow-alert-dialog>
        <h2 slot="heading">Discard notes?</h2>
        <p>Your notes will be deleted.</p>
        <button slot="footer">Cancel</button>
        <button slot="footer">Discard</button>
      </minnow-alert-dialog>
    `);

    await expect(customElements.get('minnow-alert-dialog') === MinnowAlertDialog).to.equal(true);
    expect(el).to.be.instanceOf(MinnowAlertDialog);
    await expect(el.shadowRoot!.querySelector('dialog') !== null).to.equal(true);

    await expect(el.open).to.equal(false);
    await expect(el.label === undefined).to.equal(true);
    await expect(el.closeLabel).to.equal(undefined); // the locale's `close` term
    await expect(el.noCloseButton).to.equal(false);
    await expect(el.returnValue).to.equal('');
    for (const method of ['show', 'hide', 'toggle', 'requestClose'] as const) {
      await expect(typeof el[method]).to.equal('function');
    }
    // No light dismiss (decision C): the property doesn't exist.
    await expect('lightDismiss' in el).to.equal(false);

    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
  });

  it('reads and reflects its attributes; light-dismiss does nothing', async () => {
    const el = await fixture<MinnowAlertDialog>(html`
      <minnow-alert-dialog label="Confirm" close-label="Fermer" no-close-button light-dismiss>
      </minnow-alert-dialog>
    `);
    await expect([el.label, el.closeLabel, String(el.noCloseButton)].join()).to.equal(
      'Confirm,Fermer,true',
    );
    await expect(el.shadowRoot!.querySelector('dialog')!.getAttribute('closedby')).to.equal(
      'closerequest',
    );
    el.noCloseButton = false;
    await el.updateComplete;
    await expect(el.hasAttribute('no-close-button')).to.equal(false);
  });
});

describe('minnow-alert-dialog semantics', () => {
  it('warns once per page when an alert dialog has no name, separately from minnow-dialog', async () => {
    // Module state: this must be the file's first nameless alert dialog.
    const warn = console.warn;
    const messages: string[] = [];
    console.warn = (msg: string) => messages.push(msg);
    try {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML =
        '<minnow-alert-dialog><p>One</p></minnow-alert-dialog><minnow-alert-dialog><p>Two</p></minnow-alert-dialog>';
      await new Promise((r) => setTimeout(r, 20));
    } finally {
      console.warn = warn;
    }
    await expect(messages.length).to.equal(1);
    await expect(messages[0].startsWith('minnow-alert-dialog:')).to.equal(true);
  });

  it('is a native dialog with role alertdialog, shown modally', async () => {
    const { el } = await openAlertDialog();
    const dialog = nativeDialog(el);
    await expect(dialog.getAttribute('role')).to.equal('alertdialog');
    await expect(dialog.matches(':modal')).to.equal(true);
    el.hide();
    await settle(el);
  });

  it('is named by its heading and described by its message, both in the same tree', async () => {
    const { el } = await openAlertDialog();
    const dialog = nativeDialog(el);
    await expect(dialog.getAttribute('aria-labelledby')).to.equal('heading');
    await expect(dialog.getAttribute('aria-describedby')).to.equal('body');
    const body = el.shadowRoot!.getElementById('body')!;
    await expect(body.getAttribute('part')).to.equal('body');
    const slotted = body
      .querySelector('slot')!
      .assignedElements()
      .map((e) => e.textContent.trim());
    await expect(slotted.join()).to.equal("Your notes will be deleted. You can't undo this.");
    el.hide();
    await settle(el);
  });

  it('uses label when there is no visible heading', async () => {
    const { el } = await openAlertDialog(
      'label="Discard notes?"',
      '<p>Your notes will be deleted.</p><button slot="footer">Cancel</button>',
    );
    await expect(nativeDialog(el).getAttribute('aria-label')).to.equal('Discard notes?');
    await expect(nativeDialog(el).hasAttribute('aria-labelledby')).to.equal(false);
    el.hide();
    await settle(el);
  });

  it('keeps the page behind inert', async () => {
    const { wrapper, el } = await openAlertDialog();
    wrapper.querySelector<HTMLButtonElement>('#outside')!.focus();
    await expect(document.activeElement?.id === 'outside').to.equal(false);
    el.hide();
    await settle(el);
  });

  it('leaves minnow-dialog unchanged: no role and no description', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = '<minnow-dialog label="Settings"><p>Body</p></minnow-dialog>';
    const dialog = wrapper.querySelector('minnow-dialog')!;
    await dialog.updateComplete;
    const native = dialog.shadowRoot!.querySelector('dialog')!;
    await expect(
      [native.hasAttribute('role'), native.hasAttribute('aria-describedby')].join(),
    ).to.equal('false,false');
  });

  it('puts nothing on the host (CLAUDE.md 3.3)', async () => {
    const { el } = await openAlertDialog();
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
    el.hide();
    await settle(el);
  });
});

describe('minnow-alert-dialog axe', () => {
  it('passes open with a heading, with label, and without a close button', async () => {
    for (const attrs of ['', 'label="Discard notes?"', 'no-close-button']) {
      const { wrapper, el } = await openAlertDialog(attrs);
      await expect(wrapper).to.be.accessible();
      el.hide();
      await settle(el);
    }
  });
});

/** The deep focused element, as an id, a part name, or a tag. */
function focused(): string {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  if (!a || a === document.body) return 'body';
  return a.id || a.getAttribute('part') || a.localName;
}

function recordCloses(el: MinnowAlertDialog): string[] {
  const log: string[] = [];
  for (const t of ['minnow-before-close', 'minnow-close']) {
    el.addEventListener(t, (e) => {
      const d = (e as CustomEvent<{ returnValue: string }>).detail;
      log.push(`${t.replace('minnow-', '')}:${d.returnValue}`);
    });
  }
  return log;
}

describe('minnow-alert-dialog initial focus (decision D)', () => {
  const cases: [string, string, string, string][] = [
    [
      'the first footer control, even with a link in the message',
      '<h2 slot="heading">Delete?</h2><p>See <a href="#help" id="help">help</a>.</p><button slot="footer" id="cancel">Cancel</button><button slot="footer" id="ok">Delete</button>',
      '',
      'cancel',
    ],
    [
      'autofocus wins',
      '<h2 slot="heading">Delete?</h2><p>Gone for good.</p><button slot="footer" id="cancel">Cancel</button><button slot="footer" id="ok" autofocus>Delete</button>',
      '',
      'ok',
    ],
    [
      'with no footer control, the first control in the message',
      '<h2 slot="heading">Session ending</h2><p><button id="stay">Stay signed in</button></p>',
      '',
      'stay',
    ],
    [
      'with no control at all, the close button',
      '<h2 slot="heading">Note</h2><p>Nothing to choose.</p>',
      '',
      'close-button',
    ],
  ];
  for (const [title, content, attrs, expected] of cases) {
    it(title, async () => {
      const { el } = await openAlertDialog(attrs, content);
      await expect(focused()).to.equal(expected);
      el.hide();
      await settle(el);
    });
  }
});

describe('minnow-alert-dialog keyboard and focus rules', () => {
  it('Tab and Shift+Tab never reach the page behind', async () => {
    const { el } = await openAlertDialog(
      '',
      '<h2 slot="heading">Rename?</h2><p><input id="field" aria-label="Name" /></p><button slot="footer" id="cancel">Cancel</button>',
    );
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      await sendKeys({ press: 'Tab' });
      seen.push(focused());
    }
    for (let i = 0; i < 6; i++) {
      await sendKeys({ press: 'Shift+Tab' });
      seen.push(focused());
    }
    await expect(seen.some((f) => f === 'opener' || f === 'outside')).to.equal(false);
    await expect(seen.includes('field')).to.equal(true);
    el.hide();
    await settle(el);
  });

  it('Escape closes as a user action with an empty returnValue, and focus returns to the opener', async () => {
    const { el } = await openAlertDialog();
    const log = recordCloses(el);
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(el.open).to.equal(false);
    await expect(el.returnValue).to.equal('');
    await expect(log.join()).to.equal('before-close:,close:');
    await expect(focused()).to.equal('opener');
  });

  it('a click on the backdrop never closes it', async () => {
    const { el } = await openAlertDialog();
    await sendMouse({ type: 'click', position: [2, 2] });
    await settle(el);
    await expect(el.open).to.equal(true);
    el.hide();
    await settle(el);
  });

  it('the close button closes it; a method="dialog" form closes it with the submitter value', async () => {
    const { el } = await openAlertDialog();
    el.shadowRoot!.querySelector<HTMLButtonElement>('[part="close-button"]')!.click();
    await settle(el);
    await expect([String(el.open), el.returnValue].join()).to.equal('false,');
    const form = await openAlertDialog(
      'no-close-button',
      `<h2 slot="heading">Discard?</h2><form method="dialog" id="f"><p>Discard your notes?</p></form>
       <button slot="footer" form="f" value="cancel">Cancel</button>
       <button slot="footer" form="f" value="discard" id="discard">Discard</button>`,
    );
    form.el.querySelector<HTMLButtonElement>('#discard')!.click();
    await settle(form.el);
    await expect([String(form.el.open), form.el.returnValue].join()).to.equal('false,discard');
  });

  it('requestClose(value) closes it; a cancelled minnow-before-close keeps it open', async () => {
    const { el } = await openAlertDialog();
    el.addEventListener('minnow-before-close', (e) => e.preventDefault(), { once: true });
    el.requestClose('discard');
    await settle(el);
    await expect(el.open).to.equal(true);
    el.requestClose('discard');
    await settle(el);
    await expect([String(el.open), el.returnValue].join()).to.equal('false,discard');
    await expect(focused()).to.equal('opener');
  });
});

describe("minnow-alert-dialog styling (Dialog's styles and tokens, decision G)", () => {
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
  });

  afterEach(async () => {
    for (const d of document.querySelectorAll('minnow-alert-dialog, minnow-dialog')) {
      (d as MinnowAlertDialog).hide();
    }
    document.documentElement.removeAttribute('dir');
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  const box = (el: Element) => getComputedStyle(el.shadowRoot!.querySelector('[part="dialog"]')!);

  function rgb(color: string): [number, number, number] {
    const [r, g, b] = (color.match(/[\d.]+/g) ?? []).map(Number);
    return [r, g, b];
  }

  function contrast(a: string, b: string): number {
    const lum = (c: string) => {
      const [r, g, bl] = rgb(c).map((v) => {
        const x = v / 255;
        return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  it('looks like minnow-dialog: the same box, header, body, and footer styles', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-dialog label="A"><p>Body.</p><button slot="footer">OK</button></minnow-dialog>
      <minnow-alert-dialog label="B"><p>Body.</p><button slot="footer">OK</button></minnow-alert-dialog>`;
    const [dialog, alertDialog] = [...wrapper.children] as MinnowAlertDialog[];
    dialog.show();
    await settle(dialog);
    const props = [
      'backgroundColor',
      'color',
      'borderTopLeftRadius',
      'inlineSize',
      'boxShadow',
    ] as const;
    const a = props.map((p) => box(dialog)[p]);
    dialog.hide();
    await settle(dialog);
    alertDialog.show();
    await settle(alertDialog);
    const b = props.map((p) => box(alertDialog)[p]);
    await expect(b).to.deep.equal(a);
  });

  it('a --minnow-dialog-* token restyles it', async () => {
    const { el } = await openAlertDialog(
      'style="--minnow-dialog-bg: rgb(250, 240, 230); --minnow-dialog-radius: 0px"',
    );
    await expect([box(el).backgroundColor, box(el).borderTopLeftRadius]).to.deep.equal([
      'rgb(250, 240, 230)',
      '0px',
    ]);
  });

  it('text has 4.5:1 or more in light and dark', async () => {
    for (const theme of ['light', 'dark']) {
      const { el } = await openAlertDialog(`data-minnow-theme="${theme}"`);
      await expect(contrast(box(el).color, box(el).backgroundColor) >= 4.5).to.equal(true);
      el.hide();
      await settle(el);
    }
  });

  it('RTL: the close button at the inline end (the left)', async () => {
    document.documentElement.dir = 'rtl';
    const { el } = await openAlertDialog();
    const close = el.shadowRoot!.querySelector('[part="close-button"]')!.getBoundingClientRect();
    const heading = el.shadowRoot!.querySelector('[part="heading"]')!.getBoundingClientRect();
    await expect(close.left < heading.left).to.equal(true);
  });

  it('forced colors: a CanvasText border and no shadow', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const { el } = await openAlertDialog();
    const probe = document.createElement('div');
    probe.style.color = 'CanvasText';
    document.body.append(probe);
    const canvasText = getComputedStyle(probe).color;
    probe.remove();
    await expect([box(el).boxShadow, box(el).borderTopColor]).to.deep.equal(['none', canvasText]);
  });

  it('has no motion, also under reduced motion', async () => {
    await emulateMedia({ reducedMotion: 'reduce' }).catch(() => undefined);
    const { el } = await openAlertDialog();
    await expect([box(el).transitionDuration, box(el).animationName].join()).to.equal('0s,none');
  });
});

describe('opened in the same task as it is inserted (found in Stage 6)', () => {
  it('a footer Minnow button that has not rendered yet still takes initial focus', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><button id="opener">Open</button></div>`,
    );
    wrapper.querySelector<HTMLButtonElement>('#opener')!.focus();
    wrapper.insertAdjacentHTML(
      'beforeend',
      `<minnow-alert-dialog no-close-button><h2 slot="heading">Discard notes?</h2><p>Gone.</p>
        <minnow-button slot="footer" id="mcancel">Cancel</minnow-button></minnow-alert-dialog>`,
    );
    const el = wrapper.lastElementChild as MinnowAlertDialog;
    el.show();
    await settle(el);
    await new Promise((r) => requestAnimationFrame(r));
    // The light-DOM host that holds focus (its inner button is in its own shadow root).
    await expect(document.activeElement?.id).to.equal('mcancel');
    el.hide();
    await settle(el);
  });

  for (const tag of ['minnow-alert-dialog', 'minnow-dialog']) {
    it(`${tag}: focuses the footer control and is named by its heading`, async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><button id="opener">Open</button></div>`,
      );
      wrapper.querySelector<HTMLButtonElement>('#opener')!.focus();
      wrapper.insertAdjacentHTML(
        'beforeend',
        `<${tag} no-close-button><h2 slot="heading">Discard notes?</h2><p>Gone for good.</p>
          <button slot="footer" id="cancel">Cancel</button></${tag}>`,
      );
      const el = wrapper.lastElementChild as MinnowAlertDialog;
      el.show(); // no await between inserting and opening
      await settle(el);
      await expect(focused()).to.equal('cancel');
      await expect(nativeDialog(el).getAttribute('aria-labelledby')).to.equal('heading');
      el.hide();
      await settle(el);
    });
  }
});

describe('minnow-alert-dialog properties, events, and edge cases', () => {
  it('toggle() and toggle(force) open and close silently; requestClose() while closed does nothing', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-alert-dialog label="T"><p>Msg.</p><button slot="footer">OK</button></minnow-alert-dialog>`;
    const el = wrapper.querySelector('minnow-alert-dialog')!;
    await el.updateComplete;
    const log = recordCloses(el);
    el.requestClose('x');
    await expect([log.join(), el.returnValue].join('|')).to.equal('|');
    await expect(el.toggle()).to.equal(true);
    await settle(el);
    await expect(nativeDialog(el).matches(':modal')).to.equal(true);
    await expect(el.toggle(false)).to.equal(false);
    await settle(el);
    await expect([String(nativeDialog(el).open), log.join()].join('|')).to.equal('false|');
  });

  it('fires no open events; close events bubble and are composed', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-alert-dialog label="T"><p>Msg.</p><button slot="footer">OK</button></minnow-alert-dialog>`;
    const el = wrapper.querySelector('minnow-alert-dialog')!;
    const seen: string[] = [];
    for (const t of ['minnow-before-open', 'minnow-open', 'minnow-before-close', 'minnow-close']) {
      wrapper.addEventListener(t, (e) =>
        seen.push(`${t}:${String(e.bubbles && e.composed)}:${String(e.cancelable)}`),
      );
    }
    el.show();
    await settle(el);
    el.requestClose('ok');
    await expect(seen.join(' ')).to.equal('minnow-before-close:true:true minnow-close:true:false');
  });

  it('the message changing while open keeps it described; a heading added later names it', async () => {
    const { el } = await openAlertDialog(
      'label="Fallback"',
      '<p id="msg">First.</p><button slot="footer">OK</button>',
    );
    el.querySelector('#msg')!.textContent = 'Second.';
    await expect(nativeDialog(el).getAttribute('aria-describedby')).to.equal('body');
    el.label = undefined;
    el.insertAdjacentHTML('afterbegin', '<h2 slot="heading">Late title</h2>');
    await new Promise((r) => requestAnimationFrame(r));
    await settle(el);
    await expect(nativeDialog(el).getAttribute('aria-labelledby')).to.equal('heading');
    el.hide();
    await settle(el);
  });

  it('closes without events when removed, and opens modally again when added back', async () => {
    const { wrapper, el } = await openAlertDialog();
    const log = recordCloses(el);
    el.remove();
    await new Promise((r) => setTimeout(r, 30));
    await expect([String(nativeDialog(el).open), String(el.open), log.join()].join('|')).to.equal(
      'false|true|',
    );
    wrapper.append(el);
    await settle(el);
    await expect(nativeDialog(el).matches(':modal')).to.equal(true);
    el.hide();
    await settle(el);
  });

  it("works inside another component's shadow root, with focus returning there", async () => {
    const host = await fixture<HTMLDivElement>(html`<div></div>`);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<button id="inner-opener">Delete</button>
      <minnow-alert-dialog label="Delete?"><p>Gone.</p>
        <button slot="footer" id="inner-cancel">Cancel</button></minnow-alert-dialog>`;
    const el = root.querySelector('minnow-alert-dialog')!;
    await el.updateComplete;
    root.querySelector<HTMLButtonElement>('#inner-opener')!.focus();
    el.show();
    await settle(el);
    await expect(focused()).to.equal('inner-cancel');
    el.requestClose();
    await settle(el);
    await expect(root.activeElement?.id).to.equal('inner-opener');
  });

  it('stacked on a dialog: Escape closes only the alert dialog, and focus returns inside the dialog', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-dialog label="Edit"><p><button id="delete">Delete…</button></p></minnow-dialog>
      <minnow-alert-dialog label="Delete?"><p>Gone.</p><button slot="footer" id="sure">Cancel</button></minnow-alert-dialog>`;
    const dialog = wrapper.querySelector('minnow-dialog') as unknown as MinnowAlertDialog;
    const alertDialog = wrapper.querySelector('minnow-alert-dialog')!;
    dialog.show();
    await settle(dialog);
    alertDialog.show();
    await settle(alertDialog);
    await expect(focused()).to.equal('sure');
    await sendKeys({ press: 'Escape' });
    await settle(alertDialog);
    await expect([String(alertDialog.open), String(dialog.open), focused()].join()).to.equal(
      'false,true,delete',
    );
    dialog.hide();
    await settle(dialog);
  });
});

describe('minnow-alert-dialog axe, more variants', () => {
  it('passes in the dark theme, right to left, with a form, and with a long message', async () => {
    const long = Array.from({ length: 40 }, (_, i) => `Line ${i}.`).join(' ');
    for (const [attrs, content] of [
      ['data-minnow-theme="dark"', CONFIRM],
      [
        'dir="rtl" lang="ar"',
        '<h2 slot="heading">حذف؟</h2><p>لا يمكن التراجع.</p><button slot="footer">إلغاء</button>',
      ],
      [
        'no-close-button',
        '<h2 slot="heading">Rename?</h2><form method="dialog" id="rf"><label>Name <input name="n" /></label></form><button slot="footer" form="rf" value="ok">OK</button>',
      ],
      ['', `<h2 slot="heading">Terms changed</h2><p>${long}</p><button slot="footer">OK</button>`],
    ]) {
      const { wrapper, el } = await openAlertDialog(attrs, content);
      wrapper.append(fillerButtonStyle());
      await expect(wrapper).to.be.accessible();
      el.hide();
      await settle(el);
    }
  });
});
