# Aloni: pazara çıkış yol haritası (lp-7 sentezi, 13 Aralık 2026)

Kaynak: yedi koltuk raporu (`koltuklar/`), hepsi main `f5493b6` üzerinde, yalnız Demo çiftlikte, bilgisayarda Chromium ile. iPhone (WebKit) hiç denenmedi. Etiketler: **KANIT** (dosya, ölçüm, belge), **TAHMİN**, **BİLİNMEYEN**. Atıf: [4-hazirlik bulgu 1] = `koltuklar/4-hazirlik.md`, «En önemli 5 bulgu»nun 1.'si; [2-kullanici N5] = o rapordaki tablo satırı. Resimler `img/` klasöründe (375 px).

## Tek ekranlık özet

- **Uygulama senin çiftliğinde iyi yerde; dışarıya açılmaya hazır değil.** İlaçlama kaydı, PHI kilidi, işçi ekranı ve sinyalsiz açılış çalışıyor [1-ciftci §5][2-kullanici §3].
- **Komşu pilotunu beş engel tutuyor; hiçbiri kod yazma hızı değil:**
  1. **E-posta:** giriş kodu e-postayla gelir; Supabase'in kendi e-postası yalnız Supabase ekibindeki adreslere gider. İşçi ve komşu kod alamaz; kendi e-posta servisi ve alan adı gerekir (para; doğrulandı) [4-hazirlik bulgu 1].
  2. **Sunucu yedeği yok:** ücretsiz planda günlük yedek yok (doğrulandı) [4-hazirlik bulgu 2].
  3. **Güvenlik SQL'leri 1 Aralık'tan beri bekliyor** (#922 → #973 → #975/#979); önce senin salt-okur sorguların (RUNBOOK §22, §17, §18, §19) [4-hazirlik bulgu 3].
  4. **Sipariş sayımı:** 11 hatanın 6'sı açık; 4'ü op-3'ün 1., 4. ve 5. sorusuna senin cevabını bekliyor [6b §2].
  5. **Hukuk:** gizlilik politikası, kullanım koşulları, veri sözleşmesi, sunucuda hesap silme yok [4-hazirlik bulgu 4].
- **Çiftçi gözüyle:** «yarın kaç kasa, hangi tarladan» hiçbir ekranda yok; sipariş yazmak defterden ve Κλούβες'ten yavaş, yarım kasa yazılamıyor [1-ciftci bulgu 1, 2].
- **Pazarlama gözüyle:** «yasaya uyum» tek başına satmaz. Farkımız: kasa, kesim, işçi ekranı ve ilaçlama defteri bir arada, Yunanca, sinyalsiz. Kanal: mühendis ve bayi [3-pazarlama bulgu 2, 4].
- **Şirket gözüyle:** darboğaz senin kuyruğun: 148 bekleyen karar, 7 önizleme (sınır 3) [6a bulgu 2].
- **Takvim (TAHMİN):** pilot en erken Ocak sonu, gerçekçi Şubat; mağaza pilottan 3–5 ay sonra.
- **Bu hafta senden:** (1) dört RUNBOOK sorgusu; (2) op-3 soru 1, 4, 5; (3) #1289, #1291, #1293, #1295'e evet/hayır. Tüm kararlar §f'de.

## a) Nerede duruyoruz

### Koltukların ortak bulguları

| Bulgu | Koltuk | Kanıt |
|---|---|---|
| Sabah «kaç kasa kesilecek» ilk bakışta yok; Σήμερα ilk ekranda 6 sorudan 3'ünü cevaplıyor | 1, 5, 6a | `docs/measurement/SKOR.md:13`; `img/ciftci-yarin-375.png`, `img/urun-simera-375.png` |
| Güvenlik SQL zinciri açık: #922 birleşmeye hazır, #973 #922'yi bekliyor, #975 çakışmalı, #979 kararsız | 4, 6a, 6b | GitHub, 13 Ara (bu sentezde yeniden bakıldı) |
| 11 sayım hatasının 6'sı açık | 3, 5, 6b | `SKOR.md:16,22-24` |
| Giriş, eşitleme ve hava bu derlemede kapalı; canlı sitede açık mı BİLİNMEYEN | 1, 2, 6a | `app/src/config.ts:20-24`; `img/kullanici-ayarlar-hesap-yok-375.png` |
| Gerçek iPhone ve Android turu hiç yapılmadı | hepsi | `docs/measurement/cihaz-testi/` yalnız liste |
| Hintçe metin «προς έλεγχο» | 1, 2, 3 | `img/ciftci-isci-hintce-375.png` |
| Uzun sayfalar: Παραγγελίες 5.156 px, Αρχείο ψεκασμών 6.483 px, «Νέος ψεκασμός» 2.919 px; ilaçlama kaydının dokunma ölçüsü yok | 1, 2, 5 | `img/urun-psekasmos-375.png`, `img/urun-arxeio-375.png` |
| «+» düğmesi «Κοπή»nun üstünde (hata-159); Σήμερα açılırken kayıyor (hata-153) | 1, 2, 5 | `img/urun-simera-375.png` |
| Güvenlik gösterimi açıkları: REI tarlada yalnız uyarı, sahibin iş formunda hiç yok; yüklenirken yanlış «yok»; okunamayan veride REI satırı kayboluyor | 1, 2 | `app/src/ui/HarvestForm.tsx:63`; `img/kullanici-okunamayan-veri-375.png` |

Korunacak: PHI kilidi ve etiket kartı (`img/ciftci-ilac-etiket-375.png`), «άγνωστο» dürüstlüğü, 399 e2e + 276 birim test dosyası, `supabase/tests/` altında 57 test dosyası (41'i SQL), 20 ekranda erişilebilirlik hatası 0 [1-ciftci §5][2-kullanici §3][6a §1].

### Çelişkiler: hangisi doğru

1. **E-posta.** `docs/STATUS.md:119` yalnız «saatte az kod» diyor; 4-hazirlik «yalnız ekip adresleri» diyor. **4-hazirlik doğru.** KANIT (13 Ara, `search_docs`): supabase.com/docs/guides/auth/auth-smtp, «Supabase Auth will refuse to deliver messages to addresses that are not part of the project's team … Email address not authorized». Giriş yalnız 6 haneli e-posta koduyla (DECISIONS 2026-11-21).
2. **Yedek.** 4-hazirlik «Free'de yedek yok». **Doğru.** KANIT: supabase.com/docs/guides/platform/backups (günlük yedek yalnız Pro, Team, Enterprise; Free için dışarıya `db dump` öneriliyor) ve going-into-prod (Free proje 7 günlük düşük kullanımda durdurulabilir). `RUNBOOK.md:92` aynı.
3. **İlk yükleme bütçesi.** 2-kullanici «sınır 199.902 B, pay 672 B»; 4-hazirlik «170 KB, CI yalnız uyarır»; 6a «≤167 KB». **2-kullanici doğru:** `app/tests/e2e/first-load-budget.json` 195.983 B + %2 = 199.902 B, mutlak tavan 209.000 B; aşan derleme kırmızı olur, yalnız `perf-report` uyarır (DECISIONS 2026-12-05). Diğer iki sayı Kasım'dan.
4. **Pilot tarihi.** 6a «11–24 Ocak, 2–3 çiftlik»; 4-hazirlik «6–10 hafta» (24 Ocak–21 Şubat). 6a'nın takvimi e-posta, yedek ve avukatı saymıyor. İkisi de TAHMİN; ön koşulları sayan 4-hazirlik daha gerçekçi.
5. **6a'nın 2. haftası** tp-2, tp-3…tp-6 ve tp-13'ü iş diye sayıyor; hepsi bitti (`durum.json`: «tamam»). İlaçlama defterinde kalan iş 2027 biçim açıkları [4-hazirlik bulgu 5].
6. **Bekçi sayıları.** 6b: 585 karar (544 ONAY, 41 RED; 29 Kas–13 Ara); 6a: 28 (27/1), ama yalnız PR #1282–#1318; `takimlar/bekci/durum.json` (12 Ara): 458/67. Doğru toplam **BİLİNMEYEN**: üç kaynak, üç sayı. Sayaç betiği önerisini destekliyor [6b §3].
7. **Yarım kasa** yalnız ekran sorunu değil: sunucu da yalnız tam sayı kabul ediyor (`supabase/migrations/0037_owner_records.sql:56`, `crates_str` kuralı), yani yeni bir SQL dosyası ister (bu sentezde bulundu).
8. **Fiyat.** 1-ciftci «ayda 5–15 €» (TAHMİN); 3-pazarlama «pilotta sor». Kanıtı olan sayı yok: **BİLİNMEYEN**.
9. **2025/2203** (AB elektronik ilaçlama kaydı): 3 ve 4 uyumlu, ama metni kimse okuyamadı (eur-lex bu ağda kapalı); Yunanistan'ın seçimi **BİLİNMEYEN**.
10. **Küçükler:** birim test 276 dosya (260 uygulama + 16 rules-core; 6a «261» diyor); #1257 önizleme değil, açık 7 önizleme #1129, #1193, #1195, #1289, #1291, #1293, #1295; `urun-paraggelies-375.png` ile `ciftci-yarin-375.png` aynı dosya, depoya bir kez kondu; 6b #779'u «mühendis imzası» altında sayıyor, oysa #779 ekip ve bekçi kuralları (A1–A5, B1–B7) ve 30 Kasım'dan beri senin birleştirmeni bekliyor (KANIT: `git ls-files`, GitHub, md5).

## b) Pazara çıkış yol haritası

Süreler TAHMİN; hepsi senin kararlarına bağlı. «Kim»: ekip, Bora, dış (avukat, mühendis, çevirmen).

**Aşama 0: güvenlik ve altyapı engelleri** (şimdi başlar)
- Çıkış: §22/§17/§18/§19 sonuçları geldi; 0043, 0044, #975/#979 ve hata-90 üretimde ve doğrulandı; kendi e-posta servisinle bir işçi kod aldı; sunucu yedeği alınıyor ve bir kez geri yüklendi; 6 sayım hatası kapandı; güvenlik gösterimi hataları (lp-9…lp-12) birleşti; main yeşil.
- Kim: Bora sorgular, yükler, hesap açar; ekip SQL'leri yeniler, hataları düzeltir, yedek iş akışını ve e-posta kurulum sayfasını yazar.
- Para: e-posta servisi; alan adı (~15 €/yıl, `docs/plan/COSTS-COMPLIANCE.md:39`); yedek kovası ya da Supabase Pro 25 $/ay (KANIT: Supabase faturalama belgesi).
- Süre: 3–5 hafta; SQL'ler birer birer gidiyor [4-hazirlik «Kritik yol» 4].

**Aşama 1: pilota hazırlık** (Aşama 0 ile paralel)
- Çıkış: avukatın onayladığı gizlilik metni, kullanım koşulları, çiftlik veri sözleşmesi (DPA) ve ihlal prosedürü; sunucuda hesap silme ve işçi takma adı; Hintçe kontrol edildi ya da pilotta kapalı; gerçek iPhone ve Android turu; mühendis görüşmesi (imza, Yunan biçimi, EPPO, kullanım türü); pilot için ayrı Supabase projesi (BORA.md 18a ★); destek kanalı ve tek sayfa eğitim; senin 2026 ilaçlamaların girildi ve mühendis CSV/PDF'yi okudu [3-pazarlama §10][4-hazirlik «Pilot için minimum»].
- Kim: avukat, mühendis, Hintçe bilen biri; Bora; ekip.
- Para: avukat, mühendis, belki çevirmen; ayrı proje aynı Pro hesabında ek ~10 $/ay, ayrı hesapta kendi planı (KANIT: Supabase faturalama SSS).
- Süre: 2–6 hafta (dış) [4-hazirlik «Kritik yol» 5].

**Aşama 2: 5–10 komşu üretici pilotu**
- Giriş: Aşama 0 ve 1 bitti. Kural önerisi: 0043 ve ev-38 yüklenmeden dış kullanıcı yok [6b soru 1].
- Çıkış: 4 hafta sonra kaç çiftlik hâlâ kayıt giriyor (hedefi sen koyarsın), kullanılabilirlik puanı (SUS), dört soruluk fiyat görüşmesi, açık kritik hata yok [3-pazarlama §9, §10].
- Kim: Bora (yüz yüze kurulum), mühendis ve bayi; ekip yalnız pilot hatalarına bakar. Demo videosu kodsuz ekran kaydı (op-9); izleme aracı yok.
- Para: ilk sezon ücretsiz önerisi, yani gelir yok; Pro.
- Süre: en az 4 hafta, ideali bir sezon.

**Aşama 3: mağaza**
- Giriş: pilot olumlu; ad ve marka kesin; şirket kimliği (Google kuruluş hesabı için D-U-N-S); fiyat kararı.
- Adımlar: Capacitor kabuğu denemesi; Apple 99 $/yıl ve Google 25 $; AB satıcı (DSA) bilgisi; gizlilik etiketi ve Data safety formu; yaş anketi; web hesap silme sayfası; Google kişisel hesapta 12 test kullanıcısı × 14 gün; mağaza metni [4-hazirlik §5][3-pazarlama §8].
- Para: evet, hepsi senin kararın. Süre: pilottan sonra 3–5 ay [4-hazirlik «Kritik yol» 10].

## c) Eksiklik listesi

Dondurma sınıfı: **şimdi** = 15 Ara–5 Oca dondurmasında da birleşebilir (hata, ilaçlama defteri, yedek); **6 Oca** = 6 Ocak'ta; **SQL** = güvenlik SQL zincirinden sonra; **Bora** = önce senin kararın. Büyüklük TAHMİN.

| Eksik | Neden önemli | Kaynak | Kim | Para? | Dondurma | Boy |
|---|---|---|---|---|---|---|
| Kendi e-posta servisi (SMTP) + alan adı (lp-17) | İşçi ve komşu giriş kodu alamaz | 4 bulgu 1 | Bora; ekip kurulum sayfası | Evet | Bora | M |
| Sunucu yedeği + bir geri yükleme provası (lp-18) | Free'de yedek yok | 4 bulgu 2 | ekip iş akışı; Bora kova/Pro | Evet | Bora, sonra şimdi | M |
| §22/§17/§18/§19 salt-okur sorguları | Her SQL adımının kapısı | 4, 6b | Bora (30 dk) | Hayır | şimdi | S |
| 0043 (#922), 0044 (#973), #975/#979 | Arşivli işçinin erişimi; iki telefonda sessiz veri kaybı | 4, 6a, 6b | ekip yeniler; Bora birleştirir, yükler | Hayır | SQL | M |
| hata-90 (0045), ev-46 (0046) | İşçi gözlemi sunucuya ulaşmıyor olabilir | 4 §2 | ekip; Bora | Hayır | SQL | M |
| 6 sayım hatası (A1, A2, A3, A5, B4…) | Yanlış kasa = para ve stok hatası | 3, 5, 6b | Bora cevaplar; ekip | Hayır | şimdi (hata) | M |
| «Bugün/yarın kaç kasa, hangi tarla» | Sabahın bir numaralı işi | 1 bulgu 1, 5 | ekip (#1193 düzeltilir) | Hayır | 6 Oca | M |
| Sipariş girişi: yarım kasa (lp-24), önceki günü kopyalama, gün sayfası | Defterden ve Κλούβες'ten yavaş | 1 bulgu 2 | ekip; yarım kasa SQL | Hayır | Bora, sonra SQL | L |
| Yüklenirken yanlış «yok»/«άγνωστο» (lp-9) | 05:00'te yanlış karar | 1 bulgu 4 | ekip | Hayır | şimdi | S |
| Okunamayan veride REI satırı kayboluyor (lp-10) | Güvenlik bilgisi sessizce gider | 2 N4 | ekip | Hayır | şimdi | S |
| Sahibin iş formunda REI gösterimi (lp-11) | REI süren tarlaya uyarısız iş atanıyor | 1 bulgu 3 | ekip | Hayır | şimdi | S |
| REI kilidi aynı tarladaki öbür ekimlere mi? (ev-37) | Hasat kaydı REI sürerken açık | 1 bulgu 3 | mühendis | Belki | Bora | – |
| «+» menüsünde geri tuşu uygulamadan çıkarıyor (lp-13) | Android'de her gün | 2 N5 | ekip | Hayır | şimdi | S |
| Σήμερα kayması; «+» «Κοπή»yu örtüyor | Yanlış düğmeye basma | 2 N3, N7; 5 | ekip; hata-159 Bora | Hayır | şimdi | S |
| Giriş ve hava yeni kullanıcıya kapalı | Veri tek telefonda; hava görünmüyor | 2 N1; 6a bulgu 1 | Bora açar | E-postaya bağlı | Bora | M |
| Sunucuda hesap silme, takma ad, `/delete-account` (lp-26) | GDPR; Apple ve Google şartı (`img/4-hazirlik-silme-375.png`) | 4 bulgu 4 | ekip; Bora yükler | Hayır | SQL | M |
| Gizlilik politikası, kullanım koşulları, DPA, ihlal prosedürü; işçi metnine harita ve e-posta sağlayıcısı (lp-28) | Pilotun hukuki ön koşulu | 4 §3, §9 | avukat; ekip taslak | Evet | Bora | M |
| Hintçe kontrolü; sahip ekranında Hintçe (lp-23) | İşçi REI satırını yanlış anlarsa tehlike | 1, 2 N8, 3 | Hintçe bilen biri | Belki | Bora | S |
| Yunan resmi biçimi, 3 ürünün EPPO kodu, kullanım türü sütunu (lp-29, lp-27) | 2027 ilaçlama defteri | 4 bulgu 5 | mühendis; ekip (SQL) | Ücret | Bora, sonra SQL | M |
| Mühendis imzası (imzasız kurallar, eksik etiketler) | İmzasız kural karar veremez | 4 §4 | Bora + mühendis | Evet | Bora | – |
| Gerçek iPhone ve Android turu | WebKit bu ortamda hiç ölçülmedi | hepsi | Bora (~26 dk) | Hayır | şimdi | S |
| Gerçek Supabase girişiyle uçtan uca deneme (lp-38) | CI'da giriş şeması taklit | 6b §3 | Bora; ekip | Belki | Bora | M |
| İlk 5 dakika: dil seçimi, Demo'dan çıkış, uyarı yığını, boş Παραγγελίες (lp-21, lp-22) | Yeni kullanıcı ilk dakikada kaybolur | 2 N2, N6, N9, N11 | ekip; Bora metin | Hayır | 6 Oca | M |
| «Νέος ψεκασμός» için boy ve dokunma ölçüsü (lp-19) | En uzun form ölçülmüyor | 5 bulgu 2 | ekip | Hayır | şimdi | S |
| İşçiye ilaç dışı iş ve kesim kartı (ar-1b, ar-1c) | İşçiye bugün yalnız ilaçlama işi atanabiliyor | 1 bulgu 5; 5 §3 | ekip | Hayır | Bora (bekletme listesi) | M |
| Yanlış metinler («Έτοιμες για κοπή 46», «Λήξη», «προαιρετικό») (lp-14, lp-15) | Yanlış okuma | 1 §3 | ekip; Bora Yunanca | Hayır | şimdi | S |
| Ad, marka, alan adı aramaları | Sonra değiştirmek pahalı | 3 §7 | Bora (+avukat) | Arama yok, tescil evet | Bora | – |
| Şirket kimliği, fatura, fiyat | Satıştan önce şart | 3 §5; 4 §9 | Bora + muhasebeci | Evet | Bora | – |
| Pilot için ayrı proje, destek kanalı, tek sayfa eğitim (lp-37) | Komşunun verisini sen görmemelisin; her çiftlik destek ister | 3 §6, §11; 4 §6 | Bora | ~10 $/ay | Bora | M |
| Performans yeniden ölçümü (son: 21 Kas); 672 B pay (lp-35) | Her yeni ekran sınıra takılır | 2 §5; 6a §1 | ekip | Hayır | şimdi | S |

## d) Arayüz ve özellik planı

### Arayüz, ekran ekran

Hedefler 5-urun-arayuz §4 ve 2-kullanici önerileridir; sen onaylamadan hedef sayılmaz. Yeni işlerin kimliği (lp-9…lp-43) ayrı öneri listesinde; sağ kol kayda geçirir. Ölçüler 375 px, Chromium (KANIT).

| Ekran | Bugün | Hedef (öneri) | Nasıl | Sınıf |
|---|---|---|---|---|
| Σήμερα | İlk ekran 3/6; 1.984 px; kayma 0,091 (yavaş işlemcide 0,635) | 6/6 (320 px'te ≥5); ≤2.120 px; kayma 0 | #1295, op-2b 2. parça, hata-153, hata-159 | şimdi + 6 Oca |
| İlk 5 dakika | Dil sorulmuyor; Demo'dan çıkış 3 dokunuş; ilk tarladan sonra 4 uyarı (`img/kullanici-ilk-tarladan-sonra-375.png`) | İlk kartta dil; Demo şeridinde çıkış; tek «sonraki adım»; uyarılar tek satır | yeni iş lp-21 | 6 Oca |
| Παραγγελίες | 5.156 px; sipariş eklemek için 2.344 px kaydırma; boşken Κλούβες varsayıyor (`img/kullanici-bos-siparisler-375.png`) | Varsayılan bölüm ≤1.300 px; kaydırma ≤300 px; kayan düğme 0 | op-4b 2. parça (+1 dokunuş) | Bora |
| Πελάτες (sipariş yazma) | Satır başı 3 dokunuş + 406 px; yarım kasa reddi (`img/ciftci-musteri-yarim-375.png`) | Gün sayfası, «½», önceki günü kopyalama | ar-6a düzeltilir + lp-24 (SQL) | Bora, SQL |
| İşçi | İlk gün ilk iş 996 px'te; Hintçede «Έγινε» ilk ekran dışında | İlk iş ≤450 px; «Έγινε» ilk ekranda; hasat 4 dokunuş | lp-40 (veri kartı katlanır); ar-1c | Bora |
| «Νέος ψεκασμός» | 2.919 px; doz 2.372 px'te | Önce ölçü; sonra kaydırma ≤800 px; **doz hep insan yazar** | lp-19 ölçü; lp-42 seçilen bölüm tek satıra | ölçü şimdi; kısaltma Bora |
| «Καταγραφή συγκομιδής» | Sayaç 1.127 px'te; «ΜαϊντανόςΛάκκα» | «Κοπή»dan açılınca sayaç ilk ekranda | hata-166, lp-41 | şimdi + 6 Oca |
| Αρχείο ψεκασμών | 6.483 px; indirme 2.566 px'te | İndirme ilk 800 px'te; «ΠΡΟΣΧΕΔΙΟ» uyarısı aynen | #1289 + lp-20 | şimdi |
| Ρυθμίσεις και σύνδεση | 3.872 px; ilk kullanıcıya «Λείπει» çipleri | Bölümlere ayrılır; eksik listesi girişten sonra | dv-28, dv-35, lp-43 | 6 Oca |

### Özellik planı

Değişmezler: aynı kasa iki kez sayılmaz; bilinmeyen sıfır değildir, «άγνωστο» yazılır; uygulama ürün ve doz seçmez, PHI/REI kısaltmaz, imzasız kural karar vermez, kaydı imzalamaz (kural 1–3); Demo ayrı kalır (kural 4); yeni kişisel veri ve izleme yok (kural 5).

- **Olmazsa olmaz (pilottan önce):** op-3 sayım düzeltmeleri; «bugün/yarın kaç kasa» (#1193 düzeltilmiş hali: siparişi bir kez sayar, depoyu düşer); ar-1b + ar-1c (işçiye kesim kartı, müşteri adı ve fiyat gitmez); tp-12 «Δεν έγινε» (SQL); sipariş girişinde yarım kasa ve kopyalama; yeni çiftlik kurulum yolu (tarla → ekim → ürün ve etiket → işçi daveti); sunucuda hesap silme.
- **Olsa iyi:** tp-8; tp-7 (soru 1'den sonra); ar-4b; dv-35; dv-37 (hata-159'u kökten çözer); ev-49 1. parça; ar-21 + tp-11 (saatlik rüzgâr; eşik karar vermez); müşteri başına «Φορτώθηκε»; ilaç dışı iş atama.
- **Sonra:** dv-36, ar-3b/3c, ar-1d, tp-21 (avukat), tp-22 (izleme riski), ev-52, Κλούβες'in tam birleşmesi.

## e) Şirket süreci

**Korunmalı:** 450 satır sınırı (bu sentez de üç PR'a bölündü); iki düzeltme hakkı; bekçi (RED oranı ~%7, sessiz bilgi kaybını o yakalıyor [6b bulgu 3]); SQL'lerin birer birer gitmesi; ana checkout'a dokunmamak; süreci PID ile kapatmak.

**Değişmeli** (çoğu `YONETICI.md` değişikliği, senin onayın):
- Hiçbir şey olmayan koşuda kayıt PR'ı açılmasın: birleşen 573 PR'ın 202'si kayıt PR'ı [6a bulgu 5].
- Önizlemeler haftada bir, tek sayfada toplu okunsun [6a §3].
- Bağlı SQL'ler (0043 + 0044) tek oturumda sunulsun, dosyalar ayrı kalsın [6a §3].
- İkinci başarısızlıkta «ne denendi, ne kanıtlandı» notu zorunlu olsun [6a §3].
- Haftalık «5 karar» sayfası: tek cümle, iki seçenek, öneri [6a §3].
- 30 günde 3 kez düşen test kendiliğinden karantina işi olsun [6a §3].
- `durum.json` (6.308 satır) canlı ve arşiv diye bölünsün [6a §3].

**Başarı çukuru** (ajanın hata yapmasını zorlaştıran araçlar):
- Lint: `toISOString().slice(0, 10)` yasak (Atina günü); testte sabit saat dışı `new Date()`; e2e'de `waitForTimeout` [6a §4].
- Telefon ve sunucu sütunlarını karşılaştıran sözleşme testi [6a §4].
- CI kontrolleri: test gevşemesi (skip, only, silinen expect) ve konu dışı geri alma (#1294 türü) [6b §3].
- Betikler: bekçi ONAY/RED sayacı, kayıt PR'ı betiği, düşen test panosu [6a §4][6b §3].
- PR şablonu kutuları (SQL var mı, yeni Yunanca terim, ekran boyu, WebKit sayısının kaynağı); büyük sürüm güncellemeleri otomatik PR dışında [6a §4].

## f) Bora'ya karar listesi

**[PARA]** = para gerektirir; **[GERİ DÖNÜLMEZ]** = geri alınamaz.

1. **RUNBOOK §22, §17, §18, §19 sorguları.** Öneri: bu hafta (~30 dk). Gerekçe: #922 zincirinin tek engeli; salt okur.
2. **0043 ve 0044'ü yükle** (sonra #975/#979, hata-90). Öneri: sorgular temizse ikisini aynı oturumda, sırayla. Gerekçe: arşivli işçinin erişimi ve sessiz veri kaybı kapanır. **[GERİ DÖNÜLMEZ]**
3. **Kendi e-posta servisi + alan adı.** Öneri: AB'de bir sağlayıcı; ekip 2–3 seçenekli kurulum sayfası hazırlasın, sen seç. Gerekçe: bu olmadan işçi ve komşu giriş yapamaz (doğrulandı). **[PARA]**
4. **Sunucu yedeği.** Öneri: şimdi ücretsiz haftalık `pg_dump` (ekip yazar, sen AB'de kova açarsın; iş akışı üretime bağlandığı için ayrıca bekçi denetiminden ve senin onayından geçer); pilot başlarken Supabase Pro (25 $/ay). Gerekçe: Free'de yedek yok; Pro günlük yedek ekler ve projeyi durdurmaz. **[PARA]**
5. **op-3 soru 1, 4, 5.** Öneri: (1) geçiş döneminde siparişin esas yeri Κλούβες olsun, Aloni içe aktarsın, aynı sipariş Aloni'ye ikinci kez yazılmasın; Aloni'de yarım kasa ve kopyalama gelince yeniden bakılır; (5) yüklemeden sonra değişen siparişte uyarı, kendiliğinden düzeltme değil; (4) senin işleyişini bilmiyoruz, cevabın yeter. Gerekçe: bugün Aloni'de sipariş yazmak daha yavaş [1-ciftci bulgu 2]; tek kaynak çift sayımı bitirir.
6. **Dört hazır önizleme** (#1289, #1291, #1293, #1295). Öneri: dördüne evet; #1129 ve #1257 op-4b gelince «yerine geçti» diye kapansın. Gerekçe: bekçi ONAY, CI yeşil, çakışmasız; kuyruk 7'den 3'e iner.
7. **Σήμερα ve Παραγγελίες bütçeleri** (op-2b, op-4b). Öneri: hava tek satıra insin, sayfa ~130 px uzasın; Παραγγελίες'e +1 dokunuş kabul. Gerekçe: ilk ekranda 6/6 hedefi (TAHMİN); sipariş eklerken kaydırma 2.344 → 227 px [5-urun-arayuz §2].
8. **Dondurma.** Öneri: 15 Ara–5 Oca dondurması kalsın, ama #1295, op-4b 2. parça ve sayım düzeltmeleri «hata» sayılsın; 6 Ocak'ta bekletme listesinden tp-8, ar-1b, ar-1c çıksın. Gerekçe: Aralık'ta gerçek ilaçlama girişi korunur, yanlış sayı ve kayan düğme beklemez.
9. **Pilot şekli.** Öneri: önce 5 komşu, ilk sezon ücretsiz, ayrı Supabase projesi; kural: 0043, ev-38, e-posta ve yedek bitmeden dış kullanıcı yok. Fiyatı pilotta sor. Gerekçe: ürün eksik; güven önce [3-pazarlama §5]. **[PARA]**
10. **Avukat, mühendis ve Hintçe paketleri.** Öneri: avukata tek paket (gizlilik, koşullar, DPA, ihlal, silme, şirket yapısı); mühendise Aralık'ta Demo PDF'i, makine dosyası ve sorular (Yunan biçimi, 2025/2203, EPPO, ev-37); Hintçe için yerli biri. Gerekçe: pilotun hukuki ve tarımsal ön koşulları. **[PARA]**
11. **Ad ve mağaza başlığı.** Öneri: ücretsiz aramaları (TMview, ΟΒΙ, mağazalar, alan adları) şimdi yap, tescili pilottan sonraya bırak; mağaza başlığı «Αλώνι: Ψεκασμοί & Κλούβες» olsun. Gerekçe: «Σπορά» onaylı olmayan bir ekim planı vaat ediyor [3-pazarlama bulgu 5]. Tescil **[PARA]** ve **[GERİ DÖNÜLMEZ]**.
12. **Süreç değişiklikleri** (§e). Öneri: boş kayıt PR'ı yok, önizlemeler toplu, haftalık «5 karar» sayfası; bekçi kapı önerileri 1–3 `/denetim`'de; 30 Kasım'da onayladığın kurallar (#779) birleşsin. Gerekçe: 148 bekleyen karar ve 202 kayıt PR'ı ekibi yavaşlatıyor.
