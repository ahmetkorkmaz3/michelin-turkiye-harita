import { describe, it, expect } from 'vitest';
import { decodeVisited, encodeVisited, readQuery, readUrl, sharedMapUrl, writeUrl } from '../src/url';

describe('readQuery', () => {
  it('reads the search text of the link', () => {
    expect(readQuery('?q=%C5%9Fi%C5%9F%C3%A7i%20')).toBe('şişçi');
  });
  it('gives an empty text when the link has no search', () => {
    expect(readQuery('?kategori=bib')).toBe('');
  });
});

describe('encodeVisited and decodeVisited', () => {
  it('give back the same ids', () => {
    const ids = new Set(['1195451', '1250084', '1251621', '1207867']);
    expect(decodeVisited(encodeVisited(ids))).toEqual(ids);
  });
  it('make a short text: only the gaps after the first id', () => {
    const s = encodeVisited(['1250084', '1250090', '1250100']);
    expect(s).toBe(`${(1250084).toString(36)}.6.a`);
  });
  it('leave out ids that are not numbers, and bad parts in a link', () => {
    expect(encodeVisited(['abc', '12'])).toBe('c');
    expect(decodeVisited('c.!!.1')).toEqual(new Set(['12', '13']));
    expect(decodeVisited('').size).toBe(0);
  });
});

describe('readUrl', () => {
  it('reads a plain link', () => {
    expect(readUrl('')).toEqual({ shared: null, categories: new Set(), restaurant: null });
  });
  it('reads the shared map, the categories and the restaurant', () => {
    const s = readUrl('?harita=c.1&kategori=bib,one-star,wrong&restoran=1195451');
    expect(s.shared).toEqual(new Set(['12', '13']));
    expect(s.categories).toEqual(new Set(['bib', 'one-star']));
    expect(s.restaurant).toBe('1195451');
  });
  it('takes every category as "all"', () => {
    expect(readUrl('?kategori=two-stars,one-star,bib,recommended').categories.size).toBe(0);
  });
});

describe('writeUrl', () => {
  it('gives an empty text for the plain state', () => {
    expect(writeUrl({ shared: null, categories: new Set(), restaurant: null })).toBe('');
  });
  it('writes the categories in guide order, with plain commas', () => {
    expect(writeUrl({ shared: null, categories: new Set(['bib', 'two-stars']), restaurant: '7' })).toBe('?kategori=two-stars,bib&restoran=7');
  });
  it('makes a shared map link that readUrl reads back', () => {
    const url = sharedMapUrl('https://x.test/m/', new Set(['1195451', '1250084']));
    expect(readUrl(new URL(url).search).shared).toEqual(new Set(['1195451', '1250084']));
  });
});
