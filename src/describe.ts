import type { Restaurant } from './types';

/** City names in the data come without Turkish letters. */
const CITY_NAMES: Record<string, string> = {
  Istanbul: 'İstanbul',
  Izmir: 'İzmir',
  Aydin: 'Aydın',
  Balikesir: 'Balıkesir',
  Sanliurfa: 'Şanlıurfa',
  Tekirdag: 'Tekirdağ',
  Adiyaman: 'Adıyaman',
};

export const cityName = (city: string): string => CITY_NAMES[city] ?? city;

/** Locative case ("İzmir'de", "Ürgüp'te") with the apostrophe used for proper names. */
const LOCATIVE_EXCEPTIONS: Record<string, string> = { Kırklareli: "Kırklareli'nde" };

export function locative(name: string): string {
  if (LOCATIVE_EXCEPTIONS[name]) return LOCATIVE_EXCEPTIONS[name];
  const lower = name.toLocaleLowerCase('tr');
  const vowels = lower.match(/[aeıioöuü]/g) ?? ['e'];
  const back = 'aıou'.includes(vowels[vowels.length - 1]);
  const hard = 'fsthçşkp'.includes(lower[lower.length - 1]);
  return `${name}'${hard ? 't' : 'd'}${back ? 'a' : 'e'}`;
}

/** Cuisine labels as they read in the middle of a sentence. */
const CUISINES: Record<string, string> = {
  'Türk Mutfağı': 'Türk mutfağı',
  'Geleneksel Mutfak': 'geleneksel mutfak',
  'Deniz Ürünleri': 'deniz ürünleri',
  'Akdeniz Mutfağı': 'Akdeniz mutfağı',
  'Modern Mutfak': 'modern mutfak',
  Modern: 'modern mutfak',
  Izgaralar: 'ızgara yemekler',
  'Etler ve Izgaralar': 'et ve ızgara yemekleri',
  'İtalyan Mutfağı': 'İtalyan mutfağı',
  Uluslararası: 'uluslararası mutfak',
  'Yöresel Mutfak': 'yöresel mutfak',
  'Mevsimsel Mutfak': 'mevsimsel mutfak',
  'Yöresel yemek': 'yöresel yemekler',
  'Japon Mutfağı': 'Japon mutfağı',
  'Modern Japon Mutfağı': 'modern Japon mutfağı',
  Kanton: 'Kanton mutfağı',
  'Market Mutfağı': 'pazar ürünleriyle mevsim mutfağı',
  'Rus Mutfağı': 'Rus mutfağı',
  'Yaratıcı Mutfak': 'yaratıcı mutfak',
  Füzyon: 'füzyon mutfak',
  'Avrupa Modern': 'modern Avrupa mutfağı',
  'Klasik Mutfak': 'klasik mutfak',
  'Asya etkileri': 'Asya etkili yemekler',
  Endonezya: 'Endonezya mutfağı',
  Suşi: 'suşi',
  Çin: 'Çin mutfağı',
  Asya: 'Asya mutfağı',
  Vegan: 'vegan yemekler',
};

const AWARD: Record<Restaurant['category'], string> = {
  'two-stars': "Michelin'den iki yıldız aldı: yolunuzu değiştirmeye değer bir mutfak.",
  'one-star': "Michelin'den bir yıldız aldı: durup yemeye değer bir mutfak.",
  bib: 'Bib Gourmand ödülü var: fiyatına göre çok iyi bir yemek sunar.',
  recommended: 'Michelin müfettişleri bu restoranı rehbere aldı ve öneriyor.',
};

const PRICE: Record<string, string> = {
  '₺': 'uygun',
  '₺₺': 'orta',
  '₺₺₺': 'yüksek',
  '₺₺₺₺': 'çok yüksek',
};

/** A short text about a restaurant, written only from the data we have. */
export function describe(r: Restaurant): string {
  const city = cityName(r.city);
  const cuisine = CUISINES[r.cuisine] ?? r.cuisine.toLocaleLowerCase('tr');
  const parts = [
    cuisine ? `${locative(city)} ${cuisine} sunan bir restoran.` : `${locative(city)} bir restoran.`,
    AWARD[r.category],
  ];
  if (PRICE[r.price]) parts.push(`Fiyat düzeyi ${PRICE[r.price]}.`);
  if (r.isNew) parts.push('2027 seçkisine yeni girdi.');
  return parts.join(' ');
}
