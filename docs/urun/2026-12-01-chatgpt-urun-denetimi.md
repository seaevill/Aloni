> Sağ kol notu (2026-12-01): Bora bu dosyayı sohbette gönderdi; metin değiştirilmeden aşağıda. Dosyanın önerdiği `docs/reviews/` yalnız İngilizce belgeler için (CLAUDE.md dil tablosu), bu yüzden Türkçe haliyle burada. Kanıtla karşılaştırma ve 16 görevin eşleştirmesi: `docs/urun/2026-12-01-urun-mukemmelligi.md` bölüm 9. Bu dosya bir görüştür; karar kayıtlarının ve güvenlik kurallarının üstünde değildir.

# ALONI — Independent Product Excellence Audit

**Tarih:** 1 Aralık 2026  
**Kaynak:** ChatGPT ile yapılan ALONI ürün değerlendirmesi  
**Demo:** https://aloni.ormanbora.workers.dev/#/demo/today  
**Repo:** https://github.com/seaevill/Aloni  
**Önerilen repo konumu:** `docs/reviews/CHATGPT-PRODUCT-AUDIT.md`

## 0. Bu dosyanın niteliği ve sınırları

Bu dosya sohbetin bütün ana önerilerini, örneklerini, tasarım maketlerinin anlamını ve karar gerekçelerini Markdown biçiminde aktarır. Birebir sohbet dökümü veya etkileşimli görsellerin aynısı değildir. Kullanıcı önerileri beğenmiştir; bu, her önerinin ayrı ayrı onaylandığı veya üretime alınabileceği anlamına gelmez. Dosya bağımsız bir ürün görüşüdür; mevcut karar kayıtları ve güvenlik kuralları üzerinde önceliği yoktur.

İnceleme GitHub main dalındaki kaynak kodu, proje dokümanları, PR açıklamaları ve güncel ekran görüntüleri üzerinden yapılmıştır. Canlı JavaScript arayüzünde uçtan uca tıklama testi gerçekleştirilmemiştir; üretime alınan sürümün main ile aynı olduğu doğrulanmamıştır. PR'larda bildirilen test sonuçları yeniden bağımsız çalıştırılmamıştır. Puanlar öznel değerlendirmedir; örnek sayılar gerçek çiftlik verileri değildir. Rakip özellikleri ve güncel mevzuat aşağıda doğrulanması gereken araştırma başlıkları olarak verilmiştir.

## 1. Ürün vizyonu

ALONI yalnızca tarımsal kayıt defteri değil, Megara'daki yeşil yapraklı sebze üreticisinin günlük operasyon merkezi olmalıdır. Büyük tarım yazılımlarını taklit etmek yerine daha pratik, hızlı ve anlaşılır olmalıdır.

Beş değerlendirme kriteri: günlük kullanım isteği; görsel profesyonellik; bilgiye ve işlemlere erişim hızı; tarımsal kararların güvenilirliği; zaman, iş gücü ve para tasarrufu.

| Alan | Öznel puan / 100 |
|---|---:|
| Proje mimarisi ve geliştirme disiplini | 88 |
| Görsel tasarım | 76 |
| Navigasyon | 75 |
| Tarımsal güvenlik yaklaşımı | 85 |
| Bilgilerin anlaşılırlığı | 68 |
| Günlük kullanım pratikliği | 65 |
| Karar destek kapasitesi | 58 |
| Ticari potansiyel | 88 |

Ana sorun yeni özellik azlığı değil, mevcut özelliklerin birbirine bağlanmasıdır. Teknik gelişmişlik ile çiftçinin algıladığı kolaylık aynı seviyede değildir.

## 2. Korunacak güçlü yönler

- Krem ve koyu yeşil görsel kimlik; bitkilere özel çizimler.
- Beş bölümlü alt navigasyon (Bugün, Ürünler, Tarlalar, Siparişler, Diğer).
- Ana ekrandan ayrılmadan açılan detay pencereleri.
- İnternetsiz çalışma mimarisi.
- Yönetici ve işçi ayrımı.
- İlaçlama sonrası bekleme ve yeniden giriş kontrolleri.
- Bilinmeyen değerlerin sıfır kabul edilmemesi.
- PR #906 ve #912: dokunulabilir görünen satırların gerçek etkileşimli öğeler olması.
- PR #911: 14 px metinden 16 px metne geçişle okunabilirlik artışı.

Mevcut tasarımı sıfırdan değiştirmek yerine üzerine inşa edin.

## 3. Bugün ekranı: bilgi hiyerarşisi

PR #911'de bildirilen demo ölçümü 375 × 812 px görünümde Chromium 2.079 px, WebKit 2.050 px içerik yüksekliğidir. Chromium yaklaşık 2,56 ekran yüksekliğidir. Uzun sayfa tek başına hata değildir; problem kritik kararların sayfaya dağılmasıdır. Ekran yüksekliği ölçüleri önem sırası ve erişilebilirlik pahasına bir hedef haline gelmemelidir.

Sabah çiftçi şu cevapları arar: Bugün hangi işler yapılacak? Siparişleri karşılayabiliyor muyum? Hangi tarlalarda çalışma kısıtlaması var? İşçileri nereye yönlendirmeliyim? Dünden kalan iş var mı?

### Önerilen konsept (örnek veriler)

```text
Bugün                        [Bildirim]
ΑΛΩΝΙ · Megara çiftliği
┌────────────────────────────────────┐
│ Günaydın, çiftliğinizin özeti       │
│ 4 bekleyen iş    48 eksik kasa      │
│ 9–17°C · rüzgâr 12 km/sa           │
└────────────────────────────────────┘
[!] Dikkat gerektiren 2 tarla  >
    Çalışma kısıtlamalarını inceleyin

Siparişlerin durumu        Ayrıntılar
Yarınki sevkiyat          72/120 kasa
[████████████░░░░░░░░] 60%
Siparişleri tamamlamak için 48 kasa gerekli.

Öncelikli işler           Tüm işler
Ispanak hasadı                         >
Pachi · 24 kasa planlandı · Elena
Sulama kontrolü                        >
Megara · 2. tarla · Nikos

[Hasat kaydet]    [İş ata]
Bugün | Ürünler | Tarlalar | Siparişler | Diğer
```

Görsel yaklaşım: krem zemin, koyu yeşil özet kartı, beyaz iş kartları, yeşil bitki ikonları, belirgin sayı ve metin hiyerarşisi, mevcut tasarım sisteminin korunması. Kritik güvenlik uyarıları her koşulda öncelikli ve erişilebilir olmalı. Bu maket mevcut Yeni ilaçlama eyleminin kaldırılması talimatı değildir; ilaçlama kaydına erişim korunmalıdır. Rakamlar ve görevler kurgusaldır. Sipariş açığı, fiziksel stok ve planlanan hasat birbirine karıştırılmamalıdır.

## 4. İnsan dili ve yerelleştirme

Referans: `docs/i18n/VOICE.md`. Doğal cümlelere geçiş doğru; ancak teknik etiketleri aşırı uzun cümlelerle değiştirmek yeterli değildir. Bilginin ilk katmanını kısa tutun, ayrıntı ve belirsizlik açıklamasına erişimi koruyun.

| Mevcut / örnek ifade | Önerilen ifade |
|---|---|
| Bugün hiç kesim yazılmadı | Bugün henüz hasat kaydı yok |
| Olgun olup olmadığını bilmiyoruz | Hasat olgunluğu henüz kontrol edilmedi (yalnız gerçekten doğrulanmış kontrol verisi varsa) |
| Bekleme süresi olmayanlar | İlaçlama bekleme durumu (genel bölüm adı olarak; her durum ayrı gösterilmeli) |
| Yarın 2 · Daha sonra 2 | Yaklaşan 4 iş (tarih ayrımı detayda korunmalı) |
| Kasa, tüm kayıtlı | Sezon boyunca kaydedilen hasat (veri gerçekten sezonu kapsıyorsa) |
| + Ata | İş ata |
| Sinyal olmadan da hazır | İnternet olmadan çalışabilirsiniz |

Yunanca öncelikli; Türkçe ve İngilizce anlamı eşdeğer olmalı, işçi dillerinde güvenlik metinleri ayrıca kontrol edilmeli. Her metin ne oldu, neden önemli, şimdi ne yapabilirim sorularından birine cevap versin. Kayıt yok = sıfır değildir. PHI süresinin bitmesi hasat olgunluğu veya genel güvenlik garantisi değildir. Güvenlik terminolojisini ziraat mühendisiyle doğrulamadan değiştirmeyin.

## 5. Özellikler ve eksik bağlantılar

### A. Ürün yaşam döngüsü — çok yüksek öncelik

Ekim başlangıcı, gelişim aşaması, gerçek hasat kayıtları ve sonraki kontrol tarihi görsel zaman çizelgesinde. Örnek: Ekim → Gelişim → Kontrol (bugün) → Hasat (planlanacak) → Yenileme. Olgunluk, hasat uygunluğu ve ilaçlama kısıtlamaları ayrı tutulmalı. Mevcut tarla/ekim zaman çizelgeleri ve hedef özellikleri önce denetlenmeli; tekrar yazılmamalı.

### B. Siparişten hasada iş akışı — çok yüksek öncelik

Sipariş ile doğrulanmış fiziksel stok ve hasat planı karşılaştırılır; eksik miktar yönetici onaylı taslak iş emrine çevrilebilir. Sipariş → Depo kontrolü → İhtiyaç → Hasat planı ve iş atama → Gerçek hasat kaydı → Sevkiyat ve gelir kaydı. Örnek: 120 kasa sipariş, 72 doğrulanmış kasa, 48 kasa eksik. İşçi 48 kasa kestiğinde yönetici ekranı, ürün geçmişi ve ilgili stok kaydı gerçek varış yerine göre güncellenmeli. Hasat edilmiş, depoda, sevk edilmiş, sipariş edilmiş ve planlanan miktar farklı şeylerdir. Aynı bilgi iki kez girilmemeli; mükerrer kayıt ve stok ayırma kontrolü gerekli. Otomatik ilaçlama veya hasat güvenliği kararı verilmemeli.

### C. Fotoğraflı tarla günlüğü — yüksek öncelik

İşçi gözlem fotoğrafını tarlaya, ekime, tarihe ve açıklamaya bağlayabilmeli. Ziraat mühendisi için inceleme olanağı (mevcut rol politikasını değiştirmeden önce değerlendirin). Otomatik hastalık teşhisi kesin gerçek gibi sunulmamalı.

### D. Akıllı sulama günlüğü — yüksek öncelik

Son sulama, yağış, sulama süresi, ölçülen veya tahmini su tüketimi, toprak gözlemleri. Ölçüm ile tahmin etiketleri ayrılmalı. Öneri eşikleri ziraat mühendisi tarafından doğrulanmalı; imzasız kural karar veya bildirim üretmemeli.

### E. Ürün bazlı kârlılık — orta-yüksek öncelik

Satış geliri, işçilik, gübre, ilaç, fire, kasa başına maliyet ve ürün/tarla bazlı operasyon marjı. Örnek haftalık görünüm: gelir €2.840, üretim giderleri €1.460, operasyon kazancı €1.380, marj %48,6. Örnek ürün kazançları: maydanoz €420, ıspanak €350, dereotu €260, kereviz €210, roka €140. Gerçek muhasebe değildir; maliyet dağıtım yöntemi açık olmalı, eksik giderler varsa net kâr iddiası olmamalı.

## 6. Rakip araştırması (bağımsız doğrulama gerekli)

- Farmable — https://farmable.tech/ — mobil görev, tarla, ilaçlama ve hasat kayıtlarının kolaylığı.
- Tend — https://www.tend.com/ — birbirini takip eden ekimler ve üretim planlama.
- AGRIVI — https://www.agrivi.com/ — ürün ve tarla bazında ekonomik verimlilik.
- Farmbrite — https://www.farmbrite.com/crops — hızlı saha veri girişi ve çevrimdışı kullanım.

Bu liste kıyaslama hipotezidir. Güncel özellikler, fiyatlar ve Yunanistan uygunluğu resmî kaynaklarla yeniden doğrulanmalı. ALONI'nin hepsinden çok özellik sunması değil, hedef üreticiler için daha kolay olması amaçlanmalı.

## 7. Yapay zekâ yaklaşımı

Bağımsız bir sohbet ekranından önce üç somut kullanım:

1. Sesli kayıt: “Nikos bugün Pachi'den 24 kasa ıspanak kesti, 12 kasayı depoya götürdü.” Taslak: işçi Nikos, ürün ıspanak, tarla Pachi, hasat 24, depoya giden 12, kalan miktarın konumu belirtilmedi. Kullanıcı onaylamadan kayıt yazılmamalı. Eksik bilgi uydurulmamalı.
2. Sabah özeti: “Yarınki siparişleriniz için 48 kasa eksik. Bugün tamamlanması gereken 4 iş var. İki tarladaki çalışma kısıtlamalarını kontrol edin.” Yapılandırılmış veriden deterministik şablon ile başlanabilir.
3. Haftalık analiz: “Geçen haftaya göre maydanoz satışları %12 arttı. Ispanak işçilik giderleri yükseldi.” Tamamen örnek; hesaplamalar izlenebilir, veri yeterliliği görünür olmalı.

Yapay zekâ doz, ürün seçimi, PHI/REI kısaltma, kesin hastalık teşhisi, hasat güvenliği veya imza/denetim konusunda kendi başına karar vermemeli. Mevcut güvenlik kuralları korunmalı.

## 8. Elektronik ilaçlama kayıtları

AB 2023/564 ve değişiklik 2025/2203 çerçevesinde 1 Ocak 2027 elektronik kayıt geçişi önemli bir fırsat olarak değerlendirilmiştir. Kesin yükümlülük, istisnalar, geçiş süresi ve Yunanistan'ın kabul ettiği elektronik format resmî kaynaklar ve yetkili ziraat danışmanı tarafından doğrulanmalı. Resmî mevzuat doğrulanmadan uyumluluk iddia edilmemeli.

Örnek denetim ekranı: 38 tamamlanmış, 2 eksik kayıt; ürün ve ruhsat numarası, uygulama tarihi, miktar ve alan, tarla ve bitki bilgileri; eksik alanların tamamlanması ve makine tarafından okunabilir dışa aktarma. Bu alan listesi kapsamlı mevzuat kontrol listesi değildir. Mevcut kayıt merkezi ve dışa aktarma yetenekleri önce incelenmeli. Öncelik mevzuat takvimi nedeniyle paralel erken değerlendirme olmalıdır.

## 9. Teknik ve geliştirme süreci eleştirileri

PR #913 inceleme sırasında açık; son PR'larda 1.377 başarılı birim testi raporlanmış. Çok PR/test olması ürün başarısı değildir. #904 istemci tarafı işçi yetki kontrolü; #913 erişilebilirlik/focus dönüşü. Backend yetki güvenliği bunlardan bağımsız denetlenmeli. #913'ün PR açıklamasında tam e2e çalıştırmada 565 başarılı, 14 başarısız test raporlanmıştır; çoğu mevcut ortam ve main'de de görülen offline/kurulum sorunları, biri bilinen yarış durumu olarak açıklanmıştır. Bunlar yeniden doğrulanmadan kapanmış sayılmamalıdır.

| Risk | Öneri |
|---|---|
| Sürekli küçük tasarım değişiklikleri | Tasarım standartlarını sabitlemek |
| Ekran yüksekliği sınırlarının artırılması | Bilgi hiyerarşisini yeniden incelemek |
| Aynı bilgilerin farklı ekranlarda olması | Ortak bileşenler, tek veri kaynağı |
| Otomatik testlere aşırı güven | Gerçek çiftçi/işçi senaryoları |
| Telefon ve sunucu verileri arasındaki fark | Kayıp, tekrar, çakışma ve senkronizasyon testleri |
| İstemci rol kontrolü | Sunucu tarafı yetkileri ve RLS bağımsız testleri |

Doğrudan üretim verisine erişim veya müdahale yok. Projenin CLAUDE.md, ANAYASA.md, kod standartları ve onaylı iş akışları geçerli. Sağ kol koordinasyon yapmalı; geliştiriciler mevcut iş bölümüne uygun ilerlemeli. Mevcut testleri gevşetmeyin, sadece rapor için paralel ve mükerrer iş başlatmayın.

## 10. Yol haritası — 16 görev (öneri)

### Faz 1 — Kullanılabilirlik
- [ ] Bugün ekranının bilgi hiyerarşisini düzenle.
- [ ] İş kartlarına doğrudan eylemler ekle.
- [ ] Yunanca metinleri gerçek çiftçilerle test et.
- [ ] Hasat kaydı süresini ölç.

### Faz 2 — Operasyon bütünlüğü
- [ ] Sipariş ve hasat ihtiyacını eşleştir.
- [ ] İş atama ve hasat kayıtlarını bağla.
- [ ] Depo ve sevkiyat tutarlılığını doğrula.
- [ ] İnternetsiz veri ve senkronizasyon testleri.

### Faz 3 — Tarımsal zekâ
- [ ] Ekim yaşam döngüsü ve olgunluk kontrolü.
- [ ] Fotoğraflı tarla günlüğü.
- [ ] Sulama geçmişi ve ölçümler.
- [ ] Elektronik ilaçlama kayıtları (mevzuat incelemesi daha erken/paralel yapılmalı).

### Faz 4 — Ticari ürün
- [ ] Ürün bazlı maliyet ve kârlılık.
- [ ] Sesli veri girişi.
- [ ] 5–10 çiftçiyle pilot çalışma.
- [ ] Kurulum ve eğitim süreçlerini sadeleştir.

Her görev önce mevcut durumla eşleştirilsin: tamamlandı / kısmen mevcut / eksik / riskli / ertelenmeli. Tamamlanmış işi yeniden kuyruğa almayın.

## 11. Başarı hedefleri (ölçülmüş mevcut performans değil)

| İşlem | Önerilen hedef |
|---|---|
| Sabah çiftliğin durumunu anlamak | 5 saniye |
| Hasat kaydetmek | 10–15 saniye |
| İşçiye görev atamak | 15 saniye |
| Tarla durumunu görmek | 2 dokunuş |
| Sipariş açığını belirlemek | 5 saniye |
| İnternet kesintisi ve geri dönüş testinde veri kaybı | %0 |
| Kritik güvenlik senaryoları | %100 test başarısı |

Önce mevcut süreleri ölç, sonra hedefleri gerçek görev karmaşıklığına göre ayarla. Güvenlik kontrollerini kaldırarak hız kazanma. Otomatik test başarısı sıfır gerçek dünya riski anlamına gelmez.

## 12. Claude Code'a görev metni — Product Excellence Program

Mevcut geliştirme sürecimizi yeniden değerlendirin. Temel amacımız daha fazla özellik eklemek değil, çiftçinin daha az zaman ve enerji harcayarak günlük operasyonlarını yönetmesini sağlamaktır.

Mevcut tasarım kimliğini, güvenlik kurallarını, veri mimarisini ve yetkilendirme sistemini koruyun. UX tasarımcısı, ürün yöneticisi, çiftçi, ziraat mühendisi, yazılım geliştiricisi ve kalite denetçisi perspektiflerinden değerlendirin.

- Bugün ekranını günlük operasyon merkezi olarak yeniden değerlendirin.
- Kritik güvenlik uyarılarını, sipariş açıklarını ve öncelikli işleri ilk bakışta anlaşılır hale getirin.
- Aynı bilginin gereksiz tekrarını belirleyin.
- Yunanca, Türkçe ve İngilizce dili doğal, kısa ve eyleme yönelik hale getirin.
- Sipariş, iş atama, hasat, depo ve sevkiyat arasındaki bağlantıları inceleyin.
- Mevcut özellikleri yeniden geliştirmeden eksik bağlantıları tespit edin.
- Gerçek kullanıcı senaryolarıyla işlem süreleri ve dokunma sayılarını ölçün.
- Mobil cihazlarda çevrimdışı çalışma, senkronizasyon ve kayıtların korunmasını test edin.
- Yeni özelliklerden önce mevcut fonksiyonların kullanılabilirliğini değerlendirin.

İlk çıktı: mevcut durumun kanıta dayalı raporu, önceliklendirilmiş geliştirme listesi, alternatif ana ekran tasarımları. Her öneri için çiftçiye somut fayda, uygulama maliyeti, risk ve başarı ölçütü belirtin. Mevcut testleri gevşetmeyin. Güvenlik kurallarını değiştirmeyin. Üretim ortamına doğrudan müdahale etmeyin.

Amacımız teknik olarak etkileyici görünen bir uygulama değil, çiftçinin kullanmadığı zaman eksikliğini hissettiği bir uygulamadır.

## 13. Kaynak dağılımı önerisi

- %40: Kullanım kolaylığı ve tasarım.
- %30: Mevcut özelliklerin birbirine bağlanması.
- %20: Güvenilirlik ve gerçek saha testleri.
- %10: Yeni özellikler.

Bu dağılım ölçülmüş bütçe değildir; tartışma başlangıcıdır. Güvenlik ve mevzuat ihtiyaçları gerektiğinde önceliği değiştirir.

## 14. Kaynaklar ve doğrulama noktaları

- https://github.com/seaevill/Aloni/blob/main/app/src/ui/Today.tsx
- https://github.com/seaevill/Aloni/blob/main/docs/design/v2/PLAN.md
- https://github.com/seaevill/Aloni/blob/main/docs/i18n/VOICE.md
- https://github.com/seaevill/Aloni/blob/main/CLAUDE.md
- https://github.com/seaevill/Aloni/pull/904
- https://github.com/seaevill/Aloni/pull/906
- https://github.com/seaevill/Aloni/pull/909
- https://github.com/seaevill/Aloni/pull/911
- https://github.com/seaevill/Aloni/pull/912
- https://github.com/seaevill/Aloni/pull/913
- https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/dl-1-sheets-after-tr.png
- https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/dl-1-what-happened-after-tr.png
- https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/dl-1-what-happened-size-after.png
- https://github.com/seaevill/Aloni/blob/main/docs/design/v2/shots/hata-47-after-field.png

Sonuç: ALONI'nin rekabet avantajı çiftçinin zihinsel ve operasyonel yükünü azaltmasıdır. Bu rapor, geliştirme kuyruğunu doğrudan değiştiren bir talimat değil; önce doğrulanması, mevcut işlerle karşılaştırılması ve kullanıcı kararına sunulması gereken bağımsız bir incelemedir.
