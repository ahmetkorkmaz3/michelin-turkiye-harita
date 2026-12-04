import type { Category } from './types';

export interface CategoryInfo {
  key: Category;
  label: string;
  color: string;
}

/** Highest first. The order also sets the cluster colour and the filter order. */
export const CATEGORIES: CategoryInfo[] = [
  { key: 'two-stars', label: 'İki Yıldız', color: '#8E1631' },
  { key: 'one-star', label: 'Bir Yıldız', color: '#C8323F' },
  { key: 'bib', label: 'Bib Gourmand', color: '#E0773C' },
  { key: 'recommended', label: "Michelin'in Tavsiyesi", color: '#6E8566' },
];

export const categoryInfo = (key: Category): CategoryInfo =>
  CATEGORIES.find((c) => c.key === key)!;

export const isStarred = (key: Category): boolean => key === 'two-stars' || key === 'one-star';
