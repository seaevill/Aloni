# Koltuk 6a: Şirket çalışanları, geliştirme ekibi (aloni-gelistirme)

Çalıştığım sürüm: `f5493b6` (origin/main, 13 Aralık 2026). Salt okur; hiçbir şey yazmadım, açmadım. WebKit (iPhone motoru) bu ortamda yok: iPhone'a dair her şey TAHMİN ya da BİLİNMEYEN diye işaretli. Etiketler: **KANIT** (komut/dosya/sayı), **TAHMİN**, **BİLİNMEYEN**.

## En önemli 5 bulgu

1. **En büyük pazar riski kod değil, kapalı anahtar.** Senkron, giriş ve iki telefon özelliği yalnız `VITE_LIVE=true` yapılırsa açılıyor (`app/src/config.ts:22`). Sunucu tarafında üretim 0041'de (`app/src/settings/readiness.ts:6`), depoda 0042 var, 0043 (**işçi arşivlenince erişimi kapatma, güvenlik**, #922) ve 0044 (**iki telefon aynı kaydı değiştirince biri sessizce kayboluyor**, #973) 1-2 Aralık'tan beri açık PR olarak Bora'yı bekliyor (KANIT: `gh api pulls`). İki telefonla gerçek çiftlikte açmadan önce bu ikisi yüklenmeli. Canlı sistem hiç bir gerçek hesapla denenmedi (BİLİNMEYEN: iPhone'da gerçek ağ).
2. **Bizi yavaşlatan şey kod yazma hızı değil; Bora'ya bağlı kuyruk.** 384 işin 290'ı bitti, 39'u «bora-bekliyor», 148 satır «bekleyen_kararlar» var (10'u sözlük onayı, 20'si SQL, 9'u ziraat mühendisi). Önizleme sınırı 3, açık önizleme 7: bu yüzden 12-13 Aralık'ta takım hiç iş alamadı (son yönetici raporu: «alınabilecek onaylı iş yok»).
3. **Çıktı hızı 1 Aralık'ta 80 iş PR'ı/gün, 11 Aralık'ta 11, 13 Aralık'ta 1.** (KANIT: depodan sayıldı, kayıt PR'ları hariç.) Düşüşün nedeni ekip gücü değil: `erteleme_op10` ile büyük işlerin bekletilmesi + önizleme sınırı + Bora kararları.
4. **Test kararlılığı vergisi.** 34 `q-*` işinin çoğu aralıklı düşen WebKit testi (q-2 … q-3e); 9 «probe, do not merge» PR'ı; ana dalda son 288 CI koşusunun 19'u (%6,6) kırmızı, 24'ü iptal. Şu an incelediğim ana dal `f5493b6` bile yalnız-belge commit'inde e2e shard 2/3'te kırmızı (KANIT: check-runs). Her ana dal kırmızısı 17-20 dk'lık bir döngüyü yeniden yaktırıyor.
5. **Birleşen PR'ların %35'i «kayıt» PR'ı** (202/573, KANIT, 28 Kasım–13 Aralık). Her 3 saatte bir «bir şey yapılmadı» raporu için tam bir PR + bekçi + CI döngüsü. Bu, depoyu gürültülü yapıyor ve ortak dosyalarda (durum.json 6308 satır, defter.md 350 satır) birleştirme yarışına yol açıyor.

---

## 1. Ürün: pazara çıkmadan önce teknik borçlar ve riskli yerler

Genel izlenim (KANIT): kod tabanı beklenenden temiz. Dosyalar küçük (en büyük `app/src/ui/WorkerApp.tsx` 321 satır), sayı biçimleme tek yerden (`app/src/i18n/format.ts`), doz yuvarlama/varsayılan lint ile korunuyor (`CODING_STANDARDS.md`, `eslint/`), 399 e2e + 261 birim test dosyası. Aşağıdakiler «bozuk» değil, «açılmadan önce bakılmalı».

| # | Alan | Bulgu | Yer | Etiket |
|---|---|---|---|---|
| a | Senkron / iki telefon | Aynı kaydı iki telefon değiştirirse sonraki yazma kazanıyor, kaybolan değer ekranda söylenmiyor (düzeltme 0044 + #975/#979 telefon tarafı, hepsi açık). TECH-SPEC «kaybolan değer audit_log'a gider» diyor ama master data dışında (hasat, ilaçlama) telefon-telefon çakışması ev-38'e kadar sessizdi. | `docs/plan/TECH-SPEC.md:149`, PR #973, #975, #979 | KANIT |
| b | Senkron | «Takıldı» sayacı (`heldRuns`) yalnız bellekte; uygulama yeniden başlayınca sayım sıfırlanır. Gerçek sorun değil ama «kayıt neden gitmedi» destek vakası olur. | `app/src/sync/engine.ts:74` | KANIT |
| c | Senkron | Çekme döngüsü en çok 1000 sayfa × 500 satır; tek seferde 500 bin satırdan büyük bir sıfırlama sessizce yarım kalır. Tek çiftlik için fazlasıyla yeter ama pilotta (5–10 çiftlik) 1 yıllık hasat verisiyle bir çiftlik bu sınıra yaklaşırsa kimse bilmez. Ölçülmedi. | `engine.ts:131-135` | BİLİNMEYEN (kullanım hacmi) |
| d | Okuma reddi / işçi | Reddedilen kaydın nedeni yalnız 10 tablo ve 7 desen için sade Türkçe/Yunanca çevriliyor; gerisi «bilinmiyor» + ham sunucu metni. Yeni bir kısıtlayıcı SQL gelince (0043/0044) bu tablo geride kalır. | `app/src/sync/rejection.ts:4-17` | KANIT |
| e | Çevrimdışı / iOS | Kalıcı depolama istemi var (`navigator.storage.persist`, `app/src/db/index.ts:58-60`), güncelleme `prompt` kipinde (`vite.config.ts:30`). iPhone'un 7 gün kullanılmayan siteyi silme kuralı ana ekrana eklenmiş PWA'da geçerli mi, yedeklemeden önce kullanıcı bunu fark eder mi: iPhone'da kanıtlanmadı. | `docs/measurement/cihaz-testi/` | TAHMİN / BİLİNMEYEN |
| f | Hazırlık sihirbazı | `EXPECTED_MIGRATION = '0041'` ama depoda 0042; telefonu 0042'ye dayandıran PR aynı PR'da bunu yükseltmek zorunda (perf belgesi bunu söylüyor). Unutulursa sihirbaz yanlış «hazır» der. | `readiness.ts:6`, `docs/perf/live-rehearsal-2026-11-21.md` | KANIT |
| g | Veri modeli | Aynı sipariş Κλούβες'te de Aloni'de de yazılabiliyor; iki kez sayılma riski «Bora'nın cevabı» bekliyor (K2 kararı; hata-86 sadece «από Κλούβες» işareti koyuyor, birleştirmiyor). Yarım kasa hasatta modellenmemiş (dt-10). | `docs/measurement/SKOR.md`, `bekleyen_kararlar` | KANIT |
| h | Veri modeli | Yerel veritabanı şeması 12 sürüm (`app/src/db/schema.ts:76`); her yeni tablo iki yerde (Dexie + SQL + `phone-columns.json`) elle eşleniyor; ev-32'de `bbch`/`prescription_no` sözleşme dosyasında eksik kalmıştı. Otomatik karşılaştırma yok. | `supabase/tests/phone-columns.json` | KANIT |
| i | Performans | İlk yükleme `index` ≈150 KB gzip, bütçe ≤167 KB; yavaş 3G'de ilk ekran 5,8 sn (21 Kasım ölçümü, o zamandan beri 70+ ekran işi geldi, yeniden ölçülmedi). `maplibre-gl` 283 KB (harita açılınca) çevrimdışı kopyada. | `docs/perf/first-open-2026-11-21.md` | KANIT (eski) / BİLİNMEYEN (bugün) |
| j | Bağımlılıklar | `preact 10→11`, `maplibre 5→6`, `typescript 5→7` büyük sürüm PR'ları 7 Aralık'tan beri açık; kimse bakmıyor. Bunları pazar öncesi kararlı sürümde dondurmak ya da bilinçli kapatmak gerek. | PR #1187-#1189 | KANIT |
| k | Lint ağı | `CODING_STANDARDS.md` açıkça yazıyor: 33 kaçış denemesi hâlâ yakalanmıyor (metin bir değişkende saklanıp sonradan çizilirse, dolaylı sayı varsayılanı vs.). Güvenlik kuralı 1-2 için asıl koruma tür sistemi + test; lint tek başına «garanti» değil. | `CODING_STANDARDS.md:46-51` | KANIT |
| l | İlk çiftçi deneyimi | Başarı ölçüleri hiç ölçülmedi: işlem süresi ve «doğru kayıt oranı» BİLİNMEYEN (SKOR.md). Σήμερα'da «bugün kaç kasa kes» ilk bakışta yok (ar-1a önizlemede bekliyor). | `docs/measurement/SKOR.md` | KANIT |

Pazar öncesi **düzeltilmesi şart** olanlar (benim sıralamam): (a) ve 0043 yüklenmesi, (f), (g) için Bora kararı, (j) için bilinçli karar, (l) için Bora'nın kronometreli ilk turu. Gerisi pilotta izlenebilir.

## 2. Arayüz ve özellik geliştirmesini nasıl yürütürüz

KANIT: tasarım planı (`docs/design/v2/PLAN.md`) var, dv-* 41 iş, 11'i birleşti, 28 ertelendi, 7 önizleme açık. Ortak bileşen işi büyük ölçüde yapılmış (DetailSheet, ReiLines, bir «+» kuralı). Önerim:

1. **Önce dondurma, sonra cila.** Bora'nın 15 Aralık–5 Ocak dondurması ilaçlama kaydı/yedek/hata dışındakini bekletiyor (`YONETICI.md` «Freeze»). Pazara çıkış için «yeni özellik» değil, «ilk 10 dakika» (kurulum, Demo turu, ilk ilaçlama kaydı) cilalanmalı. Büyük ekran yeniden kurulumları (dv-35/36/37) dondurma bitene dek açılmasın.
2. **Parçalama kuralı:** bir ekran = bir PR, ekran başına «önce/sonra» 375 px resmi (zaten böyle). Yeni: ekran yüksekliği bütçesi (`screen-heights.json`) PR'a otomatik not düşsün; bugün Chromium/WebKit ayrı girişler elle güncelleniyor (ev-48, hata-7 dersleri).
3. **Ortak bileşen sırası** (TAHMİN, mevcut koda göre): (1) boş durum/«bilinmiyor» satırı (güvenlik rengi + simge + metin tek bileşen), (2) dokunma satırı (72 px işçi / 44 px sahip), (3) form kabuğu (kaydet/geri/odak), (4) sayı/miktar alanı (Yunanca virgül). Hepsi `ReiLines` gibi «iki ekran aynı satırı çizer» örüntüsüne dönsün.
4. **Test piramidi:** davranış kuralları birim testte (saf fonksiyon, `reiToday` gibi; hızlı, kararlı), e2e yalnız «kullanıcı yolu» için. Defterdeki düşen testlerin neredeyse tamamı e2e'de zamanlama (sayfa daha yüklenmeden okuma, kutu boş). Kural: yeni e2e spec «hazır işareti» (`data-*-ready`) bekler, `waitForTimeout` yok.
5. **WebKit gerçeği:** CI WebKit'te koşuyor ama yerelde yalnız Chromium var; ölçüm testlerinde WebKit değeri CI günlüğünden alınıyor (defter 2026-12-01). iPhone'da gerçek cihaz turu (cihaz-testi klasörü hazır) yapılmadan «tamam» denmemeli. **BİLİNMEYEN:** gerçek iPhone'da klavye, güvenli alan, ana ekran kısayolu davranışı.
6. **Ölçüm:** `docs/measurement/SCOREBOARD.md` var; yeni tek ek: Bora'nın kronometreli 3 görev (hasat kaydı, siparişi ekle, ilaçlama başlat) haftalık, sonuç tabloya girsin. Hedef sayıyı Bora koyar (ben koymuyorum).

## 3. Süreç: bizi yavaşlatanlar, neyi tutmalı, neyi değiştirmeli

| Kural/uygulama | Kanıt | Değerli mi? | Öneri |
|---|---|---|---|
| **Önizleme sınırı 3** (`YONETICI.md` «Preview») | Açık [Önizleme] 7; 12-13 Aralık takım boşta; hata-166 gibi küçük düzeltme bile bekliyor (`bekleyen_kararlar` son satırlar) | Fikir değerli (Bora her ekranı görsün). Sınır ise darboğaz | Küçük hata düzeltmelerini (`hata-*`) «gosterim:false» yap, önce/sonra resmi PR'da kalsın. Önizlemeleri Bora **toplu** (haftada 1 kez, tek sayfada 7 resim) onaylasın; sınırı 3'te tut ama aşırı birikimi Bora'ya akşam listesinde değil sabah tek mesajda hatırlat |
| **Bora'yı bekleyen kararlar** | 148 satır, 39 «bora-bekliyor»; #922 12 gündür açık | **En pahalı kalem** | Haftalık «5 karar» sayfası: her karar tek cümle, iki seçenek, öneri. 10 sözlük sorusu için Yunanca bilen birine toplu gönderilsin (BORA'nın kararı) |
| **SQL'lerin tek tek gitmesi** («birer birer») | 0043 (#922) ve 0044 (#973) birbirine bağlı, #973 «blocked on #922» | Numara çakışmasını önlüyor, değerli | Bağlı SQL'leri **tek paket, tek onay** olarak Bora'ya sun (0043+0044+varsa sonraki, tek «Supabase migrate (manual)» koşusu), ama ayrı dosyalar kalsın |
| **Ara sıra düşen testler** | 34 q-* işi, 9 probe PR'ı, ana dal %6,6 kırmızı | İzleme değerli; harcanan emek pahalı | «3 vuruş kuralı»: bir spec 30 günde 3 kez düşerse otomatik karantina işi; kök neden kanıtlanamıyorsa (q-2m, q-2t, q-3a, q-3b gibi «NEDEN KANITLANMADI») testi daha belirleyici hale getir ya da birim teste indir, günlerce izleme yok |
| **Ortak node_modules / ortak 4173 portu** | Defter 2026-12-01: başka çalışma ağacının derlemesi sahte yeşil/kırmızı verdi; q-4 ile port yoldan türetildi | Düzeltildi (q-4) | Değişiklik gerekmez; ortak node_modules için `npm ci` hash kontrolü eklenebilir (TAHMİN: faydası küçük) |
| **Merge-ref yarışı** (durum.json/defter.md her PR'da) | Defter 2026-12-03: «ortak kuyruk dosyalarına yazan PR'ları seri birleştir: biri girince diğerleri dirty olur» | Sorun gerçek | Ders ve kayıtları **iş PR'ına değil**, tek günlük kayıt PR'ına koy (zaten öyle yapılıyor); durum.json'u (6308 satır) arşive böl: `biten` ve `tamam` işleri `durum-arsiv.json`'a taşı, canlı dosya <500 satır olsun |
| **Kayıt PR'ı her koşuda** | 202 kayıt PR'ı / 573 birleşen | Ancak bir şey değiştiyse değerli | Hiçbir şey olmadıysa **PR açma**, REPORT.md'yi atla (ya da tek satırlık dosyaya yaz); kaydı yalnız durum değişince yap. Bekçiyi bu PR'lar için «mekanik kontrol» olarak betiğe çevir |
| **450 satır sınırı** (`kurallar.md` madde 1) | PR medyanı 20 dk, p90 72 dk birleşme (KANIT) | Değerli: küçük PR hızlı gidiyor | Tut. İstisna: üretilmiş/fixture dosyaları zaten sayılmıyor (`pr-size.sh`, defter 2026-11-28); sayı GitHub'dan değil betikten okunsun |
| **İki düzeltme hakkı** (`deneme` ≤ 2) | 121 iş 1 kez, 8 iş 2 kez, 4 iş 3 kez, 1 iş 4 kez denendi; 3 iş «engelli» | Fren olarak değerli | Tut, ama ikinci başarısızlıkta «engelli + soru» yerine önce **kök neden notu** (ne denendi, ne kanıtlandı) zorunlu olsun; q-3a, q-3b bu yüzden uzadı |
| **Bekçi RED oranı** | 5 Aralık'tan beri 28 bekçi kararı, 25 PR: 27 ONAY, 1 RED (yalnız yorum olarak yazılanlar; RED turları başka yerde kaydedilmiş olabilir) | Bekçi gerçek hata yakalıyor (defter: hata-2, ev-32, ev-7) | Tut. RED sayısını SCOREBOARD'a ekle ki değerini ölçelim (BİLİNMEYEN: toplam) |
| **Haftada bir denetim, günde bir tasarım incelemesi** | Defterde «denetim» maddeleri hâlâ onay bekliyor (2026-11-30 kural adayları) | Fikir değerli | Bora'nın cevabı gelmeden defter şişiyor (350 satır); onay kuyruğuna tarihli son kullanma ekle |

Ekibin kendi hataları (defterden, KANIT):
- **Zaten yapılmış işi yeniden yapmaya girişmek**: is-3, is-5, q-31, dv-2 (yedi parçadan beşi main'de vardı). Her işe «kalan boşluk ne?» ölçümüyle başlamak ders oldu.
- **Tarih/saat bombaları**: orders-per-farm testi gerçek saate bağlıydı, gün değişince main kırmızı (2026-11-28); `slice(0,10)` Atina gününü yanlış verdi (hata-8, 2026-12-01).
- **Çözüm gizleyen çözüm**: hata-2'de «örtüşürse gizle» çözümü testleri kırdı; ev-1'de aynı karar iki yerde ayrı verildi.
- **Tahmini kök neden sanmak**: «44 koşuluk geç geri» tahmini hata-109'da (sağ kol notu) yanlış çıktı; q-2 testi birkaç kez «neden kanıtlanamadı» diye kapandı.
- **Ana kontrolü dal değiştirmek** tüm çalışma ağacı ajanlarını durdurdu (2026-12-01); 12 Aralık kaydı unutuldu, kararlar bir gün dosyaya girmedi (2026-12-13).
- **Ölçümü Chromium'da yapıp WebKit'e taşımak**: ev-13, ev-48, dv-1'de WebKit farklı çıktı; yerel yeşil ≠ CI yeşil.

## 4. «Başarı çukuru» önerileri (ajanların hata yapmasını zorlaştırmak)

Zaten var (KANIT): R01–R08 yuvarlama yasağı, D05 sayı varsayılanı yasağı, U01/U02 JSX metin, K01–K04 saf rules-core, `no-direct-dexie-write`, `no-global`, ekran yüksekliği bütçesi, token/kontrast korumaları (ev-9/10/11), 72 px işçi kuralı (ev-12). Eksik olanlar:

1. **`athensDayOfInstant` zorunluluğu**: `slice(0, 10)` ile tarih kesmeyi yasaklayan lint (hata-8 «kaynak koruması» olarak yapıldı ama genel lint kuralı olmalı; `new Date().toISOString().slice` kalıbı).
2. **Zaman bombası ayıklayıcı**: testte `Date.now()`/`new Date()` ile sabit tarih karışımını yakalayan kural (`TEST_NOW` dışı). İki ayrı hata (orders-per-farm, canharvest) bundan.
3. **e2e'de `waitForTimeout` yasağı + «hazır işareti» yardımcısı** (`tapSettled` zaten var, q-3d yaygınlaştırıyor): lint ile `page.waitForTimeout` ve tarayıcı varsayılan beklemesiz `click` zinciri engellensin.
4. **Sözleşme testi**: `phone-columns.json` ile Dexie şeması ve SQL tablo sütunları karşılaştıran otomatik test (ev-32, ev-8 bulgusu). Elle eşleme yerine CI'da fark = kırmızı.
5. **CODING_STANDARDS bölümü «çalışma kuralları»**: bugün güvenlik odaklı. Ajanın her seferinde defterde yeniden öğrendiği şeyler (port, dal adı kancası `^[0-9]{4}-[a-z0-9-]+$`, `eslint . --max-warnings 0` push'tan önce, `/home/user/aloni` ana kontrolüne dokunma) tek sayfada toplansın.
6. **Düşen test panosu**: CI'daki `flaky` ve `failure` sonuçlarını otomatik JSON'a yazan küçük betik (spec adı, sayı, son tarih); q-* işleri elle açılmasın, 3 vuruşta otomatik açılsın.
7. **Kayıt PR'ı için tek betik**: durum.json/defter/REPORT güncellemesini `scripts/record.mjs` yapsın; ajan elle düzenlemesin (JSON bozulması, «yalnız bu üç dosya» kuralı betikte).
8. **PR şablonu**: «SQL var mı», «yeni Yunanca terim var mı (sözlük)», «ekran yüksekliği değişti mi», «WebKit sayısı CI'dan mı» onay kutuları; bekçi bunları okusun.
9. **Büyük bağımlılık güncellemesi kuralı**: major sürümler (preact 11, TS 7, maplibre 6) otomatik PR'dan çıkarılsın (Dependabot ignore), bilinçli sürümde bir kerede yapılsın.

## 5. Pazara çıkış için ekip kapasitesi ve sıra (hepsi TAHMİN)

Kapasite (KANIT, geçmişten): iyi dönemde 1 Aralık'ta 80, 4 Aralık'ta 42, 9-10 Aralık'ta ~30 iş PR'ı/gün; ortalama bir iş PR'ı ~1 saat içinde birleşiyor (medyan 20 dk). Kısıt iş yazma kapasitesi değil: Bora'nın onay/yükleme hızı, 20 dakikalık CI döngüsü ve WebKit kararlılığı. Aşağıdaki haftalar 13 Aralık'tan başlar ve dondurma (15 Aralık–5 Ocak) ile uyumludur.

| Hafta | Odak | Ekibin işi | Bora'ya bağlı |
|---|---|---|---|
| **1 (14-20 Ara)** | Güvenlik ve veri | #922 (0043) + #973 (0044) incelensin/«yüklensin» paketi hazır; EXPECTED_MIGRATION yükseltmesi; main'i yeşile sabitle (q-3d, kayıt PR'larını azalt) | SQL'i yükle, 7 önizlemeyi tek oturumda oku, 148 kararı 20'ye indir |
| **2 (21-27 Ara)** | İlaçlama kaydı + yedek (dondurmanın izinli işi) | tp-3…tp-6, tp-13 (Αρχείο ψεκασμών dışa aktarma, boş denetim sayfası), tp-2 yedek; Demo turu (op-9) | Gerçek 2026 ilaçlamalarını girme (20 Aralık hedefi), ziraat mühendisiyle görüşme |
| **3 (28 Ara-3 Oca)** | Gerçek telefon turu | iPhone cihaz-testi (WebKit'te olmayan tek kanıt), ilk 10 dakika akışı, hata düzeltmeleri; performans yeniden ölçümü (`first-open.mjs`) | Kendi telefonunda kronometreli 3 görev |
| **4 (4-10 Oca)** | Dondurma çıkışı, tasarım cilası | Bekleyen 7 önizlemenin birleştirilmesi (ar-1a «Κοπή σήμερα», ar-6a taslak sipariş, op-2b), çift sipariş (K2) kararına göre hata-86 sonrası | Önizleme onayları |
| **5-6 (11-24 Oca)** | Pilot hazırlığı (2-3 komşu çiftlik) | Davet akışı, işçi ekranı (Hintçe cümle kontrolü), destek notları, bağımlılık sürümleri | Pilot çiftçileri, ücret/gizlilik metinleri (Bora'nın kararı) |
| **7+ (Şubat)** | Pilot geri bildirimi | Yalnız pilot hataları + ölçüm tablosu | Mağaza/alan adı/marka kararları (para ve geri dönülmez: Bora'nın kararı) |

Kapasite uyarısı: Şubat'tan önce «yeni büyük özellik» (planlı siparişler, Κλούβες birleşmesi, uydu haritası) almamamızı öneririm; her biri 150-250 satır, yeni SQL ve onay gerektiriyor ve bugünkü darboğaz onay.

---

## Öneriler (öncelik sırasıyla)

1. **#922 ve #973'ü (0043+0044) tek paket olarak yükle, sonra «yükleme tamam» de.** İki telefonlu gerçek kullanımın ön koşulu. *Bora'nın kararı; geri dönülmez, SQL.*
2. Önizleme birikimini azalt: küçük hata düzeltmelerini önizlemesiz birleştir, 7 önizlemeyi haftada bir toplu oku.
3. Kayıt PR'ını yalnız bir şey değiştiğinde aç (202 PR'ı 3 saatlik «boş» raporlardan azalır); durum.json'u canlı/arşiv diye böl.
4. Ara sıra düşen testler için 3 vuruş kuralı + otomatik pano; «neden kanıtlanamadı» testleri sadeleştir.
5. Telefon↔sunucu sütun sözleşmesi için otomatik karşılaştırma testi.
6. `preact 11`, `typescript 7`, `maplibre 6` büyük güncellemelerini pazar sonrasına ertele (PR'ları kapat).
7. iPhone gerçek cihaz turu ve `first-open.mjs` yeniden ölçümü (dondurma haftasında).
8. Şubat'a kadar yeni büyük özellik açma; ilk 10 dakika ve ilaçlama kaydına odaklan.

## Bora'ya sorular

1. 0043 ve 0044'ü ne zaman yükleyebilirsin? (İkisi birlikte, tek koşuda önerilir.)
2. Küçük hata düzeltmeleri için «önizleme yok, resim PR'da» kuralına izin veriyor musun? Önizlemeleri haftada bir toplu mu okuyalım?
3. Boş kayıt PR'larını kaldırmamıza izin var mı? (YONETICI.md §8'in değişmesi gerekir, senin onayın şart.)
4. Hintçe cümle ve 10 Yunanca terimi (sözlük) kim doğrulayacak?
5. Aynı sipariş Κλούβες'te de Aloni'de de yazılıyorsa hangisi esas olsun (K2 sonrası kalan soru)?
6. Dondurma bitiş tarihi 5 Ocak mı kalsın, pazara çıkış tarihine göre değişsin mi?
7. Pilotu kaç çiftlikle, hangi tarihte başlatmak istiyorsun? (Hafta 5-6 tahminim buna bağlı.)
