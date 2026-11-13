import { expect } from '@open-wc/testing';
import { TypeAhead } from './type-ahead.js';

const labels = ['Apple', 'Banana', 'Blackberry', 'Blueberry', 'Cherry', 'banana split'];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const key = (k: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key: k, ...init });

describe('type-ahead', () => {
  let typeAhead: TypeAhead;
  beforeEach(() => {
    typeAhead = new TypeAhead(100); // a shortened timeout for tests
  });
  afterEach(() => typeAhead.reset());

  it('matches a case-insensitive prefix, searching from the item after fromIndex and wrapping', async () => {
    await expect(typeAhead.type('B', labels, -1)).to.equal(1);
    typeAhead.reset();
    await expect(typeAhead.type('b', labels, 1)).to.equal(2); // starts after Banana
    typeAhead.reset();
    await expect(typeAhead.type('a', labels, 4)).to.equal(0); // wraps past the end
  });

  it('characters typed within the timeout build one string', async () => {
    await expect(typeAhead.type('b', labels, -1)).to.equal(1);
    await expect(typeAhead.type('l', labels, 1)).to.equal(2);
    await expect(typeAhead.type('u', labels, 2)).to.equal(3);
  });

  it('after the timeout a new string starts', async () => {
    await expect(typeAhead.type('b', labels, -1)).to.equal(1);
    await wait(150);
    await expect(typeAhead.type('c', labels, 1)).to.equal(4);
  });

  it('repeating one character cycles through the items that start with it', async () => {
    const seen = [typeAhead.type('b', labels, -1)];
    seen.push(typeAhead.type('b', labels, seen[0]));
    seen.push(typeAhead.type('b', labels, seen[1]));
    seen.push(typeAhead.type('b', labels, seen[2]));
    seen.push(typeAhead.type('b', labels, seen[3]));
    await expect(seen).to.deep.equal([1, 2, 3, 5, 1]);
  });

  it('no match returns -1 and clears the string', async () => {
    await expect(typeAhead.type('b', labels, -1)).to.equal(1);
    await expect(typeAhead.type('z', labels, 1)).to.equal(-1);
    await expect(typeAhead.type('c', labels, 1)).to.equal(4); // a fresh string, not "bzc"
  });

  it('skips items for which isSkipped is true', async () => {
    await expect(typeAhead.type('b', labels, -1, (i) => i === 1 || i === 2)).to.equal(3);
  });

  it('reset clears the pending timer', async () => {
    typeAhead.type('b', labels, -1);
    typeAhead.reset();
    await expect((typeAhead as unknown as { timer: unknown }).timer).to.equal(undefined);
  });

  it('isTypeAheadKey: one printable character, not Space, no Alt, Ctrl, or Meta', async () => {
    await expect(
      [
        key('a'),
        key('1'),
        key(' '),
        key('ArrowDown'),
        key('a', { ctrlKey: true }),
        key('a', { altKey: true }),
        key('a', { metaKey: true }),
      ].map((e) => TypeAhead.isTypeAheadKey(e)),
    ).to.deep.equal([true, true, false, false, false, false, false]);
  });
});
