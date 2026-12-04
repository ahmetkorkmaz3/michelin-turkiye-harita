# MICHELIN Türkiye 2027 Haritası — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 286 restoranı kategori renkli, görselli pinlerle bir haritada gösteren statik bir site.

**Architecture:** Veri, Michelin liste sayfalarından bir tarayıcı betiği ile alınır. Bir Node betiği veriyi birleştirir ve `public/data/restaurants.json` yazar. Vite + TypeScript site bu dosyayı okur ve Leaflet ile gösterir. GitHub Actions siteyi GitHub Pages'e yükler.

**Tech Stack:** Node 20, Vite 6, TypeScript 5, Leaflet 1.9, leaflet.markercluster 1.5, Vitest 2, jsdom.

**Spec:** `docs/superpowers/specs/2026-12-04-michelin-harita-design.md`

## Global Constraints

- Statik site. Sunucu yok. API anahtarı yok.
- Michelin bot korumasını aşan kod yok. Veri sadece normal tarayıcıda açılan 6 liste sayfasından gelir.
- Kategori anahtarları: `two-stars`, `one-star`, `bib`, `recommended`.
- Beklenen sayılar: `two-stars` 3, `one-star` 16, `bib` 75, `recommended` 192, toplam 286.
- Renkler: kırmızı `#BA0B2F`, koyu kırmızı `#8E0A24`, Bib çerçeve `#E2231A`, Tavsiye `#5B5B5B`, metin `#1A1A1A`, zemin `#FFFFFF`, ikincil `#F6F3EE`.
- Pin görseli `w=120`, modal görseli `w=1000` parametresi ile.
- Vite `base`: `/michelin-turkiye-harita/`.
- Arayüz dili Türkçe. Atıf satırı: "Veri ve görseller: MICHELIN Rehberi. Resmî bir site değildir."
- Zemin: CARTO Positron, OSM ve CARTO atfı ile.

## Review Focus

1. Görseli olmayan restoran (`images: []`) — pin kategori renginde düz daire, modal galerisi gizli. Test: Task 3 `pinHtml` ve Task 5 `renderModal`.
2. Yüklenemeyen görsel URL'si — `onerror` pin içini düz daireye çevirir. Test: Task 3.
3. Tüm kategoriler kapalı — harita boş, hata yok, sayılar görünür. Test: Task 4.
4. Aynı restoran iki sayfada (sayfa 1'de 52 kart, 51 tekil id görüldü) — merge tekrarı siler. Test: Task 1.
5. Mobilde modal açıkken geri/ESC — ESC kapatır, sayfa kayması kilitlenir ve açılır. Test: Task 5.

---

## File Structure

```
package.json, tsconfig.json, vite.config.ts, index.html
scripts/extract-listing.js      tarayıcı konsol betiği (ham kartlar)
scripts/lib/parse.mjs           saf dönüştürme fonksiyonları
scripts/merge.mjs               CLI: data/raw/*.json -> public/data/restaurants.json
data/raw/page-1..6.json         ham çıktı
data/overrides.json             { "<id>": { "isNew": true } }
data/expected-counts.json       { "two-stars": 3, "one-star": 16, "bib": 75, "recommended": 192 }
public/data/restaurants.json
src/types.ts                    Restaurant, Category
src/categories.ts               etiket, renk, sıra
src/pins.ts                     pin HTML ve ikonları, küme rengi
src/map.ts                      Leaflet kurulumu, iki katman
src/filters.ts                  filtre durumu ve çubuk
src/modal.ts                    modal
src/main.ts                     başlatma
src/styles.css
tests/*.test.ts|mjs
.github/workflows/deploy.yml, README.md
```

---

### Task 1: Proje iskeleti ve veri dönüştürme

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `src/types.ts`, `scripts/lib/parse.mjs`, `scripts/merge.mjs`, `data/overrides.json`, `data/expected-counts.json`
- Test: `tests/parse.test.mjs`

**Interfaces:**
- Produces:
  - `type Category = 'two-stars' | 'one-star' | 'bib' | 'recommended'`
  - `interface Restaurant { id: string; name: string; category: Category; city: string; price: string; cuisine: string; lat: number; lng: number; images: string[]; url: string; isNew: boolean }`
  - Ham kart (`RawCard`): `{ id, lat, lng, name, href, footer: string[], awardIcons: string[], images: string[] }`
  - `categoryFromIcons(srcs: string[]): Category`
  - `parseFooter(footer: string[]): { city: string; price: string; cuisine: string }`
  - `normalizeImage(url: string): string` — query string siler.
  - `toRestaurant(raw: RawCard): Restaurant`
  - `mergePages(pages: RawCard[][], overrides: Record<string, Partial<Restaurant>>, expected: Record<Category, number>): { restaurants: Restaurant[]; warnings: string[] }`

- [ ] **Step 1:** `git init`, `npm init -y`, bağımlılıkları kur: `vite typescript vitest jsdom @types/leaflet` (dev), `leaflet leaflet.markercluster @types/leaflet.markercluster`. Scriptler: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`), `data` (`node scripts/merge.mjs`).
- [ ] **Step 2: Failing test yaz** `tests/parse.test.mjs`:
  - `categoryFromIcons(['/x/MICHELINguide-symboleBibendum_COLOR_RGB.svg'])` → `'bib'`
  - `categoryFromIcons(['/x/1star.svg','/x/1star.svg'])` → `'two-stars'`; tek ikon → `'one-star'`; `[]` → `'recommended'`
  - `parseFooter(['Fethiye, Turkey','₺₺₺ · Akdeniz Mutfağı'])` → `{ city:'Fethiye', price:'₺₺₺', cuisine:'Akdeniz Mutfağı' }`
  - `parseFooter(['İstanbul, Turkey'])` → `price:''`, `cuisine:''`
  - `normalizeImage('https://prod-pics.guide.michelin.com/api/public/content/a.jpeg?w=1000&format=webp')` → `'https://prod-pics.guide.michelin.com/api/public/content/a.jpeg'`
  - `toRestaurant` göreli `href` için `url` → `https://guide.michelin.com` + href, `lat`/`lng` sayıdır.
  - `mergePages` aynı `id` iki kez gelince bir kayıt döndürür.
  - `mergePages` overrides `{ '1': { isNew: true } }` uygular. Diğer kayıtlarda `isNew === false`.
  - `mergePages` sayılar `expected` ile tutmazsa `warnings` içinde kategori adı geçer. Tutarsa `warnings` boştur.
- [ ] **Step 3:** `npx vitest run tests/parse.test.mjs` → FAIL (modül yok).
- [ ] **Step 4:** `scripts/lib/parse.mjs` fonksiyonlarını yaz. Kategori kuralı: herhangi bir src `Bibendum` içerirse `bib`. Değilse ikon sayısı 2 veya fazlası `two-stars`, 1 `one-star`, 0 `recommended`. Sonuç `name` alanına göre `localeCompare(..., 'tr')` ile sıralanır.
- [ ] **Step 5:** `scripts/merge.mjs`: `data/raw/page-*.json` okur, `mergePages` çağırır, uyarıları `console.warn` ile yazar, `public/data/restaurants.json` yazar, kategori sayılarını basar. `data/overrides.json` ve `data/expected-counts.json` dosyalarını Global Constraints değerleriyle oluştur.
- [ ] **Step 6:** `npm test` → PASS.
- [ ] **Step 7:** Commit: `chore: set up project and data merge`

### Task 2: Veriyi çıkarma

**Files:**
- Create: `scripts/extract-listing.js`, `data/raw/page-1.json` … `page-6.json`, `public/data/restaurants.json`
- Modify: `data/overrides.json`

**Interfaces:**
- Consumes: `RawCard` şekli (Task 1).
- Produces: `public/data/restaurants.json` (`Restaurant[]`).

- [ ] **Step 1:** `scripts/extract-listing.js` yaz. Betik `.js-restaurant__list_item` kartlarını `RawCard` olarak bir dizi döndürür. Seçiciler:
  - `data-id`, `data-lat`, `data-lng`
  - `.card__menu-content--title a` (metin ve `href`)
  - `.card__menu-footer--score` (metinler)
  - `.card__menu-content--distinction img` (`src`)
  - `[data-gallery-image]` (virgülle böl)
  Betik sonucu `copy(JSON.stringify(...))` ile panoya da koyar.
- [ ] **Step 2:** Uygulama içi tarayıcıda yıldızlı bir kartın (ör. Teruar Urla) `distinction` ikon `src` değerini kontrol et. `categoryFromIcons` kuralı tutmazsa Task 1 testini ve kodu düzelt.
- [ ] **Step 3:** 6 sayfayı (`/tr/tr/selection/turkey/restaurants` ve `/page/2..6`) normal tarayıcıda sırayla aç. Her sayfada betiği çalıştır ve `data/raw/page-N.json` yaz.
- [ ] **Step 4:** Haberdeki yeni yıldızlıların id değerlerini bul (Teruar Urla, Firik by Acıoğlu, Fauna, Kontuar Pera) ve `data/overrides.json` içine `isNew: true` yaz.
- [ ] **Step 5:** `npm run data` → toplam 286 ve 3/16/75/192, uyarı yok. Uyarı varsa raporla, durdurma.
- [ ] **Step 6:** Commit: `data: add 2027 Türkiye selection`

### Task 3: Harita ve pinler

**Files:**
- Create: `index.html`, `src/main.ts`, `src/categories.ts`, `src/pins.ts`, `src/map.ts`, `src/styles.css`
- Test: `tests/pins.test.ts`

**Interfaces:**
- Consumes: `Restaurant`, `Category`.
- Produces:
  - `CATEGORIES: { key: Category; label: string; color: string }[]` — sıra: two-stars ("İki Yıldız"), one-star ("Bir Yıldız"), bib ("Bib Gourmand"), recommended ("Michelin'in Tavsiyesi").
  - `thumb(url: string, w: number): string` → `${url}?w=${w}&format=webp`
  - `pinHtml(r: Restaurant): string`
  - `clusterCategory(cats: Category[]): Category` — en yüksek sıradaki kategori.
  - `createMap(el: HTMLElement, data: Restaurant[], onSelect: (r: Restaurant) => void): MapApi`
  - `interface MapApi { setVisible(cats: Set<Category>): void }`

- [ ] **Step 1: Failing test yaz** `tests/pins.test.ts` (jsdom):
  - `thumb('https://a/b.jpeg', 120)` → `'https://a/b.jpeg?w=120&format=webp'`
  - `pinHtml` görselli kayıt için `img` içerir, `src` değeri `w=120` taşır, kök elemanda `pin--one-star` sınıfı vardır.
  - `pinHtml` `images: []` için `img` içermez ve `pin--empty` sınıfı taşır.
  - `pinHtml` çıktısındaki `img` elemanında `onerror` vardır ve tetiklenince kök eleman `pin--empty` sınıfı alır.
  - `pinHtml` `name` içindeki `<` karakterini kaçışlar (`&lt;`).
  - `clusterCategory(['recommended','bib'])` → `'bib'`, `['recommended']` → `'recommended'`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `categories.ts`, `pins.ts` yaz. Pin 40px (yıldızlılar 48px), çerçeve kategori rengi, yıldızlılarda alt köşede yıldız rozeti, Bib'de Bibendum yerine "B" yazan küçük rozet.
- [ ] **Step 4:** `map.ts`: CARTO Positron katmanı, Türkiye görünümü (`[39.0, 35.0]`, zoom 6), yıldızlılar için `L.layerGroup` (`zIndexOffset: 1000`), diğerleri için `L.markerClusterGroup`. Küme ikonu `clusterCategory` rengini kullanır. `setVisible` kapalı kategorilerin pinlerini katmandan çıkarır.
- [ ] **Step 5:** `main.ts`: `fetch(import.meta.env.BASE_URL + 'data/restaurants.json')`, `createMap` çağır. Veri yüklenmezse ortada "Veri yüklenemedi." mesajı.
- [ ] **Step 6:** `npm test` → PASS. `npm run dev` ile tarayıcıda 286 pin ve 19 gruplanmamış yıldızlı pini kontrol et.
- [ ] **Step 7:** Commit: `feat: show restaurants on map`

### Task 4: Filtre çubuğu ve başlık

**Files:**
- Create: `src/filters.ts`
- Modify: `src/main.ts`, `src/styles.css`, `index.html`
- Test: `tests/filters.test.ts`

**Interfaces:**
- Consumes: `CATEGORIES`, `MapApi.setVisible`.
- Produces: `countByCategory(data: Restaurant[]): Record<Category, number>`, `toggle(active: Set<Category>, c: Category): Set<Category>` (yeni küme döndürür), `renderFilters(el: HTMLElement, counts: Record<Category, number>, onChange: (active: Set<Category>) => void): void`

- [ ] **Step 1: Failing test yaz:**
  - `countByCategory` örnek veride doğru sayıları verir.
  - `toggle(new Set(['bib']), 'bib')` boş küme döndürür ve girdiyi değiştirmez.
  - `renderFilters` 4 düğme üretir. Her düğme etiket ve sayı içerir ve `aria-pressed="true"` taşır.
  - Tüm düğmelere tıklayınca `onChange` boş küme ile çağrılır ve sayılar hâlâ görünür.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `filters.ts` yaz. Başlık: "MICHELIN Rehberi Türkiye 2027" ve "286 restoran". Mobilde çubuk yatay kaydırılır.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: add category filters`

### Task 5: Restoran modalı

**Files:**
- Create: `src/modal.ts`
- Modify: `src/main.ts`, `src/styles.css`
- Test: `tests/modal.test.ts`

**Interfaces:**
- Consumes: `Restaurant`, `CATEGORIES`, `thumb`.
- Produces: `renderModal(r: Restaurant): HTMLElement`, `openModal(r: Restaurant): void`, `closeModal(): void`

- [ ] **Step 1: Failing test yaz:**
  - `renderModal` adı, kategori etiketini, şehri ve "₺₺₺ · Akdeniz Mutfağı" metnini içerir.
  - En fazla 5 görsel gösterir. Görsel `src` değerleri `w=1000` taşır ve `loading="lazy"` vardır.
  - `images: []` için galeri elemanı yoktur.
  - `isNew: true` için "Yeni" etiketi vardır, `false` için yoktur.
  - "Michelin Rehberi'nde gör" bağlantısı `r.url` değerine gider, `target="_blank"` ve `rel="noopener"` taşır.
  - `openModal` sonrası `document.body` `modal-open` sınıfı alır. ESC tuşu, dış alan tıklaması ve kapatma düğmesi modalı kaldırır ve sınıfı siler.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `modal.ts` yaz. Masaüstünde ortada kart (en fazla 480px), 640px altında alttan açılan sayfa. Galeri CSS `scroll-snap` ile yatay kaydırılır. Kapatma düğmesi `aria-label="Kapat"`. Açılınca odak kapatma düğmesine gider.
- [ ] **Step 4:** `main.ts` içinde `createMap` `onSelect` → `openModal`.
- [ ] **Step 5:** `npm test` → PASS. Tarayıcıda masaüstü ve mobil (375px) görünümü kontrol et.
- [ ] **Step 6:** Commit: `feat: add restaurant modal`

### Task 6: Yayın ve README

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`
- Modify: `index.html` (atıf satırı, `<title>`, meta description)

- [ ] **Step 1:** Sayfanın altına atıf satırını ekle.
- [ ] **Step 2:** `deploy.yml`: `main` push ve `workflow_dispatch` ile çalışır. Adımlar: `actions/checkout@v4`, `actions/setup-node@v4` (Node 20, npm cache), `npm ci`, `npm test`, `npm run build`, `actions/upload-pages-artifact@v3` (`dist`), `actions/deploy-pages@v4`. İzinler: `pages: write`, `id-token: write`.
- [ ] **Step 3:** README: projenin amacı, yerel çalıştırma, veri güncelleme adımları (6 sayfa, betik, `npm run data`, overrides ve expected-counts güncelleme), GitHub Pages kurulumu (Settings → Pages → Source: GitHub Actions).
- [ ] **Step 4:** `npm run build` → hata yok. `npx vite preview` ile `/michelin-turkiye-harita/` adresinde site açılır.
- [ ] **Step 5:** Commit: `ci: deploy to GitHub Pages`
