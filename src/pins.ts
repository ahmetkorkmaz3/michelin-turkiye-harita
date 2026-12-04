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
  if (c === 'bib') return '<span class="pin__badge pin__badge--bib">B</span>';
  return '';
};

export interface PinSize {
  width: number;
  height: number;
  /** The point of the icon that sits on the restaurant: the tip at the bottom. */
  anchor: [number, number];
}

/** The pointer below the photo, in px. */
const POINTER = 8;

/** Size of the pin for each category. A higher distinction gets a bigger photo. */
export function pinSize(c: Category): PinSize {
  const side = c === 'two-stars' ? 54 : c === 'one-star' ? 48 : c === 'bib' ? 42 : 38;
  return { width: side, height: side + POINTER, anchor: [side / 2, side + POINTER] };
}

/** HTML for one map pin: a square photo with very soft corners, on a pointer.
    The ring has the category colour. Stars and Bib also get a badge. */
export function pinHtml(r: Restaurant, visited = false): string {
  const name = escapeHtml(r.name);
  const img = r.images[0];
  const cls = `pin pin--photo pin--${r.category}${img ? '' : ' pin--empty'}${visited ? ' pin--visited' : ''}`;
  const media = img
    ? `<img src="${escapeHtml(thumb(img, 120))}" alt="" loading="lazy" onerror="this.closest('.pin').classList.add('pin--empty');this.remove()">`
    : '';
  const check = visited
    ? '<span class="pin__check" aria-label="Gittim"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>'
    : '';
  return `<div class="${cls}" title="${name}"><span class="pin__photo">${media}</span>${badge(r.category)}${check}</div>`;
}
