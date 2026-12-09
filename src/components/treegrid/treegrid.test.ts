import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import { MinnowTreegrid, MinnowTreegridCell, MinnowTreegridRow } from './treegrid.js';
import type { MinnowTreegridActivateEventDetail } from './treegrid.js';
import '../button/button.js';
import '../switch/switch.js';

/** Renders markup in a wrapper and returns its first treegrid, rendered with its rows and cells. */
async function treegrid(markup: string): Promise<MinnowTreegrid> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-treegrid')!;
  await el.updateComplete;
  for (const row of el.querySelectorAll('minnow-treegrid-row')) await row.updateComplete;
  for (const cell of el.querySelectorAll('minnow-treegrid-cell')) await cell.updateComplete;
  return el;
}

const INBOX = `<minnow-treegrid label="Inbox">
  <minnow-treegrid-row id="head" header>
    <minnow-treegrid-cell>Subject</minnow-treegrid-cell>
    <minnow-treegrid-cell>From</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row id="thread" open>
    <minnow-treegrid-cell id="subject" row-header>Treegrids are awesome</minnow-treegrid-cell>
    <minnow-treegrid-cell><a href="mailto:ana@example.com">Ana</a></minnow-treegrid-cell>
    <minnow-treegrid-row id="reply">
      <minnow-treegrid-cell row-header>Re: Treegrids are awesome</minnow-treegrid-cell>
      <minnow-treegrid-cell>Ben</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row id="older" branch>
    <minnow-treegrid-cell row-header>Older thread</minnow-treegrid-cell>
    <minnow-treegrid-cell>Cy</minnow-treegrid-cell>
  </minnow-treegrid-row>
</minnow-treegrid>`;

// Sizes come from tokens: load them for the whole file (CLAUDE.md section 5, testing row).
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
});

describe('minnow-treegrid', () => {
  it('registers its elements, finds rows in tree order, assigns cells and child rows, and has the approved defaults', async () => {
    const el = await treegrid(INBOX);
    await expect(customElements.get('minnow-treegrid') === MinnowTreegrid).to.equal(true);
    await expect(customElements.get('minnow-treegrid-row') === MinnowTreegridRow).to.equal(true);
    await expect(customElements.get('minnow-treegrid-cell') === MinnowTreegridCell).to.equal(true);

    // Body rows in tree order; the header row is left out (decision J).
    await expect(el.rows.map((r) => r.id).join()).to.equal('thread,reply,older');
    await expect(el.visibleRows.map((r) => r.id).join()).to.equal('thread,reply,older');

    // Cells go to the shadow row, child rows to the group (decision B).
    const thread = el.querySelector<MinnowTreegridRow>('#thread')!;
    const root = thread.shadowRoot!;
    const cellSlot = root.querySelector<HTMLSlotElement>('[part="row"] slot')!;
    const rowSlot = root.querySelector<HTMLSlotElement>('[part="group"] slot')!;
    await expect(cellSlot.assignedElements().length).to.equal(2);
    await expect(
      rowSlot
        .assignedElements()
        .map((r) => r.id)
        .join(),
    ).to.equal('reply');
    await expect(root.querySelector('[part="row"]')!.getAttribute('role')).to.equal('row');

    // Levels, parents, and cells.
    await expect(thread.level).to.equal(1);
    await expect(el.querySelector<MinnowTreegridRow>('#reply')!.level).to.equal(2);
    await expect(thread.isParent).to.equal(true);
    await expect(el.querySelector<MinnowTreegridRow>('#older')!.isParent).to.equal(true);
    await expect(el.querySelector<MinnowTreegridRow>('#reply')!.isParent).to.equal(false);
    await expect(el.querySelector<MinnowTreegridRow>('#head')!.isParent).to.equal(false);
    await expect(thread.cells.length).to.equal(2);
    await expect(thread.rows.length).to.equal(1);
    await expect(el.querySelector<MinnowTreegridCell>('#subject')!.rowHeader).to.equal(true);

    // Defaults; `selection` falls back to none.
    await expect(el.selection).to.equal('none');
    await expect(el.selectedRows.length).to.equal(0);
    el.setAttribute('selection', 'many');
    await expect(el.selection).to.equal('none');
    el.selection = 'multiple';
    await el.updateComplete;
    await expect(el.getAttribute('selection')).to.equal('multiple');
    const reply = el.querySelector<MinnowTreegridRow>('#reply')!;
    for (const key of ['open', 'selected', 'disabled', 'branch', 'busy', 'header'] as const) {
      await expect(reply[key]).to.equal(false);
    }

    // Closing hides the child rows; expandAll opens every parent, branch rows included.
    el.collapseAll();
    await thread.updateComplete;
    await expect(el.visibleRows.map((r) => r.id).join()).to.equal('thread,older');
    await expect(root.querySelector('[part="group"]')!.hasAttribute('hidden')).to.equal(true);
    el.expandAll();
    await thread.updateComplete;
    await expect(thread.open && el.querySelector<MinnowTreegridRow>('#older')!.open).to.equal(true);
    await expect(root.querySelector('[part="group"]')!.hasAttribute('hidden')).to.equal(false);

    // Columns line up across levels (decision K, subgrid).
    const left = (sel: string) => Math.round(el.querySelector(sel)!.getBoundingClientRect().left);
    await expect(left('#reply > minnow-treegrid-cell:nth-of-type(2)')).to.equal(
      left('#thread > minnow-treegrid-cell:nth-of-type(2)'),
    );
  });
});

const internalsOf = (el: Element) => (el as unknown as { internals: ElementInternals }).internals;
const rowOf = (el: MinnowTreegrid, id: string) => el.querySelector<MinnowTreegridRow>(`#${id}`)!;
/** The shadow element carrying a row's `row` role and states (decision B). */
const shadowRow = (row: MinnowTreegridRow) => row.shadowRoot!.querySelector('[part="row"]')!;
/** Settles a treegrid after a change: its update, then every row's and cell's. */
async function settle(el: MinnowTreegrid) {
  await new Promise((r) => setTimeout(r));
  await el.updateComplete;
  for (const row of el.querySelectorAll('minnow-treegrid-row')) await row.updateComplete;
  for (const cell of el.querySelectorAll('minnow-treegrid-cell')) await cell.updateComplete;
}
/** "id:level/pos/size:expanded:selected" for each body row, from its shadow row. */
const states = (el: MinnowTreegrid) =>
  el.rows
    .map((r) => {
      const s = shadowRow(r);
      const a = (n: string) => s.getAttribute(`aria-${n}`) ?? '-';
      return `${r.id}:${a('level')}/${a('posinset')}/${a('setsize')}:${a('expanded')}:${a('selected')}`;
    })
    .join(' ');

describe('minnow-treegrid axe', () => {
  it('passes axe: none, single with a selection, multiple, a closed branch, disabled and busy rows, labelledby', async () => {
    const cases: [string, string][] = [
      ['no selection', INBOX],
      [
        'single, selected',
        INBOX.replace('label="Inbox"', 'label="Inbox" selection="single"').replace(
          'id="reply"',
          'id="reply" selected',
        ),
      ],
      ['multiple', INBOX.replace('label="Inbox"', 'label="Inbox" selection="multiple"')],
      ['closed branch', INBOX.replace('id="thread" open', 'id="thread"')],
      [
        'disabled and busy',
        INBOX.replace('id="reply"', 'id="reply" disabled').replace('branch>', 'branch busy open>'),
      ],
      [
        'labelledby',
        `<h3 id="grid-heading">Inbox</h3>${INBOX.replace('label="Inbox"', 'labelledby="grid-heading"')}`,
      ],
    ];
    for (const [name, markup] of cases) {
      const el = await treegrid(markup);
      await settle(el);
      await expect(el.parentElement, name).to.be.accessible();
    }
  });
});

// One test per row of the spec's "Roles, states, and properties" table.
describe('minnow-treegrid roles, states, and properties table', () => {
  it('Treegrid: role treegrid through internals; never role or aria-* attributes on any host', async () => {
    const el = await treegrid(INBOX.replace('label="Inbox"', 'label="Inbox" selection="multiple"'));
    await settle(el);
    await expect(internalsOf(el).role).to.equal('treegrid');
    const hosts = [el, ...el.querySelectorAll('minnow-treegrid-row, minnow-treegrid-cell')];
    const sprouted = hosts.flatMap((h) =>
      h.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-')),
    );
    await expect(sprouted.join()).to.equal('');
  });

  it('Name: label as aria-label; labelledby as the heading element, which wins', async () => {
    const el = await treegrid(INBOX);
    await settle(el);
    await expect(internalsOf(el).ariaLabel).to.equal('Inbox');
    const heading = document.createElement('h3');
    heading.id = 'name-heading';
    heading.textContent = 'Messages';
    el.before(heading);
    el.labelledby = 'name-heading';
    await settle(el);
    await expect(internalsOf(el).ariaLabel).to.equal(null);
    await expect(internalsOf(el).ariaLabelledByElements?.[0]?.id).to.equal('name-heading');
  });

  it('Row: role row on the shadow row; the row host has no role (decision B)', async () => {
    const el = await treegrid(INBOX);
    await settle(el);
    for (const row of el.querySelectorAll('minnow-treegrid-row')) {
      await expect(shadowRow(row).getAttribute('role'), row.id).to.equal('row');
      await expect(internalsOf(row).role ?? null, row.id).to.equal(null);
    }
  });

  it('Cells: gridcell, rowheader with row-header, columnheader in the header row; header only on the first row', async () => {
    const el = await treegrid(INBOX);
    await settle(el);
    const roles = (id: string) =>
      rowOf(el, id)
        .cells.map((c) => internalsOf(c).role)
        .join();
    await expect(roles('head')).to.equal('columnheader,columnheader');
    await expect(roles('thread')).to.equal('rowheader,gridcell');
    // A header attribute on any other row is ignored.
    const older = rowOf(el, 'older');
    older.header = true;
    await settle(el);
    await expect(roles('older')).to.equal('rowheader,gridcell');
    await expect(el.rows.includes(older)).to.equal(true);
    await expect(shadowRow(older).getAttribute('aria-level')).to.equal('1');
    // The header row has no level, position, or set size, and is never a parent.
    const head = shadowRow(rowOf(el, 'head'));
    await expect(
      ['level', 'posinset', 'setsize', 'expanded', 'selected']
        .map((n) => head.getAttribute(`aria-${n}`))
        .join(),
    ).to.equal(',,,,');
  });

  it('Expanded: true / false on parents and branch rows only; never on leaves', async () => {
    const el = await treegrid(INBOX);
    await settle(el);
    await expect(states(el)).to.equal('thread:1/1/2:true:- reply:2/1/1:-:- older:1/2/2:false:-');
    rowOf(el, 'thread').hide();
    await settle(el);
    await expect(shadowRow(rowOf(el, 'thread')).getAttribute('aria-expanded')).to.equal('false');
  });

  it('Level, position, set size: declared from the nesting, and updated when rows move', async () => {
    const el = await treegrid(INBOX);
    await settle(el);
    rowOf(el, 'thread').append(rowOf(el, 'older'));
    await settle(el);
    await expect(states(el)).to.equal('thread:1/1/1:true:- reply:2/1/2:-:- older:2/2/2:false:-');
  });

  it('Selection: none, absent; single, one true; multiple, true / false and multiselectable', async () => {
    const el = await treegrid(INBOX);
    await settle(el);
    await expect(states(el)).to.equal('thread:1/1/2:true:- reply:2/1/1:-:- older:1/2/2:false:-');
    await expect(internalsOf(el).ariaMultiSelectable ?? null).to.equal(null);

    el.selection = 'single';
    rowOf(el, 'reply').selected = true;
    await settle(el);
    rowOf(el, 'older').selected = true;
    await settle(el);
    await expect(el.selectedRows.map((r) => r.id).join()).to.equal('older');
    await expect(states(el)).to.equal(
      'thread:1/1/2:true:false reply:2/1/1:-:false older:1/2/2:false:true',
    );

    el.selection = 'multiple';
    rowOf(el, 'reply').selected = true;
    await settle(el);
    await expect(el.selectedRows.map((r) => r.id).join()).to.equal('reply,older');
    await expect(internalsOf(el).ariaMultiSelectable).to.equal('true');
    await expect(rowOf(el, 'reply').matches(':state(selectable)')).to.equal(true);
  });

  it('Single selection in markup: the last selected row wins', async () => {
    const el = await treegrid(
      INBOX.replace('label="Inbox"', 'label="Inbox" selection="single"')
        .replace('id="thread" open', 'id="thread" open selected')
        .replace('id="older"', 'id="older" selected'),
    );
    await settle(el);
    await expect(el.selectedRows.map((r) => r.id).join()).to.equal('older');
  });

  it('Disabled and busy: aria-disabled and aria-busy on the shadow row; the busy indicator is hidden', async () => {
    const el = await treegrid(INBOX);
    const older = rowOf(el, 'older');
    older.disabled = true;
    older.busy = true;
    await settle(el);
    await expect(shadowRow(older).getAttribute('aria-disabled')).to.equal('true');
    await expect(shadowRow(older).getAttribute('aria-busy')).to.equal('true');
    const busy = older.cells[0].shadowRoot!.querySelector('[part="busy"]')!;
    await expect(busy.getAttribute('aria-hidden')).to.equal('true');
    older.busy = false;
    await settle(el);
    await expect(shadowRow(older).hasAttribute('aria-busy')).to.equal(false);
    await expect(older.cells[0].shadowRoot!.querySelector('[part="busy"]')).to.equal(null);
  });

  it('First cell: indent by depth, a chevron on parents and a spacer on leaves, aria-hidden; none in other cells or the header', async () => {
    const el = await treegrid(INBOX);
    await settle(el);
    const parts = (id: string) =>
      rowOf(el, id)
        .cells.map((c) =>
          [...c.shadowRoot!.querySelectorAll('[part="toggle"], [part="spacer"]')]
            .map((p) => `${p.getAttribute('part')}${p.getAttribute('aria-hidden') ? '(h)' : ''}`)
            .join(''),
        )
        .join('|');
    await expect(parts('head')).to.equal('|');
    await expect(parts('thread')).to.equal('toggle(h)|');
    await expect(parts('reply')).to.equal('spacer(h)|');
    await expect(parts('older')).to.equal('toggle(h)|');
    const inset = (id: string) =>
      parseFloat(
        getComputedStyle(rowOf(el, id).cells[0].shadowRoot!.querySelector('[part="base"]')!)
          .paddingInlineStart,
      );
    await expect(inset('reply') > inset('thread')).to.equal(true);
  });

  it('A leaf row that gains a child row becomes a parent', async () => {
    const el = await treegrid(INBOX);
    await settle(el);
    const reply = rowOf(el, 'reply');
    const child = document.createElement('minnow-treegrid-row');
    child.innerHTML =
      '<minnow-treegrid-cell>New</minnow-treegrid-cell><minnow-treegrid-cell>Dee</minnow-treegrid-cell>';
    reply.append(child);
    await settle(el);
    await reply.updateComplete;
    await expect(shadowRow(reply).getAttribute('aria-expanded')).to.equal('false');
    await expect(reply.cells[0].shadowRoot!.querySelector('[part="toggle"]') !== null).to.equal(
      true,
    );
    await expect(shadowRow(child).getAttribute('aria-level')).to.equal('3');
  });
});

// Keyboard and focus (Stage 5): a header row, three columns, a closed branch, widgets in cells.
const MAIL = (attrs = '') => `<minnow-treegrid label="Mail" ${attrs}>
  <minnow-treegrid-row id="head" header>
    <minnow-treegrid-cell>Subject</minnow-treegrid-cell>
    <minnow-treegrid-cell>From</minnow-treegrid-cell>
    <minnow-treegrid-cell>Actions</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row id="a" open>
    <minnow-treegrid-cell>Alpha</minnow-treegrid-cell>
    <minnow-treegrid-cell><a id="a-link" href="#ana">Ana</a></minnow-treegrid-cell>
    <minnow-treegrid-cell><button id="a-reply">Reply</button> <button id="a-archive">Archive</button></minnow-treegrid-cell>
    <minnow-treegrid-row id="a1">
      <minnow-treegrid-cell>Alpha one</minnow-treegrid-cell>
      <minnow-treegrid-cell>Ben</minnow-treegrid-cell>
      <minnow-treegrid-cell><button id="a1-reply">Reply</button></minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row id="a2">
      <minnow-treegrid-cell>Alpha two</minnow-treegrid-cell>
      <minnow-treegrid-cell>Cy</minnow-treegrid-cell>
      <minnow-treegrid-cell></minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row id="b">
    <minnow-treegrid-cell>Bravo</minnow-treegrid-cell>
    <minnow-treegrid-cell>Di</minnow-treegrid-cell>
    <minnow-treegrid-cell></minnow-treegrid-cell>
    <minnow-treegrid-row id="b1">
      <minnow-treegrid-cell>Bravo one</minnow-treegrid-cell>
      <minnow-treegrid-cell>Ed</minnow-treegrid-cell>
      <minnow-treegrid-cell></minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row id="c">
    <minnow-treegrid-cell>Charlie</minnow-treegrid-cell>
    <minnow-treegrid-cell>Flo</minnow-treegrid-cell>
    <minnow-treegrid-cell></minnow-treegrid-cell>
  </minnow-treegrid-row>
</minnow-treegrid>`;

/** Where focus is: `row:<id>`, `cell:<row id>:<column>`, a widget's id, or the element's id. */
function focused(): string {
  const active = deepActiveElement();
  if (!active) return 'none';
  const root = active.getRootNode();
  if (root instanceof ShadowRoot && root.host instanceof MinnowTreegridRow) {
    return `row:${root.host.id}`;
  }
  if (active instanceof MinnowTreegridCell) {
    const row = active.parentElement as MinnowTreegridRow;
    return `cell:${row.id}:${row.cells.indexOf(active)}`;
  }
  return active.id || document.activeElement?.id || active.localName;
}
/** Presses each key and returns where focus is after each. */
async function press(el: MinnowTreegrid, keys: string[]): Promise<string> {
  const out: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await settle(el);
    out.push(focused());
  }
  return out.join(' ');
}
/** Tabs into the treegrid from an input placed before it. */
async function enter(el: MinnowTreegrid) {
  const before = document.createElement('input');
  before.setAttribute('aria-label', 'before');
  el.before(before);
  before.focus();
  await sendKeys({ press: 'Tab' });
  before.remove();
  await settle(el);
}
const openIds = (el: MinnowTreegrid) =>
  el.rows
    .filter((r) => r.open)
    .map((r) => r.id)
    .join(',') || '∅';
const selectedIds = (el: MinnowTreegrid) => el.selectedRows.map((r) => r.id).join(',') || '∅';
function log(el: MinnowTreegrid): string[] {
  const out: string[] = [];
  el.addEventListener('minnow-open', (e) => out.push(`open:${(e.target as HTMLElement).id}`));
  el.addEventListener('minnow-close', (e) => out.push(`close:${(e.target as HTMLElement).id}`));
  el.addEventListener('minnow-select', (e) =>
    out.push(`select:${(e as unknown as CustomEvent<{ row: MinnowTreegridRow }>).detail.row.id}`),
  );
  el.addEventListener('minnow-activate', (e) => {
    const { row, cell } = (e as unknown as CustomEvent<MinnowTreegridActivateEventDetail>).detail;
    out.push(`activate:${row.id}:${cell ? row.cells.indexOf(cell) : '-'}`);
  });
  return out;
}
async function clickOn(target: Element) {
  const box = target.getBoundingClientRect();
  await sendMouse({
    type: 'click',
    position: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)],
  });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}
/** Whether this engine's Tab reaches a plain link (Safari's defaults don't; CLAUDE.md 5). */
async function tabReachesLinks(): Promise<boolean> {
  const wrap = document.createElement('div');
  wrap.innerHTML = '<input aria-label="from"><a href="#x" id="probe-link">x</a>';
  document.body.append(wrap);
  wrap.querySelector('input')!.focus();
  await sendKeys({ press: 'Tab' });
  const reached = document.activeElement?.id === 'probe-link';
  wrap.remove();
  return reached;
}

describe('minnow-treegrid keyboard', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('Tab: one stop, on the first row; with selection, on the first selected row; header never a stop', async () => {
    let el = await treegrid(MAIL());
    await settle(el);
    await enter(el);
    await expect(focused()).to.equal('row:a');
    const stops = [...el.querySelectorAll('minnow-treegrid-row')].map(
      (r) => `${r.id}=${r.rowElement?.getAttribute('tabindex') ?? '-'}`,
    );
    await expect(stops.join(' ')).to.equal('head=- a=0 a1=-1 a2=-1 b=-1 b1=-1 c=-1');
    el = await treegrid(MAIL('selection="single"').replace('id="c"', 'id="c" selected'));
    await settle(el);
    await enter(el);
    await expect(focused()).to.equal('row:c');
  });

  it("Tab / Shift + Tab: through the focused row's widgets, then out; other rows' widgets are out of the Tab order and get their own tabindex back", async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    const after = document.createElement('input');
    after.id = 'after';
    after.setAttribute('aria-label', 'after');
    el.after(after);
    const tabindex = (id: string) => el.querySelector(`#${id}`)!.getAttribute('tabindex') ?? '-';
    // Row a is the stop: its widgets keep their own (no) tabindex; a1's button is out.
    await expect(['a-link', 'a-reply', 'a-archive', 'a1-reply'].map(tabindex).join()).to.equal(
      '-,-,-,-1',
    );
    await enter(el);
    if (await tabReachesLinks()) {
      el.querySelector<MinnowTreegridRow>('#a')!.focus();
      await expect(await press(el, ['Tab', 'Tab', 'Tab', 'Tab'])).to.equal(
        'a-link a-reply a-archive after',
      );
      await expect(await press(el, ['Shift+Tab', 'Shift+Tab'])).to.equal('a-archive a-reply');
    }
    // Moving to row a1 swaps which widgets are in the Tab order.
    el.querySelector<MinnowTreegridRow>('#a')!.focus();
    await press(el, ['ArrowDown']);
    await expect(['a-link', 'a-reply', 'a-archive', 'a1-reply'].map(tabindex).join()).to.equal(
      '-1,-1,-1,-',
    );
    // A widget that leaves the treegrid gets its own tabindex back.
    const link = el.querySelector('#a-link')!;
    after.after(link);
    await settle(el);
    await expect(link.getAttribute('tabindex')).to.equal(null);
    after.remove();
    link.remove();
  });

  it('Right Arrow: opens a closed row (events), then into its first cell; along the cells; nothing at the last', async () => {
    const el = await treegrid(MAIL());
    const events = log(el);
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#b')!.focus();
    await settle(el);
    await expect(await press(el, ['ArrowRight'])).to.equal('row:b');
    await expect(`${openIds(el)} ${events.join(' ')}`).to.equal('a,b open:b');
    await expect(
      await press(el, ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight']),
    ).to.equal('cell:b:0 cell:b:1 cell:b:2 cell:b:2');
    // A leaf row goes straight into its first cell.
    el.querySelector<MinnowTreegridRow>('#c')!.focus();
    await expect(await press(el, ['ArrowRight'])).to.equal('cell:c:0');
  });

  it('Left Arrow: closes an open row (events); a closed or leaf row moves to its parent; a root does nothing; cells move back, then to the row', async () => {
    const el = await treegrid(MAIL());
    const events = log(el);
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#a2')!.focus();
    await settle(el);
    await expect(await press(el, ['ArrowLeft', 'ArrowLeft', 'ArrowLeft'])).to.equal(
      'row:a row:a row:a',
    );
    await expect(`${openIds(el)} ${events.join(' ')}`).to.equal('∅ close:a');
    el.querySelector<MinnowTreegridRow>('#c')!.focus();
    await expect(
      await press(el, ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft']),
    ).to.equal('cell:c:0 cell:c:1 cell:c:0 row:c row:c');
  });

  it('Right and Left follow the direction: swapped in right-to-left', async () => {
    const el = await treegrid(MAIL());
    el.dir = 'rtl';
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#b')!.focus();
    await expect(
      await press(el, ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight']),
    ).to.equal('row:b cell:b:0 cell:b:1 cell:b:0 row:b');
    await expect(openIds(el)).to.equal('a,b');
  });

  it("Down / Up Arrow: rows skip closed branches; cells keep the column; a single widget takes the cell's focus; nothing at the edges", async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    await enter(el);
    await expect(
      await press(el, ['ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']),
    ).to.equal('row:a row:a1 row:a2 row:b row:c row:c');
    await expect(
      await press(el, [
        'ArrowRight',
        'ArrowRight',
        'ArrowRight',
        'ArrowUp',
        'ArrowUp',
        'ArrowUp',
        'ArrowUp',
        'ArrowUp',
      ]),
    ).to.equal('cell:c:0 cell:c:1 cell:c:2 cell:b:2 cell:a2:2 a1-reply cell:a:2 cell:a:2');
    // From a widget, the arrows still move between cells.
    await expect(await press(el, ['ArrowDown', 'ArrowLeft'])).to.equal('a1-reply cell:a1:1');
    // A cell with one widget isn't focusable itself; one with none or several is.
    const cells = el.querySelector<MinnowTreegridRow>('#a')!.cells;
    await expect(cells.map((c) => c.getAttribute('tabindex') ?? '-').join()).to.equal('-1,-,-1');
  });

  it('Page Down / Page Up: a page of visible rows, keeping the column; nothing at the edges', async () => {
    const rows = Array.from(
      { length: 30 },
      (_, i) =>
        `<minnow-treegrid-row id="r${i}"><minnow-treegrid-cell>Row ${i}</minnow-treegrid-cell><minnow-treegrid-cell>${i}</minnow-treegrid-cell></minnow-treegrid-row>`,
    ).join('');
    const el = await treegrid(`<minnow-treegrid label="Many">${rows}</minnow-treegrid>`);
    await settle(el);
    const base = el.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;
    base.style.maxBlockSize = '10rem';
    base.style.overflow = 'auto';
    const rowHeight = el.rows[0].rowElement!.getBoundingClientRect().height;
    const page = Math.max(1, Math.floor(base.clientHeight / rowHeight) - 1);
    el.rows[0].focus();
    await expect(await press(el, ['PageDown'])).to.equal(`row:r${page}`);
    await expect(await press(el, ['ArrowRight', 'ArrowRight', 'PageDown'])).to.equal(
      `cell:r${page}:0 cell:r${page}:1 cell:r${2 * page}:1`,
    );
    await expect(await press(el, ['PageUp', 'PageUp', 'PageUp'])).to.equal(
      `cell:r${page}:1 cell:r0:1 cell:r0:1`,
    );
    el.rows[29].focus();
    await expect(await press(el, ['PageDown'])).to.equal('row:r29');
  });

  it('Home / End: rows to the first / last visible row; cells to the first / last cell in the row', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#a2')!.focus();
    await expect(await press(el, ['End', 'Home'])).to.equal('row:c row:a');
    el.querySelector<MinnowTreegridRow>('#c')!.focus();
    await expect(await press(el, ['ArrowRight', 'End', 'Home'])).to.equal(
      'cell:c:0 cell:c:2 cell:c:0',
    );
  });

  it('Control + Home / End: rows to the first / last row; cells to the same column in the first / last row', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#b')!.focus();
    await expect(await press(el, ['Control+End', 'Control+Home'])).to.equal('row:c row:a');
    el.querySelector<MinnowTreegridRow>('#c')!.focus();
    await expect(
      await press(el, ['ArrowRight', 'ArrowRight', 'Control+Home', 'Control+End']),
    ).to.equal('cell:c:0 cell:c:1 a-link cell:c:1');
  });

  it('Enter: a parent opens and closes; a leaf fires minnow-activate (with the cell on a cell); a widget keeps its own Enter; a disabled leaf does nothing', async () => {
    const el = await treegrid(MAIL().replace('id="c"', 'id="c" disabled'));
    const events = log(el);
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#a')!.focus();
    await press(el, ['Enter', 'Enter']);
    await expect(events.join(' ')).to.equal('close:a open:a');
    events.length = 0;
    await press(el, ['ArrowDown', 'Enter', 'ArrowRight', 'Enter']);
    await expect(events.join(' ')).to.equal('activate:a1:- activate:a1:0');
    events.length = 0;
    let clicked = 0;
    el.querySelector('#a1-reply')!.addEventListener('click', () => clicked++);
    await press(el, ['End', 'Enter']);
    await expect(`${focused()} ${clicked} ${events.join(' ')}`).to.equal('a1-reply 1 ');
    el.querySelector<MinnowTreegridRow>('#c')!.focus();
    await press(el, ['Enter']);
    await expect(events.length).to.equal(0);
  });

  it('Enter with single selection selects the leaf before activating', async () => {
    const el = await treegrid(MAIL('selection="single"'));
    const events = log(el);
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#c')!.focus();
    await press(el, ['Enter']);
    await expect(`${selectedIds(el)} ${events.join(' ')}`).to.equal('c select:c activate:c:-');
  });

  it('Space: single selects; multiple toggles; on a cell it acts on the row; Shift + Space on a cell selects the row; a widget keeps its own Space', async () => {
    let el = await treegrid(MAIL('selection="single"'));
    let events = log(el);
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#b')!.focus();
    await press(el, ['Space', 'ArrowDown', 'ArrowRight', 'Space']);
    await expect(`${selectedIds(el)} ${events.join(' ')}`).to.equal('c select:b select:c');

    el = await treegrid(MAIL('selection="multiple"'));
    events = log(el);
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#a1')!.focus();
    await press(el, ['Space', 'ArrowRight', 'Space', 'ArrowDown', 'Shift+Space', 'Shift+Space']);
    await expect(`${selectedIds(el)} ${events.join(' ')}`).to.equal(
      'a2 select:a1 select:a1 select:a2',
    );
    let clicked = 0;
    el.querySelector('#a1-reply')!.addEventListener('click', () => clicked++);
    el.querySelector<HTMLElement>('#a1-reply')!.focus();
    await press(el, ['Space']);
    await expect(`${clicked} ${selectedIds(el)}`).to.equal('1 a2');
  });

  it('multiple selection keys on rows: Shift + Down / Up, Shift + Space (range), Control + A, Control + Shift + End', async () => {
    const el = await treegrid(MAIL('selection="multiple"'));
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#a')!.focus();
    await press(el, ['Space', 'Shift+ArrowDown']);
    await expect(selectedIds(el)).to.equal('a,a1');
    await press(el, ['ArrowDown', 'ArrowDown', 'Shift+Space']);
    await expect(selectedIds(el)).to.equal('a,a1,a2,b');
    await press(el, ['Control+a']);
    await expect(selectedIds(el)).to.equal('a,a1,a2,b,b1,c');
    await press(el, ['Control+a']);
    await expect(selectedIds(el)).to.equal('∅');
    el.querySelector<MinnowTreegridRow>('#a2')!.focus();
    await press(el, ['Control+Shift+End']);
    await expect(`${focused()} ${selectedIds(el)}`).to.equal('row:c a2,b,c');
  });
});

describe('minnow-treegrid focus rules and pointer', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('closing a branch with focus inside it moves focus to its row (code and keys)', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#a2')!.focus();
    await press(el, ['ArrowRight']);
    el.querySelector<MinnowTreegridRow>('#a')!.hide();
    await settle(el);
    await expect(focused()).to.equal('row:a');
    await expect(
      el.querySelector<MinnowTreegridRow>('#a')!.rowElement!.getAttribute('tabindex'),
    ).to.equal('0');
  });

  it('a removed focused row gives focus to the row now in its place', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    el.querySelector<MinnowTreegridRow>('#b')!.focus();
    await settle(el);
    el.querySelector('#b')!.remove();
    await settle(el);
    await new Promise((r) => setTimeout(r));
    await expect(focused()).to.equal('row:c');
  });

  it("a click focuses the cell and selects the row; the chevron toggles only; a click on a widget is the widget's", async () => {
    const el = await treegrid(MAIL('selection="multiple"'));
    const events = log(el);
    await settle(el);
    const b = el.querySelector<MinnowTreegridRow>('#b')!;
    await clickOn(b.cells[1]);
    await settle(el);
    await expect(`${focused()} ${selectedIds(el)}`).to.equal('cell:b:1 b');
    await clickOn(b.cells[0].shadowRoot!.querySelector('[part="toggle"]')!);
    await settle(el);
    await expect(`${openIds(el)} ${selectedIds(el)}`).to.equal('a,b b');
    await sendKeys({ down: 'Shift' });
    await clickOn(el.querySelector<MinnowTreegridRow>('#c')!.cells[0]);
    await sendKeys({ up: 'Shift' });
    await settle(el);
    await expect(selectedIds(el)).to.equal('b,b1,c');
    events.length = 0;
    await clickOn(el.querySelector('#a-reply')!);
    await settle(el);
    await expect(`${selectedIds(el)} ${events.join(' ')}`).to.equal('b,b1,c ');
  });

  it('a click on a cell holding one widget focuses the widget', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    const cell = el.querySelector<MinnowTreegridRow>('#a')!.cells[1];
    const link = cell.querySelector('a')!;
    const box = cell.getBoundingClientRect();
    const linkBox = link.getBoundingClientRect();
    // Click inside the cell, past the end of the link's text.
    await sendMouse({
      type: 'click',
      position: [
        Math.round(Math.min(box.right - 2, linkBox.right + 8)),
        Math.round(box.top + box.height / 2),
      ],
    });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await expect(focused()).to.equal('a-link');
  });
});

describe('minnow-treegrid styling', () => {
  afterEach(async () => {
    await emulateMedia({
      forcedColors: 'none',
      colorScheme: 'light',
      reducedMotion: 'no-preference',
    }).catch(() => undefined);
    await resetMouse();
  });

  function resolveColor(value: string): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  function contrast(a: string, b: string): number {
    const lum = (c: string) => {
      const [r, g, bl] = c
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number);
      const lin = (v: number) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  const contentLeft = (row: MinnowTreegridRow) =>
    row.cells[0].shadowRoot!.querySelector('[part="content"]')!.getBoundingClientRect().left;
  const toggleSvg = (row: MinnowTreegridRow) =>
    row.cells[0].shadowRoot!.querySelector<SVGElement>('[part="toggle"] svg')!;

  it('rows are at least 24px tall; first cells indent by level, leaves line up through the spacer; the indent token applies', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    const [a, a1, a2, , , c] = el.rows;
    await expect(
      `${contentLeft(a1) - contentLeft(a)} ${contentLeft(a2) - contentLeft(a1)} ${contentLeft(c) - contentLeft(a)}`,
    ).to.equal('24 0 0');
    for (const row of el.visibleRows) {
      await expect(row.rowElement!.getBoundingClientRect().height >= 24, row.id).to.equal(true);
    }
    el.style.setProperty('--minnow-treegrid-indent', '10px');
    await expect(contentLeft(a1) - contentLeft(a)).to.equal(10);
  });

  it("the chevron's click target is at least 24px square; it points to the inline end when closed, down when open, mirrored in right-to-left, with no motion under reduced motion", async () => {
    await emulateMedia({ reducedMotion: 'reduce' });
    const el = await treegrid(MAIL());
    await settle(el);
    const b = el.querySelector<MinnowTreegridRow>('#b')!;
    const box = b.cells[0].shadowRoot!.querySelector('[part="toggle"]')!.getBoundingClientRect();
    await expect(box.width >= 24 && box.height >= 24).to.equal(true);
    await expect(getComputedStyle(toggleSvg(b)).transform).to.equal('none');
    b.show();
    await settle(el);
    await expect(
      getComputedStyle(toggleSvg(b)).transform.startsWith('matrix(0, 1, -1, 0'),
    ).to.equal(true);
    b.hide();
    el.dir = 'rtl';
    await settle(el);
    await expect(getComputedStyle(toggleSvg(b)).transform).to.equal('matrix(-1, 0, 0, 1, 0, 0)');
    await expect(getComputedStyle(toggleSvg(b)).transitionDuration).to.equal('0s');
  });

  it('the header row: the header background and strong text; body rows have a border', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    const head = getComputedStyle(el.querySelector<MinnowTreegridRow>('#head')!.rowElement!);
    await expect(head.backgroundColor).to.equal(resolveColor('var(--minnow-color-surface-raised)'));
    await expect(Number(head.fontWeight) >= 600).to.equal(true);
    const body = getComputedStyle(el.rows[0].rowElement!);
    await expect(
      `${body.borderBlockEndStyle} ${parseFloat(body.borderBlockEndWidth) > 0}`,
    ).to.equal('solid true');
  });

  it('selected rows: a solid highlight (3:1 against the surface, 4.5:1 text), no bar, only while the treegrid has selection, in light and dark', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      await emulateMedia({ colorScheme: scheme });
      const el = await treegrid(MAIL().replace('id="c"', 'id="c" selected'));
      await settle(el);
      const c = el.querySelector<MinnowTreegridRow>('#c')!.rowElement!;
      const plain = getComputedStyle(c).backgroundColor;
      el.selection = 'single';
      await settle(el);
      const cs = getComputedStyle(c);
      const bar = getComputedStyle(c, '::before');
      await expect(plain === cs.backgroundColor, `${scheme} styled without selection`).to.equal(
        false,
      );
      await expect(cs.backgroundColor, scheme).to.equal(
        resolveColor('var(--minnow-color-action-bg)'),
      );
      await expect(
        contrast(cs.backgroundColor, resolveColor('var(--minnow-color-surface)')) >= 3,
        scheme,
      ).to.equal(true);
      await expect(contrast(cs.color, cs.backgroundColor) >= 4.5, scheme).to.equal(true);
      // Cells take the row's text color.
      await expect(
        getComputedStyle(el.querySelector<MinnowTreegridRow>('#c')!.cells[1]).color,
        scheme,
      ).to.equal(cs.color);
      await expect(bar.content, scheme).to.equal('none');
    }
  });

  it('keyboard focus: an outline around the whole row on a row, a ring inside the cell on a cell; 3:1 against the surface', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    await enter(el);
    const a = el.rows[0];
    const rowCs = getComputedStyle(a.rowElement!);
    await expect(rowCs.outlineStyle).to.equal('solid');
    const surface = resolveColor('var(--minnow-color-surface)');
    await expect(contrast(rowCs.outlineColor, surface) >= 3).to.equal(true);
    await press(el, ['ArrowRight']);
    const cell = a.cells[0];
    const cellCs = getComputedStyle(cell);
    await expect(`${getComputedStyle(a.rowElement!).outlineStyle} ${cellCs.outlineStyle}`).to.equal(
      'none solid',
    );
    await expect(parseFloat(cellCs.outlineOffset) < 0).to.equal(true);
    await expect(contrast(cellCs.outlineColor, surface) >= 3).to.equal(true);
  });

  it('hover tints a body row; disabled rows use the disabled color', async () => {
    const el = await treegrid(MAIL().replace('id="b"', 'id="b" disabled'));
    await settle(el);
    const b = el.querySelector<MinnowTreegridRow>('#b')!;
    await expect(getComputedStyle(b.cells[1]).color).to.equal(
      resolveColor('var(--minnow-color-disabled-fg)'),
    );
    const c = el.querySelector<MinnowTreegridRow>('#c')!.rowElement!;
    const box = c.getBoundingClientRect();
    await sendMouse({
      type: 'move',
      position: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)],
    });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (!matchMedia('(hover: hover)').matches) return;
    await expect(getComputedStyle(c).backgroundColor).to.equal(
      resolveColor('var(--minnow-color-surface-hover)'),
    );
  });

  it('busy: a static indicator (no animation) in the first cell, hidden from screen readers', async () => {
    const el = await treegrid(MAIL().replace('id="c"', 'id="c" branch busy'));
    await settle(el);
    const busy = el
      .querySelector<MinnowTreegridRow>('#c')!
      .cells[0].shadowRoot!.querySelector<HTMLElement>('[part="busy"]')!;
    await expect(
      `${busy.getAttribute('aria-hidden')} ${getComputedStyle(busy).animationName} ${busy.getBoundingClientRect().width > 0}`,
    ).to.equal('true none true');
  });

  it('narrow: words stay whole and the grid scrolls sideways inside its base, not the page', async () => {
    const el = await treegrid(MAIL());
    el.style.inlineSize = '12rem';
    await settle(el);
    const base = el.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;
    const cell = el.rows[0].cells[0];
    // scrollWidth is a whole number and the box may not be (WebKit on Linux: 110.66 and 111).
    await expect(
      `${base.scrollWidth > base.clientWidth} ${Math.ceil(cell.getBoundingClientRect().width) >= cell.scrollWidth}`,
    ).to.equal('true true');
    await expect(document.documentElement.scrollWidth <= innerWidth).to.equal(true);
  });

  it('max-block-size: the base scrolls once capped', async () => {
    const el = await treegrid(MAIL());
    el.style.setProperty('--minnow-treegrid-max-block-size', '5rem');
    await settle(el);
    const base = el.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;
    await expect(
      `${base.scrollHeight > base.clientHeight} ${getComputedStyle(base).overflowY}`,
    ).to.equal('true auto');
  });

  it('forced colors: the selected row Highlight / HighlightText (opting out of the backplate); disabled GrayText', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    if (!matchMedia('(forced-colors: active)').matches) this.skip();
    const el = await treegrid(
      MAIL('selection="single"')
        .replace('id="c"', 'id="c" selected')
        .replace('id="b"', 'id="b" disabled'),
    );
    await settle(el);
    const sel = getComputedStyle(el.querySelector<MinnowTreegridRow>('#c')!.rowElement!);
    const disabled = getComputedStyle(el.querySelector<MinnowTreegridRow>('#b')!.rowElement!);
    await expect(`${sel.backgroundColor}|${sel.color}|${disabled.color}`).to.equal(
      ['Highlight', 'HighlightText', 'GrayText'].map(resolveColor).join('|'),
    );
    if (CSS.supports('forced-color-adjust', 'none')) {
      await expect(sel.forcedColorAdjust).to.equal('none');
    }
  });
});

describe('minnow-treegrid properties, variants, and edges (Stage 7)', () => {
  const row = (el: MinnowTreegrid, id: string) => el.querySelector<MinnowTreegridRow>(`#${id}`)!;

  it("reflection: selection, the row's open / selected / disabled / branch / busy / header, and the cell's row-header; label and labelledby don't", async () => {
    const el = await treegrid(MAIL());
    el.selection = 'multiple';
    el.label = 'Post';
    el.labelledby = 'nothing';
    const c = row(el, 'c');
    c.selected = true;
    c.disabled = true;
    c.branch = true;
    c.busy = true;
    c.open = true;
    c.header = true;
    c.cells[0].rowHeader = true;
    await settle(el);
    await expect(
      `${el.getAttribute('selection')} ${el.getAttribute('label')} ${el.getAttribute('labelledby')} ${['open', 'selected', 'disabled', 'branch', 'busy', 'header'].map((a) => c.hasAttribute(a)).join()} ${c.cells[0].hasAttribute('row-header')}`,
    ).to.equal('multiple Mail null true,true,true,true,true,true true');
  });

  it('events: minnow-select and minnow-activate are composed CustomEvents that bubble, not cancelable; the before-events are cancelable', async () => {
    const el = await treegrid(MAIL('selection="single"'));
    const seen: string[] = [];
    for (const type of ['minnow-select', 'minnow-activate', 'minnow-before-open', 'minnow-open']) {
      el.addEventListener(type, (e) =>
        seen.push(`${type}:${e instanceof CustomEvent}/${e.bubbles}/${e.composed}/${e.cancelable}`),
      );
    }
    await settle(el);
    row(el, 'c').focus();
    await press(el, ['Enter']);
    row(el, 'b').focus();
    await press(el, ['ArrowRight']);
    await expect(seen.join(' ')).to.equal(
      'minnow-select:true/true/true/false minnow-activate:true/true/true/false minnow-before-open:true/true/true/true minnow-open:true/true/true/false',
    );
  });

  it('a canceled minnow-before-open keeps the row closed and focus where it was', async () => {
    const el = await treegrid(MAIL());
    el.addEventListener('minnow-before-open', (e) => e.preventDefault());
    await settle(el);
    row(el, 'b').focus();
    await expect(await press(el, ['ArrowRight'])).to.equal('row:b');
    await expect(openIds(el)).to.equal('a');
    await clickOn(row(el, 'b').cells[0].shadowRoot!.querySelector('[part="toggle"]')!);
    await settle(el);
    await expect(openIds(el)).to.equal('a');
    await resetMouse();
  });

  it('lazy children: a branch opens (event), the page adds rows while busy, then they are reachable at level 2 and busy clears', async () => {
    const el = await treegrid(MAIL().replace('id="c"', 'id="c" branch'));
    await settle(el);
    const c = row(el, 'c');
    el.addEventListener('minnow-open', (e) => {
      const target = e.target as MinnowTreegridRow;
      target.busy = true;
      setTimeout(() => {
        const child = document.createElement('minnow-treegrid-row');
        child.id = 'c1';
        child.innerHTML =
          '<minnow-treegrid-cell>Loaded</minnow-treegrid-cell><minnow-treegrid-cell>Gil</minnow-treegrid-cell><minnow-treegrid-cell></minnow-treegrid-cell>';
        target.append(child);
        target.busy = false;
      }, 20);
    });
    c.focus();
    await press(el, ['ArrowRight']);
    await expect(shadowRow(c).getAttribute('aria-busy')).to.equal('true');
    await new Promise((r) => setTimeout(r, 60));
    await settle(el);
    await expect(
      `${await press(el, ['ArrowDown'])} ${shadowRow(row(el, 'c1')).getAttribute('aria-level')} ${shadowRow(c).getAttribute('aria-busy')}`,
    ).to.equal('row:c1 2 null');
  });

  it('Right on an open branch with no child rows yet moves into its first cell; Left on a root leaf does nothing', async () => {
    const el = await treegrid(MAIL().replace('id="c"', 'id="c" branch open'));
    await settle(el);
    row(el, 'c').focus();
    await expect(await press(el, ['ArrowRight', 'ArrowLeft', 'ArrowLeft'])).to.equal(
      'cell:c:0 row:c row:c',
    );
    await expect(openIds(el)).to.equal('a');
  });

  it("a disabled parent still opens and closes; it isn't selected or activated", async () => {
    const el = await treegrid(MAIL('selection="multiple"').replace('id="b"', 'id="b" disabled'));
    const events = log(el);
    await settle(el);
    row(el, 'b').focus();
    await press(el, ['ArrowRight', 'Space', 'Enter']);
    await expect(`${openIds(el)} ${selectedIds(el)} ${events.join(' ')}`).to.equal(
      'a ∅ open:b close:b',
    );
  });

  it('Tab leaves from a row or cell; Shift + Tab returns to where focus was', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    const after = document.createElement('input');
    after.setAttribute('aria-label', 'after');
    after.id = 'after';
    el.after(after);
    row(el, 'c').focus();
    await expect(await press(el, ['ArrowRight', 'ArrowRight', 'Tab', 'Shift+Tab'])).to.equal(
      'cell:c:0 cell:c:1 after cell:c:1',
    );
    row(el, 'b').focus();
    await expect(await press(el, ['Tab', 'Shift+Tab'])).to.equal('after row:b');
    after.remove();
  });

  it('switching from multiple to single selection keeps the last selected row', async () => {
    const el = await treegrid(MAIL('selection="multiple"'));
    await settle(el);
    row(el, 'a').selected = true;
    row(el, 'c').selected = true;
    await settle(el);
    el.selection = 'single';
    await settle(el);
    await expect(selectedIds(el)).to.equal('c');
  });

  it('columns: one per cell of the first row, or --minnow-treegrid-columns', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    const base = el.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;
    await expect(getComputedStyle(base).gridTemplateColumns.split(' ').length).to.equal(3);
    el.style.setProperty('--minnow-treegrid-columns', '200px 100px 100px');
    await expect(getComputedStyle(base).gridTemplateColumns).to.equal('200px 100px 100px');
  });

  it("widgets: Minnow controls and an author tabindex take part; a disabled button doesn't count; the header row takes no focus", async () => {
    const el = await treegrid(
      MAIL()
        .replace(
          '<minnow-treegrid-cell>Ben</minnow-treegrid-cell>',
          '<minnow-treegrid-cell><minnow-switch id="sw" label="Flag"></minnow-switch></minnow-treegrid-cell>',
        )
        .replace(
          '<minnow-treegrid-cell>Cy</minnow-treegrid-cell>',
          '<minnow-treegrid-cell><minnow-button id="mb">Open</minnow-button></minnow-treegrid-cell>',
        )
        .replace(
          '<minnow-treegrid-cell>Di</minnow-treegrid-cell>',
          '<minnow-treegrid-cell><span id="own" tabindex="0">Di</span></minnow-treegrid-cell>',
        )
        .replace(
          '<minnow-treegrid-cell>Flo</minnow-treegrid-cell>',
          '<minnow-treegrid-cell><button id="off" disabled>Off</button></minnow-treegrid-cell>',
        ),
    );
    await settle(el);
    await new Promise((r) => setTimeout(r, 50));
    const tab = (id: string) => el.querySelector(`#${id}`)!.getAttribute('tabindex') ?? '-';
    // Row a is the stop: the others' widgets are out of the Tab order.
    await expect(['sw', 'mb', 'own'].map(tab).join()).to.equal('-1,-1,-1');
    // A disabled button isn't a widget, so its cell is focusable itself.
    await expect(row(el, 'c').cells[1].getAttribute('tabindex')).to.equal('-1');
    // Moving to row b gives its widget back its own value; a1's switch stays out.
    row(el, 'b').focus();
    await settle(el);
    await expect(['sw', 'mb', 'own'].map(tab).join()).to.equal('-1,-1,0');
    // Arrows reach the Minnow controls in place of their cells.
    row(el, 'a1').focus();
    await expect(await press(el, ['ArrowRight', 'ArrowRight', 'ArrowDown'])).to.equal(
      'cell:a1:0 sw mb',
    );
    await expect(tab('sw')).to.equal('-1');
    // The header row takes no focus.
    row(el, 'head').focus();
    await expect(focused()).to.equal('mb');
  });

  it('axe while in use: focus on a deep cell, a multiple range, a widget focused, right-to-left', async () => {
    const el = await treegrid(MAIL('selection="multiple"'));
    await settle(el);
    row(el, 'a2').focus();
    await press(el, ['ArrowRight', 'ArrowRight']);
    await expect(el.parentElement, 'deep cell').to.be.accessible();
    await press(el, ['ArrowLeft', 'ArrowLeft', 'Space', 'Shift+ArrowDown', 'Shift+ArrowDown']);
    await expect(el.parentElement, 'range').to.be.accessible();
    el.querySelector<HTMLElement>('#a-link')!.focus();
    await settle(el);
    await expect(el.parentElement, 'widget').to.be.accessible();
    el.dir = 'rtl';
    await settle(el);
    await expect(el.parentElement, 'rtl').to.be.accessible();
  });

  it('two treegrids are independent: their own stops, selections, and levels', async () => {
    const first = await treegrid(MAIL('selection="single"'));
    const wrapper = first.parentElement!;
    wrapper.insertAdjacentHTML(
      'beforeend',
      MAIL('selection="single"').replace(/id="([a-z0-9-]+)"/g, 'id="z-$1"'),
    );
    const second = wrapper.querySelectorAll('minnow-treegrid')[1];
    await settle(first);
    await settle(second);
    row(first, 'c').focus();
    await press(first, ['Space']);
    row(second, 'z-a1').focus();
    await press(second, ['Space']);
    await expect(
      `${selectedIds(first)} ${selectedIds(second)} ${row(first, 'c').rowElement!.getAttribute('tabindex')} ${row(second, 'z-a').rowElement!.getAttribute('tabindex')} ${shadowRow(row(second, 'z-a1')).getAttribute('aria-level')}`,
    ).to.equal('c z-a1 0 -1 2');
  });

  it('reconnecting keeps the structure and the Tab stop in step', async () => {
    const el = await treegrid(MAIL());
    await settle(el);
    row(el, 'c').focus();
    await settle(el);
    const parent = el.parentElement!;
    el.remove();
    parent.append(el);
    await settle(el);
    await expect(
      `${states(el)} ${row(el, 'c').rowElement!.getAttribute('tabindex')} ${row(el, 'a').rowElement!.getAttribute('tabindex')}`,
    ).to.equal(
      'a:1/1/3:true:- a1:2/1/2:-:- a2:2/2/2:-:- b:1/2/3:false:- b1:2/1/1:-:- c:1/3/3:-:- 0 -1',
    );
  });
});
