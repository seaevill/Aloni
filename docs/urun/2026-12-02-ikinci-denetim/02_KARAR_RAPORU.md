# Yönetici değerlendirmesi

## Gece çalışmasının sonuçları

Raporun 1–8. sayfalarına göre #912–#960 arasında 47 PR birleşti: 42 kod/test, 5 belge/kayıt; #922 ve #934 bilerek birleştirilmedi. Yeni ekran eklenmedi. Gece boyunca gerçek çiftlik verisine, canlı sunucuya ve ücretli işlemlere dokunulmadığı bildirildi. 214 birim test dosyasında yaklaşık 1.469 test geçti, 18 önceden atlanan test vardı (s. 16). Sonraki zamanlanmış koşularda #964 ve #966 test düzeltmeleri, #968 tasarım inceleme kaydı görüldü. Bunlar ekip beyanı ve GitHub gözlemidir; canlı dağıtımın eşdeğerliği doğrulanmış değildir.

| Alan | Öznel puan / 10 |
|---|---:|
| Hata tespiti ve düzeltme | 9 |
| Güvenlik bilinci | 8 |
| Bağımsız denetim | 8 |
| Ürün yaklaşımı | 8 |
| Görsel tasarım ilerlemesi | 6 |
| Günlük kullanım kolaylığı | 6 |
| Otonom çalışma sistemi | 8 |

Başarı: REI ile çelişen serbest etiketi (#916), işçinin üç sekmede yasak uyarısı (#929), müşteri bilgilerinin işçi telefonunda tutulmaması (#932), hasat sonrası onayın görünür hale gelmesi (#927), 12:00 sonrası yükleme (#928), ürün başına tek olgu hesabı (#937), sipariş düzeltme/iptal (#946), yedek onayı (#920), çıkış ve sunucu oturumu (#950/#952/#957), içe aktarmanın elle girilen siparişleri koruması (#951). Bu çalışmalar gerçek riski azaltır. 334 PR'ın 162'sinin belge/kayıt olması ise çıktı adedinin ürün başarısı sayılamayacağını gösterir (rapor s. 2).

## Önceki önerilerin revizyonu

İlk değerlendirmedeki koyu özet kartını ve ürünler arası kasa toplamını artık önermiyorum. Ekibin ürün başına olgular yaklaşımı doğru; 72/120 gibi toplu göstergeler bir ürünün açığını gizleyebilir. Güvenlik uyarıları özet kartı veya dokunuş arkasına saklanmamalı. Olgunluk kontrolü yoksa “kontrol edilmedi” ifadesi kullanılmamalı. B adayının daha sade düzenini destekliyorum. Mevcut işçi görevleri, fotoğraflı günlük, sulama/gübre kayıtları ve elektronik ilaçlama kaydının zaten bulunduğu raporlanmıştır; yeniden yapılmamalıdır. Özellikle sulama kontrolü gibi atanabilir görevler henüz mevcut kabul edilmez.

## Kesin önerilen sıra (onay yerine geçmez)

| Öncelik | İş | Çıkış şartı |
|---|---|---|
| P0 | #922 erişim güvenliği | Açık riskler test edilmiş; son SHA bağımsız inceleme; sahip onayı |
| P0 | ev-38 veri çakışması | İki cihazlı senaryoda sessiz veri kaybı yok; güvenli çözüm tasarımı |
| P1 | İşçi ekranı | İlk görev güvenlik korunarak ≤ 450 px hedefi |
| P1 | Sipariş ve depo | Ölçülen kaydırma azalması; tek sipariş kaynağı kararı |
| P1 | B ana ekranı | Güncel preview; üç sabah karşılaştırması; sahip kararı |
| P2 | Operasyon bağlantıları | Tek kayıt, izlenebilir durum geçişleri, ürün bazlı miktar |

Önerilen emek dağılımı: %40 güvenlik/veri bütünlüğü, %35 UX, %20 mevcut işlerin bağlantıları, %5 yeni özellik araştırması. Bu oranlar kota değildir; ekip tarafından önerilen “kota yerine kalite kapısı” geçerlidir. Öncelik, gerekçeli bir güvenlik riski olduğunda değişebilir. Güvenlik ile görsel tasarım paralel hazırlanabilir; yayın bağımlılıkları atlanamaz.
