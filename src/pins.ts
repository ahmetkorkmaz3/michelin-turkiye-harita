import type { Category, Restaurant } from './types';
import { CATEGORIES } from './categories';
import { escapeHtml } from './escape';

export const thumb = (url: string, w: number): string => `${url}?w=${w}&format=webp`;

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.9L22 9.6l-5.5 4.8L18.2 22 12 18.3 5.8 22l1.7-7.6L2 9.6l7.1-.7z"/></svg>';

const badge = (c: Category): string => {
  if (c === 'two-stars') return `<span class="pin__badge">${STAR}${STAR}</span>`;
  if (c === 'one-star') return `<span class="pin__badge">${STAR}</span>`;
  if (c === 'bib') return '<span class="pin__badge pin__badge--bib">B</span>';
  return '';
};

/** HTML for one map pin: a round image with a category border. */
export function pinHtml(r: Restaurant): string {
  const img = r.images[0];
  const cls = `pin pin--${r.category}${img ? '' : ' pin--empty'}`;
  const name = escapeHtml(r.name);
  const media = img
    ? `<img src="${escapeHtml(thumb(img, 120))}" alt="" loading="lazy" onerror="this.parentElement.classList.add('pin--empty');this.remove()">`
    : '';
  return `<div class="${cls}" title="${name}">${media}${badge(r.category)}</div>`;
}

/** The highest category in a cluster sets the cluster colour. */
export function clusterCategory(cats: Category[]): Category {
  return CATEGORIES.find((c) => cats.includes(c.key))?.key ?? 'recommended';
}
