import { html } from 'lit';
import { lookup } from '../../internal/localize.js';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowTable } from './table.js';

/** Renders markup in a wrapper and returns its first table component, rendered. */
async function table(markup: string): Promise<MinnowTable> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-table')!;
  await el.updateComplete;
  return el;
}

const TEAM = `<minnow-table>
  <table>
    <caption>Team</caption>
    <thead><tr><th data-sort>Name</th><th>Role</th><th data-sort="number">Age</th></tr></thead>
    <tbody>
      <tr><th scope="row">Ada</th><td>Engineer</td><td>36</td></tr>
      <tr><th scope="row">Grace</th><td>Admiral</td><td>85</td></tr>
    </tbody>
  </table>
</minnow-table>`;

// Sizes and colors come from tokens: load them for the whole file (CLAUDE.md 5, testing row).
before(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
  document.head.append(link);
  await loaded;
});

describe('minnow-table', () => {
  it('registers, renders the scroller and status around the slot, finds the table, and has the approved defaults', async () => {
    const el = await table(TEAM);
    await expect(customElements.get('minnow-table') === MinnowTable).to.equal(true);
    const scroller = el.shadowRoot!.querySelector('[part="scroller"]')!;
    await expect(scroller.querySelector('slot') !== null).to.equal(true);
    await expect(el.shadowRoot!.querySelector('[part="status"]')!.getAttribute('role')).to.equal(
      'status',
    );
    await expect(el.table?.caption?.textContent).to.equal('Team');
    await expect(
      [
        el.striped,
        el.compact,
        el.stickyHeader,
        el.sortColumn,
        el.sortDirection,
        el.sortFormatter === undefined,
        lookup('en', 'sortedBy')('Age', 'descending'),
      ].join('|'),
    ).to.equal('false|false|false|-1|none|true|Sorted by Age, descending');
    el.sort(2, 'descending');
    await expect(`${el.sortColumn} ${el.sortDirection}`).to.equal('2 descending');
    el.clearSort();
    await expect(`${el.sortColumn} ${el.sortDirection}`).to.equal('-1 none');
  });
});

const shadow = (el: MinnowTable, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const headers = (el: MinnowTable) => [...el.table!.tHead!.rows[0].cells];
/** "text:aria-sort:icon state" for each header cell. */
const headerState = (el: MinnowTable) =>
  headers(el)
    .map((th) => {
      const icon = th.querySelector<HTMLElement>('.mn-table-sort-icon');
      return `${th.textContent.trim()}:${th.getAttribute('aria-sort') ?? '-'}:${icon?.dataset.state ?? '-'}`;
    })
    .join(' ');
const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** A table wider than its 200px container, with or without sortable headers. */
const WIDE = (sortable: boolean, tableAttrs = '', caption = '<caption>Wide</caption>') => `
  <div style="inline-size: 200px">
    <minnow-table>
      <table ${tableAttrs} style="inline-size: 800px">${caption}
        <thead><tr><th ${sortable ? 'data-sort' : ''}>A</th><th>B</th></tr></thead>
        <tbody><tr><td>1</td><td>2</td></tr></tbody>
      </table>
    </minnow-table>
  </div>`;

describe('minnow-table axe', () => {
  it('passes axe: sortable, sorted, a scrolling region, a name from aria-label, no sortable columns', async () => {
    const cases: [string, string, (el: MinnowTable) => void][] = [
      ['sortable, unsorted', TEAM, () => {}],
      ['sorted descending', TEAM, (el) => el.sort(2, 'descending')],
      ['scrolling region', WIDE(false), () => {}],
      ['name from aria-label, scrolling', WIDE(false, 'aria-label="Numbers"', ''), () => {}],
      ['no sortable columns', TEAM.replace(/ data-sort(="number")?/g, ''), () => {}],
    ];
    for (const [name, markup, act] of cases) {
      const el = await table(markup);
      act(el);
      await frames();
      await expect(el.parentElement, name).to.be.accessible();
    }
  });
});

// One test per row of the spec's "Roles, states, and properties" table.
describe('minnow-table roles, states, and properties table', () => {
  it('Table, name, rows, cells: the author’s native table stays as written in the light DOM', async () => {
    const el = await table(TEAM);
    const t = el.table!;
    await expect(
      `${t.parentElement === el} ${t.caption!.textContent} ${t.rows.length} ${t.querySelectorAll('th[scope="row"]').length}`,
    ).to.equal('true Team 3 2');
    await expect(el.shadowRoot!.querySelector('table')).to.equal(null);
  });

  it('Sort control: a native button inside each th[data-sort] with the header’s content; the icon aria-hidden', async () => {
    const el = await table(TEAM);
    const [name, role, age] = headers(el);
    const button = name.querySelector('button.mn-table-sort')!;
    await expect(
      `${button.getAttribute('type')} ${button.textContent.trim()} ${name.childNodes.length}`,
    ).to.equal('button Name 1');
    await expect(button.querySelector('.mn-table-sort-icon')!.getAttribute('aria-hidden')).to.equal(
      'true',
    );
    await expect(
      `${role.querySelector('button') === null} ${age.querySelector('button.mn-table-sort') !== null}`,
    ).to.equal('true true');
  });

  it('Sorted column: aria-sort on its th only; sort() moves it; clearSort() removes it; icons follow', async () => {
    const el = await table(TEAM);
    await expect(headerState(el)).to.equal('Name:-:none Role:-:- Age:-:none');
    el.sort(2, 'descending');
    await expect(headerState(el)).to.equal('Name:-:none Role:-:- Age:descending:descending');
    el.sort(0);
    await expect(headerState(el)).to.equal('Name:ascending:ascending Role:-:- Age:-:none');
    el.clearSort();
    await expect(`${headerState(el)} ${el.sortColumn} ${el.sortDirection}`).to.equal(
      'Name:-:none Role:-:- Age:-:none -1 none',
    );
  });

  it('Sorted column: an aria-sort in the markup is the starting state', async () => {
    const el = await table(
      TEAM.replace('<th data-sort="number">', '<th data-sort="number" aria-sort="descending">'),
    );
    await expect(`${el.sortColumn} ${el.sortDirection} ${headerState(el)}`).to.equal(
      '2 descending Name:-:none Role:-:- Age:descending:descending',
    );
  });

  it('Sort control: a column marked sortable later gets its button; markup changes keep the state', async () => {
    const el = await table(TEAM);
    headers(el)[1].setAttribute('data-sort', '');
    await new Promise((r) => setTimeout(r));
    await expect(headers(el)[1].querySelector('button.mn-table-sort') !== null).to.equal(true);
    el.sort(1);
    const row = el.table!.tBodies[0].insertRow();
    row.insertCell().textContent = 'x';
    await new Promise((r) => setTimeout(r));
    await expect(headerState(el)).to.equal('Name:-:none Role:ascending:ascending Age:-:none');
  });

  it('Scroll container: a named region and Tab stop only while it overflows with nothing focusable inside', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = WIDE(false);
    const el = wrapper.querySelector('minnow-table')!;
    await el.updateComplete;
    await frames();
    const s = shadow(el, 'scroller');
    const named = () =>
      (s.ariaLabelledByElements ?? []).map((e) => e.textContent).join() || s.ariaLabel || '';
    await expect(`${s.getAttribute('tabindex')} ${s.getAttribute('role')} ${named()}`).to.equal(
      '0 region Wide',
    );
    (wrapper.firstElementChild as HTMLElement).style.inlineSize = '1000px';
    await frames();
    await frames();
    await expect(`${s.hasAttribute('tabindex')} ${s.hasAttribute('role')}`).to.equal('false false');
  });

  it('Scroll container: sort buttons inside make it no extra stop', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = WIDE(true);
    const el = wrapper.querySelector('minnow-table')!;
    await el.updateComplete;
    await frames();
    await expect(shadow(el, 'scroller').hasAttribute('tabindex')).to.equal(false);
  });

  it('Scroll container: named by aria-label, else by aria-labelledby, when there is no caption', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<h3 id="t-head">Totals</h3>${WIDE(false, 'aria-labelledby="t-head"', '')}`;
    const el = wrapper.querySelector('minnow-table')!;
    await el.updateComplete;
    await frames();
    const s = shadow(el, 'scroller');
    await expect((s.ariaLabelledByElements ?? []).map((e) => e.id).join()).to.equal('t-head');
    const other = await table(WIDE(false, 'aria-label="Numbers"', ''));
    await frames();
    await expect(shadow(other, 'scroller').ariaLabel).to.equal('Numbers');
  });

  it('Host semantics: never sprouts role or aria-* attributes on the host', async () => {
    const el = await table(
      TEAM.replace('<minnow-table>', '<minnow-table striped compact sticky-header>'),
    );
    el.sort(0);
    const sprouted = el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-'));
    await expect(sprouted.join()).to.equal('');
  });

  it('warns once per page when the table or its name is missing', async () => {
    const original = console.warn;
    const messages: string[] = [];
    console.warn = (m: string) => messages.push(m);
    try {
      await table('<minnow-table></minnow-table>');
      await table('<minnow-table></minnow-table>');
      await table('<minnow-table><table><tr><td>1</td></tr></table></minnow-table>');
      await table('<minnow-table><table><tr><td>2</td></tr></table></minnow-table>');
    } finally {
      console.warn = original;
    }
    await expect(messages.length).to.equal(2);
    await expect(messages.every((m) => m.startsWith('minnow-table:'))).to.equal(true);
  });
});

/** The first cell of each body row, in order. */
const order = (el: MinnowTable, body = 0) =>
  [...el.table!.tBodies[body].rows].map((r) => r.cells[0].textContent.trim()).join(',');
const button = (el: MinnowTable, column: number) =>
  el.table!.tHead!.rows[0].cells[column].querySelector<HTMLButtonElement>('button.mn-table-sort')!;

const PEOPLE = (attrs = '') => `<minnow-table ${attrs}>
  <table>
    <caption>People</caption>
    <thead><tr><th data-sort>Name</th><th data-sort="number">Score</th><th>Note</th><th data-sort>City</th></tr></thead>
    <tbody>
      <tr><td>Item 10</td><td>1,200</td><td>a</td><td>Zürich</td></tr>
      <tr><td>item 9</td><td>85</td><td>b</td><td>Århus</td></tr>
      <tr><td>Émile</td><td></td><td>c</td><td>Oslo</td></tr>
      <tr><td>Bo</td><td>n/a</td><td>d</td><td>Zagreb</td></tr>
      <tr><td>Ada</td><td data-sort-value="2000">2k</td><td>e</td><td>Ängelholm</td></tr>
    </tbody>
    <tfoot><tr><td>Total</td><td>—</td><td></td><td></td></tr></tfoot>
  </table>
</minnow-table>`;

describe('minnow-table sorting (decisions D, E)', () => {
  afterEach(async () => {
    await resetMouse();
  });

  it('a click sorts ascending; again, descending; another column starts ascending', async () => {
    const el = await table(PEOPLE());
    button(el, 0).click();
    await expect(`${order(el)} ${el.sortColumn} ${el.sortDirection}`).to.equal(
      'Ada,Bo,Émile,item 9,Item 10 0 ascending',
    );
    button(el, 0).click();
    await expect(order(el)).to.equal('Item 10,item 9,Émile,Bo,Ada');
    button(el, 1).click();
    await expect(`${el.sortColumn} ${el.sortDirection}`).to.equal('1 ascending');
  });

  it('numbers: grouping separators removed, data-sort-value used, empty and non-numbers last both ways', async () => {
    const el = await table(PEOPLE());
    button(el, 1).click();
    await expect(order(el)).to.equal('item 9,Item 10,Ada,Émile,Bo');
    button(el, 1).click();
    await expect(order(el)).to.equal('Ada,Item 10,item 9,Émile,Bo');
  });

  it('text compares in the table’s language: Swedish puts Å and Ä after Z', async () => {
    const el = await table(PEOPLE().replace('<table>', '<table lang="sv">'));
    button(el, 3).click();
    await expect(
      [...el.table!.tBodies[0].rows].map((r) => r.cells[3].textContent).join(','),
    ).to.equal('Oslo,Zagreb,Zürich,Århus,Ängelholm');
  });

  it('header and footer rows never move; each tbody sorts on its own; equal values keep their order', async () => {
    const el = await table(`<minnow-table><table><caption>T</caption>
      <thead><tr><th data-sort>K</th><th>V</th></tr></thead>
      <tbody><tr><td>b</td><td>1</td></tr><tr><td>a</td><td>2</td></tr><tr><td>a</td><td>3</td></tr></tbody>
      <tbody><tr><td>d</td><td>4</td></tr><tr><td>c</td><td>5</td></tr></tbody>
      <tfoot><tr><td>f</td><td></td></tr></tfoot></table></minnow-table>`);
    button(el, 0).click();
    const t = el.table!;
    await expect(
      `${[...t.tBodies[0].rows].map((r) => r.cells[1].textContent).join('')} ${order(el, 1)} ${t.tFoot!.rows[0].cells[0].textContent} ${t.tHead!.rows.length}`,
    ).to.equal('231 c,d f 1');
  });

  it('a tbody with rowspan is left alone, with one warning', async () => {
    const original = console.warn;
    const messages: string[] = [];
    console.warn = (m: string) => messages.push(m);
    try {
      const el = await table(`<minnow-table><table><caption>T</caption>
        <thead><tr><th data-sort>K</th></tr></thead>
        <tbody><tr><td rowspan="2">b</td></tr><tr></tr><tr><td>a</td></tr></tbody></table></minnow-table>`);
      button(el, 0).click();
      await expect(el.table!.tBodies[0].rows[0].cells[0].textContent).to.equal('b');
    } finally {
      console.warn = original;
    }
    await expect(messages.filter((m) => m.includes('rowspan')).length).to.equal(1);
  });

  it('events: minnow-before-sort (cancelable) then minnow-sort, with column, header, and direction', async () => {
    const el = await table(PEOPLE());
    const log: string[] = [];
    for (const type of ['minnow-before-sort', 'minnow-sort'] as const) {
      el.addEventListener(type, (e) =>
        log.push(
          `${e.type}:${e.detail.column}:${e.detail.header.textContent.trim()}:${e.detail.direction}:${e.cancelable}:${e.composed}`,
        ),
      );
    }
    button(el, 1).click();
    await expect(log.join(' ')).to.equal(
      'minnow-before-sort:1:Score:ascending:true:true minnow-sort:1:Score:ascending:false:true',
    );
  });

  it('cancelling minnow-before-sort changes nothing; the page sorts and calls sort() so the headers follow', async () => {
    const el = await table(PEOPLE());
    const before = order(el);
    el.addEventListener('minnow-before-sort', (e) => e.preventDefault(), { once: true });
    let sorted = 0;
    el.addEventListener('minnow-sort', () => sorted++);
    button(el, 0).click();
    await expect(`${order(el) === before} ${el.sortColumn} ${sorted}`).to.equal('true -1 0');
    el.sort(0, 'descending');
    await expect(
      `${el.sortDirection} ${el.table!.tHead!.rows[0].cells[0].getAttribute('aria-sort')} ${sorted}`,
    ).to.equal('descending descending 0');
  });

  it('status: "Sorted by Score, ascending" after a user sort; sortFormatter localizes it; nothing for sort()', async () => {
    const el = await table(PEOPLE());
    const status = () => el.shadowRoot!.querySelector('[part="status"]')!.textContent;
    el.sort(0);
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(status()).to.equal('');
    button(el, 1).click();
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(status()).to.equal('Sorted by Score, ascending');
    el.sortFormatter = (h, d) =>
      `Trié par ${h}, ${d === 'ascending' ? 'croissant' : 'décroissant'}`;
    button(el, 1).click();
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    await expect(status()).to.equal('Trié par Score, décroissant');
  });
});

describe('minnow-table keyboard and focus', () => {
  it('Enter and Space on a sort button sort; focus stays on the button', async () => {
    const el = await table(PEOPLE());
    const b = button(el, 0);
    b.focus();
    await sendKeys({ press: 'Enter' });
    await expect(`${el.sortDirection} ${document.activeElement === b}`).to.equal('ascending true');
    await sendKeys({ press: 'Space' });
    await expect(`${el.sortDirection} ${document.activeElement === b}`).to.equal('descending true');
  });

  it('Tab: the sort buttons are stops in DOM order, as native buttons in this engine', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" /><button id="native">n</button>${PEOPLE()}`;
    const el = wrapper.querySelector('minnow-table')!;
    await el.updateComplete;
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    const nativeTabbable = document.activeElement?.id === 'native';
    if (!nativeTabbable) return; // Safari's defaults leave buttons out of the Tab order (CLAUDE.md 5)
    const stops: string[] = [];
    for (let i = 0; i < 3; i++) {
      await sendKeys({ press: 'Tab' });
      stops.push(document.activeElement!.textContent.trim());
    }
    await expect(stops.join(',')).to.equal('Name,Score,City');
  });

  it('focus inside a moved row stays on the same element (moveBefore, or put back)', async () => {
    const el = await table(`<minnow-table><table><caption>T</caption>
      <thead><tr><th data-sort>K</th><th>Act</th></tr></thead>
      <tbody><tr><td>b</td><td><button id="act-b">Edit b</button></td></tr><tr><td>a</td><td><button>Edit a</button></td></tr></tbody></table></minnow-table>`);
    const target = el.querySelector<HTMLButtonElement>('#act-b')!;
    target.focus();
    el.sort(0);
    await expect(`${order(el)} ${document.activeElement === target}`).to.equal('a,b true');
  });

  it('a pointer click on a sort button sorts and focuses it, as a native button', async () => {
    const el = await table(PEOPLE());
    const box = button(el, 3).getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)],
    });
    await expect(`${el.sortColumn} ${el.sortDirection}`).to.equal('3 ascending');
    await resetMouse();
  });
});

describe('minnow-table styling', () => {
  afterEach(async () => {
    await emulateMedia({ forcedColors: 'none', colorScheme: 'light' }).catch(() => undefined);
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

  it('the cell stylesheet is adopted once per root: the document, and a shadow root holding a table', async () => {
    await table(PEOPLE());
    await table(PEOPLE());
    const count = () =>
      document.adoptedStyleSheets.filter((sh) =>
        [...sh.cssRules].some((r) => r.cssText.includes('mn-table-sort')),
      ).length;
    await expect(count()).to.equal(1);
    const host = await fixture<HTMLDivElement>(html`<div></div>`);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = PEOPLE();
    await root.querySelector('minnow-table')!.updateComplete;
    await expect(root.adoptedStyleSheets.length).to.equal(1);
    const td = root.querySelector('td')!;
    await expect(getComputedStyle(td).paddingInlineStart).to.equal('12px');
  });

  it('zero specificity: an author rule on the cells wins', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<style>.mine td { padding-inline-start: 3px; } th { color: rgb(1, 2, 3); }</style><div class="mine">${PEOPLE()}</div>`;
    const el = wrapper.querySelector('minnow-table')!;
    await el.updateComplete;
    await expect(getComputedStyle(el.querySelector('td')!).paddingInlineStart).to.equal('3px');
    await expect(getComputedStyle(el.querySelector('th')!).color).to.equal('rgb(1, 2, 3)');
  });

  it('cells: padding, borders, start alignment, and the header row’s background and weight from tokens', async () => {
    const el = await table(PEOPLE());
    const td = getComputedStyle(el.querySelector('tbody td')!);
    const th = getComputedStyle(el.querySelector('thead th:nth-child(3)')!);
    await expect(
      `${td.paddingBlockStart} ${td.paddingInlineStart} ${td.borderBottomStyle} ${td.textAlign}`,
    ).to.equal('8px 12px solid start');
    await expect(`${th.backgroundColor} ${th.fontWeight}`).to.equal(
      `${resolveColor('var(--minnow-color-surface-raised)')} 600`,
    );
    el.style.setProperty('--minnow-table-cell-padding-inline', '20px');
    await expect(getComputedStyle(el.querySelector('tbody td')!).paddingInlineStart).to.equal(
      '20px',
    );
  });

  it('compact: less padding; striped: every other body row tinted', async () => {
    const el = await table(PEOPLE('compact striped'));
    const rows = [...el.table!.tBodies[0].rows].map((r) => getComputedStyle(r).backgroundColor);
    const raised = resolveColor('var(--minnow-color-surface-raised)');
    await expect(
      `${getComputedStyle(el.querySelector('tbody td')!).paddingBlockStart} ${rows[0] !== raised} ${rows[1] === raised}`,
    ).to.equal('4px true true');
  });

  it('text keeps 4.5:1 on the header and the stripes, in light and dark', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      await emulateMedia({ colorScheme: scheme });
      const el = await table(PEOPLE('striped'));
      const th = getComputedStyle(el.querySelector('thead th')!);
      const stripe = getComputedStyle(el.table!.tBodies[0].rows[1]);
      const cell = getComputedStyle(el.table!.tBodies[0].rows[1].cells[0]);
      await expect(contrast(th.color, th.backgroundColor) >= 4.5, `${scheme} header`).to.equal(
        true,
      );
      await expect(
        contrast(cell.color, stripe.backgroundColor) >= 4.5,
        `${scheme} stripe`,
      ).to.equal(true);
    }
  });

  it('sort buttons fill the header cell, at least 24px tall, with the icon at the end and a keyboard focus ring', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${PEOPLE()}`;
    const el = wrapper.querySelector('minnow-table')!;
    await el.updateComplete;
    const th = el.querySelector('thead th')!;
    const b = button(el, 0);
    const tb = th.getBoundingClientRect();
    const bb = b.getBoundingClientRect();
    await expect(`${Math.abs(bb.width - tb.width) <= 1} ${bb.height >= 24}`).to.equal('true true');
    const icon = b.querySelector('.mn-table-sort-icon')!.getBoundingClientRect();
    await expect(icon.right <= bb.right && icon.left > bb.left + bb.width / 2).to.equal(true);
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    if (document.activeElement !== b) return; // Safari's defaults skip buttons (CLAUDE.md 5)
    await expect(getComputedStyle(b).outlineStyle).to.equal('solid');
  });

  it('sticky-header: the container is capped at 24rem and the header cells stick to its top', async () => {
    const rows = Array.from({ length: 60 }, (_, i) => `<tr><td>${i}</td><td>${i}</td></tr>`).join(
      '',
    );
    const el = await table(
      `<minnow-table sticky-header><table><caption>Long</caption><thead><tr><th data-sort>A</th><th>B</th></tr></thead><tbody>${rows}</tbody></table></minnow-table>`,
    );
    const s = shadow(el, 'scroller');
    await expect(getComputedStyle(s).maxHeight).to.equal('384px');
    s.scrollTop = 500;
    await frames();
    const th = el.querySelector('thead th')!.getBoundingClientRect();
    await expect(Math.abs(th.top - s.getBoundingClientRect().top) <= 1).to.equal(true);
  });

  it('the scroll container shows a focus ring when it is a Tab stop', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${WIDE(false)}`;
    const el = wrapper.querySelector('minnow-table')!;
    await el.updateComplete;
    await frames();
    wrapper.querySelector<HTMLInputElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    const s = shadow(el, 'scroller');
    await expect(
      `${el.shadowRoot!.activeElement === s} ${getComputedStyle(s).outlineStyle}`,
    ).to.equal('true solid');
  });

  it('right-to-left: cells align to the right; the sort icon at the inline end (left)', async () => {
    const el = await table(PEOPLE());
    el.dir = 'rtl';
    const td = el.querySelector('tbody td')!;
    await expect(getComputedStyle(td).textAlign).to.equal('start');
    const b = button(el, 0).getBoundingClientRect();
    const icon = button(el, 0).querySelector('.mn-table-sort-icon')!.getBoundingClientRect();
    await expect(icon.left - b.left < b.width / 2).to.equal(true);
  });

  it('the status is visually hidden', async () => {
    const el = await table(PEOPLE());
    const r = shadow(el, 'status').getBoundingClientRect();
    await expect(r.width <= 1 && r.height <= 1).to.equal(true);
  });

  it('forced colors: borders CanvasText, the header Canvas; the unsorted icon keeps the text color', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    if (!matchMedia('(forced-colors: active)').matches) this.skip();
    const el = await table(PEOPLE());
    const td = getComputedStyle(el.querySelector('tbody td')!);
    const th = getComputedStyle(el.querySelector('thead th')!);
    const icon = getComputedStyle(el.querySelector('.mn-table-sort-icon[data-state="none"]')!);
    await expect([td.borderBottomColor, th.backgroundColor].join('|')).to.equal(
      [resolveColor('CanvasText'), resolveColor('Canvas')].join('|'),
    );
    await expect(icon.color).to.equal(getComputedStyle(button(el, 0)).color);
  });
});

describe('minnow-table properties, variants, and edges (Stage 7)', () => {
  it('striped, compact, and sticky-header reflect; attributes set them', async () => {
    const el = await table(PEOPLE('striped compact sticky-header'));
    await expect(`${el.striped} ${el.compact} ${el.stickyHeader}`).to.equal('true true true');
    el.striped = false;
    el.compact = false;
    el.stickyHeader = false;
    await el.updateComplete;
    await expect(
      ['striped', 'compact', 'sticky-header'].map((a) => el.hasAttribute(a)).join(),
    ).to.equal('false,false,false');
  });

  it('axe in use: striped, compact, sticky, sorted with a focused button, right-to-left, scrolled', async () => {
    const cases: [string, string, (el: MinnowTable) => void][] = [
      ['striped compact sticky', PEOPLE('striped compact sticky-header'), () => {}],
      [
        'sorted, button focused',
        PEOPLE(),
        (el) => {
          button(el, 1).click();
          button(el, 1).focus();
        },
      ],
      ['right-to-left', PEOPLE().replace('<minnow-table ', '<minnow-table dir="rtl" '), () => {}],
      [
        'scrolled sideways',
        WIDE(false),
        (el) => {
          el.shadowRoot!.querySelector('[part="scroller"]')!.scrollLeft = 200;
        },
      ],
    ];
    for (const [name, markup, act] of cases) {
      const el = await table(markup);
      act(el);
      await frames();
      await expect(el.parentElement, name).to.be.accessible();
    }
  });

  it('a replaced table is picked up: its headers get buttons and the old one is no longer watched', async () => {
    const el = await table(PEOPLE());
    const old = el.table!;
    old.remove();
    const fresh = document.createElement('table');
    fresh.innerHTML =
      '<caption>New</caption><thead><tr><th data-sort>X</th></tr></thead><tbody><tr><td>2</td></tr><tr><td>1</td></tr></tbody>';
    el.append(fresh);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(
      el.table === fresh && fresh.querySelector('button.mn-table-sort') !== null,
    ).to.equal(true);
    fresh.querySelector<HTMLButtonElement>('button.mn-table-sort')!.click();
    await expect(order(el)).to.equal('1,2');
  });

  it('moving the component to another place keeps working (reconnect)', async () => {
    const el = await table(PEOPLE());
    const holder = document.createElement('div');
    document.body.append(holder);
    holder.append(el);
    await el.updateComplete;
    button(el, 0).click();
    await expect(el.sortDirection).to.equal('ascending');
    holder.remove();
  });

  it('an aria-sort on a header without data-sort is the author’s and is left alone', async () => {
    const el = await table(PEOPLE().replace('<th>Note</th>', '<th aria-sort="other">Note</th>'));
    el.sort(0);
    await expect(el.querySelector('thead th:nth-child(3)')!.getAttribute('aria-sort')).to.equal(
      'other',
    );
  });

  it('sort() on a column with no sortable header still orders the rows, and fires nothing', async () => {
    const el = await table(PEOPLE());
    let events = 0;
    el.addEventListener('minnow-before-sort', () => events++);
    el.addEventListener('minnow-sort', () => events++);
    el.sort(2, 'descending');
    await expect(
      `${[...el.table!.tBodies[0].rows].map((r) => r.cells[2].textContent).join('')} ${events}`,
    ).to.equal('edcba 0');
  });

  it('the arrow keys scroll a focused scroll container, as a focused native scroller in this engine', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<div id="native" tabindex="0" style="overflow: auto; inline-size: 200px"><table style="inline-size: 800px"><tr><td>n</td></tr></table></div>${WIDE(false)}`;
    const el = wrapper.querySelector('minnow-table')!;
    await el.updateComplete;
    await frames();
    // Baseline: Playwright's WebKit doesn't scroll even a focused light-DOM scroller with the
    // arrow keys (measured); real Safari is checked in Stage 9.
    const native = wrapper.querySelector<HTMLElement>('#native')!;
    native.focus();
    await sendKeys({ press: 'ArrowRight' });
    await sendKeys({ press: 'ArrowRight' });
    await new Promise((r) => setTimeout(r, 300));
    const s = el.shadowRoot!.querySelector<HTMLElement>('[part="scroller"]')!;
    s.focus();
    await sendKeys({ press: 'ArrowRight' });
    await sendKeys({ press: 'ArrowRight' });
    await new Promise((r) => setTimeout(r, 300));
    await expect(s.scrollLeft > 0).to.equal(native.scrollLeft > 0);
  });

  it('several tables on a page share one adopted sheet and sort independently', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = PEOPLE() + PEOPLE();
    const [a, b] = [...wrapper.querySelectorAll('minnow-table')];
    await a.updateComplete;
    await b.updateComplete;
    button(a, 0).click();
    await expect(`${a.sortColumn} ${b.sortColumn}`).to.equal('0 -1');
  });
});
