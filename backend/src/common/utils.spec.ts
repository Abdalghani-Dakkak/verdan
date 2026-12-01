import { numericTransformer, paginate, toSlug } from './utils.js';

describe('toSlug', () => {
  it('keeps Arabic letters and joins words with dashes', () => {
    expect(toSlug('عود ملكي')).toBe('عود-ملكي');
  });

  it('strips diacritics, tatweel and punctuation', () => {
    expect(toSlug('  مِسْكُ الـليل!! ')).toBe('مسك-الليل');
  });

  it('lowercases latin text', () => {
    expect(toSlug('Gift Box #1')).toBe('gift-box-1');
  });
});

describe('numericTransformer', () => {
  it('converts postgres numeric strings to numbers', () => {
    expect(numericTransformer.from('12.50')).toBe(12.5);
    expect(numericTransformer.from(null)).toBeNull();
  });
});

describe('paginate', () => {
  it('computes page count (minimum 1)', () => {
    expect(paginate([], 0, 1, 12).pageCount).toBe(1);
    expect(paginate([], 25, 1, 12).pageCount).toBe(3);
  });
});
