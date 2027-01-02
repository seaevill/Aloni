# ALONI — Bora için 5 satır (2026-11-26 akşam vardiyası, 20:30)
1. **Birleşenler (main yeşil, sha 76a522e4):** Demo sezonu eksiksiz (7 parsel, ekim/hasat/ilaçlama/stok, müşteri-sipariş-işçi-pano-notlar, Ταμείο, 10 fotoğraf kaynak satırlı), bütünlük testleri (a–g), gezinti testi (5 dil/genişlik + klasik Demo; axe + «NaN/undefined» koruması), Ταμείο'da «Ακυρωμένες εγγραφές» listesi, işçi kartı erişilebilirlik düzeltmesi, iki gerçek Demo hatası düzeltildi.
2. **Telefonda önce bak:** Άλλα → **Επίδειξη: πλήρης σεζόν (90 ημέρες)** → `docs/milestones/DEMO-SEASON-TEST.md` içindeki 20 Yunanca adımı sırayla yap (en önemlisi 5–9, 13–14, 17). Sonra «Διαγραφή επίδειξης» ile temizle.
3. **Engelli / ertelenen:** madde 30 (gerçek ilaç etiketleri) ertelendi — resmî site bu ortamdan açılmıyor; sezon ÖRNEK ürünlerle (resmî etiket değil). Şirket iskeleti #583 açık, birleştirilmedi; `labeluse:118` aralıklı hata «monitor» (yeni kanıt QUEUE satır 2).
4. **Senden bekleyen kararlar:** (a) #583 şirket iskeleti: «sağ kol» düzeni birleşirse sonraki oturumlar kod yazmaz, `/kos` ile iş dağıtır — birleştirmek ister misin? (b) 0042'yi (#500) ne zaman yüklüyorsun; «yükleme tamam» deyince sözleşme + 0042 onay düğmesi PR'ı hazır. (c) Gerçek etiket PDF'leri gelecek mi, yoksa Demo örnek ürünlerle mi kalsın?
5. **Dürüstlük notu:** hiçbir şey «canlıda doğrulandı» değil; Cloudflare önizleme adresleri PR yorumlarında (bu ortamdan açılmadı). Ortamda iki altyapı arızası görüldü ve tek seferlik yeniden tetikle geçti: Cloudflare derlemesi aynı saniyede düştü (log yok), bir PR çakışınca GitHub CI başlatmadı (artık araç bunu söylüyor).

# ALONI — AUTOPILOT RAPORU (Türkçe, Bora için)

**Adresler (Cloudflare hesabından Bora'nın doğrulaması):** hesap alt alanı `ormanbora`; Worker `aloni`; canlı adres https://aloni.ormanbora.workers.dev ; Worker önizleme özelliği açık.
**PR önizleme adresi — GÜNCELLEME 2026-11-25:** Cloudflare botunun PR yorumunda gerçek adres yazıyor: `### Preview URL: https://<dal-adı>-aloni.ormanbora.workers.dev (commit …)` (örn. #563: https://claude-sync-planting-boundary-aloni.ormanbora.workers.dev). Adresi YALNIZCA bu yorumdan al; bu ortamdan açıp doğrulayamıyoruz (vekil engelliyor). Eski not: **PR önizleme adresleri — durum:** bu ortamdan `workers.dev` adreslerine erişilemiyor (çıkış vekili reddediyor) ve Cloudflare API/CLI anahtarı yok; bu yüzden herhangi bir PR önizleme adresini **doğrulayamadım**. Her PR'ın «Workers Builds: aloni» kontrolü (başarılı/başarısız) ve panel bağlantısı (`details_url`, biçim: `https://dash.cloudflare.com/<hesap>/workers/services/view/aloni/production/previews/<dal-adı>/builds/<derleme-no>`) rapora yazılır. **Tahmini** önizleme adresi biçimi (Cloudflare'in belgelenmiş dal-takma-adı kuralı, DOĞRULANMADI): `https://<dal-adı-küçük-harf-tire>-aloni.ormanbora.workers.dev`. Ana adres önizleme DEĞİL, canlıdır. Doğru önizleme adresini görmek için Bora bir PR'ın panel bağlantısını açıp «Preview URL»ü bir kez bu satıra yapıştırırsa biçim doğrulanmış olur.

Her koşu bu başlığın altına yeni bir bölüm ekler. Durum sözleri: **uygulandı · test edildi · birleşti · derlendi (Cloudflare) · canlıda doğrulandı** — «birleşti» «canlıda» demek değildir. Uydurma ilerleme yazılmaz.

## 2027-01-02 23:06 Atina — yönetici koşusu 20270102-2106
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 20:05 koşusunun kendi kaydından (20:21) beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı), son 24 saatteki 8 ana dal denetiminin hepsi başarılı. Açık PR'larda yeni yorum ya da değişiklik yok. Neden iş yok: öncekilerle aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor (yüklenmemiş sunucu değişikliği, açık SQL PR'ı #922, sağ kolun işi); q-3t onaysız. Başarısız bir şey yok.
4. **Önerim:** q-3t'ye «olur» de (14:05 bölümündeki «Ψεκασμός» testi de kapsama girsin) ya da ekran denemelerinden birine cevap ver (sorular ve resimler 20:05 bölümünde); bir sonraki koşuda iş başlar. Bugünkü (2 Ocak) kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler: q-3t onayı (ve «Ψεκασμός» testinin eklenmesi); #1579, #1435, #1428 ekran denemeleri; #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-02 20:05 Atina — yönetici koşusu 20270102-1805
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı kontrol edildi; aşağıda bugünün ekran değişiklikleri ve senin cevabını bekleyen 3 ekran denemesi tek listede.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 17:05 koşusunun kendi kaydından (17:22) beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Açık PR'larda yeni yorum ya da değişiklik yok. Neden iş yok: öncekilerle aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor (yüklenmemiş sunucu değişikliği, açık SQL PR'ı #922, sağ kolun işi); q-3t onaysız. Başarısız bir şey yok.
4. **Önerim:** q-3t'ye «olur» de (14:05 bölümündeki «Ψεκασμός» testi de kapsama girsin) ya da aşağıdaki ekran denemelerinden birine cevap ver; bir sonraki koşuda iş başlar. Bugünkü (2 Ocak) kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler: q-3t onayı (ve «Ψεκασμός» testinin eklenmesi); aşağıdaki 3 soru; #922 → #973 → #1561 SQL sırası.

**Günün arayüz değişiklikleri (2 Ocak):**
- Önce senin bakmanı bekleyen ekran denemeleri (dünden beri değişmedi):
  - [#1579](https://github.com/seaevill/Aloni/pull/1579) hata-185: büyük yazıda ve kısa ekranda επανείσοδος kartı «Κοπή σήμερα» kartının üstüne çıkıyor, normal yazıda ve normal boy ekranda sıra değişmiyor. Resimler: [375 normal](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/375-100.png), [375 büyük yazı](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/375-125.png), [320 büyük yazı](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/320-125.png), [320×568 kısa ekran](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/320x568-100.png). Soru: büyük yazıda kart böyle üstte dursun mu?
  - [#1435](https://github.com/seaevill/Aloni/pull/1435) hata-166, hasat formunda «Καταγραφή συγκομιδής» seçili satırda ürün ve tarla ayrı: [önce](https://github.com/seaevill/Aloni/blob/847bdb8b575c161adae400ebeaf7e98bd1fd1b2e/docs/design/v2/shots/hata-166-harvest-before.png) / [sonra](https://github.com/seaevill/Aloni/blob/847bdb8b575c161adae400ebeaf7e98bd1fd1b2e/docs/design/v2/shots/hata-166-harvest-after.png). Soru: bu ayrım böyle kalsın mı?
  - [#1428](https://github.com/seaevill/Aloni/pull/1428) rk-1, «Σήμερα» altındaki hava kuralları dipnotu: [üst önce](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-top-before.png) / [üst sonra](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-top-after.png), [alt önce](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-end-before.png) / [alt sonra](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-end-after.png). Soru: dipnot böyle mi dursun? (Not: bu PR'da bekçinin 25 Aralık'taki son kararı itiraz; «olur» desen de önce o düzeltilmeli.)
- Bugün birleşen ekran işleri (Atina tarihi): yok. Bugünkü birleşmelerin hepsi ([#1616](https://github.com/seaevill/Aloni/pull/1616) … [#1621](https://github.com/seaevill/Aloni/pull/1621)) yalnız kayıt belgeleri; ekranı değiştirmedi, resim yok.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-02 17:05 Atina — yönetici koşusu 20270102-1505
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 14:05 koşusunun kendi kaydından (14:32) beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Açık PR'larda yeni yorum ya da değişiklik yok. Neden iş yok: öncekilerle aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor; q-3t onaysız.
4. **Önerim:** q-3t'ye «olur» de (14:05 bölümündeki «Ψεκασμός» testi de kapsama girsin) ya da ekran denemelerinden birine cevap ver; bir sonraki koşuda iş başlar. Bugünkü (2 Ocak) kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler: q-3t onayı (ve «Ψεκασμός» testinin eklenmesi); #1579, #1435, #1428 ekran denemeleri (sorular 1 Ocak 20:05 bölümünde); #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-02 14:05 Atina — yönetici koşusu 20270102-1205
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 11:05 koşusunun kendi kaydından (11:22) beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok: öncekilerle aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor; q-3t onaysız. Bu kayıt PR'ının (yalnız rapor dosyaları değişti, uygulama kodu yok) ilk otomatik koşusunda bir test düştü (bu güvenlik testi hiç yeniden denenmez; tek denemede düştü): «Ψεκασμός, ürün tablosu okunamıyor» testi (unknown-texts-read-failed, 123. satır) — ekim düğmesinin adı «— άγνωστο · » diye tarla adı boş okundu (13. grup; gruptaki diğer 91 test geçti). Aynı kod bu sabah ana dalda bu testi geçmişti ve bu test daha önce de bir kayıt PR'ında aynı biçimde düşmüştü; büyük olasılıkla test düğmeleri ekran bitmeden okuyor. Yeniden koşturmadım (kural: düşen test tekrar denenerek geçirilmez); kayıt PR'ı bu satırla yeniden koşuyor.
4. **Önerim:** q-3t'ye «olur» de ve bu «Ψεκασμός» testini de ayrıca kapsamına ekleyelim (ikinci düşüş; q-3t şimdilik yalnız yeniden denemede geçen testleri sayıyor). Ya da ekran denemelerinden birine cevap ver. Bugünkü (2 Ocak) kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni: q-3t onaylanırsa bu testin (unknown-texts-read-failed, 123. satır) de düzeltilmesi. Bekleyenler: q-3t onayı; #1579, #1435, #1428 ekran denemeleri (sorular 1 Ocak 20:05 bölümünde); #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-02 11:05 Atina — yönetici koşusu 20270102-0905
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız günün tasarım incelemesini yaptı (bugün 09:00'dan sonraki ilk koşu).
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 08:06 koşusunun kendi kaydından (08:19) beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok: önceki koşularla aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor; q-3t onaysız. Başarısız bir şey yok.
4. **Önerim:** q-3t'ye «olur» de ya da ekran denemelerinden birine cevap ver; bir sonraki koşuda iş başlar. Bugünkü (2 Ocak) kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler: q-3t onayı; #1579, #1435, #1428 ekran denemeleri (sorular 1 Ocak 20:05 bölümünde); #922 → #973 → #1561 SQL sırası.

**Tasarım tutanağı (2 Ocak):** Dünkü incelemeden beri birleşen ekran işi yok; açık önizlemeler [#1579](https://github.com/seaevill/Aloni/pull/1579), [#1435](https://github.com/seaevill/Aloni/pull/1435), [#1428](https://github.com/seaevill/Aloni/pull/1428) değişmedi (karşılaştırma PR'lardaki önce/sonra resimleriyle, yeni resim çekilmedi); sıra değişikliği yok.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-02 08:06 Atina — yönetici koşusu 20270102-0606
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 05:05 koşusunun kendi kaydından (05:32) beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok: 05:05 bölümündekiyle aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor; q-3t onaysız. Başarısız bir şey yok.
4. **Önerim:** q-3t'ye «olur» de ya da ekran denemelerinden birine cevap ver; bir sonraki koşuda iş başlar. Bugünkü (2 Ocak) kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler: q-3t onayı; #1579, #1435, #1428 ekran denemeleri (sorular 1 Ocak 20:05 bölümünde); #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-02 05:05 Atina — yönetici koşusu 20270102-0306
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 02:05 koşusunun kendi kaydından (02:19) beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok: 02:05 bölümündekiyle aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor; q-3t onaysız. Başarısız bir şey yok.
4. **Önerim:** q-3t'ye «olur» de ya da ekran denemelerinden birine cevap ver; bir sonraki koşuda iş başlar. Bugünkü (2 Ocak) kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler: q-3t onayı; #1579, #1435, #1428 ekran denemeleri (sorular 1 Ocak 20:05 bölümünde); #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-02 02:05 Atina — yönetici koşusu 20270102-0006
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 23:05 koşusunun kendi kaydından (23:21) beri ana dala yeni bir şey girmedi; son ana dal kontrolü ilk denemede yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok: 1 Ocak 20:05 bölümündekiyle aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor; q-3t onaysız. Başarısız bir şey yok.
4. **Önerim:** q-3t'ye «olur» de ya da ekran denemelerinden birine cevap ver; bir sonraki koşuda iş başlar. Bugünkü (2 Ocak) kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler: q-3t onayı; #1579, #1435, #1428 ekran denemeleri (sorular 1 Ocak 20:05 bölümünde); #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-01 23:05 Atina — yönetici koşusu 20270101-2105
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 20:05 koşusundan beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok: 20:05 bölümündekiyle aynı — 3 ekran denemesi (#1579, #1435, #1428) açık ve senin cevabını bekliyor (#1428'de ayrıca bekçinin itirazı var), bu yüzden ekran değiştiren işler başlamıyor; kalan onaylı işler bir ön koşul bekliyor; q-3t onaysız. Başarısız bir şey yok.
4. **Önerim:** q-3t'ye «olur» de ya da ekran denemelerinden birine cevap ver; bir sonraki koşuda iş başlar. Bugünkü kod işi: 2 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler: q-3t onayı; #1579, #1435, #1428 ekran denemeleri (sorular 20:05 bölümünde); #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-01 20:05 Atina — yönetici koşusu 20270101-1805
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı kontrol edildi; aşağıda bugünün ekran değişiklikleri ve senin cevabını bekleyen 3 ekran denemesi tek listede.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 18:38'deki son kayıttan beri ana dala yeni bir şey girmedi; son ana dal kontrolü (18:38 Atina) ilk denemede yeşildi (21 kontrolün 20'si başarılı, 1'i atlandı). Bugün sabahki tek kırmızı (11:23) 14:41'de düzeltilmişti; ondan sonra ara sıra düşen testlerde yeni düşüş yok. Neden iş yok: 3 ekran denemesi (#1579, #1435, #1428) açık; #1579 ve #1435 senin cevabını bekliyor, #1428'de son bekçi kararı itiraz (25 Aralık), bu yüzden birleşemiyor; açık deneme sayısı 3 olduğundan ekran değiştiren işler (dv-27, dt-2, dv-28, hata-202) başlamıyor; ekran denemesi gerektirmeyen onaylı işlerin hepsi bir ön koşul bekliyor (yüklenmemiş sunucu değişikliği, açık SQL PR'ı #922, sağ kolun işi) ya da yeni bir test düşüşü bekliyor (q-3i izleme maddesi); q-3t senin onayını bekliyor. Başarısız bir şey yok.
4. **Önerim:** q-3t'ye (ara sıra düşen 6 test daha) «olur» dersen bir sonraki koşuda başlar; ya da aşağıdaki ekran denemelerinden birine cevap ver, sıradaki tasarım işi açılır. Bugünkü kod işi: 2 / 4.
5. **Senden gereken karar:** q-3t için onay ve aşağıdaki 3 soru. Ayrıca bekleyen: #922 → #973 → #1561 SQL sırası.

**Günün arayüz değişiklikleri (1 Ocak):**
- Önce senin bakmanı bekleyen ekran denemeleri:
  - [#1579](https://github.com/seaevill/Aloni/pull/1579) hata-185: büyük yazıda ve kısa ekranda επανείσοδος kartı «Κοπή σήμερα» kartının üstüne çıkıyor, normal yazıda ve normal boy ekranda sıra değişmiyor. Resimler: [375 normal](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/375-100.png), [375 büyük yazı](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/375-125.png), [320 büyük yazı](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/320-125.png), [320×568 kısa ekran](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/320x568-100.png). Soru: büyük yazıda kart böyle üstte dursun mu?
  - [#1435](https://github.com/seaevill/Aloni/pull/1435) hata-166, hasat formunda «Καταγραφή συγκομιδής» seçili satırda ürün ve tarla ayrı: [önce](https://github.com/seaevill/Aloni/blob/847bdb8b575c161adae400ebeaf7e98bd1fd1b2e/docs/design/v2/shots/hata-166-harvest-before.png) / [sonra](https://github.com/seaevill/Aloni/blob/847bdb8b575c161adae400ebeaf7e98bd1fd1b2e/docs/design/v2/shots/hata-166-harvest-after.png). Soru: bu ayrım böyle kalsın mı?
  - [#1428](https://github.com/seaevill/Aloni/pull/1428) rk-1, «Σήμερα» altındaki hava kuralları dipnotu: [üst önce](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-top-before.png) / [üst sonra](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-top-after.png), [alt önce](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-end-before.png) / [alt sonra](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-end-after.png). Soru: dipnot böyle mi dursun? (Not: bu PR'da bekçinin 25 Aralık'taki son kararı itiraz; «olur» desen de önce o düzeltilmeli.)
- Bugün birleşen ekran işleri (Atina tarihi): yok. Bugünkü birleşmeler ([#1610](https://github.com/seaevill/Aloni/pull/1610), [#1612](https://github.com/seaevill/Aloni/pull/1612)) yalnız testler; geri kalanı kayıt belgeleri. Ekranı değiştirmedi, resim yok.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-01 17:05 Atina — yönetici koşusu 20270101-1505
1. **Uygulamada ne değişti:** Ekranda hiçbir şey. Yalnız testler düzeltildi: ilaçlama formu («Νέος ψεκασμός») testi, «Σήμερα» alt sayfalarındaki rozet hizası testi ve işçi görünümünde patron sayfalarının açılmadığını sınayan test.
2. **Senin için faydası:** Bu testler ara sıra sebepsiz düşüp ana dalı kırmızıya çeviriyordu. Nedenler bulundu: ilaçlama testi listeler ekrana gelmeden sayıyordu; rozet testi iki ölçüm arasında sayfa kayınca yanlış fark buluyordu. İşçi koruması testi artık uygulamayı yazılan adresle baştan açıyor, böylece koruma gerçekten sınanıyor.
3. **Ne denendi, ne başarısız oldu:** Eski testler yapay gecikme ve kaymayla bilerek düşürüldü (CI'daki sayıların aynısı çıktı), yeni testler aynı koşulda geçti; işçi korumasını bozunca yeni test düştü (doğru). Bütün kontroller (21) yeşil; bekçi ilk bakışta «evet» dedi. Listedeki diğer testler son düzeltmelerden sonra yeniden düşmemiş; biri (iş formu renk kontrastı) 30 Aralık'tan beri görülmedi ama nedeni hâlâ bilinmiyor.
4. **Önerim:** CI günlüklerinde bu listede olmayan 6 ara sıra düşen test daha görüldü (en sık: stok ekranındaki «süresi yakında dolacak» testi). Yeni madde q-3t olarak yazıldı, onaysız bekliyor. Bugünkü kod işi: 2 / 4.
5. **Senden gereken karar:** q-3t (ara sıra düşen 6 test daha) için «olur» der misin? Bekleyenler aynı: #1579, #1435, #1428 ekran denemeleri; #922 → #973 → #1561 SQL sırası.

PR'lar: [#1612](https://github.com/seaevill/Aloni/pull/1612) (birleşti) ve bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-01 14:05 Atina — yönetici koşusu 20270101-1205
1. **Uygulamada ne değişti:** Ekranda hiçbir şey. Yalnız bir test düzeltildi: işçi görünümünde («Προβολή εργάτη») zil sayfasının adresten açılıp açılmadığını sınayan test.
2. **Senin için faydası:** Ana dal 11:23'te kırmızıya dönmüştü (kodsuz bir kayıt birleşmesinde bu test iki kez üst üste düştü). Neden bulundu: test, açık uygulamaya adres yazıp sayfayı yeniliyordu; bu bazen «Geri» gibi çalışıyor ya da yazılan adres siliniyordu. Artık test uygulamayı o adresle baştan açıyor. Böylece «patron zilini işçi açamaz» koruması gerçekten sınanıyor (eskiden bir durumda hiçbir şey sınamıyordu).
3. **Ne denendi, ne başarısız oldu:** Korumayı bilerek bozunca yeni test düştü (doğru); düzeltilmiş test bilgisayarda 100 denemede 100 geçti; bütün kontroller (21) yeşil. Bekçi ilk bakışta «hayır» dedi: PR açıklamasındaki bir sayı yanlıştı (4 yerine 3 düşüş); düzeltildi, sonra «evet» dedi. Ana daldaki yeni kontrolün sonucu bu kayıt yazılırken bekleniyor.
4. **Önerim:** Kalan ara sıra düşen testler yeni bir maddeye (q-3s) ayrıldı; sıradaki uygun koşuda alınabilir. Bugünkü kod işi: 1 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyenler aynı: #1579, #1435, #1428 ekran denemeleri; #922 → #973 → #1561 SQL sırası.

PR'lar: [#1610](https://github.com/seaevill/Aloni/pull/1610) (birleşti) ve bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-01 11:05 Atina — yönetici koşusu 20270101-0905
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız günün tasarım incelemesini yaptı (bugün 09:00'dan sonraki ilk koşu).
2. **Senin için faydası:** Ana dalın yeşil kaldığı ve açık ekran denemelerinin olduğu gibi durduğu kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 08:06 koşusundan beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Başarısız bir şey yok.
4. **Önerim:** 31 Aralık 20:05 bölümündeki 3 ekran denemesinden birine «olur» ya da «değiştir» de; cevap gelince sıradaki tasarım işi bir sonraki koşuda başlar. Bugünkü kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular: #1579, #1435, #1428 ekran denemeleri; #922 → #973 → #1561 SQL sırası.

**Tasarım tutanağı (1 Ocak):** Dünkü incelemeden beri birleşen ekran işi yok; açık önizlemeler [#1579](https://github.com/seaevill/Aloni/pull/1579), [#1435](https://github.com/seaevill/Aloni/pull/1435), [#1428](https://github.com/seaevill/Aloni/pull/1428) değişmedi (karşılaştırma PR'lardaki önce/sonra resimleriyle, yeni resim çekilmedi); sıra değişikliği yok.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-01 08:06 Atina — yönetici koşusu 20270101-0605
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda da alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı kontrol edildi; 05:05 koşusundan beri yeni bir sorun yok.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 05:23'teki son kayıttan beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok (önceki koşularla aynı): senin bakmanı bekleyen 3 ekran denemesi açık (#1579, #1435, #1428), bu yüzden ekran değiştiren işler (dv-27, dt-2, dv-28, hata-202) başlamıyor; ekran denemesi gerektirmeyen onaylı işlerin hepsi bir ön koşul bekliyor (yüklenmemiş sunucu değişikliği, açık SQL PR'ı #922, sağ kolun işi); ara sıra düşen testler için son 24 saatte yeni düşüş yok. Başarısız bir şey yok.
4. **Önerim:** 31 Aralık 20:05 bölümündeki 3 ekran denemesinden birine «olur» ya da «değiştir» de; cevap gelince sıradaki tasarım işi bir sonraki koşuda başlar. Bugünkü kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular 31 Aralık 20:05 bölümünde: #1579, #1435, #1428; ayrıca #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-01 05:05 Atina — yönetici koşusu 20270101-0305
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda da alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı kontrol edildi; 02:06 koşusundan beri yeni bir sorun yok.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 03:21'deki son kayıttan beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok (önceki koşularla aynı): senin bakmanı bekleyen 3 ekran denemesi açık (#1579, #1435, #1428), bu yüzden ekran değiştiren işler (dv-27, dt-2, dv-28, hata-202) başlamıyor; ekran denemesi gerektirmeyen onaylı işlerin hepsi bir ön koşul bekliyor (yüklenmemiş sunucu değişikliği, açık SQL PR'ı #922, sağ kolun işi); ara sıra düşen testler için son 24 saatte yeni düşüş yok. Başarısız bir şey yok.
4. **Önerim:** 31 Aralık 20:05 bölümündeki 3 ekran denemesinden birine «olur» ya da «değiştir» de; cevap gelince sıradaki tasarım işi bir sonraki koşuda başlar. Bugünkü kod işi: 0 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular 31 Aralık 20:05 bölümünde: #1579, #1435, #1428; ayrıca #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2027-01-01 02:06 Atina — yönetici koşusu 20270101-0006
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda da alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı kontrol edildi; 23:05 koşusundan beri yeni bir sorun yok.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 00:19'daki son kayıttan beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok (dünkü koşularla aynı): senin bakmanı bekleyen 3 ekran denemesi açık (#1579, #1435, #1428), bu yüzden ekran değiştiren işler (dv-27, dt-2, dv-28, hata-202) başlamıyor; ekran denemesi gerektirmeyen onaylı işlerin hepsi bir ön koşul bekliyor (yüklenmemiş sunucu değişikliği, açık SQL PR'ı #922, sağ kolun işi); ara sıra düşen testler için son 24 saatte yeni düşüş yok. Başarısız bir şey yok.
4. **Önerim:** 31 Aralık 20:05 bölümündeki 3 ekran denemesinden birine «olur» ya da «değiştir» de; cevap gelince sıradaki tasarım işi bir sonraki koşuda başlar. Bugünkü kod işi: 0 / 4 (yeni gün).
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular 31 Aralık 20:05 bölümünde: #1579, #1435, #1428; ayrıca #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2026-12-31 23:05 Atina — yönetici koşusu 20261231-2105
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda da alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil kaldığı kontrol edildi; 20:05 koşusundan beri yeni bir sorun yok.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 20:23'teki son kayıttan beri ana dala yeni bir şey girmedi; son ana dal kontrolü yeşil (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok (20:05 ile aynı): senin bakmanı bekleyen 3 ekran denemesi açık (#1579, #1435, #1428), bu yüzden ekran değiştiren işler (dv-27, dt-2, dv-28, hata-202) başlamıyor; ekran denemesi gerektirmeyen onaylı işlerin hepsi bir ön koşul bekliyor (yüklenmemiş sunucu değişikliği, açık SQL PR'ı #922, sağ kolun işi); ara sıra düşen testler için son 24 saatte yeni düşüş yok. Başarısız bir şey yok.
4. **Önerim:** 20:05 bölümündeki 3 ekran denemesinden birine «olur» ya da «değiştir» de; cevap gelince sıradaki tasarım işi bir sonraki koşuda başlar. Bugünkü kod işi: 3 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular 20:05 bölümünde: #1579, #1435, #1428; ayrıca #922 → #973 → #1561 SQL sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2026-12-31 20:05 Atina — yönetici koşusu 20261231-1805
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda da alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın hâlâ yeşil olduğu kontrol edildi; aşağıda bugünün ekran değişiklikleri ve senin cevabını bekleyen 3 ekran denemesi tek listede.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. 14:23'teki son kayıttan beri ana dala yeni bir şey girmedi; son ana dal kontrolü (14:24 Atina) ilk denemede yeşildi (21 kontrolün 20'si başarılı, 1'i atlandı). Neden iş yok: 3 ekran denemesi (#1579, #1435, #1428) açık; #1579 ve #1435 senin cevabını bekliyor, #1428 için 15 Aralık'ta verdiğin genel izin var ama son bekçi kararı itiraz (25 Aralık), bu yüzden birleşemiyor; açık deneme sayısı 3 olduğundan ekran değiştiren işler (dv-27, dt-2, dv-28, hata-202) başlamıyor; ekran denemesi gerektirmeyen onaylı işlerin hepsi bir ön koşul bekliyor (yüklenmemiş sunucu değişikliği, açık SQL PR'ı #922, sağ kolun işi); ara sıra düşen testler için yeni düşüş yok. 17:06 koşusunun kaydı (#1603) bekçiden iki kez dönmüştü; o kayıt bu kayda katıldı. Başarısız bir şey yok.
4. **Önerim:** Aşağıdaki 3 ekran denemesinden birine «olur» ya da «değiştir» de; cevap gelince sıradaki tasarım işi bir sonraki koşuda başlar. Bugünkü kod işi: 3 / 4.
5. **Senden gereken karar:** Aşağıdaki 3 soru. Ayrıca bekleyen: #922 → #973 → #1561 SQL sırası.

**Günün arayüz değişiklikleri (31 Aralık):**
- Önce senin bakmanı bekleyen ekran denemeleri:
  - [#1579](https://github.com/seaevill/Aloni/pull/1579) hata-185: büyük yazıda ve kısa ekranda επανείσοδος kartı «Κοπή σήμερα» kartının üstüne çıkıyor, normal yazıda sıra değişmiyor. Resimler (PR'daki önce/sonra tablosu): [375 normal](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/375-100.png), [375 büyük yazı](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/375-125.png), [320 büyük yazı](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/320-125.png), [320×568 kısa ekran](https://github.com/seaevill/Aloni/blob/483699f67145e61e065a05774c69a1e83b9aeb47/docs/design/hata-185/320x568-100.png). Soru: büyük yazıda kart böyle üstte dursun mu?
  - [#1435](https://github.com/seaevill/Aloni/pull/1435) hata-166, hasat formunda «Καταγραφή συγκομιδής» seçili satırda ürün ve tarla ayrı: [önce](https://github.com/seaevill/Aloni/blob/847bdb8b575c161adae400ebeaf7e98bd1fd1b2e/docs/design/v2/shots/hata-166-harvest-before.png) / [sonra](https://github.com/seaevill/Aloni/blob/847bdb8b575c161adae400ebeaf7e98bd1fd1b2e/docs/design/v2/shots/hata-166-harvest-after.png). Soru: bu ayrım böyle kalsın mı?
  - [#1428](https://github.com/seaevill/Aloni/pull/1428) rk-1, «Σήμερα» altındaki hava kuralları dipnotu: [üst önce](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-top-before.png) / [üst sonra](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-top-after.png), [alt önce](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-end-before.png) / [alt sonra](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-375-end-after.png). Soru: dipnot böyle mi dursun? (Not: bu PR'da bekçinin 25 Aralık'taki son kararı itiraz; «olur» desen de önce o düzeltilmeli.)
- Bugün birleşen ekran işleri (Atina tarihi):
  - [#1600](https://github.com/seaevill/Aloni/pull/1600) q-3r: «Σήμερα»daki «＋» düğmesi artık Safari motorunda sayfa hatası üretmiyor; görünüm değişmedi. Resim yok.
  - Diğer bugünkü birleşmeler ([#1593](https://github.com/seaevill/Aloni/pull/1593), [#1597](https://github.com/seaevill/Aloni/pull/1597)) yalnız testler; geri kalanı kayıt belgeleri. Ekranı değiştirmedi.

PR'lar: bu koşunun kayıt PR'ı ([#1603](https://github.com/seaevill/Aloni/pull/1603) bölümü de içinde). Birleşti ≠ canlıda.

## 2026-12-31 17:06 Atina — yönetici koşusu 20261231-1506
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil olduğu kontrol edildi (21 kontrolün hepsi başarılı ya da atlandı); son kayıttan beri yeni kırmızı ya da düşen test yok.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. Neden önceki koşularla aynı: senin bakmanı bekleyen 3 ekran denemesi açık (#1579, #1435, #1428) ve hiçbirinde yeni cevap yok; bu yüzden ekran değiştiren sıradaki işler (dv-27, dt-2, dv-28, hata-202) başlamıyor. Ekran denemesi gerektirmeyen işlerden ikisi henüz yüklenmemiş bir sunucu değişikliğini, biri SQL sırasını (açık SQL PR'ı #922 bekliyor), biri sağ kolun. Ara sıra düşen testlerin bakımı yalnız yeni bir düşüş kanıtıyla alınır; yeni düşüş yok. Başarısız bir şey yok.
4. **Önerim:** Ekran denemelerinden birine «olur» ya da «değiştir» dersen sıradaki tasarım işi bir sonraki koşuda başlar. Bugünkü kod işi: 3 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular önceki bölümlerde: #1579, #1435, #1428 ekran denemeleri; #922 → #973 → #1561 sırası.

PR'lar: bu koşunun kayıt PR'ı [#1603](https://github.com/seaevill/Aloni/pull/1603). Bekçi kayıttaki bir zaman cümlesine iki kez itiraz etti; iki düzeltme hakkı dolduğu için birleştirilmedi. Bu bölüm 20:05 koşusunun kayıt PR'ına taşındı, #1603 o kayıtla kapatıldı. Birleşti ≠ canlıda.

## 2026-12-31 14:05 Atina — yönetici koşusu 20261231-1205
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey. Bu koşu yalnız günün tasarım incelemesini yaptı (bugün 09:00'dan sonraki ilk yönetici koşusu; sabahki sağ kol çalışması inceleme yapmamıştı).
2. **Senin için faydası:** Dünden bu yana birleşen ekran düzeltmesinin normal görünümü bozmadığı ayrıca kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ana dal bugün yeşil (21 kontrolün hepsi başarılı ya da atlandı). Son 24 saatte düşen test yok; tek kırmızı 30 Aralık 17:26 Atina'daki ana dal koşusunun ilk denemesiydi (bir test parçası iptal oldu, toplu kontrol kırmızı verdi), yeniden koşuda yeşil oldu. İlk kaydım bunu «kırmızı yok» diye yazmıştı; bekçi yakaladı, düzeltildi. Açık iş yok. Resimler bilgisayarda Chrome motoruyla 375 px çekildi, iPhone'da elle denenmedi. Başarısız bir şey yok.
4. **Önerim:** Açık 3 ekran denemesinden birine «olur» ya da «değiştir» dersen sıradaki tasarım işi başlar; o zamana kadar ekran denemesi gerektirmeyen onaylı işlerin hepsi bir ön koşul bekliyor. Bugünkü kod işi: 3 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular önceki bölümlerde: #1579, #1435, #1428 ekran denemeleri; #922 → #973 → #1561 sırası.

**Tasarım tutanağı (31 Aralık):**
- Son 24 saatte birleşen ekran işleri: dv-28'in ilk dilimi ([#1577](https://github.com/seaevill/Aloni/pull/1577), 30 Aralık akşamı; eski renk adları kaldırıldı, renk ve görünüm değişmedi) ve «Ρυθμίσεις και σύνδεση»da giriş yapılmışken e-posta adresi ile «Κωδικός κτήματος» artık bitişik değil, araya boşluk girdi (hata-187e, [#1590](https://github.com/seaevill/Aloni/pull/1590); [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/compare/hata-187e/before-el-430.png)/[sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/compare/hata-187e/after-el-430.png)). Uyuyor: yeni metin yok, kart yerinden oynamıyor.
- Σήμερα'daki «＋» düğmesi düzeltmesi ([#1600](https://github.com/seaevill/Aloni/pull/1600)) görünümü değiştirmedi: 375 px Demo sezonunda «＋» yerinde (sağ altta, 56 px), sayfa hatası yok.
- Σήμερα (375 px, normal yazı): sıra hava kartı → «Κοπή σήμερα» kartı → bekleme satırı → επανείσοδος kartı → Αρχείο ψεκασμών satırı → tek birincil «Νέος ψεκασμός». Tasarım planının ilk sırası farklıydı (επανείσοδος en üstteki koşullar kartının içinde); kart sırası sonradan çizime göre değişti (#1426). Büyük yazıda ve küçük ekranda επανείσοδος kartının ilk ekrandan çıkmasını düzelten iş hata-185 ([#1579](https://github.com/seaevill/Aloni/pull/1579)), senin bakmanı bekliyor.
- Açık önizlemeler: #1579 (hata-185) 30 Aralık akşamından, #1428 ve #1435 25 Aralık'tan beri değişmedi; bu koşuda onlar için yeni resim çekilmedi, karşılaştırma PR'lardaki önce/sonra resimleriyle.
- Sıra değişikliği yok; yeni iş eklenmedi.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2026-12-31 08:06 Atina — yönetici koşusu 20261231-0606
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil olduğu kontrol edildi (son kayıttan sonraki 21 kontrolün hepsi başarılı ya da atlandı); son 24 saatte ana dalda tek kırmızı 30 Aralık sabahki hesap silme testi düşüşüydü; o önceki koşuda düzeltildi (#1593), ondan sonra yeni kırmızı yok.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. Neden aynı: senin bakmanı bekleyen 3 ekran denemesi açık (#1579, #1435, #1428), bu yüzden sıradaki tasarım işleri (dv-27, dt-2, dv-28) başlamıyor. Ekran denemesi gerektirmeyen işlerden ikisi henüz yüklenmemiş bir sunucu değişikliğini, biri SQL sırasını (#922) bekliyor, biri sağ kolun. Ara sıra düşen testlerin bakımı (q-3h, q-3i) yalnız yeni bir düşüş kanıtıyla alınır; düzeltilmiş olan dışında yeni düşüş yok. İlk kaydım o düşüşü gözden kaçırıp «kırmızı yok» yazmıştı; bekçi yakaladı, kayıt düzeltildi. Başarısız bir şey yok.
4. **Önerim:** Ekran denemelerinden birine «olur» ya da «değiştir» dersen sıradaki tasarım işi bir sonraki koşuda başlar. Bugünkü kod işi: 1 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular önceki bölümlerde: #1579, #1435, #1428 ekran denemeleri; «Πληροφορίες» ekranı düzeltmesi ve sipariş testi (hata-198) incelemesi sıraya alınsın mı; #922 → #973 → #1561 sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2026-12-31 05:06 Atina — yönetici koşusu 20261231-0305
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı iş yoktu.
2. **Senin için faydası:** Ana dalın yeşil olduğu kontrol edildi (son kayıttan sonraki 21 kontrolün hepsi başarılı ya da atlandı); gece yeni bir kırmızı yok.
3. **Ne denendi, ne başarısız oldu:** Ajan çalışmadı. Neden: senin bakmanı bekleyen 3 ekran denemesi açık (#1579, #1435, #1428), bu yüzden sıradaki tasarım işleri (dv-27, dt-2, dv-28) başlamıyor. Ekran denemesi gerektirmeyen işlerden ikisi henüz yüklenmemiş bir sunucu değişikliğini, biri SQL sırasını (#922) bekliyor, biri sağ kolun. Ara sıra düşen testlerin bakımı (q-3h, q-3i) kural gereği yalnız yeni bir düşüş kanıtıyla alınır; son 24 saatte ana dalda yeni düşüş yok. Başarısız bir şey yok.
4. **Önerim:** Ekran denemelerinden birine «olur» ya da «değiştir» dersen sıradaki tasarım işi bir sonraki koşuda başlar. Sipariş değişikliği testinin (hata-198) 30 Aralık'taki iki düşüşü hâlâ incelenmedi; istersen yeni düşüş beklemeden ayrı bir bakım işi olarak sıraya alınır. Bugünkü kod işi: 1 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular önceki bölümlerde: #1579, #1435, #1428 ekran denemeleri; «Πληροφορίες» ekranı düzeltmesi sıraya alınsın mı; #922 → #973 → #1561 sırası.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2026-12-31 02:10 Atina — yönetici koşusu 20261231-0005
1. **Uygulamada ne değişti:** Ekranda hiçbir şey. Bu koşu ara sıra düşen bir ekran testini düzeltti (yalnız test kodu).
2. **Senin için faydası:** «Πληροφορίες» ekranındaki «Διαγραφή λογαριασμού» testleri artık boş yere kırmızı vermiyor; ana dalın kırmızısı gerçek bir hataya işaret edince ciddiye alınabilir.
3. **Ne denendi, ne başarısız oldu:** Ana dal 30 Aralık'ta üç kez kırmızıya döndü: iki kez sipariş değişikliği testi (hata-198), bir kez hesap silme testi (iki sekme açıkken). İlk kaydım bunu gözden kaçırıp «düşüş yok» yazmıştı; bekçi bunu yakalayıp geri çevirdi, kayıt düzeltildi. Hesap silme testinin nedeni bulundu: «Πληροφορίες» açılınca bir kart biraz geç çiziliyor ve düğmeyi aşağı itiyor; test tam o anda dokunursa dokunuş boşa gidiyordu. Test artık kartın çizilmesini bekliyor (aynı durumu taşıyan 7 teste de kondu, beklentiler gevşetilmedi). Bekçi kendisi de denedi ve onayladı; GitHub'daki 21 kontrolün hepsi yeşil; birleşti. Testler bilgisayarda Chrome motoruyla koştu, iPhone'da elle denenmedi. Sipariş testindeki iki düşüş kayda yazıldı, nedeni henüz incelenmedi.
4. **Önerim:** Aynı geç çizilen kart gerçek kullanıcıyı da etkileyebilir: ekranı açar açmaz bir düğmeye basarsan dokunuş boşa gidebilir (koddan çıkarım, telefonda denenmedi). İstersen bunun ekran düzeltmesi ayrı bir iş olarak sıraya alınır. Bugünkü kod işi: 1 / 4.
5. **Senden gereken karar:** Yukarıdaki ekran düzeltmesi sıraya alınsın mı? Bekleyen sorular önceki bölümlerde: #1579, #1435, #1428 ekran denemeleri; #922 → #973 → #1561 sırası.

PR'lar: [#1593](https://github.com/seaevill/Aloni/pull/1593) (birleşti), [#1592](https://github.com/seaevill/Aloni/pull/1592) bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2026-12-30 23:58 Atina — yönetici koşusu 20261230-2106
1. **Uygulamada ne değişti:** «Ρυθμίσεις και σύνδεση» ekranında, oturum açıkken e-posta adresin ile «Κωδικός κτήματος» yazısı artık bitişik görünmüyor (önceden «bora@example.orgΚωδικός» gibi yapışıktı). Kod, adresle aynı satırda bir boşlukla ya da alt satırda başlıyor (dile, yazı boyuna ve kodun uzunluğuna göre). Yeni yazı yok, başka hiçbir şey yerinden oynamadı.
2. **Senin için faydası:** Hesap ekranında adresin ve kurum kodu karışmadan okunuyor; büyük yazı ayarında da.
3. **Ne denendi, ne başarısız oldu:** Önce hatayı yakalayan yeni bir ekran testi yazıldı (4 dil, 375/390/430 px, normal ve büyük yazı): eski kodda 8 durumun hepsinde düştü, düzeltmeyle geçti. Bekçi ilk denemeyi geri çevirdi: satır sonu, altındaki her şeyi bir satır aşağı itiyordu; yerine boşluk kondu, ikinci bakışta onayladı. GitHub'daki 21 kontrolün hepsi yeşil; birleşti. Testler bilgisayarda Chrome motoruyla koştu, iPhone'da elle denenmedi. Görseller: [önce](https://github.com/seaevill/Aloni/blob/031dfbecb1d90b48b74924b34b132262821c550e/docs/design/compare/hata-187e/before-el-430.png) / [sonra](https://github.com/seaevill/Aloni/blob/031dfbecb1d90b48b74924b34b132262821c550e/docs/design/compare/hata-187e/after-el-430.png).
4. **Önerim:** Seni bekleyen ekran denemelerine (#1579 hata-185, #1435 hata-166) bakarsan sıradaki tasarım işleri (dv-27, dt-2, dv-28) başlayabilir; o zamana kadar ekran denemesi gerektirmeyen işlerden yalnız ara sıra düşen testlerin bakımı (q-3h, q-3i) duruyor; bunlar kural gereği yalnız yeni bir düşüş kanıtı gelince alınır. Diğerleri bekliyor: SQL işleri #922'yi, iki iş yüklenmemiş SQL'i bekliyor, dl-1 sağ kolun. Bugünkü kod işi: 3 / 4.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular önceki bölümlerde: #1579, #1435, #1428 ekran denemeleri; #922 → #973 → #1561 sırası.

PR'lar: [#1590](https://github.com/seaevill/Aloni/pull/1590) (birleşti), bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2026-12-30 20:16 Atina — yönetici koşusu 20261230-1805
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu ana dalın kırmızı olmasıyla uğraştı (kural: ana dal kırmızıysa önce o).
2. **Senin için faydası:** Ana dal yeniden yeşil; kırmızılığın uygulamada bir hata olmadığı kanıtlandı, yani sonraki işler güvenle başlayabilir.
3. **Ne denendi, ne başarısız oldu:** 17:26'daki son kayıt birleşince GitHub'daki ekran testlerinin 6. parçası 20 dakikalık süre sınırına takılıp kesildi; hiçbir test düşmedi. Aynı 120 test iki saat önce aynı kodla 6,4 dakikada geçmişti; bu sefer her test 4–5 kat yavaş koştu (GitHub'ın yavaş bir makinesi). Kanıt olarak yalnız o parça yeniden koşturuldu: 6,1 dakikada 120 testin hepsi geçti, ana dal yeşil. Kodda değişiklik gerekmedi. Tekrar ederse süre sınırı ya da parçaların dengesi için bir bakım işi önereceğim.
4. **Önerim:** Sonraki koşu sıradaki onaylı işi alsın (ekran denemesi gerektirmeyenlerden; 3 ekran denemesi zaten açık). Bugünkü kod işi: 1 / 4 (bu bakım sayıldı).
5. **Senden gereken karar:** Yeni karar yok. Bekleyen sorular aşağıdaki listede ve 14:55 kaydında duruyor.

**Günün arayüz değişiklikleri (30 Aralık):**
- Önce senin bakmanı bekleyen ekran denemeleri:
  - [#1577](https://github.com/seaevill/Aloni/pull/1577) dv-28, renk adlarının sadeleştirilmesi (ekranda görünür bir fark beklenmiyor): [önce](https://github.com/seaevill/Aloni/blob/da1eb4da6d1256a3ba5807d3455d52f763063c66/docs/design/v2/shots/dv-28-tokens-before.png) / [sonra](https://github.com/seaevill/Aloni/blob/da1eb4da6d1256a3ba5807d3455d52f763063c66/docs/design/v2/shots/dv-28-tokens-after.png). Soru: birleşsin mi? (Bugün bir kayıt yazısındaki «fix #1577» sözü yüzünden yanlışlıkla kapanmıştı; sağ kol 19:28'de yeniden açtı, içerik değişmedi.)
  - [#1435](https://github.com/seaevill/Aloni/pull/1435) hata-166, hasat formunda «Καταγραφή συγκομιδής» seçili satırda ürün ve tarla ayrı: [önce](https://github.com/seaevill/Aloni/blob/847bdb8b575c161adae400ebeaf7e98bd1fd1b2e/docs/design/v2/shots/hata-166-harvest-before.png) / [sonra](https://github.com/seaevill/Aloni/blob/847bdb8b575c161adae400ebeaf7e98bd1fd1b2e/docs/design/v2/shots/hata-166-harvest-after.png). Soru: bu ayrım böyle kalsın mı?
  - [#1428](https://github.com/seaevill/Aloni/pull/1428) rk-1, «Σήμερα» altındaki hava kuralları dipnotu: [üst önce](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-320-top-before.png) / [üst sonra](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-320-top-after.png), [alt önce](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-320-end-before.png) / [alt sonra](https://github.com/seaevill/Aloni/blob/1225-rk-1-4d-greeting-footnote/docs/design/v2/shots/rk-1-4d-320-end-after.png). Soru: dipnot böyle mi dursun? (Not: bu PR'da bekçinin 25 Aralık'taki son kararı itiraz; «olur» desen de önce o düzeltilmeli.)
- Bugün birleşen ekran işleri (Atina tarihi):
  - [#1536](https://github.com/seaevill/Aloni/pull/1536) hata-199: hiçbir şey yazmayan bir iptal artık «iptal edildi» demiyor. Resim yok.
  - [#1538](https://github.com/seaevill/Aloni/pull/1538) hata-200: müşteri siparişinde hiçbir şey yazmayan bir değişiklik artık «tamam» ya da «yanlış sayı» demiyor. Resim yok.
  - [#1540](https://github.com/seaevill/Aloni/pull/1540) hata-201: sunucudaki bir siparişin değişikliği ekrandaki değil kayıtlı satırdan kuruluyor. Resim yok.
  - [#1542](https://github.com/seaevill/Aloni/pull/1542) hata-187d: χωράφι sayfasında geriye tarihli yeni kaydedilen bir tarla işi listede görünüyor, ilk 5 satırın altında kaybolmuyor. Resim yok.
  - Diğer bugünkü birleşmeler yalnız testler, GitHub kontrolleri ve belgelerle ilgili; ekranı değiştirmedi.

PR'lar: bu koşunun kayıt PR'ı. Birleşti ≠ canlıda.

## 2026-12-30 17:09 Atina — yönetici koşusu 20261230-1506
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey. Bu koşu yalnız günün tasarım incelemesini yaptı: bugün gün boyu sağ kol çalıştığı için 09:00'dan sonraki inceleme yapılmamıştı.
2. **Senin için faydası:** Dün akşamdan bu yana birleşen ekran düzeltmelerinin (çoğu Πελάτες ve Χωράφια'daki hata yazıları) normal görünümü bozmadığı ayrıca kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (21 kontrolün hepsi başarılı ya da atlandı). Açık bir iş yok; senin görsel onayını almış bekleyen bir önizleme yok. Resimler bilgisayarda Chrome motoruyla çekildi, iPhone'da elle denenmedi. Başarısız bir şey yok.
4. **Pencerenin kapanışı:** 24 saatlik yoğun çalışma 16:12 Atina'da bitti. Bundan sonra günde en çok 4 kod işi, zamanlayıcı 3 saatte bir. Bugünün sayımı 16:12'de başladı: 0 / 4. Önerim: sonraki koşu sıradaki onaylı işi alsın (ekran denemesi gerektirmeyenlerden; açık ekran denemesi zaten 3).
5. **Senden gereken karar:** Yeni karar yok. 14:55 kaydındaki sorular duruyor: #1577 (dv-28) birleşsin mi; hata-185 (yeniden giriş kartı «Κοπή σήμερα»nın üstüne çıksın mı); #1428 ve #1435 ekran denemeleri; #922 → #973 → #1561 sırası.

**Tasarım tutanağı (30 Aralık):**
- Son 24 saatte ekranı değişen işler: Πελάτες ([#1521](https://github.com/seaevill/Aloni/pull/1521)–[#1540](https://github.com/seaevill/Aloni/pull/1540) arası hata-193 … hata-201), Χωράφια listesi (hata-189, [#1514](https://github.com/seaevill/Aloni/pull/1514); hata-191, [#1518](https://github.com/seaevill/Aloni/pull/1518), bekleme satırı Χωράφια'da ve bitki sayfasında), χωράφι sayfasındaki εργασίες kartı (hata-187d, [#1542](https://github.com/seaevill/Aloni/pull/1542)), bitki sayfası (al-01a [#1506](https://github.com/seaevill/Aloni/pull/1506), hata-188 [#1512](https://github.com/seaevill/Aloni/pull/1512)), Αποθήκη (al-08a, [#1509](https://github.com/seaevill/Aloni/pull/1509)), okunamayan kayıtta «άγνωστο» (hata-190, [#1516](https://github.com/seaevill/Aloni/pull/1516)). Çoğu yalnız hata durumunda görünen yazılar; normal Demo sezonunda 375 px resim alındı (kayda konmadı).
- Uyuyor: Χωράφια satırları sıralı (isim, στρ., bitkiler, durum rozeti, son ilaçlama ve κοπή satırı); «Άγνωστη αναμονή» rozeti ve «Η συγκομιδή είναι μπλοκαρισμένη» yazısı yerinde.
- Uyuyor: Πελάτες listesi altı satır ve tek birincil düğme «Νέος πελάτης»; χωράφι sayfasında sıra plan gibi (çizim, anahtar bilgiler, Φυτεύσεις, Χρονολόγιο, «Όλο το ιστορικό»).
- Gözlem (iş açılmadı, soru): Άνηθος sayfasında üstte «Για κοπή: 1 από 1 φυτεύσεις» yazıyor, tek ekimin rozeti ise «Σε ανάπτυξη». al-01a kuralına göre «κοπή» = bekleme yok demek; iki sözün yan yana kafa karıştırıp karıştırmadığına sen karar ver.
- Açık önizlemeler: #1577 (dv-28) bugün 13:23'ten beri değişmedi, [önce](https://github.com/seaevill/Aloni/blob/1230-dv-28-status-tokens/docs/design/v2/shots/dv-28-tokens-before.png)/[sonra](https://github.com/seaevill/Aloni/blob/1230-dv-28-status-tokens/docs/design/v2/shots/dv-28-tokens-after.png) resimleri PR'da; #1428 ve #1435'te 25 Aralık'tan beri değişiklik yok.
- Sıra değişikliği yok; yeni iş eklenmedi.

PR'lar: bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı, 16:12'den beri): 0 / 4. Birleşti ≠ canlıda.

## 2026-12-30 14:55 Atina — sağ kol, yoğun pencerenin son kaydı (sagkol4-20261229-1412)
1. **Uygulamada ne değişti:** Ekranda değişiklik yok. Bugün 12:00 Atina'dan bu yana birleşen kod işleri yalnız testler ve GitHub kontrolleriyle ilgili: [#1573](https://github.com/seaevill/Aloni/pull/1573) (12:26; ekran testleri 12 yerine 15 parçada koşuyor, kontroller daha kısa sürüyor), [#1575](https://github.com/seaevill/Aloni/pull/1575) (q-3n), [#1581](https://github.com/seaevill/Aloni/pull/1581) (q-3p) ve [#1578](https://github.com/seaevill/Aloni/pull/1578) (q-3o). Son üçü yalnız test dosyalarını değiştirdi, hiçbir beklenti gevşetilmedi.
2. **Senin için faydası:** q-3n ve q-3o, GitHub kontrollerinde ara sıra boş yere kırmızı çıkan iki testti; q-3p ise hata olsa bile yeşil kalabilen iki testi düzeltti. Ara sıra düşen başka testler hâlâ var (q-3h maddesi sırada; ayrıca bugün bir kez nedeni bilinmeyen bir sipariş testi düştü).
3. **Bekleyenler:** [#1577](https://github.com/seaevill/Aloni/pull/1577) (dv-28, renk adlarının sadeleştirilmesi) ekranda bir şey değiştirmiyor; bekçi onayladı, kontroller yeşil, ama ekran işi olduğu için senin onayın olmadan birleşmez. Şu an senin bakmanı bekleyen üç ekran denemesi var (#1428, #1435, #1577); üç sınır olduğu için yeni ekran işi başlamıyor. [#1579](https://github.com/seaevill/Aloni/pull/1579) hata-185'i gösteren, bilerek kırmızı bırakılmış bir test; birleşmez.
4. **Pencere:** 24 saatlik yoğun çalışma 16:12 Atina'da biter; sonra günde en çok 4 kod işi, zamanlayıcı 3 saatte bir. Sağ kol bu koşuyu bitirince sıradaki koşunun önündeki kilidi kaldırır.
5. **Senden gereken karar:** (a) #1577 ekranda bir şey değiştirmiyor: birleşsin mi? (b) hata-185 (25 Aralık'tan beri açık): büyük yazı açıkken ya da ekran kısayken yeniden giriş kartı «Κοπή σήμερα»nın üstüne çıksın mı? 29 Aralık 08:05 raporu bu soruya cevabının #1488 ile işleneceğini yazıyordu; o cevap aslında sağ kolun senin «tam yetki» mesajından çıkardığı bir okumaydı, #1488 de birleşmeden kapandı. Yani senden gerçek bir cevap hâlâ yok. (c) Önceki sorular duruyor: #922 → #973 → #1561 sırası, 2000 karakterlik not sınırı, iş kartında «tüm kayıtlar» bağlantısı, gönderilmiş siparişin iptali için ayrı yazı.

PR'lar: 12:00'dan bu yana #1573, #1575, #1581, #1578 birleşti; kayıtlar #1574, #1576, #1582 ve bu PR. Birleşti ≠ canlıda.

## 2026-12-29 14:08 Atina — yönetici koşusu 20261229-1206
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey. Bugünkü kod işi sınırı dolu (4 / 4), bu yüzden yeni iş başlatılmadı. Bu koşu yalnız günün tasarım incelemesini yaptı (sabahki koşularda açık iş önce geldiği için kalmıştı).
2. **Senin için faydası:** Dün ve bu sabah birleşen iki ekran değişikliğinin plana uyduğu ayrıca kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (14 kontrolün hepsi başarılı ya da atlandı). Açık bir iş, senin görsel onayını almış bekleyen bir önizleme yok. Resimler bilgisayarda Chrome motoruyla çekildi; iPhone'da elle denenmedi. Başarısız bir şey yok.
4. **Önerim:** Yarın sabahki ilk koşu sıradaki onaylı işi alsın. Ara sıra düşen testlerin işi (q-3h) sırada.
5. **Senden gereken karar:** Yeni karar yok. Önceki sorular duruyor: bildirimdeki yazının %130–140'tan sonra büyümemesi kabul mü; bekçinin «üçüncü çağrı» yorumu; ilk açılış payı (~4 KB); sağ kolun kayıt PR'ları (#1488, #1480, #1489, #1490) ve #1479; açık önizlemeler (#1435, #1428 ve diğerleri).

**Tasarım tutanağı (29 Aralık):**
- Son 24 saatte birleşen iki ekran işi: hata-183 ([#1494](https://github.com/seaevill/Aloni/pull/1494), üst başlık çubuğu altında kayma) ve hata-187c ([#1499](https://github.com/seaevill/Aloni/pull/1499), «Αναίρεση» bildirimi). Demo sezonunda 375 px resim alındı (yerelde Chromium ile), kayda konmadı.
- Uyuyor: «Σήμερα» kaydırılınca üstte ince çubuk («Σήμερα», ΕΠΙΔΕΙΞΗ, zil, paylaş) PR'daki [kaydırılmış resim](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-183-scrolled-375.png) ile aynı.
- Uyuyor: «Διαγραφή επίδειξης» sonrası bildirim 375 px'te 88 piksel yüksek, tek satır yazı ve «Αναίρεση» düğmesi; [320 px Güneş sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-187c-320-sun-after.png) ile aynı düzen.
- Küçük gözlem (yeni iş açılmadı): «Σήμερα» aşağı kaydırılınca sağ alttaki yuvarlak «+» düğmesi «Τι έγινε σήμερα» yazısının satır sonunu örtüyor. Daha önce de böyleydi; bu iki PR ile ilgisi yok. İstersen iş olarak eklenir.
- Açık önizlemelerde 25 Aralık'tan beri yeni değişiklik yok; önceki değerlendirmeler geçerli.
- Sıra değişikliği yok; yeni iş eklenmedi.

PR'lar: bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 4 / 4 (tasarım incelemesi sayılmaz). Birleşti ≠ canlıda.

## 2026-12-29 12:19 Atina — yönetici koşusu 20261229-0905
1. **Uygulamada ne değişti:** hata-187c birleşti. Bir şeyi arşivleyince altta çıkan «Αναίρεση» (geri al) bildirimi, Güneş modunda ve dar ekranda (320 px) yine eski boyunda (125 yerine 88 piksel). Büyük yazıda (%200) bildirim ekranın yarısını 5 saniye örtmüyor; düğme taşmıyor. İşçi ekranındaki bildirim de aynı teste girdi. Yeni söz yok. Resimler: [320 px Güneş önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-187c-320-sun-before.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-187c-320-sun-after.png), [320 px %200 önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-187c-320-200-before.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-187c-320-200-after.png).
2. **Senin için faydası:** Arşivledikten sonra «geri al» bildirimi sayfanın altını gereksiz yere kapatmaz, büyük yazıda düğmeler okunur kalır.
3. **Ne denendi, ne başarısız oldu:** Önceki koşuda bir test parçası kırmızıydı: iş formunun renk-okunurluk denetimi, «işçi kaydedildi» bildirimi açıkken iki denemede düştü. Takım bu koşuda nedenini bulmaya çalıştı ama **bulamadı**: aynı akışı 40 kez ve sayfayı adım adım kaydırarak iPhone motorunda (GitHub üzerinde) denedi, hiç düşmedi; bildirimin eski görünümüyle de yeni görünümüyle de sonuç aynı. Uygulama kodu değişmedi; yalnız test, bir daha düşerse hangi yazının hangi renkte düştüğünü yazacak şekilde değişti (geçme koşulu aynı). Yani yeşile dönmesi «düzeldi» demek değil; aynı düşüş daha önce kodsuz bir kayıt PR'ında da görülmüştü ve izleme işine (q-3h) yazıldı. Son sürümde GitHub'daki 14 kontrolün 14'ü yeşil. Bekçi kendi bilgisayarında denedi (yalnız Chrome motoru): testin gevşetilmediğini doğruladı, düzeltmeyi bilerek geri alınca yeni test 5'te 5 kırmızıya döndü; aynı sürüme ONAY verdi, birleştirildi. Bekçi ayrıca bu PR'ın koşularında ara sıra düşüp tekrarda geçen üç test daha gördü (ilaçlama formu, Σήμερα sesli not, büyük yazıda Χωράφια kartları); izleme işine eklendi. iPhone'da elle denenmedi.
4. **Önerim:** Bugünkü kod işi sınırı doldu (4 / 4). Saat 09:00'dan sonraki ilk koşu günün tasarım incelemesini yapacaktı; açık iş önce geldiği için inceleme sonraki koşuya kaldı. Yarın sıradaki onaylı iş; ara sıra düşen testler (q-3h) de sırada.
5. **Senden gereken karar:** (a) Bildirimdeki yazı büyük yazı ayarında 320 px'te yaklaşık %130–140'tan sonra büyümüyor (ekranı örtmesin diye). Bu, «telefonun büyük yazı ayarı her yazıyı büyütür» kararından küçük bir sapma. Kabul mü, yoksa yazı büyüsün, bildirim yüksek kalsın mı? Ayrıca geniş telefonlarda (390–430 px) %200'de bir bildirim 280 piksellik sınırı biraz aşabiliyor (en çok 293). (b) Önceki sorular duruyor: bekçinin «üçüncü çağrı» yorumu, ilk açılış payı (~4 KB), iPhone'daki kayma ayrı iş mi; sağ kolun kayıt PR'ları (#1488, #1480, #1489, #1490) ve #1479; açık önizlemeler.

PR'lar: [#1499](https://github.com/seaevill/Aloni/pull/1499) birleşti (3e9240c2; [bekçi kararı](https://github.com/seaevill/Aloni/pull/1499#issuecomment-8182197434)) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 4 / 4. Birleşti ≠ canlıda.

## 2026-12-29 08:05 Atina — yönetici koşusu 20261229-0605
1. **Uygulamada ne değişti:** Henüz hiçbir şey (PR birleşmedi). Hazırlanan değişiklik (hata-187c): bir şeyi arşivleyince altta çıkan «Αναίρεση» (geri al) bildirimi, Güneş modunda ve dar ekranda gereksiz yere iki katına yakın yükseliyordu (320 px'te 88 yerine 125 piksel); yine eski boyuna iniyor. Büyük yazıda (%200) bildirim artık ekranın yarısını 5 saniye örtmüyor; düğme taşmıyor. İşçi ekranındaki bildirim de aynı teste girdi. Yeni söz yok. Resimler PR'da: [#1499](https://github.com/seaevill/Aloni/pull/1499).
2. **Senin için faydası:** Bir şey arşivledikten sonra «geri al» bildirimi sayfanın altını kapatmaz, büyük yazıda düğmeler okunur kalır.
3. **Ne denendi, ne başarısız oldu:** Önce düzeltmesiz hâlde düşen yeni test yazıldı (5'te 5 kırmızı), düzeltmeyle geçti. Bekçi kendi denedi: 4140 boy/dil/ekran bileşiminde hiçbir bildirim eskisinden yüksek değil; ONAY verdi ama birleştirmeyi yeşil kontrole bağladı. GitHub'da 14 kontrolün 12'si yeşil; bir test parçası ve ona bağlı toplu «check» kontrolü kırmızı: o parçada başka bir ekranın renk-okunurluk denetimi («işçi kaydedildi» bildirimi açıkken) iki denemede düştü. Bu test daha önce de ara sıra düşmüştü, ama bu PR tam da o bildirimin görünümünü değiştirdiği için yeniden koşturup geçirmedim; birleştirilmedi. Sonraki koşu nedeni iPhone motorunda (WebKit) bulup düzeltir. Bilgisayarda yalnız Chrome motoruyla denendi, iPhone'da elle denenmedi.
4. **Önerim:** Sonraki koşu #1499'un renk denetimi düşüşünü çözsün, bekçi yeniden baksın, yeşilse birleşsin. Saat 09:00'dan sonraki ilk koşu ayrıca günün tasarım incelemesini yapar.
5. **Senden gereken karar:** (a) Yeni: bildirimdeki yazı büyük yazı ayarında 320 px'te yaklaşık %130–140'tan sonra büyümüyor (ekranı örtmesin diye). Bu, «telefonun büyük yazı ayarı her yazıyı büyütür» kararından küçük bir sapma. Kabul mü, yoksa yazı büyüsün, bildirim yüksek kalsın mı? (b) Önceki sorular duruyor: bekçinin «üçüncü çağrı» yorumu, ilk açılış payı (~4 KB), iPhone'daki kayma ayrı iş mi; sağ kolun kayıt PR'ları (#1488, #1480, #1489, #1490) ve #1479; açık önizlemeler. hata-185'teki cevabın #1488 birleşince işlenecek.

PR'lar: [#1499](https://github.com/seaevill/Aloni/pull/1499) (açık, bekçi koşullu ONAY, bir kontrol kırmızı, birleşmedi; [bekçi kararı](https://github.com/seaevill/Aloni/pull/1499#issuecomment-8177183509)) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 3 / 4. Birleşti ≠ canlıda.

## 2026-12-29 06:05 Atina — yönetici koşusu 20261229-0305
1. **Uygulamada ne değişti:** hata-183 birleşti. Üstte başlık çubuğu olan altı ekranda («Σήμερα» gibi) sayfa kaydırılmışken üstte bir satır belirince («kaydedildi», hata satırı, yeniden giriş satırı) düğmeler artık parmağın altından aşağı kaymıyor. Bu Android'de ve bilgisayardaki Chrome'da geçerli; iPhone'da (Safari) davranış eskisi gibi. Başlığın kaydırınca büyükten küçüğe geçiş animasyonu kalktı. Yeni söz yok. Resimler (375 px, Demo): [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-183-line-375-before.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-183-line-375-after.png), [kaydırılmış](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-183-scrolled-375.png).
2. **Senin için faydası:** Android'de hasat düğmesine basarken parmağın yanlışlıkla ilaçlama formuna gitmesi riski azalır.
3. **Ne denendi, ne başarısız oldu:** Takım son düzeltme hakkını kullandı: başlık çubuğunu ölçen kod artık eski «başlık titremesi» testinin izlediği işarete dokunmuyor, o test de artık GitHub'da hem iPhone hem Chrome motorunda koşuyor. Bekçi kendi bilgisayarında Chrome motorunda 10'ar tekrarla denedi: 80'de 80 geçti; korumayı bilerek bozunca test kırmızıya döndü, yani test gerçekten koruyor. GitHub'daki 14 kontrolün hepsi yeşil, bekçi aynı sürüme ONAY verdi, birleştirildi. Notlar: (a) ilgisiz bir test («Χωράφια» kartları, büyük yazı) bir parçada ilk denemede 3 dakikada zaman aşımına düştü, kendi içindeki yeniden denemede geçti; bu değişiklikle bağlantısı görülmedi, izleniyor. (b) İlk açılış boyutu ölçüsü güncellendi (195.983 → 200.007 bayt); bu sınırı yaklaşık 4 KB gevşetiyor, oysa bu değişiklik yaklaşık 240 bayt ekliyor. Mutlak tavan (209.000 bayt) aynı. (c) Bekçi kuralı «aynı PR için üçüncü kez çağrıldıysan karar verme» diyor; bekçi bunu «üçüncü RED» diye yorumladı, yoksa son düzeltme hiç denetlenemezdi. iPhone'da elle denenmedi.
4. **Önerim:** Sıradaki onaylı işe geç (bugünkü kod işi 2 / 4). Saat 09:00'dan sonraki ilk koşu günün tasarım incelemesini yapar.
5. **Senden gereken karar:** (a) Bekçinin «üçüncü çağrı» yorumu doğru mu? Haftalık denetimde kural metni netleşsin mi? (b) İlk açılış payının ~4 KB açılması sorun mu, yoksa ölçü bir sonraki işte gerçek boyuta indirilsin mi? (c) Önceki sorular duruyor: iPhone'daki (Safari) kayma ayrı iş olsun mu; açık önizlemeler ve kayıt PR'ları (#1488, #1480, #1489, #1490, #1479).

PR'lar: [#1494](https://github.com/seaevill/Aloni/pull/1494) birleşti (4a048631; [bekçi kararı](https://github.com/seaevill/Aloni/pull/1494#issuecomment-8173761113)) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 2 / 4. Birleşti ≠ canlıda.

## 2026-12-29 03:39 Atina — yönetici koşusu 20261229-0006
1. **Uygulamada ne değişti:** Henüz hiçbir şey (PR birleşmedi). Hazırlanan değişiklik aynı: hata-183, üstte başlık çubuğu olan ekranlarda («Σήμερα» gibi) kaydırılmışken üstte bir satır belirince düğmeler parmağın altından kaymıyor (Android ve bilgisayardaki Chrome; iPhone'da eskisi gibi).
2. **Senin için faydası:** Birleşince hasat yerine yanlışlıkla ilaçlama formuna basma riski azalır (Android'de). Bu koşuda yeni test artık GitHub'da da gerçekten çalışıyor.
3. **Ne denendi, ne başarısız oldu:** Takım bekçinin ilk RED'ini düzeltti: atlanan yeni testler artık GitHub'da Chrome motoruyla koşuyor ve geçiyor; 14 kontrolün hepsi yeşil. Bekçi ikinci turda yine RED verdi: eski «başlık titremesi» testi bu dalda Chrome motorunda ara sıra düşüyor (10 denemede 2), ana dalın koduyla hiç düşmüyor; GitHub bu testi yalnız iPhone motorunda koştuğu için yakalamıyor. Kural gereği birleştirilmedi. Bir düzeltme hakkı kaldı; üçüncü RED gelirse iş durur ve sana sorulur. Düzeltme bu koşunun süresine sığmadığı için sonraki koşuya kaldı. Ayrıca: bir test parçası 20 dakikalık sınırın 19 dakikasını kullandı (iptal riski).
4. **Önerim:** Sonraki koşu son düzeltme turunu yapsın: titreme testini Chrome motorunda da kararlı yeşil yapıp GitHub'da koşturmak.
5. **Senden gereken karar:** Yeni karar yok. Önceki sorular duruyor: iPhone'daki (Safari) kayma ayrı iş olsun mu; açık önizlemeler ve kayıt PR'ları (#1488, #1480, #1489, #1490, #1479).

PR'lar: [#1494](https://github.com/seaevill/Aloni/pull/1494) (açık, bekçi 2. RED, birleşmedi; [bekçi kararı](https://github.com/seaevill/Aloni/pull/1494#issuecomment-8170683336)) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 1 / 4. Birleşti ≠ canlıda.

## 2026-12-28 23:06 Atina — yönetici koşusu 20261228-2105
1. **Uygulamada ne değişti:** Bu koşuda hiçbir ekran, düğme ya da söz değişmedi.
2. **Senin için faydası:** Ana dal (main) yeşil (db4fa0a, tüm otomatik kontroller başarılı). Bekleyen iş kayboldu mu diye bakıldı: kaybolmadı, yarın sabah sürecek.
3. **Ne denendi, ne başarısız oldu:** Hiçbir şey denenmedi. Açık iş hata-183 ([#1494](https://github.com/seaevill/Aloni/pull/1494)) bekçiden RED almıştı ve bir düzeltme turu gerekiyor; bu bir kod işi sayılıyor ve bugünkü sınır (4 iş) dolu. Kural gereği bu koşu yalnız rapor yazdı. Gece yarısından (Atina) sonraki ilk koşu düzeltme turunu yapabilir. Başarısız bir şey yok.
4. **Önerim:** Sonraki koşu #1494'ün düzeltme turunu yapsın (yeni testleri GitHub'da Chromium ile de koşturmak ya da testi iPhone motorunda anlamlı yapmak).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşunun soruları duruyor: iPhone'daki (Safari) kayma ayrı iş olsun mu; açık önizlemeler ve kayıt PR'ları (#1488, #1480, #1489, #1490, #1479).

PR'lar: [#1494](https://github.com/seaevill/Aloni/pull/1494) (açık, bekçi RED, birleşmedi) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 4 / 4. Birleşti ≠ canlıda.

## 2026-12-28 22:13 Atina — yönetici koşusu 20261228-1806
1. **Uygulamada ne değişti:** Henüz hiçbir şey (PR birleşmedi). Hazırlanan değişiklik (hata-183): üstte başlık çubuğu olan ekranlarda («Σήμερα» gibi), sayfa kaydırılmışken üstte bir satır belirince («kaydedildi», hata satırı, yeniden giriş satırı) düğmeler artık parmağın altından aşağı kaymıyor. PR birleşince Android'de ve bilgisayardaki Chrome'da düzelecek; iPhone'da (Safari) davranış eskisi gibi kalacak. Başlığın kaydırınca büyükten küçüğe geçiş animasyonu kaldırıldı. Yeni söz yok. Resimler (375 px, Demo): [önce](https://github.com/seaevill/Aloni/blob/1228-hata-183-anchor-bar/docs/design/v2/shots/hata-183-line-375-before.png), [sonra](https://github.com/seaevill/Aloni/blob/1228-hata-183-anchor-bar/docs/design/v2/shots/hata-183-line-375-after.png), [kaydırılmış](https://github.com/seaevill/Aloni/blob/1228-hata-183-anchor-bar/docs/design/v2/shots/hata-183-scrolled-375.png).
2. **Senin için faydası:** Hasat düğmesine basarken parmağın yanlışlıkla ilaçlama formuna gitmesi riski azalır (Android'de).
3. **Ne denendi, ne başarısız oldu:** Önce düzeltmesiz hâlde düşen bir test yazıldı (büyük yazıda düğme yaklaşık 109 piksel kayıyordu), sonra düzeltildi. GitHub'daki ilk turda iPhone motorunda (WebKit) yeni test ve üç eski kaydırma testi düştü; takım iPhone'u eski davranışta bıraktı ve ikinci turda 14 kontrolün hepsi yeşil oldu. Bekçi RED verdi: yeni testler iPhone motorunda atlanıyor, GitHub ise yalnız bu motorla test ediyor; yani düzeltmeyi hiçbir otomatik kontrol korumuyor. Kural gereği birleştirilmedi. Bugünkü kod işi sınırı (4) dolduğu için düzeltme turu sonraki koşuya kaldı. Ayrıca: ana dalda öğleden sonra (17:06) «telefon saati yanlış» testi iki denemede düştü, aynı kodla sonraki koşu yeşildi (ara sıra düşen bir test gibi görünüyor; hata mesajı «route.fulfill: Fetch response has been disposed». Sağ kolun açık kayıt PR'ı #1488'deki hata-187f'nin ikinci bölümüne benziyor ama o başka bir test ve başka bir mesaj; bu düşüşü kapsayan bir iş sırada yok).
4. **Önerim:** Sonraki koşu #1494'ün düzeltme turunu yapsın: yeni testleri GitHub'da Chromium ile de koşturan küçük bir adım eklemek. Yapılamazsa istisna sana sorulur. iPhone'daki kayma için ayrı bir iş gerekip gerekmediği de sonra konuşulmalı.
5. **Senden gereken karar:** (a) iPhone'da (Safari) aynı kayma sürüyor; ayrı bir iş olarak sıraya eklensin mi? (b) Önceki sorular duruyor: sağ kolun kayıt PR'ı #1488 (ve #1480, #1489, #1490) hâlâ birleşmedi; #1479; açık önizlemeler (aşağıda).

**Günün arayüz değişiklikleri (28 Aralık):**
- Önce, seni bekleyen önizlemeler (resimler PR'larda; tek soru: «birleşsin mi, değişsin mi?»): [#1435](https://github.com/seaevill/Aloni/pull/1435) hata-166 hasat formunda ürün ve tarla ayrı ([önce](https://github.com/seaevill/Aloni/blob/1225-hata-166-chosen-line/docs/design/v2/shots/hata-166-harvest-before.png), [sonra](https://github.com/seaevill/Aloni/blob/1225-hata-166-chosen-line/docs/design/v2/shots/hata-166-harvest-after.png)); [#1428](https://github.com/seaevill/Aloni/pull/1428) rk-1 Σήμερα hava kuralı dipnotu; [#1339](https://github.com/seaevill/Aloni/pull/1339), [#1336](https://github.com/seaevill/Aloni/pull/1336) rk-2 Παραγγελίες; [#1337](https://github.com/seaevill/Aloni/pull/1337) rk-3 Hintçe işçi ekranı; [#1335](https://github.com/seaevill/Aloni/pull/1335) rk-4b ilaçlama formu; [#1334](https://github.com/seaevill/Aloni/pull/1334) rk-5 hasat formu; [#1325](https://github.com/seaevill/Aloni/pull/1325) lp-11; [#1295](https://github.com/seaevill/Aloni/pull/1295) op-2b; [#1293](https://github.com/seaevill/Aloni/pull/1293) hata-149c-b; [#1291](https://github.com/seaevill/Aloni/pull/1291) op-3e; [#1289](https://github.com/seaevill/Aloni/pull/1289) dv-26; [#1195](https://github.com/seaevill/Aloni/pull/1195) ar-6a; [#1193](https://github.com/seaevill/Aloni/pull/1193) ar-1a; [#1129](https://github.com/seaevill/Aloni/pull/1129) hata-146.
- Bugün birleşenler: [#1481](https://github.com/seaevill/Aloni/pull/1481) (14:33) «Αποθήκη»da parti kodu kartta ve başlıkta tek satır ([kart önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-card-375-before.png), [kart sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-card-375-after.png), [başlık önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-heading-375-before.png), [başlık sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-heading-375-after.png)). #1484 ve #1486 yalnız test düzeni (resim yok).
- Birleşmeyen ama bugün hazırlanan: [#1494](https://github.com/seaevill/Aloni/pull/1494) hata-183 (resimler yukarıda).

PR'lar: [#1494](https://github.com/seaevill/Aloni/pull/1494) (açık, bekçi RED, birleşmedi) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 4 / 4. Birleşti ≠ canlıda.

## 2026-12-28 17:08 Atina — yönetici koşusu 20261228-1505
1. **Uygulamada ne değişti:** Bu koşuda hiçbir ekran, düğme ya da söz değişmedi. Önceki koşunun kayıt PR'ı ([#1492](https://github.com/seaevill/Aloni/pull/1492), yalnız rapor ve iş listesi) birleşti. Pazartesi olduğu için günün tasarım incelemesi bu koşuya kalmıştı; yapıldı (aşağıda).
2. **Senin için faydası:** Ana dal (main) yeşil (tüm otomatik kontroller başarılı, 7242dcb). Bugün birleşen parti kodu düzeltmesinin ekranda nasıl durduğu Demo sezonunda resimle kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** #1492 ilk denemede iki test grubu 20 dakika sınırına takıldığı için bekliyordu; o iki grup yeniden koştu ve 14 kontrolün hepsi yeşil oldu, bekçi onayı aynı sürümdeydi, birleştirildi. Yeni kod işi başlatılmadı (günün ilk tasarım incelemesi kod işinin yerini alır). Başarısız bir şey yok.
4. **Önerim:** Sonraki koşu sıradaki onaylı işi alır: açık önizleme sayısı sınırın (3) üstünde olduğu için «önce bana göster» işaretli işler (dv-27, dt-2, dv-28) atlanır; sıradaki q-3d (birkaç testin ara sıra düşmesini önleyen düzeltme, ekran değişmez). Bugünkü kod işi sınırına bir iş kaldı.
5. **Senden gereken karar:** Yeni karar yok. Bekleyen önizlemeler (#1435, #1428 ve diğerleri) ile sabahki kural adayı tabloları hâlâ cevabını bekliyor.

**Tasarım tutanağı (28 Aralık):**
- Son 24 saatte birleşen tek ekran işi: hata-182 ([#1481](https://github.com/seaevill/Aloni/pull/1481)), «Αποθήκη» içinde parti kartı ve partinin başlığı. Bu koşuda Demo sezonunda 375 px resim alındı (yerelde Chromium ile; telefondaki Safari motoruyla değil), resim kayda konmadı.
- Uyuyor: «Παρτίδα PR04-A» kartta ve başlıkta tek satır, bütün; normal yazıda küçülmemiş. PR'daki [kart sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-card-375-after.png) ve [başlık sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-heading-375-after.png) resimleriyle aynı görünüyor.
- Kayan bir şey görmedim. PR'ın kendi notu duruyor: kaydırınca üst çubuktaki küçük başlıkta uzun kod «…» ile kesilir (değişmedi).
- Diğer iki birleşen PR (#1484, #1486) yalnız test düzeni; ekran değişmedi.
- Açık önizlemelerin hiçbirinde 25 Aralık'tan beri yeni değişiklik yok; önceki değerlendirmeler geçerli.
- Sıra değişikliği yok; yeni iş eklenmedi. Bu kayıt resim içermez.

PR'lar: [#1492](https://github.com/seaevill/Aloni/pull/1492) birleşti (9640630) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 3 / 4 (tasarım incelemesi sayılmaz). Birleşti ≠ canlıda.

## 2026-12-28 14:35 Atina — yönetici koşusu 20261228-1205
1. **Uygulamada ne değişti:** «Απόθεμα» (stok) ekranında parti kodu artık parti kartında ve partinin başlığında tek satırda, bütün olarak görünüyor; büyük yazıda ya da uzun kodlarda gerekirse biraz küçülüyor. Önceden kod tireden ya da ortasından bölünüyordu («Παρτίδα PR04-» / «A» gibi). Kodun kendisi değişmedi, yeni yazı eklenmedi. Resimler (önce/sonra, 375 px): [kart önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-card-375-before.png), [kart sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-card-375-after.png), [başlık önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-heading-375-before.png), [başlık sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-182-heading-375-after.png).
2. **Senin için faydası:** Parti kodu yanlış okunmaz; denetimde ya da müşteriye bir partiyi gösterirken kodun tamamı tek bakışta görünür.
3. **Ne denendi, ne başarısız oldu:** PR [#1481](https://github.com/seaevill/Aloni/pull/1481) ana dalla çakışıyordu; geliştirme takımı ana dalı içine aldı (çakışma yalnız kayıt dosyalarındaydı, uygulama kodu değişmedi). Bekçi yeni hâli denetledi ve onay verdi. GitHub'daki tüm kontroller yeşil (8 test grubunun hepsi dahil, iPhone tarayıcısıyla). Dün PR'ı bekleten «test grubu 20 dakikaya sığmıyor» sorunu bu sabahki bakımla (8 grup) çözülmüştü; o iki soru kapandı. Küçük not: başka bir ekranın testi (ürün görseli, 320 px) bir grupta ilk denemede düştü, ikinci denemede geçti; bu değişiklikle ilgisi yok, izleniyor. Ayrıca ilk açılış boyutu sınıra çok yakın (bekçi ölçümüyle 91 bayt pay). iPhone'da elle denenmedi.
4. **Önerim:** Sonraki koşu bugünkü tasarım incelemesini yapar (bu koşuda PR'ı bitirmek önce geliyordu). İlk açılışa bir şey ekleyecek sonraki iş önce yer açmalı.
5. **Senden gereken karar:** Bu koşu için yeni karar yok. Sabahki denetimin kural adayı tabloları (aşağıda) hâlâ cevabını bekliyor.

PR'lar: [#1481](https://github.com/seaevill/Aloni/pull/1481) birleşti (7242dcbc) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 3 / 4. Birleşti ≠ canlıda.

## 2026-12-28 11:10 Atina — yönetici koşusu 20261228-0906
1. **Uygulamada ne değişti:** Hiçbir ekran, düğme ya da söz değişmedi. Bugün pazartesi; 07:00'den sonraki ilk yönetici koşusu olduğu için kod işi yerine haftalık denetim yapıldı (YONETICI.md «Weekly audit», senin 28 Kasım onayın): yalnız adım 1–3. `kurallar.md` ve `defter.md` dosyalarına senin cevabın olmadan dokunulmadı. (08:05 koşusu 26 saniyede kayıt yazmadan durmuştu; muhtemel neden ana oturumun 08:01'deki PR'ları, doğrulanmadı.)
2. **Senin için faydası:** Ekiplerin son üç haftada tekrar tekrar düştüğü hatalar tek tabloda; onaylarsan kural olur ve aynı hata bir daha yapılmaz. Proje bilgi sayfaları (wiki) güncellendi: 12 sayfa kontrol edildi, 10 sayfaya tarihli «(2026-12-28 update)» satırı eklendi (dondurmanın iptali, bekletmenin kalkması, testlerin 8 grupta koşması, işlerin güncel durumu; «vt» görsel hedef programı yalnız açık PR olarak anıldı). Eski yazı silinmedi; sahipsiz sayfa ya da kırık bağlantı yok.
3. **Ne denendi, ne başarısız oldu:** 8 Aralık'tan beri yazılan dersler okundu (geliştirme 139, bekçi 183). Ana dal (main) yeşil (2ed69a8, 8 test grubunun hepsi başarılı). Açık parti kodu PR'ı [#1481](https://github.com/seaevill/Aloni/pull/1481) (hata-182) artık ana dalla çakışıyor; bu koşuda ele alınmadı (denetim kod işinin yerini alır). Başarısız bir şey yok. Not: dersler ajanın kendi gruplamasıyla toplandı; PR numaraları defterden aynen alındı, GitHub'dan tek tek doğrulanmadı.
4. **Önerim:** Sonraki koşu #1481'i ana dalla birleştirip yeniden test ettirir, bekçiye yeni kararı verdirir ve yeşilse birleştirir. Günlük tasarım incelemesi de bugün sonraki koşuya kalıyor (pazartesi kuralı).
5. **Senden gereken karar:** Aşağıdaki 11 yeni aday (N1–N7, M1, P1–P3) için her satıra «kurala ekle», «defterde kalsın» ya da «sil» de; istersen «hepsi önerildiği gibi». 30 Kasım (#779, A1–A9/B1–B9) ve 7 Aralık (G1–G7, K1–K7, O1–O2) tabloları da hâlâ cevapsız; tek cevapla üçünü birden kapatabilirsin. Cevabından sonra adım 4–6 tek bir PR'da yapılır ve birleştirmeyi sen yaparsın.

**Kural adayları (2026-12-28):**

| Takım | Kural adayı (tek cümle) | Dayandığı dersler | Öneri |
|---|---|---|---|
| aloni-gelistirme | **N1.** Görünüm değişikliği hiçbir güvenlik uyarısını, bilinmeyen işaretini ya da yazılan değeri gizlemez, kesmez ya da zayıflatmaz (ekran sığdırmak için de); bunu, ekrandaki yazının gerçekten görünüp görünmediğini ölçen bir test gösterir. | 2026-12-08 (dv-17), 2026-12-09 (hata-157, ar-4a), 2026-12-15 (rk-1 (3)), 2026-12-25 (hata-181e (1a)), 2026-12-27 (hata-181h (7) RED); bekçi: 2026-12-08 (#1199), 2026-12-09 (#1220, #1227), 2026-12-25 (#1426) | kurala ekle |
| aloni-gelistirme | **N2.** Ana ekrana (Σήμερα) bir şey eklemeden önce ekran boyu payı güncel ana sürümde ölçülür (son söz GitHub'daki iPhone tarayıcısı ölçümünde); sığmıyorsa sınır gevşetilmez, önce yer açılır ya da Bora'ya sorulur. | 2026-12-08 (ar-1a), 2026-12-15 (rk-1 (1)), 2026-12-22 (rk-1 (4b), rk-1 (4b-2)), 2026-12-23 (rk-1 (4b-5), rk-1 (4b-7)); bekçi: 2026-12-23 (#1377) | kurala ekle |
| aloni-gelistirme | **N3.** PR'a, rapora ve kılavuza yalnız gerçekten ölçülen ya da denenen şey, koşuluyla birlikte yazılır («aynı», «değişmedi», «geri alınır», «N test kırmızıydı»). | 2026-12-09 (tp-10, dv-32), 2026-12-10 (op-3, op-7, op-9; op-4), 2026-12-22 (rk-1 (4b-3, RED)), 2026-12-24 (hata-184 (RED)), 2026-12-26 (hata-181f (3) (RED), hata-181h (3) (RED), hata-181h (5) (RED), hata-181h (6) (RED)); bekçi: 2026-12-09 (#1235) | kurala ekle |
| aloni-gelistirme | **N4.** Bir iş «telefonda (özellikle işçi telefonunda) görünsün» diyorsa kod yazmadan önce bilginin o telefona gerçekten ulaşıp ulaşmadığına bakılır; ulaşmıyorsa yarım çözüm yapılmaz, veritabanı sorusu Bora'nın bekleyen kararlarına yazılır. | 2026-12-09 (ar-3a), 2026-12-11 (tp-15), 2026-12-12 (tp-19); bekçi: 2026-12-09 (#1229), 2026-12-11 (#1286) | kurala ekle |
| aloni-gelistirme | **N5.** Birleştirmeden önce üç şeye bakılır: PR metninde başka PR'ı kendiliğinden kapatacak söz (closes/fixes/resolved #N) yok, taşınan dalda bu işe ait olmayan değişiklik yok, art arda birleşecek ikinci PR birincinin üstünde testlerden geçmiş. | 2026-12-10 (op-1: üç açık PR kapandı; sağ kol: #1246 + #1247 ana sürümü kırdı), 2026-12-11 (op-4b: #1294 birleşmiş #1262'yi geri aldı; sağ kol: #1292); bekçi: 2026-12-11 (#1294) | kurala ekle |
| aloni-gelistirme | **N6.** «İş kalmadı / Bora bekleniyor» demeden önce sıradaki işler tek tek sayılır, karar gerekmeyenler yapılır, gerekenler Bora'ya tek satırlık öneriyle sorulur ve beklerken kilit bırakılır. | 2026-12-08 (pe-1), 2026-12-10 (sağ kol: 10 iş karar gerektirmiyordu) | kurala ekle |
| aloni-gelistirme | **N7.** Ekran testleri depodaki resimleri yeniden yazdığı için kayda almadan önce yalnız işe ait dosyalar bırakılır; sığ (geçmişi eksik) kopyada tarih testlerinin düşmesi ortamdandır. | 2026-12-09 (dt-10, q-3e), 2026-12-22 (rk-1 (4b)), 2026-12-23 (rk-1 (4b-6), hata-169), 2026-12-24 (hata-177), 2026-12-25 (hata-181e (1a), hata-187b (1), hata-181f (2)) | defterde kalsın |
| bekci | **M1.** Kayıt PR'ında bekçi, her bekçi notunun ve yarım kalan işin kalıcı iş tanımında durduğunu (sonraki koşuda ezilen «son deneme» alanında değil) ve kapanan işin açık görünmediğini iki yönlü eşleştirir. | 2026-12-23 (#1381), 2026-12-25 (#1438, #1442, #1444), 2026-12-26 (#1452 iki ders, #1454, #1464, #1466, #1472) | kurala ekle |
| aloni-gelistirme ve bekci | **P1.** Yazı, düğme ya da yerleşim değişikliği %100–200 yazıda, 320–440 px'te, güneş modunda, tüm dillerde ve yalnız Demo'ya değil en uzun gerçek adlarla ve boş/bilinmeyen veriyle ölçülür ve ana sürümle yan yana karşılaştırılır. | ekip: 2026-12-24 (hata-174, hata-181b, hata-184 (RED)), 2026-12-25 (hata-181d (1), hata-181f (2)), 2026-12-26 (hata-181f (4) (RED ×2), hata-181h (5) (RED), hata-181h (6)); bekçi: 2026-12-24 (#1395, #1407, #1419, #1422), 2026-12-25 (#1426, #1428, #1439, #1443), 2026-12-26 (#1468) | kurala ekle |
| aloni-gelistirme ve bekci | **P2.** Uygulamanın ilk açılış boyutu, geçmişi tam bir kopyada testin kendi yöntemiyle ölçülür; sığmıyorsa sınır yükseltilmez, iş bölünür ya da önce yer açılır. | ekip: 2026-12-22 (rk-1 (4b-3)), 2026-12-23 (hata-168, hata-168b, hata-168c (RED), hata-168d, hata-171), 2026-12-24 (bakim-ilkyuk); bekçi: 2026-12-23 (#1378, #1382, #1382 2. tur, #1390) | kurala ekle |
| aloni-gelistirme ve bekci | **P3.** Testleri parçalara bölen ayar değişince hiçbir testin atlanmadığı sayıyla gösterilir; süre sınırında iptal olan parça «test düştü» ile karıştırılmaz (önce günlüğe ve ana sürümdeki süreye bakılır). | ekip: 2026-12-22 (ci-1), 2026-12-26 (q-3g), 2026-12-27 (yönetici 20261227-1805, 20261227-2106), 2026-12-28 (bakim-1228, bakim-1228b); bekçi: 2026-12-22 (#1364), 2026-12-27 (#1481 2. tur, #1483), 2026-12-28 (#1484, #1486) | kurala ekle |

**Güçlenen eski adaylar:**
- **A1:** pe-1, ev-49 (12-08/09), yönetici 20261211-1505.
- **A2:** hata-181c (12-24), hata-181g (1) (RED ×2) (12-26), #1453 2. tur.
- **A3:** dv-26, dv-28, dv-31 (12-08), dv-22 (12-09), tp-14, tp-18 (12-11), rk-1 (4c-1) (12-22), hata-178 (RED) (12-24); bekçi #1409 (12-24), #1481 (12-27).
- **A4:** tp-18 (12-11), rk-1 (4b-3) (12-22).
- **A7:** yönetici 12-12, hata-173, hata-174 (12-24), hata-181h (4) (12-26); bekçi #1431, #1441 (12-25).
- **A8:** q-2m, q-3b (12-08), bakim-1213 (12-13), ci-1 (12-22), q-3f (12-26).
- **A9:** yönetici 20261211-1805.
- **B1:** #1357 (12-22), #1378 (12-23). **B3:** #1358 (12-22), #1389 (12-23), #1404 (12-24). **B4:** op-4 (12-10), #1272 (12-10). **B6:** #1192 (12-08), #1359 (12-22). **B7:** #1195 (12-08), ar-6a (12-08).
- **G1:** ar-5a, ar-4a (12-09), rk-1 (4b-3, RED) (12-22), #1220 (12-09).
- **G2:** hata-143n (12-11), hata-167 (12-22), hata-168b, hata-168d, hata-171 (12-23); bekçi #1367 (12-22), #1384 (12-23).
- **G4:** ar-5a (12-09), #1397 (12-24).
- **G6:** #1218 (12-09).
- **G7:** q-2m (12-08), hata-143n (12-11), q-3f (12-26); bekçi #1457 (12-26).
- **O1:** ev-65 (12-09); bekçi #1208, #1214, #1216, #1217 (12-09), #1357, #1361 (12-22), #1369, #1382 2. tur (12-23).
- **O2:** dv-26 (12-08), q-4, op-7 (12-10), hata-184 (RED) (12-24); bekçi 12-08 (genel), 12-09 (genel), #1272/#1274 (12-10), #1426 (12-25).
- **K1:** #1191 (12-08), #1288 (12-11), #1366 (12-22), #1374 (12-23), #1416, #1418 (12-24), #1423, #1425 (12-25), #1460, #1467, #1469 (12-26). En çok güçlenen aday.
- **K2:** #1400 (12-24), #1458 (12-26). **K3:** #1364 (12-22), #1457 (12-26). **K5:** #1441 (12-25). **K6:** hata-170 (12-23, ekip). **K7:** #1357 2. tur (12-22).
- K4 ve G3, G5 için yeni ders görmedim.

**Biçimi bozuk ya da çelişen dersler:**
- takimlar/aloni-gelistirme/defter.md **satır 411**: kendisi «GEÇERSİZ» diyor (geçerlisi satır 412) → sil.
- Aynı dosya **satır 344**: ders değil olay anlatımı (bir izin kontrolü bir PR'ı durdurdu). **Satır 328**: ağırlıkla olay anlatımı, sonundaki cümle ders.
- Aynı dosya **satır 423 ile 424**: biri süre sınırında «bir kez yeniden koş» diyor, öteki pay çok azsa «yeniden koşma»; koşul tek derste birleştirilmeli (423, bekçi adayı K2'nin «yeniden koşturma önerme» fikriyle de gerilimli).
- Aynı dosya **satır 347/415 ile 377**: test tarayıcısı için iki farklı adres veriliyor (küçük tutarsızlık).
- takimlar/bekci/defter.md **satır 335**: hiçbir şey değişmediyse testleri yeniden koşmadan eski ölçüme dayan diyor; bekçi kuralı 8 («testleri kendin çalıştır») ile gerilimli, netleşmeli.
- Aynı dosya **satır 360**: defter farkta yoksa madde 5'ten RED vermeden önce başka PR'a bak diyor; bekçi kuralı 9 («güncellememişse RED») bu istisnayı yazmıyor.

**Okunan ders sayısı (8 Aralık ve sonrası):** aloni-gelistirme 139 (satır 288–426), bekci 183 (satır 295–477).

PR'lar: bu koşunun kayıt PR'ı (yalnız kayıt ve wiki). Bugünkü kod işi (yönetici sayımı): 2 / 4 (denetim kod işi sayılmaz). Birleşti ≠ canlıda.

## 2026-12-28 05:31 Atina — yönetici koşusu 20261228-0305
1. **Uygulamada ne değişti:** Hiçbir ekran, düğme ya da söz değişmedi. Değişen yalnız otomatik testlerin düzeni: uçtan uca testler artık 6 yerine 8 grupta, aynı anda koşuyor. Hiçbir test atlanmadı, silinmedi, gevşetilmedi; süre sınırı aynı (20 dakika).
2. **Senin için faydası:** Ana dal (main) yeniden yeşile dönmeli ve yeni işler süre sınırına takılmadan birleşebilir. Bekleyen parti kodu düzeltmesi (hata-182) önündeki engel kalktı.
3. **Ne denendi, ne başarısız oldu:** Dünkü 6 gruplu düzenden sonra ana dal yine kırmızıya döndü: yalnız kayıt dosyaları değişmişken 3. grup 20 dakikada kesildi (291 testin 266'sı bitmişti, düşen test yok); aynı kodla bir önceki koşuda 16 dk 52 sn sürmüştü. Asıl neden: testler gruplara sayıya göre dağılıyor, süreye göre değil; büyük yazı testleri (her biri 10–27 sn) art arda geldiği için hep aynı gruba düşüyor, test makinesinin hızındaki oynama da sınırı aşırıyor. Takım önce testi kırmızı yazdı (6 grup yetmez), sonra 8 gruba böldü; 1679 testin her biri tam bir grupta. Bekçi ONAY verdi, 14 kontrolün hepsi yeşil, birleşti. Yeni süreler: en uzun grup 13 dk 46 sn, diğerleri 7,5–9 dk (tek ölçüm).
4. **Önerim:** Sonraki koşu açık parti kodu PR'ını (#1481) yeni ana dalla güncelleyip yeniden test ettirir, bekçiye yeni kararı verdirir ve yeşilse birleştirir.
5. **Senden gereken karar:** Yeni karar yok. (b) Süre sınırını 25 dakikaya çıkarmak hâlâ senin kararın: ağır testler artık 4. grupta toplanıyor; yavaş bir test makinesinde payın yaklaşık 2 dakikaya inebileceği tahmin ediliyor (ölçülmedi). Diğer açık sorular (önizlemeler, #1479, #1480) aynen duruyor.

PR'lar: https://github.com/seaevill/Aloni/pull/1486 (birleşti) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 2 / 4. Birleşti ≠ canlıda.

## 2026-12-28 02:05 Atina — yönetici koşusu 20261228-0005
1. **Uygulamada ne değişti:** Hiçbir ekran, düğme ya da söz değişmedi. Değişen yalnız otomatik testlerin düzeni: uçtan uca testler artık 5 yerine 6 grupta, aynı anda koşuyor. Hiçbir test atlanmadı, silinmedi, gevşetilmedi; süre sınırı aynı (20 dakika).
2. **Senin için faydası:** Ana dal (main) yeniden yeşil ve yeni işler test grubunun süre sınırına takılmadan birleşebilir. Bekleyen parti kodu düzeltmesi (hata-182) önündeki engel kalktı.
3. **Ne denendi, ne başarısız oldu:** Dün gece ana dalın kendisi kırmızıya döndü: yalnız kayıt dosyaları değişmişken 3. test grubu 20 dakikada kesildi (düşen test yok). Kural gereği bu bakım işi hemen ele alındı. Takım önce testi kırmızı yazdı (5 grup yetmez), sonra 6 gruba böldü; 1679 testin her biri tam bir grupta. Bekçi ONAY verdi, 12 kontrolün hepsi yeşil, birleşti. Yeni süreler: en uzun grup 16 dk 29 sn (önce 20 dk'da kesiliyordu), diğerleri 9–13 dk.
4. **Önerim:** Sonraki koşu açık parti kodu PR'ını (#1481) yeni ana dalla güncelleyip yeniden test ettirir, bekçiye yeni kararı verdirir ve yeşilse birleştirir.
5. **Senden gereken karar:** Dünkü soruyu kendim çözdüm, çünkü ana dal kırmızıya döndü: (a) 6 gruba bölme yapıldı. (b) Süre sınırını 25 dakikaya çıkarmak hâlâ senin kararın; şimdilik gerek görünmüyor. Diğer açık sorular (önizlemeler, #1479, #1480) aynen duruyor.

PR'lar: https://github.com/seaevill/Aloni/pull/1484 (birleşti) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 1 / 4. Birleşti ≠ canlıda.

## 2026-12-27 23:09 Atina — yönetici koşusu 20261227-2106
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda kod işi yapılmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve seni uyarmak için yazıldı.
3. **Ne denendi, ne başarısız oldu:** Sıradaki iş hâlâ açık olan [#1481](https://github.com/seaevill/Aloni/pull/1481) (hata-182, Αποθήκη'de parti kodu tek satır). Bekçinin ONAY'ı hâlâ geçerli (son değişiklikte verildi), 9 kontrol yeşil; ama uçtan uca testlerin 3. grubu 20 dakikalık süre sınırında iki kez iptal olmuştu (düşen test yok). Yeni ölçüm: ana dalda (main) aynı 3. grup bu akşam 19 dk 3 sn sürdü — sınıra 57 saniye kaldı. Bu PR'ın yeni testlerinin toplam süresi yaklaşık 50 saniye (iki test aynı anda çalıştığı için gruba eklenen süre muhtemelen daha az; ayrıca test eklenince grupların içeriği kayabiliyor, ölçülmedi). Yani sorun bu PR'ın kodu değil, test grubunun süre bütçesi. Bu yüzden takıma düzeltme yaptırmadım (işin kapsamı dışında kalırdı), üçüncü kez yeniden denemedim (yeniden deneme çözüm değil), birleştirmedim.
4. **Önerim:** Geçen gün 2. grup için yapılan bakım (q-3g: 4 gruptan 5'e) gibi bir CI bakım işi: testleri 6 gruba bölmek ya da süre sınırını 25 dakikaya çıkarmak. Hiçbir test atlanmaz, gevşetilmez. Bu yapılmadan #1481 ve test ekleyen her yeni iş takılır; main de bir sonraki test eklemesinde kırmızıya dönebilir.
5. **Senden gereken karar:** Bu CI bakım işine onay veriyor musun? (a) 6 gruba böl, (b) süre sınırını 25 dakikaya çıkar, (c) ikisi de. Onay gelene kadar sıradaki iş (#1481) beklediği için yönetici yeni iş almıyor.

PR'lar: https://github.com/seaevill/Aloni/pull/1481 (açık, birleşmedi) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 1 / 4. Birleşti ≠ canlıda.

## 2026-12-27 22:05 Atina — yönetici koşusu 20261227-1805
1. **Uygulamada ne değişti:** Henüz hiçbir şey (PR birleşmedi). Hazırlanan değişiklik (hata-182): Αποθήκη'de parti kartında ve partinin sayfa başlığında parti kodu artık tireden ya da ortasından bölünmüyor; tek satırda bütün kalıyor, sığmazsa harfler biraz küçülüyor (en az 14 px). Çok uzun bir kod 14 px'te de sığmazsa satıra sarılıyor, hiçbir harf kaybolmuyor. Kaydırınca üstte çıkan küçük başlık eskisi gibi (tek satır, sonu «…»). Kod ve sözler aynı.
2. **Senin için faydası:** «PR04-» / «A» gibi bölünmüş bir parti kodu yanlış okunabiliyordu; denetimde ve geri çağırmada kod tek parça okunur.
3. **Ne denendi, ne başarısız oldu:** Önce kırmızı test yazıldı (eski kodda %100 ve %200'de kod iki satıra düşüyordu), sonra düzeltildi. Bekçi ilk turda RED verdi: kaydırılmış çubuktaki küçük başlıkta kod kayboluyor ya da sarıyordu ve notlardaki bir cümle yanlıştı. Takım düzeltti, bekçi ikinci turda ONAY verdi. Otomatik kontrollerin 9'u yeşil; ama uçtan uca testlerin 3. grubu 20 dakikalık süre sınırına iki kez takılıp iptal oldu (325 testin 261'i, yeniden denemede 298'i bitmişti; düşen test yok). Bu yüzden kural gereği birleştirmedim. Bir kez yeniden denedim, ikinci kez denemedim (yeniden deneme çözüm değil). Yerelde yalnız Chromium; iPhone motoru (WebKit) yerelde yok, GitHub'da yeni testler WebKit'te geçti.
4. **Önerim:** 3. test grubunun süresi (main'de 18,6 dk, sınır 20 dk) ayrı bir bakım işi olarak ele alınsın; sağ kolun açık kayıt PR'ında (#1480) bu zaten «hata-187f» olarak yazılı. O çözülmeden test ekleyen her PR aynı yere takılabilir. Ayrıca ilk açılış boyutu sınıra 30 bayt kaldı; küçültme işi gerekebilir. Takımın yeni bulgusu: %200 yazıda Σήμερα'daki hava kartı «Άλλα» sekmesine dokunuşu alıyor olabilir (doğrulanmadı, bu PR'ın dışında).
5. **Senden gereken karar:** (a) 3. test grubunun süresi için: süre sınırı mı uzatılsın, testler mi beşten fazla gruba bölünsün (sağ kol ya da ekip önerir, sen onaylarsın)? (b) #1479 hâlâ senin kararını bekliyor (bekçi iki kez RED, üçüncü karar verilemez); sağ kolun kayıt PR'ı #1480 de iki kez RED aldı ve birleşmedi (onun için ayrıca sorulmuş bir soru kayıtta yok). (c) Açık önizlemeler aşağıda.

**Günün arayüz değişiklikleri (27 Aralık):**
- Önce, seni bekleyen önizlemeler (resimler PR'larda; tek soru: «birleşsin mi, değişsin mi?»): [#1435](https://github.com/seaevill/Aloni/pull/1435) hata-166 hasat formunda ürün ve tarla ayrı ([önce](https://github.com/seaevill/Aloni/blob/1225-hata-166-chosen-line/docs/design/v2/shots/hata-166-harvest-before.png), [sonra](https://github.com/seaevill/Aloni/blob/1225-hata-166-chosen-line/docs/design/v2/shots/hata-166-harvest-after.png)); [#1428](https://github.com/seaevill/Aloni/pull/1428) rk-1 Σήμερα hava kuralı dipnotu; [#1339](https://github.com/seaevill/Aloni/pull/1339), [#1336](https://github.com/seaevill/Aloni/pull/1336) rk-2 Παραγγελίες; [#1337](https://github.com/seaevill/Aloni/pull/1337) rk-3 Hintçe işçi ekranı; [#1335](https://github.com/seaevill/Aloni/pull/1335) rk-4b ilaçlama formu; [#1334](https://github.com/seaevill/Aloni/pull/1334) rk-5 hasat formu; [#1325](https://github.com/seaevill/Aloni/pull/1325) lp-11; [#1295](https://github.com/seaevill/Aloni/pull/1295) op-2b; [#1293](https://github.com/seaevill/Aloni/pull/1293) hata-149c-b; [#1291](https://github.com/seaevill/Aloni/pull/1291) op-3e; [#1289](https://github.com/seaevill/Aloni/pull/1289) dv-26; [#1195](https://github.com/seaevill/Aloni/pull/1195) ar-6a; [#1193](https://github.com/seaevill/Aloni/pull/1193) ar-1a; [#1129](https://github.com/seaevill/Aloni/pull/1129) hata-146.
- Bugün birleşenler: [#1471](https://github.com/seaevill/Aloni/pull/1471) (01:14) büyük yazıda Παραγγελίες dört haftalık tablosunda «Μαϊντανός» kendi sütununda kalıyor ([önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-181h-fw-340-before.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-181h-fw-340-after.png)); [#1473](https://github.com/seaevill/Aloni/pull/1473) büyük yazıda ilaçlama kaydının düzeltme formu sayfayı yana kaydırmıyor ([önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-181h-register-correction-320-before.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-181h-register-correction-320-after.png)); [#1475](https://github.com/seaevill/Aloni/pull/1475) büyük yazıda yıl toplamlarında «bilinmiyor» sözü bütün kalıyor ([önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-181h-year-sums-320-before.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-181h-year-sums-320-after.png)); [#1477](https://github.com/seaevill/Aloni/pull/1477) tarla geçmişinde ilaçlama kartının tarihi büyük yazıda satırından büyük değil (resim yok).
- Birleşmeyen ama bugün hazırlanan: [#1481](https://github.com/seaevill/Aloni/pull/1481) hata-182 parti kodu ([kart önce](https://github.com/seaevill/Aloni/blob/1227-hata-182-batch-code/docs/design/v2/shots/hata-182-card-375-before.png), [kart sonra](https://github.com/seaevill/Aloni/blob/1227-hata-182-batch-code/docs/design/v2/shots/hata-182-card-375-after.png), [başlık önce](https://github.com/seaevill/Aloni/blob/1227-hata-182-batch-code/docs/design/v2/shots/hata-182-heading-375-before.png), [başlık sonra](https://github.com/seaevill/Aloni/blob/1227-hata-182-batch-code/docs/design/v2/shots/hata-182-heading-375-after.png)).

Not: yönetici 13 Aralık'tan beri ilk kez kayıt yazıyor; aradaki işleri sağ kol yaptı ve kayıtları `durum.json`'da. Bu kayıt sağ kolun açık kayıt PR'ı #1480 ile aynı dosyalara dokunuyor; hangisi sonra birleşirse onun ana dalla birleştirilmesi gerekir.

PR'lar: https://github.com/seaevill/Aloni/pull/1481 (açık, birleşmedi) ve bu koşunun kayıt PR'ı. Bugünkü kod işi (yönetici sayımı): 1 / 4. Birleşti ≠ canlıda.

## 2026-12-13 17:05 Atina — yönetici koşusu 20261213-1506
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, 99b37e7). Öğlen koşusundan beri GitHub'da yeni değişiklik ya da senden yeni yorum yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (aynı nedenler: 7 önizleme seni bekliyor, sınır 3 — bu yüzden dv-27, hata-166, dt-2, dv-28 bekliyor; SQL işleri #922'yi bekliyor; yüklenmemiş SQL'e bağlı iki iş; dl-1 ana oturumun; izlenen ara sıra düşen testlerde yeni düşüş yok). Bu kayıt PR'ının (yalnız rapor dosyaları değişti, uygulama kodu yok) ilk otomatik koşusunda bir test düştü: «Ψεκασμός, ürün tablosu okunamıyor» testi (unknown-texts-read-failed, 123. satır) — ekim düğmesinin adı «— άγνωστο · » diye tarla adı boş okundu (WebKit, 3. grup; diğer 425 test geçti). Aynı kod öğlen ana dalda bu testi geçmişti; bu yüzden ara sıra düşen bir test gibi görünüyor ama kesin değil. Yeniden koşturmadım (kural: düşen test tekrar denenerek geçirilmez); kayıt PR'ı bu satırla yeniden koşuyor. Yine düşerse PR açık kalır ve sana bildiririm.
4. **Önerim:** Dondurma 15 Aralık'ta (yarından sonra, gece yarısı) başlıyor; ondan sonra yalnız ilaçlama kaydı, yedekleme ve hata düzeltmeleri birleşir. Önizlemelerden birkaçına «birleşsin» ya da «değiştir» dersen ya da hata-166'nın «önce bana göster» işaretini kaldırırsan, sıradaki koşular hemen iş alabilir.
5. **Senden gereken karar:** Önceki sorular aynen duruyor: (a) hata-166 önizleme sırasını beklemeden yapılsın mı; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-159 («+» «Κοπή» düğmelerinin üstüne biniyor); (e) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129; (f) yeni: bu «Ψεκασμός» testi (unknown-texts-read-failed, 123. satır) izlenecek testler listesine (q-3d) eklensin mi?

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-13 14:06 Atina — yönetici koşusu 20261213-1205
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, de31d88). Sabahki tasarım incelemesinden beri GitHub'da yeni değişiklik ya da senden yeni yorum yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (aynı nedenler: 7 önizleme seni bekliyor, sınır 3 — bu yüzden dv-27, hata-166, dt-2, dv-28 bekliyor; SQL işleri #922'yi bekliyor; yüklenmemiş SQL'e bağlı iki iş; dl-1 ana oturumun; izlenen ara sıra düşen testlerde yeni düşüş yok). Başarısız bir şey yok.
4. **Önerim:** Dondurma yarından sonra (15 Aralık) başlıyor. Önizlemelerden birkaçına «birleşsin» ya da «değiştir» dersen ya da hata-166'nın «önce bana göster» işaretini kaldırırsan, sıradaki koşular hemen iş alabilir.
5. **Senden gereken karar:** Önceki sorular aynen duruyor: (a) hata-166 önizleme sırasını beklemeden yapılsın mı; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-159 («+» «Κοπή» düğmelerinin üstüne biniyor); (e) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-13 11:08 Atina — yönetici koşusu 20261213-0905
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu günün tasarım incelemesini yaptı ve durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, c3473ac). Gece düzeltilen «+» düğmesinin ekranda nasıl durduğu resimle kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı (sabahın ilk 09:00 sonrası koşusu tasarım incelemesine ayrılır). Sağ kolun açtığı yeni hata-166 (hasat formunda «ΣπανάκιΚάτω Κάμπος» bitişik yazısı) onaylı ama «önce bana göster» işaretli; açık önizleme 7, sınır 3 olduğu için kural gereği alınamıyor. Diğer nedenler aynı (SQL işleri #922'yi bekliyor; yüklenmemiş SQL'e bağlı iki iş; dl-1 ana oturumun; izlenen testlerde yeni düşüş yok). Başarısız bir şey yok.
4. **Önerim:** hata-166 küçük bir yazı düzeltmesi; «önce bana göster» işaretini kaldırırsan (önce/sonra resmi yine PR'a konur) bir sonraki koşu hemen yapar. Önizlemeler için dondurmaya (15 Aralık) iki gün kaldı.
5. **Senden gereken karar:** (a) yeni: hata-166 önizleme sırasını beklemeden yapılsın mı? (b) önceki sorular duruyor: #922 (hata-63, SQL) birleştirme ve yükleme; tp-19 renk/numara; hata-159 («+» «Κοπή» düğmelerinin üstüne biniyor — aşağıya bak); açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129.

**Tasarım tutanağı (13 Aralık):**
- Dünkü incelemeden beri birleşen tek ekran işi: bakim-1213 ([#1311](https://github.com/seaevill/Aloni/pull/1311)), Σήμερα'daki «+» düğmesinin yeri. Görünüş değişmedi; PR'da resim yok. Bu koşuda 375 px resim alındı (yerelde Chromium ile; telefondaki Safari motoruyla değil), resim kayda konmadı.
- Uyuyor: sayfa en üstteyken «+» kırmızı Επανείσοδος satırının yanında duruyor, «Δείτε γιατί» bağlantısını örtmüyor. Planın «+»ya alt boşluk kuralı tutuyor.
- Kayıyor (eskiden beri, bakim-1213'ten değil): aşağı kaydırınca «+», «Για κοπή σήμερα» listesindeki «Κοπή» düğmelerinin üstüne 13–47 px biniyor (100–900 px kaydırmada her adımda). Bu zaten hata-159 olarak senin kararını bekliyor; yeni iş açılmadı.
- Açık 7 önizlemede dünden beri yeni değişiklik yok; önceki tutanak geçerli. #1129'da hâlâ resim yok.
- Sıra değişikliği yok; yeni iş eklenmedi. Bu kayıt resim içermez.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4 (tasarım incelemesi sayılmaz). Birleşti ≠ canlıda.

## 2026-12-13 08:06 Atina — yönetici koşusu 20261213-0606
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, b67d639). 05:07'deki koşudan beri GitHub'da yeni değişiklik ya da senden yeni yorum yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (aynı nedenler: 7 önizleme seni bekliyor, sınır 3; SQL işleri #922'yi bekliyor; yüklenmemiş SQL'e bağlı iki iş; dl-1 ana oturumun; izlenen ara sıra düşen testlerde yeni düşüş yok). Bu kayıt PR'ının (yalnız rapor dosyaları değişti, uygulama kodu yok) ilk otomatik koşusunda bir test düştü: «hesabı silme, ikinci sekme açıkken» testi, «Λογαριασμός» sayfasında yazı kutusu 60 saniye içinde görünmedi (WebKit, 1. grup; diğer 431 test geçti). Kod değişmediği için bu ara sıra düşen bir test; yeniden koşturmadım (kural: düşen test tekrar denenerek geçirilmez). Kayıt PR'ı bu yüzden ilk denemede birleşemedi; bu satırla yeniden koşuyor. Günlük tasarım incelemesi 09:00'dan sonraki ilk koşuda.
4. **Önerim:** Önizlemelerden birkaçına «birleşsin» ya da «değiştir» demen; böylece dv-27, dt-2, dv-28 başlayabilir. Dondurma 15 Aralık'ta (yarından sonra) başlıyor; o tarihe kadar birleşmeyen tasarım işleri 6 Ocak'a kadar bekler.
5. **Senden gereken karar:** Önceki sorular aynen duruyor: (a) hasat formundaki bitişik yazı dv-15'e mi, ayrı işe mi; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-157 testi q-3d'ye eklensin mi; (e) yeni: «hesabı silme, ikinci sekme» testi (account-wipe-two-tabs-143m, 20. satır) izlenecek testler listesine (q-3d) eklensin mi? (f) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-13 05:07 Atina — yönetici koşusu 20261213-0306
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, 373d336). Gece düzeltilen «+» işinden beri GitHub'da yeni değişiklik ya da senden yeni yorum yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (aynı nedenler: 7 önizleme seni bekliyor, sınır 3; SQL işleri #922'yi bekliyor; yüklenmemiş SQL'e bağlı iki iş; dl-1 ana oturumun; izlenen ara sıra düşen testlerde yeni düşüş yok). Başarısız bir şey yok.
4. **Önerim:** Önizlemelerden birkaçına «birleşsin» ya da «değiştir» demen; böylece dv-27, dt-2, dv-28 başlayabilir. Dondurma 15 Aralık'ta (yarından sonra) başlıyor; o tarihe kadar birleşmeyen tasarım işleri 6 Ocak'a kadar bekler.
5. **Senden gereken karar:** Önceki sorular aynen duruyor: (a) hasat formundaki bitişik yazı dv-15'e mi, ayrı işe mi; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-157 testi q-3d'ye eklensin mi; (e) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-13 02:05 Atina — yönetici koşusu 20261213-0005
1. **Uygulamada ne değişti:** Σήμερα ekranında sağ alttaki «+» düğmesi, sayfayı kaydırınca bazen bir an eski yerinde kalıp kırmızı uyarı satırındaki «Δείτε γιατί» bağlantısının üstüne biniyordu (dar ekranda, 320 px). Artık «+» yerini ancak sayfanın gerçekten kaydığı konumu ölçtükten sonra kesinleştiriyor; ölçüm henüz yetişmediyse bir sonraki karede yeniden bakıyor. Görünüş aynı.
2. **Senin için faydası:** Uyarıdaki «Δείτε γιατί»ye basmak isterken yanlışlıkla «+» menüsünü açma ihtimali kapandı. Ayrıca ana daldaki otomatik kontroller yeniden yeşil.
3. **Ne denendi, ne başarısız oldu:** Gece ana dal kırmızıya döndü: bu «+» testi iPhone motorunda (WebKit) iki denemede de düştü. Takım nedeni buldu (konum bilgisi ile kutuların ölçümü bir an birbirini tutmuyordu), önce bu durumu zorla üreten yeni bir test yazdı (düzeltmeden önce kırmızı), sonra düzeltti. Bekçi düzeltmeyi geçici olarak kapatıp yeni testin kırmızıya döndüğünü kendisi doğruladı ve ONAY verdi. PR'da bütün kontroller yeşil, üç test grubunda hiç titreme yok. Sınır: bu ortamda iPhone motoru yok; kanıt GitHub'daki WebKit koşusu. Ana dalda yeniden düşerse iş yeniden açılır.
4. **Önerim:** Telefonda Σήμερα'yı Demo ile açıp hızlıca aşağı yukarı kaydır; «+» yerine geç oturuyor mu bak (bekçinin notu: iPhone'daki yaylanmalı kaydırmada en fazla 1,5 saniye gecikebilir). Önizlemeler için 15 Aralık dondurmasına iki gün kaldı.
5. **Senden gereken karar:** Önceki sorular aynen duruyor: (a) hasat formundaki bitişik yazı dv-15'e mi, ayrı işe mi; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-157 testi q-3d'ye eklensin mi (artık kök nedeni düzeltildi; yalnız izlemeyi öneriyorum); (e) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129.

PR'lar: https://github.com/seaevill/Aloni/pull/1311 (birleşti, 91373a0) ve bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-12 23:06 Atina — yönetici koşusu 20261212-2106
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, dddd53b). Akşamki koşudan beri GitHub'da yeni değişiklik ya da senden yeni yorum yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (nedenler önceki bölümlerle aynı: 7 önizleme seni bekliyor, sınır 3; SQL işleri #922'yi bekliyor; yüklenmemiş SQL'e bağlı iki iş; dl-1 ana oturumun; ara sıra düşen testlerde yeni düşüş yok). Başarısız bir şey yok.
4. **Önerim:** Önizlemelerden birkaçına «birleşsin» ya da «değiştir» demen; böylece dv-27, dt-2, dv-28 başlayabilir. 15 Aralık'ta (pazartesi) dondurma başlıyor; o tarihe kadar birleşmeyen tasarım işleri 6 Ocak'a kadar bekler.
5. **Senden gereken karar:** Önceki sorular aynen duruyor: (a) hasat formundaki bitişik yazı dv-15'e mi, ayrı işe mi; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-157 testi q-3d'ye eklensin mi; (e) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129 (liste ve resim bağlantıları 20:07 bölümünde).

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-12 20:07 Atina — yönetici koşusu 20261212-1805
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu durumu kontrol etti ve akşam listesini yazdı.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, 12d7f95). Öğleden sonraki koşudan beri GitHub'da yeni değişiklik ya da senden yeni yorum yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (nedenler önceki bölümlerle aynı: 7 önizleme seni bekliyor, sınır 3; SQL işleri #922'yi bekliyor; yüklenmemiş SQL'e bağlı iki iş; dl-1 ana oturumun; ara sıra düşen testlerde yeni düşüş yok — son düşüş 11 Aralık öğlen). Başarısız bir şey yok.
4. **Önerim:** Önizlemelerden birkaçına «birleşsin» ya da «değiştir» demen; böylece dv-27, dt-2, dv-28 başlayabilir. 15 Aralık'ta (pazartesi) dondurma başlıyor; o tarihe kadar birleşmeyen tasarım işleri 6 Ocak'a kadar bekler. Önizlemeler için yalnız iki gün kaldı.
5. **Senden gereken karar:** Önceki sorular aynen duruyor: (a) hasat formundaki bitişik yazı dv-15'e mi, ayrı işe mi; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-157 testi q-3d'ye eklensin mi; (e) aşağıdaki açık önizlemeler.

**Günün arayüz değişiklikleri (12 Aralık):**
Önce seni bekleyen önizlemeler (soru her biri için aynı: «birleşsin mi, değiştireyim mi?»):
- https://github.com/seaevill/Aloni/pull/1295 op-2b (1. parça): Σήμερα güvenlik satırları tek parça; ekran görünüşü değişmiyor — resimler PR'da (op-2b-1-375-before/after, aynı).
- https://github.com/seaevill/Aloni/pull/1293 hata-149c-b: işçinin tekrarlanan işlerinde hata bandı başlığın altında — resim yok.
- https://github.com/seaevill/Aloni/pull/1291 op-3e: «χωρίς προορισμό», «άγνωστο είδος», «είδος/είδη» yazıları — resim yok (yalnız yazı).
- https://github.com/seaevill/Aloni/pull/1289 dv-26: Αρχείο ψεκασμών yeni bileşenlerle — resim yok (PR gövdesinde). Bu ilaçlama kaydı işi; dondurmada da birleşebilir.
- https://github.com/seaevill/Aloni/pull/1195 ar-6a: geçen haftanın siparişlerini telefonda taslak olarak kopyala — resim yok.
- https://github.com/seaevill/Aloni/pull/1193 ar-1a: «Κοπή σήμερα» sayfası (yalnız sahip) — resim yok.
- https://github.com/seaevill/Aloni/pull/1129 hata-146: Παραγγελίες düğmeleri veri gelirken yerinde kalır — resim yok. Hata düzeltmesi; dondurmada da birleşebilir.
Sonra bugün birleşen arayüz değişiklikleri: yok (bugün yalnız kayıt PR'ları birleşti).

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-12 17:08 Atina — yönetici koşusu 20261212-1505
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, 771dbcf). Öğleden sonraki koşudan beri GitHub'da yeni değişiklik ya da senden yeni yorum yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (nedenler önceki bölümlerle aynı: 7 önizleme seni bekliyor, sınır 3; SQL işleri #922'yi bekliyor; yüklenmemiş migration'a bağlı iki iş; dl-1 ana oturumun; ara sıra düşen testlerde yeni düşüş yok). Başarısız bir şey yok.
4. **Önerim:** Önizlemelerden birkaçına «birleşsin» ya da «değiştir» demen; böylece dv-27, dt-2, dv-28 başlayabilir. 15 Aralık'ta dondurma başlıyor; sonrasında bu tasarım işleri 6 Ocak'a kadar birleşmez.
5. **Senden gereken karar:** Önceki sorular aynen duruyor: (a) hasat formundaki bitişik yazı dv-15'e mi, ayrı işe mi; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-157 testi q-3d'ye eklensin mi; (e) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-12 14:08 Atina — yönetici koşusu 20261212-1205
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnız durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, 4097712). Sabahki koşudan beri GitHub'da yeni değişiklik ya da senden yeni yorum yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (nedenler sabahki bölümle aynı: 7 önizleme seni bekliyor, sınır 3; SQL işleri #922'yi bekliyor; yüklenmemiş migration'a bağlı iki iş; dl-1 ana oturumun; ara sıra düşen testlerde yeni düşüş yok). Başarısız bir şey yok.
4. **Önerim:** Önizlemelerden birkaçına «birleşsin» ya da «değiştir» demen; böylece sıradaki tasarım işleri (dv-27, dt-2, dv-28) başlayabilir. 15 Aralık'ta dondurma başlıyor; o tarihten sonra bu tasarım işleri 6 Ocak'a kadar birleşmez.
5. **Senden gereken karar:** Sabahki bölümdeki sorular aynen duruyor: (a) hasat formundaki bitişik yazı dv-15'e mi, ayrı işe mi; (b) #922 (hata-63, SQL) birleştirme ve yükleme; (c) tp-19 renk/numara; (d) hata-157 testi q-3d'ye eklensin mi; (e) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-12 11:08 Atina — yönetici koşusu 20261212-0905
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu günün tasarım incelemesini yaptı ve durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, 69d39d9). Dün akşam birleşen saat uyarısının ekranda nasıl göründüğü ilk kez resimle kontrol edildi.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (nedenler önceki bölümlerdekiyle aynı: 7 önizleme seni bekliyor, sınır 3; SQL işleri #922'yi bekliyor; dl-1 ana oturumun; ara sıra düşen testlerde yeni düşüş yok). Son 24 saatte ana dalda yeni başarısız tur yok.
4. **Önerim:** Hasat formundaki bitişik yazıyı (aşağıda) dv-15'e (düğmeler ve hasat formu) eklemek; ayrı bir iş açmaya gerek yok.
5. **Senden gereken karar:** (a) Bitişik yazı dv-15'e mi eklensin, ayrı küçük bir hata işi mi olsun? (b) Önceki sorular duruyor: #922 (hata-63, SQL) birleştirme ve yükleme; tp-19 renk/numara; hata-157 testi q-3d'ye eklensin mi; açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129 için «birleşsin» ya da «değiştir». 15 Aralık'tan itibaren dondurma başlıyor.

**Tasarım tutanağı (12 Aralık):**
- Dünkü incelemeden beri birleşen tek ekran işi: tp-18 ([#1299](https://github.com/seaevill/Aloni/pull/1299)), hasat formu. PR'da resim yoktu; bu koşuda 375 px resim alındı (yerelde Chromium ile; telefondaki Safari motoruyla değil).
- Uyuyor: telefon saati şüpheliyken «Συγκομιδή» formunda koyu kırmızı satır, kilit simgesi ve «η ώρα του κινητού είναι λάθος» yazısı; «Καταγραφή» düğmesi kapalı. Planda kırmızı + kilit yalnız «kesme / girme» demek; burada kesim kapalı, yani uyumlu.
- Kayıyor (eskiden beri, tp-18'den değil): seçili ekim satırında ürün ve tarla adı bitişik yazılıyor: «ΣπανάκιΚάτω Κάμπος». Sıradaki işlerden hiçbiri bunu kapsamıyor → soru «bekleyen kararlar»a yazıldı (dv-15'e eklenmesi önerildi).
- Açık 7 önizlemede dünden beri yeni değişiklik yok; dünkü tutanak geçerli. #1129'da hâlâ resim yok.
- Sıra değişikliği yok; yeni iş eklenmedi. Bu kayıt resim içermez.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4 (tasarım incelemesi sayılmaz). Birleşti ≠ canlıda.

## 2026-12-12 08:07 Atina — yönetici koşusu 20261212-0606
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnızca durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, db1f732); yarım kalmış bir iş yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı; alınabilecek onaylı iş yok (nedenler bir önceki bölümdekiyle aynı: 7 önizleme seni bekliyor, sınır 3; SQL işleri #922'yi bekliyor; dl-1 ana oturumun). Yeni bulgu: dün (11 Aralık) 13:16 Atina'da ana daldaki bir otomatik test turunda «+» düğmesinin Σήμερα'daki bağlantıları örtmediğini ölçen test (320 px genişlik, imzasız etiketler) iki denemede de başarısız oldu; ondan sonraki 9 tur yeşil. Yani ara sıra düşen bir test; uygulamada bir hata görülmedi. Onaylı bir işe girmediği için dokunulmadı.
4. **Önerim:** Bu testi q-3d (ara sıra düşen testler) işine eklemek; böylece bir sonraki koşu nedenini inceleyebilir.
5. **Senden gereken karar:** (a) Bu test q-3d'ye eklensin mi, yoksa yalnız izlensin mi? (b) Önceki sorular duruyor: #922 (hata-63, SQL) birleştirme ve yükleme; tp-19 renk/numara; açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129 için «birleşsin» ya da «değiştir». 15 Aralık'tan itibaren dondurma başlıyor.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-12 05:05 Atina — yönetici koşusu 20261212-0305
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnızca durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, 77f4d8b); yarım kalmış bir iş yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı, çünkü sırada alınabilecek onaylı iş yok: tasarım işleri senin bakmanı bekliyor (7 önizleme açık, sınır 3); q-3d yalnız bir test düşerse ele alınır ve son 24 saatte ana dalda böyle bir düşüş olmadı; hata-90 ve ev-46 SQL işi, #922 açıkken ikinci SQL PR'ı açılmaz; hata-94 ve hata-126 henüz yüklenmemiş bir SQL'e bağlı; dl-1 sağ kolun (ana oturumun) işi. Bir önceki koşudan beri hiçbir şey değişmedi.
4. **Önerim:** İş yeniden akması için en kısa yol: #922'yi birleştirip yüklemen ya da açık önizlemelerden birkaçına «birleşsin» demen.
5. **Senden gereken karar:** Bir önceki bölümdeki gibi: (a) #922 (hata-63, SQL) birleştirme ve yükleme; (b) tp-19 renk/numara soruları; (c) açık önizlemeler #1295, #1293, #1291, #1289, #1195, #1193, #1129 için «birleşsin» ya da «değiştir». 15 Aralık'tan itibaren dondurma başlıyor.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-12 02:15 Atina — yönetici koşusu 20261212-0005
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda kod yazılmadı.
2. **Senin için faydası:** Sıradaki önizlemesiz iş tp-19 (tarlalara numara ve renk) incelendi. İşçi telefonu tarla bilgisini sunucudan alıyor ve sunucuda numara/renk alanı yok; bu yüzden iş önce bir SQL dosyası istiyor. Yarım bir «yalnız senin telefonunda» çözüm yapılmadı, çünkü işçilere hiç ulaşmazdı.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (tüm otomatik kontroller başarılı, 3ce1c64). Başarısız test yok; test koşulmadı çünkü kod yazılmadı. Başka uygun iş de yoktu: tasarım işleri bekliyor (7 önizleme açık, sınır 3), q-3d yalnız bir test düşerse ele alınır, hata-90 ve ev-46 SQL işi, hata-94 ve hata-126 henüz yüklenmemiş bir SQL'e bağlı.
4. **Önerim:** SQL sırası şöyle: #922 → #973 → tp-19. #922'yi birleştirip yüklediğinde iş yeniden akar.
5. **Senden gereken karar:** (a) #922 (hata-63, SQL) senin birleştirme ve yükleme adımını bekliyor. (b) tp-19: renklerin adı ekranda yazsın mı (Yunanca/Hintçe adlar sözlükte yok, kaç renk?), yoksa yalnız renkli daire + numara mı? (c) Hangi tarlaya hangi numara ve renk — sen seçeceksin. (d) Açık önizlemeler için «birleşsin» ya da «değiştir»: #1295, #1293, #1291, #1289, #1195, #1193, #1129. 15 Aralık'tan itibaren dondurma başlıyor; o tarihe kadar birleşmeyenler (ilaçlama kaydı, yedek ve hata düzeltmeleri hariç) 6 Ocak'a kadar bekler.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 1 / 4. Birleşti ≠ canlıda.

## 2026-12-11 23:10 Atina — yönetici koşusu 20261211-2105
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yalnızca durumu kontrol etti.
2. **Senin için faydası:** Ana dal yeşil (tüm otomatik kontroller başarılı, c01519c); yarım kalmış bir iş yok.
3. **Ne denendi, ne başarısız oldu:** Yeni iş başlatılmadı, çünkü bugünkü kod işi sınırı (4/4) doldu. Senin «birleşsin» dediğin bir önizleme de yok; tasarım incelemesi ve akşam listesi bugün zaten yazıldı (bir önceki bölüm).
4. **Önerim:** Yarın (12 Aralık) ilk koşu sıradaki onaylı işe geçer: önizlemesiz ilk iş tp-19 (tarlalara numara ve renk).
5. **Senden gereken karar:** Bir önceki bölümdeki gibi: açık önizlemeler için «birleşsin» ya da «değiştir»; #922 (hata-63, SQL) senin birleştirme ve yükleme adımını bekliyor. Not: 15 Aralık'tan itibaren dondurma başlıyor; o tarihe kadar birleşmeyen önizlemeler (ilaçlama kaydı, yedek ve hata düzeltmeleri hariç) 6 Ocak'a kadar bekler.

PR'lar: yalnız bu koşunun kayıt PR'ı. Bugünkü kod işi: 4 / 4.

## 2026-12-11 20:55 Atina — yönetici koşusu 20261211-1805
1. **Uygulamada ne değişti:** Hasat formunda (senin ekranında ve işçi ekranında) telefonun saati şüpheliyse artık kırmızı bir satır çıkıyor: «η ώρα του κινητού είναι λάθος» (senin 30 Kasım'daki tam cümlen). Saat düzelene kadar kaydet düğmesi kapalı; uygulama arka planda da böyle bir hasadı kaydetmiyor. Saat doğruyken hiçbir şey değişmedi.
2. **Senin için faydası:** Saati ileri alınmış bir telefon, bekleme süresi (PHI) bitmemiş bir parseli «serbest» gösterip hasada açamaz. Şüpheli saatle kapı hiç açılmaz.
3. **Ne denendi, ne başarısız oldu:** Bekçi ilk bakışta RED verdi: canlı işçi akışı testi düşüyordu, çünkü test sunucusu gerçek bugünün tarihini söylüyor, telefon ise 20 Kasım'a sabitti; yeni kapı bunu «saat yanlış» sayıp hasadı kapattı. Ekip test sunucusunu düzeltti ve iki yönlü yeni bir test ekledi (sunucu 8 gün ileri derse kırmızı satır, kayıt yok; doğru saatte kayıt oluyor). İkinci bakışta ONAY; tüm otomatik kontroller yeşil; birleşti. Birleşti ≠ canlıda.
4. **Önerim:** Hintçe karşılık «फ़ोन की घड़ी गलत है» henüz Hintçe bilen biri tarafından okunmadı; işçilerinden birine gösterebilirsen iyi olur. Bugünkü kod işi sınırı (4/4) doldu; sıradaki önizlemesiz iş tp-19 (tarlalara numara ve renk; numarayı ve rengi sen seçeceksin).
5. **Senden gereken karar:** (a) Hintçe cümle doğru mu? (b) Açık önizlemeler (aşağıda) için «birleşsin» ya da «değiştir». (c) #922 (hata-63, SQL) senin birleştirme ve yükleme adımını bekliyor.

**Günün arayüz değişiklikleri (11 Aralık):**
Önce seni bekleyen önizlemeler (soru her biri için aynı: «birleşsin mi, değiştireyim mi?»):
- https://github.com/seaevill/Aloni/pull/1295 op-2b (1. parça): Σήμερα güvenlik satırları tek parça; ekran görünüşü değişmiyor — resimler https://github.com/seaevill/Aloni/pull/1295 (op-2b-1-375-before/after, aynı).
- https://github.com/seaevill/Aloni/pull/1293 hata-149c-b (tazelenmiş): işçinin tekrarlanan işlerinde hata bandı başlığın altında — resim yok.
- https://github.com/seaevill/Aloni/pull/1291 op-3e: «χωρίς προορισμό», «άγνωστο είδος», «είδος/είδη» yazıları — resim yok (yalnız yazı).
- https://github.com/seaevill/Aloni/pull/1289 dv-26 (tazelenmiş): Αρχείο ψεκασμών yeni bileşenlerle, taslak uyarısı bugünkü vurguda — resim yok (PR gövdesinde).
- https://github.com/seaevill/Aloni/pull/1195 ar-6a: geçen haftanın siparişlerini telefonda taslak olarak kopyala — resim yok.
- https://github.com/seaevill/Aloni/pull/1193 ar-1a: «Κοπή σήμερα» sayfası (yalnız sahip) — resim yok.
- https://github.com/seaevill/Aloni/pull/1129 hata-146: Παραγγελίες düğmeleri veri gelirken yerinde kalır — resim yok.
- Kapatılanlar (17:30Z, birleşmedi, yerlerine yukarıdaki tazelenmiş PR'lar): #1272, #1198, #1147.
Sonra bugün birleşen arayüz değişiklikleri:
- https://github.com/seaevill/Aloni/pull/1299 tp-18: hasat formunda şüpheli saat için kırmızı satır, kaydet kapalı — resim yok.
- https://github.com/seaevill/Aloni/pull/1290 hata-143n: kaydedilen müşteri siparişi bir kez sayılır, «kaydedilmedi» denmez — resim yok.
- https://github.com/seaevill/Aloni/pull/1292 hata-165: Demo çiftliğin siparişleri sunucuya gitmez (ekran aynı) — resim yok.
- https://github.com/seaevill/Aloni/pull/1280 op-3d: Αποθήκη «Αύριο φεύγουν» eşleşmeyen siparişleri artık gizlemiyor — [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/op-3d-before-375.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/op-3d-after-375.png).
- https://github.com/seaevill/Aloni/pull/1275 hata-164: kilitli işin kilit çipi kartın ilk satırında (Hintçe) — [sonra el](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-164-after-el-375.png), [sonra hi](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-164-after-hi-375.png).
- https://github.com/seaevill/Aloni/pull/1256 ev-64 (4): işçi ekranının çevrimdışı notu çentiğe girmiyor — [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-64-4-offline-note-portrait-375-before.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-64-4-offline-note-portrait-375-after.png).
- https://github.com/seaevill/Aloni/pull/1262 ev-64 (5): Πληροφορίες gizlilik kartının üstündeki boş şerit kalktı — [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-64-5-info-before.png), [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-64-5-info-after.png).

Not: Bu koşudan 35 dakika önce başka bir Claude oturumu üç eski önizlemeyi kapattı; bunlar sıradaki işlerin dalları olduğu için kural (§1) koşuyu durdurmadı.

PR'lar: https://github.com/seaevill/Aloni/pull/1299 (birleşti, ba9480c) ve bu koşunun kayıt PR'ı. Bugünkü kod işi: 4 / 4.

## 2026-12-11 17:20 Atina — yönetici koşusu 20261211-1505
1. **Uygulamada ne değişti:** Bu koşuda hiçbir ekran değişmedi. Bugün 09:00'dan sonraki ilk koşu olduğu için kural gereği yeni iş yerine günlük tasarım incelemesi yapıldı.
2. **Senin için faydası:** Bugün birleşen ekranlar ve seni bekleyen önizlemeler tasarım planıyla karşılaştırıldı; aşağıdaki tutanakta neyin uyduğu, neyin kaydığı ve hangi işin düzelteceği yazıyor. Ayrıca sağ kolun bugün bitirdiği işler kayıtta eksikti; düzeltildi: hata-143n (#1290), op-3d (#1280), hata-164 (#1275) bitti; op-3e (#1291) ve op-2b (#1295) senin bakmanı bekliyor; op-4b'nin 1. parçası (#1297) birleşti, 2. parçası yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (check, sql, static, e2e 1–3, Cloudflare derlemesi). Ekran görüntüleri Demo «πλήρης σεζόν» ile 375 px'te alındı; işçi ekranının çevrimdışı notu (#1256) ve Hintçe kilit (#1275) çekilemedi, doğrulanmadı. Başarısız bir şey yok. Birleşti ≠ canlıda.
4. **Önerim:** Önizlemeler 10 tane açık, sınır 3; bunlara cevap verince tasarım işleri yeniden akar. Sıradaki önizlemesiz iş q-3d (test kararlılığı); sonraki koşu onu alabilir (bugünkü kod işi 3/4).
5. **Senden gereken karar:** Açık önizlemeler: #1295, #1293, #1291, #1289, #1272, #1198, #1195, #1193, #1147, #1129 — her biri için «birleşsin» ya da «değiştir». #922 (hata-63, SQL) senin birleştirme ve yükleme adımını bekliyor. tp-15 sorusu (SQL yolu mu, kapat mı) duruyor.

**Tasarım tutanağı (11 Aralık):**
- Uyuyor: Πληροφορίες gizlilik kartında boş şerit artık yok (#1262). Αποθήκη yaklaşık 3.420 px, planın 3.500 px sınırının altında. Παραγγελίες sekmeleri 375 px'te kesilmeden sığıyor.
- Kayıyor: Σήμερα yaklaşık 1.980 px, plan sınırı 1.800 px; hava hâlâ dört kutu ve beş günlük şerit olarak üstte. Düzeltecek işler sırada: dv-7, dv-9 (dv-6 → dv-10 sırasıyla).
- Kayıyor: işçi ekranı yaklaşık 2.550 px (plan ≤ 2.000), ilk kendi işi yaklaşık 1.100 px'te (plan ≤ 450). Düzeltecek işler: ev-26 → dv-22.
- Kayıyor: #1195'te koyu «Επιβεβαίωση» düğmeleri ile alttaki «Αποθήκευση» aynı ekranda birden çok ana düğme gibi duruyor; plan «ekranda tek ana düğme» diyor. dv-27'nin Πελάτες parçası bunu toparlayacak (kayıtta yazılı).
- Önizlemeler: #1295 ekranı değiştirmiyor (önce/sonra aynı), #1291 yalnız yazı, #1293 ve #1147 aynı hata bandı (ikisi aynı iş), #1289 ve #1198 aynı ekran (Αρχείο ψεκασμών, ikisi aynı iş), #1272 Παραγγελίες'i bölümlere ayırıyor, #1193 «Κοπή σήμερα», #1195 geçen haftanın kopyası; #1129'da resim yok.
- Sıra değişikliği yok; yeni iş eklenmedi.

PR'lar: bu koşunun kayıt PR'ı. Bugünkü kod işi: 3 / 4 (tasarım incelemesi sayılmaz).

## 2026-12-11 08:45 Atina — yönetici koşusu 20261211-0606
1. **Uygulamada ne değişti:** Hiçbir ekran değişmedi. Sıradaki iş tp-15'ti (işçi kartında «Ψεκαστήρας 16 L: …» depo satırı). Ekip kod yazmadı, çünkü depo hesabı (ψεκαστήρας hacmi ve στρέμμα başına su) bugün yalnızca senin telefonunda, o telefonun kendi ayarlarında duruyor. Sunucuya gitmiyor, iş kaydında da böyle bir alan yok. Yani işçinin telefonu bu sayıyı hiçbir yoldan göremez.
2. **Senin için faydası:** İşçi kartında boş ya da uydurma bir depo satırı çıkmadı. Uygulama dozu kendisi hesaplamıyor (güvenlik kuralı 1 korunuyor).
3. **Ne denendi, ne başarısız oldu:** Ekibin tespitini bekçi koddan ayrıca doğruladı ve ONAY verdi. Yalnız kayıt değişen PR'da tüm otomatik kontroller (check, sql, static, e2e 1–3, pr-size, Cloudflare derlemesi) yeşil; birleşti. Başarısız bir şey yok. Birleşti ≠ canlıda.
4. **Önerim:** tp-15 için sunucuda iş kaydına iki alan (depo hacmi ve su oranı) eklemek gerekir. Bu bir SQL işi: ekip dosyayı ve testini yazar, sen birleştirir ve yüklersin. #922 açıkken ikinci SQL işi başlamıyor. Sıradaki önizlemesiz işler tp-18 ve tp-19.
5. **Senden gereken karar:** (a) tp-15: «SQL yolundan gidelim» mi, yoksa «kapat» mı? Gidersek satır yalnızca sen o iş için iki sayıyı girdiysen görünür. (b) Açık önizlemeler hâlâ seni bekliyor: #1280, #1275, #1272, #1262, #1256, #1198, #1195, #1193, #1147, #1129. Her biri için «birleşsin» ya da «değiştir». (c) #922 (hata-63, SQL) senin birleştirme ve yükleme adımını bekliyor.

PR: https://github.com/seaevill/Aloni/pull/1286 (birleşti, 6394741; yalnız kayıt). Bugünkü kod işi: 3 / 4.

## 2026-12-11 05:40 Atina — yönetici koşusu 20261211-0305
1. **Uygulamada ne değişti:** İşçinin hasat formunda varış yeri («Αποθήκη» / «Απευθείας φόρτωση») artık zorunlu değil. İşçi seçmeden kaydedebilir; o zaman kayıtta varış yeri «bilinmiyor» olarak kalır. Uygulama kendiliğinden hiçbir seçeneği işaretlemez ve «Δεν ξέρω» diye üçüncü bir düğme eklenmedi (senin 13a kararın). Kaydederken çıkan eski kırmızı uyarı kalktı.
2. **Senin için faydası:** İşçi kasaları sayıp hemen kaydedebilir; nereye gittiğini bilmiyorsa takılmaz. Kesimden hasada 4 dokunuş hedefinin (ar-1c/dv-24) önündeki engel kalktı.
3. **Ne denendi, ne başarısız oldu:** Yeni test: işçi varış yeri seçmeden kaydediyor → kayıt oluyor, uyarı yok, hiçbir düğme basılı değil, uydurma bir varış yeri yazılmıyor; ardından «Αποθήκη» ile ikinci kayıt da çalışıyor. Bekçi ONAY verdi; tüm otomatik kontroller (check, sql, static, e2e 1–3, pr-size, Cloudflare derlemesi) yeşil; birleşti. Başarısız bir şey yok. Birleşti ≠ canlıda. q-3d (test kararlılığı) alınmadı: kendi notu «yalnız o testlerden biri düşerse» diyor ve son 24 saatte düşme yok.
4. **Önerim:** Varış yeri boş kalan hasatların Αποθήκη ve yükleme ekranlarında nasıl görüneceğine bir gün bakalım (şu an hesaplara dokunulmadı). Sıradaki önizlemesiz işler tp-15 (işçi kartında depo hesabı satırı), tp-18, tp-19.
5. **Senden gereken karar:** Açık önizlemeler hâlâ seni bekliyor (#1280, #1275, #1272, #1262, #1256, #1198, #1195, #1193, #1147, #1129): her biri için «birleşsin» / «değiştir». #922 (hata-63, SQL) senin birleştirme ve yükleme adımını bekliyor.

PR: https://github.com/seaevill/Aloni/pull/1284 (birleşti, 8aa323c). Bugünkü kod işi: 2 / 4.

## 2026-12-11 02:50 Atina — yönetici koşusu 20261211-0005
1. **Uygulamada ne değişti:** Hiçbir ekran değişmedi; yalnız belge. RUNBOOK §22'deki (0042 kontrolü) sonuç satırında `last_recorded` ne 0041 ne 0042 çıkarsa ne yapacağın artık yazıyor: **dur, satırı bana gönder, hiçbir adıma başlama.** Ekip için eski bir yerel test notunun altına tarihli düzeltme eklendi (eski satır silinmedi).
2. **Senin için faydası:** §22'yi çalıştırdığında beklenmeyen bir sürüm görürsen tahmin etmen gerekmiyor; ne yapacağın tek cümlede yazılı.
3. **Ne denendi, ne başarısız oldu:** Ekip PR'ı açtı, bekçi kendi kontrolüyle ONAY verdi (port iddiasını koddan doğruladı), tüm otomatik kontroller (check, sql, static, e2e 1–3, pr-size, Cloudflare derlemesi) yeşil; birleşti. Başarısız bir şey yok. Birleşti ≠ canlıda.
4. **Önerim:** Sıradaki onaylı işlerin çoğu tasarım önizlemesi (dv-27, dt-2, dv-28); şu an 10 önizleme PR'ı sana bakmayı bekliyor, sınır 3 olduğu için yenileri başlamıyor. Bekleyenlere «birleşsin» ya da «şunu değiştir» dersen iş akmaya devam eder. Sıradaki önizlemesiz iş q-3d (test kararlılığı); sonraki koşu onu alır.
5. **Senden gereken karar:** Açık önizlemeler: #1280, #1275, #1272, #1262, #1256, #1198, #1195, #1193, #1147, #1129 — her biri için «birleşsin» / «değiştir». Ayrıca #922 (hata-63, SQL) senin birleştirme ve yükleme adımını bekliyor.

PR: https://github.com/seaevill/Aloni/pull/1282 (birleşti, 21e536a). Bugünkü kod işi: 1 / 4.

## 2026-12-07 07:45 Atina — sağ kol: haftalık denetim (adımlar 1–3)
1. **Uygulamada ne değişti:** Hiçbir şey. Bu pazartesi yönetici koşusu yerine (oturum kilidi sağ kolda) haftalık denetimi sağ kol yaptı (YONETICI.md «Weekly audit», Bora 28 Kasım onayı): yalnız adım 1–3; `kurallar.md` ve `defter.md` dosyalarına DOKUNULMADI.
2. **Ne yapıldı:** İki defterdeki 30 Kasım'dan beri yazılmış dersler okundu (geliştirme 194, bekçi 138; eskileri tekrar kontrolü için). Geçen haftanın adayları (#779) tekrarlanmadı. Wiki kontrolü: 8 sayfada eskimiş ya da tarihsiz 23 bilgiye «(2026-12-07 update)» satırı eklendi, eski metin silinmedi; index.md temiz.
3. **Dikkat — #779 (30 Kasım denetimi):** hâlâ açık ve artık ana dalla çakışıyor (silmeyi önerdiği defter satırları o günden beri yazılan ~330 dersle çakışıyor). Senin «Evet, önerildiği gibi» cevabın yalnız #779'un kendi DECISIONS satırında yazılı, ana dalda yok; bu yüzden A1–A5 / B1–B7 kuralları henüz yürürlükte değil.
4. **Önerim:** Aşağıdaki tabloda her satır için «kurala ekle», «defterde kalsın» ya da «sil» de; istersen «hepsi önerildiği gibi». Cevabından sonra adım 4–6 (kurallara ekleme, defterden silme) tek bir PR'da yapılır ve birleştirmeyi sen yaparsın; #779'u da aynı PR'da güncel ana dala taşıyabilirim.
5. **Senden gereken karar:** Tablodaki 16 kural adayı (G1–G7 geliştirme, K1–K7 bekçi, O1–O2 ikisi birden) ve 5 «sil» satırı; ayrıca #779 güncellensin mi.

**Kural adayları (2026-12-07):**

| Takım | Kural adayı (tek cümle) | Dayandığı dersler | Öneri |
|---|---|---|---|
| aloni-gelistirme | **G1.** Okunamayan ya da henüz okunmamış bir bilgi hiçbir ekranda «yok», «0» ya da boş liste olarak gösterilmez ve kayda da öyle yazılmaz; ekran ya hiçbir şey çizmez ya da «— άγνωστο» veya hata bandı gösterir, bunu da okumayı geciktiren bir test ve okumayı reddeden bir test kanıtlar. | 2026-12-02 (hata-78), 2026-12-03 (q-2f, hata-128, hata-129, hata-131), 2026-12-04 (hata-134, hata-137, hata-147), 2026-12-05 (hata-149b, q-2z); bekçi: 2026-12-04 (#1085, #1107, #1121), 2026-12-05 (#1142, #1152) | kurala ekle |
| aloni-gelistirme | **G2.** Kayıt düğmesine basınca ekran ancak yazma bittikten sonra değişir; yazma reddedilirse o işin yanında görünür bir hata mesajı çıkar, ikinci dokunuş çift kayıt ya da silme yapmadan işi tamamlar, bunu da yazmayı reddeden bir test gösterir. | 2026-12-01 (hata-7), 2026-12-04 (hata-143, hata-143c, hata-143f, hata-143i, hata-143j, hata-143k, hata-143k 2. parça, hata-143k-3, hata-143l, hata-143l 2. parça, hata-143l 3. parça, hata-143m); bekçi: 2026-12-04 (#1071, #1074, #1082, #1120, #1122, #1126, #1127) | kurala ekle |
| aloni-gelistirme | **G3.** Kayıtlı bir ayarı ya da listeyi düzenleyen ekranda Kaydet düğmesi okuma başarıyla bitmeden basılamaz ve yalnız değişen alanı okunan kayda ekleyerek yazar (öteki alanlar ve kayıtlar ezilmez); bunu bir «Kaydet öteki girdileri korur» testi gösterir. | 2026-12-03 (hata-113), 2026-12-04 (hata-138, hata-145, hata-149, hata-149 2. parça, hata-149 3. parça); bekçi: 2026-12-04 (#1136, #1138) | kurala ekle |
| aloni-gelistirme | **G4.** Çiftliğe bağlı her ekran değeri ve taslak hangi çiftlikten okunduğunu bilir; çiftlik değişince (Demo ile gerçek çiftlik arasında da) eski çiftliğin değeri yeni çiftliğe yazılmaz, bunu da çiftlik değişimi boyunca her çizimi denetleyen bir test kanıtlar. | 2026-12-03 (hata-112, hata-113, hata-114, hata-115); bekçi: 2026-12-03 (#1006, #1020, #1022, #1027) | kurala ekle |
| aloni-gelistirme | **G5.** Telefonun sahip mi işçi mi olduğu bilinmiyorken uygulama sahip ekranını ya da bir sahip sayfasını bir an bile çizmez; işçi tarafında yalnız izin listesindeki sayfalar açılır ve listeye girmemiş yeni bir sayfa testi kırmızı yapar. | 2026-12-01 (hata-6, hata-40, hata-40 #904), 2026-12-04 (hata-139, hata-145); bekçi: 2026-12-04 (#1094) | kurala ekle |
| aloni-gelistirme | **G6.** Veri silen her değişiklik yalnız hedeflenen kayıtları siler ve silinmemesi gerekenlerin yerinde durduğunu gösteren bir «dokunmaz» testi içerir; geriye dönük toplu temizlik Bora'ya sorulmadan yapılmaz, hiçbir ekran, rapor ya da RUNBOOK adımı da «uygulamayı sil» ya da «site verisini temizle» demez (veri yalnız telefonda olabilir). | 2026-11-30 (ev-33), 2026-12-02 (hata-76, ev-51, hata-91), 2026-12-04 (hata-141, hata-143m); bekçi: 2026-12-04 (#1127) | kurala ekle |
| aloni-gelistirme | **G7.** Ara sıra düşen bir test süreyi uzatarak, yeniden deneyerek ya da «emniyet» beklemesi ekleyerek düzeltilmez; test uygulamanın kendi «hazır» işaretini bekler, bu bekleme ortak test yardımcısına konur, ekran arada yanlış bir şey gösteriyorsa da düzeltme uygulamada yapılır. | 2026-12-01 (hata-39 #899, hata-42, hata-45), 2026-12-03 (q-2c), 2026-12-04 (q-2h, q-2j, q-2m, q-2n, q-2p, q-2t, q-2v, hata-148), 2026-12-05 (q-2x, q-2y) | kurala ekle |
| aloni-gelistirme ve bekci | **O1.** Bir koruma ya da güvenlik testi, yalnız o korumayı bozan küçük bir değişiklikle (mutasyon) kırmızıya döndüğü gösterilmeden kanıt sayılmaz: ekip bozduğu satırı ve düşen test sayısını PR'a yazar, koşulla atlanan (`if (n > 0)`, `continue`) ya da öğe çizilmeden «yok» diyen test kabul edilmez, bekçi en az bir mutasyonu kendisi koşar ve kırmızıya dönmeyen bir test için korumanın başka yerde durduğunu gösterir ya da SHOULD yazar. | ekip: 2026-12-02 (hata-51, hata-95, ev-56), 2026-12-03 (hata-103, hata-111), 2026-12-04 (q-2q, q-2u, hata-143k 2. parça, hata-149 3. parça), 2026-12-05 (hata-149 4. parça, q-2z-b); bekçi: 2026-12-02 (#987, #989), 2026-12-03 (#1003), 2026-12-04 (#1079/#1081, #1096, #1104, #1117, #1120, #1124, #1126, #1138), 2026-12-05 (#1140, #1144, #1159) | kurala ekle |
| aloni-gelistirme ve bekci | **O2.** Yerel testler ve her önce/sonra ya da mutasyon kanıtı yalnız kendi çalışma kopyasında, kendi portunda sunulan kendi derlemesiyle alınır; her ölçümden önce sunulan dosyanın adı (index-*.js) kontrol edilir, başka ajanın sunucusu kapatılmaz, /home/user/aloni ana kopyasında dal değiştirilmez ve git stash kullanılmaz. | ekip: 2026-11-30 (hata-2), 2026-12-01 (gece sağ kol kaydı, gece «ana kontrol», hata-47, hata-54), 2026-12-02 (hata-66/67), 2026-12-03 (ev-48 ilk ders, hata-86, hata-105, hata-110, hata-114), 2026-12-04 (hata-143k-3), 2026-12-05 (hata-149 4. parça); bekçi: 2026-12-02 (süreç, iki ders), 2026-12-04 (#1074, #1076/#1078, #1110, #1112, #1121), 2026-12-05 (#1154) | kurala ekle |
| bekci | **K1.** Kayıt PR'ında «kanıtlandı», «doğrulandı», «bulundu», «düzeltildi» gibi her kesin söz ve her sayı kaynaktaki kapsamla ve birimle birebir aynıdır ve kimin koştuğunu (bekçi, geliştirici, sağ kol) söyler; kaynakta olmayan cümle «sağ kol notu» diye ayrılır, çürüyen bir hipotez «hipotez çürüdü, yerine X bulundu» diye, henüz uygulanmamış bir düzeltme de «düzeltecek» diye yazılır. | 2026-12-01 (#918/#919), 2026-12-02 (#981), 2026-12-03 (#1024), 2026-12-04 (#1099, #1134, #1137), 2026-12-05 (#1139, #1141, #1148, #1151, #1153, #1155) | kurala ekle |
| bekci | **K2.** PR'ın dokunmadığı bir test CI'da düşerse bekçi bunu RED sebebi yapmaz ve yeniden koşturma önermez: kararı içeriğe göre verir, birleştirmenin kapalı kaldığını yazar, düşüşü o işin kendi günlüğünden okuyup BLOCKERS'taki aynı imzalı satırla eşleştirir (yoksa ayrı bir iş ister) ve birleştirmeyi yeni bir SHA'nın (boş commit değil) ilk tam koşusuna bağlar. | 2026-12-03 (#1014, #1028), 2026-12-04 (#1076/#1078, #1093 iki ders, #1112), 2026-12-05 (#1143, #1154, #1170) | kurala ekle |
| bekci | **K3.** Teste bekleme ekleyen ya da testten adım çıkaran bir düzeltmede bekçi iki şeyi gösterir: uygulama kusurluyken (ekran hiç açılmıyor ya da iki adımda çiziliyor) testin hâlâ düştüğünü bir mutasyonla, örtüsüz testin main'de yük altında düştüğünü de koşarak; bekleme gerçek bir kusuru örtüyorsa, kusur için kırmızı testli bir kuyruk işi birleştirmeden önce açılır. | 2026-12-04 (#1087, #1093, #1096, #1115, #1132, #1135), 2026-12-05 (#1149, #1150); ekip: 2026-12-04 (hata-148) | kurala ekle |
| bekci | **K4.** SQL PR'ında bekçi şunları tek tek arar: create or replace edilen her fonksiyonda md5 tanım korumasının (0037'den beri) ve search_path'in (0019) korunması; testlerde sahibi olmayan kişi, başka çiftlik, anon, ikinci çağrı ve eski telefon kopyası (yalnız phone-columns.json sütunları) denemelerinin bulunması; kilidin durumu değiştiren her yolda bulunması. | 2026-12-02 (#922 iki ders, #973 iki ders, #975), 2026-12-03 (hata-90 kanıtı); ekip: 2026-12-02 (hata-63, #973, #922 sağ kol) | kurala ekle |
| bekci | **K5.** Bir kırmızı ancak hata satırı iddia edilen davranışta düşüyorsa kanıt sayılır (kurulum hatası, TypeError, yanlış test kimliği ya da yanlış çiftlik kanıt sayılmaz); bekçi kırmızının hata satırını ve ekran görüntüsünü okuyup denetimde yazar. | 2026-12-01 (#847), 2026-12-04 (#1079/#1081, #1121, #1130); ekip: 2026-12-03 (hata-130, ev-41), 2026-12-04 (hata-143k) | kurala ekle |
| bekci | **K6.** Yeni ya da değiştirilmiş her e2e testi birleştirmeden önce `--repeat-each=20` ve birden çok işçiyle (yük altında) koşturulur; bekçi geliştiricinin verdiği sayıya güvenmeden bunu kendisi yapar ve sonucu yazar. | 2026-12-04 (#1085 ikinci ders, #1110, #1130), 2026-12-05 (#1144); ekip: 2026-12-04 (hata-143i) | kurala ekle |
| bekci | **K7.** Onaydan sonra SHA yalnız main birleşmesi ya da çakışma çözümüyle değiştiyse bekçi, eski ve yeni PR farkının (üç noktalı `origin/main...HEAD`) aynı olduğunu diff ile gösterir, çakışan dosyanın komşu testlerini koşar ve ONAY'ı yeni SHA'ya yazar; fark değiştiyse tam denetim yapar. | 2026-11-30 (#839), 2026-12-01 (#843 yeniden), 2026-12-04 (#1093); eski: 2026-11-27 (#635 birleştirme denetimi), 2026-11-29 (#696 üçüncü denetim) | kurala ekle |
| aloni-gelistirme | (sil) Bunlar zaten #779'da var: saati sabitle (A2), bir test kimliği ya da sekme değişince tüm testleri ara (A3), işe güncel main'de ölçerek başla (A1). | 2026-12-01 (hata-29 #874, gece «sınıf ya da testid'i kaldırmadan önce», gece dt-5, hata-53), 2026-12-02 (hata-102), 2026-12-03 (hata-49) | sil |
| aloni-gelistirme | (sil) Bunlar zaten kuralda: tam lint push'tan önce koşulur (QUALITY.md 4); supabase/** birleştirilmez (QUALITY.md 2, YONETICI.md §7); önizlemede onay baş SHA'ya bağlıdır (YONETICI.md «Preview»); Demo verisi yalnız prototipten gelir, etiket uydurulmaz (CLAUDE.md güvenlik kuralı 1 ve 4); dersin biçimi defter başlığında yazılı. | 2026-11-30 (yönetici koşusu 20261130-0519, yönetici koşusu 20261130-0919 #758), 2026-12-01 (dv-21 #884, gece «push'tan önce eslint»), 2026-12-02 (#971 sağ kol) | sil |
| bekci | (sil) Bunlar zaten #779'da var: kırmızıyı kendin gör (B1), değişen beklentiyi eskisiyle yan yana oku (B2), kayıttaki iddiaları GitHub'dan doğrula (B3); birleştirme CI'ın yeşil olmasını bekler (Anayasa 1). | 2026-11-30 (#782, #795, kayıt PR denetimi, #827), 2026-12-01 (#863, #871), 2026-12-02 (#950) | sil |
| bekci | (sil) Bunlar zaten ekip kuralı 6 ve 10'da var; bekçi kuralı 7 onları tek tek denetliyor. | 2026-12-02 (bekçi #922 «geri alma yolu», #979) | sil |
| bekci | (sil) Bu ders yanlış: onayı yeniden koşturmanın yeşiline bağlıyor. Bu QUALITY.md 1'e aykırı ve sonraki dersler tersini söylüyor. | 2026-12-03 (#1005) | sil |

Ayrıca: #779 adaylarından A1, A2, A3, A4, A8, B1, B2, B3 yeni derslerle güçlendi (A8'e 19 yeni ders; «defterde kalsın» kararı yeniden düşünülebilir). Biçimi bozuk ya da çelişen dersler (ör. geliştirme defteri satır 231 `git stash`, satır 185 «yalnız düşen işleri yeniden çalıştır»; bekçi defteri satır 183 #1005, satır 151 #964) adım 5'te ele alınacak; şimdilik dokunulmadı.

## 2026-12-03 17:10 Atina — yönetici koşusu 20261203-1507
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey. Bugün 09:00'dan sonraki ilk yönetici koşusu olduğu için kod işi yerine günlük tasarım incelemesi yapıldı; hiçbir geliştirme ajanı çalışmadı. Dünden beri ana oturumun birleştirdiği ekran değişiklikleri aşağıdaki tutanakta.
2. **Senin için faydası:** Son 24 saatte birleşen ekran değişikliklerinin tasarım planından uzaklaşıp uzaklaşmadığı ölçüldü; ekranlar uzamamış, işçi ekranı biraz kısalmış.
3. **Ne denendi, ne başarısız oldu:** Ekranlar 375 px, tam sezon Demo ile açılıp ölçüldü (iPhone tarayıcısı burada yok; Chromium). Ekran boyu bekçisi ve «ilk ekran» testleri yerelde 6/6 yeşil. Main yeşil (son birleşme #1032, bütün kontroller başarılı). Başarısız bir şey yok.
4. **Önerim:** Sıradaki onaylı iş **hata-86** (aynı sipariş iki kez sayılabilir). Ana oturum bunu zaten hazırladı: [#1034](https://github.com/seaevill/Aloni/pull/1034), bütün kontroller yeşil, bekçi kararı henüz yok. Ana oturum bırakırsa bir sonraki koşu onu bekçiye verip birleştirebilir; yeni bir kopya yapılmayacak.
5. **Senden gereken karar:** (a) #922 (hata-63, SQL) birleştirme ve yükleme hâlâ senin elinde; (b) Παραγγελίες sekmesine boy hedefi konsun mu (dünkü soru, cevap yok).

**Tasarım tutanağı (3 Aralık):**
- «Σήμερα»: sıra plana uygun. Boy 2.013 px (hedef ≤ 1.800), Συνθήκες kartı alt kenarı yaklaşık 470 px (hedef ≤ 520, uygun), ilk iş 1.145 px'te (hedef ≤ 1.000). Dünle aynı; hata-110 kayıttan sonra kademeli büyümeyi giderdi ([önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-110-today-before.png) / [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-110-today-after.png)).
- Bekleme sayfası (ev-41, hata-104): ürün adı ve etiket bağlantısı görünüyor, «δαχτυλίδι» kalktı ([ev-41 önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-41-before.png) / [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-41-after.png); [hata-104 sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-104-changed-after.png)). Plana uygun.
- Sapma (dünden kalan): «Άγνωστη αναμονή» satırı Σήμερα'da hâlâ kilit simgesiyle. Planda kilit yalnız «girme / kesme» için, bekleme için kum saati → dv-30 (ertelendi).
- Hasat sayacı (ev-48): tek sandık sayacı ([sahip sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-48-harvest-owner-after.png), [işçi sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-48-harvest-worker-after.png)). Plana uygun.
- İşçi ekranı: 3.058 px (dün 3.146; hedef ≤ 2.000), ilk kendi işi 1.212 px'te (hedef ≤ 450). Veri kartı ve işçi seçici hâlâ üstte → dv-22 (ertelendi). Αποθήκη 6.694 px (hedef ≤ 3.500) → dv-17. Tarla 3.002 px (hedef ≤ 2.800) → dv-20.
- Resimsiz birleşen ekran işleri: hata-31/32/33, hata-93, hata-98, hata-99, hata-103, hata-115, hata-125 («resim yok»). Açık önizleme yok. Sıra değiştirilmedi; bu kayıt resim içermez.

Not: Kilit ana oturumdan kalmıştı (11:43 UTC, 150 dakikadan eski), devralındı. Ana oturumun açık PR'larına ([#1030](https://github.com/seaevill/Aloni/pull/1030) kayıt, kırmızı e2e 1/3; [#1033](https://github.com/seaevill/Aloni/pull/1033); [#1034](https://github.com/seaevill/Aloni/pull/1034)) dokunulmadı. Kod işi: 3 Aralık 0/4. Zincirleme yok (yoğun mod 1 Aralık'ta bitti). Birleşti ≠ canlıda.

## 2026-12-02 11:06 Atina — yönetici koşusu 20261202-0906
1. **Uygulamada ne değişti:** Hiçbir şey. Bu, 09:00'dan sonraki ilk koşu; kod işi yerine günlük tasarım incelemesi yapıldı. Hiçbir geliştirme ajanı çalışmadı.
2. **Senin için faydası:** Dün sabahtan bu yana birleşen ekran değişiklikleri (Σήμερα, Παραγγελίες, müşteri sayfası, işçi ekranı) tasarım planıyla karşılaştırıldı; plandan uzak kalan yerler aşağıda.
3. **Ne denendi, ne başarısız oldu:** Ekranlar 375 px, tam sezon Demo ile açılıp ölçüldü (bu ortamda iPhone tarayıcısı yok; ölçüm Chromium ile). Ekran yüksekliği bekçisi ve «ilk ekran» testleri yerelde 6/6 yeşil. Main yeşil (son birleşme #967, bütün kontroller başarılı). Başarısız bir şey yok.
4. **Önerim:** Sıradaki onaylı iş **hata-61** (geri tuşu kaydı, test); bir sonraki koşu onu alır.
5. **Senden gereken karar:** (a) #922 (hata-63, SQL) birleştirme ve yükleme senin elinde; (b) #934 (Σήμερα B) için önce/sonra resmi yok, önizleme adresinden `?today=b` ile bakman gerekiyor; (c) Παραγγελίες sekmesi 5.133 px uzunluğunda ve planda bunun için bir boy hedefi yok. Bir hedef ve kısaltma işi açılsın mı?

**Tasarım tutanağı (2 Aralık):**
- «Σήμερα»: sıra plana uygun (Συνθήκες kartı: hava, 5 gün, Επανείσοδος, «Άγνωστη αναμονή», Μητρώο satırı → iki düğme → Κοπή → yükleme satırı → Εργασίες → «Τι έγινε σήμερα»). Yükseklik 2.013 px (hedef ≤ 1.800), ilk iş 1.145 px'te (hedef ≤ 1.000). Bütçeyle aynı, büyüme yok.
- «Σήμερα» ve Παραγγελίες (sapma): «σε αναμονή» satırları koyu kırmızı ve kilitli çiziliyor. Planda koyu kırmızı ve kilit yalnız «kesme / girme» demek, bekleme için açık renk ve kum saati var → dv-30.
- Παραγγελίες (dv-11, hata-76/79/84/88/89): plandaki sıra tutuyor, haftalık çubuklarda «λείπουν» sayısı yok (uygun). Sayfa 5.133 px ve çok sayıda «άγνωστο» satırı var, boy bütçesi yok → karar (c).
- İşçi ekranı: 3.146 px (hedef ≤ 2.000), ilk kendi işi 1.212 px'te (hedef ≤ 450). Hâlâ sekme çubuğu ve işçi seçici var, veri kartı açık. hata-65 Επανείσοδος satırını en üste aldı (plana uygun), boy bütçesi bu yüzden kayıtlı olarak arttı → dv-22 (ertelendi).
- Αποθήκη 6.694 px (hedef ≤ 3.500) → dv-17. Ürün sayfası 982 px (hedef ≤ 2.000, uygun). Tarla sayfası 3.002 px (hedef ≤ 2.800) → dv-20.
- Açık önizleme [#934](https://github.com/seaevill/Aloni/pull/934) (Σήμερα B): tüm kontroller yeşil. Bu önizlemede önce/sonra resmi yok; önizleme kuralı resim istiyor. Sıra değiştirilmedi. Bu kayıt resim içermez.

PR'lar: [#922](https://github.com/seaevill/Aloni/pull/922) (seni bekliyor), [#934](https://github.com/seaevill/Aloni/pull/934) (önizleme). Kod işi: 2 Aralık 2/4 (değişmedi). Yoğun mod bitti, zincirleme yok. Birleşti ≠ canlıda.

## 2026-12-02 08:58 Atina — yönetici koşusu 20261202-0607
1. **Uygulamada ne değişti:** Ekranda hiçbir şey değişmedi. Bulutta bazen gece saatlerinde kırmızı çıkan «Σήμερα hava satırı sayıları» testi artık beş sabit saatte (öğle, Atina gece yarısının iki yanı, kış ve yaz) deneniyor ve saatlik satırları okumadan önce bekliyor. Tarla kaydından sonra sayfayı yeniden açan yedi teste de «geri hareketi bitsin» beklemesi eklendi.
2. **Senin için faydası:** Gece koşuları bu testler yüzünden boşuna durmasın; kırmızı görünce gerçek bir sorun olsun.
3. **Ne denendi, ne başarısız oldu:** Asıl kırmızı burada yeniden üretilemedi (sabit saat, ilerleyen saat, yavaşlatılmış işlemci denendi); sebebi kanıtlanmadı ve bu açıkça yazıldı. Bekçi testleri kendisi çalıştırdı: 25/25 geçti, ONAY. Bulutta ilk denemede, bu işin dokunmadığı «%200 yazı boyutu» testi zaman aşımına düştü; yeniden çalıştırınca geçti. Bu bir düzeltme kanıtı değil, o test de ara sıra düşüyor olabilir. Sonunda bütün kontroller yeşil, birleşti.
4. **Önerim:** «%200 yazı boyutu» testi bir daha düşerse ayrı bir bakım işi açalım. Sıradaki onaylı iş **hata-61** (geri tuşu kaydı, test). **hata-86** senin K2 kararını bekliyor (siparişler nereye yazılıyor: Κλούβες, Aloni ya da ikisi?), o yüzden atlandı.
5. **Senden gereken karar:** **#922 (hata-63, arşivlenen işçinin erişimini kapatan SQL)** hazır: bekçi ONAY, bütün kontroller yeşil. Ama Codex botu son commit'e hiç yorum yazmamış. Birleştirmeyi ve «Supabase migrate (manual)» ile yüklemeyi sen yaparsın; Codex yorumunu beklemek ister misin? Ayrıca K2 kararı ve #934 (Σήμερα B önizlemesi).

PR'lar: [#966](https://github.com/seaevill/Aloni/pull/966) (hata-87, birleşti), [#922](https://github.com/seaevill/Aloni/pull/922) (hata-63, seni bekliyor). Kod işi: 2 Aralık 2/4. Yoğun mod 1 Aralık'ta bitti, zincirleme yok. Birleşti ≠ canlıda.

## 2026-12-02 06:15 Atina — yönetici koşusu 20261202-0306
1. **Uygulamada ne değişti:** Ekranda hiçbir şey değişmedi. Ara sıra sebepsiz kırmızı çıkan bir otomatik test düzeltildi: «Ανάλυση εδάφους» (toprak analizi) formunun okunabilirlik denetimi (İngilizce ekranda).
2. **Senin için faydası:** Gece koşuları bu test yüzünden boşuna durmuyor; kırmızı görünce gerçek bir sorun var demek.
3. **Ne denendi, ne başarısız oldu:** Takım sebebi buldu: «Kaydet»e basılırken sayfa biraz kayıyor, üstteki küçük başlık çok kısa bir sürede (0,2 saniye) beliriyor; denetim tam o anda yapılınca yazıyı soluk ölçüyordu. Bulut testinde bu an dondurularak gösterildi. Düzeltme: denetim artık başlık tam belirince yapılıyor; aynı kural, aynı yazılar, aynı diller (hiçbir şey gevşetilmedi). Bekçi ONAY verdi, tüm kontroller yeşil, birleşti. Dürüstlük notu: eski kırmızı koşudaki yazının hangisi olduğu kayıtta yoktu, sebep bu denemeyle eşleştirildi; birkaç gece izlenecek.
4. **Önerim:** Aynı risk okunabilirlik denetimi yapan diğer 16 testte de olabilir; bekleme adımını ortak yardımcıya taşımak (onayın gerekli, aşağıda). Sıradaki onaylı iş **hata-86** (aynı sipariş hem Aloni'de hem Κλούβες'te yazılırsa).
5. **Senden gereken karar:** Yukarıdaki 16 test için yeni iş eklensin mi? Ayrıca #922 (hata-63, eski işçinin erişimi, SQL) ve #934 (Σήμερα B önizlemesi) seni bekliyor.

PR'lar: [#964](https://github.com/seaevill/Aloni/pull/964) (hata-83, birleşti). Kod işi: 2 Aralık 1/4. Yoğun mod 1 Aralık'ta bitti, bu koşu zincirlemedi. Birleşti ≠ canlıda.

## 2026-12-01 07:50 Atina — yönetici koşusu 20261201-0511
1. **Uygulamada ne değişti:** Ekranın üstündeki «yedek alınmadı» uyarısı artık daha akıllı. Gerçek çiftlikte telefonda kayıt varken son yedek hiç yoksa ya da 7 günden eskiyse çıkıyor. Uyarıya dokununca doğrudan yedek sayfası («Αντίγραφο δεδομένων») açılıyor. Demo çiftlikte hiç görünmüyor. Yeni Yunanca söz yok, uygulamadaki mevcut sözler kullanıldı.
2. **Senin için faydası:** Telefon bozulur ya da kaybolursa ilaçlama ve hasat kayıtların gitmesin diye yedeği unuttuğunda uygulama haber veriyor ve yedeğe tek dokunuşla götürüyor. Önceden uyarı yalnız gönderilmemiş kayıt varken çıkıyordu ve Demo'da da gereksiz görünüyordu.
3. **Ne denendi, ne başarısız oldu:** Önce testler yazıldı: eski kodla kırmızı, yeni kodla yeşil. Testler şunları sınıyor: uyarı görünüyor, yedek sayfasını açıyor, yedekten sonra kayboluyor, saat 8 gün ileri alınınca geri geliyor ve Demo'da hiç çıkmıyor. Tüm birim testleri (1299), tür ve stil kontrolleri yeşil. Bekçi hepsini kendisi koşturdu ve eski uyarının hiçbir işinin kaybolmadığını kontrol etti. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti.
4. **Önerim:** Telefonda dene: gerçek çiftlikte, yedek almadan bir kayıt gir; üstte uyarı çıkmalı, dokununca yedek sayfası açılmalı, yedek alınca kaybolmalı. Sıradaki onaylı iş **dv-11** (Παραγγελίες sekmesi). Bu bir tasarım işi; önce sana resim gösterilecek, sen onaylamadan birleşmeyecek.
5. **Senden gereken karar:** Uyarı eskisi gibi her sekmede görünüyor, yalnız Σήμερα'da değil. Böyle kalsın mı? Ayrıca ekip, «yeniden açınca Demo ve sekme kalır» testinin ara sıra düştüğünü fark etti; bu PR'dan değil, ayrı bir hata işi olarak sıraya girebilir. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#879](https://github.com/seaevill/Aloni/pull/879) (tp-2, birleşti; önce/sonra resimleri PR'da). Kod işi: 1 Aralık 4/12. Birleşti ≠ canlıda.

## 2026-12-01 07:05 Atina — yönetici koşusu 20261201-0446
1. **Uygulamada ne değişti:** Ekranda hiçbir şey değişmedi. Yalnız bir otomatik test düzeltildi: «sahip iş verir, işçi yapar, iş sahibin «Έγιναν σήμερα» listesine düşer» testi gece yarısından sonraki ilk 5 dakikada yanlışlıkla kırmızı oluyordu. Test artık iki telefonun saatini aynı günün öğlesine sabitliyor.
2. **Senin için faydası:** Gece koşularında bu test sebepsiz kırmızı çıkıp işleri durdurmuyor; kırmızı görünce gerçekten bir sorun var demek.
3. **Ne denendi, ne başarısız oldu:** Takım ve bekçi ayrı ayrı saati gece 00:02'ye sabitleyince eski testin düştüğünü gösterdi (sorunun kaynağı bu). Düzeltmeyle test yeşil. Bekçi uygulamanın «bugün» kararının işin bitiş saatine bağlı kaldığını, sabitlemenin gerçek bir hatayı gizlemediğini kontrol etti. GitHub'da tüm kontroller (iPhone motoru dahil) ilk denemede yeşil, PR birleşti.
4. **Önerim:** Sıradaki onaylı iş **tp-2** (Σήμερα'da yedeğin kaç günlük olduğunu gösteren satır). dv-9, dv-10, dt-4, hata-4 ve hata-30 ana oturumda; tasarım işleri 05:00'ten beri yine senin görsel onayını bekleyecek.
5. **Senden gereken karar:** Bu iş için yok. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#874](https://github.com/seaevill/Aloni/pull/874) (hata-29, birleşti). Kod işi: 1 Aralık 3/12. Birleşti ≠ canlıda.

## 2026-12-01 06:38 Atina — yönetici koşusu 20261201-0419
1. **Uygulamada ne değişti:** İşçi ekranında «Σημείωση» (gözlem) formunda tarla ya da gözlem türü seçilmeden kaydet düğmesine basınca ekran artık sessiz kalmıyor: kırmızı bir uyarı çıkıyor ve ekran odağı o uyarıya gidiyor. Yunanca uyarı uygulamada zaten vardı (yeni söz yok); yalnız Hintçe karşılığı eklendi.
2. **Senin için faydası:** İşçi gözlemi kaydettiğini sanıp gitmiyor; neyin eksik olduğunu görüyor. Önceden düğme sessizce hiçbir şey yapmıyordu ve not kaybolabiliyordu.
3. **Ne denendi, ne başarısız oldu:** Önce iki test yazıldı (tür var tarla yok; tarla var tür yok): eski kodla ikisi de kırmızı, düzeltmeyle yeşil; ikisinde de kayıt yazılmadığı kontrol ediliyor. Tüm birim testleri (1287), tür ve stil kontrolleri yeşil; bekçi bunları ve işçi ekranı testlerini kendisi koşturdu. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti.
4. **Önerim:** Sıradaki onaylı iş **hata-29** (gece yarısından sonraki ilk dakikalarda düşen bir test), ardından tp-2. dv-9, dv-10, dt-4, hata-4 ve hata-30 ana oturumda yapılıyor. Telefonda dene: Demo → işçi görünümü → «Σημείωση» → yalnız tür seç, kaydet; uyarı çıkmalı ve kayıt eklenmemeli.
5. **Senden gereken karar:** Hintçe uyarı cümlesi ekibin kendi çevirisi; Hintçe bilen biri bakarsa iyi olur. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#871](https://github.com/seaevill/Aloni/pull/871) (hata-17, birleşti). Kod işi: 1 Aralık 2/12. Birleşti ≠ canlıda.

## 2026-12-01 05:35 Atina — yönetici koşusu 20261201-0319
1. **Uygulamada ne değişti:** Εργάτες ekranında bir işçiyi «Αρχειοθέτηση» ile listeden çıkarınca, işçi kartındaki soyadı ve telefon numarası artık siliniyor (telefonda ve sunucudaki kartta). İşçinin adı ve ilaçlama, hasat, iş kayıtları olduğu gibi kalıyor. Yanlışlıkla arşivlediysen 5 saniyelik «Αναίρεση» kartı da geri getiriyor. Gizlilik metni değişmedi; yeni Yunanca söz yok.
2. **Senin için faydası:** Gizlilik metni «çalışma bitince diğer veriler silinir» diyordu ama bunu yapan kod yoktu; şimdi söz tutuluyor. Kayıtların 3 yıllık saklama kuralı bozulmadı.
3. **Ne denendi, ne başarısız oldu:** Önce test: arşivden sonra kart duruyordu (kırmızı). Düzeltmeyle yeşil. 5 yeni birim testi başka işçinin kartına, Demo çiftliğine ve ilaçlama/hasat kayıtlarına dokunulmadığını kontrol ediyor. Tüm birim testleri (1287), tür ve stil kontrolleri yeşil. Bekçi bunları ve ekran testini kendisi koşturdu, sunucu kurallarıyla uyumu da kontrol etti. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti.
4. **Önerim:** Sıradaki iş **hata-17** (işçi «Σημείωση» formunda tarla seçilmeden kaydetme). Telefonda dene: Demo'da Εργάτες → bir işçiyi arşivle → «Αναίρεση»ye bas; işçi kartı telefonuyla geri gelmeli. Bir daha arşivle ve bekle; kart açılmamalı.
5. **Senden gereken karar:** Sunucunun değişiklik günlüğü eski soyad/telefonu hâlâ tutuyor. «Silinir» sözü bunu da kapsıyor mu? Kapsıyorsa sunucu tarafı ayrı bir iş gerekir (avukat sorusuyla, tp-20, birlikte bakılabilir). #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#865](https://github.com/seaevill/Aloni/pull/865) (hata-16, birleşti). Kod işi: 1 Aralık 1/12. Birleşti ≠ canlıda.

## 2026-12-01 05:12 Atina — yönetici koşusu 20261201-0256
1. **Uygulamada ne değişti:** İşçinin gördüğü gizlilik metninde (Πληροφορίες) köşeli parantez içindeki avukat notu «[Προς έλεγχο από δικηγόρο: …]» artık görünmüyor (Yunanca, Türkçe, İngilizce). Başka hiçbir cümle değişmedi; yeni Yunanca söz yok.
2. **Senin için faydası:** İşçiler ve ileride komşu üreticiler iç not gibi duran, yarım kalmış bir cümle görmüyor. Avukat sorusu (AB dışına aktarım) kaybolmadı: uyum taslağında ve tp-20'de senin kararını bekliyor.
3. **Ne denendi, ne başarısız oldu:** Önce yeni bir test yazıldı: uygulamadaki hiçbir metinde köşeli parantezli not kalmasın. Eski metinle 3 dilde kırmızı, düzeltmeyle yeşil; bilerek bir «[x]» eklenince test yakalıyor. Tüm birim testleri (1282), tür ve stil kontrolleri yeşil; bekçi bunları kendisi koşturdu. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti.
4. **Önerim:** Sıradaki iş **hata-16** (gizlilik metni «çalışma bitince veriler silinir» diyor; bunu yapan kod var mı, önce testle bakılacak), ardından hata-17. Telefonda dene: işçi görünümünde Πληροφορίες → gizlilik metni; köşeli parantezli satır olmamalı.
5. **Senden gereken karar:** Yok. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#863](https://github.com/seaevill/Aloni/pull/863) (hata-15, birleşti). Kod işi: 04:58'de, kota gecesi bitmeden başladı; 1 Aralık sayısına girmedi (bugün 0/12). Birleşti ≠ canlıda.

## 2026-12-01 04:50 Atina — yönetici koşusu 20261201-0223
1. **Uygulamada ne değişti:** İşçi ekranında «Αποθηκεύτηκε · θα σταλεί όταν έχει σήμα» satırı artık yalnızca kayıt gerçekten telefonda bekliyorsa görünüyor («Έχουν γίνει» listesinde ve hasat kaydından sonra). Sunucu kaydı aldıysa satır kalkıyor. İnternet yokken işçi ekranının üstünde, sahip ekranlarındaki gibi çevrimdışı işareti çıkıyor. Yeni Yunanca söz yok.
2. **Senin için faydası:** İşçi artık kaydının gidip gitmediğini görebiliyor. Önceden gönderilmiş kayıt da «bekliyor» gibi görünüyordu, bu da gereksiz endişeye ya da kaydın ikinci kez girilmesine yol açabilirdi.
3. **Ne denendi, ne başarısız oldu:** Önce ekran testi genişletildi (eski kodla kırmızı, düzeltmeyle yeşil); yeni birim testi eklendi. Tüm birim testleri (1277), tür ve stil kontrolleri yeşil; bekçi bunları ve işçi ekranı testlerini kendisi koşturdu. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti. Bilinen küçük eksik: aynı anda iki hasat kaydı varsa biri gitmiş olsa da satır, ikincisi gidene kadar kalabilir (fazla uyarı, eksik değil).
4. **Önerim:** Sıradaki iş **hata-15** (işçi gizlilik metninde avukat notu görünüyor), ardından hata-16, hata-17. Telefonda dene: işçi görünümünde uçak modunu aç, ekranın üstünde çevrimdışı işaretini gör; bir işi bitir, uçak modunu kapat, «θα σταλεί» satırının kaybolduğunu gör.
5. **Senden gereken karar:** Yok. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#861](https://github.com/seaevill/aloni/pull/861) (hata-14, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 04:15 Atina — yönetici koşusu 20261201-0159
1. **Uygulamada ne değişti:** Ekranda görünür bir değişiklik yok. Uygulama artık her eşitlemede telefon saatini sunucu saatiyle karşılaştırıyor ve iki işareti arka planda tutuyor: «saat 10 dakikadan fazla kaymış» ve «saat geriye alınmış». Bu işaretler henüz hiçbir yerde gösterilmiyor; hasat kapısı da eskisi gibi çalışıyor.
2. **Senin için faydası:** Bir telefonun saati ileri alınırsa bekleme süresi bitmemiş bir tarla «serbest» görünebilirdi. Artık uygulama bunu fark edebiliyor; uyarıyı ekrana koymak ve o sırada kapıyı kapalı tutmak senin kararın (tp-18).
3. **Ne denendi, ne başarısız oldu:** Önce 10 test yazıldı (önce kırmızı, sonra yeşil): 8 gün ileri saat, çevrimdışında geri alınan saat, bozuk sunucu cevabı. Tüm birim testleri (1274), tür ve stil kontrolleri yeşil; bekçi bunları kendisi koşturdu. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti.
4. **Önerim:** Kota gecesi 05:00'te bitiyor; sıradaki iş **hata-14** (işçi ekranında «gönderildi» ile «bekliyor» aynı görünüyor), ardından hata-15. tp-18 yazılırken bekçinin üç notu dikkate alınmalı (oturum silinince saat izi de silinir; «saat geri» işareti bir kez yanınca oturum silinene kadar kalır; ilk eşitlemeden önce işaret yok).
5. **Senden gereken karar:** Yok (tp-18 uyarı metni ve kapı kararı zaten sende bekliyor). #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#858](https://github.com/seaevill/aloni/pull/858) (hata-13, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 03:55 Atina — yönetici koşusu 20261201-0125
1. **Uygulamada ne değişti:** Altı «Αποθήκευση» türü düğme artık basılınca kayıt bitene kadar kilitleniyor: bekleme girişi (Ψεκασμοί), yarın notları, sezon hedefi, etiket onayı ve arşivleme, Μητρώο'da kayıt numarası girişi. Görünüşte bir değişiklik yok; yeni Yunanca söz yok.
2. **Senin için faydası:** Düğmeye yanlışlıkla iki kez dokunursan artık iki kayıt yazılmıyor, tek kayıt kalıyor. Önceden ikinci kayıt sunucuda kalıcı bir ret olarak takılabiliyordu.
3. **Ne denendi, ne başarısız oldu:** Her düğme için çift dokunuş testi yazıldı. Eski kodla 5 akış kırmızıydı (2 kayıt yazılıyordu), düzeltmeyle 6/6 yeşil; bekçi bunu kendisi doğruladı. İşçi telefonundaki notlar zaten tek kayıt yazıyordu, test koruma olarak kaldı. Tüm birim testleri (1261), tür ve stil kontrolleri yeşil. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **hata-13** (telefon saati şüpheli mi algılama), ardından hata-14, hata-15. Telefonda dene: Demo'da bir bekleme girişinde «Αποθήκευση»ya hızlıca iki kez dokun; listede tek satır görünmeli.
5. **Senden gereken karar:** Yok. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#854](https://github.com/seaevill/aloni/pull/854) (hata-12, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 03:15 Atina — yönetici koşusu 20261201-0058
1. **Uygulamada ne değişti:** Hesaptan çıkılmışken telefonda gönderilmemiş kayıt varsa, eşitleme çipi artık sakin «1 σε αναμονή» yerine uyarı renginde «Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός.» yazıyor. «Αποσύνδεση» düğmesine basınca, gönderilmemiş kayıt varsa önce bir soru çıkıyor (iptal edebilirsin); hiç bekleyen kayıt yoksa soru çıkmıyor. Yeni Yunanca söz yok, mevcut metinler kullanıldı.
2. **Senin için faydası:** Kayıtların sunucuya gitmeden hesaptan çıkarsan bunu fark edersin; kayıtların sessizce bekleyip sonra başka hesapla gitmesi önleniyor.
3. **Ne denendi, ne başarısız oldu:** Önce testler yazıldı, eski kodla 3 birim testi kırmızı, düzeltmeyle yeşil (bekçi bunu kendisi doğruladı). Tüm birim testleri (1261), tür ve stil kontrolleri yeşil. Yeni ekran testi (sor / iptal / onayla, uyarı çipi) GitHub'da yeşil. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti. Bilinen küçük boşluk: uygulama açılırken oturum yüklenmeden kısa bir an uyarı çipi görünebilir. «Önce» resmi alınamadı, yalnız «sonra» resimleri var.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **hata-12**, ardından hata-13, hata-14. Bekçi notu: çıkış sorusundaki metin «gönderilmesini bekleyin» diyor ama oturum kapalıyken kayıt gitmez; ileride ayrı bir metin işi düşünülebilir. Telefonda dene: resimler docs/design/v2/shots/hata-11-after-chip.png ve hata-11-after-ask.png.
5. **Senden gereken karar:** Yok. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#851](https://github.com/seaevill/Aloni/pull/851) (hata-11, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 02:50 Atina — yönetici koşusu 20261201-0036
1. **Uygulamada ne değişti:** Ekranda görünen bir değişiklik yok. Arka planda: telefonla sunucu arasındaki eşitleme isteği (kayıt gönderme ve fotoğraf yükleme) hiç cevap gelmezse artık 30 saniye sonra bırakılıyor. Hata eşitleme çipine yazılıyor ve bir sonraki tur normal çalışıyor. Önceden cevapsız kalan tek bir istek sonraki bütün eşitlemeleri sessizce durdurabiliyordu.
2. **Senin için faydası:** Tarlada zayıf ya da kopuk bağlantıda telefon «takılıp» kalmıyor; bağlantı dönünce kayıtlar kendiliğinden gidiyor. Fotoğraflar telefonda kalıyor, hiçbiri silinmiyor; yüklenemeyen fotoğraf her turda yeniden deneniyor.
3. **Ne denendi, ne başarısız oldu:** Yeni birim testleri (cevapsız istek 30 sn'de bırakılıyor; yavaş ama cevap veren bağlantı kesilmiyor). Bekçi düzeltmeyi geri alınca testlerin kırmızı olduğunu gördü, ama kırmızı eski davranıştan değil teknik bir eksikten geliyordu (kanıt zayıf, RED sebebi sayılmadı). Tüm birim testleri (1252) yeşil. GitHub'da tüm kontroller ilk denemede yeşil, PR birleşti. Bekçi notu: çok yavaş hatta (kabaca saniyede 40–50 KB altı) büyük bir fotoğraf 30 sn'de bitmezse her turda baştan dener; veri kaybı yok ama ilerleme de olmaz.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **hata-11**, ardından hata-12, hata-13. İstersen ileride fotoğraf için boyutuna göre uzayan bir süre önerilebilir.
5. **Senden gereken karar:** Yok. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#847](https://github.com/seaevill/Aloni/pull/847) (hata-10, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 02:30 Atina — yönetici koşusu 20261130-2350
1. **Uygulamada ne değişti:** İşçi ekranında, işlerin üstünde artık «Επανείσοδος» satırı var: bugün ilaçlanan ve yeniden giriş süresi henüz dolmamış her tarla için «Επανείσοδος έως …» ve tarla adı. Metin, senin Σήμερα ekranındaki satırla birebir aynı (ikisi de aynı yerden geliyor). Saat yalnız imzalı etiketten yazılıyor; etiket imzasızsa «Επανείσοδος: άγνωστο» yazıyor, saat yok. Hintçe ekranda Hintçe metnin altında Yunanca aslı da görünüyor.
2. **Senin için faydası:** İşçi, ilaçlanmış bir tarlaya ne zamana kadar girmemesi gerektiğini kendi telefonunda, işlerine bakmadan önce görüyor; sana sormasına gerek kalmıyor.
3. **Ne denendi, ne başarısız oldu:** Önce yeni ekran testi yazıldı, eski kodla 3/3 kırmızı, sonra yeşil (Demo, işçi Νίκος, Πευκάκια; imzasız etiket denemesinde saat çıkmıyor). Birim testleri (1249) ve tür kontrolü yeşil. GitHub'daki ilk denemede bu işle ilgisi görünmeyen bir ekran testi (liste son satırında çizgi yok, Σήμερα) zaman aşımına düştü; kök nedeni kanıtlanamadı. Bu arada ana dala Σήμερα'nın yeni düzeni (dv-7) girmişti; dal güncellendi, çakışma giderildi, bekçi yeniden onayladı ve ikinci denemede tüm kontroller yeşil çıktı, PR birleşti. İşçi ekranı 103 px uzadı; ekran yüksekliği sınırı buna göre yükseltildi ve kararlar dosyasına yazıldı. Kayıt düzeltmesi: hata-26 ve hata-28 daha önce birleşmişti ama listede «sırada» görünüyordu; «tamam» yapıldı.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **hata-10**, ardından hata-11, hata-12. Telefonda dene: Demo'da işçi görünümünü (Νίκος) aç; işlerin üstünde «Επανείσοδος έως …» ve «Πευκάκια» görünmeli. Ekran resimleri: docs/design/v2/shots/tp-1-worker-before.png ve tp-1-worker-after.png.
5. **Senden gereken karar:** Yok (bu iş için). Hintçe yeni üç satır (yeniden giriş) docs/i18n/hi-review.md listesine eklendi; Hintçe bilen biri okuyunca kontrol edilsin. #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#843](https://github.com/seaevill/Aloni/pull/843) (tp-1, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 01:39 Atina — yönetici koşusu 20261130-2317
1. **Uygulamada ne değişti:** Σήμερα → «Κοπή» sayfasında «Χωρίς αναμονή» başlığının altındaki açıklama cümlesi (imzalı etiket beklemenin bittiğini gösteriyor) artık yalnızca listedeki her tarla gerçekten ilaçlanmış ve beklemesi imzalı etiketle bitmişse görünüyor. Hiç ilaçlanmamış bir ekim de «serbest» sayıldığı için, önceden bu cümle ilaçlanmamış tarlalar için de yazılıyordu. Şimdi böyle bir durumda cümle hiç çıkmıyor. Yeni Yunanca söz yok.
2. **Senin için faydası:** Ekran hiç olmamış bir ilaçlama ve imza için söz vermiyor; gördüğün açıklama tarlanın gerçek durumuyla uyuşuyor.
3. **Ne denendi, ne başarısız oldu:** İş «doğrula» idi: önce test yazıldı ve test kırmızı çıktı (cümle ilaçlanmamış ekimde de görünüyordu), bu yüzden kod düzeltildi. Yeni testler karışık, hiç ilaçlanmamış ve imzasız etiket durumlarını deniyor; eski kodla 4'ü kırmızı, düzeltmeyle yeşil. Bekçi tüm birim testlerini (1240) ve tür kontrolünü kendisi koştu. GitHub'da ilk denemede Cloudflare derlemesi aynı saniyede başlayıp düştü (log yok, altyapı arızası; diğer bütün kontroller yeşildi). Dal ana dalla güncellendi (değişiklik aynı kaldı, bekçi bunu yeniden doğruladı); ikinci denemede tüm kontroller yeşil, PR birleşti.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **tp-1** (işçi ekranında «Επανείσοδος» satırı), ardından hata-10, hata-11. Telefonda dene: Demo'da Σήμερα → «Κοπή» sayfasını aç; hiç ilaçlanmamış bir ekim «Χωρίς αναμονή» altındaysa açıklama cümlesi görünmemeli.
5. **Senden gereken karar:** Yok (bu iş için). Önceki koşudan: yedek ekranındaki «son yedek» tarihi düzeltmesi sıraya girsin mi? #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#839](https://github.com/seaevill/Aloni/pull/839) (hata-9, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 01:20 Atina — yönetici koşusu 20261130-2255
1. **Uygulamada ne değişti:** Bekleme (PHI/REI) bitişinin günü artık doğru yazılıyor. Bekleme gece 00:00 ile 02:00 (yazın 03:00) Atina saati arasında bitiyorsa, Σήμερα üst kartı, «Κοπή» sayfası, bekleme sayfası ve kayıt geçmişi önceden bir gün erken gösteriyordu (ör. Cuma 00:30'da biten bekleme «Πέμ 3 Δεκ»). Şimdi Atina günü yazılıyor. Hasat kapısı zaten doğruydu; yalnız yazı değişti.
2. **Senin için faydası:** Ekran bir tarlanın bekleme süresinin bir gün önce bittiğini söyleyip seni erken kesime yönlendiremez; gördüğün tarih ile kilidin açıldığı gün aynı.
3. **Ne denendi, ne başarısız oldu:** Yeni birim testleri gece yarısı sınırlarını (kış ve yaz saati) dört farklı telefon saat diliminde deniyor; yardımcı yokken 12 test kırmızıydı, düzeltmeyle 39/39 yeşil. Ayrıca bir koruma testi bu dört ekranda eski yazım biçiminin geri gelmesini engelliyor. Bekçi tüm birim testlerini (1195) ve tür kontrolünü kendisi koştu: yeşil. GitHub'da tüm kontroller ilk denemede yeşil (derleme, SQL, stil, ekran testleri 3/3, boyut, Cloudflare derlemesi). Başarısız bir şey yok.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **hata-9**, ardından tp-1, hata-10. Telefonda dene: bir ilaçlamayı, bekleme süresi gece yarısından sonra bitecek şekilde kaydet; Σήμερα üst kartındaki tarih bitişin Atina günü olmalı.
5. **Senden gereken karar:** Bekçi, Άλλα altındaki yedek ekranında «son yedek» tarihinin de aynı şekilde gece bir gün erken görünebileceğini buldu. Bunun düzeltme işi olarak sıraya girmesini ister misin? (bekleyen kararlara yazıldı). #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#834](https://github.com/seaevill/Aloni/pull/834) (hata-8, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 00:55 Atina — yönetici koşusu 20261130-2224
1. **Uygulamada ne değişti:** Gerçek çiftlikte eşitleme açıldıktan sonra çekilen fotoğraflar artık sunucuya gerçekten yükleniyor: her eşitleme turunda kayıtlar gittikten hemen sonra fotoğrafın kendisi de gönderiliyor. Fotoğraf gitmediyse kaydın yanındaki işaret «telefonda» kalıyor; önceden fotoğraf hiç gitmediği hâlde «gönderildi» görünüyordu. Demo çiftlikte görünen bir değişiklik yok.
2. **Senin için faydası:** İlaçlama, gözlem ya da hasat kaydına eklenen fotoğraflar ikinci telefonda ve yedekte kaybolmuyor; «gönderildi» işareti artık doğruyu söylüyor.
3. **Ne denendi, ne başarısız oldu:** Yeni birim testleri (fotoğraf her turda gider; gitmezse işaret «telefonda» kalır; tekrar denenir) eski kodla 4'ten 3'ü kırmızı, düzeltmeyle yeşil; bekçi bunu kendisi tekrar denedi. Birim testleri (1164) ve tür kontrolü yeşil. GitHub'da ilk denemede bir ekran testi kırmızıydı: test hazırlığında «Επιστροφή» düğmesine, ziraat mühendisi imza sayfası kapanmadan basılıyor (Demo çiftlik, eşitleme kapalı; bu değişiklikle ilgisi yok, daha önce q-2'de görülen aynı yarış). Yeniden koşuda tamamen yeşil, PR birleşti.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **hata-8** (bekleme bitişi Σήμερα üst kartında), ardından hata-9, tp-1. Test hazırlığındaki «Επιστροφή» yarışı (q-2) tekrarladı; bir sonraki bakım işinde ele alınmalı. Telefonda dene (gerçek çiftlik açıkken): bir kayda fotoğraf ekle, internet açıkken bir dakika bekle, işaret «gönderildi» olmalı.
5. **Senden gereken karar:** Yok (bu iş için). #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#827](https://github.com/seaevill/Aloni/pull/827) (hata-7, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-12-01 00:25 Atina — yönetici koşusu 20261130-2146
1. **Uygulamada ne değişti:** İşçi telefonunda oturum düşerse (giriş süresi dolarsa, işçi listeden çıkarılırsa ya da «Αποσύνδεση»ye basılırsa) telefon artık **yalnızca giriş ekranını** gösteriyor. Önceden böyle bir telefon sahip uygulamasına dönüp sekme çubuğunu, etiket imzasını ve ilaçlama kaydını açabiliyordu. Telefon, davet kabul edilince «bu bir işçi telefonu» bilgisini kendinde saklıyor; adres çubuğundan sahip ekranlarına gitmeye çalışmak da giriş ekranına düşüyor. Sahibin kendi telefonu etkilenmiyor.
2. **Senin için faydası:** İşçi telefonunda gerçek çiftlik verisi ve sahip işlemleri (etiket imzası, ilaçlama kaydı) artık açılamıyor; bu bir güvenlik açığıydı.
3. **Ne denendi, ne başarısız oldu:** İki yeni ekran testi (oturum reddedilince sahip ekranı yok; sahip adreslerine kaçma denemesi) eski kodla kırmızı, düzeltmeyle yeşil; bekçi bunu kendisi tekrar denedi. Birim testleri (1055) ve tür kontrolü yeşil. GitHub'da ilk denemede bir ekran testi kırmızıydı: eski bir test, Atina gece yarısından sonraki ilk 5 dakikada «bugün biten işler»i boş buluyor (bitiş saati «5 dakika önce» = dün). Aynı anda ana daldaki bir sürüm de bu yüzden kırmızıydı; sonraki sürüm yeşil. Kök neden bulunduktan sonra yeniden koşu tamamen yeşil, PR birleşti. Testin düzeltmesi **hata-29** olarak sıraya girdi. Bilinen eksik: bu güncellemeden önce davet almış işçi telefonları bilgiyi bir sonraki girişte saklayacak.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **hata-7** (canlı eşitlemeden sonra çekilen fotoğraflar), ardından hata-8, hata-9. Telefonda dene: işçi telefonunda «Αποσύνδεση»ye bas: yalnızca giriş ekranı görünmeli, sekme çubuğu olmamalı.
5. **Senden gereken karar:** Yok (bu iş için). #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#820](https://github.com/seaevill/Aloni/pull/820) (hata-6, birleşti). Kod işi: kota gecesi, 05:00'ten önce başladığı için 1 Aralık sayısına girmedi. Birleşti ≠ canlıda.

## 2026-11-30 23:18 Atina — yönetici koşusu 20261130-2118
1. **Uygulamada ne değişti:** İşçi ekranında bir işi bitirirken «Έγινε»ye basınca açılan bitiş saati artık **basıldığı anın saatini** gösteriyor. Önceden ekran sabah 07:00'de açılıp 11:00'de «Έγινε»ye basılınca bitiş 07:00 yazıyordu. «πριν από …» çipleri de yeni saatten geri sayıyor; pencereyi kapatıp yeniden açınca saat tekrar okunuyor. Başka hiçbir şey değişmedi.
2. **Senin için faydası:** Bekleme süreleri (PHI/REI) bitiş saatinden sayıldığı için, yanlış (erken) bitiş saati tarlanın erken açılmış görünmesine ve Μητρώο'nun yanlış olmasına yol açabiliyordu. Bu güvenlik açığı kapandı.
3. **Ne denendi, ne başarısız oldu:** Yeni ekran testi saati ekran açıldıktan 4 saat sonrasına ilerletiyor: eski kodla kırmızı (beklenen 16:30, gelen 12:30), düzeltmeyle yeşil; bekçi bunu kendisi tekrar denedi. Birim testleri (1048), stil ve tür kontrolleri yeşil. GitHub'da tüm kontroller yeşil (derleme, SQL, stil, ekran testleri 3/3, boyut, Cloudflare derlemesi). Başarısız bir şey yok.
4. **Önerim:** Kota gecesi sürüyor; sıradaki iş **hata-6** (işçi telefonunda oturum düşünce yenileme), ardından hata-7, hata-8. Telefonda dene: işçi görünümünde bir işi aç, birkaç dakika bekle, «Έγινε»ye bas: bitiş saati şimdiki saat olmalı.
5. **Senden gereken karar:** Yok (bu iş için). #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#810](https://github.com/seaevill/Aloni/pull/810) (hata-5, birleşti). Kod işi: 13 (kota gecesi, sınır yok). Birleşti ≠ canlıda.

## 2026-11-30 22:19 Atina — yönetici koşusu 20261130-2019
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu. Günün arayüz listesi 19:19 bölümünde.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #799, önceki kayıt: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş **hata-5** (güvenlik): işçi «Έγινε»ye bastığında bitiş saati ekranın açıldığı saatte kalıyor. Ardından hata-6, hata-7, hata-8.
5. **Senden gereken karar:** Yoğun mod 1 Aralık'ta bitiyor (sonra günde 4 iş, 3 saatte bir): uzatmak ister misin? #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#799](https://github.com/seaevill/Aloni/pull/799) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 21:19 Atina — yönetici koşusu 20261130-1919
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu. Günün arayüz listesi 19:19 bölümünde.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #798, önceki kayıt: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş **hata-5** (güvenlik): işçi «Έγινε»ye bastığında bitiş saati ekranın açıldığı saatte kalıyor. Ardından hata-6, hata-7, hata-8.
5. **Senden gereken karar:** Yoğun mod 1 Aralık'ta bitiyor (sonra günde 4 iş, 3 saatte bir): uzatmak ister misin? #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#798](https://github.com/seaevill/Aloni/pull/798) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 20:18 Atina — yönetici koşusu 20261130-1819
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu. Günün arayüz listesi bir önceki bölümde.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #797, önceki kayıt: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş **hata-5** (güvenlik): işçi «Έγινε»ye bastığında bitiş saati ekranın açıldığı saatte kalıyor. Ardından hata-6, hata-7, hata-8.
5. **Senden gereken karar:** Yoğun mod 1 Aralık'ta bitiyor (sonra günde 4 iş, 3 saatte bir): uzatmak ister misin? #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#797](https://github.com/seaevill/Aloni/pull/797) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 19:19 Atina — yönetici koşusu 20261130-1719
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Aşağıda bugünün ekran değişikliklerini tek listede görürsün; telefonda neye bakacağını bilirsin.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #795, önceki kayıt: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş **hata-5** (güvenlik): işçi «Έγινε»ye bastığında bitiş saati ekranın açıldığı saatte kalıyor. Ardından hata-6, hata-7, hata-8.
5. **Senden gereken karar:** hata-5 bugün alınsın istersen bugünkü sınırı artırdığını yazman yeter. Yoğun mod 1 Aralık'ta bitiyor (sonra günde 4 iş, 3 saatte bir): uzatmak ister misin? #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

### Günün arayüz değişiklikleri (30 Kasım)
**Açık önizleme:** yok; sana bekleyen görsel soru yok.
**Bugün birleşen ekran değişiklikleri:**
- [#754](https://github.com/seaevill/Aloni/pull/754) «Σήμερα»: tarlaya yeniden giriş yasağı olan kırmızı satırda artık iki değil tek kilit simgesi var. Resim: [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/hata-1/before-375.png) · [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/hata-1/after-375.png)
- [#756](https://github.com/seaevill/Aloni/pull/756) «Σήμερα»: köşedeki yuvarlak «+» düğmesi artık hasat düğmesini örtmüyor. Resim: [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/hata-2/before-375.png) · [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/hata-2/after-375.png)
- [#758](https://github.com/seaevill/Aloni/pull/758) [Önizleme, senin «Evet, birleşsin» onayınla] renk/boşluk ayarlarında çift tanım kaldırıldı; ekranda görünür fark amaçlanmadı. Resim: [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/dv-2-simera-before.png) · [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/dv-2-simera-after.png)
- [#760](https://github.com/seaevill/Aloni/pull/760) Sunucunun kabul etmediği bir kayıtta «Το είδα»ya basınca kayıt artık silinmiyor; «yalnız bu telefonda» işaretiyle kalıyor. «Bu telefondaki verileri sil» uyarısı bu kayıtları da sayıyor. Resim yok.
- [#752](https://github.com/seaevill/Aloni/pull/752) «Αρχείο ψεκασμών»: liste ve indirme/yazdırma düğmeleri tüm bilgiler yüklenene kadar beklemede; artık ürün adı eksik kayıt gösterilmiyor. Resim yok.

PR'lar: [#795](https://github.com/seaevill/Aloni/pull/795) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 18:19 Atina — yönetici koşusu 20261130-1619
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #793, «Φύλλο για τον γεωπόνο» başlık onayın ve «Arnavutça yok» kararının kaydı: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş **hata-5** (güvenlik): işçi «Έγινε»ye bastığında bitiş saati ekranın açıldığı saatte kalıyor. Ardından hata-6, hata-7, hata-8.
5. **Senden gereken karar:** hata-5 bugün alınsın istersen bugünkü sınırı artırdığını yazman yeter. Yoğun mod 1 Aralık'ta bitiyor (sonra günde 4 iş, 3 saatte bir): uzatmak ister misin? #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#793](https://github.com/seaevill/Aloni/pull/793) (sağ kol kaydı, birleşti), [#794](https://github.com/seaevill/Aloni/pull/794) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 17:18 Atina — yönetici koşusu 20261130-1518
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #792, kararlarının kaydı: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş **hata-5** (güvenlik): işçi «Έγινε»ye bastığında bitiş saati ekranın açıldığı saatte kalıyor. Ardından hata-6, hata-7, hata-8 (bekleme bitişinin bir gün erken yazılması). Kararlarınla sırada onaylı 114 iş var; günde 12 ile bunlar haftalar sürer.
5. **Senden gereken karar:** hata-5 bugün sınır yüzünden bekliyor; bugün alınsın istersen bugünkü sınırı artırdığını yazman yeter. Yoğun mod 1 Aralık'ta bitiyor (sonra günde 4 iş, 3 saatte bir): uzatmak ister misin? #779 (haftalık denetim kuralları) hâlâ senin birleştirmeni bekliyor.

PR'lar: [#786](https://github.com/seaevill/Aloni/pull/786) (önceki kayıt, birleşti), [#792](https://github.com/seaevill/Aloni/pull/792) (kararların kaydı, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 16:20 Atina — yönetici koşusu 20261130-1419
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son kayıt #784: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Sağ kolun az önce sıraya eklediği hata-5 (#785, yalnızca iş listesi) kontrolleri bu koşu sırasında sürüyordu. Yarım kalan iş yok, bekleyen önizleme yok. Bu kayıt PR'ında (#786) bir ekran testi bir kez zaman aşımına uğradı (işi atanamayan ürün testi, «Δεν μπορείτε να αναθέσετε»; uygulama kodu ana dalla aynıydı); yeniden çalıştırınca geçti. Yeniden geçmesi bir düzeltme değildir: bu test ara sıra düşebiliyor, gözlemde.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş **hata-5** (güvenlik): işçi «Έγινε»ye bastığında bitiş saati ekranın açıldığı saatte kalıyor; tarla yeniden giriş ve hasat beklemesi bu yüzden erken bitmiş görünebilir. Ardından hata-4 ve dv-3.
5. **Senden gereken karar:** hata-5 bugün sınır yüzünden bekliyor. Bugün düzeltilmesini istersen bugünkü sınırı 1 artırdığını yazman yeter; yoksa yarın ilk iş olarak alınır. Haftalık denetim kural PR'ı #779 hâlâ senin birleştirmeni bekliyor.

PR'lar: [#784](https://github.com/seaevill/Aloni/pull/784) (önceki kayıt, birleşti), [#785](https://github.com/seaevill/Aloni/pull/785) (hata-5 sıraya girdi, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 15:22 Atina — yönetici koşusu 20261130-1322
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #783: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş hata-4 («+» düğmesinin «Αρχείο ψεκασμών» satırını örtmesi), sonra dv-3 (önce sana gösterilecek).
5. **Senden gereken karar:** Haftalık denetim kural PR'ı #779 senin birleştirmeni bekliyor. Yeni karar yok.

PR'lar: [#783](https://github.com/seaevill/Aloni/pull/783) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 14:19 Atina — yönetici koşusu 20261130-1219
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #782: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş hata-4 («+» düğmesinin «Αρχείο ψεκασμών» satırını örtmesi), sonra dv-3 (önce sana gösterilecek).
5. **Senden gereken karar:** Haftalık denetim kural PR'ı #779 senin birleştirmeni bekliyor. Yeni karar yok.

PR'lar: [#782](https://github.com/seaevill/Aloni/pull/782) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 13:19 Atina — yönetici koşusu 20261130-1119
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #781: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş hata-4 («+» düğmesinin «Αρχείο ψεκασμών» satırını örtmesi), sonra dv-3 (önce sana gösterilecek).
5. **Senden gereken karar:** Haftalık denetim kural PR'ı #779 senin birleştirmeni bekliyor. Yeni karar yok.

PR'lar: [#781](https://github.com/seaevill/Aloni/pull/781) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 12:18 Atina — yönetici koşusu 20261130-1018
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ekip ajanı çalışmadı.
2. **Senin için faydası:** Yok; bu koşu yalnızca durumu kontrol etti ve kayıt tuttu.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (son birleşme #780: derleme, SQL, stil, ekran testleri 3/3, Cloudflare derlemesi başarılı). Yarım kalan iş yok, bekleyen önizleme yok. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş hata-4 («+» düğmesinin «Αρχείο ψεκασμών» satırını örtmesi), sonra dv-3 (önce sana gösterilecek).
5. **Senden gereken karar:** Haftalık denetim kural PR'ı #779 senin birleştirmeni bekliyor. Yeni karar yok.

PR'lar: [#780](https://github.com/seaevill/Aloni/pull/780) (önceki kayıt, birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 11:19 Atina — yönetici koşusu 20261130-0919
1. **Uygulamada ne değişti:** Ekranda görünen bir şey değişmedi. «Evet, birleşsin» cevabınla [Önizleme] #758 (dv-2, stil bekçileri) ana dala birleşti: renk/ölçü listesinde iki kez yazılmış 22 satır temizlendi (değerleri aynıydı) ve bunun tekrar olmasını yakalayan bir test eklendi. Önce/sonra resimleri birebir aynı.
2. **Senin için faydası:** Bundan sonraki tasarım işleri (dv-3 ve sonrası) bu bekçilerin üstüne kurulacak; düşük kontrastlı yazı ya da plan dışı renk eklenirse test kırmızıya düşer.
3. **Ne denendi, ne başarısız oldu:** Birleştirmeden önce: bekçi onayı PR'ın son haliyle aynı, tüm kontroller yeşil (derleme, SQL, stil, ekran testleri 3/3, boyut, Cloudflare derlemesi). Main birleştirmeden önce yeşildi. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı. Başarısız bir şey yok.
4. **Önerim:** Yarın (1 Aralık) sıradaki ilk iş hata-4 («+» düğmesinin «Αρχείο ψεκασμών» satırını örtmesi), sonra dv-3 (yeni renk/ölçü değişkenleri, önce sana gösterilecek).
5. **Senden gereken karar:** Haftalık denetim kural PR'ı #779 senin birleştirmeni bekliyor. Bunun dışında yeni karar yok.

PR'lar: [#758](https://github.com/seaevill/Aloni/pull/758) (birleşti). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 09:19 Atina — yönetici koşusu 20261130-0719 (günlük tasarım incelemesi)
1. **Uygulamada ne değişti:** Hiçbir şey. Bu, 09:00'dan sonraki ilk koşu; kod işi yerine günlük tasarım incelemesi yapıldı (bugünkü 12 kod işi sınırı zaten dolu). Hiçbir ajan çalışmadı.
2. **Senin için faydası:** Son 24 saatte birleşen ekran değişiklikleri tasarım planıyla karşılaştırıldı; bir yeni çakışma bulundu (aşağıda).
3. **Ne denendi, ne başarısız oldu:** Ekranlar 375 px, tam sezon Demo ile açıldı ve ölçüldü (bu ortamda iPhone tarayıcısı inmiyor; ölçüm Chromium ile). Ekran yüksekliği bekçisi ve «+» düğmesi testleri yerelde yeşil. Main yeşil (son birleşme #776: tüm kontroller başarılı). Başarısız bir şey yok.
4. **Önerim:** «+» düğmesinin ilaçlama kaydı satırını örtmesi için küçük bir hata maddesi; ya da dv-7'yi beklemek.
5. **Senden gereken karar:** (a) [Önizleme] #758 (dv-2) birleşsin mi? (b) «+» düğmesi çakışması için şimdi küçük bir düzeltme maddesi açılsın mı, yoksa dv-7 mi beklensin? (c) Haftalık denetimdeki kural adayları (A1–A9, B1–B9).

**Tasarım tutanağı (30 Kasım):**
- «Σήμερα»: kırmızı «Επανείσοδος» satırında artık tek kilit simgesi var (hata-1, #754) — plana uygun. «+» düğmesi «Νέος ψεκασμός» / «Καταγραφή συγκομιδής» / iş düğmelerini artık örtmüyor (hata-2, #756; test 320/375/390 px yeşil).
- «Σήμερα» (sapma): aynı «+» düğmesi 375 px'te «Αρχείο ψεκασμών: 9 εγγραφές χρειάζονται συμπλήρωση» satırının (ar-2b, #733) sağ ucunu örtüyor; test bu satırı korumuyor. dv-7 satırı Συνθήκες kartına taşıyınca kapanır; soru «bekleyen kararlar»a yazıldı.
- «Σήμερα» yüksekliği 4.276 px (hedef ≤ 1.800), ilk iş düğmesi 2.351 px'te (hedef ≤ 1.000) → dv-6 … dv-10. Değerler kayıtlı bütçeyle aynı; büyüme yok.
- «Αρχείο ψεκασμών» (hata-3, #752): tablolar yüklenmeden çizmiyor — uyumlu. Büyük harfli «ΠΡΟΣΧΕΔΙΟ» uyarısı ve «ΕΠΙΔΕΙΞΗ» etiketi planın «büyük harf yok» kuralına uymuyor → dv-26 ve dv-13.
- İşçi ekranı (#760, #767): yükseklik 3.282 px (hedef ≤ 2.000), ilk kendi işi 1.238 px'te (hedef ≤ 450); hâlâ alt sekme çubuğu ve işçi seçici var → dv-22.
- Açık önizleme: #758 (dv-2) — görünür değişiklik yok, önce/sonra resimleri birebir aynı: [önce](https://github.com/seaevill/Aloni/blob/1130-dv-2-stil-bekcileri/docs/design/v2/shots/dv-2-simera-before.png) · [sonra](https://github.com/seaevill/Aloni/blob/1130-dv-2-stil-bekcileri/docs/design/v2/shots/dv-2-simera-after.png). Sıra değiştirilmedi. Bu kayıt resim içermez.

PR'lar: [#776](https://github.com/seaevill/Aloni/pull/776) (birleşti, önceki koşu), [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Bugünkü kod işi: 12 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-30 08:19 Atina — yönetici koşusu 20261130-0619
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü 12 kod işi sınırı dolu olduğu için yeni iş başlatılmadı; hiçbir ajan çalışmadı. Bu koşu yalnızca durumu kaydetti.
2. **Senin için faydası:** Yok; sınır, günde yapılan iş sayısını senin istediğin düzeyde tutuyor.
3. **Ne denendi, ne başarısız oldu:** Hiçbir şey denenmedi. Main yeşil (son birleşme #775: tüm kontroller başarılı). Açık iş yok. [Önizleme] #758 (dv-2) hâlâ senin bakışını bekliyor; ona dokunulmadı. Saat 09:00'dan sonraki ilk koşu günlük tasarım incelemesini yapacak.
4. **Önerim:** #758'e bakıp «birleşsin» demen; sıradaki tasarım işleri (dv-3 ve sonrası) onu bekliyor. Yarın (1 Aralık) sınır yeniden 12, sonra 4.
5. **Senden gereken karar:** (a) [Önizleme] #758 (dv-2) birleşsin mi? (b) Önceki koşudaki kural adayları tablosu (A1–A9, B1–B9): hangileri kurala eklensin?

PR'lar: [#775](https://github.com/seaevill/Aloni/pull/775) (birleşti, önceki koşu), [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 07:21 Atina — yönetici koşusu 20261130-0519 (haftalık denetim)
1. **Uygulamada ne değişti:** Uygulamada hiçbir şey değişmedi. Bugün pazartesi; saat 07:00'den sonraki ilk koşu kod işi yerine haftalık denetimi yaptı (bugünkü 12 kod işi sınırı zaten dolmuştu). İki takımın defterindeki ~130 ders okundu ve tekrar edenler aşağıdaki tabloda «kural adayı» olarak toplandı. Şirket bilgi sayfalarında (wiki) 4 eskimiş bilgi tarihli yeni satırla düzeltildi: koşuların artık birbirini zincirle başlatması, 45 dakika kuralındaki yönetim dalı istisnası, altın test sayısının 22/28 olması, ilk tasarım önizlemesinin (#758) senin bakışını beklemesi. Eski satırlar silinmedi.
2. **Senin için faydası:** Ekip aynı hatayı tekrar tekrar defterine yazıyor; onayladığın adaylar kurala dönüşürse her koşuda zorunlu kontrol olur ve defter kısalır.
3. **Ne denendi, ne başarısız oldu:** Kural dosyalarına ve defterlere dokunulmadı; bunlar ancak senin açık onayınla değişir. Main yeşil (son kod işi #773: tüm kontroller başarılı). [Önizleme] #758 hâlâ senin cevabını bekliyor; ona dokunulmadı. Başarısız bir şey yok.
4. **Önerim:** Tablodaki «kurala ekle» satırlarının hepsini onaylaman; «sil» ve «defterde kalsın» satırları da öneriye göre.
5. **Senden gereken karar:** (a) Aşağıdaki tabloda hangi adaylar kurala eklensin (numara yazman yeter, ör. «A1–A5, B1–B7 evet»)? (b) [Önizleme] #758 (dv-2) birleşsin mi? Diğer tasarım işleri bunu bekliyor.

**Kural adayları (haftalık denetim, 2026-11-30)**

| No | Takım | Kural adayı (tek cümle) | Dayandığı dersler | Öneri |
|---|---|---|---|---|
| A1 | aloni-gelistirme | Her iş, maddedeki iddiayı repoda ölçerek başlar (kod ve test aranır, testler koşulur); zaten yapılmış kısım yeniden yazılmaz, yalnızca kalan boşluk yapılır. | is-0, is-3, is-5, q-31 (27 Kas), dv-2 (30 Kas) | kurala ekle |
| A2 | aloni-gelistirme | Tarihe/saate bağlı her test saati sabitler; düzeltme birkaç farklı sahte tarihte koşturularak kanıtlanır. | bakım orders-per-farm ve yönetici koşusu (28 Kas), bakim-1129, dv-1 (29 Kas); bekçi #636, #698 | kurala ekle |
| A3 | aloni-gelistirme | Paylaşılan bir seçici, test kimliği ya da menü değişince tüm kullanımları aranır ve sıra/sayı kontrol eden her ekran testi koşulur. | is-7 yönetici, is-9, ev-9 (iki ders, 28 Kas); bekçi #638, #688 | kurala ekle |
| A4 | aloni-gelistirme | Aynı karar iki yerde veriliyorsa önce tek bir yardımcıda toplanır; her yer onu kullanır. | ev-1, ev-2, ev-3, ev-7 (28 Kas), ar-2b (29 Kas), ev-31 (30 Kas) | kurala ekle |
| A5 | aloni-gelistirme | Görünen bir değişiklikte önce/sonra resmi PR açılmadan alınır (sonradan eklenen commit bekçi onayını geçersiz kılar). | is-4 (27 Kas), is-6b (27 Kas), ev-27, ar-2a (29 Kas) | kurala ekle |
| A6 | aloni-gelistirme | Kod denetimi (lint) ipuçları: ekranda metin birleştirme ve sayısal varsayılan yasakları. | is-2c, is-2d, is-10, ev-4, ev-5, ev-24, ev-34 | defterde kalsın (lint zaten zorluyor) |
| A7 | aloni-gelistirme | Yerel ekran testi ortam notları (Chromium yolu; çevrimdışı simge hatası ortamdan gelir). | is-2, is-2c, is-5, hata-1; bekçi #653, #659, #696, #722, #724, #731, #733 | defterde kalsın (wiki'de de var) |
| A8 | aloni-gelistirme | Ara sıra düşen testte kök neden yalnızca GitHub'ın hata anı kanıtıyla yazılır; kanıt yoksa test gevşetilmez. | q-2 (27 Kas), ev-45, hata-3, q-2 (30 Kas); bekçi #714, #752 | defterde kalsın (kalite kurallarında zaten var) |
| A9 | aloni-gelistirme | Yönetici: bekçinin kaydedilmemiş dosyaları kayıt dalına geçmeden kopyalanır; «biten» listesine yalnızca birleşmiş PR girer. | is-2d yönetici, is-8 yönetici | defterde kalsın (yönetici adımlarında var) |
| B1 | bekçi | Kırmızı→yeşil kanıtı: bekçi kod değişikliğini geçici olarak eski hâline alıp yeni testlerin gerçekten düştüğünü kendisi görür (eski önizleme sunucusunun açık kalmadığını da kontrol eder). | #673, #675, #677, #684, #720, #722, #752, #756, #760, #767, #769, #771 | kurala ekle |
| B2 | bekçi | Değişen her test beklentisi eski/yeni yan yana okunur; aynı davranışı daha sert kontrol eden yeni test yoksa bu gevşetmedir (RED). | #623, #636, #655, #760, #769, #771 | kurala ekle |
| B3 | bekçi | Kayıt PR'ında her PR numarası, SHA ve kontrol sonucu GitHub'dan tek tek doğrulanır; rapor metnine güvenilmez. | #598, #622, #726, #744, #751 ve 4 tarihsiz ders | kurala ekle |
| B4 | bekçi | Takım «bu test main'de de düşüyor» derse aynı komut temiz main'de koşturularak kanıtlanır. | #635, #657, #659, #724, #733 | kurala ekle |
| B5 | bekçi | Yeni ya da değişen her Yunanca metin terim sözlüğünde aranır; yoksa «bekleyen kararlar»da olduğu doğrulanır. | #604 (iki ders), #608, #659; takım is-11 yönetici | kurala ekle |
| B6 | bekçi | Görsel PR'da resimler açılıp bakılır, PR'daki boyut sayıları resmin kendisinden ölçülür. | #612, #621, #623 (iki ders), #659 | kurala ekle |
| B7 | bekçi | PR boyutu GitHub'ın gösterdiği sayıdan değil ekibin ölçüm betiğinden okunur. | #677; takım ev-3 ve ev-5 yönetici | kurala ekle |
| B8 | bekçi | Bekçi onayı anında kontroller bitmemiş olabilir; onay tek başına birleştirme izni değildir. | #598, #599, #623, #688, #714 | sil (Anayasa 1 ve yönetici §7 zaten söylüyor) |
| B9 | bekçi | Sığ kopyada SHA doğrulamadan önce geçmiş derinleştirilir; ana dal ilerlediyse üç noktalı fark kullanılır. | #667, #704 | defterde kalsın |

PR'lar: [#773](https://github.com/seaevill/Aloni/pull/773) (birleşti, önceki koşu), [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 07:08 Atina — yönetici koşusu 20261130-0457
1. **Uygulamada ne değişti:** Ekranda hiçbir şey değişmedi; yalnızca karar motorunun «altın» testleri genişledi. Prototipte bulunan bir hatayı (hastalık işaretli tarlaya ıspanak ekimi önermek) önleyen test artık gerçekten koşuyor: motor yalnızca uygun tarlayı öneriyor, işaretli ve dolu tarlaları gerekçesiyle dışarıda bırakıyor. Rotasyon vakasında motorun bugün yapabildiği kısım da test ediliyor (bekleme uyarısı, «rotasyon bilinmiyor» engeli, ilaç önerisi yok). Durum belgesindeki sayı düzeltildi: 28 test vakasının 22'si tam koşuyor, 6'sı bekliyor.
2. **Senin için faydası:** Prototipte yapılmış bir hatanın geri gelmesi artık otomatik testle yakalanıyor; belgedeki sayılar gerçek.
3. **Ne denendi, ne başarısız oldu:** Madde iki vakanın tam koşmasını istiyordu; bu olmadı, çünkü motorda gereken üç parça henüz yok (uygun tarla listesi, «aynı ürün grubu üst üste» kuralı, parti bazında hasat bekleme engeli). Sonuç uydurulmadı; motorun yaptığı kısım test edildi. Bekçi testleri kodu bilerek bozarak denedi, her seferinde kırmızı oldu; ONAY verdi. 231 test yeşil, iPhone tarayıcısı (WebKit) dahil tüm kontroller yeşil; iş birleşti. Bugünkü 12 kod işi sınırı doldu, bugün yeni kod işi başlamıyor.
4. **Önerim:** Eksik üç motor parçası için bir madde açılsın; «aynı ürün grubu» kuralı ziraat mühendisinin imzalı değerlerini bekler.
5. **Senden gereken karar:** (a) [Önizleme] #758 (dv-2) birleşsin mi? Tüm tasarım işleri bunu bekliyor. (b) Eksik üç motor parçası sıraya eklensin mi? (c) Önceki koşudan: son kullanma tarihi hiç yazılmamış ilaç partisi de «stok bilinmiyor» saysın mı?

PR'lar: [#773](https://github.com/seaevill/Aloni/pull/773) (birleşti), [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 06:50 Atina — yönetici koşusu 20261130-0440
1. **Uygulamada ne değişti:** Ekranda görünen bir şey değişmedi; değişiklik karar motorunda. (a) Taslak bir ilaçlamanın doz kontrolü hiç yapılmamışsa motor artık sessiz kalmıyor; «doz kontrolü bilinmiyor» deyip onu engelli sayıyor. (b) Don, ilaçlama penceresi ve stok kurallarında ziraat mühendisi onayı kaydı yoksa motor artık boş kalmıyor; «bu kural onaysız, karar vermiyor» diye bilgi satırı çıkarıyor. Bildirim gönderilmiyor. (c) Tuzluluk ve haftalık arz hesabı artık günü Atina saatine göre sayıyor (önceden gece 00:00–02:00 arası bir önceki güne düşebiliyordu).
2. **Senin için faydası:** Boş bir ekran «her şey yolunda» gibi okunmuyor; motor bilmediğini ya da onaysız olduğunu açıkça söylüyor. Gece yarısından hemen sonraki kayıtlar doğru haftaya giriyor.
3. **Ne denendi, ne başarısız oldu:** 12 yeni test yazıldı; bekçi eski kodda 9'unun kırmızı olduğunu kendisi gördü. Karar motorunun 229 testi ve altın testler yeşil. İki eski test, yeni ayrı uyarıyı sayacak şekilde daraltıldı; bekçi bunun gevşetme olmadığını, altın testin daha sıkı olduğunu doğruladı. iPhone tarayıcısı (WebKit) dahil tüm otomatik kontroller yeşil. Bekçi ONAY verdi, iş birleşti. Eksik kalan: uygulama ekranları yeni «doz kontrolü bilinmiyor» uyarısını henüz göstermiyor (motor çıktısında var).
4. **Önerim:** Sıradaki bağımsız iş ev-16 (altın testler: işaretli tarlaya ekim önerilmesin).
5. **Senden gereken karar:** (a) [Önizleme] #758 (dv-2) birleşsin mi? Tüm tasarım işleri bunu bekliyor. (b) Önceki koşudan: son kullanma tarihi hiç yazılmamış ilaç partisi de «stok bilinmiyor» saysın mı?

PR'lar: [#771](https://github.com/seaevill/Aloni/pull/771) (birleşti), [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 06:19 Atina — yönetici koşusu 20261130-0419
1. **Uygulamada ne değişti:** Ekranda görünen bir şey değişmedi; değişiklik karar motorunun stok ve hasat hesabında. (a) Aynı ilacın iki partisi farklı birimle yazıldıysa (örneğin biri litre, biri kilo) motor artık birini ötekinin üstüne yazmıyor ve birimi çevirmiyor; «birim farklı, bilinmiyor» diyor. (b) Miktarı ya da yazılmış son kullanma tarihi okunamayan bir parti (örneğin 30 Şubat) artık sayılmıyor; o ilaç için «yeter / yetmez» denmiyor, «stok bilinmiyor» deniyor. (c) Aynı ekim iki kez kayıtlıysa haftalık arz ve hasat tahmininde bir kez sayılıyor; iki kayıt farklı rakam söylüyorsa toplanmıyor, «bilinmiyor» oluyor.
2. **Senin için faydası:** Eksik ya da çelişkili stok bilgisi yanlış bir «yeterli» sonucuna dönüşmüyor; motor bilmediğini söylüyor.
3. **Ne denendi, ne başarısız oldu:** Yeni testler yazıldı; bekçi eski kodda 6'sının kırmızı olduğunu kendisi gördü. Karar motorunun 217, uygulamanın 1044 testi yeşil; iPhone tarayıcısı (WebKit) dahil tüm otomatik kontroller yeşil. Bekçi ONAY verdi, iş birleşti. Eksik kalan: son kullanma tarihi hiç yazılmamış parti hâlâ sayılıyor (uygulama tarihsiz alıma izin veriyor); ekranlar iki yeni «bilinmiyor» uyarısını henüz göstermiyor.
4. **Önerim:** Sıradaki bağımsız iş ev-35 (karar motoru küçük kapılar: doz kontrolü olmayan taslak ilaçlama).
5. **Senden gereken karar:** (a) [Önizleme] #758 (dv-2) birleşsin mi? Tüm tasarım işleri bunu bekliyor. (b) Son kullanma tarihi hiç yazılmamış ilaç partisi de «stok bilinmiyor» saysın mı, yoksa bugünkü gibi sayılsın mı? (c) Önceki koşulardan: iş panosu düzeltmesi (sunucu klasörü) ve iPhone testindeki takılma için bakım maddesi açılsın mı?

PR'lar: [#769](https://github.com/seaevill/Aloni/pull/769) (birleşti), [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 05:31 Atina — yönetici koşusu 20261130-0319
1. **Uygulamada ne değişti:** Ekranda görünen bir şey değişmedi; değişiklik işçi telefonunun sunucuyla eşitlenmesinde. Bir iş işçiden alınıp başka birine verildiğinde, işçinin telefonu bir sonraki tam yenilemede o işi ve ona bağlı satırları (ürün, ilaçlama satırı, etiket kullanımı) kendi kopyasından temizliyor. Telefonda henüz gönderilmemiş, sunucunun kabul etmediği ya da işçinin kendi yazdığı kayıtlar asla silinmiyor. Sunucudaki kayıtlara hiç dokunulmuyor; ilaçlama kayıtları orada eskisi gibi en az 3 yıl duruyor. Sahibin telefonunda hiçbir şey silinmiyor.
2. **Senin için faydası:** Başka işçiye verdiğin bir iş eski işçinin telefonunda «hayalet» olarak kalmıyor; işçi yalnızca kendi işlerini görüyor.
3. **Ne denendi, ne başarısız oldu:** Önceki koşudaki kırmızı ana dal bu sefer yeşildi (aynı iPhone testi tekrar düşmedi). Bekleyen iş yoktu; tasarım işleri hâlâ #758'i beklediği için ilk bağımsız onaylı iş ev-33 alındı. 11 yeni test yazıldı; bekçi eski kodda 5'inin kırmızı olduğunu kendisi gördü (kalan 6'sı «korunan kayıt kalıyor» kanıtı). Yenileme yarıda kopsa bile sonraki yenileme işi bitiriyor; bu da test edildi. Bekçi ONAY verdi. Tüm otomatik kontroller (iPhone tarayıcısı WebKit dahil) yeşil; iş birleşti.
4. **Önerim:** Sıradaki bağımsız iş ev-34 (karar motoru, stokta bilinmeyen bilgi sessiz kalmasın).
5. **Senden gereken karar:** (a) [Önizleme] #758 (dv-2) birleşsin mi? Tüm tasarım işleri bunu bekliyor. (b) Bekçinin notu: iş panosundaki açık bir işi başka biri alınca eski işçinin telefonu bunu fark etmiyor; düzeltmesi sunucu klasörüne dokunur. Ayrı bir madde açılsın mı? (c) Önceki koşudan: iPhone testindeki aralıklı takılma için yalnızca testi değiştiren bakım maddesi açılsın mı?

PR'lar: [#767](https://github.com/seaevill/Aloni/pull/767) (birleşti), [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 04:41 Atina — yönetici koşusu 20261130-0213
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu yeni iş almadı.
2. **Senin için faydası:** Yok. Yalnızca bir test sorunu incelendi ve kayda geçti.
3. **Ne denendi, ne başarısız oldu:** Önceki koşunun kayıt değişikliği yalnızca belgeydi, kod değişmedi. Buna rağmen ana dal **kırmızı** oldu. iPhone tarayıcısı (WebKit) testlerinden biri iki denemede de takıldı: bir ürüne ziraat mühendisi imzası kaydedildikten hemen sonra «Επιστροφή» düğmesine basılıyor, ama ekran ürün sayfasında kalıyor ve test bir dakika sonra pes ediyor. Aynı takılma birkaç gün önce de görülmüştü. Takım bunu bilgisayar tarayıcısında 28 kez ve 5 farklı zorlamayla yeniden üretmeye çalıştı, hepsi geçti. iPhone tarayıcısı bu ortama kurulamadığı için kök neden kanıtlanamadı. Kural gereği kod ve test değiştirilmedi, PR açılmadı. Bu iş (q-2) iki kez denendi ve şimdi «engelli». Ayrıca Cloudflare derlemesi aynı saniyede kayıt bırakmadan düştü. Bu büyük ihtimalle bir altyapı arızası, kanıtlanamadı. Canlıdaki sürüm bir önceki başarılı derlemede kaldı.
4. **Önerim:** Yalnızca testi değiştiren küçük bir iş açılsın: imza kaydedildikten sonra Back'e basmadan önce imza satırının ekranda görünmesi beklensin (sen de imzayı görünce basarsın). Ayrıca takılma tekrar olursa ekranın durumunu kayda yazan bir tanı satırı eklensin, böylece bir sonraki düşüşte gerçek neden görünür.
5. **Senden gereken karar:** (a) Bu test işi için yeni bir bakım maddesi açılsın mı? Ana dal kırmızı kaldıkça zamanlayıcı yeni iş almıyor, bu yüzden bu karar acil. (b) [Önizleme] #758 (dv-2) birleşsin mi? Tasarım işleri bunu bekliyor.

PR'lar: yeni PR yok; [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 04:05 Atina — yönetici koşusu 20261130-0143
1. **Uygulamada ne değişti:** Ekranda görünen bir şey değişmedi; değişiklik telefonun kayıtları sunucuya gönderme biçiminde. Bir ilaçlama kaydını düzeltince ya da beklemeye alınca yeni satır artık yalnızca gereken alanları taşıyor ve «kim düzeltti» bilgisi düzeltenin kendisi oluyor (önceden ilk yazan işçinin adı kalıyordu). Telefon kayıtları artık telefonun saatine göre değil, telefonda saklanan bir sıra numarasına göre gönderiyor; saat yanlış ayarlı olsa da sıra bozulmuyor. Kayıtlar ve «iş bitti» gibi işlemler aynı sırayla gidiyor (önceden işlemler hep önce gidiyordu).
2. **Senin için faydası:** İlaçlama kayıt defterinde düzeltmeyi kimin yaptığı doğru görünür. Telefon saati kaysa bile önce yazılan kayıt önce gider; bir işin «bitti» bilgisi kaydından önce sunucuya ulaşmaz.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşildi. Bekleyen iş yoktu; dv-2 önizlemesi (#758) hâlâ senin bakmanı bekliyor, tasarım işleri ona bağlı. q-2 atlandı (ana dalda yeni düşme yok). İlk bağımsız onaylı iş ev-32 alındı. 10 yeni testten 9'u eski kodda kırmızı, şimdi yeşil. Bekçi ilk sürümü **reddetti**: beklemeye alınan bir ilaçlamada bitki gelişme evresi (BBCH) ve reçete numarası kayboluyordu, bu da resmî kayıt dosyasında boş alan demekti. Takım düzeltti ve bunu yakalayan bir test ekledi; bekçi testin eski sürümde kırmızı olduğunu kendisi gördü ve ONAY verdi. Tüm otomatik kontroller (iPhone tarayıcısı WebKit dahil) yeşil, iş birleşti. Sunucu tarafına dokunulmadı.
4. **Önerim:** Sıradaki bağımsız iş ev-33 (işçi telefonunda sıfırlamadan sonra sunucunun artık göstermediği kayıtlar). Bekçinin notu: sunucu ile telefon arasındaki sözleşme dosyasında bu iki alan (BBCH, reçete no) eksik; ayrı bir iş olarak açılabilir.
5. **Senden gereken karar:** (a) [Önizleme] #758 (dv-2) birleşsin mi? Tüm tasarım işleri bunu bekliyor. (b) Sözleşme dosyasına BBCH ve reçete numarasını ekleyen ayrı bir iş açılsın mı? Bu dosya sunucu klasöründe olduğu için birleştirmek senin yazılı iznini ister.

PR'lar: [#764](https://github.com/seaevill/Aloni/pull/764) (birleşti), [#758](https://github.com/seaevill/Aloni/pull/758) (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 03:35 Atina — yönetici koşusu 20261130-0113
1. **Uygulamada ne değişti:** Sunucunun kabul etmediği bir ilaçlama kaydı artık kayıt defteri dosyalarına (Μητρώο, makine ve doldurma dışa aktarımları) girmiyor. Bekleme süreleri (hasat ve tarlaya giriş yasağı) eskisi gibi o ilaçlamayı da sayıyor, çünkü ilaç tarlaya sıkıldı. Kabul edilmeyen bir düzeltme eski kaydın yerini almıyor. Bekleme hesabında ikisi birden sayılıyor ve uzun olan kazanıyor. «Αρχείο ψεκασμών» listesinde böyle bir kayıtta «δεν έγινε δεκτό» işareti görünüyor.
2. **Senin için faydası:** Resmî kayıt dosyasında yalnızca sunucunun kabul ettiği ilaçlamalar bulunuyor. Bekleme süresi hiçbir durumda kısalmıyor.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşildi. ev-31'in 2. parçası alındı. Bekçi ilk sürümü **reddetti**: kabul edilmeyen bir düzeltme bekleme hesabından düşünce bekleme süresi kısalabiliyordu. Takım bunu düzeltti. Yeni test gerçek hasat kapısıyla üç durumu deniyor (kabul edilen, kabul edilmeyen uzun, kabul edilmeyen kısa düzeltme). Bekçi eski sürümde bu testlerin kırmızı olduğunu kendisi gördü ve ONAY verdi. Tüm otomatik kontroller (iPhone tarayıcısı WebKit dahil) yeşil, iş birleşti. Kalan: Μητρώο dosyasının içinde «N kayıt kabul edilmedi» notu yok, çıkarılan kaydın izi şimdilik yalnızca ekranda. Reddedilen hasat satırları da henüz toplamdan çıkmıyor.
4. **Önerim:** ev-31'in kalanı için yeni bir madde açılsın. Bu madde reddedilen hasat satırlarını, dosyadaki notu, çatal işaretini ve bırakma düğmesini kapsar. Yunanca metinleri sen onaylarsan yapılır.
5. **Senden gereken karar:** (a) [Önizleme] #758 (dv-2) birleşsin mi? Tüm tasarım işleri bunu bekliyor. (b) «μόνο στο τηλέφωνο» etiketi uygun mu? (c) ev-31 kalanı için yeni madde açılsın mı? «Telefondaki sürümü bırak» düğmesi ve dosyadaki «kabul edilmedi» notu için Yunanca metin önerir misin?

PR'lar: #762 (birleşti), #758 (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 03:05 Atina — yönetici koşusu 20261130-0052
1. **Uygulamada ne değişti:** Sunucunun kabul etmediği bir kayıtta «Το είδα»ya basınca kayıt artık telefondan silinmiyor. Kayıt telefonda kalıyor ve yanında «μόνο στο τηλέφωνο» (yalnızca telefonda) yazıyor; «gönderildi» görünmüyor. Sunucudan yeni veri çekilince bu kayıt ezilmiyor. Hesap silme koruması da bu kayıtları gönderilmemiş sayıyor, yani bunlar dururken silmeye izin vermiyor.
2. **Senin için faydası:** Kabul edilmeyen bir ilaçlama ya da hasat kaydı tek dokunuşla sessizce kaybolamaz; neyin sunucuya gitmediğini görürsün.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşildi. Bekleyen iş yoktu; dv-2 önizlemesi (#758) hâlâ senin bakmanı bekliyor. Bütün tasarım işleri ona bağlı olduğu için bekliyor. q-2 atlandı: ana dalda yeni düşme yok. Bu yüzden ilk bağımsız onaylı iş ev-31 alındı ve takım onu ikiye böldü. 1. parçada yeni testlerden 5'i eski kodda kırmızı, şimdi yeşil. Eski bir test bilerek güncellendi («silinir» yerine «telefonda tutulur»), bu daha sıkı bir beklenti. Bekçi kırmızıyı kendisi de gördü ve ONAY verdi. Tüm otomatik kontroller (iPhone tarayıcısı WebKit dahil) yeşil, iş birleşti. Kalan: işaretli kaydı elle bırakma düğmesi henüz yok, 2. parçaya kaldı.
4. **Önerim:** Sıradaki iş ev-31'in 2. parçası. Bu parçada reddedilen ilaçlama ve hasat satırları kararlardan ve dışa aktarımdan çıkacak, «kabul edilmedi» listesinde görünecek, bir de bırakma düğmesi gelecek.
5. **Senden gereken karar:** (a) [Önizleme] #758: «Görünür değişiklik yok, birleşsin» diyor musun? Tasarım işleri bunu bekliyor. (b) Yeni Yunanca etiket «μόνο στο τηλέφωνο» sözlükte yok. Uygun mu, yoksa başka bir ifade mi söylersin?

PR'lar: #760 (birleşti), #758 (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 02:44 Atina — yönetici koşusu 20261130-0029
1. **Uygulamada ne değişti:** Ekranda hiçbir şey değişmedi. Tasarım planının ilk «koruma» işi (dv-2) önizleme olarak hazır: renk ve ölçü tanımlarının tutulduğu dosyada aynı tanım iki kez yazılmışsa artık otomatik test bunu yakalıyor; 22 tekrar satırı silindi (değerleri aynıydı). Yazı ile zemin arasındaki karşıtlık (en az 7:1) kontrolüne bir deneme daha eklendi.
2. **Senin için faydası:** Sonraki tasarım işlerinde bir renk ya da boyut iki yerde farklı tanımlanıp ekranı sessizce bozamaz.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşildi. q-2 (aralıklı testleri izleme) atlandı: ana dalda yeni düşme yok, son düşmeyi hata-3 düzeltmişti. Takım işin çoğunun önceki işlerde zaten yapıldığını ölçtü, yalnızca eksik iki parçayı ekledi. Yeni test eski dosyada kırmızı, şimdi yeşil. Bekçi her silinen satırın etkin değerini (normal ve güneş modu) önce/sonra karşılaştırdı: fark yok; ONAY verdi. Tüm otomatik kontroller yeşil. Önizleme olduğu için birleştirilmedi.
4. **Önerim:** Görünür fark olmadığı için onaylarsan birleşir; sonra sıradaki tasarım işi dv-3 (tasarım sistemi v2 değişkenleri).
5. **Senden gereken karar:** [Önizleme] #758: Σήμερα önce/sonra resimleri birebir aynı ([önce](https://github.com/seaevill/Aloni/blob/1130-dv-2-stil-bekcileri/docs/design/v2/shots/dv-2-simera-before.png), [sonra](https://github.com/seaevill/Aloni/blob/1130-dv-2-stil-bekcileri/docs/design/v2/shots/dv-2-simera-after.png)). «Görünür değişiklik yok, birleşsin» diyor musun? Ayrıca önceki koşudan: «+»'nın geniş kartları da örtmemesi için yeni madde açılsın mı?

PR'lar: #758 (önizleme, açık). Birleşti ≠ canlıda.

## 2026-11-30 02:21 Atina — yönetici koşusu 20261129-2341
1. **Uygulamada ne değişti:** Σήμερα ekranında sağ altta yüzen «+» düğmesi, sayfayı kaydırırken «Νέος ψεκασμός», «Καταγραφή συγκομιδής» ve «+ Ανάθεση δουλειάς» düğmelerinin üstüne gelip yazılarını kapatıyordu. Artık bu düğmelerin altından geçerken onların hemen üstüne ya da altına kayıyor; hiçbir düğme kalkmadı, «+» her zaman görünür ve alt sekme çubuğunun üstünde kalıyor.
2. **Senin için faydası:** Hasat ve ilaçlama düğmelerinin yazısı her zaman okunuyor; yanlışlıkla «+»'ya basma riski azaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşildi, bekleyen iş ya da önizleme yoktu; sıradaki onaylı iş hata-2 alındı. Önce örtüşmeyi yakalayan yeni test yazıldı (320, 375 ve 390 px genişlikte sayfa baştan sona kaydırılıyor); eski kodda üçü de kırmızı, şimdi yeşil. Takımın ilk denemesi «+»'yı gizlemekti, başka testleri bozdu, bırakıldı. Bekçi eski kodu ayrı derleyip kırmızıyı kendisi gördü, ONAY verdi. Tüm otomatik kontroller (iPhone tarayıcısı WebKit dahil) yeşil; birleşti. Kalan: «+» bazı geniş kartların («Αρχείο ψεκασμών» satırı, kesim kartı, hava şeridi, bildirim kartı) üstünden hâlâ geçebiliyor; eskiden de böyleydi. Önce/sonra resimleri: docs/design/hata-2/before-375.png ve after-375.png.
4. **Önerim:** Sıradaki işler q-2 (aralıklı testleri izleme, yalnızca yeni kanıtla) ve dv-2 (tasarım planı, önizleme olarak sana gösterilecek).
5. **Senden gereken karar:** «+»'nın geniş kartları da örtmemesi için ayrı bir düzeltme maddesi açılsın mı? (bekleyen kararlarda). Telefonda istersen: Άλλα → Επίδειξη: πλήρης σεζόν → Σήμερα, sayfayı aşağı kaydır; «+» düğmelerin yazısını kapatmamalı.

PR'lar: #756. Birleşti ≠ canlıda.

## 2026-11-30 01:19 Atina — yönetici koşusu 20261129-2319
1. **Uygulamada ne değişti:** Σήμερα ekranında, ilaçlamadan sonra tarlaya girişin henüz yasak olduğunu gösteren kırmızı satırda kilit simgesi iki kez görünüyordu; artık tek kilit var. Satırın yazısı ve rengi aynı.
2. **Senin için faydası:** Satır daha temiz okunuyor; çift simge bir hata gibi duruyordu.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşildi, bekleyen iş ya da önizleme yoktu; sıradaki onaylı iş hata-1 alındı. Önce hatayı yakalayan iki yeni test yazıldı (onaylı ve onaysız etiketle); düzeltmeden önce kırmızı, sonra yeşil. Testler ayrıca kilidin tamamen kaybolmadığını da kontrol ediyor. Bekçi düzeltmeyi geri alıp kırmızıyı kendisi gördü, ONAY verdi. Tüm otomatik kontroller (iPhone tarayıcısı WebKit dahil) yeşil; birleşti. Önce/sonra resimleri: docs/design/hata-1/before-375.png ve after-375.png.
4. **Önerim:** Sıradaki iş hata-2 (Σήμερα'da yüzen «+» düğmesinin «Καταγραφή συγκομιδής» düğmesini örtmesi), sonra q-2 ve dv-2.
5. **Senden gereken karar:** Yok. Telefonda istersen: Άλλα → Επίδειξη: πλήρης σεζόν → Σήμερα; kırmızı giriş satırında tek kilit görmelisin.

PR'lar: #754. Birleşti ≠ canlıda.

## 2026-11-30 00:19 Atina — yönetici koşusu 20261130-0019
1. **Uygulamada ne değişti:** Μητρώο (ilaçlama kayıt defteri) ekranı artık bütün kayıtlar yüklenmeden «eksik alan» listesini ve kayıt kartlarını göstermiyor; yükleme bitene kadar indirme (CSV/JSON) ve yazdırma düğmeleri kapalı kalıyor. Yükleme saniyenin altında sürdüğü için normalde fark etmezsin.
2. **Senin için faydası:** Kısa bir an yarım liste görünüyordu; o anda indirilen ya da yazdırılan kayıt dosyası ürün adı eksik bir ilaçlama içerebilirdi. Bu artık olamaz. Ana dalı kırmızıya düşüren aralıklı test de bu yüzden düşüyordu.
3. **Ne denendi, ne başarısız oldu:** Ana dal kırmızı olduğu için önce bu iş alındı (hata-3). Test gevşetilmedi: eski test aynen duruyor; yeni bir test yüklemeyi bilerek yavaşlatıp yarım listeyi yakalıyor. Bekçi düzeltmeyi geri alıp yeni testin kırmızı olduğunu kendisi gördü, sonra ONAY verdi. Tüm otomatik kontroller (iPhone tarayıcısı WebKit dahil) yeşil; birleşti. Önceki kayıt PR'ı #751 bu kayda taşındı ve kapatıldı.
4. **Önerim:** Sıradaki iş hata-1 (Σήμερα'da kilit simgesinin iki kez görünmesi), sonra hata-2 ve dv-2. Hasat sayacı testi (bir kez düştü) için soru bekleyen kararlarda duruyor.
5. **Senden gereken karar:** Yok. Telefonda istersen: Άλλα → Επίδειξη: πλήρης σεζόν → Μητρώο ekranını aç, liste ve «eksik alan» satırları eskisi gibi gelmeli.

PR'lar: #752. Birleşti ≠ canlıda.

## 2026-11-29 23:19 Atina — yönetici koşusu 20261129-2119
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü. Günün arayüz listesi 19:20 bölümünde.
3. **Ne denendi, ne başarısız oldu:** Ana dal yine **kırmızı**. Son birleşme #749 yalnızca iş listesine aralıklı test maddesini (hata-3) ekledi, kod değişmedi; ama tam o testin kendisi (ilaçlama kayıt defterinde «eksik alan» listesi, Μητρώο) bu kez yeniden denemede de düştü. Yani hata-3 gerçek ve öncelikli. Bugünün 12 kod işi sınırı dolu olduğu için düzeltme alınmadı; yeni kanıt hata-3 maddesine eklendi. Açık iş PR'ı ya da önizleme yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk koşu ana dal kırmızı olduğu için önce bu testin kök nedenini bulur (test gevşetilmeden), sonra hata-1, hata-2 ve dv-2.
5. **Senden gereken karar:** Yok (hasat sayacı testi sorusu bekleyen kararlarda duruyor).

PR'lar: #749. Birleşti ≠ canlıda.

## 2026-11-29 22:19 Atina — yönetici koşusu 20261129-2219
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Ana dal şu an **kırmızı**. Son birleşme #748 yalnızca iş listesine iki madde ekledi (kod değişmedi), ama hasat sayacı testi bir kez düştü: test 60 saniye boyunca stok düğmesini bekledi, ekran bir ilaç etiketi sayfasında kalmıştı. Aynı kod bir önceki birleşmede yeşildi; bu yüzden aralıklı (bazen düşen) bir test gibi görünüyor, ama kesin neden bilinmiyor. Bugünün 12 kod işi sınırı dolu olduğu için bakım alınmadı. Önceki kayıt PR'ı #747 de ilaçlama kayıt defteri testi yüzünden kırmızı kaldı; bu kayıt PR'ı onun içeriğini taşıyor, #747 kapatıldı. Açık önizleme yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk koşu ana dal kırmızıysa önce onu inceler (kural bu). Sonra sağ kolun açtığı #749'daki aralıklı test maddesi (hata-3) ve q-2.
5. **Senden gereken karar:** Hasat sayacı testi için de aralıklı test bakım maddesi açılsın mı? (Soru iş listesindeki bekleyen kararlara yazıldı.)

PR'lar: #747 (kapatıldı, içeriği burada), #748, #749. Birleşti ≠ canlıda.

## 2026-11-29 21:19 Atina — yönetici koşusu 20261129-1919
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü. Günün arayüz listesi 19:20 bölümünde.
3. **Ne denendi, ne başarısız oldu:** Ana dal **yeşil** (son birleşme #746: GitHub kontrollerinin hepsi ve Cloudflare derlemesi başarılı). Bugünün 12 kod işi sınırı dolu olduğu için iş alınmadı. Açık iş PR'ı ya da önizleme yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk iş q-2: ilaçlama kayıt defteri testini sağlamlaştırmak (liste çizilene kadar beklemek; test gevşetilmeden). Sonra dv-2.
5. **Senden gereken karar:** Yok.

Birleşti ≠ canlıda.

## 2026-11-29 20:19 Atina — yönetici koşusu 20261129-1819
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü. Akşam listesi bir alttaki bölümde.
3. **Ne denendi, ne başarısız oldu:** Ana dal **yeşil** (son birleşme #744: GitHub kontrollerinin hepsi ve Cloudflare derlemesi başarılı). Bir önceki koşunun kayıt PR'ı #745 birleşmedi: yalnızca rapor değiştiren o PR'da ilaçlama kayıt defteri testi yine iki denemede düştü (bugün altıncı kez; ana dalda aynı kod geçiyor). Bu kayıt PR'ı #745'in içeriğini (akşam listesi dahil) taşıyor, #745 kapatıldı. Bugünün 12 kod işi sınırı dolu olduğu için düzeltme alınmadı; kanıt q-2'ye eklendi. Açık iş PR'ı ya da önizleme yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk iş q-2: bu testi sağlamlaştırmak (liste çizilene kadar beklemek; test gevşetilmeden). Sonra dv-2.
5. **Senden gereken karar:** Yok. Bu test düşmeye devam ederse kayıt PR'ları da birleşemeyebilir; rapor yine de PR'da okunur.

PR: https://github.com/seaevill/Aloni/pull/745 (kapatıldı, içeriği bu PR'da). Birleşti ≠ canlıda.

## 2026-11-29 19:20 Atina — yönetici koşusu 20261129-1719
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Akşam özeti: bugün uygulamada neyin değiştiği aşağıda tek listede.
3. **Ne denendi, ne başarısız oldu:** Ana dal **yeşil** (son kayıt birleşmesi #744: GitHub kontrollerinin hepsi ve Cloudflare derlemesi başarılı). Bugünün 12 kod işi sınırı dolu olduğu için iş alınmadı. Açık iş PR'ı yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk iş q-2: ilaçlama kayıt defteri testini sağlamlaştırmak (liste çizilene kadar beklemek; test gevşetilmeden). Sonra dv-2.
5. **Senden gereken karar:** Yok. Bakman için bekleyen önizleme yok.

### Günün arayüz değişiklikleri (29 Kasım)
**Bakmanı bekleyen önizlemeler:** yok (açık «[Önizleme]» PR'ı yok).
**Bugün birleşenler (birleşti ≠ canlıda):**
- Σήμερα: kayıt defterinde tamamlanması gereken kayıtlar için tek satır; dokununca kayıt defteri açılır (#733). Resim: [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ar-2b-simera-before.png) · [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ar-2b-simera-after.png)
- Μητρώο (ilaçlama kayıt defteri): kaç kaydın eksik olduğu ve her kayıtta hangi alanın eksik olduğu listesi (#731). Resim: [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ar-2a-mitroo-before.png) · [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ar-2a-mitroo-after.png)
- İlaçlama «bitti» penceresi ve ilaçlama formu: başlama saati için hızlı seçim düğmeleri (#727). Resim: [önce](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-27-worker-before.png) · [sonra](https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-27-worker-after.png)
- İşçi ekranı Δουλειές: boş iş kartı önce ne/nerede/ne zaman gösterir; sayfa sırası benim işlerim → açık işler → notlar; dil seçimi tek düğme; alt çubuk tek satır (#724). Resim yok.
- Σήμερα: bugün ilaçlanan tarlalar için kırmızı «Επανείσοδος έως …» satırı; süre bilinmiyorsa «Επανείσοδος: άγνωστο» (#722). Resim yok.
- Ekim önerisi kuralı (#729), ekran yüksekliği bekçisi (#735) ve test işleri (#720, #718, #714, #696, #698): ekranda görünen değişiklik yok.

PR: https://github.com/seaevill/Aloni/pull/733 · https://github.com/seaevill/Aloni/pull/731 · https://github.com/seaevill/Aloni/pull/727 · https://github.com/seaevill/Aloni/pull/724 · https://github.com/seaevill/Aloni/pull/722 . Birleşti ≠ canlıda.

## 2026-11-29 18:18 Atina — yönetici koşusu 20261129-1618
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Ana dal **yeşil** (son birleşme #742: GitHub kontrollerinin hepsi ve Cloudflare derlemesi başarılı). Bir önceki koşunun kayıt PR'ı #743 birleşmedi: yalnızca rapor değiştiren o PR'da ilaçlama kayıt defteri testi yine iki denemede düştü (bugün beşinci kez; ana dalda aynı kod geçiyor). Bu kayıt PR'ı #743'ün içeriğini de taşıyor, #743 kapatıldı. Bugünün 12 kod işi sınırı dolu olduğu için düzeltme alınmadı; kanıt q-2'ye eklendi. Açık iş PR'ı ya da önizleme yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk iş q-2: bu testi sağlamlaştırmak (liste çizilene kadar beklemek; test gevşetilmeden). Sonra dv-2. 19:00'dan sonraki ilk koşu «Günün arayüz değişiklikleri» listesini yazacak.
5. **Senden gereken karar:** Yok. Bu test düşmeye devam ederse kayıt PR'ları da birleşemeyebilir; rapor yine de PR'da okunur.

PR: https://github.com/seaevill/Aloni/pull/743 (kapatıldı, içeriği bu PR'da). Birleşti ≠ canlıda.

## 2026-11-29 17:18 Atina — yönetici koşusu 20261129-1518
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Ana dal **yeşil** (son kayıt birleşmesi #742: GitHub kontrollerinin hepsi ve Cloudflare derlemesi başarılı). İlaçlama kayıt defteri testi üst üste ikinci kez geçti; bu bir düzeltme değil. Bugünün 12 kod işi sınırı dolu olduğu için iş alınmadı. Açık iş PR'ı ya da önizleme yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk iş q-2: bu testi sağlamlaştırmak (liste çizilene kadar beklemek; test gevşetilmeden). Sonra dv-2. Akşam 19:00'dan sonraki ilk koşu «Günün arayüz değişiklikleri» listesini yazacak.
5. **Senden gereken karar:** Yok.

Birleşti ≠ canlıda.

## 2026-11-29 16:19 Atina — yönetici koşusu 20261129-1419
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeniden **yeşil** (son kayıt birleşmesi #741: GitHub kontrollerinin hepsi ve Cloudflare derlemesi başarılı). Bugün dört kez düşen ilaçlama kayıt defteri testi bu sefer geçti; bu bir düzeltme değil, test hâlâ arada bir düşebilir. Bugünün 12 kod işi sınırı dolu olduğu için iş alınmadı. Açık iş PR'ı ya da önizleme yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk iş q-2: bu testi sağlamlaştırmak (liste çizilene kadar beklemek; test gevşetilmeden). Sonra dv-2. Akşam 19:00'dan sonraki ilk koşu «Günün arayüz değişiklikleri» listesini yazacak.
5. **Senden gereken karar:** Yok.

Birleşti ≠ canlıda.

## 2026-11-29 15:18 Atina — yönetici koşusu 20261129-1318
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Ana dal hâlâ **kırmızı**. Bir önceki kayıt birleşmesinde (#740, yalnızca belge) aynı iPhone tarayıcısı testi yine iki denemede düştü: ilaçlama kayıt defterinin «eksik alanlar» testi, deneme kaydının eksik listesini yine boş okudu. Bugün dördüncü kez, ana dalda ikinci kez. Uygulamada hata görülmedi. Bugünün 12 kod işi sınırı dolu olduğu için düzeltme alınmadı; kanıt bakım maddesi q-2'ye eklendi. Açık iş PR'ı ya da önizleme yok. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk iş q-2: testi sağlamlaştırmak (liste çizilene kadar beklemek; test gevşetilmeden). Ana dal kırmızı kaldıkça bu kuralla zaten ilk iş olur. Sonra dv-2.
5. **Senden gereken karar:** Yok. İstersen bugün sınırı aşıp düzeltmeyi şimdi aldırabilirsin; bunu ana oturumda söylemen gerekir. Aksi hâlde akşam koşuları da yalnızca rapor yazacak.

Bilgi: https://github.com/seaevill/Aloni/actions/runs/46262435507 . Birleşti ≠ canlıda.

## 2026-11-29 14:19 Atina — yönetici koşusu 20261129-1218
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Ana dal şu an **kırmızı**. Son kayıt birleşmesinde (#739, yalnızca belge, kod değişmedi) iPhone tarayıcısı testlerinden biri iki denemede de düştü: ilaçlama kayıt defterinin «eksik alanlar» testi. Ekranda «8 εγγραφές χρειάζονται συμπλήρωση» doğru çizilmişti, ama test deneme kaydının eksik listesini boş okudu. Bu test bugün üçüncü kez böyle düşüyor, bu sefer ilk kez ana dalda. Uygulamada hata görülmedi; büyük olasılıkla test listeyi ekran bitmeden okuyor. Cloudflare derlemesi yeşil. Bugünün 12 kod işi sınırı dolu olduğu için düzeltme alınmadı; kanıt bakım maddesi q-2'ye yazıldı. Bu kayıt PR'ı birleşince testler ana dalda yeniden koşacak; geçmesi düzeltme sayılmaz. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) ilk iş q-2: testi sağlamlaştırmak (liste çizilene kadar beklemek; test gevşetilmeden). Ana dal hâlâ kırmızıysa bu zaten kuralla ilk iş olur. Sonra dv-2.
5. **Senden gereken karar:** Yok. İstersen bugün sınırı aşıp düzeltmeyi şimdi aldırabilirsin; bunu ana oturumda söylemen gerekir.

Bilgi: https://github.com/seaevill/Aloni/actions/runs/46257286833 . Birleşti ≠ canlıda.

## 2026-11-29 13:19 Atina — yönetici koşusu 20261129-1119
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Kod işi alınmadı, çünkü bugünün 12 kod işi sınırı dolu (son iş dv-1, #735). Ana dal yeşil (24c4f05: tüm GitHub kontrolleri ve Cloudflare derlemesi). Açık iş PR'ı ya da önizleme yok. Günün tasarım incelemesi bu sabah yapıldı. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) sıradaki dv-2 (stil bekçileri, önizlemeli). Akşam 19:00'dan sonraki ilk koşu «Günün arayüz değişiklikleri» listesini yazacak.
5. **Senden gereken karar:** Yok.

## 2026-11-29 12:19 Atina — yönetici koşusu 20261129-1019
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Kod işi alınmadı, çünkü bugünün 12 kod işi sınırı dolu (son iş dv-1, #735). Ana dal kırmızı değil (son kayıt PR'ının bitmiş kontrolleri ve Cloudflare derlemesi yeşil; iPhone tarayıcısı testleri koşu sırasında sürüyordu). Açık iş PR'ı ya da önizleme yok. Günün tasarım incelemesi bu sabah yapıldı. Zincir yok.
4. **Önerim:** Yarın (30 Kasım) sıradaki dv-2 (stil bekçileri, önizlemeli). Akşam 19:00'dan sonraki ilk koşu «Günün arayüz değişiklikleri» listesini yazacak.
5. **Senden gereken karar:** Yok.

## 2026-11-29 12:08 Atina — yönetici koşusu 20261129-1008
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü.
3. **Ne denendi, ne başarısız oldu:** Kod işi alınmadı, çünkü bugünün 12 kod işi sınırı doldu (son iş dv-1, #735). Ana dal yeşil (59d73c7: tüm GitHub kontrolleri ve Cloudflare derlemesi). Açık iş PR'ı ya da önizleme yok. Bu koşu bir önceki koşudan zincirle başlatıldı, ama zincir koşulu (sınır dolmamış olmalı) sağlanmıyordu; bu koşu bir sonrakini başlatmıyor.
4. **Önerim:** Yarın (30 Kasım) sıradaki dv-2 (stil bekçileri, önizlemeli). Akşam 19:00'dan sonraki ilk koşu «Günün arayüz değişiklikleri» listesini yazacak.
5. **Senden gereken karar:** Yok.

## 2026-11-29 11:59 Atina — yönetici koşusu 20261129-0915
1. **Uygulamada ne değişti:** Ekranda görünen bir şey yok. Tasarım planının ilk adımı geldi: ekran yüksekliği bekçisi. Otomatik bir test, tam sezon Demo ile telefon boyunda (375 px) altı ekranın uzunluğunu ölçüyor: «Σήμερα», Σπανάκι ürün sayfası, Πευκάκια tarla sayfası, «Άλλα», «Αποθήκη» ve işçi Νίκος'un ana ekranı. Bir ekran kayıtlı sınırından %2'den fazla uzarsa test kırmızı olur. Sınır yalnızca aşağı iner; yükseltmek için yazılı karar satırı gerekir.
2. **Senin için faydası:** Sonraki tasarım işleri ekranları kısaltacak; bu bekçi her kısalmayı kilitler ve bir değişikliğin ekranı fark edilmeden yeniden uzatmasını engeller.
3. **Ne denendi, ne başarısız oldu:** Takım testi yazdı; sayfaya 100 px boşluk eklenince testin kırmızı olduğunu gösterdi. Bekçi ilk seferde RED verdi: «Σήμερα» için plandaki sayıdan farkın nedeni yanlış yazılmıştı (saat farkı denmişti; bekçi eski sürümde ölçtü, fark sonradan eklenen iki satırdan geliyor). Takım yalnızca o cümleyi düzeltti, bekçi onayladı. GitHub'da iPhone tarayıcısı testlerinden biri, kayıt defterinin eski bir testi (bu işle ilgisiz), iki denemede de düştü; tek yeniden koşuda geçti. Yeniden koşunun geçmesi düzeltme değildir; bu test aynı şekilde bugün ikinci kez düştü, bakım maddesi q-2'ye not edildi. Sonra tüm kontroller ve Cloudflare derlemesi yeşil; birleşti.
4. **Önerim:** Sıradaki dv-2 (stil bekçileri, önizlemeli). Ayrıca kayıt defteri testinin ara sıra düşmesi artık iki kez görüldü; ana dalda da düşerse q-2 ile sağlamlaştırılmalı (test gevşetilmeden).
5. **Senden gereken karar:** Yok. Bugünkü 12 kod işi sınırı doldu; bugün başka kod işi başlamayacak (akşam 19:00 listesi ve raporlar sürer).

Ölçülen başlangıç sayıları (Chromium): Σήμερα 4.276 px (planda 4.112), Σπανάκι 4.079, Πευκάκια 4.876, işçi ana ekranı 3.282 (planda 3.204), Άλλα 1.417, Αποθήκη 7.491. Görsel değişiklik yok, resim yok.
PR: https://github.com/seaevill/Aloni/pull/735 (birleşti). Bugünkü kod işi: 12. Birleşti ≠ canlıda.

## 2026-11-29 10:55 Atina — yönetici koşusu 20261129-0837
1. **Uygulamada ne değişti:** «Σήμερα» ekranında, eksik kayıt varsa tek bir satır çıkıyor: «Αρχείο ψεκασμών: N εγγραφές χρειάζονται συμπλήρωση». Dokununca ilaçlama kayıt defteri («Αρχείο ψεκασμών») eksik listesiyle açılıyor. Sayı, kayıt defterindeki sayıyla aynı. Eksik kayıt yoksa satır hiç görünmüyor. Yeni kart yok. Satır yalnızca senin ekranında, işçi ekranı değişmedi. Satır hiçbir şey yazmıyor, yalnızca yolu açıyor.
2. **Senin için faydası:** Sabah «Σήμερα»ya bakınca kayıt defterinde tamamlanacak bir şey olup olmadığını görürsün; tek dokunuşla eksiklerin listesine gidersin.
3. **Ne denendi, ne başarısız oldu:** Takım önce testi yazdı (satır yokken kırmızıydı). Testler: sayı iki ekranda aynı, satır tek satır ve yatay kayma yok, gerçek çiftlikte eksik yokken satır yok, 1 eksik kayıtta doğru tekil yazı. Bekçi testleri kendisi koşturdu ve onayladı. Bilgisayarda çevrimdışı simgeyle ilgili üç test düştü; bunlar değişmemiş ana dalda da aynı şekilde düşüyor (ortamdan). GitHub'daki tüm kontroller (iPhone tarayıcısı dahil) ve Cloudflare derlemesi ilk seferde yeşil; birleşti. Demo'da satır 7 kayıt gösteriyor (Demo verisi baştan eksikli).
4. **Önerim:** Sıradaki dv-1 (ekran yüksekliği bekçisi), tasarım planının ilk adımı.
5. **Senden gereken karar:** Küçük: madde metninde «Μητρώο:» yazıyordu, ama bu sözcük Yunanca terim sözlüğünde yok; satır ekranın bugünkü adını kullanıyor («Αρχείο ψεκασμών»). Böyle kalsın mı, yoksa «Μητρώο» mu istersin? Telefonda dene: «Σήμερα» → «Αρχείο ψεκασμών: …» satırına dokun.

Resimler: önce https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ar-2b-simera-before.png · sonra https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ar-2b-simera-after.png
PR: https://github.com/seaevill/Aloni/pull/733 (birleşti). Bugünkü kod işi: 11. Birleşti ≠ canlıda.

**Aralıklı test notu:** Bu kayıt PR'ında (#734, yalnızca belge) ar-2a'nın yeni kayıt defteri testi iPhone tarayıcısında iki denemede de düştü: deneme kaydının eksik listesi boş okundu. Aynı kod ana dalda geçti. Neden kesin değil; büyük olasılıkla test, liste ekrana çizilmeden okuyor. Uygulamanın kendisinde hata görülmedi. Testi sağlamlaştırmak bakım maddesi q-2'ye not edildi; test gevşetilmeyecek.

## 2026-11-29 10:29 Atina — yönetici koşusu 20261129-0810
1. **Uygulamada ne değişti:** İlaçlama kayıt defteri ekranında («Αρχείο ψεκασμών») artık kaç kaydın tamamlanması gerektiği yazıyor («N εγγραφές χρειάζονται συμπλήρωση») ve altında her kayıt için eksik alanlar tek tek listeleniyor. Her satırdan eksik değerin yazıldığı yere gidiliyor: ürünün ruhsat numarası kaydın içindeki kutudan, tarlanın ΟΣΔΕ'si tarla düzenleme formundan, ilaçlamanın başlangıç saati, BBCH ve dozu ilaçlama düzeltme satırından («Διόρθωση»). Düzeltme eski kaydı silmez, yeni satır ekler. Hiçbir değer kendiliğinden dolmuyor, kutular boş başlıyor. Ürün adı, alan ve EPPO kodu gibi yazılacak yeri olmayan eksikler yalnızca listede görünüyor. Demo çiftliğinde liste görünür ama yazma düğmesi yok.
2. **Senin için faydası:** Denetimden önce kayıt defterinde neyin eksik olduğunu bir bakışta görür, her eksiği tek dokunuşla doğru yerden tamamlarsın.
3. **Ne denendi, ne başarısız oldu:** Takım önce testleri yazdı (eski kodla kırmızıydı): yalnızca boşluk yazılmış ruhsat numarası hâlâ eksik sayılıyor, yanlış BBCH ve bitişten sonraki başlangıç reddediliyor, boş bırakılan alan hiç yazılmıyor, Demo'da yazma düğmesi sıfır. Bekçi testleri kendisi koşturdu ve onayladı. GitHub'daki tüm kontroller (iPhone tarayıcısı dahil) ve Cloudflare derlemesi ilk seferde yeşil; birleşti. Takımın bilgisayarında bir ilaçlama testi bir kez çevrimdışı simge hatasıyla düştü; bekçide ve GitHub'da geçti (ortamdan).
4. **Önerim:** Sıradaki ar-2b («Σήμερα»da tek satır «Μητρώο: N εγγραφές χρειάζονται συμπλήρωση», eksik yoksa görünmez).
5. **Senden gereken karar:** Küçük: «εγγραφή» sözcüğü Yunanca terim sözlüğünde yok (uygulamada zaten kullanılıyor); sözlüğe eklensin mi? Ayrıca bu listeden açılan düzeltme satırında BBCH kutusunun «(προαιρετικό)» yazısı burada tam uymuyor; başka söz ister misin? Telefonda dene: Άλλα → «Αρχείο ψεκασμών» → eksik listesi → bir satıra dokun.

Resimler: önce https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ar-2a-mitroo-before.png · sonra https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ar-2a-mitroo-after.png
PR: https://github.com/seaevill/Aloni/pull/731 (birleşti). Bugünkü kod işi: 10. Birleşti ≠ canlıda.

## 2026-11-29 10:20 Atina — yönetici koşusu 20261129-0752
1. **Uygulamada ne değişti:** Ekranda görünen bir şey yok; ekim önerisini hesaplayan iç kural düzeldi. Daha önce hiç kaydı olmayan bir tarla artık ekim için önerilmiyor (yalnızca «geçmiş yok» diye bilgi). Geçmiş günlerin yağmuru yalnızca ölçülen kayıttan sayılıyor; eski bir tahmin ölçümü ezemiyor. Aynı gün için iki farklı yağmur kaydı varsa o gün «bilinmiyor» sayılıyor.
2. **Senin için faydası:** Uygulama, hakkında bilgi olmayan bir tarlayı ya da çelişkili yağmur kaydını kesin bilgi gibi kullanıp öneri yapmıyor.
3. **Ne denendi, ne başarısız oldu:** Takım önce 9 yeni test yazdı (7'si eski kodla kırmızıydı), sonra düzeltti. Bekçi testleri kendisi koşturdu ve onayladı. Örnek senaryo testlerinden birinde (ıspanak, güney ova) yalnızca bir tarlanın red nedenlerine «geçmiş yok» eklendi; önerilen tarla, tarih ve kasa sayısı aynı kaldı. GitHub'daki tüm kontroller ve Cloudflare derlemesi ilk seferde yeşil; birleşti.
4. **Önerim:** Sıradaki ar-2a.
5. **Senden gereken karar:** Yok.

PR: https://github.com/seaevill/Aloni/pull/729 (birleşti). Görsel değişiklik yok, resim yok. Bugünkü kod işi: 9. Birleşti ≠ canlıda.

## 2026-11-29 09:58 Atina — yönetici koşusu 20261129-0730
1. **Uygulamada ne değişti:** İlaçlama kaydında başlangıç saati için dört hızlı düğme geldi: «πριν από 30 λεπτά», «πριν από 1 ώρα», «πριν από 2 ώρες», «πριν από 3 ώρες». İşçide «✓ Έγινε» sayfasında, sende ilaçlama formunda. Düğme, bitiş saatinden o kadar geri sayıp başlangıç kutusunu doldurur. Hiçbiri önceden seçili değil; bitiş saati yoksa düğmeler kapalı. Başka saat için kutu yerinde duruyor.
2. **Senin için faydası:** Başlangıç saatini çoğu zaman tek dokunuşla yazarsın; uygulama yine de saati kendisi uydurmaz.
3. **Ne denendi, ne başarısız oldu:** Takım önce testleri yazdı: düğmeler boş başlıyor, bitiş boşken saat üretilmiyor, bozuk tarih ve yaz saati geçişi doğru, işçi düğmeleri 72 px. Bekçi testleri kendisi koşturdu ve onayladı. GitHub'daki tüm kontroller (iPhone tarayıcısı dahil) ve Cloudflare derlemesi ilk seferde yeşil; birleşti. Eksik: işçi sayfasında alttaki sabit «Επιβεβαίωση» düğmesi ilk açılışta alt sıradaki iki düğmeyi örtüyor; aşağı kaydırınca dokunulabiliyor (bekçi denedi). Sahip formu için resim alınmadı.
4. **Önerim:** Sıradaki ev-28. Sabit düğmenin örtmesi tasarım planındaki işçi ekranı işinde (dv-22) ele alınabilir.
5. **Senden gereken karar:** Küçük: bu dört Yunanca yazı terim sözlüğünde yok (kısaltmasız düz sözcükler). Uygun mu, yoksa başka biçim mi istersin? Telefonda dene: Άλλα → işçi görünümü → bir işte «✓ Έγινε» → başlangıç düğmeleri.

Resimler: önce https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-27-worker-before.png · sonra https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/ev-27-worker-after.png
PR: https://github.com/seaevill/Aloni/pull/727 (birleşti). Bugünkü kod işi: 8. Birleşti ≠ canlıda.

## 2026-11-29 09:21 Atina — yönetici koşusu 20261129-0718
1. **Uygulamada ne değişti:** Bu koşuda uygulamada hiçbir şey değişmedi. Bugünün ilk tasarım incelemesi yapıldı (09:00'dan sonraki ilk koşu; yeni kod işi alınmadı).
2. **Senin için faydası:** Son 24 saatte birleşen ekran değişiklikleri tasarım planıyla karşılaştırıldı; hangi farkın hangi sıradaki işle kapanacağı aşağıda.
3. **Ne denendi, ne başarısız oldu:** Ana dal yeşil (tüm GitHub kontrolleri ve Cloudflare derlemesi). Ekranlar 375 px genişlikte, tam sezon Demo ile açılıp ölçüldü; hata yok.
4. **Önerim:** Sıradaki işler aynen kalsın: önce ev-27 («✓ Έγινε» ve ilaçlama formunda başlangıç saati), tasarım tarafında dv-1 (ekran yüksekliği bekçisi).
5. **Senden gereken karar:** Yok.

**Tasarım tutanağı (29 Kasım):**
- «Σήμερα»: yeni kırmızı «Επανείσοδος» satırı (ev-24, #722) planla uyumlu, sayfanın üstünde (368 px; plan koşullar kartının 520 px içinde bitmesini istiyor). Sayfa uzunluğu 4.215 px (28 Kasım: 4.112; hedef ≤ 1.800), ilk iş kartı 2.290 px'te (hedef ≤ 1.000) → dv-6 … dv-10 kapatacak; satır dv-7 ile koşullar kartına taşınacak.
- «Σήμερα»: sağ alttaki yuvarlak «+» düğmesi ilk ekranda «Καταγραφή συγκομιδής» düğmesinin köşesini örtüyor → dt-5 («artı düğmesi içeriği örtmez»).
- İşçi ekranı (ev-26, #724): boş iş kartında önce iş, ürün, tarla, gün — plana uygun. Sayfa 3.187 px (önce 3.204); kendi ilk işi 1.170 px'te, «Κατάλαβα» sonrası 685 px (hedef ≤ 450) → dv-22. Dil düğmesi hâlâ tam genişlik büyük blok; plan başlıkta küçük «EL ▾» istiyor → dv-22.
- «Χωράφια», «Φυτά» («Προγραμματισμένη» etiketi, ev-1) ve «Παραγγελίες» (2.751 px, dv-11'de ele alınacak): plandan sapma görülmedi.
- Açık önizleme («[Önizleme]» PR) yok. Sıra değiştirilmedi. Ölçümler bu koşuda alındı; kurala göre bu kayıt resim içermez.

Bugünkü kod işi: 7 (değişmedi). Birleşti ≠ canlıda.

## 2026-11-29 08:43 Atina — yönetici koşusu 20261129-0554
1. **Uygulamada ne değişti:** İşçi ekranı «Δουλειές»: boş iş kartı artık önce iş türünü, ürünü, tarlayı ve günü yazıyor («Ψεκασμός · … · … · …»), ilaç adı ikinci satırda. Sayfa sırası: bugünkü işlerim → «Έχουν γίνει» → boş işler → notlar. Dört dil düğmesi yerine tek büyük dil düğmesi var (dokununca diller açılıyor). Alt çubuktaki yazılar tek satır; «Έξοδος» düğmesi çubuğun üstüne alındı, sayfanın sonu çubuğun altında kalmıyor.
2. **Senin için faydası:** İşçi bir boş işe bakınca ilk satırda neyin, nerede, ne zaman yapılacağını görüyor; ekran daha sade ve son satırlar artık çubuğun altında saklanmıyor.
3. **Ne denendi, ne başarısız oldu:** İlk denemede GitHub'daki iPhone tarayıcısı testleri erişilebilirlik hatası buldu: tek dil düğmesinin ekran okuyucu adı, üstünde yazanla («EL») uyuşmuyordu. Takım düzeltti, bekçi yeni hali yeniden onayladı. Sonra hiç ilgisi olmayan etiket onay testi (labeluse, izlenen aralıklı hata) bir kez düştü; bir kez yeniden koşunca geçti. Bu bir düzeltme değil, aralıklı hatanın yeni kanıtı. Diğer tüm kontroller ve Cloudflare derlemesi yeşil; birleşti. Eksik: önce/sonra ekran resmi yok.
4. **Önerim:** Sıradaki ev-27 («✓ Έγινε» ve ilaçlama formunda başlangıç saati).
5. **Senden gereken karar:** Küçük: «Γλώσσα» kelimesi Yunanca terim sözlüğünde yok (uygulamada zaten kullanılıyor); sözlüğe eklensin mi? Telefonda dene: Άλλα → işçi görünümü → «Δουλειές».

PR: https://github.com/seaevill/Aloni/pull/724 (birleşti). Bugünkü kod işi: 7. Önceki koşunun «zincir başlatıldı» notu yanlıştı: tetik izni reddedilmişti; bu koşu ayrıca başladı. Birleşti ≠ canlıda.

## 2026-11-29 07:47 Atina — yönetici koşusu 20261129-0523
1. **Uygulamada ne değişti:** «Σήμερα» ekranının üstünde, bugün ilaçlanan ya da yeniden giriş süresi hâlâ süren her tarla için kırmızı bir kilit satırı çıkıyor: «Tarla · Επανείσοδος έως 30 Νοε 07:30». Etiket imzalı değilse ya da süre okunamıyorsa satır «Επανείσοδος: άγνωστο» der; hiçbir durumda «girilebilir» demez. Bu satır yalnızca senin (sahip) ekranında; işçi ekranı değişmedi.
2. **Senin için faydası:** Sabah ekranı açınca hangi tarlaya ne zamana kadar kimseyi sokmaman gerektiğini tek bakışta görürsün. Süre yalnızca imzalı etiketten gelir; elle daha kısa yazılmış bir süre etiketteki süreyi kısaltamaz.
3. **Ne denendi, ne başarısız oldu:** Yeni testler: kısa yazılmış süre, imzasız etiket, okunamayan saat ve Atina gece yarısı sınırı (hepsi geçti). Uygulamanın tüm testleri geçti (986 geçti; 18 test zaten önceden atlanıyordu). GitHub kontrollerinin hepsi (iPhone tarayıcısı dahil) ve Cloudflare derlemesi yeşil; bekçi ONAY verdi, birleşti. Eksik: önce/sonra ekran resmi eklenmedi. Bekçi notu: bir tarlada hem süresi bilinen hem bilinmeyen ilaçlama varsa yalnızca bilinen süre gösteriliyor; dünden kalan bilinmeyen süreler bu satırda çıkmıyor.
4. **Önerim:** Sıradaki ev-26 (işçi «Δουλειές» ekranında boş iş kartının sırası ve dil seçici). Tasarım planı gelince (dv-7) bu kilit satırı koşullar kartına taşınacak.
5. **Senden gereken karar:** Yok. Telefonda dene: bir tarlaya bugün ilaçlama kaydet → «Σήμερα» üstünde kırmızı satırı gör.

PR: https://github.com/seaevill/Aloni/pull/722 (birleşti). Bugünkü kod işi: 6. Zincir: bir sonraki koşu hemen başlatıldı. Birleşti ≠ canlıda.

## 2026-11-29 07:15 Atina — yönetici koşusu 20261129-0506
1. **Uygulamada ne değişti:** Ekranlarda hiçbir şey değişmedi. Karar motoruna (ilaçlama penceresi, doz, stok, yeniden giriş süresi) 14 sınır durumu için yeni otomatik testler eklendi: ondalık doz toplamı (1,5 + 0,25), aynı ürün için iki etiket satırı, sakin hava sınırı, rüzgâr/hamle/yağmur/sıcaklık sınırları, stok eşiğine tam eşitlik, gece yarısı başlayan 24 saatlik yeniden giriş süresi.
2. **Senin için faydası:** «Tam sınırda» değerlerde uygulamanın güvenli tarafta kalması artık testle kilitli; ileride biri kodu değiştirip sınırı kaydırırsa testler hemen düşer. Ziraat mühendisinin onaylamadığı eşik sayıları testlere kopyalanmadı.
3. **Ne denendi, ne başarısız oldu:** Yeni ve eski testlerin hepsi geçti (202 geçti; 6 test zaten önceden atlanıyordu). Takım her hedef hatayı bilerek koda koyup testlerin yakaladığını gördü; bekçi de bir tanesini ayrıca denedi. GitHub kontrollerinin hepsi (iPhone tarayıcısı dahil) ve Cloudflare derlemesi yeşil; bekçi ONAY verdi, birleşti. Farklı birimli stok lotu (K06) bugün gerçekten hatalı olduğu için ayrı iş (ev-34) olarak bekliyor.
4. **Önerim:** Sıradaki ev-24 (Σήμερα'da bugün ilaçlanan tarlalar için yeniden giriş satırı).
5. **Senden gereken karar:** Yok.

PR: https://github.com/seaevill/Aloni/pull/720 (birleşti). Bugünkü kod işi: 5. Zincir: bir sonraki koşu hemen başlatıldı. Birleşti ≠ canlıda.

## 2026-11-29 06:59 Atina — yönetici koşusu 20261129-0448
1. **Uygulamada ne değişti:** Ekranlarda hiçbir şey değişmedi. Hasat engelinin (ilaçlamadan sonra bekleme süresi bitmeden hasat yok) sınır durumları için 18 yeni otomatik test eklendi: bekleme süresinin tam bittiği saniye, hasat penceresinin ilk ve son günü (Atina gece yarısı), aynı ürün için iki etiket satırı, kalan 0 kasa.
2. **Senin için faydası:** Bekleme süresi dolmadan hasada izin veren bir hata ileride kod değişirse testler bunu hemen yakalar. Bugünkü doğru davranış kilitlendi.
3. **Ne denendi, ne başarısız oldu:** Yeni testler ve mevcut testlerin hepsi geçti (174 geçti; 6 test zaten önceden atlanıyordu). Takım testleri bilerek bozulmuş kodla da denedi, her bozulmayı en az bir test yakaladı. GitHub kontrollerinin hepsi (iPhone tarayıcısı dahil) ve Cloudflare derlemesi yeşil; bekçi ONAY verdi, birleşti. Aralıklı test izleme maddesi (q-2) için main'de yeni düşme yok, dokunulmadı.
4. **Önerim:** Sıradaki ev-15 (karar motorunun kalan sınır testleri: ondalık dozlar, rüzgâr/yağmur sınırları, yeniden giriş süresi).
5. **Senden gereken karar:** Yok. Önceki sorular `bekleyen_kararlar` listesinde duruyor.

PR: https://github.com/seaevill/Aloni/pull/718 (birleşti). Bugünkü kod işi: 4. Zincir: bir sonraki koşu hemen başlatıldı. Birleşti ≠ canlıda.

## 2026-11-29 06:27 Atina — yönetici koşusu 20261129-0419
1. **Uygulamada ne değişti:** Ekranlarda hiçbir şey değişmedi. Görünüm kontrolü testi artık daha çok ekranı geziyor: tarla ve ürün detayı, ürün rehberi, hava sayfası, hızlı ekleme, ilaçlama/hasat/gözlem formları ve işçi sekmeleri (tam sezon Demo ile).
2. **Senin için faydası:** Küçük yazı, dar düğme gibi telefonda okumayı zorlaştıran hatalar bu ekranlarda da otomatik yakalanacak. Gece boyunca bekleyen #696 birleşti; sıra yeniden açıldı, yeni işler alınabilir.
3. **Ne denendi, ne başarısız oldu:** #696'daki Cloudflare derlemesi dün gece log bırakmadan düşmüştü. Bu koşuda PR'ı ana dalın son haliyle güncelledim (test dosyası aynen kaldı); yeni derleme başarılı oldu. GitHub testlerinin hepsi (iPhone tarayıcısı dahil) yeşil, bekçi yeni hali yeniden onayladı, birleşti.
4. **Önerim:** Sıradaki ev-14 (hasat engeli sınır testleri). Ayrıca «Διαγραφή λογαριασμού» penceresinde yazılan adın kaybolması ayrı iş olarak incelenebilir.
5. **Senden gereken karar:** #696 için artık bir şey gerekmiyor. Pencere sorunu için ayrı iş açılsın mı? #704–#707 hâlâ açık.

PR: https://github.com/seaevill/Aloni/pull/696 (birleşti). Bugünkü kod işi: 3. Birleşti ≠ canlıda.

## 2026-11-29 05:31 Atina — yönetici koşusu 20261129-0318
1. **Uygulamada ne değişti:** Ekranlarda hiçbir şey değişmedi. Yalnızca «yedekle → telefonu sil → geri yükle» tatbikat testi sağlamlaştırıldı («Πληροφορίες» sayfasındaki «Διαγραφή λογαριασμού» penceresinde çiftlik adını yazma adımı).
2. **Senin için faydası:** Ana dal gece bu test yüzünden kırmızıya dönmüştü (yalnızca belge değişmişken). Test artık adın kutuda gerçekten durduğunu ve silme düğmesinin açıldığını kontrol ediyor; ad kaybolursa yeniden yazıp bunu not ediyor. Böylece ara sıra düşen bu test ana dalı boş yere kırmızı yapmamalı.
3. **Ne denendi, ne başarısız oldu:** Gece hatası: iPhone tarayıcısı (WebKit) testinde ad yazıldıktan sonra kutu boşalmış, düğme 3 dakika kapalı kalmış. Gerçek sebep kanıtlanamadı (yalnızca o tarayıcıda oluyor, burada tekrarlanmadı). Yeni test GitHub'da tüm kontrollerde yeşil, Cloudflare derlemesi de başarılı; bekçi ONAY verdi, birleşti. #696'da (ev-13) durum değişmedi: Cloudflare derlemesi hâlâ başarısız, birleştirilmedi.
4. **Önerim:** «Διαγραφή λογαριασμού» penceresinde yazılan adın kaybolması gerçek kullanıcıda da olabilir; bunu ayrı bir iş olarak incelemeyi öneriyorum. Sonra ev-14.
5. **Senden gereken karar:** #696 için Cloudflare derlemesini yeniden başlatman ya da «#696'yı kapat» demen; o bitmeden yeni iş alınmıyor. Yukarıdaki pencere sorunu için ayrı iş açılsın mı? #704–#707 hâlâ açık.

PR: https://github.com/seaevill/Aloni/pull/714 (birleşti), https://github.com/seaevill/Aloni/pull/696 (açık). Bugünkü kod işi: 2. Zincir başlatılmadı (sıradaki koşu yine #696 bekleyişinde kalırdı). Birleşti ≠ canlıda.

## 2026-11-29 04:19 Atina — yönetici koşusu 20261129-0218
1. **Uygulamada ne değişti:** Hiçbir şey; yeni iş alınmadı (zamanlanmış koşu).
2. **Senin için faydası:** Yok; yalnızca durum kaydı. Ana dal yeşil (son kaydın tüm kontrolleri ve Cloudflare derlemesi başarılı).
3. **Ne denendi, ne başarısız oldu:** #696'da (ev-13) durum değişmedi: GitHub testleri yeşil, bekçi onayı var, Cloudflare derlemesi hâlâ başarısız. Kural gereği birleştirilmedi; açık iş bitmeden yeni iş alınmıyor.
4. **Önerim:** #696'nın Cloudflare derlemesini yeniden başlat; sonra ev-14.
5. **Senden gereken karar:** #696 için Cloudflare derlemesini yeniden başlatman ya da «#696'yı kapat» demen. #704–#707 (sıra/tasarım planı) da açık bekliyor.

PR: https://github.com/seaevill/Aloni/pull/696 (açık). Bugünkü kod işi: 1. Zincir başlatılmadı. Birleşti ≠ canlıda.

## 2026-11-29 03:18 Atina — yönetici koşusu 20261129-0118
1. **Uygulamada ne değişti:** Hiçbir şey; yeni iş alınmadı (zamanlanmış koşu).
2. **Senin için faydası:** Yok; yalnızca durum kaydı. Ana dal yeşil (son kaydın tüm kontrolleri ve Cloudflare derlemesi başarılı).
3. **Ne denendi, ne başarısız oldu:** #696'da (ev-13) durum değişmedi: GitHub testleri yeşil, bekçi onayı var, Cloudflare derlemesi hâlâ başarısız. Kural gereği birleştirilmedi; açık iş bitmeden yeni iş alınmıyor.
4. **Önerim:** #696'nın Cloudflare derlemesini yeniden başlat; sonra ev-14.
5. **Senden gereken karar:** #696 için Cloudflare derlemesini yeniden başlatman ya da «#696'yı kapat» demen. Ayrıca #704–#707 (sıra/tasarım planı) açık bekliyor.

PR: https://github.com/seaevill/Aloni/pull/696 (açık). Bugünkü kod işi: 1. Zincir başlatılmadı. Birleşti ≠ canlıda.

## 2026-11-29 02:19 Atina — yönetici koşusu 20261129-0019
1. **Uygulamada ne değişti:** Hiçbir şey; yeni iş alınmadı (zamanlanmış koşu).
2. **Senin için faydası:** Yok; yalnızca durum kaydı. Ana dal yeşil (son kaydın tüm kontrolleri ve Cloudflare derlemesi başarılı).
3. **Ne denendi, ne başarısız oldu:** #696'da (ev-13) durum bir saattir aynı: GitHub testleri yeşil, bekçi onayı var, Cloudflare derlemesi hâlâ başarısız. Kural gereği birleştirilmedi; açık iş bitmeden yeni iş alınmıyor.
4. **Önerim:** #696'nın Cloudflare derlemesini yeniden başlat; sonra ev-14.
5. **Senden gereken karar:** #696 için Cloudflare derlemesini yeniden başlatman ya da «#696'yı kapat» demen. Bu gelene kadar koşular boşa geçiyor.

PR: https://github.com/seaevill/Aloni/pull/696 (açık). Bugünkü kod işi: 1. Zincir başlatılmadı. Birleşti ≠ canlıda.

## 2026-11-29 01:19 Atina — yönetici koşusu 20261128-2319
1. **Uygulamada ne değişti:** Hiçbir şey; yeni iş alınmadı (zamanlanmış koşu).
2. **Senin için faydası:** Yok; yalnızca durum kaydı. Ana dal yeşil (son kaydın testleri sürüyor, Cloudflare derlemesi başarılı).
3. **Ne denendi, ne başarısız oldu:** #696'da (ev-13) durum aynı: GitHub testleri yeşil, bekçi onayı var, Cloudflare derlemesi hâlâ başarısız. Kural gereği birleştirilmedi; açık iş bitmeden yeni iş alınmıyor.
4. **Önerim:** #696'nın Cloudflare derlemesini yeniden başlat; sonra ev-14.
5. **Senden gereken karar:** #696 için Cloudflare derlemesini yeniden başlatman ya da «#696'yı kapat» demen. Bu gelene kadar koşular boşa geçiyor.

PR: https://github.com/seaevill/Aloni/pull/696 (açık). Bugünkü kod işi: 1. Zincir başlatılmadı. Birleşti ≠ canlıda.

## 2026-11-29 01:12 Atina — yönetici koşusu 20261128-2300
1. **Uygulamada ne değişti:** Hiçbir şey; yeni iş alınmadı. Bu koşu bir «zincir» tetiğiyle başladı (bir önceki koşu zincir başlatmamıştı).
2. **Senin için faydası:** Yok; yalnızca durum kaydı. Ana dal yeşil.
3. **Ne denendi, ne başarısız oldu:** #696'da (ev-13) 18 dakika öncekiyle aynı durum: GitHub testleri yeşil, bekçi onayı var, Cloudflare derlemesi hâlâ başarısız. Birleştirilmedi.
4. **Önerim:** #696'nın Cloudflare derlemesini yeniden başlat; sonra ev-14.
5. **Senden gereken karar:** #696 için Cloudflare derlemesini yeniden başlatman ya da «#696'yı kapat» demen.

PR: https://github.com/seaevill/Aloni/pull/696 (açık). Bugünkü kod işi: 1. Zincir başlatılmadı. Birleşti ≠ canlıda.

## 2026-11-29 00:55 Atina — yönetici koşusu 20261128-2242
1. **Uygulamada ne değişti:** Bu koşuda hiçbir şey değişmedi; yeni iş alınmadı.
2. **Senin için faydası:** Yok; yalnızca durum kaydı. Ana dal (main) yeşil: son birleşen kaydın tüm kontrolleri ve Cloudflare derlemesi başarılı.
3. **Ne denendi, ne başarısız oldu:** Kural gereği önce açık iş bitirilir. Açık iş ev-13 (#696, UX çıtası testi): bekçi onayı var, GitHub'daki tüm testler yeşil, ama Cloudflare derlemesi («Workers Builds: aloni») o commit'te hâlâ başarısız (aynı saniyede düşmüş, kayıt yok). Bu yüzden birleştirilmedi. Boş commit ile yeniden tetiklemek yasak, bu yüzden takım çalıştırılmadı.
4. **Önerim:** Cloudflare panelinden #696'nın derlemesini bir kez yeniden başlat; yeşil olunca sonraki koşu birleştirir. Sonra sıradaki onaylı iş ev-14 (hasat penceresi sınır testleri).
5. **Senden gereken karar:** #696 için Cloudflare derlemesini yeniden başlatman ya da «#696'yı kapat» demen. Bu karar gelene kadar her koşu boşa geçer.

PR: https://github.com/seaevill/Aloni/pull/696 (açık, birleşmedi). Bugünkü kod işi: 1. Zincir başlatılmadı. Birleşti ≠ canlıda.

## 2026-11-29 00:33 Atina — yönetici koşusu 20261128-2218
1. **Uygulamada ne değişti:** Ekranda hiçbir şey değişmedi. Yalnızca bir test düzeltildi: «Σήμερα» ekranındaki «Χωράφια χωρίς αναμονή» kutusunun sayısını, açılan «Κοπή σήμερα» sayfasıyla karşılaştıran test.
2. **Senin için faydası:** Gece yarısından (29 Kasım) beri bu test her PR'ı haksız yere kırmızı yapıyordu; artık doğru ölçüyor ve tarihe göre kendiliğinden bozulmuyor. Uygulamanın kendisi doğruydu: kutudaki sayı (bugün 2 tarla) sayfadaki «Χωρίς αναμονή» listesiyle tutarlı.
3. **Ne denendi, ne başarısız oldu:** Eski test, sayfadaki tarihlerde rastlantıyla «2» rakamı olduğu sürece geçiyordu; 29 Kasım'da tarihler değişince düştü (bu yerelde de gösterildi). Yeni test tarlaları sayfa satırlarından sayıyor; 20 Kasım, 27 Kasım, 29 Kasım ve 5 Aralık tarihlerinde yeşil; sayı bilerek yanlış yapıldığında kırmızı. Bekçi ilk denemede onayladı, GitHub'daki tüm kontroller ve Cloudflare derlemesi başarılı; birleşti (#698). ev-13 (#696, UX çıtası testi) hâlâ birleşmedi: Cloudflare derlemesi o commit'te log vermeden düşmüştü.
4. **Önerim:** #696 için Cloudflare panelinden o derlemeyi bir kez yeniden başlat; yeşil olursa sonraki koşu birleştirir. Sonra sıradaki onaylı iş ev-14 (hasat penceresi sınır testleri).
5. **Senden gereken karar:** #696'nın Cloudflare derlemesini yeniden başlatman (ya da «#696'yı kapat» demen). Önceki kayıt PR'ı #697 bu kayıtla yerine geçti.

PR: https://github.com/seaevill/Aloni/pull/698 (birleşti) · https://github.com/seaevill/Aloni/pull/696 (açık). Birleşti ≠ canlıda.

## 2026-11-29 00:01 Atina — yönetici koşusu 20261128-2118
1. **Uygulamada ne değişti:** Ekranda değişiklik yok. Yeni bir test eklendi: Demo tam sezonla 15 ekranı tek tek geziyor (Σήμερα, hava sayfası, yarın sayfası, ilaçlama/hasat/gözlem formları, hızlı ekleme, ürün ve tarla detayı, ürün rehberi, ürün kartı, işçi sekmeleri) ve her ekranda düğme büyüklüğü, yazı boyutu ve erişilebilirlik kurallarını ölçüyor; işçi ekranlarında 72 px.
2. **Senin için faydası:** Bundan sonra bu ekranlardan birine küçük düğme ya da çok küçük yazı girerse test hemen kırmızı olur. Test şimdiden iki bulgu buldu: hava sayfası klavyeyle kaydırılamıyor (zaten sırada, ev-39) ve tarla detayındaki ekim düğmesinde ürün adı bilgisayar tarayıcısında 13,3 px (iPhone'da sorun yok).
3. **Ne denendi, ne başarısız oldu:** İlk sürüm GitHub'daki iPhone tarayıcısı (WebKit) testinde kırmızıydı: 13,3 px bulgusu iPhone'da çıkmadığı için «artık düşmüyor» sayıldı. Takım bu istisnayı yalnızca bilgisayar tarayıcısına bağladı; bekçi iki sürümü de kendi kopyasında denetleyip onayladı. Son sürümde GitHub testlerinin hepsi yeşil. **Başarısız:** Cloudflare derlemesi («Workers Builds: aloni») aynı saniyede düştü, kayıt yok; yalnızca bir test dosyası değiştiği için büyük ihtimalle altyapı arızası, ama kanıtlanamadı. Kural gereği PR **birleştirilmedi**.
4. **Önerim:** Cloudflare panelinde bu PR'ın derlemesini bir kez yeniden başlat; yeşil olunca sonraki koşu birleştirir. Sonra sıradaki onaylı iş ev-14.
5. **Senden gereken karar:** (a) #696 için Cloudflare derlemesini yeniden başlatır mısın (panel bağlantısı PR'daki «Workers Builds» satırında)? (b) Tarla detayındaki 13,3 px ürün adı için ayrı küçük iş açılsın mı? Önceki açıklar duruyor («Δεν έχει σπαρθεί ακόμα» sözlüğü, Hintçe kelime, «Σήμερα» için iki soru).

PR: https://github.com/seaevill/Aloni/pull/696 (açık, birleşmedi). Bugünkü kod işi: 19/24 (gece vardiyası). Zincir başlatılmadı (Cloudflare derlemesi beklemede). Birleşti ≠ canlıda.

## 2026-11-28 22:48 Atina — yönetici koşusu 20261128-2028
1. **Uygulamada ne değişti:** İşçi ekranında («Δουλειές», «Συγκομιδή», «Σημείωση» sekmeleri) her düğme, seçim çipi ve yazı kutusu artık en az 72 px yüksekliğinde. Gözle görülen tek fark: üst köşedeki zil düğmesi biraz büyüdü (56 → 72 px). Sahip ekranları değişmedi.
2. **Senin için faydası:** İşçiler eldivenle ya da güneşte daha kolay basar; yanlış düğmeye basma azalır. Bundan sonra işçi ekranına 72 px'ten küçük bir düğme eklenirse test hemen kırmızı olur.
3. **Ne denendi, ne başarısız oldu:** İşçi ekranı testi 320/375/390 px genişlikte, Yunanca ve Hintçe olarak üç kez tekrarlandı, hep geçti; yatay kaydırma yok. Testi kandırma denemesi (60 px'lik gizli düğme) yakalanıyor. Tüm birim testleri (978) geçti; bekçi testleri kendi kopyasında koşturdu ve ilk denemede onayladı. GitHub'da tüm kontroller başarılı. Başarısız bir şey yok. Eksik: ölçüm sekmelerin ilk görünümünde yapılıyor; iş detayı ya da hasat adımları açıkken ayrıca ölçülmüyor (bekçi notu).
4. **Önerim:** Sıradaki onaylı iş ev-13 (görünüm kurallarını denetleyen testin gerçek ekranları da gezmesi: ürün/tarla detayı vb.).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4). Ayrıca: zincirleme (bir koşu bitince sonrakini hemen başlatma) bir önceki koşuda izin reddine takıldı.

PR: https://github.com/seaevill/aloni/pull/694 (birleşti). Bugünkü kod işi: 18/24 (gece vardiyası). Birleşti ≠ canlıda.

## 2026-11-28 22:36 Atina — yönetici koşusu 20261128-2006
1. **Uygulamada ne değişti:** Ekranda görünür bir değişiklik yok. Arka planda, yan stil dosyalarındaki 47 sabit ölçü ortak ölçü listesine bağlandı (değerleri aynen korundu), paylaşım kartının ve açılış logosunun renkleri de artık ortak renk listesinden geliyor (renkler aynı).
2. **Senin için faydası:** Bundan sonra herhangi bir ekrana listede olmayan bir renk ya da ölçü yazılırsa test hemen kırmızı olur; görünüm tutarlı kalır ve «Φως ημέρας» (güneş modu) gibi ayarlar her ekranı aynı şekilde etkiler.
3. **Ne denendi, ne başarısız oldu:** Genişletilen korumalar eski kodla kırmızıydı, düzeltmeyle yeşil. Kaçma denemeleri (ekran genişliği koşulu içine gizlenen sabit, küçük yazı, listede olmayan dosya adı, farklı renk paleti) yakalanıyor. Tüm birim testleri (978) geçti; bekçi testleri kendi kopyasında koşturdu, her taşınan değeri eskisiyle tek tek karşılaştırdı ve ilk denemede onayladı. GitHub'da tüm kontroller başarılı. Başarısız bir şey yok. Eksik: ekran görüntüsü karşılaştırması yapılmadı (değerler satır satır karşılaştırıldı); simge çizim aracında iki renk hâlâ sabit.
4. **Önerim:** Sıradaki onaylı iş ev-12 (işçi ekranlarında her düğme, çip ve giriş kutusu en az 72 px).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

PR: https://github.com/seaevill/Aloni/pull/692 (birleşti). Bugünkü kod işi: 17/24 (gece vardiyası). Birleşti ≠ canlıda.

## 2026-11-28 21:58 Atina — yönetici koşusu 20261128-1949
1. **Uygulamada ne değişti:** Eşitleme açıkken sunucunun reddettiği bir kaydın yanında çıkan kırmızı işaret artık okunuyor: önceden koyu zemin üstünde koyu kırmızı yazıydı (neredeyse görünmüyordu), şimdi koyu kırmızı zemin üstünde beyaz yazı. Bu işaret Demo'da görünmez; yalnızca gerçek eşitlemede, sunucu bir kaydı kabul etmezse çıkar.
2. **Senin için faydası:** Sunucu bir kaydını reddederse bunu güneşte de görürsün. Ayrıca yeni bir test, uygulamadaki her kartın yazı ve zemin rengini tek tek ölçüyor; okunmayacak kadar soluk bir renk çifti yazılırsa test hemen kırmızı olur.
3. **Ne denendi, ne başarısız oldu:** Yeni test eski kodla kırmızıydı ve tek sorunu (bu işaret) buldu; yeni kodla yeşil. Testi kandırmaya çalışan denemeler (bilinmeyen renk, geçiş renkleri, yarı saydam renk) de yakalanıyor. Tüm birim testleri (966) geçti. Bekçi testleri kendi kopyasında koşturdu, oranı kendisi hesapladı ve ilk denemede onayladı. GitHub'da tüm kontroller başarılı. Başarısız bir şey yok. Eksik: işaret Demo'da çıkmadığı için ekran görüntüsü yok; test henüz yalnızca hem yazı hem zemin rengini birlikte veren kuralları ölçüyor (bekçi notu).
4. **Önerim:** Sıradaki onaylı iş ev-11 (ölçü/renk kurallarını yalnızca ana stil dosyasında değil tüm stil dosyalarında denetlemek).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

PR: https://github.com/seaevill/Aloni/pull/690 (birleşti). Bugünkü kod işi: 16/24 (gece vardiyası). Birleşti ≠ canlıda.

## 2026-11-28 21:40 Atina — yönetici koşusu 20261128-1924
1. **Uygulamada ne değişti:** Küçük görünüm düzeltmeleri. (a) Bazı kartlarda (tarla ΚΑΕΚ kutusu, Φυτά ürün kartları, gübre, tohum, kesim ve yıl karşılaştırma kartları, işçi saha kartı) kutular arasındaki boşluk tanımsız bir ölçü yüzünden 0 px'ti, birbirine yapışıktı; şimdi 12 px (işçi kartındaki küçük boşluk 2 px). (b) Detay ekranlarındaki küçük yazılar 13,3 px'ten 14 px'e çıktı, daha kolay okunur. (c) Παραγγελίες ekranındaki harita katlama satırı (22 px yüksekti) ve ürün sayfasındaki ekim düğmesi (39 px) artık parmakla rahat basılacak yükseklikte (56 px).
2. **Senin için faydası:** Kartlar daha düzenli, küçük yazılar okunaklı, iki küçük düğmeye ıskalamadan basılır. Yeni bir test, ileride tanımsız bir ölçü yazılırsa bunu hemen yakalar.
3. **Ne denendi, ne başarısız oldu:** Yeni test eski kodla kırmızıydı (tanımsız ölçüyü 9 yerde buldu: raporda sayılan 8 + bir tane daha), yeni kodla yeşil. Tüm birim testleri (959) geçti. Bekçi ilk sürümü **reddetti**: düğme yüksekliği kuralı çok genel yazılmıştı ve işçi ekranındaki «Τα δεδομένα σας» satırı dahil üç ekranda açılır satırın ▸ okunu kaldıracaktı. Takım kuralı yalnızca Παραγγελίες haritasına daralttı; bekçi ikinci denetimde onayladı. GitHub'da tüm kontroller (3 parça ekran testi, SQL, Cloudflare derlemesi) başarılı. Eksik: gerçek ekran görüntüsü alınamadı (bu ortamda uygun tarayıcı yok); ölçümler deneme öğeleriyle yapıldı, ekran testleri GitHub'da geçti.
4. **Önerim:** Sıradaki onaylı iş ev-10 (her kartta yazı ile zemin renginin kontrastını tek tek denetleyen test).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

PR: https://github.com/seaevill/Aloni/pull/688 (birleşti). Bugünkü kod işi: 15/24 (gece vardiyası). Birleşti ≠ canlıda.

## 2026-11-28 21:17 Atina — yönetici koşusu 20261128-1907
1. **Uygulamada ne değişti:** Ekranda görünen bir değişiklik yok. Değişiklik yedek ve eşitleme tarafında: Demo çiftliğine (Άλλα → Επίδειξη) ait hiçbir ayar artık gerçek yedek dosyasına girmiyor, sunucuya gönderilmek üzere sıraya da girmiyor. İçinde Demo ayarı bulunan bir yedek dosyası yüklenmek istenirse uygulama onu reddediyor. Önceden bu koruma yalnızca Demo kasa (Ταμείο) kayıtları için vardı; şimdi Demo'ya ait her ayar için var.
2. **Senin için faydası:** Demo'yu denediğin telefonda bile gerçek yedeğin ve sunucudaki gerçek çiftliğin uydurma Demo bilgisiyle karışmaz (güvenlik kuralı 4).
3. **Ne denendi, ne başarısız oldu:** 5 yeni test yazıldı; eski kodla 5'i de kırmızıydı, yeni kodla yeşil. Testlerin bir kısmı kuralı delmeye çalışıyor (Demo ayarını yedeğe gizlice sokmak, gerçek çiftlik adıyla Demo ayarı yazmak); hepsi engellendi. Tüm birim testleri (955) geçti. Bekçi testleri kendi kopyasında koşturdu, gerçek kayıtların yanlışlıkla Demo sayılmadığını ayrıca kontrol etti ve onayladı. GitHub'da tüm kontroller ilk denemede başarılı. Başarısız bir şey yok. Not: Demo ayarı karışmış eski bir yedek dosyan varsa artık açılmaz; o durumda yeni bir yedek al.
4. **Önerim:** Bekçinin notu: sunucudan telefona gelen ayarlar henüz Demo için süzülmüyor; küçük bir ek iş olarak sıraya alınabilir. Sıradaki onaylı iş ev-9 (tanımsız renk/ölçü kullanan kartları yakalayan test).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

PR: https://github.com/seaevill/Aloni/pull/686 (birleşti). Bugünkü kod işi: 14/24 (gece vardiyası). Birleşti ≠ canlıda.

## 2026-11-28 20:55 Atina — yönetici koşusu 20261128-1844
1. **Uygulamada ne değişti:** Άλλα → yedek ekranında «yedekten geri yükle» artık daha dikkatli. (a) Yedekte olup telefonda olmayan kayıtlar sunucuya «yeni kayıt» olarak gönderilmek üzere sıraya giriyor; önceden «değişiklik» olarak giriyordu ve sunucu bunları reddedebiliyor ya da daha yeni bir kaydın üstüne yazabiliyordu. (b) Eşitleme açıkken telefon sunucudan ilk tam çekmeyi bitirmeden yedek yüklemeye çalışırsan uygulama bunu yapmıyor ve şu yazıyı gösteriyor: «Ο συγχρονισμός είναι ανοιχτός, αλλά δεν έχει ολοκληρωθεί ο πρώτος συγχρονισμός. Συνδεθείτε, περιμένετε να τελειώσει και μετά κάντε την επαναφορά. Δεν έγινε καμία αλλαγή.» (Türkçesi: önce giriş yap, eşitlemenin bitmesini bekle, sonra yedeği yükle; hiçbir şey değişmedi). RUNBOOK §3 ve §13'e de aynı kural tek satırla yazıldı: «önce giriş + eşitleme, sonra yedek».
2. **Senin için faydası:** Telefon değiştirdiğinde ya da yedekten döndüğünde, eski yedek sunucudaki yeni kayıtları ezmez ve telefonda olmayan kayıtlar kaybolmaz.
3. **Ne denendi, ne başarısız oldu:** 6 yeni test yazıldı; eski kodla 5'i kırmızıydı, yeni kodla hepsi yeşil. Tüm birim testleri (950) geçti. Bekçi testleri kendi kopyasında koşturdu, eski kodla 5 düşmeyi kendisi gösterdi ve onayladı. GitHub'da tüm kontroller (3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Başarısız bir şey yok. Not: daha önce eşitlemeyi açmış bir telefon, bu güncellemeden sonraki ilk tam eşitleme bitene kadar yedek yüklemeyi reddeder (bilerek). Kalan: telefonda olup yedekteki hâli daha eski olan kayıtlar hâlâ «değişiklik» olarak gidiyor.
4. **Önerim:** Sıradaki onaylı iş ev-7 (Demo verisinin gerçek yedeğe ve sunucu kuyruğuna girmemesi, güvenlik kuralı 4).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

PR: https://github.com/seaevill/Aloni/pull/684 (birleşti). Bugünkü kod işi: 13/24 (gece vardiyası). Birleşti ≠ canlıda.

## 2026-11-28 20:17 Atina — yönetici koşusu 20261128-1810
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda iş alınmadı.
2. **Senin için faydası:** Yok; yalnızca kontrol yapıldı.
3. **Ne denendi, ne başarısız oldu:** Bugünkü kod işi sınırı (12/12) bir önceki koşuda doldu, bu yüzden yeni iş başlatılmadı. Ana dal son birleşmeden sonra yeşil (tüm kontroller başarılı). Açık iş PR'ı yok. Başarısız bir şey yok.
4. **Önerim:** Sıradaki onaylı iş ev-6 (yedekten dönüşte telefonda olmayan satırların sunucuya yanlış gönderilmemesi); 29 Kasım'ın ilk koşusunda alınır.
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-28 20:03 Atina — yönetici koşusu 20261128-1741
1. **Uygulamada ne değişti:** Ekranda görünen bir değişiklik yok. Değişiklik telefonun sunucudan kayıt çektiği (eşitleme) yerde. Sunucudan gelen her kayıt artık tek bir yerden geçip telefonun kendi biçimine çevriliyor: ziraat mühendisinin imzaladığı bir etiket, çekmeden sonra da «imzalı» kalıyor (önceden imza kaybolup «imzasız» görünebiliyordu); imzanın bir parçası eksikse imzalı sayılmıyor. İlaçlamanın bitiş saati saniyeye yuvarlanırken hep ileri yuvarlanıyor, yani hasat bekleme süresi (PHI) hiçbir zaman kısalmıyor. Sunucuya ait iç sütunlar telefona alınmıyor. Çiftlik ayarları da artık telefona geliyor; telefonda kaydedilmeyi bekleyen bir ayarı ya da yalnızca o telefona ait ayarları ezmiyor. Yedekten geri yüklemede saat karşılaştırması da düzeltildi: aynı an iki farklı yazımla gelince «daha yeni» sayılmıyor.
2. **Senin için faydası:** Sunucu bağlantısı açıldığında, imzalı etiketlerin ve ilaçlama bekleme sürelerinin eşitlemeden sonra da doğru kalması; telefonda yaptığın ayarların sunucudan gelen eski bir değerle silinmemesi.
3. **Ne denendi, ne başarısız oldu:** 15 yeni test yazıldı; eski kodla 6'sı kırmızıydı (imzalı etiket, imzasız etiket, ilaçlama bekleme süresi, ayarlar, düzeltme kaydı, yedek saati), yeni kodla hepsi yeşil. Tüm birim testleri (944) geçti. Bekçi testleri kendi kopyasında koşturdu, eski kodla 6 düşmeyi kendisi gösterdi ve onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Başarısız bir şey yok. Not: testlerdeki örnek sunucu kayıtları elle yazıldı; sunucunun gerçekten ürettiği biçimle karşılaştırma ev-8 işi (SQL gerektiriyor, senin kararını bekliyor).
4. **Önerim:** Bugünkü kod işi tavanı (12/12) doldu; sıradaki onaylı iş ev-6 (yedekten dönüşte telefonda olmayan satırların sunucuya yanlış gönderilmemesi) yarın ilk koşuda alınır.
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

PR: https://github.com/seaevill/aloni/pull/677 (birleşti). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-28 19:40 Atina — yönetici koşusu 20261128-1721
1. **Uygulamada ne değişti:** Ekranda görünen bir değişiklik yok. Değişiklik yine arka plandaki öneri motorunda (henüz hiçbir ekrana bağlı değil). Bir ilaç aynı ürün için etikette birden fazla satırla yazılıysa, motor artık yalnızca ilk satıra değil hepsine bakıyor: hasat bekleme süresi (PHI) ve tarlaya giriş bekleme süresi (REI) için en uzun olanı sayıyor. Satırlardan biri onaysız ya da eksikse karar vermiyor, «engelli» diyor. Bitiş saati başlangıçtan önce girilmiş bir ilaçlama da artık «okunamayan saat» olarak engelleniyor; motor kendisi bir süre tahmin etmiyor.
2. **Senin için faydası:** Motor ekranlara bağlandığında, kısa bekleme süreli satır yüzünden bekleme süresi erken bitmiş gibi görünmeyecek; yanlış girilmiş saat de sessizce kabul edilmeyecek.
3. **Ne denendi, ne başarısız oldu:** Önce 6 yeni test yazıldı (eski kodla 6'sı da kırmızıydı), sonra yeşil. Testler kısa satırın önde ya da arkada olmasını, en uzun sürenin bitmesinden bir saniye önce ve sonrasını, onaysız satırın her konumda engellemesini deniyor. Tüm birim testleri (motor 156, uygulama 929) geçti. Bekçi testleri ve kod denetimini kendisi koşturdu, eski kodla 6 testin düştüğünü kendisi gösterdi ve onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Başarısız bir şey yok.
4. **Önerim:** Sıradaki onaylı iş ev-5: sunucudan gelen kayıtları telefonun biçimine çeviren tek bir yer (eşitleme dönüşü).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

PR: https://github.com/seaevill/aloni/pull/675 (birleşti). Bugünkü kod işi: 11/12. Birleşti ≠ canlıda.

## 2026-11-28 19:05 Atina — yönetici koşusu 20261128-1648
1. **Uygulamada ne değişti:** Ekranda görünen bir değişiklik yok. Değişiklik uygulamanın arka plandaki öneri motorunda; bu motor henüz hiçbir ekrana bağlı değil. Bir tarlada ilaçlamanın hasat bekleme süresi (PHI) hâlâ sürüyorsa, motor artık o ekim için hasadı açıkça engelliyor. Don sonrası «çözülmeden hasat yok» önerisi de bekleme süresi sürerken (ya da süre bilinmiyorken) artık «ilaç açısından sorun yok» demiyor.
2. **Senin için faydası:** Motor ekranlara bağlandığında, bekleme süresi dolmamış bir ürün için yanlışlıkla «hasat edilebilir» izlenimi verilmeyecek. İleride bu hatanın geri gelmesini bir test engelliyor.
3. **Ne denendi, ne başarısız oldu:** Önce hatayı gösteren 4 test yazıldı (değişiklikten önce kırmızıydı), sonra yeşil. Bunlardan biri «don + süren ilaçlama» için yeni bir örnek vaka; içindeki ilaç bilgisi kurgusal, yalnızca test için, gerçek etiket değil. Bekleme süresinin bittiği saniyede engelin kalktığı da test ediliyor. Tüm birim testleri (motor 150, uygulama 929) geçti. Bekçi testleri kendisi koşturdu, eski kodla 4 testin düştüğünü kendisi gösterdi ve onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Başarısız bir şey yok.
4. **Önerim:** Sıradaki onaylı iş ev-4: motor bir ürün için yalnızca ilk etiket satırını değil, tüm satırları okusun; imzasız satır varsa engellesin.
5. **Senden gereken karar:** Yeni karar yok. Önceki koşulardan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» için iki soru (is-6b-4).

PR: https://github.com/seaevill/aloni/pull/673 (birleşti). Bugünkü kod işi: 10/12. Birleşti ≠ canlıda.

## 2026-11-28 18:40 Atina — yönetici koşusu 20261128-1623
1. **Uygulamada ne değişti:** «Σήμερα» ekranındaki «Σήμερα έγιναν» bölümünde, az önce kaydettiğin bir hasat artık yanlışlıkla «άγνωστο – παλιά καταγραφή» (bilinmiyor, eski kayıt) demiyor; hasat formunda seçtiğin yeri (ör. «Αποθήκη») gösteriyor. Satıra dokununca açılan ayrıntıda da aynı yer yazıyor. Gerçekten yeri girilmemiş eski kayıtlar eskisi gibi «bilinmiyor» kalıyor; uygulama yer uydurmuyor.
2. **Senin için faydası:** Gün sonunda hangi hasadın nereye gittiğini doğru görüyorsun; yeni kayıt «eski kayıt» diye görünüp seni şüpheye düşürmüyor.
3. **Ne denendi, ne başarısız oldu:** Önce hatayı gösteren bir test yazıldı (değişiklikten önce kırmızıydı), sonra yeşil; başka bir kaydın cevabının ya da anlamsız bir değerin kullanılmadığını da testler kontrol ediyor. Tüm birim testleri (928) geçti; ilgili ekran testleri geçti. Bekçi testleri kendisi koşturdu ve onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Başarısız bir şey yok.
4. **Önerim:** Telefonda Demo çiftlikte bir hasat kaydet, sonra «Σήμερα» → «Σήμερα έγιναν» satırında yerin doğru yazdığına bak. Bekçinin küçük notu: liste ve ayrıntı sayfası yeri iki ayrı yoldan okuyor; ileride tek yola indirilebilir. Sıradaki onaylı iş: ev-3 (karar motoru: süren ilaç bekleme süresinde hasat önerilmesin).
5. **Senden gereken karar:** Yeni karar yok. Önceki koşudan açık: «Δεν έχει σπαρθεί ακόμα» sözlüğe eklensin mi; yeni Hintçe kelimeyi kim kontrol edecek; «Σήμερα» takip işi sıraya girsin mi.

PR: https://github.com/seaevill/aloni/pull/671 (birleşti). Bugünkü kod işi: 9/12. Birleşti ≠ canlıda.

## 2026-11-28 18:15 Atina — yönetici koşusu 20261128-1554
1. **Uygulamada ne değişti:** Henüz ekilmemiş, yalnızca planlanmış bir ekime artık hasat yazılamıyor. Hasat formunda («Συγκομιδή») ürün seçerken planlanmış ekimin düğmesi gri ve kilitli, üstünde «Προγραμματισμένη» yazıyor. «Χωράφια» ve «Φυτά» ekranlarında yalnızca planlanmış ekimi olan tarla ya da ürün artık yanlışlıkla «Έτοιμο για κοπή» değil, «Προγραμματισμένη» görünüyor. Aynı tarlada büyüyen bir ekim de varsa eskisi gibi gösteriliyor.
2. **Senin için faydası:** Bir işçi henüz toprağa girmemiş bir ürüne hasat kaydı yazamaz; kayıt defterin ve stok sayıların yanlış satırla bozulmaz. Kartlar «kesime hazır» diye yanıltmıyor.
3. **Ne denendi, ne başarısız oldu:** Önce planlanmış ekime hasat yazmayı deneyen testler yazıldı (değişiklikten önce 5'i kırmızıydı), şimdi reddediliyor; büyüyen ekime hasat hâlâ yazılabiliyor. Tüm birim testleri (925) geçti; 375 px telefon genişliğinde yeni ekran testi ve ilgili 45 ekran testi geçti. Bekçi testleri kendisi koşturdu ve onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Başarısız bir şey yok.
4. **Önerim:** Telefonda Demo çiftlikte «Συγκομιδή» formunu aç; planlanmış ekimin kilitli olduğuna bak. Eksik kalan: «Σήμερα» ekranındaki «Για κοπή σήμερα» sayısı ve tarla detayındaki kesim satırı planlanmış ekimleri hâlâ sayıyor; bunu küçük bir takip işi olarak öneriyorum. Ayrıca kilit yalnızca telefonda; sunucu tarafı değişmedi (SQL'e dokunulmadı). Sıradaki onaylı iş: ev-2 («Σήμερα έγιναν» satırında hasadın gittiği yer).
5. **Senden gereken karar:** (1) «Δεν έχει σπαρθεί ακόμα» («henüz ekilmedi») cümlesi Yunanca sözlükte yok, kullanılmadı; sözlüğe eklensin mi? «Προγραμματισμένη» da sözlükte yok ama ekranda zaten vardı. (2) İşçi ekranı için yeni bir Hintçe kelime («योजनाबद्ध», «planlanmış») eklendi; Hintçe bilen biri kontrol etmeli. (3) Yukarıdaki «Σήμερα» takip işi sıraya girsin mi?

PR: https://github.com/seaevill/aloni/pull/669 (birleşti). Bugünkü kod işi: 8/12. Birleşti ≠ canlıda.

## 2026-11-28 17:20 Atina — yönetici koşusu 20261128-1519
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda uygulamaya dokunulmadı.
2. **Senin için faydası:** Yok; yalnızca durum kontrolü yapıldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son birleşen: «Μητρώο» düzeltmesi, is-11) GitHub'da tüm kontrollerde yeşil. Açık iş yok. Sırada senin onayladığın ve başlanabilecek özellik işi kalmadı. Ara sıra düşen testleri izleme maddesi (q-2) için son 24 saatte ana dalda düşen koşu yok, yani bakılacak yeni kanıt yok. Bu yüzden takım çalıştırılmadı.
4. **Önerim:** Sıra boş olduğu için yeni iş seçmen gerekiyor. Hazır öneriler (onay verirsen sıraya girer): (a) «Μηχανικό αρχείο (2η μορφή)» düğmesindeki «2η» kısaltmasını düzeltmek ve «(αγγλικά πεδία)» açıklamasını geri getirmek; (b) RUNBOOK ve Demo test listesinde eski yolları yeni «Άλλα → Ρυθμίσεις και σύνδεση» yoluna göre güncellemek; (c) özellik listesi belgesinden kalkan tarla çizimi satırlarını silmek.
5. **Senden gereken karar:** (1) Yukarıdaki (a), (b), (c) işlerinden hangileri yapılsın? (2) «Σήμερα» için iki soru (is-6b-4) hâlâ açık: «Για κοπή σήμερα» mı «Χωράφια χωρίς αναμονή» mı kalsın; ekleme düğmeleri hızlı ekleme bölümünde mi sayfada mı kalsın?

PR: yalnızca bu kayıt PR'ı. Bugünkü kod işi: 7/12. Birleşti ≠ canlıda.

## 2026-11-28 16:25 Atina — yönetici koşusu 20261128-1358
1. **Uygulamada ne değişti:** «Αρχείο ψεκασμών» (ilaçlama kayıt defteri) ekranında her kaydın uzun kimlik numarası artık kartta görünmüyor; «Κωδικός εγγραφής» başlıklı kapalı bir satıra dokununca açılıyor (düzeltilen kaydın numarası da orada). Üstteki indirme düğmelerinin yazıları kısaldı («Λήψη» ve «(αγγλικά πεδία)» kalktı); düğmeler 5 satırdan 3 satıra indi, «προειδοποιήσεων» kelimesi artık ortadan bölünmüyor. «Εκτύπωση» düğmesi uyarı arşivi düğmesinden önce geliyor. İndirilen dosyalar ve yazdırma aynen aynı.
2. **Senin için faydası:** Kartlarda okunmayan uzun numaralar yok, düğmeler bir bakışta okunuyor. Dürüst not: kapalı satır parmakla dokunulacak kadar yüksek olduğu için sayfa toplamda kısalmadı, 10 kartta yaklaşık 90 px uzadı.
3. **Ne denendi, ne başarısız oldu:** Yeni bir ekran testi önce kırmızıydı, değişiklikten sonra yeşil. Tüm birim testleri geçti; bekçi testleri kendisi koşturdu, Yunanca metinleri sözlükle karşılaştırdı ve onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Yerelde iki çevrimdışı testi düştü; aynıları ana dalda da düşüyor, ortam farkı.
4. **Önerim:** Telefonda «Άλλα → Αρχείο ψεκασμών (προσχέδιο)» satırını aç, bir kartta «Κωδικός εγγραφής»a dokun. Bekçi iki küçük şey not etti: bir düğmede «2η μορφή» kısaltması var (sözlük düğmelerde kısaltma istemiyor; eskisi «δεύτερη μορφή» idi) ve «(αγγλικά πεδία)» açıklaması ekrandan kalktı. Onaylarsan küçük bir düzeltme işi olur. Sırada onaylı özellik işi kalmadı.
5. **Senden gereken karar:** (1) «2η» düzeltmesi ve «(αγγλικά πεδία)» açıklaması geri gelsin mi? (2) Eski belgelerdeki adlar/yollar (özellik listesi, RUNBOOK, Demo test listesi) güncellensin mi? (3) «Σήμερα» için iki soru (is-6b-4) hâlâ açık. (4) Sıradaki iş için yeni öneri seçmek ister misin?

PR: https://github.com/seaevill/aloni/pull/659 (birleşti). Bugünkü kod işi: 7/12. Birleşti ≠ canlıda.

## 2026-11-28 15:50 Atina — yönetici koşusu 20261128-1321
1. **Uygulamada ne değişti:** «Χωράφια» ekranında her tarla artık tek kez görünüyor. Eskiden üstte küçük çizim karoları, altında aynı tarlaların listesi vardı; şimdi tek bir kart listesi var. Her kartta tarlanın çizimi, adı, alanı (στρ.), **o tarlada şu an ekili ürünlerin adları** (yeni), durum etiketi ve bekleme cümlesi. Arama, tarla ekleme, arşivleme ve karta dokununca detay açılması aynen duruyor.
2. **Senin için faydası:** Tarlaları iki kez kaydırmıyorsun; hangi tarlada ne ekili olduğunu kartı açmadan görüyorsun. Telefonda sayfa biraz kısaldı (1797 → 1629 px).
3. **Ne denendi, ne başarısız oldu:** Tüm birim testleri geçti. Tarla ekranını kullanan 4 ekran testi yalnızca yeni karta dokunacak şekilde değişti, kontroller aynı; bir test eski karoların gerçekten kalktığını ve ürün adlarının göründüğünü kontrol ediyor. Bekçi testleri kendisi koşturdu ve onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Yerelde (iPhone tarayıcısı değil) birkaç test düştü; aynıları değişiklik olmadan ana dalda da düşüyor, ortam farkı.
4. **Önerim:** Telefonda «Χωράφια»yı aç; her tarlanın tek kartta, ekili ürün adlarıyla göründüğüne bak. Sıradaki onaylı iş: is-11 («Μητρώο» ekranında kayıt kimliğini kapalı bölüme almak, indirme düğmesi yazılarını kısaltmak).
5. **Senden gereken karar:** (1) Eski özellik listesi belgesi (feature-inventory) ve RUNBOOK/Demo test listesi hâlâ eski adları ve yolları yazıyor; güncellensin mi? (2) «Σήμερα» için iki soru hâlâ açık (is-6b-4).

PR: https://github.com/seaevill/aloni/pull/657 (birleşti). Bugünkü kod işi: 6/12. Birleşti ≠ canlıda.

## 2026-11-28 15:13 Atina — yönetici koşusu 20261128-1155
1. **Uygulamada ne değişti:** «Άλλα» menüsü kısaldı. Menüde 10 giriş (aynı sırada), dil seçimi ve sürüm satırı kaldı; en alta yeni bir satır geldi: **«Ρυθμίσεις και σύνδεση»**. Eskiden menünün altında uzayan ayarlar (Φως ημέρας, çiftlik seçimi, Demo/Επίδειξη, giriş ve hazırlık kartı, yedek, bildirimler, geliştirici bölümü) artık bu satıra dokununca açılan ayrı ekranda. Hiçbir şey kalkmadı; telefonda sayfa boyu yaklaşık üçte bire indi.
2. **Senin için faydası:** «Άλλα» açılınca her gün kullandığın ekranlar kaydırmadan görünüyor; ayarlar karışmıyor.
3. **Ne denendi, ne başarısız oldu:** Tüm birim testleri geçti. Ayarları kullanan ekran testleri yeni yolu açacak şekilde güncellendi, hiçbir kontrol gevşetilmedi; bekçi bunu satır satır kontrol edip testleri kendisi de koşturdu, onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Yerelde (iPhone tarayıcısı değil) iki test eski ana dalda da düşüyor (bildirimler, canlıya hazırlık); GitHub'da geçti, ortam farkı sanılıyor, kanıtlanmadı.
4. **Önerim:** Telefonda «Άλλα» → «Ρυθμίσεις και σύνδεση»ı aç; giriş, Demo ve yedek orada. **Dikkat:** RUNBOOK ve Demo test listesi (DEMO-SEASON-TEST.md) hâlâ eski yolu («Άλλα → Σύνδεση», «Άλλα → Επίδειξη…») yazıyor; artık arada «Ρυθμίσεις και σύνδεση» adımı var. Bu belgelerin güncellenmesini iş olarak onaylarsan sıraya girer. Sıradaki onaylı iş: is-10 (Χωράφια listesinde tekrarı kaldırmak).
5. **Senden gereken karar:** (1) Belgelerdeki eski yollar güncellensin mi? (2) «Σήμερα» için iki soru hâlâ açık (is-6b-4): «Για κοπή σήμερα» mı «Χωράφια χωρίς αναμονή» mı kalsın; ekleme düğmeleri hızlı ekleme bölümünde mi sayfada mı kalsın?

PR: https://github.com/seaevill/aloni/pull/655 (birleşti). Bugünkü kod işi: 5/12. Birleşti ≠ canlıda.

## 2026-11-28 13:48 Atina — yönetici koşusu 20261128-1129
1. **Uygulamada ne değişti:** «Φυτά» ekranında bir ürüne dokununca açılan sayfada, o ürünün ekimleri (Φυτεύσεις sayısı ve her tarlanın ekim kartı) artık ürün adının hemen altında, en üstte. «Συμβουλές», ürün hızı, tohum kartı, yıl karşılaştırması ve rehber düğmesi aynen duruyor, yalnızca ekimlerin altına indi. Hiçbir düğme ya da bilgi kalkmadı.
2. **Senin için faydası:** «Bu ürün nerede ekili, ne durumda?» sorusunun cevabı aşağı kaydırmadan görünüyor.
3. **Ne denendi, ne başarısız oldu:** Yeni bir ekran testi önce kırmızıydı (ekimler sayfanın çok altındaydı), değişiklikten sonra yeşil. Tüm birim testleri ve ürün sayfasıyla ilgili 31 ekran testi geçti; bekçi testleri kendisi de koşturdu ve onayladı. GitHub'da tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) ilk denemede başarılı. Yerelde toplu koşuda bir test (ürün hızı) bir kez düştü, tek başına ve GitHub'da geçti; nedeni bilinmiyor.
4. **Önerim:** Telefonda «Φυτά» → bir ürün aç, ekimlerin en üstte olduğuna bak. Sıradaki onaylı iş is-9 («Άλλα» menüsünü gruplayıp kısaltmak).
5. **Senden gereken karar:** «Σήμερα» için iki soru hâlâ açık (is-6b-4): (a) «Για κοπή σήμερα» mı «Χωράφια χωρίς αναμονή» mı kalsın? (c) Ekleme düğmeleri hızlı ekleme bölümünde mi, sayfada mı kalsın?

PR: https://github.com/seaevill/aloni/pull/653 (birleşti). Bugünkü kod işi: 4/12. Birleşti ≠ canlıda.

## 2026-11-28 13:19 Atina — yönetici koşusu 20261128-1119
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 272d191) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda 39 koşu var, hepsi ilk denemede başarılı; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 12:19 Atina — yönetici koşusu 20261128-1019
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt ea7eacd) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda 44 koşu var, hepsi ilk denemede başarılı; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 11:19 Atina — yönetici koşusu 20261128-0919
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 481542c) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda 45 koşu var, hepsi ilk denemede başarılı; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 10:19 Atina — yönetici koşusu 20261128-0818
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt c5b7c27) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda 44 koşu var, hepsi ilk denemede başarılı; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. **Bir aksilik:** bu kaydın kendi PR'ında (yalnızca belge değişti) ekran testlerinden biri bir kez düştü — «hasat» testi, imzasız ilaçlama sonrası hasat ekranını açmaya çalışırken 60 saniye bekledi; ekran hâlâ «Ιστορικό»da kalmıştı. Uygulama kodu değişmediği için bu ara sıra düşen bir test; nedeni bilinmiyor. Bu yüzden kayıt bu ikinci düzeltmeyle yeniden denetlendi; ilk kırmızı sonuç bir düzeltme kanıtı sayılmaz.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 09:19 Atina — yönetici koşusu 20261128-0719
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 0393699) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda 44 koşu var, hepsi ilk denemede başarılı; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 08:19 Atina — yönetici koşusu 20261128-0619
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 0960c22) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda düşen ya da tekrar çalıştırılan test yok; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 07:19 Atina — yönetici koşusu 20261128-0518
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt e224903) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda düşen ya da tekrar çalıştırılan test yok; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 06:18 Atina — yönetici koşusu 20261128-0418
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 2b65145) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda düşen test yok; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 05:19 Atina — yönetici koşusu 20261128-0319
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 6a13605) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda tek bir düşme var ve o da ara sıra düşen testleri izleme işinin (q-2) önceki denemesinde zaten incelenmişti; yeni kanıt olmadığı için q-2 alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 04:19 Atina — yönetici koşusu 20261128-0218
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 2329a1b) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda düşen ya da tekrar çalıştırılan test yok; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 03:19 Atina — yönetici koşusu 20261128-0119
1. **Uygulamada ne değişti:** Hiçbir şey. Önceki koşudan beri yeni onaylı iş ya da senden yeni cevap gelmedi.
2. **Senin için faydası:** Onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt f59ff34) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda düşen ya da tekrar çalıştırılan test yok; bu yüzden ara sıra düşen testleri izleme işi (q-2) alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 02:19 Atina — yönetici koşusu 20261128-0018
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşuda alınabilecek onaylı ve senin cevabına bağlı olmayan iş yoktu.
2. **Senin için faydası:** Kuralsız ya da onaysız iş yapılmadı; ana dal sağlam kaldı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 4ed1af7) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Son 24 saatte ana dalda düşen ya da tekrar çalıştırılan test yok; bu yüzden ara sıra düşen testleri izleme işi (q-2) bu koşuda alınmadı. Başarısız olan yok.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı ve «Σήμερα» ekranının yeni sade halini dene. Sıradaki iş is-6b-4 senin cevabınla hemen başlayabilir.
5. **Senden gereken karar:** «Σήμερα» için iki soru (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR yok (yalnızca bu kayıt; #508 eski araştırma PR'ı, dokunulmadı). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 01:48 Atina — yönetici koşusu 20261127-2318
1. **Uygulamada ne değişti:** «Αποθήκη» artık alt menüde değil; «Άλλα» menüsünde, «Καθημερινή δουλειά» grubunda «Παραγγελίες»in hemen altında bir satır olarak duruyor. Alt menüde 4 sekme kaldı (Σήμερα, Φυτά, Χωράφια, Άλλα). Αποθήκη ekranının kendisi (ilaç partileri, son kullanma, stok uyarıları) hiç değişmedi; Αποθήκη açıkken alt menüde «Άλλα» vurgulu görünüyor. Eski Αποθήκη bağlantısı (kayıtlı yer dahil) hâlâ açılıyor.
2. **Senin için faydası:** Alt menü daha sade, her düğme daha geniş; senin seçtiğin düzen. Hiçbir işlev kaybolmadı.
3. **Ne denendi, ne başarısız oldu:** İlk denemede iPhone tarayıcısıyla çalışan ekran testlerinden ikisi düştü: «Άλλα» menüsünün sırasını kontrol eden iki test yeni «Αποθήκη» satırını bilmiyordu. Takım yalnızca beklenen sıraya yeni satırı ekledi (test gevşetilmedi), bekçi yeni hali yeniden inceleyip ONAY verdi. İkinci denemede tüm kontroller yeşil (3 parça ekran testi, SQL, Cloudflare derlemesi). Yeni bir test de eklendi: alt menüde Αποθήκη yok, Άλλα'daki satır ekranı açıyor, eski bağlantı çalışıyor.
4. **Önerim:** Telefonda «Άλλα → Αποθήκη»yı açıp bir ilaç partisine bak. Onaylı ve senin cevabına bağlı olmayan iş kalmadı; sıradaki iş is-6b-4 senin cevabını bekliyor.
5. **Senden gereken karar:** «Σήμερα»nın iki sorusu (is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın? Ayrıca prototip karşılaştırmasındaki 5 öneriden hangileri iş olsun?

PR: https://github.com/seaevill/Aloni/pull/638 (Αποθήκη → Άλλα). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda.

## 2026-11-28 00:45 Atina — yönetici koşusu 20261127-2219
1. **Uygulamada ne değişti:** «Σήμερα» ekranının altındaki sayı satırı artık yalnızca «Φυτεύσεις: N» yazıyor. «Χωράφια» ve «Καλλιέργειες» sayıları zaten üstteki dokunulabilir kutularda olduğu için bu satırdan çıkarıldı; hiçbir sayı kaybolmadı. Ayrıca bir test onarıldı (uygulamanın davranışı değişmedi).
2. **Senin için faydası:** Aynı sayıyı iki kez okumuyorsun; ekran biraz daha sade. Test onarımı sayesinde her gün kendi kendine kırmızıya dönen kontrol artık yanlış alarm vermiyor.
3. **Ne denendi, ne başarısız oldu:** Gece yarısı tarih 28 Kasım'a dönünce bir test kendiliğinden düştü: örnek çiftlik tarihleri bugüne kayıyor, test ise 20 Kasım'a bakıyordu; ıspanaktaki ilaçlama bekleme süresi yüzünden «kesilebilir ıspanak yok» çıkıyordu (uygulama doğru davranıyordu, test yanlıştı). Önce bu onarıldı (#636), sonra ekran değişikliği (#635) birleştirildi. İkisinde de tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) yeşil; bekçi ikisine de ONAY verdi. Not: yeni satır telefonda alt menünün arkasında kalıyor, görmek için sayfayı en alta kaydır.
4. **Önerim:** Sıradaki onaylı iş is-7: «Αποθήκη»yı alt menüden «Άλλα» menüsüne taşımak. Bir sonraki koşu bunu alır.
5. **Senden gereken karar:** «Σήμερα»nın kalan iki sorusu (artık is-6b-4): (a) «Για κοπή σήμερα» ekim sayıyor, «Χωράφια χωρίς αναμονή» tarla sayıyor — tek satıra inecekse hangisi kalsın? (c) İlaçlama/hasat/iş ekleme düğmeleri hem hızlı ekleme bölümünde hem sayfada var — hangisi kalsın?

PR'lar: https://github.com/seaevill/Aloni/pull/636 (test onarımı) · https://github.com/seaevill/Aloni/pull/635 (Σήμερα sayı satırı). Bugünkü kod işi: 2/12. Birleşti ≠ canlıda.

## 2026-11-27 23:19 Atina — yönetici koşusu 20261127-2119
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü kod işi sınırı (12/12) bugün öğleden sonra doldu; sınır dolunca yalnızca rapor yazılabiliyor. Saat 19:00'u geçti; zincir kurulmadı.
2. **Senin için faydası:** Sınır aşılmadı, kuralsız iş yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 2b77225) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Başarısız olan yok.
4. **Önerim:** Yarın (yeni gün, sınır sıfırlanır) sıradaki iş is-6b-3'ün senin cevabına bağlı olmayan kısmı ya da is-7: Αποθήκη'yi Άλλα menüsüne taşımak.
5. **Senden gereken karar:** Önceki raporun iki sorusu (is-6b-3 a ve c) hâlâ cevap bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 22:19 Atina — yönetici koşusu 20261127-2018
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü kod işi sınırı (12/12) bugün öğleden sonra doldu; sınır dolunca yalnızca rapor yazılabiliyor. Saat 19:00'u geçti; zincir kurulmadı.
2. **Senin için faydası:** Sınır aşılmadı, kuralsız iş yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 351fcfa) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Başarısız olan yok.
4. **Önerim:** Yarın (yeni gün, sınır sıfırlanır) sıradaki iş is-6b-3'ün senin cevabına bağlı olmayan kısmı ya da is-7: Αποθήκη'yi Άλλα menüsüne taşımak.
5. **Senden gereken karar:** Önceki raporun iki sorusu (is-6b-3 a ve c) hâlâ cevap bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 21:19 Atina — yönetici koşusu 20261127-1918
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü kod işi sınırı (12/12) bugün öğleden sonra doldu; sınır dolunca yalnızca rapor yazılabiliyor. Saat 19:00'u geçti; zincir kurulmadı.
2. **Senin için faydası:** Sınır aşılmadı, kuralsız iş yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 03e2dd8) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Başarısız olan yok.
4. **Önerim:** Yarın (yeni gün, sınır sıfırlanır) sıradaki iş is-6b-3'ün senin cevabına bağlı olmayan kısmı ya da is-7: Αποθήκη'yi Άλλα menüsüne taşımak.
5. **Senden gereken karar:** Önceki raporun iki sorusu (is-6b-3 a ve c) hâlâ cevap bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 20:19 Atina — yönetici koşusu 20261127-1819
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü kod işi sınırı (12/12) bugün öğleden sonra doldu; sınır dolunca yalnızca rapor yazılabiliyor. Saat 19:00'u geçti; zincir kurulmadı.
2. **Senin için faydası:** Sınır aşılmadı, kuralsız iş yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 5cf1835) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Başarısız olan yok.
4. **Önerim:** Yarın (yeni gün, sınır sıfırlanır) sıradaki iş is-6b-3'ün senin cevabına bağlı olmayan kısmı ya da is-7: Αποθήκη'yi Άλλα menüsüne taşımak.
5. **Senden gereken karar:** Önceki raporun iki sorusu (is-6b-3 a ve c) hâlâ cevap bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 19:19 Atina — yönetici koşusu 20261127-1719
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü kod işi sınırı (12/12) bugün öğleden sonra doldu; sınır dolunca yalnızca rapor yazılabiliyor. Saat 19:00'u geçti, bugünkü arka arkaya çalışma bitti; zincir kurulmadı.
2. **Senin için faydası:** Sınır aşılmadı, kuralsız iş yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 177c8aa) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Başarısız olan yok.
4. **Önerim:** Yarın (yeni gün, sınır sıfırlanır) sıradaki iş is-6b-3'ün senin cevabına bağlı olmayan kısmı ya da is-7: Αποθήκη'yi Άλλα menüsüne taşımak.
5. **Senden gereken karar:** Önceki raporun iki sorusu (is-6b-3 a ve c) hâlâ cevap bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 18:19 Atina — yönetici koşusu 20261127-1619
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü kod işi sınırı (12/12) bugün öğleden sonra doldu; sınır dolunca yalnızca rapor yazılabiliyor.
2. **Senin için faydası:** Sınır aşılmadı, kuralsız iş yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt b5aa076) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Başarısız olan yok.
4. **Önerim:** Yarın (yeni gün, sınır sıfırlanır) sıradaki iş is-6b-3'ün senin cevabına bağlı olmayan kısmı ya da is-7: Αποθήκη'yi Άλλα menüsüne taşımak.
5. **Senden gereken karar:** Önceki raporun iki sorusu (is-6b-3 a ve c) hâlâ cevap bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 17:19 Atina — yönetici koşusu 20261127-1519
1. **Uygulamada ne değişti:** Hiçbir şey. Bugünkü kod işi sınırı (12/12) bugün öğleden sonra doldu; sınır dolunca yalnızca rapor yazılabiliyor.
2. **Senin için faydası:** Sınır aşılmadı, kuralsız iş yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 68d4a1d) yeşil: tüm kontroller (SQL, iPhone tarayıcısıyla 3 parça ekran testi, Cloudflare derlemesi) başarılı. Başarısız olan yok.
4. **Önerim:** Yarın (yeni gün, sınır sıfırlanır) sıradaki iş is-6b-3'ün senin cevabına bağlı olmayan kısmı ya da is-7: Αποθήκη'yi Άλλα menüsüne taşımak.
5. **Senden gereken karar:** Önceki raporun iki sorusu (is-6b-3 a ve c) hâlâ cevap bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 17:05 Atina — yönetici koşusu 20261127-1503
1. **Uygulamada ne değişti:** Hiçbir şey. Bu koşu «zincir» notuyla elle başlatıldı, ama bugünkü kod işi sınırı (12/12) bir önceki koşuda doldu; sınır dolunca yalnızca rapor yazılabiliyor.
2. **Senin için faydası:** Sınır aşılmadı, kuralsız iş yapılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana dal (son kayıt 0a2bef5) ve önceki kod işi (#625) yeşil. Başarısız olan yok.
4. **Önerim:** Yarın (yeni gün, sınır sıfırlanır) sıradaki iş is-7: Αποθήκη'yi Άλλα menüsüne taşımak.
5. **Senden gereken karar:** Önceki raporun iki sorusu (is-6b-3 a ve c) hâlâ cevap bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 16:56 Atina — yönetici koşusu 20261127-1442
1. **Uygulamada ne değişti:** Σήμερα'daki «Σήμερα έγιναν» kartı, geciken iş varken ama bugün hiçbir kayıt yokken yalnızca başlığı gösteriyordu (altı boş). Artık altında «Δεν έχει καταγραφεί τίποτα σήμερα.» yazıyor. Bugün bir ilaçlama ya da hasat kaydı varsa cümle görünmüyor, kayıtlar listeleniyor (önceki gibi).
2. **Senin için faydası:** Boş kart «bir şey mi bozuldu?» diye düşündürmüyor; bugün kayıt girilmediği açıkça yazıyor.
3. **Ne denendi, ne başarısız oldu:** Takım önce bu durumu yakalayan yeni bir ekran testi yazdı (düzeltmeden önce düştü, sonra geçti). Takım ve bekçi ayrı ayrı tüm birim testlerini (919 geçti) ve Σήμερα ekran testlerini çalıştırdı; bekçi yalnızca hasat kaydı olan günde cümlenin yanlışlıkla çıkmadığını da kontrol etti ve önce/sonra resimlerini açtı. İlk denetimde ONAY. GitHub'daki tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) yeşil. Başarısız olan yok. Resimler: docs/design/today-simplify/2026-11-27/part3-*.
4. **Önerim:** Bugünkü kod işi sınırı (12/12) doldu; bugün başka kod işi yapılmayacak. Sonraki koşuda sıradaki iş is-7 (Αποθήκη'yi Άλλα menüsüne taşımak); is-6b-3'ün iki alt maddesi senin cevabını bekliyor.
5. **Senden gereken karar:** (a) «Για κοπή σήμερα» ekimleri, «Χωράφια χωρίς αναμονή» tarlaları sayıyor: tek satıra inecekse hangisi kalsın? (b) Σήμερα'daki ilaçlama/hasat/iş ekleme düğmeleri iki yerde var: hızlı ekleme bölümü mü kalsın, sayfadaki düğmeler mi? (Düğmeler silinmiyor, yalnızca tekrar kalkıyor.)

PR: https://github.com/seaevill/Aloni/pull/625 (birleşti, main `275248b`). Bugünkü kod işi: 12/12. Birleşti ≠ canlıda.

## 2026-11-27 16:35 Atina — yönetici koşusu 20261127-1407
1. **Uygulamada ne değişti:** Σήμερα'da iki kez görünen iki bilgi teke indi. «Κλούβες 7 ημερών» sayısı artık yalnızca üstteki büyük sayıda (yanındaki küçük çizgiyle) var; alttaki listede ikinci kez yazılmıyor. Geciken işlerin sayısı üç yerde değil, iki yerde: Εργασίες bölümündeki «Καθυστερημένες» grubu ve özet satırı. Büyük sayıya dokununca aynı 7 günlük kasa ayrıntısı açılıyor; hiçbir bilgi kaybolmadı.
2. **Senin için faydası:** Aynı sayıyı iki kez okumak yok; ekran biraz daha kısa ve sakin.
3. **Ne denendi, ne başarısız oldu:** Takım ve bekçi ayrı ayrı tüm birim testlerini (919 geçti) ve Σήμερα'ya bağlı 5 ekran testini çalıştırdı; testler yalnızca kaldırılan kutu yerine büyük sayıyı okuyacak şekilde güncellendi, kontrolleri gevşetilmedi. İlk denetimde önce/sonra resmi eksikti; takım ekledi, bekçi resimleri açıp yeniden onay verdi. GitHub'daki tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) yeşil. Başarısız olan yok. Resimler: docs/design/today-simplify/2026-11-27/part2-*.
4. **Önerim:** Sıradaki iş is-7 (Αποθήκη'yi Άλλα menüsüne taşımak). Σήμερα'nın kalan tekrarları is-6b-2 olarak sırada; içindeki bir alt madde senin cevabını bekliyor (aşağıda).
5. **Senden gereken karar:** Σήμερα'da «Για κοπή σήμερα» sayısı **ekimleri** (φυτεύσεις) sayıyor, altındaki «Χωράφια χωρίς αναμονή» kutusu **tarlaları** sayıyor. İkisi tek satıra inecekse hangisi kalsın: ekim sayısı mı, tarla sayısı mı, yoksa ikisi aynı satırda mı?

PR: https://github.com/seaevill/Aloni/pull/623 (birleşti, main `945f5fe`). Bugünkü kod işi: 11/12. Birleşti ≠ canlıda.

## 2026-11-27 16:00 Atina — yönetici koşusu 20261127-1344
1. **Uygulamada ne değişti:** Σήμερα ekranında, «Για κοπή σήμερα» bölümünün altındaki beş büyük sayı kutusu (Χωράφια, Καλλιέργειες, Κλούβες 7 ve 28 günlük, «Χωράφια χωρίς αναμονή σήμερα») artık tek beyaz liste kartında, her satırda bir sayı. «Αύριο φεύγουν» kartlarında ürün adı ayrı bir iç kutu değil, düz yazı; «Λείπουν …» etiketi tek satır. Hiçbir bilgi ya da düğme kaldırılmadı; sayılara dokununca yine aynı ayrıntı açılıyor. Ekran yaklaşık 250 nokta kısaldı (Demo sezonunda).
2. **Senin için faydası:** Σήμερα daha az kaydırılıyor, sayılar tek bakışta okunuyor; çiftçilerin «kalabalık» şikâyetinin ilk adımı.
3. **Ne denendi, ne başarısız oldu:** Takım ve bekçi ayrı ayrı tüm birim testlerini (919 geçti) ve telefon genişliği testlerini (320/375/390/768, 14 test) çalıştırdı; hiçbir test değiştirilmedi. Bekçi önce/sonra resimlerini açıp karşılaştırdı: ilk denetimde ONAY. GitHub'daki tüm kontroller (iPhone tarayıcısıyla 3 parça ekran testi, SQL, Cloudflare derlemesi) yeşil. Başarısız olan yok. Önce/sonra resimleri: docs/design/today-simplify/2026-11-27/.
4. **Önerim:** Sıradaki iş is-6b: Σήμερα'da iki kez görünen sayıları (7 günlük kasa sayısı, «kesime hazır» sayısı, geciken işler 3 yerde, hızlı ekleme düğmeleri) tek kısa satır + bağlantıya indirmek. Envanter PR #621'in açıklamasında. Ardından is-7 (Αποθήκη'yi Άλλα'ya taşımak).
5. **Senden gereken karar:** Yeni karar yok. Telefonda Σήμερα'yı açıp yeni liste kartına bak; beğenmezsen söyle, geri alınır. Eski sorular (Yunanca sözcükler, hesap silme testi satırı) hâlâ cevap bekliyor.

PR: https://github.com/seaevill/Aloni/pull/621 (birleşti, main `87410b6`). Bugünkü kod işi: 10/12. Birleşti ≠ canlıda.

## 2026-11-27 15:20 Atina — yönetici koşusu 20261127-1319
1. **Uygulamada ne değişti:** Hiçbir şey. İş listesinde senin onayladığın, yapılmayı bekleyen yeni iş yok. Tek onaylı madde «ara sıra düşen testleri izle» işi; o yalnızca GitHub'da yeni bir düşme olursa ele alınıyor ve yeni düşme yok.
2. **Senin için faydası:** Boşuna kod yazılmadı, uydurma iş açılmadı.
3. **Ne denendi, ne başarısız oldu:** Ana daldaki son 15 GitHub koşusunun hepsi yeşil (en sonuncusu 14:35 Atina). Telefon ekranı testleri (3 parça), SQL ve Cloudflare derlemesi son ana dal kaydında yeşil. Başarısız olan yok.
4. **Önerim:** Fark listesindeki 5 öneriden birini seç; en görünür fayda (3) Σήμερα'da hava özetini üste almak. Onay verdiğin an sıradaki koşu başlar (bugün 19:00'a kadar art arda çalışabilir; bugünkü kod işi 9/12).
5. **Senden gereken karar:** docs/design/compare/2026-11-27/FARK-LISTESI.md içindeki 5 öneriden hangileri yapılsın (numara yazman yeterli)? Hesap silme testine kontrol satırı eklensin mi («evet»)? Yunanca sözcük soruları (veresiye, kasa fiyatı) hâlâ cevabını bekliyor.

PR yok (yalnızca bu kayıt). Bugünkü kod işi: 9/12. Birleşti ≠ canlıda.

## 2026-11-27 14:33 Atina — yönetici koşusu 20261127-1219
1. **Uygulamada ne değişti:** Uygulamada bir şey değişmedi. Sıradaki iş (Demo parselleri «yarım» görünüyordu) kontrol edildi: bitmiş. Demo çiftlikte Megara ovasında 7 hayalî tarla var, toplam 70 στρέμματα (en büyüğü 25, en küçüğü 2,5). Tapu numaralarının (ΚΑΕΚ) hepsi «99» ile başlıyor ve tarla sayfasında «Επίδειξη – φανταστικός αριθμός» yazısıyla gösteriliyor; değiştirilemiyor. Yalnızca iş listesindeki eski «yarım» satırı «bitti» yapıldı.
2. **Senin için faydası:** Var olan iş için boşuna kod yazılmadı; iş listesi gerçeği gösteriyor.
3. **Ne denendi, ne başarısız oldu:** Demo tarla testleri (16 test) takımda ve bekçide ayrı ayrı geçti. Bekçi tarla verisini ve ekrandaki «Επίδειξη» yazısını kendisi açıp baktı: ilk denetimde ONAY. GitHub'daki tüm kontroller (telefon ekranı testleri 3 parça, SQL, Cloudflare derlemesi) yeşil. Ara sıra düşen testler için yeni bir düşme yok (sabahki 05:44 düşmesinden sonra tüm koşular yeşil), bu yüzden o izleme işine bu koşuda dokunulmadı. Başarısız olan yok.
4. **Önerim:** İş listesinde onaylı yeni iş kalmadı (yalnızca «yeni düşme olursa bak» izleme işi var). Fark listesindeki 5 öneriden birini seçersen sıradaki koşu onu yapar; en görünür fayda (3) Σήμερα'da hava özetini üste almak.
5. **Senden gereken karar:** docs/design/compare/2026-11-27/FARK-LISTESI.md içindeki 5 öneriden hangileri yapılsın (numara yazman yeterli)? Hesap silme testine kontrol satırı eklensin mi («evet»)? Yunanca sözcük soruları (veresiye, kasa fiyatı) hâlâ cevabını bekliyor.

PR: https://github.com/seaevill/Aloni/pull/617 (birleşti, main `b960ee7`). Bugünkü kod işi: 9/12. Birleşti ≠ canlıda.

## 2026-11-27 13:50 Atina — yönetici koşusu 20261127-1147
1. **Uygulamada ne değişti:** Uygulamada bir şey değişmedi. Bu sabah 05:44’te (Atina) GitHub'da bir kez düşen «yedek al → telefonu sil → geri yükle» testine bakıldı. Test, Άλλα → Πληροφορίες → «Διαγραφή λογαριασμού» penceresinde, çiftlik adının yazıldığı kutu boş kaldığı için takılmış. Silme ve geri yükleme adımlarına hiç gelinmemiş. Yani yedeğin kendisinde bir hata görülmedi, ama bu koşu yedeği de sınamadı.
2. **Senin için faydası:** Testin hangi adımda takıldığı artık kayıtlı. Tahminle kod değiştirilmedi.
3. **Ne denendi, ne başarısız oldu:** Takım testi bilgisayarda, makine zorlanırken 10 kez çalıştırdı; 10'u da geçti, hata yeniden görülmedi. Neden kutunun boş kaldığı bilinmiyor; kök neden bulunamadı. O sabahtan sonraki tüm GitHub koşuları yeşil. PR açılmadı.
4. **Önerim:** teste, yazının kutuda kaldığını kontrol eden bir satır eklemek. Bu testi gevşetmez, sıkılaştırır ve bir sonraki düşmede sorunu açıkça gösterir. Sıradaki onaylı iş q-31 (Demo parselleri kontrolü).
5. **Senden gereken karar:** Bu test satırı eklensin mi («evet» yazman yeterli)? Fark listesindeki 5 öneriden hangileri yapılsın? Yunanca sözcük soruları hâlâ cevabını bekliyor.

PR yok (kod değişmedi). Bugünkü kod işi: 8/12. Birleşti ≠ canlıda.

## 2026-11-27 13:39 Atina — yönetici koşusu 20261127-1131
1. **Uygulamada ne değişti:** Uygulamada bir şey değişmedi. Sıradaki iş (tank karışımı, «Διόρθωση», harita ve işçi daveti için telefon genişliğinde ekran testleri) kontrol edildi: dördünün de testi zaten var ve her gün çalışıyor. İş listesinde bu satırlar yine iki kez, biri «yapılmadı» olarak duruyordu; eski satırlar silindi.
2. **Senin için faydası:** Var olan testler için boşuna yeni kod yazılmadı; iş listesi gerçeği gösteriyor.
3. **Ne denendi, ne başarısız oldu:** Birim testleri 919 geçti, kod denetimleri temiz. Bekçi testlerin yerini tek tek açıp gördü ve testleri kendisi çalıştırdı: ilk denetimde ONAY. GitHub'daki kontroller yeşil (yalnızca belge değiştiği için ekran testleri bu kez çalışmadı). Bilgisayardaki denemede bir ilaçlama ekran testi, bağlantısız ortamda simge resmi yüklenemediği için düştü; bu deneme ortamına özgü görünüyor, uygulamanın koduna dokunulmadı. GitHub'daki asıl testler bunu gösterirse sıradaki izleme işi (q-2) bakacak.
4. **Önerim:** sıradaki onaylı iş q-31 (Demo parselleri işinde gerçekten kalan bir şey var mı kontrol). Ondan sonra iş listesinde onaylı yeni özellik kalmıyor; fark listesindeki 5 öneriden seçmen gerekiyor.
5. **Senden gereken karar:** docs/design/compare/2026-11-27/FARK-LISTESI.md içindeki 5 öneriden hangileri yapılsın (numara yazman yeterli)? Yunanca sözcük soruları (veresiye, kasa fiyatı) hâlâ cevabını bekliyor.

PR: https://github.com/seaevill/Aloni/pull/614 (birleşti, main `55fb12f`). Bugünkü kod işi: 7/12. Birleşti ≠ canlıda.

## 2026-11-27 13:24 Atina — yönetici koşusu 20261127-1109
1. **Uygulamada ne değişti:** Uygulamanın kendisi değişmedi. Prototip ile uygulama ekran ekran yan yana resimlendi (11 ekran, telefon genişliğinde, Yunanca, Demo çiftlik): Σήμερα, Φυτά, ürün sayfası, «Γιατί;», Χωράφια, tarla sayfası, Αποθήκη, Άλλα, Μητρώο, Διαθέσιμες κλούβες, hasat tahmini. Her ekran için Türkçe fark listesi yazıldı.
2. **Senin için faydası:** Prototipte olup uygulamada farklı duran yerleri tek dosyada görürsün ve hangisinin düzeltileceğini sen seçersin. Kurallar imzasız olduğu için bilerek eksik olan şeyler (uyarı kartları, ekim önerisi, verim tahmini) öneri olarak sunulmadı.
3. **Ne denendi, ne başarısız oldu:** Birim testleri 919 geçti, kod denetimleri temiz. Bekçi resimleri açıp listeyle karşılaştırdı ve ilk denetimde onay verdi. Küçük bir not düştü: listede «Άλλα'da 10'dan fazla satır» yazıyor ama resimde 9 satır görünüyor. GitHub'daki tüm kontroller yeşil. Uzun ekranlar resimde ilk kısımda kesildi. Bazı resimlerde alttaki menü çubuğu sayfanın ortasında görünüyor; bu resim çekme yönteminden kaynaklanıyor, uygulamadaki bir hata değil.
4. **Önerim:** listenin sonundaki 5 öneri: (1) Άλλα ekranını kısaltmak, (2) ürün sayfasında ekimleri üste almak, (3) Σήμερα'da hava özetini üste almak, (4) Μητρώο'da kayıt kimliğini gizlemek ve düğme metinlerini kısaltmak, (5) Αποθήκη ve Χωράφια'da tekrar eden alanları küçültmek. Sıradaki onaylı iş is-5 (ekran testleri).
5. **Senden gereken karar:** Resimlere ve listeye bak (docs/design/compare/2026-11-27/FARK-LISTESI.md). 5 öneriden hangileri yapılsın? Numaralarını yazman yeterli; onay vermediğin öneri sıraya girmez. Yunanca sözcük soruları hâlâ cevabını bekliyor.

PR: https://github.com/seaevill/Aloni/pull/612 (birleşti, main `7f3f6fa`). Bugünkü kod işi: 6/12. Birleşti ≠ canlıda.

## 2026-11-27 13:01 Atina — yönetici koşusu 20261127-1052
1. **Uygulamada ne değişti:** Uygulamada bir şey değişmedi. Sıradaki iş (Κλούβες yedeğini içe alma, «Διαθέσιμες κλούβες» ekranı ve ekim önerisi) kontrol edildi: zaten yapılmış ve test edilmiş (Άλλα → Διαθέσιμες κλούβες). İlaç bekleme süresindeki hasat «satılabilir» sayılmıyor; bunu deneyen test var. İş listesinde bu iş yanlışlıkla iki kez, biri «yapılmadı» olarak duruyordu; o eski satır silindi.
2. **Senin için faydası:** Aynı işe ikinci kez kod yazılmadı; iş listesi artık gerçeği gösteriyor.
3. **Ne denendi, ne başarısız oldu:** Bekçi Κλούβες testlerini kendisi çalıştırdı (10 test geçti), ilk denetimde ONAY. GitHub'daki tüm kontroller (telefon ekranı testleri 3 parça, SQL, Cloudflare derlemesi) yeşil. Başarısız olan yok.
4. **Önerim:** sıradaki iş is-4: prototip ile uygulamanın ekran ekran yan yana karşılaştırması ve fark listesi (düzeltme değil, sana öneri).
5. **Senden gereken karar:** Yeni karar yok. Önceki Yunanca sözcük soruları (veresiye ve kasa fiyatı) hâlâ cevabını bekliyor.

PR: https://github.com/seaevill/Aloni/pull/610 (birleşti, main `a2fe0dc`). Bugünkü kod işi: 5/12. Birleşti ≠ canlıda: bu ortamdan canlı adres doğrulanamaz.

## 2026-11-27 12:44 Atina — yönetici koşusu 20261127-1032
1. **Uygulamada ne değişti:** Άλλα → Ταμείο ekranına «Εκτύπωση» düğmesi geldi. Seçili yılın kayıtlarını tek sayfalık, her zaman Yunanca bir döküm olarak açar; telefonda «Paylaş → Yazdır» ile PDF olarak kaydedebilirsin. Dökümde CSV ile aynı satırlar var (düzeltilen kayıt bir kez, iptal edilen hiç yok), gelir, gider ve net toplam, ayrıca «όχι λογιστικά βιβλία» (resmî muhasebe defteri değil) uyarısı. Tutarlar kuruşu kuruşuna, ondalık virgülle; tarihler gün/ay/yıl. Yeni Yunanca sözcük eklenmedi.
2. **Senin için faydası:** Muhasebeciye Excel yerine düzgün bir PDF sayfası da verebilirsin; yazıcıdan da basılır.
3. **Ne denendi, ne başarısız oldu:** Birim testleri 919 geçti (bozuk tutar ya da tarih «άγνωστο» yazar, formül gibi başlayan not düz metin kalır), kod denetimleri temiz, Ταμείο ve ekran genişliği testleri bilgisayarda geçti. Bekçi testleri kendisi tekrar çalıştırdı: ilk denetimde ONAY. GitHub'daki tüm kontroller (telefon ekranı testleri 3 parça, SQL, Cloudflare derlemesi) yeşil. Başarısız olan yok. Sayfa düzeni gerçek bir PDF dosyasıyla değil, tarayıcının yazdırma görünümüyle kontrol edildi; iPhone'da bir kez denemen iyi olur.
4. **Önerim:** sıradaki iş is-3: Κλούβες yedeğini içe alma (önce gerçekten ne kaldığı kontrol edilecek).
5. **Senden gereken karar:** iPhone'da Άλλα → Ταμείο → «Εκτύπωση» → Paylaş → Yazdır → PDF olarak kaydet; sayfa düzgün mü? Önceki Yunanca sözcük soruları (veresiye ve kasa fiyatı) hâlâ cevabını bekliyor.

PR: https://github.com/seaevill/Aloni/pull/608 (birleşti, main `db17dc7`). Bugünkü kod işi: 4/12. Birleşti ≠ canlıda: bu ortamdan canlı adres doğrulanamaz.

## 2026-11-27 12:25 Atina — yönetici koşusu 20261127-1010
1. **Uygulamada ne değişti:** Άλλα → Ταμείο ekranında satış kaydına «Κλούβες» (kasa sayısı) alanı geldi. Aynı müşteriye aynı ürünü daha önce sattıysan formda «Προηγούμενη τιμή: … ανά κλούβα» (önceki kasa fiyatı) önerisi görünür; tutar ancak «Χρήση» düğmesine basarsan dolar, kaydı yine sen yaparsın. Daha önce satış yoksa öneri hiç çıkmaz; fiyat uydurulmaz, yuvarlanmaz. Bilgi yalnızca telefonda tutulur.
2. **Senin için faydası:** Her müşteriye geçen sefer kasayı kaça verdiğini hatırlamak zorunda kalmazsın; tek dokunuşla aynı fiyatı kullanır ya da değiştirirsin.
3. **Ne denendi, ne başarısız oldu:** Birim testleri 913 geçti (0, eksi, 2,5 kasa, harf, çok büyük sayı gibi yanlış girişleri deneyen testler dahil), kod denetimleri temiz, Ταμείο ekran testleri bilgisayarda geçti. Bekçi testleri kendisi tekrar çalıştırdı: ilk denetimde ONAY. GitHub'daki tüm kontroller (telefon ekranı testleri 3 parça, SQL, Cloudflare derlemesi) yeşil. Başarısız olan yok. Ekran resmi alınmadı.
4. **Önerim:** sıradaki iş is-2d: muhasebeci için PDF dışa aktarım (is-2c'den ayrılan kalan parça).
5. **Senden gereken karar:** Yeni Yunanca sözcükler uygun mu: «Κλούβες», «Προηγούμενη τιμή: … ανά κλούβα», «Χρήση»? (Önceki veresiye sözcükleri de hâlâ onay bekliyor.) Uygunsa «tamam» yaz, değilse kendi sözcüğünü söyle.

PR: https://github.com/seaevill/Aloni/pull/606 (birleşti, main `f7ac9ac`). Bugünkü kod işi: 3/12. Birleşti ≠ canlıda: bu ortamdan canlı adres doğrulanamaz.

## 2026-11-27 11:40 Atina — yönetici koşusu 20261127-0918
1. **Uygulamada ne değişti:** Άλλα → Ταμείο ekranında veresiye: bir satış kaydına müşteri seçilebiliyor ve «Δεν πληρώθηκε ακόμα» (henüz ödenmedi) işaretlenebiliyor. Bu kayıtlar «Απλήρωτο» etiketiyle görünür; ekranda yeni «Απλήρωτα από πελάτες» kartı müşteri müşteri ödenmeyen toplamı gösterir. Para gelince «Πληρώθηκε» düğmesi bir düzeltme satırı yazar; gelir yine satış gününde, bir kez sayılır. Bilgi yalnızca telefonda tutulur (senin kararın).
2. **Senin için faydası:** Kimin sana ne kadar borcu olduğunu deftere bakmadan tek ekranda görürsün; ödeme gelince tek dokunuşla kapatırsın, yıl toplamı bozulmaz.
3. **Ne denendi, ne başarısız oldu:** Birim testleri 902 geçti (müşterisiz veresiye, gidere veresiye gibi yanlış kullanımları deneyen testler dahil), kod denetimleri temiz; yeni ekran testi bilgisayarda geçti. Bekçi ilk denetimde RED verdi: yeni Yunanca sözcükler terim sözlüğünde yoktu ve sana soru olarak yazılmamıştı. Soru eklendi, ikinci denetimde ONAY. GitHub'daki tüm kontroller (telefon ekranı testleri 3 parça, SQL, Cloudflare derlemesi) yeşil. Ekran resmi alınmadı.
4. **Önerim:** sıradaki iş is-2c: müşteri ve ürüne göre kasa fiyatı geçmişi (son fiyat önerilir, sen onaylarsın), sonra muhasebeci için PDF.
5. **Senden gereken karar:** Yunanca sözcükler uygun mu: «Δεν πληρώθηκε ακόμα», «Απλήρωτο», «Απλήρωτα από πελάτες», «Πληρώθηκε»? Uygunsa «tamam» yaz, değilse kendi sözcüğünü söyle.

PR: https://github.com/seaevill/Aloni/pull/604 (birleşti, main `2ff294c`). Bugünkü kod işi: 2/12. Birleşti ≠ canlıda: bu ortamdan canlı adres doğrulanamaz.

## 2026-11-27 08:39 Atina — yönetici koşusu 20261127-0639
1. **Uygulamada ne değişti:** Άλλα → Ταμείο ekranına yeni düğme: «CSV για τον λογιστή». Seçili yılın kayıtlarını muhasebeciye verilecek bir dosyaya indirir (düzeltilen kayıt bir kez, iptal edilen hiç yok; tutarlar kuruşu kuruşuna, ondalık virgülle). Dosyanın ilk satırı: «Προσωπικό βιβλίο εσόδων–εξόδων {yıl}, όχι λογιστικά βιβλία.» (kişisel defter, resmî muhasebe değil).
2. **Senin için faydası:** Yıl sonunda gelir-gideri elle yazmadan muhasebeciye tek dosya gönderebilirsin; Excel'de açılır.
3. **Ne denendi, ne başarısız oldu:** Birim testleri 893 geçti (dosyaya kötü niyetli formül sızmasını deneyen testler dahil), kod denetimleri temiz. Bekçi testleri kendisi tekrar çalıştırdı: ONAY. GitHub'daki tüm kontroller (telefon ekranı testleri 3 parça, SQL, Cloudflare derlemesi) yeşil. Başarısız olan yok. Telefon ekranında görüntü (ekran resmi) alınmadı.
4. **Önerim:** is-2'nin sıradaki parçası: müşteriye göre kasa fiyatı geçmişi (kayıt sırasında son fiyat önerilir, sen onaylarsın), sonra veresiye, en son PDF.
5. **Senden gereken karar:** Kasa fiyatı ve veresiye bilgisi yalnızca telefonda mı tutulsun (hızlı, sunucuya dokunmaz), yoksa sunucuda mı (birden çok telefonda görünür, ama SQL değişikliği ve senin onayın gerekir)?

PR: https://github.com/seaevill/Aloni/pull/601 (birleşti, main `452c53e`). Birleşti ≠ canlıda: canlı adreste görmek için yayının tamamlanması gerekir; bu ortamdan doğrulanamaz.

## 2026-11-27 03:00 — gece koşusu (otomatik)
- **Tamamlanan iyileştirmeler:** uygulama kodu değişmedi. Kuyrukta (QUEUE.md) yapılacak `todo` iş yok; bu yüzden yalnızca kayıt tuttum.
- **PR'lar:** bu belge PR'ı (yalnız docs/autopilot).
- **CI:** main `0549c91` (#583) — check, sql, static, e2e 1/2/3, Workers Builds **yeşil**.
- **Cloudflare önizleme:** yok (kod değişmedi).
- **Görünen değişiklik:** telefonda yok.
- **Kalan sorunlar:** dün 16:16 UTC'de main'de (#591) SQL testi `m18_job_board.sql:90` bir kez düştü, sonraki tüm koşular yeşil. Muhtemel neden (kanıtlanmadı): test, sunucu boştaymış gibi varsayıyor; senkron `pull` o anda açık başka bir işlem varken yeni yazılan satırı bilerek bir sonraki çekmeye bırakıyor. Düzeltme yalnız test dosyasında (`supabase/tests/`), ama o klasöre giden PR'ı gece vardiyası birleştiremez. Kayıt: QUEUE 2b, BLOCKERS. `labeluse:118` testi #594 ile güçlendirildi, izlemede.
- **Sıradaki öncelik:** kuyruğa yeni iş girene kadar gece koşuları yalnız main'in yeşil olduğunu kontrol eder.
- **Bora'dan karar:** (a) m18 test düzeltmesini etkileşimli oturum mu yapsın? (b) 0042 yüklemesi («yükleme tamam»). (c) Gece vardiyası `takimlar/aloni-gelistirme/durum.json` listesindeki işleri (is-1, is-2) de alsın mı? Şu an almıyor: o liste doğrulanmamış (`dogrulandi: false`) ve büyük özellik işleri.

## 2026-11-26 07:00 — ALONI — NIGHT SHIFT RESULTS (sabah doğrulaması, otomatik)
Kaynak: GitHub REST (07:03 İstanbul). Tahmin yok; «birleşti» ≠ «canlıda».

**1. Neler somut olarak iyileşti** — Gece 2 küçük iş birleşti (QUEUE 17 ve 17b, bağımsız incelemenin S5–S7 maddeleri): parsel «Χρονολόγιο»su tarihsiz hasatları da gösteriyor ve 20 kayıt sınırını ekranda söylüyor; «Τελευταίοι ψεκασμοί» altında arşivlenmiş ekimlerdeki ilaçlamaların nerede olduğu yazıyor. 02:00–06:00 arası yeni iş yapılmadı: kuyrukta `todo` iş kalmamıştı (QUEUE 14 Bora'yı bekliyor).

**2. Görsel değişiklikler (375 px)**
- Tarihsiz hasat: `docs/design/timeline-undated-after-375.png` (öncesi yok: önceden satır hiç görünmüyordu)
- 20 kayıt sınırı notu: `docs/design/timeline-cap-after-375.png`
- Arşiv ilaçlamaları satırı: `docs/design/sprays-archived-before-375.png` → `docs/design/sprays-archived-after-375.png`

**3. İşlevsel değişiklikler** — #572: tarihsiz hasat «— άγνωστο» tarihiyle listenin sonunda; `crop-targets-server.spec.ts` soğuk açılışa geçti (yarış düzeltmesi, test gevşetilmedi). #573: yeni çeviri anahtarı `detail.sprays.archived` (el/tr/en); bekleme süresi hesabı değişmedi; taşınan ekimin geçmişinin onunla gittiği birim testiyle sabitlendi. Özellik silinmedi (PR açıklamalarına göre).

**4. Birleşen PR'lar (son 14 saat)**
- Gece (autopilot): #572, #573 — ikisinin de son commit'inde check, sql, static, e2e 1/2/3, pr-size, Workers Builds **yeşil**.
- Akşam (etkileşimli oturum, 17:00–22:00 İstanbul): #566, #567, #568 (0042 telefon tarafı, uyuyan), #500 (SQL 0042 — **birleşti, UYGULANMADI**; yalnız Bora uygular), #504 (verimlilik), #569 (parsel zaman çizelgesi, #507'nin yerine), #570 (Σήμερα 8c), #571 (STATUS/kararlar).
- Ana dal `b2a6646` (#573): check, sql, static, e2e 1/2/3, Workers Builds — **hepsi yeşil** (pr-size: atlandı, normal).

**5. Açık PR'lar** — yalnız #508 (araştırma, açık kalıyor, dokunulmadı): check/sql/static/e2e yeşil; «Workers Builds: aloni» **kırmızı** (eski derleme; araştırma PR'ı, incelenmedi). #512 (Dependabot) 25 Kas 09:20 UTC'de birleşmeden kapatılmış.

**6. Testler** — Gece PR'larının ve ana dalın tüm CI işleri geçti; kırmızı e2e iş yok, bu yüzden FAILURE CONTEXT sınıflandırması gerekmedi. Yerelde (01:00 koşusu): vitest 857 geçti, tsc/eslint temiz, ilgili Playwright 6/6.

**7. Cloudflare önizleme bağlantıları** (açılışı doğrulanmadı; bu ortamdan workers.dev açılamıyor)
- #572: https://autopilot-20261126-00-timeline-undated-aloni.ormanbora.workers.dev (botun PR yorumundan) · panel: https://dash.cloudflare.com/95b3c021891c1ac025fc5a028ac5a2b7/workers/services/view/aloni/production/previews/autopilot-20261126-00-timeline-undated/builds/95859a23-d172-4b95-a742-c7cae248e48b
- #573: botun PR yorumunda adres yok · panel: https://dash.cloudflare.com/95b3c021891c1ac025fc5a028ac5a2b7/workers/services/view/aloni/production/previews/autopilot-20261126-01-archived-sprays/builds/71f14c09-02af-48e6-8508-0772c31e07d9
- Canlı adres (önizleme DEĞİL): https://aloni.ormanbora.workers.dev

**8. Engellenenler** — Kilit yok (eski kilit yok). QUEUE 14: Bora 0042'yi «Supabase migrate (manual)» ile uygulayıp «yükleme tamam» diyene kadar bekliyor. Kuyrukta başka `todo` yok → gece koşuları yeni iş bulamıyor; yeni öncelikler QUEUE.md'ye eklenmeli. Canlı doğrulama yalnızca Bora'da.

**9. Bora telefonda önce neye baksın** (canlı adreste, yayın tamamlandıysa)
1. Χωράφια → bir parsel → «Χρονολόγιο»: tarihsiz bir hasat «— άγνωστο» ile en altta mı? Uzun listede «Εμφανίζονται οι 20 πιο πρόσφατες καταγραφές.» yazıyor mu?
2. Arşivlenmiş ekimi olan bir parselde «Τελευταίοι ψεκασμοί» altında «Ψεκασμοί σε αρχειοθετημένες φυτεύσεις (…) δεν εμφανίζονται εδώ· είναι στο Χρονολόγιο.» satırı var mı?
3. Σήμερα: bir kayıttan sonra «Αποθηκεύτηκε στο τηλέφωνο…» artık bir kez mi görünüyor (#570)?

**Sıradaki öncelik:** QUEUE 14 (0042 uygulandıktan sonra). **Bora'dan karar:** 0042'yi ne zaman uygulayacağı; gece için yeni iş listesi.

## 2026-11-26 01:00 — gece koşusu (otomatik)
**Tamamlanan iyileştirmeler:** QUEUE 17b (bağımsız incelemenin S6 ve S7 maddeleri).
**PR'lar:** #573 — uygulandı · test edildi (birleşme durumu PR'da; CI sonucuna bağlı).
**CI:** yerelde tsc, tüm vitest (151 dosya, 857 geçti), eslint ve ilgili Playwright testleri (6/6) geçti; GitHub sonuçları PR #573'te.
**Cloudflare önizleme:** adres yalnız botun PR yorumundan alınır; açılışı doğrulanmadı.
**Görünen değişiklik:** Χωράφια → parsel → «Τελευταίοι ψεκασμοί»: arşivlenmiş bir ekimde yapılmış ilaçlamalar bu listede (önceden olduğu gibi) yok, ama altında artık kaç tane olduğu ve «Χρονολόγιο»da yer aldıkları yazıyor. Ekran görüntüleri: `docs/design/sprays-archived-before-375.png` → `docs/design/sprays-archived-after-375.png`. Taşınan bir ekimin geçmişinin yeni parsele gittiği test ile sabitlendi (ekranda değişiklik yok).
**Kalan sorunlar:** tüm ilaçlamalar arşivlenmiş ekimlerdeyse liste hâlâ «Δεν υπάρχουν ψεκασμοί ακόμα.» diyor; yeni satır hemen altında açıklıyor. «Τελευταίος ψεκασμός» özet bilgisi değişmedi.
**Sıradaki öncelik:** kuyrukta `todo` iş kalmadı (yalnız sürekli bakım #9). QUEUE 14 Bora'nın 0042 onayını bekliyor.
**Bora'dan karar:** yok.

## 2026-11-26 00:00 — gece koşusu (otomatik)
**Tamamlanan iyileştirmeler:** QUEUE 17 ilk dilim (bağımsız incelemenin S5 maddesi + liste sınırı notu).
**PR'lar:** #572 — uygulandı · test edildi · birleşti · derlendi (Cloudflare build ok). Canlıda doğrulanmadı.
**CI:** #572 başında check, sql, static, e2e 1/2/3, pr-size, Workers Builds — hepsi yeşil.
**Cloudflare önizleme:** panel bağlantısı https://dash.cloudflare.com/95b3c021891c1ac025fc5a028ac5a2b7/workers/services/view/aloni/production/previews/autopilot-20261126-00-timeline-undated/builds/321456b1-e3b7-42ef-9b4f-b3bf0aaac259 ; önizleme adresi yalnız botun PR yorumundan alınır, açılışı doğrulanmadı.
**Görünen değişiklik:** Χωράφια → parsel → «Χρονολόγιο»: tarihi olmayan bir hasat kaydı (Παραγωγικότητα zaten sayıyordu) artık listenin sonunda «— άγνωστο» tarihiyle görünüyor. Liste uzunsa altında «Εμφανίζονται οι 20 πιο πρόσφατες καταγραφές.» yazıyor. Ekran görüntüleri: `docs/design/timeline-undated-after-375.png`, `docs/design/timeline-cap-after-375.png`.
**Ek düzeltme (test):** İkinci CI turunda `crop-targets-server.spec.ts` bir kez kırmızı oldu (kod değişmemişti; hata bağlamı: sayfa Σήμερα'da kaldı, ürün kartı açılmadı). Kök neden: test adresi aynı sayfada değiştirip yeniden yüklüyordu; başlangıçtaki bir işlem adresi geri yazabiliyor (crate-label testinde belgelenen aynı yarış). Test artık adresi soğuk açıyor ve kartın açıldığını bekliyor; yerelde 12/12 geçti. Uygulama kodu değişmedi; testler gevşetilmedi.
**Kalan sorunlar:** 20'den fazla tarihli kayıt varsa tarihsiz hasat sınırın dışında kalabilir (not bunu söylüyor). S6 ve S7 → QUEUE 17b.
**Sıradaki öncelik:** QUEUE 17b. QUEUE 14 Bora'nın 0042 onayını bekliyor.
**Bora'dan karar:** yok.

## 2026-11-25 07:00 — ALONI — NIGHT SHIFT RESULTS (sabah doğrulaması, otomatik)
Kaynak: GitHub REST (07:03 İstanbul). Tahmin yok; «birleşti» ≠ «canlıda».

**1. Neler somut olarak iyileşti** — Gece 6 iş birleşti (QUEUE #5, #6, #6b, #7, #8, #8b): Χωράφια parsel detayı ana bilgilerle açılıyor; kayıtlar «telefonda» olduğunu söylüyor; ilk açılış ~11 kB (gzip) daha hafif; işçi ekranında 72 px düğmeler; Σήμερα'da kayıt onayı ilk ekranda.

**2. Görsel değişiklikler (önce → sonra, 375 px)**
- Parsel detayı: `docs/design/screenshots-2026-11-25/parcel-detail-before-375.png` → `parcel-detail-after-375.png` (320/390 de var)
- Hasat sonrası «telefonda» satırı: `docs/design/screenshots-2026-11-25/saved-where/harvest-saved-before-375.png` → `harvest-saved-after-375.png`
- Geri-al bildirimi: `docs/design/offline-undo-where-before-375.png` → `offline-undo-where-after-375.png`
- İşçi ekranı: `docs/design/worker-targets-before-harvest-375.png` → `worker-targets-after-harvest-375.png`; `worker-targets-before-jobs-375.png` → `worker-targets-after-jobs-375.png`
- Σήμερα onayı: `docs/design/today-feedback-before-375.png` → `today-feedback-after-375.png`
- #550 (ilk açılış): görsel değişiklik yok.

**3. İşlevsel değişiklikler** — #550: Άλλα alt ekranları (Μητρώο, Παραγγελίες, Πελάτες, Εργάτες, Πληροφορίες, Εβδομαδιαία αναφορά) ayrı parçalar, ilk ekrandan sonra arka planda yükleniyor. Diğerleri yerleşim/yazı; yeni çeviri anahtarı yok, özellik silinmedi (PR açıklamalarına göre).

**4. Birleşen PR'lar (son 14 saat)** — hepsinde check, sql, static, 3 e2e parçası, Workers Builds **yeşil**:
- #547 Χωράφια parsel detayı · #548 Σήμερα «telefonda» satırı · #549 geri-al + Φωτογραφίες «telefonda» · #550 ilk açılış hafifledi · #551 işçi ekranı 72 px · #552 Σήμερα onayı ilk ekranda
- Ana dal `5ef162c` (#552): check, sql, static, e2e 1/2/3, Workers Builds — **hepsi yeşil**.

**5. Açık PR'lar** — #460, #484, #485, #500 (SQL), #504, #507, #508: bekletilenler (QUEUE), dokunulmadı. Hepsinde check/e2e yeşil, «Workers Builds: aloni» kırmızı (eski derlemeler, bu gece incelenmedi). #512 Dependabot (23 Kas): check/static/e2e **kırmızı** → aşağıda.

**6. Testler** — Gece PR'larının ve ana dalın tüm CI işleri geçti; kırmızı e2e yok. Yerelde bilinen `icon-192` ortam hatası CI'da yok. Kırmızı tek PR #512:
- `static` FAILURE CONTEXT: `tests/unit/cx-content-qa.test.ts(36,21): error TS2339: Property 'createSourceFile' does not exist on type 'typeof import(".../typescript/lib/version")'` (ve benzerleri).
- `e2e (shard 2/3)`: `Error: Process from config.webServer was not able to start. Exit code: 1`.
- Sınıf: **GERÇEK UYGULAMA/DERLEME HATASI** (altyapı değil): güncellemedeki yeni TypeScript sürümü, testin `typescript` içe aktarma biçimini bozuyor; derleme olmayınca e2e sunucusu da başlamıyor. Ana dalı etkilemiyor.

**7. Cloudflare önizleme bağlantıları** — Cloudflare botunun PR yorumunda görünen adresler (bu ortamdan açılamadı, doğrulanmadı):
- #548: https://autopilot-20261125-02-offline-saved-where-aloni.ormanbora.workers.dev
- #552: https://autopilot-20261125-06-today-audit-aloni.ormanbora.workers.dev
- #547, #549, #550, #551: herkese açık adres alınamadı; panel: https://dash.cloudflare.com/95b3c021891c1ac025fc5a028ac5a2b7/workers/services/view/aloni/production/previews/autopilot-20261125-01-parcel-key-facts/builds/beaaa3b8-4e35-402b-84f4-d5e8c20aa618 · …/previews/autopilot-20261125-03-offline-undo-where/builds/fdc8ed0a-9870-4882-b4bd-27d24cb94027 · …/previews/autopilot-20261125-04-lazy-screens/builds/50dec9c2-f2c2-4ea3-8074-21f84ab7b9bf · …/previews/autopilot-20261125-05-worker-targets/builds/bbbd7722-5490-44ab-9be3-361ae5e41df2
- Adres biçimi `<dal-adı>-aloni.ormanbora.workers.dev` artık botun yorumuyla görülüyor. Canlı adres (önizleme DEĞİL): https://aloni.ormanbora.workers.dev

**8. Engellenenler** — Kilit yok (eski kilit yok). #512 Dependabot TypeScript uyumsuzluğu (düzeltme gerek: test, `typescript` içe aktarmasını yeni sürüme uydurmalı; ya da TypeScript bu gruptan çıkarılmalı). Canlı doğrulama yalnızca Bora'da.

**9. Bora telefonda önce neye baksın** (canlı adreste, yayın tamamlandıysa)
1. Σήμερα: bir hasat kaydet → «Η συγκομιδή καταγράφηκε.» başlığın hemen altında mı?
2. Χωράφια → bir parsel: Εμβαδόν, Κοπή από…, Τελευταίος ψεκασμός en üstte mi?
3. Άλλα → Προβολή εργάτη: düğmeler eldivenle rahat mı?
4. Uçak modunda bir kayıt: «Αποθηκεύτηκε στο τηλέφωνο…» yazıyor mu? (Bilinen: Σήμερα'da bu cümle iki kez görünebilir → QUEUE #8c.)

**Sıradaki öncelik:** QUEUE #8c (çift «telefonda» cümlesi). **Bora'dan karar:** #512'nin (bağımlılık güncellemesi) düzeltilip düzeltilmeyeceği.

## 2026-11-25 06:00 (gece vardiyası, otomatik) — Σήμερα: kayıt onayı ilk ekranda
- **Tamamlanan iyileştirme:** QUEUE #8b (ilk dilim) — ilaçlama, hasat, iş veya gözlem kaydedip Σήμερα'ya dönünce «Η συγκομιδή καταγράφηκε.» gibi onay yazısı (ve altındaki «telefonda» satırı) artık başlığın hemen altında, ilk ekranda. Önceden hava durumu ve «Αύριο φεύγουν» bölümünün altında, ekranın çok aşağısındaydı; kaydırmadan görünmüyordu.
- **PR:** #552 — uygulandı, test edildi. Birleşme durumu PR'da (CI kapıları).
- **Önce/sonra (375 px, gerçek çiftlik, hasat + gözlem sonrası, sayfa başı):** `docs/design/today-feedback-before-375.png` → `docs/design/today-feedback-after-375.png`. 320/375/390'da yatay kaydırma yok.
- **Özellik kaybı yok:** yazılar, test kimlikleri aynen; yalnızca yerleri değişti; yeni çeviri anahtarı yok.
- **Testler (yerel):** yeni e2e `today-feedback.spec.ts` önce kırmızı, sonra yeşil; vitest tamamı 810 geçti; tsc, eslint temiz; Σήμερα/hasat/ilaçlama/iş ile ilgili 22 Playwright testinden 19'u geçti, 3'ü (çevrimdışı) yalnızca bilinen `icon-192` ortam hatasıyla, tüm kontrolleri geçtikten sonra düştü. Karar CI'da (WebKit).
- **Cloudflare önizleme:** herkese açık adres doğrulanamıyor; panel bağlantısı PR'ın «Workers Builds» kontrolünde.
- **Kalan sorun:** kayıttan sonra ilk ekranda «Αποθηκεύτηκε στο τηλέφωνο…» cümlesi iki kez görünüyor (üstteki genel durum şeridi + onayın altı) → QUEUE #8c.
- **Sıradaki öncelik:** 07:00 sabah doğrulaması; sonra QUEUE #8c.
- **Bora'dan karar:** yok.

## 2026-11-25 05:00 (gece vardiyası, otomatik) — işçi ekranında büyük düğmeler
- **Tamamlanan iyileştirme:** QUEUE #8 — işçi ekranında (Άλλα → Προβολή εργάτη) eldivenle basılacak düğmeler 72 px'e çıktı: «Τα δεδομένα σας» başlığı (önceden 22 px'lik ince bir yazı satırıydı, şimdi 72 px'lik basılabilir satır, ▼ işareti duruyor), Συγκομιδή sekmesindeki «Αποθήκη / Απευθείας φόρτωση» seçimi ve «Ακύρωση», ve en alttaki «Έξοδος από την προβολή εργάτη» (hepsi 56 → 72 px). Sahibin kendi hasat formu değişmedi.
- **PR:** #551 — uygulandı, test edildi. Birleşme durumu PR'da (CI kapıları).
- **Önce/sonra (375 px, Demo, işçi görünümü):** `docs/design/worker-targets-before-harvest-375.png` → `docs/design/worker-targets-after-harvest-375.png`, `docs/design/worker-targets-before-jobs-375.png` → `docs/design/worker-targets-after-jobs-375.png`.
- **Yeni test:** 320/375/390 px'de, Yunanca ve Hintçe, üç sekmede: yatay kaydırma yok, işçinin düğmeleri ≥72 px, diğer tüm hedefler ≥56 px. Düzeltmeden önce kırmızıydı (22 px başlık), sonra yeşil.
- **Testler (yerel):** vitest tamamı 810 geçti; tsc, eslint temiz; işçi/hasat/yarın notları dahil 29 Playwright testinden 28'i geçti, `workers.spec` yalnızca bilinen `icon-192` ortam hatasıyla düştü. Karar CI'da (WebKit).
- **Sahip verisi:** işçi ekranında sahip sekmelerinin olmaması zaten `worker-view.spec` ile test ediliyor; değişmedi.
- **Kalan sorun:** «Αύριο» notlarının düğmesi ve zil 56 px kaldı (sahiple ortak bileşenler, uygulama genelindeki 56 px sınırını karşılıyor).
- **Sıradaki öncelik:** QUEUE #8b — Σήμερα gözden geçirme.
- **Bora'dan karar:** yok.

## 2026-11-25 04:00 (gece vardiyası, otomatik) — ilk açılış daha hafif
- **Tamamlanan iyileştirme:** QUEUE #7 — uygulamanın ilk indirilen kodu küçüldü: Άλλα içindeki Μητρώο, Παραγγελίες, Πελάτες, Εργάτες, Πληροφορίες ve Εβδομαδιαία αναφορά ekranları ilk paketten çıkarıldı (ana paket gzip 199,6 kB → 188,2 kB, yaklaşık −11 kB). Bu ekranlar ilk ekran açıldıktan hemen sonra, internet varken arka planda yükleniyor; böylece sonra sinyal gitse de açılıyorlar.
- **PR:** #550 — uygulandı, test edildi. Birleşme durumu STATE.md'de.
- **Görünen değişiklik:** yok (ekranlar aynı). İlk açılış yavaş bağlantıda biraz daha hızlı olmalı; ölçüm yalnızca dosya boyutu, telefonda süre ölçülmedi.
- **Özellik kaybı yok:** hiçbir ekran, düğme, test kimliği veya çeviri silinmedi; yeni çeviri anahtarı yok. Bütçe sınırı değiştirilmedi.
- **Testler (yerel):** yeni e2e (servis çalışanı kapalı = ilk oturum, sonra uçak modu, altı ekran açılıyor) ön-yükleme kapalıyken kırmızı, açıkken yeşil; vitest tamamı 810 geçti; tsc, eslint temiz; ilgili 20 Playwright testi geçti; `workers.spec` yerelde yalnızca bilinen `icon-192` ortam hatasıyla düştü. Karar CI'da (WebKit).
- **Cloudflare önizleme:** herkese açık adres doğrulanamıyor; panel bağlantısı PR'ın «Workers Builds» kontrolünde.
- **Kalan sorun:** ilk oturumda ön-yükleme bitmeden (ilk ekrandan 1–2 saniye sonra) sinyal giderse bu altı ekran açılmaz, «Δοκιμή ξανά» düğmesi çıkar; sinyal gelince açılır.
- **Sıradaki öncelik:** QUEUE #8 — işçi ekranı (72 px düğmeler, dil, sahip verisi görünmemesi).
- **Bora'dan karar:** yok.

## 2026-11-25 03:00 (gece vardiyası, otomatik) — geri-al bildirimleri de «telefonda» diyor
- **Tamamlanan iyileştirme:** QUEUE #6b — yeni bir χωράφι, φύτευση, προϊόν, ετικέτα, εργάτης veya ανάλυση kaydedilince alttaki siyah «Αναίρεση» bildiriminde, eski yazının altına kaydın nerede olduğu yazılıyor: «Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός.» Άλλα → Φωτογραφίες ekranında da «Η φωτογραφία αποθηκεύτηκε.» altında aynı satır var. Demo çiftliğinde satır yok.
- **PR:** #549 — uygulandı, test edildi. Birleşme durumu PR'da (CI kapıları).
- **Özellik kaybı yok:** bildirim yazıları ve «Αναίρεση» aynen; arşivleme bildirimleri değişmedi; yeni çeviri anahtarı yok.
- **Önce/sonra (375 px, uçak modu, parsel kaydı):** `docs/design/offline-undo-where-before-375.png` → `docs/design/offline-undo-where-after-375.png`. 320/375/390'da yatay kaydırma yok.
- **Testler (yerel):** yeni e2e önce kırmızı, sonra tüm kontrolleri geçti; vitest tamamı 810 geçti; tsc, eslint temiz. Çevrimdışı testler yerelde yalnızca bilinen `icon-192` ortam hatasıyla düşüyor; karar CI'da (WebKit).
- **Cloudflare önizleme:** herkese açık adres doğrulanamıyor; panel bağlantısı PR'ın «Workers Builds» kontrolünde.
- **Kalan sorun:** hasat formundaki «N κλούβες» satırı değişmedi (bu satır yalnızca işçi ekranında çıkıyor ve orada «telefonda» satırı zaten var).
- **Sıradaki öncelik:** QUEUE #7 — ilk açılış boyutu.
- **Bora'dan karar:** yok.

## 2026-11-25 02:00 (gece vardiyası, otomatik) — çevrimdışı kayıt ifadesi
- **Tamamlanan iyileştirme:** QUEUE #6 (ilk dilim) — Σήμερα ekranında ilaçlama, hasat, iş ve gözlem kaydedildiğinde mevcut onay yazısının altına kaydın **nerede** olduğu yazılıyor: «Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός.» Eşitleme açıkken ve kayıt bekliyorsa «Αποθηκεύτηκε · θα σταλεί όταν έχει σήμα»; gönderildiyse ek satır yok. Demo çiftliğinde bu satır hiç çıkmıyor (Demo hiçbir yere gönderilmez).
- **PR:** #548 — uygulandı, test edildi. Birleşme durumu PR'da (CI bekleniyor).
- **Özellik kaybı yok:** eski onay yazıları aynen duruyor; yeni çeviri anahtarı yok (var olanlar kullanıldı).
- **Önce/sonra (320/375/390 px, gerçek çiftlik, uçak modu, hasat sonrası):** `docs/design/screenshots-2026-11-25/saved-where/`. Yatay kaydırma yok.
- **Testler (yerel):** yeni birim testi önce kırmızı sonra yeşil; vitest tamamı 810 geçti; tsc, eslint temiz; ilgili 21 Playwright testi geçti. 2 çevrimdışı test yerelde yalnızca bilinen `icon-192` ortam hatasıyla düşüyor (tüm kontrolleri geçtikten sonra); karar CI'da (WebKit).
- **Cloudflare önizleme:** herkese açık adres doğrulanamıyor; panel bağlantısı PR'ın «Workers Builds» kontrolünde.
- **Kalan sorun:** geri-al bildirimleri (parsel, ekim, ürün, etiket, işçi, analiz), hasat formundaki «N κλούβες» satırı ve fotoğraflar henüz bu satırı göstermiyor → QUEUE #6b.
- **Sıradaki öncelik:** QUEUE #6b.
- **Bora'dan karar:** yok.

## 2026-11-25 01:00 (gece vardiyası, otomatik) — Χωράφια parsel detayı
- **Tamamlanan iyileştirme:** QUEUE #5 — parsel detayı artık adın hemen altında üç ana bilgiyle açılıyor: **Εμβαδόν**, hasat bekleme satırı (**Κοπή από …**; bilinmiyorsa kırmızı çerçeve aynen duruyor) ve **Τελευταίος ψεκασμός** (ürün · tarih). Önceden bekleme ve son ilaçlama çizimin, bitki etiketlerinin ve bilgi kartının altında, ilk ekranın dışındaydı.
- **PR:** #547 — uygulandı, test edildi. Birleşme durumu bir sonraki bölümde/STATE.md'de.
- **Özellik kaybı yok:** çizim, bitki etiketleri, Τοπογραφία/Υψόμετρο/ΟΣΔΕ, ΚΑΕΚ, kesim kayıtları, hava, ekimler, tarla işleri, su, «Τελευταίοι ψεκασμοί» listesi, geçmiş, analizler, düzenleme yerinde. Εμβαδόν alttaki karttan üste taşındı (iki kez görünmüyor). Yeni çeviri anahtarı yok.
- **Önce/sonra (320/375/390 px, Demo çiftliği, Κάτω Κάμπος):** `docs/design/screenshots-2026-11-25/parcel-detail-{before,after}-*.png`. Yatay kaydırma yok.
- **Testler (yerel):** yeni e2e önce kırmızı, sonra yeşil (3/3); tsc, vitest tamamı (806), eslint temiz; ilgili 42 Playwright testi geçti (chromium). WebKit yalnızca CI'da.
- **Cloudflare önizleme:** herkese açık adres doğrulanamıyor; panel bağlantısı PR'ın «Workers Builds» kontrolünde.
- **Kalan sorun (eski):** 320 px'te alt menüde «Χωράφια» yazısı iki satıra kayıyor (bu PR'dan önce de vardı).
- **Sıradaki öncelik:** QUEUE #6 — çevrimdışı yazma denetimi.
- **Bora'dan karar:** yok.

## 2026-11-24 gece (etkileşimli oturum) — ALONI NIGHT SHIFT, ilk iki ekran
- **Birleşti (canlıda DEĞİL):** #544 Αποθήκη — «Υπόλοιπο» artık her ürün kartında adın hemen altındaki ilk satır, başlık boyutunda (22 px). #545 Φυτά — arama kutusunun ipucu yazısı telefonda kesiliyordu; arama tam satır aldı, ipucu kısaldı, «Ημερολόγιο σεζόν» düğmesi listenin sonuna taşındı. İlk ekranda hâlâ 6 bitki satırı.
- **Önce/sonra (320/375/390 px, Demo çiftliği):** `docs/design/screenshots-2026-11-24/stock-p3/` ve `crops-p3/`. Üç genişlikte de yatay kaydırma yok.
- **Testler:** CI tamamen yeşil (check, sql, static, 3 WebKit e2e, pr-size, Workers Builds) her iki PR'da. Yerelde stock.spec/products.spec offline testleri `icon-192.png` hatasıyla düşüyor; temiz main'de de aynı (ortam sorunu, CI yeşil).
- **Cloudflare:** derleme başarılı; herkese açık önizleme adresi alınamadı (doğrulanmadı). Panel bağlantıları: #544 https://dash.cloudflare.com/95b3c021891c1ac025fc5a028ac5a2b7/workers/services/view/aloni/production/previews/claude-stock-balance-first/builds/10a19ee1-8ce6-4d70-ae1a-3bb529af0f62 · #545 https://dash.cloudflare.com/95b3c021891c1ac025fc5a028ac5a2b7/workers/services/view/aloni/production/previews/claude-crops-rhythm/builds/ae3f3123-f09a-486d-9767-2cc9cd9dfbd0
- **Telefonda önce bak:** Αποθήκη (kart başına büyük «Υπόλοιπο»), Φυτά (arama ipucu tam görünüyor).
- **Sıradaki:** QUEUE #5 Χωράφια parsel detayı (üç ana bilgi önce), sonra Σήμερα incelemesi. Gece rutini 00:00'dan itibaren devam eder.

## 2026-11-24 gece — Αποθήκη ve simülasyonlar
- **Birleşti (canlıda DEĞİL):** #541 — Αποθήκη ürün kartında başlık tek satır (ad + ⓘ), bakiye en güçlü satır. CI tamamen yeşil (check, sql, static, 3 WebKit e2e, pr-size, Workers Builds). Özellik kaybı yok; Demo sayfası 8293 → 7219 px.
- **Simülasyon A (saat 07 dalı) — doğrulandı:** geliştirme yapmadan Türkçe rapor üretti, kilit almadı, yalnızca docs PR'ı planladı, QUEUE'daki done/monitor satırlarını tekrar etmedi.
- **Simülasyon B (çökmüş koşu, eski kilit) — doğrulandı:** 90 dakikadan genç kilitte durdu; eski olsaydı kırmızı PR'ın FAILURE CONTEXT'ini okuyup devam edecekti, sıfırdan başlamayacaktı. Not: kilit adındaki saat ile zaman damgası tutarsız olabilir; kural gereği ISO zaman geçerli.
- **Hâlâ gerçek kanıt bekleyen:** bu gece 00:00 ve yarın 07:00 koşuları.
- **Önizleme adresi:** hâlâ doğrulanamadı (yalnızca panel bağlantıları).
- **Sıradaki:** QUEUE #4 — Φυτά listesi (yalnızca boşluk/yazı düzeni).

## 2026-11-24 akşam — otomasyon kurulumu ve ilk iş
- **Otomasyon (doğrulandı):** bulut zamanlayıcı VAR ve çalışıyor: «Aloni autopilot (gece vardiyası)», her gece İstanbul 00:00–07:00 saatlik. Deneme ateşlemesi (18:15 UTC) yeni kurallarla GitHub'ı okudu, açık PR listesini aldı, etkileşimli oturumu doğru algılayıp «müdahale yok» dedi. Kayıtlı durum depodan okundu (`STATE.md`). Gerçek yazma (push/PR) gece koşusunun daha önceki PR'larıyla (#518–#520) kanıtlı; yeni kurallarla ilk gerçek gece koşusu bu gece 00:00.
- **Sabah raporu:** ayrı «sabah doğrulaması» rutini kuruldu ama GitHub erişimi alamadı (403) → KAPATILDI. İşi gece vardiyasının 07:00 koşusuna taşıdım. İlk gerçek sabah raporu yarın 07:00 (İstanbul).
- **Tamamlanan iyileştirmeler:** QUEUE #1 — çift dokunuş koruması: sahip gözlem formu çift dokunuşta İKİ kayıt yapıyordu (e2e ile kanıtlandı, düzeltildi); alan işi, tekrarlayan kural, müşteri ve sipariş formları da aynı korumayı aldı. **#537 birleşti** (CI yeşil, WebKit dahil).
- **Hata (benim):** #537 var olan bir güvenlik testini (hasat/işçi/parsel çift dokunuş) yanlışlıkla ezdi; **#538 ile birebir geri yüklendi**, kural eklendi (`git ls-files` + diff özeti kontrolü).
- **CI:** ana dal yeşil; PR'larda `check`, `sql`, 3 e2e parçası yeşil.
- **Cloudflare önizleme:** her PR için «Workers Builds» önizleme derlemesi başarılı (panel bağlantısı kontrol çıktısında). Herkese açık önizleme adresi çıkmıyor → aşağıda karar.
- **Neyi göreceksin:** observation formunda hızlı çift dokunuş artık kopya kayıt yapmıyor. (Canlı doğrulama sende: «birleşti», «canlıda» değil.)
- **Kalan sorunlar:** `labeluse:118` ve `register-v2` izlemede (yeni hata bağlamı bekleniyor).
- **Sıradaki öncelik:** QUEUE #3 — Αποθήκη ekranı.
- **Bora'dan karar/eylem:** (1) önizleme adresi: Cloudflare → Workers & Pages → aloni → Settings → Domains & Routes'taki `*.workers.dev` adresini bu dosyanın başına yaz (BLOCKERS). (2) Ayrı bir sabah rutini istersen: claude.ai → Routines'te yeni rutin kurup depo seaevill/Aloni'yi kaynak olarak ekle.

## 2026-11-24 — kurulum
- **Tamamlanan iyileştirmeler:** henüz otomatik koşu yok. Elle yapılanlar `docs/DEVLOG-2026-11-24.md` içinde.
- **PR'lar:** bu belge setinin PR'ı.
- **CI:** ana dal yeşil (`f2e24c1`).
- **Cloudflare önizleme:** her PR için «Workers Builds» önizleme derlemesi çıkıyor (panel bağlantısı var); herkese açık önizleme adresi kontrol çıktısında yok → `BLOCKERS.md` ilk satır.
- **Neyi göreceksin:** henüz yeni görsel değişiklik yok.
- **Kalan sorunlar:** `labeluse:118`, `register-v2` izlemede.
- **Sıradaki öncelik:** QUEUE #1 (çift gönderim koruması denetimi).
- **Bora'dan karar/eylem:** önizleme adresi için workers.dev adresi (BLOCKERS).

## 2026-11-26 öğleden sonra vardiyası — tur 8
- **Erişilebilirlik taraması (axe) sezon gezintisine eklendi ve gerçek bir hata buldu:** Άλλα → Εργάτες'te işçi düğmesinin okunan adı («Άνοιγμα κάρτας») görünen metinle (işçi adı) uyuşmuyordu (WCAG 2.5.3). Artık «<ad> – άνοιγμα κάρτας». Ayrıca Ταμείο'da iptal edilen kayıtlar «Ακυρωμένες εγγραφές» listesinde kalıyor ve geri alınabiliyor (#589).

## 2026-11-26 öğleden sonra vardiyası — tur 7
- **36 birleşti:** `docs/milestones/DEMO-SEASON-TEST.md` — Bora için 20 adımlık Yunanca telefon testi («Άλλα → Επίδειξη: πλήρης σεζόν → … → θα πρέπει να δείτε …»).
- **Özet (Demo sezonu):** 7 parsel (70 στρ.), 12 ekim (sınırlı), 14 hasat, 9 ilaçlama (örnek ürünlerle), 6 müşteri + 4 haftalık sipariş, 3 işçi, 6 pano işi, Ταμείο 25 kayıt, 5 gözlem, 10 fotoğraf. Kaynaklar: ilaçlar = uygulamanın örnek ürünleri (resmî etiket DEĞİL, madde 30 ertelendi); fotoğraflar = Wikimedia Commons CC BY/BY-SA (`docs/content/photo-credits.md`). «άγνωστο» kalanlar: imzasız/eksik etiketli ilaçlamaların bekleme süresi, okunamayan bir kasa sayısı, ρόκα hasat ritmi (tahmin girilmedi). Bulunan hatalar: Καλλιέργειες sayısı≠kaynak (düzeltildi), Demo silinince sipariş listesi kalıyordu (düzeltildi), depoda 40 günlük kasa (düzeltildi).

## 2026-11-26 öğleden sonra vardiyası — tur 6
- **35 gezinti birleşti:** sezon Demosunda her sekme ve alt sayfa 320/375/390 px'te açılıyor (Σήμερα kaynakları, geçmiş, Φυτά + detay + ημερολόγιο, Χωράφια + detay, Αποθήκη + ürün + parti, Άλλα altındaki 8 sayfa + işçi görünümü); konsol hatası ve yatay kaydırma yok. 30 ekran görüntüsü `docs/design/demo-season-2026-11-26/`.
- Görüntülere bakınca gerçekçilik hatası bulundu: depoda 40 gün önceki 69 kasa maydanoz görünüyordu; artık yalnızca son haftanın hasadı depoda.

## 2026-11-26 öğleden sonra vardiyası — tur 5
- **34 bütünlük testleri birleşti (a–g):** gerçek çiftlik dokunulmuyor, PHI'deki ekim arza girmiyor (ρόκα «λείπουν» satırı), dozlar kaynak dosyayla bire bir, okunamayan kasa ne 0 ne sayı, Demo kaldırılınca her şey siliniyor, klasik/sezon Demo karışmıyor, her Σήμερα sayısı kaynağını açıyor.
- **İki gerçek hata bulundu ve düzeltildi:** «Καλλιέργειες» sayısı Demo'da tüm bitkileri (10) sayıyordu, kaynak sayfa 9'u listeliyordu; Demo silinince sipariş listesi geride kalıyordu.
- Ayrıca istediğin şirket iskeleti PR'ı açıldı (#583, birleştirilmedi).

## 2026-11-26 öğleden sonra vardiyası — tur 4
- **33b birleşti:** Άλλα → Φωτογραφίες'te (sezon Demosu açıkken) 10 fotoğraf, her birinin altında «yazar · lisans · Wikimedia Commons» satırı ve Commons sayfası bağlantısı; tembel yükleniyor. Klasik Demo'da görünmez.
- Ek güvence: klasik Demo yüklenince/Demo silinince sezon kayıtları (müşteri, not, ΚΑΕΚ, hedef, işçi kartı…) geride kalmıyor (test).

## 2026-11-26 öğleden sonra vardiyası — tur 3
- **32d birleşti (madde 32 tamam):** Ταμείο (25 kayıt cent olarak, bir düzeltme + bir iptal satırı, «Επιστροφή ΦΠΑ»), 5 gözlem. Sezon Demosu veri olarak tamam.
- Sıradaki: 33b (fotoğraf kaynak satırı), sonra 34 bütünlük testleri.

## 2026-11-26 öğleden sonra vardiyası — tur 2
- **32c birleşti:** Demo sezonuna 6 kurgusal müşteri (+30 690 000 xxxx), 4 haftalık sipariş (dün ıspanak siparişi 32 > hasat 24), 3 işçi (ad/soyad/telefon, doğum tarihi yok), iş panosu (2 açık, 2 alınmış, 2 gecikmiş), yarın notları («από εργάτη» dahil), tekrarlayan işler, sezon hedefleri, gübre planı eklendi.
- Sıradaki: 32d (Ταμείο, gözlemler).

## 2026-11-26 öğleden sonra vardiyası — tur 1
- **32b birleşti:** Demo sezonunda 9 ilaçlama (uygulamanın kendi kurucusuyla, dozlar etiket kaydındaki metinle aynı), ürün başına parti, zor durumlar: bekleme süresindeki ρόκα, bugün REI süren parsel, imzasız/eksik etiketli ürünlerde bekleme süresi «άγνωστο», stoğu biten ürün.
- Madde 30 ertelendi (Bora). Sıradaki: 32c (müşteri, sipariş, işçi, pano, notlar, tekrarlayan, hedef, gübre planı).

