# Otonom çalışma, bağımsız denetim ve rapor şablonları

## İş kabul kapısı

Her iş en az bir somut amaca sahip olmalı: gerçek güvenlik/veri bütünlüğü riski; gerçek çiftçi/işçi görevini kolaylaştırma; ölçülebilir kullanılabilirlik kazanımı. Önce/sonra kanıtı ve kabul testi olmadan sırf PR üretmek için iş açılmaz. Önerilen %40 / %35 / %20 / %5 dağılımı sadece öncelik işaretidir. Ekipte mevcut bağımsız bekçi ve entegrasyon kuralları uygulanır. Raporun kendi itiraf ettiği bekçi kararını beklemeden yazma olayı tekrarlanmasın; karar gerçekten ilgili denetçiden gelmelidir.

## Görev kartı şablonu

- Mevcut kuyruk kimliği ve bu paketteki eşleştirme: …
- Problem ve kullanıcı etkisi: …
- Kanıt (repo yolu, SHA, rapor sayfası, ekran görüntüsü): …
- Durum: doğrulanmış / hipotez / öneri / sahip kararı bekliyor.
- Kabul testleri ve önce ölçümü: …
- Alternatifler ve seçimin nedeni: …
- Değişecek dosyalar ve riskler: …
- Bağımsız inceleme (gerçek yorum/bağlantı ve son SHA): …
- Testler, sonra ölçümü, değişiklik: …
- Geri dönüş / rollback ve üretim onay durumu: …
- Sonuç: hazır, birleştirildi, uygulanmadı, engel var veya tamamlandı (ayrı durumlar).

## Sabah / yönetici raporu

1. En önemli üç somut sonuç ve kullanıcıya faydası.
2. P0 risk durumu: #922, ev-38, mevcut ek bulgular; doğrulanmış ile hipotez ayrımı.
3. Açık PR'lar: link, base/head SHA, CI, bekçi, Codex, mergeability, preview, üretim durumu.
4. İşçi, sipariş, depo ve B: aynı referansta önce/sonra; ekran görüntüsü, dokunma, kaydırma, doğru görev süresi.
5. Gerçek telefon / kullanıcı deneyimi: yapıldıysa kimliksiz sonuç; yapılmadıysa açıkça belirtilsin.
6. Güvenlik ve veri bütünlüğü test matrisi; başarısız olanlar, atlananlar, nedenleri; değişen testler.
7. Tamamlanmayanlar ve engeller; risk azaltma için geçici önlem.
8. Sahip veya mühendis onayı gereken K kararları. Kararlar ayrı ve kısa sorularla.
9. Bir sonraki koşunun ilk üç anlamlı işi; bağımlılıklar ve mevcut görev kuyruğu güncellemesi.
10. Hata ve öğrenimler: yanlış tahmin, regresyon, denetim sorunu, değişen fikirler; gizlenmez.

Her satırı ÖLÇTÜK (yöntem ve değer), DOĞRULADIK (kanıt), GELİŞTİRDİK (PR/test), TAHMİN (varsayım), ÖNERİ, BEKLİYOR veya ENGEL olarak etiketleyin. Main yeşil demek üretim yayında veya gerçek saha başarılı demek değildir. Yeni kaynaklı iddialara bağlantı, erişim tarihi ve doğrulanamayan kısımlar ekleyin.

## Otonom döngü ve oturum devri

Mevcut `/kos aloni-gelistirme`, yönetici zamanlayıcısı ve lock/aloni akışını kullanın; çalıştığını önce doğrulayın. Yeni zamanlayıcı veya ücretli iş kurmayın. Her koşu sonunda mevcut proje devir/karar kayıtlarına son durum yazılsın: son tamamlanan iş, son SHA, açık PR, bağımsız inceleme, kırmızı/yeşil testler, sıradaki ilk güvenli iş, onay bekleyenler, kilit ve zamanlayıcı durumu. Aynı işlemi tekrar başlamayın. Kaynak limiti, bulut yeniden başlatma veya erişim engeli varsa durumu kaydedin ve mevcut izinli yeniden başlama yöntemini kullanın. Gece boyunca çalışmanın garantisi yok; yalnız fiilen koşulan işlemler raporlanır.

## Durma şartları

Kritik güvenlik testi kırmızıysa ilgili değişikliğin entegrasyonu durur. Canlı veri, üretim SQL, ücret, silme veya yayın onayı gerektiren iş sahibi bekler; bağımsız güvenli işler devam eder. Anlamlı işler kalmamışsa boş PR üretmek yerine durup sonuç raporlanır. Dondurma ve şirket kuralları önceliklidir. Bu paket organizasyonun görev dağılımını yeniden tanımlamaz.
