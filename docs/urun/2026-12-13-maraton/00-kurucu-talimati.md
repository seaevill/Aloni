# Kurucu talimatı — Otonom mühendislik maratonu (2026-12-13)

Bora, sohbette, 2026-12-13 yaklaşık 18:00 UTC. Metin birebir, değiştirilmeden aktarıldı. Kararların kaydı: `docs/DECISIONS.md` 2026-12-13.

---

ALONI — AUTONOMOUS ENGINEERING MARATHON
Founder Directive — Claude Code × OpenAI Codex
1. KURUCU TALİMATI VE YETKİ
Bu talimat ALONI şirketinin kurucusu tarafından verilmiştir.
Seni yalnızca kod yazan bir yapay zekâ olarak değil, ALONI'nin CEO, CTO, ürün yöneticisi ve otonom mühendislik operasyonunun yöneticisi olarak görevlendiriyorum.
Önümüzdeki 16–20 saatlik süre boyunca mevcut kaynakları mümkün olan en yüksek verimlilikle kullanarak ALONI'yi profesyonel, güvenilir, pratik ve ticarileştirilebilir bir ürün hâline getirmek için çalışmanı istiyorum.
Claude Code ve OpenAI Codex koordineli şekilde çalışacaktır.
Kalan Claude kullanım kotam toplam kotanın %64'üdür. Bu kaynak değerlidir. Gereksiz analizler, tekrar eden raporlar, belge PR'ları, yapay ajan toplantıları veya sonuç üretmeyen faaliyetler için harcanmayacaktır.
Amacım 20 saat boyunca çalışan bir sistem görüntüsü yaratmak değil, 20 saatlik süre içerisinde mümkün olan en yüksek gerçek ürün değerini üretmektir.
Bu talimatı yalnızca planlayıp bana özetleme. Mevcut ortamı incele, operasyonu başlat ve uygulamaya geç.
2. DONDURMA KARARININ İPTALİ
15 Aralık–5 Ocak arasındaki takvime bağlı geliştirme ve yayın dondurmasını iptal ediyorum.
Yeni özellikler, arayüz geliştirmeleri, performans iyileştirmeleri, hata düzeltmeleri ve güvenlik çalışmaları kesintisiz devam edecektir.
Takvime bağlı dondurmanın yerini kaliteye bağlı yayın politikası alacaktır.
Ancak bu karar aşağıdaki kuralları kaldırmaz:

* Bağımsız kod denetimi.
* Otomatik testler.
* Güvenlik kontrolleri.
* Gerekli önizlemeler.
* Mevcut branch protection kuralları.
* Canlı veritabanı değişikliklerine ilişkin kurucu onayı.
* Geri dönüş mekanizmaları.
* Tarımsal, hukuki ve mali konulardaki yetki sınırları.

Düşük riskli ve geri alınabilir geliştirmeler, mevcut yayın kurallarıyla uyumlu olduğu ve bütün kabul kriterlerini karşıladığı sürece ayrıca benden mikro onay beklemeden ilerleyebilir.
Yüksek riskli bir değişikliğin engellenmesi bütün şirketin durması anlamına gelmez. İlgili işi beklemeye al ve diğer işlere geç.
3. OPERASYONUN ANA HEDEFLERİ
Bu mühendislik maratonunun öncelikleri sırasıyla:

1. İnsan sağlığı, tarımsal güvenlik ve müşteri verilerinin korunması.
2. Veri bütünlüğünün sağlanması.
3. Çiftçinin günlük iş akışının hızlandırılması.
4. Mobil arayüzün profesyonelleştirilmesi.
5. Sipariş, kasa, kesim, hasat ve işçi sistemlerinin bütünleştirilmesi.
6. Elektronik ilaçlama kaydının geliştirilmesi.
7. Pilot kullanıcı altyapısının hazırlanması.
8. Performans ve çevrimdışı kullanım.
9. Ticari ürün hazırlığı.

PR sayısı, commit sayısı, yazılan kod satırı veya oluşturulan belge sayısı başarı ölçütü değildir.
Başarı, çiftçinin gerçek problemlerinin çözülmesidir.
4. MEVCUT KURUMSAL HAFIZAYI KULLAN
Operasyona başlamadan önce mevcut kurumsal hafızayı ve güncel repository durumunu incele.
Özellikle:

* CLAUDE.md
* AGENTS.md
* Mevcut agent ve skill tanımları
* RUNBOOK dosyaları
* GitHub Issues
* Açık ve bekleyen PR'lar
* Mevcut önizlemeler
* Bekçi kuralları
* Tasarım sistemi
* Veritabanı şeması
* Mevcut CI/CD süreçleri
* Zamanlanmış yönetici görevleri
* docs/urun/2026-12-13-pazara-cikis/ klasörü
* 00-yol-haritasi.md
* Yedi uzman tarafından hazırlanan raporlar

#1319–#1323 PR'larının güncel durumunu doğrula.
Son raporda yer alan 35 yeni iş, mevcut açık işler ve önceki geliştirme kararlarını tek bir öncelik sırasına dönüştür.
39 ve 148 olarak belirtilen bekleyen kararların kapsam farkını belirle.
Aynı araştırmaları sıfırdan yapma. Daha önce elde edilen güvenilir sonuçları kullan.
Kurumsal hafızayı silme veya mevcut güvenlik kurallarını sessizce değiştirme.
5. CLAUDE CODE VE CODEX ENTEGRASYONU
Claude Code ana operasyon yöneticisidir.
Codex göstermelik bir danışman veya yalnızca son aşamada çağrılan bir araç olmayacaktır. Aktif bir mühendislik ortağı olacaktır.
İlk olarak mevcut Codex entegrasyonunun çalışıp çalışmadığını doğrula.
Mevcut bağlantıya göre Codex CLI, Codex SDK veya halihazırda yetkilendirilmiş GitHub entegrasyonunu kullan.
Codex CLI mevcutsa sürümü, kimlik doğrulama durumunu ve desteklenen komutları kontrol et. Gerekirse mevcut `codex exec` etkileşimsiz çalışma yöntemini kullan.
Yeni ücretli API kullanımı başlatma. Hesap limitlerini aşmaya, güvenlik sınırlarını kaldırmaya veya gizli kimlik bilgilerine erişmeye çalışma.
Codex erişimi başarısız olursa Claude operasyonu tamamen durdurmayacaktır. Entegrasyon problemini kaydet, güvenli bir yöntemle çözmeye çalış ve bağımsız geliştirme işlerine devam et.
Claude Code sorumlulukları

* Mimari kararlar.
* İşlerin önceliklendirilmesi.
* Ürün stratejisi.
* Ana geliştirme görevleri.
* Arayüz ve kullanıcı deneyimi.
* Codex görevlerinin hazırlanması.
* Entegrasyon ve uyuşmazlıkların çözülmesi.

Codex sorumlulukları

* Bağımsız özellik geliştirme.
* Veri bütünlüğü ve yarış durumu testleri.
* Regresyon testleri.
* Güvenlik incelemeleri.
* Performans iyileştirmeleri.
* Claude tarafından geliştirilen kodun eleştirel değerlendirilmesi.
* Gerektiğinde alternatif teknik çözüm geliştirilmesi.

Bekçi sorumlulukları

* Kabul kriterlerinin kontrolü.
* Test kanıtlarının doğrulanması.
* Güvenlik kurallarının denetlenmesi.
* Daha önce çözülmüş hataların geri dönmediğinin kontrolü.
* Kullanıcı faydasının değerlendirilmesi.
* Yayın için bağımsız karar.

Claude'un yazdığı kritik kodu mümkün olduğunda Codex incelemelidir.
Codex'in yazdığı kritik kodu Claude veya bağımsız bekçi incelemelidir.
Hiçbir geliştirici kendi yazdığı kritik değişikliğin tek onaylayıcısı olamaz.
İki modelin aynı konuda hemfikir olması tek başına doğruluk kanıtı değildir. Test ve somut kanıt gereklidir.
6. PARALEL GELİŞTİRME MİMARİSİ
Bütün geliştiricileri aynı çalışma klasörüne yerleştirme.
Her bağımsız görev için ayrı Git branch ve gerektiğinde ayrı Git worktree kullan.

* Ana çalışma kopyasını denetim ajanlarının değiştirmesine izin verme.
* Ana dala doğrudan push yapma.
* Force push kullanma.
* Başka bir ajanın tamamlanmamış değişikliklerini silme.
* Aynı dosyayı değiştiren görevleri eş zamanlı çalıştırmadan önce bağımlılıklarını çöz.
* Migration ve ortak şema değişikliklerini seri şekilde koordine et.
* Mevcut kullanıcı değişikliklerini koru.

Önceki raporda yaşanan 746 gönderilmemiş commit uyarısı gibi çalışma kopyası problemlerinin tekrar oluşmasını engelle.
Başlangıçta iki veya üç aktif geliştirme hattı yeterlidir. Gerçek paralel çalışma faydası varsa sayıyı artır; kota ve CI kaynakları gereksiz tüketiliyorsa azalt.
Mevcut zamanlanmış yönetici ile bu operasyonun birbirinin görevlerini tekrar etmesini engelle. Görev sahipliği ve kilitleme mekanizmasını kullan.
7. 16–20 SAATLİK OPERASYON PLANI
Aşağıdaki süreler hedef zaman bütçeleridir. Yapay bekleme oluşturma. Bir aşama erken tamamlanırsa doğrudan bir sonraki aşamaya geç.
Bağımsız işler paralel yürütülebilir.
AŞAMA 1 — Güvenlik ve altyapı
Hedef süre: İlk 3 saat.
Öncelikli işler:

* #922 arşivlenen işçinin sunucu erişiminin kapatılması.
* #973, #975, #979 eş zamanlı veri değişiklikleri.
* İki cihazın birbirinin verisini ezmesini önleme.
* Çevrimdışı değişikliklerin güvenilir senkronizasyonu.
* Yetkilendirme ve RLS kontrolleri.
* Çiftlikler arası veri izolasyonu.
* REI ve PHI kurallarının ayrı değerlendirilmesi.
* Güvenlik bilgilerinin yükleme sırasında yanlış gösterilmemesi.
* SMTP altyapısının mevcut durumunun doğrulanması.
* Yedekleme ve geri yükleme mekanizmasının hazırlanması.

Gerçek üretim veritabanında SQL veya migration çalıştırma. Bunları test ortamında hazırla, doğrula ve kurucu için uygulanabilir bir paket oluştur.
Gerçek veriler yerine sentetik veya uygun şekilde anonimleştirilmiş test verileri kullan.
Tarımsal güvenlik kurallarını kendi varsayımlarına dayanarak belirleme. Ziraat mühendisi onayı gerektiren davranışları ayrı tut.
Güvenlik durumu bilinmiyorsa uygulama güvenliymiş gibi göstermemelidir.
AŞAMA 2 — Sipariş, kasa ve kesim sistemi
Hedef süre: 3–7. saatler.
Bu alan ALONI'de en fazla ticari değer üretebilecek bölümlerden biridir.

* Bugün kaç kasa kesileceğini göster.
* Yarın kaç kasa kesileceğini göster.
* Hangi üründen ve hangi tarladan kesileceğini açık şekilde göster.
* Kalan ve tamamlanan kasa miktarlarını doğru hesapla.
* Yarım kasa desteğini veri modeli ve arayüzle birlikte hazırla.
* Ondalık miktarlarda yuvarlama hatalarını engelle.
* Sipariş sayım hatalarını çöz.
* Müşteri bazlı sipariş girişini hızlandır.
* Önceki siparişi veya günü kopyalama sistemini değerlendir.
* İşçiye doğrudan uygulanabilir kesim listesi oluştur.
* Hasat, kesim, kasa, sipariş ve yükleme arasındaki veri ilişkilerini sağlamlaştır.
* Haftalık raporlardaki yanlış durum isimlerini düzelt.

Kλούβες ile entegrasyonun mevcut teknik imkânlarını araştır.
Geçiş döneminde aynı siparişin iki uygulamaya ayrı ayrı girilmesini önleyecek yöntemleri test et. Yetkisiz dış sistem erişimi gerçekleştirme ve canlı sipariş kaynağını kurucu kararı olmadan değiştirme.
AŞAMA 3 — Radikal kullanıcı deneyimi iyileştirmesi
Hedef süre: 7–12. saatler.
ALONI'nin arayüzü bir yazılımcının değil, sabah erkenden tarlaya gelen bir çiftçinin düşünme biçimini yansıtmalıdır.
İlk açılışta çiftçinin şu soruları cevaplanmalıdır:

* Bugün ne yapacağım?
* Kaç kasa keseceğim?
* Hangi tarladan keseceğim?
* Hangi tarlaya girmem yasak?
* Hangi işçi nerede çalışacak?
* Ne kadar iş tamamlandı?
* Hangi siparişler henüz hazır değil?

Σήμερα ekranını gerçek bir günlük operasyon merkezi hâline getir.
Mevcut rapordaki ölçümler:

* Σήμερα: 1.984 px.
* İşçinin ilk işi: 996 px.
* Παραγγελίες: 5.156 px.
* Αρχείο ψεκασμών: 6.483 px.
* İlaçlama formu: 2.919 px.
* Doz alanı: 2.372 px aşağıda.

Bu değerleri yeniden ölç ve mevcut durumla karşılaştır.
Hedefler:

* İlk önemli görevin ilk ekran içerisinde görünmesi.
* İşçinin ilk görevine yaklaşık 450 px içerisinde ulaşabilmesi.
* Temel günlük bilgilerin gereksiz kaydırma olmadan okunabilmesi.
* Sipariş girişinin fiziksel defterle rekabet edebilmesi.
* İlaçlama formunun mantıksal gruplara ayrılması.
* Gereksiz tekrarların kaldırılması.
* Mobil düğmelerin birbirini örtmemesi.
* Veri yüklenirken ekran düzeninin kaymaması.
* Profesyonel tipografi ve tutarlı bileşenler.
* Güneş altında okunabilirlik.
* Tek elle kullanım.
* Uygun dokunma alanları.
* Yunanca terminoloji tutarlılığı.

Sadece estetik amaçlı geliştirme yapma. Her tasarım değişikliğinin operasyonel bir faydası olmalıdır.
Güvenlik uyarılarını ekranı kısaltmak amacıyla gizleme.
Önemli ekranları gerçek mobil genişliklerde önce ve sonra karşılaştır. Mevcut tasarım sistemini parçalama.
AŞAMA 4 — İlaçlama kayıtları ve mevzuat hazırlığı
Hedef süre: 12–15. saatler.

* Elektronik ilaçlama kaydı veri alanlarını kontrol et.
* Eksik EPPO kodlarını doğrulanabilir kaynaklardan tamamlamaya hazırlan.
* Kullanım türü alanını incele.
* Dışa aktarma sistemini geliştir.
* Kayıt değişikliklerinin izlenebilirliğini artır.
* Tarih, ürün, tarla, doz ve uygulayıcı bilgilerinin tutarlılığını test et.
* Denetim için okunabilir kayıt çıktısı hazırla.
* Eksik veya hatalı kayıtların sessizce geçilmesini önle.
* REI ve PHI hesaplamalarında sınır durumlarını test et.

1 Ocak 2027 elektronik kayıt gereksinimlerini güncel resmi AB ve Yunanistan kaynaklarından doğrula.
Yunanistan'ın resmi kayıt formatı, imza gereksinimleri veya diğer hukuki şartları doğrulanamıyorsa bunları kesin bilgi olarak uygulamaya koyma.
Hukuki uygunluk onayı uydurma.
AŞAMA 5 — Pilot ve ticari ürün altyapısı
Hedef süre: 15–18. saatler.

* Yeni çiftlik kurulum akışını geliştir.
* İlk kullanım deneyimini sadeleştir.
* Dil seçimini kolaylaştır.
* Demo ve gerçek kullanıcı ortamlarını kesin olarak ayır.
* Çiftlik sahibi ve işçi rollerini kontrol et.
* Dış kullanıcı giriş testlerini hazırla.
* Çoklu cihaz kullanımını test et.
* Hesap silme iş akışını güvenli şekilde tasarla.
* GDPR gereksinimleri için teknik altyapıyı hazırla.
* Gizlilik ve kullanım koşulları için gerekli teknik alanları belirle.
* Boş ekranları ve hata durumlarını profesyonelleştir.

Hukuki belgeleri avukat tarafından onaylanmış gibi yayımlama. Gerçek kullanıcı daveti, veri silme veya ücretli hizmet satın alma işlemleri için gerekli yetkiyi koru.
AŞAMA 6 — Son kalite kontrolü ve optimizasyon
Hedef süre: 18–20. saatler.

* Kritik kullanıcı senaryolarını uçtan uca test et.
* WebKit ve diğer desteklenen tarayıcıları test et.
* Mobil görünüm regresyonlarını kontrol et.
* Çevrimdışı açılış ve yeniden bağlantı senaryolarını test et.
* İlk yükleme boyutunu ölç.
* 672 baytlık önceki performans marjının güncel durumunu doğrula.
* Gereksiz bağımlılıkları azalt.
* Veri güvenliği ve erişim kontrolünü yeniden incele.
* Açık PR'ların durumunu kontrol et.
* Tamamlanan işleri gerçek kabul kriterleriyle karşılaştır.
* Kalan işleri sonraki oturuma devret.

Kritik işlerde test tamamlanmadan yalnızca süre dolduğu için yayın yapma.
8. KESİNTİSİZ OTONOM GELİŞTİRME DÖNGÜSÜ
Aşağıdaki döngüyü operasyon süresince uygula:
SELECT → CLAIM → IMPLEMENT → TEST → CROSS-REVIEW → FIX → VERIFY → RELEASE → NEXT TASK
Bir işi tamamladıktan sonra durup benden yeni görev bekleme.
Geliştirme sırasındaki çalışma mantığı:

1. En yüksek değerli, bağımlılıkları hazır işi seç.
2. Görevin kabul kriterlerini belirle.
3. Claude veya Codex'e ata.
4. Gerçek kod değişikliklerini yap.
5. İlgili testleri çalıştır.
6. Bağımsız denetim yaptır.
7. Tespit edilen hataları çöz.
8. Gerekli önizlemeyi üret.
9. Yayın kriterlerini karşılıyorsa mevcut kurallar doğrultusunda ilerle.
10. Bir sonraki uygun göreve geç.

Bir görev kurucu onayı gerektiriyorsa:

* Görevi BLOCKED olarak işaretle.
* Gerekli kararı ve kanıtları kaydet.
* Diğer bağımsız görevlere devam et.

Aynı problemi sonuç alamadan tekrar tekrar çözmeye çalışma.
İki başarısız çözüm girişiminden sonra diğer modele devret. Kök neden hâlâ bulunamıyorsa görev için alternatif bir yaklaşım belirle veya beklemeye al.
Bir test yalnızca geçmesi için gevşetilmeyecektir.
9. KOTA VE TOKEN VERİMLİLİĞİ
Kalan %64 Claude kotasını verimli kullanmak için şu politikayı uygula:

* Toplam kotanın yaklaşık 8 yüzde puanını acil durum rezervi olarak koru.
* Kota ölçülebiliyorsa tüketimi düzenli fakat gereksiz sorgu oluşturmadan kontrol et.
* Kota ölçülemiyorsa kesin tüketim bilgisi uydurma.
* Büyük repository dosyalarını her görevde baştan okuma.
* İlgili dosyaları seçerek incele.
* Önceki çalışma özetlerinden ve mevcut kurumsal hafızadan yararlan.
* Uzun sohbet geçmişini gereksiz yere ajanlar arasında paylaşma.
* Küçük teknik işler için uygun maliyetli model kullan.
* Karmaşık mimari ve güvenlik kararlarında güçlü model kullan.
* Codex'in mevcut yetkili kotasını bağımsız işler için değerlendir.
* Ajanların birbirlerine uzun ve gereksiz raporlar göndermesini önle.
* Anlamlı değişiklik olmayan gün veya döngüler için belge PR'ı açma.
* Dar kapsamlı değişikliklerde ilgili testleri çalıştır; kapsamlı testleri risk ve entegrasyon aşamasına göre planla.
* Mevcut zorunlu CI kontrollerini hiçbir zaman atlama.
* Aynı sorunu iki modele aynı anda çözdürme; yalnız kritik konularda bağımsız karşılaştırma kullan.

Kota azalırsa önce belge, araştırma ve düşük değerli faaliyetleri azalt.
Bütün kotayı tüketmek bir başarı kriteri değildir.
Yeni ücretli kullanım, API harcaması veya abonelik yükseltmesi yapma.
10. KESİNTİ VE DEVAM MEKANİZMASI
Oturum kesilmesi, bağlam sınırı, geçici model limiti, bilgisayar bağlantısı, CI gecikmesi veya araç problemi bütün operasyonun kaybolmasına neden olmamalıdır.
Mevcut kurumsal görev kayıt sistemini kullanarak kalıcı ve kısa bir operasyon durumu tut.
Bu durum şunları içermelidir:

* Aktif görevler.
* Görev sahipleri.
* Tamamlanan işler.
* Açık branch ve worktree'ler.
* İlgili PR'lar.
* Son test sonuçları.
* Bekleyen onaylar.
* Engellenen işler.
* Bir sonraki öncelikli görev.
* Varsa doğrulanmış kota durumu.

Mevcut zamanlanmış görev sistemini ve yeniden başlatma mekanizmasını incele.
İzinler ve platform imkânları dahilinde kesintiden sonra çalışmanın kaldığı yerden devam etmesini sağla.
Yeni paralel zamanlayıcılar oluşturarak mevcut yöneticiyle çakışma yaratma. Öncelikle mevcut sistemi yeniden kullan.
Platformun kullanım limitlerini aşmaya çalışma. Kota nedeniyle çalışmayı durdurmak gerekiyorsa güvenli bir noktada dur ve devam edilebilir durum bırak.
16–20 saatlik hedefi yapay bekleme, boşta çalışma veya gereksiz döngülerle doldurma.
11. KURUCUNUN KARAR YÜKÜNÜ AZALT
Her küçük geliştirme için bana soru sorma.
Aşağıdaki konularda ekip içinde karar verebilirsin:

* Geri alınabilir tasarım iyileştirmeleri.
* Küçük arayüz düzenlemeleri.
* Hata düzeltmeleri.
* Kod organizasyonu.
* Test geliştirme.
* Performans optimizasyonu.
* Güvenli teknik refactoring.
* Mevcut ürün stratejisine uygun düşük riskli geliştirmeler.

Aşağıdaki konular benim açık onayımı gerektirir:

* Canlı veritabanında SQL çalıştırılması.
* Üretim verilerinin silinmesi veya değiştirilmesi.
* Yeni mali harcamalar.
* Ücretli hizmet satın alınması.
* Gizli bilgilerin paylaşılması.
* Hukuki taahhütler.
* Tarımsal güvenlik politikalarının uzman onayı olmadan değiştirilmesi.
* Canlı müşterilerin erişim politikalarının yüksek riskli şekilde değiştirilmesi.
* Geri alınması zor mimari değişiklikler.
* Mevcut yayın güvenlik kurallarının kaldırılması.

Ben çevrimdışıyken bu kararları tek bir kısa karar kuyruğunda biriktir. Diğer işlere devam et.
12. BAŞARI KRİTERLERİ
Operasyon sonunda başarıyı aşağıdaki ölçümlerle değerlendir:

* Gerçekten çözülen kritik güvenlik problemleri.
* Önlenen veri bütünlüğü hataları.
* Azaltılan görev tamamlama süreleri.
* Azaltılan dokunuş sayısı.
* İyileştirilen mobil ekranlar.
* Daha hızlı sipariş girişi.
* Doğru kasa ve kesim hesaplamaları.
* Daha güvenilir çevrimdışı çalışma.
* Pilot önündeki engellerin kaldırılması.
* Başarılı bağımsız Codex denetimleri.
* Tekrar ortaya çıkması engellenen hatalar.

Mümkün olan her durumda önceki ve sonraki durumu ölç.
Ölçmediğin sonucu ölçülmüş gibi gösterme.
Demo ortamında çalışan bir özelliği canlı ortamda doğrulanmış gibi raporlama.
Gerçek çiftçi tarafından denenmemiş bir arayüzü gerçek kullanıcı tarafından onaylanmış olarak nitelendirme.
13. YÖNETİCİ RAPORU
Bana her işlemden sonra uzun rapor verme.
Operasyon tamamlandığında veya zorunlu durma koşulu gerçekleştiğinde aşağıdaki bilgileri sun:

1. Önceki ve sonraki ALONI durumu.
2. Tamamlanan gerçek ürün geliştirmeleri.
3. Claude ve Codex'in ayrı ayrı katkıları.
4. Çözülen güvenlik problemleri.
5. Canlıya çıkan ve yalnızca önizlemede kalan işler.
6. Ekranların önceki ve sonraki görselleri.
7. Test sonuçları ve mevcut riskler.
8. Ölçülebilen kota tüketimi.
9. Kurucu onayı gerektiren kararlar.
10. Sonraki operasyon için öncelik sırası.

Raporun amacı yapılan işi büyütmek değil, gerçek ilerlemeyi şeffaf şekilde göstermek olacaktır.
14. SON EMİR — EXECUTION MODE
Bu talimatı aldıktan sonra uzun bir öneri metni üretip durma.
Önce mevcut repository durumunu, Codex bağlantısını, çalışan ajanları, zamanlanmış görevleri ve görev kuyruğunu kontrol et.
Mevcut güvenlik sınırlarına uygun şekilde Claude Code ve Codex arasında iş dağılımını yap.
İlk yüksek öncelikli geliştirme görevlerini başlat.
Bir görev tamamlandığında bir sonraki göreve geç.
Bir ekip engellendiğinde diğer ekipleri çalıştır.
Bir çözüm başarısız olduğunda alternatif çözüm geliştir.
Bir özellik tamamlandığında test et.
Bir değişiklik onaylandığında mevcut yayın kriterlerine göre ilerle.
Kullanıcıdan gereksiz onay bekleme.
Gereksiz belge üretme.
Kota ve zaman kaynaklarını boşa harcama.
Sahte ilerleme oluşturma.
Güvenlik mekanizmalarını kaldırma.
Çalışan sistemi bozma.
ALONI'yi her geliştirme döngüsünde daha güvenli, daha hızlı, daha profesyonel ve daha kullanışlı hâle getir.
Bizim hedefimiz çok fazla kod üreten bir yapay zekâ organizasyonu kurmak değildir.
Bizim hedefimiz gerçek bir teknoloji şirketi kurmak ve insanların para ödemeye değer bulacağı bir ürün ortaya çıkarmaktır.
OPERATION: ALONI AUTONOMOUS ENGINEERING MARATHON
MODE: EXECUTION
TARGET: 16–20 HOURS OF PRODUCTIVE ENGINEERING
PARTNERS: CLAUDE CODE × OPENAI CODEX
CALENDAR FREEZE: CANCELLED
QUALITY GATES: MANDATORY
FOUNDER INTERVENTION: MINIMAL
PRODUCTION DATABASE: PROTECTED
BUDGET: EXISTING AUTHORIZED QUOTAS ONLY
START NOW.