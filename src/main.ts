import './styles.css';
import type { Category, Restaurant } from './types';
import { CATEGORIES } from './categories';
import { createMap } from './map';
import { countByCategory, renderFilters } from './filters';
import { openModal } from './modal';
import { mountLegendButton } from './legend';
import { renderList, sortForView, visitButton, CHECK } from './list';
import type { Box } from './list';
import { matches } from './search';
import { loadVisited, saveVisited, toggleVisited } from './visited';
import { openShareDialog } from './share';

async function start(): Promise<void> {
  const mapEl = document.getElementById('map')!;
  let data: Restaurant[];
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/restaurants.json`);
    if (!res.ok) throw new Error(String(res.status));
    data = await res.json();
  } catch {
    mapEl.innerHTML = '<p class="load-error">Veri yüklenemedi.</p>';
    return;
  }

  const visited = loadVisited();
  const map = createMap(mapEl, data, open);
  map.setVisited(visited);
  // Our own Turkey shape. If it does not load, the plain map shows. The share image uses it too.
  let geo: GeoJSON.FeatureCollection | null = null;
  fetch(`${import.meta.env.BASE_URL}data/turkey.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((g) => {
      geo = g;
      map.addLand(g);
    })
    .catch(() => {});

  // The list shows all the restaurants in the active categories: first the ones on the map, then the others.
  const listEl = document.getElementById('list-items')!;
  const countEl = document.getElementById('count')!;
  const searchEl = document.getElementById('search') as HTMLInputElement;
  const visitedCountEl = document.getElementById('visited-count')!;
  const shareBar = document.getElementById('share-bar')!;
  let active = new Set<Category>(CATEGORIES.map((c) => c.key));
  let view: { box: Box; center: [number, number] } | null = null;
  let items: Restaurant[] = [];
  let inViewCount = 0;
  let selectedId: string | null = null;
  let query = '';
  let onlyVisited = false;
  // After the map flies to a card, the list sorts again and shows that card.
  let scrollToSelected = false;

  const emptyText = () => {
    if (onlyVisited && visited.size === 0)
      return 'Henüz işaretli restoran yok. Gittiğin restoranın kartında “Gittim mi?” düğmesine bas.';
    if (query) return `“${query}” için sonuç yok. Başka bir ad, şehir ya da mutfak deneyin.`;
    if (onlyVisited) return 'Seçili kategorilerde gittiğin restoran yok.';
    return 'Restoran yok. Aşağıdan bir kategori seçin.';
  };

  const drawList = () =>
    renderList(
      listEl,
      items,
      { onSelect: select, onOpen: open, onHover: (r) => map.highlight(r?.id ?? selectedId), onToggleVisited: toggle },
      // While the user searches or looks at the visited list, the "outside the map" heading stays away.
      { selectedId, outsideFrom: query || onlyVisited ? items.length : inViewCount, visited, empty: emptyText() },
    );

  const updateList = (keepScroll = false) => {
    if (!view) return;
    const pool = data.filter((r) => (!onlyVisited || visited.has(r.id)) && matches(r, query));
    ({ items, inView: inViewCount } = sortForView(pool, active, view.box, view.center));
    countEl.textContent = query || onlyVisited ? `${items.length} sonuç` : `Haritada ${inViewCount} / ${items.length} restoran`;
    toggleButton.querySelector('.view-toggle__count')!.textContent = String(items.length);
    const top = listEl.scrollTop;
    drawList();
    const card = scrollToSelected ? listEl.querySelector<HTMLElement>('.card.is-selected') : null;
    scrollToSelected = false;
    if (card) listEl.scrollTop = card.offsetTop - listEl.offsetTop - 10;
    else listEl.scrollTop = keepScroll ? top : 0;
  };

  // On a phone the list and the map share the screen: one button switches between them.
  const toggleButton = document.getElementById('view-toggle') as HTMLButtonElement;
  const showList = (on: boolean) => {
    document.body.classList.toggle('show-list', on);
    toggleButton.querySelector('.view-toggle__label')!.textContent = on ? 'Harita' : 'Liste';
    toggleButton.setAttribute('aria-pressed', String(on));
  };
  toggleButton.addEventListener('click', () => showList(!document.body.classList.contains('show-list')));

  /** A card was clicked: mark it and zoom the map to the restaurant. */
  function select(r: Restaurant): void {
    selectedId = r.id;
    scrollToSelected = true;
    const top = listEl.scrollTop;
    drawList();
    listEl.scrollTop = top;
    showList(false);
    map.focusRestaurant(r.id);
  }

  /** The restaurant details, with the "Gittim" button under the tags. */
  function open(r: Restaurant): void {
    openModal(r);
    document.querySelector('.modal .modal__tags')?.after(visitButton(r, visited.has(r.id), toggle, 'visit visit--modal'));
  }

  /** The user marks a restaurant as visited, or takes the mark away. */
  function toggle(r: Restaurant): void {
    const on = toggleVisited(visited, r.id);
    saveVisited(visited);
    map.setVisited(visited);
    updateList(true);
    document.querySelector('.modal .visit--modal')?.replaceWith(visitButton(r, on, toggle, 'visit visit--modal'));
    drawShareBar(on);
  }

  /** The bar under the list: how many restaurants the user went to, and the share button. */
  function drawShareBar(grew = false): void {
    const n = visited.size;
    visitedCountEl.textContent = String(n);
    const pct = Math.round((n / data.length) * 100);
    shareBar.classList.toggle('is-empty', n === 0);
    shareBar.innerHTML =
      n === 0
        ? `<p class="share-bar__text"><span class="share-bar__icon">${CHECK}</span>Gittiğin restoranları işaretle, kendi Michelin haritanı paylaş.</p>`
        : `<div class="share-bar__info">
             <p class="share-bar__text"><strong>${n}</strong> / ${data.length} restorana gittin</p>
             <span class="share-bar__track" aria-hidden="true"><span style="width:${Math.max(2, pct)}%"></span></span>
           </div>
           <button type="button" class="share-bar__button">Haritanı paylaş</button>`;
    shareBar.querySelector('.share-bar__button')?.addEventListener('click', () => openShareDialog({ data, visited, geo }));
    if (grew) {
      shareBar.classList.remove('is-pulse');
      void shareBar.offsetWidth;
      shareBar.classList.add('is-pulse');
    }
  }

  // Search: the list shows the restaurants that match, in map order.
  searchEl.addEventListener('input', () => {
    query = searchEl.value.trim();
    updateList();
  });
  document.querySelectorAll<HTMLButtonElement>('.list__tab').forEach((tab) =>
    tab.addEventListener('click', () => {
      onlyVisited = tab.dataset.tab === 'visited';
      document.querySelectorAll('.list__tab').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      updateList();
    }),
  );

  map.setVisible(active);
  map.onViewChange((box, center) => {
    view = { box, center };
    updateList();
  });
  drawShareBar();
  const counts = countByCategory(data);
  // Ask for the user's location. If they allow it, the map opens near them.
  map.locate();
  renderFilters(document.getElementById('filters')!, counts, (next) => {
    active = next;
    map.setVisible(next);
    updateList();
  });
  mountLegendButton(document.querySelector('.hero')!, counts);
}

start();
