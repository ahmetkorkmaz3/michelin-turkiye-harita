import { describe, it, expect } from 'vitest';
import { thumb, pinHtml, pinSize } from '../src/pins';
import { restaurant } from './fixtures';

const render = (html: string) => {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host.firstElementChild as HTMLElement;
};

describe('thumb', () => {
  it('adds width and webp format', () => {
    expect(thumb('https://a/b.jpeg', 120)).toBe('https://a/b.jpeg?w=120&format=webp');
  });
});

describe('pinHtml', () => {
  it('shows a small image with the category class', () => {
    const el = render(pinHtml(restaurant()));
    expect(el.classList.contains('pin--one-star')).toBe(true);
    expect(el.querySelector('img')!.getAttribute('src')).toContain('w=120');
  });

  it('shows a plain circle when there is no image', () => {
    const el = render(pinHtml(restaurant({ images: [] })));
    expect(el.querySelector('img')).toBeNull();
    expect(el.classList.contains('pin--empty')).toBe(true);
  });

  it('turns into a plain circle when the image fails to load', () => {
    const el = render(pinHtml(restaurant()));
    const img = el.querySelector('img')!;
    expect(img.getAttribute('onerror')).toBeTruthy();
    img.dispatchEvent(new Event('error'));
    expect(el.classList.contains('pin--empty')).toBe(true);
  });

  it('puts a check on the pin of a visited restaurant', () => {
    const el = render(pinHtml(restaurant(), true));
    expect(el.classList.contains('pin--visited')).toBe(true);
    expect(el.querySelector('.pin__check')).not.toBeNull();
    expect(render(pinHtml(restaurant())).querySelector('.pin__check')).toBeNull();
  });

  it('escapes the restaurant name', () => {
    expect(pinHtml(restaurant({ name: 'A<b>' }))).toContain('A&lt;b&gt;');
  });

  it('shows a photo for every category', () => {
    for (const category of ['two-stars', 'one-star', 'bib', 'recommended'] as const) {
      const el = render(pinHtml(restaurant({ category })));
      expect(el.classList.contains('pin--photo')).toBe(true);
      expect(el.classList.contains(`pin--${category}`)).toBe(true);
      expect(el.querySelector('img')).not.toBeNull();
    }
  });

  it('marks Bib Gourmand with a B badge and recommended with no badge', () => {
    expect(render(pinHtml(restaurant({ category: 'bib' }))).querySelector('.pin__badge')!.textContent).toBe('B');
    expect(render(pinHtml(restaurant({ category: 'recommended' }))).querySelector('.pin__badge')).toBeNull();
  });

  it('gives the pin a pointer at the bottom, so the tip marks the place', () => {
    const star = pinSize('one-star');
    expect(star.anchor).toEqual([star.width / 2, star.height]);
    const drop = pinSize('bib');
    expect(drop.anchor).toEqual([drop.width / 2, drop.height]);
    expect(pinSize('two-stars').width).toBeGreaterThan(star.width);
    expect(star.width).toBeGreaterThan(drop.width);
    expect(drop.width).toBeGreaterThan(pinSize('recommended').width);
  });
});
