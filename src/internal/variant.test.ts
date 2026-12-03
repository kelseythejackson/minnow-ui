import { expect } from '@open-wc/testing';
import {
  FIELD_VARIANTS,
  resetVariantWarnings,
  resolveVariant,
  variantConverter,
} from './variant.js';

describe('variant converter (internal)', () => {
  let warnings: string[] = [];
  const original = console.warn;

  beforeEach(() => {
    warnings = [];
    console.warn = (...args: unknown[]) => warnings.push(args.join(' '));
    resetVariantWarnings();
  });

  afterEach(() => {
    console.warn = original;
    resetVariantWarnings();
  });

  const fromAttribute = (tag: string, value: string | null) =>
    variantConverter(tag, FIELD_VARIANTS, 'outlined').fromAttribute!(value);

  it('reads known values as themselves', async () => {
    await expect(FIELD_VARIANTS.map((v) => fromAttribute('x-a', v)).join()).to.equal(
      'outlined,filled,underlined',
    );
    await expect(warnings.length).to.equal(0);
  });

  it('a missing attribute reads as the default, silently', async () => {
    await expect(fromAttribute('x-a', null)).to.equal('outlined');
    await expect(warnings.length).to.equal(0);
  });

  it('an unknown value reads as the default and warns once per element name', async () => {
    await expect(
      [
        fromAttribute('x-a', 'bogus'),
        fromAttribute('x-a', 'Filled'),
        fromAttribute('x-b', ''),
      ].join(),
    ).to.equal('outlined,outlined,outlined');
    await expect(warnings.length).to.equal(2);
    await expect(warnings[0]).to.equal(
      '<x-a>: unknown variant "bogus". Use "outlined", "filled", "underlined"; showing "outlined".',
    );
    await expect(warnings[1].startsWith('<x-b>: unknown variant ""')).to.equal(true);
  });

  it('names another attribute in its warning, counted apart from variant', async () => {
    const placement = (value: string) =>
      variantConverter('x-a', ['end', 'start'] as const, 'end', 'icon-placement').fromAttribute!(
        value,
      );
    fromAttribute('x-a', 'bogus');
    await expect(placement('left')).to.equal('end');
    await expect(placement('right')).to.equal('end');
    await expect(warnings.length).to.equal(2);
    await expect(warnings[1]).to.equal(
      '<x-a>: unknown icon-placement "left". Use "end", "start"; showing "end".',
    );
  });

  it('writes the value back as the attribute', async () => {
    const converter = variantConverter('x-a', FIELD_VARIANTS, 'outlined');
    await expect(converter.toAttribute!('filled')).to.equal('filled');
  });

  it('resolveVariant maps unknown values for render code, without warning', async () => {
    await expect(
      [
        resolveVariant(FIELD_VARIANTS, 'underlined', 'outlined'),
        resolveVariant(FIELD_VARIANTS, 'nope', 'outlined'),
        resolveVariant(FIELD_VARIANTS, undefined, 'outlined'),
      ].join(),
    ).to.equal('underlined,outlined,outlined');
    await expect(warnings.length).to.equal(0);
  });
});
