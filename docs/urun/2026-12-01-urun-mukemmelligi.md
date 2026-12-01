# Aloni — Ürün Mükemmelliği Raporu

*1–2 Aralık 2026 · pe-1 · Bora için, sade Türkçe. Kanıt dosyaları ve altı değerlendirmenin tam metni (İngilizce) arşiv dalında: `1201-pe-kanit` → `docs/urun/pe-2026-12/` (birleştirilmez, yalnız saklanır).*

## 0. Kısa özet

**İyi olan:** Güvenlik katmanı sağlam.
- Yeniden giriş yasağı (REI) Bugün ekranının en üstünde kırmızı satır. İşçinin görmesi için dokunma gerekmiyor.
- Bekleme süresindeki (PHI) ekim hasat formunda kilitli ve arz sayılmıyor.
- İlaçlama kaydı dozu etiketten alıyor; hiçbir şey uydurmuyor.
- Uygulama sinyalsiz açılıyor. Sinyalsiz yazılan kayıtlar kaybolmuyor ve sinyal gelince bir kez gönderiliyor.

**Seni en çok yoran:** sabah zinciri, yani sipariş → kesim → yükleme.
- Sipariş açığı ve geciken işler Bugün ekranının ilk görünen kısmında hiç yok. Bunlara ulaşmak için iki ekrandan fazla aşağı kaydırmak gerekiyor.
- Aynı ürün için iki farklı cevap çıkıyor. Ispanak yarın için bir yerde «20 eksik», açtığın sayfada «depodan karşılanıyor».
- İşçiye ilaçlama dışında iş verilemiyor (çapa, temizlik gibi).
- Saat 12:00'den sonra bugünün yüklemesi işaretlenemiyor. «Teslim edildi» diye bir şey yok.
- Hasat kaydedince «kaydedildi» yazısı ekranın dışında kalıyor. Bu yüzden aynı hasat iki kez yazılabilir.
- Sipariş → hasat → depo → yükleme → müşteri zincirinde 21 bağlantı var. Bunların yalnız 4'ü çalışıyor, 6'sı yarım, 11'i hiç yok.

**Hemen yapılan:**
- Yeni özellik ve ekran işleri bekletmede (silinmedi).
- 13 hata sıraya girdi (10'u kanıt paketinden, 3'ü test ve bekçi bulgularından).
- Güvenlikle ilgili olan hata ilk olarak düzeltiliyor: yasaklı tarlada bir ekimin «serbest» görünmesi.

**İlk 5 iş (öneri):**
1. Kayıt onayı ekranda görünsün.
2. Sipariş açığı ve bekleyen/bilinmeyen sayısı Bugün'ün ilk ekranına gelsin.
3. Eksik kasa için her ekranda tek sayı olsun.
4. Sabah kesim listesi tek yerde olsun ve işçiye gönderilebilsin.
5. Yükleme her saatte işaretlenebilsin.

**Senden gereken:** 7 karar (bölüm 7).
- 3 alternatif ana ekrandan birini seçmen.
- Siparişleri nereye yazdığın.
- Bir ilaçlamadan sonra yeniden giriş yasağının bütün tarlayı kapsayıp kapsamadığı. Bunu ziraat mühendisine sorman gerekiyor.

## 1. Nasıl ölçtük

- **Ne ölçüldü:**
  - Uygulamanın kendisi, ana daldaki son hali, Demo çiftlik (sezon verisi).
  - 375 px genişliğinde telefon ekranı. Saat Cuma 20 Kasım 12:30'a sabitlendi; Bugün ekranı ayrıca 07:00 ve 18:00'de de ölçüldü.
- **Ne toplandı:**
  - 93 ekran görüntüsü.
  - Bugün ekranının satır satır dökümü (46 satır).
  - 21 gerçek iş, tek tek tıklanarak denendi. Her biri için dokunma, yazma, kaydırma ve ekran sayısı ile tahmini süre çıkarıldı.
  - Sipariş zincirindeki 21 bağlantı denendi.
  - 70 metin üç dilde karşılaştırıldı.
  - Çevrimdışı çalışma ve eşitleme ayrı olarak denendi.
- **Altı bakış açısı birbirini görmeden değerlendirdi:** UX tasarımcısı, ürün yöneticisi, çiftçi, ziraat mühendisi, yazılımcı ve kalite denetçisi.
- **Sınırlar (dürüstçe):**
  - Testler Chromium'da yapıldı, iPhone Safari'de değil.
  - Süreler bir insanın gerçekten harcadığı süre değil, standart bir yöntemle yapılmış tahmin. Gerçek süreyi ancak seninle telefonda kronometreyle ölçebiliriz.
  - «Çiftçi» ve «ziraat mühendisi» değerlendirmeleri belgelere dayalı bir canlandırma. Gerçek kararı sen ve mühendisin verirsiniz.

## 2. Mevcut durum: kanıtlar

### 2.1 Bugün ekranında ilk bakışta ne var?

Bugün ekranının boyu 2.080 px, yani yaklaşık 2,5 telefon ekranı. İlk ekranda (alt çubuğun üstündeki 755 px) neye ne kadar yer düştüğü:

| Bilgi | İlk ekranda kapladığı yer |
|---|---|
| Hava (4 kutu + 5 gün) | 126 px |
| Güvenlik (yasak satırı, «bilinmeyen bekleme · Ράχη») | 123 px |
| İlaçlama kaydı satırı + iki büyük düğme | 133 px |
| «Bugün kesilebilir» listesi | 245 px |
| **Sipariş açığı** | **0 px** (satır y 1.138'de) |
| **İşler (2 geciken dahil)** | **0 px** (y 1.212'den sonra) |

- **Bekleyenler:** Bekleme süresindeki ve süresi bilinmeyen 6 ekim kapalı bir katlamanın içinde (y 1.047).
- **Sabah ve akşam:** 07:00'de yalnız yükleme satırı «yarın» yerine «bugün» diyor. 18:00'deki ekran 12:30'dakiyle aynı.

### 2.2 Aynı bilgi birden çok kez

- Geciken işler Bugün'de 3 kez geçiyor: iş kartları, «Αύριο 2 · Αργότερα 2» satırı ve «Τι έγινε σήμερα» cümlesi.
- Aynı 12 kasa üç ayrı cümlede yazıyor.
- Tek bir ilaçlama için «1 δουλειά» yazıyor, ama altındaki «Αναλυτικά (2)» açılınca aynı ilaçlama iki satır görünüyor.
- İlaçlama ve hasat düğmeleri hem sayfada hem «+» menüsünde var.
- «+» düğmesi tek başına 5 ayrı «üstüne biniyor» hatasına yol açtı.

### 2.3 Gerçek işler ne kadar sürüyor?

Süreler tahmindir.

| İş | Dokunma | Yazma | Kaydırma | Tahmini süre | Oluyor mu? |
|---|---|---|---|---|---|
| Bugün tehlikeli bir şey var mı? | 1 | 0 | 4–5 kez | 2 sn | kısmen (bekleyenler katlamada) |
| Hangi sipariş karşılanmıyor, kaç kasa, hangi müşteri? | 2 | 0 | 12 kez (1.798 px) | 6 sn | kısmen: ürün başına var, **müşteri başına yok** |
| Şu tarladaki şu ürünü bugün kesebilir miyim? | 1 | 0 | 1 kez | 1 sn | evet |
| Hasat yaz (12 kasa ıspanak) | 6 | 2 | 1 kez | 12 sn | evet, ama onay ekran dışında |
| Yarın Νίκος'a çapa işi ver | — | — | — | — | **hayır**: yalnız ilaçlama işi var. En yakın yol 23 harflik not (12 sn), işçiye bağlı değil |
| İlaçlama kaydı (kaydetmeye kadar) | 7 | 0 | 5 kez | 16 sn | evet |
| Sipariş ekle (Πελάτης Α, 10 kasa ıspanak) | 6 | 2 | 2.214 px | 13 sn | evet (Demo'da hata var, 2.6) |
| Bugün ne çıkıyor, yüklemeyi işaretle (07:00) | 4 | 0 | 8 kez | 8 sn | kısmen: ürün × müşteri tek tek |
| Aynısı 12:30'da | — | — | — | — | **hayır**: 12:00'den sonra bugünün yüklemesi işaretlenemiyor |
| Depoda ne var, kaç günlük? | 1 | 0 | 4 kez | 3 sn | evet |
| Πευκάκια'da son 30 günde ne ilaçlandı? | 2 | 0 | 4 kez | 5 sn | evet |
| Öğleden sonra ilaçlayabilir miyim? | 3 | 0 | 2 kez | 7 sn | sayılar var, karar yok (doğru: eşikler imzasız) |
| İşçi: işini gör, «bitti» de | 4 | 0 | 1.487 px | 8 sn | evet |
| İşçi: hasat yaz | 7 | 0 | 3 kez | 12 sn | evet, onay ekran dışında |
| İşçi: tarlaya girebilir miyim? | 0 | 0 | 0 | 0 sn | evet |

### 2.4 Sipariş zinciri: neresi kopuk?

21 bağlantı denendi: 4'ü var, 6'sı yarım, 11'i yok. En pahalı kopukluklar:

- **Teslimat kaydı yok.** «Φορτώθηκε» yalnız o telefonda tutuluyor ve geri alınınca siliniyor. Siparişin «gönderildi» durumu hiç yazılmıyor.
- **Aynı sipariş satırı üç kez yazılıyor.** Müşteri × ürün × kasa önce siparişte yazılıyor. Sonra «Φορτώθηκε» ile yeniden onaylanıyor. En sonda Ταμείο'da satış olarak elle, yaklaşık 8 dokunuşla tekrar yazılıyor.
- **Hasat siparişe bağlı değil.** Bir hasadın hangi siparişi karşıladığı bilinmiyor.
- **Hasat yanlış yazılırsa düzeltilemiyor.** Örneğin «3» yerine «30» yazılırsa bu sayı depoda, açıkta ve 7 günlük toplamda kalıyor. Sahibin hasat formu, kasanın nereye gittiğini (depo/doğrudan yükleme) boş bırakmaya da izin veriyor; o zaman kasalar depoda sayılmıyor.
- **Κλούβες siparişleri yalnız telefonda.** Dosyadan yükleniyor, sunucuya gitmiyor. Κλούβες'teki «hazır» işaretleri yüklemede kayboluyor. Dosyanın ne zaman yüklendiği de hiçbir yerde görünmüyor.
- **Müşteri hesap özeti yok.** Ταμείο satırlarında müşteri adı yok.

### 2.5 Aynı soruya iki cevap

- **Eksik kasa iki ayrı hesapla bulunuyor.** Yükleme panosu «sipariş − bugün kesilen» diye hesaplıyor. O panodan açılan ürün sayfası ise «sipariş − depoda kalan» diye hesaplıyor. Sonuç: ıspanak yarın için panoda «Λείπουν 20», sayfasında «Στην αποθήκη: 46 / Καλύπτεται». Bugün ekranındaki «48 kasa eksik»in içinde, depoda siparişten fazlası bulunan üç ürün var.
- **«Son 7 gün» iki ayrı hesapla bulunuyor.** Aynı sekmede biri 168 saatlik, öteki 7 takvim gününü sayıyor; sayılar tutmayabiliyor.
- **Müşteri listesi ile müşteri sayfası tutmuyor.** Liste «bu hafta 70½ kasa» diyor, müşteri sayfası «Sipariş yok» diyor. Sayfadan eklenen sipariş, aynı müşteri için ikinci bir kart açıyor.

### 2.6 Güvenlik görünürlüğü (ziraat bakışı)

- **Yasaklı tarlada «serbest» ekim.** Πευκάκια'da yeniden giriş yasağı Cumartesi 09:00'a kadar sürüyor. Aynı ekranda «Κόλιανδρο Πευκάκια ελεύθερη» yazıyor ve kişniş hem sahip hem işçi tarafından hasat edilebiliyor.
  - Bunun nedeni şu: yasak satırı bütün tarla için çıkıyor, hasat kontrolü ise yalnız ilaçlanan ekime bakıyor.
  - Yasağın kapsamı, yani bütün tarla mı yoksa yalnız ilaçlanan şerit mi, hiç karara bağlanmadı. İş listesinde ev-37 olarak senin cevabını bekliyor.
  - Görünüm düzeltmesi başladı (hata-50): yasaklı tarlada hiçbir ekim «serbest» yazmayacak. Kurala dokunulmadı; kural değişikliği mühendisin cevabından sonra ayrı yapılır.
- **Yasak satırının dili izin gibi okunabiliyor.** «Επανείσοδος έως Σάβ 09:00» yazıyor. İşçi ekranı ise açıkça «Μην μπείτε στο χωράφι μέχρι…» diyor. Aynı an üç farklı biçimde yazılıyor: «έως», «μετά τις», «από».
- **Süresi bilinmeyen yasak yalnız ilaçlama günü görünüyor.** Ertesi gün Ράχη ve Ανατολικό için hiç satır çıkmıyor; oysa uygulama işçinin «bitti» demesini engelliyor.
- **İşçi ekranında yasak bloğu yalnız «İşler» sekmesinde var.** «Hasat» sekmesinde yok.
- **İmzasız etiketlerde doz kopyalama düğmesi var.** «Ίδια με την ετικέτα» düğmesi imzasız etikette de, «ΑΠΟΚΛΕΙΣΜΕΝΟ» yazan etikette de çıkıyor (düzeltme sırada: hata-53).
- **Kayıt defteri bilinmeyen bekleme süresini boş hücre olarak basıyor.** Denetçi bunu «yasak yok» diye okuyabilir.
- **İyi olanlar:** Eksik hava verisi «—» olarak, bilinmeyen bekleme «άγνωστο» olarak görünüyor. İmzasız eşikle «ilaçlayabilirsin» kararı verilmiyor. Bunlar doğru.

### 2.7 Çevrimdışı çalışma ve kayıtların korunması (kalite bakışı)

**Çalışanlar:**
- Uygulama bir kez açıldıktan sonra sinyalsiz de açılıyor; bütün sekmeler ve formlar geliyor.
- Sinyalsiz yazılan kayıtlar sayfa yenilense de, tarayıcı kapanıp açılsa da kalıyor.
- Sinyal gelince kayıtlar sırayla ve **bir kez** gidiyor. Çift dokunuş tek kayıt yazıyor.
- Demo verisi gerçek çiftliğe hiç karışmıyor.

**Sorunlar:**
- **Veri kaybı:** İki telefon aynı tarlayı sinyalsiz düzenlerse, birinin değişikliği ve değişiklik geçmişi sessizce kayboluyor. Ekranda «eşitleme çalışıyor» yazmaya devam ediyor (ev-38, tarayıcıda yeniden üretildi; sunucu değişikliği gerekiyor).
- **Yedek:** İndirme başlar başlamaz «yedek alındı» sayılıyor. iPhone'da kaydetme iptal edilse bile hatırlatma 7 gün kalkıyor (hata-52).
- **Telefonun veriyi kalıcı tutup tutmadığı:** Bu bilgi yalnız yedek sayfasında görünüyor.
- **Bekleyen kayıt sayısı:** 5 işlemden sonra «9 μη συγχρονισμένα» yazıyor, çünkü kayıtları değil teknik adımları sayıyor. Sözcük de anlaşılması zor bir terim.
- **«Gönderildi» işareti:** Hasat, iş ve sipariş satırlarında yok.
- **Hata sonrası:** Yeniden deneme 60 saniye bekliyor.
- **Çevrimdışı çipi:** «Σήμερα» başlığını örtüyor (hata-57).

### 2.8 Dil

70 metinden 43'ünde bir sorun işaretlendi. Bunların 30'u «aynı şeye farklı ad» ya da «iki şeye aynı ad» türünden.

- **Türkçe «Kasa»:** hem para defteri hem κλούβα anlamında kullanılıyor.
- **«Φόρτωση»:** hem dosya yükleme hem kamyon yükleme anlamında.
- **«Αποθήκη»:** hem hasat deposu hem ilaç rafı anlamında.
- **«Ανάθεση εργασίας»:** ad «iş ver» diyor, ama form yalnız ilaçlama planlıyor.
- **«Φορτώθηκε»:** bir düğme, ama bir durum gibi okunuyor.
- **«Συμπληρώστε ό,τι λείπει…» uyarısı:** doldurulmuş alanları da eksik diye sayıyor.

(Bölüm 5'te en kötü 15 metnin üç dilde yeni hali var.)

### 2.9 Hız

Ölçüm Chromium'da, 4 kat yavaşlatılmış işlemci ve yavaş 3G ile yapıldı:
- İlk kurulumda Bugün ekranı **2,95 sn**'de geliyor. Sonraki açılışlarda **0,65 sn**.
- İlk kurulumda harita kütüphanesi de iniyor: toplam ~761 KB, bunun 263 KB'ı harita.
- Bugün ekranı her kayıttan sonra ~20 okumayı baştan yapıyor. Hesabın %65'i, tek bir sayı satırı için bütün ilaçlama defterini yeniden kurmaya gidiyor.
- Bugün için hız darboğaz değil; veri büyüdükçe olacak.

### 2.10 Geliştirme süreci

- **Hacim:** 17 Kasım – 1 Aralık arasında **874 PR** birleşti.
- **İkinci hafta:** PR'ların **%51**'i kayıt/belge. Özellik PR'ları 237'den 77'ye düştü, düzeltmeler 24'ten 52'ye çıktı.
- **Bugün ekranı:** Bu dosya ~15 günde **72 kez** değişti. Aynı «üstüne binme» hatası 8 kez açıldı.
- **Aralıklı düşen testler:** 17 PR yalnız bunları düzeltmek için açıldı. Son 30 CI koşusunda 21 farklı test 33 kez bir kez düşüp tekrarında geçti.
- **Sana bekleyen kararlar:** 78. Bunların ~19'u zaten cevaplanmış, ~16'sı metin onayı, ~16'sı iç soru. Gerçek ürün sorusu ~8 tane.
- **Gerçek kullanım ölçülmüyor:** Canlı eşitleme kapalı, gerçek 2026 ilaçlamaları henüz girilmedi.

**Sonuç:** Süreç çok iş üretiyor, ama bu işin ne kadarının çiftçinin zamanını azalttığını ölçmüyor.

## 3. Altı bakış açısının buluştuğu yerler

| Konu | UX | Ürün | Çiftçi | Ziraat | Yazılım | Kalite |
|---|---|---|---|---|---|---|
| Sipariş açığı ve işler ilk ekranda yok | ✓ | ✓ | ✓ | (bekleyenler de) | ✓ | |
| İki farklı «eksik» sayısı | ✓ | ✓ | ✓ | | ✓ (kanıtlandı) | |
| Kayıt onayı ekran dışında | ✓ | ✓ | ✓ | | | |
| İşçiye ilaçlama dışı iş verilemiyor | | ✓ | ✓ | | ✓ | |
| Yükleme 12:00'de kapanıyor, teslim yok | | ✓ | ✓ | | ✓ | |
| REI'li tarlada «serbest» | | | ✓ | ✓ (en önemli) | ✓ | |
| Çakışan sözcükler | ✓ | ✓ | ✓ | ✓ (REI dili) | | ✓ (çip dili) |
| Veri kaybı / yedek | | | | | ✓ | ✓ |

**Ayrıldıkları yer:** Yazılım ve kalite, sunucu tarafındaki boşlukların (teslimat kaydı, hasat düzeltme, iki telefon) kalıcı çözümünü öne alıyor. Ürün ve çiftçi bakışı ise önce var olan ekranları birbirine bağlamayı öne alıyor. Önerim ikisini sıraya koymak: önce bağlamak (ucuz, sunucu değişikliği yok), sonra sunucu.

## 4. Öncelikli geliştirme listesi

Maliyet: **K** = tek küçük PR · **O** = 2–3 PR · **B** = 4+ PR ya da senin yüklediğin sunucu (SQL) değişikliği.

Başarı ölçütleri izleme gerektirmez, çünkü uygulamada izleme yok. Ölçüt ya testlerde sayılan dokunma/kaydırma bütçesi, ya seninle telefonda kronometreli deneme, ya da senin kendi sayımın.

### Dalga 1 — 15 Aralık dondurmasından önce (küçük, sunucu değişikliği yok)

| # | İş | Sana faydası (ölçülü) | Maliyet | Risk | Başarı ölçütü | İş no |
|---|---|---|---|---|---|---|
| 1 | REI'li tarlada hiçbir ekim «serbest» yazmasın | Aynı ekranda iki ters cevap biter | K | Kural değişmez; yalnız görünüm | Demo 12:30'da REI satırı olan tarlada «ελεύθερη» 0 | hata-50 (başladı) |
| 2 | Kayıt onayı görünür olsun (sahip + işçi) | Onay −991 / −691 px'ten ekrana; çift kayıt riski biter | K | Yok | Test: kayıttan sonra onay 375×812 içinde | hata-51 |
| 3 | Görev ölçüm bütçeleri + aylık 20 dk telefon oturumu | Her işin önce/sonrası ölçülür, kazanç geri kaçmaz | O | Yalnız test ekler | 7 görevin bütçe dosyası yeşil; ilk oturum 7 Ara haftası | yeni (tp-9, ev-53 içine) |
| 4 | Bugün ilk ekran sözleşmesi: güvenlik satırları + bekleyen/bilinmeyen sayısı + sipariş açığı + ilk geciken iş ilk 755 px'te | Sipariş açığı y 1.138 → ilk ekran; tehlike kontrolü 4 kaydırma → 0 | O | Güvenlik satırları asla aşağı inmez (test) | Test: bu satırların hepsi ≤ 755 px | dv-29 + seçeceğin tasarım |
| 5 | Tek «eksik kasa» hesabı (pano = ürün sayfası = Bugün) | «20 eksik / karşılanıyor» çelişkisi biter | O | Bekleyen/bilinmeyen asla arz sayılmaz | Test: üç yerde aynı sayı, her ürün ve gün | yeni — **senin kararın gerekli (K3)** |
| 6 | Yasak satırı yasak gibi okunsun, tek ifade | «έως» yanlış okunmaz | K | Metin, Yunanca sözlüğe uyar; sen onaylarsın | Sen ve bir işçi sesli okuyunca «Cmt 09:00'a kadar girme» | ev-47 devamı |
| 7 | Bilinmeyen REI her gün görünsün; işçi hasat sekmesinde de yasak bloğu | Ράχη/Ανατολικό «yok» yerine 1 satır | K | Alarm yorgunluğu, mühendise soru | Test: işçi hasat sekmesinde Πευκάκια satırı | dv-22'den parça |
| 8 | Hata paketi: müşteri sayfası/çift kart, yanlış eksik-alan uyarısı, «Αναλυτικά (2)», çip taşması, Demo 07:00 | Çelişen ekranlar biter | K (her biri) | Yok | Her biri kırmızı testle | hata-53…59 |
| 9 | Yedek gerçekten kaydedilince «alındı» sayılsın | Kaydedilmemiş yedek için hatırlatma susmaz | K | Yok | Test: iptal edilen kaydetme hatırlatmayı silmez | hata-52 |

### Dalga 2 — var olan ekranları birbirine bağlamak

| # | İş | Sana faydası | Maliyet | Risk | Başarı ölçütü | İş no |
|---|---|---|---|---|---|---|
| 10 | Sabah kesim listesi: Κοπή bloğunda ürün başına «λείπουν N»; serbest satırda «Κοπή» düğmesi (form o ekimle açılır); «işçilere kopyala» metni (müşterisiz, fiyatsız) | Müşteri başına açık için 2 yer ve 1.798 px → tek blok. Hasat 6 → 5 dokunma. İşçiye kesim listesi: bugün imkânsız → 2 dokunma | O | Bekleyen ve bilinmeyen ekime asla düğme ya da sayı yok. İşçi müşteri görmez | Bütçe: açık ≤ 1 dokunma / 400 px; senin «Κλούβες'ten kopyaladığım sabah» sayın | ar-1a, dv-24, ar-1b |
| 11 | Yükleme döngüsü: müşteri kartında «Φορτώθηκε», 12:00 sonrası da çalışsın; kart «yüklendi» göstersin; sunucuya «gönderildi» yazılsın | 12:30'da bugünün yüklemesi: imkânsız → müşteri başına 1 dokunma | O | Yükleme ekleme-kaydı + geri al. İşaretlenmemiş yükleme açığı küçük göstermesin: «işaretlenmemiş N» | Test: 12:30'da ≤ 4 dokunma; pano = sayfa | yeni |
| 12 | İşçiye her iş: günlük nota işçi ve tarla çipleri | Çapa işi: imkânsız → ≤ 4 dokunma, ~10 harf | K | Not denetim kaydı değildir; ekran bunu söyler | Bütçe O5 | yeni (gerekirse sonra gerçek iş türü, SQL) |
| 13 | Sipariş girişi kısalsın: «Νέα παραγγελία» üstte, müşterinin olağan ürünleri önce | Sipariş: 6 dokunma, 2.214 px, 4 ekran → ≤ 5 dokunma, 400 px, 3 ekran | K–O | Demo/gerçek ayrımı | Bütçe O7 | yeni — **K2'ye bağlı** |
| 14 | Dil: çakışan sözcükler + en kötü 15 metin (el/tr/en) | Yanlış okuma azalır | K | Güvenlik metinleri en son, mühendisle | Sen 10 ekranı sesli okursun, «ben böyle demem» sayısı düşer | dl-1 devamı, dt-2 |
| 15 | Eşitleme çipi kayıt saysın, sade sözle; hasat/iş/sipariş satırında «gönderildi» işareti; hata sonrası 5–15–30 sn | «Gitti mi?» sorusu biter | K–O | Yok | Test: 5 işlem = «5 kayıt bekliyor» | yeni |
| 16 | İlaçlama formunda o ürünün yarınki siparişi + imzalı PHI kesim tarihi (ya da «άγνωστο») | Yanlış zamanda ilaçlama riski azalır | K–O | Yalnız bilgi; eşik ya da varsayılan yok | Demo'da satır görünür | tp-7, ev-41 |

### Dalga 3 — sunucu değişikliği ya da senin kararın gerekenler

| # | İş | Neden | Maliyet | Not |
|---|---|---|---|---|
| 17 | İki telefon aynı kayıt → kayıp olmasın | Veri kaybı (yeniden üretildi) | B (SQL, sen yüklersin) | ev-38 sırada kalıyor |
| 18 | Hasat düzeltme (ekleme satırıyla) + sahip formunda varış yeri zorunlu | Yanlış «30» sonsuza kalmasın | B (SQL) | yeni |
| 19 | Satış yüklemeden dolsun + müşteri hesap özeti | Üçüncü kez yazma biter | O | ar-5a/5b, ev-49 (11'den sonra) |
| 20 | Κλούβες siparişleri sunucuya, «hazır» işaretleri korunsun | İkinci telefon / kayıp telefon | B (SQL) | **K2'ye bağlı** |
| 21 | REI kapsamı kuralı (bütün tarla mı) | Güvenlik | O (SQL) | **K5: mühendisin cevabı** — ev-37 |

**Bekletmede kalsın ya da çıkarılsın (ürün bakışının önerisi):**
- **Bekletmede kalsın:**
  - Çiftçi zincirinden uzak görünüm işleri: dv-23, dt-9, dv-26, dv-27, dv-28, dv-33, dv-34, dv-17.
  - Sekme yeniden düzeni dv-36: sekmelerin sorun olduğuna dair kanıt yok, yeniden öğrenmek de sana maliyet.
  - Yeni özellikler: ar-3*, ar-4*.
- **Çıkarılsın:**
  - dv-11b: tek menü satırı için ~45 test dosyasını değiştiriyor.
  - ev-52.
  - ar-9a.

## 5. Alternatif Bugün ekranı tasarımları

![Şimdiki ekran ve üç alternatif](pe-2026-12/img/compare.png)

Üç tasarım da aynı veriyi kullanır; yeni özellik yoktur. Üçünde de şunlar aynı:

- **Hava** dört kutu + 5 gün yerine tek satır: «3–17 °C · άνεμος 6, ριπές 14 km/h · 0 mm ›». Dokununca bugünkü hava sayfası açılır.
- **Ekleme düğmeleri** tek sıra: «Καταγραφή ψεκασμού | Καταγραφή συγκομιδής | +». Yüzen yuvarlak «+» satırların üstüne binmez. Sıra ekrandan çıkınca alt çubuğun üstüne yapışık bir şerit olur.
- **«Serbest» listesi** sıkışık iki satırlı satırlar olur. Başlık zaten «Χωρίς αναμονή» dediği için her satırdaki «ελεύθερη» etiketi kalkar.
- **6 bekleyen/bilinmeyen kart** tek sayı satırına iner; dokununca bugünkü kesim sayfası açılır.
- **İlaçlama kaydı satırı** sayfanın altına iner ama Bugün'de kalır.
- **Güvenlik:** yasak (REI) satırları kırmızı ve kilitli kalır, sayısı sınırlanmaz. Bilinmeyen bekleme kesik kenar ve «?» ile ayrı görünür; ikinci bilinmeyen (Πράσο · Ανατολικό) de ilk ekrana gelir.

**Bugün ekranının ilk görünen kısmında ne var:**

| İlk ekranda | Şimdi | A | B (sabah) | C |
|---|---|---|---|---|
| Yasak satırı (Πευκάκια) | ✓ | ✓ | ✓ | ✓ |
| Bilinmeyen bekleme: Ράχη / Ανατολικό | 1 / 2 | 2 / 2 | 2 / 2 | 2 / 2 |
| Bekleyen sayısı | — | ✓ | ✓ | ✓ |
| Sipariş açığı (48 kasa) | — | ✓ | ✓ + ürün çipleri | ✓ + ürünler |
| İlk geciken iş | — | ✓ | ✓ | ✓ |
| Hava | 4 kutu + 5 gün | satır | satır | satır |
| Sayfa boyu | 2.080 px | ~1.750 px | ~1.750 px | ~1.775 px |

### A — «Şimdi beni bekleyen» (tek öncelik listesi)

![A](pe-2026-12/img/A.png)

En üstte tek bir kart var. İçine yalnız dolu olanlar şu sabit sırayla girer: yasaklar → bilinmeyen beklemeler (en çok 3, fazlası «+N») → bekleyen sayısı → sipariş açığı → geciken işler (ilki ikinci satırda).
- **Artısı:** Tek bakış «beni ne bekliyor»u söyler. Sakin bir günde kart küçülür ve kesim listesi yukarı çıkar.
- **Eksisi:** Her gün boyu değişir, hiçbir şeyin sabit yeri yoktur. Kırmızı yasak satırı ile sarı iş satırı aynı listede durur, bu yüzden kırmızı «sıradan bir satır» gibi görünebilir. Liste boşken bunun «güvenli» diye okunmaması için ayrı bir cümle gerekir.

### B — «Sabah / öğleden sonra»

![B sabah](pe-2026-12/img/B-morning.png) ![B öğleden sonra](pe-2026-12/img/B-afternoon.png)

Panodaki mevcut 12:00 geçişini kullanır.
- **Sabah:** Önce koşullar (yasak, bilinmeyen, sayılar, hava). Sonra «Bugün çıkanlar» kartı: «48 kasa eksik» ve en büyük üç eksik ürün çip olarak; çipe dokununca «Φορτώθηκε» sayfası açılır, yükleme 3 dokunuşa iner. Sonra geciken işler.
- **Öğleden sonra:** Koşullar → ekleme sırası en üstte → yarının açığı → «Τι έγινε σήμερα» (kesim yazmayı hatırlatır).
- **Artısı:** Günün iki yarısına uyar: sabah sevkiyat, öğleden sonra kayıt.
- **Eksisi:** Sayfa 12:00'de kendini yeniden dizer; 11:55'te baktığın şey 12:05'te yer değiştirmiş olur. 12:00 panonun kuralı, senin günün olmayabilir (K3). İki ayrı düzen olduğu için test ve kontrol iki katına çıkar.

### C — «Üç sabit bölge»: Koşullar · Siparişler · İşler (önerilen)

![C](pe-2026-12/img/C.png)

Üç kart her gün aynı yerde durur:
1. **Συνθήκες:** hava satırı, yasaklar (sınırsız), bilinmeyen beklemeler (en çok 3), «5 χωρίς αναμονή · 4 σε αναμονή ›» ve «olgun olup olmadıklarını bilmiyoruz» notu.
2. **Παραγγελίες:** büyük sayı «48», altında «κλούβες λείπουν για αύριο ›», altında «Σπανάκι 20 · Μαϊντανός 14 · +3».
3. **Δουλειές:** büyük sayı «2», altında «καθυστερούν · αύριο 2 ›», altında ilk iş.

Bir bölge boşsa kaybolmaz, dürüst bir cümle yazar (ör. «Για αύριο οι παραγγελίες καλύπτονται»). «Güvenli» sözcüğü asla kullanılmaz.
- **Artısı:** Her şeyin sabit yeri olduğu için alışkanlık olur ve güneşte tek elle bakılır. Üç bölge, senin istediğin üç şeye (güvenlik, sipariş açığı, öncelikli iş) bire bir denk gelir.
- **Eksisi:** Sakin bir günde de ~580 px yer kaplar. Büyük sayı etiketi olmadan okunabilir; bu yüzden etiket hep yanında durur. İlk serbest satır bir kaydırma uzakta kalır; sayı ve not ise ilk ekranda.

**Önerim: C.** Senin üç isteğinin her birine sabit bir yer veriyor. A da aynı bilgileri ilk ekrana getiriyor ama yerleri her gün değişiyor; tek elle ve güneşte bakan biri için sabit yer daha önemli. B ise 12:00'nin senin günün olduğunu bilmeden sayfayı yer değiştiriyor.

**Nasıl karar verelim:** A ve C'yi önizleme olarak telefonuna hazırlarız. Üç sabah, kronometreyle şu üç soruyu cevaplarsın: «Nereye kimse girmesin? Kaç kasa eksik? Kim gecikti?» Hangisi daha hızlı ve hatasızsa o kalır.

### Dil: en kötü metinlerden örnekler

En kötü 15 metnin üç dilde yeni hali arşivdeki `ux.md` Ek A'da. «NC» işaretli Yunanca öneriler önce Yunanca bilen birinin kontrolünden geçecek. Güvenlik metinleri anlamını korur ve ziraat kontrolünden geçer. Birkaç örnek:

| Yer | Şimdi (el / tr) | Öneri (el / tr) | Neden |
|---|---|---|---|
| Yasak satırı | «Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00» / «Tarlaya giriş: 21 Kas Cmt, 09:00 sonrası» | «Πευκάκια: μην μπείτε πριν από Σάβ 21 Νοε, 09:00» / «Πευκάκια: tarlaya girmeyin · giriş 21 Kas Cmt, 09:00 sonrası» | «έως» = «-e kadar serbest» diye okunabilir |
| Bekleyen katlaması | «6 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» | «4 σε αναμονή · 2 με άγνωστη αναμονή» | iki sayı, daha kısa |
| İlaçlama düğmesi | «Νέος ψεκασμός» / «Yeni ilaçlama» | «Καταγραφή ψεκασμού» / «İlaçlama kaydet» | hasat düğmesinin eşi; «yeni» planlamak gibi okunuyor |
| İş ver düğmesi | «+ Ανάθεση» / «+ Ata» | «+ Ανάθεση ψεκασμού» / «+ İlaçlama ata» | form yalnız ilaçlama planlıyor |
| Eksik alan uyarısı | «Συμπληρώστε ό,τι λείπει: φυτείες, προϊόν, εργάτη, ημερομηνία, δόση και μονάδα.» | «Συμπληρώστε: δόση, μονάδα δόσης.» / «Eksik: doz, doz birimi.» | yalnız gerçekten eksik olanı say |
| Para | tr «Kasa» | tr «Gelir–gider» | tr «kasa» her yerde κλούβα demek |

## 6. Süreç değişikliği önerisi

Bunlar takım kurallarını (`kurallar.md`) ve gece koşusu yönergesini değiştirir. **Senin onayın olmadan uygulanmaz.**

| Değişiklik | Beklenen etki | Nasıl kontrol edilir |
|---|---|---|
| Her iş hangi çiftçi görevine hizmet ettiğini, ölçülmüş «önce» değerini ve «sonra» hedefini yazar; yazmayan iş alınmaz | Çiftçiye faydası olmayan iş yapılmaz | Birleşen hata dışı PR'larda görev no oranı %100 |
| Kullanılabilirlik kapısı: zincir bütçeleri tutana kadar yeni ekran yok | Önce var olan bağlanır | Program boyunca yeni ekran = 0 |
| Aynı anda en çok 2 iş, bir seferde bir ekran; Bugün değişiklikleri haftada bir önizleme paketi | Aynı dosyada 72 değişiklik biter | Bugün dosyası haftada ≤ 10 değişiklik |
| Sana haftada bir, en çok 5 soruluk Türkçe karar listesi; cevaplananlar aynı gün silinir; iç sorular takımda çözülür | Senin yükün azalır | Bekleyen karar 78 → ≤ 10 |
| Günde bir kayıt PR'ı | İnceleme ve CI yükü azalır | Haftada ≤ 7 kayıt PR'ı (şimdi 117) |
| Aralıklı düşen testler tek tek değil, ortak bekleme yardımcısıyla toptan; gevşetme yok | Kırmızı ana dal azalır | Haftada ≤ 1 test-yarışı işi |

## 7. Senden gereken kararlar

1. **K1 — Ana ekran:** A, B ya da C (bölüm 5). Önerim: **C**. Önce A ve C'yi önizleme olarak telefonuna koyup üç sabah kronometreyle deneyelim.
2. **K2 — Siparişler:** Günlük siparişleri bugün nereye yazıyorsun: Κλούβες'e mi, Aloni «Πελάτες»e mi, ikisine birden mi? (13 ve 20 buna bağlı.)
3. **K3 — Depo ve yükleme:**
   - Depodaki kasalar yarının siparişinden düşülsün mü?
   - Son kamyon kaçta çıkıyor? Bugün/yarın geçişi için 12:00 doğru mu?
   - Yüklemeden sonra bir şey yazmak istiyor musun (teslim edildi, geri gelen kasa, reddedilen)?
4. **K4 — İşçi işleri:**
   - İlaçlama ve kesim dışında işçilere hangi işleri veriyorsun (çapa, temizlik, sulama…), ne sıklıkla?
   - İşçi bunları «bitti» diye işaretlemeli mi?
5. **K5 — Ziraat mühendisine sor:**
   - Bir ekim ilaçlanınca yeniden giriş yasağı bütün tarlayı mı kapatır, yoksa yalnız ilaçlanan şeridi mi (artı sürüklenme payı)?
   - Koruyucu ekipmanla girmek hiç serbest mi?
   - Süresi bilinmeyen yasakta işçi ne kadar girmesin?
   - Kayıt defterinde bilinmeyen süre «λείπει» diye mi yazılsın?
6. **K6 — Süreç:** Bölüm 6'daki değişiklikleri onaylıyor musun? Hepsi mi, bir kısmı mı?
7. **K7 — Liste:** Dalga 1 hemen başlasın mı? Bekletme, sen Dalga 2'yi onaylayana kadar sürer.

## 8. Değişmeyecekler

- **Hasat ve yasak kontrolleri:**
  - PHI/REI kilitleri ve «bilinmiyor = kapalı» kuralı değişmez.
  - Hasat kontrolü hem telefonda hem sunucuda kalır.
- **Etiket ve eşikler:**
  - Doz, PHI/REI ve etiket bilgisi asla uydurulmaz.
  - İmzasız eşik karar vermez ve bildirim göndermez.
  - Hava sayısal kalır; «ilaçlayabilirsin» kararı verilmez.
- **Kayıtlar:**
  - İlaçlama, hasat ve depo kayıtları yalnız eklenir; düzeltme ek satırla yapılır.
  - Kayıt defteri «ΠΡΟΣΧΕΔΙΟ» ve imza satırıyla kalır.
- **Kişiler ve veri:**
  - İşçi müşteri, fiyat ya da sipariş görmez.
  - Demo verisi gerçek çiftliğe karışmaz.
  - Uygulamada izleme yok.
- **Görünüm:** Tasarım kimliği, beş sekme ve renkler (kırmızı = yasak, sarı = bilinmeyen) kalır.
- **Çalışma şekli:**
  - Testler gevşetilmez.
  - Üretime (canlı sunucuya) doğrudan dokunulmaz.
  - 15 Aralık – 5 Ocak dondurması geçerli.

## 9. ChatGPT denetimiyle karşılaştırma

Gönderdiğin ChatGPT denetimi (`docs/urun/2026-12-01-chatgpt-urun-denetimi.md`) kaynak koduna ve ekran görüntülerine bakarak yazılmış; uygulamayı tıklayarak denememiş. Bizim ölçümlerimiz onun çoğu tespitini doğruluyor. Aşağıda denetimin istediği gibi 16 görevi mevcut durumla eşleştirdim.

| Denetimin görevi | Durum | Kanıt / not |
|---|---|---|
| 1. Bugün bilgi hiyerarşisi | kısmen | Güvenlik üstte; sipariş açığı ve işler ilk ekranda yok (2.1). Bölüm 5'teki A/B/C. |
| 2. İş kartlarına doğrudan eylem | kısmen | İşçide «Έγινε» var; sahip satırından hasat yok (Dalga 2 #10, dv-24). |
| 3. Yunanca metni gerçek çiftçilerle sına | eksik | Sesli okuma denemesi (Dalga 1 #6, Dalga 2 #14). |
| 4. Hasat kaydı süresini ölç | yapıldı (tahmin) | 6 dokunma, ~12 sn. Kronometreli ölçüm seninle (Dalga 1 #3). |
| 5. Sipariş ↔ hasat ihtiyacı | riskli | İki ayrı «eksik» hesabı (2.5). Önce tek sayı (Dalga 1 #5). |
| 6. İş atama ↔ hasat kaydı | eksik | İş yalnız ilaçlama; hasat işe bağlanmıyor (2.4). |
| 7. Depo ↔ sevkiyat tutarlılığı | riskli | Yükleme yalnız telefonda, 12:00'de kapanıyor, teslim yok (Dalga 2 #11). |
| 8. Çevrimdışı ve eşitleme testleri | yapıldı | Tek telefonda kayıp yok; iki telefonda kayıp var (ev-38), yedek hatası (hata-52). |
| 9. Ekim yaşam döngüsü / olgunluk | kısmen | Ekim durumu ve tarla zaman çizelgesi var. Olgunluk verisi yok, uydurulmamalı. **Ertele** (yeni özellik). |
| 10. Fotoğraflı tarla günlüğü | kısmen mevcut | Gözlem ve analizlerde fotoğraf var. Yeniden yazılmamalı; önce kullanılabilirliği ölçülmeli. |
| 11. Sulama geçmişi | kısmen mevcut | Sulama/gübre kaydı ve tarlada «kaydedilen su» var (sunucuya 0042'den sonra). **Ertele**. |
| 12. Elektronik ilaçlama kayıtları | kısmen | Kayıt defteri + dışa aktarma var. Demo'da 10 kaydın eksiği var; BBCH formda isteğe bağlı ama defterde eksik sayılıyor. Mevzuat mühendisle doğrulanmalı. 15 Aralık dondurması bu işe açık. |
| 13. Ürün bazlı kârlılık | eksik | Ταμείο kişisel defter, müşteri yok. **Ertele**: önce satış yüklemeden dolsun (Dalga 3 #19). |
| 14. Sesli veri girişi | eksik | **Ertele.** Yapılırsa yalnız taslak olur, sen onaylamadan yazılmaz. |
| 15. 5–10 çiftçiyle pilot | ertelenmeli | Önce senin gerçek kullanımın: canlı eşitleme kapalı, gerçek ilaçlamalar henüz girilmedi. |
| 16. Kurulum ve eğitim | kısmen | Kurulum kartı ve tanıtım var. «İşçinin ilk günü» belgesi bekletmede (tp-10). |

**Uyuştuğumuz yerler:**
- Sorun özellik azlığı değil, bağlantı eksikliği.
- Kayıt yok = sıfır değil.
- Yapay zekâ doz, ürün ya da güvenlik kararı vermez.
- Rol kontrolü sunucuda da denetlenmeli (RLS testleri var).
- Testlerin çokluğu ürün başarısı değildir.

**Ayrıldığımız yer (güvenlik):** Denetimin Bugün maketinde güvenlik «[!] Dikkat gerektiren 2 tarla ›» satırının arkasına, yani bir dokunuşun arkasına konmuş. Ziraat bakışına göre yasak satırları hiçbir zaman bir dokunuşun arkasına girmemeli. Bu yüzden A/B/C'nin üçünde de yasaklar ilk ekranda tek tek duruyor. Maketteki «72/120 kasa» ilerleme çubuğu da ancak «eksik kasa» tek hesaba indikten sonra doğru olur (K3). Maketteki «Sulama kontrolü» işi de bugün atanamıyor (K4).

**Denetimin hedefleri ve bugünkü ölçümler:**

| Hedef | Bugün (ölçüm / tahmin) | Ne gerekiyor |
|---|---|---|
| Sabah durumu 5 sn | Sipariş açığı ve işler için ~705 px kaydırma | Tasarım C: 0 kaydırma |
| Hasat kaydı 10–15 sn | ~12 sn (tahmin), ama onay görünmüyor | hata-51; kronometreli ölçüm |
| İşçiye iş 15 sn | İlaçlama dışı imkânsız | Dalga 2 #12 |
| Tarla durumu 2 dokunuş | 1–2 dokunuş ✓ | — |
| Sipariş açığı 5 sn | ~6 sn ama müşteri başına yok ve iki cevap | Dalga 1 #4–5 |
| Kesintide veri kaybı %0 | Tek telefon %0 ✓; iki telefonda kayıp | ev-38 (sunucu, sen yüklersin) |
| Kritik güvenlik senaryoları %100 | REI'li tarlada «serbest» görünümü | hata-50 (başladı) |

**Kaynak dağılımı:** Denetim %40 kullanım, %30 bağlantı, %20 güvenilirlik, %10 yeni özellik öneriyor. Bu programda yeni özellik payı, Dalga 1 ve 2 bitene kadar **%0** olsun derim. Mevzuat gerektiren kayıt defteri işi bunun dışında tutulur.
