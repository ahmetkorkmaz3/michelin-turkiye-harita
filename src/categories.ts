import type { Category } from './types';

export interface CategoryInfo {
  key: Category;
  label: string;
  /** A short label for small screens. */
  short: string;
  color: string;
}

/** Highest first. The order also sets the cluster colour and the filter order. */
export const CATEGORIES: CategoryInfo[] = [
  { key: 'two-stars', label: 'İki Yıldız', short: '2 Yıldız', color: '#8E1631' },
  { key: 'one-star', label: 'Bir Yıldız', short: '1 Yıldız', color: '#C8323F' },
  { key: 'bib', label: 'Bib Gourmand', short: 'Bib', color: '#E0773C' },
  { key: 'recommended', label: "Michelin'in Tavsiyesi", short: 'Tavsiye', color: '#6E8566' },
];

export const categoryInfo = (key: Category): CategoryInfo =>
  CATEGORIES.find((c) => c.key === key)!;

export const isStarred = (key: Category): boolean => key === 'two-stars' || key === 'one-star';
