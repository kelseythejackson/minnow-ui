import { expect } from '@open-wc/testing';
import { deepActiveElement, nextRovingIndex, setRovingStop } from './roving-tabindex.js';

describe('roving-tabindex', () => {
  const h = { orientation: 'horizontal' } as const;
  const v = { orientation: 'vertical' } as const;

  it('moves right and left with wrapping in a horizontal list', async () => {
    await expect(nextRovingIndex('ArrowRight', 0, 3, h)).to.equal(1);
    await expect(nextRovingIndex('ArrowRight', 2, 3, h)).to.equal(0);
    await expect(nextRovingIndex('ArrowLeft', 0, 3, h)).to.equal(2);
    await expect(nextRovingIndex('ArrowLeft', 2, 3, h)).to.equal(1);
  });

  it('reverses Left and Right in RTL', async () => {
    await expect(nextRovingIndex('ArrowLeft', 0, 3, { ...h, rtl: true })).to.equal(1);
    await expect(nextRovingIndex('ArrowRight', 0, 3, { ...h, rtl: true })).to.equal(2);
  });

  it('uses Up and Down only when vertical', async () => {
    await expect(nextRovingIndex('ArrowDown', 0, 3, v)).to.equal(1);
    await expect(nextRovingIndex('ArrowUp', 0, 3, v)).to.equal(2);
    await expect(nextRovingIndex('ArrowDown', 0, 3, h)).to.equal(-1);
    await expect(nextRovingIndex('ArrowRight', 0, 3, v)).to.equal(-1);
  });

  it('handles Home and End, stops without wrap, and ignores other keys', async () => {
    await expect(nextRovingIndex('Home', 2, 3, h)).to.equal(0);
    await expect(nextRovingIndex('End', 0, 3, h)).to.equal(2);
    await expect(nextRovingIndex('ArrowRight', 2, 3, { ...h, wrap: false })).to.equal(2);
    await expect(nextRovingIndex('ArrowLeft', 0, 3, { ...h, wrap: false })).to.equal(0);
    await expect(nextRovingIndex('Enter', 0, 3, h)).to.equal(-1);
    await expect(nextRovingIndex('ArrowRight', 0, 0, h)).to.equal(-1);
    await expect(nextRovingIndex('ArrowRight', -1, 3, h)).to.equal(0);
  });

  it('keeps exactly one Tab stop', async () => {
    const items = [1, 2, 3].map(() => document.createElement('div'));
    setRovingStop(items, items[1]);
    await expect(items.map((i) => i.getAttribute('tabindex')).join()).to.equal('-1,0,-1');
  });

  it('finds focus inside shadow roots', async () => {
    const host = document.createElement('div');
    const inner = document.createElement('button');
    host.attachShadow({ mode: 'open' }).append(inner);
    document.body.append(host);
    inner.focus();
    await expect(deepActiveElement() === inner).to.equal(true);
    host.remove();
  });
});
