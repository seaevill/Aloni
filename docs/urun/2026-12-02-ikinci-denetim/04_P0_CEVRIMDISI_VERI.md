# P0 — Çevrimdışı veri bütünlüğü (ev-38)

Gece raporu (s. 5, 18–21), iki telefon aynı kaydı çevrimdışı düzenlediğinde değişikliklerden birinin kaybolabildiğini ve senkronizasyonun çalışıyor görünebildiğini bildiriyor. Tek cihazlı başarı çok cihazlı güvence değildir. Bu konu #922'deki eski roster paketinin arşivi geri açmasıyla ilişkilidir.

## Önerilen çözüm araştırması

| Model | Artısı | Riski / şartı |
|---|---|---|
| Sürüm kontrolü (optimistic concurrency) | Eski paketi tanır ve sessiz ezmeyi engeller | Başarısız kayıt için açık çözüm akışı gerekir |
| Alan bazlı güvenli birleşim | Ayrı alanlar düzenlenirse iki değişiklik korunabilir | Aynı alan, birbirine bağlı alanlar ve güvenlik statüleri otomatik birleşmemeli |
| Olay/işlem kaydı + idempotency | Hasat/ilaçlama gibi append-only olaylarda tekrar gönderimi önler | Aynı olayla farklı gerçek olayların ayrılması; mevcut modele uygunluk |
| Çakışma çözüm ekranı | İnsan kararı gerektiğinde iki sürümü gösterir | Basit dil, yetki ve veri kaybı önleme; günlük akışa yük bindirmemeli |

Önerilen yön: değiştirilebilir kayıtlar için sunucu sürümü ve beklenen sürüm kontrolü; farklı alanların birleşimi yalnız güvenli olduğu ispatlanırsa; aynı alan/güvenlik kararı için açık çatışma ve yetkili çözüm. Append-only kayıtlar için benzersiz işlem kimliği ve idempotent yeniden gönderim. Bu mimari öneridir, mevcut şema incelenmeden uygulanmaz.

## Senaryolar

- D-01: A tarla adını, B alanını günceller; farklı sırayla çevrimiçi olurlar. Her iki veri korunur veya açık çatışma oluşur, sessiz kayıp olmaz.
- D-02: A ve B aynı alanı farklı değerlere değiştirir. Sistem iki değeri ve kayıt durumunu saklar; yetkili kullanıcı bilinçli seçim yapar.
- D-03: A arşivler, B eski satırı gönderir; arşiv ve erişim geri açılmaz. #922 testiyle ortak güvenlik kapısı.
- D-04: Hasat kaydı gönderilir, cevap kaybolur, telefon yeniden gönderir. Aynı işlem iki kez sayılmaz. İki ayrı gerçek hasat birleşip kaybolmaz.
- D-05: Sinyal kesintisi, tarayıcı kapanması, cihaz yeniden açılışı, sıra dışı paket sırası, aynı paketin tekrarı, hesap değişimi. Bekleyen kayıtlar doğru hesaba bağlı kalır; yanlış çiftliğe gönderilmez.
- D-06: İşçi yetkisi kesilirken kuyrukta işlem kalmıştır. Sunucu yetkisiz güncellemeyi reddeder; cihaz gerçeğe aykırı “gönderildi” göstermez.
- D-07: Yedek dışa aktarma, kaydetme onayı, geri yükleme, boş/dolu kurulum, eksik veya bozuk dosya; gerçek veri değil sentetik veriler. Yedek alınmış sayılması için mevcut açık onay korunur.

## Kullanıcıya görünür durumlar

“Telefonda kaydedildi”, “Gönderilmeyi bekliyor”, “Sunucuya gönderildi” ve “Çakışma var / işlem gerekli” birbirine karıştırılmamalı. Başarısız gönderim sıfır veri, tamamlanmış kayıt veya otomatik silme anlamına gelmez. #938 çipinin gerçek kayıt sayma davranışı korunmalı; ayrıntıda hangi kayıtların gönderilemediği anlaşılmalı. Yerel saklama tek başına yedek değildir. Yedeğin ikinci konumu sahibi tarafından onaylanır; kişisel veriler, saklama süresi ve geri yükleme sorumluluğu belirlenir.

Geçici kullanım önerisi: tarla ve ekim gibi değiştirilebilir kayıtlar bir yönetici cihazından düzenlensin; yedek alınsın ve geri yükleme denemesi sentetik ortamda yapılsın. Bu, çözümün yerine geçmez. Hasat düzeltme append-only düzeltme olaylarıyla tasarlanmalı, geçmiş silinmemeli; yeni SQL ve yetki testleri gerektiriyorsa sahip onayı beklenmeli.
