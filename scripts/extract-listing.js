// Paste into the browser console on a MICHELIN Guide Türkiye listing page.
// Use the category pages. The order of the full list changes on each load,
// so its pages overlap and miss restaurants.
//   https://guide.michelin.com/tr/tr/selection/turkey/restaurants/2-stars-michelin
//   https://guide.michelin.com/tr/tr/selection/turkey/restaurants/1-star-michelin
//   https://guide.michelin.com/tr/tr/selection/turkey/restaurants/bib-gourmand (+ /page/2)
//   https://guide.michelin.com/tr/tr/selection/turkey/restaurants/the-plate-michelin (+ /page/2..4)
// The order changes on each load in a category too. Collect a category again
// until `npm run data` shows no warning.
// The script returns the cards of the page and copies the JSON to the clipboard.
// Save the result as data/raw/page-N.json.
(() => {
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const cards = [...document.querySelectorAll('.js-restaurant__list_item')].map((card) => {
    const link = card.querySelector('.card__menu-content--title a');
    const gallery = card.querySelector('[data-gallery-image]');
    return {
      id: card.dataset.id,
      lat: card.dataset.lat,
      lng: card.dataset.lng,
      name: text(link),
      href: link ? link.getAttribute('href') : '',
      footer: [...card.querySelectorAll('.card__menu-footer--score')].map(text),
      awardIcons: [...card.querySelectorAll('.card__menu-content--distinction img')].map((i) => i.getAttribute('src')),
      images: gallery ? gallery.getAttribute('data-gallery-image').split(',').filter(Boolean).slice(0, 5) : [],
    };
  });
  const json = JSON.stringify(cards, null, 2);
  if (typeof copy === 'function') copy(json);
  return cards;
})();
