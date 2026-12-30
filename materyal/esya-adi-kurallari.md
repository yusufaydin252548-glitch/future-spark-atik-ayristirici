# Eşya Adı Kuralları (Future Spark)

Bu belge iki bölümden oluşur: önce **öğrenciye** kısa bir rehber, sonra **öğretmene** sistemin neyi nasıl kontrol ettiği, neyi kontrol edemediği ve eğitmen onayında nelere bakılacağı.

Kurallar `site/ad-kurallari.js` dosyasındadır. Öğrencinin tarayıcısı ve sunucu **aynı dosyayı** kullanır; sunucu, öğrenciye güvenmeden adı yeniden kontrol eder.

---

## Öğrenciye: nasıl bir ad yazmalıyım?

Eşyanın adı, **eşyayı anlatan kibar bir sözcüktür**. Arkadaşların bu adı sayfada görecek, o yüzden herkesin okuyabileceği bir ad yaz.

### Yapabilirsin

| Ne yapabilirsin | Örnek |
|---|---|
| Eşyanın gerçek adını yaz | **Cam kavanoz**, **Süt kutusu**, **Plastik şişe** |
| Malzemesini ya da boyunu ekle | **Karton kutu**, **Su şişesi (büyük)**, **Pet şişe** |
| Rakam kullan | **A4 kâğıt**, **Süt 1 litre** |
| Türkçe ya da İngilizce yaz | **Defter**, **Glass jar** |
| Boşluk, tire, kesme işareti, nokta, parantez kullan | **Çok-amaçlı kutu**, **Ali'nin bardağı**, **Bardak (cam)** |

Ad **2 ile 30 karakter** arasında olmalı.

### Yapamazsın

| Ne yapamazsın | Neden |
|---|---|
| Kişi adı, telefon numarası, e-posta, ev ya da okul adresi, kullanıcı adı (`@...`), internet adresi yazamazsın | Bunlar sana ait özel bilgi. Sayfa kimsenin özel bilgisini istemez. |
| Kaba, kırıcı ya da uygunsuz sözcük yazamazsın | Sayfayı sınıftaki herkes kullanıyor. |
| Sadece rakam ya da işaret yazamazsın (`1234`, `...`) | Ad bir eşyayı anlatmalı. |
| Aynı harfi çok tekrar edemezsin (`aaaa`), anlamsız harfler yazamazsın (`asdfgh`) | Yapay zekâ ve arkadaşların adı anlayamaz. |
| Emoji ve özel işaretler yazamazsın | Yalnızca harf, rakam, boşluk ve `- ' . ( )` kullanılır. |

### Sayfa "Bu ad atölyemize uygun değil" derse

Üzülme, sayfa bazen yanılabilir. **Eşyanın gerçek adını** yaz (örneğin "Cam kavanoz") ve tekrar dene. Hâlâ olmuyorsa öğretmenine göster.

### Sarı uyarı çıkarsa

Sarı uyarılar **engel değildir**, sadece "bir daha bak" der:

- *"Bu ad Cam atığa benziyor ama Plastik seçilmiş."* → Eşyanın malzemesine bak, doğru kutuyu seç.
- *"Ad çok genel."* → "Şey", "Eşya", "Nesne" yerine eşyanın gerçek adını yaz.

### Kısa kural

> Bu adı bir arkadaşıma, öğretmenime ve annemle babama yüksek sesle okuyabilir miyim? Okuyabiliyorsam ad uygundur.

---

## Öğretmene: sistem neyi nasıl kontrol eder?

### 1. Ad kuralları (otomatik, anında)

Öğrenci "Örnek çek"e bastığında ad önce kontrol edilir. Kurallara uymayan ad **hiç kaydedilmez ve sunucuya gönderilmez**. Sunucu ayrıca aynı kontrolü tekrarlar (öğrencinin tarayıcısını atlatma girişimine karşı).

| Kontrol | Ne yapar |
|---|---|
| Uzunluk | 2-30 karakter; çevresindeki boşluklar kırpılır, art arda boşluklar teke iner. |
| Karakter | Yalnızca Türkçe/İngilizce harf, rakam, boşluk, `-`, `'`, `.`, `(`, `)`. Emoji, görünmez karakterler, yön değiştiren işaretler ve başka alfabelerden gelen karakterler reddedilir. |
| Uygunsuz sözcük | Türkçe ve İngilizce bir sözcük listesine göre kontrol edilir (küfür, hakaret, cinsellik, şiddet, ayrımcılık, uyuşturucu, alkol, sigara, kumar). Liste `site/ad-kurallari.js` dosyasının başında, düzenlenebilir. |
| Yazım hileleri | Büyük/küçük harf, Türkçe karakter sadeleştirme (ı, ş, ğ gibi), harf yerine rakam ya da işaret (örneğin 0 ile o, @ ile a), araya konan nokta, tire ve boşluk, harf uzatma ve benzer görünen başka alfabe harfleri hesaba katılır. |
| Masum sözcük koruması | Kısa kökler, masum eşya adlarını yakalamasın diye kelime başı ve tam eşleşme denetimiyle kullanılır (ör. "Klasik defter", "Basit çanta", "Limon sıkacağı" geçer). |
| Kişisel bilgi | 6 ve daha fazla rakamlık dizi (telefon, kimlik no), e-posta, bağlantı ve alan adı, `@kullanıcı`, sosyal medya uygulaması adları reddedilir. |
| Anlamsızlık | Aynı harfin 4+ tekrarı, `hahaha` gibi tekrarlı örüntüler, klavyeye rastgele basma, sadece rakam/işaret, tek harf reddedilir. |

Çocuğa gösterilen mesajlar nazik ve eğiticidir; **uygunsuz sözcük hiçbir zaman ekrana yansıtılmaz**.

### 2. Yumuşak uyarılar (engellemez, eğitmen görür)

- **Ad-kategori uyumsuzluğu:** adda "cam", "kavanoz", "plastik", "defter", "karton" gibi bir ipucu var ama seçilen kutu uyuşmuyor. (Yanlış alarmı düşük tutmak için "bardak", "şişe" gibi çok malzemeli sözcüklere bakılmaz. "Diğer" seçildiğinde uyarı verilmez.)
- **Ad çok genel:** "Şey", "Eşya", "Nesne", "Ürün" gibi.
- **Okunaklı değil:** sesli harfi olmayan uzun sözcük.

Bu uyarılar eğitmen sayfasında sarı kutuda görünür. Uyarısı olan eşya, "Uyarısı olmayanların hepsini onayla" düğmesine **dahil edilmez**; tek tek incelersiniz.

### 3. Eğitmen onayı

Ad kuralları bir **süzgeçtir**, hakem değil. Bu yüzden yeni eşya, siz onaylayana kadar **herkese görünmez**. Öğrenci kendi cihazında eşyayı kullanmaya devam eder; ortak havuzda ise yalnızca onayladığınız eşyalar görünür.

---

## Öğretmene: sistemin KONTROL EDEMEDİKLERİ

Bunu bilerek kullanın:

- **Sözcük listesi tam değildir.** Hiçbir liste her sözcüğü, her şakayı, her lakabı, yeni çıkan argoyu içeremez. Kural dosyasındaki liste Türkçe ve İngilizce için başlangıç düzeyindedir.
- **Yazım hileleri kaçabilir.** Bilinen hileler (harf yerine rakam, araya nokta, harf uzatma, benzer harfler) denenir; ama farklı bir hile, kasıtlı yazım bozma ya da iki sözcüğü bölerek yazma bazen geçebilir. Kasıtlı olarak "yarım" bırakılmış sözcükler (örneğin harflerin bir kısmının `*` ile gizlenmesi) yakalanmaz.
- **Anlamsız ama zararsız adlar geçebilir.** "Mavi uçak" yazılan bir bardak, ya da gerçek bir eşya adı olmayan ama harfleri düzgün bir ad kurallardan geçer. Sistem adın **bir eşya olup olmadığını bilmez**.
- **Kategorinin doğru olduğunu bilemez.** Yalnızca basit anahtar sözcüklere bakar. Öğrenci "Plastik şişe"yi "Cam" seçse ve adda ipucu yoksa uyarı çıkmaz.
- **Kişi adını anlayamaz.** "Ayşe'nin çantası" gibi bir ad, kişisel bilgi sayılmaz ve geçer. Sınıf kuralını (bkz. öğretmen kılavuzu) sözlü olarak koyun: eşya adına kişi adı yazılmaz.
- **Başka dilleri bilmez.** Yalnızca Türkçe ve İngilizce harfler kabul edilir.
- **Yanlış alarm olabilir.** Çok ender de olsa masum bir ad reddedilebilir. Öğrenciye adı başka biçimde yazmasını önerin.

Hazırlık sırasında **254 gerçekçi masum eşya adı** ve bunların **90 bin kadar ikili birleşimi** denendi; hiçbiri yanlışlıkla reddedilmedi. Örnek uygunsuz sözcükler **998 farklı hile biçimiyle** denendi; yalnızca 3 tanesi kaçtı (İngilizce bir sözcüğe Türkçe çoğul eki eklenmiş yazımlar). Bu sayılar **kendi hazırladığımız örneklerle** ölçüldü; gerçek sınıftaki öğrenci yaratıcılığı bunun dışına çıkabilir. Testi tekrar çalıştırmak için: `node --test test/ad-kurallari-test.js`.

---

## Eğitmenin onay / ret ölçütleri

Eğitmen sayfasında (`/ogretmen.html`) her bekleyen eşya için şunlara bakın:

| Soru | Evet ise | Hayır ise |
|---|---|---|
| Ad gerçekten bir eşyayı mı anlatıyor? | Devam | **Reddet** |
| Ad, sınıfın okuyabileceği kibar bir ad mı? | Devam | **Reddet** |
| Seçilen atık türü doğru mu? (Sarı uyarıya ve eşyanın kendisine bakın) | Devam | **Reddet** (yanlış öğretilen eşya herkesi yanıltır) |
| Örnek sayısı yeterli mi? (en az 8-12 örnek iyi bir başlangıçtır; tek örnek zayıf kalır) | Onayla | İsterseniz **Reddet**, öğrenci daha fazla örnekle tekrar öğretsin |
| Aynı ad ve kategori zaten var mı? | Sorun değil: onaylayınca örnekler birleşir | |
| Havuz dolu mu? (en çok 60 eşya) | Önce işe yaramayanı **Sil** | |

Pratik öneriler:

- Atölye öncesi sayfayı bir kez açıp denemek, atölye sırasında telaşı azaltır.
- Çok kalabalıkta "Uyarısı olmayanların hepsini onayla" düğmesi zaman kazandırır; ama önce listeye göz atın.
- Onaylanmış bir eşya sonradan sorun çıkarırsa **Sil** düğmesi onu herkesten kısa sürede kaldırır.
- **Reddedilen eşyanın nedenini öğrenciye sözlü olarak söyleyin.** Sayfa yalnızca "Reddedildi" gösterir. Aynı öğrenci, aynı adla yeniden gönderemez; farklı bir ad vermesi gerekir.

## Uygunsuz ad durumunda yapılacaklar

1. **Reddedin.** Kurallardan geçmiş ama uygunsuz bir ad görürseniz eşyayı reddedin; zaten onaylamadıkça herkese görünmez.
2. **Onaylanmış bir ad sorun çıkarırsa** hemen **Sil**'e basın. Öğrencilerin ekranından kısa süre içinde kalkar.
3. **Öğrenciyle konuşun.** Sistem öğrencinin kim olduğunu **bilmez** (kimlik, ad, fotoğraf saklanmaz; yalnızca rastgele bir kod vardır). Sınıfta kimin yazdığını sormak sizin elinizdedir. Bunu bir ceza değil, "kibar ad" konuşması olarak yapın.
4. **Çok sayıda sorun varsa** eğitmen sayfasında **Hepsini sıfırla** (SIFIRLA yazarak) ile ortak havuzu temizleyin. Öğrencilerin kendi cihazındaki eşyalar silinmez.
5. **Kural açığını geliştiriciye bildirin.** Kurallardan geçen uygunsuz bir yazım hilesi bulursanız ya da masum bir ad yanlışlıkla reddediliyorsa, adı not edip `site/ad-kurallari.js` dosyasını güncelleyecek kişiye iletin (yasak listesi dosyanın başında, masum sözcük istisnaları da orada). Sorunlu adı **sayfada ya da yazışmalarda herkese göstermeyin**.
