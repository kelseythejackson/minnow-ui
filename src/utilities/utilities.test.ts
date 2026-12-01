import { expect, fixture } from '@open-wc/testing';
import { html } from 'lit';
import { emulateMedia, sendKeys, setViewport } from '@web/test-runner-commands';

/*
 * Utility classes (utilities.spec.md, Testing): computed styles for each class and responsive
 * variant, RTL for the logical ones, specificity, axe for visually hidden, resets, and prose, and
 * the FOUCE rule. The CSS is plain, so each test renders light-DOM markup in the test page with
 * the token, style, and layout stylesheets loaded.
 */

const SHEETS = ['/src/tokens/tokens.css', '/src/utilities/style.css', '/src/utilities/layout.css'];

before(async () => {
  await Promise.all(
    SHEETS.map((href) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
      document.head.append(link);
      return loaded;
    }),
  );
});

afterEach(async () => {
  document.documentElement.removeAttribute('data-minnow-theme');
  document.documentElement.classList.remove('mn-loading');
  await setViewport({ width: 800, height: 600 });
  await emulateMedia({ forcedColors: 'none' }).catch(() => undefined);
});

async function render(markup: string): Promise<HTMLElement> {
  const wrapper = await fixture<HTMLDivElement>(html`<div style="inline-size: 800px"></div>`);
  wrapper.innerHTML = markup;
  return wrapper.firstElementChild as HTMLElement;
}

const cs = (el: Element) => getComputedStyle(el);

/** A token's computed value, resolved through a probe so it compares with computed styles. */
function token(name: string, property = 'gap'): string {
  const probe = document.createElement('div');
  probe.style.setProperty(property, `var(${name})`);
  probe.style.display = 'flex';
  probe.style.borderStyle = 'solid';
  probe.style.outlineStyle = 'solid';
  document.body.append(probe);
  const value = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return value;
}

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

/** Every style rule in the utility sheets, including those inside @media. */
function utilityRules(): CSSStyleRule[] {
  const out: CSSStyleRule[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) out.push(rule);
      else if (rule instanceof CSSMediaRule) walk(rule.cssRules);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href?.includes('/src/utilities/')) walk(sheet.cssRules);
  }
  return out;
}

/** Classes, attributes, and pseudo-classes in a selector, ignoring anything inside :where(). */
function classLevel(selector: string): number {
  let stripped = '';
  let depth = 0;
  for (let i = 0; i < selector.length; i++) {
    if (depth === 0 && selector.startsWith(':where(', i)) {
      depth = 1;
      i += ':where('.length - 1;
      continue;
    }
    if (depth > 0) {
      if (selector[i] === '(') depth++;
      if (selector[i] === ')') depth--;
      continue;
    }
    stripped += selector[i];
  }
  const classes = stripped.match(/\.[\w-]+(\\@\w+)?/g)?.length ?? 0;
  const attrs = stripped.match(/\[/g)?.length ?? 0;
  const pseudo = stripped.match(/(^|[^:]):(?!:|not\(|is\(|has\()[\w-]+/g)?.length ?? 0;
  const ids = stripped.match(/#[\w-]+/g)?.length ?? 0;
  return ids * 100 + classes + attrs + pseudo;
}

describe('utilities: rules', () => {
  it('loads both sheets', () => {
    const selectors = utilityRules().map((r) => r.selectorText);
    expect(selectors.length).to.be.greaterThan(300);
    expect(selectors).to.include('.mn-stack');
    expect(selectors).to.include('.mn-prose');
  });

  it('keeps every selector at one class of specificity or less', async () => {
    const over = utilityRules()
      .flatMap((r) => r.selectorText.split(/,(?![^(]*\))/))
      .map((s) => s.trim())
      .filter((s) => classLevel(s) > 1);
    await expect(over.join(' | ')).to.equal('');
  });

  it('uses !important only in mn-visually-hidden', async () => {
    const offenders = utilityRules()
      .filter((r) => /!important/.test(r.cssText))
      .map((r) => r.selectorText)
      .filter((s) => !s.includes('mn-visually-hidden'));
    await expect(offenders.join(' | ')).to.equal('');
  });

  it('uses no physical left or right properties', async () => {
    const physical = utilityRules().filter((r) =>
      /(^|[\s;{])(margin|padding|border)-(left|right)|(^|[\s;{])(left|right|width|height):/.test(
        r.style.cssText,
      ),
    );
    await expect(physical.map((r) => r.selectorText).join(' | ')).to.equal('');
  });
});

describe('utilities: layout', () => {
  it('mn-stack is a column with the default gap, and mn-gap overrides it', async () => {
    const el = await render(`<div class="mn-stack"><p>a</p><p>b</p></div>`);
    await expect([cs(el).display, cs(el).flexDirection].join()).to.equal('flex,column');
    await expect(cs(el).rowGap).to.equal(token('--minnow-space-4'));
    el.classList.add('mn-gap--8');
    await expect(cs(el).rowGap).to.equal(token('--minnow-space-8'));
  });

  it('mn-stack--split-after-n pushes the rest to the end', async () => {
    const el = await render(
      `<div class="mn-stack mn-stack--split-after-1" style="block-size: 300px">
        <div>a</div><div>b</div></div>`,
    );
    const [a, b] = Array.from(el.children);
    await expect(cs(a).marginBlockEnd).to.not.equal('0px');
    await expect(Math.round(b.getBoundingClientRect().bottom)).to.equal(
      Math.round(el.getBoundingClientRect().bottom),
    );
  });

  it('mn-cluster wraps, centers, and uses the small gap', async () => {
    const el = await render(`<div class="mn-cluster"><span>a</span><span>b</span></div>`);
    await expect([cs(el).display, cs(el).flexWrap, cs(el).alignItems].join()).to.equal(
      'flex,wrap,center',
    );
    await expect(cs(el).columnGap).to.equal(token('--minnow-space-2'));
  });

  it('mn-split pushes two groups to opposite ends, in RTL too', async () => {
    const el = await render(
      `<div class="mn-split"><span id="a">a</span><span id="b">b</span></div>`,
    );
    const a = el.querySelector('#a')!.getBoundingClientRect();
    const b = el.querySelector('#b')!.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    await expect([Math.round(a.left - box.left), Math.round(box.right - b.right)].join()).to.equal(
      '0,0',
    );
    el.dir = 'rtl';
    const ar = el.querySelector('#a')!.getBoundingClientRect();
    await expect(Math.round(box.right - ar.right)).to.equal(0);
  });

  it('mn-flank keeps the sidebar at its size and stacks when the main side is too narrow', async () => {
    const el = await render(
      `<div class="mn-flank mn-gap--0" style="--mn-flank-size: 200px">
        <div id="side">side</div><div id="main">main</div></div>`,
    );
    const side = el.querySelector('#side')!;
    const main = el.querySelector('#main')!;
    await expect(side.getBoundingClientRect().top).to.equal(main.getBoundingClientRect().top);
    // The fixed side grows by 1/1000 of the free space (flex-grow 1 against 999).
    expect(side.getBoundingClientRect().width).to.be.closeTo(200, 1);
    expect(main.getBoundingClientRect().width).to.be.closeTo(600, 1);
    el.style.setProperty('--mn-flank-size', '500px');
    expect(main.getBoundingClientRect().top).to.be.greaterThan(side.getBoundingClientRect().top);
  });

  it('mn-flank--end puts the sized side at the inline end', async () => {
    const el = await render(
      `<div class="mn-flank mn-flank--end mn-gap--0" style="--mn-flank-size: 200px">
        <div id="main">main</div><div id="side">side</div></div>`,
    );
    const side = el.querySelector('#side')!.getBoundingClientRect();
    const main = el.querySelector('#main')!.getBoundingClientRect();
    await expect([side.width, main.width].map((w) => Math.round(w / 100)).join()).to.equal('2,6');
    expect(side.left).to.be.greaterThan(main.left);
  });

  it('mn-frame sets the ratio and fills it with the media', async () => {
    const el = await render(
      `<div class="mn-frame mn-frame--4x3" style="inline-size: 400px"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></div>`,
    );
    await expect(Math.round(el.getBoundingClientRect().height)).to.equal(300);
    const img = el.querySelector('img')!;
    await expect(
      [cs(img).objectFit, Math.round(img.getBoundingClientRect().height)].join(),
    ).to.equal('cover,300');
    el.className = 'mn-frame';
    await expect(Math.round(el.getBoundingClientRect().height)).to.equal(225);
  });

  it('mn-grid--cols-n makes equal columns', async () => {
    const el = await render(
      `<div class="mn-grid mn-grid--cols-4 mn-gap--0"><div></div><div></div><div></div><div></div></div>`,
    );
    await expect(cs(el).gridTemplateColumns).to.equal('200px 200px 200px 200px');
  });

  it('mn-grid--rows-n sets rows', async () => {
    const el = await render(`<div class="mn-grid mn-grid--rows-3"></div>`);
    await expect(cs(el).gridTemplateRows.split(' ').length).to.equal(3);
  });

  it('mn-grid--fit fits columns of at least --mn-grid-min, never wider than the container', async () => {
    const el = await render(
      `<div class="mn-grid mn-grid--fit mn-gap--0" style="--mn-grid-min: 250px"><div></div><div></div><div></div></div>`,
    );
    await expect(cs(el).gridTemplateColumns.split(' ').length).to.equal(3);
    el.style.setProperty('--mn-grid-min', '1000px');
    await expect(cs(el).gridTemplateColumns).to.equal('800px');
  });

  it('mn-grid--fit defaults to the grid-min token', async () => {
    const el = await render(`<div class="mn-grid mn-grid--fill mn-gap--0"><div></div></div>`);
    // 800px / 16rem (256px) = 3 tracks with auto-fill, even with one child.
    await expect(cs(el).gridTemplateColumns.split(' ').length).to.equal(3);
  });

  it('flex, wrap, alignment, and justify classes set their properties', async () => {
    const el = await render(
      `<div class="mn-flex mn-flex--column mn-wrap mn-align--baseline mn-justify--between"><span class="mn-align-self--end">a</span></div>`,
    );
    await expect(
      [cs(el).display, cs(el).flexDirection, cs(el).flexWrap, cs(el).alignItems].join(),
    ).to.equal('flex,column,wrap,baseline');
    await expect(cs(el).justifyContent).to.equal('space-between');
    await expect(cs(el.firstElementChild!).alignSelf).to.equal('end');
    el.className = 'mn-inline-flex mn-nowrap mn-justify--evenly';
    await expect([cs(el).display, cs(el).flexWrap, cs(el).justifyContent].join()).to.equal(
      'inline-flex,nowrap,space-evenly',
    );
  });

  it('row and column gaps set one axis', async () => {
    const el = await render(`<div class="mn-grid mn-row-gap--1 mn-column-gap--6"></div>`);
    await expect([cs(el).rowGap, cs(el).columnGap].join()).to.equal(
      [token('--minnow-space-1'), token('--minnow-space-6')].join(),
    );
  });

  it('mn-width--* is a width from the width tokens that never overflows its container', async () => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'];
    const got: string[] = [];
    for (const size of sizes) {
      const el = await render(`<div class="mn-width--${size}"></div>`);
      got.push(String(Math.round(el.getBoundingClientRect().width)));
    }
    await expect(got.join()).to.equal('256,320,384,512,576');
    const narrow = await render(
      `<div style="inline-size: 200px"><div class="mn-width--xl"></div></div>`,
    );
    await expect(Math.round(narrow.firstElementChild!.getBoundingClientRect().width)).to.equal(200);
    const full = await render(
      `<div style="display: flex"><div class="mn-width--full"></div></div>`,
    );
    await expect(Math.round(full.firstElementChild!.getBoundingClientRect().width)).to.equal(800);
  });

  it('mn-max-width--* caps the width; --measure uses the prose measure', async () => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'];
    const got: string[] = [];
    for (const size of sizes) {
      const el = await render(`<div class="mn-max-width--${size}"></div>`);
      got.push(String(Math.round(el.getBoundingClientRect().width)));
    }
    await expect(got.join()).to.equal('256,320,384,512,576');
    const shrinks = await render(
      `<div class="mn-max-width--xl" style="display: inline-block">ab</div>`,
    );
    // 65ch of long text: capped well below the 800px container.
    const measure = await render(`<p class="mn-max-width--measure">${'word '.repeat(200)}</p>`);
    const measureWidth = measure.getBoundingClientRect().width;
    await expect(
      [shrinks.getBoundingClientRect().width < 100, measureWidth < 800, measureWidth > 300].join(),
    ).to.equal('true,true,true');
  });

  it('a theme can change the widths through the tokens', async () => {
    const el = await render(`<div class="mn-width--md" style="--minnow-width-md: 300px"></div>`);
    await expect(Math.round(el.getBoundingClientRect().width)).to.equal(300);
  });

  it('responsive variants apply from their breakpoint up', async () => {
    const el = await render(
      `<div class="mn-grid mn-grid--cols-1 mn-grid--cols-2@sm mn-grid--cols-3@md mn-grid--cols-4@lg mn-grid--cols-6@xl mn-gap--2@md mn-flex--column mn-justify--center@lg"></div>`,
    );
    const cols = () => cs(el).gridTemplateColumns.split(' ').length;
    const steps: Array<[number, number]> = [
      [500, 1],
      [640, 2],
      [768, 3],
      [1024, 4],
      [1280, 6],
    ];
    const seen: string[] = [];
    for (const [width, expected] of steps) {
      await setViewport({ width, height: 600 });
      seen.push(`${width}:${cols()}/${expected}`);
    }
    await expect(seen.every((s) => s.split(':')[1].split('/')[0] === s.split('/')[1])).to.equal(
      true,
      seen.join(' '),
    );
    await setViewport({ width: 500, height: 600 });
    await expect([cs(el).rowGap, cs(el).justifyContent].join()).to.equal(
      [token('--minnow-space-4'), 'normal'].join(),
    );
    await setViewport({ width: 1024, height: 600 });
    await expect([cs(el).rowGap, cs(el).justifyContent].join()).to.equal(
      [token('--minnow-space-2'), 'center'].join(),
    );
  });

  it('flex direction and wrapping have responsive variants', async () => {
    const el = await render(
      `<div class="mn-flex mn-flex--column mn-flex--row@md mn-wrap@md"></div>`,
    );
    await setViewport({ width: 500, height: 600 });
    await expect([cs(el).flexDirection, cs(el).flexWrap].join()).to.equal('column,nowrap');
    await setViewport({ width: 800, height: 600 });
    await expect([cs(el).flexDirection, cs(el).flexWrap].join()).to.equal('row,wrap');
  });
});

describe('utilities: style', () => {
  it('mn-fg and mn-bg colors meet 4.5:1 on their surfaces, in light and dark', async () => {
    const results: string[] = [];
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const page = await render(
        `<div class="mn-bg--surface">${[
          'default',
          'subtle',
          'link',
          'info',
          'success',
          'warning',
          'danger',
        ]
          .map((t) => `<span class="mn-fg--${t}">${t}</span>`)
          .join('')}</div>`,
      );
      const bg = cs(page).backgroundColor;
      for (const span of Array.from(page.children)) {
        results.push(`${theme} ${span.className} ${contrast(cs(span).color, bg).toFixed(2)}`);
      }
      for (const tone of [
        'surface',
        'raised',
        'inverse',
        'selected',
        'info',
        'success',
        'warning',
        'danger',
      ]) {
        const el = await render(`<div class="mn-bg--${tone}">x</div>`);
        results.push(
          `${theme} mn-bg--${tone} ${contrast(cs(el).color, cs(el).backgroundColor).toFixed(2)}`,
        );
      }
      const inv = await render(
        `<div class="mn-bg--inverse"><span class="mn-fg--inverse">x</span></div>`,
      );
      results.push(
        `${theme} fg-inverse ${contrast(cs(inv.firstElementChild!).color, cs(inv).backgroundColor).toFixed(2)}`,
      );
    }
    const low = results.filter((r) => Number(r.split(' ').pop()) < 4.5);
    await expect(low.join(' | ')).to.equal('');
  });

  it('mn-border draws a token border; modifiers change only its color', async () => {
    const el = await render(`<div class="mn-border">x</div>`);
    await expect([cs(el).borderInlineStartStyle, cs(el).borderBlockEndStyle].join()).to.equal(
      'solid,solid',
    );
    await expect(cs(el).borderTopWidth).to.equal(
      token('--minnow-border-width', 'border-top-width'),
    );
    const before = cs(el).borderTopColor;
    el.classList.add('mn-border--danger');
    await expect(cs(el).borderTopColor).to.not.equal(before);
    await expect(cs(el).borderTopStyle).to.equal('solid');
  });

  it('mn-border stays visible in forced colors', async () => {
    const supported = await emulateMedia({ forcedColors: 'active' }).then(
      () => true,
      () => false,
    );
    if (!supported) return;
    const el = await render(`<div class="mn-border mn-bg--info">x</div>`);
    await expect([cs(el).borderTopStyle, cs(el).borderTopWidth !== '0px'].join()).to.equal(
      'solid,true',
    );
  });

  it('mn-rounded uses the radius tokens', async () => {
    const el = await render(`<div class="mn-rounded--control">x</div>`);
    await expect(cs(el).borderTopLeftRadius).to.equal(
      token('--minnow-radius-control', 'border-top-left-radius'),
    );
    el.className = 'mn-rounded--none';
    await expect(cs(el).borderTopLeftRadius).to.equal('0px');
  });

  it('text classes set size, weight, leading, tracking, and alignment', async () => {
    const el = await render(
      `<p class="mn-text--2xl mn-weight--strong mn-leading--tight mn-tracking--wide mn-text-align--end">x</p>`,
    );
    await expect(cs(el).fontSize).to.equal(token('--minnow-font-size-2xl', 'font-size'));
    await expect(cs(el).fontWeight).to.equal(token('--minnow-font-weight-strong', 'font-weight'));
    // --minnow-letter-spacing-wide is 0.04em, so it scales with the font size.
    await expect(
      (parseFloat(cs(el).letterSpacing) / parseFloat(cs(el).fontSize)).toFixed(2),
    ).to.equal('0.04');
    await expect(cs(el).textAlign).to.equal('end');
    const px = parseFloat(cs(el).fontSize);
    await expect(Math.round((parseFloat(cs(el).lineHeight) / px) * 10)).to.equal(12);
  });

  it('text size and alignment have responsive variants', async () => {
    const el = await render(
      `<p class="mn-text--md mn-text--3xl@lg mn-text-align--center@sm">x</p>`,
    );
    await setViewport({ width: 500, height: 600 });
    await expect([cs(el).fontSize, cs(el).textAlign].join()).to.equal(
      [token('--minnow-font-size-md', 'font-size'), 'start'].join(),
    );
    await setViewport({ width: 1024, height: 600 });
    await expect([cs(el).fontSize, cs(el).textAlign].join()).to.equal(
      [token('--minnow-font-size-3xl', 'font-size'), 'center'].join(),
    );
  });

  // Role: [line height, weight, letter spacing in em]. Sizes are checked against the tokens.
  const ROLES: Record<string, [number, number, number]> = {
    'display-lg': [1.1, 600, -0.01],
    'display-md': [1.1, 600, -0.01],
    'headline-lg': [1.2, 600, -0.01],
    'headline-md': [1.2, 600, 0],
    'headline-sm': [1.3, 600, 0],
    'title-md': [1.4, 600, 0],
    'title-sm': [1.4, 600, 0],
    'body-lg': [1.5, 400, 0],
    'body-md': [1.5, 400, 0],
    'body-sm': [1.5, 400, 0],
    'label-md': [1.25, 600, 0],
    'label-sm': [1.25, 600, 0],
    caption: [1.4, 400, 0.04],
  };

  it('mn-type--<role> sets size, line height, weight, and letter spacing from the role tokens', async () => {
    const el = await render(
      Object.keys(ROLES)
        .map((r) => `<p class="mn-type--${r}">x</p>`)
        .join(''),
    );
    const got: string[] = [];
    const want: string[] = [];
    Array.from(el.parentElement!.children).forEach((p, i) => {
      const role = Object.keys(ROLES)[i];
      const [lh, weight, tracking] = ROLES[role];
      const px = parseFloat(cs(p).fontSize);
      got.push(
        [
          role,
          cs(p).fontSize,
          (parseFloat(cs(p).lineHeight) / px).toFixed(2),
          cs(p).fontWeight,
          ((parseFloat(cs(p).letterSpacing) || 0) / px).toFixed(2),
        ].join(' '),
      );
      want.push(
        [
          role,
          token(`--minnow-type-${role}-font-size`, 'font-size'),
          lh.toFixed(2),
          String(weight),
          tracking.toFixed(2),
        ].join(' '),
      );
    });
    await expect(got.join(' | ')).to.equal(want.join(' | '));
  });

  it('display and headline sizes are fluid between 40em and 80em; body sizes are fixed', async () => {
    const el = await render(
      `<div><p class="mn-type--display-lg">x</p><p class="mn-type--headline-md">x</p><p class="mn-type--body-md">x</p></div>`,
    );
    const [display, headline, body] = Array.from(el.children);
    const sizes = () => [display, headline, body].map((p) => cs(p).fontSize).join();
    const seen: string[] = [];
    for (const width of [320, 640, 960, 1280, 1920]) {
      await setViewport({ width, height: 600 });
      seen.push(`${width}:${sizes()}`);
    }
    await expect(seen.join(' ')).to.equal(
      '320:36px,22px,16px 640:36px,22px,16px 960:42px,23px,16px 1280:48px,24px,16px 1920:48px,24px,16px',
    );
  });

  it('type roles have responsive variants', async () => {
    const el = await render(`<h1 class="mn-type--body-md mn-type--headline-sm@md">x</h1>`);
    await setViewport({ width: 500, height: 600 });
    await expect([cs(el).fontSize, cs(el).fontWeight].join()).to.equal('16px,400');
    await setViewport({ width: 1024, height: 600 });
    await expect([cs(el).fontSize, cs(el).fontWeight].join()).to.equal('20px,600');
  });

  it('a theme that changes the semantic steps on :root changes the roles; a nested override does not', async () => {
    // Custom properties resolve var() where they are declared, so roles (declared on :root)
    // follow only overrides made on :root. To restyle a role in one area, set the role token.
    const root = document.documentElement.style;
    root.setProperty('--minnow-font-weight-strong', '700');
    root.setProperty('--minnow-font-size-lg', '1.25rem');
    try {
      const el = await render(
        `<div><p class="mn-type--title-md">x</p><p class="mn-type--title-md" style="--minnow-font-weight-strong: 300">x</p><p class="mn-type--title-md" style="--minnow-type-title-md-font-weight: 300">x</p></div>`,
      );
      const [themed, nested, role] = Array.from(el.children);
      await expect(
        [
          cs(themed).fontWeight,
          cs(themed).fontSize,
          cs(nested).fontWeight,
          cs(role).fontWeight,
        ].join(),
      ).to.equal('700,20px,700,300');
    } finally {
      root.removeProperty('--minnow-font-weight-strong');
      root.removeProperty('--minnow-font-size-lg');
    }
  });

  it('mn-truncate and mn-clamp cut text visually only', async () => {
    const long = 'word '.repeat(200);
    const el = await render(
      `<div style="inline-size: 200px; line-height: 20px"><p class="mn-truncate">${long}</p><p class="mn-clamp--2">${long}</p></div>`,
    );
    const [t, c] = Array.from(el.children) as HTMLElement[];
    await expect([cs(t).textOverflow, cs(t).whiteSpace].join()).to.equal('ellipsis,nowrap');
    const lines = Math.round(c.getBoundingClientRect().height / 20);
    await expect(lines).to.equal(2);
    await expect(c.textContent).to.equal(long);
  });

  it('text uses logical alignment, so start follows RTL', async () => {
    const el = await render(
      `<div dir="rtl" style="inline-size: 400px"><p class="mn-text-align--start"><span>x</span></p></div>`,
    );
    const p = el.firstElementChild!;
    const span = p.firstElementChild!;
    await expect(
      Math.round(p.getBoundingClientRect().right - span.getBoundingClientRect().right),
    ).to.equal(0);
  });
});

describe('utilities: native resets', () => {
  it('mn-reset-button removes chrome and keeps a focus ring', async () => {
    const el = await render(`<button class="mn-reset-button">Go</button>`);
    await expect(
      [cs(el).borderTopStyle, cs(el).paddingInlineStart, cs(el).backgroundColor].join(),
    ).to.equal('none,0px,rgba(0, 0, 0, 0)');
    const before = document.createElement('button');
    el.before(before);
    before.focus();
    await sendKeys({ press: 'Tab' });
    if (document.activeElement === el) {
      await expect([cs(el).outlineStyle, cs(el).outlineWidth !== '0px'].join()).to.equal(
        'solid,true',
      );
    }
    before.remove();
    await expect(el.parentElement).to.be.accessible();
  });

  it('mn-reset-input removes chrome and keeps a focus ring', async () => {
    const el = await render(`<input class="mn-reset-input" aria-label="Search">`);
    await expect(cs(el).borderTopStyle).to.equal('none');
    el.focus();
    await expect([cs(el).outlineStyle, cs(el).outlineWidth !== '0px'].join()).to.equal(
      'solid,true',
    );
    await expect(el.parentElement).to.be.accessible();
  });

  it('mn-reset-list removes markers and indent, and stays a list', async () => {
    const el = await render(`<ul class="mn-reset-list" role="list"><li>a</li><li>b</li></ul>`);
    await expect(
      [cs(el).listStyleType, cs(el).paddingInlineStart, cs(el).marginBlockStart].join(),
    ).to.equal('none,0px,0px');
    await expect(el.parentElement).to.be.accessible();
  });

  it('mn-reset-fieldset removes its border and spacing', async () => {
    const el = await render(
      `<fieldset class="mn-reset-fieldset"><legend>Size</legend><label><input type="radio" name="s"> S</label></fieldset>`,
    );
    await expect(
      [cs(el).borderTopStyle, cs(el).paddingInlineStart, cs(el).marginInlineStart].join(),
    ).to.equal('none,0px,0px');
    await expect(cs(el.querySelector('legend')!).paddingInlineStart).to.equal('0px');
    await expect(el.parentElement).to.be.accessible();
  });

  it('an author class beats a reset (one class of specificity, later in the cascade)', async () => {
    const style = document.createElement('style');
    style.textContent = '.my-pad { padding: 7px; }';
    document.head.append(style);
    const el = await render(`<fieldset class="mn-reset-fieldset my-pad"></fieldset>`);
    await expect(cs(el).paddingInlineStart).to.equal('7px');
    style.remove();
  });
});

describe('utilities: prose', () => {
  const article = `<article class="mn-prose">
    <h2>Heading</h2><p>Text with <a href="#x">a link</a> and <code>code</code>.</p>
    <ul><li>one</li><li>two</li></ul><blockquote>Quote</blockquote>
    <pre><code>pre</code></pre>
    <table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>
    <img alt="Example" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
  </article>`;

  it('caps the line length and spaces its children', async () => {
    const el = await render(article);
    await expect(cs(el).maxInlineSize).to.not.equal('none');
    const p = el.querySelector('p')!;
    await expect(cs(p).marginBlockStart).to.equal(token('--minnow-space-4', 'margin-block-start'));
    await expect(cs(el.querySelector('h2')!).marginBlockStart).to.equal('0px');
    await expect(cs(el.querySelector('h2')!).fontSize).to.equal(
      token('--minnow-font-size-2xl', 'font-size'),
    );
  });

  it('underlines links, with the link colors and a focus ring', async () => {
    const el = await render(article);
    const a = el.querySelector('a')!;
    await expect(cs(a).textDecorationLine).to.equal('underline');
    await expect(cs(a).color).to.equal(token('--minnow-color-link', 'color'));
    a.focus();
    if (a.matches(':focus-visible')) {
      await expect(cs(a).outlineStyle).to.equal('solid');
    }
  });

  it('uses the code font token and a raised surface for code', async () => {
    const el = await render(article);
    const code = el.querySelector('p code')!;
    await expect(cs(code).backgroundColor).to.equal(
      token('--minnow-color-surface-raised', 'background-color'),
    );
    await expect(cs(el.querySelector('pre code')!).backgroundColor).to.equal('rgba(0, 0, 0, 0)');
  });

  it('a page class beats prose styles (they are :where())', async () => {
    const style = document.createElement('style');
    style.textContent = '.big { font-size: 40px; }';
    document.head.append(style);
    const el = await render(`<div class="mn-prose"><h2 class="big">x</h2></div>`);
    await expect(cs(el.querySelector('h2')!).fontSize).to.equal('40px');
    style.remove();
  });

  it('passes axe, in light and dark', async () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.setAttribute('data-minnow-theme', theme);
      const el = await render(`<div class="mn-bg--surface">${article}</div>`);
      await expect(el).to.be.accessible();
    }
  });
});

describe('utilities: visually hidden', () => {
  it('hides content from sight and keeps it in the accessible name', async () => {
    const el = await render(
      `<button><svg aria-hidden="true" width="16" height="16"></svg><span class="mn-visually-hidden">Close</span></button>`,
    );
    const span = el.querySelector('span')!;
    const box = span.getBoundingClientRect();
    await expect([box.width, box.height, cs(span).position].join()).to.equal('1,1,absolute');
    await expect(span.textContent).to.equal('Close');
    await expect(el.parentElement).to.be.accessible();
  });

  it('wins over display and size rules', async () => {
    const el = await render(
      `<span class="mn-visually-hidden mn-flex" style="inline-size: 300px; position: static">Text</span>`,
    );
    await expect([el.getBoundingClientRect().width, cs(el).position].join()).to.equal('1,absolute');
  });

  it('--focusable shows a skip link while it has focus', async () => {
    const el = await render(
      `<div><button id="before">before</button><a class="mn-visually-hidden--focusable" href="#main">Skip to content</a></div>`,
    );
    const link = el.querySelector('a')!;
    await expect(link.getBoundingClientRect().width).to.equal(1);
    el.querySelector<HTMLButtonElement>('#before')!.focus();
    await sendKeys({ press: 'Tab' });
    link.focus();
    expect(link.getBoundingClientRect().width).to.be.greaterThan(1);
    link.blur();
    await expect(link.getBoundingClientRect().width).to.equal(1);
    await expect(el).to.be.accessible();
  });

  it('has responsive variants that hide from a breakpoint up', async () => {
    const el = await render(`<span class="mn-visually-hidden@md">Label</span>`);
    await setViewport({ width: 500, height: 600 });
    expect(el.getBoundingClientRect().width).to.be.greaterThan(1);
    await setViewport({ width: 800, height: 600 });
    await expect(el.getBoundingClientRect().width).to.equal(1);
  });
});

describe('utilities: FOUC and FOUCE', () => {
  it('mn-defined hides undefined elements, keeping their space, until they register', async () => {
    const name = `mn-test-late-${Math.random().toString(36).slice(2)}`;
    // Inserted straight into <body>: inside the test fixture's wrapper, WebKit (Playwright) kept the
    // element hidden after it was defined, though the same markup in <body>, a template clone, a Lit
    // render, and an innerHTML insertion all updated (measured 2026-11-29; cause unverified).
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div class="mn-defined"><${name} style="display: block; block-size: 20px">x</${name}></div>`,
    );
    const el = document.body.lastElementChild!;
    const child = el.firstElementChild!;
    await expect([cs(child).visibility, child.getBoundingClientRect().height].join()).to.equal(
      'hidden,20',
    );
    await new Promise((r) => setTimeout(r, 50));
    customElements.define(name, class extends HTMLElement {});
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const visible = cs(child).visibility;
    el.remove();
    await expect(visible).to.equal('visible');
  });

  it('elements outside mn-defined are not affected', async () => {
    const el = await render(`<mn-test-never-defined>x</mn-test-never-defined>`);
    await expect(cs(el).visibility).to.equal('visible');
  });

  it('mn-loading on <html> sets the motion durations to zero', async () => {
    const el = await render(
      `<div style="transition-duration: var(--minnow-motion-duration-short)"></div>`,
    );
    await expect(cs(el).transitionDuration).to.not.equal('0s');
    document.documentElement.classList.add('mn-loading');
    await expect(cs(el).transitionDuration).to.equal('0s');
    document.documentElement.classList.remove('mn-loading');
    await expect(cs(el).transitionDuration).to.not.equal('0s');
  });
});
