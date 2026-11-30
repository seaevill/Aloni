# Kurallar: aloni-gelistirme

Ajan bu dosyayı değiştiremez. Yeni kural yalnızca `/denetim` sırasında Bora'nın onayıyla eklenir.

Kaynak: 1–7 arası maddeler 17 Kasım 2026 ekip toplantısı kararlarından alındı. Bora bunları ilk koşudan önce gözden geçirmeli; güncel olmayanı silmeli.

## İşin ölçütleri

1. **PR küçük olur.** Kilit dosyası hariç 450 satırı geçen PR açılmaz; iş bölünür.
2. **Her yasağın bir "kaçma denemesi" testi vardır.** Bir güvenlik kuralı ya da yasak eklendiğinde, o yasağı delmeye çalışan en az bir test de eklenir. Yalnızca olumlu test yetmez.
3. **Doz, etiket ve tarım kuralları mühendis onaylıdır.** Onaylanmamış değer koda girmez; girmesi gerekiyorsa açıkça "onay bekliyor" diye işaretlenir ve kullanıcıya gösterilmez.
4. **"Güvenli" sözü kullanılmaz.** Uygulama güvence vermez; durum bildirir.
5. **Yunanca metinler terim sözlüğüne uyar.** Sözlükte olmayan terim uydurulmaz, `bekleyen_kararlar` alanına yazılır.
6. **Sayılar tek biçimde yazılır.** Yunanca ekranlarda ondalık ayırıcı virgüldür (2,5 ve 0,63); karışık biçim bırakılmaz.
7. **İşçi ekranlarında konum takibi yoktur.** Düğmeler büyük (en az 72 px), durumlar simgeyle gösterilir.

## Her PR için

8. Testler gerçekten çalıştırılır ve çıktısı PR açıklamasına konur.
9. Bir PR tek bir işi yapar. İlgisiz düzeltme aynı PR'a eklenmez.
10. Veritabanı değişikliği varsa geri alma yolu PR açıklamasında yazılır.

## Asla

- Ana dala doğrudan yazma. Birleştirme yalnızca Anayasa madde 1'deki iki koşulla (tüm CI kapıları yeşil ve bekçi ONAY) yapılır; biri eksikse birleştirme, Bora'ya bildir.
- Testi atlama, devre dışı bırakma ya da silerek geçirme.
- Gerçek müşteri ya da işçi verisini test verisi olarak kullanma.

## Haftalık denetim 2026-11-30

Eklendi: 2026-11-30, haftalık denetim, Bora onayı («Evet, önerildiği gibi»).

11. Her iş, maddedeki iddiayı repoda ölçerek başlar (kod ve test aranır, testler koşulur); zaten yapılmış kısım yeniden yazılmaz, yalnızca kalan boşluk yapılır.
12. Tarihe/saate bağlı her test saati sabitler; düzeltme birkaç farklı sahte tarihte koşturularak kanıtlanır.
13. Paylaşılan bir seçici, test kimliği ya da menü değişince tüm kullanımları aranır ve sıra/sayı kontrol eden her ekran testi koşulur.
14. Aynı karar iki yerde veriliyorsa önce tek bir yardımcıda toplanır; her yer onu kullanır.
15. Görünen bir değişiklikte önce/sonra resmi PR açılmadan alınır (sonradan eklenen commit bekçi onayını geçersiz kılar).
