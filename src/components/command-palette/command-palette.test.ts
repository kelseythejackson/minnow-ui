import { html } from 'lit';
import { expect, fixture, nextFrame } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse, setViewport } from '@web/test-runner-commands';
import { registerTranslation } from '../../internal/localize.js';
import {
  MinnowCommandPalette,
  MinnowCommandPaletteGroup,
  MinnowCommandPaletteItem,
  statusTick,
} from './command-palette.js';

/** Plain filler buttons, styled from tokens: Playwright's Linux WebKit draws a native button in a
 * dark scheme as white on light gray, which fails axe (CLAUDE.md section 5, Linux). */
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

// Sizes and colors come from tokens, so the whole file loads tokens.css (CLAUDE.md section 5,
// "All (testing)"). One palette stays connected for the whole file, so WebKit re-evaluates the
// shared stylesheet's media queries when a test emulates media (section 5, shadow stylesheet
// media).
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
  const keeper = document.createElement('minnow-command-palette');
  keeper.id = 'keeper';
  keeper.label = 'Keeper';
  document.body.append(keeper);
});

/** Role and aria-* attributes on a host (CLAUDE.md 3.3). */
const hostAria = (el: Element) =>
  el
    .getAttributeNames()
    .filter((n) => n === 'role' || n.startsWith('aria-'))
    .join();

describe('minnow-command-palette (scaffold)', () => {
  it('registers, renders, and has the approved defaults', async () => {
    const el = await fixture<MinnowCommandPalette>(
      html`<minnow-command-palette></minnow-command-palette>`,
    );
    await expect(customElements.get('minnow-command-palette')).to.equal(MinnowCommandPalette);
    await expect(el.shadowRoot).to.not.equal(null);
    await expect(el.open).to.equal(false);
    await expect(el.label).to.equal(undefined);
    await expect(el.showLabel).to.equal(false);
    await expect(el.placeholder).to.equal(undefined);
    await expect(el.query).to.equal('');
    await expect(el.keepQuery).to.equal(false);
    await expect(el.loading).to.equal(false);
    await expect(el.filter).to.equal(undefined);
    await expect(el.resultsFormatter).to.equal(undefined);
    await expect(el.returnValue).to.equal('');
    await expect(el.activeItem).to.equal(null);
    await expect(el.getAttributeNames().join()).to.equal('');
  });

  it('registers its item and group, and lists items in order through groups', async () => {
    const el = await fixture<MinnowCommandPalette>(html`
      <minnow-command-palette>
        <minnow-command-palette-group label="Files">
          <minnow-command-palette-item value="open" keywords="browse load" keyshortcuts="Control+O">
            <span slot="start">*</span>
            Open file
            <span slot="description">Choose a file</span>
            <kbd slot="end">Ctrl O</kbd>
          </minnow-command-palette-item>
          <minnow-command-palette-item disabled>Save as…</minnow-command-palette-item>
        </minnow-command-palette-group>
        <minnow-command-palette-item>Switch theme</minnow-command-palette-item>
      </minnow-command-palette>
    `);
    await expect(customElements.get('minnow-command-palette-item')).to.equal(
      MinnowCommandPaletteItem,
    );
    await expect(customElements.get('minnow-command-palette-group')).to.equal(
      MinnowCommandPaletteGroup,
    );
    const [open, save, theme] = el.items;
    await expect(el.items.length).to.equal(3);
    await expect(el.matchingItems.length).to.equal(3);
    // value: the attribute, else the name (slotted extras left out, whitespace collapsed).
    await expect(open.value).to.equal('open');
    await expect(save.value).to.equal('Save as…');
    await expect(theme.value).to.equal('Switch theme');
    await expect(open.keywords).to.equal('browse load');
    await expect(open.keyshortcuts).to.equal('Control+O');
    await expect(save.disabled).to.equal(true);
    await expect(theme.keyshortcuts).to.equal(undefined);
    const group = el.querySelector('minnow-command-palette-group')!;
    await expect(group.label).to.equal('Files');
    await expect(group.disabled).to.equal(false);
    // Nothing sprouts role or aria-* on the hosts (CLAUDE.md 3.3).
    for (const host of [el, group, open, save, theme]) await expect(hostAria(host)).to.equal('');
  });
});

/** A palette with a group, a disabled item, an item with every slot, and a plain item. */
const COMMANDS = html`
  <minnow-command-palette-group label="Files">
    <minnow-command-palette-item id="open" value="open" keyshortcuts="Control+O">
      <span slot="start" aria-hidden="true">*</span>
      Open file
      <span slot="description">Browse the disk</span>
      <kbd slot="end">Ctrl O</kbd>
    </minnow-command-palette-item>
    <minnow-command-palette-item id="save" disabled>Save</minnow-command-palette-item>
  </minnow-command-palette-group>
  <minnow-command-palette-item id="theme">Switch theme</minnow-command-palette-item>
`;

/** Opens a palette in a wrapper with an invoker, and waits for it to render. */
async function openPalette(attrs = 'label="Commands"', content = COMMANDS) {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div>
      <button id="invoker">Commands</button>
      <minnow-command-palette>${content}</minnow-command-palette>
    </div>`,
  );
  const el = wrapper.querySelector('minnow-command-palette')!;
  for (const attr of attrs.match(/[\w-]+(="[^"]*")?/g) ?? []) {
    const [n, v = '""'] = attr.split('=');
    el.setAttribute(n, v.slice(1, -1));
  }
  wrapper.querySelector<HTMLButtonElement>('#invoker')!.focus();
  el.show();
  await el.updateComplete;
  await nextFrame();
  return { wrapper, el };
}

const part = (el: MinnowCommandPalette, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

/** An element's internals (stored as `internals`, CLAUDE.md section 5). */
const internalsOf = (el: Element) => (el as unknown as { internals: ElementInternals }).internals;

/** Text of an element's flattened content: its slots' assigned nodes, else their fallback. */
function flatText(node: Node): string {
  if (node instanceof HTMLSlotElement) {
    const assigned = node.assignedNodes({ flatten: true });
    return (assigned.length ? assigned : [...node.childNodes]).map(flatText).join('');
  }
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  return [...node.childNodes].map(flatText).join('');
}
const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();

describe('minnow-command-palette semantics (Stage 4)', () => {
  it("renders a modal dialog, named by the field's label", async () => {
    const { el } = await openPalette();
    const dialog = part(el, 'dialog') as HTMLDialogElement;
    await expect(dialog.localName).to.equal('dialog');
    await expect(dialog.open).to.equal(true);
    await expect(dialog.matches(':modal')).to.equal(true);
    await expect(dialog.getAttribute('aria-labelledby')).to.equal('label');
    await expect(dialog.hasAttribute('aria-label')).to.equal(false);
    await expect(collapse(flatText(part(el, 'label')))).to.equal('Commands');
    // Light dismiss on, no close button (decision E).
    await expect(dialog.getAttribute('closedby')).to.equal('any');
    await expect(el.shadowRoot!.querySelector('[part="close-button"]')).to.equal(null);
  });

  it('renders a combobox field that controls the list and is labeled', async () => {
    const { el } = await openPalette();
    const input = part(el, 'input') as HTMLInputElement;
    const label = part(el, 'label') as HTMLLabelElement;
    await expect(input.localName).to.equal('input');
    await expect(input.type).to.equal('text');
    await expect(input.getAttribute('role')).to.equal('combobox');
    await expect(input.getAttribute('aria-expanded')).to.equal('true');
    await expect(input.getAttribute('aria-autocomplete')).to.equal('list');
    await expect(input.getAttribute('aria-controls')).to.equal(part(el, 'listbox').id);
    await expect(input.getAttribute('autocomplete')).to.equal('off');
    await expect(label.localName).to.equal('label');
    await expect(label.control === input).to.equal(true);
    // The placeholder is never the name (decision D).
    await expect(input.placeholder).to.equal('Search commands…');
    await expect(input.hasAttribute('aria-label')).to.equal(false);
  });

  it('renders a listbox named like the field, holding the slotted items', async () => {
    const { el } = await openPalette();
    const listbox = part(el, 'listbox');
    await expect(listbox.getAttribute('role')).to.equal('listbox');
    await expect(listbox.getAttribute('aria-labelledby')).to.equal('label');
    const slot = listbox.querySelector('slot:not([name])') as HTMLSlotElement;
    await expect(
      slot
        .assignedElements()
        .map((e) => e.localName)
        .join(),
    ).to.equal('minnow-command-palette-group,minnow-command-palette-item');
    await expect(listbox.hasAttribute('aria-busy')).to.equal(false);
  });

  it('names the palette with the commandPalette term without label, and label slot markup wins', async () => {
    const { el } = await openPalette('');
    await expect(collapse(flatText(part(el, 'label')))).to.equal('Command palette');
    const slotted = document.createElement('span');
    slotted.slot = 'label';
    slotted.textContent = 'Run a command';
    el.append(slotted);
    await el.updateComplete;
    await expect(collapse(flatText(part(el, 'label')))).to.equal('Run a command');
  });

  it('gives each item the option role and every visible part as its name', async () => {
    const { el } = await openPalette();
    const open = el.querySelector('#open')!;
    const i = internalsOf(open);
    await expect(i.role).to.equal('option');
    // The name, the description, and the end hint, comma-separated; not the aria-hidden icon
    // (amendment S1). No separate description, so nothing is read twice.
    await expect(i.ariaLabel).to.equal('Open file, Browse the disk, Ctrl O');
    // Never set: WebKit reads an unset internals.ariaDescription as undefined, the others as null.
    await expect(i.ariaDescription ?? null).to.equal(null);
    await expect(i.ariaKeyShortcuts).to.equal('Control+O');
    const theme = internalsOf(el.querySelector('#theme')!);
    await expect(theme.ariaLabel).to.equal('Switch theme');
    await expect(theme.ariaKeyShortcuts).to.equal(null);
  });

  it('keeps item names current as their text and slots change', async () => {
    const { el } = await openPalette();
    const open = el.querySelector('#open')!;
    open.querySelector('[slot="description"]')!.textContent = 'Pick a file';
    open.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE && n.textContent!.includes('Open file')) {
        n.textContent = ' Open recent ';
      }
    });
    await nextFrame();
    await expect(internalsOf(open).ariaLabel).to.equal('Open recent, Pick a file, Ctrl O');
    open.querySelector('kbd')!.remove();
    await nextFrame();
    await expect(internalsOf(open).ariaLabel).to.equal('Open recent, Pick a file');
    (open as MinnowCommandPaletteItem).keyshortcuts = 'Control+Shift+O';
    await (open as MinnowCommandPaletteItem).updateComplete;
    await expect(internalsOf(open).ariaKeyShortcuts).to.equal('Control+Shift+O');
  });

  it("marks the first enabled item active: selected, the field's active descendant", async () => {
    const { el } = await openPalette();
    const input = part(el, 'input') as HTMLInputElement;
    const open = el.querySelector('#open')!;
    await expect(el.activeItem === open).to.equal(true);
    await expect(input.ariaActiveDescendantElement === open).to.equal(true);
    // Element reflection writes an empty content attribute, never an ID (HTML's reflection rule).
    await expect(input.getAttribute('aria-activedescendant')).to.equal('');
    await expect(internalsOf(open).ariaSelected).to.equal('true');
    await expect(open.matches(':state(active)')).to.equal(true);
    for (const id of ['save', 'theme']) {
      const item = el.querySelector(`#${id}`)!;
      await expect(internalsOf(item).ariaSelected).to.equal(null);
      await expect(item.matches(':state(active)')).to.equal(false);
    }
  });

  it('skips disabled items for the active item, and moves on when the active item is removed', async () => {
    const { el } = await openPalette();
    const input = part(el, 'input') as HTMLInputElement;
    (el.querySelector('#open') as MinnowCommandPaletteItem).disabled = true;
    await nextFrame();
    await el.updateComplete;
    const theme = el.querySelector('#theme')!;
    await expect(el.activeItem === theme).to.equal(true);
    await expect(input.ariaActiveDescendantElement === theme).to.equal(true);
    theme.remove();
    await nextFrame();
    await el.updateComplete;
    await expect(el.activeItem).to.equal(null);
    await expect(input.ariaActiveDescendantElement).to.equal(null);
  });

  it('marks disabled items, including through a disabled group', async () => {
    const { el } = await openPalette();
    const save = el.querySelector('#save')!;
    const open = el.querySelector('#open')!;
    await expect(internalsOf(save).ariaDisabled).to.equal('true');
    await expect(save.matches(':state(disabled)')).to.equal(true);
    await expect(internalsOf(open).ariaDisabled).to.equal(null);
    el.querySelector<MinnowCommandPaletteGroup>('minnow-command-palette-group')!.disabled = true;
    await nextFrame();
    await el.updateComplete;
    await expect(internalsOf(open).ariaDisabled).to.equal('true');
    await expect(el.activeItem === el.querySelector('#theme')).to.equal(true);
  });

  it('gives groups the group role, named by the label attribute or label slot', async () => {
    const { el } = await openPalette();
    const group = el.querySelector<MinnowCommandPaletteGroup>('minnow-command-palette-group')!;
    await expect(internalsOf(group).role).to.equal('group');
    await expect(internalsOf(group).ariaLabel).to.equal('Files');
    const heading = document.createElement('span');
    heading.slot = 'label';
    heading.textContent = 'Recent files';
    group.prepend(heading);
    await nextFrame();
    await expect(internalsOf(group).ariaLabel).to.equal('Recent files');
  });

  it('marks the list busy and shows the progress line while loading', async () => {
    const { el } = await openPalette('label="Commands" loading');
    await expect(part(el, 'listbox').getAttribute('aria-busy')).to.equal('true');
    await expect(part(el, 'progress').hidden).to.equal(false);
    el.loading = false;
    await el.updateComplete;
    await expect(part(el, 'listbox').hasAttribute('aria-busy')).to.equal(false);
    await expect(part(el, 'progress').hidden).to.equal(true);
  });

  it('shows the empty state only with no items and not loading', async () => {
    const { el } = await openPalette('label="Commands"', html``);
    await expect(part(el, 'empty').hidden).to.equal(false);
    await expect(collapse(flatText(part(el, 'empty')))).to.equal('No results');
    el.loading = true;
    await el.updateComplete;
    await expect(part(el, 'empty').hidden).to.equal(true);
  });

  it('renders a polite status region, empty, before any result changes', async () => {
    const { el } = await openPalette();
    const status = part(el, 'status');
    await expect(status.getAttribute('role')).to.equal('status');
    await expect(status.textContent).to.equal('');
  });

  it('uses registered translations for its terms', async () => {
    registerTranslation({
      $code: 'x-cp',
      $name: 'Test',
      commandPalette: 'Paleta de comandos',
      searchCommands: 'Buscar comandos…',
      noResults: 'Sin resultados',
    });
    const { el } = await openPalette('lang="x-cp"', html``);
    await expect(collapse(flatText(part(el, 'label')))).to.equal('Paleta de comandos');
    await expect((part(el, 'input') as HTMLInputElement).placeholder).to.equal('Buscar comandos…');
    await expect(collapse(flatText(part(el, 'empty')))).to.equal('Sin resultados');
    el.placeholder = 'Type a command';
    await el.updateComplete;
    await expect((part(el, 'input') as HTMLInputElement).placeholder).to.equal('Type a command');
  });

  it('writes no role or aria-* attributes on any host while open', async () => {
    const { el } = await openPalette('label="Commands" loading');
    const hosts = el.querySelectorAll('minnow-command-palette-item, minnow-command-palette-group');
    for (const host of [el, ...hosts]) await expect(hostAria(host)).to.equal('');
  });

  it('does not warn that it has no name', async () => {
    const warn = console.warn;
    const warnings: string[] = [];
    console.warn = (msg: string) => warnings.push(String(msg));
    try {
      await openPalette('');
      await new Promise((r) => setTimeout(r, 10));
    } finally {
      console.warn = warn;
    }
    await expect(warnings.filter((w) => w.includes('no name')).length).to.equal(0);
  });
});

describe('minnow-command-palette axe (Stage 4)', () => {
  it('passes open with groups, disabled items, loading, empty, a shown label, and closed', async function () {
    this.timeout(15000);
    for (const [attrs, content] of [
      ['label="Commands"', COMMANDS],
      ['', COMMANDS],
      ['label="Commands" show-label', COMMANDS],
      ['label="Commands" loading', COMMANDS],
      ['label="Commands"', html``],
    ] as const) {
      const { wrapper, el } = await openPalette(attrs, content);
      await expect(wrapper).to.be.accessible();
      el.hide();
      await el.updateComplete;
      await expect(wrapper).to.be.accessible();
    }
  });

  it('passes right to left', async () => {
    const { wrapper } = await openPalette('label="Commands" dir="rtl"');
    await expect(wrapper).to.be.accessible();
  });
});

/** Commands for the keyboard tests: navigable items are open, close, and theme (save is disabled). */
const KEYS_CONTENT = `
  <minnow-command-palette-group label="Files">
    <minnow-command-palette-item id="open" value="open" keywords="browse load">Open file</minnow-command-palette-item>
    <minnow-command-palette-item id="save" disabled>Save</minnow-command-palette-item>
    <minnow-command-palette-item id="close">Close window</minnow-command-palette-item>
  </minnow-command-palette-group>
  <minnow-command-palette-item id="theme">Switch theme</minnow-command-palette-item>`;

/** Lit renders, then the top layer and focus change: a frame later. */
async function settle(el: MinnowCommandPalette): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => requestAnimationFrame(r));
}

/** Opens a palette from a focused invoker, built from markup. */
async function openFromInvoker(attrs = 'label="Commands"', content = KEYS_CONTENT) {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `<button id="invoker">Commands</button><button id="outside">Outside</button>
    <minnow-command-palette ${attrs}>${content}</minnow-command-palette>`;
  const el = wrapper.querySelector('minnow-command-palette')!;
  await el.updateComplete;
  wrapper.querySelector<HTMLButtonElement>('#invoker')!.focus();
  el.show();
  await settle(el);
  return { wrapper, el, input: part(el, 'input') as HTMLInputElement };
}

/** A short label for the deep focused element: its id, part name, or tag. */
function focused(): string {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  if (!a || a === document.body) return 'body';
  return a.id || a.getAttribute('part') || a.localName;
}

const activeId = (el: MinnowCommandPalette) => el.activeItem?.id ?? 'none';
const shownIds = (el: MinnowCommandPalette) => el.matchingItems.map((i) => i.id).join();

/** Records the palette's events, in order, with their key detail. */
function recordEvents(el: MinnowCommandPalette): string[] {
  const log: string[] = [];
  el.addEventListener('minnow-before-close', (e) => {
    log.push(
      `before-close:${(e as unknown as CustomEvent<{ returnValue: string }>).detail.returnValue}`,
    );
  });
  el.addEventListener('minnow-close', (e) => {
    log.push(
      `close:${(e as unknown as CustomEvent<{ returnValue: string }>).detail.returnValue}:${focused()}`,
    );
  });
  el.addEventListener('minnow-select', (e) => {
    const d = (e as unknown as CustomEvent<{ item: Element; value: string }>).detail;
    log.push(`select:${d.value}:${(e.target as Element).id}:${focused()}:${el.open}`);
  });
  el.addEventListener('minnow-search', (e) => {
    log.push(`search:${(e as CustomEvent<{ query: string }>).detail.query}`);
  });
  return log;
}

describe('minnow-command-palette focus (Stage 5)', () => {
  it('focuses the field on open, with no text and the first enabled item active', async () => {
    const { el } = await openFromInvoker();
    await expect(focused()).to.equal('input');
    await expect(activeId(el)).to.equal('open');
  });

  it('clears the text and the active item on each opening (decision I)', async () => {
    const { el, input } = await openFromInvoker();
    await sendKeys({ type: 'clo' });
    await expect(activeId(el)).to.equal('close');
    el.hide();
    await settle(el);
    el.show();
    await settle(el);
    await expect(input.value).to.equal('');
    await expect(el.query).to.equal('');
    await expect(shownIds(el)).to.equal('open,save,close,theme');
    await expect(activeId(el)).to.equal('open');
  });

  it('with keep-query, keeps the text and active item, and selects the text', async () => {
    const { el, input } = await openFromInvoker('label="Commands" keep-query');
    await sendKeys({ press: 'ArrowDown' });
    await sendKeys({ press: 'ArrowDown' });
    await expect(activeId(el)).to.equal('theme');
    el.hide();
    await settle(el);
    el.show();
    await settle(el);
    await expect(activeId(el)).to.equal('theme');
    await sendKeys({ type: 'clo' });
    el.hide();
    await settle(el);
    el.show();
    await settle(el);
    await expect(input.value).to.equal('clo');
    await expect(shownIds(el)).to.equal('close');
    await expect(activeId(el)).to.equal('close');
    await expect(`${input.selectionStart}-${input.selectionEnd}`).to.equal('0-3');
    await expect(focused()).to.equal('input');
  });
});

describe('minnow-command-palette keyboard (Stage 5)', () => {
  it('Printable characters: type in the field, filter, make the first enabled match active, then minnow-search', async () => {
    const { el, input } = await openFromInvoker();
    const log = recordEvents(el);
    await sendKeys({ type: 'w' });
    await expect(input.value).to.equal('w');
    // Word starts: "Close window", "Switch theme"? no: only "window".
    await expect(shownIds(el)).to.equal('close');
    await expect(activeId(el)).to.equal('close');
    await expect(input.ariaActiveDescendantElement?.id).to.equal('close');
    await sendKeys({ press: 'Backspace' });
    await sendKeys({ type: 'brow' });
    // Keywords match too (decision G).
    await expect(shownIds(el)).to.equal('open');
    await expect(log.join()).to.equal('search:w,search:,search:b,search:br,search:bro,search:brow');
  });

  it('Down Arrow: next enabled item, skipping disabled, wrapping to the first', async () => {
    const { el } = await openFromInvoker();
    const seen = [activeId(el)];
    for (let i = 0; i < 3; i++) {
      await sendKeys({ press: 'ArrowDown' });
      seen.push(activeId(el));
    }
    await expect(seen.join()).to.equal('open,close,theme,open');
    await expect(focused()).to.equal('input');
  });

  it('Up Arrow: previous enabled item, skipping disabled, wrapping to the last', async () => {
    const { el, input } = await openFromInvoker();
    const seen = [activeId(el)];
    for (let i = 0; i < 3; i++) {
      await sendKeys({ press: 'ArrowUp' });
      seen.push(activeId(el));
    }
    await expect(seen.join()).to.equal('open,theme,close,open');
    await expect(input.ariaActiveDescendantElement?.id).to.equal('open');
  });

  it('Enter: chooses the active item; closes, returns focus, then minnow-select on the item', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    await sendKeys({ press: 'ArrowDown' });
    await sendKeys({ press: 'Enter' });
    await settle(el);
    await expect(log.join()).to.equal(
      'before-close:Close window,close:Close window:invoker,select:Close window:close:invoker:false',
    );
    await expect(el.returnValue).to.equal('Close window');
  });

  it('Enter: with no matches, does nothing', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    await sendKeys({ type: 'zzz' });
    await expect(activeId(el)).to.equal('none');
    await sendKeys({ press: 'Enter' });
    await settle(el);
    await expect(el.open).to.equal(true);
    await expect(log.filter((l) => !l.startsWith('search')).join()).to.equal('');
  });

  it('Enter: a canceled minnow-before-close keeps it open, and the item is still chosen (decision F)', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    el.addEventListener('minnow-before-close', (e) => e.preventDefault(), { once: true });
    await sendKeys({ press: 'Enter' });
    await settle(el);
    await expect(el.open).to.equal(true);
    await expect(log.join()).to.equal('before-close:open,select:open:open:input:true');
  });

  it('Escape: closes as a user action, with text and without; focus returns to the invoker', async () => {
    for (const typed of ['', 'clo']) {
      const { el } = await openFromInvoker();
      const log = recordEvents(el);
      if (typed) await sendKeys({ type: typed });
      await sendKeys({ press: 'Escape' });
      await settle(el);
      const closes = log.filter((l) => !l.startsWith('search')).join();
      await expect(`${typed}:${el.open}:${closes}:${focused()}`).to.equal(
        `${typed}:false:before-close:,close::invoker:invoker`,
      );
    }
  });

  it('Tab / Shift+Tab: move through the field and footer content, never reaching the page', async () => {
    const { el } = await openFromInvoker(
      'label="Commands"',
      // An input: WebKit's defaults leave links and buttons out of the Tab order (CLAUDE.md 5).
      `${KEYS_CONTENT}<input slot="footer" id="help" aria-label="Note" />`,
    );
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      await sendKeys({ press: 'Tab' });
      seen.push(focused());
    }
    for (let i = 0; i < 4; i++) {
      await sendKeys({ press: 'Shift+Tab' });
      seen.push(focused());
    }
    await expect(seen.some((f) => f === 'invoker' || f === 'outside')).to.equal(false);
    await expect(seen.includes('help')).to.equal(true);
    await expect(seen.includes('input')).to.equal(true);
    await expect(el.open).to.equal(true);
  });

  it('Left / Right / Home / End: left to the field (the caret); the active item stays', async () => {
    const { el, input } = await openFromInvoker();
    await sendKeys({ type: 'cl' });
    const before = activeId(el);
    const prevented: string[] = [];
    input.addEventListener('keydown', (e) => prevented.push(`${e.key}:${e.defaultPrevented}`));
    const carets: number[] = [];
    for (const key of ['ArrowLeft', 'ArrowRight']) {
      await sendKeys({ press: key });
      carets.push(input.selectionStart ?? -1);
    }
    // Home / End move the caret in Chromium; Firefox and WebKit on macOS leave it (the platform's
    // text-field behavior), so only the keys' passing through is asserted for them.
    for (const key of ['Home', 'End']) await sendKeys({ press: key });
    await expect(carets.join()).to.equal('1,2');
    await expect(prevented.join()).to.equal(
      'ArrowLeft:false,ArrowRight:false,Home:false,End:false',
    );
    await expect(activeId(el)).to.equal(before);
  });

  it('Backspace / Delete: edit the text; the list filters again and the first match is active', async () => {
    const { el, input } = await openFromInvoker();
    await sendKeys({ type: 'sw' });
    await expect(shownIds(el)).to.equal('theme');
    await sendKeys({ press: 'Backspace' });
    await expect(input.value).to.equal('s');
    await expect(shownIds(el)).to.equal('save,theme');
    await expect(activeId(el)).to.equal('theme');
    await sendKeys({ press: 'ArrowLeft' });
    await sendKeys({ press: 'Delete' });
    await expect(input.value).to.equal('');
    await expect(shownIds(el)).to.equal('open,save,close,theme');
    await expect(activeId(el)).to.equal('open');
  });

  it('Page Up / Page Down: not handled (no APG key); left to the field', async () => {
    const { el, input } = await openFromInvoker();
    const prevented: boolean[] = [];
    input.addEventListener('keydown', (e) => prevented.push(e.defaultPrevented));
    for (const key of ['PageDown', 'PageUp']) await sendKeys({ press: key });
    await expect(prevented.join()).to.equal('false,false');
    await expect(activeId(el)).to.equal('open');
  });

  it('keys with a modifier and keys while an IME composes are left alone', async () => {
    const { el, input } = await openFromInvoker();
    const prevented: boolean[] = [];
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') prevented.push(e.defaultPrevented);
    });
    await sendKeys({ press: 'Alt+ArrowDown' });
    await expect(prevented.join()).to.equal('false');
    await expect(activeId(el)).to.equal('open');
    // Composition: the list waits for compositionend (DOM-level; no IME in the test runner).
    const log = recordEvents(el);
    input.dispatchEvent(new CompositionEvent('compositionstart'));
    input.value = 'sw';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    await el.updateComplete;
    await expect(shownIds(el)).to.equal('open,save,close,theme');
    input.dispatchEvent(new CompositionEvent('compositionend'));
    await el.updateComplete;
    await expect(shownIds(el)).to.equal('theme');
    await expect(log.join()).to.equal('search:sw');
  });
});

describe('minnow-command-palette filtering and status (Stage 5)', () => {
  it('hides a group whose items all fail the filter, and shows the empty state with no matches', async () => {
    const { el } = await openFromInvoker();
    const group = el.querySelector('minnow-command-palette-group')!;
    await sendKeys({ type: 'sw' });
    await nextFrame();
    await expect(group.matches(':state(filtered)')).to.equal(true);
    await expect(el.querySelector('#open')!.matches(':state(filtered)')).to.equal(true);
    await expect(getComputedStyle(group).display).to.equal('none');
    await expect(part(el, 'empty').hidden).to.equal(true);
    await sendKeys({ type: 'zz' });
    await expect(part(el, 'empty').hidden).to.equal(false);
  });

  it('uses a filter function, and shows the items as given with filter = null', async () => {
    const { el } = await openFromInvoker();
    el.filter = (item, query) => item.value.includes(query);
    await sendKeys({ type: 'ind' });
    await expect(shownIds(el)).to.equal('close');
    el.filter = null;
    await el.updateComplete;
    await expect(shownIds(el)).to.equal('open,save,close,theme');
  });

  it('setting query filters with no events', async () => {
    const { el, input } = await openFromInvoker();
    const log = recordEvents(el);
    el.query = 'sw';
    await el.updateComplete;
    await expect(input.value).to.equal('sw');
    await expect(shownIds(el)).to.equal('theme');
    await expect(activeId(el)).to.equal('theme');
    await expect(log.join()).to.equal('');
  });

  it('announces the number of results after typing pauses, cleared on the next key', async () => {
    const { el } = await openFromInvoker();
    const status = part(el, 'status');
    await sendKeys({ type: 's' });
    await expect(status.textContent).to.equal('');
    el[statusTick]();
    await el.updateComplete;
    await expect(status.textContent).to.equal('2 results');
    await sendKeys({ type: 'w' });
    await el.updateComplete;
    await expect(status.textContent).to.equal('');
    el[statusTick]();
    await el.updateComplete;
    await expect(status.textContent).to.equal('1 result');
    el.resultsFormatter = (n) => `${n} commands`;
    el[statusTick]();
    await el.updateComplete;
    await expect(status.textContent).to.equal('1 commands');
    await sendKeys({ type: 'zz' });
    el.resultsFormatter = undefined;
    el[statusTick]();
    await el.updateComplete;
    await expect(status.textContent).to.equal('No results');
  });

  it('says it is loading while loading', async () => {
    const { el } = await openFromInvoker('label="Commands" loading');
    await sendKeys({ type: 's' });
    el[statusTick]();
    await el.updateComplete;
    await expect(part(el, 'status').textContent).to.equal('Loading');
  });
});

describe('minnow-command-palette pointer (Stage 5)', () => {
  /** Clicks the center of an element. */
  async function clickCenter(target: Element): Promise<void> {
    const r = target.getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
    });
    await nextFrame();
    await nextFrame();
  }

  it('a click on an enabled item chooses it, as Enter does', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    await clickCenter(el.querySelector('#theme')!);
    await settle(el);
    await expect(log.join()).to.equal(
      'before-close:Switch theme,close:Switch theme:invoker,select:Switch theme:theme:invoker:false',
    );
  });

  it('a click on a disabled item does nothing, and focus stays in the field', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    await clickCenter(el.querySelector('#save')!);
    await settle(el);
    await expect(el.open).to.equal(true);
    await expect(log.join()).to.equal('');
    await expect(focused()).to.equal('input');
  });

  it('a click the page canceled chooses nothing', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    el.querySelector('#theme')!.addEventListener('click', (e) => e.preventDefault());
    await clickCenter(el.querySelector('#theme')!);
    await settle(el);
    await expect(el.open).to.equal(true);
    await expect(log.join()).to.equal('');
  });

  it('el.click() on an item chooses it', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    el.querySelector<HTMLElement>('#open')!.click();
    await settle(el);
    await expect(log.at(-1)).to.equal('select:open:open:invoker:false');
  });
});

describe('minnow-command-palette styling (Stage 6)', () => {
  afterEach(async () => {
    for (const p of document.querySelectorAll('minnow-command-palette')) p.hide();
    await setViewport({ width: 800, height: 600 });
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

  /** The value a token (or system color) resolves to, through a probe element. */
  function resolve(value: string, scope: Element = document.body): string {
    const probe = document.createElement('div');
    probe.style.color = value.startsWith('--') ? `var(${value})` : value;
    scope.append(probe);
    const out = getComputedStyle(probe).color;
    probe.remove();
    return out;
  }

  const dialogBox = (el: MinnowCommandPalette) => part(el, 'dialog').getBoundingClientRect();
  const itemBase = (item: Element) => item.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;

  it('box: a fixed distance from the top, the dialog width, the border edge, raised', async () => {
    const { el } = await openFromInvoker();
    const cs = getComputedStyle(part(el, 'dialog'));
    const r = dialogBox(el);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    await expect(Math.round(r.top)).to.equal(2 * rem);
    await expect(Math.round(r.width)).to.equal(32 * rem);
    await expect(Math.round(r.left + r.width / 2)).to.equal(
      Math.round(document.documentElement.clientWidth / 2),
    );
    await expect(cs.borderTopColor).to.equal(resolve('--minnow-color-border'));
    await expect(cs.borderTopWidth).to.equal('1px');
    await expect(cs.boxShadow).to.not.equal('none');
    // Typing changes only the bottom edge (spec risk "dialog height jumping").
    await sendKeys({ type: 'sw' });
    await el.updateComplete;
    await expect(Math.round(dialogBox(el).top)).to.equal(2 * rem);
    await expect(dialogBox(el).height < r.height).to.equal(true);
  });

  it('a Dialog theme carries over, and the palette tokens win over it', async () => {
    const { el } = await openFromInvoker();
    el.style.setProperty('--minnow-dialog-bg', 'rgb(1, 2, 3)');
    await expect(getComputedStyle(part(el, 'dialog')).backgroundColor).to.equal('rgb(1, 2, 3)');
    el.style.setProperty('--minnow-command-palette-bg', 'rgb(4, 5, 6)');
    await expect(getComputedStyle(part(el, 'dialog')).backgroundColor).to.equal('rgb(4, 5, 6)');
  });

  it('field: the text field ring while focused, 16px text, at least 40px tall', async () => {
    const { el } = await openFromInvoker();
    const field = getComputedStyle(part(el, 'field'));
    await expect(field.outlineStyle).to.equal('solid');
    await expect(field.outlineColor).to.equal(resolve('--minnow-focus-ring-color'));
    await expect(
      contrast(field.outlineColor, getComputedStyle(part(el, 'dialog')).backgroundColor) >= 3,
    ).to.equal(true);
    await expect(field.borderTopColor).to.equal(resolve('--minnow-color-border'));
    await expect(parseFloat(getComputedStyle(part(el, 'input')).fontSize) >= 16).to.equal(true);
    await expect(part(el, 'field').getBoundingClientRect().height >= 40).to.equal(true);
  });

  it('items: at least 24px tall; the active item a solid highlight, no bar; disabled dimmed', async () => {
    const { el } = await openFromInvoker();
    const open = el.querySelector('#open')!;
    const save = el.querySelector('#save')!;
    const theme = el.querySelector('#theme')!;
    for (const item of [open, save, theme]) {
      await expect(item.getBoundingClientRect().height >= 24).to.equal(true);
    }
    const active = getComputedStyle(itemBase(open));
    await expect(active.backgroundColor).to.equal(resolve('--minnow-color-action-bg'));
    await expect(active.color).to.equal(resolve('--minnow-color-action-fg'));
    await expect(contrast(active.color, active.backgroundColor) >= 4.5).to.equal(true);
    await expect(getComputedStyle(itemBase(open), '::before').content).to.equal('none');
    await expect(getComputedStyle(itemBase(theme)).backgroundColor).to.equal('rgba(0, 0, 0, 0)');
    await expect(getComputedStyle(itemBase(save)).color).to.equal(
      resolve('--minnow-color-disabled-fg'),
    );
  });

  it('descriptions and hints: small and subtle, in the highlight text color on the active item', async () => {
    const { el } = await openPalette();
    const open = el.querySelector('#open')!;
    const description = getComputedStyle(open.shadowRoot!.querySelector('[part="description"]')!);
    const end = getComputedStyle(open.shadowRoot!.querySelector('[part="end"]')!);
    await expect(description.fontSize).to.equal(resolveSize('--minnow-type-body-sm-font-size'));
    await expect(description.fontSize).to.equal('14px');
    // Active: the highlight's text color, readable on it.
    await expect(description.color).to.equal(resolve('--minnow-color-action-fg'));
    await expect(end.color).to.equal(description.color);
    const bg = getComputedStyle(itemBase(open)).backgroundColor;
    await expect(contrast(description.color, bg) >= 4.5).to.equal(true);
    // Not active: subtle.
    await sendKeys({ press: 'ArrowDown' });
    await nextFrame();
    await expect(el.querySelector('#open')!.matches(':state(active)')).to.equal(false);
    await expect(
      getComputedStyle(open.shadowRoot!.querySelector('[part="description"]')!).color,
    ).to.equal(resolve('--minnow-color-text-subtle'));
  });

  function resolveSize(token: string): string {
    const probe = document.createElement('div');
    probe.style.fontSize = `var(${token})`;
    document.body.append(probe);
    const out = getComputedStyle(probe).fontSize;
    probe.remove();
    return out;
  }

  it('hover outlines an enabled item and leaves the active item where it is', async () => {
    const { el } = await openFromInvoker();
    const theme = el.querySelector('#theme')!;
    const r = theme.getBoundingClientRect();
    await sendMouse({
      type: 'move',
      position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
    });
    await nextFrame();
    await nextFrame();
    if (!matchMedia('(hover: hover)').matches) return;
    const cs = getComputedStyle(itemBase(theme));
    await expect(cs.outlineStyle).to.equal('solid');
    await expect(cs.outlineColor).to.equal(resolve('--minnow-color-border'));
    await expect(activeId(el)).to.equal('open');
    await sendMouse({ type: 'move', position: [0, 0] });
  });

  it('group headings: small, strong, subtle', async () => {
    const { el } = await openFromInvoker();
    const label = el
      .querySelector('minnow-command-palette-group')!
      .shadowRoot!.querySelector('[part="label"]')!;
    const cs = getComputedStyle(label);
    await expect(cs.color).to.equal(resolve('--minnow-color-text-subtle'));
    await expect(cs.fontSize).to.equal(resolveSize('--minnow-font-size-sm'));
    await expect(Number(cs.fontWeight) >= 600).to.equal(true);
  });

  it('the list scrolls past its cap; the field and footer stay', async () => {
    const many = Array.from(
      { length: 30 },
      (_, i) => `<minnow-command-palette-item id="i${i}">Item ${i}</minnow-command-palette-item>`,
    ).join('');
    const { el } = await openFromInvoker(
      'label="Commands"',
      `${many}<span slot="footer" id="hint">Hint</span>`,
    );
    const list = part(el, 'listbox');
    await expect(list.scrollHeight > list.clientHeight).to.equal(true);
    await expect(getComputedStyle(list).overflowY).to.equal('auto');
    // The active item is scrolled into view as the arrows move.
    await sendKeys({ press: 'ArrowUp' });
    await el.updateComplete;
    const active = el.querySelector('#i29')!.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    await expect(active.bottom <= box.bottom + 1 && active.top >= box.top - 1).to.equal(true);
    await expect(
      part(el, 'footer').getBoundingClientRect().bottom <= dialogBox(el).bottom,
    ).to.equal(true);
  });

  it('empty: the list takes no space; the message is centered and subtle', async () => {
    const { el } = await openFromInvoker();
    await sendKeys({ type: 'zz' });
    await el.updateComplete;
    await expect(part(el, 'listbox').hidden).to.equal(true);
    const cs = getComputedStyle(part(el, 'empty'));
    await expect(cs.textAlign).to.equal('center');
    await expect(cs.color).to.equal(resolve('--minnow-color-text-subtle'));
  });

  it('footer: under a subtle line, edge to edge', async () => {
    const { el } = await openFromInvoker(
      'label="Commands"',
      `${KEYS_CONTENT}<span slot="footer">Hint</span>`,
    );
    const footer = part(el, 'footer');
    const cs = getComputedStyle(footer);
    await expect(cs.borderTopColor).to.equal(resolve('--minnow-color-border-subtle'));
    const f = footer.getBoundingClientRect();
    const d = dialogBox(el);
    await expect(Math.round(f.width)).to.equal(Math.round(d.width - 2));
  });

  it('loading: a moving line under the field that takes no space; reduced motion fades it', async () => {
    const { el } = await openFromInvoker();
    const before = part(el, 'listbox').getBoundingClientRect().top;
    el.loading = true;
    await el.updateComplete;
    await expect(part(el, 'listbox').getBoundingClientRect().top).to.equal(before);
    const line = getComputedStyle(part(el, 'progress'), '::before');
    await expect(line.backgroundColor).to.equal(resolve('--minnow-color-action-bg'));
    await expect(line.animationName).to.equal('minnow-command-palette-sweep');
    await emulateMedia({ reducedMotion: 'reduce' });
    await expect(getComputedStyle(part(el, 'progress'), '::before').animationName).to.equal(
      'minnow-command-palette-fade',
    );
  });

  it('narrow (320px): the box is the viewport minus 16px each side, and nothing scrolls sideways', async () => {
    await setViewport({ width: 320, height: 640 });
    const { el } = await openFromInvoker(
      'label="Commands"',
      `<minnow-command-palette-item>A very long command name that has to wrap onto another line<span slot="description">And a description that wraps as well</span><kbd slot="end">Ctrl Shift L</kbd></minnow-command-palette-item>`,
    );
    const r = dialogBox(el);
    await expect(Math.round(r.width)).to.equal(320 - 32);
    const list = part(el, 'listbox');
    await expect(list.scrollWidth <= Math.ceil(list.clientWidth)).to.equal(true);
  });

  it('show-label: the label is shown above the field', async () => {
    const { el } = await openFromInvoker('label="Commands" show-label');
    const label = part(el, 'label').getBoundingClientRect();
    await expect(label.height > 1).to.equal(true);
    await expect(label.bottom <= part(el, 'field').getBoundingClientRect().top).to.equal(true);
  });

  it('forced colors: CanvasText edge, no shadow, Highlight active row', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    // Chromium always emulates it; skip only an engine that can't.
    if (navigator.userAgent.includes('Chrome')) await expect(supported).to.equal(true);
    if (!supported || !matchMedia('(forced-colors: active)').matches) return;
    const { el } = await openFromInvoker();
    const cs = getComputedStyle(part(el, 'dialog'));
    await expect(cs.boxShadow).to.equal('none');
    await expect(cs.borderTopColor).to.equal(resolve('CanvasText'));
    const active = getComputedStyle(itemBase(el.querySelector('#open')!));
    await expect(active.backgroundColor).to.equal(resolve('Highlight'));
    await expect(active.color).to.equal(resolve('HighlightText'));
    if (CSS.supports('forced-color-adjust', 'none')) {
      await expect(active.getPropertyValue('forced-color-adjust')).to.equal('none');
    }
  });

  it('axe: dark theme, a scrolling list, loading, and right to left', async function () {
    this.timeout(15000);
    const many = Array.from(
      { length: 30 },
      (_, i) => `<minnow-command-palette-item>Item ${i}</minnow-command-palette-item>`,
    ).join('');
    for (const [attrs, content] of [
      ['label="Commands" data-minnow-theme="dark"', KEYS_CONTENT],
      ['label="Commands" data-minnow-theme="dark" loading', KEYS_CONTENT],
      ['label="Commands"', many],
      ['label="Commands" dir="rtl" data-minnow-theme="dark"', KEYS_CONTENT],
    ]) {
      const { wrapper, el } = await openFromInvoker(attrs, content);
      wrapper.setAttribute('data-minnow-theme', el.getAttribute('data-minnow-theme') ?? 'light');
      wrapper.append(fillerButtonStyle());
      await expect(wrapper).to.be.accessible();
      el.hide();
    }
  });
});

describe('minnow-command-palette properties and attributes (Stage 7)', () => {
  it('reflects open, show-label, keep-query, loading, and disabled; not label, placeholder, query, or item text attributes', async () => {
    const { el } = await openFromInvoker('');
    const group = el.querySelector('minnow-command-palette-group')!;
    const item = el.querySelector<MinnowCommandPaletteItem>('#theme')!;
    el.showLabel = true;
    el.keepQuery = true;
    el.loading = true;
    el.label = 'Commands';
    el.placeholder = 'Type';
    el.query = 'sw';
    group.disabled = true;
    group.label = 'Docs';
    item.disabled = true;
    item.keywords = 'color';
    item.keyshortcuts = 'Control+T';
    await el.updateComplete;
    await group.updateComplete;
    await item.updateComplete;
    await expect(el.getAttributeNames().sort().join()).to.equal(
      'keep-query,loading,open,show-label',
    );
    await expect(group.getAttributeNames().sort().join()).to.equal('disabled,label');
    await expect(item.getAttributeNames().sort().join()).to.equal('disabled,id');
    el.showLabel = false;
    el.keepQuery = false;
    el.loading = false;
    el.hide();
    group.disabled = false;
    item.disabled = false;
    await el.updateComplete;
    await expect(el.getAttributeNames().join()).to.equal('');
    await expect(group.getAttributeNames().join()).to.equal('label');
    // Setting value sets the attribute (the spec's value rule).
    item.value = 'theme';
    await expect(item.getAttribute('value')).to.equal('theme');
  });

  it('reads attributes into properties, and a removed attribute falls back as an unset one', async () => {
    const { el, input } = await openFromInvoker(
      'label="Commands" placeholder="Type a command" query="sw"',
    );
    const group = el.querySelector('minnow-command-palette-group')!;
    const open = el.querySelector<MinnowCommandPaletteItem>('#open')!;
    open.setAttribute('keyshortcuts', 'Control+O');
    await open.updateComplete;
    await expect(`${el.label}|${el.placeholder}|${input.placeholder}`).to.equal(
      'Commands|Type a command|Type a command',
    );
    await expect(internalsOf(open).ariaKeyShortcuts).to.equal('Control+O');
    for (const name of ['label', 'placeholder', 'query']) el.removeAttribute(name);
    group.removeAttribute('label');
    open.removeAttribute('keywords');
    open.removeAttribute('keyshortcuts');
    await el.updateComplete;
    await group.updateComplete;
    await open.updateComplete;
    await expect(String(el.placeholder)).to.equal('undefined');
    await expect(input.placeholder).to.equal('Search commands…');
    await expect(collapse(flatText(part(el, 'label')))).to.equal('Command palette');
    await expect(`${el.query}|${input.value}`).to.equal('|');
    await expect(`${group.label}|${internalsOf(group).ariaLabel}`).to.equal('|null');
    await expect(`${open.keywords}|${String(open.keyshortcuts)}`).to.equal('|undefined');
    await expect(internalsOf(open).ariaKeyShortcuts).to.equal(null);
    // The filter still runs over an item with no keywords.
    await sendKeys({ type: 'bro' });
    await expect(shownIds(el)).to.equal('');
  });

  it('keywords match, but are never part of the name', async () => {
    const { el } = await openFromInvoker();
    await sendKeys({ type: 'load' });
    await expect(shownIds(el)).to.equal('open');
    await expect(internalsOf(el.querySelector('#open')!).ariaLabel).to.equal('Open file');
  });

  it('a changed value is what the next choice returns', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    el.querySelector<MinnowCommandPaletteItem>('#open')!.value = 'file.open';
    await sendKeys({ press: 'Enter' });
    await settle(el);
    await expect(el.returnValue).to.equal('file.open');
    await expect(log.at(-1)).to.equal('select:file.open:open:invoker:false');
  });

  it('a group: a new label renames it; disabling and re-enabling it changes its items', async () => {
    const { el } = await openFromInvoker();
    const group = el.querySelector('minnow-command-palette-group')!;
    const open = el.querySelector('#open')!;
    group.label = 'Documents';
    await group.updateComplete;
    await expect(internalsOf(group).ariaLabel).to.equal('Documents');
    group.disabled = true;
    // The palette hears of it through its MutationObserver, after the group reflects.
    await settle(el);
    await expect(activeId(el)).to.equal('theme');
    await expect(internalsOf(open).ariaDisabled).to.equal('true');
    group.disabled = false;
    await settle(el);
    await expect(internalsOf(open).ariaDisabled ?? null).to.equal(null);
    await sendKeys({ press: 'ArrowDown' });
    await expect(activeId(el)).to.equal('open');
  });

  it('items added while open are matched and can become active; a removed item leaves the list', async () => {
    const { el } = await openFromInvoker();
    const added = document.createElement('minnow-command-palette-item');
    added.id = 'print';
    added.textContent = 'Print';
    el.prepend(added);
    await settle(el);
    await expect(activeId(el)).to.equal('open');
    await sendKeys({ type: 'pri' });
    await expect(activeId(el)).to.equal('print');
    await expect(internalsOf(added).ariaSelected).to.equal('true');
    added.remove();
    await settle(el);
    await expect(`${activeId(el)}|${shownIds(el)}`).to.equal('none|');
    await expect(part(el, 'empty').hidden).to.equal(false);
  });
});

describe('minnow-command-palette methods (Stage 7)', () => {
  /** Every event the palette could fire, by name. */
  function recordAll(el: MinnowCommandPalette): string[] {
    const log: string[] = [];
    for (const name of [
      'minnow-before-open',
      'minnow-open',
      'minnow-before-close',
      'minnow-close',
      'minnow-select',
      'minnow-search',
    ]) {
      el.addEventListener(name, () => log.push(name));
    }
    return log;
  }

  it('show(), hide(), and toggle(force) change open with no events, and return focus on hide', async () => {
    const { el } = await openFromInvoker();
    const log = recordAll(el);
    el.hide();
    await settle(el);
    await expect(`${el.open}:${focused()}`).to.equal('false:invoker');
    el.toggle();
    await settle(el);
    await expect(`${el.open}:${focused()}`).to.equal('true:input');
    el.toggle(true);
    await settle(el);
    await expect(el.open).to.equal(true);
    el.toggle(false);
    await settle(el);
    el.toggle(false);
    await settle(el);
    await expect(el.open).to.equal(false);
    el.show();
    await settle(el);
    el.open = false;
    await settle(el);
    await expect(el.open).to.equal(false);
    await expect(log.join()).to.equal('');
  });

  it('requestClose(value) closes as a user action; canceled, it stays open', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    el.addEventListener('minnow-before-close', (e) => e.preventDefault(), { once: true });
    el.requestClose('later');
    await settle(el);
    await expect(el.open).to.equal(true);
    el.requestClose('done');
    await settle(el);
    await expect(log.join()).to.equal('before-close:later,before-close:done,close:done:invoker');
    await expect(el.returnValue).to.equal('done');
  });

  it('focus() focuses the field while open, and does nothing while closed', async () => {
    const { el, input } = await openFromInvoker();
    // The page behind the modal is inert, so take focus off the field by blurring it.
    input.blur();
    await expect(focused()).to.not.equal('input');
    el.focus();
    await expect(focused()).to.equal('input');
    el.hide();
    await settle(el);
    el.focus();
    await expect(focused()).to.equal('invoker');
  });
});

describe('minnow-command-palette events (Stage 7)', () => {
  /** Bubbles, composed, and cancelable flags of the events a palette fires. */
  function recordShapes(el: MinnowCommandPalette, wrapper: Element): string[] {
    const log: string[] = [];
    for (const name of ['minnow-before-close', 'minnow-close', 'minnow-select', 'minnow-search']) {
      // On the wrapper, so each event is seen only if it bubbles out of the palette.
      wrapper.addEventListener(name, (e) => {
        const flags = `${e.bubbles ? 'b' : '-'}${e.composed ? 'c' : '-'}${e.cancelable ? 'x' : '-'}`;
        log.push(`${name}:${flags}:${e instanceof CustomEvent}`);
      });
    }
    void el;
    return log;
  }

  it('minnow-search and minnow-select bubble, are composed, and are not cancelable', async () => {
    const { el, wrapper } = await openFromInvoker();
    const log = recordShapes(el, wrapper);
    let detail: { item: Element; value: string } | undefined;
    el.addEventListener('minnow-select', (e) => {
      detail = (e as unknown as CustomEvent<{ item: Element; value: string }>).detail;
    });
    await sendKeys({ type: 'c' });
    await sendKeys({ press: 'Enter' });
    await settle(el);
    await expect(log.join()).to.equal(
      [
        'minnow-search:bc-:true',
        'minnow-before-close:bcx:true',
        'minnow-close:bc-:true',
        'minnow-select:bc-:true',
      ].join(),
    );
    await expect(detail!.item === el.querySelector('#close')).to.equal(true);
    await expect(detail!.value).to.equal('Close window');
  });

  it("the field's native input passes through, composed, once per key, and is not re-emitted", async () => {
    const { el, wrapper } = await openFromInvoker();
    const targets: string[] = [];
    wrapper.addEventListener('input', (e) => {
      targets.push(`${(e.target as Element).localName}:${e.composed}:${e instanceof InputEvent}`);
    });
    await sendKeys({ type: 'cl' });
    await expect(targets.join()).to.equal(
      'minnow-command-palette:true:true,minnow-command-palette:true:true',
    );
    await expect(el.query).to.equal('cl');
  });

  it('nothing fires for changes made in code: query, loading, filter, items, disabled, open', async () => {
    const { el, wrapper } = await openFromInvoker();
    const log = recordShapes(el, wrapper);
    let inputs = 0;
    wrapper.addEventListener('input', () => inputs++);
    wrapper.addEventListener('change', () => inputs++);
    el.query = 'clo';
    el.loading = true;
    await el.updateComplete;
    el.loading = false;
    el.filter = () => true;
    await el.updateComplete;
    el.filter = null;
    el.querySelector<MinnowCommandPaletteItem>('#theme')!.disabled = true;
    el.querySelector('#close')!.remove();
    el.append(document.createElement('minnow-command-palette-item'));
    await el.updateComplete;
    el.hide();
    await settle(el);
    await expect(`${log.join()}|${inputs}`).to.equal('|0');
  });

  it('typing that changes nothing in the text fires no minnow-search', async () => {
    const { el } = await openFromInvoker();
    const log = recordEvents(el);
    await sendKeys({ press: 'Backspace' });
    await sendKeys({ press: 'ArrowLeft' });
    await sendKeys({ type: 'o' });
    await sendKeys({ press: 'Backspace' });
    await expect(log.join()).to.equal('search:o,search:');
  });
});

describe('minnow-command-palette slots, parts, and states (Stage 7)', () => {
  it('the empty slot replaces the noResults term; start and footer are hidden until filled', async () => {
    const { el } = await openFromInvoker();
    await expect(`${part(el, 'start').hidden}|${part(el, 'footer').hidden}`).to.equal('true|true');
    // An empty start takes no room in the field: the input starts at the field's padding.
    const field = part(el, 'field').getBoundingClientRect();
    const input = part(el, 'input').getBoundingClientRect();
    const padding = parseFloat(getComputedStyle(part(el, 'field')).paddingInlineStart);
    const border = parseFloat(getComputedStyle(part(el, 'field')).borderInlineStartWidth);
    await expect(Math.round(input.left - field.left)).to.equal(Math.round(padding + border));
    const start = document.createElement('span');
    start.slot = 'start';
    start.textContent = '⌕';
    const footer = document.createElement('p');
    footer.slot = 'footer';
    footer.textContent = 'Enter to run';
    const empty = document.createElement('p');
    empty.slot = 'empty';
    empty.textContent = 'Nothing found. Try another word.';
    el.append(start, footer, empty);
    await settle(el);
    await expect(`${part(el, 'start').hidden}|${part(el, 'footer').hidden}`).to.equal(
      'false|false',
    );
    await sendKeys({ type: 'zz' });
    await expect(collapse(flatText(part(el, 'empty')))).to.equal(
      'Nothing found. Try another word.',
    );
    start.remove();
    footer.remove();
    await settle(el);
    await expect(`${part(el, 'start').hidden}|${part(el, 'footer').hidden}`).to.equal('true|true');
  });

  it('renders every documented part on its documented element', async () => {
    const { el } = await openPalette();
    const shape = (root: ShadowRoot) =>
      [...root.querySelectorAll('[part]')].map((n) => `${n.getAttribute('part')}:${n.localName}`);
    await expect(shape(el.shadowRoot!).join()).to.equal(
      [
        'dialog:dialog',
        'base:div',
        'label:label',
        'field:div',
        'start:span',
        'input:input',
        'progress:div',
        'listbox:div',
        'empty:div',
        'footer:div',
        'status:div',
      ].join(),
    );
    const item = el.querySelector('#open')!;
    await expect(
      shape(item.shadowRoot!)
        .map((s) => s.split(':')[0])
        .join(),
    ).to.equal('base,start,label,description,end');
    const group = el.querySelector('minnow-command-palette-group')!;
    await expect(
      shape(group.shadowRoot!)
        .map((s) => s.split(':')[0])
        .join(),
    ).to.equal('base,label');
  });

  it('custom states: active, filtered, and disabled on items; filtered on groups', async () => {
    const { el } = await openFromInvoker();
    const state = (sel: string) => {
      const n = el.querySelector(sel)!;
      return ['active', 'filtered', 'disabled'].filter((s) => n.matches(`:state(${s})`)).join('+');
    };
    await expect(`${state('#open')}|${state('#save')}|${state('#theme')}`).to.equal(
      'active|disabled|',
    );
    await sendKeys({ type: 'sw' });
    await expect(
      `${state('#open')}|${state('#save')}|${state('#theme')}|${state('minnow-command-palette-group')}`,
    ).to.equal('filtered|filtered+disabled|active|filtered');
  });
});

describe('minnow-command-palette lifecycle (Stage 7)', () => {
  it('a pending status is dropped when the palette closes or is removed', async () => {
    const { el } = await openFromInvoker();
    await sendKeys({ type: 's' });
    el.hide();
    await settle(el);
    el[statusTick]();
    await el.updateComplete;
    await expect(part(el, 'status').textContent).to.equal('');
    el.show();
    await settle(el);
    await sendKeys({ type: 's' });
    el.remove();
    await new Promise((r) => setTimeout(r, 1100));
    await expect(part(el, 'status').textContent).to.equal('');
  });

  it('removed while open, then put back: it opens afresh and items still work', async () => {
    const { el, wrapper } = await openFromInvoker();
    el.remove();
    wrapper.append(el);
    await el.updateComplete;
    el.show();
    await settle(el);
    await expect(focused()).to.equal('input');
    await sendKeys({ type: 'sw' });
    await expect(activeId(el)).to.equal('theme');
    await expect(internalsOf(el.querySelector('#theme')!).ariaSelected).to.equal('true');
  });
});

describe('minnow-command-palette axe (Stage 7)', () => {
  it('passes after typing, with a disabled group, start and footer content, and a custom empty state', async function () {
    this.timeout(8000);
    const { wrapper, el } = await openFromInvoker();
    el.insertAdjacentHTML(
      'beforeend',
      `<span slot="start" aria-hidden="true">⌕</span>
       <p slot="footer">Enter to run, Escape to close</p>
       <p slot="empty">Nothing found</p>`,
    );
    await settle(el);
    await sendKeys({ type: 'clo' });
    await expect(wrapper).to.be.accessible();
    el.querySelector('minnow-command-palette-group')!.disabled = true;
    await settle(el);
    await expect(wrapper).to.be.accessible();
    await sendKeys({ type: 'zz' });
    await expect(wrapper).to.be.accessible();
  });

  it('passes reopened with keep-query, and with an item active far down a scrolled list', async function () {
    this.timeout(8000);
    const many = Array.from(
      { length: 30 },
      (_, i) =>
        `<minnow-command-palette-item id="c${i}">Command ${i}</minnow-command-palette-item>`,
    ).join('');
    const { wrapper, el } = await openFromInvoker('label="Commands" keep-query', many);
    await sendKeys({ press: 'ArrowUp' });
    await expect(activeId(el)).to.equal('c29');
    await expect(wrapper).to.be.accessible();
    el.hide();
    await settle(el);
    el.show();
    await settle(el);
    await expect(activeId(el)).to.equal('c29');
    await expect(wrapper).to.be.accessible();
  });
});
