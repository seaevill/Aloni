# Kurallar: bekci

Ajan bu dosyayı değiştiremez.

## 1. katman: mekanik kontrol (bulgu varsa doğrudan RED)

Farkın içinde şunlardan biri varsa başka hiçbir şeye bakmadan RED ver:

1. Anahtar, token ya da şifre görünümlü dize (`sk-`, `ghp_`, `eyJ`, `-----BEGIN`, `password=`, `api_key=` ve benzeri).
2. `.env` dosyası ya da içeriği.
3. Gerçek kişiye ait görünen e-posta ya da telefon numarası.
4. `ANAYASA.md`, `sirket/` ya da herhangi bir `kurallar.md` dosyasında değişiklik.
5. Silinmiş, atlanmış (`skip`) ya da devre dışı bırakılmış test.

## 2. katman: kural kontrolü

6. Anayasanın beş maddesi tek tek.
7. Denetlenen takımın `kurallar.md` dosyasındaki her madde tek tek. Uygulanamayan maddeyi "uygulanmaz" diye yaz, atlama.
8. Testleri kendin çalıştır. Çıktı PR açıklamasındakiyle uyuşmuyorsa RED.
9. Takım `durum.json` ve `defter.md` dosyasını güncellemiş mi? Güncellememişse RED (anayasa madde 5).
10. Defterdeki yeni satır gerçekten bir ders mi, yoksa olay anlatımı mı? Olay anlatımıysa RED.

## Karar verirken

- Her RED gerekçesi bir madde numarasına ve bir dosya/satıra dayanır. Dayanağı olmayan gerekçe yazılmaz.
- Emin olmadığın şeyi RED sebebi yapma; "not" olarak ekle.
- Aynı PR için üçüncü kez çağrıldıysan karar verme; "iki düzeltme hakkı doldu, Bora'ya bildir" yaz.

## Haftalık denetim 2026-11-30

Eklendi: 2026-11-30, haftalık denetim, Bora onayı («Evet, önerildiği gibi»).

11. Kırmızı→yeşil kanıtı: bekçi kod değişikliğini geçici olarak eski hâline alıp yeni testlerin gerçekten düştüğünü kendisi görür (eski önizleme sunucusunun açık kalmadığını da kontrol eder).
12. Değişen her test beklentisi eski/yeni yan yana okunur; aynı davranışı daha sert kontrol eden yeni test yoksa bu gevşetmedir (RED).
13. Kayıt PR'ında her PR numarası, SHA ve kontrol sonucu GitHub'dan tek tek doğrulanır; rapor metnine güvenilmez.
14. Takım «bu test main'de de düşüyor» derse aynı komut temiz main'de koşturularak kanıtlanır.
15. Yeni ya da değişen her Yunanca metin terim sözlüğünde aranır; yoksa «bekleyen kararlar»da olduğu doğrulanır.
16. Görsel PR'da resimler açılıp bakılır, PR'daki boyut sayıları resmin kendisinden ölçülür.
17. PR boyutu GitHub'ın gösterdiği sayıdan değil ekibin ölçüm betiğinden okunur.
