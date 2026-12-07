import type { Restaurant } from './types';
import { categoryInfo } from './categories';
import { thumb } from './pins';
import { escapeHtml } from './escape';
import { cityName, describe } from './describe';

let current: HTMLElement | null = null;
let lastFocus: HTMLElement | null = null;
let onClose: (() => void) | null = null;

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') closeModal();
};

/** The modal element for one restaurant. Short on purpose: images, name, category, city, price. */
export function renderModal(r: Restaurant): HTMLElement {
  const cat = categoryInfo(r.category);
  const meta = [r.price, r.cuisine].filter(Boolean).join(' · ');
  const images = r.images.slice(0, 5);
  const many = images.length > 1;
  const arrow = (dir: 'prev' | 'next', label: string, path: string) =>
    `<button type="button" class="gallery__arrow gallery__arrow--${dir}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
  const gallery = images.length
    ? `<div class="modal__hero"><div class="gallery" tabindex="-1">${images
        .map((u, i) => `<img src="${escapeHtml(thumb(u, 1000))}" alt="${escapeHtml(r.name)}, görsel ${i + 1} / ${images.length}" loading="${i === 0 ? 'eager' : 'lazy'}">`)
        .join('')}</div>${
        many
          ? `${arrow('prev', 'Önceki görsel', 'M15 5l-7 7 7 7')}${arrow('next', 'Sonraki görsel', 'M9 5l7 7-7 7')}
        <div class="gallery__dots" aria-hidden="true">${images.map((_, i) => `<span class="gallery__dot${i === 0 ? ' is-active' : ''}"></span>`).join('')}</div>
        <p class="gallery__count" aria-live="polite"><span class="gallery__current">1</span> / ${images.length}</p>`
          : ''
      }<svg class="modal__wave" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40V22C60 2 120 2 200 18s150 18 200-4v26z"/></svg></div>`
    : '';

  const el = dialogShell(
    `modal__card--${r.category}`,
    'modal-title',
    `${gallery}
      <div class="modal__body">
        <div class="modal__tags">
          <span class="tag tag--${r.category}" style="--c:${cat.color}">${cat.label}</span>
          ${r.isNew ? '<span class="tag tag--new">Yeni</span>' : ''}
        </div>
        <h2 class="modal__title" id="modal-title">${escapeHtml(r.name)}</h2>
        <p class="modal__city">${escapeHtml(cityName(r.city))}</p>
        <p class="modal__about">${escapeHtml(describe(r))}</p>
        ${meta ? `<p class="modal__meta">${escapeHtml(meta)}</p>` : ''}
        <a class="modal__link" href="${escapeHtml(r.url)}" title="${escapeHtml(r.name)}: MICHELIN Rehberi sayfası" target="_blank" rel="noopener noreferrer"><span>Michelin Rehberi'nde gör</span><span class="modal__arrow" aria-hidden="true">→</span></a>
      </div>`,
  );
  if (many) wireGallery(el, images.length);
  return el;
}

/** A dialog with a backdrop and a close button. A click on the backdrop closes it. */
export function dialogShell(cardClass: string, labelledBy: string, inner: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', labelledBy);
  el.innerHTML = `
    <article class="modal__card ${cardClass}">
      <button type="button" class="modal__close" aria-label="Kapat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      ${inner}
    </article>`;
  el.addEventListener('click', (e) => {
    if (e.target === el) closeModal();
  });
  el.querySelector('.modal__close')!.addEventListener('click', closeModal);
  return el;
}

/** Arrows, dots and the "2 / 5" counter follow the scroll position of the gallery. */
function wireGallery(el: HTMLElement, total: number): void {
  const track = el.querySelector('.gallery') as HTMLElement;
  const dots = [...el.querySelectorAll('.gallery__dot')];
  const current = el.querySelector('.gallery__current')!;
  const prev = el.querySelector('.gallery__arrow--prev') as HTMLButtonElement;
  const next = el.querySelector('.gallery__arrow--next') as HTMLButtonElement;
  let index = 0;

  const show = (i: number) => {
    index = Math.max(0, Math.min(total - 1, i));
    dots.forEach((d, n) => d.classList.toggle('is-active', n === index));
    current.textContent = String(index + 1);
    prev.disabled = index === 0;
    next.disabled = index === total - 1;
  };
  const go = (i: number) => {
    show(i);
    track.scrollTo?.({ left: index * track.clientWidth, behavior: 'smooth' });
  };

  prev.addEventListener('click', () => go(index - 1));
  next.addEventListener('click', () => go(index + 1));
  track.addEventListener(
    'scroll',
    () => {
      if (track.clientWidth) show(Math.round(track.scrollLeft / track.clientWidth));
    },
    { passive: true },
  );
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(index - 1);
    if (e.key === 'ArrowRight') go(index + 1);
  });
  show(0);
}

export function openModal(r: Restaurant, whenClosed?: () => void): void {
  openDialog(renderModal(r), whenClosed);
}

/** True while a dialog is open. */
export const isModalOpen = (): boolean => current !== null;

/** Shows a dialog from dialogShell. Only one dialog is open at a time.
    whenClosed runs when this dialog closes, but not when a new dialog takes its place. */
export function openDialog(el: HTMLElement, whenClosed?: () => void): void {
  if (current) {
    onClose = null;
    closeModal();
  }
  onClose = whenClosed ?? null;
  lastFocus = document.activeElement as HTMLElement | null;
  current = el;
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
  const done = onClose;
  onClose = null;
  done?.();
}
