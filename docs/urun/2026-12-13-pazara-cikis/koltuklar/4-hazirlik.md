# lp-4 · Pazara çıkış hazırlığı: adımlar ve eksikler (13 Aralık 2026)

Koltuk: teknik ürün yöneticisi + uyum danışmanı. Depo `origin/main` **f5493b6** üzerinde okundu (salt okur). Uygulama yalnız Demo çiftlikte, bilgisayarda Chromium ile açıldı. iPhone ve WebKit burada yok, o yüzden iPhone'a dair her şey TAHMİN. Etiketler: **KANIT** (dosya:satır, PR, bağlantı), **TAHMİN**, **BİLİNMEYEN**. Bu belge hukuki görüş değildir.

## En önemli 5 bulgu

1. **E-posta kodu, işçiye ve komşu çiftçiye bugün gitmeyebilir.** Supabase'in kendi e-posta servisi, **yalnızca Supabase ekibine (organizasyona) kayıtlı adreslere** kod gönderiyor. Diğer adreslere «Email address not authorized» hatası dönüyor. Servis ayrıca saatlik düşük sınırla çalışıyor ve hiçbir garanti vermiyor (KANIT: supabase.com/docs/guides/auth/auth-smtp, 13 Ara'da `search_docs` ile okundu). Ekibin belgeleri yalnız hız sınırını biliyor, bu adres kısıtını hiç anmıyor (KANIT: depoda `pre-authori|not authorized` araması sonuç vermedi; `docs/STATUS.md:119`). RUNBOOK'ta «E-posta gönderici ☐» yazıyor (`RUNBOOK.md:32`). Bora kendi SMTP'sini kurdu mu: BİLİNMEYEN. Kurmadıysa işçi girişi de pilot da açılamaz.
2. **Sunucudaki verinin yedeği yok.** Free planda Supabase günlük yedek almıyor ve yedek indirilemiyor (KANIT: supabase.com/docs/guides/platform/backups ve going-into-prod). Planlanan haftalık `pg_dump` işi depoda yok; yalnız 3 iş akışı var: `ci`, `supabase-migrate`, `weather-deploy` (KANIT: `.github/workflows/`). «Yedek kovası ☐» (`RUNBOOK.md:32`). Bugün tek güvence telefondaki JSON yedeği.
3. **Güvenlik zinciri 1 Aralık'tan beri duruyor.** #922 (arşivlenen işçinin erişimi sunucuda açık kalıyor) hâlâ açık. #973, #975 ve #979 onun arkasında bekliyor (KANIT: `gh api …/pulls`, 13 Ara). Bora'nın salt-okur ön kontrolü (RUNBOOK §22, §17, §18) yapılmadı (KANIT: `docs/DECISIONS.md` 2026-12-11 ve 12-13 satırları). Üretimde 0042 var mı: BİLİNMEYEN. Uygulama hâlâ 0041'i soruyor (`app/src/settings/readiness.ts:6`). İşçi gözlemlerinin sunucuda reddedildiği hata-90 da bu zincirin arkasında (RUNBOOK §19).
4. **Mağaza ve GDPR için gereken «sunucuda hesap silme» yapılmadı.** Uygulamada yalnız «bu telefondan silme» var. Ekran dürüstçe «θα ενεργοποιηθεί πριν από την έναρξη» diyor (`ui.el.json:174`; resim `4-hazirlik-silme-375.png`). Herkese açık gizlilik sayfası, `/delete-account` sayfası ve kullanım koşulları **yok** (`docs/compliance/account-deletion.md:16`). Avukat kontrolü (tp-20) Bora'yı bekliyor. Apple uygulama içinden silmeyi başlatmayı istiyor; Google buna ek olarak bir web silme sayfası istiyor.
5. **Yasal kayıt dosyası hazır ama 2027 öncesi açıklar var.** «Αρχείο ψεκασμών» bugün şu dosyaları veriyor: «Αρχείο για Excel», «Αρχείο για μηχανή», «Μηχανικό αρχείο (2η μορφή)», «Αρχείο προειδοποιήσεων» ve «Εκτύπωση», hepsi «ΠΡΟΣΧΕΔΙΟ» damgalı (resim `4-hazirlik-arxeio-export-375.png`). Açıklar:
   - Yunanistan'ın istediği biçim bilinmiyor.
   - Kullanım türü (açık alan / sera / tohum) sütunu yok.
   - 3 ürünün EPPO kodu yok.
   - 2025/2203'ün Yunanistan'daki uygulaması doğrulanmadı (`docs/compliance/2023-564-mapping.md:62-67`). AB metnine göre elektronik kayıt en geç **1 Ocak 2027** kullanımlarından itibaren şart; Yunanistan erteleme seçeneğini kullanmadıysa 1 Ocak 2026'dan beri şart (TAHMİN, aşağıdaki kaynaklar).
   - Ziraat mühendisi henüz hiçbir kuralı imzalamadı.

## Büyük tablo

Durum: **var / kısmi / yok**. «Bora'nın kararı» = para gerektirir ya da geri dönülmez.

### 1. Hesaplar ve altyapı
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| GitHub hesabı, depo, CI | var | `.github/workflows/ci.yml` | Bora sahibi | hayır | – |
| Cloudflare Workers (statik PWA) | var | `wrangler.jsonc`; adres `aloni.<hesap>.workers.dev` (RUNBOOK §8) | Bora | hayır | – |
| Supabase üretim projesi, Frankfurt | var | DECISIONS 2026-11-20/25: üretimde 0001–0041 var. RUNBOOK §5 hâlâ «☐» (eski bilgi) | Bora | Free | – |
| Kendi SMTP'si (AB'de e-posta sağlayıcısı) | yok / BİLİNMEYEN | Bulgu 1; `TECH-SPEC.md:228` | Bora + ekip | evet, **Bora'nın kararı** | alan adı (SPF/DKIM) |
| Alan adı | yok | `RUNBOOK.md:32`; aloni.gr ve .com büyük olasılıkla alınmış (`docs/naming/round2/verification.md:27`) | Bora | evet, **Bora'nın kararı** | ad hâlâ geçici |
| Çiftliğin e-posta adresi, 2FA, acil durum zarfı | kısmi | RUNBOOK §6 yazılı; yapılıp yapılmadığı BİLİNMEYEN | Bora | hayır | – |
| Sunucu yedeği (pg_dump + AB kovası ya da Pro) | yok | Bulgu 2 | ekip iş akışını yazar, Bora kovayı/sırrı girer | kova az, Pro 25 $/ay, **Bora'nın kararı** | – |
| Supabase DPA, Cloudflare DPA kabulü | BİLİNMEYEN | TECH-SPEC §6. İmza yolu kaynaklarda net değil (arama sonuçları) | Bora | hayır | – |
| Hava durumu (Edge Function) | yok (yazıldı, yayında değil) | `supabase/functions/weather-fetch/index.ts:1` | Bora (RUNBOOK §14a) | MET Norway ücretsiz; Open-Meteo ticari plan, **Bora'nın kararı** | – |

### 2. Güvenlik
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| Ön kontrol (RUNBOOK §22, §17, §18, salt-okur) | yok | DECISIONS 2026-12-11 | Bora | hayır | – |
| #922 / 0043: arşivlenen işçinin erişimi kapanır | kısmi (PR açık, inceleme tamam, `mergeable=clean`) | op-1 raporu §3.1 | Bora birleştirir ve yükler | hayır | §22 |
| #973 / 0044: iki telefon çakışması (sunucu) | kısmi | «[blocked on #922]» | Bora | hayır | 0043 yüklenmeli |
| #975 + #979: iki telefon çakışması (telefon) | kısmi | `engine.ts` çakışması; main testi kırıyor (op-1 §0, risk 2) | ekip yeniler, Bora birleştirir | hayır | 0044 yüklenmeli |
| hata-90 (0045) ve ev-46 (0046) | yok | op-1 diyagramı | ekip, sonra Bora | hayır | 0044 |
| RLS testleri, gerçek `authenticated` rolüyle | var | `supabase/tests`: 57 dosya, 117 `set role authenticated`. Not: auth şeması taklit (STUB), `ci.yml:175` | ekip | – | – |
| Sırlar depoda değil, CSP sıkı | var | `app/public/_headers:6`; RUNBOOK §10.1a | ekip | – | – |
| Açık kayıt (sign-up) + `create_first_farm` | kısmi | Kayıt açık (`RUNBOOK.md:90`); kişi başı 1 çiftlik (`0034_*.sql:37-38`). TAHMİN: SMTP kurulunca adresi bilen herkes çiftlik açabilir | Bora (Auth ayarı) | hayır | Bora'nın SMTP kararı |
| Bağımsız ücretli güvenlik incelemesi | yok | TECH-SPEC §8 «Optional: paid review» | dış | evet, **Bora'nın kararı** | – |

### 3. Veri koruma (GDPR)
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| İşçi bilgilendirme metni (Yunanca) | kısmi (taslak, «Προσχέδιο – προς έλεγχο από δικηγόρο») | `el.json:34`; resim `4-hazirlik-info-375.png` | avukat | evet | tp-20 |
| Metinde OpenFreeMap (harita) ve e-posta sağlayıcısı | yok | Metin yalnız Supabase ve Cloudflare'i sayıyor. OpenFreeMap şartları okunmadı (`app/src/config.ts:30`) | ekip + avukat | – | – |
| İşleme kaydı (m.30) | kısmi (taslak) | `docs/compliance/ropa.md` | avukat | – | – |
| Herkese açık gizlilik politikası (EL/TR/EN) | yok | – | ekip yazar, avukat onaylar | evet | alan adı |
| Dışa aktarma (yedek JSON, kayıt CSV) | var | DECISIONS 2026-11-17 «Backup and restore»; Αρχείο ψεκασμών | – | – | – |
| Sunucuda silme / işçiyi takma adla değiştirme | yok (tasarım var) | `docs/plan/PRIVACY-STORE-PREP.md` §2–3 | ekip (yeni SQL), Bora yükler | hayır | avukatın 3 sorusu |
| Saklama ≥3 yıl (silme yetkisi yok) | var | `0015`: güncelleme ve silme yetkisi geri alındı | – | – | – |
| Saklama süresi dolunca otomatik silme | yok | tasarımda «date» var, kod yok | ekip | – | avukat |
| Denetim günlüğünde eski soyad/telefon kalıyor | açık soru | bekleyen_kararlar (hata-16 notu) | avukat | – | – |
| Veri ihlali prosedürü (72 saat) | yok | depoda «breach/ihlal» geçen bir prosedür yok | ekip yazar, Bora | – | – |
| AB'de barındırma, izleme yok | var | Frankfurt; `send_metrics:false`; hata günlüğü yalnız telefonda (`app/src/diag/errorlog.ts:4-5`) | – | – | AB dışına aktarım (Cloudflare) avukata soruldu |
| Pilotta her çiftlikle DPA (m.28) | yok | `docs/team-reviews/2026-11-17/legal-privacy.md` §4 | avukat | evet | şirket yapısı |

### 4. Tarım mevzuatı
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| 2023/564 alanları, makinenin okuyacağı dosya | var | `app/src/export/machine.ts`; eşleme dosyası | – | – | – |
| Ruhsat no, ΟΣΔΕ, BBCH, reçete no, tank karışımı | var (eksikse uyarı verir) | eşleme dosyası :10-24, :56-60 | Bora doldurur | – | – |
| EPPO (σέλινο, μυρώνι, βλήτα) | yok | eşleme dosyası :47 | mühendis | – | – |
| Kullanım türü sütunu (sera/tünel/tohum) | yok | BORA.md madde 4 (bekleyen_kararlar) | ekip (SQL) | – | mühendis |
| ΟΣΔΕ olmayan tarla için alternatif kimlik | yok | eşleme dosyası :71 | mühendis | – | – |
| Yunan resmi biçimi / denetim şablonu | BİLİNMEYEN | CLAUDE.md «open decisions»; aramada ΥΠΑΑΤ kararı bulunamadı | mühendis / ΔΑΟΚ | – | – |
| 2025/2203 ve Yunanistan'ın seçimi | kısmi | AB metni: üye devlet 1 Ocak 2027 öncesi kullanımlarda elektronik aktarımı istemeyebilir. Yunanistan'ın seçimi BİLİNMEYEN | mühendis | – | – |
| Mühendis imzası (16 kural, eksik etiketler) | yok | bekleyen_kararlar «Aralık'ta görüşme» | Bora + mühendis | evet (ücret) | – |
| İmzasız kural karar vermez | var | CLAUDE.md kural 3; `harvest.spec` | – | – | – |
| «Βοήθημα απόφασης, όχι συνταγή» uyarısı | var | `Info.tsx:62-63` | – | – | – |

### 5. Mağazalar
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| PWA kurulumu (iPhone «Ana Ekrana Ekle») | var | manifest `vite.config.ts:32-39` | – | – | – |
| Capacitor kabuğu | yok | `package.json` içinde yok | ekip (deneme) | – | karar |
| Apple Developer (99 $/yıl), Google Play (25 $ bir kez) | yok | kaynaklar | Bora | evet, **Bora'nın kararı** | şirket / D-U-N-S |
| AB'de satıcı (DSA trader) bilgisi: adres, telefon, e-posta mağazada görünür | yok | Apple DSA sayfası | Bora | – | işletme adresi |
| Google kişisel hesap: 12 test kullanıcısı × 14 gün | yok | Google yardım 14151465 | Bora + test kullanıcıları | – | – |
| Uygulama içi + web hesap silme | kısmi | Bulgu 4 | ekip | – | sunucu SQL'i |
| Gizlilik etiketi / Data safety formu | yok | toplanan veri listesi `PRIVACY-STORE-PREP.md` §1 | ekip taslak, Bora girer | – | – |
| 4.2 «paketlenmiş web sitesi değil» kuralı | BİLİNMEYEN (TAHMİN: çevrimdışı ve uygulama gibi, risk düşük) | Apple kuralları 4.2 | – | – | – |
| Yaş derecelendirmesi (yeni anket) | yok | Apple 2026-01-31 gereksinimi | Bora | – | – |
| Tarım / ilaç içeriği | TAHMİN: özel bir yasak yok | Apple kurallarında ilaç ya da tarım maddesi bulunamadı | – | – | – |
| Mağaza resimleri, metin | kısmi (başlık hazır, «Αλώνι: Βιβλίο Ψεκασμών & Σπορά») | `config.ts:8-9` | ekip | – | ad hâlâ geçici |
| Yerel (native) bildirim | yok | Web Push gönderici yalnız tasarımda (DECISIONS 2026-11-21) | ekip | – | – |

### 6. Çok çiftlik / pilot
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| Kendi kendine çiftlik açma | var | `create_first_farm` (0034), «Δημιουργία κτήματος» | – | – | SMTP |
| İşçi daveti (e-posta, QR, bağlantı) | var | `app/src/auth/invite-link.ts`; sorumlu bilgisi girilmeden kapalı (`legal/controller.ts:24`) | – | – | SMTP |
| Çiftlikler arası ayrım (RLS) | var | SQL testleri; `docs/reviews/2026-12-03-hata-114…` | – | – | – |
| Destek kanalı | yok | yalnız «Αντιγραφή αναφοράς» | Bora | – | – |
| Eğitim | kısmi | RUNBOOK §21, Demo «πλήρης σεζόν», op-9 turu bekliyor | ekip | – | – |
| Fiyatlandırma / faturalama | yok | yalnız öneri (`docs/reviews/3-marketing.md:21-28`); ödeme kodu yok | Bora + muhasebeci | evet, **Bora'nın kararı** | şirket |
| Pilot kapasitesi (Free: 500 MB veritabanı, 1 GB dosya, 7 gün durma riski) | TAHMİN: fotoğraflarla 1 GB dolabilir | `COSTS-COMPLIANCE.md:11`; Supabase pausing belgesi | Bora | Pro 25 $/ay, **Bora'nın kararı** | – |

### 7. İşletme
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| Geri alma (Cloudflare Rollback) | var | RUNBOOK §2 | Bora | – | – |
| Sürüm notları | var | `app/src/ui/WhatsNewSheet.tsx`; Άλλα'da sürüm satırı | – | – | – |
| Hata raporu, izlemeden | var | Bulgu 4 kanıtı + `errorlog.ts` | – | – | – |
| Çalışıyor mu izlemesi (uptime) / uyarılar | yok | – | Bora'nın kararı (kişisel veri göndermeyen AB servisi) | belki | – |
| Gerçek geri yükleme provası | kısmi | Telefon: `restore-drill.spec`; sunucu: `supabase/tests/restore.sh` (CI). Üretimde hiç yapılmadı | Bora + ekip | – | yedek yok |
| Olay planı | kısmi | RUNBOOK §4, §16; ihlal adımı yok | ekip | – | – |

### 8. Kalite
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| Test kapsamı | var | 399 e2e spec, 276 birim testi, 57 SQL testi; CI'da 375 px WebKit | – | – | – |
| Ara sıra düşen testler | kısmi | q-2, q-3a, q-3b «engelli»; q-3d sırada | ekip | – | – |
| Gerçek iPhone/Android testi | yok | `docs/measurement/cihaz-testi/` içinde liste var, sonuç dosyası yok | Bora (~26 dk) | – | – |
| Erişilebilirlik | var | `worker-axe`, `live-accessibility`, `text-200.spec.ts` | – | – | – |
| Performans bütçesi | kısmi | ilk yükleme sınırı 170 KB (DECISIONS 2026-11-22); CI yalnız uyarır (`ci.yml:106`) | ekip | – | – |
| İşlem süresi, doğru kayıt oranı | yok | `docs/measurement/SKOR.md` «BİLİNMEYEN» | Bora | – | – |
| Veri bütünlüğü: 6 açık sayım hatası | kısmi | SKOR.md; op-3 soruları 1, 4, 5 | Bora cevaplar | – | – |
| Hasat kaydı düzeltilemiyor | yok | hata-160 (SQL) | ekip + Bora | – | – |

### 9. Yasal / şirket
| Adım | Durum | Kanıt | Kim | Para | Engel |
|---|---|---|---|---|---|
| Ticari kimlik (şahıs mı İ.Κ.Ε. mi), myDATA faturası | yok | legal-privacy.md §4 | avukat + muhasebeci | evet, **Bora'nın kararı** | – |
| Kullanım koşulları | yok | aynı yer | avukat | evet | şirket |
| Sorumluluk reddi | var (uygulamada) | `info.disclaimer.body` | avukat son metni | – | – |
| Marka ve ad (TMview, ΟΒΙ 100 €+, EUIPO 850 €+) | yok | ad geçici (`config.ts:1-5`); legal-privacy.md §5 | Bora + avukat | evet, **Bora'nın kararı** | – |

## KRİTİK YOL (sıralı; süreler TAHMİN)

1. **Bora, 30 dk:** RUNBOOK §22, §17, §18 ve §19 sorgularını çalıştırır, sonuçları gönderir. Bunlar her SQL adımının kapısı.
2. **Alan adı → kendi SMTP'si** (Bora'nın kararı, 1–3 gün). Ardından Auth ayarları: kayıt politikası, kod süresi; adresi bilen herkesin çiftlik açamaması için gerekirse CAPTCHA. Bu adım olmadan işçi girişi yok (Bulgu 1).
3. **Sunucu yedeği** (Bora'nın kararı, 2–5 gün). Ya ekip haftalık `pg_dump` iş akışını yazar ve Bora AB'de bir kova açar, ya da Supabase Pro'ya geçilir. Ardından tek bir geri yükleme provası (1 gün).
4. **SQL zinciri, birer birer:** #922 → #973 → #975/#979 (yenileme) → hata-90 (0045) → ev-46 (0046). Her biri ~3–7 gün (TAHMİN), yani toplam 3–5 hafta.
5. **Avukat paketi, şimdi başlar ve 4. adımla paralel yürür (2–6 hafta, dış):** gizlilik metni, ihlal prosedürü, kullanım koşulları, çiftlik DPA'sı, şirket yapısı, PRIVACY-STORE-PREP §5'teki 3 soru, Hintçe tam metin.
6. **Sunucuda silme ve takma ad SQL'i** (yeni dosya, önce kırmızı test). 4. ve 5. adımlardan sonra gelir (1–2 hafta).
7. **Mühendis görüşmesi, Aralık; 1 Ocak 2027'den önce:** kuralların imzası, Yunan biçimi, EPPO kodları, kullanım türü, ΟΣΔΕ alternatifi. Biçim değişirse ekip 1–2 hafta çalışır.
8. **Gerçek telefon testi + ilk ölçüm turu** (Bora ~1 saat). İstendiği an yapılabilir.
9. **Pilot açılışı** (1–8 bittikten sonra). Toplam **6–10 hafta** (TAHMİN).
10. **Mağaza** (pilot geri bildiriminden sonra): ad ve marka → şirket / D-U-N-S → Capacitor denemesi → hesaplar → silme sayfası + gizlilik formları → Google 14 günlük test → inceleme. Pilottan sonra **3–5 ay** (TAHMİN).

## Pilot için minimum (5–10 komşu üretici)
- Kendi SMTP'si, alan adı ve kayıtların sınırlanması.
- Sunucu yedeği ve bir kez yapılmış geri yükleme provası.
- #922, #973, #975/#979 ve hata-90 yüklenmiş ve doğrulanmış olmalı.
- Avukatın onayladığı gizlilik metni ve kullanım koşulları; her çiftlikle DPA.
- Sunucuda işçi takma adı (pilottaki işçiler de ayrılabilir).
- Supabase Pro kararı: durmasın, günlük yedek alsın, destek olsun.
- Hava açılacaksa Open-Meteo ticari lisansı ya da MET Norway (Bora'nın kararı).
- Bir destek kanalı (telefon/WhatsApp, Bora'nın kararı) ve RUNBOOK §21 benzeri bir sayfalık eğitim.
- Gerçek iPhone ve Android turu sonuçları.

## Mağaza için minimum
- Pilot için minimumun tamamı.
- Kesinleşmiş ad ve marka araştırması.
- Şirket kimliği (Google kuruluş hesabı için D-U-N-S) ve AB satıcı (DSA) bilgisi, ev adresi değil.
- Capacitor kabuğu ve Apple'ın 4.2 kuralına uygunluk.
- Uygulama içinden sunucu hesabını silme + uygulama olmadan çalışan web silme sayfası + 3 yıllık kayıt açıklaması.
- Gizlilik etiketi, Data safety formu, yaş anketi, mağaza resimleri.
- Google kişisel hesap seçilirse 12 kişi × 14 gün kapalı test.

## Öneriler (öncelik sırasıyla)
1. Bora bu hafta §22, §17, §18 ve §19'u çalıştırsın. #922 haftalardır bekliyor; ilk SQL adımının tek engeli bu ön kontrol.
2. Ekip RUNBOOK §5'i düzeltsin (Supabase ✔ olmalı) ve SMTP kısıtını kanıtıyla RUNBOOK'a yazsın. Bora'ya «AB'de 2–3 e-posta sağlayıcısı, ücret, adım adım kurulum» sayfası hazırlansın; seçim Bora'nın.
3. Yedek iş akışı (`pg_dump` → Bora'nın AB kovası) ile Pro karşılaştırması tek sayfada Bora'ya sunulsun.
4. Avukata tek paket gitsin: tp-20, PRIVACY-STORE-PREP §5, privacy-notice-draft soruları, şirket yapısı, kullanım koşulları, ihlal prosedürü, OpenFreeMap ve e-posta sağlayıcısının metne eklenmesi.
5. Mühendis görüşmesine Yunanca PDF ve makine dosyası örneğiyle gidilsin (Demo verisiyle). Sorular: 2025/2203'ü Yunanistan nasıl uyguluyor, denetimde hangi biçim isteniyor.
6. Mağaza işi pilottan sonraya kalsın. Pilot PWA ile yürüsün (maliyet ≈0; `COSTS-COMPLIANCE.md:38`).

## Bora'ya sorular
1. Supabase'te kendi SMTP'ni kurdun mu? İşçilerin e-posta kodu geliyor mu?
2. Senkronu açtın mı? Kaç işçi kendi telefonundan giriş yaptı?
3. Sunucu yedeği için hangisi: ücretsiz `pg_dump` + AB kovası mı, Supabase Pro (25 $/ay) mı?
4. Alan adı ve marka araştırmasını ne zaman yapalım? Ad «Αλώνι» olarak kalacak mı?
5. Avukat ve muhasebeci var mı? Şahıs şirketi mi, İ.Κ.Ε. mi düşünüyorsun?
6. Ziraat mühendisiyle görüşme tarihi belli mi?
7. Pilotta komşulara ücret alınacak mı, ilk sezon ücretsiz mi?
8. Mağaza (App Store / Google Play) ne zaman hedef? Pilottan önce mi, sonra mı?

## Resimler (Demo, 375 px, dsf 2)
- `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/4-hazirlik-arxeio-export-375.png`: «Αρχείο ψεκασμών» dışa aktarma düğmeleri.
- `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/4-hazirlik-info-375.png`: «Αναφορά σφάλματος» ve «Βοήθημα απόφασης, όχι συνταγή».
- `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/launch/img/4-hazirlik-silme-375.png`: «Διαγραφή λογαριασμού» sayfası.

## Dış kaynaklar (13 Ara 2026'da bakıldı)
- Supabase SMTP kısıtı: https://supabase.com/docs/guides/auth/auth-smtp · Yedekler: https://supabase.com/docs/guides/platform/backups · Üretim listesi: https://supabase.com/docs/guides/deployment/going-into-prod · Durma: https://supabase.com/docs/guides/platform/free-project-pausing (hepsi `search_docs` ile okundu)
- Apple kuralları (5.1.1(v), 4.2, okundu): https://developer.apple.com/app-store/review/guidelines/ · Hesap silme (okundu): https://developer.apple.com/support/offering-account-deletion-in-your-app/
- Aramada görüldü, sayfası açılmadı: Apple DSA: https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements · Apple yaş: https://developer.apple.com/support/upcoming-requirements/requirement-20260131a · Apple ücret: https://developer.apple.com/programs/whats-included/ · Google silme: https://support.google.com/googleplay/android-developer/answer/13327111 · Google test: https://support.google.com/googleplay/android-developer/answer/14151465 · Google ücret: https://support.google.com/googleplay/android-developer/answer/6112435 · Open-Meteo: https://open-meteo.com/en/terms · Supabase DPA: https://supabase.com/legal/dpa · Cloudflare DPA: https://www.cloudflare.com/cloudflare-customer-dpa/
- 2025/2203: https://eur-lex.europa.eu/eli/reg_impl/2025/2203/oj/eng. **eur-lex.europa.eu ve www.boe.es bu ortamın ağında kapalı**, metin okunamadı. İçerik arama özetinden ve Norveç hükümeti notundan alındı: https://www.regjeringen.no/no/sub/eos-notatbasen/notatene/2025/okt/plantevernmidler-endring-av-gjennomforingsforordning-eu-2023564-elektronisk-sproytejournal/id3192706/
