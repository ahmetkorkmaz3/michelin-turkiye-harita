import type { Category } from './types';

export interface CategoryInfo {
  key: Category;
  label: string;
  /** A short label for small screens. */
  short: string;
  /** What the distinction means, in one short line. */
  meaning: string;
  /** One or two sentences more about the distinction. */
  detail: string;
  color: string;
}

/** Highest first. The order also sets the cluster colour and the filter order. */
export const CATEGORIES: CategoryInfo[] = [
  { key: 'two-stars', label: 'İki Yıldız', short: '2 Yıldız', color: '#9E1B32',
    meaning: 'Mükemmel bir mutfak. Yolunuzu değiştirmeye değer.',
    detail: 'Şefin kişiliği ve ustalığı her tabakta hissedilir. Bu restoran için ayrıca bir yolculuk planlamaya değer.' },
  { key: 'one-star', label: 'Bir Yıldız', short: '1 Yıldız', color: '#C8102E',
    meaning: 'Çok yüksek kaliteli bir mutfak. Durup yemeye değer.',
    detail: 'Seçkin ürünler, belirgin lezzetler ve her ziyarette aynı ustalık. Yolunuzun üstündeyse mutlaka uğrayın.' },
  { key: 'bib', label: 'Bib Gourmand', short: 'Bib', color: '#B8612A',
    meaning: 'İyi yemek, uygun fiyat.',
    detail: 'Müfettişlerin fiyatına göre çok iyi bulduğu restoranlar. Makul bir hesapla özenli bir yemek sunar.' },
  { key: 'recommended', label: "Michelin'in Tavsiyesi", short: 'Tavsiye', color: '#6B6B66',
    meaning: 'Müfettişlerin önerdiği iyi bir mutfak.',
    detail: 'Yıldız veya Bib almasa da taze ürünleri özenle hazırlayan, rehbere girmeye değer restoranlar.' },
];

export const categoryInfo = (key: Category): CategoryInfo =>
  CATEGORIES.find((c) => c.key === key)!;

export const isStarred = (key: Category): boolean => key === 'two-stars' || key === 'one-star';

/** What the inspectors look at for a star. Shown at the bottom of the category guide. */
export const STAR_CRITERIA =
  'Yıldızlar yalnızca tabaktaki yemeği değerlendirir: ürünlerin kalitesi, pişirme tekniği, lezzetlerin uyumu, şefin kişiliği ve ziyaretler arasındaki tutarlılık. Dekor ve servis yıldızı etkilemez.';
