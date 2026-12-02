# P1/P2 — Sipariş, depo ve sevkiyat

## Boy ve kullanım hedefleri

Sabah incelemesi: Παραγγελίες 5.133 px, Αποθήκη 6.694 px (375 px demo). Siparişler için yeni önerim 2.500 px, depo için mevcut hedef 3.500 px. Yaklaşık %51 ve %48 kısalma hedeflenir. Bu hedefler referans veri setine özeldir; daha büyük veride filtre/gruplama ve görev süresi ölçülür. Bilgi silerek, güvenlik uyarısını gizleyerek veya yazıyı küçülterek hedefe ulaşılmaz.

## Sipariş ekranının önerilen düzeni

Üstte gün seçimi (bugün/yarın, sabit ve açık), yeni sipariş, müşteri arama, ürün bazında sipariş ve kullanılabilir stok olguları. Ardından sevkiyat listesi, müşteri bazında açılabilir detaylar, geçmiş ve düzeltmeler. Müşteri formunun üstte olması (#954), satırda düzeltme/iptal onayı (#959), aynı ürünün tek satırı (#955) korunur. Sipariş ekleme akışında 6 dokunma / 2.344 px son ölçümün iyileştirilmesi hedeflenir; 8.385 px gerileme tekrar edilmemeli. Siparişler hiçbir zaman ürünler arası tek kasa açığına indirgenmez.

Depo ekranı: ürün türü, fiziksel miktar, doğrulanmış kullanılabilir miktar, ayrılmış miktar, bekleyen sevk, stok yaşına göre görüntü. Ayrıntıda partiler ve kaynak kayıtlar; eski ürün için öncelik önerisi ancak veri doğrulanırsa. “Sipariş verilmiş”, “kesilmiş”, “depoda”, “yüklenmiş”, “teslim edilmiş” ve “tahsil edilmiş” ayrı olaylardır. Veri yoksa bilinmiyor; sıfır yalnız doğrulanmış sıfır.

## Tek sipariş kaynağı (K2)

Uzun vadede ALONI tek sipariş merkezi olsun önerisi var; bugün geçiş onaylanmamıştır. #951 elle yazılan siparişleri koruyor, bu nedenle iki sisteme aynı sipariş yazılırsa çift sayılabilir. Geçiş seçenekleri: A) Κλούβες kaynak, ALONI okuma/ithalat; B) ALONI kaynak, Κλούβες salt okunur; C) geçici çift kaynak fakat istikrarlı dış kimlik, kaynak etiketi ve açık eşleştirme/uzlaştırma. Ad, tarih, miktar benzerliği tek başına otomatik silme veya birleştirme nedeni değildir. Kaynağın sahibi, dış sipariş kimliği, sürüm, iptal/düzeltme, tekrar import ve audit geçmişi korunmalı. Gerçek kullanım ve veri kontrolü sahibin kararıdır. Aynı siparişi iki yere yazmama uyarısı ve demo testi hazırlanabilir.

## Ürün başına ihtiyaç (K3)

İhtiyaç formülü ancak sahip onayıyla: ilgili ürün ve tarih için doğrulanmış sipariş eksi fiziksel olarak mevcut, kullanılabilir, başka siparişe ayrılmamış miktar ve ayrıca açıkça tanımlanmış doğrulanmış tedarik. Planlanan hasat gerçek stok gibi sayılmaz. Aynı kasanın depo ve günün hasadı olarak çift sayılmadığını kanıtlayın. Bilinmeyen stok veya uygunluk varsa kesin açık üretmeyin; sipariş ve bilinen olguları ayrı gösterin. Yarın için depodan sayım, fire, rezervasyon ve zaman kesiti kuralları K3 kararıyla netleşir. 12:00 sabit geçiş yerine çiftliğin gerçek sevkiyat saatine uygun ayar önerilir; bugünün yüklemesi her zaman erişilebilir olmalı.

## Kapalı operasyon döngüsü

Müşteri siparişi → ürün/tarih bazında ihtiyaç → doğrulanmış uygunluk ve olgunluk kararı → taslak hasat planı → sahibin iş ataması → gerçek hasat kaydı → depo veya doğrudan yükleme → sevkiyat → doğrulanmış teslim → gelir kaydı (varsa).

Her olay bir önceki kayda referans verir; tekrar kaydetmeye zorlamaz. Siparişten otomatik iş taslağı üretilebilir, ama tarımsal karar, işçi görevlendirmesi ve hasat onayı yetkili insan tarafından verilir. Satış/tahsilat yüklemeden otomatik tamamlanmış sayılmaz. Raporun s. 22'sindeki sabah kesim listesi, müşterisiz ve fiyatsız işçi listesi ve müşteri kartında yükleme takibi bu döngünün öncelikli mevcut bağlantılarıdır.
