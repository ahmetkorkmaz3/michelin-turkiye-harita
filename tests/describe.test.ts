import { describe as group, it, expect } from 'vitest';
import { cityName, describe, locative } from '../src/describe';
import { restaurant } from './fixtures';

group('locative', () => {
  it('follows vowel harmony and hard consonants', () => {
    expect(locative('İzmir')).toBe("İzmir'de");
    expect(locative('Bodrum')).toBe("Bodrum'da");
    expect(locative('Ürgüp')).toBe("Ürgüp'te");
    expect(locative('Marmaris')).toBe("Marmaris'te");
    expect(locative('Milas')).toBe("Milas'ta");
    expect(locative('Kırklareli')).toBe("Kırklareli'nde");
  });
});

group('cityName', () => {
  it('adds the Turkish letters', () => {
    expect(cityName('Istanbul')).toBe('İstanbul');
    expect(cityName('Sanliurfa')).toBe('Şanlıurfa');
    expect(cityName('Fethiye')).toBe('Fethiye');
  });
});

group('describe', () => {
  it('writes city, cuisine, award and price', () => {
    const text = describe(restaurant({ city: 'Izmir', cuisine: 'Akdeniz Mutfağı', category: 'two-stars', price: '₺₺₺₺', isNew: false }));
    expect(text).toBe("İzmir'de Akdeniz mutfağı sunan bir restoran. Michelin'den iki yıldız aldı: yolunuzu değiştirmeye değer bir mutfak. Fiyat düzeyi çok yüksek.");
  });

  it('says when the restaurant is new and handles an unknown cuisine', () => {
    const text = describe(restaurant({ city: 'Bodrum', cuisine: 'Gürcü Mutfağı', category: 'bib', price: '₺', isNew: true }));
    expect(text).toContain("Bodrum'da gürcü mutfağı sunan bir restoran.");
    expect(text).toContain('Bib Gourmand');
    expect(text).toContain('2027 seçkisine yeni girdi.');
  });
});
