import type { Restaurant } from './types';
import { categoryInfo } from './categories';
import { thumb } from './pins';
import { escapeHtml } from './escape';

let current: HTMLElement | null = null;
let lastFocus: HTMLElement | null = null;

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') closeModal();
};

/** The modal element for one restaurant. Short on purpose: images, name, category, city, price. */
export function renderModal(r: Restaurant): HTMLElement {
  const cat = categoryInfo(r.category);
  const meta = [r.price, r.cuisine].filter(Boolean).join(' · ');
  const gallery = r.images.length
    ? `<div class="modal__hero"><div class="gallery">${r.images
        .slice(0, 5)
        .map((u, i) => `<img src="${escapeHtml(thumb(u, 1000))}" alt="${escapeHtml(r.name)}" loading="${i === 0 ? 'eager' : 'lazy'}">`)
        .join('')}</div><svg class="modal__wave" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40V22C60 2 120 2 200 18s150 18 200-4v26z"/></svg></div>`
    : '';

  const el = document.createElement('div');
  el.className = 'modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'modal-title');
  el.innerHTML = `
    <article class="modal__card modal__card--${r.category}">
      <button type="button" class="modal__close" aria-label="Kapat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      ${gallery}
      <div class="modal__body">
        <div class="modal__tags">
          <span class="tag tag--${r.category}" style="--c:${cat.color}">${cat.label}</span>
          ${r.isNew ? '<span class="tag tag--new">Yeni</span>' : ''}
        </div>
        <h2 class="modal__title" id="modal-title">${escapeHtml(r.name)}</h2>
        <p class="modal__city">${escapeHtml(r.city)}</p>
        ${meta ? `<p class="modal__meta">${escapeHtml(meta)}</p>` : ''}
        <a class="modal__link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer"><span>Michelin Rehberi'nde gör</span><span class="modal__arrow" aria-hidden="true">→</span></a>
      </div>
    </article>`;
  el.addEventListener('click', (e) => {
    if (e.target === el) closeModal();
  });
  el.querySelector('.modal__close')!.addEventListener('click', closeModal);
  return el;
}

export function openModal(r: Restaurant): void {
  if (current) closeModal();
  lastFocus = document.activeElement as HTMLElement | null;
  current = renderModal(r);
  document.body.append(current);
  document.body.classList.add('modal-open');
  document.addEventListener('keydown', onKey);
  (current.querySelector('.modal__close') as HTMLElement).focus();
}

export function closeModal(): void {
  if (!current) return;
  current.remove();
  current = null;
  document.body.classList.remove('modal-open');
  document.removeEventListener('keydown', onKey);
  lastFocus?.focus?.();
  lastFocus = null;
}
