import { describe, it, expect, vi } from 'vitest';
import { createMap } from '../src/map';
import { restaurant } from './fixtures';

describe('createMap keyboard access', () => {
  it('opens a restaurant when Enter is pressed on its pin', () => {
    const el = document.createElement('div');
    Object.defineProperty(el, 'clientWidth', { value: 800 });
    Object.defineProperty(el, 'clientHeight', { value: 600 });
    document.body.append(el);
    const onSelect = vi.fn();
    const r = restaurant({ category: 'two-stars' });
    createMap(el, [r], onSelect).setVisible(new Set(['two-stars']));

    const icon = el.querySelector('.pin-icon') as HTMLElement;
    icon.dispatchEvent(new KeyboardEvent('keypress', { key: 'Enter', bubbles: true }));
    expect(onSelect).toHaveBeenCalledWith(r);
  });
});
