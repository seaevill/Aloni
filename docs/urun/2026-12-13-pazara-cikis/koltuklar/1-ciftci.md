# Koltuk 1 – ÇİFTÇİ (lp-1): bir çiftlik günü, Demo «πλήρης σεζόν»

**Nasıl denendi:** Depo `origin/main` **f5493b6**. Uygulama Chromium'da, 375×812 boyutunda açıldı. Demo «Επίδειξη: πλήρης σεζόν (90 ημέρες)» yüklendi, saat **Pazar 13 Aralık 2026, 05:00 (Atina)** olarak sabitlendi. Her iş, Demo'nun yeni yüklendiği Σήμερα ekranından başladı. Dokunuşları ve kaydırma piksellerini bir betik saydı (betikler: `scratchpad/lp1/`).
**Sınır:** Bu ortamda WebKit yok. iPhone'da tarih/saat seçicinin kaç dokunuş tuttuğu ve ekranın hızı **BİLİNMEYEN**. İşçi ekranını yalnız sahibin Demo önizlemesinden («Προβολή εργάτη») gördüm. İşçinin kendi telefonu ve sunucu senkronu denenmedi (**BİLİNMEYEN**). Hiçbir yere bir şey yazılmadı ya da gönderilmedi.

## En önemli 5 bulgu

1. **Sabah «kim giremez» sorusu 0 dokunuşla cevaplanıyor, «kaç kasa keseceğim» sorusu hiç cevaplanmıyor.** Σήμερα yalnız bugünkü siparişten söz ediyor: «Δεν υπάρχουν παραγγελίες για σήμερα.» Yarının kesimi için önce Παραγγελίες → «Αύριο»'ya gitmek, sonra hesabı kafadan yapmak gerekiyor. Örneğin «Παραγγέλθηκαν 20 · στην αποθήκη: 46» yazıyor, kesilecek sayı yazmıyor. Hangi tarladan kesileceğini görmek için de Σήμερα'ya dönmek gerekiyor: toplam **6 dokunuş, 330 px**. Defterin sağ sütunu (ürün toplamları) bu işi tek bakışta görüyordu. **KANIT:** ölçüm `walk-results.jsonl` «tomorrow»; `reference/images/notebook-1.png`; resim `ciftci-yarin-375.png`.
2. **Sipariş yazmak defterden de Κλούβες'ten de yavaş, yarım kasa hiç yazılamıyor.** «2,5» ve «½» yazınca ekran şunu diyor: «Γράψτε αριθμό κλούβων (ακέραιο, μεγαλύτερο από 0).» Oysa defterde de Demo verisinde de yarım kasa bolca var («Ρόκα · 2½»). Κλούβες'teki «Αντιγραφή προηγούμενης μέρας» düğmesi burada yok. Müşteri sayfası **7.671 px** uzunluğunda. **KANIT:** `app/src/ui/Customers.tsx:132,154`, `app/src/i18n/ui.el.json:301`, `reference/klouves/index.html:172`; resim `ciftci-musteri-yarim-375.png`.
3. **REI (tarlaya yeniden giriş) tarla düzeyinde yalnız uyarı olarak gösteriliyor.** İşçi «Μην μπείτε στο χωράφι μέχρι Δευ 14 Δεκ, 04:59» yazısını gördüğü halde aynı tarladaki (Πευκάκια) κόλιανδρο'nun hasadını kaydedebildi: «Η συγκομιδή καταγράφηκε.» Sahip de REI'si süren bu tarlaya **bugün** için ilaçlama işi atayabildi ve iş formunda hiçbir uyarı çıkmadı. PHI tarafı sağlam: Ρόκα'da kayıt düğmesi kapalı. **KANIT:** `scratchpad/lp1/safety.mjs`, `safety2.mjs`; `app/src/ui/HarvestForm.tsx:63,142,175` (yorum: «display only … nothing is blocked»). Karar ziraat mühendisinde (bekleyen ev-37).
4. **Kesim listesi açılırken bir an yanlış bir cümle gösteriyor.** Παραγγελίες'ten Σήμερα'ya dönüp «Για κοπή σήμερα ›» açınca önce «Δεν υπάρχουν φυτεύσεις για κοπή: ούτε μία φύτευση δεν βρέθηκε στα χωράφια.» çıkıyor. Bir başka denemede κόλιανδρο için «Επανείσοδος: άγνωστο» çıktı ve serbest ıspanak ile maydanoz listede yoktu. Doğru liste Chromium'da yaklaşık 80–200 ms sonra geliyor. iPhone'da bu sürenin ne kadar olduğu **BİLİNMEYEN**. Sebebi: veri daha yüklenmeden boş liste sayılıyor. **KANIT:** `repro-cut.mjs`, `repro-cut2.mjs`; `app/src/ui/TodaySheets.tsx:74-90` (`rows ?? []`).
5. **İşçi ekranı doğru yolda, ama üç engeli var.** İyi yanı: işi bitirmek 3 dokunuş, ürün ve doz kilitli, REI satırı en üstte. Engeller:
   - (a) İlk açılışta «Τα δεδομένα σας» (gizlilik) metni işi ilk ekranın altına itiyor: iş kartı 1.115 px'te başlıyor. «Κατάλαβα» denince 533 px'e çıkıyor.
   - (b) Hintçe ekranda «इस अनुवाद की जाँच बाकी है (προς έλεγχο)» damgası var. Çeviriyi henüz Hintçe bilen biri kontrol etmedi.
   - (c) İşçiye «kes» ya da «sulamaya bak» gibi bir iş verilemiyor. İş formu yalnız ilaçlama için: «Φυτεύσεις για ψεκασμό», «Ποιος θα ψεκάσει».
   **KANIT:** resim `ciftci-isci-hintce-375.png`, `scratchpad/lp1/job.txt`.

---

## 1. Günün adımları: ölçüm tablosu

Kaydırma = hedefi görmek için gereken en az kaydırma. Ekran yüksekliği 812 px, alt çubuk 57 px. Kaynak: `scratchpad/lp1/walk-results.jsonl` (KANIT, Chromium).

| Adım | Dokunuş | Yazı | Kaydırma | Takıldığım yer |
|---|---|---|---|---|
| 05:00 Σήμερα: kim giremez | 0 | 0 | 0 | Kırmızı satır «Πευκάκια · Επανείσοδος έως Δευ 14 Δεκ, 04:59» ilk ekranda. İyi. |
| «Άγνωστη αναμονή · Ράχη» neden? | 1 | 0 | 0 | «Δείτε γιατί» açık anlatıyor: «η ετικέτα δεν είναι υπογεγραμμένη». İyi. |
| Σήμερα'nın tamamını okumak | 0 | 0 | 935 | Sayfa 1.984 px. «Εργασίες» ve «+ Ανάθεση» 1.173 px'te, ilk ekranın altında. |
| Hava ayrıntısı | 1 | 0 | 0 | Saatlik tabloda rüzgâr yok, yalnız sıcaklık var. Gerçek çiftlikte saatlik veri hiç yok (`app/src/weather/hourly-demo.ts:1`). |
| İlaçlama kaydı (imzalı etiket) | 7 | 0 | 1.114 | Etiket kartı iyi: «Αναμονή … 7 ημέρες · Επανείσοδος … 24 ώρες · Μέγιστες εφαρμογές: 3», doz «Ίδια με την ετικέτα». Form 2.919 → 3.501 px uzunluğunda. |
| Yarın için: kaç kasa, hangi tarla | 6 | 0 | 330 | Kesilecek sayı yazmıyor. Panoda «Έτοιμες φυτεύσεις: 1» yazıyor ama hangi tarla olduğu yazmıyor. |
| Sahip hasadı, 12 kasa (düğmeyle) | 8 | 0 | 483 | «+10, +1, +1». Seçili satırda «ΜαϊντανόςΛάκκα» bitişik yazılıyor (hata-166). |
| Sahip hasadı, satırdaki «Κοπή» ile | 7 | 0 | 483 | Kısayol iyi. Ama «+» düğmesi «Κοπή»nun üstüne biniyor (resim `ciftci-sabah`). |
| «Φορτώθηκε», maydanoz, 4 müşteri | 7 | 0 | 0 | Depo sayısı 19 → 5 doğru düştü. |
| Yeni sipariş (ilk satır) | 6 | 1 | 574 | Gün kendiliğinden yarın geliyor. İyi. |
| Aynı müşteriye ikinci satır | 3 | 3 | 406 | Yarım kasa reddedildi. |
| İşçiye iş atamak | 7 | 0 | 1.052 | Yalnız ilaçlama atanabiliyor. REI süren tarla için uyarı yok. |
| İşçi ekranını Hintçe açmak (Demo yolu) | 5 | 0 | 297 | «Προβολή εργάτη» Ρυθμίσεις'in içinde saklı. |
| İşçi: «Έγινε» | 3 | 0 | 49 | Başlangıç saati için hazır seçenekler («πριν από 1 ώρα») var. İyi. |
| İşçi hasadı, 12 kasa | 7 | 0 | 935 | Gizlilik onaylanmadan «+10» düğmesi 2.041 px'te kalıyor. |
| Αρχείο ψεκασμών → Excel dosyası | 3 | 0 | 1.837 | CSV Yunanca, «ΠΡΟΣΧΕΔΙΟ» başlıklı. Sayfa 6.438 px. |
| Yedek (Εξαγωγή αντιγράφου) | 3 + «Το αποθήκευσα» + iPhone paylaşım penceresi | 0 | 1.283 | Bilerek böyle yapılmış: yedek, «Το αποθήκευσα» denince sayılıyor (`app/src/backup/export.ts:6-25`). iPhone'daki adım sayısı **BİLİNMEYEN**. |
| Ταμείο → «Έσοδο» | 3 | – | 0 | Alanlar: tutar, kategori, gün, ürün, not. Müşteri ve kasa bağlantısı yok. |
| Ημερολόγιο σεζόν | 2 | 0 | 438 | Geçmiş kayıtların aylık dökümü. Ekim planı değil. |

Sayfa boyları (KANIT): Παραγγελίες 3.363 px (Αύριο seçiliyken 4.211), Ρυθμίσεις και σύνδεση 3.872, Ταμείο 3.889, işçi ekranı 2.460, hasat formu 1.943, iş formu 2.086.

## 2. Kâğıt defter ve Κλούβες ile karşılaştırma

| İş | Defter / Κλούβες | Aloni | Hangisi iyi |
|---|---|---|---|
| Günün siparişi | Bir sayfa, müşteri sütunları, sağda ürün toplamı. Κλούβες: gün sayfası, sayı tuşları, «Αντιγραφή προηγούμενης μέρας», iki sayfanın uyuştuğunu gösteren «✓ Οι δύο σελίδες συμφωνούν» | Müşteri başına ayrı sayfa, yarım kasa yok, kopyalama yok | **Defter / Κλούβες** (TAHMİN, ölçüme dayalı) |
| Yarının ürün toplamı | Defterde elle toplanıyor | «Αύριο φεύγουν» panosu kendisi topluyor (Άνηθος 1½ … Σπανάκι 20) | **Aloni** |
| Müşteriye göre yükleme listesi | Defterin sütunları | «Αποστολή ανά πελάτη → Αύριο»: «Πελάτης Α Σπανάκι: 8 Ρόκα: 2½ … = 10½ κλούβες» | **Aloni**. Ama «Φορτώθηκε» düğmesi bu kartta yok, yalnız ürün sayfasında var (`app/src/ui/Orders.tsx:87`, `TomorrowSheet.tsx:60`). |
| İlaçlama, PHI ve REI | Defterde yok | Etiket, bekleme süresi, kilit, kayıt defteri taslağı | **Aloni**: tek başına para ödetecek kısım (TAHMİN) |
| Depodaki kasanın yaşı | Akılda tutuluyor | «6 ημέρες στην αποθήκη» gösteriliyor, ama yarının arzına yaşı ne olursa olsun sayılıyor | Belirsiz: soğuk oda sorusu (aşağıda) |

## 3. Yanlış ya da kafa karıştıran sözcükler (KANIT)

- **Εβδομαδιαία αναφορά**, kesilmiş 46 kasayı «Έτοιμες για κοπή 46» diye yazıyor. Bu «kesime hazır» demek, yani yanlış (`app/src/ui/cx/WeeklyReport.tsx:122`, `app/src/i18n/ui.el.json:4`; resim `ciftci-haftalik-375.png`). Aynı raporda ilaçlamalar tarih sırasında değil (12, 11, «04:59», 9, 10 Δεκ; `WeeklyReport.tsx:81` sıralamıyor). Bugünkü ilacın yanında tarih yok, yalnız «04:59» var.
- **Αρχείο ψεκασμών** kartında «Προϊόν: …» satırının hemen altında «Λήξη: 13 Νοε 2026» yazıyor. Burada ilacın bittiği saat kastediliyor, ama okuyan bunu ilacın son kullanma tarihi sanabilir. Excel dosyasında «Έναρξη;Λήξη» yan yana durduğu için orada anlaşılıyor.
- Ürün formunda «Αριθμός έγκρισης (**προαιρετικό**)» yazıyor, ilaçlama formu ise «Λείπει ο αριθμός έγκρισης … (χρειάζεται για τον έλεγχο)» diyor. Biri isteğe bağlı diyor, öteki denetim için gerekli diyor (`app/src/i18n/el.json:138,149`). ΟΣΔΕ kodunda da aynı durum var (`el.json:595`).
- Φυτά listesinde Σπανάκι «Σε αναμονή» görünüyor, oysa iki ıspanak ekiminden biri serbest. Liste bilerek en kötü durumu gösteriyor (`app/src/ui/Crops.tsx:62-70`). Güvenli ama yanıltıcı. «1 από 2 ελεύθερη» gibi bir yazı işi görür.
- Αποστολή ανά πελάτη'da «Ρόκα: 2½ **σε αναμονή**» yazıyor, oysa depoda 12 kasa roka var. Okuyan «roka gönderemem» sanabilir (TAHMİN).
- Hintçe REI satırında, Yunanca «Επανείσοδος έως» yazısının yanında Hintçe ay adı çıkıyor: «सोम, 14 दिस॰» (resim `ciftci-isci-hintce-375.png`).

## 4. Sonuç

### (1) Her gün kullanmak için şart olanlar
1. **Kesim sayısı.** Sabah tek ekranda, ürün başına «Παραγγέλθηκαν − στην αποθήκη = kesilecek X kasa», yanında tarla adı. Uygulama işi tarlalara bölmez, yalnız toplamayı ve çıkarmayı yapar. Beklemedeki ve bilinmeyen ekimler sayılmaz. Bu iş sırada bekliyor: ar-1a; ar-1b ve ar-1c ertelendi.
2. **Sipariş girişi Κλούβες kadar hızlı olmalı.** Gerekenler: yarım kasa, önceki günü kopyalama, bütün müşterilerin tek gün sayfası. Ya da Κλούβες resmî giriş yeri olarak kalır ve içe aktarma tek dokunuşa iner (bekleyen ar-6a).
3. **İşçinin kendi telefonu gerçekten çalışmalı.** Bu sürümde ekranda «Η σύνδεση λογαριασμού έρχεται σύντομα» yazıyor. Sunucu tarafını Demo'dan göremedim (**BİLİNMEYEN**).
4. **Ekran asla yanlış «yok» dememeli.** Yüklenirken «yükleniyor» yazmalı (bulgu 4).

### (2) Para ödemek için şart olanlar ve ne kadar
- Sadece güzel ekran yetmez. Ödeme sebebi iki şey olur (TAHMİN):
  - (a) Denetime hazır **Αρχείο ψεκασμών**. Bugün «10 εγγραφές χρειάζονται συμπλήρωση», yani ruhsat no, ΟΣΔΕ kodu, başlangıç saati ve BBCH eksik. Taslak ve dışa aktarma hazır, eksik alanları doldurmak çiftçiye kalıyor.
  - (b) Defterin ve Κλούβες'in yerini **tek başına** tutması. İki uygulama artı defter olursa ödemez.
- **Fiyat: TAHMİN, kanıtı yok.** Küçük bir aile çiftliği için ayda yaklaşık **5–15 €** (yıllık 60–150 €). Gerekçe: rakibi bedava (defter ve Bora'nın kendi Κλούβες'i). Çiftçi, ilaç denetimi derdini ve sezonda günde en az yarım saati kurtarıyorsa öder. Akılda tutulacak ölçü: ayda «bir kasanın parası» ile «bir işçi saati» arası. Kasa fiyatı ve yevmiye bende yok (**BİLİNMEYEN**). Pilot çiftçilere sorulmalı. Fiyat ve ödeme planı **Bora'nın kararı**.

### (3) Bu haliyle hiç kullanmayacakları (TAHMİN, ekrana bakarak)
- **Ταμείο:** siparişe, kasaya ve müşteriye bağlı değil, her satış elle yazılıyor. Veresiye defteri onay bekliyor.
- **Ημερολόγιο σεζόν:** ürün ürün geçmiş kaydı gösteriyor, çoğu ay «χωρίς καταγραφή». Ekim planı değil.
- **Εβδομαδιαία αναφορά:** yanlış etiket var ve sırası karışık.
- **«Παραγγελίες ανά εβδομάδα» tablosu** ve ürün kartları: Παραγγελίες sayfasının yarısını kaplıyor. Sabah işine yaramıyor.
- **Hava ayrıntısı:** gerçek çiftlikte saatlik rüzgâr yok. İlaçlama sabah 06:00–09:00 arası yapıldığı için günlük ortalama karar vermeye yetmez.

### (4) En çok vakit kazandıracak 5 değişiklik
1. **«Κοπή αύριο» kartı Σήμερα'nın en üstünde:** ürün, sipariş, depo (yaşıyla), kesilecek kasa, serbest tarlalar. Ölçülen 6 dokunuş ve kafadan hesap → 0 dokunuş olur (TAHMİN). Aynı liste işçiye kesim kartı olarak gider (ar-1b, ar-1c).
2. **Gün sayfasında sipariş:** sayı tuşları, «½», «Αντιγραφή προηγούμενης μέρας». Bugün yeni bir satır 3 dokunuş ve 406 px kaydırma tutuyor. Defter sayfası ~70 satır olduğuna göre günde ~210 dokunuş ve ~28.000 px kaydırma eder (TAHMİN, ölçülen satır başı değerden çarpım).
3. **«Φορτώθηκε» müşteri başına,** Αποστολή ανά πελάτη kartında olsun (kamyon müşteri müşteri yüklenir; TAHMİN). Demo'nun yarını 13 satır. Bugünkü yolla yaklaşık 25 dokunuş tutuyor (ölçülen 4 satır = 7 dokunuştan hesap), müşteri başına düğmeyle yaklaşık 8 olur (TAHMİN).
4. **İlaçlama ve iş formunu kısaltmak.** Bugün 1.114 ve 1.052 px kaydırma var. Seçilen ekim ve ürün tek satıra katlansın. Ürünler «son kullanılanlar önce» sıralansın: uygulama ürün seçmez, yalnız sıralar. Formda sonucu **gösterim olarak** yazsın: «Κοπή από … · Επανείσοδος έως … · αύριο παραγγελία N κλούβες σε αυτή τη φύτευση».
5. **İşçi için:** gizlilik metni bir kez ve kısa gösterilsin, iş kartı her zaman ilk ekranda olsun. İlaç dışı iş (kesim, sulama kontrolü) «Έγινε» ile verilebilsin. Bugün bu işler yalnız «Σημειώσεις» olarak yazılabiliyor.

### (5) Güvenlik kaygıları (REI, PHI, işçi)
- **REI tarla düzeyinde yalnız uyarı** (bulgu 3). İşçi uyarıya rağmen aynı tarlada hasat kaydedebiliyor, sahip REI süren tarlaya iş atarken uyarı görmüyor. Diğer ekimlere kilit uygulanıp uygulanmayacağı **mühendisin kararı** (ev-37). O zamana kadar en azından sahibin iş formunda REI satırı **gösterilmeli**. Uygulama karar vermez, işi engellemez.
- **PHI sağlam** (KANIT): Ρόκα'da «Σε αναμονή μέχρι Τρί 15 Δεκ, 09:00: δεν μπορεί να γίνει συγκομιδή.» yazıyor ve kayıt düğmesi kapalı. İmzasız etikette tarih yerine «άγνωστο» çıkıyor. Uygulama hiçbir yerde ürün ya da doz seçmedi.
- **Yüklenirken yanlış «yok/άγνωστο»** (bulgu 4): sabah 05:00'te hızlı bakan biri yanlış karar verebilir.
- **Hintçe kontrol edilmemiş:** işçi «दोबारा जाना … तक नहीं» (yeniden giriş yasak) satırını yanlış anlarsa tehlike çıkar. Yerli biri kontrol etmeden işçiye verilmemeli.
- **Depodaki kasanın yaşı:** 4–6 günlük ıspanak ve roka yarının arzına sayılıyor. Bu ürün kalitesi meselesi. Soğuk oda yoksa önemli (**BİLİNMEYEN**).
- **iPhone'da tarih/saat seçici:** Chromium'da ilaçlama formu «mm/dd/yyyy» gösterdi. iPhone'da nasıl göründüğü **BİLİNMEYEN**. Bora telefonda baksın.

## Resimler (375 px, 2x)
`/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/`
- `ciftci-sabah-375.png`: 05:00 Σήμερα. REI ilk ekranda, «+» düğmesi «Κοπή»nun üstünde.
- `ciftci-yarin-375.png`: Παραγγελίες → Αύριο. Kesilecek sayı ve tarla yok.
- `ciftci-ilac-etiket-375.png`: ilaçlama formunda etiket kartı (PHI, REI, en çok uygulama; ürünü ve dozu uygulama seçmiyor).
- `ciftci-isci-hintce-375.png`: Hintçe işçi ekranı. «προς έλεγχο» damgası, gizlilik metni iş kartının üstünde.
- `ciftci-musteri-yarim-375.png`: «2,5» kasa reddedildi.
- `ciftci-haftalik-375.png`: «Έτοιμες για κοπή 46» yanlış etiketi.

## Öneriler (öncelik sırasıyla)
1. Kesim listesi ve diğer listeler yüklenirken «yükleniyor» yazsın, asla «yok» ya da «άγνωστο» demesin. Küçük hata işi, önce kırmızı test.
2. Sahibin iş formunda, REI süren tarla için REI satırı gösterilsin (yalnız gösterim). REI'nin aynı tarladaki diğer ekimlere kilit olup olmayacağı mühendise sorulsun (ev-37).
3. «Κοπή αύριο» Σήμερα'nın başında olsun (ar-1a, sonra ar-1b ve ar-1c). Bu yeni özellik, ertelenenler listesinden çıkarılması **Bora'nın kararı**.
4. Siparişte yarım kasa, önceki haftayı kopyalama (ar-6a) ve gün sayfası. Önce Bora'nın «Κλούβες mi Πελάτες mi» cevabı gerekiyor.
5. «Φορτώθηκε» müşteri kartına da konsun.
6. Küçük metin düzeltmeleri: Εβδομαδιαία αναφορά'da «Έτοιμες για κοπή» yerine kasa sözcüğü ve tarih sırası; «Λήξη» yerine «Τέλος ψεκασμού»; ruhsat no ve ΟΣΔΕ «προαιρετικό» olmasın. Yeni Yunanca ifadeler Bora'nın ya da Yunanca editörün onayına bağlı.
7. İşçi ilk açılışında gizlilik metni katlanmış gelsin, iş kartı üstte dursun. Hintçe çeviri yerli biri kontrol etmeden işçiye verilmesin.
8. Gerçek çiftlik için saatlik rüzgâr ve hamle (ar-21 adım b). Uygulama ilaçlamaya izin vermez, yalnız sayıları gösterir. Ücretli bir hava hizmeti gerekirse **Bora'nın kararı**.

## Bora'ya sorular
1. Siparişleri her gün nereye yazıyorsun: Κλούβες'e mi, deftere mi, ikisine birden mi? Günde kaç müşteri, kaç satır, kaçı yarım kasa?
2. Soğuk odan var mı? Ispanak ve roka depoda kaç gün satılabilir durumda kalıyor?
3. Kesim listesini işçilere bugün nasıl veriyorsun: sözlü mü, kâğıtla mı, mesajla mı? Hangi işçi hangi dili okuyor?
4. Kamyonu müşteri müşteri mi yüklüyorsun, ürün ürün mü?
5. Mühendisine sorar mısın: bir tarlada REI sürerken aynı tarladaki başka ürün hasat edilebilir mi? (ev-37)
6. Hintçe ekranları kontrol edecek biri var mı?
7. Bu uygulama defteri ve Κλούβες'i tamamen değiştirirse ayda ne öderdin? Komşu çiftçilere de bu soruyu sorabilir misin?
