import { describe, it, expect } from 'vitest';
import { categoryFromIcons, parseFooter, normalizeImage, toRestaurant, mergePages } from '../scripts/lib/parse.mjs';

const raw = (over = {}) => ({
  id: '1',
  lat: '36.65',
  lng: '29.10',
  name: 'ADA Restaurant',
  href: '/tr/tr/mugla/fethiye_2806867/restaurant/ada-restaurant',
  footer: ['Fethiye, Turkey', '₺₺₺ · Akdeniz Mutfağı'],
  awardIcons: [],
  images: ['https://prod-pics.guide.michelin.com/api/public/content/a.jpeg?w=1000&format=webp'],
  ...over,
});
const expected = { 'two-stars': 0, 'one-star': 0, bib: 0, recommended: 1 };

describe('categoryFromIcons', () => {
  it('reads the Bibendum icon as bib', () => {
    expect(categoryFromIcons(['/x/MICHELINguide-symboleBibendum_COLOR_RGB.svg'])).toBe('bib');
  });
  it('counts star icons', () => {
    expect(categoryFromIcons(['/x/1star.svg', '/x/1star.svg'])).toBe('two-stars');
    expect(categoryFromIcons(['/x/1star.svg'])).toBe('one-star');
  });
  it('reads no icon as recommended', () => {
    expect(categoryFromIcons([])).toBe('recommended');
  });
});

describe('parseFooter', () => {
  it('splits city, price and cuisine', () => {
    expect(parseFooter(['Fethiye, Turkey', '₺₺₺ · Akdeniz Mutfağı'])).toEqual({ city: 'Fethiye', price: '₺₺₺', cuisine: 'Akdeniz Mutfağı' });
  });
  it('gives empty price and cuisine when the second line is missing', () => {
    expect(parseFooter(['İstanbul, Turkey'])).toEqual({ city: 'İstanbul', price: '', cuisine: '' });
  });
});

describe('normalizeImage', () => {
  it('removes the query string', () => {
    expect(normalizeImage('https://prod-pics.guide.michelin.com/api/public/content/a.jpeg?w=1000&format=webp'))
      .toBe('https://prod-pics.guide.michelin.com/api/public/content/a.jpeg');
  });
});

describe('toRestaurant', () => {
  it('makes an absolute url and numeric coordinates', () => {
    const r = toRestaurant(raw());
    expect(r.url).toBe('https://guide.michelin.com/tr/tr/mugla/fethiye_2806867/restaurant/ada-restaurant');
    expect(r.lat).toBe(36.65);
    expect(r.lng).toBe(29.1);
    expect(r.images).toEqual(['https://prod-pics.guide.michelin.com/api/public/content/a.jpeg']);
    expect(r.isNew).toBe(false);
  });
});

describe('mergePages', () => {
  it('removes a restaurant that appears twice', () => {
    const { restaurants } = mergePages([[raw()], [raw()]], {}, expected);
    expect(restaurants).toHaveLength(1);
  });
  it('applies overrides by id', () => {
    const { restaurants } = mergePages([[raw(), raw({ id: '2', name: 'B' })]], { 1: { isNew: true } }, { ...expected, recommended: 2 });
    expect(restaurants.find((r) => r.id === '1').isNew).toBe(true);
    expect(restaurants.find((r) => r.id === '2').isNew).toBe(false);
  });
  it('warns with the category name when counts do not match', () => {
    const { warnings } = mergePages([[raw()]], {}, { ...expected, bib: 5 });
    expect(warnings.join(' ')).toContain('bib');
  });
  it('gives no warning when counts match', () => {
    expect(mergePages([[raw()]], {}, expected).warnings).toEqual([]);
  });
});
