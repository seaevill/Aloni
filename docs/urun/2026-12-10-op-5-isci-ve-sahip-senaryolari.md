# op-5 (A): Sahip ve işçi senaryoları + bugünkü işçi ekranının ölçümü

Tarih: 10 Aralık 2026. Hazırlayan: aloni-gelistirme. Durum: **yalnızca belge ve ölçüm; uygulamada hiçbir şey değişmedi.** Öneriler Bora seçene kadar yapılmaz; seçilirse önce 320/375/390/430 px önce/sonra önizlemesi gösterilir, canlıya doğrudan girmez.

Bora'nın isteği (10 Aralık, sohbet): «İşçi arayüzünde görev, konum, miktar, güvenlik ve tamamlama işlemlerini sadeleştir. Yönetici ve işçi deneyimlerini ayrı ürün senaryoları olarak değerlendir.» Ana hedef: kullanıcı **okumadan** ne yapacağını anlasın. Başarı ölçüsü: görev süresi, dokunma sayısı, doğru kayıt oranı, iş yükü.

Her bulgu üç etiketten birini taşır:

- **KANIT**: nasıl ölçüldüğü / hangi dosya ya da komut yazılı.
- **TAHMİN**: makul varsayım ya da hesap; doğrulanmadı.
- **BİLİNMEYEN**: elimizde veri yok; Bora ya da sahada gözlem gerekir.

Ölçümlerin tamamı: Demo çiftlik (hayali veri), sabit saat (20 Kasım 2026, 12:30 Atina), Chromium; iPhone/WebKit ölçümü CI'da yapılır, burada yok. Teknik ayrıntı ve dosya:satır: `docs/reviews/2026-12-10-op-5-worker-owner-technical.md`. Ekran görüntüleri (375 px, tam sayfa): `docs/design/v2/shots/op-5-worker-el-375.png` (Yunanca) ve `op-5-worker-hi-375.png` (Hintçe).

---

## 1. SAHİP senaryosu (Bora)

Sahip ve işçi **ayrı ürünlerdir**: sahip kayıt tutar ve karar verir; işçi bir işi görür, yapar, kaydeder. İkisinin ekranı, dili, cihazı ve hatası kaldırma bedeli farklıdır.

| Soru | Cevap | Etiket |
|---|---|---|
| Kim? | Bora: Megara ovasında (Batı Attika) yeşil yaprak ve ot yetiştirir, müşterilerine kasa (κλούβα) ile satar. | KANIT (CLAUDE.md) |
| Hangi telefon? | Kendi iPhone'u; ana ekrana eklenmiş uygulama (PWA). | KANIT (docs/measurement/PLAN.md §2 «his iPhone»); model/ekran boyu BİLİNMEYEN |
| Hangi dil? | Bora Türkçe okur; uygulama ekranı Yunanca öncelikli (Yunanca, Türkçe, İngilizce seçilebilir). Bora'nın hangi dilde kullandığı BİLİNMEYEN (Bora'ya sorulacak). | KANIT (CLAUDE.md dil tablosu) / BİLİNMEYEN |
| Hangi alt ekranlar? | Beş sekme: Σήμερα, Φυτά, Χωράφια, Παραγγελίες, Άλλα. | KANIT (uygulama, `docs/design/v2/PLAN.md` §4) |
| Her gün hangi işler? | Sabah: hava, bugün kimse girebilir/ilaçlanabilir mi (Επανείσοδος), bugün kaç kasa kesilecek; işçilere söyleme; ilaç ve hasat kaydı; siparişler ve yükleme. | KANIT (PLAN §5, TECH-SPEC §4) |
| Mevsime göre? | Ekim, ilaçlama pencereleri, don; 2027'den itibaren ilaç kayıt defterinin (Αρχείο ψεκασμών) eksiksiz olması. Sezon takvimini Bora'nın kendisinin anlatması gerek. | KANIT (kayıt defteri) / TAHMİN (sezon ayrıntısı) |
| Asla kaçırmaması gerekenler | (1) Bekleme süreleri: ilaçtan sonra tarlaya giriş (REI) ve hasat (PHI). (2) Siparişe karşı kesilecek kasa sayısı. (3) İlaç kaydının eksiksiz olması (silinemez kayıt, ≥3 yıl). (4) Yedek. | KANIT (ANAYASA/CLAUDE güvenlik kuralları, measurement/PLAN §6) |

**Bugün sahip için ne kadar iş?** (pe-3 bütçesi, 375 px, Chromium; `app/tests/fixtures/tap-budgets.json`). KANIT:

| Görev | Dokunma | Yazılan harf | Kaydırma (px) | Ekran |
|---|---|---|---|---|
| O2: siparişte kasa açığını gör | 2 | 0 | 2009 | 2 |
| O4: 12 kasa hasat kaydet | 6 | 2 | 409 | 3 |
| O5: yarın için işçiye not | 3 | 23 | 2051 | 2 |
| O7: müşteri 10 kasa istedi | 6 | 2 | 2344 | 4 |
| O8: sabah 07:00 bugünün yüklemesi, bir yükü «yüklendi» işaretle | 4 | 0 | 1946 | 4 |

Sahip tarafı bu aşamada ayrıntılı ölçülmedi (işin kapsamı işçi ekranı); yukarıdaki sayılar zaten CI'da korunuyor. Gerçek insan süresi: BİLİNMEYEN (`docs/measurement/PLAN.md` ilk tur ölçümü verecek).

**Bora'nın cevaplaması gerekenler (sahip):**

1. Sabah uygulamayı açtığında ilk baktığı 3 şey nedir (sıra ile)?
2. Telefonunu tarlada mı, evde/ofiste mi kullanıyor? Eldiven, güneş, tek el: ne kadar?
3. Günde kaç kez açıyor? Sezon boyunca en yoğun hafta hangisi?
4. Ekranı hangi dilde okumayı tercih eder (Yunanca / Türkçe)? Yunanca kelimeleri rahat mı okur?
5. İşçiye iş vermek (ilaç dışı iş dahil) için bugünkü yol (`Σήμερα → Εργασίες` notu) yeterli mi?

---

## 2. İŞÇİ senaryosu

| Soru | Cevap | Etiket |
|---|---|---|
| Kim? | Bora'nın tarladaki işçileri. Yunanca ve Hintçe konuşanlar. Arnavutça artık gerekmiyor (Bora, 30 Kasım). | KANIT (DECISIONS 2026-11-19, 2026-11-30) |
| Kaç işçi? | BİLİNMEYEN |
| Kendi telefonu mu, ortak çiftlik telefonu mu? | **Açık karar.** İkisi de mümkün; ekran ikisinde de çalışır, ama kayıt «kim yaptı» ve kimlik giriş (QR/e-posta + kod) farklı olur. | KANIT (TECH-SPEC açık karar 1) / karar BİLİNMEYEN |
| Hangi telefon, ekran, internet? | BİLİNMEYEN. Uygulama internetsiz çalışır ve sonra gönderir. | KANIT (çevrimdışı tasarım) / cihaz BİLİNMEYEN |
| Dış mekân ışığı, eldiven | Tasarım kuralı: büyük düğme (72 px), yüksek kontrast. Gerçekte işçi eldiven takıyor mu, ekran güneşte okunuyor mu? | KANIT (kural) / gerçek durum BİLİNMEYEN |
| Okuma becerisi | İşçi Yunanca ya da Hintçe yazıyı ne kadar rahat okuyor? Yunanca tarla ve ürün adlarını (örnek «Λάκκα», «Μαϊντανός») Hintçe konuşan işçi tanıyor mu? Ekranda Hintçe cümlenin ortasında Yunanca ad geçiyor. | KANIT (ekran) / okuma düzeyi BİLİNMEYEN |
| Hintçe metinler | Hepsi «προς έλεγχο» (anadili Hintçe olan biri henüz kontrol etmedi); güvenlik metinleri Yunanca ile **birlikte** gösteriliyor. | KANIT (DECISIONS 2026-11-19) |
| Gün içindeki işler | (1) Bugünkü işi gör, (2) hangi tarla, (3) ne kadar/kaç kasa, (4) güvenli mi (REI/PHI/doz), (5) «Έγινε» de, hasat kaydet, gözlem/not yaz. | KANIT (TECH-SPEC §4.3, worker ekranı) |
| Asla kaçırmaması gerekenler | Girmemesi gereken tarla (kırmızı Επανείσοδος satırı); hasat etmemesi gereken parti; dozu değiştirmemesi (değiştiremez, sadece okur). | KANIT |

İşçi ekranı tek sayfadır: üstte başlık ve dil düğmesi, hemen altında Επανείσοδος satırı, sonra «Σημερινές δουλειές» kartları, sonra serbest işler, tekrarlayan işler, notlar, «Έχουν γίνει» listesi; en altta ekrana yapışık iki düğme **«Συγκομιδή»** (hasat) ve **«Παρατήρηση»** (gözlem). Konum takibi yok (kural 7); işçi ekranında GPS kullanılmaz.

**Bora'nın cevaplaması gerekenler (işçi):**

1. İşçiler kendi telefonlarını mı kullanacak, yoksa ortak bir çiftlik telefonu mu? (Bu karar «kim yaptı» kaydını ve giriş adımlarını belirler.)
2. Kaç işçi, hangi dilde (Yunanca / Hintçe / ikisi)? Hintçe konuşanlar Yunanca yazıyı (tarla ve ürün adları) okuyabiliyor mu?
3. Hintçe metni anadili Hintçe olan biri kontrol edecek mi, kim, ne zaman?
4. Tarlada eldiven, güneş, tek el: telefonu hangi durumda kullanıyorlar? (Bir işçiyle 10 dakika gözlem yeterli; `docs/measurement/PLAN.md` §4.)
5. Hasatta işçiye «bugün X kasa kes» hedefi gösterilsin mi (şu an gösterilmiyor)?
6. İşçi ilaç işinin yanında başka işleri de (sulama, çapa) uygulamada görecek mi? (Bugün iş formu yalnızca ilaç planlar; diğer işler not olarak yazılıyor.)

---

## 3. Bugünkü işçi ekranı: ölçüm özeti

Nasıl ölçüldü: Demo çiftlik, sabit saat, işçi «Νίκος», 375×812 (ayrıca 320, 390, 430 px; 320 için ayrıca 568 px yükseklik), Yunanca ve Hintçe; her görev yeni bir telefonda; dokunma sayacı pe-3'ün `Count` yardımcısı. Süre ölçülmedi (otomasyonla anlamlı değil): **süre BİLİNMEYEN**; tahminî süre aşağıda ayrıca işaretli.

### 3.1 İlk ekranda (kaydırmadan) ne var? (375 px, 812 px yüksek telefon; yapışık alt düğme çubuğu 88 px, kalan alan 724 px)

«Sonraki gün» = «Κατάλαβα» veri notu kapandıktan sonraki hâl. «İlk gün» = not açık.

| Ne | Yunanca, sonraki gün | Yunanca, ilk gün | Hintçe, sonraki gün | Hintçe, ilk gün | Etiket |
|---|---|---|---|---|---|
| Επανείσοδος satırı (tarlaya giriş yasağı) | görünür (233–313 px) | görünür | görünür (343–465) | görünür | KANIT |
| Bugünkü işin adı (ne, hangi ürün, hangi tarla) | görünür (408–458) | **görünmez** (1010–1060) | görünür (541–616) | **görünmez** (1123–1198) | KANIT |
| Doz satırı | görünür (514–538) | görünmez (1115) | görünür (671–693) | görünmez (1253) | KANIT |
| «Έγινε» düğmesi | görünür (594–666) | görünmez (1196) | **görünmez** (751–823; 724'ün altında, ~130 px aşağıda) | görünmez (1334) | KANIT |
| Hasat / Gözlem düğmeleri | her zaman (yapışık) | her zaman | her zaman | her zaman | KANIT |
| Hasat hedefi (kaç kasa) | **hiç yok** | hiç yok | hiç yok | hiç yok | KANIT |

Yani: ilk gün, çalışan «Κατάλαβα» düğmesine basana kadar kendi işini ilk ekranda **göremiyor** (yaklaşık bir ekran aşağıda). Bu not bir kez gösterilir (telefon başına, işçi başına). 320 px geniş ve 568 px yüksek (eski küçük iPhone sınıfı) telefonda: iş adı bile ilk ekranın altında (TAHMİN: bu cihaz sınıfı kullanılıyor mu? BİLİNMEYEN).

Metin ve dokunma alanı: yunanca 16 px, Hintçe 18 px tabanının altında metin yok (0). Doz satırı 17 px kalın (Yunanca tabanın üstünde); Hintçe'de 17 px, 18 tabanının altında ama kural gereği **bilerek** (dt-10'da sabitlenmiş istisna). Ekrandaki tüm düğmeler ≥72 px; 56 ve 72 altında hiçbir dokunma alanı yok (4 genişlikte, iki dilde). KANIT.

### 3.2 İşçinin işleri: dokunma, kaydırma, ekran

Sonraki gün hâli, Νίκος, KANIT (Chromium). Kaydırma piksel olarak; en küçük hareketle hedefi görmek için.

| İş | Dokunma | Yazılan harf | Seçim | Kaydırma 375 px (Yunanca / Hintçe) | Ekran | Etiket |
|---|---|---|---|---|---|---|
| Bugünkü işi gör | 0 | 0 | 0 | 0 / 0 | 1 | KANIT |
| Hangi tarla (iş satırı içinde) | 0 | 0 | 0 | 0 / 0 | 1 | KANIT |
| Miktar: doz satırı | 0 | 0 | 0 | 0 / 0 | 1 | KANIT |
| Güvenlik: kilit/REI satırı gör (kilitli iş) | 0 | 0 | 0 | 0 (Yunanca) / yaklaşık 145 px gerekir (Hintçe; konumlardan hesap: rozet 117–159 px yüksek, 860–867'ye iniyor, kalan alan 724) | 1 | KANIT (konum) + hesap |
| «Έγινε» düğmesine ulaş | 0 | 0 | 0 | 0 / 107 | 1 | KANIT |
| **Tamamla: «Έγινε» + başlangıç saati seçici + onay** | 4 | 0 | 1 | 0 / 115 | 1 | KANIT |
| **Tamamla: «Έγινε» + hazır süre düğmesi + onay** | 3 | 0 | 1 | 49 / 159 | 1 | KANIT |
| **Hasat kaydet** (12 kasa) | 7 | 0 | 2 | 957 / 1142 | 2 | KANIT |
| **Gözlem/not** («Παρατήρηση»: tarla, tür, not, kaydet) | 5 | 9 | 2 | 549 / 487 | 2 | KANIT |
| **Yarın için not** («Σημείωση για αύριο») | 2 | 9 | 0 | 918 / 1036 | 1 | KANIT |

320, 390, 430 px sonuçları teknik belgede. Dokunma sayıları dört genişlikte ve iki dilde aynı; kaydırma 320 px'te en yüksek (ör. hasat 1215 / 1302), 430 px'te en düşük (913 / 1048).

Süre (insan): BİLİNMEYEN. **TAHMİN** (dokunma başına ≈1,5 sn, kaydırma ve yazma ayrı, ölçülmedi): «Έγινε» 5–8 sn, hasat 12–15 sn, gözlem/not 12–18 sn. Gerçek süreyi Bora'nın işçi gözlemi verir (`docs/measurement/PLAN.md` §4, W1–W3).

Doğru kayıt oranı: BİLİNMEYEN (uygulamada hata oranı sayacı yok; işçi turu hata sayısını verir). İş yükü (NASA-TLX gibi): BİLİNMEYEN.

---

## 4. Bulgular ve seçenekler

Her seçenek için kazanç **TAHMİN**'dir (uygulanmadı). «Yeni Yunanca/Hintçe?» sütunu: Bora'nın karar vermesi gereken yeni metin gerekiyor mu.

### 4.1 Görev (bugün ne yapacağım?)

- **KANIT:** ilk gün veri notu açık kartı işin 1 ekran altına itiyor (iş adı 1010 px'te yerine 408 px). Hintçe'de üstte Yunanca+Hintçe «çeviri kontrol edilmedi» notu da var ve her şey ~130 px aşağıda (541 / 408). Gerçek işçide Demo'ya özgü işçi seçim satırı yok; bu ölçüme dahil (BİLİNMEYEN tam katkı, TAHMİN ~100–140 px).
- **TAHMİN:** işçi kartı görünce işi anlıyor (başlık, ürün resmi); okumadan anlama BİLİNMEYEN (gözlem gerek).
- Seçenekler:
  1. Veri notunu ilk gün de kartın **altına** koy (üstte kısa bir satır). Kazanç: ilk günde ~1 ekran (≈ 600–780 px) kaydırma. Yeni metin: yok. Not: dv-22'nin bilinçli kararı (not işin üstünde) değişir, Bora kararı.
  2. Hintçe «çeviri kontrol bekliyor» notunu tek satırlık küçük rozet yap. Kazanç ≈ 60–100 px. Yeni metin: yok (aynı metin).
  3. İlk iş kartını «tek büyük kart» yap (yalnızca REI satırı + o iş + «Έγινε»), diğer her şey kaydırarak altında. Kazanç: iş ilk ekranda her dilde ve 568 px yüksek telefonda. Yeni metin: yok.

### 4.2 Konum (hangi tarla?)

- **KANIT:** tarla adı, iş satırının ortasında «Ψεκασμός · Μαϊντανός · Λάκκα · Τετ 18 Νοε» cümlesindeki 3. sözcük; Hintçe'de 3 satıra yayılıyor ve Yunanca ad Hintçe cümlenin ortasında (örnek «छिड़काव · अजमोद · Μαϊντανός · Λάκκα · बुध, 18 नव॰»). Ekranda tarlanın çizimi/haritası yok.
- **BİLİNMEYEN:** Hintçe konuşan işçi «Λάκκα» yazısını tanır mı? Yalnızca Yunanca yazıdan mı tanıyor, yerden mi?
- Seçenekler:
  1. Tarla adını **ayrı büyük satır** yap (kendi satırında, iş cümlesinden ayrı). Kazanç: 0 dokunma; okuma süresi kısalır (TAHMİN). Yeni metin: yok.
  2. Kartta tarlanın küçük çizimini (sahip ekranındaki kroki) göster. Kazanç: okumadan tarla tanıma (TAHMİN, gözlemle doğrulanmalı). Yeni metin: yok. (Konum takibi değil, sabit resim; kural 7 ile çelişmez.)
  3. Her tarlaya Bora'nın seçtiği bir numara/renk. Yeni metin/karar: **Bora'nın kararı** (numara kimde?).

### 4.3 Miktar (ne kadar?)

- **KANIT:** ekranda yalnızca doz satırı var («Δόση: 0,1 kg/στρ.», 17 px kalın). Tarlanın alanı (στρ.), toplam miktar ve hasat için «bugün X kasa» hedefi yok (planlanan «Κοπή σήμερα» kartları, ar-1c, işçi ekranında henüz yok: ekranda ilgili öğe yok, DOM listesi teknik belgede). Hasat formunda hedef satırı yok (HarvestForm.tsx'te hedef/sipariş yok).
- **TAHMİN:** işçi için hedef kasa sayısı en çok işe yarayan tek sayı.
- Seçenekler:
  1. Hasat hedefini («bugün 12 kasa») karta ve forma koy (ar-1c). Kazanç: hasat 7 → 4 dokunma (planın hedefi, ar-1c). Yeni metin: büyük olasılıkla evet («Κοπή σήμερα» zaten var, işçi için Hintçe karşılığı yok): **Bora kararı**.
  2. Doz değeri ve biçimi **hiç değişmez** (güvenlik kuralı 1; yuvarlama yok). Yalnızca doz satırını daha önde göstermek: kazanç ~0.
  3. İşin alanını (στρ., tarladan bilinen gerçek) göster, hesaplanmış toplam göstermeden. Yeni metin: «στρ.» birimi zaten var. Toplam miktarı hesaplayıp göstermek **ziraat mühendisi/Bora kararı** (uygulama doz seçmez).

### 4.4 Güvenlik (REI / PHI / doz)

- **KANIT (iyi):** Επανείσοδος satırı her genişlikte ve iki dilde ilk ekranda (233–313 / 343–465 px; hata-65 korunuyor). Doz satırı sonraki günde ilk ekranda (375 px). Tüm düğmeler ≥72 px.
- **KANIT (risk):** kilitli işlerde (Demo'da Θεόδωρος, Ελένη) Hintçe kilit rozeti Yunanca ile **birlikte** gösterildiği için 117–159 px; 375 px'te rozetin alt kısmı veya tamamı katlanma çizgisinin (724 px) altında (Θεόδωρος: rozet 749'da başlıyor, yani yapışık çubuğun arkasında). Yunanca'da 69–88 px ve görünür. «Έγινε» düğmesi kilitli işte gri ve basınca sebebi söylüyor (ek 1 dokunma, gerekmeden sebep zaten rozette yazıyor).
- **KANIT:** Hintçe doz satırı 17 px < 18 px taban (bilinçli istisna, dt-10).
- **BİLİNMEYEN:** gerçek işçi kırmızı satırı okuyup «girme» diye anlıyor mu (simge + renk var, okuma testi yok).
- Seçenekler:
  1. Kilit rozetini kartın **en üstüne** al (iş adından önce). Kazanç: kilitli işte güvenlik bilgisi her zaman ilk ekranda; Hintçe'de 0–160 px kaydırma azalır. Yeni metin: yok.
  2. Hintçe+Yunanca güvenlik metnini iki satır yerine «büyük Hintçe + küçük Yunanca» yap. Kazanç ≈ 40–60 px (TAHMİN). Yeni metin: yok (aynı metinler; ama Hintçe henüz kontrolsüz; kontrol bitince Yunanca kısaltılabilir: Bora/çevirmen kararı).
  3. Simgeli üç durum (yeşil boş / sarı bekle / kırmızı kilit) tek görsel şerit; metin yardımcı. Yeni metin: yok (simgeler var); kırmızı/yeşil anlamı **Bora onayı** ister.
- Güvenlik metinlerinin içeriği (süre, REI, PHI) hiçbir seçenekte değişmez.

### 4.5 Tamamlama (bitirdim, kaydet)

- **KANIT:** «Έγινε» → form açılır (başlangıç saati seçici, süre düğmeleri, bitiş saati, not, onay, geri: 6 kontrol); seçici ile 4 dokunma, hazır süre düğmesiyle 3. Hasat 7 dokunma (hasat sayacı: 10+1+1 = 3 dokunma sırf 12 için), 913–1302 px kaydırma, 2 ekran. Gözlem 5 dokunma + yazma. Kaydedilen iş 10 sn «Αναίρεση» bekler (KANIT, kod).
- **KANIT:** gerçek çiftlikte «Δεν έγινε» düğmesi yok (yalnız Demo'da; WorkerApp.tsx:234) — gerçek işçi «yapmadım» diyemiyor. **BİLİNMEYEN:** bu bilinçli mi (kayıt kuralları) ya da eksik mi.
- Seçenekler:
  1. Başlangıç saati için ön seçili süre düğmesi (örn. «πριν από 1 ώρα»). Kazanç: «Έγινε» 3 → 2 dokunma. Yeni metin: yok. **Bora kararı** (DECISIONS: «saati önceden doldur mu, süreyi mi sor» açık, #77; yanlış saat ilaç kaydına girer).
  2. Onay ve hasat «Καταγραφή» düğmesini ekrana yapıştır (alt çubuk gibi). Kazanç: 25–180 px kaydırma, hasatta ~300 px (TAHMİN). Yeni metin: yok.
  3. Bitiş saati ve not alanını «Άλλη ώρα / Σημείωση» altında katla. Kazanç: formun ~220 px kısalması (TAHMİN). Yeni metin: yok (mevcut etiketler).
  4. Hasatta son kullanılan hedef (depo/sevkiyat) ön seçili. Kazanç: 7 → 6 dokunma (TECH-SPEC «son kullanılan varsayılan»). Yeni metin: yok.
  5. Hasat kartı «Κοπή σήμερα» (ar-1c) ile: 7 → 4 (planın hedefi). Bkz. 4.3.

---

## 5. Karar için kısa liste (Bora)

1. İşçiler kendi telefonunda mı, ortak telefonda mı?
2. Hintçe konuşan işçi Yunanca tarla/ürün adlarını okuyabiliyor mu? (Tarla çizimi/numarası gerekir mi?)
3. İlk gün veri notu işin üstünde mi kalsın, altına mı insin?
4. Hasat hedefi («bugün X kasa») işçiye gösterilsin mi? (Yeni Yunanca/Hintçe metin gerekebilir.)
5. Başlangıç saati önceden seçili gelsin mi? (Yanlış kayıt riski.)
6. Gerçek çiftlikte işçi «Δεν έγινε» diyebilmeli mi?
7. Hintçe güvenlik metinleri ne zaman ve kim tarafından kontrol edilecek?

**Öneri sırası (TAHMİN, Bora seçer):** önce kazancı en büyük ve yeni metin gerektirmeyenler: (a) kilit rozetini kartın üstüne almak, (b) onay/kayıt düğmelerini yapıştırmak, (c) tarla adını ayrı satır yapmak, (d) hasatta son kullanılan hedef. Bunlar için önizleme hazırlanır; Bora seçmeden hiçbiri yapılmaz.
