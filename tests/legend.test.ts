import { describe, it, expect, afterEach } from 'vitest';
import { mountLegendButton, renderLegend } from '../src/legend';
import { closeModal } from '../src/modal';

const counts = { 'two-stars': 3, 'one-star': 16, bib: 75, recommended: 192 };

afterEach(() => closeModal());

describe('renderLegend', () => {
  it('explains all four categories with their counts', () => {
    const text = renderLegend(counts).textContent!;
    for (const label of ['İki Yıldız', 'Bir Yıldız', 'Bib Gourmand', "Michelin'in Tavsiyesi"]) expect(text).toContain(label);
    expect(text).toContain('İyi yemek, uygun fiyat.');
    expect(text).toContain('75 restoran');
  });
});

describe('mountLegendButton', () => {
  it('opens the guide on click', () => {
    const host = document.createElement('div');
    document.body.append(host);
    mountLegendButton(host, counts);
    host.querySelector('button')!.click();
    expect(document.querySelector('.modal__card--legend')).not.toBeNull();
  });
});
