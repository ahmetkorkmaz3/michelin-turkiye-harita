import { describe, it, expect, vi } from 'vitest';
import { countByCategory, toggle, renderFilters } from '../src/filters';
import type { Category } from '../src/types';
import { restaurant } from './fixtures';

const data = [
  restaurant({ id: '1', category: 'two-stars' }),
  restaurant({ id: '2', category: 'bib' }),
  restaurant({ id: '3', category: 'bib' }),
  restaurant({ id: '4', category: 'recommended' }),
];
const counts = { 'two-stars': 1, 'one-star': 0, bib: 2, recommended: 1 };

describe('countByCategory', () => {
  it('counts each category, zero included', () => {
    expect(countByCategory(data)).toEqual(counts);
  });
});

describe('toggle', () => {
  it('returns a new set without changing the input', () => {
    const input = new Set<Category>(['bib']);
    const out = toggle(input, 'bib');
    expect(out.size).toBe(0);
    expect(input.has('bib')).toBe(true);
  });
  it('adds a missing category', () => {
    expect(toggle(new Set<Category>(), 'bib').has('bib')).toBe(true);
  });
});

describe('renderFilters', () => {
  it('makes four pressed buttons with label and count', () => {
    const el = document.createElement('nav');
    renderFilters(el, counts, () => {});
    const buttons = el.querySelectorAll('button');
    expect(buttons).toHaveLength(4);
    expect(buttons[2].textContent).toContain('Bib Gourmand');
    expect(buttons[2].textContent).toContain('2');
    buttons.forEach((b) => expect(b.getAttribute('aria-pressed')).toBe('true'));
  });

  it('reports an empty set when every button is off and keeps the counts', () => {
    const el = document.createElement('nav');
    const onChange = vi.fn();
    renderFilters(el, counts, onChange);
    el.querySelectorAll('button').forEach((b) => b.click());
    expect(onChange).toHaveBeenLastCalledWith(new Set());
    expect(el.querySelectorAll('button')[2].textContent).toContain('2');
    expect(el.querySelectorAll('button')[2].getAttribute('aria-pressed')).toBe('false');
  });
});
