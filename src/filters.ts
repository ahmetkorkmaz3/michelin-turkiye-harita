import type { Category, Restaurant } from './types';
import { CATEGORIES } from './categories';

export type Counts = Record<Category, number>;

export function countByCategory(data: Restaurant[]): Counts {
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.key, 0])) as Counts;
  for (const r of data) counts[r.category] += 1;
  return counts;
}

export function toggle(active: Set<Category>, c: Category): Set<Category> {
  const next = new Set(active);
  if (next.has(c)) next.delete(c);
  else next.add(c);
  return next;
}

export const ICONS: Record<Category, string> = {
  'two-stars': '✱✱',
  'one-star': '✱',
  bib: 'B',
  recommended: '●',
};

/** Draws one chip for each category. Every chip starts on. */
export function renderFilters(el: HTMLElement, counts: Counts, onChange: (active: Set<Category>) => void): void {
  let active = new Set<Category>(CATEGORIES.map((c) => c.key));
  el.replaceChildren(
    ...CATEGORIES.map((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `chip chip--${c.key}`;
      b.setAttribute('aria-pressed', 'true');
      b.innerHTML = `<span class="chip__icon" aria-hidden="true">${ICONS[c.key]}</span><span class="chip__text"><span class="chip__label">${c.label}</span><span class="chip__short" aria-hidden="true">${c.short}</span></span><span class="chip__count">${counts[c.key]}</span>`;
      b.addEventListener('click', () => {
        active = toggle(active, c.key);
        b.setAttribute('aria-pressed', String(active.has(c.key)));
        onChange(active);
      });
      return b;
    }),
  );
}
