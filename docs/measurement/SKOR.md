# Skor tablosu: başarıyı neyle ölçüyoruz (Bora için tek sayfa, 10 Aralık 2026)

Senin sözün: «Başarıyı PR sayısıyla değil, işlem süresi, dokunma sayısı, doğru kayıt oranı, veri bütünlüğü ve çiftçinin azalan iş yüküyle ölç.» Bundan sonra günlük özetler PR sayısını değil bu tabloyu gösterir. Ayrıntı (İngilizce): `docs/measurement/SCOREBOARD.md`.

**Hedef yok.** Hedefi sen koyarsın; ben hiçbir sayıyı hedef diye yazmadım. Etiketler: **KANIT** = ölçülmüş ya da dosyada duruyor. **TAHMİN** = makul ama ölçülmedi. **BİLİNMEYEN** = kimsenin elinde yok. Otomatik sayılar demo çiftlikte, bilgisayarda; iPhone ya da tarla koşulu değil.

## Bugünkü değerler

| Ne ölçüyoruz | Bugün | Etiket |
|---|---|---|
| **1. İşlem süresi** (saniye, boşa dokunuş) | Hiç ölçülmedi | BİLİNMEYEN: senin kronometreli ilk turun gerek |
| **2. Dokunma + kaydırma** | Hasat kaydı (sahip): 6 dokunuş. Sipariş ekle: 6 dokunuş, 2344 px kaydırma. Sabah yükleme işareti: 4 dokunuş, 1946 px. İşçi «Έγινε»: 4 dokunuş (başlangıç saati düğmesiyle 3). İşçi hasat: 7 dokunuş, 1221 px. İlaçlama kaydı başlat: 1 dokunuş | KANIT (her kontrolde korunuyor, sadece düşebilir) |
| **3. İlk ekranda cevap** (Σήμερα) | 6 sorudan 3'ü kaydırmadan görünüyor: tarlaya giriş yasağı, ilk bilinmeyen bekleme, ilk kesilecek ekim görünüyor; **bekleyen sayısı, siparişin eksiği, geciken iş görünmüyor** (320 px'te kesilecek ekim de yok). «Bugün kaç kasa kes/yükle» **hiçbir ekranda ilk bakışta yok** | KANIT |
| İşçi ekranı | Girme yasağı hep ilk ekranda; ilk iş ilk gün (gizlilik kartı açıkken) **ilk ekranın dışında**, sonraki günlerde içinde; Hintçede «Έγινε» düğmesi dışında | KANIT |
| **4. Doğru kayıt oranı** | Hiç örneklenmedi. Demo bunu ölçemez (veri uydurma) | BİLİNMEYEN: senin haftalık örneğin gerek |
| **5. Veri bütünlüğü** | Siparişten sevkiyata kadar 11 sayım hatası bulunmuştu: 5'i düzeltildi, 6'sı açık (ayrıntı aşağıda) | KANIT |
| Veritabanı değişiklikleri (Bora yükler) | İki değişiklik hazır ve bekliyor (ayrıntı aşağıda) | KANIT / BİLİNMEYEN |
| **6. İş yükün** | Günde uygulamada kaç dakika, kâğıt/mesajın yerine geçen iş: veri yok. Bildiğimiz: sipariş **iki yerde** yazılıyor olabilir (Κλούβες ve Aloni) | BİLİNMEYEN / TAHMİN |

## Veri bütünlüğü, ayrıntı

- **Düzeltildi (5):** iki «Φορτώθηκε» dokunuşundan biri kayboluyordu; telefondan sunucuya geçmeyen sipariş kayboluyordu; sunucudaki sipariş ürün kaydı yoksa sessizce siliniyordu; silinen ekimin hasadı bazı ekranlarda sayılıyor bazılarında sayılmıyordu (iki hata). Bunların testlerini bugün yeniden çalıştırdım, hepsi geçti.
- **Açık, senin cevabını bekliyor (4):** aynı sipariş Κλούβες'te de Aloni'de de varsa iki kez sayılıyor; aynı yükleme depodan iki kez düşüyor; doğrudan araca giden kasa depodan düşüyor; iptal edilen sipariş düşmeye devam ediyor.
- **Açık, soru gerekmiyor, düzeltilmedi (2):** «Αύριο φεύγουν» ürüne bağlanmamış siparişi saymıyor; depo satırı «hedefi yazılmamış kasa var» demiyor.
- **Tutuyor:** bekleyen ya da etiketi bilinmeyen ekim «kesilebilir» sayılmıyor; okunamayan tablo «άγνωστο» gösteriyor. Yarım kasa: tutuyor ama modellenmemiş (hasatta yarım kasa yazılamıyor).

## Veritabanı değişiklikleri (yüklemeyi sen yaparsın)

- **#922:** arşivlediğin işçinin erişimi sunucuda da kapanır. Hazır, incelendi, seni bekliyor.
- **#973:** iki telefon aynı kaydı değiştirirse ikincisi sessizce ezmesin. Hazır, incelendi; #922'den sonra yüklenir.
- **#975, #979, #1085:** 10 Aralık 12:31'de yanlışlıkla kapandı (başka bir PR'ın metnindeki bir sözcük GitHub'da «kapat» sayıldı), 13:55'te yeniden açıldı. Hiçbir şey kaybolmadı, hâlâ birleşmedi.
- **Bilinmiyor:** üretimde 0042 yüklü mü; arşivlenmiş ama erişimi açık işçi kaç. Bunu RUNBOOK'taki salt-okunur sorguyla sen bakarsın.

## Senin ölçeceklerin

1. **Süre turu** (`docs/measurement/OLCUM.md`, aylık ~20 dk, **demo çiftlikte**): iPhone kronometresi, 4 görev, her biri için saniye ve boşa dokunuş. İşçi turu iki ayda bir, 10 dk, işçinin adını yazma.
2. **Haftalık doğru kayıt örneği (öneri):** haftanın ilaçlama, hasat ve sipariş kayıtlarından **10 tane seç**; her birini gerçekle karşılaştır (tarla, ürün, doz, kasa sayısı, tarih). Kaçı tamamen doğru? Kâğıda «7/10» yaz. Uygulamaya hiçbir şey kaydedilmez, kimse izlenmez. 10 sayısı benim önerim; sen değiştir.
3. **Ayda bir** «Αρχείο ψεκασμών» üstündeki üç göstergeyi kâğıda geçir (eksik kayıt sayısı, geç girilen, yedek uyarısı); gerçek çiftlikte yalnız okursun.
4. **Üretim kontrolü** (RUNBOOK'taki salt-okunur SQL): 0042 yüklü mü, arşivlenmiş ama erişimi açık işçi var mı.

## Senin koyacağın hedefler

İlk süre turundan sonra: her görev için süre hedefi; doğru kayıt oranı için alt sınır (örn. «10 kayıttan en az kaçı»); ilk ekranda hangi soruların cevabı bulunmalı. Tasarım planında yazılı eski sayılar var (Σήμερα ≤ 1800 px, işçi hasadı 4 dokunuş, işçinin ilk işi ≤ 450 px) ama onaylayıp onaylamadığını kontrol etmedim; sen «evet» demeden hedef saymıyorum.

## Senden cevap bekleyen sorular (altı açık hatayı kilitliyor)

Aynı sipariş iki yerde varsa hangisi sayılsın (Κλούβες mi Aloni mi)? Yüklemeyi kim, hangi telefonda işaretliyor, «depodan / doğrudan» diye sorulsun mu? Sipariş yüklemeden sonra değişirse ne olsun? (`docs/urun/2026-12-10-op-3-siparis-stok.md` soru 1, 4, 5.)

## Günlük özet nasıl görünecek

Her satır etiketli: «Dokunma/kaydırma: bugünkü tabana göre aynı (KANIT)», «İlk ekran: 3/6 (KANIT)», «Veri bütünlüğü: 6 açık, yeni 0 (KANIT)», «Süre, doğru kayıt, iş yükü: BİLİNMEYEN, senin turunu bekliyor». Otomatik kısım için küçük bir betik var: `node docs/measurement/scoreboard.mjs`.
