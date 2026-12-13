# 3 · Pazarlama uzmanı (lp-3): Aloni'yi pazara çıkarmak

13 Aralık 2026 · Depo: `origin/main` **f5493b6** (salt okunur; hiçbir şey değiştirmedim) · Uygulamayı çalıştırmadım, resim yok.

**Kaynak notu.** Web'i yalnız **arama özetleriyle** okuyabildim: sayfa açma aracı bu oturumda kapalı (agrotikianaptixi.gr ve agriculture.gouv.fr «ağ izni yok» hatası verdi). Bu yüzden web bilgileri **«KANIT (arama özeti, 13.12.2026)»** diye etiketli; tam metni bir insanın okuması gerekir. Etiketler: **KANIT** · **TAHMİN** · **BİLİNMEYEN**.

## En önemli 5 bulgu

1. **Ürün bugün «pilot» için yakın, «halka satış» için hazır değil.** İlaçlama kaydı, bekleme/giriş yasağı ve işçi ekranı çalışıyor; ama sipariş/depo tarafında **6 sayım hatası açık**, Hintçe metinler **«προς έλεγχο»**, mühendis kuralları **imzasız** (KANIT: `docs/measurement/SKOR.md`, `docs/urun/2026-12-10-op-9-demo-turu.md` §5). En büyük pazarlama riski, ürünün önüne geçen reklam.
2. **«Uyum» tek başına satmaz; ücretsiz rakipler ve devlet var.** xFarm'ın ücretsiz planında ilaçlama kaydı var, Syngenta Spray Assist ücretsiz, gaiasense temel paket yıllık ~30 USD; Fransa çiftçiye ücretsiz devlet uygulaması planlıyor (KANIT, arama özeti; kaynaklar §3, §2). Aloni'nin satılabilir farkı **günlük iş**: kasa siparişi + kesim + işçi ekranı + denetime giden defter, **tek telefonda, Yunanca, internetsiz**.
3. **Yunanistan'ın kendi elektronik kayıt uygulaması hâlâ BİLİNMEYEN** (13.12.2026'da ΥΠΑΑΤ duyurusu bulunamadı). AB tarafı tutarlı: 2025/2203 üye devletlere **1.1.2027 öncesi kullanımlar** için muafiyet hakkı veriyor (KANIT, arama özeti). «Ocak 2027 zorunlu» mesajı kesin bir ceza vaadine çevrilmemeli.
4. **Gerçek kanal γεωπόνος.** Profesyonel ilaç yalnız reçeteyle satılıyor; her üretici mühendisle ve bayiyle zaten görüşüyor (KANIT: [ΥΠΑΑΤ SSS](https://www.minagric.gr/images/stories/docs/agrotis/Georgika_Farmaka/elenxoi/FAQPrescription_051017.pdf)). Megara'da mühendis/bayi listeleri ve bir **«Αγροτικός Συνεταιρισμός Παραγωγών Κηπευτικών Μεγάρων»** kaydı var (KANIT, dizin; faaliyeti BİLİNMEYEN). İlk 100 kullanıcıya giden yol: Bora → komşular → mühendisler/bayi → kooperatif.
5. **Ad ve mağaza metni hazır görünüyor ama iki sorun var:** (a) «Aloni» için marka/alan adı kontrolü yapılmadı; (b) `config.ts:8–9`'daki mağaza başlıkları **«Σπορά / Crop Plan»** diyor, oysa ekim kuralı mühendis onaylı değil (`orders.sow.note`: «μόνο πληροφορία»). Başlığı «Ψεκασμοί & Κλούβες» yönüne çekmeyi öneriyorum (§8).

## 1. Pazar

| Bilgi | Değer | Etiket / kaynak |
|---|---|---|
| Yunanistan tarım işletmesi (2020) | 530.679; ortalama işlenen alan 53,74 στρ. (2023: 54,97 στρ.) | KANIT, arama özeti: [ΕΛΣΤΑΤ](https://www.statistics.gr/documents/20181/2be3fc44-ebe4-3ac3-e663-cac641b71d6d), [geotee](https://geotee.gr/lnkFiles/20230720082754_4.pdf) |
| Attika / Megara'da yapraklı sebze üreticisi sayısı ve alanı | — | **BİLİNMEYEN** (bölge tablosu bulunamadı; ΕΛΣΤΑΤ bölge tabloları ya da Megara kooperatifi sorulmalı) |
| Teknoloji kullanımı | 1.054 çiftçide: %56,8 yeni teknolojiyi biliyor, %17,9 kullanıyor (hakemsiz ön baskı, kolay örneklem) | KANIT, arama özeti: [preprints.org](https://www.preprints.org/manuscript/202610.0798) |
| Dijital beceri | Yunan çiftçilerde düşük | KANIT, arama özeti: [CEUR](https://ceur-ws.org/Vol-3930/paper26.pdf) |
| İşçi | Yunanistan–Hindistan tarım işçisi anlaşması Kasım 2026'da imzalandı (tek kaynak, doğrulanmadı); Hindistanlı işçilerin çoğu Pencap'tan | KANIT, arama özeti: [Greek City Times](https://greekcitytimes.com/2026/11/17/greece-and-india-farm-workers/), [Business Standard](https://business-standard.com/india-news/greek-pm-visit-proposed-migration-mobility-pact-to-be-finalized-soon-124022100966_1.html) |

**Yorum (TAHMİN):** Hedef pazar kalabalık değil, **dar ve derin**: kasa ile satan, işçi çalıştıran, kısa döngülü yeşillik üreticisi. Sayıyı bilmiyoruz; pilot ve kooperatif bunu söyler. Pencap kökenli işçiler Hintçe yerine Pencapça konuşuyor olabilir: komşuların işçi dili **BİLİNMEYEN**, pilotta sorulmalı.

## 2. İtici güçler ve `COSTS-COMPLIANCE.md` ile karşılaştırma

| Konu | Belgede (17.11.2026) | Bugün bulduğum | Pazarlama anlamı |
|---|---|---|---|
| AB 2023/564 | 1.1.2026'dan; kâğıt kayıt 30 günde elektroniğe | Aynı. Fransız kaynakları: PDF/foto «makine okur» sayılmıyor; 2030'a kadar 31 Ocak'a kadar aktarım | Aloni'nin CSV'si doğru yolda (KANIT `docs/compliance/2023-564-mapping.md`) |
| 2025/2203 | 23.11.2025 yürürlük | Tutarlı: 31.10.2025 kabul, 3.11.2025 yayın; 2023/564 m.3'e «1.1.2027 öncesi kullanımlar için muafiyet» paragrafı (KANIT, arama özeti: [EUR-Lex](https://eur-lex.europa.eu/eli/reg_impl/2025/2203/oj/eng), [regjeringen.no](https://www.regjeringen.no/no/sub/eos-notatbasen/notatene/2025/okt/plantevernmidler-endring-av-gjennomforingsforordning-eu-2023564-elektronisk-sproytejournal/id3192706/)) | `2023-564-mapping.md` hâlâ «DOĞRULANMADI»; bir insan tam metni okuyunca güncellenmeli |
| Yunanistan uygulaması | [DOĞRULANAMADI] | Hâlâ bulunamadı | **BİLİNMEYEN**; mesajda «zorunlu, ceza» yok |
| Devlet aracı | — | Fransa ücretsiz uygulama planlıyor (arama özeti; sayfa açılamadı: [agriculture.gouv.fr](https://agriculture.gouv.fr/le-registre-dutilisation-des-produits-phytopharmaceutiques-au-format-electronique)) | Yunanistan da yaparsa uyum mesajı değer kaybeder (TAHMİN) |
| ΟΠΕΚΕΠΕ → ΑΑΔΕ | Var | Eko-programlar 31.2/31.5/31.6 ν. 5264/2025 ile ΑΑΔΕ'ye geçti (arama özeti) | Destek ödemeleri artık myAGRO'da |
| Eko-program **Π1-31.6** (dijital girdi uygulaması) | Belgede yok | gaiasense ΟΠΕΚΕΠΕ sertifikalı ([ypaithros](https://www.ypaithros.gr/wp-content/uploads/2023/09/H-πρωτοποριακή-εφαρμογή-ευφυούς-γεωργίας-gaiasense-app-απόκτησε-επίσημη-πιστοποίηση-από-τον-ΟΠΕΚΕΠΕ-στο-πλαίσιο-των-Οικολογικών-Προγραμμάτων.pdf)); Aralık 2025 tarihli «προδιαγραφές ψηφιακής εφαρμογής» belgesi var ama açamadım; profi.gr (Ağu 2026): uygulamalar eko-program ödemesine yardım ediyor ([profi](https://profi.gr/wp-content/uploads/2026/08/27-30_AgrotikaApps1_1085.pdf)). Sebze için στρέμμα başı tutar **BİLİNMEYEN** | Sertifikalı rakip çiftçiye «parayı getiren uygulama» diye satılabilir. Aloni sertifikasız. Büyük fırsat ya da büyük risk: **Bora'nın kararı** (önce bir insan şartnameyi okusun) |
| Reçete (συνταγή) | 2017'den beri zorunlu | Değişmemiş; e-reçete bulunamadı | Mühendis her üreticiyle temasta: kanal |
| İzlenebilirlik | 178/2002 m.18 (araştırma 28.11) | Zincirler uzun sözleşme ve GLOBALG.A.P. istiyor (arama özeti: [agronews](https://www.agronews.gr/files/pdf/fresher/03_14_fresher.pdf), [grocerytradenews](https://www.grocerytradenews.com/food-safety-certifications-greek-supermarkets/)) | Kasa etiketi (QR) var; «parti izi» henüz yok, vaat edilmez |

## 3. Rakipler ve benzerleri

| Ürün | Ne yapıyor | Fiyat | Hedef | Not |
|---|---|---|---|---|
| **gaiasense** (Neuropublic, GR) | Tavsiye, istasyonlar, kayıt; 31.6 sertifikalı | Temel ~30 USD/yıl (tarih BİLİNMEYEN) | Tüm Yunan çiftçiler | Abonelik ve donanım merkezli ([FAO](https://agritechobservatory.review.fao.org/en/gaiasense)) |
| **ifarma** (Agrostis, GR) | Kayıt, izlenebilirlik, ilaç veri tabanı bağlantısı | Uygulama ücretsiz; kurumsal fiyat BİLİNMEYEN | Kooperatif, üretici örgütü, danışman | Kurumlara satıyor ([profi](https://profi.gr/wp-content/uploads/2026/08/27-30_AgrotikaApps1_1085.pdf)) |
| **farmB / CROP-i** (GR) | Uydu, dron, hava, faaliyet günlüğü | Mağazada ücretsiz; gerisi BİLİNMEYEN | Büyük/teknolojik | ([App Store](https://apps.apple.com/gr/app/farmb/id1626789840)) |
| **AgroWise** (GR) | BİLİNMEYEN (ilaçlama defteri görülmedi) | 0,99/ay (mağaza metni, para birimi belirsiz) | — | ([App Store](https://apps.apple.com/gr/app/agrowise/id6451444453?l=el)) |
| **Farmable** | İlaçlama günlüğü, EPPO/BBCH, QR kasa etiketi | Free (5 iş), **Pro 399 USD/çiftlik/yıl**, Enterprise 2.000 USD+ | Meyve/bağ, uluslararası | ([farmable.tech/price](https://farmable.tech/price/)) |
| **xFarm** (IT) | Ücretsiz planda ilaçlama ve gübre kaydı | Free; ücretlisi çelişkili (~109 €/yıl?) | AB küçük-orta | ([GetApp](https://www.getapp.com/industries-software/a/xfarm/), [SoftwareAdvice](https://www.softwareadvice.com/product/464731-xFarm)) |
| **Cropwise Spray Assist** (Syngenta) | İlaçlama günü ve ayarı önerisi | Ücretsiz | Tarla bitkileri; Yunanistan'da var mı BİLİNMEYEN | ([topagrar](https://www.topagrar.com/acker/news/gratis-syngenta-cropwise-spray-assist-soll-pflanzenschutzmitteleinsatz-optimieren-12533115.html)) |
| Wisecrop / Agroptima / fieldmargin | Çiftlik yönetimi, saha defteri | Wisecrop 0/30/50 €/ay; Agroptima «498 USD'den» (dönem belirsiz); fieldmargin £3,75–30/ay (çelişkili) | AB | ([Wisecrop](https://wisecrop.com/plans/farmer), [Capterra ES](https://www.capterra.es/software/147234/agroptima), [Capterra SG](https://www.capterra.com.sg/software/163565/fieldmargin)) |

**Aloni'nin farkı (yalnız depodaki kanıtla, rakibi kötülemeden):**
- **Kasa ile satış:** müşteri × gün sipariş, «Αύριο φεύγουν», «Δεν κόβονται» (KANIT op-9 adım 4). Bulduğum rakiplerin tanıtımında kasa siparişi yok (sınırlı arama).
- **İşçi ekranı:** «Έγινε / Δεν έγινε», doz salt okunur, giriş yasağında kilit; **Hintçe** (kontrol bekliyor).
- **Çevrimdışı:** ekranlar sinyalsiz açılıyor (KANIT, testler); sinyalsiz **kayıt** ve iPhone **BİLİNMEYEN**.
- **Yunanca önce**, στρέμμα, Yunan tarih biçimi.
- **Kayıt silinmez:** düzeltme yeni satır (KANIT DECISIONS).
- **Dürüstlük:** bilinmeyen = «άγνωστο», asla varsayılan. Pazarlamada bu bir güven unsuru.

## 4. Konumlandırma ve kişiler

**Tek cümle (TR):** «Kasa ile satan sebze üreticisi için: bugünkü kesim, işçilerin işi ve ilaçlama defteri tek telefonda, internet olmasa da.»
**Yunanca taslak** (her kelime Bora/Yunanca editör onayı ister): «Για όποιον πουλάει με την κλούβα: η σημερινή κοπή, οι δουλειές των εργατών και το αρχείο ψεκασμών σε ένα κινητό, και χωρίς σήμα.»
Eski slogan «denetime defterin hazır olsun» (`docs/reviews/3-marketing.md`) kullanılmamalı: «denetime uygun/onaylı» iddiası yasak (`docs/team-reviews/2026-11-17/legal-privacy.md` §2) ve defter ekranı «ΠΡΟΣΧΕΔΙΟ» diyor.

| Kişi | Derdi | Aloni'den beklediği | Rolü |
|---|---|---|---|
| **K1 Kasa satan aile üreticisi** (Bora gibi) | Sabah sipariş + işçiye kesim + defter | Az dokunuş, doğru sayı | Alıcı ve kullanıcı |
| **K2 İşi devralan genç** | Babasının kâğıdını dijitale taşımak | Kolay kurulum, dışa aktarma | Alıcı (telefonu o kullanıyor; TAHMİN) |
| **K3 γεωπόνος** | Reçete, kayıt kontrolü, zaman | Okunabilir CSV/PDF | **Etkileyici, kullanıcı değil** (CLAUDE.md) |
| **K4 İşçi** | Dil, net talimat | Büyük düğme, kendi dili | Kullanıcı, alıcı değil; **para görmez** |
| **K5 Kooperatif** (ileride) | Üyelerin kaydı | Toplu bakış | İleride; ürün değişikliği gerekir |

## 5. Fiyat modeli önerisi (karar Bora'nın)

Dayanak: Farmable Pro 399 USD/yıl; gaiasense ~30 USD/yıl; AgroWise 0,99/ay; xFarm ve Spray Assist ücretsiz; kendi maliyetimiz 100 çiftlikte ≈55–85 USD/ay + mağaza ücretleri (KANIT `COSTS-COMPLIANCE.md` §1b).

| Aşama | Öneri (TAHMİN) | Neden |
|---|---|---|
| Pilot (5–10 komşu) | **İlk sezon ücretsiz**, yazılı geri bildirim sözü | Güven; ürün henüz eksik |
| Sonra: «Βασικό» | Ücretsiz: tek telefon, ilaçlama defteri + dışa aktarma | Ücretsiz rakipler ve olası devlet aracı karşısında giriş kapısı |
| «Κτήμα» | Çiftlik başına **sabit yıllık** (hektar başına değil): işçiler, siparişler/kasalar, Ταμείο, birden çok telefon. Fiyat aralığı pilotta sorulsun; çapa olarak gaiasense (~30 USD) ile Farmable (399 USD) arası | Yeşillik çiftlikleri küçük; değer günlük işte |
| Mühendis | Ücretsiz dışa aktarma alıcısı (hesap yok) | Kanal; «mühendis kullanıcı değil» kuralı korunur |

Satmadan önce **BİLİNMEYEN**: fatura/şirket/myDATA (muhasebeci), ödeme aracı, Supabase Pro (25 USD/ay; ücretsiz plan 7 gün işlemsizlikte durur), hava verisi ticari şartı (beta kaynak MET Norway, DECISIONS 19.11; koşulları satıştan önce yeniden okunmalı). Fiyat sayısı yazmıyorum; pilotta 4 soruluk ödeme isteği görüşmesi (çok ucuz/ucuz/pahalı/çok pahalı) öneriyorum.

## 6. Kanallar: ilk 100 kullanıcı

| Basamak | Kanal | Kanıt | Sayı |
|---|---|---|---|
| 1 | Bora'nın kendi çiftliği (gerçek kayıt, Ocak 2027) | BORA.md madde 1–3 | 1 |
| 2 | Komşu pilotu, yüz yüze, haftada bir kahvehane/tarla oturumu | CLAUDE.md «5–10» | 5–10 |
| 3 | Megara mühendisleri: CSV/PDF örneği, «Φύλλο για τον γεωπόνο» | [vrisko γεωπόνοι Μέγαρα](https://www.vrisko.gr/dir/geoponoi/megara/) | BİLİNMEYEN |
| 4 | İlaç/tohum bayileri: tezgâhta QR kart (izleme yok) | [vrisko φυτοφάρμακα Μέγαρα](https://www.vrisko.gr/dir/fytofarmaka/megara/) | BİLİNMEYEN |
| 5 | Megara kooperatifleri (biri kendine «κηπευτικών» diyor) | [xo.gr](https://www.xo.gr/dir-az/C/Cooperatives/megara-attica/) | BİLİNMEYEN |
| 6 | Facebook/Viber grupları | Arama bir Yunan sebze grubu bulamadı | BİLİNMEYEN; Bora bakar |
| 7 | Tarım basını (agronews, ypaithros, profi «AgrotikaApps» ekleri) | profi Ağu 2026 eki | — |
| 8 | Agrotica 2028 (ziyaretçi olarak) | Tarih belirsiz ([showsbee](https://www.showsbee.com/fairs/96108-Agrotica-2028.html)) | — |

Komşuların verisini Bora görmemeli: pilot ayrı projede, başka yönetici (BORA.md madde 18 ★). Bu, satışta güven cümlesi de olur: «Senin verin senin.»

## 7. Marka: kontrol adımları (yalnız adımlar; kontrolü Bora yapar)

1. **EUIPO TMview / eSearch:** «ALONI», «ΑΛΩΝΙ» ve benzerleri (ALONY, ALLONI), sınıf **9** (yazılım) ve **42** (SaaS); AB + Yunanistan + Türkiye.
2. **Yunanistan:** marka işleri artık **ΟΒΙ**'de ([MitOS](https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%97%CE%BB%CE%B5%CE%BA%CF%84%CF%81%CE%BF%CE%BD%CE%B9%CE%BA%CE%AE_%CE%BA%CE%B1%CF%84%CE%AC%CE%B8%CE%B5%CF%83%CE%B7_%CE%B5%CE%BC%CF%80%CE%BF%CF%81%CE%B9%CE%BA%CE%BF%CF%8D_%CF%83%CE%AE%CE%BC%CE%B1%CF%84%CE%BF%CF%82)); obi.gr veri tabanında ara.
3. **Mağazalar:** App Store ve Google Play'de «Aloni», «Αλώνι». 17.11'de görülen iOS uygulaması `id6446095680` hâlâ BİLİNMEYEN: aç ve bak. «Aloni Farm» asla (CLAUDE.md).
4. **Alan adı:** aloni.gr, aloni.app, aloni.eu, getaloni.com; ΕΕΤΤ onaylı bir kayıt şirketinde (Papaki, Cloudflare) sorgula. 13.12'de aramada bir Aloni uygulama sitesi görünmedi (zayıf kanıt).
5. **Sosyal hesaplar:** Instagram, Facebook, TikTok, YouTube'da aynı kullanıcı adı.
6. **Maliyet (Bora'nın kararı):** EUIPO çevrimiçi 850 € (1 sınıf), +50 € (2.), +150 € (3. ve sonrası) (arama özeti, [tmarkmetric](https://tmarkmetric.com/insights/eu-trademark-cost)); ΟΒΙ elektronik 100–980 € (MitOS aralığı). Bir marka avukatı önerilir.
7. Ad kesinleşmeden baskılı malzeme, tabela, video logosu yok.

## 8. Mağaza sayfası taslağı (Yunanca önce)

Sınırlar: başlık ≤30, Apple alt başlık ≤30, Google kısa açıklama ≤80 karakter (karakterleri saydım); Google başlıkta emoji, «#1», «καλύτερο», «δωρεάν» yasak ([Google](https://support.google.com/googleplay/android-developer/answer/9898842?hl=en)). Hiçbir yerde: «ασφαλές», «νόμιμο / συμμόρφωση», «εγκεκριμένο / πιστοποιημένο», «έτοιμο για έλεγχο», «προτείνει δόση/προϊόν», «προβλέπει ασθένεια», «οικολογικό/πράσινο» (AB 2024/825, 27.9.2026'dan beri kanıtsız yeşil iddia yasak; arama özeti: [Komisyon](https://transition-pathways.europa.eu/legislation/directive-eu-2024825-empowering-consumer-green-transition)). Sözlükte olmayan her kelime (ör. «Αρχείο», «σήμα») Bora onayı ister.

**Ελληνικά (ΤΑΣΛΑΚ)**
- Τίτλος: **«Αλώνι: Ψεκασμοί & Κλούβες»** (25). Bugünkü `STORE_TITLE_EL` «Αλώνι: Βιβλίο Ψεκασμών & Σπορά» (30): «Σπορά» planlayıcı vaadi gibi; ekranda da «Βιβλίο» değil «Αρχείο ψεκασμών» yazıyor.
- Υπότιτλος: «Χωράφια, ψεκασμοί και κλούβες» (29)
- Σύντομη περιγραφή: «Ψεκασμοί, αναμονές, κοπή, κλούβες και δουλειές εργατών. Ανοίγει και χωρίς σήμα.» (79)
- 5 σημεία:
  1. Αρχείο ψεκασμών με εξαγωγή CSV (μηχανικά αναγνώσιμο) και PDF· δείχνει ποιες εγγραφές χρειάζονται συμπλήρωση. Την υπογραφή τη βάζει άνθρωπος.
  2. Αναμονή και επανείσοδος από την ετικέτα που καταχωρίσατε· όταν λείπει τιμή, γράφει «άγνωστο».
  3. Παραγγελίες ανά πελάτη σε κλούβες: τι φεύγει αύριο, ποια καλλιέργεια δεν κόβεται ακόμη.
  4. Οθόνη εργάτη: οι σημερινές δουλειές, μεγάλα κουμπιά «Έγινε / Δεν έγινε», η δόση μόνο για ανάγνωση.
  5. Οι εγγραφές δεν σβήνονται: η διόρθωση γράφεται ως νέα γραμμή. Οι οθόνες ανοίγουν και χωρίς σήμα.
- Υποσημείωση: «Βοήθημα καταγραφής. Δεν αντικαθιστά τη συνταγή του γεωπόνου ούτε την ετικέτα του προϊόντος.»

**English (DRAFT)**
- Title: **«Aloni: Spray Log & Crates»** (25) (today `STORE_TITLE_EN` «Aloni: Spray Log & Crop Plan»)
- Subtitle: «Fields, sprays and crates» (25)
- Short description: «Spray records, waiting periods, harvest and crates on one phone. Opens offline.» (79)
- Points: (1) Spray register with CSV (machine-readable) and PDF export; shows which records need completing; a person signs. (2) Waiting period and re-entry from the label you entered; a missing value shows «unknown». (3) Orders per customer in crates: what leaves tomorrow, which crop cannot be cut yet. (4) Worker screen: today's jobs, big «Done / Not done» buttons, dose read-only. (5) Records are never deleted; a correction is a new line. Screens open without signal.
- Footnote: «A record-keeping aid. It does not replace the agronomist's prescription or the product label.»

Hintçe'yi mağazada yazmayı **Hintçe kontrolünden sonraya** bırakıyorum (bugün «προς έλεγχο»). Madde 3 için op-3 sayım hataları kapanmadan kasa **toplamı** vaat edilmiyor.

## 9. Lansman planı

- **Ön kayıt / pilot:** web formu yerine önce **Bora'nın telefonu/WhatsApp'ı** (form kişisel veri toplar, gizlilik metni ister). Mağazalar sonra: Google ön kaydı 90 gün, Apple ön siparişi 2–180 gün ([Google](https://support.google.com/googleplay/android-developer/answer/9859047?hl=en), [Apple](https://developer.apple.com/app-store/pre-orders)); Google kişisel hesapta 12 testçi × 14 gün kuralı (COSTS-COMPLIANCE).
- **Demo videosu:** op-9 karar 10 (kodsuz ekran kaydı) pazarlama için en ucuz yol: 8 adım/102 sn + 30 sn kısa kesim. Kural: kayıttan hemen önce sezon Demo'su yeniden yüklenir (Demo bir günde bayatlıyor), kasa toplamı gösterilmez, «ΠΡΟΣΧΕΔΙΟ» dürüstçe görünür, Hintçe adım ya kontrolden sonra ya uyarısıyla. Gerçek çiftlik verisi ve işçi yüzü yok (kural 4). Seslendirme: Yunanca, Bora ya da ana dili Yunanca biri (Bora'nın kararı).
- **İçerik (TAHMİN, 30 sn Yunanca):** «Ο εργάτης βλέπει τη δουλειά του στη γλώσσα του», «Το άγνωστο δεν είναι ελεύθερο», «Το αρχείο ψεκασμών στο κινητό, για τον γεωπόνο». Ceza korkusu ve uyum vaadi yok.
- **Ölçüm, izleme olmadan** (kural 5; Cloudflare Web Analytics KAPALI, DECISIONS 17.11): (a) pilot görüşmeleri ve SUS (`docs/measurement/OLCUM.md`); (b) Bora'nın RUNBOOK'taki salt-okunur SQL ile **toplam** sayılar: son 30 günde en az bir kayıt giren çiftlik sayısı (kişi bazlı değil; avukata sorulsun); (c) «Bizi nereden duydunuz?» sorusu kurulum görüşmesinde, sözlü; (d) kanal başına farklı basılı QR kartı **önermiyorum** (kişisel veri değil ama izlemeye kayar). Reklam pikseli, SDK, reklam kampanyası yok.

## 10. Yol haritası (tarihler TAHMİN; hepsi Bora'ya bağlı)

| Aşama | Ne zaman | Çıkış koşulu |
|---|---|---|
| **0 · Kendi tarlasında kanıt** | Şimdi → Ocak 2027 | 2026 ilaçlamaları girildi, mühendis CSV/PDF'yi okudu, açık sayım hataları kapandı, ad kontrolleri (ücretsiz aramalar) bitti. Dışarıya pazarlama yok |
| **1 · Komşu pilotu (5–10)** | Ön koşullar tamamlanınca | Ayrı proje + yönetici, avukatlı veri sözleşmesi, işçi gizlilik metni, Hintçe kontrol. Ölçüm: 4 hafta sonra kaç çiftlik hâlâ kayıt giriyor, SUS, ödeme isteği |
| **2 · Megara (≤30)** | Pilot olumluysa | Mühendis ve bayi kartı, Yunanca tek sayfa site, demo videosu, fiyat kararı, marka başvurusu |
| **3 · İlk 100 + mağazalar** | Sonra | Apple 99 USD/yıl + Google 25 USD, mağaza sayfası, basın, 31.6 kararı |

## 11. Riskler

1. Ürün hazır olmadan duyurmak (sayım hataları, iPhone/WebKit bu ortamda sınanmadı) → ilk izlenim kaybı.
2. Devletin ücretsiz aracı ya da 31.6 sertifikalı rakipler → uyum mesajı değer kaybeder.
3. Yasal iddia: «uyumlu/güvenli» gibi bir söz sorumluluk doğurur (`COSTS-COMPLIANCE` §2d).
4. Destek yükü Bora'da: her pilot çiftlik kurulum ve eğitim ister (BİLİNMEYEN saat).
5. Ad tescilsiz: yatırımdan sonra değiştirmek pahalı.
6. Mevsim: kurulum ve eğitim için en uygun ay BİLİNMEYEN (Bora bilir).

## Öneriler (öncelik sırasıyla)

1. **Halka açık pazarlamayı Aşama 0 bitene kadar beklet**; önce sayım hataları ve Bora'nın gerçek kayıtları.
2. **Ad kontrollerini şimdi başlat** (§7 adım 1–5 ücretsiz); tescil kararı pilot sonrasına.
3. **Mağaza başlıklarını «Ψεκασμοί & Κλούβες / Spray Log & Crates» yönüne çek** ve «Βιβλίο / Αρχείο» birliğini sağla (onay sonrası ekip `config.ts`'i değiştirir).
4. **31.6 şartnamesini bir insan okusun** (Bora ya da mühendis); sertifika yolunun maliyeti ve şartları bilinmeden karar yok.
5. **Pilotu mühendisle birlikte kur:** mühendisin istediği CSV/PDF biçimi, pazarlamanın da ana kanıtı olur.
6. **Demo videosunu kodsuz ekran kaydıyla yap** (op-9 karar 10).
7. **Fiyatı pilotta sor, şimdi yazma**; çiftlik başına sabit yıllık model.
8. **Ölçümü toplam sayı + görüşme ile yap**; hiçbir izleme aracı yok.
9. `2023-564-mapping.md`'deki 2025/2203 bölümünü, tam metni okuyan bir insanla güncelle.

## Bora'ya sorular

1. Pilot için aklındaki 5–10 komşu kim, ne zaman (hangi ayda vakitleri olur)? Onların işçileri hangi dili konuşuyor (Hintçe, Pencapça, başka)?
2. Fiyat: ilk sezon ücretsiz pilot uygun mu? Sonrası için ücretsiz temel + sabit yıllık «Κτήμα» modeli mi, tamamen ücretsiz mi?
3. Ad: TMview ve alan adı aramalarını sen mi yapacaksın, yoksa bir marka avukatı mı? EUIPO (850 €'dan başlar) mı, yalnız Yunanistan (ΟΒΙ) mı?
4. Mağaza başlığı: «Αλώνι: Ψεκασμοί & Κλούβες» mi, bugünkü «… Βιβλίο Ψεκασμών & Σπορά» mı?
5. Eko-program 31.6: senin parsellerin bu programda mı? Mühendisine Aloni'nin sertifika alıp alamayacağını sorar mısın?
6. Bütçe: marka, alan adı (~15 €/yıl), Supabase Pro (25 USD/ay), avukat, Hintçe çevirmen, mağaza hesapları için bir üst sınır var mı?
7. Demo videosunda ses kimin olsun: senin mi, başka birinin mi?
8. Megara'daki kooperatiflerden biriyle tanışıklığın var mı?
