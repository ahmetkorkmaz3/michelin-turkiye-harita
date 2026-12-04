import './styles.css';
import type { Category, Restaurant } from './types';
import { CATEGORIES } from './categories';
import { createMap } from './map';
import { countByCategory, renderFilters } from './filters';
import { openModal } from './modal';
import { mountLegendButton } from './legend';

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

  document.getElementById('count')!.textContent = `${data.length} restoran`;
  const map = createMap(mapEl, data, openModal);
  // Our own Turkey shape. If it does not load, the plain map shows.
  fetch(`${import.meta.env.BASE_URL}data/turkey.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((geo) => map.addLand(geo))
    .catch(() => {});
  map.setVisible(new Set<Category>(CATEGORIES.map((c) => c.key)));
  const counts = countByCategory(data);
  // Ask for the user's location. If they allow it, the map opens near them.
  map.locate();
  renderFilters(document.getElementById('filters')!, counts, (active) => map.setVisible(active));
  mountLegendButton(document.querySelector('.hero')!, counts);
}

start();
