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

describe('createMap focusUser', () => {
  const setup = () => {
    const el = document.createElement('div');
    Object.defineProperty(el, 'clientWidth', { value: 800 });
    Object.defineProperty(el, 'clientHeight', { value: 600 });
    document.body.append(el);
    const map = createMap(el, [restaurant({ lat: 38.42, lng: 27.14 })], vi.fn());
    return { el, map };
  };

  it('shows the user and moves the map when the user is in Turkey', () => {
    const { el, map } = setup();
    expect(map.focusUser(38.41, 27.13)).toBe(true);
    expect(el.querySelector('.user-dot')).not.toBeNull();
  });

  it('does nothing when the user is outside Turkey', () => {
    const { el, map } = setup();
    expect(map.focusUser(51.5, -0.12)).toBe(false);
    expect(el.querySelector('.user-dot')).toBeNull();
  });
});
