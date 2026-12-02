# ALONI — İkinci bağımsız ürün denetimi ve uygulama paketi

**Sürüm:** 1.0 · 2 Aralık 2026  
**Kapsam:** 1–2 Aralık gece çalışmasının ardından güvenlik, veri bütünlüğü, UX ve operasyon iyileştirmeleri.  
**Statü:** Bağımsız danışman önerileri ve uygulama şartnamesi; sahibin ayrı onayı gereken kararlar açıkça işaretlenmiştir.

## Nasıl kullanılır?

1. ZIP'i açın. `01_CLAUDE_CODE_MASTER_PROMPT.md` dosyasını Claude Code'a gönderin ve bu klasörün tamamını erişebileceği bir konuma koyun. Sadece PDF yerine bu düzenlenebilir paketi kullanması önerilir.
2. Önce ALONI'nin mevcut `ANAYASA.md`, `CLAUDE.md`, `sirket/AJAN-KIMLIGI.md`, `takimlar/aloni-gelistirme/durum.json`, `docs/autopilot/YONETICI.md`, `docs/DECISIONS.md`, `RUNBOOK.md` ve ilgili tasarım/güvenlik belgelerini okusun. Mevcut kurallar her zaman bu paketin üzerindedir.
3. Paketi mevcut görev kuyruğuyla karşılaştırıp tekrarları birleştirsin; ayrı bir yönetim sistemi kurmasın. Her iş için kanıt, kabul testi, sorumlu mevcut rol ve bağımlılık belirlesin.
4. P0 çalışmalarını başlatsın; güvenlik ve veri kaybı çözümleri için yalnız izole test ortamını kullansın. B önizlemesini ve diğer tasarımları sahibin kararına sunacak şekilde hazırlasın. Üretime uygulama, veri silme, ücret veya yeni dış erişim izni bu paketle verilmez.
5. `12_RAPOR_VE_DEVIR.md` formatında sonuçları raporlasın. Zamanlayıcı ve oturum devri yalnız mevcut mekanizma ve kaynak limitleri izin verdiği sürece çalışır.

## Dosya sırası

- `01_CLAUDE_CODE_MASTER_PROMPT.md`: Tek başına kopyalanabilir ana direktif.
- `02_KARAR_RAPORU.md`: Gece sonuçları, önceki görüşlerin revizyonu, öncelikler.
- `03_P0_ERISIM_GUVENLIGI.md`: #922 için ayrıntılı güvenlik incelemesi ve kabul koşulları.
- `04_P0_CEVRIMDISI_VERI.md`: ev-38, senkronizasyon, veri kaybı ve yedek.
- `05_BUGUN_B_TASARIMI.md`: #934, ilk ekran sözleşmesi ve karşılaştırma planı.
- `06_ISCI_UX.md`: İlk görev, güvenlik görünürlüğü, yeni görev türleri için araştırma.
- `07_SIPARIS_DEPO.md`: Sipariş, kasa, stok, yükleme ve geçiş modeli.
- `08_DIL_TASARIM_SISTEMI.md`: Yunanca öncelik, tutarlı güvenlik metinleri, erişilebilirlik.
- `09_KABUL_TESTLERI.md`: Görev senaryoları ve ölçüm matrisi.
- `10_KARAR_KAPILARI.md`: K1–K12 ve K-SQL dahil sahibin/uzmanın onayları.
- `11_YOL_HARITASI.md`: Bağımlılıklı görev sırası ve gelecek özellikler.
- `12_RAPOR_VE_DEVIR.md`: İş kartı, kontrol, sabah raporu ve devamlılık şablonu.
- `13_KAYNAKLAR.md`: Kaynaklar, statü ve denetimin sınırları.
- `sources/`: Kullanıcının önceki Markdown denetimi ve 23 sayfalık orijinal gece raporu (değiştirilmeden).

PDF aynı yeni direktif ve şartname içeriğini, okunabilir düzenle birleştirir. Kaynak PDF ve ilk denetim ZIP içinde ayrıca bulunur. Bu paket sohbetin kelimesi kelimesine dökümü değil; bütün kararları, gerekçeleri ve eyleme dönüştürülmüş genişletmeleri içerir.
