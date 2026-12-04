// Pure functions that turn raw listing cards into Restaurant records.

const ORIGIN = 'https://guide.michelin.com';
const CATEGORY_ORDER = ['two-stars', 'one-star', 'bib', 'recommended'];

/** @param {string[]} srcs award icon src values from one card */
export function categoryFromIcons(srcs) {
  if (srcs.some((s) => s.includes('Bibendum'))) return 'bib';
  if (srcs.length >= 2) return 'two-stars';
  if (srcs.length === 1) return 'one-star';
  return 'recommended';
}

/** @param {string[]} footer e.g. ['Fethiye, Turkey', '₺₺₺ · Akdeniz Mutfağı'] */
export function parseFooter(footer) {
  const city = (footer[0] ?? '').split(',')[0].trim();
  const [price = '', cuisine = ''] = (footer[1] ?? '').split('·').map((s) => s.trim());
  return { city, price, cuisine };
}

export function normalizeImage(url) {
  return url.split('?')[0].trim();
}

export function toRestaurant(raw) {
  return {
    id: String(raw.id),
    name: raw.name.trim(),
    category: categoryFromIcons(raw.awardIcons),
    ...parseFooter(raw.footer),
    lat: Number(raw.lat),
    lng: Number(raw.lng),
    images: raw.images.map(normalizeImage).filter(Boolean),
    url: raw.href.startsWith('http') ? raw.href : ORIGIN + raw.href,
    isNew: false,
  };
}

export function mergePages(pages, overrides, expected) {
  const byId = new Map();
  for (const raw of pages.flat()) {
    if (!byId.has(String(raw.id))) byId.set(String(raw.id), toRestaurant(raw));
  }
  const restaurants = [...byId.values()]
    .map((r) => ({ ...r, ...(overrides[r.id] ?? {}) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));

  const warnings = [];
  for (const cat of CATEGORY_ORDER) {
    const got = restaurants.filter((r) => r.category === cat).length;
    if (got !== expected[cat]) warnings.push(`${cat}: expected ${expected[cat]}, got ${got}`);
  }
  return { restaurants, warnings };
}
