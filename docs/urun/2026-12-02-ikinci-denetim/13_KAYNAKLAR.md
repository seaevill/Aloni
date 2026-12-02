# Kaynaklar ve inceleme sınırları

## Birincil kaynaklar

1. **Aloni — Gece Raporu (2 Aralık 2026)**, 23 sayfa, kullanıcının sağladığı PDF. S. 1–3: özet, 47 PR, önceki önerilerle uzlaşma/ayrışma; s. 4–8: güvenlik ve işlem bulguları; s. 9–16: önce/sonra ve B önizlemesi; s. 17–18: ölçümler; s. 19–21: eksikler ve K kararları; s. 22–23: yol haritası ve gelecek kapasitesi. ZIP içinde `sources/ALONI_GECE_RAPORU_2026-12-02.pdf` olarak değiştirilmeden bulunur.
2. Kullanıcının sabah durum güncellemesi: #964, #966, 11:06 tasarım incelemesi (375 px Demo), 2.013 / 3.146 / 5.133 / 6.694 px; ilk iş 1.212 px, hata-61 sırada. Bu sayılar ayrı bir cihaz testi ile yeniden ölçülmedi.
3. İlk bağımsız ChatGPT ürün denetimi, 1 Aralık 2026. ZIP içinde `sources/ALONI-CHATGPT-PRODUCT-AUDIT.md`. Bu ikinci paket sonraki kanıtla bazı görüşleri revize eder; önceki öneriler çakışıyorsa yeni gerekçe ve mevcut repo kuralları esas alınır.

## İncelenen GitHub referansları

- https://github.com/seaevill/Aloni — ana depo; güncel kaynak gerçekliği her yeni oturumda kontrol edilir.
- https://github.com/seaevill/Aloni/pull/922 — erişim güvenliği; PR açıklaması, SQL patch, CI ve yorumlar incelendi. Son head 0cfd73ccf3571ca8ec4c9ed62af042c80aac9e46. S-01 bilinen sınır, S-02/S-03 kod çıkarımı; yeni testler çalıştırılmadı.
- https://github.com/seaevill/Aloni/pull/922#issuecomment-7326819572 — bekçi ONAY; Codex bekleniyor.
- https://github.com/seaevill/Aloni/pull/934 — B önizleme; son head 8c06895e001b4aada4821f403ed3937b9b85b201. İlk açıklama ile son yorumun sipariş gösterimi farklı; son commit doğrulanmalı.
- https://github.com/seaevill/Aloni/pull/934#issuecomment-7330498982 — yalnız önizleme onayı; + kayıt düğmesi için doğrudan bağlantı şartı.
- https://github.com/seaevill/Aloni/pull/934#issuecomment-7329687882 — Cloudflare önizleme bağlantısının kaynağı.
- https://github.com/seaevill/Aloni/pull/963 — gece raporu ve görselleri; https://github.com/seaevill/Aloni/pull/964 ve https://github.com/seaevill/Aloni/pull/966 — test onarımları; https://github.com/seaevill/Aloni/pull/968 — sabah tasarım incelemesi kaydı.
- https://github.com/seaevill/Aloni/pull/931 ve https://github.com/seaevill/Aloni/pull/936 — dokunma bütçesi / ilk ekran sözleşmesi; rapordan aktarılmıştır.
- https://github.com/seaevill/Aloni/blob/main/CLAUDE.md — mevcut şirket ve üretim kuralları; https://github.com/seaevill/Aloni/blob/main/docs/i18n/VOICE.md — dil; https://github.com/seaevill/Aloni/blob/main/docs/design/v2/PLAN.md — tasarım planı.

## Sınırlar

Bu teslimat önceki konuşmadaki GitHub incelemesini ve kullanıcı raporunu düzenler, genişletir. Canlı demo üzerinde doğrudan tıklama, SQL testi, bağımsız CI tekrar çalıştırması, saha ölçümü, Codex değerlendirmesi veya yeni mevzuat doğrulaması yapılmadı. Bağlantı mevcut PR yorumunda görüldü; çalışırlığı doğrulanmadı. Puanlar öznel; ekran hedefleri öneri ve mevcut plan değerleri; örnek görevler gerçek kayıt değildir. Yeni S/D/U testleri, yol haritası ID'leri, çakışma mimarisi ve karar kapıları bu paketin ilave önerileridir; uygulanmış kod değildir. Organizasyon, zamanlayıcı, GitHub ve üretim veritabanı değiştirilmedi. PDF ve ZIP aynı öneri bütünlüğünü taşır; ZIP kaynak belgeleri ve doğrudan uygulanabilir Markdown dosyalarını ayrıca içerir.
