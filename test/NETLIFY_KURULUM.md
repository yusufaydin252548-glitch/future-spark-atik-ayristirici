# Netlify Kurulum Yönergesi (ortak eşya havuzu)

Bu yönerge, siteyi ve **ortak eşya havuzunu** (öğrencilerin öğrettiği eşyaların eğitmen onayından sonra herkese görünmesi) **tek bir Netlify hesabında** yayınlamak içindir. Ayrı sunucu, ayrı veritabanı, dış anahtar ya da yapay zekâ servisi gerekmez.

> **Dürüstlük notu:** Bu yönergeyi yazan ekip gerçek bir Netlify hesabında **yayın yapmadı** (hesap ve kimlik doğrulama sizde). Komutlar resmi belgelerden doğrulandı, ama **deploy'u gerçekten çalıştırıp denemedik**. Atölyeden **önce** bir kez uçtan uca deneyin (bölüm 6). Doğrulayamadığımız noktalar "doğrulanamadı" diye işaretlidir; bölüm 11'de toplu liste var.

## 1. Ne kuruluyor?

| Parça | Nerede | Ne işe yarar |
|---|---|---|
| Site (statik dosyalar) | `yayin/` klasörü (`site/` kaynağından üretilir) | Öğrenci sayfası ve eğitmen sayfası (`/ogretmen.html`) |
| Function | `netlify/functions/esyalar.mjs` | `/api/*` isteklerini karşılar (eşya gönder, listele, onayla...) |
| Ortak kod | `netlify/lib/` ve `site/ad-kurallari.js` | İş mantığı ve ad kuralları (function ile birlikte paketlenir) |
| Depolama | Netlify Blobs | Eşya adları, kategoriler ve sayısal vektörler |
| Ayarlar | `netlify.toml`, `package.json` | Yayın klasörü, yönlendirme, güvenlik başlıkları, bağımlılık |

## 2. Gerekenler

- Ücretsiz bir **Netlify hesabı** (kayıt: netlify.com).
- **Node.js 22.12 veya daha yeni** bilgisayarınızda. (`@netlify/blobs` paketi bunu şart koşar; doğrulandı: paketin `engines` alanı `>=22.12.0`.) Kontrol: `node --version`
- İnternet bağlantısı ve bu proje klasörü.
- Git **gerekmez**.

## 3. Neden sürükle-bırak (Netlify Drop) kullanmıyoruz?

Ortak havuz bir **Function** ve **Blobs** kullanır. Sürükle-bırak yöntemi Function'lar için güvenilir değildir:

- Netlify'ın "deploy oluştur" belge sayfası sürükle-bırakta Functions'tan **hiç söz etmez** ve manuel deploy'da "build komutu çalıştırılmaz" der (belge: docs.netlify.com/deploy/create-deploys).
- Netlify forumunda bir Netlify çalışanı, **Function'ların yalnızca Git ya da CLI ile yapılan deploy'da çalıştığını** söylemiş; bir kullanıcı da arayüzün bunu söylemediğini, çözümün CLI ile `--functions` vermek olduğunu yazmış. Aynı konuda sürükle-bırakın Function'ları tanıdığını bildiren **çelişkili** bir yazı da var.
  - https://answers.netlify.com/t/netlify-functions-without-connected-git-repo/21296
  - https://answers.netlify.com/t/functions-not-working-after-manual-deployment/74542
  - https://answers.netlify.com/t/all-functions-get-a-404-error/124134
- Sonuç: **resmi ve belgelenmiş yol CLI ile deploy'dur.** Sürükle-bırakı denemeyin; zaman kaybettirir. (Bu bir forum kaynaklı değerlendirmedir, resmi bir "desteklenmez" cümlesi bulamadık: *doğrulanamadı, ama risk almaya değmez*.)

## 4. Kurulum adımları (Netlify CLI ile)

Komutları proje klasörünün içinde (içinde `package.json` ve `netlify.toml` olan klasör) bir terminalde çalıştırın. CLI'ı genel olarak kurmanıza gerek yok; `npx` ile çalıştırılır.

### 4.1 Bağımlılığı kur

```
npm install
```

Bu, yalnızca `@netlify/blobs` paketini kurar. **Atlamayın**: CLI, function'ı paketlerken bu paketi yerel `node_modules` içinden alır.

### 4.2 Netlify'a giriş yap

```
npx netlify-cli login
```

Tarayıcı açılır, hesabınızla onay verirsiniz. (Kimlik doğrulama sizde olduğu için bu adımı yalnızca siz yapabilirsiniz.)

### 4.3 Siteyi oluştur

```
npx netlify-cli sites:create --name BENZERSIZ-BIR-AD
```

- `BENZERSIZ-BIR-AD` yerine kendi seçtiğiniz, küçük harf ve tireli bir ad yazın (adres `https://BENZERSIZ-BIR-AD.netlify.app` olur; başkasının aldığı bir ad olamaz).
- Belgeye göre bu komut, projeyi **bulunduğunuz klasöre bağlar** (`--disable-linking` verilmedikçe).
- `--name` vermezseniz CLI size sorar.

### 4.4 Eğitmen PIN'ini ayarla (deploy'dan ÖNCE)

```
npx netlify-cli env:set EGITMEN_PIN "BURAYA-PIN-YAZIN"
```

- Varsayılan olarak değişken **tüm kapsamlarda** (Functions dahil) ve tüm deploy bağlamlarında tanımlanır (CLI belgesi: `--scope` verilmezse "all scopes").
- **Netlify arayüzünden de yapabilirsiniz:** Project configuration > Environment variables (eski adıyla Site configuration). Belgeye göre kapsam seçimi Pro ve üst planlarda yapılır; bir değişkenin function'larda okunabilmesi için kapsamında **Functions** (ya da tüm kapsamlar) olmalıdır. Ücretsiz planda tüm kapsamların uygulandığını varsayıyoruz (*doğrulanamadı*); PIN okunmuyorsa (503 `pin-yok`) önce bunu kontrol edin.
- **Önemli:** `netlify.toml` içine PIN yazmayın. Belgeye göre `netlify.toml` içinde tanımlanan değişkenler function'larda **kullanılamaz** (ayrıca dosya herkese açık olur).
- **PIN değişikliği ancak yeni bir deploy ile geçerli olur** (belge: "Environment variable changes require a build and deploy to take effect").

#### PIN önerisi

- En az 8 karakter; üç kısa sözcük ve bir sayı gibi hatırlanır ama tahmin edilmesi zor bir şey: örneğin `mavi-kedi-hızlı-47` türünde (bunu **aynen kullanmayın**, kendi PIN'inizi üretin).
- Türkçe karakter yerine ASCII harf kullanın (klavye farklarında sorun çıkmasın).
- PIN'i projeksiyonda, öğrenci görebileceği bir yerde yazmayın.
- 5 yanlış denemede sayfa kilitlenir: ilk kilit 1 dakika, tekrarlarsa süre ikiye katlanır (en çok 15 dakika). Bu yüzden sınıfta PIN'i tahmin etmeye çalışan biri sizi kısa süre dışarıda bırakabilir; bu bir hata değil, korumadır. PIN'i kimseyle paylaşmayın.

PIN'i değiştirmek için: aynı komutu yeni değerle tekrar çalıştırın (`--force` ister) ve ardından **yeniden deploy** edin (4.5).

### 4.5 Yayın klasörünü üret ve yayınla

Yayın klasörü **`yayin\`**'dir, `site\` değil: `site\` içinde `_dev\` test dosyaları vardır ve sayfa 6 dış adrese (CDN, model, yazı tipi) bağlıdır. `yayin\` her şeyi (model, kütüphaneler, yazı tipleri, eğitmen sayfası) kendi içinde taşır. **`site\` değiştiyse her deploy'dan önce yeniden üretin:**

```
python test\offline-build.py --yayin
```

Betik sonunda denetim yapar (dış adres yok, betik sırası doğru, `_dev` ve test dosyası yok, `ogretmen.html` var). Başarısız olursa deploy etmeyin.

```
npx netlify-cli deploy --prod --dir=yayin --functions=netlify/functions
```

- `--dir=yayin`: yayınlanacak klasör (`netlify.toml` zaten `publish = "yayin"` der). Function klasörü (`netlify/functions`) yayın klasörünün **dışındadır** ve proje kökünden paketlenir; `site/ad-kurallari.js` function'a kökteki `site\` klasöründen girer (`yayin\` içindeki kopya yalnızca öğrenci tarayıcısı içindir).
- `--functions=netlify/functions`: function klasörü (CLI belgesi: `--functions` "deploy edilecek function klasörünü" belirler; `netlify.toml` içinde de aynı yol var, ikisini birden vermek zararsızdır).
- `--prod`: gerçek (canlı) adrese yayınlar. Bu olmadan **taslak** adres üretilir.
- Bu projede derleme (build) adımı yoktur; komut "build komutu yok" gibi bir uyarı verebilir, sorun değildir.
- Bitince terminal canlı adresi yazar: `https://BENZERSIZ-BIR-AD.netlify.app`

> **Ücretsiz plan notu:** Her başarılı **canlı (production) deploy 15 kredi** harcar (bölüm 9). Bol bol canlı deploy yapmayın. Taslak deploy için `--prod` olmadan çalıştırabilirsiniz (taslak deploy'un kredi harcayıp harcamadığı belgede açıkça yazmıyor: *doğrulanamadı*; belge "deploy preview ve branch deploy'lar 0 kredi" der).

## 5. Adresler

| Ne | Adres |
|---|---|
| Öğrenci sayfası | `https://BENZERSIZ-BIR-AD.netlify.app/` |
| Eğitmen sayfası | `https://BENZERSIZ-BIR-AD.netlify.app/ogretmen.html` |
| API (örnek) | `https://BENZERSIZ-BIR-AD.netlify.app/api/esyalar` |

Eğitmen sayfası öğrenci sayfasından **linklenmez** ve arama motorlarına kapalıdır (`noindex`). Adresi öğrencilerle paylaşmayın. (PIN olmadan zaten bir şey göstermez.)

## 6. Kurulum sonrası kontrol listesi

Atölyeden önce bu adımların hepsini yapın.

- [ ] **Öğrenci sayfası açılıyor mu?** Tarayıcıda ana adrese gidin; sayfa ve kamera düğmesi görünmeli.
- [ ] **`/api/esyalar` JSON dönüyor mu?** Tarayıcıda `/api/esyalar` adresini açın. Şuna benzer bir yanıt görmelisiniz:
  `{"ok":true,"surum":0,"degisti":true,"model":null,"esyalar":[]}`
  - Windows PowerShell'de: `curl.exe https://BENZERSIZ-BIR-AD.netlify.app/api/esyalar`
- [ ] **PIN ile bekleyen listesi geliyor mu?** `/ogretmen.html` adresini açın, PIN'i girin. "Genel durum" ve boş listeler görünmeli. (Komut satırından: `curl.exe -H "X-Egitmen-PIN: PIN" https://BENZERSIZ-BIR-AD.netlify.app/api/bekleyen`)
- [ ] **Yanlış PIN reddediliyor mu?** Yanlış PIN yazın: "PIN yanlış" görünmeli. (5 kez denemeyin, kilitlenir.)
- [ ] **Gerçek bir gönderim deneyin.** Öğrenci sayfasından (ya da `curl.exe` ile) bir eşya öğretip gönderin; eğitmen sayfasında bekleyenlerde görünmeli, onaylayınca öğrenci sayfasında görünmeli. (Öğrenci sayfasındaki gönderme düğmesi başka bir ekibin yazdığı arayüze bağlıdır; çalışıp çalışmadığını bu denemeyle görürsünüz.)
- [ ] **Sınıf ağından deneyin:** okul ağı `netlify.app` adresine ve model/kitaplık adreslerine izin veriyor mu?
- [ ] Denemeden sonra eğitmen sayfasında **Hepsini sıfırla** ile deneme eşyalarını silin.

## 7. Sorun giderme

| Belirti | Olası neden | Ne yapmalı |
|---|---|---|
| Eğitmen sayfası: **"Sunucuda eğitmen PIN'i ayarlanmamış"** (HTTP 503, `pin-yok`) | `EGITMEN_PIN` tanımlı değil, ya da tanımladıktan sonra **yeniden deploy edilmedi** | 4.4'ü yapın, sonra 4.5 ile yeniden deploy edin. Değişkenin kapsamında Functions olduğundan emin olun. |
| **"PIN yanlış"** (401) | PIN hatalı, başında/sonunda boşluk, Türkçe karakter ya da PIN'i değiştirip yeniden deploy etmediniz | PIN'i yeniden yazın; `npx netlify-cli env:list --plain` ile değeri kontrol edin (ekranı kimse görmesin); gerekirse 4.4 ve 4.5. |
| **"Çok fazla yanlış PIN denendi"** (429) | 5 yanlış deneme | Yazan süre kadar bekleyin (1 dk'dan başlar). Doğru PIN de kilit sürerken kabul edilmez. |
| **"Ortak kayıt (Netlify Blobs) şu an kullanılamıyor"** (503, `depolama`) | Function Blobs'a erişemiyor. Olası nedenler: site CLI ile değil başka yolla yayınlandı; `npm install` yapılmadan deploy edildi; Node sürümü eski; Netlify tarafında geçici sorun | `npm install` yapıp 4.5 ile yeniden deploy edin. Netlify arayüzünde function günlüklerine bakın (Logs > Functions). Hata adı günlüğe yazılır (`MissingBlobsEnvironmentError` gibi). Blobs davranışını bu proje **gerçek hesapta denemedi** (bölüm 11). |
| **`/api/...` adresi 404** ("Page not found" ya da "Bulunamadı") | Function yayınlanmadı ya da yönlendirme çalışmıyor | `--functions=netlify/functions` ile yeniden deploy edin. Netlify arayüzünde Functions sekmesinde `esyalar` var mı bakın. Dosyaların proje kökünde olduğundan emin olun (`netlify.toml` kökte). Hâlâ 404 ise geliştirici notu: `netlify.toml` yönlendirmesi yerine `esyalar.mjs` içine `export const config = { path: "/api/*" }` eklemek alternatiftir (bu durumda `/.netlify/functions/esyalar` adresi kapanır). |
| Sayfa **"Site not available"** | Ücretsiz plandaki aylık kredi bitti, projeler duraklatıldı | Bölüm 9. Bir sonraki fatura döngüsünü beklemek ya da planı yükseltmek gerekir. |
| Eşya gönderilince **429 "Çok sık gönderdin"** | Bir öğrenci dakikada 6'dan fazla gönderdi ya da aynı okul ağından dakikada 60'tan fazla gönderim var | Bir dakika bekleyin. Atölyede herkes aynı anda gönderirse biraz dağıtın. |
| **409 "Ortak kayıt başka bir yapay zekâ modeliyle hazırlanmış"** | Havuza ilk eşya başka bir model sürümüyle gönderilmiş | Eğitmen sayfasında **Hepsini sıfırla**. Model bilgisi sıfırlanır. |
| **409 "Ortak havuz dolu"** | 60 eşya ya da toplam veri sınırı doldu | Gereksiz onaylı eşyaları **Sil**. |
| Eğitmen sayfası **"Sunucuya ulaşılamıyor"** | İnternet yok / adres yanlış / Netlify kesintisi | Bağlantıyı ve adresi kontrol edin; sayfa 10 saniyede bir kendiliğinden yeniden dener. |
| `npm install` hatası ya da `@netlify/blobs` Node uyarısı | Node sürümü eski | Node 22.12 veya üstünü kurun. |

## 8. Yerel deneme (Netlify'a gitmeden)

Yalnızca geliştirme/test içindir; sınıfta kullanılmaz.

```
node sunucu\yerel-sunucu.js --pin=deneme1234 --port=8004
```

- Tarayıcı: `http://127.0.0.1:8004/` ve `http://127.0.0.1:8004/ogretmen.html`
- Aynı çekirdek kodu kullanır; depolama **bellektedir** (sunucu kapanınca silinir). Kalıcı olsun isterseniz `--dosya=veri.json` ekleyin.
- Yalnızca `127.0.0.1`'e bağlanır; ağdaki başka cihazlar erişemez.
- PIN'i ortam değişkeniyle de verebilirsiniz (PowerShell: `$env:EGITMEN_PIN="deneme1234"; node sunucu\yerel-sunucu.js`).
- Otomatik testler: `node --test test/ad-kurallari-test.js test/sunucu-test.js` (Netlify ya da Blobs gerektirmez).

## 9. Ücretsiz plan sınırları (doğrulanan ve doğrulanamayan)

**Doğrulandı** (Netlify fiyatlandırma ve "How credits work" belge sayfaları):

- Ücretsiz plan **kredi tabanlıdır: ayda 300 kredi**, "hard limit" (aşılırsa para istenmez).
- Kredi bitince **tüm projeler duraklatılır**; ziyaretçiler "Site not available" sayfasını görür. Ücretsiz planda kredi paketi satın alınamaz.
- Her başarılı **canlı deploy: 15 kredi** (başarısız deploy ve önceki canlı deploy'a geri dönüş 0). Deploy preview ve branch deploy: 0.
- **Web istekleri:** 10.000 istek = 2 kredi (function'a giden API istekleri dahil).
- **Function çalışma süresi (compute):** GB-saat başına 10 kredi (bellek x süre; çağrı başına ayrı ücret belgede yok).
- **Bant genişliği:** GB başına 20 kredi (function yanıtları dahil).
- Function bellek 1024 MB, eşzamanlı (senkron) çalışma sınırı 60 sn, istek/yanıt gövdesi (arabelleğe alınmış) 6 MB.
- Ücretsiz planın özellikleri arasında "Functions" ve "Blob storage" listeleniyor.

**Tahmini yük (bu proje için, ölçülmedi):** 30 öğrenci sayfası 2 saat açık kalırsa ve her biri 10 saniyede bir küçük bir "sürüm" isteği atarsa yaklaşık 21 bin istek eder; bu, yaklaşık 4-5 kredi demektir. Bir canlı deploy (15 kredi) bundan pahalıdır. Yani aylık 300 kredi bu atölye için bol görünüyor; ancak bu bir **hesaptır, doğrulanmış ölçüm değildir.**

**Doğrulanamadı:**

- Netlify Blobs'un depolama ve işlem (istek) başına kredi maliyeti: belgede **belirtilmemiş**.
- Blobs'a ücretsiz planda uygulanan ayrı bir boyut/istek sınırı olup olmadığı.
- Kredilerin tam yenilenme günü (belge "ayda 300 kredi" ve "bir sonraki fatura döngüsüne kadar duraklatılır" diyor).
- Blobs'ta kayıt başına/store başına sınır olarak yalnızca şunlar belgelenmiş: tek bir blob en çok 5 GB, anahtar en çok 600 bayt, üst veri en çok 2 KB. Bu projenin ortak havuzu bunun çok altındadır (en çok 60 eşya, toplam yaklaşık 4,5 MB vektör metni).

**Önlemler:** Atölye günü canlı deploy yapmayın (önceden yayınlayıp deneyin). Havuz boyutunu sınırlayan kodlar zaten var (60 eşya, 200 bekleyen, yanıtı 6 MB altında tutan toplam boyut sınırı).

## 10. Veri silme, sıfırlama ve gizlilik

### Silme / sıfırlama

- **Tek eşya:** eğitmen sayfasında **Sil** (onaylı) ya da **Reddet** (bekleyen).
- **Hepsi:** eğitmen sayfasında **Hepsini sıfırla** (iki adımlı onay, "SIFIRLA" yazdırır). Bekleyen, reddedilen ve onaylı bütün kayıtları ve havuzun model bilgisini siler. Öğrencilerin kendi cihazındaki eşyalar **silinmez**.
- **Her şeyi kaldırmak** için Netlify arayüzünde projeyi silebilirsiniz. Bunun Blobs verisini de sildiği **doğrulanamadı**; önce **Hepsini sıfırla** yapıp sonra silin.

### Yedek alma ve başka sisteme taşıma (kredi bitmeden önce)

Netlify kredisi bitmeden **onaylı eşyaları bir dosyaya yedekleyin**; böylece havuzu yeni bir Netlify sitesine ya da başka bir sisteme (örn. Cloudflare) taşıyabilirsiniz.

**Dışa aktarma (yedek alma):**

1. `[SAYFA ADRESİ]/ogretmen.html` adresinde PIN ile girin.
2. **Yedek ve taşıma** bölümünde **Havuzu dışa aktar**'a basın. Tarayıcı `future-spark-havuz-YYYY-AA-GG.json` dosyasını indirir (tipik boyut: eşya başına birkaç yüz KB'a kadar; havuz en çok yaklaşık 4,6 MB).
3. Dosyada yalnızca model bilgisi, her eşyanın adı, atık türü, örnek sayısı, sayısal vektörleri ve grup kimliği vardır. **PIN, öğrenci kodu, IP ve fotoğraf yoktur.** Yine de havuzun tamamı olduğundan güvenli bir yerde saklayın.
4. Komut satırından da alınabilir (PIN'i komut geçmişine yazmamak için ortam değişkeninden okuyun): `GET /api/disa-aktar` ve `X-Egitmen-PIN` başlığı. İsteğe bağlı `?bekleyen=1` onay bekleyenleri bilgi amaçlı ayrı bir bölüme ekler (içe aktarma bunları **almaz**).

**İçe aktarma (yeni siteye ya da yerel sunucuya):**

1. Yeni siteyi 4. bölümdeki gibi kurup `EGITMEN_PIN` değişkenini tanımlayın ve yayınlayın (yeni sitenin PIN'i eskisinden farklı olabilir).
2. Yeni sitenin `/ogretmen.html` sayfasında PIN ile girip **İçe aktar**'a basın ve dosyayı seçin. Önizleme "kaç eşya geçerli, kaç eşya geçersiz" der; **Evet, içe aktar** deyince sonuç raporu çıkar (eklenen, birleşen, zaten aynı olan, atlanan ve sebebi).
3. İçe aktarma, öğrencilerin gönderdiği eşyayla **aynı kurallardan** geçer (ad kuralları, atık türü, model uyumu ve boyutu, q8 aralığı, eşya başına en çok 60 örnek, en çok 60 onaylı eşya, 4,5 MB veri sınırı). Geçersiz kayıt atlanır ve sebebi yazılır; havuz bozulmaz. Aynı ad ve tür mevcut eşyayla **birleşir** (yinelenen örnek eklenmez). Dolu havuzu önce boşaltmak isterseniz **Hepsini sıfırla** yapın. Sürüm sayacı artar; öğrenciler yeni eşyaları ~10 sn içinde alır.
4. Havuzun modeli ilk içe aktarmayla belirlenir; sonradan farklı modelle alınmış bir yedek **409 (model uyumsuz)** ile reddedilir.
5. Komut satırı: `POST /api/ice-aktar`, gövde dosyanın kendisi (`Content-Type: application/json`, PIN başlığıyla).

**Gövde sınırı:** `/api/ice-aktar` için istek gövdesi en çok **5 MB** (diğer uçlarda 1 MB). Neden: havuzun en büyük hâli 4,5 MB vektör metni artı ad/ayraç üst verisidir (yaklaşık 4,6 MB); Netlify Function istek sınırı **6 MB** olduğu için 5 MB güvenli bir üst sınırdır. Dışa aktarma yanıtı da aynı sebeple 5,4 MB vektör metniyle sınırlandı (6 MB yanıt sınırının altında).

**Cloudflare ya da başka sistem:** Yedek dosyası düz JSON'dur (`"bicim":1`; q8 vektörler base64). Başka bir sistemde aynı `/api/*` sözleşmesini (SOZLESME.md bölüm 10) sağlayan bir sunucu yazarsanız dosyayı o sistemin `ice-aktar` ucuna verebilirsiniz; ya da dosyayı kendi betiğinizle okuyabilirsiniz. Cloudflare tarafı bu projede **yazılmadı ve denenmedi**.

### Gizlilik notu

Sunucuya (Netlify bulutuna) **yalnızca şunlar** gider ve orada saklanır:

- Eşyanın **adı** ve **atık kategorisi** (plastik, kâğıt, cam, diğer),
- Eşya görüntüsünden çıkarılmış **sayısal vektörler** (yaklaşık 1000-1300 sayılık diziler, 8 bitlik sayılara yuvarlanmış); bunlardan fotoğraf geri üretilemez ama aynı tür görüntüleri tanımak için kullanılır,
- Yapay zekâ **modelinin sürüm bilgisi**,
- Tarayıcının ürettiği **rastgele bir istemci kimliği** (hesap, ad, e-posta ya da cihaz bilgisi değil). Sunucu kimliğin **yalnızca ilk 6 karakterini** saklar (eğitmen sayfasında "Öğrenci kodu" olarak görünür); tekrar gönderimi tanımak ve hız sınırı için kimliğin geri çevrilemeyen bir özeti kullanılır.

**Saklanmaz:** fotoğraf, kamera görüntüsü, öğrenci adı, e-posta, okul bilgisi, kullanıcı hesabı. Sayfa öğrenciden kişisel bilgi istemez; ad kuralları kişisel bilgi yazılmasını da engellemeye çalışır (ama tam garanti vermez, bkz. `materyal/esya-adi-kurallari.md`).

Ek notlar:

- Veriler **Netlify'ın bulutunda** (ABD merkezli bir hizmet; Blobs bölgesi belirtilmediğinde varsayılan bölge `us-east-2` olarak belgelenmiştir) durur. Veli/okul izinleri açısından bunu öğrencilere ve idareye söylemenizi öneririz.
- Hız sınırı için istemcinin IP adresinden türetilmiş bir **özet** (geri çevrilemeyen bir karma) kullanılır; ham IP saklanmaz. Netlify, kendi altyapısında normal erişim günlükleri tutabilir; bunun ayrıntısı Netlify'ın gizlilik politikasındadır.
- Eğitmen PIN'i yalnızca Netlify ortam değişkeninde durur; sayfada ya da tarayıcıda saklanmaz (sekme kapanınca unutulur).
- Fotoğraf asla gönderilmez; ortak kayıt kapanıp açılırsa bile bu değişmez.

## 11. Bu yönergede doğrulayamadıklarımız (özet)

1. **Gerçek deploy**: `netlify-cli` komutları (login, sites:create, env:set, deploy) **çalıştırılmadı**; komut biçimleri CLI belgelerinden alındı.
2. **Function'ın Netlify'da paketlenmesi**: function `.mjs` (ES modülü) olarak yazıldı ve `../lib/cekirdek.js` ile `../../site/ad-kurallari.js` dosyalarını `import`/`require` ile kullanır. Bunun Netlify'ın paketleyicisinde (esbuild) çalıştığını **Node'da doğruladık** (dosya yükleniyor, istekleri işliyor) ama **Netlify'ın paketleyicisini çalıştırmadık**.
3. **`/api/*` yönlendirmesinin** (`/.netlify/functions/esyalar/:splat`) modern function biçimiyle istenen yolu iletmesi: bağdaştırıcı, yolun son parçasına bakarak hem `/api/...` hem `/.netlify/functions/esyalar/...` biçimini çözer; ama gerçek Netlify'da denenmedi.
4. **Blobs davranışı**: `consistency: "strong"`, koşullu yazma (`onlyIfMatch` / `onlyIfNew`), `list({ prefix })` ve `getWithMetadata` çağrıları paketin tür tanımlarına ve belgesine göre yazıldı; yalnızca **sahte bir store** ile denendi, gerçek Blobs hizmeti ile denenmedi.
5. **Blobs'un ücretsiz plandaki kredi maliyeti ve sınırları** (bölüm 9).
6. **Sürükle-bırakın Function'ları desteklemediği** (forum kaynaklı, çelişkili).
7. **Taslak deploy'un kredi harcayıp harcamadığı.**
8. **Okul ağında** (`netlify.app` ve diğer adresler) erişim.

9. **Dışa/içe aktarmanın gerçek Netlify'da** (6 MB istek/yanıt sınırı, Blobs yazma süresi ~60 eşya x 2 yazma) çalıştığı: yalnızca Node, yerel HTTP sunucusu ve sahte store ile denendi.

## 12. Kaynaklar (okunan belgeler)

- Functions API (modern biçim, `config`): https://docs.netlify.com/build/functions/api
- Functions yapılandırma (varsayılanlar, ES modülü kuralları): https://docs.netlify.com/build/functions/configuration/
- Functions ortam değişkenleri (`process.env`, Functions kapsamı): https://docs.netlify.com/build/functions/environment-variables/
- Ortam değişkenleri (arayüz yolu, yeniden deploy gereksinimi): https://docs.netlify.com/build/environment-variables/get-started/
- Netlify Blobs (API, tutarlılık, koşullu yazma, sınırlar): https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- CLI `deploy` komutu: https://cli.netlify.com/commands/deploy
- CLI `env` komutları: https://cli.netlify.com/commands/env
- CLI `sites:create`: https://cli.netlify.com/commands/sites
- Krediler nasıl çalışır: https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/
- Fiyatlandırma: https://www.netlify.com/pricing/
