import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, sendKeys, sendMouse } from '@web/test-runner-commands';
import { styles as tagStyles, groupStyles } from './tag.styles.js';
import { MinnowTag, TAG_VARIANTS } from './tag.js';
import { MinnowTagGroup } from './tag-group.js';
import { isTagItem, tagItem } from './tag-item.js';
import { lookup, registerTranslation } from '../../internal/localize.js';
import { resetVariantWarnings } from '../../internal/variant.js';

// Stage 3 smoke tests: both elements register and render, and hold the approved API's defaults
// (tag.spec.md, API, with amendments V1–V3). Semantics, keyboard and focus, styling, and the
// removal flow come with Stages 4–7. Assertions compare strings, numbers, or booleans, never DOM
// nodes (CLAUDE.md section 5).

/** Captures console.warn calls during `run`. */
async function warnings(run: () => Promise<void>): Promise<string[]> {
  const original = console.warn;
  const seen: string[] = [];
  console.warn = (...args: unknown[]) => seen.push(args.map(String).join(' '));
  try {
    await run();
  } finally {
    console.warn = original;
  }
  return seen;
}

/** Role and aria-* attributes on an element (CLAUDE.md 3.3: none are written on hosts). */
const ariaAttributes = (el: Element): string =>
  el
    .getAttributeNames()
    .filter((n) => n === 'role' || n.startsWith('aria-'))
    .join();

describe('minnow-tag (scaffold)', () => {
  it('registers, renders its base and label parts, and starts with the approved defaults', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag>Apples</minnow-tag>`);

    await expect(customElements.get('minnow-tag') === MinnowTag).to.equal(true);
    await expect(el instanceof MinnowTag).to.equal(true);
    await expect(el.shadowRoot!.querySelector('[part="base"]') !== null).to.equal(true);
    await expect(el.shadowRoot!.querySelector('[part="label"] slot') !== null).to.equal(true);
    await expect(el.shadowRoot!.delegatesFocus).to.equal(true);

    await expect(el.removable).to.equal(false);
    await expect(el.disabled).to.equal(false);
    await expect(el.variant).to.equal(undefined);
    await expect(el.value).to.equal('');
    await expect(el.removeLabel).to.equal(undefined);
    // Defaults write no attributes onto the host (CLAUDE.md section 5, reflected properties).
    await expect(el.getAttributeNames().join()).to.equal('');
    await expect(ariaAttributes(el)).to.equal('');
  });

  it('reads its attributes and reflects removable, disabled, and variant', async () => {
    const el = await fixture<MinnowTag>(html`
      <minnow-tag removable disabled variant="warning" value="size-m" remove-label="Remove size M">
        Size: M
      </minnow-tag>
    `);

    await expect(el.removable).to.equal(true);
    await expect(el.disabled).to.equal(true);
    await expect(el.variant).to.equal('warning');
    await expect(el.value).to.equal('size-m');
    await expect(el.removeLabel).to.equal('Remove size M');

    el.removable = false;
    el.disabled = false;
    el.variant = 'info';
    await el.updateComplete;
    await expect(el.hasAttribute('removable')).to.equal(false);
    await expect(el.hasAttribute('disabled')).to.equal(false);
    await expect(el.getAttribute('variant')).to.equal('info');

    el.variant = undefined;
    await el.updateComplete;
    await expect(el.hasAttribute('variant')).to.equal(false);
  });

  it('reads an unknown variant as neutral and warns once per page', async () => {
    resetVariantWarnings();
    const seen = await warnings(async () => {
      const a = await fixture<MinnowTag>(html`<minnow-tag variant="ghost">A</minnow-tag>`);
      const b = await fixture<MinnowTag>(html`<minnow-tag variant="primary">B</minnow-tag>`);
      await expect(a.variant).to.equal(undefined);
      await expect(b.variant).to.equal(undefined);
      // The author's attribute is left as written.
      await expect(a.getAttribute('variant')).to.equal('ghost');
    });
    await expect(seen.length).to.equal(1);
    await expect(seen[0].includes('ghost')).to.equal(true);
    await expect(TAG_VARIANTS.join()).to.equal('info,success,warning,danger');
  });

  it('exposes the package-internal hook the group uses', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag>Apples</minnow-tag>`);
    await expect(isTagItem(el)).to.equal(true);
    await expect(isTagItem(document.createElement('span'))).to.equal(false);
  });

  it('has the built-in English terms', async () => {
    await expect(lookup('en', 'removeTag')('Apples')).to.equal('Remove Apples');
    await expect(lookup('en', 'tagRemoved')('Apples')).to.equal('Apples removed');
  });
});

describe('minnow-tag-group (scaffold)', () => {
  it('is registered by the tag module, renders its base part, and starts with the defaults', async () => {
    const el = await fixture<MinnowTagGroup>(html`
      <minnow-tag-group
        ><minnow-tag>Apples</minnow-tag><minnow-tag>Pears</minnow-tag></minnow-tag-group
      >
    `);

    await expect(customElements.get('minnow-tag-group') === MinnowTagGroup).to.equal(true);
    await expect(el.shadowRoot!.querySelector('[part="base"] slot') !== null).to.equal(true);
    await expect(el.label).to.equal('');
    await expect(el.statusFormatter).to.equal(undefined);
    await expect(el.getAttributeNames().join()).to.equal('');
    await expect(ariaAttributes(el)).to.equal('');
    await expect(el.querySelectorAll('minnow-tag').length).to.equal(2);
  });

  it('reads its label attribute', async () => {
    const el = await fixture<MinnowTagGroup>(
      html`<minnow-tag-group label="Filters"></minnow-tag-group>`,
    );
    await expect(el.label).to.equal('Filters');
  });
});

// Stage 4: semantics. Name, role, and state are asserted in the DOM in every engine, and were
// read in Chromium's tree through CDP (tag.spec.md, Stage 4 results); axe covers each state.

/** The shadow remove button, or null. */
const removeButton = (el: MinnowTag): HTMLButtonElement | null =>
  el.shadowRoot!.querySelector<HTMLButtonElement>('button[part="remove"]');

/** The element's ElementInternals, read for tests only. */
const internalsOf = (el: Element): ElementInternals =>
  (el as unknown as { internals: ElementInternals }).internals;

describe('minnow-tag semantics', () => {
  it('is a list item inside a group and has no role on its own', async () => {
    const wrapper = await fixture<HTMLElement>(html`
      <div>
        <minnow-tag-group label="Fruit"><minnow-tag id="in">Apples</minnow-tag></minnow-tag-group>
        <minnow-tag id="out">Pears</minnow-tag>
      </div>
    `);
    const inside = wrapper.querySelector<MinnowTag>('#in')!;
    const outside = wrapper.querySelector<MinnowTag>('#out')!;
    await expect(String(internalsOf(inside).role)).to.equal('listitem');
    await expect(inside.matches(':state(in-group)')).to.equal(true);
    await expect(String(internalsOf(outside).role)).to.equal('null');
    await expect(outside.matches(':state(in-group)')).to.equal(false);

    // Moving a tag out of the group gives back its own (no) role.
    wrapper.append(inside);
    await expect(String(internalsOf(inside).role)).to.equal('null');
    await expect(inside.matches(':state(in-group)')).to.equal(false);
    await expect(ariaAttributes(inside)).to.equal('');
  });

  it('renders a remove button only when removable, named from the text', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag> Colour: red </minnow-tag>`);
    await expect(removeButton(el) === null).to.equal(true);

    el.removable = true;
    await el.updateComplete;
    const button = removeButton(el)!;
    await expect(button.type).to.equal('button');
    await expect(button.getAttribute('aria-label')).to.equal('Remove Colour: red');
    await expect(button.disabled).to.equal(false);
    // The × is decorative.
    await expect(button.querySelector('svg')!.getAttribute('aria-hidden')).to.equal('true');
    await expect(button.querySelector('svg')!.getAttribute('part')).to.equal('remove-icon');
  });

  it('keeps the remove button name in step with the text', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag removable>Apples</minnow-tag>`);
    el.textContent = 'Pears';
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;
    await expect(removeButton(el)!.getAttribute('aria-label')).to.equal('Remove Pears');
  });

  it('uses remove-label as the whole name when set', async () => {
    const el = await fixture<MinnowTag>(
      html`<minnow-tag removable remove-label="Remove filter: size M">Size: M</minnow-tag>`,
    );
    await expect(removeButton(el)!.getAttribute('aria-label')).to.equal('Remove filter: size M');
    el.removeLabel = undefined;
    await el.updateComplete;
    await expect(removeButton(el)!.getAttribute('aria-label')).to.equal('Remove Size: M');
  });

  it('disables the remove button when disabled', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag removable disabled>Apples</minnow-tag>`);
    await expect(removeButton(el)!.disabled).to.equal(true);
    await expect(el[tagItem]() === null).to.equal(true);
    el.disabled = false;
    await el.updateComplete;
    await expect(removeButton(el)!.disabled).to.equal(false);
    await expect(el[tagItem]() === removeButton(el)).to.equal(true);
  });

  it('shows the start part only with content, and leaves it out of the name', async () => {
    const plain = await fixture<MinnowTag>(html`<minnow-tag removable>Apples</minnow-tag>`);
    await expect(plain.shadowRoot!.querySelector<HTMLElement>('[part="start"]')!.hidden).to.equal(
      true,
    );
    const icon = await fixture<MinnowTag>(
      html`<minnow-tag removable><span slot="start" aria-hidden="true">★</span>Apples</minnow-tag>`,
    );
    await expect(icon.shadowRoot!.querySelector<HTMLElement>('[part="start"]')!.hidden).to.equal(
      false,
    );
    await expect(removeButton(icon)!.getAttribute('aria-label')).to.equal('Remove Apples');
  });

  it('warns once per page about a tag with no text', async () => {
    const seen = await warnings(async () => {
      await fixture<MinnowTag>(html`<minnow-tag removable></minnow-tag>`);
      await fixture<MinnowTag>(html`<minnow-tag></minnow-tag>`);
    });
    await expect(seen.filter((w) => w.includes('has no text')).length).to.equal(1);
  });
});

describe('minnow-tag-group semantics', () => {
  it('is a list named by label, with an empty status region', async () => {
    const el = await fixture<MinnowTagGroup>(html`
      <minnow-tag-group label="Filters"><minnow-tag removable>Apples</minnow-tag></minnow-tag-group>
    `);
    await expect(String(internalsOf(el).role)).to.equal('list');
    await expect(String(internalsOf(el).ariaLabel)).to.equal('Filters');
    const status = el.shadowRoot!.querySelector('[role="status"]')!;
    await expect(status.textContent).to.equal('');
    await expect(ariaAttributes(el)).to.equal('');

    el.label = '';
    await el.updateComplete;
    await expect(String(internalsOf(el).ariaLabel)).to.equal('null');
  });
});

describe('minnow-tag axe', () => {
  const states: Array<[string, ReturnType<typeof html>]> = [
    [
      'a group named by a heading, with removable, disabled, and fixed tags',
      html`<h2 id="filters">Filters</h2>
        <minnow-tag-group aria-labelledby="filters">
          <minnow-tag removable>Colour: red</minnow-tag>
          <minnow-tag removable disabled>Size: M</minnow-tag>
          <minnow-tag>Design</minnow-tag>
        </minnow-tag-group>`,
    ],
    [
      'every tone, removable and fixed',
      html`<minnow-tag-group label="Tones">
        ${TAG_VARIANTS.map(
          (v) =>
            html`<minnow-tag removable variant=${v}>${v}</minnow-tag
              ><minnow-tag variant=${v}>${v}</minnow-tag>`,
        )}
      </minnow-tag-group>`,
    ],
    [
      'remove-label and a start icon',
      html`<minnow-tag-group label="Keywords">
        <minnow-tag removable remove-label="Remove keyword Beta"
          ><span slot="start" aria-hidden="true">★</span>Beta</minnow-tag
        >
      </minnow-tag-group>`,
    ],
    ['an empty group', html`<minnow-tag-group label="Filters"></minnow-tag-group>`],
    [
      'standalone tags',
      html`<p>Owner: <minnow-tag removable>Ana</minnow-tag> <minnow-tag>Team</minnow-tag></p>`,
    ],
  ];
  for (const [name, markup] of states) {
    it(`passes: ${name}`, async () => {
      const wrapper = await fixture<HTMLElement>(html`<div>${markup}</div>`);
      await Promise.all(
        [
          ...wrapper.querySelectorAll<MinnowTag | MinnowTagGroup>('minnow-tag, minnow-tag-group'),
        ].map((el) => el.updateComplete),
      );
      await expect(wrapper).to.be.accessible();
    });
  }
});

// Stage 5: removal, keyboard, and focus (tag.spec.md, Keyboard and Focus rules; decisions B, D, E,
// F). The page removes a tag on minnow-remove (decision B); these tests do it the way the docs do.

const frames = async (n = 2): Promise<void> => {
  for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
};

/** A short label for the focused element, looking inside shadow roots. */
function focused(): string {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body) return 'body';
  if (el.localName === 'minnow-tag-group') return 'group';
  return el.getAttribute('aria-label') ?? el.id ?? el.localName;
}

const statusOf = (el: MinnowTagGroup): string =>
  el.shadowRoot!.querySelector('[role="status"]')!.textContent.trim();

const tagsOf = (el: MinnowTagGroup): MinnowTag[] => [...el.querySelectorAll('minnow-tag')];

/** A group between two fields; the page removes a tag on minnow-remove unless `remove` is false. */
async function removableGroup(tags: string, remove = true): Promise<MinnowTagGroup> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = `<input id="before" aria-label="before" /><minnow-tag-group label="Filters">${tags}</minnow-tag-group><input id="after" aria-label="after" />`;
  const el = wrapper.querySelector('minnow-tag-group')!;
  await Promise.all(tagsOf(el).map((t) => t.updateComplete));
  if (remove) el.addEventListener('minnow-remove', (e) => (e.target as Element).remove());
  return el;
}

const FOUR = `<minnow-tag removable value="a">A</minnow-tag><minnow-tag removable value="b">B</minnow-tag><minnow-tag removable value="c">C</minnow-tag><minnow-tag removable value="d">D</minnow-tag>`;

/** Removes `tag` from the keyboard: focus its remove button, press Enter. */
async function removeWithEnter(tag: MinnowTag): Promise<void> {
  removeButton(tag)!.focus();
  await sendKeys({ press: 'Enter' });
}

/** Whether the engine makes a native button a Tab stop (Safari's defaults don't). */
async function buttonsAreTabStops(): Promise<boolean> {
  const probe = await fixture<HTMLDivElement>(
    html`<div><input id="p0" /><button id="p1">B</button></div>`,
  );
  probe.querySelector<HTMLInputElement>('#p0')!.focus();
  await sendKeys({ press: 'Tab' });
  const stops = document.activeElement?.id === 'p1';
  probe.remove();
  return stops;
}

describe('minnow-tag removal and keyboard', () => {
  it("Click: minnow-remove fires once, after the page's click listeners, with the value", async () => {
    const el = await fixture<MinnowTag>(
      html`<minnow-tag removable value="apples">Apples</minnow-tag>`,
    );
    const seen: string[] = [];
    el.addEventListener('click', () => seen.push('click'));
    el.addEventListener('minnow-remove', (e) => {
      seen.push(`remove:${e.detail.value}:${e.bubbles}:${e.composed}:${e.cancelable}`);
    });
    removeButton(el)!.click();
    await expect(seen.join()).to.equal('click,remove:apples:true:true:false');
    await expect(el.isConnected).to.equal(true); // the page removes it (decision B)
  });

  it('A cancelled click fires no minnow-remove', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag removable>Apples</minnow-tag>`);
    let fired = 0;
    el.addEventListener('click', (e) => e.preventDefault());
    el.addEventListener('minnow-remove', () => fired++);
    removeButton(el)!.click();
    await new Promise((r) => setTimeout(r, 10));
    await expect(fired).to.equal(0);
  });

  it('Enter and Space on the remove button each fire minnow-remove once', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag removable>Apples</minnow-tag>`);
    let fired = 0;
    el.addEventListener('minnow-remove', () => fired++);
    removeButton(el)!.focus();
    await sendKeys({ press: 'Enter' });
    await expect(fired).to.equal(1);
    await sendKeys({ press: 'Space' });
    await expect(fired).to.equal(2);
  });

  it('A disabled tag fires nothing, and a fixed tag has nothing to activate', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag removable disabled>Apples</minnow-tag>`);
    let fired = 0;
    el.addEventListener('minnow-remove', () => fired++);
    removeButton(el)!.click();
    el.focus();
    await sendKeys({ press: 'Enter' });
    await expect(fired).to.equal(0);
  });

  it('focus() reaches the remove button; on a fixed tag it does nothing', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div><minnow-tag removable>Apples</minnow-tag><minnow-tag>Pears</minnow-tag></div>`,
    );
    const [removable, fixed] = [...wrapper.querySelectorAll('minnow-tag')];
    await removable.updateComplete;
    removable.focus();
    await expect(focused()).to.equal('Remove Apples');
    fixed.focus();
    await expect(focused()).to.equal('Remove Apples');
  });

  it('Tab and Shift+Tab: one stop per enabled remove button; fixed and disabled tags are skipped (where native buttons are stops)', async () => {
    if (!(await buttonsAreTabStops())) return;
    const el = await removableGroup(
      `<minnow-tag removable>A</minnow-tag><minnow-tag>B</minnow-tag><minnow-tag removable disabled>C</minnow-tag><minnow-tag removable>D</minnow-tag>`,
    );
    const root = el.parentElement!;
    root.querySelector<HTMLInputElement>('#before')!.focus();
    const forward: string[] = [];
    for (let i = 0; i < 3; i++) {
      await sendKeys({ press: 'Tab' });
      forward.push(focused());
    }
    await expect(forward.join()).to.equal('Remove A,Remove D,after');
    const back: string[] = [];
    for (let i = 0; i < 3; i++) {
      await sendKeys({ press: 'Shift+Tab' });
      back.push(focused());
    }
    await expect(back.join()).to.equal('Remove D,Remove A,before');
  });
});

describe('minnow-tag-group focus after removal', () => {
  it('first, middle, and last tag: focus moves to the next remove button, else the previous', async () => {
    const el = await removableGroup(FOUR);
    const seen: string[] = [];
    for (const index of [0, 1, 1]) {
      // A, then C (the middle of B C D), then D (the last of B D)
      await removeWithEnter(tagsOf(el)[index]);
      seen.push(focused());
    }
    await expect(seen.join()).to.equal('Remove B,Remove D,Remove B');
  });

  it('skips fixed, disabled, and hidden neighbours', async () => {
    const el = await removableGroup(
      `<minnow-tag removable>A</minnow-tag><minnow-tag>B</minnow-tag><minnow-tag removable disabled>C</minnow-tag><minnow-tag removable hidden>D</minnow-tag><minnow-tag removable>E</minnow-tag><minnow-tag removable>F</minnow-tag>`,
    );
    await removeWithEnter(tagsOf(el)[0]);
    await expect(focused()).to.equal('Remove E');
    await removeWithEnter(tagsOf(el).at(-1)!); // F: E is before it
    await expect(focused()).to.equal('Remove E');
  });

  it('the only removable tag: focus moves to the group, whose temporary tabindex goes on blur', async () => {
    const el = await removableGroup(
      `<minnow-tag>Fixed</minnow-tag><minnow-tag removable>Only</minnow-tag>`,
    );
    await removeWithEnter(tagsOf(el)[1]);
    await expect(focused()).to.equal('group');
    await expect(el.getAttribute('tabindex')).to.equal('-1');
    el.parentElement!.querySelector<HTMLInputElement>('#after')!.focus();
    await expect(el.hasAttribute('tabindex')).to.equal(false);
  });

  it('works when the page listens on the tag itself (the tag is gone before the group hears)', async () => {
    const el = await removableGroup(FOUR, false);
    for (const tag of tagsOf(el)) tag.addEventListener('minnow-remove', () => tag.remove());
    await removeWithEnter(tagsOf(el)[3]);
    await expect(focused()).to.equal('Remove C');
  });

  it('a later removal moves focus only if it is still on that button (or the body)', async () => {
    const el = await removableGroup(FOUR, false);
    const later: Element[] = [];
    el.addEventListener('minnow-remove', (e) => later.push(e.target as Element));

    await removeWithEnter(tagsOf(el)[0]);
    await expect(focused()).to.equal('Remove A'); // not removed yet: focus stays
    later.shift()!.remove();
    await frames(1);
    await expect(focused()).to.equal('Remove B');

    await removeWithEnter(tagsOf(el)[0]); // B
    el.parentElement!.querySelector<HTMLInputElement>('#after')!.focus(); // the user moves on
    later.shift()!.remove();
    await frames(2);
    await expect(focused()).to.equal('after');
    await expect(statusOf(el)).to.equal('B removed'); // announced in any case
  });

  it('a tag removed in code, with no minnow-remove, moves nothing and announces nothing', async () => {
    const el = await removableGroup(FOUR);
    removeButton(tagsOf(el)[0])!.focus();
    tagsOf(el)[0].remove();
    await frames(2);
    await expect(focused()).to.equal('body');
    await expect(statusOf(el)).to.equal('');
  });

  it('a tag moved rather than removed (a framework reordering) moves nothing and announces nothing', async () => {
    const el = await removableGroup(FOUR, false);
    el.addEventListener('minnow-remove', (e) => el.append(e.target as Element));
    await removeWithEnter(tagsOf(el)[0]);
    await frames(2);
    await expect(
      tagsOf(el)
        .map((t) => t.textContent)
        .join(''),
    ).to.equal('BCDA');
    await expect(statusOf(el)).to.equal('');
  });
});

describe('minnow-tag-group removal status', () => {
  it('is empty until a removal, then says "<label> removed" (text collapsed) once focus has moved', async () => {
    const el = await removableGroup(
      `<minnow-tag removable>  Colour:\n  red </minnow-tag><minnow-tag removable>Size: M</minnow-tag>`,
    );
    await expect(statusOf(el)).to.equal('');
    await removeWithEnter(tagsOf(el)[0]);
    await expect(focused()).to.equal('Remove Size: M');
    await frames(2);
    await expect(statusOf(el)).to.equal('Colour: red removed');
  });

  it('statusFormatter overrides the term; a newer removal replaces the message', async () => {
    const el = await removableGroup(FOUR);
    el.statusFormatter = (label) => (label === 'A' ? 'Filter A cleared' : undefined);
    await removeWithEnter(tagsOf(el)[0]);
    await frames(2);
    await expect(statusOf(el)).to.equal('Filter A cleared');
    await removeWithEnter(tagsOf(el)[0]);
    await frames(2);
    await expect(statusOf(el)).to.equal('B removed');
  });
});

// Stage 6: styling and tokens (tag.spec.md, Tokens; tag.visual.md, sections 2, 3, 6).
describe('minnow-tag styling', () => {
  // Components read semantic tokens as fallbacks, so the test file loads the token sheet (CLAUDE.md
  // section 5); transitions are stilled so color reads don't depend on timing.
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
    stillMotion(true);
  });

  after(() => stillMotion(false));

  afterEach(async () => {
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  function stillMotion(on: boolean): void {
    document.getElementById('tag-still')?.remove();
    if (!on) return;
    const still = document.createElement('style');
    still.id = 'tag-still';
    still.textContent = ':root { --minnow-motion-duration-short: 0s; }';
    document.head.append(still);
  }

  /** A color value computed to rgb(), inside `inside` (so theme subtrees apply). */
  function resolveColor(value: string, inside: Element = document.body): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    inside.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  function contrast(a: string, b: string): number {
    const lum = (c: string) => {
      const [r, g, bl] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
        const x = Number(v) / 255;
        return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  const part = (el: MinnowTag, name: string): HTMLElement =>
    el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
  const styleOf = (el: MinnowTag, name = 'base'): CSSStyleDeclaration =>
    getComputedStyle(part(el, name));

  async function tags(markup: string, attrs = ''): Promise<MinnowTag[]> {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<div ${attrs}>${markup}</div>`;
    const all = [...wrapper.querySelectorAll('minnow-tag')];
    await Promise.all(all.map((t) => t.updateComplete));
    return all;
  }

  it('uses tokens only: no raw colors or lengths in either stylesheet', async () => {
    const text = `${tagStyles.cssText}${groupStyles.cssText}`.replace(/\/\*[\s\S]*?\*\//g, '');
    // 1px is the visually-hidden technique's own size (the status region), not a theme value.
    const raw = text.replace('inline-size: 1px', '').replace('block-size: 1px', '');
    await expect(
      (raw.match(/#[0-9a-f]{3,8}\b|\b\d+(\.\d+)?(px|rem|em)\b/gi) ?? []).join(),
    ).to.equal('');
  });

  it('is 24px tall under a tall page line height, with a 24×24 remove circle as its end cap', async () => {
    const [removable, fixed] = await tags(
      `<minnow-tag removable>Apples</minnow-tag><minnow-tag>Pears</minnow-tag>`,
      'style="line-height: 2; font-size: 16px"',
    );
    const box = part(removable, 'base').getBoundingClientRect();
    const button = part(removable, 'remove').getBoundingClientRect();
    await expect(`${box.height} ${button.width}x${button.height}`).to.equal('24 24x24');
    await expect(part(fixed, 'base').getBoundingClientRect().height).to.equal(24);
    await expect(styleOf(removable).paddingInlineEnd).to.equal('0px');
    await expect(styleOf(fixed).paddingInlineEnd).to.equal('8px');
    await expect(styleOf(fixed).paddingInlineStart).to.equal('8px');
    // The circle covers the end of the edge: its inline end is the tag's.
    await expect(Math.round(button.right)).to.equal(Math.round(box.right));
    const label = styleOf(removable, 'label');
    await expect(`${label.fontSize} ${label.fontWeight}`).to.equal('14px 500');
  });

  it('keeps the remove target at 24px when its size token is set smaller', async () => {
    const [el] = await tags(
      `<minnow-tag removable style="--minnow-tag-remove-size: 16px">Apples</minnow-tag>`,
    );
    const button = part(el, 'remove').getBoundingClientRect();
    await expect(`${button.width}x${button.height}`).to.equal('24x24');
  });

  for (const theme of ['light', 'dark']) {
    it(`${theme}: each tone's colors come from its tokens; text, ×, and focus ring meet contrast`, async () => {
      const all = await tags(
        ['', ...TAG_VARIANTS]
          .map(
            (v) =>
              `<minnow-tag removable ${v ? `variant="${v}"` : ''}>${v || 'neutral'}</minnow-tag>`,
          )
          .join(''),
        `data-minnow-theme="${theme}"`,
      );
      const scope = all[0].parentElement!;
      const results: string[] = [];
      for (const el of all) {
        const tone = el.variant ?? '';
        const style = styleOf(el);
        const expected = tone
          ? [
              `--minnow-color-${tone}-bg`,
              `--minnow-color-${tone}-fg`,
              `--minnow-color-${tone}-border`,
            ]
          : ['--minnow-color-surface-raised', '--minnow-color-text', '--minnow-color-border'];
        const [bg, fg, border] = expected.map((t) => resolveColor(`var(${t})`, scope));
        const ring = resolveColor('var(--minnow-focus-ring-color)', scope);
        const ok =
          style.backgroundColor === bg &&
          style.color === fg &&
          style.borderTopColor === border &&
          styleOf(el, 'remove').color === fg &&
          contrast(fg, bg) >= 4.5 &&
          contrast(ring, bg) >= 3;
        results.push(`${tone || 'neutral'}:${ok}`);
      }
      await expect(results.join()).to.equal(results.map((r) => r.replace('false', 'true')).join());
    });
  }

  it('disabled: the tone is dropped for the disabled colors, the edge takes the text color', async () => {
    const [el] = await tags(`<minnow-tag removable disabled variant="danger">Apples</minnow-tag>`);
    const bg = resolveColor('var(--minnow-color-disabled-bg)');
    const fg = resolveColor('var(--minnow-color-disabled-fg)');
    const style = styleOf(el);
    await expect(
      `${style.backgroundColor === bg} ${style.color === fg} ${style.borderTopColor === fg}`,
    ).to.equal('true true true');
    await expect(styleOf(el, 'remove').cursor).to.equal('not-allowed');
  });

  it('hover fills the remove circle with the text color and draws the × in the background (not when disabled)', async () => {
    const [el, disabled] = await tags(
      `<minnow-tag removable variant="info">Apples</minnow-tag> <minnow-tag removable disabled>Pears</minnow-tag>`,
      'style="padding: 40px"',
    );
    const hover = async (tag: MinnowTag) => {
      const r = part(tag, 'remove').getBoundingClientRect();
      await sendMouse({
        type: 'move',
        position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
      });
      await new Promise((r2) => requestAnimationFrame(() => requestAnimationFrame(r2)));
    };
    if (!matchMedia('(hover: hover)').matches) return;
    await hover(el);
    const base = styleOf(el);
    await expect(styleOf(el, 'remove').backgroundColor).to.equal(base.color);
    await expect(styleOf(el, 'remove').color).to.equal(base.backgroundColor);
    await hover(disabled);
    await expect(styleOf(disabled, 'remove').backgroundColor).to.equal('rgba(0, 0, 0, 0)');
    await sendMouse({ type: 'move', position: [0, 0] });
  });

  it('keyboard focus draws the focus ring on the remove button (where buttons are Tab stops)', async () => {
    if (!(await buttonsAreTabStops())) return;
    const [el] = await tags(
      `<input id="tag-before" aria-label="before" /><minnow-tag removable>Apples</minnow-tag>`,
    );
    document.querySelector<HTMLInputElement>('#tag-before')!.focus();
    await sendKeys({ press: 'Tab' });
    const ring = styleOf(el, 'remove');
    await expect(`${ring.outlineStyle} ${ring.outlineWidth} ${ring.outlineOffset}`).to.equal(
      'solid 2px 2px',
    );
    await expect(ring.outlineColor).to.equal(resolveColor('var(--minnow-focus-ring-color)'));
  });

  it('right-to-left: the remove button sits at the inline end (the left)', async () => {
    const [el] = await tags(`<minnow-tag removable>Apples</minnow-tag>`, 'dir="rtl"');
    const button = part(el, 'remove').getBoundingClientRect();
    const label = part(el, 'label').getBoundingClientRect();
    await expect(button.right <= label.left).to.equal(true);
  });

  it('reflow: a long label wraps inside the tag instead of overflowing a narrow row', async () => {
    const [el, word] = await tags(
      `<minnow-tag removable>Category: Garden tools and outdoor equipment</minnow-tag><minnow-tag>Averyveryverylongunbrokenwordthatwraps</minnow-tag>`,
      'style="inline-size: 160px"',
    );
    for (const tag of [el, word]) {
      const box = part(tag, 'base');
      await expect(box.getBoundingClientRect().height > 24).to.equal(true);
      await expect(Math.ceil(box.getBoundingClientRect().width) <= 160).to.equal(true);
      await expect(
        part(tag, 'label').scrollWidth <=
          Math.ceil(part(tag, 'label').getBoundingClientRect().width),
      ).to.equal(true);
    }
    // The corners are half the minimum height, so wrapped text sits in a rounded box.
    await expect(styleOf(el).borderTopLeftRadius).to.equal('12px');
  });

  it('reduced motion: the remove fill eases over the short duration, and not at all when reduced', async () => {
    stillMotion(false);
    try {
      const [el] = await tags(`<minnow-tag removable>Apples</minnow-tag>`);
      await expect(styleOf(el, 'remove').transitionDuration).to.equal('0.12s');
      await emulateMedia({ reducedMotion: 'reduce' });
      await expect(styleOf(el, 'remove').transitionDuration).to.equal('0s');
    } finally {
      stillMotion(true);
    }
  });

  describe('forced colors', () => {
    beforeEach(async function () {
      await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
      if (!matchMedia('(forced-colors: active)').matches) this.skip();
    });

    it('tones collapse to Canvas / CanvasText with a CanvasText edge; the × is ButtonText; disabled is GrayText', async () => {
      const [tone, disabled] = await tags(
        `<minnow-tag removable variant="success">Apples</minnow-tag><minnow-tag removable disabled>Pears</minnow-tag>`,
      );
      const style = styleOf(tone);
      await expect(style.backgroundColor).to.equal(resolveColor('Canvas'));
      await expect(style.color).to.equal(resolveColor('CanvasText'));
      await expect(style.borderTopColor).to.equal(resolveColor('CanvasText'));
      await expect(style.borderTopWidth).to.equal('1px');
      await expect(styleOf(tone, 'remove').color).to.equal(resolveColor('ButtonText'));
      await expect(styleOf(disabled).color).to.equal(resolveColor('GrayText'));
      await expect(styleOf(disabled, 'remove').color).to.equal(resolveColor('GrayText'));
    });
  });

  // Stage 7: axe with the token sheet loaded, so color contrast is checked, for every state and
  // tone in both themes (the Stage 4 axe tests above ran without tokens).
  describe('axe, styled', () => {
    const ALL = ['', ...TAG_VARIANTS]
      .map(
        (v) =>
          `<minnow-tag removable ${v ? `variant="${v}"` : ''}>${v || 'neutral'}</minnow-tag><minnow-tag removable disabled ${v ? `variant="${v}"` : ''}>${v || 'neutral'} off</minnow-tag><minnow-tag ${v ? `variant="${v}"` : ''}><span slot="start" aria-hidden="true">★</span>${v || 'neutral'} fixed</minnow-tag>`,
      )
      .join('');

    async function page(theme: string, extra = '', markup = ALL): Promise<MinnowTagGroup> {
      const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
      wrapper.innerHTML = `<div data-minnow-theme="${theme}" ${extra} style="background: var(--minnow-color-surface); color: var(--minnow-color-text); padding: 16px"><h2 id="t-${theme}">Filters</h2><minnow-tag-group aria-labelledby="t-${theme}">${markup}</minnow-tag-group></div>`;
      const el = wrapper.querySelector('minnow-tag-group')!;
      await Promise.all(tagsOf(el).map((t) => t.updateComplete));
      el.addEventListener('minnow-remove', (e) => (e.target as Element).remove());
      return el;
    }

    for (const theme of ['light', 'dark']) {
      it(`${theme}: every tone, removable, disabled, and fixed with an icon; hovered; keyboard focus; after a removal; the group focused`, async function () {
        this.timeout(15000);
        const el = await page(theme);
        const scope = el.parentElement!;
        await expect(scope).to.be.accessible();
        // Hover on a remove button.
        const r = removeButton(tagsOf(el)[0])!.getBoundingClientRect();
        await sendMouse({
          type: 'move',
          position: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)],
        });
        await frames(2);
        await expect(scope).to.be.accessible();
        await sendMouse({ type: 'move', position: [0, 0] });
        // A removal: focus on the next button, the status filled.
        await removeWithEnter(tagsOf(el)[0]);
        await frames(2);
        await expect(statusOf(el)).to.equal('neutral removed');
        await expect(scope).to.be.accessible();
        // Every removable tag gone: the group focused.
        for (const tag of tagsOf(el)) if (tag.removable && !tag.disabled) tag.remove();
        const last = document.createElement('minnow-tag');
        last.removable = true;
        last.textContent = 'last';
        el.append(last);
        await last.updateComplete;
        await removeWithEnter(last);
        await expect(focused()).to.equal('group');
        await expect(scope).to.be.accessible();
      });
    }

    it('right-to-left, in Arabic', async function () {
      this.timeout(10000);
      const el = await page('light', 'dir="rtl" lang="ar"');
      await expect(el.parentElement!).to.be.accessible();
    });

    it('forced colors', async function () {
      this.timeout(10000);
      await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
      if (!matchMedia('(forced-colors: active)').matches) this.skip();
      // Disabled tags are left out: their text is the system's GrayText, which WebKit's emulated
      // palette draws as #c0c0c0 (1.81:1 on Canvas), and axe doesn't exempt it because the text
      // isn't inside the disabled button. The GrayText itself is asserted in the styling test.
      const el = await page(
        'light',
        '',
        ALL.replace(/<minnow-tag removable disabled[^>]*>[^<]*<\/minnow-tag>/g, ''),
      );
      await expect(tagsOf(el).some((t) => t.disabled)).to.equal(false);
      await expect(el.parentElement!).to.be.accessible();
    });
  });

  describe('minnow-tag-group styling', () => {
    it('wraps its tags with an 8px gap on both axes, and keeps 24px when empty', async () => {
      const el = await fixture<MinnowTagGroup>(
        html`<minnow-tag-group label="Empty"></minnow-tag-group>`,
      );
      const base = getComputedStyle(el.shadowRoot!.querySelector('[part="base"]')!);
      await expect(`${base.display} ${base.flexWrap} ${base.rowGap} ${base.columnGap}`).to.equal(
        'flex wrap 8px 8px',
      );
      await expect(
        el.shadowRoot!.querySelector('[part="base"]')!.getBoundingClientRect().height,
      ).to.equal(24);
    });

    it('draws the focus ring around its base when it takes focus after the last removal', async () => {
      const el = await removableGroup(`<minnow-tag removable>Only</minnow-tag>`);
      await removeWithEnter(tagsOf(el)[0]);
      await expect(focused()).to.equal('group');
      const base = getComputedStyle(el.shadowRoot!.querySelector('[part="base"]')!);
      // :focus-visible after a key press in every engine; the host's own outline is replaced.
      await expect(
        `${base.outlineStyle} ${base.outlineWidth} ${base.borderTopLeftRadius}`,
      ).to.equal('solid 2px 6px');
      await expect(getComputedStyle(el).outlineStyle).to.equal('none');
    });
  });
});

// Stage 7: every property and event set in code, and the locale terms (tag.spec.md, API and
// Built-in text). Removal, focus, and the status are covered by the Stage 5 tests above.
describe('minnow-tag properties set in code', () => {
  it('removable shows and hides the remove button, which follows text changes only while shown', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag>Apples</minnow-tag>`);
    el.removable = true;
    await el.updateComplete;
    await expect(removeButton(el)?.getAttribute('aria-label')).to.equal('Remove Apples');
    await expect(el.hasAttribute('removable')).to.equal(true);
    el.textContent = 'Pears';
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(removeButton(el)!.getAttribute('aria-label')).to.equal('Remove Pears');
    el.removable = false;
    await el.updateComplete;
    await expect(removeButton(el) === null).to.equal(true);
    await expect(el.hasAttribute('removable')).to.equal(false);
  });

  it('disabled, variant, and remove-label update when set in code', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag removable>Apples</minnow-tag>`);
    el.disabled = true;
    el.variant = 'success';
    el.removeLabel = 'Clear the Apples filter';
    await el.updateComplete;
    await expect(
      `${removeButton(el)!.disabled} ${el.getAttribute('variant')} ${removeButton(el)!.getAttribute('aria-label')}`,
    ).to.equal('true success Clear the Apples filter');
    el.disabled = false;
    el.variant = undefined;
    el.removeLabel = undefined;
    await el.updateComplete;
    await expect(
      `${removeButton(el)!.disabled} ${el.hasAttribute('variant')} ${removeButton(el)!.getAttribute('aria-label')}`,
    ).to.equal('false false Remove Apples');
  });

  it('value set in code is sent in minnow-remove; with none, the detail value is empty', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag removable>Apples</minnow-tag>`);
    const values: string[] = [];
    el.addEventListener('minnow-remove', (e) => values.push(e.detail.value));
    removeButton(el)!.click();
    el.value = 'fruit-apples';
    await el.updateComplete;
    removeButton(el)!.click();
    await expect(JSON.stringify(values)).to.equal('["","fruit-apples"]');
    await expect(el.hasAttribute('value')).to.equal(false); // value doesn't reflect
  });

  it('removing the variant attribute goes back to neutral', async () => {
    const el = await fixture<MinnowTag>(html`<minnow-tag variant="danger">Apples</minnow-tag>`);
    el.removeAttribute('variant');
    await el.updateComplete;
    await expect(String(el.variant)).to.equal('undefined');
  });

  it("names the remove button and announces the removal in the page's language", async () => {
    registerTranslation({
      $code: 'x-tag',
      $name: 'Test',
      removeTag: (label) => `Quitar ${label}`,
      tagRemoved: (label) => `${label} quitado`,
    });
    const wrapper = await fixture<HTMLDivElement>(html`<div lang="x-tag"></div>`);
    wrapper.innerHTML = `<minnow-tag-group label="Filtros"><minnow-tag removable>Rojo</minnow-tag><minnow-tag removable>Azul</minnow-tag></minnow-tag-group>`;
    const el = wrapper.querySelector('minnow-tag-group')!;
    await Promise.all(tagsOf(el).map((t) => t.updateComplete));
    await expect(removeButton(tagsOf(el)[0])!.getAttribute('aria-label')).to.equal('Quitar Rojo');
    el.addEventListener('minnow-remove', (e) => (e.target as Element).remove());
    await removeWithEnter(tagsOf(el)[0]);
    await frames(2);
    await expect(statusOf(el)).to.equal('Rojo quitado');
  });
});

describe('minnow-tag-group properties set in code', () => {
  it('label names the list and clearing it removes the name', async () => {
    const el = await fixture<MinnowTagGroup>(html`<minnow-tag-group></minnow-tag-group>`);
    el.label = 'Keywords';
    await el.updateComplete;
    await expect(String(internalsOf(el).ariaLabel)).to.equal('Keywords');
    await expect(el.hasAttribute('label')).to.equal(false); // label doesn't reflect
    el.label = '';
    await el.updateComplete;
    await expect(String(internalsOf(el).ariaLabel)).to.equal('null');
  });

  it("an author's aria-labelledby on the host names the list, with no label", async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <h2 id="kw">Keywords</h2>
        <minnow-tag-group aria-labelledby="kw"></minnow-tag-group>
      </div>`,
    );
    const el = wrapper.querySelector('minnow-tag-group')!;
    await el.updateComplete;
    await expect(String(internalsOf(el).ariaLabel)).to.equal('null');
    await expect(el.getAttribute('aria-labelledby')).to.equal('kw');
    await expect(wrapper).to.be.accessible();
  });

  it('a group that leaves the page forgets pending removals and stops watching its tags', async () => {
    const el = await removableGroup(FOUR, false);
    const parent = el.parentElement!;
    await removeWithEnter(tagsOf(el)[0]);
    el.remove();
    tagsOf(el)[0].remove();
    parent.append(el);
    await frames(2);
    await expect(statusOf(el)).to.equal('');
  });
});

describe("axe's list rules across a shadow boundary (measured in Stage 1, decision C)", () => {
  // Why the group's list role is on its host: a shadow list around a slot fails axe on the
  // author's page, though Chromium's tree is right. If these start passing, axe has learned to
  // follow the slot: the placement decision can be revisited (tag.spec.md, Flagged risks).
  let n = 0;
  async function shadowList(inner: string): Promise<HTMLElement> {
    const name = `x-tag-probe-${++n}`;
    customElements.define(
      name,
      class extends HTMLElement {
        constructor() {
          super();
          this.attachShadow({ mode: 'open' }).innerHTML = inner;
        }
      },
    );
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<${name}><minnow-tag removable>Apples</minnow-tag><minnow-tag removable>Pears</minnow-tag></${name}>`;
    await Promise.all([...wrapper.querySelectorAll('minnow-tag')].map((t) => t.updateComplete));
    return wrapper;
  }

  it('a shadow <ul> around the slot fails only the list rule', async () => {
    const wrapper = await shadowList('<ul aria-label="Fruit"><slot></slot></ul>');
    await expect(wrapper).not.to.be.accessible();
    await expect(wrapper).to.be.accessible({ ignoredRules: ['list'] });
  });

  it('a shadow role="list" around the slot fails only aria-required-children', async () => {
    const wrapper = await shadowList('<div role="list" aria-label="Fruit"><slot></slot></div>');
    await expect(wrapper).not.to.be.accessible();
    await expect(wrapper).to.be.accessible({ ignoredRules: ['aria-required-children'] });
  });
});
