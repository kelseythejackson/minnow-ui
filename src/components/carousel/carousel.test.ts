import { html } from 'lit';
import { lookup } from '../../internal/localize.js';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { MinnowCarousel, MinnowCarouselSlide } from './carousel.js';
import { rotationTick } from './carousel.js';

type WithInternals = { internals: ElementInternals };
const internalsOf = (el: Element) => (el as unknown as WithInternals).internals;
const ids = (els: readonly Element[] | null | undefined) => (els ?? []).map((e) => e.id).join();

/** Renders markup in a wrapper and returns its first carousel, rendered. */
async function carousel(markup: string): Promise<MinnowCarousel> {
  const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
  wrapper.innerHTML = markup;
  const el = wrapper.querySelector('minnow-carousel')!;
  await el.updateComplete;
  for (const slide of el.slides) await slide.updateComplete;
  await el.updateComplete;
  return el;
}

const part = (el: MinnowCarousel, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const parts = (el: MinnowCarousel, name: string) => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>(`[part~="${name}"]`),
];

const THREE = `<minnow-carousel label="Featured">
  <minnow-carousel-slide id="s1" label="Spring sale"><a href="#a">Shop</a></minnow-carousel-slide>
  <minnow-carousel-slide id="s2" label="New in store"><a href="#b">See</a></minnow-carousel-slide>
  <minnow-carousel-slide id="s3"><h3 id="s3-title">Free returns</h3><a href="#c">How</a></minnow-carousel-slide>
</minnow-carousel>`;

describe('minnow-carousel', () => {
  it('registers both elements, renders their bases, finds the slides, and wraps goTo', async () => {
    const el = await carousel(THREE);
    await expect(customElements.get('minnow-carousel') === MinnowCarousel).to.equal(true);
    await expect(customElements.get('minnow-carousel-slide') === MinnowCarouselSlide).to.equal(
      true,
    );
    await expect(el.shadowRoot?.querySelector('[part="slides"] slot') !== null).to.equal(true);
    await expect(el.slides.map((s) => s.id).join()).to.equal('s1,s2,s3');
    await expect(
      `${el.index} ${el.autoplay} ${el.interval} ${el.picker} ${el.group} ${el.playing}`,
    ).to.equal('0 false 6000 none false false');
    el.previous();
    await expect(el.index).to.equal(2);
    el.next();
    el.next();
    await expect(el.index).to.equal(1);
    // No formatter by default: unnamed slides use the locale's `slideOf` term.
    await expect(
      `${el.slideLabelFormatter === undefined} ${lookup('en', 'slideOf')(3, 5)}`,
    ).to.equal('true 3 of 5');
  });
});

describe('minnow-carousel semantics', () => {
  it('the host: region, described as "carousel", named by label', async () => {
    const el = await carousel(THREE);
    const i = internalsOf(el);
    await expect(`${i.role} ${i.ariaRoleDescription} ${i.ariaLabel}`).to.equal(
      'region carousel Featured',
    );
  });

  it('group: the group role instead of a region landmark', async () => {
    const el = await carousel(THREE);
    el.group = true;
    await el.updateComplete;
    await expect(internalsOf(el).role).to.equal('group');
  });

  it('labelledby names it by element reflection and wins over label', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<h2 id="t">Stories</h2><minnow-carousel labelledby="t" label="X">
      <minnow-carousel-slide>1</minnow-carousel-slide></minnow-carousel>`;
    const el = wrapper.querySelector('minnow-carousel')!;
    await el.updateComplete;
    const i = internalsOf(el);
    await expect(`${i.ariaLabel} [${ids(i.ariaLabelledByElements)}]`).to.equal('null [t]');
  });

  it('role-description localizes the word for "carousel" and slide-role-description for "slide"', async () => {
    const el = await carousel(THREE);
    el.roleDescription = 'carrusel';
    el.slideRoleDescription = 'diapositiva';
    await el.updateComplete;
    await expect(
      `${internalsOf(el).ariaRoleDescription} ${internalsOf(el.slides[0]).ariaRoleDescription}`,
    ).to.equal('carrusel diapositiva');
  });

  it('slides: group, described as "slide", named by label, labelledby, or "3 of 3"', async () => {
    const el = await carousel(THREE);
    const s3 = el.slides[2];
    const state = (slide: Element) => {
      const i = internalsOf(slide);
      return `${i.role}:${i.ariaRoleDescription}:${i.ariaLabel}:${ids(i.ariaLabelledByElements)}`;
    };
    await expect(el.slides.slice(0, 2).map(state).join(' ')).to.equal(
      'group:slide:Spring sale: group:slide:New in store:',
    );
    await expect(state(s3)).to.equal('group:slide:3 of 3:');
    s3.labelledby = 's3-title';
    await s3.updateComplete;
    await el.updateComplete;
    await expect(state(s3)).to.equal('group:slide:null:s3-title');
  });

  it('slideLabelFormatter names unlabelled slides', async () => {
    const el = await carousel(THREE);
    el.slideLabelFormatter = (n, total) => `Diapositiva ${n} de ${total}`;
    await el.updateComplete;
    await expect(internalsOf(el.slides[2]).ariaLabel).to.equal('Diapositiva 3 de 3');
  });

  it('only the shown slide renders: the others are out of the tree and the Tab order', async () => {
    const el = await carousel(THREE);
    const shown = () => el.slides.map((s) => getComputedStyle(s).display !== 'none');
    await expect(shown().join()).to.equal('true,false,false');
    el.index = 2;
    await el.updateComplete;
    await expect(shown().join()).to.equal('false,false,true');
  });

  it('controls: native previous and next buttons, named, before the slides; icons decorative', async () => {
    const el = await carousel(THREE);
    const controls = part(el, 'controls');
    const slides = part(el, 'slides');
    await expect(
      Boolean(controls.compareDocumentPosition(slides) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).to.equal(true);
    const names = [part(el, 'previous'), part(el, 'next')].map(
      (b) => `${b.localName}:${b.getAttribute('type')}:${b.getAttribute('aria-label')}`,
    );
    await expect(names.join(' ')).to.equal('button:button:Previous slide button:button:Next slide');
    await expect(part(el, 'previous').querySelector('svg')!.getAttribute('aria-hidden')).to.equal(
      'true',
    );
    await expect(el.shadowRoot!.querySelector('[part~="rotation"]')).to.equal(null);
  });

  it('autoplay: a rotation button first, named by what it will do (no pressed state)', async () => {
    const el = await carousel(THREE.replace('<minnow-carousel ', '<minnow-carousel autoplay '));
    const buttons = [...part(el, 'controls').querySelectorAll('button')].map((b) =>
      b.getAttribute('part'),
    );
    await expect(buttons.join()).to.equal('rotation,previous,next');
    const rotation = part(el, 'rotation');
    await expect(
      `${rotation.getAttribute('aria-label')} ${rotation.hasAttribute('aria-pressed')}`,
    ).to.equal('Stop automatic slide show false');
  });

  it('button labels are localizable', async () => {
    const el = await carousel(THREE.replace('<minnow-carousel ', '<minnow-carousel autoplay '));
    el.previousLabel = 'Anterior';
    el.nextLabel = 'Siguiente';
    el.stopLabel = 'Detener';
    await el.updateComplete;
    await expect(
      ['previous', 'next', 'rotation'].map((p) => part(el, p).getAttribute('aria-label')).join(),
    ).to.equal('Anterior,Siguiente,Detener');
  });

  it('the slides’ container is a live region: polite while not rotating, not atomic', async () => {
    const el = await carousel(THREE);
    const slides = part(el, 'slides');
    await expect(
      `${slides.getAttribute('aria-live')} ${slides.getAttribute('aria-atomic')}`,
    ).to.equal('polite false');
  });

  it('tabs: a named tablist, a tab per slide named like it, selected and controlling its slide', async () => {
    const el = await carousel(
      THREE.replace('<minnow-carousel ', '<minnow-carousel picker="tabs" '),
    );
    const picker = part(el, 'picker');
    await expect(`${picker.getAttribute('role')} ${picker.getAttribute('aria-label')}`).to.equal(
      'tablist Choose slide to display',
    );
    const tabs = parts(el, 'tab').map(
      (t) =>
        `${t.getAttribute('role')}:${t.getAttribute('aria-label')}:${t.getAttribute('aria-selected')}:${t.getAttribute('tabindex')}:${ids(t.ariaControlsElements)}`,
    );
    await expect(tabs.join(' | ')).to.equal(
      'tab:Spring sale:true:0:s1 | tab:New in store:false:-1:s2 | tab:3 of 3:false:-1:s3',
    );
  });

  it('tabs: slides are tabpanels, without a role description, named like their tabs', async () => {
    const el = await carousel(
      THREE.replace('<minnow-carousel ', '<minnow-carousel picker="tabs" '),
    );
    const i = internalsOf(el.slides[0]);
    await expect(`${i.role} ${i.ariaRoleDescription} ${i.ariaLabel}`).to.equal(
      'tabpanel null Spring sale',
    );
  });

  it('a slide that leaves gets its own state back (shown, named by its label)', async () => {
    const el = await carousel(THREE);
    const s2 = el.slides[1];
    el.parentElement!.append(s2);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(
      `${getComputedStyle(s2).display !== 'none'} ${internalsOf(s2).ariaRoleDescription} ${internalsOf(s2).ariaLabel}`,
    ).to.equal('true null New in store');
  });

  it('slides added later are numbered and hidden; index stays on a slide', async () => {
    const el = await carousel(THREE);
    el.index = 2;
    await el.updateComplete;
    el.slides[2].remove();
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(el.index).to.equal(0);
    const slide = document.createElement('minnow-carousel-slide');
    el.append(slide);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    await expect(`${internalsOf(slide).ariaLabel} ${getComputedStyle(slide).display}`).to.equal(
      '3 of 3 none',
    );
  });

  it('no role or aria-* attributes on the hosts', async () => {
    const el = await carousel(
      THREE.replace('<minnow-carousel ', '<minnow-carousel autoplay picker="tabs" '),
    );
    const attrs = [el, ...el.slides].flatMap((h) =>
      h.getAttributeNames().filter((n) => n === 'role' || n.startsWith('aria-')),
    );
    await expect(attrs.join()).to.equal('');
  });
});

describe('minnow-carousel axe', () => {
  const variants: Array<[string, string]> = [
    ['basic', THREE],
    ['autoplay', THREE.replace('<minnow-carousel ', '<minnow-carousel autoplay ')],
    ['tabs', THREE.replace('<minnow-carousel ', '<minnow-carousel picker="tabs" ')],
    ['group', THREE.replace('<minnow-carousel ', '<minnow-carousel group ')],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await carousel(markup);
      await expect(el.parentElement).to.be.accessible();
    });
  }
});

const AUTO = THREE.replace('<minnow-carousel ', '<minnow-carousel autoplay ');
const TABS = THREE.replace('<minnow-carousel ', '<minnow-carousel picker="tabs" ');

/** Records `minnow-select` and `minnow-toggle` as "select:<index>:<cause>" / "toggle:<pressed>". */
function record(el: MinnowCarousel): string[] {
  const events: string[] = [];
  el.addEventListener('minnow-select', (e) => {
    const d = (e as unknown as CustomEvent<{ index: number; cause: string }>).detail;
    events.push(`select:${d.index}:${d.cause}`);
  });
  el.addEventListener('minnow-toggle', (e) =>
    events.push(`toggle:${(e as CustomEvent<{ pressed: boolean }>).detail.pressed}`),
  );
  return events;
}

/** The deepest focused element's part, or its light-DOM id. */
function focused(): string {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a?.getAttribute('part') || a?.id || a?.localName || 'none';
}

const settle = async (el: MinnowCarousel) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r));
  await el.updateComplete;
};

describe('minnow-carousel rotation', () => {
  afterEach(async () => {
    await emulateMedia({ reducedMotion: 'no-preference' }).catch(() => undefined);
    await resetMouse();
  });

  it('autoplay rotates: each tick shows the next slide (wrapping) with minnow-select cause rotation', async () => {
    const el = await carousel(AUTO);
    const events = record(el);
    await expect(el.playing).to.equal(true);
    for (let i = 0; i < 3; i++) {
      el[rotationTick]();
      await settle(el);
    }
    await expect(`${el.index} ${events.join()}`).to.equal(
      '0 select:1:rotation,select:2:rotation,select:0:rotation',
    );
  });

  it('the timer advances after interval (clamped to at least 2000 ms)', async function () {
    this.timeout(6000);
    const el = await carousel(AUTO);
    el.interval = 100; // clamped to 2000
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 1000));
    await expect(el.index).to.equal(0);
    await new Promise((r) => setTimeout(r, 1300));
    await expect(el.index).to.equal(1);
  });

  it('without autoplay it never rotates, and there is no rotation button', async () => {
    const el = await carousel(THREE);
    el[rotationTick]();
    await settle(el);
    await expect(`${el.playing} ${el.index}`).to.equal('false 0');
  });

  it('while rotating, the slides’ live region is off; stopped, polite', async () => {
    const el = await carousel(AUTO);
    await expect(part(el, 'slides').getAttribute('aria-live')).to.equal('off');
    el.pause();
    await el.updateComplete;
    await expect(part(el, 'slides').getAttribute('aria-live')).to.equal('polite');
  });

  it('the rotation button stops and starts rotation, renamed, with minnow-toggle', async () => {
    const el = await carousel(AUTO);
    const events = record(el);
    part(el, 'rotation').click();
    await settle(el);
    await expect(`${el.playing} ${part(el, 'rotation').getAttribute('aria-label')}`).to.equal(
      'false Start automatic slide show',
    );
    part(el, 'rotation').click();
    await settle(el);
    await expect(`${el.playing} ${part(el, 'rotation').getAttribute('aria-label')}`).to.equal(
      'true Stop automatic slide show',
    );
    await expect(events.join()).to.equal('toggle:false,toggle:true');
  });

  it('focus entering stops rotation, and it stays stopped after focus leaves (decision D)', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `${AUTO}<input id="away" aria-label="away" />`;
    const el = wrapper.querySelector('minnow-carousel')!;
    await el.updateComplete;
    part(el, 'next').focus();
    await settle(el);
    await expect(`${el.playing} ${part(el, 'rotation').getAttribute('aria-label')}`).to.equal(
      'false Start automatic slide show',
    );
    document.getElementById('away')!.focus();
    await settle(el);
    await expect(el.playing).to.equal(false);
    part(el, 'rotation').click();
    await settle(el);
    await expect(el.playing).to.equal(true);
  });

  it('started from the button, focus and hover no longer pause it', async () => {
    const el = await carousel(AUTO);
    el.pause();
    part(el, 'rotation').click();
    await settle(el);
    part(el, 'next').focus();
    const r = el.getBoundingClientRect();
    await sendMouse({ type: 'move', position: [Math.round(r.x + 5), Math.round(r.y + 5)] });
    await settle(el);
    await expect(el.playing).to.equal(true);
  });

  it('hovering pauses rotation; leaving resumes it (the button still says Stop)', async () => {
    const el = await carousel(AUTO);
    const r = el.getBoundingClientRect();
    await sendMouse({ type: 'move', position: [Math.round(r.x + 5), Math.round(r.y + 5)] });
    await settle(el);
    await expect(`${el.playing} ${part(el, 'rotation').getAttribute('aria-label')}`).to.equal(
      'false Stop automatic slide show',
    );
    el[rotationTick]();
    await settle(el);
    await expect(el.index).to.equal(0);
    await sendMouse({ type: 'move', position: [0, Math.round(r.bottom + 50)] });
    await settle(el);
    await expect(el.playing).to.equal(true);
  });

  it('starts stopped when the user prefers reduced motion', async () => {
    await emulateMedia({ reducedMotion: 'reduce' });
    const el = await carousel(AUTO);
    await expect(`${el.playing} ${part(el, 'rotation').getAttribute('aria-label')}`).to.equal(
      'false Start automatic slide show',
    );
  });

  it('play() and pause() start and stop it without events; one slide never rotates', async () => {
    const el = await carousel(AUTO);
    const events = record(el);
    el.pause();
    await el.updateComplete;
    await expect(el.playing).to.equal(false);
    el.play();
    await el.updateComplete;
    await expect(`${el.playing} ${events.join()}`).to.equal('true ');
    const one = await carousel(
      `<minnow-carousel autoplay label="One"><minnow-carousel-slide>1</minnow-carousel-slide></minnow-carousel>`,
    );
    await expect(one.playing).to.equal(false);
  });

  it('removed from the page, it stops (no timer left running)', async () => {
    const el = await carousel(AUTO);
    el.remove();
    await expect(el.playing).to.equal(false);
  });
});

describe('minnow-carousel controls and keyboard', () => {
  it('previous and next show the other slide, wrapping, with minnow-select cause user; focus stays', async () => {
    const el = await carousel(THREE);
    const events = record(el);
    part(el, 'next').focus();
    await sendKeys({ press: 'Enter' });
    await settle(el);
    await sendKeys({ press: 'Space' });
    await settle(el);
    await expect(`${el.index} ${focused()}`).to.equal('2 next');
    part(el, 'previous').click();
    await settle(el);
    part(el, 'next').click();
    part(el, 'next').click();
    await settle(el);
    await expect(`${el.index} ${events.join()}`).to.equal(
      '0 select:1:user,select:2:user,select:1:user,select:2:user,select:0:user',
    );
  });

  it('index, goTo(), next(), and previous() fire no events', async () => {
    const el = await carousel(THREE);
    const events = record(el);
    el.index = 2;
    el.next();
    el.previous();
    el.goTo(1);
    await settle(el);
    await expect(`${el.index} [${events.join()}]`).to.equal('1 []');
  });

  it('Tab order: rotation, previous, next, (picker), then the shown slide’s content', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `<input id="before" aria-label="before" />${AUTO.replace('autoplay', 'autoplay picker="tabs"')}`;
    const el = wrapper.querySelector('minnow-carousel')!;
    await el.updateComplete;
    // Buttons are Tab stops only where the engine tabs to them (Safari's defaults don't).
    const probe = await fixture<HTMLDivElement>(
      html`<div><input id="p0" /><button id="p1">B</button></div>`,
    );
    probe.querySelector<HTMLInputElement>('#p0')!.focus();
    await sendKeys({ press: 'Tab' });
    const buttons = document.activeElement?.id === 'p1';
    probe.remove();
    if (!buttons) return;
    document.getElementById('before')!.focus();
    const order: string[] = [];
    for (let i = 0; i < 5; i++) {
      await sendKeys({ press: 'Tab' });
      order.push(focused());
    }
    // The fifth stop is the shown slide's link (the other slides' links are hidden).
    await expect(order.join()).to.equal('rotation,previous,next,tab,a');
  });

  it('tabs: Right and Left move and show (wrapping); Home and End; minnow-select', async () => {
    const el = await carousel(TABS);
    const events = record(el);
    parts(el, 'tab')[0].focus();
    const seen: string[] = [];
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'End', 'Home']) {
      await sendKeys({ press: key });
      await settle(el);
      seen.push(`${el.index}${parts(el, 'tab')[el.index].matches(':focus') ? 'f' : ''}`);
    }
    await expect(seen.join(' ')).to.equal('1f 2f 0f 2f 2f 0f');
    await expect(events.length).to.equal(5); // End on the last slide changes nothing
  });

  it('tabs: right-to-left swaps Left and Right', async () => {
    const el = await carousel(TABS);
    el.dir = 'rtl';
    parts(el, 'tab')[0].focus();
    await sendKeys({ press: 'ArrowLeft' });
    await settle(el);
    await expect(el.index).to.equal(1);
  });

  it('tabs: a click shows its slide; one Tab stop on the selected tab', async () => {
    const el = await carousel(TABS);
    parts(el, 'tab')[2].click();
    await settle(el);
    await expect(
      `${el.index} ${parts(el, 'tab')
        .map((t) => t.getAttribute('tabindex'))
        .join(',')}`,
    ).to.equal('2 -1,-1,0');
  });
});

describe('minnow-carousel focus', () => {
  it('a slide hidden while focus is inside it gives focus to the next button', async () => {
    const el = await carousel(THREE);
    el.slides[0].querySelector('a')!.focus();
    el.goTo(1);
    await settle(el);
    await expect(focused()).to.equal('next');
  });

  it('a focused slide removed gives focus to the next button', async () => {
    const el = await carousel(THREE);
    el.slides[0].querySelector('a')!.focus();
    el.slides[0].remove();
    await settle(el);
    await expect(focused()).to.equal('next');
  });
});

describe('minnow-carousel styling', () => {
  before(async () => {
    if (document.querySelector('link[data-test-tokens]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    link.dataset.testTokens = '';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
  });

  afterEach(async () => {
    await emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  /** Resolves a CSS color keyword (e.g. a system color) to its computed value. */
  function resolveColor(value: string): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }

  it('the controls come first, above the slide (the reading and Tab order)', async () => {
    const el = await carousel(THREE);
    await expect(
      part(el, 'controls').getBoundingClientRect().bottom <=
        el.slides[0].getBoundingClientRect().top,
    ).to.equal(true);
  });

  it('buttons: the dark default, like <minnow-button>', async () => {
    const el = await carousel(AUTO);
    const [bg, fg] = [
      resolveColor('var(--minnow-color-neutral-solid-bg)'),
      resolveColor('var(--minnow-color-neutral-solid-fg)'),
    ];
    for (const name of ['rotation', 'previous', 'next']) {
      const s = getComputedStyle(part(el, name));
      await expect(`${name} ${s.backgroundColor === bg} ${s.color === fg}`).to.equal(
        `${name} true true`,
      );
    }
  });

  it('buttons: Button’s tokens, at least 24 × 24 px', async () => {
    const el = await carousel(AUTO);
    el.style.setProperty('--minnow-button-bg', 'rgb(1, 2, 3)');
    for (const name of ['rotation', 'previous', 'next']) {
      const b = part(el, name);
      const r = b.getBoundingClientRect();
      await expect(
        `${name} ${r.width >= 24 && r.height >= 24} ${getComputedStyle(b).backgroundColor}`,
      ).to.equal(`${name} true rgb(1, 2, 3)`);
    }
  });

  it('picker: 24px targets; the selected dot is larger and in the selected color', async () => {
    const el = await carousel(TABS);
    el.style.setProperty('--minnow-carousel-tab-color-selected', 'rgb(4, 5, 6)');
    const tabs = parts(el, 'tab');
    const r = tabs[1].getBoundingClientRect();
    await expect(r.width >= 24 && r.height >= 24).to.equal(true);
    const dot = (t: HTMLElement) => getComputedStyle(t, '::before');
    await expect(
      Number.parseFloat(dot(tabs[0]).width) > Number.parseFloat(dot(tabs[1]).width),
    ).to.equal(true);
    await expect(dot(tabs[0]).backgroundColor).to.equal('rgb(4, 5, 6)');
  });

  it('right-to-left: the previous and next chevrons are mirrored', async () => {
    const el = await carousel(THREE);
    el.dir = 'rtl';
    const t = getComputedStyle(part(el, 'next').querySelector('svg')!).transform;
    await expect(t.startsWith('matrix(-1')).to.equal(true);
  });

  it('a newly shown slide fades in over the transition token; 0s under reduced motion', async () => {
    const el = await carousel(THREE);
    el.style.setProperty('--minnow-carousel-transition', '250ms');
    await expect(getComputedStyle(el.slides[0]).transitionDuration).to.equal('0.25s');
    el.style.removeProperty('--minnow-carousel-transition');
    await emulateMedia({ reducedMotion: 'reduce' });
    await expect(getComputedStyle(el.slides[0]).transitionDuration).to.equal('0s');
  });

  it('gap token spaces the controls and the slide', async () => {
    const el = await carousel(THREE);
    el.style.setProperty('--minnow-carousel-gap', '17px');
    await expect(getComputedStyle(part(el, 'base')).rowGap).to.equal('17px');
  });

  it('forced colors: dots ButtonText, the selected one Highlight', async function () {
    await emulateMedia({ forcedColors: 'active' }).catch(() => undefined);
    if (!matchMedia('(forced-colors: active)').matches) this.skip();
    const el = await carousel(TABS);
    const tabs = parts(el, 'tab');
    const dot = (t: HTMLElement) => getComputedStyle(t, '::before');
    await expect(`${dot(tabs[1]).borderTopColor}|${dot(tabs[0]).backgroundColor}`).to.equal(
      `${resolveColor('ButtonText')}|${resolveColor('Highlight')}`,
    );
  });
});

describe('minnow-carousel properties and edges', () => {
  it('reflects autoplay, picker, and group; the others don’t reflect', async () => {
    const el = await carousel(THREE);
    el.autoplay = true;
    el.picker = 'tabs';
    el.group = true;
    el.index = 1;
    el.interval = 3000;
    el.previousLabel = 'P';
    await el.updateComplete;
    await expect(
      ['autoplay', 'picker', 'group', 'index', 'interval', 'previous-label']
        .map((a) => `${a}=${el.getAttribute(a)}`)
        .join(' '),
    ).to.equal('autoplay= picker=tabs group= index=null interval=null previous-label=null');
  });

  it('the index attribute sets the starting slide', async () => {
    const el = await carousel(THREE.replace('<minnow-carousel ', '<minnow-carousel index="2" '));
    await expect(`${el.index} ${getComputedStyle(el.slides[2]).display !== 'none'}`).to.equal(
      '2 true',
    );
  });

  it('minnow-select’s detail carries the slide element', async () => {
    const el = await carousel(THREE);
    let id = '';
    el.addEventListener('minnow-select', (e) => {
      id = (e as unknown as CustomEvent<{ slide: Element }>).detail.slide.id;
    });
    part(el, 'next').click();
    await settle(el);
    await expect(id).to.equal('s2');
  });

  it('a hidden page pauses rotation; visible again resumes it', async () => {
    const el = await carousel(AUTO);
    const hidden = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden')!;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    await el.updateComplete;
    const paused = el.playing;
    Object.defineProperty(document, 'hidden', hidden);
    delete (document as unknown as { hidden?: boolean }).hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    await el.updateComplete;
    await expect(`${paused} ${el.playing}`).to.equal('false true');
  });

  it('no slides: the buttons do nothing and nothing fires', async () => {
    const el = await carousel(`<minnow-carousel label="Empty"></minnow-carousel>`);
    const events = record(el);
    part(el, 'next').click();
    el.goTo(3);
    await settle(el);
    await expect(`${el.index} [${events.join()}]`).to.equal('0 []');
  });

  it('a slide’s new label renames it and its tab', async () => {
    const el = await carousel(TABS);
    el.slides[1].label = 'Summer sale';
    await el.slides[1].updateComplete;
    await el.updateComplete;
    await expect(
      `${internalsOf(el.slides[1]).ariaLabel} ${parts(el, 'tab')[1].getAttribute('aria-label')}`,
    ).to.equal('Summer sale Summer sale');
  });

  it('switching to tabs and back changes the slides’ roles', async () => {
    const el = await carousel(THREE);
    el.picker = 'tabs';
    await el.updateComplete;
    const tabbed = internalsOf(el.slides[0]).role;
    el.picker = 'none';
    await el.updateComplete;
    await expect(
      `${tabbed} ${internalsOf(el.slides[0]).role} ${part(el, 'picker') === null}`,
    ).to.equal('tabpanel group true');
  });

  it('turning autoplay off stops rotation and removes the button', async () => {
    const el = await carousel(AUTO);
    el.autoplay = false;
    await el.updateComplete;
    await expect(
      `${el.playing} ${el.shadowRoot!.querySelector('[part~="rotation"]') === null}`,
    ).to.equal('false true');
  });

  it('picker keys with a modifier are left alone', async () => {
    const el = await carousel(TABS);
    parts(el, 'tab')[0].focus();
    await sendKeys({ press: 'Shift+ArrowRight' });
    await settle(el);
    await expect(el.index).to.equal(0);
  });

  it('a slide removed without focus in it leaves focus where it is', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    wrapper.innerHTML = `${THREE}<input id="out" aria-label="out" />`;
    const el = wrapper.querySelector('minnow-carousel')!;
    await el.updateComplete;
    document.getElementById('out')!.focus();
    el.slides[0].remove();
    await settle(el);
    await expect(focused()).to.equal('out');
  });
});

describe('minnow-carousel axe, more states', () => {
  const variants: Array<[string, string]> = [
    ['autoplay with tabs', AUTO.replace('autoplay', 'autoplay picker="tabs"')],
    ['right-to-left', `<div dir="rtl">${TABS}</div>`],
    [
      'labelled by a heading inside a slide',
      THREE.replace(
        '<minnow-carousel-slide id="s1" label="Spring sale">',
        '<minnow-carousel-slide id="s1" labelledby="h1"><h3 id="h1">Spring</h3>',
      ),
    ],
  ];
  for (const [name, markup] of variants) {
    it(`passes: ${name}`, async () => {
      const el = await carousel(markup);
      await expect(el.closest('div')).to.be.accessible();
    });
  }

  it('passes stopped (polite live region) with a tab focused', async () => {
    const el = await carousel(AUTO.replace('autoplay', 'autoplay picker="tabs"'));
    el.pause();
    parts(el, 'tab')[1].focus();
    await settle(el);
    await expect(el.parentElement).to.be.accessible();
  });
});
