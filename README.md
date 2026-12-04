# MICHELIN Rehberi Türkiye 2027 Haritası

2027 MICHELIN Rehberi Türkiye seçkisindeki 286 restoranı tek bir haritada gösteren statik bir site.

- Her restoran haritada küçük, yuvarlak bir görselle görünür.
- Pinin çerçeve rengi kategoriyi gösterir: İki Yıldız, Bir Yıldız, Bib Gourmand, Michelin'in Tavsiyesi.
- Üst çubuktaki düğmeler kategorileri açar ve kapatır.
- Bir pine tıklayınca görseller, ad, kategori, şehir, fiyat ve mutfak bilgisi açılır.

Bu site ticari değildir ve resmî bir MICHELIN sitesi değildir. Veri ve görseller MICHELIN Rehberi'ne aittir.

## Yerel çalıştırma

```bash
npm install
npm run dev
```

Site `http://localhost:5173/michelin-turkiye-harita/` adresinde açılır.

| Komut | Ne yapar |
|-------|----------|
| `npm test` | Birim testlerini çalıştırır (Vitest). |
| `npm run build` | Tipleri kontrol eder ve `dist/` klasörünü üretir. |
| `npm run data` | `data/raw/*.json` dosyalarını `public/data/restaurants.json` dosyasına birleştirir. |

## Veriyi güncelleme

Michelin sitesi doğrudan HTTP isteklerine bot korumasıyla yanıt verir. Bu nedenle veri normal bir tarayıcıda alınır.

1. Tarayıcıda kategori sayfalarını açın:
   - `https://guide.michelin.com/tr/tr/selection/turkey/restaurants/2-stars-michelin`
   - `.../1-star-michelin`
   - `.../bib-gourmand` ve `.../bib-gourmand/page/2`
   - `.../the-plate-michelin` ve `.../the-plate-michelin/page/2` ile `/page/4` arası
2. Her sayfada konsola `scripts/extract-listing.js` içeriğini yapıştırın.
3. Sonucu `data/raw/page-N.json` olarak kaydedin. Her sayfa için farklı bir `N` kullanın.
4. `npm run data` komutunu çalıştırın.
5. Komut bir uyarı verirse, uyarıdaki kategorinin sayfalarını yeniden alın ve yeni `N` değerleriyle kaydedin. Sitedeki sıralama her yüklemede değişir. Bu yüzden bir kategoriyi birkaç kez almak gerekebilir.

Yeni bir rehber yılında şu iki dosyayı da güncelleyin:

- `data/expected-counts.json`: her kategorinin beklenen restoran sayısı.
- `data/overrides.json`: elle girilen değerler. Örneğin yeni yıldız alan restoranlar için `{ "<id>": { "isNew": true } }`.

## GitHub Pages ile yayınlama

1. Repoyu GitHub'a gönderin. Repo adı `michelin-turkiye-harita` olmalı. Başka bir ad kullanırsanız `vite.config.ts` içindeki `base` değerini değiştirin.
2. GitHub'da **Settings → Pages → Source** alanını **GitHub Actions** yapın.
3. `main` dalına her gönderimde `.github/workflows/deploy.yml` testleri çalıştırır, siteyi derler ve yayınlar.

## Yapı

- Vite + TypeScript, çatı yok.
- Harita: Leaflet ve leaflet.markercluster. Zemin: Esri World Light Gray.
- Yıldızlı restoranlar hiç gruplanmaz. Bib Gourmand ve Tavsiye pinleri uzak zoomda gruplanır.

## Türkiye haritası

Harita kendi Türkiye şeklimizi `public/data/turkey.json` dosyasından çizer. Dosyada 81 ilin sınırı vardır. Sokak katmanı yalnızca zoom 11 ve üstünde açılır.

- Kaynak: [geoBoundaries](https://www.geoboundaries.org/) `gbOpen/TUR/ADM1`, basitleştirilmiş sürüm.
- Veri: OpenStreetMap. Lisans: CC BY-SA 2.0.
- Koordinatlar 3 ondalık basamağa yuvarlandı. Her ilin `label` alanı, il adının haritadaki yerini verir.
