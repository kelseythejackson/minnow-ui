import { html } from 'lit';
import { expect, fixture } from '@open-wc/testing';
import { emulateMedia } from '@web/test-runner-commands';

/** Resolves a custom property on an element to its computed color, as `rgb(...)`. */
function colorOf(el: Element, token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  el.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

const prop = (el: Element, token: string) => getComputedStyle(el).getPropertyValue(token).trim();

describe('design tokens', () => {
  before(async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/tokens/tokens.css';
    const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
    document.head.append(link);
    await loaded;
  });

  afterEach(async () => {
    await emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' }).catch(
      () => undefined,
    );
  });

  describe('motion', () => {
    it('has short and medium durations by default', async () => {
      await emulateMedia({ reducedMotion: 'no-preference' });
      const root = document.documentElement;
      await expect([
        prop(root, '--minnow-motion-duration-short'),
        prop(root, '--minnow-motion-duration-medium'),
      ]).to.deep.equal(['120ms', '200ms']);
    });

    it('drops every duration to 0s under prefers-reduced-motion', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      const root = document.documentElement;
      await expect([
        prop(root, '--minnow-motion-duration-short'),
        prop(root, '--minnow-motion-duration-medium'),
      ]).to.deep.equal(['0s', '0s']);
    });
  });

  describe('themes', () => {
    it('is light by default, even when the OS prefers dark', async () => {
      await emulateMedia({ colorScheme: 'dark' });
      const el = await fixture(html`<div></div>`);
      await expect([
        colorOf(el, '--minnow-color-surface'),
        colorOf(el, '--minnow-color-text'),
      ]).to.deep.equal(['rgb(255, 255, 255)', 'rgb(18, 18, 18)']);
    });

    it('data-minnow-theme="dark" swaps the color roles for that subtree only', async () => {
      const wrapper = await fixture(html`
        <div>
          <section data-minnow-theme="dark"><p id="inside"></p></section>
          <p id="outside"></p>
        </div>
      `);
      const inside = wrapper.querySelector('#inside')!;
      const outside = wrapper.querySelector('#outside')!;
      await expect([
        colorOf(inside, '--minnow-color-surface'),
        colorOf(inside, '--minnow-color-action-bg'),
        colorOf(outside, '--minnow-color-surface'),
      ]).to.deep.equal(['rgb(18, 18, 18)', 'rgb(246, 246, 246)', 'rgb(255, 255, 255)']);
      await expect(getComputedStyle(wrapper.querySelector('section')!).colorScheme).to.equal(
        'dark',
      );
    });

    it('data-minnow-theme="light" restores light inside a dark subtree', async () => {
      const wrapper = await fixture(html`
        <div data-minnow-theme="dark"><p data-minnow-theme="light"></p></div>
      `);
      await expect(colorOf(wrapper.querySelector('p')!, '--minnow-color-surface')).to.equal(
        'rgb(255, 255, 255)',
      );
    });

    it('data-minnow-theme="system" follows prefers-color-scheme', async () => {
      const el = await fixture(html`<div data-minnow-theme="system"></div>`);
      await emulateMedia({ colorScheme: 'light' });
      const light = colorOf(el, '--minnow-color-surface');
      await emulateMedia({ colorScheme: 'dark' });
      const dark = colorOf(el, '--minnow-color-surface');
      await expect([light, dark]).to.deep.equal(['rgb(255, 255, 255)', 'rgb(18, 18, 18)']);
    });
  });
});
