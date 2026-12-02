# P1 — İşçi ekranı: görevin kendisi merkezde

Sabah incelemesinde 375 px demo için işçi ekranı 3.146 px, ilk iş 1.212 px'te. Planın hedefi ≤ 2.000 px ve ilk iş ≤ 450 px. Bunlar ekip ölçümü; gerçek telefon süresi henüz ölçülmedi. İlk göreve erişim yaklaşık 762 px azaltılmalı (referans koşullarda). Bu hedef yoğun güvenlik uyarıları varsa güvenli biçimde sağlanamayabilir; yasağı saklamayın.

## Önerilen ekran sırası

1. Çiftlik/işçi kimliği, dil ve bağlantı durumu; kişisel veya müşteri bilgisi gereksiz yere görünmez.
2. Aktif REI ve bilinmeyen giriş durumu: tarla, sebep, biliniyorsa tarih ve saat; renk yanında ikon ve doğal sözcük. Üç mevcut sekmede uyarılar korunur (#929).
3. “Bugünkü işlerim”: iş türü, ürün, tarla, zaman/miktar ve eylem. İlk gerçek iş mümkünse ilk ekranda. Planlanan iş ile yapılmış iş ayrı.
4. Hasat/gözlem kayıtları erişilebilir sabit eylemler; tamamlanmışlar ve gelecek işler açılabilir bölüm. Kritik uyarıların konumu sabit.

Örnek konsept: “Bugün 3 göreviniz var” → Pefkakia giriş yasağı (tarih/saat) → “Ispanak hasadı · Pachi · 24 kasa” → “Sulama · Megara” → “Ürün kontrolü · Maydanoz”. Bunlar örnek, canlı görevler değildir. Rapora göre ilaçlama dışı iş ataması henüz desteklenmiyor; taslak ekranlarda açıkça işaretlenmelidir. “Göreve başla” ancak gerçek durum geçişi varsa gösterilir. Tek elle kullanım, eldiven, güneş, büyük hedefler ve anlaşılır işçi dili korunmalı.

## Görev türleri için araştırma (uygulama onayı değil)

Hasat, ekim, sulama, gübreleme, yabancı ot temizliği, paketleme ve tarla kontrolü için çiftçiden gerçek iş akışını alın. Her türün tarla/ürün, miktar, birim, zaman, işçi, tamamlanma kanıtı ve güvenlik kısıtı gereksinimini ayrı tasarlayın. İlaçlama ürün/dose belirleme yetkisi işçiye verilmez. Yasaklı tarlaya girilmesi veya güvenli olmayan hasat görevleri önlenmeli; sistem sadece mevcut onaylı kuralları uygular.

## Kabul

- Aynı referans demo: ilk iş ≤ 450 px; sayfa ≤ 2.000 px başlangıç hedefi. Sayfa boyu yerine iş bulma süresi ve doğru işlem oranı da ölçülür.
- 320, 375, 390, 430 px; Yunanca, Türkçe, İngilizce ve mevcut işçi dili (Hintçe dahil) test edilir. Uzun isim, 20 görev, hiç görev, çok sayıda yasak, çevrimdışı çalışma ve geri dönüş senaryoları.
- Sunucu ve cihaz rolü: müşteri adı, telefon, fiyat veya yönetici verisi işçi akışına dönmemeli. Kayıt tekrar gönderiminde çift sayım olmamalı; hasat kaydı onayı aynı yerde görünmeli (#927).
- İşçiye görev atama ve tamamlama akışı, mevcut yetki ve kayıt modeliyle çalışmalı. Arşivleme (#922) ve çakışma (ev-38) çözülmeden geniş pilot yok.
