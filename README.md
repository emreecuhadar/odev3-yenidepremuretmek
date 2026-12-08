# HakRehberi

Bilgini bir kez gir, hangi desteklere hakkın olabileceğini gör. [YC Winter 2027 RFS](https://www.ycombinator.com/rfs) listesindeki "Plaid for Government Benefits" fikrinin Türkiye uyarlaması. Yazılım Gerçekleme, Ödev 1.

> Bilgilendirme amaçlıdır, resmî sonuç değildir; hiçbir kamu kurumuyla bağlantılı değildir.

## Çalıştırma

Node.js 22 veya üstü gerekir.

```bash
npm install
npm run dev       # geliştirme: http://localhost:5173
npm test          # birim testleri
npm run build     # üretim derlemesi (dist/)
npm run preview   # derlemeyi sun: http://localhost:4173
```

Çevrimdışı (PWA) özelliği yalnızca `build` + `preview` ile çalışır.

## Özellikler

- 15 destek için uygunluk kontrolü; her sonuçta koşul koşul "neden"
- "Ya şöyle olsaydı?" simülatörü
- Belge listesi ve yazdırılabilir dilekçe
- Rızalı Hak Pasaportu: yalnızca seçilen alanlar, süreli, QR veya dosya
- Anahtar kelimeyle Türkçe soru arama ve sesli okuma
- Sunucu yok; veriler tarayıcıda kalır

## Yapı

| Yol | İçerik |
|---|---|
| `src/data/` | Destek tanımları ve form soruları |
| `src/engine/` | Kural motoru, pasaport, arama ve testler |
| `src/features/` | Ekranlar |
| `sunum/HakRehberi.pptx` | Ürün sunumu |

Yeni destek eklemek için `src/data/benefits.ts` listesine bir kayıt, `src/engine/eligibility.test.ts` içine de bir test satırı ekleyin.

## Sınırlar

- Koşul ve tutarlar 7 Aralık 2026'da çoğunlukla haber ve ikincil kaynaklardan derlendi. Resmî mevzuattan teyit edilmedi.
- Tutarlar dönemsel olarak değişir (birçoğu Temmuz-Aralık 2026 içindir, Ocak 2027'de güncellenmelidir).
- Pasaporttaki bilgiler beyana dayanır. SHA-256 özeti dijital imza değildir.
- QR bağlantısı uygulamanın açık olduğu adresi taşır; başka telefondan açılması için uygulamanın internette yayınlanması gerekir.
- Pasaport karekodu ve bağlantısı seçilen bilgileri okunabilir biçimde içerir; yalnızca güvendiğiniz kişiye verin.
