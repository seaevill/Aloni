# P0 — Arşivlenen işçinin erişiminin kesilmesi (#922)

## İncelenen durum

GitHub gözlemi: PR açık, birleştirilmemiş, `mergeable=false` (neden doğrulanmadı), CI success, bekçi ONAY, Codex son SHA değerlendirmesi görünmedi. İncelenen head SHA: `0cfd73ccf3571ca8ec4c9ed62af042c80aac9e46`. Bu durum anlık gözlemdir; yeni oturumda yeniden sorgulanmalıdır. PR, yeni `0043_archive_revokes.sql` migration'ını öneriyor; 0001–0042 dosyalarına dokunmuyor. Arşiv tetikleyicisi üyeliği pasifleştiriyor, açık işi ilişkili hesap üzerinden kaldırıyor, bekleyen daveti sonlandırmayı amaçlıyor. Yeni davet yeniden işe almayı destekliyor. Bu yaklaşımın gerçek test rolüyle sınanması doğru, ancak aşağıdaki açıklar araştırılmalıdır.

## Üç ana bulgu

| Kimlik | Kanıt / gözlem | Beklenen davranış |
|---|---|---|
| S-01 | PR kendi açıklamasında eski owner telefonu tam satır gönderirse deleted_at=null ile erişim geri açılabileceğini kabul ediyor. | Eski paket arşivi geri alamaz; yalnız yeni, yetkili ve bilinçli geri alma. |
| S-02 | Tetikleyicinin başında `if new.user_id is null then return new; end if;` var; davet bitirme daha aşağıda. Kod incelemesinden çıkan hipotez. | Hesap henüz bağlanmamış olsa da arşivli kişi için davet sona ermeli. |
| S-03 | Yeni tetikleyici güncellemelere bağlı; mevcut arşivli kayıtlar için geriye dönük kapatma işlemi patch'te görünmüyor. Kod incelemesinden çıkan hipotez. | Eski arşivler ve üyelikler tutarlı olmalı; geçerli diğer aktif roster ve owner korunmalı. |

S-01 belgelenmiş bilinen sınırlama; S-02 ve S-03 test edilmesi gereken çıkarımlardır. Bunları çalışan saldırı veya kesin canlı hata olarak sunmayın. PR mevcut ana dala göre yeniden incelenmeli. Arşivleme, davet kabulü ve iş atamalarının aynı anda gerçekleşmesi gibi ek yarış durumları da araştırılmalıdır.

## Zorunlu test matrisi (izole test veritabanı)

- S-01A: İki yönetici cihazı; A arşivler, B eski tam satırı tekrar gönderir. Üyelik aktifleşmemeli; tutarlı bir çatışma sonucu gösterilmeli.
- S-02A: user_id boş, açık daveti olan roster arşivlenir; davet kabulü ve yeniden kullanım reddedilmeli. Yeni geçerli davet ayrı, bilinçli akışla çalışmalı.
- S-03A: Migration öncesi arşivlenmiş kayıt ve aktif üyelik kurulumu. Migration sonrası doğru kapsamda erişim kesilmeli; migration tekrarı / test tekrarında tutarlılık bozulmamalı.
- S-04: Çalışan arşivlendiğinde mevcut erişim tokenı ile parcel, planting, job, notes, product ve pull erişimi; not/gözlem yazma; hasat ve ilaçlama tamamlama RPC'leri reddedilmeli. Sadece istemci guard'ı yeterli değil.
- S-05: Aynı hesaba ait ikinci canlı roster varsa geçerli erişim korunmalı; başka çiftliğin üyeliği ve owner rolü etkilenmemeli. Arşivlenen işe ait geçmiş ve audit kaydı korunmalı.
- S-06: Arşivle ve geri al, yeniden davet, eşzamanlı davet kabulü, çift arşivleme ve tekrar gelen istekler; her adımda yetkiler ve açık iş sahipliği doğru olmalı. Geri almanın başka nedenle kapatılan üyeliği açmaması incelenmeli.
- S-07: Eski işçi telefonda daha önce indirilmiş verileri sunucudan erişim kesildikten sonra görebilir mi? Sunucu reddi ile cihazda kalmış veriyi ayırın. Yerel saklama/temizleme ve tekrar giriş davranışını tasarlayın; toplu silme veya kişisel telefona uzaktan müdahale yok.
- S-08: Migration rollback planı test ortamında çalışmalı, üyelik durumlarının otomatik geri gelmeyeceği açıkça yazılmalı. Onaylı geri dönüş planı olmadan üretim uygulaması yok.

## Yayın kapısı

Önce reprodüksiyon ve kırmızı test, sonra minimal yeni migration (henüz uygulanmamış taslağı mevcut kurallara göre güncelleme veya yeni migration kararı). Bekçi ve Codex son SHA için gerçek bağımsız değerlendirme versin. Çakışma ve mergeability nedeni doğrulansın, güncel base ile testler yeniden çalışsın. Tam CI, SQL ve Workers Builds aynı SHA için yeşil olmalı; bu tek başına sahip onayı değildir. `Supabase migrate (manual)` süreci yalnız yetkili sahip tarafından, RUNBOOK'a uygun dry-run ve apply kararıyla çalıştırılır. Onaylı üretim doğrulaması ve gerekirse geri dönüş talimatı yazılı sunulur; Claude doğrudan üretim sorgusu/SQL çalıştırmaz.

Bu açığın çözümü ev-38'e bağlıysa minimum güvenli ayrı çözüm ile kalıcı çakışma koruması seçeneklerini değerlendirin; riskleri çözülmüş gibi işaretlemeyin. Şimdilik çok cihazlı roster düzenlemesinden kaçının; gerçek işçi ayrılışında yetkili sahibi onaylı erişim kapatma prosedürünü uygulamaya yönlendirin.
