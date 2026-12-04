# MICHELIN Rehberi Türkiye 2027 Haritası — Tasarım

Tarih: 2026-12-04

## Amaç

2027 MICHELIN Rehberi Türkiye seçkisindeki 286 restoranı tek bir haritada gösteren bir web sitesi.
Kullanıcı restoranları hızlıca görür ve kategoriye göre ayırır. Site yoğun bilgi vermez.
Site herkese açık yayınlanır. Site ticari değildir.

## Hedefler

- Tüm restoranlar haritada pin olarak görünür. Her pinde küçük, yuvarlak bir restoran görseli vardır.
- Her pin kategorisini gösterir: İki Yıldız (3), Bir Yıldız (16), Bib Gourmand (75), Michelin'in Tavsiyesi (192).
- Kullanıcı kategorileri bir filtre çubuğu ile açar ve kapatır. Her kategorinin yanında restoran sayısı yazar.
- Pine tıklayınca bir modal açılır. Modalda şunlar var:
  - birkaç görsel (kaydırılabilir galeri, en fazla 5)
  - restoran adı
  - kategori rozeti
  - şehir
  - fiyat seviyesi ve mutfak türü (örnek: "₺₺₺ · Akdeniz Mutfağı")
  - Michelin sayfasına bir bağlantı ("Michelin Rehberi'nde gör")
- Renkler Michelin paletinden gelir (aşağıya bakın).
- Site masaüstünde ve mobilde çalışır.

## Hedef dışı

- Arama, rezervasyon, yorum, kullanıcı hesabı yoktur.
- Otel seçkisi ve MICHELIN Anahtarları yoktur.
- Restoranın uzun açıklama metni yoktur.

## Başarısızlık sayılan durumlar

- Modal veya harita kullanıcıyı uzun metinle yorar.
- İlk açılış yavaştır (286 görsel aynı anda yüklenir).
- Pinler İstanbul gibi yoğun bölgelerde okunamaz bir yığın olur.

## Kısıtlar

- Barındırma: GitHub Pages. Site tamamen statiktir. Sunucu yoktur. API anahtarı yoktur.
- Michelin sitesi doğrudan HTTP isteklerine AWS WAF bot korumasıyla yanıt verir (HTTP 202, `x-amzn-waf-action: challenge`).
  Bu korumayı aşan bir kazıyıcı (scraper) yazmayacağız.
- Veri normal bir tarayıcıda açılan liste sayfalarından alınır. Türkiye listesi 6 sayfadır
  (`https://guide.michelin.com/tr/tr/selection/turkey/restaurants/page/N`).

## Veri kaynağı (doğrulandı)

Liste sayfasındaki her kart (`.js-restaurant__list_item`) şunları içerir:

| Alan | Kaynak |
|------|--------|
| id | `data-id` |
| konum | `data-lat`, `data-lng` |
| ad | `.card__menu-content--title a` metni |
| Michelin sayfası | `.card__menu-content--title a` `href` |
| şehir | ilk `.card__menu-footer--score` ("Fethiye, Turkey") |
| fiyat ve mutfak | ikinci `.card__menu-footer--score` ("₺₺₺ · Akdeniz Mutfağı") |
| kategori | `.card__menu-content--distinction` içindeki ikonlar. Bib için `symboleBibendum` SVG. Yıldız için ikon sayısı = yıldız sayısı. Boşsa Tavsiye. |
| görseller | `[data-gallery-image]` (virgülle ayrılmış, en fazla 5 URL, `prod-pics.guide.michelin.com`) |

Görsel URL'leri `?w=1000&format=webp` parametresi taşır. Pin için küçük boyut (`w=120`) kullanılır.

CDN testi (2026-12-04): `prod-pics.guide.michelin.com` başka bir `Referer` ile de HTTP 200 ve `image/webp` döndürür.
`w=120` boyutu yaklaşık 5,5 KB, `w=1000` boyutu yaklaşık 275 KB. Görseller repoya kopyalanmaz.
Sitenin altında bir atıf satırı durur: "Veri ve görseller: MICHELIN Rehberi. Resmî bir site değildir."

## Yaklaşımlar

1. **Liste sayfalarından derleme anında veri alma (seçilen).** Bir tarayıcı betiği 6 liste sayfasını okur
   ve `restaurants.json` dosyası üretir. Dosya repoya girer. Görseller Michelin CDN'inden gösterilir.
   Rehber güncellenince betik yeniden çalışır. Kullanıcı bu yolu seçti.
2. **Google Places API ile görsel alma.** API anahtarı ve faturalandırma ister. Statik sitede anahtar açıkta kalır. Seçilmedi.
3. **Elle hazırlanmış JSON.** 286 kayıt için günler sürer. Seçilmedi.

## Veri çıkarma akışı

- `scripts/extract-listing.js`: tarayıcı konsolunda bir liste sayfasında çalışan betik. Sayfadaki kartları JSON olarak verir.
- İlk veri setini Claude, uygulama içi tarayıcıda 6 sayfayı normal hızda açarak üretir.
- `scripts/merge.mjs`: 6 sayfanın çıktısını birleştirir, `id` ile tekrarları siler, `public/data/restaurants.json` yazar.
- Sayım kontrolü: toplam 286, kategori sayıları 3 / 16 / 75 / 192 olmalı. Fark varsa betik uyarı verir.
- README güncelleme adımlarını anlatır.

`restaurants.json` kaydı:

```json
{
  "id": "1215516",
  "name": "ADA Restaurant",
  "category": "two-stars | one-star | bib | recommended",
  "city": "Fethiye",
  "price": "₺₺₺",
  "cuisine": "Akdeniz Mutfağı",
  "lat": 36.6528916,
  "lng": 29.1058944,
  "images": ["https://prod-pics.guide.michelin.com/api/public/content/....jpeg"],
  "url": "https://guide.michelin.com/tr/tr/mugla/fethiye_2806867/restaurant/ada-restaurant",
  "isNew": false
}
```

`isNew`: haberdeki yeni yıldızlı restoranlar (Teruar Urla, Firik by Acıoğlu, Fauna, Kontuar Pera) için `true` olur.
Modalda küçük bir "Yeni" etiketi olarak görünür.

Elle girilen değerler `data/overrides.json` dosyasında durur (anahtar: `id`). `merge.mjs` her çalışmada bu dosyayı uygular.
Böylece yeniden çalıştırma elle girilen değerleri silmez.
Beklenen kategori sayıları `data/expected-counts.json` dosyasında durur. Sayılar tutmazsa betik uyarı verir ama durmaz.
Yeni bir rehber yılında bu iki dosya elle güncellenir.

## Site

- Yapı: Vite + TypeScript. Çatı (framework) yok.
- Harita: Leaflet + Leaflet.markercluster. Zemin: CARTO Positron (açık, sade, ücretsiz, atıf ile).
- Pin: `L.divIcon` ile 40px yuvarlak görsel. Çerçeve rengi kategoriyi gösterir.
  Yıldızlı pinlerin alt köşesinde küçük bir yıldız rozeti vardır. Yıldızlı pinler daha büyüktür (48px).
- İki katman var:
  - Yıldızlı 19 restoran düz bir katmandadır. Bu pinler hiç gruplanmaz, her zoomda görünür ve en üstte durur.
  - Bib Gourmand ve Tavsiye restoranları bir `markerClusterGroup` içindedir.
- Gruplama: yakın pinler uzak zoomda bir sayı balonunda toplanır. Balon rengi gruptaki en yüksek kategoriyi gösterir (Bib varsa Bib rengi, yoksa gri).
- Filtre her iki katmana uygulanır. Kapalı kategorinin pinleri katmandan çıkar.
- Görseller tembel yüklenir (`loading="lazy"`). Görsel yüklenmezse pin kategori renginde düz bir daire olur.
- Filtre çubuğu: ekranın üstünde, 4 kategori düğmesi (çip). Mobilde yatay kaydırılır.
- Modal: masaüstünde ortada kart, mobilde alttan açılan sayfa. ESC, dış alana tıklama ve kapatma düğmesi modalı kapatır.
- Başlık alanı: "MICHELIN Rehberi Türkiye 2027" ve toplam sayı.
- Dil: Türkçe.

## Renk paleti

| Kullanım | Renk |
|----------|------|
| Michelin kırmızısı (ana renk, yıldız) | `#BA0B2F` |
| Koyu kırmızı (hover) | `#8E0A24` |
| Bib Gourmand | `#C8102E` üzerinde Bibendum ikonu, çerçeve `#E2231A` |
| Tavsiye | `#5B5B5B` (gri) |
| Metin | `#1A1A1A` |
| Zemin | `#FFFFFF`, ikincil `#F6F3EE` |

Kategori ayrımı sadece renge dayanmaz. Her kategori bir ikon da taşır (iki yıldız, bir yıldız, Bibendum, düz nokta).

## Yayın

- GitHub Actions iş akışı: `npm ci`, `npm run build`, `dist/` klasörünü GitHub Pages'e yükler.
- Vite `base` değeri repo adıdır (`/michelin-turkiye-harita/`).
- Repo adı ve GitHub hesabı: kullanıcının hesabı, repo `michelin-turkiye-harita` (Claude'un önerisi).

## Kurucuya bırakılanlar

- Pin ve modal CSS detayları, animasyonlar.
- Yıldız ikonunun SVG çizimi.
- Test kapsamı: veri dönüştürme fonksiyonları için birim testleri (Vitest), site için elle tarayıcı kontrolü.

## Claude'un kararları (kullanıcı kontrol etsin)

- Proje klasörü: `~/projects/michelin-turkiye-harita`.
- Leaflet seçimi (MapLibre yerine): daha basit, pin olarak HTML kullanmak kolay.
- CARTO Positron zemini.
- Modalda Michelin sayfasına bağlantı.
- "Yeni" etiketi.
- Yıldızlı pinler hiç gruplanmaz.
- Elle girilen değerler için `data/overrides.json`, sayım için `data/expected-counts.json`.
- Atıf satırı ve "Resmî bir site değildir" notu.
