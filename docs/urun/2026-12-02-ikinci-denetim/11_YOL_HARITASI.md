# Bağımlılıklı yol haritası ve gelecekteki yetenekler

## İlk döngü: riskleri kapat, görünür kazanımı hazırla

| İş ID | Öncelik | Teslimat | Bağımlılık / durum |
|---|---|---|---|
| A00 | P0 | Haftalık /denetim, main ve açık PR güncellemesi, görev birleştirme | İlk adım; mevcut mekanizma |
| A01 | P0 | #922 ek güvenlik testleri ve yeni Codex incelemesi | S-01–S-08; sahip uygulaması ayrı |
| A02 | P0 | ev-38 iki cihaz reprodüksiyonu ve çözüm karşılaştırması | A01 ile ortak stale-write riski |
| A03 | P0 | Güvenli çakışma protokolü ve test migration | A02; bağımsız SQL ve sahip onayı |
| A04 | P0/P1 | Çevrimdışı bekleyen kayıt, yedek ve geri yükleme testi | Sentetik veri; K10 |
| A05 | P1 | İşçi ekranı kısa, görev odaklı önizleme | Güvenlik görünür; K4 |
| A06 | P1 | Sipariş ve depo sadeleştirme | K13; gerçek veri kaynağı değişmez |
| A07 | P1 | B güncel önizleme, direkt kayıt, yükleme gün testi | #934; K1 |
| A08 | P1 | Doğal dil ve durum göstergeleri | K5–K7/K12 güvenlik ve dil onayı |
| A09 | P2 | Müşterisiz sabah kesim listesi; işçi kayıt akışı | K4; #922; ev-38 |
| A10 | P2 | Tek sipariş kaynağı geçiş planı / tekrar güvenliği | K2 ve doğrulanmış dış kimlik |
| A11 | P2 | Sipariş → iş → hasat → stok → yükleme | K2/K3/K4; veri bütünlüğü |
| A12 | P2 | Append-only hasat düzeltme | SQL onayı ve audit testi |
| A13 | P2 | Elektronik kayıt doğrulama ve taslak dışa aktarım boşluk analizi | K5; güncel resmî kaynak |

A00–A04'e ilk kaynak ayrılır. A05–A07 ayrı önizlemelerde hazırlanabilir, üretim ve gerçek veri etkisi yoktur. A08–A13 için kanıt/gereksinim toplanabilir; ilgili onaylar olmadan yeni özellik geliştirme veya üretim yayını yoktur. Hata-61 ve diğer kararsız testler mevcut görev kuyruğundan yürütülür; P0 çalışmasını geciktirmemeleri için durumları şeffaf raporlanır. Bu ID'ler mevcut kuyruğa doğrudan yeni iş olarak çoğaltılmamalı, var olan ev/hata/dv kayıtları ile eşleştirilmelidir.

## Gelecek kapasitesi — kapsam genişletme önerileri

| Yetenek | Fayda | Şart / risk | Sıra |
|---|---|---|---|
| Elektronik ilaçlama kaydı | Denetim hazırlığı | Mevcut özellik, resmî biçim ve mühendis doğrulaması | Şimdi doğrula |
| Ekim yaşam döngüsü | Ekimden son hasada tek görünüm | Mevcut parçalar birleştirilir; PHI olgunluk değildir | Sonra |
| Ardışık ekim | Siparişlerin zamanında karşılanması | Kendi güvenilir geçmişi, mevsimsel veri; otomatik tavsiye yok | Sonra |
| Fotoğraflı tarla günlüğü | Gözlemin izlenebilirliği | Zaten var; fotoğraf tarla/ekime bağlanmalı, teşhis değil | İyileştir |
| Sulama/su tüketimi | Kaynak takibi | Mevcut kayıtları kullan; ölçüm ile tahmin ayrı | İyileştir |
| Günlük/haftalık özet | Karar süresini azaltma | Var olan doğrulanmış kayıtlar; önce kural temelli | Sonra |
| Ürün/tarla kârlılığı | Maliyet ve fiyat kararı | Gerçek gelir, işçilik ve dağıtılmış maliyet olmadan kesin kâr yok | Daha sonra |
| Fire/kayıp | Ürün kaybını görmek | Gerçek fire kaydı; eksik kaydı fire sayma | Daha sonra |
| İşçi günlük iş kaydı | İş gücü planı | Gözetim/sıralama yok; rol, minimum kişisel veri | Gereksinim |
| Sesli kayıt | Eldivenle giriş kolaylığı | Taslak + insan onayı; ses verisi, AB barındırma/izin | Faz 1 dışı |
| Komşu çiftçi pilotu | Gerçek ürün geri bildirimi | #922 ve ev-38 uygulanmış; ikinci yedek; mühendis onayı | Daha sonra |

Rakip öğrenimleri gece raporunda belirtilen Tend (siparişten hasat görevi), Farmable (işçi iş kâğıdı), Farmbrite (gönderilemeyen kayıtlar) ve AGRIVI (ekonomik analiz) örnekleridir. Bu pakette rakip özellikleri yeniden araştırılmadı. Gerekirse yeni araştırmayı güncel gerçek ekran ve kullanıcı yorumlarıyla doğrulayın. Kopyalamak için değil, ALONI'nin gerçek ihtiyacını çözmek için kullanın. Temel uyum kaydını ücret duvarına koymama önerisi korunur; fiyatlandırma kararı ayrı.

## Yayın sırası

Raporun mevcut dalga ve dondurma planını değiştirmeyin. 15 Aralık–5 Ocak dondurması sırasında yalnız hata, güvenlik ve yedek işleri birleşebilir (güncel repo kuralını yeniden kontrol edin). Önerilen tasarım/özellikler önizleme ve plan olarak kalabilir. Hedef: gerçek çiftlikte kararlı tek kullanıcı kullanımı, ardından 5–10 komşu çiftçi pilotu; pilot genişlemesi saha güvenliğine bağlı, takvim vaadi değil.
