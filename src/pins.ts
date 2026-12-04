import type { Category, Restaurant } from './types';
import { escapeHtml } from './escape';

export const thumb = (url: string, w: number): string => `${url}?w=${w}&format=webp`;

/** A six-petal flower, the shape of a guide star. */
const ROSETTE = `<svg viewBox="-12 -12 24 24" aria-hidden="true">${[0, 60, 120, 180, 240, 300]
  .map((a) => `<ellipse rx="3.4" ry="6.2" transform="rotate(${a}) translate(0 -5)"/>`)
  .join('')}<circle r="3.2"/></svg>`;

const badge = (c: Category): string => {
  if (c === 'two-stars') return `<span class="pin__badge">${ROSETTE}${ROSETTE}</span>`;
  if (c === 'one-star') return `<span class="pin__badge">${ROSETTE}</span>`;
  return '';
};

/** The drop shape of a map pin, 24 wide and 32 high. The tip is at the bottom centre. */
const DROP = 'M12 31.2C12 31.2 1.2 20.4 1.2 12a10.8 10.8 0 0 1 21.6 0c0 8.4-10.8 19.2-10.8 19.2z';

const dropGlyph = (c: Category): string =>
  c === 'bib'
    ? '<text x="12" y="16.2" text-anchor="middle" class="pin__glyph">B</text>'
    : // A plate seen from above: a white ring with a white centre.
      '<circle cx="12" cy="12" r="5" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="12" cy="12" r="2" fill="#fff"/>';

export interface PinSize {
  width: number;
  height: number;
  /** The point of the icon that sits on the restaurant: the tip at the bottom. */
  anchor: [number, number];
}

/** Size of the pin for each category. The pointer below a photo pin is 8 px high. */
export function pinSize(c: Category): PinSize {
  const size = (width: number, height: number): PinSize => ({ width, height, anchor: [width / 2, height] });
  if (c === 'two-stars') return size(52, 60);
  if (c === 'one-star') return size(44, 52);
  if (c === 'bib') return size(26, 35);
  return size(22, 29);
}

/** HTML for one map pin. Starred restaurants show a round photo on a pointer, with a star badge.
    Bib and recommended restaurants show a drop pin in the category colour. */
export function pinHtml(r: Restaurant): string {
  const name = escapeHtml(r.name);
  if (r.category === 'bib' || r.category === 'recommended') {
    return `<div class="pin pin--drop pin--${r.category}" title="${name}"><svg viewBox="0 0 24 32" aria-hidden="true"><path class="pin__drop" d="${DROP}"/>${dropGlyph(r.category)}</svg></div>`;
  }
  const img = r.images[0];
  const cls = `pin pin--photo pin--${r.category}${img ? '' : ' pin--empty'}`;
  const media = img
    ? `<img src="${escapeHtml(thumb(img, 120))}" alt="" loading="lazy" onerror="this.closest('.pin').classList.add('pin--empty');this.remove()">`
    : '';
  return `<div class="${cls}" title="${name}"><span class="pin__photo">${media}</span>${badge(r.category)}</div>`;
}
