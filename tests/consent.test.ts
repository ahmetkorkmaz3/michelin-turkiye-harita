import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadConsent, mountConsent } from '../src/consent';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
});

describe('mountConsent', () => {
  it('shows the banner and loads nothing before the user chooses', () => {
    const grant = vi.fn();
    mountConsent(grant);
    expect(document.querySelector('.consent')).not.toBeNull();
    expect(grant).not.toHaveBeenCalled();
  });

  it('loads the tags after "Kabul et" and keeps the choice', () => {
    const grant = vi.fn();
    mountConsent(grant);
    document.querySelector<HTMLButtonElement>('[data-choice="granted"]')!.click();
    expect(grant).toHaveBeenCalledOnce();
    expect(document.querySelector('.consent')).toBeNull();
    expect(loadConsent()).toBe('granted');
    const again = vi.fn();
    mountConsent(again);
    expect(again).toHaveBeenCalledOnce();
    expect(document.querySelector('.consent')).toBeNull();
  });

  it('loads nothing after "Reddet" and does not ask again', () => {
    const grant = vi.fn();
    mountConsent(grant);
    document.querySelector<HTMLButtonElement>('[data-choice="denied"]')!.click();
    mountConsent(grant);
    expect(grant).not.toHaveBeenCalled();
    expect(document.querySelector('.consent')).toBeNull();
  });
});
