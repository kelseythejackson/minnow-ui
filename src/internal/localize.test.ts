import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { languageOf, lookup, registerTranslation } from './localize.js';
import type { MinnowTranslation } from './localize.js';
import '../components/breadcrumb/breadcrumb.js';
import '../components/carousel/carousel.js';
import '../components/combobox/combobox.js';
import '../components/copy-button/copy-button.js';
import '../components/dialog/dialog.js';
import '../components/alert-dialog/alert-dialog.js';
import '../components/input/input.js';
import '../components/link/link.js';
import '../components/multi-thumb-slider/multi-thumb-slider.js';
import '../components/progress/progress.js';
import '../components/spinbutton/spinbutton.js';
import '../components/table/table.js';

/** A complete French translation, as the docs' example. */
const FRENCH: MinnowTranslation = {
  $code: 'fr',
  $name: 'Français',
  breadcrumb: "Fil d'Ariane",
  carousel: 'carrousel',
  slide: 'diapositive',
  previousSlide: 'Diapositive précédente',
  nextSlide: 'Diapositive suivante',
  startSlideShow: 'Lancer le diaporama',
  stopSlideShow: 'Arrêter le diaporama',
  chooseSlide: 'Choisir la diapositive',
  slideOf: (n, total) => `${n} sur ${total}`,
  chooseFromList: 'Choisissez une option dans la liste.',
  suggestions: (count) =>
    count === 0 ? 'Aucune suggestion' : count === 1 ? '1 suggestion' : `${count} suggestions`,
  copy: 'Copier',
  copied: 'Copié',
  copyFailed: 'Copie impossible',
  close: 'Fermer',
  showPassword: 'Afficher le mot de passe',
  clear: 'Effacer',
  opensInNewTab: '(s’ouvre dans un nouvel onglet)',
  externalSite: '(site externe)',
  download: '(téléchargement)',
  minimum: 'Minimum',
  maximum: 'Maximum',
  increase: 'Augmenter',
  decrease: 'Diminuer',
  sortedBy: (header, direction) =>
    `Trié par ${header}, ${direction === 'ascending' ? 'croissant' : 'décroissant'}`,
  characterCount: (count, max) => `${count} caractères sur ${max}`,
  charactersLeft: (remaining) =>
    remaining <= 0
      ? 'Plus aucun caractère disponible'
      : remaining === 1
        ? '1 caractère restant'
        : `${remaining} caractères restants`,
  comparisonDivider: 'Séparateur de comparaison',
  comparisonBefore: 'Avant',
  comparisonAfter: 'Après',
  comparisonValue: (before, after, beforeLabel, afterLabel) =>
    `${beforeLabel} ${before} %, ${afterLabel} ${after} %`,
  loading: 'Chargement',
};

registerTranslation(FRENCH);

const shadow = (el: Element, selector: string) => el.shadowRoot!.querySelector(selector)!;
const label = (el: Element, selector: string) => shadow(el, selector).getAttribute('aria-label');
const settle = async (root: Element) => {
  await new Promise((r) => setTimeout(r));
  for (const el of [root, ...root.querySelectorAll('*')]) {
    await (el as Partial<{ updateComplete: Promise<unknown> }>).updateComplete;
  }
};

afterEach(() => {
  document.documentElement.removeAttribute('lang');
});

describe('locale registry', () => {
  it('chooses the language from the element, an ancestor (across shadow roots), then <html lang>, then English', async () => {
    const wrap = await fixture<HTMLDivElement>(html`<div lang="fr-CA"><p></p></div>`);
    const p = wrap.querySelector('p')!;
    await expect(languageOf(p)).to.equal('fr-ca');
    p.setAttribute('lang', 'de');
    await expect(languageOf(p)).to.equal('de');
    const host = document.createElement('div');
    host.setAttribute('lang', 'es');
    const inner = document.createElement('span');
    host.attachShadow({ mode: 'open' }).append(inner);
    wrap.append(host);
    await expect(languageOf(inner)).to.equal('es');
    const loose = document.createElement('span');
    document.body.append(loose);
    await expect(languageOf(loose)).to.equal('en');
    document.documentElement.lang = 'fr';
    await expect(languageOf(loose)).to.equal('fr');
    loose.remove();
  });

  it('falls back term by term: the region, then the language, then English; registering again merges', async () => {
    registerTranslation({ $code: 'fr-CA', $name: 'Français (Canada)', close: 'Fermer (CA)' });
    await expect(
      [
        lookup('fr-ca', 'close'),
        lookup('fr-ca', 'clear'),
        lookup('fr-ca', 'download'),
        lookup('de', 'close'),
      ].join('|'),
    ).to.equal('Fermer (CA)|Effacer|(téléchargement)|Close');
    registerTranslation({ $code: 'de', $name: 'Deutsch', close: 'Schließen' });
    registerTranslation({ $code: 'de', $name: 'Deutsch', clear: 'Löschen' });
    await expect(
      `${lookup('de', 'close')}|${lookup('de', 'clear')}|${lookup('de', 'copy')}`,
    ).to.equal('Schließen|Löschen|Copy');
  });

  it('is shared on globalThis, so every copy of Minnow on a page uses one registry', async () => {
    const shared = (
      globalThis as unknown as Record<symbol, { translations: Map<string, unknown> }>
    )[Symbol.for('minnow.translations')];
    await expect(['en', 'fr'].every((code) => shared.translations.has(code))).to.equal(true);
  });

  it('elements update when <html lang> changes and when a translation is registered', async () => {
    const wrap = await fixture<HTMLDivElement>(
      html`<div><minnow-dialog label="Settings" open>Body</minnow-dialog></div>`,
    );
    const dialog = wrap.querySelector('minnow-dialog')!;
    await settle(wrap);
    await expect(label(dialog, '[part="close-button"]')).to.equal('Close');
    document.documentElement.lang = 'fr';
    await new Promise((r) => setTimeout(r));
    await settle(wrap);
    await expect(label(dialog, '[part="close-button"]')).to.equal('Fermer');
    document.documentElement.lang = 'it';
    await new Promise((r) => setTimeout(r));
    await settle(wrap);
    await expect(label(dialog, '[part="close-button"]')).to.equal('Close');
    registerTranslation({ $code: 'it', $name: 'Italiano', close: 'Chiudi' });
    await settle(wrap);
    await expect(label(dialog, '[part="close-button"]')).to.equal('Chiudi');
    dialog.removeAttribute('open');
  });
});

// One test per component: a registered translation reaches its text, and its attribute still wins.
describe('locale registry: every component', () => {
  async function inFrench(markup: string) {
    const wrap = await fixture<HTMLDivElement>(html`<div lang="fr"></div>`);
    wrap.innerHTML = markup;
    await settle(wrap);
    return wrap;
  }

  it('Breadcrumb: the landmark name', async () => {
    const wrap = await inFrench(
      `<minnow-breadcrumb id="a"><minnow-breadcrumb-item href="/">Accueil</minnow-breadcrumb-item></minnow-breadcrumb>
       <minnow-breadcrumb id="b" label="Chemin"><minnow-breadcrumb-item href="/">Accueil</minnow-breadcrumb-item></minnow-breadcrumb>`,
    );
    await expect(
      `${label(wrap.querySelector('#a')!, 'nav')}|${label(wrap.querySelector('#b')!, 'nav')}`,
    ).to.equal("Fil d'Ariane|Chemin");
  });

  it('Carousel: role descriptions, button names, the picker, and unnamed slides', async () => {
    const wrap = await inFrench(
      `<minnow-carousel label="Nouveautés" picker="tabs" next-label="Suivante">
         <minnow-carousel-slide>Un</minnow-carousel-slide>
         <minnow-carousel-slide>Deux</minnow-carousel-slide>
       </minnow-carousel>`,
    );
    const el = wrap.querySelector('minnow-carousel')!;
    const internals = (n: Element) => (n as unknown as { internals: ElementInternals }).internals;
    const slide = el.querySelectorAll('minnow-carousel-slide')[0];
    await expect(
      [
        internals(el).ariaRoleDescription,
        label(el, '[part="previous"]'),
        label(el, '[part="next"]'),
        label(el, '[part="picker"]'),
        shadow(el, '[part="picker"] [role="tab"]').textContent.trim() ||
          label(el, '[part="picker"] [role="tab"]'),
      ].join('|'),
    ).to.equal('carrousel|Diapositive précédente|Suivante|Choisir la diapositive|1 sur 2');
    // A slide's own role description and name come from its internals (tabbed slides have none).
    await expect(internals(slide).ariaRoleDescription ?? '-').to.equal('-');
  });

  it('Combobox: the restrict message and the results status', async () => {
    const wrap = await inFrench(
      `<minnow-combobox label="Pays" restrict><minnow-option>France</minnow-option></minnow-combobox>`,
    );
    const el = wrap.querySelector('minnow-combobox') as unknown as HTMLElement & {
      resultsText(n: number): string;
    };
    await expect(`${el.resultsText(0)}|${el.resultsText(3)}`).to.equal(
      'Aucune suggestion|3 suggestions',
    );
    const input = shadow(el, 'input') as HTMLInputElement;
    input.value = 'Belgique';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await settle(wrap);
    const internals = (el as unknown as { internals: ElementInternals }).internals;
    await expect(internals.validationMessage).to.equal('Choisissez une option dans la liste.');
  });

  it('Copy Button: the name with no label, and the status after a copy', async () => {
    const wrap = await inFrench(
      `<minnow-copy-button id="a" value="x"></minnow-copy-button><minnow-copy-button id="b" value="x" copied-label="C'est copié"></minnow-copy-button>`,
    );
    const a = wrap.querySelector('#a')!;
    const b = wrap.querySelector('#b')!;
    await expect(label(a, '[part="base"]')).to.equal('Copier');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.resolve() },
    });
    try {
      for (const el of [a, b]) (shadow(el, '[part="base"]') as HTMLElement).click();
      await new Promise((r) => setTimeout(r, 50));
      await settle(wrap);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await expect(
        `${shadow(a, '[part="status"]').textContent}|${shadow(b, '[part="status"]').textContent}`,
      ).to.equal("Copié|C'est copié");
    } finally {
      // The stub is an own property shadowing Navigator.prototype's; removing it restores that.
      delete (navigator as unknown as Record<string, unknown>).clipboard;
    }
  });

  it('Dialog and Alert Dialog: the close button', async () => {
    const wrap = await inFrench(`<minnow-dialog label="Réglages" open>Corps</minnow-dialog>`);
    const dialog = wrap.querySelector('minnow-dialog')!;
    await expect(label(dialog, '[part="close-button"]')).to.equal('Fermer');
    dialog.removeAttribute('open');
    wrap.innerHTML = `<minnow-alert-dialog label="Supprimer ?" open close-label="Annuler">Message</minnow-alert-dialog>`;
    await settle(wrap);
    const alert = wrap.querySelector('minnow-alert-dialog')!;
    await expect(label(alert, '[part="close-button"]')).to.equal('Annuler');
    alert.removeAttribute('open');
  });

  it('Input: the show-password and clear buttons', async () => {
    const wrap = await inFrench(
      `<minnow-input id="p" type="password" label="Mot de passe"></minnow-input>
       <minnow-input id="s" type="search" label="Recherche" value="chats"></minnow-input>`,
    );
    await expect(
      `${label(wrap.querySelector('#p')!, '[part="reveal-button"]')}|${label(wrap.querySelector('#s')!, '[part="clear-button"]')}`,
    ).to.equal('Afficher le mot de passe|Effacer');
  });

  it('Link: the new-tab, external, and download hints', async () => {
    const wrap = await inFrench(
      `<minnow-link id="t"><a href="https://example.com/" target="_blank">Source</a></minnow-link>
       <minnow-link id="e" external><a href="https://example.org/">Ailleurs</a></minnow-link>
       <minnow-link id="d" file-info="PDF, 2 Mo"><a href="/g.pdf" download>Guide</a></minnow-link>
       <minnow-link id="o" new-tab-label="(nouvel onglet)"><a href="https://example.com/" target="_blank">Autre</a></minnow-link>`,
    );
    const hint = (id: string) =>
      wrap.querySelector(`#${id} [data-minnow-link-hint-text]`)!.textContent.trim();
    await expect(['t', 'e', 'd', 'o'].map(hint).join('|')).to.equal(
      '(s’ouvre dans un nouvel onglet)|(site externe)|(téléchargement) (PDF, 2 Mo)|(nouvel onglet)',
    );
  });

  it('Multi-Thumb Slider: the thumbs’ own words', async () => {
    const wrap = await inFrench(
      `<minnow-multi-thumb-slider label="Prix" lower-label="Plancher"></minnow-multi-thumb-slider>`,
    );
    const el = wrap.querySelector('minnow-multi-thumb-slider')!;
    await expect(
      `${shadow(el, '#lower-word').textContent}|${shadow(el, '#upper-word').textContent}`,
    ).to.equal('Plancher|Maximum');
  });

  it('Progress: the name with no label', async () => {
    const wrap = await inFrench(
      `<minnow-progress id="a"></minnow-progress><minnow-progress id="b" label="Envoi" hide-label></minnow-progress>`,
    );
    const native = (id: string) => shadow(wrap.querySelector(id)!, 'progress');
    await expect(
      `${native('#a').getAttribute('aria-label')}|${native('#b').getAttribute('aria-labelledby')}`,
    ).to.equal('Chargement|label');
  });

  it('Spinbutton: the − and + buttons', async () => {
    const wrap = await inFrench(`<minnow-spinbutton label="Quantité"></minnow-spinbutton>`);
    const el = wrap.querySelector('minnow-spinbutton')!;
    await expect(
      `${label(el, '[part="decrement-button"]')}|${label(el, '[part="increment-button"]')}`,
    ).to.equal('Diminuer|Augmenter');
  });

  it('Table: the status after a sort', async () => {
    const wrap = await inFrench(
      `<minnow-table><table><caption>Gens</caption><thead><tr><th data-sort>Âge</th></tr></thead><tbody><tr><td>3</td></tr><tr><td>1</td></tr></tbody></table></minnow-table>`,
    );
    const el = wrap.querySelector('minnow-table')!;
    (wrap.querySelector('th button') as HTMLButtonElement).click();
    await settle(wrap);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await expect(shadow(el, '[part="status"]').textContent).to.equal('Trié par Âge, croissant');
  });
});
