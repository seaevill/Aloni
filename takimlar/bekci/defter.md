# Defter: bekci

Her denetimin sonunda buraya **tek bir ders** eklenir. Biçim:

`- YYYY-AA-GG · <denetlenen iş> · <ders: hangi hatayı kaçırmaya yakındım ya da hangi kontrol eksikti>`

Haftalık denetimde kalıplaşan dersler kurala çevrilir ve bu liste temizlenir.

## Dersler

- 2026-11-27 · PR #598 denetimi · Yalnızca durum/defter değiştiren PR'larda iddiaları (dosya adları, PR numaraları) git ls-tree ve log ile doğrula; CI kapıları denetim anında bitmemiş olabilir, birleştirme koşulunu ayrıca hatırlat.
- 2026-11-27 · PR #599 denetimi · Onay anında CI kapıları (e2e, static) bitmemiş olabilir; birleştirme koşulu için kapıların yeşil olduğu ayrıca doğrulanmalı, bekçi ONAY'ı bunun yerine geçmez.
- 2026-11-27 · PR #600 yeniden denetimi · ANAYASA.md değişen PR'da düzeltmeler tamam olsa bile 1. katman 4. madde RED'i sürer; çözüm ajan değil Bora'nın elle birleştirmesidir, kararda bu koşulu açıkça yaz.
- 2026-11-27 · PR #601 denetimi · Vitest kök klasörden değil `app/` içinden çalıştırılmalı; kökte yüzlerce dosya yapılandırma yüzünden düşüyor ve sahte RED sebebi doğurur.
- 2026-11-27 · PR #604 denetimi · Kullanıcıya görünen yeni Yunanca terimler için glossary-el.md taranmalı ve sözlükte yoksa terimin durum.json `bekleyen_kararlar` içinde olduğu ayrıca doğrulanmalı; PR açıklaması ya da DECISIONS notu kural 5 için yetmez.
- 2026-11-27 · PR #604 ikinci denetim · RED düzeltmesini doğrularken yalnızca bekleyen_kararlar satırına değil, sözlükte (glossary-el.md) terimin gerçekten olmadığına da grep ile bakmak gerekiyor.
- 2026-11-27 · PR #608 denetimi · Yazdırma/PDF PR'ında yeni Yunanca terim yoksa her t(key,…,'el') anahtarının ui.el.json'da var olduğunu grep'le doğrulamak sözlük kontrolünü hızlı kapatıyor; anahtarlar src/i18n/ui.*.json içinde, el.json'da değil.
- 2026-11-27 · PR #610 denetimi · 'Zaten yapılmış' diyen yalnızca-doküman PR'ında iddiayı kod (src/orders/*.ts, ui/Orders.tsx) ve test grep'iyle + app/ içinde hedefli vitest ile doğrulamak, silinen [ ] satırının [x] eşinin gerçekten kaldığını görmek yeterli ve hızlı.
- 2026-11-27 · PR #612 denetimi · Görüntü PR'ında yalnızca dosya adlarına değil PNG'lerin kendisine bakmak (Read ile 6-7 tanesi) fark listesindeki somut iddiaları (taşan düğme metni, UUID satırı, boş karşılık yer tutucusu) doğrulatıyor; «güvenli» geçen yerin kuralı tanımlayan meta ifade mi yoksa uygulamaya güvence mi olduğuna bakmak gerekiyor.
- 2026-11-27 · PR #614 denetimi · Docs-only PR'ında BACKLOG'daki 'testler var' notunu 'git show <sha>:dosya' ile test başlık satırlarına (spray :167/:201, live-auth :53) ve playwright viewport 375'e bağlamak, ayrıca çalışma dizininin zaten PR head'inde olup olmadığını git rev-parse ile görmek vitest'i doğrudan çalıştırmayı sağlıyor.
- 2026-11-27 · PR #617 denetimi · «Kalan iş yok» iddiasında toplamı (25+12+10,5+9+7+4+2,5=70), ΚΑΕΚ önekini ve arayüz etiketini (KaekCard.tsx kaek-demo → ui.kaek.demo «Επίδειξη…») kaynaktan doğrulamak, e2e'yi çalıştıramasan bile iddiayı kod+birim testle bağlamaya yetti; e2e/CI kapıları ayrıca doğrulanmalı.
- 2026-11-27 · PR #620 denetimi · Bora'nın sözlerinden doğan kuyruk maddesinde her cümleyi sözlerle eşleştirmek; FARK-LISTESI gibi eski bir öneri (ör. 'hava özeti üste') Bora'nın sözünde yoksa, madde 'onay: Bora' dese bile onaysız kapsamdır.
- 2026-11-27 · PR #621 denetimi · Salt-CSS görünüm PR'ında önce/sonra PNG'lerin yüksekliğini 'file' ile oku (görüntüleyici sırayı karıştırabilir: önce 4369, sonra 4122) ve sınıfın (.kpis/.kpi) yalnızca tek ekranda kullanıldığını grep'le doğrula; eski testler dokunulmadan geçiyorsa özellik kaybı yok demektir.
- 2026-11-27 · PR #622 denetimi · Yönetici kayıt PR'ında 'bekçi ONAY (SHA …)' iddiasını gh api ile üç yerden doğrula (merge_commit_sha, #621 yorumundaki SHA satırı, o SHA'nın check-run'ları); bölünen kuyruk maddesinde (is-6b) yeni metnin her cümlesini PR gövdesindeki envanter satırlarıyla eşleştirmek kapsam aşımını yakalar.
- 2026-11-27 · PR #623 denetimi · Kaldırılan UI öğesinin bilgisinin başka yerde durduğunu 'öğe testid + aynı veri kaynağı fonksiyonu (cratesLogged) + aynı render koşulu (loaded && has)' üçlüsüyle doğrula; e2e'de yalnızca testid/seçici değişmişse 'git diff' satır çiftlerini karşılaştır, iddia (toHaveText/poll eşitliği) aynıysa gevşetme yoktur; QUALITY.md madde 8 (önce/sonra görüntü) bekçi kurallarında yok, eksikliği RED değil not yapılır.
- 2026-11-27 · PR #623 yeniden denetimi · Yalnızca PNG eklenen commit'te 'git diff --stat' ile kod değişmediğini doğrula, uzun ekran görüntülerini Read ile aç ve PR gövdesindeki sayıları (satır kalkması, yükseklik 4212->4134) 'file' çıktısıyla eşle; yeni SHA'da CI kapıları bitmemiş olabilir, birleştirme koşulunu ayrıca hatırlat.
- 2026-11-27 · PR #625 denetimi · Eski koşulu (summary.harvests===0 && done===0 && overdue===0) yeni koşulla (doneRecords().length===0) kıyaslarken fonksiyonun gövdesini oku: doneRecords hem spray hem hasadı içeriyorsa yalnızca-hasat gününde cümle yanlış çıkmaz; PNG'de boş kartın alt satırını Read ile görmek e2e iddiasını doğruladı.
- 2026-11-27 · PR #635 denetimi · Takım 'main'de de düşüyor' dediği vitest düşmesini, PR'ın hiçbir ilgili dosyaya (orders/demo) dokunmadığını git diff --name-only ile gösterip tek düşen testin tarih sabitine (2026-11-16) bağlı olduğunu okuyarak doğrula; kaldırılan UI satırının kaybolan verisi (Χωράφια/Καλλιέργειες) başka kutuda (kpi-parcels/kpi-crops) durduğu için testlerin hedef değiştirmesi gevşetme sayılmaz.
- 2026-11-27 · PR #636 denetimi · Zaman bombası düzeltmesinde 'iddia gevşetilmedi' demek yetmez: git diff'te expect satırlarının dokunulmadığını, importDemo'nun gerçekten new Date() okuduğunu (import-demo.ts:60) ve düzeltmenin tarihe bağımlılığı yapısal olarak kaldırdığını (iki saat eşitlendi) görmek gerekir; bugün hâlâ yeşil olan test düzeltmeyi kanıtlamaz, faketime yoksa bunu notla belirt.

- 2026-11-27 · PR #635 birleştirme denetimi · Main birleştirmesi onay sonrası SHA değiştirdiğinde, kapsamı `git diff <onaylı-sha> <yeni-sha>` ile main-kaynaklı dosyalara (burada yalnız orders-per-farm.test.ts + defter.md) indirip `git diff origin/main <yeni-sha> --stat` ile PR farkının onaylı farkla aynı dosya ve satır sayısında kaldığını doğrulamak, tam yeniden denetim yapmadan ONAY'ı yeni commit'e taşımayı sağlar; defter çakışmasında iki satırın da durduğunu diff ile gör.
- 2026-11-27 · PR #638 yeniden denetimi · Menüye satır ekleyen PR'da e2e alt kümesini 'stock' adına göre seçmek yetmez: yeni testid'yi (open-stock) ve menü kapsayıcısını (more-menu, button.row, menu-group) tüm tests/e2e içinde grep'leyip sıra/sayı iddiası olan her spec'i (more-groups, more-v2, more-order) koşmak gerekir; ilk denetimde yalnız stok adlı spec'lere baktığım için CI'ın yakaladığı iki düşmeyi kaçırdım.
- 2026-11-28 · PR #653 denetimi · Çalışma kopyasındaki playwright sürümü ile /opt/pw-browsers içindeki chromium sürümü uyuşmayabilir (1255 aranır, 1243 kurulu); PW_CHROMIUM_PATH ile kurulu chrome-headless-shell yolunu vermek 'playwright install' çalıştırmadan e2e'yi koşturur, ve PR'ın kendi batch'inde olmayan spec'leri (seed-card, year-compare) grep ile ekleyip koşmak gerekir.
- 2026-11-28 · PR #655 denetimi · Çok spec'li gezinme PR'ında silinen satırları (-) 'nav more click' ve import dışında süzüp kalanı okumak gevşetmeyi görünür kılıyor; yük altında paralel koşuda düşen, PR'ın dokunmadığı spec'leri (stock-in-more:22, back-gesture:19) --workers=1 ile tekrar koşup flake'i ayırmak gerekiyor.
- 2026-11-28 · PR 657 (is-10 Χωράφια tek liste) · Kaldırılan testid'ler için hem src/tests hem docs'u grep'lemek yetti (tek kalıntı: escape testi ve envanter belgesi); yerel chromium'da live-golive ve analyses ana dalda da düşüyor, ayırt etmek için temiz main'de aynı spec'i koştur.
- 2026-11-28 · PR #659 (is-11 Μητρώο kimlik) denetimi · Önce/sonra PNG'ler yalnızca 375x812 görünüm penceresi; 'sayfa ~90 px uzadı' iddiası PNG'den doğrulanamaz (yalnızca düğme bloğunun kısaldığı görülür), 'file' ile boyutu kontrol et; Yunanca düğme yazısı kısaltmalarında sözlükte olmayan yeni kelime yerine mevcut anahtarlardaki kelimelerin yeniden kullanıldığını eski/yeni anahtar değerlerini karşılaştırarak doğrula; hardening OFFLINE iki düşmesi temiz main'de de aynı icon-192 hatasıyla düşüyor.
- 2026-11-28 · PR #662/#666/#663/#664/#665/#667 (değerlendirme seti) denetimi · Wiki gibi 'kaynak: commit' iddia eden belgede her SHA'yı 'git log -1 -- <dosya>' ile doğrula (YONETICI.md'nin son değişikliği 03e2dd8 değil 5416726 çıktı); Bora'nın seçmediği eski öneriyi (hava özeti üste) yeniden kuyruğa alan maddeyi 'onay' kaynağı yetkiliyse RED değil not yap ama Bora raporunda ayrıca belirt.
- 2026-11-28 · PR #667/#662 yeniden denetimi · Sığ klonda 'git log -1 -- dosya' sınır commit'ini (2b65145) döndürür ve düzeltilmiş SHA'yı yanlış gösterir; SHA doğrulamadan önce 'git fetch --depth=80' ile geçmişi derinleştirip 'merge-base --is-ancestor' ile kontrol et.
- 2026-11-28 · PR #673 (ev-3 PHI veto) denetimi · Düzeltmenin kırmızı→yeşilini kanıtlamak için yalnızca engine.ts'i origin/main sürümüyle geçici değiştirip vitest koşmak (4 düşme: 3 birim + yeni altın vaka) yetti, sonra dosyayı geri koy; fixture'da 'safe_from' bir alan adıdır, 'güvenli' sözü değildir, grep'i bağlama bakarak yorumla.
- 2026-11-28 · PR #675 (ev-4 tek etiket satırı) denetimi · İş metni 'bugs-engine.test.ts vakaları' dediğinde probe dosyasındaki BUG-2/BUG-17 iddialarını (phi.length>0; blocked ya da hold) PR'ın yeni testleriyle satır satır eşle; engine.ts'i origin/main sürümüne çevirince tam 6 yeni test düşüp 150 geçmesi kırmızı→yeşili kanıtladı; durum.json'da ev-4'ün sirada'dan silinip simdi'ye taşınması önceki PR'larla (açık PR iken simdi) aynı gelenek.
- 2026-11-28 · ev-5 PR #677 · Takımın raporundaki "pr-size 0 satır" gibi şüpheli bir sayıyı kabul etmek yerine tam kapıyı kendi klonumda yeniden koşturdum: gerçek sayı 314 çıktı. "Kırmızı önce" kanıtını yalnızca test sayısına bakarak değil, değişen kaynak dosyaları origin/main sürümüne geçici döndürüp testi gerçekten düşürerek (6 düşme) doğruladım. Süre kısıtlı olsa da yuvarlama yönü (PHI) gibi güvenlik özelliklerini testin kendisinde ve koddaki +1000 ms satırında ayrı ayrı kontrol etmek gerekir.
- 2026-11-28 · PR #681/#682 (araştırma raporu + ar-* kuyruğu) denetimi · Kuyruğa 'durum: sirada' ile giren özellik maddesinin sunucu tarafında dokunacağı tabloyu migration'daki check kısıtlarıyla karşılaştır (customer_orders.status yalnızca open/sent/cancelled: ar-6a'nın «πρόχειρο» taslağı SQL ister ama bora-bekliyor değil); bu tür örtük SQL bağımlılığını RED değil açık not yap.
- 2026-11-28 · PR #684 (ev-6 yedekten dönüş) denetimi · Yeni cihaz-özel ayar anahtarı için tek kaynak isDeviceOnlyKey: grep ile tüm "sync_cursor" kullanımlarına bak (burada yalnızca backup.ts + sync-apply.ts), settings.put doğrudan yazıldığı için kuyruğa girmez; src/ klasörünü origin/main sürümüne çevirince yeni test dosyasındaki 5 testin düşmesi kırmızı→yeşili kanıtladı; PR takım durum.json/defter.md içermiyorsa yönetici kayıt PR kuralını not et.
- 2026-11-28 · PR #686 (ev-7 isDemoKey) denetimi · Anahtar süzgeci alt dize eşleşmesi (includes) kullandığında yanlış pozitif riskini, eşleşen sabitin türüne bak (burada rastgele UUID, gerçek anahtarla çakışması pratikte yok); süzgeç sıkılaşınca eski sürümle alınmış dosyaların artık parseBackup tarafından reddedileceğini (geriye dönük etki) not et, ve restore döngüsündeki ikinci süzgecin parseBackup arkasında test edilemeyen savunma katmanı olduğunu RED değil not say.
- 2026-11-28 · PR #688 (ev-9 css değişkenleri) denetimi · Genel bir seçiciye (`.card > summary`) display:flex gibi yerleşim özelliği eklenen PR için, o seçiciyi taşıyan tüm elemanları grep ile say (burada 4 farklı `<details class="card">`: Orders, dev-section, crop-planting, worker-data); iş metnindeki tek örneğe bakıp yan etkiyi görmemek RED sebebi olur: summary üzerinde display:flex okun (marker) kaybına ve içindeki strong/small çiftinin yan yana dizilmesine yol açar.
- 2026-11-28 · PR #688 ikinci denetim · Geniş seçiciyi daraltan düzeltmede RED gerekçesinin kapandığını, kaldırılan kuralın geri gelmesini yakalayan kaçma testi (`/\.card > summary/` false) ve kuralın display değiştirmediğini (marker korunur) kendi okumanla doğrula; tam vitest/eslint/tsc yeniden koş ve src geri alınınca yeni testlerin düştüğünü yine göster; CI e2e/static null ise ONAY birleştirme için yeşil beklemeli notunu ekle.
- 2026-11-28 · PR #690 (ev-10 kural başına kontrast) denetimi · Bir kontrast korumasında testin hangi kuralları ATLADIĞINI say (burada yalnızca color koyan 72, yalnızca background koyan 46 kural) ve bunu RED değil kapsam notu yap; düzeltilen çiftin oranını testin formülüne güvenmeden kendin hesapla (#fff / #6e1708 = 11,74:1) ve yeni token'ın tokens.css'te tanımlı, sınıfın tek yerde kullanıldığını grep ile doğrula.
- 2026-11-28 · PR #696 (ev-13 UX çıtası turu) denetimi · «Bilinen istisna» listeli bir koruma testinde üç şeye bak: listedeki her anahtarın bir «artık düşmüyorsa sil» denetimi var mı (burada stale), ziyaret listesi sabit bir diziyle karşılaştırılıyor mu (ulaşılamayan ekran zaman aşımıyla kırmızı olur), ve anahtar önek eşleşmesi mi (burada «font strong:» o ekrandaki her <strong> metnini kapsar; ikinci bir küçük yazı gizlenebilir, RED değil not). Sandbox'ta `playwright install` yasak olduğu için PW_CHROMIUM_PATH ile mevcut chromium_headless_shell-1243 yolunu verip spec'i 3 kez koşmak yeterli oldu.
- 2026-11-28 · PR #696 ikinci denetim · Tarayıcıya bağlı istisna listesinde koruma, yalnızca "etkin" liste üzerinden hem listelenmemiş hem bayat kontrolü yapılıyorsa gevşemez; bilinmeyen tarayıcıda liste boş kalır, yani sessizce geçmez, sesli kırılır (bfccab7).
- 2026-11-28 · PR #698 (bakim-1129 tarihe bağlı e2e) denetimi · Tarihe bağlı bir testin düzeltmesini kanıtlamak için eski spec'i base'ten geri koyup bugünün tarihinde (Atina 29 Kas, sandbox UTC 22:27 sonrası) düştüğünü gör, sonra uygulama kaynağındaki sayaçları (cutlist.ts freeParcels/heldParcels) geçici bozup yeni iddiaların kırmızı olduğunu doğrula; kutudaki sayıyı alt dizeyle aramak yerine satırlardan sayan iddia ancak böyle sağlam sayılır, ve kutu metnindeki 'held' kontrolü hâlâ alt dize (zayıf, not).
- 2026-11-29 · PR #714 (ev-45 restore-drill) denetimi · Kök nedeni kanıtlanamayan bir yarış için «doğrula, yeniden dene, her yeniden denemeyi annotation'a yaz» testi, PR açıklaması kökü «kanıtlanmadı» diye açıkça söylüyorsa kabul edilir; ama yeniden deneme yolu yerelde hiç koşmadığı için asıl kanıt WebKit CI'dır, bekçi ONAY'ı e2e shard'ları yeşil olmadan birleştirme izni sayılmaz.
- 2026-11-29 · PR #696 üçüncü denetim (main birleşmesi) · 'Update branch' merge'ünde onaylı SHA ile yeni SHA arasında 'git diff <onaylı> <yeni> -- <spec>' boş çıkarsa ve 'git diff origin/main <yeni> --stat' yalnız PR dosyasını gösteriyorsa ONAY taşınır; temiz klonda node_modules yoksa spec'i yerelde koşturamazsın, bunu açıkça yaz ve üç e2e shard'ının yeşilini gh api ile oku.
- 2026-11-29 · PR #704/#705/#707 (tasarım kuyruğu + önizleme akışı) yeniden denetimi · Ana dal ilerlediyse `git diff origin/main <sha>` sahte silme/geri alma gösterir; gerçek farkı `origin/main...<sha>` (üç nokta) ile al, sonra iki PR aynı dosyayı değiştiriyorsa `git merge-tree --write-tree` ile çakışmayı ayrıca sına; 'görünür değişiklik onaysız birleşmesin' gibi bir sözü denetlerken yalnızca bayrak kümesine (`gosterim`) değil, bayraksız maddelerin ne yaptığına ve birleştirme adımlarının (§4 adım 2, §7) o koşulu gerçekten sayıp saymadığına bak.

- 2026-11-29 (PR #718): Yalnızca test ekleyen PR'da kodun davranışı değişmediği için asıl kanıt testlerin kendi çalıştırmada geçmesi ve PR açıklamasındaki sayıyla (174 geçti, 6 atlandı) birebir uyuşmasıdır; atlanan 6 testin ana dalda da aynı olduğunu ayrıca doğrula.
- 2026-11-29 (PR #720): Sınır testlerinde 'kodu değiştirmeden kilitle' iddiasını, kaynak sabitini (sprayWindow.ts'te cloudOktas <= 2 -> 3) geçici bozup yeni testin tek başına düştüğünü görerek doğrula; testin kodda yaşayan tek sabiti (2 okta) başlıkta açıkça belirtilmişse [SET] kopyalama kuralı ihlali sayılmaz, not düş.
- 2026-11-29 (PR #722): Salt-okur bir özet satırı için «bilinmiyor asla serbest demez» iddiasını, Athens günü süzgecini (`athensDayOf(...) === today`) geçici `true` yapıp iki testin düştüğünü görerek doğrula; satırın gerçek kaynağının mevcut kilit fonksiyonu (reiLockParcel) olduğunu ve işçinin ayrı WorkerApp'e gittiğini (Today'e hiç girmediğini) kodda kontrol et; WebKit yoksa PW_BROWSER=chromium + PW_CHROMIUM_PATH ile e2e koşar.
- 2026-11-29 · PR #724 ev-26 · «Takım X testi main'de de düşüyor» iddiasını main'in ayrı worktree'sinde aynı komutla yeniden çalıştırmak (workers.spec, ERR_INTERNET_DISCONNECTED icon-192.png) iddiayı kanıta çevirir; mevcut testlerin yardımcıya taşınmasında silinen kontrol olup olmadığı, her değişen satırın eski/yeni karşılığı yan yana okunarak bakılmalı.
- 2026-11-29 · PR #724 ev-26 yeniden denetim · Erişilebilir ad görünen metinle başlamalı (axe label-content-name-mismatch): düğmenin aria-label'ı «{görünen} – açıklama» biçimine konunca hem ekran okuyucu hem axe uyuşur; yerel Chromium'da çevrimdışı testlerin icon-192 hatası ortam artefaktıdır, axe kısmı geçtiyse ayrı ele alınır.
- 2026-11-29 · PR #726 (yönetici kayıt PR'ı) · Yalnızca belge kayıt PR'ında denetimi üç şeye indir: değişen dosya listesi (REPORT + kendi takım kayıtları), sır taraması ve kayıttaki PR numaralarının GitHub'da gerçekten birleşmiş olması; ana dalın kontrol sonucunu combined status'tan değil check-runs'tan oku, çünkü status 'pending' görünse de check-run'lar yeşil olabilir.
- 2026-11-29 · PR #731 ar-2a · «Eksik alan» listesi gibi salt-okur türetmelerde önce yazma yolunu (hangi tabloya, hangi `put`/`buildCorrection` ile) ve Demo korumasını (`readOnly` + `repo.put` outbox kuralı) incele; sonra boşluk-yalnız girdinin eksik sayıldığı ve değer yazılmadığında alanın hiç oluşmadığı testlerini kaynak koşulu geçici bozup test düşüyor mu diye doğrula; WebKit yoksa chromium + PW_CHROMIUM_PATH ile e2e'yi koştur, çevrimdışı ikon hatası ortamdan gelebilir.
- 2026-11-29 · PR #733 ar-2b · Takım yerelde bir testin düştüğünü söylediğinde aynı testi origin/main'de çalıştırmak PR'ın sebep olup olmadığını tek adımda ayırır; PR dosyalarıyla ilgisiz bir ortam hatasını (icon-192 çevrimdışı) RED sebebi yapma, not et.
- 2026-11-29 · PR #735 dv-1 · Takım bir ölçüm sapmasının nedenini («tarihe bağlı») belgeye yazmışsa nedeni eski commit'i aynı sabit saatle ölçtürerek doğrula: eski commit planın sayısını veriyorsa sapma saatten değil aradan geçen kod değişikliklerindendir; `git log <eski>..main -- app/src` hangi PR'ların ekranı değiştirdiğini gösterir.
- 2026-11-29 · PR #735 dv-1 (ikinci çağrı) · RED sonrası düzeltme farkı yalnız bir belge satırıysa kodu yeniden koşturmak yerine farkı `git diff <eski> <yeni> --stat` ile doğrula ve yeni cümledeki her sayıyı kendi ölçümünle karşılaştır.

- 2026-11-29 (PR #744): Kayit PR'larinda raporun yazdigi CI iddialarini (main durumu, kapanan PR, kirmizi job numarasi) gh api ile tek tek dogrula; rapor metnine degil GitHub kaydina guven.

- Kayıt PR'ında REPORT.md'deki PR numaralarını `gh api pulls/N` ile tek döngüde doğrula (state, merged_at); UTC birleşme saatini Atina'ya (+2) çevirerek «bugün» kontrolünü yap.

- Kayıt PR'ı başka bir kayıt PR'ını «kapatıldı» diye anlatıyorsa, o PR'ın denetim anında hâlâ açık olabileceğini not et; kapanış birleşmeden sonra yapılır, RED sebebi değildir.

- Kayıt PR'ında «günlük sınır 12/12» iddiasını GitHub birleşme sayısıyla birebir doğrulamak mümkün olmayabilir (yoğun mod pencereleri, sağ kol işleri); kaynağı durum.json `gunluk.kod_isi` olarak not et, RED sebebi yapma.

- Kayıt PR'ı kırmızı main iddia ediyorsa job log'unda test adı ve satırı grep ile doğrula; önceki yeşil SHA check-run listesiyle karşılaştır.

- 2026-11-29 (#751): Kayit PR'inda 'main kirmizi' iddiasini check-runs ve job logu ile dogrulamak yeterli; iddia ile log birebir tuttu.

- 2026-11-29 (#752): Aralikli test duzeltmesinde duzeltmeyi geri alip yeni testin kirmizi oldugunu kendin calistirarak dogrula (git show eski:dosya > dosya, test, git checkout ile geri al); CI FAILURE CONTEXT sayfa anlik goruntusu yaris iddiasini dogrular.

- 2026-11-30 (#756): Playwright config reuseExistingServer ile eski bir preview sunucusu 4173te kaldiysa kod geri alinsa bile eski derlemeyi sunar ve kirmizi kanit yalanci yesil cikar; geri alma denemesinde once `ss`/curl ile portu kontrol et, yoksa eski kodu ayri outDir e derleyip ayri portta sun.

- 2026-11-30 (#758): CSS ikiz satir silen PR'da 'degerler ayniymis' iddiasini etkin degerle dogrula: dosyayi baglam (selektor/@media) basina ayristirip son-kazanir sozlugunu onceki/sonraki karsilastir; 'kacma denemesi' testini de gecici bir kural ekleyerek (6:1 renk cifti, yeni sabit renk) kirmiziya dusurup dosyayi geri al.

- 2026-11-30 (#760): Bir testin beklentisi degisiyorsa "gevsetme mi, kural geregi mi" ayrimini yeni testin ayni davranisi daha sert dogruladigina bak (burada silinmedi -> dismissed kalir); kirmizi kaniti src dizinini `git checkout <taban> -- src` ile geri alip sonra `git checkout <head> -- src` ve `git checkout -- .` ile temizle.

- 2026-11-30 (#764): `...rest` yerine sütun listesi kullanan değişikliklerde, listede olmayan ama açıkça geri okunan alanları (bbch, prescription_no) her kurucu için ayrı ayrı yokla: bir kurucuda geri okuma var diye kardeş kurucuda da vardır diye varsayma. Düzeltme turunda farkın yalnızca beklenen dosyalar olduğunu `git diff <önceki>..HEAD --stat` ile doğrula.

- 2026-11-30 (#767): Bir maddenin kendi metni çelişiyorsa («silinmez, işaretlenir» ile «koruma yalnızca sunucudan gelen satırlar için aşılır») hangi cümlenin işi tarif ettiğini davranıştan çöz: burada silinen yalnızca telefondaki önbellek kopyasıydı, sunucu kaydı dokunulmadı; çelişkiyi RED değil not yap. Kırmızı kanıt için tabandan `git worktree add --detach` aç, testi kopyala, kök node_modules'u (workspace kökü) symlink'le; işin sonunda worktree'yi kaldır.

- 2026-11-30 (#769): Eski testin beklentisi tersine dönüyorsa ("NO alert" -> "stock_unknown") gevşetme değil sertleştirme olduğunu eski beklentiyi tabana karşı yeni testle çalıştırıp kırmızı sayısını (6) görerek doğrula; src dosyalarını `git checkout origin/main -- <dosyalar>` ile geri alıp `git checkout <head> -- .` ile döndür.

- 2026-11-30 (#771): Yeni kural eski testin "tek çıktı" varsayımını kırdığında süzgeç (kategori/iş kimliği) gevşetme sayılmaz, ancak aynı davranışın yeni testte daha sert doğrulandığını (burada golden DJ-D2 için ayrıca bloğu sayıyor) görürsen; kırmızı kanıtı tabandan `git worktree add --detach`, yeni test dosyasını kopyala, kök node_modules symlink ile üret ve işin sonunda worktree'yi kaldır.

- 2026-11-30 (#782): Yalnız kayıt dosyası değiştiren yönetici PR'ında önce `git diff --name-only origin/main...HEAD` ile dosya listesini, sonra `gh api .../commits/<taban>/check-runs` ve `pulls/<n>` ile rapordaki iddiaları (yeşil taban, birleşen PR, açık PR listesi) GitHub'dan doğrula; rapor sözüne değil API çıktısına güven.

- 2026-11-30 (#794): Rapordaki "sıradaki onaylı iş sayısı" iddiasını durum.json'dan `durum==sirada` ve `onay` dolu süzgeciyle say (toplam sirada uzunluğu 165 başka sayıdır); ilk eleman listenin başı değil, bu süzgeçten geçen ilk iştir.

- 2026-11-30 (#795): Kayıt PR'ında "birleşti" iddiasını `pulls/<n>` içindeki `merged` ve `merge_commit_sha` alanıyla, taban SHA ile eşleştirerek doğrula; kontrol listesi aynı üç API çağrısıyla (check-runs, açık PR listesi, pulls/<n>) kapanır.
- 2026-11-30 · kayıt PR denetimi · Kayıttaki "main kırmızıydı" iddiası CI günlüğündeki başarısız test adı ve iki SHA`nın check-run durumuyla birlikte doğrulanınca yeterli kanıt olur.

- 2026-11-30 (#827): Maddede adı geçen "toplantı sondası" dosyası (reliability.test.ts) tabanda yoksa kırmızı kanıtı yerine yazılan yeni testin kendisiyle ver: `git checkout origin/main -- app/src` ile src'yi tabana al, testi koştur, 3/4 kırmızıyı gör, `git checkout <head> -- app/src` ile geri dön. e2e kapıları sürerken ONAY'a "birleştirme CI yeşili bekler" notunu ekle.

- 2026-11-30 (#834): Tarih biçimi düzelten PR'da yalnız adı geçen dosyalara değil `grep "slice(0, *10)" app/src` ile tüm kalan kullanımlara bak (kalanlar UTC takvim aritmetiği ya da yedek dosya adı, bekleme bitişi değil); sınır testlerinin (21:59:59Z/22:00:00Z) dört telefon saat dilimi altında geçtiğini testi koşarak gör.

- 2026-11-30 (#839): "Update branch" birleşmesinden sonra yeniden onayda `diff <(git diff eskiTaban...eskiHead) <(git diff origin/main...HEAD)` ile PR farkının birebir aynı olduğunu göster; yalnız SHA`yı değil farkı karşılaştır.

- 2026-12-01 (#843): Yerel e2e için WebKit yoksa `PW_BROWSER=chromium PW_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` ile koş (git worktree için kök ve app node_modules symlink); ekran-yükseklik bütçesi PR`larında fixture farkını baseline/budget ayrı ayrı karşılaştır (yalnız budget yükselmeli, DECISIONS «screen-heights: <anahtar>» satırı her anahtar için olmalı).

- 2026-12-01 (#843 yeniden): Main birleşmesinden sonra çakışması çözülen dosyada sahibin ekranının hâlâ aynı sınıfı/testid`yi ve aynı metni verdiğini komşu spec`i (rei-today.spec) koşarak doğrula; yalnız PR`ın kendi testine güvenme.

- 2026-12-01 (#847): Zaman aşımı gibi sabit süre koyan düzeltmelerde, aynı süre başka bir yolu (fotoğraf yükleme) da kesiyorsa kodda yeniden deneme ve yerel kopyanın silinmediği (media_up bayrağı yalnız başarıda) görülmeli; kırmızı testin eski kodla neden kırıldığına bak (burada dışa aktarılmayan sabit yüzünden TypeError, davranış değil).

- 2026-12-01 (#858): «Algılama only» işlerinde kapsamı madde metnine göre tek tek say (ekrana metin yok, kapı değişmedi, hiçbir tüketici bağlanmadı); yeni yerel depolama anahtarı için oturum silme (`localStorage.clear`) ve çakışma yollarını grep ile ara, tam eslint'i kökten koş (takım yalnız değişen dosyaları lint ediyor).

- 2026-12-01 (#861): vitest`i her zaman app/ klasöründen koş (kökten koşunca Playwright spec`leri ve docs probe dosyaları 240 sahte hata verir); «koşulsuz satırı koşullu yap» işlerinde Demo/sunucusuz kolunun eski testlerde aynı metni verdiğini (worker-view.spec) ve hi.json anahtar kapsamını ayrıca doğrula.

- 2026-12-01 (#863): Metin kaldıran PR'da kırmızıyı `git checkout origin/main -- src/i18n` ile eski metne dönüp yeni testin yalnız beklenen anahtarlarda (el/tr/en) kırıldığını gör, sonra geri al; kaldırılan sorunun docs/compliance ve toplantı belgesinde durduğunu grep ile doğrula.

- 2026-12-01 (#865): Yerel silme/anonimleştirme PR'ında sunucu tablosunun (0037) RLS, nullable ve «live» tekil indeks kurallarına bak (soft-delete + undo çakışması), kuyruktaki satırda kişisel veri olmadığını ve eski outbox/audit kopyalarının (sunucuda SQL gerektirir) kapsam dışı kaldığını not et.

- 2026-12-01 (#871): Yeni test ekleyen hata PR'ında düzeltme dosyasını ana daldaki haline döndürüp testlerin kırmızı olduğunu kendin gör, sonra geri koy; mevcut çeviri anahtarı kullanılıyorsa tr/en/el/hi dört dilde varlığını grep ile doğrula.

- 2026-12-01 (#874): Saat sabitleyen test düzeltmesinde eski testi kopyalayıp saati sorunlu ana (00:02 Atina) sabitleyerek kırmızıyı kendin üret; ekranın «bugün» kararı sunucu saatine değil kayıttaki bitiş saatine dayanıyorsa sabitleme hatayı gizlemez, ama sınırın ayrı bir unit testte kapalı olduğunu doğrula.

- 2026-12-01 (#879): Var olan bir uyarıyı değiştiren PR'da eski davranışın hangi koşulda göründüğünü (burada yalnızca bekleyen kayıt, her çiftlikte) yeni koşulla karşılaştır; kapsam madde metniyle uyuşuyorsa özellik kaybı sayma, genişleme/daralmayı not et. Kaynağı ana dalın birleşim tabanına döndürürken origin/main değil merge-base kullan, yoksa başkasının değişiklikleri karışır.

- 2026-12-01 (#896): Yeni bir güvenlik sınırı (gerçek çiftlikte sahte veri yok) için yalnız kapıdaki koşulu okumak yetmez; o yolu kilitleyen bir test var mı diye `git grep` ile ara, yoksa SHOULD yaz. Ortak node_modules repo kökündedir: kazı çalışma ağacına hem kök hem app/ için bağlantı koy.

- bekçi #916 · Gösterim-only işte kanıt, farkta gate/SQL/supply dosyalarının değişmediğini göstermektir; regex genişletmesi, korunan yasaklar (kilit, calm rozeti, data-state) yerinde durunca gevşetme sayılmaz.

- 2026-12-02 · bekçi #922 · Veritabanı PR'ında önce açıklamada geri alma yolunu ara; kod doğru olsa bile kural 10 eksikse RED.

- 2026-12-02 · bekçi #931/#936 · «Yalnız aşağı gider» mandalında iki şeyi kodda ara: baseline ve bütçe birlikte yükselirse test geçer mi, ölçülen içerik boşalınca (daha az kaydırma) yeşil kalır mı; bilinen-ihlal listesinde önce güvenlik öznelerini (rei, unknown-wait) grep'le; taban ilerlediyse birleştirmeden önce güncelle ve CI'ı yeniden koştur.

- 2026-12-02 · bekçi #950 · «Tasarım gereği değişti» diye düzenlenen testin iddialarını satır satır eskisiyle karşılaştır, silinen koşulun yeni testte sınandığını doğrula; çıkış/kilit gibi durumlarda uyarının yenilemeden sonra da kalıp kalmadığına bak.

- 2026-12-02 · bekçi #951 · «Dosyayı değiştirir» diyen içe aktarmada elle yazılan her şeyin (iptal listesi dahil) kalıp kalmadığını ve iki kaynaktan aynı verinin çift sayılıp sayılmadığını ayrı ayrı sına; sayıyı gevşeten e2e değişikliğinde toplamın bilinen değerini sabitle (bekçi «SHOULD» dese de gevşetme birleşmez).

- 2026-12-02 · bekçi #952 · Kalıcı uyarı bayrağının dürüstlüğü yazma sırasıyla belirlenir: sunucuya sormadan önce yaz, yalnız gerçek «closed» cevabında ya da başarılı girişte sil.

- 2026-12-02 · bekçi #958 · Testteki «bilinen gürültü» süzgeci kök nedeni saklar: önce nedeni bul, sonra süzgeci sil; süzgeci genişletme.

- 2026-12-02 · bekçi #959 · Geri bildirim mesajı kullanıcının baktığı satıra konur; listenin altındaki mesaj uzun listede görünmez, test ekran sınırını da ölçmeli.

- 2026-12-02 · bekçi #960 · Aynı büyüklüğü gösteren her ekran tek ortak biçimleyiciyi kullanır; ham sayıyı şablona vermek ekranlar arası tutarsızlık doğurur.

- 2026-12-01 (#918, #919): Belge PR'ında "olduğu gibi/kelimesi kelimesine" iddiasını `tail -n +N dosya | cmp - orijinal` ile bayt düzeyinde doğrula; rapordaki sayıları arşiv dalının kanıt dosyalarında tek tek ara ve kanıt sayısıyla rapor sayısı ayrışırsa (94 ≠ 93) kaynağı belirt.

- 2026-12-01 (#920): "Başladı" ile "bitti" ayrımı getiren PR'da yazma noktasını (`markBackupDone`) grep ile say: tek çağıran onay fonksiyonuysa koruma delinemez; test düzenlemelerinde yalnız eklenen assert satırlarına bak, silinen yoksa gevşetme yoktur.

- 2026-12-02 (#964): Zamanlamaya bağlı bir test düzeltmesinde bekleme yardımcısının sonsuz animasyonda asılıp asılmadığını kaynakta `infinite` aramasıyla doğrula; `expect.poll` zaman aşımıyla düştüğü için asılmaz, kırmızı düğüm görülmediyse PR gövdesinin bunu söylemesi yeterli kanıt sayılır.

- 2026-12-02 (#975): Sunucu sürüm kontrolü gönderen telefon PR'ında mutlu yolun yanında `duplicate` cevabını da dene; sunucu duplicate'te `seq` dönmüyorsa telefonun sürümü eski kalır ve sıradaki düzenleme kendi önceki düzenlemesiyle çatışır. Kayıp-cevap hattını gerçek PG'ye karşı bir probe testle göster.

- 2026-12-02 (#922): Arşiv/erişim gibi bir tetikleyici bir sütuna (user_id) dayanıyorsa, çekmeden önceki eski bir telefon kopyasında (yalnız supabase/tests/phone-columns.json sütunları) o sütunun olmadığını düşün; apply_one tüm satırı yazar, eksik sütun boşalır ve tetikleyici sessizce atlanır (Codex buldu, bekçi kaçırdı).

- 2026-12-02 (#973): create or replace eden migration'da 0037'den beri gelen md5 tanım korumasını ve fonksiyonun search_path'ini (0019: «public, private») ara; korumasız yeniden tanım üretimdeki sertleştirmeyi sessizce geri alabilir.

- 2026-12-02 (#922): Kilidi durumu değiştiren HER yola (arşiv, geri alma, davet kabulü) koy ve iki bağlantılı yarış testini her yön için yaz; koşullu bir UPDATE hiçbir satıra uymazsa kilit almaz. «Kilit sırası ters ama Postgres çözer» diye NIT bırakma: kurban taraf telefonda yeniden denenmiyorsa erişim açık kalır (Codex buldu).

- 2026-12-02 (#973): RPC cevabına yeni alan eklenince kırmızı kanıtı için yeni testleri ESKİ migration dosyasıyla (git show <eski sha>:dosya) çalıştır. Definer yardımcı için sahibi-olmayan, başka çiftlik, anon ve ikinci çağrı (yazma-bir-kez) probe'u yaz.

- 2026-12-02 (#979): Ekranda gösterilen değer için kurallar.md madde 6'ya (tek sayı biçimi, Yunanca virgül) ve mevcut form etiketlerine bak; ham sütun adı ya da noktalı sayı ekrana çıkmaz.

- 2026-12-02 (#981): Üretim için salt-okunur sorguyu sentetik veriyle (bağlı, kopuk canlı, kopuk arşivli, kabul edilmemiş davet) dene; ilgili düzeltme henüz uygulanmadıysa metin «düzeltir» değil «düzeltecek» desin.

- 2026-12-02 (süreç): Bekçi hiçbir koşuda /home/user/aloni'ye yazmaz (iki kez yazdı, yama sağ kolda saklanıp geri alındı); kayıt satırını raporda önerir, sağ kol kayıt PR'ıyla işler.

- 2026-12-02 (#987): Yalnız test ekleyen PR'da eşleme atıflarından birkaçını aç ve bir mutasyonu kendin yinele; kırmızıya dönmeyen test totolojidir.

- 2026-12-02 (#989): «Görünmüyor» diye erken `continue` eden geometri testi hiçbir şeyi kanıtlamaz; kırmızı sayımını main'de kendin çalıştırarak doğrula (rapor 16 dedi, gerçek 12).

- 2026-12-02 (#992): Modül düzeyinde sayaç/zamanlayıcı tutan kodda her setTimeout'un hangi durumda iptal edildiğini yaz; eski kodla testi kendi worktree'nde kırmızı üret, dalgalı test iddiasını --repeat-each=20 ile kendi portunda dene.

- 2026-12-02 (#997): Adres/geri davranışını değiştiren PR'da popstate dinleyicisinin yalnız replaceState kullandığını ve gösterilen çiftlik/sekmeyi değiştirmediğini satır satır doğrula; WebKit'in 100 çağrı sınırı için main ile PR'ın çağrı sayısını sarmalayıcıyla say.

- 2026-12-02 (süreç): Paralel çalışan ajanların yerel sunucularını durdurma; kendi Playwright portunu seç ve reuseExistingServer'ı kapat.

- 2026-12-03 (#1003): Bir işaretin «korunduğunu» söyleyen testte, işareti kaldırıp yeniden derleyerek testin kırmızıya döndüğünü kendin gör; örnek ekran o öğeyi hiç çizmiyorsa test boştur.

- 2026-12-03 (#1006): Toplu yardımcı geçişinde yardımcının tam neyi beklediğini kaynaktaki koşula kadar oku; yeni koruma testini mutasyonla (ör. key={activeFarm}) kırmızıya çevirerek doğrula.

- 2026-12-03 (#1005): CI'da ilgisiz bir shard düştüyse kod incelemesini bitir ama ONAY'ı yeşil yeniden koşuya bağla; «flaky» demek için yeşil koşu kanıtı gerekir.

- 2026-12-03 (#1008): mergeable_state «dirty» ise CI hiç koşmaz; yalnız «Workers Builds» görünmesi yeşil CI değildir.

- 2026-12-03 (#1008): Bütçe testlerinde CI'ın hangi tarayıcıyı koştuğunu önce ci.yml'den doğrula ve o tarayıcının bütçe girdisini esas al; yerel yedek tarayıcının sınırını değil.

- 2026-12-03 (#1012): durum.json değişen PR'da önce `sirada` kayıt sayısını, benzersiz id sayısını ve sırayı main ile karşılaştır; ajan dosyayı yeniden yazınca 195 kayıt çiftlenmişti, satır farkı küçük görünmeyince ilk ipucu pr-size'dı.

- 2026-12-03 (#1007, #1011): gh api'de `{owner}/{repo}` yer tutucusu repo taşındığı için 403 verebilir; her zaman açık `repos/seaevill/Aloni/...` yolu kullan.

- 2026-12-03 (#1015): Kodsuz kapatma PR'ında geliştiricinin kanıtını main kaynağında satır satır doğrula (ör. hash yazımı kalmadı mı, uygulama yalnız popstate mi dinliyor: grep); yalnız koşu sayısına güvenme.

- 2026-12-03 (#1014): «Kararsız test» iddiası için aynı testin bu değişikliğe dokunmayan başka bir dalın CI koşusunda da düştüğünü göster (koşu numarasıyla); yeniden koşturmanın yeşili kanıt değildir, kararı yeni SHA'nın ilk tam koşusuna dayandır.

- 2026-12-03 (#1017): Test yardımcısı «bekle» ekliyorsa sınırını ve zaman aşımında yüksek sesle düştüğünü doğrula (expect.poll iyi; tavansız rAF döngüsü yalnız test zaman aşımıyla düşer, mesajı belirsiz); history.back sarmalayıcısı orijinali senkron çağırmalı.

- 2026-12-03 (#1018): Tembel parça PR'ında üç şeyi ayrı doğrula: parça SW önbellek listesinde (yapı testi), çevrimdışı açılış e2e'si önbellek dışı bırakınca kırmızı oluyor mu, parça inmezse mevcut «tekrar dene» yolu. Dosya yeniden adlandırması bir testin ad sezgisini atlatmak içinse testin asıl iddiasının hâlâ geçerli olduğunu oku.

- 2026-12-03 (#1020): Kaydı «bekletip» kapatan değişiklikte önce sırayı oku: yazım (Dexie + outbox) beklemeden önce mi bitiyor, bekleme sınırlı ve atmaz mı, düğme kilidi finally'de mi bırakılıyor. Modül düzeyinde önbellek görünce anahtarı (çiftlik kimliği) ve işçi ekranının onu hiç içe aktarmadığını doğrula.

- 2026-12-03 (#1022): «Kullanıcı yolu yok» iddiasını küresel öğelerle sına: geri al bildirimi (Toast) sekme değişince kapanmaz; Άλλα'da yapılan bir işlem 5 sn içinde başka ekrandan «Αναίρεση» ile geri alınabilir ve çiftliği o ekran açıkken değiştirir.

- 2026-12-03 (#1023): Kodsuz kapatmada geliştiricinin ölçmediği senaryoyu kendin ölç (ör. ilaçlama kaydı yeni bir Επανείσοδος satırı doğuruyor mu, ilk karede mi çiziliyor); sonuç cümlesi zayıf ölçümü (kısmalı gözlem, 2 kare) olduğundan iyimser anlatıyorsa not et.

- 2026-12-03 (#1024): Kapatılıp kayıt PR'ına taşınan bir PR'da taşınan satırı kaynağıyla bayt bayt karşılaştır (`git diff` çıktılarını eşitle); kayıt metni yeniden yazıldıysa yeni metnin daha dürüst mü yoksa iddiayı büyüten mi olduğuna bak.

- 2026-12-03 (#1025): Kanca testinde preact/hooks taklidi setState ile yeniden çizmiyorsa eski kapanış (stale closure) hataları görünmez; «okuma dönmeden yazılan değer korunur» gibi bir iddiayı kendi küçük sınamanla (okumadan önce yaz, sonra okuma dönsün; yaz ve hemen kapat) dene.
- 2026-12-03 (#1027): Küresel bir «çiftlik değişince sayfayı kapat» etkisi eklenen PR'da, geliştiricinin bir testte düzelttiği yarışın aynı örüntüsünü bütün spec'lerde ara (Demo yükle → hemen sayfa aç); CI'nın tek shard'ında deterministik düşüş görürsen yeniden koşturma, örüntüyü göster.
- 2026-12-03 (hata-90 kanıtı): Bir kanıtı doğrularken kontrol deneylerini kendin kur (aynı rolle düz INSERT, ON CONFLICT'li INSERT, sahip ile aynı op) ve önerilen düzeltmeyi geri alınan bir işlemde dene; tanım korumasının (md5) yeni fonksiyonu gerçekten kapsayıp kapsamadığına ayrıca bak.
- 2026-12-03 (#1028): Bora'ya yazılan bir kontrol sorgusunun yorum cümlesini sorgunun süzgeciyle karşılaştır («active» süzgeci varken «kayıp yok» denemez); her sonuç durumu (beklenmedik olan dahil) yazılı olmalı. Yalnız belge değişen bir commit'te CI kırmızıysa yeniden koşturma: kanıtı yaz, yeni SHA'da taze koşu iste.
- 2026-12-04 (#1054): Bir probe PR'ının sayılarını geliştiricinin raporundan değil job loglarından yeniden say; kök neden iddiasını aynı spec'i eski ve yeni derlemede yan yana koşturarak doğrula (eski kırmızı, yeni yeşil, kaç/kaç).
- 2026-12-04 (#1071): «Yazma reddi» PR'ında kısmi başarıyı kendin üret: ilk yazma geçsin, ikinci (ayar) yazma reddedilsin, iki kez dokun, kayıt sayısını eski ve yeni derlemede karşılaştır (burada ikisinde de 2; yani yeni yol değil, ama hata metni artık «tekrar dene» diyor); sınıf tablosunda «ekran önce değişir» satırlarını işleyicinin set* sırasından yeniden say (job-confirm tablo b, kodda c).
- 2026-12-04 (#1074): Bir dokunuş iki yazma yapıyor ve ret sonrası form açık kalıyorsa iki yazmanın tek işlemde olduğunu, YALNIZ ikinci yazmayı reddeden, iki kez dokunan ve kayıtları sayan bir spec ile kanıtla; spec'i main'de kırmızı gör ve her derleme için önizlemeyi yeniden başlat (aynı porttaki eski sunucu sessizce yanlış derlemeyi test eder).
- 2026-12-04 (#1077): Tablo satırı ekleyen bir kayıt PR'ında push'tan önce sütun sayısını say (yeni metin eski satırın tarih hücresine yapışırsa çıkış ölçütü eski kalır); bir arızayı «ilk deneme düştü, yeniden denemede geçti» diye özetlemeden önce her işin her denemesini tek tek oku; CI hiç başlamamışsa PR'ın çakışmalı (dirty) olup olmadığına bak.
- 2026-12-04 (#1076, #1078): Head ölçümünden önce portun gerçekten boş olduğunu ve sunulan varlık özetinin (asset hash) test edilen derlemeye ait olduğunu doğrula; çift dokunuş korumasını taşıyan bir düzeltmeyi aynı tikte 3 tık + bitişten sonra 1 tık probe'uyla say (1 satır, 2 değil); PR'ın dokunmadığı bir testteki tek yeniden deneme için head'de ve main'de 20'şer koş, «kararsız» değil «tekrarlanamadı» de.
- 2026-12-04 (#1079, #1081): Erken bir korumayı (önce gizle) kaldıran ya da tek yazmayı tek işleme taşıyan bir değişikliği eski ve yeni derlemede probe ile say; sonra kalan her korumayı tek tek ve birlikte bozarak (mutasyon) hangisinin gerçekten koruduğunu ve probe'un kopyayı görebildiğini göster (korumalar kalkınca 1'de kalan probe duyarsızdır); test tohumunun gerçek yolun yazdığı satır olduğunu ve main'deki kırmızının tohumdan değil gerçek kusurdan geldiğini doğrula.
- 2026-12-04 (#1082): «Yeniden denemede aynı satır yazılır» iddiasını yazma fonksiyonunun op'una kadar oku (put 'insert' = Dexie add: aynı kimlikle ikinci yazma çift kayıt yapmaz ama ConstraintError verir ve ekran «kaydedilmedi» der); eklemeli zincirde (düzeltme satırları) yeni uuid'li ikinci yazmanın toplamı ikiye katlamadığını effective() ile doğrula.
- 2026-12-04 (#1085): Bir «okuma reddedildi» testi okuma zincirinin yalnız son adımını reddediyorsa yarım kanıttır: zincirin İLK okumasını da reddet, ardından FARKLI bir girdi yaz; bayat durumu okuyan bütün kardeş yolları (ekle, düzelt, iptal) tek tek yokla; e2e hata süzgecini tek tarayıcının metnine bağlama (WebKit ve Chromium farklı yazar); yeni bir veritabanı yazması varsa CI'daki lint kuralını yerelde de koş.
- 2026-12-04 (#1087): Güvenilmez olduğu için testten bir adım çıkaran bir düzeltmede aynı adımı aynı gün bütün diğer spec'lerde ara ve listeyi kayda yaz (bir sonraki kararsız test zaten o listededir); «uygulama kusuru değil» demeden önce adımın uygulamadaki karşılığını (burada backstack) koddan oku.
- 2026-12-04 (#1085): Bayat durumu düzelten iki katmanı (ekranı kaydedilen sonuçla güncel tutmak ve yazarken depodan okumak) ayrı ayrı mutasyonla dene; biri hiçbir testçe sabitlenmiyorsa yaz. Sayaçlı reddetme yardımcıları (`skip`) aynı anda açık başka ekranların okumalarıyla sayaç paylaşırsa CI'da zamanlamaya bağlı kırılır; retries 0 olan yeni bir testi birleştirmeden önce WebKit'te de tekrarla.
- 2026-12-04 (#1093): İkinci turda yalnız kayıt çakışması çözüldüyse `git diff <eski SHA> <yeni SHA> -- app/` boşsa yerel koşuyu atla; CI kırmızıysa düşen testin spec'ine PR'ın dokunup dokunmadığını ve `retries` ayarını günlükten kontrol et; «testte bekleme» bir uygulama kusurunu gizliyorsa bekleme iddiaya dokunuyor mu, gerçek durumu mu bekliyor, kusur ayrı kuyrukta mı — üçüne de bak.
- 2026-12-04 (#1094): «Bilinmiyor sahip değildir» iddiasını dört yolla kendin yokla: hiç cevap yok, geç cevap, bant varken yeniden yükleme, sahip sayfasını adlandıran adres; geç cevabı gerçek görünen bir olayla taklit et (`target` dolu; çıplak `new Event` Dexie işleyicisini çökertir ve düzeltmenin başarısızlığı gibi görünür); yük altında çıkan bir düşüşü PR'a yüklemeden önce o spec'i tek başına ve çok işçiyle koş.
- 2026-12-04 (#1096): Geliştirici bir gizli düzeltme için «hiç düşerken görülmedi» diyorsa o mutasyonu kendin koş; eski ve yeni spec ikisi de yeşil kalırsa bekleme süs olur — NIT olarak yaz, kanıtlandı deme.
- 2026-12-04 (#1099): «Neden kanıtlanmadı» diyen ve sayı ekleyen bir PR'da sayıları ham günlüklerle karşılaştır ve paydayı sor (burada 40+60 gerçek kontrol koşusu, 100 probe değil); sonra bir beklemenin dürüst mü yoksa tahmin mi olacağına karar ver — yalnız makul olan ve 200'de 0 hata veren bir neden bekleme gerekçesi değildir.
- 2026-12-04 (#1093): Ana dal birleştirildikten sonra düşen test PR'ın dokunmadığı bir spec ise önce ana dalın aynı SHA'daki kendi CI'sına bak; karar ilk koşuya dayanır, yeniden koşturma kanıt değildir.
- 2026-12-04 (#1102): Axe tek adımda kırılıp yerelde doğal koşuda yeşilse, hareketsiz moda (reducedMotion) geçen bir düzeltmeyi bozuk bir renkle (mutasyon) dene; ancak test o zaman da kırmızıysa «kapı gevşemedi» denebilir; WebKit'te kırmızıdan yeşile kanıt yoksa «kanıtlandı» değil «ölçülen yarışla açıklandı» yaz.
- 2026-12-04 (#1104): Bir testteki `if (sayı > 0)` koşulunu kaldıran düzeltmede mutasyonu iki kusurun birleşimiyle kur (geç çizim + bozuk davranış): tek kusurla eski ve yeni spec aynı sonucu verir, fark görünmez; sahte saat kurulu testte gecikmeyi `setTimeout` ile değil gerçek zamanlı bir Worker ile üret; geliştiricinin verdiği iş/shard numarasını o işin kendi günlüğünde ara.
- 2026-12-04 (#1108): Bir test tarayıcı işlevini (rAF gibi) değiştiriyorsa döndürdüğü kimlikler gerçeklerle çakışmamalı; kaynağı «bulunamadı» saymadan önce takılmayı WebKit'te aynı iş içinde önce/sonra tekrarla say — gerçek koşulları kopyalamayan bir probe (0/230) iki yönde de bir şey kanıtlamaz; iptal edilen bir işin sayılarında paydayı ayrıca doğrula.
- 2026-12-04 (#1107): Gösterge için eklenen bir işaretin hem boş listede doğru çıktığını hem okuma başarısız olunca hiç çıkmadığını izle; gecikme probe'unda tetikleyiciyi ekran açıldıktan sonraki ilk okumaya bağla; sahte saat altında `Date.now` donar, bekleme döngüsünde `performance.now` kullan.
- 2026-12-04 (#1110): Yeni bir testi geliştiricinin 15/15'ine güvenerek değil `--repeat-each=20` ve birden çok işçiyle dene; `.first()` gibi gevşek bir seçici yüklenmemiş bir listede komşu gruptaki düğmeye basabilir; `npx vite preview` eski sunucuyu kapatmadan yenisini başlatınca `--strictPort` hata verir ama eski derleme sunulmaya devam eder — her ölçümden önce `curl` ile varlık özetini doğrula.
- 2026-12-04 (#1112): Bir PR'ın dokunmadığı bir spec CI'da tek denemede (retries 0) düşünce o spec'i PR'ın yerel derlemesinde 10 kez koş ve ana dalın kendi CI'ını doğrula; sonra RED değil «birleştirme kapısı» yaz, düşüşü ayrı iş olarak kaydet ve taze bir SHA iste — yeni koşunun yeşili düşüşü açıklamaz; yeni önizlemeyi başlatmadan önce aynı portta kendi eski önizlemen olmadığını `pgrep` ile kontrol et.
- 2026-12-04 (#1115): Bir düğme «bulunamadı» kırmızısında önce basış ve bırakış hedeflerini kaydet; kayıp 60 koşuda bir çıkabilir. Düzeltme bir bekleme ise «ekran hiç açılmazsa spec hâlâ düşüyor mu» mutasyonunu kendin çalıştır — düşmüyorsa bekleme kusuru gizliyordur.
- 2026-12-04 (#1117): Bir mutasyon yeşil kalıyorsa testi eleştir: reddedilen yazma hiç satır bırakmıyorsa «kimlik bir kez üretilir» değişikliği eski hâlinden ayırt edilemez, koruyucu başka koddur. Her güvenlik iddiası için «bu satırı geri alsam hangi test kırılır» diye sor; yoksa SHOULD yaz. PR'ın «şu çağıranlar» listesini kabul etme, tam kümeyi grep ile çıkar.
- 2026-12-04 (#1118): Bir test «öğe yok» diyorsa önce öğenin gerçekten kalktığını mı, «yok» yazan bir öğeyle mi yer değiştirdiğini ayır (bekleterek ekran görüntüsü al). Test sertleştirmesinde geliştiricininkinden farklı bir yoldan mutasyon yap; eski iddianın yakalamadığını yenisinin yakaladığını göstermek gevşetme olmadığının kanıtıdır.
- 2026-12-04 (#1120): «Eski 'Kaydedildi' yazısını temizle» gibi küçük bir düzeltme testin geçtiği yoldan geçmiyorsa korumasızdır: önce başarılı, sonra reddedilen kayıt sırasını kur; satırı silen mutasyon yine yeşilse test eksiktir.
- 2026-12-04 (#1121): «Yok/boş» diyen bir cümleyi denetlerken o cümlenin dışarıda bıraktığı kayıt türünü bul ve onunla sına (önce main'de kırmızı, başarısızlık kurulumda değil metin/durum satırında). Ortak önizleme portlarını başka bir ajan kapatabilir: sonuca güvenmeden önce kendi PID'ini ve servis edilen hash'i yeniden doğrula; temizlikte süreçleri port aralığıyla değil PID ile kapat.
- 2026-12-04 (#1122): Bir kartta iki ardışık yazma varsa (sunucuya yaz, sonra telefondaki kopyayı sil) ve hata mesajı formun içindeyse, form kapandıktan sonra reddedilen ikinci yazmayı kimse görmez; mesajın yeri ve formun kapanma sırası ikinci yazmanın reddiyle de sınanmalı.
- 2026-12-04 (#1124): Yeşil kalan mutasyon her zaman kusur değildir: önce aynı korumanın başka katmanda (örn. `useSubmit` içindeki `running` ref) olup olmadığına bak, sonra NIT mi MUST mı karar ver. Silme gibi geri dönüşsüz akışlarda kütüphanenin kapanma/açılma varsayılanını (Dexie `disableAutoOpen`) kaynak koddan oku.
