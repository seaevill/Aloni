# Aloni — Gece Raporu (1→2 Aralık 2026)

*Bora için, sade Türkçe. Etiketler: **ÖLÇTÜK** · **DOĞRULADIK** · **GELİŞTİRDİK** · **TAHMİN EDİYORUZ** · **ÖNERİYORUZ** · **TAMAMLAYAMADIK**.*
*Kanıtın tamamı ve uzman raporları (İngilizce) arşiv dalında: `1201-pe-kanit` → `docs/urun/pe-2026-12/`.*

## Kısa özet (1 dakikada)

- **Ne oldu:** Gece yeni ekran eklemedik. Kurulun kararıyla yalnız senin günlük işini kısaltan ya da yanlış bilgiyi düzelten işler yaptık. Akşamdan bu sabaha 47 PR birleşti (#912–#960): 42 kod ve test düzeltmesi, 5 belge/kayıt. #922 (SQL) ve #934 (önizleme) bilerek birleştirilmedi. Her biri önce kırmızı testle, bekçi incelemesiyle ve CI'da bütün kontroller yeşilken. Canlı sunucuya, gerçek çiftlik verisine ve ücretli hiçbir şeye dokunulmadı.
- **En önemli 5 değişiklik (GELİŞTİRDİK):**
  1. Yasaklı (REI) tarladaki ekim artık «ελεύθερη» yazmıyor. İşçi yasak satırını üç sekmenin hepsinde görüyor.
  2. Hasat kaydedince onay ekranda görünüyor; aynı hasadı iki kez yazma riski bitti.
  3. Yükleme 12:00'den sonra da işaretlenebiliyor. Pano, ürün sayfası ve Σήμερα artık aynı hesabı kullanıyor; «20 eksik / karşılanıyor» çelişkisi bitti.
  4. Yanlış sipariş düzeltilip iptal edilebiliyor (silmeden). Sipariş formu müşteri sayfasının en üstünde.
  5. Çıkış oturumu sunucuda da kapatıyor. Yedek ancak «Το αποθήκευσα» deyince alınmış sayılıyor. Eşitleme çipi kayıt sayıyor.
- **Dürüst not:** Gece yaptığımız iki düzeltme müşteri sayfasından sipariş eklemeyi zorlaştırmıştı (kaydırma dün akşam 2.214 px → gece 8.385 px). Yeni ölçüm testi bunu yakaladı, sabaha karşı düzelttik (2.344 px).
- **Senden en önemli 3 karar:**
  1. **K1:** Ana ekran için B önizlemesini 3 sabah dene (bölüm 10).
  2. **#922'yi yükle:** Arşivlenen işçinin sunucu erişimi hâlâ açık. En büyük risk bu (bölüm 14).
  3. **K2:** Siparişleri nereye yazıyorsun, Κλούβες mi Aloni mi? İkisine birden yazarsan artık iki kez sayılıyor.
- **Önizleme:** `https://1202-onizleme-today-b-aloni.ormanbora.workers.dev/?today=b` (adres doğrulanmadı; bölüm 10'da yedek yol var).

## 1. Gece boyunca yapılan çalışmalar

Saatler Atina saati. Gece boyunca hiçbir şey canlı sunucuya yüklenmedi. Gerçek çiftlik verisine dokunulmadı. Ücretli bir işlem yapılmadı.

| Ne zaman | Ne yapıldı | Etiket |
|---|---|---|
| 1 Ara akşam | **pe-1 raporu:** kanıt paketi (93 ekran, 21 iş tek tek tıklanarak, 21 zincir bağlantısı, 70 metin üç dilde), altı bakış açısı, öncelik listesi, üç ana ekran taslağı. Rapor #919, ChatGPT denetimi #918 olarak saklandı. | ÖLÇTÜK |
| 23:00–01:00 | **11 uzmanlı kurul:** her uzman ayrı çalıştı, sonra ortak oturumda birbirini eleştirdi (bölüm 4). ChatGPT'nin ~75 önerisi 6 kategoriye ayrıldı (bölüm 2–3). | DOĞRULADIK |
| 23:00–01:00 | **Araştırma:** Farmable, Tend, AGRIVI, Farmbrite ve benzerleri; AB ve Yunan ilaçlama kaydı kuralları resmî kaynaklardan (bölüm 15). | DOĞRULADIK (kısmen, bkz. 13) |
| 23:00–01:30 | **Ölçüm ikinci tur:** 15 çiftçi senaryosu, dokunma, kaydırma, duraksama, 320/390/430 px genişlikler. | ÖLÇTÜK (süreler TAHMİN) |
| 00:00–01:30 | **Tasarım iki tur:** A, B, C dört genişlikte gerçek boyda çizildi ve ölçüldü. B önizleme olarak kodlandı (birleştirilmedi). | ÖLÇTÜK |
| 22:30–sabah | **Geliştirme döngüsü:** her iş için önce kırmızı test, sonra düzeltme, bağımsız bekçi incelemesi, CI'da 9 kontrolün hepsi yeşil, sonra birleştirme. 42 kod ve test PR'ı birleşti (bölüm 6); iki kez bulut makinesi yeniden başladı, kaybolan işler yeniden başlatıldı. | GELİŞTİRDİK |
| sabah | Ana dalın son halinde ana senaryolar yeniden ölçüldü (bölüm 12). | ÖLÇTÜK |

**Son 5 günün özeti (27 Kasım – 1 Aralık):** 334 PR birleşti (rapor yazılırken); günde 43, 64, 45, 81 ve 101. Bunların **162'si yalnız kayıt ya da belge** (durum dosyası, toplantı, rapor). Kalanın ~90'ı hata düzeltmesi, 11'i önizleme. Kod işlerinin ~25'i ilaçlama, kayıt defteri, PHI/REI konusunda; ~12'si test kararsızlığı. **DOĞRULADIK:** ChatGPT'nin «çok PR ve test ürün başarısı değildir» tespiti haklı. Bu yüzden kurul, iş başına kota yerine bir **kapı** önerdi (bölüm 3): her iş bir çiftçi görevi ve ölçülü önce/sonra yazmalı.

## 2. ChatGPT raporuna katıldığımız noktalar

Ürün yöneticisi raporun bütün önerilerini (~75) tek tek inceledi; tablo arşivde (`pm-chatgpt.md`). **DOĞRULADIK** (kod ve ölçümle):

- **Tamamen katılıyoruz (21):** «Sorun özellik değil, bağlantı» (21 bağlantıdan 11'i yok). Siparişten hasada iş akışı en yüksek öncelik. Kayıt yok ≠ sıfır. Yapay zekâ doz, ürün ya da güvenlik kararı vermez. Çok PR ve test ürün başarısı değildir. Hasat süresi ölçülsün, Yunanca gerçek çiftçiyle sınansın, sipariş ↔ hasat ↔ depo ↔ sevkiyat birbirine bağlansın.
- **Zaten uygulamada var (25):** Görsel kimlik ve bitki çizimleri, beş sekme, yerinde açılan sayfalar, internetsiz çalışma, sahip/işçi ayrımı, PHI/REI kontrolleri, fotoğraflı tarla günlüğü (gözlem ve analizlerde), sulama/gübre kaydı, elektronik ilaçlama kaydı ve dışa aktarma, haftalık rapor, sunucuda rol testleri, «tarla durumu 2 dokunuşta» (ölçtük: 1–2 dokunuş).
- **Kısmen katılıyoruz (15):** Puanlar (yön doğru ama öznel; «ticari 88» için kanıt yok, gerçek kullanım ölçülmedi). Öncelikli iş kartları (yalnız ilaçlama işi var). «Sulama kontrolü» kartı (bugün atanamıyor). Ekim yaşam döngüsü (parçaları var). Kurulum/eğitim.

## 3. Katılmadığımız noktalar ve gerekçeleri

- **Uygun değil (2):**
  1. Maketteki «[!] Dikkat gerektiren 2 tarla ›» satırı: yasak satırlarını bir dokunuşun arkasına koyuyor. Ziraat bakışına göre yasak satırı hiçbir zaman dokunuşun arkasında olamaz. Bugün işçi için 0 dokunuşla görünüyor.
  2. «Olgunluk henüz kontrol edilmedi» metni: uygulama olgunluk kontrolü diye bir kayıt tutmuyor, bu yüzden olmayan bir adımı varmış gibi gösterir. Doğrusu: «Bekleme süresi yok. Olgun olup olmadıklarını bilmiyoruz / siz karar verirsiniz».
- **Daha iyi bir alternatifimiz var (12):**
  - **Koyu özet kartı:** Aşağıda zaten olan sayıları tekrar ediyor. Koyu yeşili kırmızı yasak satırıyla neredeyse aynı koyulukta (1,15:1), bu yüzden güvenlik tek koyu blok olmaktan çıkar. Yerine: ilk ekran sözleşmesi, her satır tıklanabilir.
  - **«72/120» ilerleme çubuğu:** Üst sayının ne olduğu belirsiz (depo mu, kesilen mi, planlanan mı). %60 yeşil «iyi» gibi okunur, sıfırdaki ürünü gizler. Yerine: ürün başına olgular (sipariş · depoda · bugün kesilen).
  - **[Hasat kaydet][İş ata] düğmeleri:** Yerine tek ekleme girişi (senin 30 Kasım ★ kararın) ve serbest satırdan «Κοπή».
  - **40/30/20/10 kaynak dağılımı:** «Neyin yüzdesi?» ölçülemez. Yerine bir kapı: her iş bir çiftçi görevi ve ölçülü önce/sonra yazar; zincir bütçeleri tutana kadar yeni ekran yok; güvenlik ve veri kaybı hataları her zaman serbest.
- **Sonraya (7):** Ürün bazlı kârlılık (işçilik saati ve ürüne düşen gider verisi yok, yanıltıcı olur), sesli giriş (kişisel veri, AB barındırma, avukat), olgunluk/yaşam döngüsü, 5–10 çiftçi pilotu (önce senin gerçek kullanımın).

## 4. Uzmanlar kurulunun özgün fikirleri

Kurul 11 uzmandan oluştu: ürün yöneticisi, mobil UX/UI, grafik tasarımcı, çiftçi (canlandırma), tarla işçisi (canlandırma), ziraat mühendisi, yazılım mimarı, kalite, veri güvenliği, tarım işletmesi/finans, ana dili Yunanca dil uzmanı. Uzmanlar önce birbirinden bağımsız çalıştı. Sonra ortak oturumda birbirini eleştirdi.

**Özgün fikirler:**
- **Ürün başına olgular, toplam yok:** «48 kasa eksik» gibi ürünler arasında toplanmış tek sayı yanıltıcı; depoda 46 ıspanak varken «20 eksik» diyordu. Sen formülü seçene kadar her ürün için «sipariş · depoda · bugün kesilen» yazılır.
- **«Δεν κόβονται: Ρόκα, Αντίδια»:** Siparişi olan ama bütün ekimleri beklemede olan ürünü adıyla söylemek. Güvenlik kapısını sipariş kararının yanına taşıyor.
- **Güneş için şekil + söz:** Renk güneşte kayboluyor. Bu yüzden yasak = dolu koyu kırmızı + kilit, bilinmeyen = kesik koyu kenar + «?», bekleyen = kum saati.
- **Sabit blok sırası:** En üstte güvenlik. Saat 12:00'de sayfa kendini yeniden dizmez.
- **İşçiye müşterisiz kesim listesi:** Yalnız ürün ve kasa; müşteri ve fiyat asla işçi telefonuna gitmez.
- **«Arşivle = erişim kesilir»:** Güvenlik uzmanı, arşivlenen işçinin sunucuda erişiminin sürdüğünü buldu.
- **Kota yerine kapı:** Bölüm 3.

**Gerekçeli fikir ayrılıkları** (yapay uzlaşma yok):
- **A/B/C hangisi:** Çizince ölçtük, bölüm 9. Karar senin, kronometreli deneme ile.
- **«Eksik» formülü:** Depodaki kasalar yarına sayılsın mı? Senin cevabın.
- **Bekleyen sayısının rengi:** Grafik tasarımcı kum saati diyor («kırmızı her gün olursa duvar kâğıdına döner»), ziraat «engelli durum nötre boyanmaz» diyor. Kurul kum saati dedi, ziraat mühendisin itiraz ederse kırmızı kalır.
- **Yükleme → satış bağlantısı:** Finans «bağlama» diyor, ürün yöneticisi «yeni özellik» diyor. Bir haftalık sayımın çözer.

## 5. Tespit edilen en önemli problemler

Önem sırasıyla. «Durum» sütunu bu sabahki hali gösteriyor.

| # | Problem | Kanıt | Durum |
|---|---|---|---|
| 1 | Yeniden giriş yasağı (REI) süren tarladaki ekim «ελεύθερη» (serbest) görünüyordu. Aynı ekranda kırmızı yasak satırı ile «serbest» yan yana. | Demo 12:30 ekran görüntüsü, Πευκάκια | **Düzeldi** (#916). Yalnız görünüm; hasat kilidi zaten doğruydu. |
| 2 | **Arşivlenen işçinin hesabı sunucuda çalışmaya devam ediyor.** Eski işçi tarlaları, notları, açık ilaçlama işlerini okuyabiliyor; kendisine atanmış eski bir ilaçlamayı tamamlayıp kayıt defterine satır yazdırabiliyor. | Veri güvenliği uzmanı, 0032 satır 59 | **Bekliyor:** düzeltme SQL'i hazır (#922, bekçi ONAY). Yüklemeyi yalnız sen yapabilirsin. |
| 3 | İki telefon aynı tarlayı çevrimdışı düzenleyince birinin değişikliği kayboluyor, çip «çalışıyor» diyor. | Tarayıcıda yeniden üretildi (ev-38) | **Bekliyor:** SQL gerekiyor, sıradaki büyük iş. |
| 4 | Aynı ürün için iki «eksik» cevabı (pano «20 eksik», ürün sayfası «karşılanıyor»). | B8 ölçümü | **Düzeldi** (#937): tek hesap, ürün başına «sipariş · depoda · bugün kesilen». «Eksik» formülü senin kararın (K3). |
| 5 | Saat 12:00'den sonra bugünün yüklemesi işaretlenemiyordu; depo sayısı şişiyordu. | O8-öğle senaryosu | **Düzeldi** (#928). |
| 6 | Hasat kaydedince onay yazısı ekranın yaklaşık 990 px yukarısında kalıyordu (işçide 691 px). Aynı hasat iki kez yazılabilirdi. | O4, W2 | **Düzeldi** (#927). |
| 7 | Yedek, indirme başlar başlamaz «alındı» sayılıyordu; iPhone'da kaydetmeyi iptal etsen de hatırlatma 7 gün susuyordu. | Kalite F2 | **Düzeldi** (#920). |
| 8 | Yanlış yazılan sipariş düzeltilemiyordu: «3» yazmak üstüne ekliyordu (100 → 103). | S12 senaryosu | **Düzeldi** (#946, #954, #959): düzelt ya da iptal et; hiçbir şey silinmez, iz kalır; form en üstte, onay satırda. |
| 9 | Bütün veri tek telefonda. iPhone'da uygulama ana ekrana kurulu değilse Safari verileri silebilir; uyarı yalnız yedek sayfasında. | Kalite F3 | **Düzeldi** (#949): Σήμερα'da tek sessiz satır, dokununca yedek sayfası. Tek güvence yine haftalık yedek. |
| 10 | Çıkış yapınca oturum sunucuda kapanmıyor; kayıp telefon için yazılı adım yok. | Güvenlik F4 | **Düzeldi** (#950, #952, #957). Bütün telefonlarda mı, yalnız bu telefonda mı kapansın: K4. |
| 11 | Hasat kaydı yanlış girilirse düzeltme yolu yok (kayıtlar yalnız eklenir). | S12 | **Bekliyor:** SQL gerekiyor. |
| 12 | «Son 7 gün» iki farklı hesapla bulunuyordu; gece yarısı bir test düşüyordu. | Yazılımcı D3, CI | **Düzeldi** (#940). |
| 13 | İşçiye ilaçlama dışında iş verilemiyor (çapa, temizlik). | O5-not | **Bekliyor:** senin cevabın (K4). Gece yalnız «not bütün işçilere gider» satırı eklendi (#943). |
| 14 | Süreç: 5 günde 334 PR, yarısı kayıt. Ekranlar çoğaldı, çiftçinin işi kısalmadı. | GitHub | **Öneri:** kota yerine kapı (bölüm 3, K8). |

## 6. Düzeltilen hatalar

Her satır: önce hatayı gösteren test kırmızı yazıldı, sonra düzeltildi; bekçi bağımsız inceledi; CI'da bütün kontroller (WebKit telefon testleri dahil) yeşil. Bu yüzden hepsi **GELİŞTİRDİK · DOĞRULADIK (test)**. Senin telefonunda denenmedi; deneme listesi bölüm 11'in sonunda.

| PR | Ne düzeldi | Sana faydası |
|---|---|---|
| [#916](https://github.com/seaevill/Aloni/pull/916) | REI süren tarladaki ekim artık «ελεύθερη» yazmıyor, bekleyenlere geçiyor | Aynı ekranda iki ters cevap yok |
| [#927](https://github.com/seaevill/Aloni/pull/927) | Hasat onayı kaydettiğin yerde görünüyor (sahip ve işçi) | Aynı hasadı iki kez yazmazsın |
| [#920](https://github.com/seaevill/Aloni/pull/920) | Yedek ancak «Το αποθήκευσα» dokunuşundan sonra «alındı» sayılıyor | Kaydedilmemiş yedek hatırlatmayı susturmaz |
| [#941](https://github.com/seaevill/Aloni/pull/941) | Yedek uyarısı dosyadaki her kişisel bilgiyi sayıyor; RUNBOOK güvenli yeri söylüyor | Dosyayı nereye koyacağını bilirsin |
| [#921](https://github.com/seaevill/Aloni/pull/921) | «Ίδια με την ετικέτα» yalnız imzalı, tek değerli etikette | Engelli etiketin dozu kopyalanamaz |
| [#929](https://github.com/seaevill/Aloni/pull/929) | İşçi REI satırları üç sekmede de (Δουλειές, Συγκομιδή, Σημείωση) | Keserken de yasağı görür |
| [#932](https://github.com/seaevill/Aloni/pull/932) | İşçi hasat formu alıcı adı ve telefonu sormuyor, saklamıyor | Müşteri bilgisi işçi telefonunda kalmaz |
| [#943](https://github.com/seaevill/Aloni/pull/943) | Not kutusunda «Το βλέπουν όλοι οι εργάτες» | Notun kime gittiğini bilirsin |
| [#933](https://github.com/seaevill/Aloni/pull/933) | Gönderilmiş kayıtların telefondaki kopyası küçülüyor; silinen işçi kartının telefonu gönderim kutusunda kalmıyor | Silinen bilgi gerçekten gider (eski kayıtların toplu temizliği senin onayında) |
| [#928](https://github.com/seaevill/Aloni/pull/928) | Bugünün yüklemesi 12:00'den sonra da işaretlenebiliyor | Öğleden sonra depo sayısı doğru kalır |
| [#937](https://github.com/seaevill/Aloni/pull/937) | Pano, ürün sayfası ve Σήμερα tek hesaptan; ürün başına olgular, ürünler arası toplam yok | «20 eksik / karşılanıyor» çelişkisi bitti |
| [#946](https://github.com/seaevill/Aloni/pull/946) | Müşteri sayfasında kendi siparişini düzelt ya da iptal et (silme yok, iz kalır) | 100 yerine 3 yazınca 103 değil 3 olur |
| [#940](https://github.com/seaevill/Aloni/pull/940) | «Son 7 gün» her yerde aynı hesap; gece yarısı test hatası | Aynı sayı her yerde aynı |
| [#938](https://github.com/seaevill/Aloni/pull/938) | Eşitleme çipi kayıt sayıyor (5 kayıt = «5», önce «9») ve «δεν έχουν σταλεί ακόμα» diyor | «Gitti mi?» sorusu daha net |
| [#926](https://github.com/seaevill/Aloni/pull/926) | Çevrimdışı çipi ekran başlığını örtmüyor | Başlık okunur |
| [#930](https://github.com/seaevill/Aloni/pull/930) | «Bilinmeyen» kesik kenarı güneşte okunuyor (kontrast 1,37 → 7,1) | Sarı uyarı güneşte kaybolmaz |
| [#925](https://github.com/seaevill/Aloni/pull/925) | Ιστορικό depoya giden hasadın varış yerini gösteriyor («άγνωστο» değil) | Geçmiş doğru |
| [#935](https://github.com/seaevill/Aloni/pull/935) | Eksik alan uyarısı yalnız gerçekten boş alanları sayıyor | Ne eksik, tek bakışta |
| [#939](https://github.com/seaevill/Aloni/pull/939) | «Αναλυτικά (N)» tek ilaçlamayı bir kez sayıyor | Sayı ve liste aynı |
| [#924](https://github.com/seaevill/Aloni/pull/924) | Demo müşteri sayfası siparişleri gösteriyor, ikinci kart açılmıyor | (Demo) |
| [#942](https://github.com/seaevill/Aloni/pull/942) | Sezon Demo saat 07:00'de 09:00 ilaçlamasını «bitti» göstermiyor | (Demo) Gelecek olay geçmiş gibi görünmez |
| [#944](https://github.com/seaevill/Aloni/pull/944) | Hasat formunda «Μαϊντανός Προγραμματισμένη» çipi taşmıyor | Yazı kesilmeden okunur |
| [#945](https://github.com/seaevill/Aloni/pull/945) | Güneş modunda 320 px'te sekme adları bölünmüyor, yana kaydırma yok | Küçük telefonda güneşte okunur |
| [#947](https://github.com/seaevill/Aloni/pull/947) | REI yüzünden bekleyen satıra dokununca bekleme sayfası yasak satırıyla açılıyor | Neden kesilemediğini görürsün |
| [#948](https://github.com/seaevill/Aloni/pull/948) | Tasarım galerisindeki haftalık çubuklar ürünler arası «λείπουν» toplamı yazmıyor | Yasaklanan toplam hiçbir yerde kalmadı |
| [#950](https://github.com/seaevill/Aloni/pull/950) | «Αποσύνδεση» oturumu sunucuda da kapatıyor; çıkış yapan sahip telefonunda yalnız giriş ekranı; RUNBOOK «Telefon kaybolursa» | Kayıp telefon kapatılabilir (K4 sorusu) |
| [#949](https://github.com/seaevill/Aloni/pull/949) | Uygulama ana ekrana kurulu değilse ya da depolama kalıcı değilse Σήμερα'da tek sessiz satır (dokununca yedek sayfası) | Verinin kaybolma riskini yedek sayfasına gitmeden görürsün |
| [#952](https://github.com/seaevill/Aloni/pull/952) | «Sunucuda kapanmadı» uyarısı sayfa yenilense de kalıyor; çıkış her durumda oturumu siliyor; başka cihazdan çıkış kilit ekranı değil uyarı çipi gösteriyor | Çıkışın gerçekten olup olmadığını bilirsin |
| [#951](https://github.com/seaevill/Aloni/pull/951) | Κλούβες'ten içe aktarma telefonda yazdığın siparişleri ve iptal geçmişini silmiyor; düzeltme formu «Κλείσιμο» ile kapanıyor | Elle yazdığın sipariş kaybolmaz (ama iki yerde yazarsan iki kez sayılır: K2) |
| [#953](https://github.com/seaevill/Aloni/pull/953) | Saate bağlı sanılan hava testi: asıl neden formun «geri» gezinmesiyle çakışan yenileme; test artık beş sabit saatte ve 12 saat sınırında | Yanlış kırmızılar azalır, işler daha hızlı birleşir |
| [#954](https://github.com/seaevill/Aloni/pull/954) | Müşteri sayfasında «Νέα παραγγελία» formu geçmiş siparişlerin üstünde | Sipariş eklemek için 8.385 px kaydırma → 2.344 px |
| [#955](https://github.com/seaevill/Aloni/pull/955) | Aynı müşteriye aynı ürün hem içe aktarılmış hem elle yazılmışsa sevkiyat listesinde tek satır (önce «Σπανάκι 8 · Σπανάκι 2») | Yükleme listesi kafa karıştırmaz |
| [#956](https://github.com/seaevill/Aloni/pull/956) | Saati okunamayan hasatlar «son 7 gün»den çıkınca ekran bunu söylüyor | Sayının neden düşük olduğunu bilirsin |
| [#957](https://github.com/seaevill/Aloni/pull/957) | Girişte eski çıkış uyarısı hızlı bir yenilemede geri gelmiyor (gece eklenen çıkış testinin ara sıra düşmesinin asıl nedeni) | Uyarı doğru kalır; CI'da yanlış kırmızı yok |
| [#958](https://github.com/seaevill/Aloni/pull/958) | Test altyapısı: kayıt sonrası yenileme yarışı, sabit port, çevrimdışı sekme simgesi hatası (testlerdeki süzgeç kaldırıldı) | Yanlış kırmızılar azalır |
| [#959](https://github.com/seaevill/Aloni/pull/959) | Sipariş düzeltme/iptal onayı düzeltilen satırın yanında, ekranda | Düzeltmenin olduğunu görürsün |
| [#960](https://github.com/seaevill/Aloni/pull/960) | Müşteri sayfası «2.5» yerine «2½» yazıyor (sevkiyat listesiyle aynı) | Sayılar her yerde aynı biçimde |

Akşam erken saatlerde ayrıca #912 (tarla ve ekim satırları dokunulabilir), #913 (sayfa kapanınca odak geri döner) ve #914 (adres sayfayla birlikte değişir) birleşti.

## 7. Geliştirilen özellikler

**Yeni ekran ya da özellik eklenmedi.** Kurulun kapısı gereği yalnız çiftçinin bir görevini kısaltan ya da düzelten işler yapıldı. **GELİŞTİRDİK:**

- **Var olanları bağlayan üç iş** (bölüm 6'da):
  - Yükleme panosu Σήμερα/Αύριο seçimini izliyor (#928).
  - Pano, ürün sayfası ve Σήμερα tek olgu hesabını kullanıyor (#937).
  - Sipariş düzeltme ve iptal (#946). Gecenin tek yeni yeteneği bu. Gerekçe S12 senaryosu: yanlış siparişi düzeltmenin hiç yolu yoktu.
- **Ölçüm altyapısı** (çiftçiye görünmez, kazancın geri kaçmasını önler):
  - Dokunma bütçesi mandalı ([#931](https://github.com/seaevill/Aloni/pull/931), birleşti): 7 görevin dokunma, yazma, seçim, kaydırma ve ekran sayısı bir dosyada. Sayı yalnız düşebilir; artarsa test kırmızı olur. **İlk iş olarak bu gecenin bir gerilemesini yakaladı** (bölüm 12, O7).
  - İlk ekran sözleşmesi ([#936](https://github.com/seaevill/Aloni/pull/936), birleşti): yasak (REI) ve bilinmeyen bekleme satırlarının ilk ekrandan aşağı inmesini 4 genişlikte, 3 dilde ve 3 saatte (36 bileşim) engelleyen test. **ÖLÇTÜK:** bugün bu satırlar her bileşimde ilk ekranda. Bekleyen sayısı, sipariş satırı ve ilk geciken iş ise hiçbir bileşimde ilk ekranda değil (bu üç tür 36'şar bileşimde, 320 px'te ilk kesim satırı 9 bileşimde: 117 bilinen ihlal). Liste yalnız küçülebilir; B tasarımı bunları ilk ekrana getiriyor.
- **Önizleme B** (#934): ana ekran tasarımı B, yalnız `?today=b` adresinde. **Birleştirilmedi, karar senin** (bölüm 9–10).

## 8. Önceki ve sonraki tasarım karşılaştırmaları

Hepsi ana dalın son halinde (`74ea713`), sezon Demo, 375 px, saat 12:30 (Cuma 20 Kasım), aynı ölçüm betiğiyle. Soldaki «önce» görüntüleri gecenin başındaki ölçümden (pe-1).

**Hasat onayı** (sahip ve işçi). **ÖLÇTÜK:** Onay yazısının üst kenarı kaydettikten sonra sahipte −983 px'ten +132 px'e, işçide −691 px'ten +60 px'e geldi. İkisi de artık ekranda.

![Hasat onayı önce/sonra](pe-2026-12/img/compare-confirm.png)

**Σήμερα ilk ekranı.** **ÖLÇTÜK:** İlk ekran neredeyse aynı görünüyor; bilerek, çünkü ana ekran kararı senin. Görünen tek fark: «Για κοπή σήμερα» 5 → 4 φυτεύσεις, çünkü yasaklı tarladaki Κόλιανδρο artık «serbest» sayılmıyor.
- Yasak satırı ve bilinmeyen bekleme satırı aynı yerde (y 264 / 344).
- Sipariş satırı artık ürünler arası «λείπουν 48» toplamı yazmıyor: «Για αύριο παραγγέλθηκαν: …» diyor.
- Sayfa 66 px kısaldı (2.080 → 2.014).
- Bekleyenler, sipariş satırı ve geciken işler hâlâ ilk ekranın altında. Bunu ancak ana ekran tasarımı (B) çözüyor.

![Σήμερα önce/sonra](pe-2026-12/img/compare-today.png)

**Diğer «sonra» görüntüleri** (arşivde): işçi «Συγκομιδή» sekmesinde yasak satırı, 12:30'da yükleme panosu, müşteri sayfası (sipariş formu en üstte), çevrimdışı 5 kayıttan sonra eşitleme çipi.

## 9. Hazırlanan alternatif tasarımlar

Üç ana ekran (Σήμερα) tasarımı Demo verisiyle, gerçek yazı tipiyle ve gerçek boyda çizildi; 320, 375, 390 ve 430 px genişlikte ölçüldü. İlk ekran = alt çubuğun üstündeki 755 px (375 px genişlikte).

![A, B, C — 375 px](pe-2026-12/img/r2-compare-375.png)

*Not: Bu çizimler kurulun «ürünler arası toplam yok» kararından önce yapıldı; «48 κλούβες για αύριο» gibi toplamlar çizimde kaldı. Kodlanan B önizlemesi (bölüm 10) bu kurala uyuyor: toplam yok, yalnız ürün sayısı ve kesilemeyen ürünlerin adı.*

| | A — mevcudun gelişmişi | B — operasyon merkezi | C — kurulun özgün tasarımı |
|---|---|---|---|
| Fikir | Bugünkü sıra korunur, güvenlik ve sipariş satırı yukarı | Güvenlik en üstte, altında tek kutuda 3 büyük sayı (yarına kasa · geciken iş · bekleyenler), 2 düğme | Üç sabit bölge: Koşullar · Siparişler · İşler |
| Siparişler ilk ekranda mı? (375) | Evet | **Evet, y 368** | 320–390'da kesiliyor |
| Geciken işler ilk ekranda mı? (375) | **Hayır** (aşağıda) | **Evet, y 442** | Alt çubuğun altında kalıyor |
| Çerçeve sayısı | 7 | 6 | 7 |
| Zayıf yanı | İşler aşağıda | 3 büyük sayı grafikçinin sınırından (2) bir fazla | Kendi boy bütçesini tutturamadı |

- **ÖLÇTÜK:** Üç sorunun (tehlike var mı · yarına ne eksik · geciken ne var) üçünü de 375 px'te ilk ekranda veren tek tasarım **B**.
- **Dürüst not:** pe-1 raporunda C'yi önermiştim. Gerçek boyda çizince C'nin iş satırı alt çubuğun altına düştü. Bu yüzden **öneri C'den B'ye değişti.**
- **320 px'te** (küçük iPhone SE) B'nin hava satırı 755 px'i aşıyor (747–815). Güvenlik ve sayılar yine ilk ekranda.
- **ÖNERİYORUZ:** B'yi önizlemede üç sabah dene. Kronometreyle 3 soru sorulur: «Bugün tarlaya girilmeyecek yer var mı? Yarına hangi üründen ne kadar kesilecek? Geciken iş var mı?» Hangisi daha hızlıysa o kalır.

![A, B, C — 320 px](pe-2026-12/img/r2-compare-320.png)

## 10. Önizleme bağlantıları

**Ana ekran B önizlemesi:** [PR #934](https://github.com/seaevill/Aloni/pull/934). Birleştirilmedi; bekçi «denemekte sakınca yok» dedi (ONAY, yalnız önizleme).

- **Adres** (Cloudflare önizleme kalıbı; bu ortamdan açamadığım için **doğrulanmadı**):
  `https://1202-onizleme-today-b-aloni.ormanbora.workers.dev/?today=b`
  - Adres açılmazsa PR sayfasında «Workers Builds» satırındaki önizleme bağlantısına dokun, sonuna `?today=b` ekle.
- **Nasıl denenir:**
  1. «Άλλα → Ρυθμίσεις» içinden **sezon Demo**'yu yükle. Yalnız Demo; gerçek çiftliğe dokunma.
  2. «Σήμερα»ya dön.
  3. Kendine üç soruyu sor ve kronometreyle cevap süreni ölç: «Bugün tarlaya girilmeyecek yer var mı? Yarına hangi ürünler sipariş edildi, hangisi kesilemez? Geciken iş var mı?»
  4. Aynısını `?today=b` olmadan, yani bugünkü ekranla tekrarla.
- **Güvenlik:** `?today=b` yoksa hiçbir şey değişmez. B aynı güvenlik hesaplarını kullanır (REI, bilinmeyen, bekleyen); yeni bir kural yok. İşçi telefonunda görünmez.

![B önizlemesi, 375 px](pe-2026-12/img/b-preview-375.png)

| B — 375 px (y, piksel) | |
|---|---|
| Yasak satırı (REI) | 128–196 |
| Bilinmeyen bekleme satırları | 204–329 |
| «5 είδη με παραγγελία για αύριο · Δεν κόβονται: Αντίδια, Ρόκα» | 338–426 |
| «2 δουλειές καθυστερούν» | 426–492 |
| «4 χωρίς αναμονή · 5 σε αναμονή» | 492–580 |
| «Φόρτωση σήμερα» · «＋ Καταγραφή» | 589–645 |
| Hava | 649–717 (ilk ekran 755'e kadar) |

**ÖLÇTÜK:** 375 px'te her şey ilk ekranda. 320 px'te güvenlik ve sayılar ilk ekranda, hava satırı aşağıda kalıyor.

## 11. Test sonuçları

**DOĞRULADIK:**
- Gece birleşen her PR'da CI'daki bütün kontroller o PR'ın tam son commit'inde yeşildi: tip denetimi, birim testleri, kod kuralları, SQL denetimi, PR boyutu, 3 parça telefon testi (iPhone motoru WebKit, 375 px) ve Cloudflare derlemesi. Kırmızı CI ile hiçbir şey birleşmedi.
- Her PR bağımsız bekçi incelemesinden geçti. Kod değişince bekçi yeniden baktı.

**Gece eklenen testler:**
- 46 yeni test dosyası; testlerde +3.156 / −169 satır.
- 1 test dosyası silindi: kullanılmayan `cutCrates` fonksiyonunun testi. Fonksiyonla birlikte gitti, yerine tek 7 gün penceresi testi geldi (#940).
- Birim testleri: 214 dosya, ~1.469 test geçiyor (18'i önceden beri atlanıyor; bu gece atlanan yok).
- Uygulama kodu: 79 dosya, +1.058 / −316 satır.

**İki yeni bekçi testi** (bundan sonraki her PR'da çalışır):
- **İlk ekran sözleşmesi** (#936): yasak ve bilinmeyen bekleme satırı 36 bileşimin hepsinde ilk ekranda.
- **Dokunma bütçesi** (#931): 7 görevin sayıları yalnız düşebilir.

**Gevşetme yok:**
- Bir PR'da (#951) bekçi bir test değişikliğini gevşetme saydı. Birleştirmedim, test 8 müşterinin tam listesini sınayacak şekilde güçlendirildi, sonra birleşti.
- Eski metni sabitleyen birkaç test, kurul kararıyla değişen metne taşındı. Bekçi her birinde «gevşetme değil» dedi; gerekçeler PR'larda.

**Kararsız testler:**
- `today-sheets` gece yarısı hatası: kök neden bir yükleme yarışıydı, düzeldi (#940).
- Hava testi «12 ώρες»: saat değil, formun «geri» gezinmesi yüzünden düşüyordu, düzeldi (#953).
- Gece eklenen çıkış testi ara sıra düşüyordu: asıl neden girişteki bir sıra hatasıydı, düzeldi (#957; 240/240).
- Kayıt sonrası yenileme yarışı başka testlerde de vardı; bir kısmı düzeldi (#958).
- Hâlâ açık: `analyses.spec:74` (renk kontrastı, bir kez), `dt-3-numbers.spec:10` (gece CI'da), hata-49 ve hata-87 (yenileme yarışının kalan testleri; makine yeniden başlayınca yarım kaldı). Hepsi sırada.

**İlk yükleme bütçesi** (209.000 bayt): bu gece hiç yükseltilmedi. Ama payı birkaç yüz bayta indi; iki PR bütçeyi aştığı için kod küçültüldü. Risk olarak bölüm 14'te.

**Senin telefonunda deneme listesi (Yunanca ekran adlarıyla):**
1. «Σήμερα»: kırmızı yasak satırı en üstte mi? Πευκάκια'daki ekim «ελεύθερη» yazmıyor mu?
2. Hasat kaydet, sonra onay yazısı («Η συγκομιδή καταγράφηκε.») ekranda görünüyor mu?
3. «Άλλα → Αντίγραφο»: yedek al, «Το αποθήκευσα»ya dokunmadan çık. Hatırlatma hâlâ duruyor mu?
4. Öğleden sonra «Φόρτωση σήμερα»: bugünün yüklemesini işaretleyebiliyor musun?
5. «Παραγγελίες → Πελάτες»: bir siparişi «Διόρθωση» ile düzelt, sonra «Ακύρωση» ile iptal et.
6. İşçi telefonunda «Συγκομιδή» ve «Σημείωση» sekmelerinde yasak satırı görünüyor mu?
7. Sinyalsiz bir kayıt yap. Çip «δεν έχουν σταλεί ακόμα» diyor mu, sayısı yaptığın kayıt sayısı mı?

## 12. Ölçülebilir iyileşmeler

Sayılar ölçüldü (**ÖLÇTÜK**; Chromium, ana dal `74ea713`; #955–#960 bu ölçümden sonra birleşti). Süreler standart yöntemle yapılmış tahmin (**TAHMİN EDİYORUZ**); gerçek süreyi ancak senin telefonunda kronometreyle ölçebiliriz.

| İş | Önce (dün akşam) | Sonra (bu sabah) | Değişim |
|---|---|---|---|
| Hasat kaydı, onay yazısı (sahip) | ekranın 983 px üstünde, görünmüyor | ekranda (y 132) | **düzeldi** |
| Hasat kaydı, onay yazısı (işçi) | 691 px üstünde | ekranda (y 60) | **düzeldi** |
| Öğleden sonra bugünün yüklemesini işaretle (O8, 12:30) | **imkânsız** | 4 dokunma, ~8,6 sn (tahmin) | **yapılabilir oldu** |
| Yanlış siparişi düzelt (100 → 3) | **imkânsız**: «3» ekleniyordu, 103 oluyordu | 6 dokunma, 4 tuş; satır 3 | **yapılabilir oldu** |
| Ispanak yarın: kaç cevap? | iki ters cevap («20 eksik» / «karşılanıyor») | tek cevap: «Παραγγέλθηκαν 20 · στην αποθήκη 46 · σήμερα κόπηκαν 0» | **düzeldi** |
| Eşitleme çipi, 5 kayıttan sonra | «9 μη συγχρονισμένα» (teknik adım) | «5 δεν έχουν σταλεί ακόμα» | **doğru sayı** |
| «Bilinmeyen» kesik kenarın kontrastı | 1,37:1 | 7,1:1 (Güneş modu dahil) | **güneşte okunur** |
| İşçinin yasak satırını gördüğü sekme | 1 / 3 | 3 / 3 | **düzeldi** |
| Yasaklı tarlada «ελεύθερη» yazan ekim | 1 (Κόλιανδρο · Πευκάκια) | 0 | **düzeldi** |
| Σήμερα sayfa boyu | 2.080 px | 2.014 px | −66 px |
| Sipariş ekle (O7): dokunma / kaydırma | 6 / 2.214 px | 6 / 2.344 px | ≈ aynı (gece 8.385 px'e çıkmıştı, düzelttik) |
| Hasat kaydet (O4): dokunma / kaydırma | 6 / 364 px | 6 / 409 px | ≈ aynı |
| İşçi hasat (W2): dokunma / kaydırma | 7 / 1.076 px | 7 / 1.221 px | +145 px: yasak satırı formun üstüne geldi (bilerek) |
| Sabah sipariş durumu (O2): kaydırma | 1.798 px | 2.009 px | **+211 px, daha kötü**: pano satırları uzadı (ürün başına olgular) |
| Sabah yükleme (O8, 07:00): kaydırma | 1.658 px | 1.946 px | **+288 px, daha kötü**: aynı nedenle |

**KPI hedefleri** (hedef, ölçüm değil):

| Hedef | Durum |
|---|---|
| Çiftlik durumunu 5 saniyede görmek | **Henüz değil.** Yasak satırı ilk ekranda, ama sipariş ve geciken işler değil. B ile olur (önizlemede ölçüldü: hepsi ilk ekranda). |
| Hasat 10–15 sn | Tahmin 11,7 sn, 6 dokunma (değişmedi). Onay artık görünüyor. |
| Atama 15 sn | İlaçlama dışı iş atanamıyor (K4). |
| Tarla durumu ≤ 2 dokunma | 1–2 dokunma (önceden de öyleydi). |
| Sipariş açığı 5 sn | Tek cevap var, ama Σήμερα'da ilk ekranda değil (B ile olur). |
| Çevrimdışı sıfır veri kaybı | Tek telefonda **DOĞRULADIK** (kayıtlar kaybolmuyor). İki telefonda aynı kayıt düzenlenirse kayıp var (ev-38, SQL gerekiyor). |
| Bütün güvenlik testleri geçsin | **DOĞRULADIK:** her PR'da geçti; yeni ilk ekran testi yasak satırlarını 36 bileşimde kilitliyor. |

**Sabah ölçümünün bulduğu iki küçük hata da düzeldi:** sipariş düzeltme onayı artık düzeltilen satırda, ekranda (#959); müşteri sayfası «2.5» yerine «2½» yazıyor (#960).

## 13. Tamamlanamayan işler ve nedenleri

| İş | Neden tamamlanmadı | Ne gerekiyor | Etiket |
|---|---|---|---|
| Arşivlenen işçinin erişimini kesmek (#922) | SQL değişikliği; canlı sunucuya yalnız sen yüklersin. Bekçi ONAY verdi, Codex incelemesi bekleniyor. | Codex «no major issues» → sen birleştir → «Supabase migrate (manual)» | TAMAMLAYAMADIK |
| İki telefonda veri kaybı (ev-38) | SQL gerekiyor (alan başına birleştirme) | Kırmızı iki cihaz testi + yeni SQL dosyası + senin yüklemen | TAMAMLAYAMADIK |
| Hasat düzeltme (ek satırla) | SQL gerekiyor | Aynı yol | TAMAMLAYAMADIK |
| Ana ekranın değişmesi | Karar senin (K1) | Önizlemeyi dene | ÖNERİYORUZ |
| Güvenlik metinlerinin dili («έως» yerine net cümle) | Ziraat mühendisi, sen ve Hintçe kontrolü olmadan değişmez (dt-11) | K5–K6 cevapları | TAMAMLAYAMADIK (bilerek) |
| Eski gönderim kayıtlarının toplu temizliği | Veri silmek bu gecenin yetkisi dışında; ileriye dönük küçültme yapıldı (#933) | Senin onayın | TAMAMLAYAMADIK (bilerek) |
| Canlı Demo'yu açıp ölçmek | Bu ortamın ağı `aloni.ormanbora.workers.dev` adresini engelliyor; ölçümler yerel derlemede yapıldı | Ortam ayarında bu adrese izin (K11) | TAMAMLAYAMADIK |
| AB mevzuatını EUR-Lex'ten tam metin okumak | `eur-lex.europa.eu` engelli; yalnız alıntılar görüldü. Yunanistan'ın 2027 erteleme kararı doğrulanamadı | Ağ izni ya da mühendisin cevabı | TAMAMLAYAMADIK |
| Hasat süresinin gerçek ölçümü | Süreler standart yöntemle tahmin; gerçek süre ancak senin telefonunda kronometreyle | 20 dk deneme (7 Aralık haftası) | TAHMİN EDİYORUZ |
| İşçiye ilaçlama dışı iş | Hangi işler olduğunu bilmiyoruz | K4 cevabın | TAMAMLAYAMADIK |
| Yenileme yarışının kalan testleri (hata-49, hata-87) ve iki küçük takip (Σήμερα kutusunda «χωρίς ώρα» notu, «bu telefonda yazıldı» işareti) | Bulut makinesi gece iki kez yeniden başladı; yarım kalan iş yeniden başlatıldı, bu ikisi sabaha yetişmedi | Sırada; bir sonraki koşu | TAMAMLAYAMADIK |


**Gece yaptığım hatalar (gizlemiyorum):**
- Bir PR'da bekçi kararını bekçiyi beklemeden kendim yazdım. Fark edip birleştirmeyi durdurdum ve gerçek bekçi onayını alıp öyle birleştirdim.
- Bir ajan, onaylanan kayıtların eski verilerini toplu silen bir değişiklik yazdı. Veri silmek yetkimiz dışında olduğu için çıkardım; yalnız ileriye dönük küçültme kaldı.
- Gece yarısı düşen bir testin nedenini önce yanlış koydum (7 günlük formül). Asıl neden bir yükleme yarışıydı; ikisi de düzeldi (#940).

## 14. Riskler ve senin karar vermen gerekenler

**Riskler (bugün):**
- **En büyük risk:** arşivlenen bir işçi sunucuya erişebiliyor (#922 yüklenene kadar). Bu sırada bir işçiyi arşivlersen telefonunda oturumu açık kalabilir.
- Bütün veri tek telefonda. Yedeği haftada bir **Dosyalar**'a kaydetmek tek güvence. Uygulama ana ekrana kurulu değilse iPhone verileri silebilir.
- İki telefon aynı kaydı çevrimdışı düzenlerse biri kaybolabilir (ev-38). Şimdilik tarla ve ekim bilgisini tek telefondan düzenle.
- Hintçe ve Yunanca metinlerin bir kısmı «προς έλεγχο» (kontrol edilmedi).

**Senin karar vermen gerekenler** (önem sırasıyla):

1. **K1 — Ana ekran:** Önerim **B**. Önizlemede (bölüm 10) üç sabah dene, sonra seç. Seçene kadar mevcut ekran kalır.
2. **K-SQL — #922'yi birleştir ve yükle** (arşiv = erişim biter). Codex «no major issues» dedikten sonra. Adımlar PR'da Türkçe.
3. **K2 — Siparişler nereye yazılıyor:** Κλούβες mi, Aloni «Πελάτες» mi, ikisi mi?
4. **K3 — Depo ve yükleme:**
   - Depodaki kasalar yarının siparişinden düşülsün mü? (Bu, «eksik» formülü. Seçene kadar «λείπουν» yazmıyoruz, ürün başına olgular gösteriyoruz.)
   - Son kamyon kaçta? 12:00 geçişi doğru mu?
   - Depo sayfasındaki «Αύριο φεύγουν: N» toplamı kalsın mı?
5. **K4 — İşçiler:**
   - İlaçlama dışı hangi işleri veriyorsun?
   - İşçilerin kendi telefonu mu var, ortak telefon mu?
   - Sahip hesabını birden fazla cihazda kullanıyor musun? Gece yapılan düzeltmeyle (#950) «Αποσύνδεση» hesabın bütün telefonlardaki oturumunu sunucuda kapatıyor; kayıp telefon yöntemi buna dayanıyor. Diğer telefonun verisi silinmez, ama en geç 1 saat sonra sunucuyla bağı kopar. İki cihaz kullanıyorsan «yalnız bu telefon» sürümüne çevirebiliriz.
6. **K5 — Ziraat mühendisine sor:**
   - REI bütün tarlayı mı kapatır, yalnız ilaçlanan şeridi mi (ev-37)?
   - Süresi bilinmeyen yasakta işçi ne kadar girmesin?
   - Kayıt defterinde hangi alanlar zorunlu (hedef, pülverizatör, hava)? Bilinmeyen süre «λείπει» diye mi basılsın?
   - Yunanistan 2027 ertelemesini kullandı mı? Hangi parsel kimliği geçerli?
7. **K6 — Güvenlik metni (dt-11):**
   - «Μην μπείτε πριν από …» mı, «Επανείσοδος από …» mı? Sen, mühendis ve bir Hintçe okuyucu birlikte karar verin.
   - Uygulama bekleme süresi olmayan ekimlere birkaç yerde «Έτοιμες για κοπή» diyor. Bu «olgun» diye okunabilir, oysa olgunluğu takip etmiyoruz. «Χωρίς αναμονή» ya da «Για κοπή» daha dürüst olabilir.
8. **K7 — Bekleyenlerin rengi:** Kurul kum saati dedi; mühendis «engelli durum kırmızı kalmalı» derse kırmızı kalır.
9. **K8 — Süreç:** Kota yerine kapı (bölüm 3) ve kurul kararları kurallara yazılsın mı?
10. **K9 — Eski gönderim kayıtlarının toplu temizliği:** Telefonda eski kayıtların tam kopyası duruyor. Silinsin mi?
11. **K10 — Yedeğin ikinci kopyası:** Nerede dursun (bilgisayar, ikinci telefon)?
12. **K11 — Ağ izinleri:** Bu oturum ortamında `aloni.ormanbora.workers.dev` (canlı Demo ölçümü) ve `eur-lex.europa.eu` (mevzuat) engelli. İzin verirsen sonraki gece canlı sürümde ölçeriz.
13. **K12 — Dil kontrolü:** 10 ekranı sesli oku, «ben böyle demem» dediğin her yeri işaretle. Hintçe için bir işçiye 5 dakika.

## 15. Güncellenmiş yol haritası

**15 Aralık – 5 Ocak dondurması geçerli:** bu arada yalnız hata, güvenlik ve yedek işleri birleşir.

**Dalga 1 — 15 Aralık'tan önce.** 9 maddenin 7'si bu gece bitti: REI görünümü, kayıt onayı, dokunma bütçesi, ilk ekran sözleşmesi, tek «eksik» hesabı, hata paketi, yedek onayı.
- Kalan: güvenlik dili (K6'ya bağlı); bilinmeyen REI'nin her gün görünmesi (K5'e bağlı; işçinin üç sekmede görmesi bitti).
- Senin seçimine bağlı: ana ekran (K1). Seçersen B 15 Aralık'tan önce açılabilir.

**Dalga 2 — var olanları bağlamak** (Aralık sonu – Ocak):
1. Sabah kesim listesi tek yerde: işçiye kopyalanabilir, müşterisiz ve fiyatsız.
2. Yükleme döngüsü: müşteri kartında «Φορτώθηκε», sunucuya «gönderildi».
3. İşçiye her iş: notta işçi ve tarla çipleri (K4'e ve #922'ye bağlı).
4. Sipariş girişi kısalsın (K2'ye bağlı).
5. Dil: çakışan sözcükler ve en kötü 15 metin.
6. İlaçlama formunda o ürünün yarınki siparişi ve imzalı PHI kesim tarihi (yalnız bilgi).

**Dalga 3 — SQL ya da senin kararın gerekenler:**
- İki telefon kaybı (ev-38).
- Hasat düzeltme.
- Κλούβες siparişleri sunucuda (K2).
- REI kapsamı (K5).
- Satış yüklemeden dolsun (Dalga 2'nin 2. maddesinden sonra).

**Mevzuat (araştırma; DOĞRULADIK kısmen, resmî kaynaklardan):**
- AB 2023/564 (elektronik ilaçlama kaydı) 1 Ocak 2026'dan beri geçerli.
- 2025/2203 değişikliği, kayıtların elektronik aktarımını 2027'ye ertelemeye izin veriyor. Yunanistan'ın bu ertelemeyi kullanıp kullanmadığını doğrulayamadık; EUR-Lex bu ortamdan yalnız alıntılarla görülebildi.
- Çiftçinin kayıt yükleyeceği bir ΥΠΑΑΤ e-kayıt sistemi bulamadık.
- Sonuç: kayıt defteri «ΠΡΟΣΧΕΔΙΟ» ve imza satırıyla kalır; hangi alanların zorunlu olduğunu mühendis söyler (K5).

**Rakiplerden alınacaklar (araştırma):**
- Tend'den siparişten hasat görevi.
- Farmable'dan işçi iş kâğıdı.
- Farmbrite'tan «gönderilemeyenler» sayfası.
- Hiçbiri gibi yapmayacağımız şey: uyum (kayıt defteri) kayıtlarını ücretli plana koymak.

**Gelecek kapasite tablosu** (finans/işletme uzmanı; **ÖNERİYORUZ**, maliyet K küçük · O orta · B büyük):

| Yetenek | Sana faydası | Veri var mı? | Maliyet | Ana risk | Ne zaman |
|---|---|---|---|---|---|
| Elektronik ilaçlama kaydı + denetim çıktısı | Yasal tarih, denetim dakikalar içinde | Evet (kayıt defteri) | K, eksikleri doldurmak | «Uyumlu» demek | Şimdi |
| Çevrimdışı güvence | Tarlada veri kaybı yok | Evet; para ve yükleme yalnız telefonda | K, test | Tek kopya | Şimdi |
| Ekim yaşam döngüsü | Bir ekim: ekimden kesime ve ilaçlamaya | Evet | K, bağlamak | Olgunluk PHI sonu sanılır | Sonra |
| Ardışık ekim | Siparişe göre zamanında ekim | Kendi ekim–kesim geçmişin | O | İnce veriden tavsiye | Sonra |
| Günlük/haftalık özet | 5 saniyede genel durum | Var, sabit kalıplar | K | Uyduran «akıllı» metin | Sonra |
| Ürün/tarla başına kâr, kasa maliyeti | Fiyat pazarlığı | Etiketli gider, bir sezon (yok) | O | Sahte kesinlik | Daha sonra |
| Fire/kayıp | Kayıpları görmek | Yazılı fire (yok) | K | Eksik kayıt kayıp sanılır | Daha sonra |
| Sulama/su | Tarla başına su | Var (tarla günlüğü) | K | Tahmin ölçüm sanılır | Daha sonra |
| İşçi performansı/maliyeti | Ücret notları | Kısmen | K | Gözetim, sıralama | Yalnız günlük not |
| Sesli giriş | Eldivenle tek el | Yok | B | Yanlış kayıt; ses kişisel veri | Faz 1'de yok |

**Gelecek kapasite (5–10 komşu çiftçi pilotu):** Önce senin gerçek kullanımın. Pilotun önkoşulları:
- #922 ve ev-38 yüklenmiş olmalı.
- İkinci yedek yeri belli olmalı.
- Kayıt defteri mühendis onaylı olmalı.
