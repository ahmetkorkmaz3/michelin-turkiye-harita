import type { Restaurant } from './types';
import { CATEGORIES } from './categories.ts';
import { cityName } from './describe.ts';
import { escapeHtml } from './escape.ts';

/** The plain list of all the restaurants that the build puts in the page (SEO rule REN-01).
    Search engines and visitors without JavaScript see it. The script puts the cards in its place.
    One section for each category, highest first, and the names in Turkish alphabet order.
    Each restaurant is on its own line, so the HTML is easy to check with grep. */
export function staticListHtml(data: Restaurant[]): string {
  return CATEGORIES.map((c) => {
    const rows = data
      .filter((r) => r.category === c.key)
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
      .map((r) => {
        const meta = [cityName(r.city), r.cuisine].filter(Boolean).map(escapeHtml).join(' · ');
        return `<li><span class="seo-list__name">${escapeHtml(r.name)}</span> <span class="seo-list__meta">${meta}</span></li>`;
      });
    if (rows.length === 0) return '';
    return [
      `<section class="seo-list">`,
      `<h2 class="seo-list__title">${escapeHtml(c.label)}</h2>`,
      `<p class="seo-list__count">${rows.length} restoran</p>`,
      `<ul class="seo-list__items">`,
      ...rows,
      `</ul>`,
      `</section>`,
    ].join('\n');
  })
    .filter(Boolean)
    .join('\n');
}

/** Puts the list into the empty list element of the page. The page stays the same when the element is not there. */
export function fillList(html: string, data: Restaurant[]): string {
  return html.replace(
    '<div class="list__items" id="list-items"></div>',
    () => `<div class="list__items" id="list-items">\n${staticListHtml(data)}\n</div>`,
  );
}

/** For the built page only: the site CSS goes inline right after the charset (SEO rule PERF-13),
    and the HTML comments go away (SEO rule PERF-21). */
export function inlineCss(html: string, file: string, css: string): string {
  const esc = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const link = new RegExp(`\\s*<link rel="stylesheet"[^>]*href="[^"]*${esc}"[^>]*>`);
  if (!link.test(html)) return html;
  return html.replace(link, '').replace(/<meta charset="[^"]*" \/>/i, (m) => `${m}\n    <style>${css}</style>`);
}

export const stripComments = (html: string): string => html.replace(/[ \t]*<!--[\s\S]*?-->\n?/g, '');
