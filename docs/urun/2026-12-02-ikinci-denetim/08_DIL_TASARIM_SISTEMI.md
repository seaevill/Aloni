# Ortak tasarım sistemi, dil ve tarımsal güvenlik

## Korunacak kimlik

Krem zemin, koyu yeşil marka, bitki çizimleri, beş sekmeli yönetici navigasyonu, ana ekrandan ayrılmadan açılan detaylar ve mevcut tasarım bileşenleri korunur. İşçinin üç sekmesi ve rol sınırları ayrı kalır. Yeni tasarım sistemi veya genel yeniden yazım değil, mevcut v2 sistemine uyumlu küçük iyileştirmeler. Mevcut tipografi ve kontrast kuralları kaynak belgelerden doğrulanır; açık hava okunabilirliği, 44 px ve mevcut işçi için 72 px hedefleri, klavye/ekran okuyucu ve azaltılmış hareket desteği korunur. Renk tek anlam taşıyıcısı değildir.

| Durum | Görsel anlam | Metin / kural |
|---|---|---|
| Kesin giriş yasağı | Koyu kırmızı, kilit | Tarla, gerekçe ve mevcut onaylı tarih/saat; asla gizlenmez |
| Bilinmeyen güvenlik bilgisi | Yüksek kontrastlı kesik kenar, soru işareti | Eksik olan bilgi ve nedeni; serbest kabul edilmez |
| Bekleme sürüyor | Açık uyarı tonu ve kum saati önerisi | Yasak niteliği kaybolmaz; ziraat mühendisi onayı gerekir |
| Bekleme süresi dolmuş | Mevcut onaylı gösterge ve açıklama | Olgun, her koşulda güvenli veya hasada hazır anlamına gelmez |
| Sipariş açığı / gecikmiş iş | Uyarı rengi, ayrı ikon | Güvenlik yasağıyla aynı kırmızı kilit semantiği kullanılmaz |

Raporun s. 4 ve 21'inde geçen bekleyenler rengi görüş ayrılığına çözüm: kum saati ve daha açık ton, ancak engelleyici davranış aynen kalır ve mühendis onayına tabidir. Belirsiz bekleme, mevcut yasak veya olgunluk etiketlerini “daha güzel” diye yumuşatmayın. Güvenlik durumlarının gerçek anlamını ve kullanıcı tarafından gerekli eylemi doğrulayın.

## Doğal dil

Yunanca birinci dil; Türkçe, İngilizce ve mevcut işçi diliyle aynı anlam. `VOICE.md` ve glossary korunur. Her metin “Ne oldu? Neden önemli? Şimdi ne yapabilirim?” sorularından birine yanıt verir. Tam cümle kısa olmalı; ayrıntı yalnız gerekli olduğunda açılır. Eksik veri sıfır değildir; “bilinmiyor” ifadesi nedene ve kaynağa bağlanır.

| Yapay veya riskli ifade | Önerilen kullanım |
|---|---|
| Bugün hiç kesim yazılmadı | Bugün henüz hasat kaydı yok. |
| Olgunluk henüz kontrol edilmedi | Uygulama olgunluğu bilmiyor; mevcut kayıt yalnız bekleme durumunu gösterir. |
| Yarın 2 · Daha sonra 2 | Yaklaşan 4 iş (tarih dağılımı ayrıntıda) |
| Kasa, tüm kayıtlı | Sezon boyunca kaydedilen hasat |
| + Ata | İş ata (gerçek iş atama düğmesi) |
| Sinyal olmadan da hazır | İnternet olmadan çalışabilirsiniz; gönderim durumu ayrı gösterilir. |

Metinler öneri niteliğindedir. Güvenlik kelimeleri, Yunanca uzmanı ve ziraat mühendisi incelemesi olmadan değiştirilmez. “Χωρίς αναμονή” ile “Έτοιμες για κοπή” anlamı aynı değildir. Giriş yasağı için “Μην μπείτε πριν από …” ve “Επανείσοδος από …” seçenekleri K6 ile kararlaştırılır. Mevcut güvenlik kuralı belirsizse yeni varsayılan üretmeyin. 10 ekranı gerçek Yunanca konuşan kullanıcıyla sesli okuma; mevcut işçi dilinde de 5 dakikalık kontrol (rapor K12). AI uzman canlandırması gerçek dil veya saha onayı değildir.

## Elektronik kayıt ve mevzuat

Gece raporu s. 22'de AB 2023/564 ve 2025/2203 hakkında kısmi doğrulama bildiriliyor; Yunanistan'ın erteleme seçeneği, resmî formatı ve geçerli parsel kimliği kesinleştirilmemiş. Bu paket yeni hukuki doğrulama yapmamıştır. Güncel EUR-Lex ve ΥΠΑΑΤ kaynakları ve ziraat mühendisi üzerinden doğrulayın. Mevcut elektronik kayıt ve dışa aktarma özelliğini yeniden geliştirmeyin; zorunlu alanlar, birimler, tarih/kimlik, makine okunabilirliği ve taslak/imza statüsü açısından boşluk analizi yapın. Resmî uygunluk doğrulanana kadar “ΠΡΟΣΧΕΔΙΟ” / taslak ve imza gerekliliğini koruyun. Otomatik doz seçimi, bekleme kısaltması, hava verisinden kesin hastalık teşhisi, imza üretme veya doğrulanmamış uyum iddiası yoktur.
