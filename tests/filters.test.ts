import { describe, it, expect, vi } from 'vitest';
import { countByCategory, toggle, pick, renderFilters } from '../src/filters';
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

describe('pick', () => {
  it('shows only the tapped category when all show', () => {
    expect(pick(new Set(), 'bib')).toEqual(new Set(['bib']));
  });
  it('adds a second category, and takes it away on a second tap', () => {
    const two = pick(new Set<Category>(['bib']), 'one-star');
    expect(two).toEqual(new Set(['bib', 'one-star']));
    expect(pick(two, 'one-star')).toEqual(new Set(['bib']));
  });
  it('goes back to all when the last category goes away or every category is on', () => {
    expect(pick(new Set<Category>(['bib']), 'bib').size).toBe(0);
    expect(pick(new Set<Category>(['two-stars', 'one-star', 'bib']), 'recommended').size).toBe(0);
  });
});

describe('renderFilters', () => {
  const setup = () => {
    const el = document.createElement('nav');
    const onChange = vi.fn();
    renderFilters(el, counts, onChange);
    return { el, onChange, buttons: el.querySelectorAll('button') };
  };

  it('makes an "all" button and four category buttons, with "all" on', () => {
    const { buttons } = setup();
    expect(buttons).toHaveLength(5);
    expect(buttons[0].textContent).toContain('Tümü');
    expect(buttons[0].textContent).toContain('4');
    expect(buttons[3].textContent).toContain('Bib Gourmand');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    [1, 2, 3, 4].forEach((i) => expect(buttons[i].getAttribute('aria-pressed')).toBe('false'));
  });

  it('shows only the tapped category, then all again from the "all" button', () => {
    const { buttons, onChange } = setup();
    buttons[3].click();
    expect(onChange).toHaveBeenLastCalledWith(new Set(['bib']), new Set(['bib']));
    expect(buttons[3].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('false');
    buttons[0].click();
    expect(onChange).toHaveBeenLastCalledWith(new Set(['two-stars', 'one-star', 'bib', 'recommended']), new Set());
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
  });

  it('starts with the initial categories on', () => {
    const el = document.createElement('nav');
    renderFilters(el, counts, () => {}, new Set(['bib']));
    const b = el.querySelectorAll('button');
    expect(b[0].getAttribute('aria-pressed')).toBe('false');
    expect(b[3].getAttribute('aria-pressed')).toBe('true');
  });
});
