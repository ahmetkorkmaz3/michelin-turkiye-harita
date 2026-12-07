import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import type { Restaurant } from './src/types';
import { fillList, inlineCss, stripComments } from './src/prerender.ts';

/** The SEO work on index.html. See src/prerender.ts. */
function seoHtml(): Plugin {
  return {
    name: 'seo-html',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        // The plain restaurant list, in the dev server too. The data file is read each time, so a new data file shows.
        const data = JSON.parse(readFileSync(new URL('./public/data/restaurants.json', import.meta.url), 'utf8')) as Restaurant[];
        html = fillList(html, data);
        if (!ctx.bundle) return html;
        for (const [file, out] of Object.entries(ctx.bundle)) {
          if (out.type === 'asset' && file.endsWith('.css')) html = inlineCss(html, file, String(out.source));
        }
        return stripComments(html);
      },
    },
  };
}

export default defineConfig({
  base: '/michelin-turkiye-harita/',
  plugins: [seoHtml()],
  test: {
    environment: 'jsdom',
  },
} as any);
