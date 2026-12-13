# 6b: Bekçi görüşü (şirket çalışanları koltuğunun denetçi yarısı)

Not: Bu bir denetim kararı değildir; ONAY/RED yok. Salt okur çalıştım. Taban: origin/main f5493b6be (13 Aralık 2026). Bu ortamda WebKit yok; iPhone'a dair her şey TAHMİN/BİLİNMEYEN. Testleri bu rapor için yeniden koşmadım; «test var» dediğim yerde yalnız dosyanın varlığını gördüm.

## En önemli 5 bulgu

1. **Son iki haftada 585 bekçi kararı yorumu var (29 Kasım–13 Aralık): 544 ONAY, 41 RED (KANIT: `gh api repos/seaevill/Aloni/issues/comments`, başlık satırı sayımı).** RED oranı yaklaşık %7. Yani kapı çalışıyor, ama RED'lerin çoğu «ürün hatası» değil «kapıdan geçemeyen iş»: kırmızı CI, 450 satır, sayı/kayıt hatası.
2. **En sık kusur: «yeşil görünen ama kanıtı eksik» iş.** Örnekler: hiçbir testin yakalamadığı güvenlik çağıranı (#1208, #1292), kaydırmayı ölçmeyen düzen testi (#1222), sabite bakan mutasyon sayısı (#1183), yalnız birim testli yardımcı (#1214).
3. **En tehlikeli kusur: sessiz bilgi kaybı.** #762/#764 (ilaçlama zincirinde alan düşüyor; PHI/REI kapıları etkilenebilir), #1220 (okunamayan ilaçlama saati izlenebilirlik kaydından sessizce atılıyordu), #1257 (okuma reddedilince mağaza bloğu bilgi kaybediyordu), #1294 (PR, main'deki #1262'yi sessizce geri alıyordu). Hepsi RED ile yakalandı; yani bu sınıf bekçide yakalanıyor, otomatik kapıda yakalanmıyor.
4. **Pazara çıkmadan önce sunucu tarafında iki bekleyen güvenlik/veri bütünlüğü işi hâlâ birleşmedi:** #922 (arşivlenen işçinin erişimi sunucuda da kapansın, migration 0043) ve #973/#975/#979 (iki telefon aynı kaydı değiştirirse ikincisi ezmesin). Üçü de bugün açık (KANIT: `gh api repos/seaevill/Aloni/pulls/<n>`). Üretimde 0042 yüklü mü: BİLİNMEYEN (Bora'nın RUNBOOK sorgusu gerek).
5. **Sayaç/kayıt tutarsızlığı sürüyor.** `takimlar/bekci/durum.json` 12 Aralık'ta 458 ONAY / 67 RED diyor ve notu, yöneticinin kayıt PR'ları (#1283, #1285, #1287, #1299, #1300, #1301) önceki sayaçta yoktu diyor. Bunu bekçi değil sağ kol/yönetici tutuyor; sayı tek kaynaktan (GitHub yorumları) otomatik türetilmeli.

## 1. Son iki haftanın kusur türleri

Yöntem ve sınırı: 585 yorumu çektim; karar satırından ONAY/RED ayırdım (KANIT). Kusur türü dağılımı için yorum metninde anahtar sözcük aradım; bu **kaba bir yaklaşıktır, tek tek okuyarak sayılmış değildir** (TAHMİN). Aşağıda PR örnekleri tek tek okuduklarımdır (KANIT: yorum gövdeleri).

| Tür | RED yorumlarında kaba sayı (41'de) | PR örnekleri |
|---|---|---|
| Kırmızı CI / kararsız (flaky) yeni test, CI'nın hiç koşmaması | ~25 | #1060, #1110 (spec flaky), #1084, #1198, #1203, #1208, #1214 (shard 2/3 + check, tekrar da kırmızı), #1194 (çıplak 359px tokens testini kırdı + `dirty` PR'da Actions hiç koşmadı), #1067 (Workers Builds aynı saniyede bitti) |
| 450 satır aşımı | ~15 sözcük geçişi | #1195 (452), #1294 (643, boşluk-yalnız yeniden girinti 76 satır) |
| Test kapsamı eksik / güvenlik kanıtı yok | ~12 | #1208 (kapı hiçbir testle kanıtlı değil), #1222, #1227 (kaçış testi), #1178 (takılı okuma), #1214 |
| Sessiz bilgi kaybı / geri alma | ~11 | #762, #764, #1220, #1257 (iki tur), #1294 |
| Sayı/kayıt uydurma ya da yanlış | ~2 (ONAY'larda daha çok «doğrulanamaz» notu) | #735 (4.276 vs 4.112 farkı açıklamasız), #1191 (116 içinde 50 yerine 53 kayıt PR'ı) |
| Belge/ekran metni yanlış | ~14 sözcük geçişi | #1214 («ölü anahtar» iddiası yanlış: `scripts/hi-print.mjs:12` kullanıyor), #1249, #1254, #1235 |

Başka sayılar (KANIT, kaba): yorumlardan ~21'i «tur 2/3/4» ya da «bir RED turundan sonra ONAY» başlığı taşıyor; 27 yorum «hayatta kalan mutasyon»dan söz ediyor; 133 yorum WebKit'e değiniyor (44'ü bilinmeyen/yapılamadı bağlamında, TAHMİN). #1257 iki kez RED aldı: ilk düzeltme yeni bir regresyon doğurdu (dispatch kartı 442 px sıçradı). #1129'da diff birebir aynıyken yeni main testi anlam olarak çakıştı (anlamsal çakışma, nadir ama gerçek).

Gözlem: RED'lerin kök nedenleri çok kez **aynı şeyin tekrarı**: testi yazan, testin kendi yeşilini sınamıyor (mutasyon/kaçış testi eksik). Defterde (`takimlar/bekci/defter.md`, 333 satır) bu ders onlarca kez aynı biçimde yazılmış.

## 2. Pazara çıkmadan mutlaka doğru olması gerekenler ve bugünkü durum

| Alan | Durum | Etiket / kanıt |
|---|---|---|
| Sunucu erişim kapanışı (arşivlenen işçi) | #922 açık, birleşmemiş. Üretimde etkisi: arşivli ama erişimi açık işçi olabilir | KANIT (PR durumu); sayı BİLİNMEYEN |
| İki telefon aynı kaydı ezme | Sunucu (#973) #922'ye bağlı, telefon tarafı (#975, #979) açık. Bugün korunmuyor | KANIT |
| Veri bütünlüğü | SKOR.md: sipariş→sevkiyat zincirinde 11 sayım hatasından 5'i düzeltildi, 6'sı açık (4'ü Bora'nın cevabını bekliyor) | KANIT (`docs/measurement/SKOR.md`) |
| Demo ayrımı | `app/tests/unit/demo-isolation.test.ts`, `owner-records-demo-stays-local.test.ts`, `hata-165-demo-stays-local.spec.ts` var. Bu raporda koşmadım | KANIT (dosya var); geçiyor mu: bu koşuda BİLİNMEYEN |
| Doz gösterimi | ESLint yasakları (`eslint/bans.js`: ROUND, DEFAULTS; `no-numeric-default`; `noInlineConfig: true`, yani devre dışı bırakma yorumu yok sayılır). `ev-65-long-dose.spec.ts`, `hata-162-hi-dose-first-view.spec.ts`. Eksik: gerçek etiket değerleri ve imza durumu mühendis onayına bağlı | KANIT (dosyalar); mühendis onayı BİLİNMEYEN |
| Okuma reddi / yazma reddi | `live-read-refused-149b-golive`, `live-write-refused-143l*`, `notes-read-fail*` specleri var. #1257 (mağaza bloğunda sessiz bilgi kaybı) hâlâ açık | KANIT |
| Çevrimdışı | `lazy-screens-offline`, `live-signin-offline`, `crate-label-offline`, `demo-remove-offline` specleri var | KANIT (dosya); gerçek iPhone: BİLİNMEYEN |
| iPhone/WebKit | CI e2e 375 px WebKit konteynerinde, 3 shard (`.github/workflows/ci.yml`). Gerçek cihazda test Bora'nın `docs/measurement/cihaz-testi/` listesine bağlı | KANIT (CI); cihaz: BİLİNMEYEN |
| SQL güvence | Üstünde `supabase/tests/run.sh plain` ve `supabase` ile worker/concurrency testleri. Uyarı: CI'daki `auth` şeması STUB, gerçek Supabase Auth değil (ci.yml adımı kendisi söylüyor) | KANIT |
| Üretim yükleme | 0042 yüklü mü BİLİNMEYEN; durum.json'da Bora'nın yüklemesi bekliyor | KANIT (`bekleyen_kararlar`) |
| Yedek/geri yükleme | RUNBOOK'ta tarif var; `restore-drill.spec.ts` var. Gerçek geri yükleme provası: BİLİNMEYEN | KANIT / BİLİNMEYEN |
| Mühendis imzası | İmzasız kural karar vermez/bildirim atmaz kuralı CLAUDE.md'de; #779 (A1–A5, B1–B7 onaylı kurallar, «Bora merges») 30 Kasım'dan beri açık | KANIT (PR açık) |

Pazar açısından en zayıf nokta: **gerçek bir ikinci kullanıcıyla (işçi/komşu çiftçi) sunucu tarafı** henüz yalnız stub'lı yerel veritabanında sınanıyor; gerçek Supabase Auth ile uçtan uca prova yapıldığına dair dosya kanıtı görmedim (BİLİNMEYEN).

## 3. Eklenmesi gereken kalite kapıları (yükümüzü azaltanlar başta)

Hâlihazırda var (KANIT): typecheck, ESLint `--max-warnings 0` ve güvenlik yasakları, Vitest, WebKit e2e, `pr-size`, SQL testleri, `ci-gate.sh`, `compare-shots.mjs`, `perf-report` (yalnız uyarır).

| Öneri | Neden | Bekçi yükünü azaltır mı |
|---|---|---|
| 1. **«Test gevşemesi» otomatik kontrolü:** PR'da `skip/only/fixme`, silinen `expect` satırı, silinen test dosyası için CI uyarısı/hatası | Kural 1.5'in mekaniği şu an elle | Yüksek |
| 2. **Konu dışı silme/geri alma kontrolü:** PR'ın dokunduğu dosyaların PR başlığı/etiket kapsamı dışındaysa ya da main'de son N gün içinde birleşmiş değişikliği geri alıyorsa (`git diff origin/main --diff-filter=D`, #1294 gibi) uyarı | #1294 sınıfını yakalar | Yüksek |
| 3. **Kayıt PR'ları için sayaç betiği:** GitHub yorumlarından ONAY/RED sayısını türeten tek betik; `durum.json` sayacı elle yazılmasın | Sayım eksikleri tekrarladı (#1301 notu) | Yüksek |
| 4. **Önce/sonra görsel kanıt otomasyonu:** `compare-shots.mjs` var; PR şablonuna md5 farkı, değişen ekranlar, genişlikler (320/375/390) otomatik eklensin | #1192 dersi | Orta |
| 5. **Tarayıcıda taşma (scrollWidth) ve axe kontrolünün tüm sekmelerde standart turu** | #1222, #1203 | Orta |
| 6. **Flaky tespiti:** yeni/ değişen spec'i CI'da 3 kez art arda koş (yalnız değişenler) | #1060, #1110 | Orta |
| 7. **Bekçi kontrol listesine ekle:** (a) kanıtın kaynağı (CI günlüğü mü yerel mi), (b) «hiçbir testin öldürmediği koruma» listesi, (c) görsel PR'da dsf2 resim + yazı dökümü, (d) Demo/gerçek ayrımı için tek satır | Ders tekrarı | Orta |
| 8. **Lighthouse/erişilebilirlik bütçesi** (şu an `perf-report` yalnız uyarır) | Pazar öncesi karar; bütçe sayısını **Bora/ekip koyar**, ben sayı uydurmam | Düşük–orta |
| 9. **Gerçek Supabase Auth ile bir kez uçtan uca duman testi** (Demo dışı, atılabilir proje) | CI'daki stub sınırı | Yüksek ama yeni hesap/para olabilir: **Bora'nın kararı** |

Bekçi `kurallar.md` dosyasını ajanlar değiştiremez; bunlar Bora onayıyla (`/denetim`) eklenmeli.

## 4. Süreç önerileri

- **İki düzeltme hakkı: koru.** #1257 ve #1294 iki turda kapandı; üçüncü tura çıkan olmadı. İki turluk sınır, kusuru kapıya çarpıp düzeltmeye zorluyor. Ama kural «düzeltme yeni regresyon doğurdu» durumunu (#1257 ikinci tur) sayıyor mu, yazılı değil; netleştirilmeli.
- **450 satır sınırı: koru, iki ayar öner.** (a) Sınırı betik zaten ekleme+silme olarak sayıyor (#1195 tuzağı); ekip bunu geliştirici sayımına değil `scripts/pr-size.sh` çıktısına göre yapmalı. (b) Boşluk-yalnız yeniden girinti (#1294, 76 satır) sayıma girmemeli ya da PR'a ayrı yazılmalı. Ben sınırın gevşetilmesine karşıyım: büyük diff'te kanıt tekrarı bekçide bitmiyor.
- **Önizleme kuralı:** açık `[Önizleme]` PR'ları (#1129, #1193, #1195, #1289, #1291, #1293, #1295) birikiyor. Her önizleme bekçiyi bir kez daha çağırıyor. Öneri: aynı ekran için birleşik bir önizleme, ya da önizleme PR'ı en geç N gün; **sayıyı sağ kol/Bora seçer**.
- **Kayıt PR'ları:** log'da yönetici kayıt PR'ları ağırlıkta (yerel klon sığ olabilir, bu yüzden toplam commit sayısına güvenmedim; BİLİNMEYEN). Her biri bir bekçi çağrısı yiyor ve en az iki kez sayım hatası yaptı (#1191: 50 yerine 53; #1298 dersi). Öneri: sayıları betik üretsin; bekçi yalnız betik çıktısını doğrulasın.
- **Yöneticinin sayaç tutması:** değiştir. İnsan/ajan elle toplayınca eksik çıkıyor (durum.json notu, 6 kayıt PR'ı). Betikle türet, `durum.json`'a yalnız betiğin çıktısı yazılsın.
- **«Bora'nın kuralı» alıntıları:** #1163 dersi (DECISIONS'tan harf harf karşılaştır) korunmalı.
- **Ana checkout kuralı ve PID ile kapatma:** korunmalı (defter 12-08 genel).

## 5. Arayüz ve özellik geliştirme programı başlarken denetimde neye bakacağım

1. **Görsel PR'da zorunlu paket:** aynı veriyle önce/sonra resim (dsf 2), md5'ler farklı mı (aynıysa «değişiklik gösterilmedi», #1192), değişen durumun gerçekten çizildiği kanıtı; 320/375/390 px; Daylight ve normal tema.
2. **Yazı kaybı yok:** iki derlemeden `innerText`/testid/sınıf dökümü; hiçbir güvenlik satırı (girme yasağı, PHI/REI, «άγνωστο») düşmemiş olmalı (#1218, #1227).
3. **Doz ve güvenlik satırı:** yuvarlama ve birim düşürme mutasyonlarını ayrı dene (#1216); okunamayan değer «bilinmiyor», boş değil.
4. **Dokunma hedefi ve ilk ekran bütçesi:** SKOR.md tabanına (hasat 6 dokunuş, sipariş 6 dokunuş + 2344 px, ilk ekranda 6 sorudan 3'ü) göre ölç; kötüleşirse RED değil NIT/Bora sorusu, ama sessiz bırakılmaz. **Hedef sayıyı Bora koyar**, ben koymam.
5. **Yeni özellik = yeni kaçış testi** (takım kuralı 2). «Yalnızca olumlu test yetmez».
6. **Yeni Yunanca terim:** sözlükte yoksa «προς έλεγχο» ve `bekleyen_kararlar` (kural 5). Şu an üç terim grubu Bora onayı bekliyor (Ταμείο veresiye, kasa fiyatı, Hintçe cümle).
7. **Sayıyı kaynağıyla yaz:** her sayı, yüzde, «kaç kişi» pazarlama iddiası kaynaksız ise ANAYASA 2 gereği doğrulanamaz diye işaretlenir.
8. **Büyük bağımlılık yükseltmeleri** (açık PR'lar: preact 10→11, maplibre 5→6, typescript 5.9→7): özellik programı sürerken birleşmesin; tek tek, ayrı penceredeyken, `npm audit` main ve PR'da ayrı koşularak (#1185 dersi).
9. **Arayüz yeniden tasarımı sırasında:** eski testi «yeni arayüze uydurmak» için gevşetmeyi RED sayacağım; testin yeni arayüzde aynı güvenceyi verdiğini göstermek geliştiricide.
10. **Bekçi kapasitesi:** özellik hızı artarsa günde ~40 karar (14 günde 585) sürdürülemeyebilir; bu TAHMİN ama sayıdan çıkıyor. Kapı öneri 1–3 yüküne bağlı.

## Öneriler (öncelik sırasıyla)

1. #922, sonra #973/#975/#979 pazara çıkıştan önce **Bora'nın yüklemesiyle** üretime (Bora'nın kararı; geri dönüşsüz). Önce RUNBOOK'taki salt-okunur sorguyla 0042 durumunu ve arşivli-ama-erişimi-açık işçi sayısını öğren.
2. SKOR.md'deki 4 açık veri bütünlüğü sorusunu Bora cevaplasın (aynı sipariş iki yerde, yükleme çift düşme vb.); bunlar pazarda gerçek müşteride para/stok hatası doğurur.
3. Sayaç betiği ve kayıt PR'ı sayılarını otomatikleştir (kapı önerisi 3).
4. Kapı önerisi 1 ve 2 (test gevşemesi, konu dışı silme/geri alma); #1294 sınıfı bugün yalnız bekçiyle yakalanıyor.
5. Önizleme PR'larını birleştir/kapat; ana tabana yeni UI yığılmadan önce.
6. Gerçek Supabase Auth ile uçtan uca duman testi planı (Bora'nın kararı, hesap/para olabilir).
7. Gerçek iPhone'da Bora'nın cihaz listesi (`docs/measurement/cihaz-testi/CHECKLIST-el.md`): WebKit CI geçse de gerçek cihaz BİLİNMEYEN.
8. Bekçi kontrol listesine kapı önerisi 7'yi ekle (Bora onayıyla).

## Bora'ya sorular

1. Pazara çıkış için «üretimde 0043 ve ev-38 yüklenmeden dış kullanıcıya açılmaz» kuralını koyuyor musun?
2. «Aynı sipariş Κλούβες'te de Aloni'de de varsa hangisi sayılır» sorusuna cevabın ne? (SKOR.md'de bekliyor)
3. Önizleme PR'ları için bir üst sınır (kaç tane, kaç gün) koymak ister misin?
4. Kapı önerilerinden hangileri `/denetim`'de bekçi kurallarına eklensin?
5. Pazar öncesi erişilebilirlik/hız bütçesi sayılarını sen mi koyarsın, yoksa ekibe önerisi için mi yetki veriyorsun?
6. Gerçek Supabase Auth ile bir deneme projesi (atılabilir) kurmak için hesap/ücret kararı sende mi?
