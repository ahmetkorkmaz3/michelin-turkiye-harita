import type { Category, Restaurant } from './types';
import { CATEGORIES, isStarred } from './categories';
import { dialogShell, openDialog } from './modal';
import { track } from './analytics';

export type ShareFormat = 'x' | 'instagram';

/** Image sizes in px. X shows a 16:9 image in full. Instagram stories are 9:16. */
export const FORMATS: Record<ShareFormat, { width: number; height: number; label: string; file: string }> = {
  x: { width: 1200, height: 675, label: 'X (Twitter)', file: 'michelin-turkiye-haritam-x.png' },
  instagram: { width: 1080, height: 1920, label: 'Instagram hikâyesi', file: 'michelin-turkiye-haritam-instagram.png' },
};

export interface ShareStats {
  visited: number;
  total: number;
  /** For each category: how many the user went to, and how many there are. */
  byCategory: Record<Category, { visited: number; total: number }>;
  starred: number;
  /** The names of the visited restaurants, highest distinction first. */
  names: string[];
}

export function shareStats(data: Restaurant[], visited: Set<string>): ShareStats {
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.key, { visited: 0, total: 0 }])) as ShareStats['byCategory'];
  const went: Restaurant[] = [];
  for (const r of data) {
    byCategory[r.category].total++;
    if (visited.has(r.id)) {
      byCategory[r.category].visited++;
      went.push(r);
    }
  }
  const rank = (c: Category) => CATEGORIES.findIndex((x) => x.key === c);
  went.sort((a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name, 'tr'));
  return {
    visited: went.length,
    total: data.length,
    byCategory,
    starred: went.filter((r) => isStarred(r.category)).length,
    names: went.map((r) => r.name),
  };
}

/** A short line that asks the user to go on and to share. */
export function cheer(s: ShareStats): string {
  if (s.visited === 0) return 'Gittiğin restoranları işaretle, kendi Michelin haritanı oluştur.';
  const stars = s.starred > 0 ? ` Aralarında ${s.starred} yıldızlı restoran var.` : '';
  if (s.visited < 5) return `Güzel bir başlangıç.${stars} Haritanı paylaş, arkadaşların da kendi haritasını doldursun.`;
  if (s.visited < 20) return `Haritan renkleniyor.${stars} Paylaş, kim daha çok restoran gezmiş görelim.`;
  return `Gerçek bir Michelin gezginisin.${stars} Haritanı paylaş, takipçilerin de yola çıksın.`;
}

/** The text for the post. The image goes with it. */
export function shareText(s: ShareStats, url: string): string {
  return `MICHELIN Rehberi Türkiye 2027 seçkisinde ${s.total} restorandan ${s.visited} tanesine gittim. Sen kaç tanesine gittin? Kendi haritanı oluştur: ${url} #MichelinTürkiye`;
}

export const shareUrl = (): string => `${location.origin}${import.meta.env.BASE_URL}`;

/** Turkey outline points as [lng, lat]. Long rings keep only every n-th point: the image is small. */
export function outline(geo: GeoJSON.FeatureCollection | null): [number, number][][] {
  if (!geo) return [];
  const rings: [number, number][][] = [];
  for (const f of geo.features) {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const poly of polys) {
      const ring = poly[0] as [number, number][];
      if (ring.length < 8) continue;
      const step = Math.max(1, Math.ceil(ring.length / 300));
      rings.push(ring.filter((_, i) => i % step === 0));
    }
  }
  return rings;
}

const BOX = { west: 25.6, east: 44.9, south: 35.8, north: 42.15 };
/** At 39° north, one degree of longitude is about 0.78 of one degree of latitude. */
const LNG_SCALE = Math.cos((39 * Math.PI) / 180);
export const MAP_RATIO = ((BOX.east - BOX.west) * LNG_SCALE) / (BOX.north - BOX.south);

/** Turns [lng, lat] into a point in a box of the given width. The height comes from MAP_RATIO. */
export function project(lng: number, lat: number, x: number, y: number, width: number): [number, number] {
  const height = width / MAP_RATIO;
  return [x + ((lng - BOX.west) / (BOX.east - BOX.west)) * width, y + ((BOX.north - lat) / (BOX.north - BOX.south)) * height];
}

const RED = '#b3102b';
export const SERIF = "'Fraunces', Georgia, serif";
export const SANS = "'DM Sans', -apple-system, 'Segoe UI', sans-serif";
const CAT_COLOR: Record<Category, string> = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.color])) as Record<Category, string>;

export interface DrawInput {
  data: Restaurant[];
  visited: Set<string>;
  rings: [number, number][][];
  stats: ShareStats;
  url: string;
}

export function drawMap(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, input: DrawInput): void {
  const height = width / MAP_RATIO;
  // The country: a white card shape with a soft shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(60, 0, 12, 0.35)';
  ctx.shadowBlur = width / 40;
  ctx.shadowOffsetY = width / 120;
  ctx.fillStyle = '#fffaf6';
  ctx.beginPath();
  for (const ring of input.rings) {
    ring.forEach(([lng, lat], i) => {
      const [px, py] = project(lng, lat, x, y, width);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
  // Province lines, very light.
  ctx.strokeStyle = 'rgba(179, 16, 43, 0.12)';
  ctx.lineWidth = Math.max(1, width / 900);
  ctx.stroke();
  if (input.rings.length === 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x, y, width, height);
  }

  // All restaurants as small dots. The visited ones on top: bigger, in the category colour, with a white ring.
  const small = width / 260;
  ctx.fillStyle = 'rgba(179, 16, 43, 0.28)';
  for (const r of input.data) {
    if (input.visited.has(r.id)) continue;
    const [px, py] = project(r.lng, r.lat, x, y, width);
    ctx.beginPath();
    ctx.arc(px, py, small, 0, Math.PI * 2);
    ctx.fill();
  }
  // A visited restaurant: a disc in the category colour with a white check, like the "Gittim" mark on the site.
  const big = width / 52;
  for (const r of input.data) {
    if (!input.visited.has(r.id)) continue;
    const [px, py] = project(r.lng, r.lat, x, y, width);
    ctx.beginPath();
    ctx.arc(px, py, big, 0, Math.PI * 2);
    ctx.fillStyle = CAT_COLOR[r.category];
    ctx.shadowColor = 'rgba(40, 0, 8, 0.5)';
    ctx.shadowBlur = big * 0.8;
    ctx.shadowOffsetY = big * 0.15;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = big * 0.22;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - big * 0.45, py + big * 0.02);
    ctx.lineTo(px - big * 0.12, py + big * 0.36);
    ctx.lineTo(px + big * 0.48, py - big * 0.32);
    ctx.lineWidth = big * 0.24;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.shadowOffsetY = 0;
}

export function background(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#c2132f');
  g.addColorStop(1, '#8f0c22');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // A thin inner frame, like the frame around the map on the site.
  const m = Math.round(Math.min(w, h) * 0.03);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2;
  roundRect(ctx, m, m, w - 2 * m, h - 2 * m, m);
  ctx.stroke();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left', spacing = 0): void {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  ctx.fillText(s, x, y);
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '0px';
}

/** One line for each category: a dot, the name and "2 / 16". */
function categoryRows(ctx: CanvasRenderingContext2D, s: ShareStats, x: number, y: number, width: number, row: number, size: number): void {
  CATEGORIES.forEach((c, i) => {
    const cy = y + i * row;
    const { visited, total } = s.byCategory[c.key];
    ctx.beginPath();
    ctx.arc(x + size * 0.45, cy - size * 0.35, size * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + size * 0.45, cy - size * 0.35, size * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = c.color;
    ctx.fill();
    text(ctx, c.label, x + size * 1.3, cy, `500 ${size}px ${SANS}`, visited ? '#fff' : 'rgba(255,255,255,0.7)');
    text(ctx, `${visited} / ${total}`, x + width, cy, `600 ${size}px ${SANS}`, '#fff', 'right');
  });
}

function drawX(ctx: CanvasRenderingContext2D, input: DrawInput): void {
  const { width: w, height: h } = FORMATS.x;
  const s = input.stats;
  background(ctx, w, h);
  const pad = 72;
  text(ctx, '✱  MICHELIN REHBERİ · TÜRKİYE 2027', pad, 104, `700 20px ${SANS}`, 'rgba(255,255,255,0.8)', 'left', 3);
  text(ctx, 'Benim Michelin haritam', pad, 172, `600 52px ${SERIF}`, '#fff');
  // The map on the right half.
  const mapW = 640;
  const mapX = w - pad - mapW + 10;
  const mapY = (h - mapW / MAP_RATIO) / 2 + 30;
  drawMap(ctx, mapX, mapY, mapW, input);
  // The number on the left.
  text(ctx, String(s.visited), pad - 6, 340, `700 140px ${SERIF}`, '#fff');
  text(ctx, `/ ${s.total} restorana gittim`, pad, 384, `500 26px ${SANS}`, 'rgba(255,255,255,0.9)');
  categoryRows(ctx, s, pad, 444, 360, 32, 19);
  text(ctx, 'Sen kaç tanesine gittin?', pad, h - 62, `italic 600 24px ${SERIF}`, '#fff');
  text(ctx, input.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), w - pad, h - 62, `500 18px ${SANS}`, 'rgba(255,255,255,0.75)', 'right');
}

function drawInstagram(ctx: CanvasRenderingContext2D, input: DrawInput): void {
  const { width: w, height: h } = FORMATS.instagram;
  const s = input.stats;
  background(ctx, w, h);
  const cx = w / 2;
  // Instagram covers about 250 px at the top and the bottom of a story with its own controls.
  text(ctx, '✱  MICHELIN REHBERİ · TÜRKİYE 2027', cx, 270, `700 30px ${SANS}`, 'rgba(255,255,255,0.8)', 'center', 4);
  text(ctx, 'Benim Michelin haritam', cx, 360, `600 76px ${SERIF}`, '#fff', 'center');
  text(ctx, String(s.visited), cx, 610, `700 260px ${SERIF}`, '#fff', 'center');
  text(ctx, `/ ${s.total} restorana gittim`, cx, 680, `500 42px ${SANS}`, 'rgba(255,255,255,0.9)', 'center');
  const mapW = 940;
  const mapY = 740;
  drawMap(ctx, (w - mapW) / 2, mapY, mapW, input);
  const rowsY = mapY + mapW / MAP_RATIO + 100;
  categoryRows(ctx, s, 150, rowsY, w - 300, 64, 36);
  const names = s.names.slice(0, 3);
  if (names.length) {
    const more = s.names.length - names.length;
    const line = names.join(' · ') + (more > 0 ? ` +${more}` : '');
    ctx.font = `italic 500 34px ${SERIF}`;
    text(ctx, fit(ctx, line, w - 240), cx, rowsY + 3 * 64 + 90, `italic 500 34px ${SERIF}`, 'rgba(255,255,255,0.85)', 'center');
  }
  text(ctx, 'Sen kaç tanesine gittin?', cx, h - 300, `italic 600 52px ${SERIF}`, '#fff', 'center');
  text(ctx, input.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), cx, h - 245, `500 30px ${SANS}`, 'rgba(255,255,255,0.75)', 'center');
}

/** Cuts the text with "…" until it fits in maxWidth. */
function fit(ctx: CanvasRenderingContext2D, s: string, maxWidth: number): string {
  if (ctx.measureText(s).width <= maxWidth) return s;
  let t = s;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Draws the share image on a new canvas. Gives null when the browser has no canvas. */
export async function drawShareImage(format: ShareFormat, input: DrawInput): Promise<HTMLCanvasElement | null> {
  const { width, height } = FORMATS[format];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // The web fonts must be ready before the canvas uses them.
  await Promise.all(
    [`700 100px ${SERIF}`, `italic 600 40px ${SERIF}`, `500 30px ${SANS}`, `700 30px ${SANS}`].map((f) =>
      document.fonts?.load(f).catch(() => undefined),
    ),
  );
  if (format === 'x') drawX(ctx, input);
  else drawInstagram(ctx, input);
  return canvas;
}

const toBlob = (canvas: HTMLCanvasElement): Promise<Blob | null> => new Promise((res) => canvas.toBlob(res, 'image/png'));

function download(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** True when the browser can put a PNG image on the clipboard. */
const canCopyImage = (): boolean =>
  typeof ClipboardItem !== 'undefined' && typeof navigator.clipboard?.write === 'function' && window.isSecureContext;

export interface ShareInput {
  data: Restaurant[];
  visited: Set<string>;
  geo: GeoJSON.FeatureCollection | null;
  /** The link to the user's own map: it opens the site with these restaurants marked. */
  link: string;
}

/** The share window: a preview of the image for X or Instagram, and the buttons to share or save it. */
export function openShareDialog(input: ShareInput): void {
  const stats = shareStats(input.data, input.visited);
  const url = shareUrl();
  const draw: DrawInput = { data: input.data, visited: input.visited, rings: outline(input.geo), stats, url };
  const el = dialogShell(
    'modal__card--share',
    'share-title',
    `<div class="modal__body share">
        <p class="share__eyebrow">Haritanı paylaş</p>
        <h2 class="modal__title" id="share-title">${stats.visited} restorana gittin</h2>
        <p class="share__cheer">${cheer(stats)}</p>
        <div class="share__tabs" role="group" aria-label="Görsel biçimi">
          <button type="button" class="share__tab" data-format="x" aria-pressed="true">X (Twitter)</button>
          <button type="button" class="share__tab" data-format="instagram" aria-pressed="false">Instagram hikâyesi</button>
        </div>
        <div class="share__preview" data-format="x"><p class="share__loading">Görsel hazırlanıyor…</p></div>
        <div class="share__actions"></div>
        <p class="share__hint"></p>
        <div class="share__link">
          <p class="share__link-title">Haritanın bağlantısı</p>
          <div class="share__link-row">
            <input class="share__link-input" type="text" readonly aria-label="Haritanın bağlantısı" />
            <button type="button" class="share__link-copy">Kopyala</button>
          </div>
          <p class="share__link-note">Bu bağlantı senin işaretlerini gösterir. Yedek olarak da sakla: başka bir cihazda aç ve “Haritama ekle” düğmesine bas.</p>
        </div>
      </div>`,
  );
  const preview = el.querySelector('.share__preview') as HTMLElement;
  const actions = el.querySelector('.share__actions') as HTMLElement;
  const hint = el.querySelector('.share__hint') as HTMLElement;
  // The post links to the user's own map. The image shows only the short site address.
  const text = shareText(stats, input.link);
  let format: ShareFormat = 'x';
  let blob: Blob | null = null;

  const button = (label: string, cls: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `share__button ${cls}`;
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  };

  const file = () => (blob ? new File([blob], FORMATS[format].file, { type: 'image/png' }) : null);
  const canShareFile = () => {
    const f = file();
    return !!f && typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] });
  };
  const nativeShare = async () => {
    const f = file();
    if (!f) return;
    try {
      await navigator.share({ files: [f], text });
    } catch {
      // The user closed the share sheet. Nothing to do.
    }
  };
  const save = () => {
    if (!blob) return;
    track('gorsel_indir', { bicim: format });
    download(blob, FORMATS[format].file);
  };
  const xIntent = () => `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;

  /** X cannot take an image from a link. On a phone the share sheet sends the image and the text to the X app.
      On a computer the image goes to the clipboard and X opens with the text: the user pastes the image. */
  const shareOnX = async () => {
    if (!blob) return;
    track('x_paylas', { gittigi: stats.visited });
    if (useSheetForX()) {
      nativeShare();
      return;
    }
    let copied = false;
    if (canCopyImage()) {
      copied = await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(
        () => true,
        () => false,
      );
    }
    if (!copied) save();
    const win = window.open(xIntent(), '_blank', 'noopener');
    const paste = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘V' : 'Ctrl+V';
    const how = copied
      ? `<strong>Görsel kopyalandı.</strong> X'te gönderinin içine tıklayın ve <kbd>${paste}</kbd> ile görseli yapıştırın.`
      : "<strong>Görsel indirildi.</strong> X'te gönderideki görsel simgesine basın ve indirilen görseli seçin.";
    // The browser can stop the new tab. Then the user opens X from a link.
    const link = win ? '' : ` <a href="${xIntent()}" target="_blank" rel="noopener">X'i aç</a>`;
    hint.innerHTML = how + link;
    hint.classList.add('is-done');
  };

  /** On a phone the share sheet holds the X app. On a computer it usually does not. */
  const useSheetForX = () => canShareFile() && matchMedia('(pointer: coarse)').matches;

  const drawActions = () => {
    const list: HTMLElement[] = [];
    hint.classList.remove('is-done');
    if (format === 'x') {
      list.push(button("X'te paylaş", 'is-primary', shareOnX));
      list.push(button('Görseli indir', '', save));
      hint.textContent = useSheetForX()
        ? 'Paylaşım menüsünden X uygulamasını seçin. Görsel ve metin gönderiye birlikte gelir.'
        : canCopyImage()
          ? "X'te paylaş düğmesi görseli kopyalar ve X'i açar. Görseli gönderiye yapıştırın."
          : "X'te paylaş düğmesi görseli indirir ve X'i açar. Görseli gönderiye ekleyin.";
    } else {
      if (canShareFile())
        list.push(
          button("Instagram'da paylaş", 'is-primary', () => {
            track('instagram_paylas', { gittigi: stats.visited });
            nativeShare();
          }),
        );
      list.push(button('Görseli indir', canShareFile() ? '' : 'is-primary', save));
      list.push(
        button('Metni kopyala', '', async () => {
          await navigator.clipboard?.writeText(text).catch(() => undefined);
          hint.textContent = 'Metin kopyalandı. Hikâyene ya da gönderine yapıştır.';
        }),
      );
      hint.textContent = canShareFile()
        ? "Paylaşım menüsünden Instagram'ı seçin, sonra Hikâye'ye dokunun."
        : 'Görseli indirin, sonra Instagram uygulamasında hikâyenize ekleyin.';
    }
    actions.replaceChildren(...list);
  };

  const render = async () => {
    const f = format;
    preview.dataset.format = f;
    preview.innerHTML = '<p class="share__loading">Görsel hazırlanıyor…</p>';
    actions.replaceChildren();
    const canvas = await drawShareImage(f, draw);
    if (f !== format) return;
    blob = canvas ? await toBlob(canvas) : null;
    if (!canvas || !blob) {
      preview.innerHTML = '<p class="share__loading">Bu tarayıcı görseli çizemiyor.</p>';
      return;
    }
    const img = document.createElement('img');
    img.src = URL.createObjectURL(blob);
    img.alt = `${FORMATS[f].label} için paylaşım görseli: ${stats.total} restorandan ${stats.visited} tanesine gittim.`;
    preview.replaceChildren(img);
    drawActions();
  };

  const linkInput = el.querySelector('.share__link-input') as HTMLInputElement;
  const linkCopy = el.querySelector('.share__link-copy') as HTMLButtonElement;
  linkInput.value = input.link;
  linkInput.addEventListener('focus', () => linkInput.select());
  linkCopy.addEventListener('click', async () => {
    const ok = await navigator.clipboard?.writeText(input.link).then(
      () => true,
      () => false,
    );
    if (!ok) {
      // No clipboard: select the text, so the user can copy it.
      linkInput.focus();
      linkInput.select();
      return;
    }
    track('baglanti_kopyala', { gittigi: stats.visited });
    linkCopy.textContent = 'Kopyalandı';
    window.setTimeout(() => (linkCopy.textContent = 'Kopyala'), 2000);
  });

  el.querySelectorAll<HTMLButtonElement>('.share__tab').forEach((tab) =>
    tab.addEventListener('click', () => {
      format = tab.dataset.format as ShareFormat;
      el.querySelectorAll('.share__tab').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      render();
    }),
  );
  openDialog(el);
  render();
}
