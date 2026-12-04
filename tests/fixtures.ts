import type { Restaurant } from '../src/types';

export const restaurant = (over: Partial<Restaurant> = {}): Restaurant => ({
  id: '1',
  name: 'ADA Restaurant',
  category: 'one-star',
  city: 'Fethiye',
  price: '₺₺₺',
  cuisine: 'Akdeniz Mutfağı',
  lat: 36.65,
  lng: 29.1,
  images: ['https://prod-pics.guide.michelin.com/api/public/content/a.jpeg'],
  url: 'https://guide.michelin.com/tr/tr/mugla/fethiye/restaurant/ada-restaurant',
  isNew: false,
  ...over,
});
