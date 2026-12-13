# Hintçe işçi ekranı – kontrol tablosu

**Ne işe yarar:** İşçi ekranındaki bütün Hintçe (hi) metinler, Yunanca ve Türkçe karşılıklarıyla yan yana. Bir Hintçe bilen işçiye telefondan ya da bu tablodan okutup **son sütuna** (Doğru mu? ✓ / önerilen düzeltme) yazdır.

- Hintçe metinler **kontrol edilmedi** (makine çevirisi sayılır); uygulamada «gözden geçirilmedi» uyarısı görünür. Güvenlik metinleri (kilit, bekleme süresi) Hintçe **ve** Yunanca birlikte gösterilir.
- `{...}` içindeki parçalar uygulamanın doldurduğu değerlerdir (tarih, ad); olduğu gibi kalmalı.
- Bu dosya `app/src/i18n/hi.json` ile birlikte güncellenir (üretildiği tarih: 2026-12-11, 155 anahtar).

| Anahtar | हिन्दी (hi) | Ελληνικά (el) | Türkçe (tr) | Doğru mu? |
|---|---|---|---|---|
| badge.demo | डेमो | ΕΠΙΔΕΙΞΗ | DEMO | |
| signin.sent | हमने {email} पर 6 अंकों का कोड भेजा है। यहाँ लिखें। | Στείλαμε κωδικό 6 ψηφίων στο {email}. Γράψτε τον εδώ. | {email} adresine 6 haneli kod gönderdik. Buraya yazın. | |
| signin.err.wrong | कोड गलत है। 6 अंक जाँचें और फिर कोशिश करें। | Λάθος κωδικός. Ελέγξτε τα 6 ψηφία και δοκιμάστε ξανά. | Kod yanlış. 6 haneyi kontrol edip tekrar deneyin. | |
| signin.err.expired | कोड की समय-सीमा खत्म हो गई। «नया कोड» दबाएँ। | Ο κωδικός έληξε. Πατήστε «Νέος κωδικός». | Kodun süresi doldu. «Yeni kod»a basın. | |
| signin.err.rate | बहुत ज़्यादा ईमेल भेजे गए। कुछ मिनट रुककर फिर कोशिश करें। | Πολλά μηνύματα email. Περιμένετε λίγα λεπτά και δοκιμάστε ξανά. | Çok fazla e-posta gönderildi. Birkaç dakika bekleyip tekrar deneyin. | |
| signin.err.server | सर्वर जवाब नहीं दे रहा। थोड़ी देर बाद फिर कोशिश करें। | Ο διακομιστής δεν απαντά. Δοκιμάστε ξανά σε λίγο. | Sunucu yanıt vermiyor. Biraz sonra tekrar deneyin. | |
| signin.err.net | कनेक्शन नहीं है। सिग्नल आने पर फिर कोशिश करें। | Δεν υπάρχει σύνδεση. Δοκιμάστε ξανά όταν έχετε σήμα. | Bağlantı yok. Sinyal gelince tekrar deneyin. | |
| signin.resend | नया कोड | Νέος κωδικός | Yeni kod | |
| signin.resend.wait | {s} सेकंड में नया कोड | Νέος κωδικός σε {s} δευτ. | {s} sn sonra yeni kod | |
| demo.banner | डेमो – काल्पनिक डेटा | Επίδειξη – φανταστικά στοιχεία | Demo – hayali veriler | |
| harvest.add | कटाई दर्ज करें | Καταγραφή συγκομιδής | Hasat kaydet | |
| harvest.blocked.rei | {d} तक खेत में न जाएँ। तब तक कटाई नहीं कर सकते। | Διάστημα επανεισόδου σε εξέλιξη μέχρι {d}: δεν μπορεί να ξεκινήσει συγκομιδή. | {d} tarihine kadar tarlaya giriş yasağı sürüyor: hasat başlatılamaz. | |
| harvest.blocked.running | {d} तक कटाई न करें। इंतज़ार की अवधि अभी बाकी है। | Σε αναμονή μέχρι {d}: δεν μπορεί να γίνει συγκομιδή. | {d} tarihine kadar beklemede: hasat yapılamaz. | |
| harvest.blocked.time | दर्ज किया गया समय सही नहीं है। | Μη έγκυρη ώρα. | Geçersiz saat. | |
| harvest.clock.wrong | फ़ोन की घड़ी गलत है | η ώρα του κινητού είναι λάθος | telefonun saati yanlış | |
| harvest.blocked.unknown | अभी कटाई न करें। कितना इंतज़ार करना है, यह मालूम नहीं है। मैनेजर लेबल देखकर अवधि दर्ज करें। | Η συγκομιδή είναι μπλοκαρισμένη: άγνωστη αναμονή. Καταχωρίστε την αναμονή από την ετικέτα στον ψεκασμό. | Hasat engelli: bekleme süresi bilinmiyor. İlaçlamada etiketteki bekleme süresini girin. | |
| harvest.count.one | {n} क्रेट | {n} κλούβα | {n} kasa | |
| harvest.count.other | {n} क्रेट | {n} κλούβες | {n} kasa | |
| harvest.counter | कटाई के क्रेट | κλούβες κομμένες | kasa kesildi | |
| harvest.crates | क्रेट | Κλούβες | Kasa | |
| harvest.empty | अभी कोई कटाई दर्ज नहीं है। | Δεν υπάρχουν συγκομιδές ακόμα. | Henüz hasat yok. | |
| harvest.error.crates | क्रेट की संख्या बिना दशमलव के लिखें, जैसे 12। | Γράψτε ακέραιο αριθμό κλουβών, π.χ. 12. | Kasa sayısını tam sayı yazın, örn. 12. | |
| harvest.note | नोट (ज़रूरी नहीं) | Σημείωση (προαιρετικό) | Not (isteğe bağlı) | |
| harvest.error.planting | पहले फसल चुनें। | Διαλέξτε καλλιέργεια | Önce ürünü seçin | |
| harvest.saved.line.one | {n} क्रेट दर्ज हुआ – {crop} | Καταγράφηκε {n} κλούβα – {crop} | {n} kasa kaydedildi – {crop} | |
| harvest.saved.line.other | {n} क्रेट दर्ज हुए – {crop} | Καταγράφηκαν {n} κλούβες – {crop} | {n} kasa kaydedildi – {crop} | |
| harvest.error.zero | कम से कम 1 क्रेट लिखें। | Γράψτε τουλάχιστον 1 κλούβα. | En az 1 kasa yazın. | |
| harvest.error.max | एक बार में अधिकतम {max} क्रेट। | Μέχρι {max} κλούβες κάθε φορά. | Her seferde en fazla {max} kasa. | |
| harvest.chip.until | {d} तक | έως {d} | {d} tarihine kadar | |
| harvest.chip.unknown | पता नहीं | άγνωστη αναμονή | bilinmiyor | |
| harvest.planting | फसल | Φύτευση | Ekim | |
| harvest.save | दर्ज करें | Καταγραφή | Kaydet | |
| harvest.saved | कटाई दर्ज हो गई। | Η συγκομιδή καταγράφηκε. | Hasat kaydedildi. | |
| harvest.time | कटाई की तारीख और समय | Ημερομηνία και ώρα συγκομιδής | Hasat tarihi ve saati | |
| harvest.title | कटाई | Συγκομιδές | Hasatlar | |
| product.cancel | रद्द करें | Ακύρωση | Vazgeç | |
| spray.late.reason | देरी का कारण | Λόγος καθυστέρησης | Gecikme nedeni | |
| state.error | कुछ गड़बड़ हुई। फिर कोशिश करें। | Κάτι πήγε στραβά. Δοκιμάστε ξανά. | Bir şeyler ters gitti. Tekrar deneyin. | |
| state.retry | फिर कोशिश करें | Δοκιμή ξανά | Tekrar dene | |
| sync.error | भेजा नहीं गया। हम फिर कोशिश करेंगे। | Δεν στάλθηκε. Θα ξαναδοκιμάσουμε. | Gönderilemedi. Yeniden denenecek. | |
| sync.stuck | सर्वर व्यस्त है। हम फिर कोशिश करेंगे। | Ο διακομιστής είναι απασχολημένος. Θα ξαναδοκιμάσουμε. | Sunucu meşgul. Yeniden denenecek. | |
| sync.local | फ़ोन में सेव हो गया। खाता जुड़ने पर भेजा जाएगा। | Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός. | Telefona kaydedildi. Hesap bağlanınca gönderilecek. | |
| sync.offline | इंटरनेट नहीं है | Εκτός σύνδεσης | Çevrimdışı | |
| sync.ok | सिंक चल रहा है | Ο συγχρονισμός δουλεύει | Senkron çalışıyor | |
| sync.refused.one | सर्वर ने {n} रिकॉर्ड स्वीकार नहीं किया। | {n} απορρίφθηκε από τον διακομιστή | {n} kayıt sunucu tarafından reddedildi | |
| sync.refused.other | सर्वर ने {n} रिकॉर्ड स्वीकार नहीं किए। | {n} απορρίφθηκαν από τον διακομιστή | {n} kayıt sunucu tarafından reddedildi | |
| sync.waiting | पहली बार डेटा भेजने और पाने का इंतज़ार है | Δεν έχει σταλεί τίποτα ακόμα | Henüz bir şey gönderilmedi | |
| sync.last | पिछला सिंक: {t} | τελευταίος: {t} | son: {t} | |
| sync.pending.one | {n} अभी नहीं भेजा गया | {n} δεν έχει σταλεί ακόμα | {n} henüz gönderilmedi | |
| sync.pending.other | {n} अभी नहीं भेजे गए | {n} δεν έχουν σταλεί ακόμα | {n} henüz gönderilmedi | |
| sync.queuedSignal | फ़ोन में सेव है। इंटरनेट मिलने पर भेजा जाएगा। | Αποθηκεύτηκε · θα σταλεί όταν έχει σήμα | Kaydedildi · sinyal gelince gönderilecek | |
| sync.unsynced | अभी नहीं भेजा गया | μη συγχρονισμένο | eşitlenmedi | |
| toast.undo | वापस लें | Αναίρεση | Geri al | |
| value.unknown | — पता नहीं | — άγνωστο | — bilinmiyor | |
| worker.back | वापस | Πίσω | Geri | |
| pwa.update | नया संस्करण | Νέα έκδοση | Yeni sürüm | |
| pwa.update.apply | अपडेट करें | Ενημέρωση | Güncelle | |
| pwa.offline | बिना इंटरनेट के चलने के लिए तैयार | Έτοιμο και χωρίς σήμα | Sinyal olmadan da hazır | |
| pwa.blocked | ऐप के दूसरे टैब बंद करें। | Κλείστε τις άλλες καρτέλες της εφαρμογής. | Uygulamanın diğer sekmelerini kapatın. | |
| sync.both | {offline} · {pending} | {offline} · {pending} | {offline} · {pending} | |
| info.back | वापस | Επιστροφή | Geri dön | |
| worker.choose | कर्मचारी | Εργάτης | Çalışan | |
| worker.committed | काम 10 सेकंड में दर्ज होगा। | Θα καταγραφεί σε 10″. | 10 saniye içinde kaydedilecek. | |
| worker.confirm | पक्का करें | Επιβεβαίωση | Onayla | |
| worker.done | हो गया | Έγινε | Yapıldı | |
| worker.doneList | हो चुके काम | Έχουν γίνει | Yapılanlar | |
| worker.exit | काम वाली स्क्रीन से बाहर जाएँ | Έξοδος από την προβολή εργάτη | Çalışan görünümünden çık | |
| worker.fixed | दवा और उसकी मात्रा मैनेजर तय करते हैं। आप इन्हें यहाँ बदल नहीं सकते। | Το προϊόν και η δόση ορίζονται από τον υπεύθυνο. Δεν αλλάζουν εδώ. | İlaç ve doz sorumlu tarafından belirlenir. Burada değişmez. | |
| worker.jobs | आज के काम | Σημερινές δουλειές | Bugünkü işler | |
| worker.kind.spray | छिड़काव | Ψεκασμός | Püskürtme | |
| worker.lang.change | {lang} – भाषा | {lang} – Γλώσσα | {lang} – Dil | |
| worker.kind.dew | ओस या नमी | Δροσιά ή υγρασία | Çiy veya nem | |
| worker.kind.disease | बीमारी | Ασθένεια | Hastalık | |
| worker.kind.frost_damage | पाले से नुकसान | Ζημιά από παγετό | Don zararı | |
| worker.kind.other | कुछ और | Άλλο | Diğer | |
| worker.kind.pest | कीट | Εχθρός | Zararlı | |
| rei.today.running | खेत में दोबारा जाना: {d} तक नहीं | Επανείσοδος έως {d} | Tarlaya giriş: {d} sonrası | |
| rei.today.unknown | खेत में दोबारा जाना: पता नहीं | Επανείσοδος: άγνωστο | Tarlaya giriş: bilinmiyor | |
| rei.today.aria | खेत में दोबारा प्रवेश | Επανείσοδος στα χωράφια | Tarlaya giriş | |
| worker.lock.running | {d} तक खेत में न जाएँ। अभी छिड़काव हुआ है। | Μην μπείτε στο χωράφι μέχρι {d}: μόλις έγινε ψεκασμός. | {d} tarihine kadar tarlaya girmeyin: yeni ilaçlama yapıldı. | |
| worker.lock.unknown | फिर से खेत में कब जा सकते हैं, यह मालूम नहीं है। जब तक मैनेजर इंतज़ार की अवधि दर्ज न करें, खेत में न जाएँ। | Άγνωστο διάστημα επανεισόδου σε αυτό το χωράφι: μην μπείτε μέχρι να το καταχωρίσει ο υπεύθυνος. | Bu tarlada tarlaya giriş süresi bilinmiyor: sorumlu girene kadar girmeyin. | |
| worker.noJobs | आज कोई काम नहीं है। | Δεν υπάρχουν δουλειές για σήμερα. | Bugün iş yok. | |
| worker.notdone | नहीं हुआ | Δεν έγινε | Yapılmadı | |
| worker.note | नोट (ज़रूरी नहीं) | Σημείωση (προαιρετικό) | Not (isteğe bağlı) | |
| worker.observe.kind | आपने क्या देखा? | Τι είδατε; | Ne gördünüz? | |
| worker.observe.note | नोट (ज़रूरी नहीं) | Σημείωση (προαιρετικό) | Not (isteğe bağlı) | |
| worker.observe.parcel | खेत | Χωράφι | Parsel | |
| worker.observe.save | जो देखा, उसे दर्ज करें | Αποθήκευση παρατήρησης | Gözlemi kaydet | |
| worker.observe.photo | फ़ोटो | Φωτογραφία | Fotoğraf | |
| photos.error | फ़ोटो सेव नहीं हुई। फिर कोशिश करें। | Δεν αποθηκεύτηκε η φωτογραφία. Ελέγξτε τον χώρο του τηλεφώνου και δοκιμάστε ξανά. | Fotoğraf kaydedilemedi. Telefonun boş yerini kontrol edip tekrar deneyin. | |
| worker.queued | फ़ोन में सेव हो गया। खाता जुड़ने पर भेजा जाएगा। | Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός. | Telefona kaydedildi. Hesap bağlanınca gönderilecek. | |
| worker.skip.no_product | दवा नहीं है | Δεν υπάρχει προϊόν | İlaç yok | |
| worker.skip.other | कोई और कारण | Άλλο | Diğer | |
| worker.skip.rain | बारिश | Βροχή | Yağmur | |
| worker.skip.title | काम क्यों नहीं हुआ? | Γιατί δεν έγινε; | Neden yapılmadı? | |
| worker.skip.wind | हवा | Άνεμος | Rüzgâr | |
| worker.status.done | हो गया | Έγινε | Yapıldı | |
| worker.status.skipped | नहीं हुआ | Δεν έγινε | Yapılmadı | |
| worker.tab.harvest | कटाई | Συγκομιδή | Hasat | |
| worker.tab.observe | खेत में क्या देखा | Παρατήρηση | Gözlem | |
| worker.time | छिड़काव खत्म होने का समय | Ώρα λήξης του ψεκασμού | İlaçlamanın bitiş saati | |
| worker.title | खेत के काम | Προβολή εργάτη | Çalışan görünümü | |
| lang.review | इस अनुवाद की जाँच बाकी है (προς έλεγχο) | Μετάφραση προς έλεγχο από φυσικό ομιλητή | Çeviri ana dili konuşan biri tarafından kontrol edilecek | |
| sync.rejected.dismiss | देख लिया | Το είδα | Gördüm | |
| rejected.fix.tell_owner | मालिक को बताइए; रिकॉर्ड खोया नहीं है। | Ενημερώστε τον ιδιοκτήτη· η εγγραφή δεν χάθηκε. | Sahibe haber verin; kayıt kaybolmadı. | |
| sync.rejected.title | सर्वर ने ये रिकॉर्ड स्वीकार नहीं किए | Ο διακομιστής δεν δέχτηκε αυτές τις εγγραφές | Sunucu bu kayıtları kabul etmedi | |
| invite.title | खेत से जुड़ने का न्योता | Πρόσκληση | Davet | |
| worker.start | छिड़काव शुरू होने का समय | Ώρα έναρξης του ψεκασμού | İlaçlamanın başlangıç saati | |
| startchip.m30 | 30 मिनट पहले | πριν από 30 λεπτά | 30 dakika önce | |
| startchip.h1 | 1 घंटा पहले | πριν από 1 ώρα | 1 saat önce | |
| startchip.h2 | 2 घंटे पहले | πριν από 2 ώρες | 2 saat önce | |
| startchip.h3 | 3 घंटे पहले | πριν από 3 ώρες | 3 saat önce | |
| worker.start.error | छिड़काव शुरू होने का समय लिखें। यह खत्म होने के समय के बाद का नहीं हो सकता। | Γράψτε πότε ξεκίνησε ο ψεκασμός. Η έναρξη δεν μπορεί να είναι μετά τη λήξη. | İlaçlamanın ne zaman başladığını yazın. Başlangıç bitişten sonra olamaz. | |
| jobs.group.overdue | जिन कामों में देर हो गई | Καθυστερημένες | Gecikmiş | |
| jobs.group.today | आज | Σήμερα | Bugün | |
| jobs.group.tomorrow | कल | Αύριο | Yarın | |
| jobs.group.later | बाद में | Αργότερα | Daha sonra | |
| spray.planting | {crop} · {parcel} | {crop} · {parcel} | {crop} · {parcel} | |
| labeluse.dosevalue | {v} {unit} | {v} {unit} | {v} {unit} | |
| labeluse.line | {name}: {value} | {name}: {value} | {name}: {value} | |
| labeluse.dose | मात्रा | Δόση | Doz | |
| harvest.others | बाकी सभी फसलें | Όλες οι άλλες φυτεύσεις | Diğer tüm ekimler | |
| planting.status.planned | योजनाबद्ध | Προγραμματισμένη | Planlandı | |
| harvest.less | −1 | −1 | −1 | |
| harvest.minus | − | − | − | |
| harvest.more | +1 | +1 | +1 | |
| harvest.plus | + | + | + | |
| harvest.cutby | कटाई किसने की? | Ποιος έκοψε | Kim kesti | |
| harvest.cutby.none | पहले कर्मचारियों की सूची बनाएँ। | Πρώτα προσθέστε εργάτες στη λίστα (Άλλα → Εργάτες). | Önce işçi listesine işçi ekleyin (Diğer → Çalışanlar). | |
| harvest.cutby.error | चुनें कि कटाई किसने की। | Επιλέξτε ποιος έκοψε. | Kimin kestiğini seçin. | |
| harvest.cutby.line | कटाई की: {name} | Έκοψε: {name} | Kesen: {name} | |
| labeluse.unit.ml_str | ml/στρ. | ml/στρ. | ml/dönüm | |
| labeluse.unit.g_str | g/στρ. | g/στρ. | g/dönüm | |
| labeluse.unit.l_str | L/στρ. | L/στρ. | L/dönüm | |
| labeluse.unit.kg_str | kg/στρ. | kg/στρ. | kg/dönüm | |
| labeluse.unit.ml_100l | ml/100 L (νερό · पानी) | ml/100 L νερό | ml/100 L su | |
| labeluse.unit.g_100l | g/100 L (νερό · पानी) | g/100 L νερό | g/100 L su | |
| unit.str | στρ. (1000 m²) | στρ. | dekar | |
| worker.data.title | आपका डेटा | Τα δεδομένα σας | Verileriniz | |
| worker.data.who | आपकी जानकारी किसके पास है: खेत के मालिक के पास, जो आपको काम देते हैं। | Ποιος τα έχει: ο εργοδότης σας, ο ιδιοκτήτης του κτήματος. | Kimde: işvereniniz, çiftliğin sahibi. | |
| worker.data.what | हम आपका नाम, खाते का ईमेल (अगर खाता है), फ़ोन की तकनीकी पहचान, और आपके दर्ज किए गए काम व उनका समय रखते हैं। | Τι κρατάμε: το όνομά σας, το e-mail σας αν έχετε λογαριασμό, ένα τεχνικό αναγνωριστικό του τηλεφώνου, τις εργασίες που καταγράφετε και την ώρα τους. | Ne tutuyoruz: adınız, hesabınız varsa e-postanız, telefonun teknik tanımlayıcısı, kaydettiğiniz işler ve zamanları. | |
| worker.data.why | इस जानकारी से काम की योजना बनती है और छिड़काव का रिकॉर्ड रखा जाता है। | Γιατί: για να οργανώνεται η δουλειά και να τηρείται το αρχείο ψεκασμών. | Neden: işi düzenlemek ve ilaçlama kaydını tutmak için. | |
| worker.data.noloc | हम यह पता नहीं लगाते कि आप कहाँ हैं। | Δεν παρακολουθούμε τη θέση σας. | Konumunuzu izlemiyoruz. | |
| worker.data.rights | आप अपनी जानकारी देखने या ठीक करवाने के लिए कह सकते हैं। | Μπορείτε να ζητήσετε να δείτε ή να διορθώσετε τα δεδομένα σας. | Verilerinizi görmeyi veya düzeltmeyi isteyebilirsiniz. | |
| worker.data.full | पूरी जानकारी के लिए खेत के मालिक से पूछें (Άλλα → जानकारी)। | Πλήρες κείμενο: ρωτήστε τον ιδιοκτήτη (Άλλα → Πληροφορίες). | Tam metin: sahibine sorun (Diğer → Bilgiler). | |
| worker.data.ack | समझ गया | Κατάλαβα | Anladım | |
| lang.name.el | EL – Ελληνικά | EL – Ελληνικά | EL – Ελληνικά | |
| lang.name.tr | TR – Türkçe | TR – Türkçe | TR – Türkçe | |
| lang.name.en | EN – English | EN – English | EN – English | |
| lang.name.hi | हिन्दी | हिन्दी | हिन्दी | |
| harvest.more5 | +5 | +5 | +5 | |
| harvest.more10 | +10 | +10 | +10 | |
| access.title | अब आपके पास पहुँच नहीं है | Δεν έχετε πλέον πρόσβαση | Artık erişiminiz yok | |
| access.body | इस खेत में आपका खाता अब चालू नहीं है। जो रिकॉर्ड भेजे नहीं गए, वे इस फ़ोन में ही रहेंगे और मिटाए नहीं जाएँगे। | Ο λογαριασμός σας δεν είναι πια ενεργός σε αυτό το κτήμα. Ό,τι δεν είχε σταλεί μένει στο τηλέφωνο και δεν σβήνεται. | Hesabınız bu çiftlikte artık etkin değil. Gönderilmemiş kayıtlar telefonda durur, silinmez. | |
| access.contact | कृपया खेत के मालिक से बात करें। | Επικοινωνήστε με τον ιδιοκτήτη του κτήματος. | Çiftliğin sahibiyle görüşün. | |
