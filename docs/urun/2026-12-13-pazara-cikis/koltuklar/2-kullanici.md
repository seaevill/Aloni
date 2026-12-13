# Koltuk 2: Uygulama kullanıcısı ve kullanılabilirlik (lp-2)

Tarih: 13 Aralık 2026. Taban: main `f5493b6` (f5493b6be3844ff7606f9885d214dafed4c17305). Ortam: kendi derlediğim sürüm (`npm run build`, canlı anahtarlar YOK, yani giriş/eşitleme kapalı), bilgisayarda **Chromium**, 320/375/390/430 px, Demo çiftlik (klasik ve «Επίδειξη: πλήρης σεζόν»). Gerçek sunucu, gerçek veri yok. **iPhone (WebKit) burada yok:** iPhone'a dair her cümle TAHMİN ya da BİLİNMEYEN. Etiketler: **KANIT** (ölçtüm / dosyada), **TAHMİN**, **BİLİNMEYEN**. Kendi betiklerim ve ham çıktılar: `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/lp2/`.

## En önemli 5 bulgu

1. **Yeni bir kullanıcı için uygulama «tek telefonda, hesapsız, havasız» başlıyor.** Denediğim sürümde Ρυθμίσεις «Η σύνδεση λογαριασμού έρχεται σύντομα» diyor, Σήμερα «Ο καιρός θα εμφανιστεί όταν συνδεθεί ο λογαριασμός» diyor, yedek bandı da «Το πρόγραμμα περιήγησης δεν εγγυάται ότι τα δεδομένα θα μείνουν» diyor (KANIT, resim 1 ve 6). Canlı sitede girişin açık olup olmadığı benim için BİLİNMEYEN (RUNBOOK §12b'deki üç değişkene bağlı). Mağaza kullanıcısı için hesap ve hava, ilk 5 dakikanın en büyük boşluğu.
2. **İlk tarlayı kaydedince ekran uyarıya boğuluyor, sonraki adım görünmüyor.** İlk tarladan hemen sonra Σήμερα'da en üstte sarı yedek bandı, «Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί…», hava için hesap uyarısı, tarayıcı uyarısı ve Bora'nın kendi uygulamasına dair «Φορτώστε το αντίγραφο Κλούβες…» satırı birlikte çıkıyor; «Δοκιμή: Χωρίς φύτευση» yazıyor ama «ekim ekle» düğmesi yok (KANIT, resim 1).
3. **Σήμερα açılırken düğmeler kayıyor, «+» da «Κοπή» düğmelerini örtüyor.** Sezon Demo'sunda yeniden açılışta düzen kayması (CLS) 0,091; işlemci 4 kat yavaşlatılınca 0,635 ve «Νέος ψεκασμός / Καταγραφή συγκομιδής» çifti 126 → 423 → 482 px aşağı iniyor (KANIT, Chromium; web ölçütünde 0,25 üstü «kötü»). Yüzen «+» ilk «Κοπή» düğmesinin %33–60'ını örtüyor (375/430 px, Yunanca ve Hintçe; KANIT). Testler yalnız ilaçlama/hasat/iş düğmelerini koruyor.
4. **Geri hareketi tutarsız.** «+» menüsü açıkken «geri» uygulamadan çıkıyor (KANIT: geçmiş bir adım geri gidince sayfa uygulamadan ayrıldı). Hiçbir şey yazılmamış ilaçlama formunda «geri» yine de «Να φύγω χωρίς αποθήκευση;» diye soruyor (KANIT). Android'in geri tuşu bunu her gün tetikler (TAHMİN); iPhone ana ekran uygulamasında geri tuşu yok (TAHMİN).
5. **Dil ve kelimeler karışık.** İlk açılışta dil sorulmuyor; seçici Άλλα'nın en altında, 375×812'de alt çubuğun altına giriyor ve «EL / TR / EN» kodlarıyla yazılı. Sahip «हिन्दी» seçebiliyor, ekran yarı Yunanca yarı Hintçe oluyor (KANIT, resim 4). Türkçede «Tarla ekleyin» başlığının düğmesi «Parsel ekle», İngilizcede «Add a field» / «Add a parcel» (KANIT).

İyi olan (KANIT): çevrimdışı açılış ve ekranlar çalışıyor («Εκτός σύνδεσης» çizgisi); 20 ekranda axe 0 ihlal; 44 px altı dokunma hedefi 0; 14 px altı yazı 0; Güneş modu yazıyı 14 → 15,75 px'e, alt çubuğu 56 → 64 px'e büyütüyor; uygulama bilmediğini «άγνωστο» diye söylüyor.

## 1. İlk temas

| Adım | Ne görülüyor | Etiket |
|---|---|---|
| Adres açılınca | 3 kartlık tanıtım: «Το Αλώνι σας» → «Κτήμα επίδειξης = φανταστικά στοιχεία» → «Η εφαρμογή προτείνει· εσείς αποφασίζετε». Her kartta «Επόμενο» ve «Παράλειψη». Kaçıncı kartta olduğunu gösteren işaret yok. 3. kart («Δεν διαλέγει προϊόν ή δόση…») güven veriyor | KANIT |
| Dil | Telefonun diline göre: el → Yunanca, tr → Türkçe, en → İngilizce, de → Yunanca. Tanıtımda dil seçimi yok | KANIT |
| Tanıtımdan sonra | Boş Σήμερα: 1-2-3 kartı («Τι είναι το Αλώνι», «Προσθέστε χωράφι», «ή δείτε την επίδειξη») + «Προσθήκη χωραφιού» ve «Φόρτωση επίδειξης». Açık ve iyi | KANIT |
| İlk 4 saniye | «Έτοιμο και χωρίς σήμα» notu alt çubuğun tam üstünde (aynı kutu: y 755, 57 px) duruyor; dokunuşları geçiriyor, 4 sn sonra gidiyor | KANIT |
| Ana ekrana ekleme | Yardım (5 adım + «Safari ve ana ekran verileri ayrı tutar» uyarısı) yalnız iPhone Safari'de, Σήμερα'da çıkıyor (`Today.tsx:214`). Android için uygulama içi yol yok. Bilgisayarda Chromium'da Ρυθμίσεις «Ανοιχτό από: Σαφάρι» diyor (`MoreSettings.tsx:28`: kurulu değilse her tarayıcıya «Safari»). iPhone'da kartın göründüğü: TAHMİN (WebKit yok) | KANIT / TAHMİN |
| Hesapsız ne yapılabiliyor | Her şey, ama yalnız bu telefonda: tarla, ilaçlama, hasat, sipariş, defter. Hava durumu yok (hesap istiyor) | KANIT (bu derleme) |
| Demo'ya giriş | Boş Σήμερα'dan 1 dokunuş, 224 ms; Demo şeridi «Επίδειξη – φανταστικά στοιχεία» her ekranda | KANIT |
| Demo'dan çıkış | Şerit yalnız bir not (düğme yok). Çıkış: Άλλα → «Ρυθμίσεις και σύνδεση» → «Το κτήμα μου» = 3 dokunuş; yolu ekranda söyleyen yok | KANIT |
| İlk tarla | «Όνομα χωραφιού» + «Εμβαδόν» zorunlu, boş kaydedince iki açık hata («Γράψτε ένα όνομα.», «Γράψτε το εμβαδόν, π.χ. 0,6.»). 5 dokunuşta kaydedildi; harita gerekmiyor. İyi | KANIT |

## 2. Gezinme

- Alt çubuk: «Σήμερα · Φυτά · Χωράφια · Παραγγελίες · Άλλα». 320 px'te en dar düğme 49×56 px, hiçbir etiket kesilmiyor (el/tr/en) (KANIT).
- «+» yalnız Σήμερα'da; içinde 4 iş (ilaçlama, hasat, gözlem, iş). Ekran okuyucu adı var (KANIT). Σήμερα'da aynı işler ayrıca düğme olarak da duruyor (iki yol; bekleyen karar dv-37).
- Derin sayfalardan geri: Φυτό, Χωράφι, Αρχείο ψεκασμών, Καιρός → «geri» doğru yere dönüyor (KANIT). İstisnalar 5. bulguda.
- Kaybolduğum yerler: (1) Demo'dan çıkış; (2) dil; (3) Αποθήκη artık Άλλα içinde (alt çubukta değil); (4) Ρυθμίσεις και σύνδεση tek sayfada 3.872 px: ekran, çiftlik seçimi, Demo, «τι λείπει» listesi, yedek, bildirimler, 17 satırlık «Χωρίς υπογραφή γεωπόνου» listesi (KANIT, resim 6).
- Uzun sayfalar (375 px, sezon Demo'su, KANIT): Παραγγελίες 5.156, Αρχείο ψεκασμών 6.483, Όλο το ιστορικό 5.059, Φωτογραφίες 4.538, Ταμείο 3.889, Αποθήκη 3.421, Χωράφι 2.869, Σήμερα 1.984. Παραγγελίες için op-4 (#1272) sırada.

## 3. Okunabilirlik ve erişilebilirlik

- `npm run ui-scan` (Chromium, 320/375/390/430/768, 35 satır): taşma 0, 44 px altı hedef 0, küçük yazı 0, axe ciddi/kritik 0 (KANIT, `app/ui-scan.md` yerelde).
- Kendi taramam: 20 ekran + tanıtım + boş çiftlik + tarla formu, axe tüm etiketlerle (wcag2a/aa, 2.1, 2.2, best-practice): **0 ihlal**; renk kontrastı Güneş modunda da 0 ihlal (KANIT, Chromium). iPhone VoiceOver: BİLİNMEYEN.
- Ekran okuyucu adları: alt çubuk «Main navigation» + 5 adlı düğme, «+» adlı. Dil düğmeleri yalnız «EL», «TR», «EN» okunur (tam dil adı yok) (KANIT, erişilebilirlik ağacı).
- Hata mesajları `role="alert"` ile okunuyor; ama kutuya bağlı değil (kutu «hatalı» diye işaretlenmiyor) (KANIT, `ParcelForm.tsx`). Küçük.
- Yakınlaştırma açık (viewport'ta sınır yok) (KANIT, `index.html`).

## 4. Hata ve boş durumlar

| Durum | Uygulama ne diyor | Etiket |
|---|---|---|
| Çevrimdışı, yeniden yükleme | Açılıyor; «Εκτός σύνδεσης» çizgisi; Φυτά, Παραγγελίες, Αρχείο açılıyor; Καιρός «Πηγή: δεδομένα επίδειξης (χωρίς πηγή)», «Εκδόθηκε: άγνωστο» | KANIT (Chromium); iPhone ilk oturumu: BİLİNMEYEN |
| Okunamayan tablo (ekimler) | Σήμερα yalnız «Κάτι πήγε στραβά. Δοκιμάστε ξανά.» + «Δοκιμή ξανά». Koşullar kartı (içinde «Επανείσοδος» satırı) tamamen kayboluyor; neyin bilinmediği söylenmiyor; geciken işler normal görünüyor. Παραγγελίες ise ürün başına «άγνωστο» diyor (iyi) | KANIT (resim 5) |
| Boş Φυτά | «Προσθέστε πρώτα ένα χωράφι στην καρτέλα «Χωράφια».» + iki düğme. İyi | KANIT |
| Boş Χωράφια | «Χωράφια 0 · Χωρίς αναμονή: 0 · Δεν υπάρχουν δεδομένα.» Genel cümle | KANIT |
| Boş Παραγγελίες | «Φορτώστε το αντίγραφο Κλούβες…», «Αύριο φεύγουν: άγνωστο», «Κλούβες που κόπηκαν, 7 ημέρες: άγνωστο». Κλούβες'i olmayan biri için anlamsız; sipariş ekleme yolu (Πελάτες) aşağıda, başlıksız bir satır | KANIT (resim 2) |
| Boş Αρχείο ψεκασμών | «Εκμετάλλευση: [δεν έχει οριστεί] · ΑΦΜ: [δεν έχει οριστεί]», «Μηχανικό αρχείο (2η μορφή)» | KANIT |

## 5. Hız

- İlk yükleme bütçesi: bu derlemede ilk açılış kodu **199.230 bayt** (sıkıştırılmış); sınır 199.902 (`app/tests/e2e/first-load-budget.json` 195.983 + %2). **Pay: 672 bayt** (KANIT, aynı ölçüm yöntemi). Yeni her özellik bu sınıra takılır.
- İlk ziyaret: HTML + kod + stil ≈ 215 KB; servis işçisi arkadan ≈ 758 KB daha önbelleğe alıyor (resimler dahil, yaklaşık) (KANIT).
- Açılış süresi (yerel sunucu, ağ yavaşlatılmadı): tanıtım ekranı görünene kadar işlemci ×1: 332 ms, ×4: 730 ms, ×6: 1.472 ms; ikinci açılış (önbellekten) ×4: 463 ms (KANIT, Chromium). Gerçek telefonda ve 4G'de: BİLİNMEYEN; 215 KB yavaş bir bağlantıda (1,6 Mbit/sn) ≈ 1,1 sn ekler (TAHMİN, hesap).
- Ekran açılışları: sekmeler 70–320 ms (×1); ×4'te Φυτά 189, Χωράφια 138, Παραγγελίες 100, Σήμερα'ya dönüş 828 ms (KANIT).
- Kayma: tanıtım ve sekme geçişlerinde 0; Σήμερα'nın yeniden açılışında 0,091 / 0,635 (bkz. bulgu 3; sırada hata-153).

## 6. Nielsen değerlendirme tablosu

İlkeler: S1 durum görünürlüğü · S2 gerçek dünyaya uyum · S3 kullanıcı denetimi · S4 tutarlılık · S5 hata önleme · S6 hatırlamak yerine tanımak · S7 esneklik · S8 sade tasarım · S9 hatadan kurtulma · S10 yardım. Şiddet 0–4 (4 = çıkmadan düzelmeli).

| # | Bulgu | Ekran | İlke | Şiddet | Kanıt |
|---|---|---|---|---|---|
| N1 | Hesap/eşitleme bu derlemede yok; hava hesap istiyor; veri tek telefonda ve tarayıcı silebilir | Σήμερα, Ρυθμίσεις | S5, S1 | 4 (mağaza) / 2 (Bora) | resim 1, 6; `el.json:577` |
| N2 | İlk tarladan sonra 4 uyarı + Κλούβες satırı; «ekim ekle» yok | Σήμερα | S8, S10 | 3 | resim 1 |
| N3 | Σήμερα dolarken düğmeler 356 px'e kadar kayıyor | Σήμερα | S5, S3 | 3 | CLS 0,635 (×4) |
| N4 | Okunamayan tabloda genel mesaj; «Επανείσοδος» satırı sessizce yok oluyor | Σήμερα | S9, S1 | 3 | resim 5 |
| N5 | «+» menüsünde geri = uygulamadan çıkış | Σήμερα | S3 | 3 (Android) | `QuickAdd.tsx:113` history={false}; ölçüm |
| N6 | Boş Παραγγελίες Κλούβες'i varsayıyor | Παραγγελίες | S2, S6 | 3 (mağaza) / 1 (Bora) | resim 2 |
| N7 | «+» ilk «Κοπή» düğmesinin %33–60'ını örtüyor | Σήμερα | S5, S8 | 2 | ölçüm 375/430 |
| N8 | Sahip Hintçe seçebiliyor; karışık ekran | tüm sahip ekranları | S4 | 2 | resim 4 |
| N9 | Dil seçimi gizli, kodlu, ilk açılışta yok | Άλλα | S6, S7 | 2 | resim 3 |
| N10 | TR/EN terim tutarsızlığı (tarla/parsel, deneme/demo/gösteri, field/parcel); TR/EN ekranda «Αλώνι» Yunan harfiyle | Σήμερα, sekmeler | S4 | 2 | ekran metinleri |
| N11 | Demo'dan çıkış yolu görünmüyor (3 dokunuş, şerit düğmesiz) | Demo şeridi | S3, S6 | 2 | ölçüm |
| N12 | Çok uzun sayfalar (3.400–6.500 px) | Παραγγελίες, Αρχείο, Ρυθμίσεις… | S8 | 2 | ölçüm |
| N13 | «Ανοιχτό από: Σαφάρι» her tarayıcıda; Android'e kurulum yardımı yok; manifest açıklaması İngilizce, ekran resmi yok | Ρυθμίσεις, kurulum | S2, S10 | 2 | `MoreSettings.tsx:28`, manifest |
| N14 | İlk kullanıcıya «Λείπει» çipleri (ΑΦΜ, υπεύθυνος επεξεργασίας) ve 17 «Χωρίς υπογραφή γεωπόνου» | Ρυθμίσεις | S8, S2 | 2 | resim 6 |
| N15 | Boş formda gereksiz «Να φύγω χωρίς αποθήκευση;» | Νέος ψεκασμός | S3, S8 | 2 | ölçüm |
| N16 | Tanıtımda adım göstergesi (1/3) ve dil yok | tanıtım | S1 | 1 | ölçüm |
| N17 | «Έτοιμο και χωρίς σήμα» 4 sn alt çubuğu örtüyor | ilk açılış | S8 | 1 | kutu ölçümü |

Not: N1–N2 ve N14 içindeki uyarılar güvenlik kurallarından geliyor (veri kaybı, imzasız kural). Önerim **sözü kaldırmak değil, yerini ve zamanını** değiştirmek.

## En kritik 10 kullanılabilirlik sorunu (şiddet sırasıyla)

1. **N1** Hesap/eşitleme/hava yok → yeni kullanıcı verisini kaybedebilir, en çekici özellik (hava) görünmez.
2. **N2** İlk dakikalarda uyarı yığını; sonraki adım belirsiz.
3. **N4** Veri okunamayınca güvenlik satırı sessizce kayboluyor; mesaj genel.
4. **N3** Σήμερα açılırken düğmeler kayıyor; yanlış düğmeye basma riski.
5. **N5** «+» menüsünde geri tuşu uygulamadan çıkarıyor.
6. **N6** Boş Παραγγελίες Κλούβες'e bağlı; sipariş eklemenin yolu saklı.
7. **N7** «+» «Κοπή» düğmelerini örtüyor.
8. **N9 + N8** Dil: ilk açılışta yok, en altta, kodlu; sahip Hintçe karışık ekran.
9. **N11** Demo'dan çıkış yolu görünmüyor.
10. **N12 + N14** Uzun sayfalar ve Ρυθμίσεις'te teknik eksik listeleri.

## İlk 5 dakika için öneriler

1. **Tanıtımın ilk kartına dil seçimi** (Ελληνικά · Türkçe · English, tam adlarla); sonra 3 kart, «1/3» işaretiyle.
2. **Tanıtımın sonunda iki net yol:** «Δείτε την επίδειξη» ve «Το δικό μου κτήμα». Demo şeridine bir «Έξοδος» düğmesi (Demo'yu silmez, yalnız kendi çiftliğe döner). Yeni Yunanca kelimeler **Bora'nın onayı**.
3. **İlk tarladan sonra tek bir sonraki adım:** «Δοκιμή: Χωρίς φύτευση» satırına «ekim ekle» düğmesi; yedek bandı ilk günler yerine (örneğin) ilk kayıtlardan sonra; «Θα σταλεί όταν…» ve tarayıcı uyarısı tek bir sade satırda birleşsin. Ne zaman başlayacağı **Bora'nın kararı** (güvenlik sözü kalır).
4. **Hesap ve hava:** mağaza öncesi yeni kullanıcının ilk 5 dakikada hesap açıp (ya da davetle girip) havayı görebileceği yol; açılmayacaksa Σήμερα'da «hava için hesap gerekir» yerine ne zaman/neden açıkça. Canlı anahtarları açmak **Bora'nın kararı**.
5. **Σήμερα'yı tek seferde çiz** (veriler gelmeden düğmeleri yerleştirme ya da yer tut); «+» «Κοπή» düğmelerinden de kaçsın.
6. **Boş Παραγγελίες:** önce «Πελάτες / sipariş ekle»; Κλούβες satırı yalnız Κλούβες kullanan için (ya da altta).
7. **Okunamayan veri:** «Κάτι πήγε στραβά» yerine neyin gösterilemediğini söyleyen cümle (örn. «Επανείσοδος: άγνωστο»); metin **Bora'nın onayı**.

## Mağazaya çıkmadan önce mutlaka düzelmesi gerekenler

1. N1: hesap/eşitleme ve hava durumu yeni kullanıcı için çalışır olmalı; aksi halde veri kaybı riski ve boş vaat. (Para/hesap gerektirebilir: **Bora'nın kararı**.)
2. N4: veri okunamazsa güvenlik satırının yerinde «bilinmiyor» yazmalı.
3. N5: geri tuşu açık menüyü kapatmalı, uygulamadan çıkarmamalı (Android).
4. N3 + N7: kayan düğmeler ve «Κοπή» üstündeki «+».
5. N6, N13: Κλούβες'e bağlı boş ekranlar; «Σαφάρι» yazısının Android'de yanlış olması; Android kurulum yolu. (Mağaza sürümü Capacitor ile gelirse kurulum farklı: TAHMİN.)
6. N8: sahip ekranında Hintçe ya kapatılmalı ya tamamlanmalı (karar Bora'nın).
7. Gerçek iPhone ve gerçek Android'de bu raporun tamamının bir kez denenmesi: bugün **hiçbiri WebKit'te ölçülmedi** (BİLİNMEYEN).
8. İlk yükleme payı 672 bayt: mağaza öncesi eklenecek her ekran ayrı yüklenmeli ya da sınır kararı (**Bora'nın kararı**, DECISIONS'a yazılır).

## Öneriler (öncelik sırasıyla)

1. Hesap + hava yolunu yeni kullanıcı gözüyle tasarla (N1), sonra ilk 5 dakika akışı (tanıtım → dil → Demo ya da kendi çiftlik → ilk tarla → ilk ekim).
2. Güvenlik/okuma hatası metinleri (N4).
3. Geri tuşu ve «+» (N5, N7) ile Σήμερα kayması (N3, hata-153).
4. Boş durumlar (N6, Χωράφια «Δεν υπάρχουν δεδομένα»).
5. Dil ve terimler (N8–N10): TR'de tek kelime (tarla ya da parsel), EN'de tek kelime (field ya da parcel).
6. Ρυθμίσεις'i bölümlere ayır (N12, N14); «τι λείπει» listesini ancak giriş yapılınca göster.
7. Uzun sayfalar (op-4 ile başla).
8. Haftalık `ui-scan` + benim kullandığım tüm-etiket axe taramasını (20 ekran) CI dışı raporda tut; WebKit'te bir kez çalıştır.

## Bora'ya sorular

1. Mağaza sürümünde yeni bir çiftçi **kendi kendine hesap açabilecek mi**, yoksa yalnız davetle mi? (Hava durumu buna bağlı.)
2. Κλούβες'i olmayan kullanıcıya Παραγγελίες boşken ne söylensin?
3. Sahip ekranında «हिन्दी» kalsın mı, yalnız işçi ekranında mı olsun?
4. İlk açılışta dil sorulsun mu?
5. Yedek uyarısı ilk günden mi başlasın, yoksa ilk kayıtlardan birkaç gün sonra mı?
6. Türkçede «tarla» mı «parsel» mi; İngilizcede «field» mı «parcel» mı?

## Resimler (375 px, ×2)

1. `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/kullanici-ilk-tarladan-sonra-375.png`: ilk tarladan sonra Σήμερα (uyarı yığını, «+» bir satırı örtüyor).
2. `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/kullanici-bos-siparisler-375.png`: boş Παραγγελίες ve Κλούβες cümlesi.
3. `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/kullanici-dil-secimi-375.png`: Άλλα, dil satırı alt çubuğun altında.
4. `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/kullanici-sahip-hintce-375.png`: sahip ekranı Hintçe seçilince.
5. `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/kullanici-okunamayan-veri-375.png`: okunamayan ekim tablosu, genel mesaj.
6. `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/kullanici-ayarlar-hesap-yok-375.png`: Ρυθμίσεις, «Λείπει» çipleri ve «έρχεται σύντομα».
