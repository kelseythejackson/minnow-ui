import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowTree, MinnowTreeItem } from './treeview.js';
import '../tooltip/tooltip.js';

/** Renders markup in a wrapper and returns its first tree, rendered with its items. */
async function tree(markup: string): Promise<MinnowTree> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-tree')!;
  await el.updateComplete;
  for (const item of el.items) await item.updateComplete;
  return el;
}

const FILES = `<minnow-tree label="Files">
  <minnow-tree-item id="docs" open>
    Documents
    <minnow-tree-item id="report">Report.pdf</minnow-tree-item>
    <minnow-tree-item id="archive" branch>Archive</minnow-tree-item>
  </minnow-tree-item>
  <minnow-tree-item id="notes">Notes.txt</minnow-tree-item>
</minnow-tree>`;

// Sizes come from tokens: load them for the whole file (CLAUDE.md section 5, testing row).
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
});

describe('minnow-tree', () => {
  it('registers both elements, finds items in tree order, assigns labels and children, and has the approved defaults', async () => {
    const el = await tree(FILES);
    await expect(customElements.get('minnow-tree') === MinnowTree).to.equal(true);
    await expect(customElements.get('minnow-tree-item') === MinnowTreeItem).to.equal(true);
    await expect(el.items.map((i) => i.id).join()).to.equal('docs,report,archive,notes');
    const docs = el.querySelector<MinnowTreeItem>('#docs')!;
    const label = docs.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="label"]')!;
    const group = docs.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="items"]')!;
    await expect(
      label
        .assignedNodes()
        .map((n) => n.textContent!.trim())
        .join(''),
    ).to.equal('Documents');
    await expect(
      group
        .assignedElements()
        .map((e) => e.id)
        .join(),
    ).to.equal('report,archive');
    await expect(
      [
        el.selection,
        el.selectedItems.length,
        docs.open,
        docs.level,
        docs.isParent,
        el.querySelector<MinnowTreeItem>('#report')!.level,
        el.querySelector<MinnowTreeItem>('#archive')!.isParent,
        el.querySelector<MinnowTreeItem>('#notes')!.isParent,
      ].join(),
    ).to.equal('none,0,true,1,true,2,true,false');
    el.selection = 'bogus' as never;
    await expect(el.selection).to.equal('none');
    el.collapseAll();
    await expect(docs.open).to.equal(false);
    el.expandAll();
    await expect(`${docs.open} ${el.querySelector<MinnowTreeItem>('#archive')!.open}`).to.equal(
      'true true',
    );
  });
});

const internalsOf = (el: Element) => (el as unknown as { internals: ElementInternals }).internals;
const item = (el: MinnowTree, id: string) => el.querySelector<MinnowTreeItem>(`#${id}`)!;
/** Settles a tree after a change: its update, then every item's. */
async function settle(el: MinnowTree) {
  await new Promise((r) => setTimeout(r));
  await el.updateComplete;
  for (const i of el.items) await i.updateComplete;
}
/** "id:level/pos/size:expanded:selected" for each item. */
const states = (el: MinnowTree) =>
  el.items
    .map((i) => {
      const n = internalsOf(i);
      return `${i.id}:${n.ariaLevel}/${n.ariaPosInSet}/${n.ariaSetSize}:${n.ariaExpanded ?? '-'}:${n.ariaSelected ?? '-'}`;
    })
    .join(' ');

describe('minnow-tree axe', () => {
  it('passes axe: none, single with a selection, multiple, a closed branch, disabled and busy items, labelledby', async () => {
    const cases: [string, string][] = [
      ['no selection', FILES],
      [
        'single, selected',
        FILES.replace('label="Files"', 'label="Files" selection="single"').replace(
          'id="report"',
          'id="report" selected',
        ),
      ],
      ['multiple', FILES.replace('label="Files"', 'label="Files" selection="multiple"')],
      ['closed branch', FILES.replace(' open>', '>')],
      [
        'disabled and busy',
        FILES.replace('id="notes"', 'id="notes" disabled').replace('branch>', 'branch busy open>'),
      ],
      [
        'labelledby',
        `<h3 id="tree-heading">Project</h3>${FILES.replace('label="Files"', 'labelledby="tree-heading"')}`,
      ],
    ];
    for (const [name, markup] of cases) {
      const el = await tree(markup);
      await settle(el);
      await expect(el.parentElement, name).to.be.accessible();
    }
  });
});

// One test per row of the spec's "Roles, states, and properties" table.
describe('minnow-tree roles, states, and properties table', () => {
  it('Tree: role tree through internals; never role or aria-* attributes on any host', async () => {
    const el = await tree(FILES.replace('label="Files"', 'label="Files" selection="multiple"'));
    await settle(el);
    await expect(internalsOf(el).role).to.equal('tree');
    const sprouted = [el, ...el.items].flatMap((h) =>
      h.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-')),
    );
    await expect(sprouted.join()).to.equal('');
  });

  it('Name: label, or labelledby a visible heading in the same tree (which wins)', async () => {
    const el = await tree(FILES);
    await settle(el);
    await expect(internalsOf(el).ariaLabel).to.equal('Files');
    const other = await tree(
      `<h3 id="tree-heading">Project</h3>${FILES.replace('label="Files"', 'label="Ignored" labelledby="tree-heading"')}`,
    );
    await settle(other);
    const n = internalsOf(other);
    await expect(
      `${n.ariaLabel} ${(n.ariaLabelledByElements ?? []).map((e) => e.id).join()}`,
    ).to.equal('null tree-heading');
  });

  it('Node: role treeitem on each item host, named by its own label only', async () => {
    const el = await tree(FILES);
    await expect(el.items.map((i) => internalsOf(i).role).join()).to.equal(
      'treeitem,treeitem,treeitem,treeitem',
    );
    const docs = item(el, 'docs');
    const label = docs.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="label"]')!;
    await expect(
      label
        .assignedNodes()
        .map((n) => n.textContent!.trim())
        .join(''),
    ).to.equal('Documents');
  });

  it('Children: a shadow role group (parents only) holding the child items; hidden while closed', async () => {
    const el = await tree(FILES);
    const docs = item(el, 'docs');
    const group = docs.shadowRoot!.querySelector<HTMLElement>('[part="group"]')!;
    await expect(`${group.getAttribute('role')} ${group.hidden}`).to.equal('group false');
    await expect(item(el, 'notes').shadowRoot!.querySelector('[part="group"]')).to.equal(null);
    docs.hide();
    await docs.updateComplete;
    await expect(group.hidden).to.equal(true);
  });

  it('Expanded: aria-expanded on parents (and branch items) only, following open; never on end nodes', async () => {
    const el = await tree(FILES);
    await settle(el);
    await expect(el.items.map((i) => `${i.id}=${internalsOf(i).ariaExpanded}`).join()).to.equal(
      'docs=true,report=null,archive=false,notes=null',
    );
    item(el, 'docs').hide();
    await item(el, 'docs').updateComplete;
    await expect(internalsOf(item(el, 'docs')).ariaExpanded).to.equal('false');
  });

  it('Selection: aria-selected true / false on every item with selection; absent with none', async () => {
    const el = await tree(FILES.replace('id="report"', 'id="report" selected'));
    await settle(el);
    await expect(el.items.map((i) => internalsOf(i).ariaSelected).join()).to.equal(',,,');
    el.selection = 'single';
    await settle(el);
    await expect(el.items.map((i) => internalsOf(i).ariaSelected).join()).to.equal(
      'false,true,false,false',
    );
  });

  it('Selection (single): selecting an item deselects the others; the last selected attribute wins', async () => {
    const el = await tree(
      FILES.replace('label="Files"', 'label="Files" selection="single"')
        .replace('id="report"', 'id="report" selected')
        .replace('id="notes"', 'id="notes" selected'),
    );
    await settle(el);
    await expect(el.selectedItems.map((i) => i.id).join()).to.equal('notes');
    item(el, 'docs').selected = true;
    await settle(el);
    await expect(el.selectedItems.map((i) => i.id).join()).to.equal('docs');
  });

  it('Multiple: aria-multiselectable only with selection="multiple"; several items stay selected', async () => {
    const el = await tree(FILES.replace('label="Files"', 'label="Files" selection="multiple"'));
    await settle(el);
    await expect(internalsOf(el).ariaMultiSelectable).to.equal('true');
    item(el, 'docs').selected = true;
    item(el, 'notes').selected = true;
    await settle(el);
    await expect(el.selectedItems.length).to.equal(2);
    el.selection = 'single';
    await settle(el);
    await expect(
      `${internalsOf(el).ariaMultiSelectable} ${el.selectedItems.map((i) => i.id).join()}`,
    ).to.equal('null notes');
  });

  it('Level, position, set size: declared on every item from the structure; updated when items move', async () => {
    const el = await tree(FILES);
    await settle(el);
    await expect(states(el)).to.equal(
      'docs:1/1/2:true:- report:2/1/2:-:- archive:2/2/2:false:- notes:1/2/2:-:-',
    );
    item(el, 'archive').append(
      Object.assign(document.createElement('minnow-tree-item'), { id: 'old', textContent: '2019' }),
    );
    item(el, 'report').remove();
    await settle(el);
    await expect(states(el)).to.equal(
      'docs:1/1/2:true:- archive:2/1/1:false:- old:3/1/1:-:- notes:1/2/2:-:-',
    );
  });

  it('Disabled and busy: aria-disabled and aria-busy on the item', async () => {
    const el = await tree(
      FILES.replace('id="notes"', 'id="notes" disabled').replace('branch>', 'branch busy>'),
    );
    await settle(el);
    await expect(
      `${internalsOf(item(el, 'notes')).ariaDisabled} ${internalsOf(item(el, 'archive')).ariaBusy}`,
    ).to.equal('true true');
    await expect(
      item(el, 'archive').shadowRoot!.querySelector('[part="busy"]')!.getAttribute('aria-hidden'),
    ).to.equal('true');
  });

  it('An item that gains children becomes a parent: a group, a chevron, and aria-expanded', async () => {
    const el = await tree(FILES);
    const notes = item(el, 'notes');
    notes.append(
      Object.assign(document.createElement('minnow-tree-item'), { textContent: 'Draft' }),
    );
    await settle(el);
    await expect(
      `${notes.shadowRoot!.querySelector('[part="group"]') !== null} ${notes.shadowRoot!.querySelector('[part="chevron"]') !== null} ${internalsOf(notes).ariaExpanded}`,
    ).to.equal('true true false');
  });
});

/** A bigger tree: three roots, nested branches, a disabled leaf. */
const BIG = (attrs = '') => `<minnow-tree label="Garden" ${attrs}>
  <minnow-tree-item id="fruit">Fruit
    <minnow-tree-item id="apple">Apple</minnow-tree-item>
    <minnow-tree-item id="berries">Berries
      <minnow-tree-item id="blue">Blueberry</minnow-tree-item>
      <minnow-tree-item id="rasp">Raspberry</minnow-tree-item>
    </minnow-tree-item>
    <minnow-tree-item id="cherry" disabled>Cherry</minnow-tree-item>
  </minnow-tree-item>
  <minnow-tree-item id="veg">Vegetables
    <minnow-tree-item id="bean">Beans</minnow-tree-item>
  </minnow-tree-item>
  <minnow-tree-item id="herbs">Herbs</minnow-tree-item>
</minnow-tree>`;

const focused = () => (document.activeElement as HTMLElement | null)?.id || 'none';
/** Presses each key and returns the focused item after each (and the open branches). */
async function press(el: MinnowTree, keys: string[]): Promise<string> {
  const out: string[] = [];
  for (const key of keys) {
    await sendKeys({ press: key });
    await settle(el);
    out.push(focused());
  }
  return out.join(' ');
}
const openIds = (el: MinnowTree) =>
  el.items
    .filter((i) => i.open)
    .map((i) => i.id)
    .join(',') || '∅';
const selectedIds = (el: MinnowTree) => el.selectedItems.map((i) => i.id).join(',') || '∅';
function log(el: MinnowTree): string[] {
  const out: string[] = [];
  el.addEventListener('minnow-open', (e) => out.push(`open:${(e.target as HTMLElement).id}`));
  el.addEventListener('minnow-close', (e) => out.push(`close:${(e.target as HTMLElement).id}`));
  el.addEventListener('minnow-select', (e) =>
    out.push(`select:${(e as unknown as CustomEvent<{ item: MinnowTreeItem }>).detail.item.id}`),
  );
  el.addEventListener('minnow-activate', (e) => out.push(`activate:${e.detail.item.id}`));
  return out;
}
async function enter(el: MinnowTree) {
  const wrapper = el.parentElement!;
  const before = document.createElement('input');
  before.setAttribute('aria-label', 'before');
  wrapper.prepend(before);
  before.focus();
  await sendKeys({ press: 'Tab' });
  before.remove();
  await settle(el);
}

describe('minnow-tree keyboard', () => {
  it('Tab: one stop, on the first item; with selection, on the selected item', async () => {
    const el = await tree(BIG());
    await settle(el);
    await expect(
      el.items
        .filter((i) => i.getAttribute('tabindex') === '0')
        .map((i) => i.id)
        .join(),
    ).to.equal('fruit');
    await enter(el);
    await expect(focused()).to.equal('fruit');
    const sel = await tree(BIG('selection="single"').replace('id="herbs"', 'id="herbs" selected'));
    await settle(sel);
    await enter(sel);
    await expect(focused()).to.equal('herbs');
  });

  it('Down / Up: next and previous visible items; closed branches are skipped; no wrap', async () => {
    const el = await tree(BIG());
    await enter(el);
    await expect(
      await press(el, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp']),
    ).to.equal('veg herbs herbs veg fruit fruit');
  });

  it('Right: opens a closed parent (focus stays), then moves to its first child; nothing on an end node', async () => {
    const el = await tree(BIG());
    await enter(el);
    await expect(await press(el, ['ArrowRight'])).to.equal('fruit');
    await expect(openIds(el)).to.equal('fruit');
    await expect(await press(el, ['ArrowRight', 'ArrowRight'])).to.equal('apple apple');
  });

  it('Left: closes an open parent; from a child, to its parent; nothing on a closed root', async () => {
    const el = await tree(BIG());
    await enter(el);
    await press(el, ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight']);
    await expect(focused()).to.equal('blue');
    await expect(
      await press(el, ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft']),
    ).to.equal('berries berries fruit fruit fruit');
    await expect(openIds(el)).to.equal('∅');
  });

  it('Home / End: the first and last visible items', async () => {
    const el = await tree(BIG());
    await enter(el);
    await press(el, ['ArrowRight']);
    await expect(await press(el, ['End', 'Home'])).to.equal('herbs fruit');
  });

  it('type-ahead: the next visible item whose label starts with the typed text', async () => {
    const el = await tree(BIG());
    await enter(el);
    await press(el, ['ArrowRight']);
    await expect(await press(el, ['b'])).to.equal('berries');
    await new Promise((r) => setTimeout(r, 600));
    await expect(await press(el, ['v'])).to.equal('veg');
  });

  it('*: opens every closed sibling of the focused item, each with its events; focus stays', async () => {
    const el = await tree(BIG());
    await enter(el);
    const events = log(el);
    await expect(await press(el, ['*'])).to.equal('fruit');
    await expect(`${openIds(el)} ${events.join(' ')}`).to.equal('fruit,veg open:fruit open:veg');
  });

  it('Enter: a parent opens and closes (events); an end node fires minnow-activate', async () => {
    const el = await tree(BIG());
    await enter(el);
    const events = log(el);
    await press(el, ['Enter', 'ArrowDown', 'Enter', 'ArrowUp', 'Enter']);
    await expect(events.join(' ')).to.equal('open:fruit activate:apple close:fruit');
  });

  it('a canceled minnow-before-open keeps the branch closed', async () => {
    const el = await tree(BIG());
    await enter(el);
    el.addEventListener('minnow-before-open', (e) => e.preventDefault(), { once: true });
    await press(el, ['ArrowRight']);
    await expect(openIds(el)).to.equal('∅');
  });

  it('single selection: Enter and Space select (selection doesn’t follow focus); minnow-select; disabled can’t be selected or activated', async () => {
    const el = await tree(BIG('selection="single"'));
    await enter(el);
    const events = log(el);
    await press(el, ['ArrowRight', 'ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown']);
    await expect(selectedIds(el)).to.equal('apple');
    await press(el, [' ']);
    await expect(selectedIds(el)).to.equal('apple');
    await press(el, ['ArrowUp', ' ']);
    await expect(`${selectedIds(el)} ${events.join(' ')}`).to.equal(
      'berries open:fruit select:apple activate:apple select:berries',
    );
  });

  it('multiple selection: Space toggles; Shift + Down selects; Shift + Space selects a range; Control + A all, then none', async () => {
    const el = await tree(BIG('selection="multiple"'));
    await enter(el);
    await press(el, ['ArrowRight', ' ', 'Shift+ArrowDown']);
    await expect(selectedIds(el)).to.equal('fruit,apple');
    await press(el, ['ArrowDown', 'ArrowRight', 'ArrowDown', 'Shift+Space']);
    await expect(selectedIds(el)).to.equal('fruit,apple,berries,blue');
    await press(el, [' ']);
    await expect(selectedIds(el)).to.equal('fruit,apple,berries');
    for (const mod of ['Control', 'Meta']) {
      await press(el, [`${mod}+a`]);
      await expect(selectedIds(el), mod).to.equal('fruit,apple,berries,blue,rasp,veg,bean,herbs');
      await press(el, [`${mod}+a`]);
      await expect(selectedIds(el), mod).to.equal('∅');
    }
  });

  it('multiple selection: Control or Meta + Shift + End / Home select to the last / first visible item and move there', async () => {
    const el = await tree(BIG('selection="multiple"'));
    await enter(el);
    await press(el, ['ArrowDown', 'Control+Shift+End']);
    await expect(`${focused()} ${selectedIds(el)}`).to.equal('herbs veg,herbs');
    await press(el, ['Meta+Shift+Home']);
    await expect(`${focused()} ${selectedIds(el)}`).to.equal('fruit fruit,veg,herbs');
  });
});

describe('minnow-tree focus and pointer', () => {
  afterEach(async () => {
    await resetMouse();
  });

  async function clickOn(target: Element) {
    const box = target.getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)],
    });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }

  it('closing a branch with focus inside moves focus to the branch’s item (keys and code)', async () => {
    const el = await tree(BIG());
    await enter(el);
    await press(el, ['ArrowRight', 'ArrowRight']);
    await expect(focused()).to.equal('apple');
    item(el, 'fruit').hide();
    await settle(el);
    await expect(focused()).to.equal('fruit');
  });

  it('a removed focused item gives focus to the item now in its place', async () => {
    const el = await tree(BIG());
    await enter(el);
    await press(el, ['ArrowDown']);
    item(el, 'veg').remove();
    await settle(el);
    await expect(focused()).to.equal('herbs');
  });

  it('a click on a row focuses the item and runs its default action; the chevron only toggles', async () => {
    const el = await tree(BIG('selection="single"'));
    await settle(el);
    const events = log(el);
    await clickOn(item(el, 'fruit').shadowRoot!.querySelector('[part="chevron"]')!);
    await settle(el);
    await expect(`${openIds(el)} ${selectedIds(el)}`).to.equal('fruit ∅');
    await clickOn(item(el, 'apple').shadowRoot!.querySelector('[part="label"]')!);
    await settle(el);
    await expect(`${focused()} ${selectedIds(el)} ${events.join(' ')}`).to.equal(
      'apple apple open:fruit select:apple activate:apple',
    );
  });

  it('a click on a disabled item focuses it but doesn’t select or activate it', async () => {
    const el = await tree(BIG('selection="multiple"'));
    item(el, 'fruit').show();
    await settle(el);
    const events = log(el);
    await clickOn(item(el, 'cherry').shadowRoot!.querySelector('[part="label"]')!);
    await settle(el);
    await expect(`${focused()} ${selectedIds(el)} ${events.length}`).to.equal('cherry ∅ 0');
  });

  it('multiple selection: a click toggles; Shift + click selects the range from the anchor', async () => {
    const el = await tree(BIG('selection="multiple"'));
    await settle(el);
    await clickOn(item(el, 'fruit').shadowRoot!.querySelector('[part="label"]')!);
    await settle(el);
    await expect(`${openIds(el)} ${selectedIds(el)}`).to.equal('fruit fruit');
    await sendKeys({ down: 'Shift' });
    await clickOn(item(el, 'herbs').shadowRoot!.querySelector('[part="label"]')!);
    await sendKeys({ up: 'Shift' });
    await settle(el);
    await expect(selectedIds(el)).to.equal('fruit,apple,berries,veg,herbs');
  });

  it('no events for code: open, selected, show(), expandAll()', async () => {
    const el = await tree(BIG('selection="multiple"'));
    const events = log(el);
    item(el, 'fruit').open = true;
    item(el, 'apple').selected = true;
    item(el, 'veg').show();
    el.expandAll();
    await settle(el);
    await expect(events.length).to.equal(0);
  });
});

describe('minnow-tree styling', () => {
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

  const row = (i: MinnowTreeItem) => i.shadowRoot!.querySelector<HTMLElement>('[part="row"]')!;
  const labelLeft = (i: MinnowTreeItem) =>
    i.shadowRoot!.querySelector('[part="label"]')!.getBoundingClientRect().left;

  it('rows are indented by level, at least 24px tall; end nodes’ labels line up with parents’ through the spacer', async () => {
    const el = await tree(BIG());
    el.expandAll();
    await settle(el);
    const fruit = item(el, 'fruit');
    const apple = item(el, 'apple');
    const blue = item(el, 'blue');
    const herbs = item(el, 'herbs');
    const step = labelLeft(apple) - labelLeft(fruit);
    await expect(
      `${step} ${labelLeft(blue) - labelLeft(apple)} ${labelLeft(herbs) - labelLeft(fruit)}`,
    ).to.equal('24 24 0');
    for (const i of el.items)
      await expect(row(i).getBoundingClientRect().height >= 24, i.id).to.equal(true);
    el.style.setProperty('--minnow-tree-indent', '10px');
    await expect(labelLeft(apple) - labelLeft(fruit)).to.equal(10);
  });

  it('the chevron points to the inline end when closed and down when open; mirrored in right-to-left', async () => {
    await emulateMedia({ reducedMotion: 'reduce' });
    const el = await tree(BIG());
    const chevron = () =>
      getComputedStyle(item(el, 'fruit').shadowRoot!.querySelector('[part="chevron"]')!).transform;
    await expect(chevron()).to.equal('none');
    item(el, 'fruit').show();
    await settle(el);
    await expect(chevron().startsWith('matrix(0, 1, -1, 0')).to.equal(true);
    item(el, 'fruit').hide();
    el.dir = 'rtl';
    await settle(el);
    await expect(chevron()).to.equal('matrix(-1, 0, 0, 1, 0, 0)');
    await expect(
      getComputedStyle(item(el, 'fruit').shadowRoot!.querySelector('[part="chevron"]')!)
        .transitionDuration,
    ).to.equal('0s');
  });

  it('selected rows: a solid highlight (3:1 against the surface, 4.5:1 text), no bar, only while the tree has selection, in light and dark', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      await emulateMedia({ colorScheme: scheme });
      const el = await tree(BIG().replace('id="herbs"', 'id="herbs" selected'));
      await settle(el);
      const herbs = item(el, 'herbs');
      const plain = getComputedStyle(row(herbs)).backgroundColor;
      el.selection = 'single';
      await settle(el);
      const cs = getComputedStyle(row(herbs));
      const bar = getComputedStyle(row(herbs), '::before');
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
      await expect(bar.content, scheme).to.equal('none');
    }
  });

  it('keyboard focus: an outline on the row (not around the subtree), 3:1 against the row', async () => {
    const el = await tree(BIG());
    item(el, 'fruit').show();
    await settle(el);
    await enter(el);
    const fruit = item(el, 'fruit');
    const cs = getComputedStyle(row(fruit));
    await expect(`${cs.outlineStyle} ${getComputedStyle(fruit).outlineStyle}`).to.equal(
      'solid none',
    );
    await expect(
      row(fruit).getBoundingClientRect().height < fruit.getBoundingClientRect().height,
    ).to.equal(true);
    const bg =
      getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)'
        ? resolveColor('var(--minnow-color-surface)')
        : getComputedStyle(el).backgroundColor;
    await expect(contrast(cs.outlineColor, bg) >= 3).to.equal(true);
  });

  it('hover tints the row; disabled items use the disabled color and the default cursor', async () => {
    const el = await tree(BIG());
    item(el, 'fruit').show();
    await settle(el);
    const cherry = row(item(el, 'cherry'));
    await expect(`${getComputedStyle(cherry).color} ${getComputedStyle(cherry).cursor}`).to.equal(
      `${resolveColor('var(--minnow-color-disabled-fg)')} default`,
    );
    const herbsRow = row(item(el, 'herbs'));
    const box = herbsRow.getBoundingClientRect();
    await sendMouse({
      type: 'move',
      position: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)],
    });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (!matchMedia('(hover: hover)').matches) return;
    await expect(getComputedStyle(herbsRow).backgroundColor).to.equal(
      resolveColor('var(--minnow-color-surface-hover)'),
    );
  });

  it('busy: a static indicator (no animation), hidden from screen readers', async () => {
    const el = await tree(BIG().replace('id="herbs"', 'id="herbs" branch busy'));
    await settle(el);
    const busy = item(el, 'herbs').shadowRoot!.querySelector<HTMLElement>('[part="busy"]')!;
    await expect(
      `${busy.getAttribute('aria-hidden')} ${getComputedStyle(busy).animationName} ${busy.getBoundingClientRect().width > 0}`,
    ).to.equal('true none true');
  });

  it('forced colors: the selected row Highlight / HighlightText; disabled GrayText', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    if (!matchMedia('(forced-colors: active)').matches) this.skip();
    const el = await tree(BIG('selection="single"').replace('id="herbs"', 'id="herbs" selected'));
    item(el, 'fruit').show();
    await settle(el);
    const sel = getComputedStyle(row(item(el, 'herbs')));
    await expect(
      `${sel.backgroundColor}|${sel.color}|${getComputedStyle(row(item(el, 'cherry'))).color}`,
    ).to.equal(['Highlight', 'HighlightText', 'GrayText'].map(resolveColor).join('|'));
    // Chromium's text backplate would hide HighlightText on the selected row: it opts out.
    if (CSS.supports('forced-color-adjust', 'none')) {
      await expect(sel.forcedColorAdjust).to.equal('none');
    }
  });
});

describe('minnow-tree properties, variants, and edges (Stage 7)', () => {
  it('reflection: selection, and the item’s open / selected / disabled / branch / busy; label and labelledby don’t', async () => {
    const el = await tree(BIG());
    el.selection = 'multiple';
    el.label = 'G';
    const herbs = item(el, 'herbs');
    herbs.selected = true;
    herbs.disabled = true;
    herbs.branch = true;
    herbs.busy = true;
    herbs.open = true;
    await settle(el);
    await expect(
      `${el.getAttribute('selection')} ${el.getAttribute('label')} ${['open', 'selected', 'disabled', 'branch', 'busy'].map((a) => herbs.hasAttribute(a)).join()}`,
    ).to.equal('multiple Garden true,true,true,true,true');
  });

  it('events: minnow-select and minnow-activate are composed CustomEvents that bubble, not cancelable', async () => {
    const el = await tree(BIG('selection="single"'));
    const seen: string[] = [];
    for (const type of ['minnow-select', 'minnow-activate']) {
      el.addEventListener(type, (e) =>
        seen.push(
          `${e.type}:${e instanceof CustomEvent}:${e.bubbles}:${e.composed}:${e.cancelable}`,
        ),
      );
    }
    await enter(el);
    await press(el, ['End', 'Enter']);
    await expect(seen.join(' ')).to.equal(
      'minnow-select:true:true:true:false minnow-activate:true:true:true:false',
    );
  });

  it('lazy children: a branch opens (event), the page adds children while busy, then they are reachable with the right level', async () => {
    const el = await tree(BIG().replace('id="herbs"', 'id="herbs" branch'));
    await enter(el);
    el.addEventListener('minnow-open', (e) => {
      const target = e.target as MinnowTreeItem;
      if (target.id !== 'herbs') return;
      target.busy = true;
      setTimeout(() => {
        target.append(
          Object.assign(document.createElement('minnow-tree-item'), {
            id: 'mint',
            textContent: 'Mint',
          }),
        );
        target.busy = false;
      }, 50);
    });
    await press(el, ['End', 'ArrowRight']);
    await expect(`${internalsOf(item(el, 'herbs')).ariaBusy}`).to.equal('true');
    await new Promise((r) => setTimeout(r, 120));
    await settle(el);
    await expect(await press(el, ['ArrowRight'])).to.equal('mint');
    await expect(
      `${internalsOf(item(el, 'mint')).ariaLevel} ${internalsOf(item(el, 'herbs')).ariaBusy}`,
    ).to.equal('2 null');
  });

  it('Right on an open branch with no children yet does nothing; Left from a root end node does nothing', async () => {
    const el = await tree(BIG().replace('id="herbs"', 'id="herbs" branch open'));
    await enter(el);
    await expect(await press(el, ['End', 'ArrowRight', 'ArrowLeft', 'ArrowLeft'])).to.equal(
      'herbs herbs herbs herbs',
    );
    await expect(item(el, 'herbs').open).to.equal(false);
  });

  it('a disabled parent still opens and closes; it isn’t selected', async () => {
    const el = await tree(BIG('selection="single"').replace('id="veg"', 'id="veg" disabled'));
    await enter(el);
    await press(el, ['ArrowDown', 'Enter']);
    await expect(`${item(el, 'veg').open} ${selectedIds(el)}`).to.equal('true ∅');
  });

  it('Tab leaves the tree from any item; Shift + Tab returns to the item that had focus', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${BIG()}<input id="after" aria-label="after" />`;
    const el = wrapper.querySelector('minnow-tree')!;
    await el.updateComplete;
    await settle(el);
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    await press(el, ['ArrowDown', 'ArrowDown']);
    await sendKeys({ press: 'Tab' });
    await expect(focused()).to.equal('after');
    await sendKeys({ press: 'Shift+Tab' });
    await expect(focused()).to.equal('herbs');
  });

  it('axe while in use: focused deep in an open tree, multiple ranges selected, right-to-left', async () => {
    const cases: [string, string, string[]][] = [
      [
        'focused deep',
        BIG(),
        ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight'],
      ],
      [
        'multiple, a range',
        BIG('selection="multiple"'),
        ['ArrowRight', ' ', 'Shift+ArrowDown', 'Shift+ArrowDown'],
      ],
      ['right-to-left', BIG('dir="rtl" selection="single"'), ['ArrowLeft', 'Enter']],
    ];
    for (const [name, markup, keys] of cases) {
      const el = await tree(markup);
      await enter(el);
      await press(el, keys);
      await expect(el.parentElement, name).to.be.accessible();
    }
  });

  it('two trees are independent: their own stops, selections, and levels', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML =
      BIG('selection="single"').replace(/id="/g, 'id="a-') +
      BIG('selection="single"').replace(/id="/g, 'id="b-');
    const [a, b] = [...wrapper.querySelectorAll('minnow-tree')];
    await settle(a);
    await settle(b);
    a.querySelector<MinnowTreeItem>('#a-herbs')!.selected = true;
    b.querySelector<MinnowTreeItem>('#b-veg')!.selected = true;
    await settle(a);
    await settle(b);
    await expect(
      `${a.selectedItems.map((i) => i.id).join()} ${b.selectedItems.map((i) => i.id).join()}`,
    ).to.equal('a-herbs b-veg');
  });

  it('reconnecting keeps the structure and the Tab stop in step', async () => {
    const el = await tree(BIG());
    const holder = document.createElement('div');
    document.body.append(holder);
    holder.append(el);
    await settle(el);
    await expect(
      `${el.items
        .filter((i) => i.getAttribute('tabindex') === '0')
        .map((i) => i.id)
        .join()} ${internalsOf(item(el, 'veg')).ariaPosInSet}`,
    ).to.equal('fruit 2');
    holder.remove();
  });
});
