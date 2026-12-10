# Sipariş, stok, hasat ve sevkiyat: ne işliyor, ne yanlış, formül önerisi

*10 Aralık 2026 · op-3 · Bora için, sade Türkçe. Teknik ek (İngilizce, kod ve test çıktısıyla): `docs/reviews/2026-12-10-op-3-orders-stock-technical.md`. Bu rapor yalnız inceleme: uygulamada hiçbir şey değişmedi. Canlı veriye (Supabase) hiç dokunmadım.*

Her bulgunun yanında bir etiket var: **KANIT** = testle çalıştırıp gördüm ya da kodda satırını gösterebiliyorum. **TAHMİN** = koddan çıkardım, çalıştırıp görmedim. **BİLİNMEYEN** = depodan bilemem, sen ya da telefonun bilir.

## 1. Kısa özet

- **Sağlam olan:** bekleme süresindeki (PHI) ya da bilinmeyen etiketli ekim «kesilebilir» sayılmıyor (KANIT). Okunamayan tablo «άγνωστο» gösteriyor, sıfır değil (KANIT). Hiçbir ekranda «müsait stok» diye uydurma bir sayı yok.
- **Yanlış olan:** aynı siparişi iki kez sayabiliyoruz, yüklemeyi iki kez düşebiliyoruz, ürüne bağlanmamış sipariş ve hedefi yazılmamış kasa sayıların dışında kalıyor. Toplam 11 ihlal saydım: **normal kullanımda ulaşılabilen 8** (çift sayım, çift düşme, doğrudan kasanın depodan düşmesi, iptal edilen siparişin düşmeye devam etmesi, silinen ekimin hasadı, üç farklı «7 gün» sayısı, ürüne bağlanmamış sipariş, hedefsiz kasa), **nadir ya da geçici 3** (iki parmakla aynı anda basış; ürün kaydı henüz gelmemiş telefonda sipariş kaybı), ayrıca **kodda var ama pratikte oluşmayan 2** (tarihi ya da kasa sayısı okunamayan hasat: form ve sunucu bunu kabul etmiyor; 11'e dahil değil). Normal kullanımda «bilinmeyen sıfıra dönüşüyor» dediğim yer yalnız ürüne bağlanmamış sipariş ve hedefsiz kasa. 11'inin hepsi başarısız (kırmızı) testle kanıtlı.
- **Uygulamada hiç olmayan kavramlar:** başka müşteriye ayrılmış stok, stokta kaç gün kalabildiği, atılan kasa, yarım kasanın hasatta/depoda yazılması.

## 2. İş nasıl akıyor (bugünkü hâli)

Sipariş (Κλούβες yedeği ya da Aloni'de elle) → «Παραγγελίες» tahtası → sabah kesim (hasat kaydı, «depo» ya da «doğrudan») → «Αποθήκη» → öğleden sonra yükleme (her müşteri için «Φορτώθηκε» düğmesi) → depodan düşer. Bu dört halka telefonda ayrı ayrı tutuluyor; aralarında tek bir «kasa defteri» yok.

## 3. Bulgular

### 3.1 Aynı kasa iki kez sayılıyor

| Bulgu | Etiket |
|---|---|
| Aynı kişinin aynı siparişi hem Κλούβες'ten içe aktarılır hem Aloni'ye elle yazılırsa tahta **16** diyor, gerçek **8**. İki yerde müşteri kodu farklı (Κλούβες rastgele kısa kod, Aloni uzun UUID) ve hiçbir ekran ikisini eşlemiyor; bu yüzden «από Κλούβες» uyarısı **çıkmıyor** (o uyarı yalnız kodlar birebir aynıysa çıkar, yani yalnız demoda). «Πελάτες» satırında 8 görünür, içe aktarılan müşteri ayrı satırda 8 daha. Gerçek şekille tekrar denedim: tahta `{ spinach: 16 }`, iki kartta da `twin false`. (Bu açık soru daha önce K2 diye kayıtlı.) | KANIT |
| «Φορτώθηκε» düğmesi müşteri koduna göre olduğu için aynı kişinin iki kartında ayrı düğme çıkıyor; ikisine de basarsan depodan 8 yerine **16** düşüyor. | KANIT |
| Doğrudan araca giden kasaları (depoya hiç girmedi) «Φορτώθηκε» ile işaretlersen depodan düşüyor: depo 5, doğrudan 10, yükleme 10 → depo **−5**. | KANIT |
| İki müşteri için «Φορτώθηκε»'ye iki parmakla neredeyse aynı anda basılırsa biri kayboluyor (ikisi aynı anda yazılıyor, sonuncusu öncekini eziyor). Arka arkaya basışta ikisi de kalıyor; pratikte çok nadir. | KANIT (testte); sahada: çok nadir |
| Siparişi sonradan iptal edersen yükleme kaydı kalıyor ve depodan düşmeye devam ediyor. | KANIT |
| Telefondaki sipariş girişinde kayıt başarılı olup ekran «kaydedilmedi» derse tekrar basınca 12 → 24 olabilir. Bu bulgunun kanıtı başka PR'ın (#1085, Playwright testi, okuma hatası enjekte ediliyor) kanıtıdır; burada yeniden çalıştırılmadı ve yukarıdaki 11 ihlale **sayılmadı**. Düzeltme #1085'te hazır, birleşmedi. | başka PR'ın kanıtı |
| Sonradan silinen bir ekimin hasadı «σήμερα κόπηκαν»da 0, depoda 7. Üç ayrı «7 günde kesilen» sayısı birbirini tutmuyor: Παραγγελίες kutusu 7, ürün kartı «κόπηκαν σε 7 ημέρες: 0», ürün listesi sayı göstermiyor (7 / 0 / sayı yok; ürünün başka canlı ekimi yoksa kart hiç çıkmaz). | KANIT; ekim silmenin sahada olması: TAHMİN |

### 3.2 Bilinmeyen sıfır sayılıyor (hangisi gerçekten oluşur?)

| Bulgu | Etiket |
|---|---|
| Zamanı okunamayan hasat depo satırında görünmüyor, «σήμερα κόπηκαν»a girmiyor. **Kodda var, pratikte oluşmaz (form ve sunucu sütunu reddediyor):** `harvested_at` sunucuda boş olamaz, form da kabul etmez; ancak bozuk yerel ya da içe aktarılmış satırda olur. | KANIT (kodda) |
| Okunamayan kasa sayısı depo sayfasında ayrı sayılıyor (iyi), tahtadaki «σήμερα κόπηκαν 0»da işaret yok. **Kodda var, pratikte oluşmaz (form ve sunucu sütunu reddediyor):** kasa sayısı sunucuda 0'dan büyük tam sayı olmak zorunda. | KANIT (kodda) |
| Tahtadaki «στην αποθήκη: 6» sayısı, hedefi yazılmamış 30 kasayı (işçinin eski kayıtları) hiç anmıyor. Yalnız depo sayfası söylüyor. | KANIT |
| «Αποθήκη» ekranındaki «Αύριο φεύγουν: 5» cümlesi, ürüne bağlanmamış 10 kasalık siparişi sayıya katmıyor ve söylemiyor. Ayrıca bütün ürünleri toplayan bir sayı; hata-67 kararı «ürünler arası toplam yok» diyordu. | KANIT |
| Sunucuda duran bir sipariş, **ürün (crop) kaydı** telefonda yoksa tahtadan sessizce siliniyor: 9 kasa kayboluyor. Sunucu tarafında bu olmaz (yabancı anahtar engelliyor); yalnız ürün kaydı telefona henüz inmemişken geçici olarak. | KANIT |
| Telefondaki siparişleri sunucuya taşıyan tek seferlik işlem, telefonda o ürünün kaydı henüz yoksa siparişi **ne sunucuya yazıyor ne yerinde bırakıyor**: sipariş yok oluyor. | KANIT (testte); geçici: ürün kayıtları önceden gelmişse olmaz |

### 3.3 Ayrılmış / satılamaz stok

| Bulgu | Etiket |
|---|---|
| PHI bekleyen ya da etiketi bilinmeyen ekim «kesilebilir» sayılmıyor. | KANIT (HOLDS) |
| Başka müşteriye söz verilen stok: böyle bir kavram **yok**. Tahta «20 sipariş · depoda 12» diyor, kimin hakkı olduğunu düşmüyor. Ama «müsait» diye bir sayı da göstermiyor, yani yanıltmıyor. | KANIT |
| Sevk edilen kasa yalnız sen «Φορτώθηκε»'ye basarsan depodan düşer. Dünün basılmamış yüklemeleri için uyarı yok (uyarı yalnız bugün için). | KANIT |
| Depoda 20 gün yatan kasa hâlâ «depoda 12» sayılıyor. Raf ömrü ve atılan kasa kaydı yok. Rengi 3. günden sonra değişen bir yaş etiketi var; 3 günün kaynağını RULES.md'de bulamadım. | KANIT (yok); 3 günün kaynağı: BİLİNMEYEN |
| İşçinin «depo/doğrudan» seçimi, sunucu kolonu (0036) onaylanmadıysa işçinin kendi telefonunda kalıyor; senin telefonunda o hasat «άγνωστο» görünür ve depoya eklenmez. Onayın verilip verilmediğini ben bilemem. | TAHMİN (koddan) / BİLİNMEYEN (onay durumu) |

Not: saat 12:00'den sonra tahta varsayılan olarak YARINI gösterir; bugünün yüklemeleri için «Σήμερα» düğmesine basmak gerekir ve «işaretlenmemiş yükleme» sayısı yalnız bugün seçiliyken görünür.

## 4. Formül önerisi (onayına sunuyorum; onaylanmadan hiçbir ekran bunu kullanmaz)

Kurallar: bilinmeyen «άγνωστο» kalır, asla 0 olmaz. Kasalar tam sayı (siparişte çeyrek kasa olabilir). Hiçbir [SET] eşiği karar vermez. Verim tahmini yapılmaz.

1. **Sipariş O** = o günün sipariş satırları toplamı; aynı müşteri-gün-ürün iki kaynaktan gelirse **bir kez** sayılır (hangi kaynak? Soru 1). Ürüne bağlanmayan siparişler «sayılmadı: n kasa» diye ayrıca yazılır.
2. **Bugün kesilen K** = bugünün tüm hasatları (depo + doğrudan). Ayrı bir bilgidir, depoya **eklenmez** (bir kısmı zaten depoda).
3. **Depoda D** = «depo» hedefli hasatlar − «depodan» yüklenenler. Hedefi yazılmamış kasalar yanında «+ n άγνωστα» diye durur (taslak Yunanca, sözlük onayı bekliyor), toplanmaz. Hiçbir hasatın hedefi yoksa D = «άγνωστο».
4. **Bugün yüklenecek** = bugünün siparişi − «Φορτώθηκε» basılanlar. Geçmiş günlerin basılmamışları da listelenir.
5. **Yarın depodan karşılanır** = en küçük(O, D). **Kesilecek ya da alınacak** = O − D (pozitifse; ikisi de biliniyorsa). Bu bir hesap, tahmin değil.
6. **Şimdi kesilebilir** = kapısı açık ekim sayısı (ekim cinsinden; kasaya çevrilmez). Bekleyen ve bilinmeyenler sayıya girmez, adıyla anılır.

### Üç örnek (hayali çiftlik günü, Perşembe 10 Aralık)

**Örnek 1, normal gün.** Depoda Çarşamba'dan 5 ıspanak. Sabah 06:30'da 30 kasa ıspanak kesildi: 20 depoya, 10 doğrudan Maria'nın aracına (bugünkü siparişi 10). Giorgos'un 6'sı depodan. 15:00'te yüklemeler işaretlendi: Maria 10 (doğrudan), Giorgos 6 (depodan). D = 5 + 20 − 6 = **19**. *(Bugünkü uygulama Maria'nın 10'unu da depodan düşer: 9 gösterir, 10 hatalı.)* Yarın ıspanak siparişi Maria 8 + Nikos 14 = 22 → depodan karşılanan 19, kesilecek 3.

**Örnek 2, bekleyen ekim.** Roka: A tarlası serbest. B tarlası 8 Aralık'ta etiketi **imzalı** bir ilaçla, PHI 7 gün → 15 Aralık'a kadar beklemede, sayıya girmez. Kişniş: etiketi imzasız ilaçla ilaçlanmış → bilinmeyen, sayıya girmez. Bugün 12 kasa roka depoya kesildi ve 12'si yüklendi (D = 12 − 12 = 0 **bilinen**; hiç depo kaydı olmasaydı D = «άγνωστο» olurdu, bugünkü gibi). Yarın roka siparişi 10 → «kesilecek 10 · kesilebilir: A (1 ekim) · bekleyen: B, 15 Aralık'a kadar». Roka için hedefi yazılmamış 12 kasa olsaydı kart D = «άγνωστο» + «12 χωρίς προορισμό» derdi, 0 demezdi.

**Örnek 3, Κλούβες siparişi geç geliyor.** 12:10'da Maria'nın yarınki 8 ıspanağını Aloni'ye elle yazdın. 20:30'da Κλούβες yedeğini içe aktardın, aynı sipariş orada da var. *(Bugün: O = 30, kodlar farklı olduğu için «από Κλούβες» uyarısı da yok, iki «Φορτώθηκε» düğmesi.)* Öneri: O = 22, «1 παραγγελία σε δύο εφαρμογές: μετρήθηκε μία φορά» satırı (taslak, sözlük onayı bekliyor; «χωρίς προορισμό» da taslak), tek düğme. 21:30'da Dimitris Κλούβες'e 6 roka yazarsa O(roka) = 16 olur ama şoför listesi 18:00'de kopyalandıysa uygulama listenin eskidiğini söyleyemez (içe aktarma saati ile kopyalama saati kayıtlı değil): bu kavram yok, Soru 6.

## 5. Cevaplaman gereken sorular

1. **Sipariş nerede yazılıyor?** Hem Κλούβες'e hem Aloni'ye yazıyorsan, aynı sipariş iki yerde olunca hangisi doğru sayılsın?
2. **Depodaki kasa ertesi güne kalıyor mu?** Kaç gün dayanır? Çürüyen ya da atılan kasa nasıl yazılsın (hasat kaydı silinemiyor, düzeltme satırı mı)?
3. **Yarım kasa gerçekten var mı?** Κλούβες'te ½ düğmesi var, Aloni hasatta yalnız tam kasa kabul ediyor. Bir kasa iki müşteriye bölünüyor mu?
4. **Sevkiyatı kim, hangi telefonda, ne zaman işaretliyor?** Her yüklemede «depodan / doğrudan tarladan» diye sorulsun mu?
5. **Sipariş yüklemeden sonra değişirse** (8 → 6) ne olsun: uyarı mı, otomatik düzeltme mi?
6. **Öğleden sonra ikinci bir kesim oluyor mu?** O kesim yarın sabahın stoku mu? Κλούβες'teki «hazır» (έτοιμο) işareti, «Φορτώθηκε» ile aynı olay mı? Aynıysa ikinci kez basmak yerine oradan alalım mı?
7. **Telefonundaki Hazırlık kartında 0036 ve 0037'yi onayladın mı?** (Ben göremem: BİLİNMEYEN.) İşçi hasat yazarken «depo / doğrudan» seçiyor mu?
8. **Sunucudaki siparişte «sent» durumu ne zaman verilir?** Gönderilmiş sipariş hâlâ «sipariş edilen» sayılsın mı? (Şu an sayılıyor: kodda yalnız iptal edilen ve silinen siparişler dışarıda; KANIT.)

## 6. Sıradaki adım

Önce 1. ve 4. soruyu cevapla; ikisi de en büyük ihlalleri (çift sayım, çift düşme) kapatır. Cevaplardan bağımsız yapılabilecek küçük düzeltmeler (hızlı basışta kayıp, okunamayan/tarihsiz hasatın sessizce atılması, ürünü bulunamayan siparişin kaybolması) ayrı işler olarak açılabilir; teknik ekte her biri için en küçük düzeltme yazılı.
