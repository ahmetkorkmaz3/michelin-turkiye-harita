import { describe, it, expect } from 'vitest';
import { fillList, inlineCss, staticListHtml, stripComments } from '../src/prerender';
import { restaurant } from './fixtures';

const data = [
  restaurant({ id: '1', name: 'Zeytin', category: 'bib', city: 'Istanbul', cuisine: 'Türk Mutfağı' }),
  restaurant({ id: '2', name: 'Çiya', category: 'bib', city: 'Istanbul', cuisine: '' }),
  restaurant({ id: '3', name: 'Ada & <Deniz>', category: 'two-stars' }),
];

describe('staticListHtml', () => {
  it('gives one section for each category that has restaurants, highest first', () => {
    const html = staticListHtml(data);
    expect(html.match(/<h2 class="seo-list__title">[^<]*<\/h2>/g)).toEqual([
      '<h2 class="seo-list__title">İki Yıldız</h2>',
      '<h2 class="seo-list__title">Bib Gourmand</h2>',
    ]);
  });
  it('puts the count outside the heading', () => {
    expect(staticListHtml(data)).toContain('</h2>\n<p class="seo-list__count">2 restoran</p>');
  });
  it('sorts the names in Turkish order and puts each restaurant on its own line', () => {
    const lines = staticListHtml(data).split('\n').filter((l) => l.startsWith('<li>'));
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('Çiya');
    expect(lines[2]).toContain('Zeytin');
  });
  it('escapes the names and leaves out an empty cuisine', () => {
    const html = staticListHtml(data);
    expect(html).toContain('Ada &amp; &lt;Deniz&gt;');
    expect(html).toContain('<span class="seo-list__meta">İstanbul</span>');
  });
});

describe('fillList', () => {
  it('puts the list into the empty list element', () => {
    const html = fillList('<div class="list__items" id="list-items"></div>', data);
    expect(html.startsWith('<div class="list__items" id="list-items">\n<section')).toBe(true);
  });
  it('leaves a page without the element as it is', () => {
    expect(fillList('<p>x</p>', data)).toBe('<p>x</p>');
  });
});

describe('inlineCss', () => {
  const page = '<head>\n    <meta charset="UTF-8" />\n    <title>t</title>\n    <link rel="stylesheet" crossorigin href="/base/assets/index-a1.css">\n</head>';
  it('moves the CSS file into a style element after the charset', () => {
    const html = inlineCss(page, 'assets/index-a1.css', 'body{color:red}');
    expect(html).toBe('<head>\n    <meta charset="UTF-8" />\n    <style>body{color:red}</style>\n    <title>t</title>\n</head>');
  });
  it('keeps $ signs in the CSS as they are', () => {
    expect(inlineCss(page, 'assets/index-a1.css', 'a{content:"$&"}')).toContain('<style>a{content:"$&"}</style>');
  });
  it('leaves the page as it is for another file', () => {
    expect(inlineCss(page, 'assets/other.css', 'x')).toBe(page);
  });
});

describe('stripComments', () => {
  it('takes away the HTML comments and their lines', () => {
    expect(stripComments('<head>\n    <!-- a\n b -->\n    <title>t</title>\n</head>')).toBe('<head>\n    <title>t</title>\n</head>');
  });
});
