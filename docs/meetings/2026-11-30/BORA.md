# 30 Kasım 2026 ekip toplantısı: yalnızca senin verebileceğin kararlar
Beş ekip üyesi uygulamayı Demo çiftlikle denedi (bilgisayarda, iPhone'da değil). Her kararda ★ = ekibin önerisi. Cevabını numarayla yazman yeter (ör. «1a, 5★, 7b»).

**1. 31 Aralık'tan önce** (1 Ocak 2027'den itibaren ilaçlama kaydı elektronik olmak zorunda)
1. Gerçek 2026 ilaçlamaların: (a) 20 Aralık'a kadar hepsi uygulamaya girilsin, «Αρχείο ψεκασμών» sayacı 0 olsun ★ (b) yalnız Ocak'tan başla (c) kâğıtta devam.
2. Ziraat mühendisi: (a) Aralık'ta bir görüşme: makine dosyasını (CSV) ve Yunanca PDF'yi okur, 16 kuralı ve eksik etiketleri imzalar; ekip ona götüreceğin boş «Φύλλο για τον γεωπόνο» kâğıdını hazırlar (hiçbir değer yazmadan) ★ (b) yalnız dosyaları okusun (c) Ocak'a kalsın.
3. Yedek telefonun dışında: (a) her hafta yedek dosyası + CSV/PDF bilgisayara ya da e-postana ★ (b) ayda bir. Ekip ayrıca Σήμερα'ya «son yedek 7 günden eski» satırı koyar; 7 yerine başka gün istersen yaz.
4. Mühendise sorulacaklar: σέλινο, μυρώνι, βλήτα için EPPO kodu; tünel/sera ilaçlaması var mı; Yunanistan'ın kendi kayıt biçimi var mı.
5. 15 Aralık'tan sonra yalnız kayıt ve yedek düzeltmeleri birleşsin (dondurma): (a) evet ★ (b) hayır, her şey devam.

**2. Tasarım** (hepsi önce sana resimle gösterilir)
6. Güneş modu: (a) «Φως ημέρας» siyah-beyaz çerçeveli olsun, Σήμερα'nın üst çubuğunda tek dokunuşla açılsın ★ (b) bugünkü gibi Ρυθμίσεις içinde. Ayrıca koyu dolgu yalnız «όχι κοπή / όχι είσοδος» için mi olsun ★, yoksa yeşil düğmeler kalsın mı?
7. Alt sekmeler: (a) Φυτά, Χωράφια'nın içine girsin (üstte «ανά χωράφι | ανά καλλιέργεια»), yeni «Αρχείο» sekmesi gelsin (Ψεκασμοί, Συγκομιδές, Αποθήκη, Ταμείο) ★ (b) bugünkü plan kalsın.
8. Ekleme düğmeleri: 28 Kasım'da iki düğme + yüzen «+» kalsın dedin. Ölçüm: iki düğme 104 px yer tutuyor, «+» bir satırı örtüyor. (a) tek «+», açılınca 4 seçenek (Ψεκασμός, Συγκομιδή, Δουλειά, Παρατήρηση) ★ (b) olduğu gibi kalsın.
9. Güneşte deneme: bir sabah iPhone'unla tarlada 4 ekranın fotoğrafını çekip gönderir misin? ★ evet.

**3. İşçiler**
10. Sesli mesaj: (a) 6 sabit mesajı Hintçe konuşan biri okusun, ekranda ▶ düğmesi ★ (b) şimdilik yok. Arnavutça da olsun mu?
11. Hintçe metinleri ana dili Hintçe biri okusun (kadın/erkek ortak dil, «मज़दूर» yerine «कर्मचारी»): (a) evet, bulabileceğin biri var mı? ★ (b) böyle kalsın.
12. Tarla adları Hintçe okuyana: (a) her tarlaya numara + renk, tarladaki direğe de ★ (b) adın Hintçe harflerle yazılışı (bir insan yazar) (c) böyle kalsın.
13. Hasatta kasanın nereye gittiği (Αποθήκη / Απευθείας φόρτωση) işçi için: (a) isteğe bağlı, boş = bilinmiyor ★ (b) «Δεν ξέρω» seçeneği (c) zorunlu kalsın.
14. İşçi kartında depo miktarı: (a) sen bir iş için depo hesabını kaydettiysen kartta görünsün, yoksa hiçbir şey ★ (b) yalnız στρέμμα başına doz. (Uygulama dozu kendisi hesaplamaz.)
15. «Δεν έγινε» (yağmur, ilaçlanmadı) gerçek çiftlikte sunucuda SQL ister: (a) ekip SQL dosyasını ve testini yazsın, sen yüklersin ★ (b) şimdilik yok.
16. Boş ilaçlama işini her işçi «Το αναλαμβάνω» ile alabiliyor. İlaçlama belgesi olanlar işaretlensin, iş yalnız onlara açılsın mı? (a) evet ★ (b) hayır.
17. İşçi kendi bugünkü kasa sayısını görsün mü? (a) yalnız kendi sayısı, kimseyle karşılaştırma yok ★ (b) hiç görmesin.

**4. Komşu çiftçilerle pilot** (ilk kurulumdan önce)
18. Komşuların fiyat, müşteri ve ilaç kayıtlarını sen görmemelisin: (a) pilot verisi ayrı projede, yöneticisi başka biri ★ (b) aynı proje, yazılı kural.
19. Veri sözleşmesi (her çiftlik verisinin sahibi, ayrılırken dosyalarını alır) avukata yazdırılsın mı? (a) evet ★ (b) sonra.
20. İşçi gizlilik metni: (a) avukat kontrolü + Hintçe tam metin, pilotlardan önce ★ (b) yalnız avukat.

**5. SQL gerektirenler** (yalnız sen yüklersin)
21. Saatlik rüzgâr ve hamle: sunucuda var, telefon okuyamıyor. (a) okuma için SQL ★ (b) bekle.
22. Telefonun saati yanlışsa: ekranda ne yazsın (öneri «η ώρα του κινητού είναι λάθος») ve hasat kapısı saat düzelene kadar kapalı kalsın mı? ★ evet. (Bu SQL değil, metin kararı.)
23. Bekleyen eski SQL işleri (iki telefon aynı kaydı değiştirince kayıp ev-38, işçinin sahibin izlerini görmesi ev-46, hedef kasa ar-1d): sırayla yazılsın mı? ★ evet, birer birer.

**Ekip sormadan yapacak** (29 Kasım hata izni ve 28 Kasım özellik yetkisiyle): oturumu düşen işçi telefonunun sahip ekranına dönmesi; gönderilmeyen fotoğraflar; bir gün erken yazılan bekleme tarihi; işçi ekranına «Επανείσοδος» satırı; takılan eşitleme; çıkışta gönderilmemiş kayıt uyarısı; çift dokunuşla iki kayıt; saat kayması tespiti (metinsiz); «gönderildi/bekliyor» karışıklığı; gizlilik metnindeki avukat notu; Σήμερα'da kesim bloğunda serbest tarlalar önce; haftalık rapor, sipariş karşılaştırması, Πελάτες «—», «77 ανά ημέρα», Ρυθμίσεις yapışık yazı, Demo şeridini örten bildirim ve diğer küçük hatalar; yedek satırı, «Αρχείο ψεκασμών» eksiklerinin «senin düzeltebileceğin / mühendis gerekir» diye ayrılması ve nedene göre toplanması, yıl süzgeci; ilaçlama formunda yarınki siparişler satırı; «aynı karışım başka ürüne» düğmesi (doz taşınmaz); ölçüm planı; işçinin ilk günü için RUNBOOK listesi.
**Ertelendi (silinmedi):** çiy/don–tahmin, su EC, bayram şeridi, tohum listesi, hasat tahmini testi. Önce ölçüyoruz: 7 Aralık haftası 20 dakikalık ilk deneme senin iPhone'unda.
