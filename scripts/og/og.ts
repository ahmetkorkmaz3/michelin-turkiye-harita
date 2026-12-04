/* Draws the link preview image (og:image) for the site: 1200 × 630 px.
   1. Start the dev server: npm run dev
   2. Run: npm run og
   The command opens this page in headless Chrome and saves public/og-image.png. */
import type { Restaurant } from '../../src/types';
import { CATEGORIES } from '../../src/categories';
import { countByCategory } from '../../src/filters';
import { MAP_RATIO, SANS, SERIF, background, drawMap, outline, project, shareStats, text } from '../../src/share';

const W = 1200;
const H = 630;

async function start(): Promise<void> {
  const base = import.meta.env.BASE_URL;
  const [data, geo]: [Restaurant[], GeoJSON.FeatureCollection] = await Promise.all([
    fetch(`${base}data/restaurants.json`).then((r) => r.json()),
    fetch(`${base}data/turkey.json`).then((r) => r.json()),
  ]);
  await Promise.all(
    [`600 60px ${SERIF}`, `italic 600 30px ${SERIF}`, `500 20px ${SANS}`, `700 20px ${SANS}`].map((f) => document.fonts.load(f)),
  );

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  background(ctx, W, H);

  // The map on the right: Turkey and every restaurant as a dot in its category colour.
  const mapW = 660;
  const mapX = W - 56 - mapW;
  const mapY = (H - mapW / MAP_RATIO) / 2 + 20;
  const visited = new Set<string>();
  drawMap(ctx, mapX, mapY, mapW, { data: [], visited, rings: outline(geo), stats: shareStats(data, visited), url: '' });
  const r = mapW / 135;
  // The lowest category first, so the stars stay on top.
  for (const c of [...CATEGORIES].reverse()) {
    ctx.fillStyle = c.color;
    for (const x of data.filter((d) => d.category === c.key)) {
      const [px, py] = project(x.lng, x.lat, mapX, mapY, mapW);
      ctx.beginPath();
      ctx.arc(px, py, c.key === 'recommended' ? r * 0.8 : r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    }
  }

  // The text on the left.
  const pad = 72;
  text(ctx, '✱  MICHELIN REHBERİ', pad, 118, `700 19px ${SANS}`, 'rgba(255,255,255,0.8)', 'left', 3);
  text(ctx, 'Türkiye 2027', pad, 186, `600 60px ${SERIF}`, '#fff');
  text(ctx, 'haritası', pad, 250, `italic 600 60px ${SERIF}`, '#fff');
  text(ctx, `${data.length} restoran tek bir haritada`, pad, 300, `500 22px ${SANS}`, 'rgba(255,255,255,0.9)');

  const counts = countByCategory(data);
  CATEGORIES.forEach((c, i) => {
    const y = 368 + i * 38;
    ctx.beginPath();
    ctx.arc(pad + 9, y - 7, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pad + 9, y - 7, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = c.color;
    ctx.fill();
    text(ctx, c.label, pad + 30, y, `500 20px ${SANS}`, '#fff');
    text(ctx, String(counts[c.key]), pad + 330, y, `700 20px ${SANS}`, '#fff', 'right');
  });

  text(ctx, 'Gittiğin restoranları işaretle, haritanı paylaş.', pad, H - 70, `italic 600 22px ${SERIF}`, '#fff');

  // Headless Chrome takes a screenshot of the page: the canvas fills it.
  document.body.append(canvas);
  document.body.dataset.ready = 'true';
}

start();
