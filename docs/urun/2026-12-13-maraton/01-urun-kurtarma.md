# Kurucu müdahalesi — Ürün kurtarma modu (2026-12-13)

Bora, sohbette, 2026-12-13 yaklaşık 18:56 UTC. Metin birebir. Önceki maraton talimatının ana satırları `docs/DECISIONS.md` 2026-12-13'te.

---

KRİTİK KURUCU MÜDAHALESİ — PRODUCT RECOVERY MODE
ALONI'nin mevcut görünümünü değerlendirdiğimde ilerlemeden ziyade gerileme görüyorum. Teknik gelişmelerin kullanıcı deneyimine yeterince yansımadığını düşünüyorum.
GitHub'daki son 15 commit'in 13'ü belge ve operasyon kaydı, yalnızca 2'si kod ve test düzeltmesidir. Bu çalışma modeli kabul edilebilir bir ürün geliştirme hızı sağlamıyor.
Önceki mühendislik maratonu talimatım geçerlidir ancak aşağıdaki öncelik değişikliklerini uygulayın:

* Takvime bağlı dondurma iptal edilmiştir.
* Gereksiz rapor, toplantı, kayıt PR'ı ve tekrar eden araştırmaları durdurun.
* Yapılabilir iş bulunamadığında yeni rapor hazırlamak yerine bağımsız geliştirme görevlerini değerlendirin.
* Claude Code ve Codex birbirinden bağımsız olarak mevcut uygulamanın kullanılabilirliğini eleştirsin.
* Son 30 günlük arayüz değişikliklerini inceleyin. Önceki sürümlere kıyasla ortaya çıkan görsel ve işlevsel regresyonları belirleyin.
* Eski tasarımın daha başarılı olduğu bölümleri korumaktan veya geri kazanmaktan çekinmeyin.
* Mevcut tasarımı küçük CSS değişiklikleriyle sürekli yamamak yerine gerekli ekranlarda kapsamlı yeniden tasarım yapın.
* Ana ekran, siparişler, işçi ekranı, ilaçlama formu ve hasat formu ilk beş öncelikli ekran olacaktır.
* Her ekranda bilgi yoğunluğunu, görsel hiyerarşiyi, kaydırma mesafesini ve işlem süresini iyileştirin.
* Kullanıcıya daha fazla bilgi göstermek yerine doğru bilgiyi doğru zamanda gösterin.
* Güvenlik uyarılarını, doğrulanmamış veri durumlarını ve kritik işlevleri sadeleştirme bahanesiyle kaldırmayın.
* Her önemli geliştirme için aynı veri setinde önce ve sonra ekran görüntüleri oluşturun.
* Codex, Claude'un tasarım ve kod kararlarını bağımsız olarak eleştirsin. Claude da Codex'in geliştirmelerini denetlesin.
* Başarıyı PR sayısıyla değil, görev tamamlama süresi, dokunuş sayısı, görsel kalite ve gerçek işlevsel faydayla ölçün.
* Canlı veritabanı, güvenlik, zorunlu testler ve yetkilendirme kuralları korunacaktır.

Artık mevcut uygulamaya sürekli yeni parçalar eklemenizi değil, mevcut parçaları profesyonel, bütünleşik ve son derece pratik bir ürüne dönüştürmenizi istiyorum.
Bir çiftçi uygulamayı kullanırken yapay zekânın ne kadar çalıştığını değil, kendi hayatının ne kadar kolaylaştığını hissetmelidir.
MODE: PRODUCT RECOVERY
EXECUTION: CONTINUOUS
PARTNERS: CLAUDE CODE × CODEX
START NOW.
