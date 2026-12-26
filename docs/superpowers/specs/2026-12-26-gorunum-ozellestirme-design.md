# Görünüm özelleştirme (tasarım)

Tarih: 2026-12-26. Hedef sürüm: 0.2.0.

## Amaç

Kütüphane sayfa çevirme işini yapar, görünüme kullanıcının markası karar verir. Küçük projede hiç ayar yapmadan hazır tasarımla çalışır; büyük projede renkler, ikonlar, butonlar ve alt bar çatallamadan değiştirilir. Örnek alınan model Owl Carousel: hazır görünüm, ayarlanabilir parçalar, çekirdekten ayrı tema.

## Kapsam dışı

- Tamamen arayüzsüz çekirdek (ayrı paket).
- Nokta göstergesi, sayfa kaydırıcısı, küçük resim şeridi, zoom, tam ekran.
- Kendi yükleme ve hata ekranını HTML olarak vermek. Bu ekranlar yalnızca CSS ve `::part` ile stillenir.
- Kağıt dokusu, sert kapak gibi sayfanın kendisine ait görünümler.
- CSP nonce desteği.

## Yaklaşımlar

| | Ne | Artı | Eksi |
|---|---|---|---|
| **A (seçildi)** | Kullanıcının elemanları kütüphaneye yerleşir, `data-pfb` ile bağlanır | Marka kendi HTML'ini yazar; durum ve boyutlandırma hazır | DOM taşıma ve adaptör işi var |
| B | `controls: false` ve API | Bugün mümkün, iş yok | Herkes aynı kodu baştan yazar |
| C | `toolbar: ['prev','next']` gibi ayar listesi | En kolay kullanım | Düzen yine kütüphanenin |

## Kullanım

```js
new PdfFlipbook('#kitap', { src });                       // hazır tasarım

new PdfFlipbook('#kitap', {                               // hazır butonları ayarla
  src,
  navIcons: { prev: '<svg>…</svg>', next: '<svg>…</svg>' },
  navContainer: '#alt-bar',
  counterContainer: '#alt-bar',
});

new PdfFlipbook('#kitap', { src, toolbar: '#marka-bar' }); // barı kendin yaz
```

## Yeni seçenekler

| Seçenek | Tip | Varsayılan | Davranış |
|---|---|---|---|
| `theme` | `'default' \| 'none'` | `'default'` | `'none'`: yalnızca çekirdek CSS. |
| `navIcons` | `{ prev?, next? }`, her biri `string \| Node` | yerleşik ok | String `innerHTML` olarak eklenir, Node kopyalanır. Kullanıcı girdisi verilmemeli (README'de yazılır). |
| `navContainer` | `HTMLElement \| string \| null` | `null` | Hazır ileri/geri butonları bu elemanın içine konur. |
| `counterContainer` | aynı | `null` | Hazır sayaç bu elemanın içine konur. |
| `toolbar` | aynı | `null` | Eleman kitabın altına taşınır. `destroy()` veya `toolbar: null` eski yerine geri koyar. |

Hepsi `setOptions` ile çalışırken değiştirilebilir. Bulunamayan seçici, `container` için olduğu gibi hata fırlatır. Seçiciler `document` içinde aranır.

**`controls` ile ilişki:** `toolbar` verilmiş ve `controls` açıkça belirtilmemişse hazır butonlar ve sayaç gizlenir. `controls: true` ikisini birlikte gösterir. Kendi kabı verilen parça (`navContainer`, `counterContainer`) bu otomatik gizlemeden etkilenmez. `controls: false` ise her yerde gizler.

## `data-pfb` bağlama

`toolbar` içindeki (kendisi dahil) elemanlar:

| Değer | Davranış |
|---|---|
| `prev`, `first` | Tıklayınca geri / başa. İlk sayfada pasif. |
| `next`, `last` | Tıklayınca ileri / sona. Son sayfada pasif. |
| `counter` | Metin `labels.counter` çıktısı. |
| `page` | Metin: görünen sayfa(lar), örn. `2–3`. |
| `total` | Metin: toplam sayfa. |

Pasiflik: `<button>` için `disabled`, diğerleri için `aria-disabled="true"`. Tıklama dinleyicisi delege edilir, sonradan eklenen butonlar da çalışır; yeni eklenen elemanların metni ve pasifliği bir sonraki güncellemede dolar. `destroy()` eklenen dinleyici ve nitelikleri kaldırır. `toolbar` üzerindeki basışlar sayfa sürükleme sayılmaz.

## CSS

- `styles.ts` ikiye ayrılır: `flipbookCoreCss` (yerleşim, çevirme katmanları, görünürlük, ekran okuyucu metni, odak halkası) ve `flipbookThemeCss` (gölgeler, cilt, kıvrım gölgeleri, butonlar, sayaç, yazı tipi, spinner). `flipbookCss` ikisinin toplamı olarak kalır.
- Tema kuralları `.pfb-themed` sınıfına bağlıdır. Sınıf köke ve dış kaplara eklenir, böylece aynı sayfada temalı ve temasız iki kitap olabilir.
- Stil etiketi `<head>`'in **başına** eklenir. Kullanıcının aynı güçteki kuralı kazanır. Kurallar tek sınıf gücünde tutulur (`:where()` ile).
- Hazır butonların bindirme konumu yalnızca kitabın üzerindeyken uygulanır; dış kapta normal akışta dururlar.
- Yeni değişkenler: `--pfb-font`, `--pfb-nav-size`, `--pfb-nav-radius`, `--pfb-counter-bg`, `--pfb-counter-color`, `--pfb-spine-shade`, `--pfb-cast-shade`, `--pfb-peel-shade`, `--pfb-flap-shade`. Mevcut değişkenler aynen kalır.
- `part` adları: `page`, `spine`, `nav`, `nav-prev`, `nav-next`, `counter`, `message`, `toolbar`.

## DOM yapısı

```
.pfb-root (dikey flex)
  .pfb-viewport (kalan alan, kırpma burada)
    .pfb-stage > .pfb-book
    .pfb-nav ×2, .pfb-counter, .pfb-message
  .pfb-toolbar (yalnızca toolbar verilirse)
```

Kırpma ve `contain` kökten viewport'a taşınır, barın açılır menüleri kesilmez. Stage'in boyutu zaten `ResizeObserver` ile izlendiği için bar yüksekliği değişince kitap yeniden boyutlanır.

## Adaptörler

- **Web component:** `<slot name="toolbar">`. `slot="toolbar"` çocuk eklendiğinde (`slotchange`) slot `toolbar` olarak verilir; bağlama, atanan elemanların içine bakar. `theme` niteliği eklenir.
- **React:** `toolbar?: ReactNode`. Adaptör boş bir `div` üretip `toolbar` olarak verir, içeriği portal ile çizer. `data-pfb` çalışır.
- **Vue:** `#toolbar` slotu, aynı yöntemle `Teleport`.

## Uyumluluk

Mevcut kullanım aynı görünür. İki davranış değişikliği CHANGELOG'a yazılır: stil etiketi artık `<head>` başında; `.pfb-root` artık kırpmıyor, `.pfb-viewport` kırpıyor.

## Başarı ölçütleri

- Üç kullanım örneği demo sayfasında çalışır (`examples/theming.html`).
- Hiç ayar verilmeyen kitap 0.1.0 ile aynı görünür (ekran görüntüsü karşılaştırması).
- Testler, typecheck ve build geçer.
- Script build'in gzip boyutu en fazla 2 kB artar.

## Uygulayana bırakılanlar

İç sınıf ve fonksiyon adları, bağlama kodunun ayrı dosyada olması, CSS kurallarının tam dağılımı.
