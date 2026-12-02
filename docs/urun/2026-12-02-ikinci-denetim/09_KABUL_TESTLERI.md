# Kabul testleri ve ölçüm sözleşmesi

## Referans ölçümler ve hedefler

| Ölçüm | Son bildirilen durum | Hedef |
|---|---|---|
| Bugün ekranı | 2.013 px | ≤ 1.800 px (mevcut plan) |
| İşçi ekranı | 3.146 px | ≤ 2.000 px (mevcut plan) |
| İlk işin üst kenarı | 1.212 px | ≤ 450 px (güvenlik öncelikli) |
| Sipariş ekranı | 5.133 px | ≤ 2.500 px (yeni öneri) |
| Depo ekranı | 6.694 px | ≤ 3.500 px (mevcut plan) |
| Sabah genel durum | İlk ekranda eksik | 5 saniye (gerçek ölçüm gerekli) |
| Hasat kaydı | 6 dokunma; ~11,7 sn tahmin | 10–15 sn, onay görünür |
| İş atama | İlaçlama dışı atama yok | 15 sn (desteklenen görev) |
| Tarla durumu | 1–2 dokunma | ≤ 2 dokunma |
| Sipariş ihtiyacı | Bir olgu hesabı, ilk ekran altında | 5 sn; formül onayına bağlı |
| Veri kaybı | İki cihazda açık risk | 0 sessiz kayıp |
| Kritik güvenlik | CI geçiyor; saha henüz yok | Tüm kritik testler başarılı |

Ekran değerleri kullanıcının sabah tasarım incelemesinden; hasat/diğer metrikler gece raporu s. 17–18'den. 2.014 px gece ve 2.013 px sabah farklı ölçümlerdir; aynı koşullarda yeniden baseline alınmalı. Pixel hedefleri 375 px referans demo için; kritik uyarı sayısı arttığında hedefi tutturmak için uyarıları gizlemeyin. #936 ilk ekran sözleşmesi raporda 4 genişlik × 3 dil × 3 saat = 36 birleşim; 117 bilinen başka ihlal raporlanmış, bunlar azaltılmalı, yeni ihlal oluşmamalı. #931 dokunma bütçesi korunmalı.

## Minimum senaryo matrisi

| ID | Kullanıcı görevi | Kabul koşulu |
|---|---|---|
| U01 | Sabah durumunu anlama | Aktif yasak ve bilinmeyen güvenlik, ürün ihtiyacı ve geciken görev doğru anlaşılır |
| U02 | B/A karşılaştırması | Aynı veri, 3 sabah, doğru cevap süresi ve hata; güvenlik gerilemesi yok |
| U03 | Tarla/ekim inceleme | 1–2 dokunma, açılan doğru detay ve Back/odak geri dönüşü |
| U04 | Hasat kaydı | Gerçek miktar, varış yeri ve görünür kayıt onayı; tekrar gönderim çift sayılmaz |
| U05 | İlaçlama kaydı | Yetkili rol, mevcut imzalı etiket ve bekleme kuralları; eksik bilgi engellenir |
| U06 | İşçiye görev | Gerçek desteklenen görev, doğru tarla/işçi, yasak kontrolü; işçi yetkisi sınırlı |
| U07 | Yeni sipariş | Form üstte, az kaydırma, benzersiz olay; mevcut elle kayıtlar korunur |
| U08 | Siparişi düzelt/iptal | Geçmiş korunur, onay satırda, miktar doğru ve tek sayılır |
| U09 | Öğleden sonra yükleme | Bugünkü yükleme erişilebilir; etiket ve gün aynı; stok doğru |
| U10 | İthalat tekrarları | Aynı kaynak kimliği iki kez sayılmaz; manuel kayıt kaybolmaz; belirsiz eşleştirme açık |
| U11 | Ürün bazında stok | Bir ürünün fazlası diğerini kapatmaz; bilinmeyen veri sıfır değildir |
| U12 | Çok sayıda iş/ürün | Filtre, arama ve ayrıntı kullanılabilir; uyarılar görünür; yatay taşma yok |
| U13 | Çevrimdışı kaydet | Yerelde korunur; doğru kuyruk sayısı; bağlantı dönüşünde doğru hesaba gider |
| U14 | İki cihaz aynı kayıt | S-01 ve D-01–D-06; sessiz ezme veya yetki geri açılması yok |
| U15 | İşçi rolü / arşiv | S-01–S-08; sunucu reddi, müşteri/owner veri sınırı |
| U16 | Yedek ve geri dönüş | Onaydan önce yedek alındı sayılmaz; sentetik veriyi geri yükle, karşılaştır |
| U17 | Oturum çıkışı | Sunucu oturum durumu doğru, başarısızlık görünür; kapsam K4'e bağlı |
| U18 | Dil ve erişilebilirlik | Gerçek kullanıcı kontrolü, kontrast, ekran okuyucu, Back, odak, büyük hedef |
| U19 | İlk yükleme ve offline | Mevcut 209.000 bayt bütçesi ve lazy ekranlar, ilk açılış/sonraki açılış ayrı |
| U20 | Demo/gerçek ayrımı | Demo işlemleri gerçek çiftliğe geçmez; role ve farm_id izolasyonu korunur |

## Ölçüm yöntemi

Her karşılaştırmada build SHA, ortam (yerel/test/preview), browser ve sürümü, viewport, dil, demo veri sürümü, Atina günü/saat, ağ, kaydırma başlangıcı kaydedilir. 320/375/390/430 px, Chromium ve WebKit, mevcut diller, sabah/öğle/akşam. Çok sayıda kısıtlı tarla, 20+ iş, çok müşteri, uzun isim, boş veri ve eksik veri örneklerini ekleyin. Önce ve sonra aynı görev ve veriyle; sürenin gerçek telefon mu otomasyon mu tahmin mi olduğu belirtilir. Dokunma, yazma, kaydırma, ilk doğru cevap, hata sayısı, kaydedilen gerçek olay ve sayfa boyu ayrı ölçülür.

P0 güvenlik ve veri bütünlüğü için başarısız bir test yayın engelidir. P1 tasarım hedefi kaçırılırsa neden ve alternatif belirtilir; test sınırı tek başına genişletilmez. Kullanıcı testinde beklenen cevap önceden yazılır. Saha ölçümü gerçek kişiye ait kişisel veri toplamadan, gönüllü ve minimum kapsamda yapılır.
