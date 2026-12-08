import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { registerTranslation } from '../../internal/localize.js';
import { MinnowPagination, type MinnowPaginationSelectEventDetail } from './pagination.js';

/** Role and aria-* attributes on a host (CLAUDE.md 3.3). */
const hostAria = (el: Element) =>
  el
    .getAttributeNames()
    .filter((n) => n === 'role' || n.startsWith('aria-'))
    .join();

describe('minnow-pagination (scaffold)', () => {
  it('registers, renders, and has the approved defaults', async () => {
    const el = await fixture<MinnowPagination>(html`<minnow-pagination></minnow-pagination>`);
    await expect(customElements.get('minnow-pagination')).to.equal(MinnowPagination);
    await expect(el instanceof MinnowPagination).to.equal(true);
    await expect(el.shadowRoot).to.not.equal(null);
    await expect(el.page).to.equal(1);
    await expect(el.totalPages).to.equal(0);
    await expect(el.siblingCount).to.equal(1);
    await expect(el.boundaryCount).to.equal(1);
    await expect(el.href).to.equal(undefined);
    await expect(el.hrefFormatter).to.equal(undefined);
    await expect(el.label).to.equal(undefined);
    await expect(el.compact).to.equal(false);
    await expect(el.previousLabel).to.equal(undefined);
    await expect(el.nextLabel).to.equal(undefined);
    await expect(el.pageFormatter).to.equal(undefined);
    await expect(el.summaryFormatter).to.equal(undefined);
    await expect(el.quiet).to.equal(false);
    // Defaults write no attributes (useDefault; CLAUDE.md section 5, All (reflected properties)).
    await expect(el.getAttributeNames().join()).to.equal('');
    await expect(hostAria(el)).to.equal('');
  });

  it('reads its attributes and keeps the author’s text', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination
        page="03"
        total-pages="20"
        sibling-count="2"
        boundary-count="2"
        href="?page={page}"
        label="Search results"
        compact
        previous-label="Back"
        next-label="Forward"
        quiet
      ></minnow-pagination>`,
    );
    await expect(el.page).to.equal(3);
    await expect(el.totalPages).to.equal(20);
    await expect(el.siblingCount).to.equal(2);
    await expect(el.boundaryCount).to.equal(2);
    await expect(el.href).to.equal('?page={page}');
    await expect(el.label).to.equal('Search results');
    await expect(el.compact).to.equal(true);
    await expect(el.previousLabel).to.equal('Back');
    await expect(el.nextLabel).to.equal('Forward');
    await expect(el.quiet).to.equal(true);
    // Not reflected: the author's "03" stays as typed.
    await expect(el.getAttribute('page')).to.equal('03');
  });

  it('reads a removed string attribute as undefined, not null', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination href="?page={page}" label="Results"></minnow-pagination>`,
    );
    el.removeAttribute('href');
    el.removeAttribute('label');
    await el.updateComplete;
    await expect(el.href).to.equal(undefined);
    await expect(el.label).to.equal(undefined);
  });

  it('reflects compact only', async () => {
    const el = await fixture<MinnowPagination>(html`<minnow-pagination></minnow-pagination>`);
    el.compact = true;
    el.page = 4;
    el.totalPages = 9;
    el.quiet = true;
    await el.updateComplete;
    await expect(el.getAttributeNames().join()).to.equal('compact');
  });
});

/** The text a control is named by: its visually hidden span (the visible text is aria-hidden). */
const nameOf = (control: Element | null | undefined) =>
  control?.querySelector('.read')?.textContent?.trim() ?? '';

/** The page items in order: numbers as strings, gaps as '…'. */
const shownItems = (el: MinnowPagination) =>
  [...el.shadowRoot!.querySelectorAll('[part~="item"]')]
    .map((li) =>
      li.matches('[part~="ellipsis"]')
        ? '…'
        : (li.querySelector('[aria-hidden="true"]')?.textContent?.trim() ?? ''),
    )
    .join(' ');

const part = (el: MinnowPagination, name: string) =>
  el.shadowRoot!.querySelector(`[part~="${name}"]`);

describe('minnow-pagination (semantics)', () => {
  it('renders nothing below two pages', async () => {
    for (const total of [0, 1, NaN]) {
      const el = await fixture<MinnowPagination>(
        html`<minnow-pagination .totalPages=${total}></minnow-pagination>`,
      );
      await expect(el.shadowRoot!.querySelector('nav')).to.equal(null);
    }
  });

  it('is a named navigation landmark around Previous, a list of pages, and Next', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="5"></minnow-pagination>`,
    );
    const nav = el.shadowRoot!.querySelector('nav')!;
    await expect(nav.getAttribute('part')).to.equal('base');
    await expect(nav.getAttribute('aria-label')).to.equal('Pagination');
    const order = [...nav.children].map((c) => c.getAttribute('part')).join();
    await expect(order).to.equal('previous,list,summary,next,status');
    await expect(part(el, 'list')!.localName).to.equal('ul');
    await expect(shownItems(el)).to.equal('1 2 3 4 5');
    await expect(hostAria(el)).to.equal('');

    el.label = 'Search results';
    await el.updateComplete;
    await expect(nav.getAttribute('aria-label')).to.equal('Search results');
  });

  it('names pages "Page n" and shows only the number', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="2" total-pages="5"></minnow-pagination>`,
    );
    const pages = [...el.shadowRoot!.querySelectorAll('[part~="page"]')];
    await expect(pages.map((p) => nameOf(p)).join()).to.equal('Page 1,Page 2,Page 3,Page 4,Page 5');
    for (const p of pages) {
      await expect(p.hasAttribute('aria-label')).to.equal(false);
      const shown = p.querySelector('[aria-hidden="true"]')!;
      // WCAG 2.5.3: the visible number is part of the name.
      await expect(nameOf(p).includes(shown.textContent.trim())).to.equal(true);
    }

    el.pageFormatter = (n) => `Results page ${n}`;
    await el.updateComplete;
    await expect(nameOf(part(el, 'page'))).to.equal('Results page 1');
  });

  it('marks the current page with aria-current and the current part', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="4" total-pages="9"></minnow-pagination>`,
    );
    const current = el.shadowRoot!.querySelectorAll('[aria-current]');
    await expect(current.length).to.equal(1);
    await expect(current[0].getAttribute('aria-current')).to.equal('page');
    await expect(current[0].getAttribute('part')).to.equal('page current');
    await expect(nameOf(current[0])).to.equal('Page 4');
    // The current page stays a control (decision F).
    await expect(current[0].localName).to.equal('button');

    el.page = 5;
    await el.updateComplete;
    await expect(nameOf(el.shadowRoot!.querySelector('[aria-current="page"]'))).to.equal('Page 5');
    await expect(el.shadowRoot!.querySelectorAll('[aria-current]').length).to.equal(1);
  });

  it('uses buttons without href, and links with href or hrefFormatter', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="2" total-pages="3"></minnow-pagination>`,
    );
    const controls = () => [
      ...el.shadowRoot!.querySelectorAll(
        '[part~="page"], a[part="previous"], a[part="next"], button[part="previous"], button[part="next"]',
      ),
    ];
    await expect(controls().every((c) => c.localName === 'button')).to.equal(true);
    await expect(controls().every((c) => (c as HTMLButtonElement).type === 'button')).to.equal(
      true,
    );
    await expect(el.matches(':state(link)')).to.equal(false);

    el.href = '/results?page={page}&sort=new';
    await el.updateComplete;
    await expect(controls().every((c) => c.localName === 'a')).to.equal(true);
    await expect(el.matches(':state(link)')).to.equal(true);
    const hrefs = [...el.shadowRoot!.querySelectorAll('[part~="page"]')].map((a) =>
      a.getAttribute('href'),
    );
    await expect(hrefs.join()).to.equal(
      '/results?page=1&sort=new,/results?page=2&sort=new,/results?page=3&sort=new',
    );
    await expect(part(el, 'previous')!.getAttribute('href')).to.equal('/results?page=1&sort=new');
    await expect(part(el, 'previous')!.getAttribute('rel')).to.equal('prev');
    await expect(part(el, 'next')!.getAttribute('href')).to.equal('/results?page=3&sort=new');
    await expect(part(el, 'next')!.getAttribute('rel')).to.equal('next');
    // The current page links to its own URL.
    await expect(el.shadowRoot!.querySelector('[aria-current]')!.getAttribute('href')).to.equal(
      '/results?page=2&sort=new',
    );

    el.hrefFormatter = (page) => `#p${page}`;
    await el.updateComplete;
    await expect(part(el, 'next')!.getAttribute('href')).to.equal('#p3');

    el.hrefFormatter = undefined;
    el.href = undefined;
    await el.updateComplete;
    await expect(controls().every((c) => c.localName === 'button')).to.equal(true);
  });

  it('names Previous and Next, and shows "Previous" and "Next"', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="2" total-pages="3"></minnow-pagination>`,
    );
    const previous = part(el, 'previous')!;
    const next = part(el, 'next')!;
    await expect(nameOf(previous)).to.equal('Previous page');
    await expect(nameOf(next)).to.equal('Next page');
    await expect(previous.querySelector('[aria-hidden="true"]:not(svg)')!.textContent).to.equal(
      'Previous',
    );
    await expect(next.querySelector('[aria-hidden="true"]:not(svg)')!.textContent).to.equal('Next');
    const icons = el.shadowRoot!.querySelectorAll('svg[part="icon"]');
    await expect(icons.length).to.equal(2);
    for (const icon of icons) await expect(icon.getAttribute('aria-hidden')).to.equal('true');

    el.previousLabel = 'Earlier results';
    el.nextLabel = 'Later results';
    await el.updateComplete;
    await expect(nameOf(part(el, 'previous'))).to.equal('Earlier results');
    await expect(nameOf(part(el, 'next'))).to.equal('Later results');
  });

  it('keeps Previous on page 1 and Next on the last page as hidden placeholders', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="1" total-pages="3" href="?p={page}"></minnow-pagination>`,
    );
    let previous = part(el, 'previous')!;
    await expect(previous.localName).to.equal('span');
    await expect(previous.hasAttribute('href')).to.equal(false);
    await expect(getComputedStyle(previous).visibility).to.equal('hidden');
    await expect(part(el, 'next')!.localName).to.equal('a');
    await expect(el.matches(':state(first)')).to.equal(true);
    await expect(el.matches(':state(last)')).to.equal(false);

    el.page = 3;
    await el.updateComplete;
    previous = part(el, 'previous')!;
    const next = part(el, 'next')!;
    await expect(previous.localName).to.equal('a');
    await expect(next.localName).to.equal('span');
    await expect(getComputedStyle(next).visibility).to.equal('hidden');
    await expect(el.matches(':state(first)')).to.equal(false);
    await expect(el.matches(':state(last)')).to.equal(true);

    // The placeholder keeps its space, so the pages don't move (decision G).
    await expect(next.getBoundingClientRect().width > 0).to.equal(true);
  });

  it('hides each gap from screen readers', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="10" total-pages="20"></minnow-pagination>`,
    );
    await expect(shownItems(el)).to.equal('1 … 9 10 11 … 20');
    const gaps = el.shadowRoot!.querySelectorAll('[part~="ellipsis"]');
    await expect(gaps.length).to.equal(2);
    for (const gap of gaps) {
      await expect(gap.localName).to.equal('li');
      await expect(gap.getAttribute('aria-hidden')).to.equal('true');
      await expect(gap.getAttribute('part')).to.equal('item ellipsis');
    }
  });

  it('shows the pages decision C names', async () => {
    const at = async (attrs: Record<string, number>) => {
      const el = await fixture<MinnowPagination>(html`<minnow-pagination></minnow-pagination>`);
      Object.assign(el, attrs);
      await el.updateComplete;
      return shownItems(el);
    };
    await expect(await at({ page: 1, totalPages: 20 })).to.equal('1 2 3 4 5 … 20');
    await expect(await at({ page: 10, totalPages: 20 })).to.equal('1 … 9 10 11 … 20');
    await expect(await at({ page: 20, totalPages: 20 })).to.equal('1 … 16 17 18 19 20');
    // A gap of one page shows the page.
    await expect(await at({ page: 4, totalPages: 20 })).to.equal('1 2 3 4 5 … 20');
    await expect(await at({ page: 5, totalPages: 20 })).to.equal('1 … 4 5 6 … 20');
    await expect(await at({ page: 2, totalPages: 7 })).to.equal('1 2 3 4 5 6 7');
    await expect(await at({ page: 7, totalPages: 40, siblingCount: 2, boundaryCount: 2 })).to.equal(
      '1 2 … 5 6 7 8 9 … 39 40',
    );
    await expect(await at({ page: 6, totalPages: 20, siblingCount: 0 })).to.equal('1 … 6 … 20');
  });

  it('clamps the page, counts, and odd values', async () => {
    const at = async (attrs: Record<string, number>) => {
      const el = await fixture<MinnowPagination>(html`<minnow-pagination></minnow-pagination>`);
      Object.assign(el, attrs);
      await el.updateComplete;
      return [shownItems(el), nameOf(el.shadowRoot!.querySelector('[aria-current]'))].join(' | ');
    };
    await expect(await at({ page: 99, totalPages: 5 })).to.equal('1 2 3 4 5 | Page 5');
    await expect(await at({ page: -3, totalPages: 5 })).to.equal('1 2 3 4 5 | Page 1');
    await expect(await at({ page: 2.9, totalPages: 5.7 })).to.equal('1 2 3 4 5 | Page 2');
    await expect(await at({ page: NaN, totalPages: 5 })).to.equal('1 2 3 4 5 | Page 1');
    // Sibling count above 5 and boundary count below 1 are clamped.
    await expect(
      await at({ page: 30, totalPages: 60, siblingCount: 9, boundaryCount: 0 }),
    ).to.equal('1 … 25 26 27 28 29 30 31 32 33 34 35 … 60 | Page 30');
    // The property keeps what was set.
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="99" total-pages="5"></minnow-pagination>`,
    );
    await expect(el.page).to.equal(99);
  });

  it('every range has the fixed count, no duplicates, and its required pages', async () => {
    const el = await fixture<MinnowPagination>(html`<minnow-pagination></minnow-pagination>`);
    let failures = 0;
    for (const [boundaryCount, siblingCount] of [
      [1, 1],
      [1, 0],
      [2, 2],
    ] as const) {
      for (let totalPages = 2; totalPages <= 24; totalPages += 1) {
        for (let page = 1; page <= totalPages; page += 1) {
          Object.assign(el, { page, totalPages, siblingCount, boundaryCount });
          await el.updateComplete;
          const items = shownItems(el).split(' ');
          const numbers = items.filter((i) => i !== '…').map(Number);
          const required = [page];
          for (let k = 1; k <= siblingCount; k += 1) required.push(page - k, page + k);
          for (let k = 0; k < boundaryCount; k += 1) required.push(1 + k, totalPages - k);
          const ok =
            items.length === Math.min(totalPages, 2 * boundaryCount + 2 * siblingCount + 3) &&
            numbers.every((n, i) => i === 0 || n > numbers[i - 1]) &&
            required.filter((n) => n >= 1 && n <= totalPages).every((n) => numbers.includes(n)) &&
            items.every((x, i) => x !== '…' || Number(items[i + 1]) - Number(items[i - 1]) >= 3) &&
            items.every(
              (x, i) =>
                i === 0 ||
                x === '…' ||
                items[i - 1] === '…' ||
                Number(x) === Number(items[i - 1]) + 1,
            );
          if (!ok) failures += 1;
        }
      }
    }
    await expect(failures).to.equal(0);
  });

  it('formats numbers in the language of the page', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination lang="ar-EG" page="3" total-pages="12"></minnow-pagination>`,
    );
    const arabic = new Intl.NumberFormat('ar-EG').format(12);
    await expect(shownItems(el).endsWith(arabic)).to.equal(true);
  });

  it('shows the summary only in the compact layout', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="inline-size: 40rem">
        <minnow-pagination page="3" total-pages="20"></minnow-pagination>
      </div>`,
    );
    const el = wrapper.querySelector('minnow-pagination')!;
    await el.updateComplete;
    const summary = part(el, 'summary')!;
    await expect(summary.textContent).to.equal('Page 3 of 20');
    await expect(getComputedStyle(summary).display).to.equal('none');
    await expect(getComputedStyle(part(el, 'list')!).display).to.equal('flex');

    el.compact = true;
    await el.updateComplete;
    await expect(getComputedStyle(summary).display).to.not.equal('none');
    await expect(getComputedStyle(part(el, 'list')!).display).to.equal('none');

    // Below 33rem the compact layout is used without the attribute (amendments V1, S1).
    el.compact = false;
    wrapper.style.inlineSize = '20rem';
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await expect(getComputedStyle(summary).display).to.not.equal('none');
    await expect(getComputedStyle(part(el, 'list')!).display).to.equal('none');

    el.summaryFormatter = (page, total) => `${page}/${total}`;
    await el.updateComplete;
    await expect(part(el, 'summary')!.textContent).to.equal('3/20');
    await expect(part(el, 'summary')!.hasAttribute('dir')).to.equal(false);
  });

  it('renders an empty polite status in button mode only', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const status = part(el, 'status')!;
    await expect(status.getAttribute('role')).to.equal('status');
    await expect(status.textContent).to.equal('');
    el.href = '?p={page}';
    await el.updateComplete;
    await expect(part(el, 'status')).to.equal(null);
  });

  it('warns once when href has no {page}', async () => {
    const warn = console.warn;
    const messages: string[] = [];
    console.warn = (m: string) => messages.push(m);
    try {
      await fixture(html`<minnow-pagination total-pages="3" href="/results"></minnow-pagination>`);
      await fixture(html`<minnow-pagination total-pages="3" href="/other"></minnow-pagination>`);
    } finally {
      console.warn = warn;
    }
    await expect(messages.filter((m) => m.includes('{page}')).length).to.equal(1);
  });

  it('passes axe in each state', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <minnow-pagination page="1" total-pages="20"></minnow-pagination>
        <minnow-pagination
          label="Middle"
          page="10"
          total-pages="20"
          href="?p={page}"
        ></minnow-pagination>
        <minnow-pagination label="End" page="20" total-pages="20"></minnow-pagination>
        <minnow-pagination label="Short" page="2" total-pages="3"></minnow-pagination>
        <minnow-pagination label="Compact" compact page="4" total-pages="9"></minnow-pagination>
        <div style="inline-size: 18rem">
          <minnow-pagination
            label="Narrow"
            page="4"
            total-pages="9"
            href="?p={page}"
          ></minnow-pagination>
        </div>
        <div dir="rtl" lang="ar">
          <minnow-pagination label="ترقيم الصفحات" page="4" total-pages="9"></minnow-pagination>
        </div>
      </div>`,
    );
    for (const p of wrapper.querySelectorAll('minnow-pagination')) await p.updateComplete;
    await expect(wrapper).to.be.accessible();
  });
});

const frames = () =>
  new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/** The name of a pagination's control by its visible text or name. */
const control = (el: MinnowPagination, name: string) =>
  [...el.shadowRoot!.querySelectorAll<HTMLElement>('a, button')].find((c) => nameOf(c) === name);

/** Records `minnow-before-select` and `minnow-select` as "type:page:previousPage:href". */
function record(el: MinnowPagination) {
  const log: string[] = [];
  for (const type of ['minnow-before-select', 'minnow-select']) {
    el.addEventListener(type, (e) => {
      const { page, previousPage, href } = (
        e as unknown as CustomEvent<MinnowPaginationSelectEventDetail>
      ).detail;
      log.push(`${type.replace('minnow-', '')}:${page}:${previousPage}:${href ?? '-'}`);
    });
  }
  return log;
}

/** What has focus: a pagination control's name, else the element's id. */
const focusedName = () => {
  const active = document.activeElement;
  if (!active || active === document.body) return 'body';
  if (active instanceof MinnowPagination) return nameOf(active.shadowRoot!.activeElement);
  return active?.id || active?.textContent?.trim() || active?.localName || '';
};

describe('minnow-pagination (keyboard and focus)', () => {
  it('Tab and Shift + Tab move as through the same native controls', async () => {
    for (const href of [undefined, '#p{page}']) {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <button id="a">a</button>
          <minnow-pagination page="2" total-pages="3" href=${href ?? ''}></minnow-pagination>
          <button id="b">b</button>
          <nav>
            ${
              href
                ? html`<a href="#p1">Previous page</a>
                    <ul>
                      <li><a href="#p1">Page 1</a></li>
                      <li><a href="#p2" aria-current="page">Page 2</a></li>
                      <li><a href="#p3">Page 3</a></li>
                    </ul>
                    <a href="#p3">Next page</a>`
                : html`<button>Previous page</button>
                    <ul>
                      <li><button>Page 1</button></li>
                      <li><button aria-current="page">Page 2</button></li>
                      <li><button>Page 3</button></li>
                    </ul>
                    <button>Next page</button>`
            }
          </nav>
          <button id="c">c</button>
        </div>`,
      );
      const el = wrapper.querySelector('minnow-pagination')!;
      if (!href) el.href = undefined;
      await el.updateComplete;
      // Each run starts on the element before the controls and ends on the one after; the names
      // of those two differ between the runs, so they are replaced with START and END.
      const walk = async (start: string, end: string, key: string) => {
        wrapper.querySelector<HTMLElement>(`#${start}`)!.focus();
        const seen: string[] = [];
        for (let i = 0; i < 6; i += 1) {
          await sendKeys({ press: key });
          const name = focusedName();
          seen.push(name === start ? 'START' : name === end ? 'END' : name);
        }
        return seen.join();
      };
      await expect(await walk('a', 'b', 'Tab')).to.equal(await walk('b', 'c', 'Tab'));
      await expect(await walk('b', 'a', 'Shift+Tab')).to.equal(await walk('c', 'b', 'Shift+Tab'));
    }
  });

  it('Enter on a page button chooses it: before-select, the change, then select', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const log = record(el);
    el.addEventListener('minnow-select', () =>
      log.push(`rendered:${nameOf(el.shadowRoot!.querySelector('[aria-current]'))}`),
    );
    const page4 = control(el, 'Page 4')!;
    page4.focus();
    await sendKeys({ press: 'Enter' });
    await expect(el.page).to.equal(4);
    await expect(log.join()).to.equal('before-select:4:3:-,select:4:3:-,rendered:Page 4');
    // The same element, still focused, now current.
    await expect(el.shadowRoot!.activeElement === page4).to.equal(true);
    await expect(page4.getAttribute('aria-current')).to.equal('page');
  });

  it('Space on a page button chooses it', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const log = record(el);
    control(el, 'Next page')!.focus();
    await sendKeys({ press: 'Space' });
    await expect(el.page).to.equal(4);
    await expect(log.join()).to.equal('before-select:4:3:-,select:4:3:-');
    await expect(focusedName()).to.equal('Next page');
  });

  it('Enter on a link: select, then the browser follows it; cancelling stops it', async () => {
    const start = location.hash;
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination
        page="3"
        total-pages="20"
        href="#pagination-{page}"
      ></minnow-pagination>`,
    );
    const log = record(el);
    try {
      control(el, 'Page 4')!.focus();
      await sendKeys({ press: 'Enter' });
      await frames();
      await expect(log.join()).to.equal('before-select:4:3:#pagination-4,select:4:3:#pagination-4');
      await expect(location.hash).to.equal('#pagination-4');
      // Link mode doesn't change `page`: the next page load does.
      await expect(el.page).to.equal(3);

      log.length = 0;
      el.addEventListener('minnow-before-select', (e) => e.preventDefault(), { once: true });
      control(el, 'Next page')!.focus();
      await sendKeys({ press: 'Enter' });
      await frames();
      await expect(log.join()).to.equal('before-select:4:3:#pagination-4');
      await expect(location.hash).to.equal('#pagination-4');
    } finally {
      history.replaceState(null, '', start || location.pathname + location.search);
    }
  });

  it('cancelling before-select in button mode keeps the page', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const log = record(el);
    el.addEventListener('minnow-before-select', (e) => e.preventDefault());
    control(el, 'Previous page')!.click();
    await el.updateComplete;
    await expect(el.page).to.equal(3);
    await expect(log.join()).to.equal('before-select:2:3:-');
  });

  it('chooses nothing for the current page, a cancelled click, or a modified click', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const log = record(el);
    control(el, 'Page 3')!.click();

    const cancel = (e: Event) => e.preventDefault();
    el.addEventListener('click', cancel);
    control(el, 'Page 4')!.click();
    el.removeEventListener('click', cancel);

    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
      { button: 1 },
    ]) {
      control(el, 'Page 4')!.dispatchEvent(
        new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, ...init }),
      );
    }
    await new Promise((r) => setTimeout(r, 10));
    await expect(log.join()).to.equal('');
    await expect(el.page).to.equal(3);
  });

  it('a click whose propagation a page stopped still chooses, after dispatch', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const log = record(el);
    el.addEventListener('click', (e) => e.stopPropagation());
    control(el, 'Page 5')!.click();
    await new Promise((r) => setTimeout(r, 10));
    await expect(el.page).to.equal(5);
    await expect(log.join()).to.equal('before-select:5:3:-,select:5:3:-');
  });

  it('page listeners see the click before anything changes', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const log = record(el);
    el.addEventListener('click', () => log.push(`click:${el.page}`));
    control(el, 'Page 4')!.click();
    await expect(log.join()).to.equal('click:3,before-select:4:3:-,select:4:3:-');
  });

  it('fires nothing when page is set in code', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const log = record(el);
    el.page = 7;
    await el.updateComplete;
    await expect(log.join()).to.equal('');
  });

  it('announces "Page n of total" a frame after a user change, not after code', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const status = () => part(el, 'status')!.textContent;
    control(el, 'Page 4')!.click();
    await el.updateComplete;
    await expect(status()).to.equal('');
    await frames();
    await expect(status()).to.equal('Page 4 of 20');

    // The same text again: emptied, then filled.
    el.addEventListener('minnow-select', () => (el.page = 4), { once: true });
    control(el, 'Page 5')!.click();
    await el.updateComplete;
    await expect(status()).to.equal('');
    await frames();
    await expect(status()).to.equal('Page 4 of 20');

    // A page set in code clears a stale status and announces nothing.
    el.page = 9;
    await el.updateComplete;
    await frames();
    await expect(status()).to.equal('');

    el.summaryFormatter = (page, total) => `Results page ${page} of ${total}`;
    control(el, 'Next page')!.click();
    await frames();
    await expect(status()).to.equal('Results page 10 of 20');
  });

  it('quiet announces nothing', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination quiet page="3" total-pages="20"></minnow-pagination>`,
    );
    const log = record(el);
    control(el, 'Next page')!.click();
    await frames();
    await expect(log.length).to.equal(2);
    await expect(part(el, 'status')!.textContent).to.equal('');
  });

  it('moves focus to the current page when Next or Previous stops being a control', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="19" total-pages="20"></minnow-pagination>`,
    );
    control(el, 'Next page')!.focus();
    await sendKeys({ press: 'Enter' });
    await el.updateComplete;
    await expect(el.page).to.equal(20);
    await expect(part(el, 'next')!.localName).to.equal('span');
    await expect(focusedName()).to.equal('Page 20');

    el.page = 2;
    await el.updateComplete;
    control(el, 'Previous page')!.focus();
    await sendKeys({ press: 'Enter' });
    await el.updateComplete;
    await expect(focusedName()).to.equal('Page 1');
  });

  it('moves focus to the current page when the focused page leaves the range', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="1" total-pages="20"></minnow-pagination>`,
    );
    control(el, 'Page 5')!.focus();
    el.page = 12; // code, as a router would after cancelling the link
    await el.updateComplete;
    await expect(control(el, 'Page 5')).to.equal(undefined);
    await expect(focusedName()).to.equal('Page 12');
  });

  it('keeps focus on a page that stays in the range, and takes none when it had none', async () => {
    const el = await fixture<MinnowPagination>(
      html`<div>
        <button id="outside">outside</button
        ><minnow-pagination page="4" total-pages="20"></minnow-pagination>
      </div>`,
    ).then((w) => w.querySelector('minnow-pagination')!);
    const page5 = control(el, 'Page 5')!;
    page5.focus();
    page5.click();
    await el.updateComplete;
    await expect(el.page).to.equal(5);
    await expect(el.shadowRoot!.activeElement === page5).to.equal(true);

    document.getElementById('outside')!.focus();
    el.page = 15;
    await el.updateComplete;
    await expect(focusedName()).to.equal('outside');
  });

  it("isn't focusable itself", async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="4" total-pages="20"></minnow-pagination>`,
    );
    el.focus();
    await expect(document.activeElement === el).to.equal(false);
  });
});

describe('minnow-pagination (styling)', () => {
  // Keeps one instance connected for the whole block, so WebKit re-evaluates the component's
  // media queries when they're emulated (CLAUDE.md section 5, shadow stylesheet media).
  let keeper: HTMLElement;

  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
    keeper = document.createElement('minnow-pagination');
    keeper.setAttribute('total-pages', '3');
    document.body.append(keeper);
  });

  after(() => keeper.remove());

  afterEach(async () => {
    document.documentElement.removeAttribute('data-minnow-theme');
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  function luminance(color: string): number {
    const [r, g, b] = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
      const x = Number(v) / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrast(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  /** The page's background where the row sits. */
  const surface = () => getComputedStyle(document.body).backgroundColor;

  const styled = async (markup: ReturnType<typeof html>) => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div
        style="line-height: 2; font-family: system-ui; --minnow-pagination-motion-duration: 0s"
      >
        ${markup}
      </div>`,
    );
    const el = wrapper.querySelector('minnow-pagination')!;
    await el.updateComplete;
    return { wrapper, el };
  };

  it('draws every item at least 40px square under a tall page line height', async () => {
    const { el } = await styled(
      html`<minnow-pagination page="10" total-pages="20"></minnow-pagination>`,
    );
    const items = el.shadowRoot!.querySelectorAll(
      '[part~="page"], [part~="ellipsis"], [part="previous"], [part="next"]',
    );
    for (const item of items) {
      const box = item.getBoundingClientRect();
      await expect(box.height).to.equal(40);
      await expect(box.width >= 40).to.equal(true);
    }
    const page = getComputedStyle(part(el, 'page')!);
    await expect(page.lineHeight).to.equal('20px');
    await expect(page.fontVariantNumeric).to.equal('tabular-nums');
  });

  it('keeps a placeholder the same size as the control it stands for', async () => {
    const { el } = await styled(
      html`<minnow-pagination page="1" total-pages="3"></minnow-pagination>`,
    );
    const placeholder = part(el, 'previous')!.getBoundingClientRect();
    el.page = 2;
    await el.updateComplete;
    const control = part(el, 'previous')!.getBoundingClientRect();
    await expect(Math.round(placeholder.width)).to.equal(Math.round(control.width));
    await expect(Math.round(placeholder.height)).to.equal(Math.round(control.height));
  });

  it('meets contrast for pages, the current page, the ellipsis, and the summary', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.dataset.minnowTheme = theme;
      document.body.style.backgroundColor = 'var(--minnow-color-surface)';
      const { el } = await styled(
        html`<minnow-pagination page="10" total-pages="20"></minnow-pagination>`,
      );
      const page = getComputedStyle(part(el, 'page')!);
      const current = getComputedStyle(part(el, 'current')!);
      const ellipsis = getComputedStyle(part(el, 'ellipsis')!);
      const summary = getComputedStyle(part(el, 'summary')!);
      await expect(contrast(page.color, surface()) >= 4.5).to.equal(true);
      await expect(contrast(current.color, current.backgroundColor) >= 4.5).to.equal(true);
      // The current page's fill is a shape against the page (WCAG 1.4.11).
      await expect(contrast(current.backgroundColor, surface()) >= 3).to.equal(true);
      await expect(contrast(ellipsis.color, surface()) >= 4.5).to.equal(true);
      await expect(contrast(summary.color, surface()) >= 4.5).to.equal(true);
      // More than colour: weight and an edge.
      await expect(Number(current.fontWeight) > Number(page.fontWeight)).to.equal(true);
      await expect(current.borderInlineStartStyle).to.equal('solid');
      document.body.style.removeProperty('background-color');
    }
  });

  it('draws a 3:1 focus ring outside the item on keyboard focus only', async () => {
    const { wrapper, el } = await styled(
      html`<button id="before">before</button
        ><minnow-pagination page="10" total-pages="20"></minnow-pagination>`,
    );
    document.documentElement.dataset.minnowTheme = 'light';
    // Keyboard: a real Tab from a temporary element onto a page.
    const page = control(el, 'Page 9')!;
    page.tabIndex = 0;
    const start = document.createElement('button');
    page.parentElement!.insertBefore(start, page);
    start.focus();
    await sendKeys({ press: 'Tab' });
    start.remove();
    page.removeAttribute('tabindex');
    if (el.shadowRoot!.activeElement === page) {
      const ring = getComputedStyle(page);
      await expect(ring.outlineStyle).to.equal('solid');
      await expect(parseFloat(ring.outlineWidth) >= 2).to.equal(true);
      await expect(parseFloat(ring.outlineOffset) >= 1).to.equal(true);
      await expect(contrast(ring.outlineColor, surface()) >= 3).to.equal(true);
    }
    // Pointer: no ring.
    const next = control(el, 'Next page')!;
    const box = next.getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)],
    });
    await frames();
    const focused = el.shadowRoot!.activeElement as HTMLElement | null;
    if (focused) await expect(getComputedStyle(focused).outlineStyle).to.equal('none');
    await sendMouse({ type: 'move', position: [0, 0] });
    wrapper.remove();
  });

  it('fills a hovered page and the hovered current page', async () => {
    const { el } = await styled(
      html`<minnow-pagination page="10" total-pages="20"></minnow-pagination>`,
    );
    const hover = async (target: Element) => {
      const box = target.getBoundingClientRect();
      await sendMouse({
        type: 'move',
        position: [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)],
      });
      await frames();
      return getComputedStyle(target).backgroundColor;
    };
    const page = control(el, 'Page 9')!;
    const current = part(el, 'current')!;
    const restPage = getComputedStyle(page).backgroundColor;
    const restCurrent = getComputedStyle(current).backgroundColor;
    if (matchMedia('(hover: hover)').matches) {
      await expect((await hover(page)) === restPage).to.equal(false);
      await expect((await hover(current)) === restCurrent).to.equal(false);
    }
    await sendMouse({ type: 'move', position: [0, 0] });
  });

  it('mirrors the chevrons in right-to-left', async () => {
    const { el } = await styled(
      html`<div dir="rtl"><minnow-pagination page="2" total-pages="3"></minnow-pagination></div>`,
    );
    for (const icon of el.shadowRoot!.querySelectorAll('[part="icon"]')) {
      await expect(getComputedStyle(icon).transform).to.equal('matrix(-1, 0, 0, 1, 0, 0)');
    }
    // Previous sits at the inline start, the right edge.
    const previous = part(el, 'previous')!.getBoundingClientRect();
    const next = part(el, 'next')!.getBoundingClientRect();
    await expect(previous.left > next.left).to.equal(true);
  });

  it('eases colours over the motion token, and not at all under reduced motion', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><minnow-pagination page="2" total-pages="3"></minnow-pagination></div>`,
    );
    const el = wrapper.querySelector('minnow-pagination')!;
    await el.updateComplete;
    const duration = () => getComputedStyle(part(el, 'page')!).transitionDuration;
    await expect(duration()).to.equal('0.12s');
    await emulateMedia({ reducedMotion: 'reduce' });
    await frames();
    await expect(duration()).to.equal('0s');
  });

  it('uses system colours in forced colors', async () => {
    const { el } = await styled(
      html`<minnow-pagination page="2" total-pages="3"></minnow-pagination>`,
    );
    const support = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!support || !matchMedia('(forced-colors: active)').matches) return;
    await frames();
    const tokens = getComputedStyle(el);
    await expect(tokens.getPropertyValue('--minnow-pagination-current-bg').trim()).to.equal(
      'Highlight',
    );
    await expect(tokens.getPropertyValue('--minnow-pagination-item-color').trim()).to.equal(
      'ButtonText',
    );
    await expect(tokens.getPropertyValue('--minnow-pagination-focus-ring-color').trim()).to.equal(
      'CanvasText',
    );
    if (CSS.supports('forced-color-adjust', 'none')) {
      await expect(getComputedStyle(part(el, 'current')!).forcedColorAdjust).to.equal('none');
    }
    el.href = '?p={page}';
    await el.updateComplete;
    await expect(
      getComputedStyle(el).getPropertyValue('--minnow-pagination-item-color').trim(),
    ).to.equal('LinkText');
  });

  it('switches to the compact layout below 33rem, and keeps a minimum width', async () => {
    const { wrapper, el } = await styled(
      html`<div style="inline-size: 33rem">
        <minnow-pagination page="3" total-pages="9"></minnow-pagination>
      </div>`,
    );
    const compact = () => getComputedStyle(part(el, 'list')!).display === 'none';
    await expect(compact()).to.equal(false);
    // A row of three-digit pages fits on one line at the breakpoint (amendment S1).
    el.page = 998;
    el.totalPages = 999;
    await el.updateComplete;
    await expect(Math.round(part(el, 'base')!.getBoundingClientRect().height)).to.equal(40);
    el.page = 3;
    el.totalPages = 9;
    await el.updateComplete;
    (wrapper.firstElementChild as HTMLElement).style.inlineSize = 'calc(33rem - 1px)';
    await frames();
    await expect(compact()).to.equal(true);
    // In a shrink-to-fit parent the host keeps --minnow-size-pagination (20rem, amendment S2),
    // wide enough for the compact row on one line.
    const column = await fixture<HTMLDivElement>(
      html`<div style="display: flex; flex-direction: column; align-items: center">
        <minnow-pagination page="3" total-pages="9"></minnow-pagination>
      </div>`,
    );
    const centred = column.querySelector('minnow-pagination')!;
    await centred.updateComplete;
    await expect(Math.round(centred.getBoundingClientRect().width)).to.equal(320);
    await expect(Math.round(part(centred, 'base')!.getBoundingClientRect().height)).to.equal(40);
    // The summary's colour token (amendment S3).
    centred.style.setProperty('--minnow-pagination-summary-color', 'rgb(1, 2, 3)');
    await expect(getComputedStyle(part(centred, 'summary')!).color).to.equal('rgb(1, 2, 3)');
    // No horizontal overflow at 320px.
    const phone = await fixture<HTMLDivElement>(
      html`<div style="inline-size: 320px">
        <minnow-pagination page="1500" total-pages="3000"></minnow-pagination>
      </div>`,
    );
    const small = phone.querySelector('minnow-pagination')!;
    await small.updateComplete;
    await expect(Math.ceil(small.scrollWidth) <= Math.ceil(small.clientWidth)).to.equal(true);
  });

  it('passes axe in both themes', async function () {
    this.timeout(8000);
    for (const theme of ['light', 'dark']) {
      document.documentElement.dataset.minnowTheme = theme;
      const { wrapper } = await styled(
        html`<div style="background: var(--minnow-color-surface)">
          <minnow-pagination page="10" total-pages="20"></minnow-pagination>
          <minnow-pagination
            label="Links"
            page="1"
            total-pages="20"
            href="?p={page}"
          ></minnow-pagination>
          <minnow-pagination label="Compact" compact page="4" total-pages="9"></minnow-pagination>
        </div>`,
      );
      await expect(wrapper).to.be.accessible();
    }
  });
});

describe('minnow-pagination (API coverage)', () => {
  it('exposes every documented part', async () => {
    const button = await fixture<MinnowPagination>(
      html`<minnow-pagination page="10" total-pages="20"></minnow-pagination>`,
    );
    const names = (el: MinnowPagination) =>
      new Set(
        [...el.shadowRoot!.querySelectorAll('[part]')].flatMap((e) =>
          e.getAttribute('part')!.split(' '),
        ),
      );
    const found = names(button);
    for (const name of [
      'base',
      'list',
      'item',
      'page',
      'current',
      'ellipsis',
      'previous',
      'next',
      'icon',
      'summary',
      'status',
    ]) {
      await expect(found.has(name), name).to.equal(true);
    }
    // No undocumented parts.
    await expect(found.size).to.equal(11);
  });

  it('can be styled from outside through ::part()', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <style>
          .themed::part(page) {
            text-decoration-line: underline;
          }
          .themed::part(page current) {
            outline: 3px solid rgb(9, 8, 7);
          }
          .themed::part(ellipsis) {
            letter-spacing: 3px;
          }
        </style>
        <minnow-pagination class="themed" page="10" total-pages="20"></minnow-pagination>
      </div>`,
    );
    const el = wrapper.querySelector('minnow-pagination')!;
    await el.updateComplete;
    await expect(getComputedStyle(control(el, 'Page 9')!).textDecorationLine).to.equal('underline');
    await expect(getComputedStyle(part(el, 'current')!).outlineColor).to.equal('rgb(9, 8, 7)');
    await expect(getComputedStyle(part(el, 'ellipsis')!).letterSpacing).to.equal('3px');
  });

  it('applies every documented custom property', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div
        style="
        --minnow-pagination-gap: 7px;
        --minnow-pagination-item-size: 44px;
        --minnow-pagination-item-padding-inline: 11px;
        --minnow-pagination-item-radius: 3px;
        --minnow-pagination-item-color: rgb(1, 1, 1);
        --minnow-pagination-item-bg: rgb(2, 2, 2);
        --minnow-pagination-current-bg: rgb(3, 3, 3);
        --minnow-pagination-current-color: rgb(4, 4, 4);
        --minnow-pagination-current-border-color: rgb(5, 5, 5);
        --minnow-pagination-current-font-weight: 800;
        --minnow-pagination-ellipsis-color: rgb(6, 6, 6);
        --minnow-pagination-summary-font-size: 19px;
        --minnow-pagination-line-height: 23px;
        --minnow-pagination-font-weight: 300;
        --minnow-pagination-motion-duration: 0.3s;
        --minnow-pagination-focus-ring-color: rgb(7, 7, 7);
        --minnow-pagination-focus-ring-width: 5px;
        --minnow-pagination-focus-ring-offset: 6px;
      "
      >
        <minnow-pagination page="10" total-pages="20"></minnow-pagination>
        <minnow-pagination compact page="10" total-pages="20"></minnow-pagination>
      </div>`,
    );
    const [el, compact] = [...wrapper.querySelectorAll('minnow-pagination')];
    await el.updateComplete;
    await compact.updateComplete;
    const page = getComputedStyle(control(el, 'Page 9')!);
    const current = getComputedStyle(part(el, 'current')!);
    await expect(getComputedStyle(part(el, 'base')!).columnGap).to.equal('7px');
    await expect(getComputedStyle(part(el, 'list')!).columnGap).to.equal('7px');
    await expect(page.minBlockSize).to.equal('44px');
    await expect(page.minInlineSize).to.equal('44px');
    await expect(page.paddingInlineStart).to.equal('11px');
    await expect(page.borderStartStartRadius).to.equal('3px');
    await expect(page.color).to.equal('rgb(1, 1, 1)');
    await expect(page.backgroundColor).to.equal('rgb(2, 2, 2)');
    await expect(page.lineHeight).to.equal('23px');
    await expect(page.fontWeight).to.equal('300');
    await expect(page.transitionDuration.split(',')[0].trim()).to.equal('0.3s');
    await expect(current.backgroundColor).to.equal('rgb(3, 3, 3)');
    await expect(current.color).to.equal('rgb(4, 4, 4)');
    await expect(current.borderInlineStartColor).to.equal('rgb(5, 5, 5)');
    await expect(current.fontWeight).to.equal('800');
    await expect(getComputedStyle(part(el, 'ellipsis')!).color).to.equal('rgb(6, 6, 6)');
    await expect(getComputedStyle(part(compact, 'summary')!).fontSize).to.equal('19px');

    // The focus ring tokens, on keyboard focus (a real Tab from a temporary element).
    const target = control(el, 'Page 9')!;
    target.tabIndex = 0;
    const start = document.createElement('button');
    target.parentElement!.insertBefore(start, target);
    start.focus();
    await sendKeys({ press: 'Tab' });
    start.remove();
    target.removeAttribute('tabindex');
    await expect(el.shadowRoot!.activeElement === target).to.equal(true);
    const ring = getComputedStyle(target);
    await expect(ring.outlineColor).to.equal('rgb(7, 7, 7)');
    await expect(ring.outlineWidth).to.equal('5px');
    await expect(ring.outlineOffset).to.equal('6px');
  });

  it('applies the hover and pressed custom properties', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div
        style="
        --minnow-pagination-item-bg-hover: rgb(11, 11, 11);
        --minnow-pagination-current-bg-hover: rgb(12, 12, 12);
        --minnow-pagination-current-bg-pressed: rgb(13, 13, 13);
        --minnow-pagination-motion-duration: 0s;
        --minnow-pagination-item-size: 40px;
      "
      >
        <minnow-pagination page="10" total-pages="20"></minnow-pagination>
      </div>`,
    );
    const el = wrapper.querySelector('minnow-pagination')!;
    await el.updateComplete;
    const centre = (e: Element): [number, number] => {
      const box = e.getBoundingClientRect();
      return [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    };
    const page = control(el, 'Page 9')!;
    const current = part(el, 'current')!;
    try {
      if (matchMedia('(hover: hover)').matches) {
        await sendMouse({ type: 'move', position: centre(page) });
        await frames();
        await expect(getComputedStyle(page).backgroundColor).to.equal('rgb(11, 11, 11)');
        await sendMouse({ type: 'move', position: centre(current) });
        await frames();
        await expect(getComputedStyle(current).backgroundColor).to.equal('rgb(12, 12, 12)');
      }
      // Pressing the current page chooses nothing, so it is safe to press and release.
      await sendMouse({ type: 'move', position: centre(current) });
      await sendMouse({ type: 'down' });
      await frames();
      await expect(getComputedStyle(current).backgroundColor).to.equal('rgb(13, 13, 13)');
    } finally {
      await sendMouse({ type: 'up' });
      await sendMouse({ type: 'move', position: [0, 0] });
    }
    await expect(el.page).to.equal(10);
  });

  it('keeps --minnow-pagination-min-inline-size in a shrink-to-fit parent', async () => {
    const column = await fixture<HTMLDivElement>(
      html`<div
        style="display: flex; flex-direction: column; align-items: center; inline-size: 600px"
      >
        <minnow-pagination
          style="--minnow-pagination-min-inline-size: 300px"
          page="3"
          total-pages="9"
        ></minnow-pagination>
        <minnow-pagination
          style="--minnow-pagination-min-inline-size: 900px"
          page="3"
          total-pages="9"
        ></minnow-pagination>
      </div>`,
    );
    const [narrow, wide] = [...column.querySelectorAll('minnow-pagination')];
    await narrow.updateComplete;
    await expect(Math.round(narrow.getBoundingClientRect().width)).to.equal(300);
    // Never wider than its container.
    await expect(Math.round(wide.getBoundingClientRect().width)).to.equal(600);
  });

  it('fires both events bubbling and composed; only before-select is cancelable', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    const seen: string[] = [];
    for (const type of ['minnow-before-select', 'minnow-select']) {
      document.addEventListener(
        type,
        (e) =>
          seen.push(
            `${type}:${e.bubbles}:${e.composed}:${e.cancelable}:${e instanceof CustomEvent}`,
          ),
        { once: true },
      );
    }
    control(el, 'Page 4')!.click();
    await expect(seen.join()).to.equal(
      'minnow-before-select:true:true:true:true,minnow-select:true:true:false:true',
    );
  });

  it('hides the author’s fallback children once defined', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20">
        <a href="?p=2">Previous</a>
        <a href="?p=4">Next</a>
      </minnow-pagination>`,
    );
    for (const a of el.querySelectorAll('a')) {
      await expect(a.getClientRects().length).to.equal(0);
    }
    await expect(el.shadowRoot!.querySelector('slot')).to.equal(null);
  });

  it('leaves the landmark unnamed when label is empty', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination label="" page="3" total-pages="20"></minnow-pagination>`,
    );
    await expect(part(el, 'base')!.hasAttribute('aria-label')).to.equal(false);
  });

  it('lets hrefFormatter win over href', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination
        href="?p={page}"
        .hrefFormatter=${(page: number) => `/archive/${page}/`}
        page="3"
        total-pages="20"
      ></minnow-pagination>`,
    );
    await expect(control(el, 'Page 4')!.getAttribute('href')).to.equal('/archive/4/');
  });

  it('Space on a link chooses nothing (links don’t take Space)', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20" href="#space-{page}"></minnow-pagination>`,
    );
    const log = record(el);
    const before = location.hash;
    control(el, 'Page 4')!.focus();
    await sendKeys({ press: 'Space' });
    await frames();
    await expect(log.join()).to.equal('');
    await expect(location.hash).to.equal(before);
  });

  it('moves focus to the current page when the mode changes under it', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    control(el, 'Page 4')!.focus();
    el.href = '?p={page}';
    await el.updateComplete;
    await expect(el.shadowRoot!.activeElement?.localName).to.equal('a');
    await expect(focusedName()).to.equal('Page 3');
  });

  it('drops a pending status when disconnected', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    control(el, 'Page 4')!.click();
    const parent = el.parentElement!;
    el.remove();
    await frames();
    parent.append(el);
    await el.updateComplete;
    await frames();
    await expect(part(el, 'status')!.textContent).to.equal('');
  });

  it('keeps the host free of role and aria-* through user changes', async () => {
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination page="3" total-pages="20"></minnow-pagination>`,
    );
    control(el, 'Next page')!.click();
    el.compact = true;
    el.href = '?p={page}';
    await el.updateComplete;
    await expect(hostAria(el)).to.equal('');
  });

  it('uses a registered translation, and the summary takes its direction', async () => {
    registerTranslation({
      $code: 'x-pg',
      $name: 'Test',
      pagination: 'Paginación',
      page: (page) => `Página ${page}`,
      previous: 'Anterior',
      next: 'Siguiente',
      previousPage: 'Página anterior',
      nextPage: 'Página siguiente',
      pageOf: (page, total) => `Página ${page} de ${total}`,
    });
    const el = await fixture<MinnowPagination>(
      html`<minnow-pagination lang="x-pg" page="3" total-pages="20"></minnow-pagination>`,
    );
    await expect(part(el, 'base')!.getAttribute('aria-label')).to.equal('Paginación');
    await expect(nameOf(control(el, 'Página 4'))).to.equal('Página 4');
    await expect(nameOf(part(el, 'previous'))).to.equal('Página anterior');
    await expect(
      part(el, 'next')!.querySelector('[aria-hidden="true"]:not(svg)')!.textContent,
    ).to.equal('Siguiente');
    await expect(part(el, 'summary')!.textContent).to.equal('Página 3 de 20');
    await expect(part(el, 'summary')!.getAttribute('dir')).to.equal('ltr');

    // A right-to-left translation's summary keeps its own order on any page.
    registerTranslation({ $code: 'ar', $name: 'العربية', pageOf: (p, t) => `الصفحة ${p} من ${t}` });
    const ar = await fixture<MinnowPagination>(
      html`<minnow-pagination lang="ar" page="3" total-pages="20"></minnow-pagination>`,
    );
    await expect(part(ar, 'summary')!.getAttribute('dir')).to.equal('rtl');
  });

  it('passes axe after a user change, with focus on the current page, and with the status filled', async () => {
    // Motion at 0s: axe measures a colour mid-fade otherwise (CLAUDE.md section 5, All (testing)).
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="--minnow-pagination-motion-duration: 0s">
        <minnow-pagination page="19" total-pages="20"></minnow-pagination>
        <minnow-pagination
          label="Siblings"
          sibling-count="2"
          boundary-count="2"
          page="12"
          total-pages="40"
        ></minnow-pagination>
        <minnow-pagination label="Two" page="1" total-pages="2"></minnow-pagination>
        <minnow-pagination label="Large" page="1500" total-pages="3000"></minnow-pagination>
      </div>`,
    );
    const el = wrapper.querySelector('minnow-pagination')!;
    control(el, 'Next page')!.focus();
    await sendKeys({ press: 'Enter' });
    await frames();
    await expect(part(el, 'status')!.textContent).to.equal('Page 20 of 20');
    await expect(focusedName()).to.equal('Page 20');
    await expect(wrapper).to.be.accessible();
  });
});
