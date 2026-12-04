import { describe, it, expect, beforeEach } from 'vitest';
import { loadGtm, track } from '../src/analytics';

const dl = () => (window as unknown as { dataLayer: Record<string, unknown>[] }).dataLayer;

beforeEach(() => {
  delete (window as unknown as { dataLayer?: unknown }).dataLayer;
  document.head.querySelectorAll('script').forEach((s) => s.remove());
});

describe('loadGtm', () => {
  it('pushes the gtm.js event and adds the container script', () => {
    loadGtm('GTM-TEST');
    expect(dl()[0]).toMatchObject({ event: 'gtm.js' });
    expect(document.head.querySelector('script')!.src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-TEST');
  });
});

describe('track', () => {
  it('pushes the event with its values', () => {
    track('restoran_ac', { restoran_id: '1' });
    expect(dl()).toEqual([{ event: 'restoran_ac', restoran_id: '1' }]);
  });
});
