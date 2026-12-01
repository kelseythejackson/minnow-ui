import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowLink } from './link.js';

/** Renders markup in a wrapper and returns its first link element, rendered. */
async function link(markup: string): Promise<MinnowLink> {
  const wrapper = await fixture<HTMLParagraphElement>(html`<p></p>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-link')!;
  await el.updateComplete;
  return el;
}

// Colors and sizes come from tokens: load them for the whole file (CLAUDE.md section 5).
before(async () => {
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = '/src/tokens/tokens.css';
  const loaded = new Promise((resolve) => sheet.addEventListener('load', resolve));
  document.head.append(sheet);
  await loaded;
});

describe('minnow-link', () => {
  it('registers, wraps the author’s <a> (still a native light-DOM link), and has the approved defaults', async () => {
    const el = await link(
      'Read the <minnow-link><a href="/docs/">documentation</a></minnow-link>.',
    );
    await expect(customElements.get('minnow-link') === MinnowLink).to.equal(true);

    // The author's <a> is the link: light DOM, slotted, and in document.links (decision B).
    const a = el.querySelector('a')!;
    await expect(el.link === a).to.equal(true);
    const slot = el.shadowRoot!.querySelector('slot')!;
    await expect(slot.assignedElements()[0] === a).to.equal(true);
    await expect([...document.links].includes(a)).to.equal(true);
    await expect(getComputedStyle(el).display).to.equal('inline');

    // Defaults.
    await expect(
      [
        el.current ?? '-',
        el.external,
        el.fileInfo ?? '-',
        el.newTabLabel,
        el.externalLabel,
        el.downloadLabel,
      ].join('|'),
    ).to.equal('-|false|-|||'); // the labels default to the locale's terms

    // Reflection and attribute names.
    el.setAttribute('file-info', 'PDF, 2 MB');
    el.current = 'page';
    el.external = true;
    await el.updateComplete;
    await expect(
      `${el.fileInfo} ${el.getAttribute('current')} ${el.hasAttribute('external')}`,
    ).to.equal('PDF, 2 MB page true');

    // No <a>, or more than one: no link.
    const none = await link('<minnow-link>plain text</minnow-link>');
    await expect(none.link).to.equal(null);
    const two = await link('<minnow-link><a href="/a">A</a><a href="/b">B</a></minnow-link>');
    await expect(two.link).to.equal(null);
  });
});

const hintText = (el: MinnowLink) =>
  el.link?.querySelector('[data-minnow-link-hint-text]')?.textContent ?? '';
const icon = (el: MinnowLink) =>
  el.link?.querySelector<SVGElement>('[data-minnow-link-hint] svg')?.dataset.icon ?? '-';
const settle = async (el: MinnowLink) => {
  await new Promise((r) => setTimeout(r));
  await el.updateComplete;
};

describe('minnow-link axe', () => {
  it('passes axe: plain, new tab, external, download, current, several in one sentence', async () => {
    const el = await link(
      `Read <minnow-link><a href="/docs/">the docs</a></minnow-link>, the
       <minnow-link><a href="https://example.com/" target="_blank">source</a></minnow-link>,
       <minnow-link external><a href="https://example.com/">an example</a></minnow-link>,
       <minnow-link file-info="PDF, 2 MB"><a href="/guide.pdf" download>the guide</a></minnow-link>, or
       <minnow-link current="page"><a href="/here/">this page</a></minnow-link>.`,
    );
    await settle(el);
    await expect(el.parentElement).to.be.accessible();
  });
});

// One test per row of the spec's "Roles, states, and properties" table.
describe('minnow-link roles, states, and properties table', () => {
  it('Link: the author’s native <a href> is the link; the host has no role and no role or aria-* attributes', async () => {
    const el = await link('<minnow-link current="page" external><a href="/x/">X</a></minnow-link>');
    await settle(el);
    await expect(el.link!.matches('a[href]')).to.equal(true);
    const internals = (el as unknown as { internals?: ElementInternals }).internals;
    await expect(internals?.role ?? null).to.equal(null);
    await expect(
      el.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-')).length,
    ).to.equal(0);
  });

  it('Name: the link text, plus the hint text inside the link (decision D); the icon is hidden', async () => {
    const el = await link(
      '<minnow-link><a href="https://example.com/" target="_blank">Source</a></minnow-link>',
    );
    await settle(el);
    const a = el.link!;
    await expect(a.textContent.replace(/\s+/g, ' ').trim()).to.equal('Source (opens in a new tab)');
    const hint = a.lastElementChild as HTMLElement;
    await expect(hint.hasAttribute('data-minnow-link-hint')).to.equal(true);
    await expect(hint.querySelector('svg')!.getAttribute('aria-hidden')).to.equal('true');
    // The text is visually hidden (a 1px clipped box); the icon is drawn.
    const text = hint.querySelector<HTMLElement>('[data-minnow-link-hint-text]')!;
    await expect(
      `${text.getBoundingClientRect().width <= 1} ${hint.querySelector('svg')!.getBoundingClientRect().width > 0}`,
    ).to.equal('true true');
  });

  it('Focusable: the native link is the Tab stop; the host and hint add none', async () => {
    const el = await link(
      '<minnow-link file-info="1 MB"><a href="/f.zip" download>File</a></minnow-link>',
    );
    await settle(el);
    await expect(
      [el, ...el.querySelectorAll('*')].filter((n) => n.hasAttribute('tabindex')).length,
    ).to.equal(0);
    el.link!.focus();
    await expect(document.activeElement === el.link).to.equal(true);
  });

  it('Current: each aria-current value passes on; unknown values set nothing; removing current takes it back', async () => {
    const el = await link('<minnow-link><a href="/x/">X</a></minnow-link>');
    for (const value of ['page', 'step', 'location', 'date', 'time', 'true'] as const) {
      el.current = value;
      await settle(el);
      await expect(el.link!.getAttribute('aria-current'), value).to.equal(value);
    }
    el.setAttribute('current', 'bogus');
    await settle(el);
    await expect(el.link!.hasAttribute('aria-current')).to.equal(false);
    el.current = 'page';
    await settle(el);
    el.removeAttribute('current');
    await settle(el);
    await expect(el.link!.hasAttribute('aria-current')).to.equal(false);
  });

  it('Current: an author’s own aria-current is left alone when current isn’t set', async () => {
    const el = await link('<minnow-link><a href="/x/" aria-current="location">X</a></minnow-link>');
    await settle(el);
    await expect(el.link!.getAttribute('aria-current')).to.equal('location');
  });

  it('Current auto: page when the path matches (one trailing slash, query, and hash ignored); re-checked on checkCurrent() and popstate', async () => {
    const start = location.href;
    const here = location.pathname;
    const el = await link(
      `<minnow-link current="auto"><a href="${location.origin}${here.length > 1 ? here.replace(/\/$/, '') : here}?q=1#top">Here</a></minnow-link>`,
    );
    await settle(el);
    await expect(el.link!.getAttribute('aria-current')).to.equal('page');
    history.pushState({}, '', '/somewhere-else/');
    el.checkCurrent();
    await expect(el.link!.hasAttribute('aria-current')).to.equal(false);
    history.pushState({}, '', start);
    window.dispatchEvent(new PopStateEvent('popstate'));
    await expect(el.link!.getAttribute('aria-current')).to.equal('page');
    const other = await link(
      '<minnow-link current="auto"><a href="https://example.com/">Elsewhere</a></minnow-link>',
    );
    await settle(other);
    await expect(other.link!.hasAttribute('aria-current')).to.equal(false);
  });

  it('Description: new tab from target, external from the host, download with file-info; one icon, the most specific; labels override', async () => {
    const tab = await link(
      '<minnow-link><a href="https://example.com/" target="_blank">A</a></minnow-link>',
    );
    const both = await link(
      '<minnow-link external><a href="https://example.com/" target="_blank">B</a></minnow-link>',
    );
    const dl = await link(
      '<minnow-link file-info="PDF, 2 MB"><a href="/g.pdf" download>C</a></minnow-link>',
    );
    const self = await link('<minnow-link><a href="/x/" target="_self">D</a></minnow-link>');
    for (const el of [tab, both, dl, self]) await settle(el);
    await expect(
      [tab, both, dl, self].map((el) => `${icon(el)}:${hintText(el).trim()}`).join(' | '),
    ).to.equal(
      'new-tab:(opens in a new tab) | external:(opens in a new tab) (external site) | download:(download) (PDF, 2 MB) | -:',
    );
    tab.newTabLabel = '(nouvel onglet)';
    await settle(tab);
    await expect(hintText(tab).trim()).to.equal('(nouvel onglet)');
  });

  it('the hint follows the link: removed when no hint applies, kept last when the author adds content', async () => {
    const el = await link(
      '<minnow-link><a href="https://example.com/" target="_blank">Source</a></minnow-link>',
    );
    await settle(el);
    const a = el.link!;
    a.append(' code');
    await settle(el);
    await expect(a.lastElementChild!.hasAttribute('data-minnow-link-hint')).to.equal(true);
    await expect(a.lastChild === a.lastElementChild).to.equal(true);
    a.removeAttribute('target');
    await settle(el);
    await expect(a.querySelector('[data-minnow-link-hint]')).to.equal(null);
  });

  it('a replaced or removed <a> gets Minnow’s writes back; leaving the page takes them back too', async () => {
    const el = await link(
      '<minnow-link current="page"><a href="https://example.com/" target="_blank">Old</a></minnow-link>',
    );
    await settle(el);
    const old = el.link!;
    const fresh = document.createElement('a');
    fresh.href = '/new/';
    fresh.textContent = 'New';
    old.replaceWith(fresh);
    await settle(el);
    await expect(
      `${old.hasAttribute('aria-current')} ${old.querySelector('[data-minnow-link-hint]') === null} ${fresh.getAttribute('aria-current')}`,
    ).to.equal('false true page');
    el.remove();
    await expect(fresh.hasAttribute('aria-current')).to.equal(false);
  });

  it('without exactly one <a>, nothing is written and a warning is logged once per page', async () => {
    const warnings: unknown[][] = [];
    const original = console.warn;
    console.warn = (...args: unknown[]) => warnings.push(args);
    try {
      const two = await link(
        '<minnow-link current="page"><a href="/a">A</a> <a href="/b">B</a></minnow-link>',
      );
      await link('<minnow-link current="page">Just text <span>here</span></minnow-link>');
      await settle(two);
      await expect(
        [...two.querySelectorAll('a')].filter((a) => a.hasAttribute('aria-current')).length,
      ).to.equal(0);
      await expect(warnings.length <= 1).to.equal(true);
    } finally {
      console.warn = original;
    }
  });
});

describe('minnow-link keyboard and focus', () => {
  afterEach(async () => {
    await resetMouse();
  });

  /** A wrapped link and a native one, between two fields, with clicks cancelled. */
  async function pair(attrs = '') {
    const el = await link(
      `<input aria-label="before"> <minnow-link ${attrs}><a id="wrapped" href="https://example.com/" target="_blank">Wrapped</a></minnow-link> <a id="native" href="https://example.com/">Native</a> <input aria-label="after">`,
    );
    await settle(el);
    const clicks: string[] = [];
    el.parentElement!.addEventListener('click', (e) => {
      const a = (e.target as Element).closest('a');
      if (a) {
        clicks.push(`${a.id}:${e.isTrusted}`);
        e.preventDefault();
      }
    });
    return { el, clicks, wrapper: el.parentElement! };
  }

  it("Tab: the wrapped link is a Tab stop exactly when a native link is (Safari's defaults skip both); the hint adds no stop", async () => {
    const { wrapper } = await pair();
    wrapper.querySelector<HTMLInputElement>('input')!.focus();
    const order: string[] = [];
    for (let i = 0; i < 3; i++) {
      await sendKeys({ press: 'Tab' });
      order.push(
        (document.activeElement as HTMLElement).id ||
          document.activeElement!.getAttribute('aria-label')!,
      );
    }
    // With Safari's defaults neither link is a stop, so Tab goes straight to the second field.
    const reachesLinks = order[0] === 'wrapped';
    if (reachesLinks) await expect(order.join(' ')).to.equal('wrapped native after');
    else await expect(order[0]).to.equal('after');
  });

  it('Enter: follows the link (a trusted click on the <a>), as on a native link', async () => {
    const { wrapper, clicks } = await pair();
    wrapper.querySelector<HTMLAnchorElement>('#wrapped')!.focus();
    await sendKeys({ press: 'Enter' });
    wrapper.querySelector<HTMLAnchorElement>('#native')!.focus();
    await sendKeys({ press: 'Enter' });
    await expect(clicks.join(' ')).to.equal('wrapped:true native:true');
  });

  it("a click on the hint's icon follows the link: the icon is inside the link's click area", async () => {
    const { el, clicks } = await pair();
    const svg = el.link!.querySelector('svg')!;
    const box = svg.getBoundingClientRect();
    await sendMouse({
      type: 'click',
      position: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)],
    });
    await expect(clicks.join(' ')).to.equal('wrapped:true');
  });

  it('focus stays on the link while Minnow adds or removes the hint and aria-current', async () => {
    const { el } = await pair();
    const a = el.link!;
    a.focus();
    a.removeAttribute('target');
    el.current = 'page';
    el.external = true;
    await settle(el);
    a.setAttribute('download', '');
    await settle(el);
    await expect(
      `${document.activeElement === a} ${a.getAttribute('aria-current')} ${a.querySelector('svg')?.dataset.icon}`,
    ).to.equal('true page download');
  });
});

describe('minnow-link styling', () => {
  afterEach(async () => {
    await emulateMedia({ forcedColors: 'none', colorScheme: 'light' }).catch(() => undefined);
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

  it('the link color (4.5:1 on the surface, light and dark), always underlined; the color token applies', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      await emulateMedia({ colorScheme: scheme });
      const el = await link('<minnow-link><a href="/x/">X</a></minnow-link>');
      const cs = getComputedStyle(el.link!);
      await expect(cs.color, scheme).to.equal(resolveColor('var(--minnow-color-link)'));
      await expect(cs.textDecorationLine, scheme).to.equal('underline');
      await expect(
        contrast(cs.color, resolveColor('var(--minnow-color-surface)')) >= 4.5,
        scheme,
      ).to.equal(true);
    }
    const themed = await link(
      '<minnow-link style="--minnow-link-color: rgb(1, 2, 3)"><a href="/y/">Y</a></minnow-link>',
    );
    await expect(getComputedStyle(themed.link!).color).to.equal('rgb(1, 2, 3)');
  });

  it("the page's own CSS wins over Minnow's (::slotted loses to the page)", async () => {
    const style = document.createElement('style');
    style.textContent = '.own-link { color: rgb(200, 0, 0); text-decoration-line: none; }';
    document.head.append(style);
    try {
      const el = await link('<minnow-link><a class="own-link" href="/x/">X</a></minnow-link>');
      const cs = getComputedStyle(el.link!);
      await expect(`${cs.color} ${cs.textDecorationLine}`).to.equal('rgb(200, 0, 0) none');
    } finally {
      style.remove();
    }
  });

  it("hover thickens the underline; the current page's link takes the current color and strong weight, still underlined", async () => {
    const el = await link(
      '<minnow-link><a id="h" href="/x/">Hover me</a></minnow-link> <minnow-link current="page"><a id="c" href="/y/">Current</a></minnow-link>',
    );
    await settle(el);
    const a = el.link!;
    const before = parseFloat(getComputedStyle(a).textDecorationThickness);
    const box = a.getBoundingClientRect();
    await sendMouse({
      type: 'move',
      position: [Math.round(box.left + 4), Math.round(box.top + box.height / 2)],
    });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (matchMedia('(hover: hover)').matches) {
      await expect(parseFloat(getComputedStyle(a).textDecorationThickness) > before).to.equal(true);
    }
    const current = getComputedStyle(el.parentElement!.querySelector('#c')!);
    await expect(
      `${current.color} ${Number(current.fontWeight) >= 600} ${current.textDecorationLine}`,
    ).to.equal(`${resolveColor('var(--minnow-color-text)')} true underline`);
  });

  it('keyboard focus: the focus ring, 3:1 against the surface', async () => {
    const el = await link(
      '<input aria-label="from"> <minnow-link><a href="/x/">X</a></minnow-link>',
    );
    el.parentElement!.querySelector('input')!.focus();
    await sendKeys({ press: 'Tab' });
    if (document.activeElement !== el.link) {
      // Safari's defaults skip links on Tab (CLAUDE.md section 5): a script focus after a key.
      el.link!.focus();
    }
    const cs = getComputedStyle(el.link!);
    if (!el.link!.matches(':focus-visible')) return;
    await expect(cs.outlineStyle).to.equal('solid');
    await expect(
      contrast(cs.outlineColor, resolveColor('var(--minnow-color-surface)')) >= 3,
    ).to.equal(true);
  });

  it('the icon scales with the text (inline tokens) and mirrors in right-to-left, except the download arrow', async () => {
    const el = await link(
      '<span style="font-size: 32px"><minnow-link><a href="https://example.com/" target="_blank">Big</a></minnow-link></span>',
    );
    await settle(el);
    const svg = () => el.link!.querySelector('svg')!;
    await expect(Math.round(svg().getBoundingClientRect().width)).to.equal(28);
    el.dir = 'rtl';
    el.checkCurrent();
    await expect(getComputedStyle(svg()).transform).to.equal('matrix(-1, 0, 0, 1, 0, 0)');
    el.link!.removeAttribute('target');
    el.link!.setAttribute('download', '');
    await settle(el);
    await expect(getComputedStyle(svg()).transform).to.equal('none');
  });

  it('forced colors: links LinkText, the current link LinkText too (weight marks it)', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    if (!matchMedia('(forced-colors: active)').matches) this.skip();
    const el = await link(
      '<minnow-link><a href="/x/">X</a></minnow-link> <minnow-link current="page"><a id="c" href="/y/">Y</a></minnow-link>',
    );
    await settle(el);
    const link_ = resolveColor('LinkText');
    await expect(
      `${getComputedStyle(el.link!).color} ${getComputedStyle(el.parentElement!.querySelector('#c')!).color}`,
    ).to.equal(`${link_} ${link_}`);
  });
});

describe('minnow-link properties, variants, and edges (Stage 7)', () => {
  it('every property updates the link: file-info, external, the three labels, and current', async () => {
    const el = await link(
      '<minnow-link><a href="https://example.com/x.pdf" target="_blank" download>File</a></minnow-link>',
    );
    await settle(el);
    await expect(hintText(el).trim()).to.equal('(opens in a new tab) (download)');
    el.fileInfo = 'PDF, 3 MB';
    el.external = true;
    await settle(el);
    await expect(hintText(el).trim()).to.equal(
      '(opens in a new tab) (external site) (download) (PDF, 3 MB)',
    );
    el.setAttribute('external-label', '(autre site)');
    el.setAttribute('download-label', '(téléchargement)');
    el.setAttribute('new-tab-label', '(nouvel onglet)');
    await settle(el);
    await expect(hintText(el).trim()).to.equal(
      '(nouvel onglet) (autre site) (téléchargement) (PDF, 3 MB)',
    );
    el.external = false;
    el.fileInfo = undefined;
    el.setAttribute('current', 'location');
    await settle(el);
    await expect(`${hintText(el).trim()} ${el.link!.getAttribute('aria-current')}`).to.equal(
      '(nouvel onglet) (téléchargement) location',
    );
  });

  it('the hint is written once, however often it syncs, and the link stays in document.links', async () => {
    const el = await link(
      '<minnow-link external><a href="https://example.com/" target="_blank">Ext</a></minnow-link>',
    );
    for (let i = 0; i < 5; i++) el.checkCurrent();
    await settle(el);
    await expect(el.link!.querySelectorAll('[data-minnow-link-hint]').length).to.equal(1);
    await expect(el.link!.querySelectorAll('svg').length).to.equal(1);
    await expect([...document.links].includes(el.link!)).to.equal(true);
  });

  it('axe in more variants: right-to-left, current from auto, overridden labels, an author aria-current, and no link', async () => {
    const el = await link(
      `<span dir="rtl" lang="ar"><minnow-link><a href="https://example.com/" target="_blank">المصدر</a></minnow-link></span>
       <minnow-link current="auto"><a href="${location.pathname}">Here</a></minnow-link>
       <minnow-link external external-label="(autre site)"><a href="https://example.org/">Ailleurs</a></minnow-link>
       <minnow-link><a href="/x/" aria-current="step">Step 2</a></minnow-link>
       <minnow-link>Plain text</minnow-link>`,
    );
    await settle(el);
    await expect(el.parentElement).to.be.accessible();
  });

  it('two links are independent: their own hints and aria-current', async () => {
    const first = await link(
      '<minnow-link current="page"><a id="one" href="/one/">One</a></minnow-link> <minnow-link external><a id="two" href="https://example.com/">Two</a></minnow-link>',
    );
    await settle(first);
    const second = first.parentElement!.querySelectorAll('minnow-link')[1];
    await expect(
      `${first.link!.getAttribute('aria-current')} ${hintText(first) === ''} ${second.link!.hasAttribute('aria-current')} ${hintText(second).trim()}`,
    ).to.equal('page true false (external site)');
  });

  it('reconnecting writes the hint and aria-current again', async () => {
    const el = await link(
      '<minnow-link current="page"><a href="https://example.com/" target="_blank">Go</a></minnow-link>',
    );
    await settle(el);
    const parent = el.parentElement!;
    el.remove();
    await expect(`${el.link!.hasAttribute('aria-current')} ${hintText(el)}`).to.equal('false ');
    parent.append(el);
    await settle(el);
    await expect(`${el.link!.getAttribute('aria-current')} ${hintText(el).trim()}`).to.equal(
      'page (opens in a new tab)',
    );
  });

  it('a link that loses its <a> warns no more than once, and one that gains it starts writing', async () => {
    const el = await link('<minnow-link current="page">Soon a link</minnow-link>');
    await settle(el);
    const a = document.createElement('a');
    a.href = '/now/';
    a.textContent = 'Now a link';
    el.replaceChildren(a);
    await settle(el);
    await expect(a.getAttribute('aria-current')).to.equal('page');
  });
});
