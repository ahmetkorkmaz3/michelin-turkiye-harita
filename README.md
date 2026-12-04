# MICHELIN Rehberi Türkiye 2027 Haritası

2027 MICHELIN Rehberi Türkiye seçkisindeki 286 restoranı tek bir haritada gösteren statik bir site.

**Site:** https://ahmetkorkmaz3.github.io/michelin-turkiye-harita/

## Özellikler

- **Kırmızı çerçeveli harita.** Harita bir resim çerçevesi gibi kırmızı bir çerçevenin içinde durur. Yakın zoomda sokaklar net görünür.
- **Konuma göre açılış.** Site konum izni ister. İzin verilirse harita size en yakın restoranları gösterir.
- **Fotoğraflı pinler.** Her restoran yumuşak köşeli, kare bir fotoğrafla görünür. Yıldız ve Bib Gourmand pinlerinde bir rozet vardır.
- **Liste.** Haritanın yanındaki liste tüm restoranları gösterir: önce haritada görünenler, sonra diğerleri en yakından uzağa. Bir karta tıklayınca harita o restorana gider. İkinci tıklama detayları açar.
- **Arama.** Arama kutusu ad, şehir, mutfak ve kategori içinde arar. Türkçe harfler olmadan da bulur: "sisci" yazınca "Şişçi" çıkar.
- **Gittim işareti.** Gittiğiniz restoranları işaretleyebilirsiniz. İşaretler haritada yeşil bir tik olarak görünür. "Gittiklerim" sekmesi yalnızca işaretli restoranları gösterir. İşaretler tarayıcınızda (`localStorage`) saklanır. Sunucuya liste olarak gitmez. Bir işaret konunca Google Tag Manager'a yalnızca bir olay gider (aşağıya bakın).
- **Paylaşım görseli.** "Haritanı paylaş" düğmesi X (1200×675) ve Instagram hikâyesi (1080×1920) için bir görsel çizer. Görselde gittiğiniz restoranların haritası ve sayıları vardır. Düğme, ilk restoranı işaretleyince listenin altında çıkar. "X'te paylaş" düğmesi telefonda paylaşım menüsünü açar: görsel ve metin X uygulamasına birlikte gider. Bilgisayarda görseli panoya kopyalar ve X'i metinle açar. Kullanıcı görseli gönderiye yapıştırır.
- **Kategori filtresi.** Başta "Tümü" seçilidir. Bir kategoriye basınca harita ve liste yalnızca o kategoriyi gösterir. Başka bir kategoriye basınca o kategori de eklenir. "Tümü" düğmesi bütün restoranları yeniden gösterir.
- **Haritanın bağlantısı.** Paylaşım penceresinde kişisel bir bağlantı var: `?harita=…`. Bağlantı işaretli restoranları taşır. X gönderisi de bu bağlantıyı kullanır. Bağlantıyı açan kişi o haritayı görür. Üstteki şeritte iki düğme vardır: "Haritama ekle" işaretleri kendi haritasına ekler, "Kendi haritam" kendi haritasına döner. Bağlantı aynı zamanda bir yedektir: başka bir cihazda açıp işaretleri geri alabilirsiniz. Bağlantıda restoranların Michelin numaraları vardır: sıralanır, ilki tam, diğerleri yalnızca farkla, 36 tabanında yazılır.
- **Adres çubuğu.** Seçili kategoriler (`?kategori=bib,one-star`) ve açık restoran (`?restoran=1195451`) adreste görünür. Bir restoranın bağlantısı doğrudan o restoranı açar. Geri tuşu açık restoranı kapatır.

Bu site ticari değildir ve resmî bir MICHELIN sitesi değildir. Veri ve görseller MICHELIN Rehberi'ne aittir.

## Yerel çalıştırma

```bash
npm install
npm run dev
```

Site `http://localhost:5173/michelin-turkiye-harita/` adresinde açılır.

Harita zemini için bir CARTO anahtarı kullanın. `.env.example` dosyasını `.env` adıyla kopyalayın ve `VITE_CARTO_KEY` değerini yazın. Anahtar yoksa harita Esri açık gri zeminini kullanır. `.env` dosyasını commit etmeyin.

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
3. CARTO anahtarını `CARTO_KEY` adıyla bir repository secret olarak ekleyin: `gh secret set CARTO_KEY`.
4. `main` dalına her gönderimde `.github/workflows/deploy.yml` testleri çalıştırır, siteyi derler ve yayınlar.

`VITE_` ile başlayan değerler derlenen JavaScript dosyasına yazılır. Siteyi açan herkes anahtarı görebilir. Bu yüzden CARTO panelinde anahtarı sitenizin alan adıyla sınırlayın.

## Yapı

- Vite + TypeScript, çatı yok. Testler: Vitest ve jsdom.
- Harita: Leaflet ve leaflet.markercluster. Zemin: CARTO Positron (Retina döşemeleri). Anahtar yoksa Esri World Light Gray.
- Yıldızlı restoranlar hiç gruplanmaz. Bib Gourmand ve Tavsiye pinleri uzak zoomda gruplanır.
- Paylaşım görseli tarayıcıda bir `canvas` ile çizilir. Michelin görsel sunucusu CORS izni vermediği için görselde restoran fotoğrafı yoktur.

| Dosya | Ne yapar |
|-------|----------|
| `src/map.ts` | Harita, pinler, konum ve bir restorana gitme. |
| `src/list.ts` | Liste kartları ve harita sırası. |
| `src/search.ts` | Arama ve Türkçe harf eşleştirme. |
| `src/visited.ts` | "Gittim" işaretlerini saklar. |
| `src/share.ts` | Paylaşım görseli ve paylaşım penceresi. |
| `src/url.ts` | Adresteki durum: paylaşılan harita, kategoriler, açık restoran. |
| `scripts/og/` | Bağlantı önizleme görseli (`public/og-image.png`). |

## Bağlantı önizleme görseli

Site bağlantısı X, WhatsApp veya LinkedIn'de paylaşılınca `public/og-image.png` görünür. Restoran verisi değişince görseli yeniden çizin:

1. Geliştirme sunucusunu başlatın: `npm run dev`
2. Başka bir terminalde görseli çizin: `npm run og`

Komut, macOS'taki Google Chrome'u başsız modda açar ve görseli kaydeder.

## Ölçüm (Google Tag Manager)

Yayındaki site Google Tag Manager'ı (`GTM-P8FN4QVN`) yükler. Yerel geliştirmede (`npm run dev`) GTM yüklenmez. Kod `src/analytics.ts` dosyasındadır.

Site, `dataLayer` içine şu olayları gönderir. GTM'de her biri için "Custom Event" türünde bir tetikleyici kurun.

| Olay | Ne zaman | Değerler |
|---|---|---|
| `restoran_ac` | Restoran detayı açılır | `restoran_id`, `restoran_adi`, `kategori` |
| `gittim_isaretle`, `gittim_kaldir` | Gittim işareti konur veya kalkar | `restoran_id`, `kategori`, `toplam` |
| `kategori_sec` | Kategori filtresi değişir | `kategori` (`tumu` ya da `bib,one-star` gibi) |
| `paylasim_ac` | "Haritanı paylaş" penceresi açılır | `toplam` |
| `x_paylas`, `instagram_paylas` | Paylaşım düğmesine basılır | `gittigi` |
| `gorsel_indir` | Görsel iner | `bicim` (`x` ya da `instagram`) |
| `baglanti_kopyala` | Haritanın bağlantısı kopyalanır | `gittigi` |
| `paylasilan_harita_ac` | Biri paylaşılan bir harita bağlantısını açar | `restoran_sayisi` |
| `haritama_ekle` | "Haritama ekle" düğmesine basılır | `eklenen` |

Site, adresi sayfayı yeniden yüklemeden değiştirir (`?restoran=…`, `?kategori=…`). Bu değişiklikleri sayfa görüntülemesi olarak saymak için GTM'de "History Change" tetikleyicisi kullanın.

## Türkiye haritası

Harita kendi Türkiye şeklimizi `public/data/turkey.json` dosyasından çizer. Dosyada 81 ilin sınırı vardır. Beyaz Türkiye şekli zoom 10'da kaybolur ve sokak haritası tam görünür. Paylaşım görselindeki harita da bu dosyadan çizilir.

- Kaynak: [geoBoundaries](https://www.geoboundaries.org/) `gbOpen/TUR/ADM1`, basitleştirilmiş sürüm.
- Veri: OpenStreetMap. Lisans: CC BY-SA 2.0.
- Koordinatlar 3 ondalık basamağa yuvarlandı. Her ilin `label` alanı, il adının haritadaki yerini verir.
