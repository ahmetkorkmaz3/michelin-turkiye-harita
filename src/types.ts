export type Category = 'two-stars' | 'one-star' | 'bib' | 'recommended';

export interface Restaurant {
  id: string;
  name: string;
  category: Category;
  city: string;
  price: string;
  cuisine: string;
  lat: number;
  lng: number;
  images: string[];
  url: string;
  isNew: boolean;
}
