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

  it('escapes the restaurant name', () => {
    expect(pinHtml(restaurant({ name: 'A<b>' }))).toContain('A&lt;b&gt;');
  });

  it('shows a drop pin with no image for Bib and recommended restaurants', () => {
    for (const category of ['bib', 'recommended'] as const) {
      const el = render(pinHtml(restaurant({ category })));
      expect(el.classList.contains('pin--drop')).toBe(true);
      expect(el.querySelector('img')).toBeNull();
      expect(el.querySelector('svg')).not.toBeNull();
    }
  });

  it('gives the pin a pointer at the bottom, so the tip marks the place', () => {
    const star = pinSize('one-star');
    expect(star.anchor).toEqual([star.width / 2, star.height]);
    const drop = pinSize('bib');
    expect(drop.anchor).toEqual([drop.width / 2, drop.height]);
    expect(pinSize('two-stars').width).toBeGreaterThan(star.width);
  });
});
