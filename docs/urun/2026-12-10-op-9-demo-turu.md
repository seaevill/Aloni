# op-9 (A): 120 saniyelik rehberli Demo turu, senaryo ve başlık taslakları

Tarih: 10 Aralık 2026. Hazırlayan: aloni-gelistirme. Durum: **yalnızca belge ve 8 resim; uygulamada hiçbir şey değişmedi, uygulamaya tek bir metin eklenmedi.** Teknik ek (İngilizce, ölçümler ve yapım taslağı): `docs/reviews/2026-12-10-op-9-demo-tour-technical.md`.

Senin sözün (10 Aralık, sohbet): «Ticari demo için en fazla 120 saniyelik isteğe bağlı rehberli çiftlik senaryosu hazırla.» ve «ALONI'nin amacı daha fazla yazılım üretmek değil, çiftliğin daha az emekle daha güvenli ve daha kârlı çalışmasını sağlamaktır.» Ana hedef: çiftçi **okumadan** ne yapacağını anlasın.

Sağ kolun okuması (senin sözün değil, onayın yok): tur yalnız **Demo çiftlikte** çalışır, **kullanıcı başlatır ve kapatır**, **izleme yoktur**. İtirazın varsa söyle.

Etiketler: **KANIT** = ölçtüm ya da dosyada gösterebiliyorum. **TAHMİN** = makul ama ölçmedim. **BİLİNMEYEN** = bilmiyorum; ne gerektiğini yazdım. Tüm ölçümler Demo çiftlikte, bilgisayarda (Chromium, 375 px), sabit saatte (20 Kasım 2026, 12:30 Atina); iPhone Safari'de değil.

## 1. Kısa özet

1. **Senaryo hazır: 8 adım, toplam 102 saniye** (üst sınır 120). Her adım bugünkü uygulamada **var olan** bir ekranı gösterir; olmayan hiçbir özellik vaat edilmiyor. (KANIT: 8 ekranı kendi derlediğim sürümde açıp resmini aldım.)
2. **Tur için «Πλήρης σεζόν» Demo'su gerekir** («Επίδειξη: πλήρης σεζόν (90 ημέρες)»). Klasik Demo'da (aynı saatte) tarla giriş yasağı satırı, planlanmış iş (yani işçi kartı) ve «Δεν κόβονται» satırı yok; yalnız 3 sipariş satırı var. Adım 1, 4 (yarısı), 5 ve 6 boş kalırdı. (KANIT: iki Demo'yu aynı saatte açıp saydım.)
3. **Demo bir gün içinde bayatlıyor:** Demo'yu yükledikten yaklaşık 1 gün sonra «Επανείσοδος έως …» (tarlaya giriş yasağı) satırı ekrandan kayboluyor; kesim satırları, bilinmeyen bekleme ve defter kalıyor. Tur her başladığında Demo'yu yeniden yüklemek bu sorunu çözer; ama senin Demo'da yaptığın denemeleri siler. **Karar 5.** (KANIT: 20 Kasım'da yükleyip saati +6 saat, +1, +3, +8 gün ileri aldım.)
4. **Yeni Yunanca metin gerekiyor** (9 başlık/cümle + 5 düğme). Çoğu kelime bugün ekranlarda zaten var; ama sözlükte (`glossary-el.md`) olmayan her kelimeyi «Bora onayı gerek» diye işaretledim (bölüm 3). Uygulamaya hiçbir metin eklemedim.
5. **İlk yükleme payı çok dar:** ilk açılışta indirilen kod sınırının altında yalnız **~1 KB** boşluk var (198.891 / 199.902 bayt, sıkıştırılmış; kendi derlediğim sürümde; CI'daki sürüm biraz farklı olabilir). Tur kodu ayrı bir parça olarak, gerektiğinde yüklenir, bu sayıya girmez; ama «Ξενάγηση» satırı ilk yüklemeye ~0,3 KB ekler. Sığar ama dar. (KANIT: ölçüm; TAHMİN: 0,3 KB.)
6. **Kodsuz alternatif:** aynı 8 adımı Demo'dan ekran videosu olarak çekmek (uygulamaya sıfır kod, sıfır bayt). Bakımı: ekranlar değişince yeniden çekmek. Karar 10.

## 2. Senaryo: 8 adım, 102 saniye

Resimler 375 px, sezon Demo'su; **lime çerçeve + alttaki kart yalnız taslak çizimidir** (turun son tasarımı değil, adımın neye benzeyeceğini göstermek için resme ekledim). Adımlar kendiliğinden ilerler (aşağıdaki «saniye» kadar sonra) ya da «Επόμενο» düğmesine dokunulur; «Παύση» ve «Κλείσιμο» her zaman ekranda. Tur **çiftlik kaydı yazmaz**; yalnız cihazın kendi ayarını yazar (hangi sekme açık: `ui_state`; işçi görünümü: `worker_view`, bugünkü Demo düğmesi de aynısını yapıyor). Karar 5(a) seçilirse tur başında Demo satırları yeniden yüklenir (yalnız Demo): kullanıcı turun altındaki düğmelere dokunamaz, tur ekranları kendisi açar.

| # | Ekran ve öğe (bugünkü) | Sn | Neyi vurgular | Tek cümle: çiftçinin hangi derdi | Kullanıcı eylemi |
|---|---|---|---|---|---|
| 1 | **Σήμερα**, üstteki «Συνθήκες» kartında kırmızı kilitli satır (`rei-today`): «Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00» | 12 | o satır | İlaçlamadan sonra tarlaya giriş yasağı kaçmaz: gün açılınca ilk gördüğün şey bu. | kendiliğinden ya da «Επόμενο» |
| 2 | **Σήμερα**, aynı kart, «Άγνωστη αναμονή · Ράχη» satırı (`urgent`) | 12 | o satır | Bekleme süresi bilinmeyen ekim «serbest» sayılmaz; uygulama tahmin etmez. | kendiliğinden ya da «Επόμενο» |
| 3 | **Σήμερα**, «Για κοπή σήμερα» bloğu (`cut-head` + ilk 2 satır): «4 φυτεύσεις», «Τελευταία κοπή …», «Κοπή» düğmesi | 14 | blok başlığı ve ilk iki satır | Bugün hangi ekim kesilebilir: yalnız bekleme süresi olmayanlar; her satırda son kesim. | kendiliğinden ya da «Επόμενο» |
| 4 | **Παραγγελίες** sekmesi, üstteki «Αύριο φεύγουν» (`loads-days`) ve «Δεν κόβονται: Αντίδια, Ρόκα» (`loads-nocut`) | 14 | iki düğme + «kesilmeyenler» satırı | Sipariş ve kesim yan yana: yarın ne çıkıyor, hangi ürün kesilemiyor. (Kasa toplamı **yok**: bkz. 5.4.) | kendiliğinden ya da «Επόμενο» |
| 5 | **İşçi ekranı** (Demo'da «Προβολή εργάτη»), ilk iş kartı (`worker-job`): ürün, doz (yalnız okunur), büyük «Έγινε» / «Δεν έγινε» | 16 | iş kartı | İşçi bugünkü işi görür; «Έγινε»ye dokununca bir onay formu açılır (başlangıç saati, saat, not); dozu değiştiremez. İlaçlamadan sonra giriş yasağı sürüyorsa «Έγινε» kilitli kalabilir. | kendiliğinden ya da «Επόμενο» |
| 6 | **İşçi ekranı, Hintçe** (aynı kart) | 12 | aynı kart, Hintçe | Yunancayı rahat okumayan işçi kendi dilinde görür. | kendiliğinden ya da «Επόμενο» |
| 7 | **Άλλα → Αρχείο ψεκασμών** üstü: «ΠΡΟΣΧΕΔΙΟ» uyarısı + «10 εγγραφές χρειάζονται συμπλήρωση» (`register-draft`, `register-cause`) | 14 | uyarı ve eksik listesi | İlaçlama defteri denetim için hazırlanır, eksikleri söyler; **imzayı insan atar**. | kendiliğinden ya da «Επόμενο» |
| 8 | **Σήμερα** (başa dönüş), alt çubuk | 8 | alt çubuk | Ekranlar sinyal olmadan da açılır. (Demo'da kayıtlar telefonda kalır, hiçbir yere gönderilmez; gerçek çiftlikte gönderim ayrı bir konu, tur onu göstermez.) | «Κλείσιμο» (tur biter, kullanıcı Σήμερα'da kalır) |
| | **Toplam** | **102** | | Başlangıç kartı («Ξεκινάμε») sayılmaz: kullanıcı dokunana kadar bekler. | |

Not (4. resim): Παραγγελίες'in alt kısmında, op-3'ün açık sayım sorunlarının olduğu soluk kasa/depo satırları görünüyor; tur yalnız üstteki çerçeveyi vurgular, o satırlara dikkat çekmez. Not (6. resim): «Μετάφραση προς έλεγχο…» uyarısı işçi ekranının en üstündedir (resmin kırpılan kısmı); resimde görünmez ama ekranda vardır (`lang.review`).

Resimler: ![1](../design/v2/shots/op-9-step-1-375.png) ![2](../design/v2/shots/op-9-step-2-375.png) ![3](../design/v2/shots/op-9-step-3-375.png) ![4](../design/v2/shots/op-9-step-4-375.png) ![5](../design/v2/shots/op-9-step-5-375.png) ![6](../design/v2/shots/op-9-step-6-375.png) ![7](../design/v2/shots/op-9-step-7-375.png) ![8](../design/v2/shots/op-9-step-8-375.png)

Dosyalar: `docs/design/v2/shots/op-9-step-1-375.png` … `op-9-step-8-375.png`.

**Sağlama (KANIT).** Her adımın öğesi sezon Demo'sunda, sabit saatte, 375 px'te gerçekten var (teknik ekte her birinin konumu ve boyu yazılı). Adım 8'in dayanağı **dar**: `lazy-screens-offline.spec.ts` yalnız Άλλα altındaki ekranların (defter, haftalık rapor, bilgi, işçiler) sinyal kesilince açıldığını, `offline-chip-no-overlap.spec.ts` yalnız «Εκτός σύνδεσης» çizgisinin Σήμερα'da bir şeyin üstüne binmediğini sınıyor; ikisini bugün yeniden çalıştırdım: **13 test geçti** (Chromium; CI'da WebKit). Sinyalsiz kayıt tutmak ya da işçi ekranını sinyalsiz kullanmak bu testlerle **sınanmış değil** (BİLİNMEYEN), Demo'da ise kayıtlar zaten hiçbir zaman gönderilmez. Turun kendisi sinyali kesip göstermez: adım 8 yalnız «ekranlar sinyalsiz açılır» **sözü**, canlı gösteri değil (telefon uçak modundaysa mevcut «Εκτός σύνδεσης» çizgisi zaten görünür; tur bunu kullanabilir, **TAHMİN**).

**Bilerek koymadığım:** ilaç/hasat formunu açıp doldurmak (form açmak veri yazmaz ama tura dokunma izni vermek riski büyütür); kasa toplamları (op-3'te sayım hataları açık); «verim», «kâr» gibi sözler (uygulamada yok).

### Bekleyen önizlemeler (yalnız «onaylanırsa»)

- #1272 (op-4, Παραγγελίες tek bölüm): onaylanırsa adım 4'ün çerçevesi değişir.
- #1275 (hata-164, kilit rozeti kartın ilk satırı): onaylanırsa adım 5 ve 6'da kartın üstüne kilit satırı gelir (Hintçe dahil).
- op-2 (Σήμερα'nın hangi sıralaması): seçimine göre adım 1–3'ün öğeleri yer değiştirir. **Turu bu üç karardan sonra yapmak daha ucuz.** (TAHMİN)

## 3. Başlık taslakları (Yunanca) ve hangi kelimeler senin onayını bekliyor

Kural: ekranda **okuma** en aza iner; her adımda 1 başlık (≤3 kelime) + en çok 1 kısa cümle. Yeni Yunanca metin senin kararın: hepsi **TASLAK**. Yöntem: bir kelime, `docs/i18n/glossary-el.md` içinde **aynen** (büyük/küçük harf ve vurgu farkı sayılmadan) geçiyorsa «sözlükte» sayıldı; çekim eki farklıysa (örn. «ψεκασμών», sözlükte «ψεκασμός» var) **sayılmadı**. Sözlükte olmayan her kelime **«Bora onayı gerek»**. Bunlardan bugün ekranlarda zaten geçenleri ayrıca yazdım («ekranda var»): hâlâ onayın gerekir ama sıfırdan uydurulmuş değil. Hintçe: yeni Hintçe metin **yok**; 6. adımda yalnız bugünkü Hintçe ekran görünür (tamamı «προς έλεγχο»).

| # | Yunanca taslak (başlık / cümle) | Türkçe anlamı | Sözlükte | Bora onayı gerek, **ekranda var** | Bora onayı gerek, **yeni** |
|---|---|---|---|---|---|
| 0 | «Ξενάγηση» / «Δείτε μια μέρα στο κτήμα επίδειξης.» | Tur / Demo çiftlikte bir güne bakın. | κτήμα, στο | Δείτε, επίδειξης, μια | **Ξενάγηση, μέρα** |
| 1 | «Επανείσοδος» / «Μην μπείτε στο χωράφι μέχρι τη λήξη.» | Tarlaya yeniden giriş / Süre bitene kadar tarlaya girmeyin. | Επανείσοδος, στο, τη, χωράφι | Μην, μπείτε, μέχρι, λήξη | – |
| 2 | «Άγνωστη αναμονή» / «Άγνωστο δεν σημαίνει ελεύθερο.» | Bekleme bilinmiyor / Bilinmiyor, serbest demek değildir. | αναμονή, δεν | Άγνωστη, Άγνωστο, σημαίνει, ελεύθερο | – |
| 3 | «Για κοπή σήμερα» / «Μόνο χωρίς αναμονή.» | Bugün kesilecekler / Yalnız bekleme süresi olmayanlar. | Για, κοπή, σήμερα, χωρίς, αναμονή | Μόνο (ekranda var) | – |
| 4 | «Παραγγελίες» / «Τι φεύγει και τι δεν κόβεται.» | Siparişler / Ne çıkıyor, ne kesilmiyor. | και, δεν | Τι, τι (ekranda var), Παραγγελίες (sözlükte tekil «παραγγελία» var), φεύγει | **κόβεται** |
| 5 | «Σημερινές δουλειές» / «Έγινε ή δεν έγινε. Η δόση δεν αλλάζει.» | Bugünkü işler / Yapıldı ya da yapılmadı. Doz değişmez. | Σημερινές, δουλειές, Έγινε, έγινε, ή, δεν, δόση | Η (ekranda var), αλλάζει | – |
| 6 | «Εργάτης» / «Ελληνικά · हिन्दी» | İşçi / Yunanca · Hintçe (dil adları bugünkü dil düğmesindeki yazı) | Εργάτης | Ελληνικά | – |
| 7 | «Αρχείο ψεκασμών» / «Το υπογράφει υπεύθυνο πρόσωπο.» | İlaçlama kaydı / Sorumlu bir kişi imzalar. | – | Το (ekranda var), Αρχείο, ψεκασμών, υπογράφει, υπεύθυνο, πρόσωπο | – |
| 8 | «Δουλεύει και χωρίς σήμα.» (bugünkü ilk-açılış kartındaki cümle aynen) | Sinyal olmadan da çalışır (bugünkü ilk-açılış kartının cümlesi). | και, χωρίς | Δουλεύει, σήμα | – |
| düğmeler | «Ξεκινάμε» · «Επόμενο» · «Παράλειψη» · «Κλείσιμο» · «Παύση» | Başlayalım · Sonraki · Atla · Kapat · Duraklat | Κλείσιμο | Ξεκινάμε, Επόμενο, Παράλειψη (bugünkü ilk-açılış düğmeleri) | **Παύση** |

Notlar:

- «Μην μπείτε» tasarım planında senin cevabını bekleyen bir soru (dt-11: blok başlığı olarak). Burada başlık değil cümle olarak kullandım; yine de senin onayın gerekir.
- Hiçbir cümlede «güvenli» yok (kural 4); «ώριμες» demiyorum; adım 3'ün cümlesi yalnız «bekleme süresi yok» diyor.
- Türkçe ve İngilizce karşılıklar (uygulamada 3 dil eşit tutuluyor) onayından sonra yazılır; Hintçe başlık **önermiyorum** (kontrol edecek kimse yok).
- Giriş satırının adı da senin kararın: «Ξενάγηση» yeni kelime; sözlükte olan seçenek «Επίδειξη» (zaten Demo grubunun başlığı).

## 4. Nasıl yapılır (özet; ayrıntı teknik ekte)

- Mevcut ekranların **üstüne** ince bir katman: karartma, vurgulanan öğenin çevresinde çerçeve, kart (başlık, cümle, «Επόμενο», «Παύση», «Κλείσιμο»). Yeni ekran çizilmez; tur gerçek ekranları gösterir.
- **Giriş:** Άλλα → Ρυθμίσεις, Demo kutusunda tek satır, **yalnız Demo çiftlik açıkken**. Σήμερα ekranına bir şey eklenmez (yükseklik ve dokunma bütçeleri bozulmaz). Karar 2.
- **Kapatma her yerde:** her adımda «Κλείσιμο» (≥ 56 px, işçi ekranındayken 72 px), Esc, geri hareketi. Kapanınca dil, işçi görünümü ve çiftlik tur öncesine döner; kullanıcı Σήμερα'ya düşer.
- **Ağ yok, izleme yok:** tur hiçbir istek atmaz, hiçbir şey saymaz, hatırlamaz (bitti/başladı bilgisi bile saklanmaz). Kod ve metinler servis işçisinin önbelleğine girer, ilk oturumda da internetsiz çalışır (bugünkü ayrı yüklenen ekranlarla aynı kural).
- **Veri yazmaz:** tur yalnız ekranı değiştirir. Cihazın kendi ayarları (hangi sekme açık, işçi görünümü) bugün de sekme değiştirince yazılıyor; test bunları ayrıca listeler, çiftlik verisi ve gönderim kuyruğu **birebir aynı** kalmalı.
- **Hareket:** titreme, yanıp sönme, geri sayım animasyonu yok (tasarım planı §3 yasakları). «Hareketi azalt» açıksa tur **duraklatılmış** başlar.
- **Genişlik:** 320, 375, 390, 430 px.
- **Boyut (ESTIMATE):** tur kodu + stil + 3 dilde metin **≈ 4–5 KB (sıkıştırılmış), gerektiğinde yüklenen ayrı parça**; karşılaştırma: Παραγγελίες ekranı 3,0 KB, Αρχείο ψεκασμών ekranı 5,0 KB (KANIT: derleme çıktısı). İlk yüklemeye giren: ≈ 0,2–0,4 KB (giriş satırı + «Ξενάγηση» yazısı); boşluk ≈ 1,0 KB (KANIT). Üç PR'da yapılır (≈ 420 + 400 + 250 satır, TAHMİN).
- **Testler:** yalnız Demo'da başlar; her adımda kapanır; çiftlik verisi değişmez; ağ isteği 0; hareketi azalt; 4 genişlik; erişilebilirlik denetimi; ilk yükleme bütçesi aynı; «kaçma denemesi» testleri (vurgulanan «Νέος ψεκασμός» düğmesine dokunmak form açmaz; «Έγινε»ye dokunmak işi bitirmez).

## 5. Bugünkü ekranlardan bulduklarım (turu etkiler)

1. **Demo bir günde bayatlıyor (KANIT).** Bkz. özet 3. Giriş yasağı adımı (1) ve işçi ekranındaki kilit satırı yalnız taze yüklemede var. Çözüm: turun başında Demo'yu yeniden yüklemek (karar 5). **BİLİNMEYEN:** gerçek bir satış gösterisinde Demo'nun ne kadar önce yüklendiği.
2. **Hintçe işçi ekranının en üstünde «Μετάφραση προς έλεγχο από φυσικό ομιλητή» uyarısı var (KANIT: `lang.review`, ekranı Hintçe açıp gördüm; 6. resmin kırpılan kısmında kalıyor).** Hintçe metinlerin hepsi hâlâ kontrol bekliyor. Ticari izleyici bu uyarıyı görür. Seçenekler: olduğu gibi göstermek (dürüst), adımı çıkarmak, ya da kontrolden sonra eklemek. Karar 7.
3. **Defter ekranı «ΠΡΟΣΧΕΔΙΟ» ve «10 εγγραφές χρειάζονται συμπλήρωση» gösteriyor (KANIT, resim 7).** Dürüst ve kurala uygun (uygulama imzalamaz), ama bir alıcıya «eksik defter» gibi görünebilir. Karar 8.
4. **Σήμερα'da «bugün kaç kasa kesilecek» yok; Παραγγελίες'te kasa toplamı güvenilir değil (KANIT, SKOR.md ve op-2/op-3):** altı sayım hatası açık. Bu yüzden adım 4 kasa toplamı **göstermiyor**; yalnız «yarın hangi ürün kesilmiyor» diyor. Formül kararını verdiğinde (op-3) bu adım zenginleşebilir.
5. **İşçi ekranında ilk gün gizlilik kartı açık geliyor (KANIT: işçi ekranını ilk açışta aldığım görüntü; op-5 de aynısını ölçmüştü):** iş kartı ilk ekranın altında kalıyor. Tur kartı kendisi kaydırıp gösterir; «Κατάλαβα» düğmesine **dokunmaz** (o bir kayıt yazar).

## 6. Senin vereceğin kararlar

Her birinin yanında benim önerim var (karar senin):

1. **Tur hangi dil(ler)de?** Öneri: başlıklar **Yunanca + Türkçe + İngilizce** (uygulamada üç dil eşit tutuluyor), Hintçe başlık yok; 6. adımda yalnız bugünkü Hintçe ekran.
2. **Giriş yeri ve adı?** Öneri: Άλλα → Ρυθμίσεις → Demo kutusunda «Ξενάγηση» satırı (yalnız Demo'da). Alternatifler: Demo şeridinde küçük düğme (şerit «hiçbir zaman kapatılamaz» kuralıyla çakışır, önermem); Demo yüklenince Σήμερα'da kart (ilk ekranı uzatır). Ad: «Ξενάγηση» (yeni kelime) ya da sözlükteki «Επίδειξη».
3. **Başlıklar** (bölüm 3): her kelimeye onay, ya da yerine senin sözün.
4. **Hangi 6–9 an?** Önerdiğim 8. Çıkarılabilecek: 2 (bekleme bilinmiyor), 6 (Hintçe), 7 (defter). Eklenebilecek (hiçbiri henüz çerçevelenmedi): Αποθήκη, Ταμείο, hava sayfası, haftalık rapor.
5. **Tur nasıl başlasın?** (a) Her başlangıçta sezon Demo'sunu yeniden yükle (öneri; Demo'daki denemelerini siler, ilk kartta yazar, «Κλείσιμο» ile vazgeçilir); (b) olan Demo'da çalış, verisi olmayan adımı atla (giriş yasağı adımı çoğu gün düşer).
6. **Adımlar kendiliğinden mi ilerlesin, dokununca mı?** Öneri: kendiliğinden (okumadan izlenebilir), «Παύση» ile durdurulur, «hareketi azalt» açıksa duraklatılmış başlar. Dokununca-ilerle seçersen 120 sn sınırı kullanıcının hızına kalır.
7. **Hintçe adım** (5.2): olduğu gibi / çıkar / Hintçe kontrolünden sonra.
8. **Defter adımı** (5.3): «ΠΡΟΣΧΕΔΙΟ + eksikler» olduğu gibi mi, yoksa başka bir an mı?
9. **Son adım («Δουλεύει και χωρίς σήμα.»):** bugünkü ilk-açılış kartının cümlesi aynen, yalnız «ekranlar sinyalsiz açılır» anlamında; kayıt gönderimi hakkında söz yok. Böyle mi kalsın, yoksa adım kaldırılsın mı?
10. **Hiç kod yazmayalım mı?** Aynı 8 adımı ekran videosu olarak çekmek, «daha az yazılım» ilkene en yakın yol. Tur, ekranlar değişince bakım ister; video da yeniden çekim ister. İkisinin bakım yükü: **BİLİNMEYEN** (ekran değişim hızına bağlı).

## 7. Sıradaki adım

Karar 1–10'dan sonra B aşaması: önce 320/375/390/430 px **önce/sonra önizlemesi** (kurallar: görsel öneri doğrudan canlıya girmez), sonra üç küçük PR. Sen «tamam» demeden uygulamaya tek satır girmez.
