# «Σήμερα» ekranı: bugünkü ekran ile B önizlemesi (op-2, A aşaması)

Bora, bu belge senin 10 Aralık isteğinin ilk yarısıdır: iki ekranı yan yana ölçtüm. **Hiçbir şey değiştirmedim**, tek ekrana geçiş senin seçiminden sonra. Ayrıntılı İngilizce rapor: `docs/reviews/2026-12-10-op-2-today-standard-vs-b.md`.

Etiketler: **KANIT** = ölçtüm (nasıl ölçtüğüm raporda). **TAHMİN** = mantıklı ama ölçmedim. **BİLİNMEYEN** = bilmiyorum, bulmak için ne gerektiğini yazdım. Tüm sayılar demo çiftlikte, bilgisayarda (Chromium) ölçüldü; iPhone Safari'de değil.

## 1. Kısa cevap

1. **İlk bakışta B daha iyi:** tarlaya girme yasağı, «άγνωστη αναμονή» satırlarının ikisi, sipariş, geciken iş ve «kaç ekim bekliyor» hepsi ilk ekrana sığıyor. Bugünkü ekranda sipariş, geciken iş ve bekleme sayısı ilk ekranın **altında** kalıyor. (KANIT)
2. **Kayıt başlatmada bugünkü ekran daha hızlı:** «Νέος ψεκασμός» ve «Καταγραφή συγκομιδής» bugün tek dokunuş. B'de önce «Καταγραφή», sonra seçim: **her kayıtta bir dokunuş fazla.** (KANIT)
3. **B'de iki gerçek hata buldum** (aşağıda 4). B'nin çalışma yöntemi (eski ekranı gizleyip yanına ikinci ekran çizmek) bu hataların ve çift emeğin kaynağı. Bu yüzden önerim: **B'nin sırasını al, yöntemini alma.**

## 2. İlk ekranda ne görünüyor (375 px genişlik, telefonun görünen alanı yaklaşık 755 px)

| | Bugünkü ekran | B önizlemesi |
|---|---|---|
| En üstte | hava durumu kartı (tarla girişi yasağı ve ilk bilinmeyen bekleme bunun altında) | tarla girişi yasağı: «Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00» |
| «άγνωστη αναμονή» | **yalnız biri** görünür, ikincisi kapalı bir satırın içinde | **ikisi de** görünür |
| Sipariş | **görünmez**, 1043 px aşağıda: «Για αύριο παραγγέλθηκαν: …» | görünür: «5 είδη με παραγγελία για αύριο» ve «Δεν κόβονται: Αντίδια, Ρόκα» |
| Geciken iş | **görünmez**, 1193 px aşağıda: «Καθυστερημένες 2» | görünür: «2 δουλειές καθυστερούν» |
| Kaç ekim bekliyor | **görünmez**, 943 px aşağıda | görünür: «4 χωρίς αναμονή» ve «5 σε αναμονή» |
| Kayıt düğmeleri | «Νέος ψεκασμός» ve «Καταγραφή συγκομιδής» | «Φόρτωση σήμερα» (kayıt değil, yükleme ekranını açar) ve «Καταγραφή» |
| Hava | 4 kutu ve 5 günlük şerit | tek satır; 5 gün hava ekranına dokununca açılıyor (1 dokunuş) |
| Sayfa uzunluğu | 1984 px | 2122 px (**138 px uzun**) |

(KANIT. Resimler: `docs/design/v2/shots/op-2-standard-375.png`, `op-2-b-375.png`, `op-2-standard-430.png`, `op-2-b-430.png`; kırmızı kesik çizgi ilk 812 px'in sonunu gösterir.) 320, 390 ve 430 px'te sonuç aynı yönde. 320 px'te B'nin «Καταγραφή» düğmesi alt çubuğun 22 px altına giriyor.

**Önemli:** iki ekranda da «bugün kaç kasa kesilecek/yüklenecek» ilk ekranda **yok**. B kaç çeşit ürün sipariş edildiğini söylüyor, kasa sayısını değil. Kasa sayısı bir dokunuşla açılıyor. Kasa hesabı (op-3 formülü) senin onayını bekliyor; bu bir tasarım sorunu değil.

## 3. Hangi iş için hangisi

| İş | Bugünkü ekran | B | Kim önde |
|---|---|---|---|
| Sabah: girmeyeceğim yer var mı? | görünüyor | görünüyor, daha yukarıda | B biraz |
| Hangi tarlanın beklemesi bilinmiyor? | 1 tane görünüyor; ikincisi 2 dokunuş + 619 px kaydırma | 2 tane görünüyor; ikincisi 1 dokunuş | **B** |
| Bugün/yarın ne yüklenecek? | 1 dokunuş + 352 px kaydırma | 1 dokunuş, kaydırma yok | **B** |
| Geciken işi aç | 1 dokunuş + 541 px kaydırma | 2 dokunuş, kaydırma yok | karışık |
| İlaçlama kaydı başlat | **1 dokunuş** | 2 dokunuş | **bugünkü** |
| Hasat kaydı başlat (12 kasa kaydı: 6 dokunuş, B'de 7) | **1 dokunuş** | 2 dokunuş | **bugünkü** |
| İş ata («+ Ανάθεση») | 1 dokunuş + 426 px kaydırma | 2 dokunuş, kaydırma yok (eski «+ Ανάθεση» B'de de 1255 px'te duruyor: 1 dokunuş + kaydırma) | karışık |
| Not/gözlem | 2 dokunuş | 2 dokunuş | eşit |
| Serbest ekimden «Κοπή» | 1 dokunuş, 0 px | 1 dokunuş, 156 px kaydırma (B, ekimleri aşağı itiyor) | bugünkü |

(KANIT, dokunuş / kaydırma sayıları. **Kaç saniye süreceği BİLİNMEYEN**: kronometreli bir deneme gerekir, `docs/measurement/OLCUM.md`.) Erişilebilirlik denetimi (axe), 44 px dokunma alanı, yazı boyu ve yana taşma ölçümlerinde ikisi de temiz. (KANIT)

## 4. B'de bulduğum iki hata

**Hata 1: sipariş var ama «0» yazıyor.** Siparişler tarlaya bağlı olmayan bir ürün içinse bugünkü ekran doğru söylüyor: «Δεν μετριέται: 2 είδη χωρίς αντιστοίχιση.» B ise **«0 είδη με παραγγελία για αύριο»** yazıyor. Kuralımız «bilinmeyen sıfır değildir». (KANIT: aynı veriyle ikisini de çalıştırdım.)

**Hata 2: açılışta güvenlik satırı kısa süre kayboluyor.** B'de ekran yüklenirken «4 φυτεύσεις» sayısı çizilip adı yazılı tarla girişi yasağı satırı ve adı yazılı «άγνωστη αναμονή» satırları henüz çizilmemiş bir an oluyor (aynı anda alttaki «7 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» satırı görünüyor, yani bekleme işareti tümüyle kaybolmuyor): bilgisayarda 3 milisaniye, yavaşlatılmış telefonda yaklaşık 0,2 saniye. Bugünkü ekranda böyle bir an yok (q-2z bunu kapatmıştı). Zararı küçük (sayı zaten bekleyenleri saymıyor); ama aynı hata sınıfı. (KANIT: an var; TAHMİN: zarar düşük; BİLİNMEYEN: gerçek telefondaki süre.) Yavaş internetle ilk açılışta ayrıca bugünkü ekran önce görünüp sonra B'ye **atlıyor** (ölçümlerde ekran kayması bugünkü ekranda yavaşta 0,44–0,70, B'de 0,68–1,66 arasında değişti; sayı koşudan koşuya oynuyor, ama «önce eski ekran, sonra B» her koşuda oldu).

## 5. «Geçici gizleme» yönteminin bedeli (sade dille)

- Eski ekran silinmedi, sadece gizli: okumaların yaklaşık %31'i fazladan (55 yerine 72), ekranda 66 fazladan parça tutuyor. (KANIT)
- Aynı sayı ekranda iki yerde, farklı sözlerle: «4 χωρίς αναμονή» ve «4 φυτεύσεις»; «5 σε αναμονή» ve «7 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» (7 = 5 + 2 bilinmeyen). (KANIT)
- Bugünkü ekrandaki her güvenlik düzeltmesi B'ye ikinci kez yapılmak zorunda kaldı: 2–5 Aralık'ta beş düzeltme. (KANIT)
- B'nin kodu geç yükleniyorsa önce eski ekran görünüyor. B'yi iPhone'da uygulamadan açacak bir düğme yok, yalnız adres çubuğundan `?today=b`. (KANIT)
- İyi tarafı: büyüklüğü küçük (+4 kB sıkıştırılmış), ekran okuyucu sırası bozulmuyor. (KANIT; gerçek VoiceOver BİLİNMEYEN)

## 6. Benim önerim (karar senin)

1. Hedef olarak **B'nin ilk ekran sırasını** al: yasak, bilinmeyen beklemeler, sipariş, geciken iş, bekleme sayısı.
2. **«Νέος ψεκασμός» ve «Καταγραφή συγκομιδής» tek dokunuşta kalsın.** Yani B'nin sıralaması + bugünkü ekranın iki düğmesi (karma). Bu B'nin görünüşünü değiştirir; bu yüzden önce 320/375/390/430 px **önce/sonra önizlemesi** hazırlayıp sana göstereceğim. İzin vermeden canlıya girmez.
3. B'yi şimdiki haliyle **varsayılan yapmayalım**: Hata 1 ve 2 ile gelir.
4. Hava: ilk ekranda tek satır yeter.

## 7. Senin vereceğin kararlar

1. Bugünkü ekran / B / karma (öneri).
2. Kayıt düğmeleri tek dokunuşta kalsın mı (bugünkü) yoksa «Καταγραφή» arkasında mı (B, +1 dokunuş)?
3. Eski cümle «Το πιο σημαντικό σήμερα» kalsın mı? B bunu gizliyor.
4. Hava: tek satır mı, 5 günlük şerit mi?
5. Sipariş satırı çeşit sayısı mı göstersin (B), yoksa kasa sayısı mı (op-3 formülünü onaylaman gerekir)?
6. B'yi telefonda uygulama içinden açan bir düğme ister misin?
7. Karma tasarımın karşılaştırmalı önizlemesini hazırlayayım mı?

## 8. Karardan sonra «tek ekran» geçişi (yalnız plan, kod yok)

Şu an B, bugünkü ekranın **üstüne** ikinci bir ekran çiziyor ve eskisini gizliyor. Tek ekran: tek veri okuma, tek güvenlik kapısı, tek ekran. Adımlar (her biri ayrı küçük PR, hepsi `?today=b` arkasında, yani sen «tamam» demeden varsayılan ekran değişmez):

1. (B ya da karma seçilirse) Hata 1'i düzelt. ~60 satır.
2. Tek veri okuma: fazladan 17 okuma kalkar. Görünüş değişmez. ~250 satır.
3. Güvenlik bloğu tek parça, tek kapı: Hata 2 kapanır. ~300 satır.
4. Sipariş / geciken iş / bekleme satırları ekranın gerçek başı olur, alttaki tekrarlar kalkar. ~350 satır.
5. Düğmeler ve hava satırı gerçek parça; gizleme kodu silinir. ~300 satır.
6. Testler tek ekrana taşınır; sayfa boyu bütçesi yeniden belirlenir. ~300 satır, çoğu silme.
7. Varsayılan yap, `?today=b` kalkar. Önce/sonra resimlerini sen görürsün. ~150 satır.

Toplam yaklaşık 6–7 PR, 1500 satır (**TAHMİN**; üçte biri silme). Bugünkü ekranı seçersen B silinir (415 satır) ve iş biter.
