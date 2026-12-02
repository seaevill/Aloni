# P1 — Σήμερα / Bugün: B operasyon merkezi

## Karar

B adayını destekliyorum, doğrudan birleştirmiyorum. #934 gözlem sırasında açık, mergeable=true ve birleştirilmemişti. Son head `8c06895e001b4aada4821f403ed3937b9b85b201`; bekçi yalnız önizlemeye ONAY verdi. Cloudflare botundaki gerçek preview bağlantısı: https://1c78b918-aloni.ormanbora.workers.dev/?today=b#/demo/today (çalışırlığı bağımsız doğrulanmadı). Ana dal ile yeniden uyumlandırın ve güncel bağlantıyı raporlayın. #934 gövdesindeki eski toplam-kasa açıklamasına değil son commit ve bekçi yorumuna bakın; son yorum ürün çeşidi sayısı ve ürün isimleri olduğunu bildiriyor.

## Referans B yerleşimi (375 px, örnek demo)

| Blok | Rapor s. 14, y aralığı |
|---|---|
| Yasak / REI | 128–196 |
| Bilinmeyen bekleme satırları | 204–329 |
| Yarın sipariş edilen ürünler | 338–426 |
| Gecikmiş işler | 426–492 |
| Bekleme durumu | 492–580 |
| Yükleme ve kayıt düğmeleri | 589–645 |
| Hava | 649–717 |

Raporun 12–16. sayfalarındaki B tasarımı: güvenlik ilk sırada; beyaz tek grupta üç büyük sayı; sipariş verilen ürün çeşidi, geciken iş, bekleme durumu; iki koyu eylem düğmesi; kısa hava satırı. Koyu yeşil dev özet kartı ve ürünler arası toplam kasa açığı kullanılmaz. 320 px'te hava satırı aşağı taşabilir; güvenlik ve önemli işlemler önceliklidir. Eski A/C değerlendirmesi: A'da geciken işler aşağıda, C'de sipariş/iş satırları küçük ekranlarda kesiliyor. B karşılaştırmada en iyi adaydır; gerçek saha sonucu henüz yoktur.

## İşlev ve güvenlik kabulü

- B, mevcut güvenlik hesaplarını aynen kullanmalı; her REI uyarısı görünür olmalı. Bilinmeyen bekleme satırlarına sınır uygulanıyorsa kritik uyarılar saklanmamalı; kalabalık veri senaryosunda güvenlik önce gelir. Hiçbir görsel hedef güvenlikten üstün değildir.
- `+ Καταγραφή` mevcut gizli FAB'ı programatik tıklamak yerine ortak ekleme akışını doğrudan açmalı (bekçinin son yorumu). Yeni paralel işlev yazılmamalı.
- “Φόρτωση σήμερα” 12:00 sonrası da gerçekten bugünkü yüklemeyi açmalı veya etiket ve açılan gün açık biçimde aynı olmalı. #928 ile uyum doğrulanmalı.
- Aynı veri kaynağından ürün bazında sipariş, depo ve kesim olguları. Güvenli hasat uygunluğu ile olgunluk ve sipariş ihtiyacı karıştırılmamalı.
- Görev, tarla, bekleme satırı, sipariş ve kayıt akışlarında geri tuşu, odak geri dönüşü, 44 px dokunma alanı, ekran okuyucu ve çevrimdışı erişim testleri. İlk yükleme bütçesi 209.000 bayt için ölçüm ve lazy chunk davranışı; bütçeyi keyfi yükseltmeyin.

## Karşılaştırmalı üç sabah denemesi

A ve B aynı demo veri setinde, 375 × 812 veya kullanıcının gerçek telefonu ile, aynı görevler ve zaman bağlamıyla denenir. Sıra etkisini azaltmak için A/B sırasını değiştirin. “Giriş yasağı nerede?”, “Yarın hangi ürün sipariş edilmiş, hangisi beklemede?”, “Geciken iş var mı?” soruları için doğruluk, ilk doğru cevap süresi, dokunma, kaydırma ve tereddüt kaydedilir. Yalnız hız değil, güvenlik ve yanlış cevap sayısı değerlendirilir. 3 sabah küçük örneklemdir; sonuç sahibi kararını destekler, evrensel kanıt değildir.

## İlave tasarım fikri

Ana ekran ilk ekran sözleşmesi: kritik güvenlik → ürün bazlı iş ihtiyacı → gecikmiş işler → doğrudan kayıt → hava. Kalabalık uyarı durumunda işlerin 450 px benzeri hedefe sığması zorlanmaz; bütün gerekli uyarılar erişilebilir ve görünür kalır. Alt bölgede mevcut kesim listesi, işler, “Bugün ne oldu”, geçmiş ve kayıt defteri durur. Bilgi kaybı yok, gereksiz tekrar yok. B varsayılan yapılmadan önce sahibin açık tercihi ve güncel testler gereklidir.
