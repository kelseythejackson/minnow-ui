import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowDialog } from './dialog.js';
// Registered for the tests that put a Minnow button or select inside a dialog.
import '../button/button.js';
import '../select/select.js';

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

describe('minnow-dialog (scaffold)', () => {
  it('registers, renders, and has the approved defaults', async () => {
    const el = await fixture<MinnowDialog>(html`
      <minnow-dialog>
        <h2 slot="heading">Delete file?</h2>
        <p>This can't be undone.</p>
      </minnow-dialog>
    `);

    await expect(customElements.get('minnow-dialog') === MinnowDialog).to.equal(true);
    expect(el).to.be.instanceOf(MinnowDialog);
    await expect(el.shadowRoot !== null).to.equal(true);

    await expect(el.open).to.equal(false);
    await expect(el.label === undefined).to.equal(true);
    await expect(el.closeLabel).to.equal(undefined); // the locale's `close` term
    await expect(el.noCloseButton).to.equal(false);
    await expect(el.lightDismiss).to.equal(false);
    await expect(el.returnValue).to.equal('');
    // The open contract's methods and the dialog's own close request exist.
    for (const method of ['show', 'hide', 'toggle', 'requestClose'] as const) {
      await expect(typeof el[method]).to.equal('function');
    }

    // Semantics placement: nothing on the host (CLAUDE.md 3.3).
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
    await expect(el.hasAttribute('tabindex')).to.equal(false);
  });

  it('reads and reflects its attributes', async () => {
    const el = await fixture<MinnowDialog>(html`
      <minnow-dialog
        label="Settings"
        close-label="Fermer"
        no-close-button
        light-dismiss
      ></minnow-dialog>
    `);
    await expect(el.label).to.equal('Settings');
    await expect(el.closeLabel).to.equal('Fermer');
    await expect(el.noCloseButton && el.lightDismiss).to.equal(true);

    el.noCloseButton = false;
    el.lightDismiss = false;
    await el.updateComplete;
    await expect(el.hasAttribute('no-close-button') || el.hasAttribute('light-dismiss')).to.equal(
      false,
    );
  });
});

const part = (el: MinnowDialog, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const nativeDialog = (el: MinnowDialog) => part(el, 'dialog') as HTMLDialogElement;

/** Lets queued native events (close) run and any render finish. */
async function settle(el: MinnowDialog): Promise<void> {
  await new Promise((r) => setTimeout(r, 20));
  await el.updateComplete;
}

/** Records close events as "type:returnValue:cancelable". */
function recordCloses(el: MinnowDialog): string[] {
  const log: string[] = [];
  for (const type of ['minnow-before-close', 'minnow-close'] as const) {
    el.addEventListener(type, (e) => {
      const detail = (e as CustomEvent<{ open: boolean; returnValue: string }>).detail;
      log.push(`${type}:${detail.returnValue}:${String(e.cancelable)}`);
    });
  }
  return log;
}

async function openDialog(attrs = '', body = "<p>This can't be undone.</p>") {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `
    <button id="opener">Open</button>
    <button id="outside">Outside</button>
    <minnow-dialog ${attrs}>
      <h2 slot="heading">Delete file?</h2>
      ${body}
      <div slot="footer"><button id="cancel">Cancel</button></div>
    </minnow-dialog>`;
  const el = wrapper.querySelector('minnow-dialog')!;
  await el.updateComplete;
  wrapper.querySelector<HTMLButtonElement>('#opener')!.focus();
  el.show();
  await settle(el);
  return { wrapper, el };
}

describe('minnow-dialog semantics', () => {
  it('renders a native dialog with header, heading, close button, body, and footer', async () => {
    const { el } = await openDialog();
    const dialog = nativeDialog(el);
    await expect(dialog.localName).to.equal('dialog');
    await expect(dialog.contains(part(el, 'header'))).to.equal(true);
    await expect(part(el, 'heading')!.id).to.equal('heading');
    await expect(part(el, 'close-button')!.localName).to.equal('button');
    await expect(part(el, 'body')!.querySelector('slot:not([name])') !== null).to.equal(true);
    await expect(part(el, 'footer')!.hidden).to.equal(false);
    // Plain divs: a <header> / <footer> here was exposed as banner / contentinfo landmarks.
    await expect(`${part(el, 'header')!.localName},${part(el, 'footer')!.localName}`).to.equal(
      'div,div',
    );
  });

  it('opens modally from open or show(), and closes from hide(), with no events', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><minnow-dialog label="Settings"></minnow-dialog></div>`,
    );
    const el = wrapper.querySelector('minnow-dialog')!;
    await el.updateComplete;
    const log = recordCloses(el);
    el.open = true;
    await settle(el);
    await expect(nativeDialog(el).open && nativeDialog(el).matches(':modal')).to.equal(true);
    el.hide();
    await settle(el);
    await expect(nativeDialog(el).open).to.equal(false);
    await expect(log.join()).to.equal('');
  });

  it('opens modally when open is set in markup', async () => {
    const el = await fixture<MinnowDialog>(
      html`<minnow-dialog open label="Hello"></minnow-dialog>`,
    );
    await settle(el);
    await expect(nativeDialog(el).matches(':modal')).to.equal(true);
    el.hide();
    await settle(el);
  });

  it('is named by its slotted heading, or by label', async () => {
    const { el } = await openDialog();
    await expect(nativeDialog(el).getAttribute('aria-labelledby')).to.equal('heading');
    await expect(nativeDialog(el).hasAttribute('aria-label')).to.equal(false);
    el.label = 'Delete';
    await el.updateComplete;
    await expect(nativeDialog(el).getAttribute('aria-label')).to.equal('Delete');
    await expect(nativeDialog(el).hasAttribute('aria-labelledby')).to.equal(false);
    el.hide();
    await settle(el);
  });

  it('names the close button by close-label, hides its icon, and drops it with no-close-button', async () => {
    const { el } = await openDialog('close-label="Fermer"');
    const button = part(el, 'close-button')!;
    await expect(button.getAttribute('aria-label')).to.equal('Fermer');
    await expect(button.querySelector('svg')!.getAttribute('aria-hidden')).to.equal('true');
    el.noCloseButton = true;
    await el.updateComplete;
    await expect(part(el, 'close-button') === null).to.equal(true);
    el.hide();
    await settle(el);
  });

  it('hides an empty footer', async () => {
    const el = await fixture<MinnowDialog>(
      html`<minnow-dialog label="x"><p>Body</p></minnow-dialog>`,
    );
    await el.updateComplete;
    await expect(part(el, 'footer')!.hidden).to.equal(true);
  });

  it('keeps slotted content usable and the page outside inert', async () => {
    const { wrapper, el } = await openDialog();
    const cancel = wrapper.querySelector<HTMLButtonElement>('#cancel')!;
    const outside = wrapper.querySelector<HTMLButtonElement>('#outside')!;
    cancel.focus();
    await expect(document.activeElement === cancel).to.equal(true);
    outside.focus();
    await expect(document.activeElement === outside).to.equal(false);
    await expect(outside.matches(':is(:focus)')).to.equal(false);
    el.hide();
    await settle(el);
  });

  it('puts nothing on the host (CLAUDE.md 3.3)', async () => {
    const { el } = await openDialog();
    const attrs = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(attrs.join()).to.equal('');
    el.hide();
    await settle(el);
  });

  // Once per page (module state), so this must be the file's first nameless dialog.
  it('warns once per page when a dialog has no name', async () => {
    const warnings: unknown[][] = [];
    const original = console.warn;
    console.warn = (...args: unknown[]) => warnings.push(args);
    try {
      await fixture(
        html`<div><minnow-dialog></minnow-dialog><minnow-dialog></minnow-dialog></div>`,
      );
      await new Promise((r) => setTimeout(r, 50));
      await expect(warnings.filter((w) => String(w[0]).includes('no name')).length).to.equal(1);
    } finally {
      console.warn = original;
    }
  });
});

describe('minnow-dialog closing', () => {
  it('the close button closes, with minnow-before-close then minnow-close', async () => {
    const { el } = await openDialog();
    const log = recordCloses(el);
    part(el, 'close-button')!.click();
    await expect(el.open).to.equal(false);
    await expect(nativeDialog(el).open).to.equal(false);
    await expect(log.join()).to.equal('minnow-before-close::true,minnow-close::false');
    await settle(el);
    await expect(log.length).to.equal(2); // the native close event adds nothing
  });

  it('cancelling minnow-before-close keeps it open', async () => {
    const { el } = await openDialog();
    el.addEventListener('minnow-before-close', (e) => e.preventDefault());
    part(el, 'close-button')!.click();
    el.requestClose('x');
    await settle(el);
    await expect(el.open && nativeDialog(el).open).to.equal(true);
    el.hide();
    await settle(el);
  });

  it('requestClose(value) closes as a user action and sets returnValue', async () => {
    const { el } = await openDialog();
    const log = recordCloses(el);
    el.requestClose('later');
    await expect(el.returnValue).to.equal('later');
    await expect(log.join()).to.equal('minnow-before-close:later:true,minnow-close:later:false');
  });

  // Open contract rule 4's misfit (dialog.spec.md): the browser lets Escape's cancel be
  // cancelled only after a real user interaction since the dialog opened; the Escape key itself
  // doesn't count. Without one, Escape always closes and minnow-before-close says so.
  it('Escape closes as a user action; without prior interaction it cannot be cancelled', async () => {
    const { wrapper, el } = await openDialog();
    wrapper.querySelector<HTMLButtonElement>('#cancel')!.focus();
    const log = recordCloses(el);
    el.addEventListener('minnow-before-close', (e) => e.preventDefault());
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(el.open || nativeDialog(el).open).to.equal(false);
    await expect(log.join()).to.equal('minnow-before-close::false,minnow-close::false');
  });

  it('after a click inside, cancelling Escape keeps it open', async () => {
    const { el } = await openDialog();
    const body = part(el, 'body')!.getBoundingClientRect();
    await sendMouse({ type: 'click', position: [Math.round(body.x + 4), Math.round(body.y + 4)] });
    const log = recordCloses(el);
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener('minnow-before-close', stop);
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(el.open && nativeDialog(el).open).to.equal(true);
    await expect(log.join()).to.equal('minnow-before-close::true');
    el.removeEventListener('minnow-before-close', stop);
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(el.open).to.equal(false);
  });

  it('a backdrop click closes only with light-dismiss', async () => {
    for (const lightDismiss of [false, true]) {
      const { el } = await openDialog(lightDismiss ? 'light-dismiss' : '');
      await expect(nativeDialog(el).getAttribute('closedby')).to.equal(
        lightDismiss ? 'any' : 'closerequest',
      );
      await sendMouse({ type: 'click', position: [2, 2] }); // the backdrop, outside the box
      await settle(el);
      await expect(el.open).to.equal(!lightDismiss);
      if (el.open) {
        el.hide();
        await settle(el);
      }
    }
  });

  it('a slotted <form method="dialog"> closes it with the submitter value', async () => {
    const { el } = await openDialog(
      '',
      `<form method="dialog" id="f">
         <p>Keep the draft?</p>
         <button value="keep" id="keep">Keep</button>
         <button value="discard" id="discard">Discard</button>
       </form>`,
    );
    const log = recordCloses(el);
    el.querySelector<HTMLButtonElement>('#discard')!.click();
    await settle(el);
    await expect(el.open).to.equal(false);
    await expect(el.returnValue).to.equal('discard');
    await expect(log.join()).to.equal(
      'minnow-before-close:discard:true,minnow-close:discard:false',
    );
  });

  it('formmethod="dialog" on a submitter closes it; other forms submit normally', async () => {
    const { el } = await openDialog(
      '',
      `<form action="#ignored" id="f">
         <button value="send" id="send">Send</button>
         <button value="skip" formmethod="dialog" id="skip">Skip</button>
       </form>`,
    );
    const form = el.querySelector('form')!;
    let navigated = 0;
    form.addEventListener('submit', (e) => {
      if (!e.defaultPrevented) navigated++;
      e.preventDefault();
    });
    el.querySelector<HTMLButtonElement>('#send')!.click();
    await settle(el);
    await expect(el.open).to.equal(true);
    await expect(navigated).to.equal(1);
    el.querySelector<HTMLButtonElement>('#skip')!.click();
    await settle(el);
    await expect(el.open).to.equal(false);
    await expect(el.returnValue).to.equal('skip');
  });

  it('closes when removed, and opens modally again when added back', async () => {
    const { wrapper, el } = await openDialog();
    const log = recordCloses(el);
    el.remove();
    await expect(nativeDialog(el).open).to.equal(false);
    await new Promise((r) => setTimeout(r, 20)); // the native close event, while detached
    wrapper.append(el);
    await settle(el);
    await expect(el.open && nativeDialog(el).matches(':modal')).to.equal(true);
    await expect(log.join()).to.equal(''); // a move is not a user close
    el.hide();
    await settle(el);
  });
});

/** A short label for the focused element, looking inside shadow roots. */
function focused(): string {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  if (!a || a === document.body) return 'body';
  return a.id || a.getAttribute('part') || a.localName;
}

async function dialogWith(content: string, attrs = '') {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `<button id="opener">Open</button><button id="outside">Outside</button>
    <minnow-dialog ${attrs}><h2 slot="heading">Title</h2>${content}</minnow-dialog>`;
  const el = wrapper.querySelector('minnow-dialog')!;
  await el.updateComplete;
  wrapper.querySelector<HTMLButtonElement>('#opener')!.focus();
  el.show();
  await settle(el);
  return { wrapper, el };
}

describe('minnow-dialog initial focus (decision F)', () => {
  const cases: [string, string, string, string][] = [
    ['an autofocus element wins', '<p><input id="a" /><input id="b" autofocus /></p>', '', 'b'],
    [
      'else the first tabbable content',
      '<p><a href="#x" id="link">Help</a><input id="i" /></p>',
      '',
      'link',
    ],
    [
      'skipping disabled and tabindex="-1" elements',
      '<p><button disabled id="d">D</button><span tabindex="-1" id="s">S</span><input id="i" /></p>',
      '',
      'i',
    ],
    [
      'a Minnow button counts (it delegates focus)',
      '<minnow-button id="mb">Act</minnow-button>',
      '',
      'base',
    ],
    [
      'else the footer',
      '<p>Text only.</p><div slot="footer"><button id="f">OK</button></div>',
      '',
      'f',
    ],
    ['else the close button', '<p>Text only.</p>', '', 'close-button'],
    ['else the dialog itself', '<p>Text only.</p>', 'no-close-button', 'dialog'],
    [
      'a heading with tabindex="-1" and autofocus (long content)',
      '<h3 tabindex="-1" autofocus id="top">Terms</h3><p><a href="#x">Read</a></p>',
      '',
      'top',
    ],
  ];
  for (const [name, content, attrs, expected] of cases) {
    it(name, async () => {
      const { el } = await dialogWith(content, attrs);
      await expect(focused()).to.equal(expected);
      el.hide();
      await settle(el);
    });
  }
});

describe('minnow-dialog keyboard and focus rules', () => {
  // Native modal dialogs don't wrap Tab inside the dialog: past the last control, focus visits
  // the browser's own UI (measured in all three engines, Stage 5), then comes back. What
  // matters is that it never reaches the inert page behind.
  it('Tab and Shift+Tab never reach the page behind the dialog', async () => {
    const { el } = await dialogWith(
      '<p><input id="first" /></p><div slot="footer"><button id="last">Last</button></div>',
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
    await expect(seen.includes('first')).to.equal(true);
    el.hide();
    await settle(el);
  });

  it('closing returns focus to the invoker', async () => {
    const { el } = await dialogWith('<p><input id="i" /></p>');
    part(el, 'close-button')!.click();
    await settle(el);
    await expect(focused()).to.equal('opener');
  });

  it('returns focus to a Minnow button invoker, inside its shadow root', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-button id="mb">Open</minnow-button>
      <minnow-dialog label="x"><p><input /></p></minnow-dialog>`;
    const el = wrapper.querySelector('minnow-dialog')!;
    const invoker = wrapper.querySelector<HTMLElement>('#mb')!;
    await el.updateComplete;
    invoker.focus();
    el.show();
    await settle(el);
    el.requestClose();
    await settle(el);
    await expect(document.activeElement === invoker).to.equal(true);
    await expect(focused()).to.equal('base'); // minnow-button's inner <button part="base">
  });

  it('with the invoker removed, focus goes to the body (documented)', async () => {
    const { wrapper, el } = await dialogWith('<p><input /></p>');
    wrapper.querySelector('#opener')!.remove();
    el.requestClose();
    await settle(el);
    await expect(focused()).to.equal('body');
  });

  it('stacked dialogs: Escape closes the top one, and focus returns inside the one below', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<button id="opener">Open</button>
      <minnow-dialog id="a" label="A"><p><button id="open-b">Open B</button></p></minnow-dialog>
      <minnow-dialog id="b" label="B"><p><input id="in-b" /></p></minnow-dialog>`;
    const a = wrapper.querySelector<MinnowDialog>('#a')!;
    const b = wrapper.querySelector<MinnowDialog>('#b')!;
    await Promise.all([a.updateComplete, b.updateComplete]);
    wrapper.querySelector<HTMLButtonElement>('#opener')!.focus();
    a.show();
    await settle(a);
    wrapper.querySelector<HTMLButtonElement>('#open-b')!.focus();
    b.show();
    await settle(b);
    await expect(focused()).to.equal('in-b');
    await sendKeys({ press: 'Escape' });
    await settle(b);
    await expect(b.open).to.equal(false);
    await expect(a.open).to.equal(true);
    await expect(focused()).to.equal('open-b');
    a.hide();
    await settle(a);
  });

  it('a Select inside consumes the first Escape; the second closes the dialog', async () => {
    const { el } = await dialogWith(`
      <minnow-select id="sel" label="Size">
        <minnow-option value="s">Small</minnow-option>
        <minnow-option value="m">Medium</minnow-option>
      </minnow-select>`);
    const select = el.querySelector<HTMLElement & { open: boolean; show(): void }>('#sel')!;
    await (select as unknown as { updateComplete: Promise<boolean> }).updateComplete;
    await expect(focused()).to.not.equal('body');
    await sendKeys({ press: 'Alt+ArrowDown' }); // opens the list (Select's keyboard table)
    await settle(el);
    await expect(select.open).to.equal(true);
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(select.open).to.equal(false);
    await expect(el.open).to.equal(true);
    await sendKeys({ press: 'Escape' });
    await settle(el);
    await expect(el.open).to.equal(false);
  });
});

describe('minnow-dialog axe', () => {
  it('passes open, with a heading, with label, and without a close button', async () => {
    const variants = ['', 'label="Settings"', 'no-close-button light-dismiss'];
    for (const attrs of variants) {
      const { wrapper, el } = await openDialog(attrs);
      await expect(wrapper).to.be.accessible();
      el.hide();
      await settle(el);
    }
  });
});

describe('minnow-dialog styling', () => {
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
    const still = document.createElement('style');
    still.id = 'dlg-still';
    still.textContent =
      ':root { --minnow-motion-duration-short: 0s; --minnow-motion-duration-medium: 0s; }';
    document.head.append(still);
  });

  after(() => document.getElementById('dlg-still')?.remove());

  afterEach(async () => {
    for (const d of document.querySelectorAll('minnow-dialog')) d.hide();
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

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

  function resolve(
    prop: 'color' | 'paddingTop' | 'width',
    value: string,
    inside: Element = document.body,
  ): string {
    const probe = document.createElement('div');
    probe.style[prop] = value;
    inside.append(probe);
    const computed = getComputedStyle(probe)[prop];
    probe.remove();
    return computed;
  }

  const style = (el: MinnowDialog, name: string) => getComputedStyle(part(el, name)!);

  it('draws the box on the surface with the text color; component tokens win', async () => {
    const { el } = await openDialog();
    await expect(style(el, 'dialog').backgroundColor).to.equal(
      resolve('color', 'var(--minnow-color-surface)'),
    );
    await expect(style(el, 'dialog').color).to.equal(resolve('color', 'var(--minnow-color-text)'));
    el.style.setProperty('--minnow-dialog-bg', 'rgb(1, 2, 3)');
    await expect(style(el, 'dialog').backgroundColor).to.equal('rgb(1, 2, 3)');
  });

  for (const theme of ['light', 'dark']) {
    it(`text meets 4.5:1 on the dialog in the ${theme} theme`, async () => {
      const { el } = await openDialog(`data-minnow-theme="${theme}"`);
      const s = style(el, 'dialog');
      await expect(contrast(s.color, s.backgroundColor) >= 4.5).to.equal(true);
    });
  }

  it('is the dialog size by default, and never wider than the viewport minus a margin', async () => {
    const { el } = await openDialog();
    await expect(style(el, 'dialog').width).to.equal(resolve('width', 'var(--minnow-size-dialog)'));
    el.style.setProperty('--minnow-dialog-inline-size', '5000px');
    const margin = parseFloat(resolve('paddingTop', 'var(--minnow-space-4)'));
    const width = part(el, 'dialog')!.getBoundingClientRect().width;
    await expect(
      Math.abs(width - (document.documentElement.clientWidth - 2 * margin)) < 2,
    ).to.equal(true);
  });

  it('caps its height to the viewport; the body scrolls, the header and footer stay', async () => {
    const tall = Array.from({ length: 60 }, (_, i) => `<p>Paragraph ${i}.</p>`).join('');
    const { el } = await openDialog('', tall);
    const box = part(el, 'dialog')!.getBoundingClientRect();
    await expect(box.height <= innerHeight).to.equal(true);
    const body = part(el, 'body')!;
    await expect(body.scrollHeight > body.clientHeight).to.equal(true);
    await expect(part(el, 'footer')!.getBoundingClientRect().bottom <= box.bottom + 1).to.equal(
      true,
    );
  });

  it('dims the page with the backdrop token, which a component token overrides', async () => {
    const { el } = await openDialog();
    const backdrop = () => getComputedStyle(part(el, 'dialog')!, '::backdrop').backgroundColor;
    await expect(backdrop() !== 'rgba(0, 0, 0, 0)').to.equal(true);
    el.style.setProperty('--minnow-dialog-backdrop', 'rgb(9, 8, 7)');
    await expect(backdrop()).to.equal('rgb(9, 8, 7)');
  });

  it('gives the close button a 24px target, hover, and a focus-visible ring at 3:1', async () => {
    const { el } = await openDialog('', '<p>Text only.</p>');
    const button = part(el, 'close-button')!;
    const rect = button.getBoundingClientRect();
    await expect(rect.width >= 24 && rect.height >= 24).to.equal(true);
    // Focus came from code (initial focus); a key press makes the next focus keyboard-driven.
    await sendKeys({ press: 'Shift+Tab' });
    await sendKeys({ press: 'Tab' });
    if (focused() !== 'close-button') button.focus();
    // Reached in all three engines (checked 2026-11-29), so asserted unconditionally.
    await expect(button.matches(':focus-visible')).to.equal(true);
    const s = getComputedStyle(button);
    await expect(s.outlineStyle).to.equal('solid');
    await expect(contrast(s.outlineColor, style(el, 'dialog').backgroundColor) >= 3).to.equal(true);
  });

  it('keeps the close button at the inline end, mirrored in RTL', async () => {
    const { el } = await openDialog('dir="rtl"');
    const close = part(el, 'close-button')!.getBoundingClientRect();
    const heading = part(el, 'heading')!.getBoundingClientRect();
    await expect(close.x < heading.x).to.equal(true);
  });

  it('drops an empty header, and the body takes the full padding there', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<minnow-dialog label="x" no-close-button><p>Body</p></minnow-dialog>`;
    const el = wrapper.querySelector('minnow-dialog')!;
    await el.updateComplete;
    el.show();
    await settle(el);
    await expect(part(el, 'header')!.hidden).to.equal(true);
    const full = resolve('paddingTop', 'var(--minnow-space-6)');
    await expect(style(el, 'body').paddingTop).to.equal(full);
    await expect(style(el, 'body').paddingBottom).to.equal(full);
  });

  it('removes the heading margins, and has no motion under reduced motion', async () => {
    document.getElementById('dlg-still')!.remove();
    try {
      await emulateMedia({ reducedMotion: 'reduce' });
      const { el } = await openDialog();
      await expect(getComputedStyle(el.querySelector('h2')!).marginTop).to.equal('0px');
      await expect(style(el, 'close-button').transitionDuration).to.equal('0s');
    } finally {
      const still = document.createElement('style');
      still.id = 'dlg-still';
      still.textContent =
        ':root { --minnow-motion-duration-short: 0s; --minnow-motion-duration-medium: 0s; }';
      document.head.append(still);
    }
  });

  describe('forced colors', () => {
    beforeEach(async function () {
      await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
      if (!matchMedia('(forced-colors: active)').matches) this.skip();
    });

    it('draws a CanvasText border and no shadow', async () => {
      const { el } = await openDialog();
      const s = style(el, 'dialog');
      await expect(s.borderTopColor).to.equal(resolve('color', 'CanvasText'));
      await expect(s.boxShadow).to.equal('none');
    });
  });
});

describe('minnow-dialog properties, events, and edge cases', () => {
  it('toggle() and toggle(force) open and close silently, returning the new state', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><minnow-dialog label="T"></minnow-dialog></div>`,
    );
    const el = wrapper.querySelector('minnow-dialog')!;
    await el.updateComplete;
    const log = recordCloses(el);
    await expect(el.toggle()).to.equal(true);
    await settle(el);
    await expect(nativeDialog(el).matches(':modal')).to.equal(true);
    await expect(el.toggle(true)).to.equal(true);
    await expect(el.toggle(false)).to.equal(false);
    await settle(el);
    await expect(nativeDialog(el).open).to.equal(false);
    await expect(log.join()).to.equal('');
  });

  it('requestClose() on a closed dialog does nothing', async () => {
    const el = await fixture<MinnowDialog>(html`<minnow-dialog label="T"></minnow-dialog>`);
    const log = recordCloses(el);
    el.requestClose('x');
    await settle(el);
    await expect(log.join()).to.equal('');
    await expect(el.returnValue).to.equal('');
  });

  it('fires no open events, even when opened from a user click on the page', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><button id="b">Open</button><minnow-dialog label="T"></minnow-dialog></div>`,
    );
    const el = wrapper.querySelector('minnow-dialog')!;
    await el.updateComplete;
    const opens: string[] = [];
    for (const type of ['minnow-before-open', 'minnow-open'])
      el.addEventListener(type, () => opens.push(type));
    const button = wrapper.querySelector('button')!;
    button.addEventListener('click', () => el.show());
    button.click();
    await settle(el);
    await expect(el.open).to.equal(true);
    await expect(opens.join()).to.equal('');
    el.hide();
    await settle(el);
  });

  it('close events bubble and are composed; only the before-event is cancelable', async () => {
    const { wrapper, el } = await openDialog();
    const events: Event[] = [];
    for (const type of ['minnow-before-close', 'minnow-close'])
      wrapper.addEventListener(type, (e) => events.push(e));
    el.requestClose('ok');
    await expect(
      events
        .map((e) => `${e.type}:${String(e.bubbles && e.composed)}:${String(e.cancelable)}`)
        .join(),
    ).to.equal('minnow-before-close:true:true,minnow-close:true:false');
  });

  it('light-dismiss set while open takes effect; a click inside never closes', async () => {
    const { el } = await openDialog();
    el.lightDismiss = true;
    await el.updateComplete;
    await expect(nativeDialog(el).getAttribute('closedby')).to.equal('any');
    const body = part(el, 'body')!.getBoundingClientRect();
    await sendMouse({ type: 'click', position: [Math.round(body.x + 6), Math.round(body.y + 6)] });
    await settle(el);
    await expect(el.open).to.equal(true);
    await sendMouse({ type: 'click', position: [2, 2] });
    await settle(el);
    await expect(el.open).to.equal(false);
  });

  it('a heading or footer added while open names the dialog and shows', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <minnow-dialog><p>Body</p></minnow-dialog>
      </div>`,
    );
    const el = wrapper.querySelector('minnow-dialog')!;
    await el.updateComplete;
    el.show();
    await settle(el);
    await expect(nativeDialog(el).hasAttribute('aria-labelledby')).to.equal(false);
    el.insertAdjacentHTML('afterbegin', '<h2 slot="heading">Late title</h2>');
    el.insertAdjacentHTML('beforeend', '<button slot="footer">OK</button>');
    await settle(el);
    await expect(nativeDialog(el).getAttribute('aria-labelledby')).to.equal('heading');
    await expect(part(el, 'footer')!.hidden).to.equal(false);
    el.hide();
    await settle(el);
  });

  it('an <input type="submit"> in a method="dialog" form closes with its value', async () => {
    const { el } = await openDialog(
      '',
      '<form method="dialog"><input type="submit" value="Agree" id="agree" /></form>',
    );
    el.querySelector<HTMLInputElement>('#agree')!.click();
    await settle(el);
    await expect(el.open).to.equal(false);
    await expect(el.returnValue).to.equal('Agree');
  });

  it("works inside another component's shadow root, with focus returning there", async () => {
    const host = await fixture<HTMLDivElement>(html`<div></div>`);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<button id="inner-opener">Open</button>
      <minnow-dialog label="Nested"><p><input id="field" /></p></minnow-dialog>`;
    const el = root.querySelector('minnow-dialog')!;
    await el.updateComplete;
    root.querySelector<HTMLButtonElement>('#inner-opener')!.focus();
    el.show();
    await settle(el);
    await expect(nativeDialog(el).matches(':modal')).to.equal(true);
    await expect(focused()).to.equal('field');
    el.requestClose();
    await settle(el);
    await expect(root.activeElement?.id).to.equal('inner-opener');
  });
});

describe('minnow-dialog scrolling body', () => {
  const tall = Array.from({ length: 40 }, (_, i) => `<p>Line ${i}.</p>`).join('');

  it('is a Tab stop only while its content overflows, and is not the initial focus', async () => {
    const short = await openDialog('', '<p>Short.</p>');
    await expect(part(short.el, 'body')!.hasAttribute('tabindex')).to.equal(false);
    short.el.hide();
    await settle(short.el);
    const { el } = await openDialog('', tall);
    await settle(el);
    await expect(part(el, 'body')!.getAttribute('tabindex')).to.equal('0');
    // The body is never an initial-focus candidate: the footer button keeps it (decision F).
    await expect(focused()).to.equal('cancel');
    // Tab order: close button, body, footer. WebKit (Safari defaults) leaves buttons out of the
    // Tab order (CLAUDE.md section 5, Button row), so there the last step skips the close button.
    await sendKeys({ press: 'Shift+Tab' });
    await expect(focused()).to.equal('body');
    const isWebKit =
      navigator.userAgent.includes('AppleWebKit') && !navigator.userAgent.includes('Chrome');
    if (!isWebKit) {
      await sendKeys({ press: 'Shift+Tab' });
      await expect(focused()).to.equal('close-button');
    }
    el.hide();
    await settle(el);
  });

  it('gains and loses the Tab stop as content changes while open', async () => {
    const { el } = await openDialog('', '<p id="grow">Short.</p>');
    await expect(part(el, 'body')!.hasAttribute('tabindex')).to.equal(false);
    el.insertAdjacentHTML('beforeend', `<div id="more">${tall}</div>`);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await settle(el);
    await expect(part(el, 'body')!.getAttribute('tabindex')).to.equal('0');
    el.querySelector('#more')!.remove();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await settle(el);
    await expect(part(el, 'body')!.hasAttribute('tabindex')).to.equal(false);
    el.hide();
    await settle(el);
  });
});

describe('minnow-dialog axe, more variants', () => {
  it('passes in the dark theme, right to left, with a form, and with tall scrolling content', async () => {
    const tall = Array.from({ length: 40 }, (_, i) => `<p>Line ${i}.</p>`).join('');
    const variants = ['data-minnow-theme="dark"', 'dir="rtl" lang="ar"'];
    for (const attrs of variants) {
      const { wrapper, el } = await openDialog(attrs);
      wrapper.append(fillerButtonStyle());
      await expect(wrapper).to.be.accessible();
      el.hide();
      await settle(el);
    }
    const form = await openDialog(
      '',
      `<form method="dialog"><label>Name <input name="n" /></label><button value="save">Save</button></form>`,
    );
    await expect(form.wrapper).to.be.accessible();
    form.el.hide();
    await settle(form.el);
    const scroll = await openDialog('', tall);
    await expect(scroll.wrapper).to.be.accessible();
    scroll.el.hide();
    await settle(scroll.el);
  });
});
