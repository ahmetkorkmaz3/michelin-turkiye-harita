import type { Category } from './types';

export interface CategoryInfo {
  key: Category;
  label: string;
  color: string;
}

/** Highest first. The order also sets the cluster colour and the filter order. */
export const CATEGORIES: CategoryInfo[] = [
  { key: 'two-stars', label: 'İki Yıldız', color: '#BA0B2F' },
  { key: 'one-star', label: 'Bir Yıldız', color: '#BA0B2F' },
  { key: 'bib', label: 'Bib Gourmand', color: '#E2231A' },
  { key: 'recommended', label: "Michelin'in Tavsiyesi", color: '#5B5B5B' },
];

export const categoryInfo = (key: Category): CategoryInfo =>
  CATEGORIES.find((c) => c.key === key)!;

export const isStarred = (key: Category): boolean => key === 'two-stars' || key === 'one-star';
