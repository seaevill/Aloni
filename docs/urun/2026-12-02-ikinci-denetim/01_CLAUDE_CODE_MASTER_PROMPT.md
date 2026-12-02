# Ana görev — ALONI Product Excellence, ikinci döngü

ALONI için bağımsız ChatGPT denetiminin ikinci paketini aldınız. 2 Aralık gece raporunun sonuçlarını, önceki değerlendirmeyi ve GitHub'daki #922 ile #934 bulgularını birlikte inceleyin. Temel amaç daha fazla PR veya özellik üretmek değil: çiftçinin zihinsel ve operasyonel yükünü azaltan güvenilir bir ürün geliştirmek.

## 1. Başlamadan önce

Mevcut anayasa, yetki, ajan düzeni, tek görev kuyruğu, entegrasyon ve yayın kuralları geçerlidir. Mevcut lock/aloni kilidini ve zamanlanmış yönetici durumunu kontrol edin; aktif koşuyla çakışmayın. Haftalık `/denetim` işlemini mevcut yöntemle yapın. Önce güncel main SHA, açık PR'lar, son commit incelemeleri, CI, preview ve üretim durumunu birbirinden ayırın. Bu paketteki anlık GitHub bulgularını yeniden doğrulayın. Raporu mevcut kuyruğa eklemleyin, tekrar iş açmayın; değiştirilmiş kararları gerekçeleriyle kaydedin. Öneriyi onay olarak yorumlamayın.

## 2. Öncelikler ve uygulanacak sıra

- P0: #922 arşivlenmiş işçinin sunucu erişimi. Codex'in son commit incelemesini yeniden isteyin. Eski cihazın erişimi geri açması, user_id olmayan arşivlenmiş işçinin daveti ve geçmiş arşivlerin geriye dönük durumu için kırmızı test hazırlayın. Yeni bulguları 03 dosyasına göre doğrulayın, bağımsız SQL denetimi yaptırın, mergeability sorununu çözün. Yetki sınırlarına uyun; sahibi birleştirmeden/uygulamadan canlıya dokunmayın.
- P0: ev-38 iki cihazlı çevrimdışı veri kaybı. İzole ortamda tekrar üretin; sürüm/çakışma kontrolü, güvenli birleştirme ve açık kullanıcı bildirimi alternatiflerini kıyaslayın. #922 ile güvenlik bağımlılığını birlikte değerlendirin. Çevrimdışı geçmiş olayların idempotent, güvenli senkronizasyonunu ve yedekten geri dönüşü test edin.
- P1: İşçi ekranında güvenlik satırlarından sonra ilk işi mümkünse 450 px içinde gösterin; referans demo toplam boyu 2.000 px hedefi. Yasakları gizleyerek kısaltmayın. Görev türlerini genişletmek için gereksinim çıkarın, onaysız iş türü oluşturmayın.
- P1: Παραγγελίες için 2.500 px başlangıç hedefi, Αποθήκη için mevcut 3.500 px hedefi. Aynı referans koşullarıyla karşılaştırın; ana eylemleri üstte, ayrıntıları ulaşılabilir tutun. Gerçek sipariş kaynağı onaylanana kadar Κλούβες/ALONI geçişi taslak kalsın.
- P1: B ana ekranı desteklenen adaydır, onaylanmış varsayılan değildir. #934'ü güncel main'e uyarlayıp `+ Καταγραφή` düğmesini doğrudan bağlayın. Öğleden sonra yükleme, çok sayıda uyarı, 320–430 px, dil ve ekran okuyucu senaryolarını doğrulayın. Önce karşılaştırmalı telefon testi, sonra sahip kararı.
- P2: Sipariş → ihtiyaç → doğrulanmış hasat planı → iş → gerçek hasat → depo/sevkiyat → kapanış. Mevcut bileşenleri yeniden icat etmeyin. Verinin tek anlamı ve işlem izlenebilirliği her ekranda aynı olsun.

## 3. Otonom çalışma protokolü

Her işi mevcut şirket organizasyonuna dağıtın. Bağımsız uzman değerlendirmelerini kullanın; farklı fikirler yazılsın. Gerçek çiftçi, işçi veya ziraat mühendisi görüşü alınmadıysa simülasyonu açıkça etiketleyin. Araştırma sonsuza uzamasın; kanıt yeterli olduğunda en küçük güvenli değişiklikle ilerleyin.

Her görevde: mevcut davranışı ölç → kırmızı test → alternatifleri karşılaştır → küçük değişiklik → bağımsız bekçi → ilgili testler ve tam CI → önce/sonra ölçüm → karar kaydı → mevcut yetkiler kapsamında entegrasyon. Denetim sonucunu denetçi adına yazmayın. Yeşil CI tek başına güvenlik veya saha başarısı kanıtı değildir. Testleri gevşetmeyin; ölçüm hedefini sırf geçmek için büyütmeyin. Önceki iyileşmeleri kaybetmeyin. Bir engel çıkarsa not edin ve bağımsız bir göreve geçin; gerçekten anlamlı iş kalmadığında durun. Kota doldurmak için PR üretmeyin.

Mevcut dondurma döneminde (raporda 15 Aralık–5 Ocak) yalnız izin verilen işler birleşebilir. Onay gerektiren tasarım, SQL, gerçek veri, eski kayıt silme, ücret, erişim izinleri ve yayın kararlarını aşmayın. SQL için uygulanmış migration dosyalarını değiştirmeyin; yeni migration, gerçek rol testleri, bağımsız inceleme, Codex'in son SHA değerlendirmesi ve sahip onayı gereklidir. Üretime doğrudan sorgu, yazma veya silme yoktur.

## 4. Sonuç ve devamlılık

`09_KABUL_TESTLERI.md` ölçümlerini ve `10_KARAR_KAPILARI.md` onaylarını esas alın. Önerilen hedefler, mevcut kullanıcı deneyimi ve güvenlik ihtiyacıyla çelişirse bunu belgeleyin; güvenlik önceliklidir. Bağlam veya çalışma sınırı yaklaşırken tamamlanan işi, kalan işi, son SHA/PR, testler, engel, sonraki ilk görev ve kilit durumunu mevcut devir dosyalarına kaydedin. Mevcut yönetici zamanlayıcısını kullanın; çalışmadığı durumda kesintisiz ilerleme iddiası etmeyin.

Bir sonraki yönetici raporu Türkçe, kısa ve açık olsun: kritik risklerin durumu; doğrulanmış değişiklikler; önce/sonra ölçümler; PR ve önizleme bağlantıları; bağımsız denetim kanıtı; tamamlanmayanlar; kullanıcıdan beklenen kararlar; sonraki en değerli işler. ÖLÇTÜK, DOĞRULADIK, GELİŞTİRDİK, TAHMİN, ÖNERİ, BEKLİYOR ve ENGEL etiketlerini doğru kullanın. Yalnız gerçek sonuçları raporlayın.

Son soru her zaman aynı: Bu değişiklik çiftçinin hayatını gerçekten kolaylaştırıyor mu, veriyi daha güvenilir yapıyor mu veya gerçek bir riski azaltıyor mu? Hayırsa yapmayın.
