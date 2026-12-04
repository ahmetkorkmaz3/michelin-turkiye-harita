import { vi, describe, it, expect, afterEach } from 'vitest';
import { renderModal, openModal, closeModal, isModalOpen } from '../src/modal';
import { restaurant } from './fixtures';

const imgs = (n: number) => Array.from({ length: n }, (_, i) => `https://prod-pics.guide.michelin.com/api/public/content/${i}.jpeg`);

afterEach(() => closeModal());

describe('renderModal', () => {
  it('shows arrows, dots and a counter when there is more than one image', () => {
    const el = renderModal(restaurant({ images: imgs(3) }));
    const prev = el.querySelector('[aria-label="Önceki görsel"]') as HTMLButtonElement;
    const next = el.querySelector('[aria-label="Sonraki görsel"]') as HTMLButtonElement;
    expect(el.querySelectorAll('.gallery__dot')).toHaveLength(3);
    expect(el.querySelector('.gallery__count')!.textContent).toContain('1 / 3');
    expect(prev.disabled).toBe(true);

    next.click();
    expect(el.querySelector('.gallery__count')!.textContent).toContain('2 / 3');
    expect(el.querySelectorAll('.gallery__dot')[1].classList.contains('is-active')).toBe(true);
    expect(prev.disabled).toBe(false);

    next.click();
    expect(next.disabled).toBe(true);
  });

  it('shows no arrows for a single image', () => {
    const el = renderModal(restaurant({ images: imgs(1) }));
    expect(el.querySelector('.gallery__arrow')).toBeNull();
    expect(el.querySelector('.gallery__dots')).toBeNull();
  });

  it('shows name, category, city, price and cuisine', () => {
    const text = renderModal(restaurant()).textContent!;
    expect(text).toContain('ADA Restaurant');
    expect(text).toContain('Bir Yıldız');
    expect(text).toContain('Fethiye');
    expect(text).toContain('₺₺₺ · Akdeniz Mutfağı');
  });

  it('shows at most five images at w=1000, the first one eager', () => {
    const list = renderModal(restaurant({ images: imgs(7) })).querySelectorAll('.gallery img');
    expect(list).toHaveLength(5);
    list.forEach((img, i) => {
      expect(img.getAttribute('src')).toContain('w=1000');
      expect(img.getAttribute('loading')).toBe(i === 0 ? 'eager' : 'lazy');
    });
  });

  it('has no gallery when there is no image', () => {
    expect(renderModal(restaurant({ images: [] })).querySelector('.gallery')).toBeNull();
  });

  it('shows the new label only for new restaurants', () => {
    expect(renderModal(restaurant({ isNew: true })).textContent).toContain('Yeni');
    expect(renderModal(restaurant({ isNew: false })).textContent).not.toContain('Yeni');
  });

  it('links to the MICHELIN Guide page in a new tab', () => {
    const a = [...renderModal(restaurant()).querySelectorAll('a')].find((x) => x.textContent!.includes("Michelin Rehberi'nde gör"))!;
    expect(a.getAttribute('href')).toBe(restaurant().url);
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.getAttribute('rel')).toContain('noopener');
  });

  it('escapes the restaurant name', () => {
    const el = renderModal(restaurant({ name: '<img src=x onerror=alert(1)>' }));
    expect(el.querySelector('img[src="x"]')).toBeNull();
  });
});

describe('openModal and closeModal', () => {
  const isOpen = () => document.querySelector('.modal') !== null && document.body.classList.contains('modal-open');

  it('locks the page and focuses the close button', () => {
    openModal(restaurant());
    expect(isOpen()).toBe(true);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Kapat');
  });

  it('closes on Escape', () => {
    openModal(restaurant());
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(isOpen()).toBe(false);
    expect(document.querySelector('.modal')).toBeNull();
  });

  it('closes on a click outside the card', () => {
    openModal(restaurant());
    (document.querySelector('.modal') as HTMLElement).click();
    expect(isOpen()).toBe(false);
  });

  it('stays open on a click inside the card', () => {
    openModal(restaurant());
    (document.querySelector('.modal__card') as HTMLElement).click();
    expect(isOpen()).toBe(true);
  });

  it('closes with the close button', () => {
    openModal(restaurant());
    (document.querySelector('[aria-label="Kapat"]') as HTMLElement).click();
    expect(isOpen()).toBe(false);
  });

  it('runs the close callback once, but not when a new modal takes its place', () => {
    const first = vi.fn();
    const second = vi.fn();
    openModal(restaurant(), first);
    openModal(restaurant({ id: '2', name: 'B' }), second);
    expect(first).not.toHaveBeenCalled();
    closeModal();
    closeModal();
    expect(second).toHaveBeenCalledTimes(1);
    expect(isModalOpen()).toBe(false);
  });

  it('keeps one modal when opened twice', () => {
    openModal(restaurant());
    openModal(restaurant({ id: '2', name: 'B' }));
    expect(document.querySelectorAll('.modal')).toHaveLength(1);
    expect(document.querySelector('.modal')!.textContent).toContain('B');
  });
});
