# Cihaz sınıfları ve otomatik testlerin görmediği yerler (op-7 b)

10 Aralık 2026. Her satır üç etiketten birini taşır:
- **KANIT**: depodaki dosya:satır, komut ya da ölçüm gösterilebiliyor.
- **TAHMİN**: makul ama bu oturumda bir kaynakta doğrulanmadı.
- **BİLİNMEYEN**: bilmiyoruz; ölçmek ya da sormak gerekir.

## 1. Hangi genişlikler

Ölçü: CSS pikseli (telefonun dik duruşta gösterdiği genişlik), fiziksel piksel değil.

| Genişlik | iPhone modelleri (TAHMİN) | Neden önemli |
|---|---|---|
| 320 | iPhone SE (1. nesil), 5s. Çok eski; güncel iOS almaz (TAHMİN). | En dar durum: sığmayan satırı ilk burada yakalarız. Gerçek bir telefonda test edilmesi gerekmeyebilir. **KANIT:** `ui-scan` bu genişliği ölçer (`app/tools/ui-scan.spec.ts:14`). |
| 375 | iPhone SE (2./3. nesil), 8, X, XS, 11 Pro, 12 mini, 13 mini (TAHMİN) | CI'nin kullandığı genişlik. **KANIT:** `app/playwright.config.ts:10` (375×667, WebKit). |
| 390 | iPhone 12, 12 Pro, 13, 13 Pro, 14; 393 px olan 14 Pro, 15, 15 Pro, 16 da bu sınıfa yakın (TAHMİN) | Bugün en yaygın sınıf olması muhtemel (TAHMİN; Bora'nın ve işçilerin telefonları BİLİNMEYEN). |
| 430 | Plus ve Pro Max modelleri (12/13 Pro Max 428, 14 Pro Max ve sonrası 430) (TAHMİN) | Geniş ekran: boşluk ve ortalama bozuklukları. `ui-scan` bu genişliği ölçer (#1265). |
| 360 / 412 | Android'de sık görülen iki genişlik (TAHMİN): 360 birçok orta ve alt seviye model, 412 Pixel ve bazı Samsung modelleri | **KANIT:** hiçbir otomatik test bu iki genişliği ayrıca ölçmez; 320/375/390/430 aralığı onları kapsar ama gerçek bir Android'de görülmedi. |

**BİLİNMEYEN:** Bora'nın ve işçilerin telefon modelleri. Cevap için tek bilgi yeter: model adı (kişisel veri sayılmaz). Cevaba göre, hangi sınıf gerçekten önemli, o netleşir.

## 2. Otomatik testlerin ölçtüğü ve gösterdiği

- **KANIT:** CI, WebKit motoruyla 375×667 dokunmatik görünüm penceresinde çalışır (`app/playwright.config.ts:3-10`). WebKit, Safari'nin motoruyla aynı ailedir; iPhone'un kendisi değildir.
- **KANIT:** `ui-scan` 320/375/390/430/768 genişliklerinde yalnızca **ölçüp bildirir** (geçti/kaldı demez): taşma, 44 px'ten küçük dokunma hedefi, küçük yazı, axe erişilebilirlik ve sayfa yüksekliğini ölçer, ekran görüntüsü kaydedebilir (`app/tools/ui-scan.spec.ts:14`).
- **KANIT:** Sayfa `viewport-fit=cover` ile açılır (`app/index.html:5`); güvenli alan (`safe-area-inset`) CSS'te kullanılır (`app/src/ui/styles.css`, `app/src/ui/ds/ds.css`); uygulama `standalone` açılır (`app/vite.config.ts:39`).

## 3. Otomatik testlerin görmediği

| Konu | Etiket | Ne var | Gerçek telefonda nasıl bakılır |
|---|---|---|---|
| Gerçek Safari'nin huyları (adres çubuğu yüksekliği, klavyenin sayfayı itmesi, kaydırma sekmesi, kenar çekme hareketi) | TAHMİN | WebKit testi Safari'ye benzer ama aynı değildir; iOS klavyesi ve adres çubuğu testte yok. | Listenin Α3–Α5 ve Δ3 adımları (klavye için forma yazı yazılan Ε1) |
| Ana Ekrana eklenmiş uygulama (PWA) davranışı: ayrı veri, kendiliğinden temizlenme ihtimali | TAHMİN | Uygulama uyarı verir (`ui.install.warning`); iOS'un veriyi ne zaman sildiği doğrulanmadı. | Α1, Α4; yedek kuralı RUNBOOK'ta |
| Çentik, Dynamic Island, alt «home» çizgisi | KANIT (CSS var) + BİLİNMEYEN (sonuç) | `safe-area-inset` kullanılıyor; gerçek bir çentikte kimsenin görmediği bir örtülme olabilir. | Α5 |
| Gerçek yazı tipi ve büyük yazı ayarı | BİLİNMEYEN | Testlerde sistem yazı tipi ve «Metin Boyutu» yok. | Ε4 |
| Dış mekân ışığı, ekran parlaklığı, kontrast | BİLİNMEYEN | Axe kontrastı ölçer; güneşte okunup okunmadığını ölçmez. | Ε6 |
| Eldivenli ve ıslak parmakla dokunma | BİLİNMEYEN | Hedefler en az 44 px (işçi ekranında 72 px kuralı); gerçek parmakla denenmedi. | Ε6, Α3/Γ2 |
| Yavaş ağ, hat kopması | BİLİNMEYEN | Çevrimdışı açılış testleri var ama gerçek zayıf sinyal yok. | Α4, Ε5 |
| Gerçek çiftlik veri hacmi | BİLİNMEYEN | Testler Demo ve küçük sahte veri kullanır; Bora'nın gerçek verisiyle yavaşlama ölçülmedi. | Gerçek çiftlikte yalnızca okuma ile; bu listede yok, Bora isterse ayrıca planlanır |
| Android Chrome (geri düğmesi, yükleme penceresi, farklı yazı tipi) | BİLİNMEYEN | CI'de Android yok. | Β1–Β5 |
| Hintçe yazı biçimi (Devanagari harflerinin kesilmesi, satır yüksekliği) | KANIT (ölçüm) + BİLİNMEYEN (gerçek yazı tipi) | `ui-scan` Hintçe için ayrı satırlar ölçer (`docs/measurement/op-5/ui-scan-worker-rows.md`); gerçek telefon yazı tipi test edilmedi. | Γ1, Γ2 |
| Bildirim | KANIT | Uygulama bugün bildirim göndermez (`notify.note`). | Α6 yalnızca bunu doğrular |

## 4. Kural

Bir bulguyu «oldu» diye yazmak için üç şeyden biri gerekir: komut/test çıktısı (KANIT), telefonda görülen ve ekran görüntüsü olan sonuç (KANIT), ya da açıkça «TAHMİN» etiketi. Telefonda denenmemiş her şey bu belgede BİLİNMEYEN ya da TAHMİN kalır.
