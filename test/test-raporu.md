# Test ve Kalite Raporu

**Future Spark** | Yapay Zekâ Atık Ayrıştırıcı

> Bu dosyanın ilk bölümü (**Bölüm 0**) 4 Aralık 2026 tarihli ikinci tur testidir (Ajan D: ortak eşya havuzu, istemci-sunucu uçtan uca, yayın paketi). Altındaki "Test ve Kalite Raporu (Ajan 5)" bölümü ilk turdur ve yalnızca tek kullanıcılı kaynak/çevrimdışı sürümü kapsar; orada geçen dosya adı ve satır numaraları eskimiş olabilir.

## Bölüm 0. Ortak havuz testi (Ajan D)

### 0.1 Çalıştırılan otomatik testler (sayılar gerçek çıktıdır)

| Komut | Sonuç |
|---|---|
| `node --test site/_dev/saf-test.js site/_dev/ogret-test.js site/_dev/ogret-app-test.js site/_dev/senkron-test.js` | **116 test, 116 geçti, 0 kaldı** (başlangıçta 115; 1 yeni regresyon testi eklendi, bir mevcut test genişletildi) |
| `npm test` (`test/ad-kurallari-test.js`, `test/sunucu-test.js`) | **55 test, 55 geçti, 0 kaldı** (başlangıçta 54; 1 yeni alkol-sözcük testi). Masum ad listesinde 254 ad ve 90.738 ikili birleşimde yanlış alarm: 0 |

### 0.2 Uçtan uca test (gerçek yerel sunucu + gerçek sayfa + gerçek Chrome, sahte kamera)

Betik: oturum scratchpad'inde `ajanD\e2e.js` (repoya konmadı; yöntem aşağıda). Yerel sunucu `node sunucu/yerel-sunucu.js --port=8007 --pin=<rastgele>` olarak başlatıldı (PIN bellekte üretildi, komut satırından verildi, hiçbir dosyaya/rapora/konsola yazılmadı; sunucu çıktısında ve herkese açık yanıtlarda PIN olmadığı testle doğrulandı). Chrome yalnızca `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream` ile açıldı; **gerçek kamera hiç açılmadı**. Üç ayrı profil: öğrenci 1, öğrenci 2, eğitmen. Alkol adları test dosyasında düz yazılmadı (base64 + parçalı kurulum).

**Sonuç:** 89 kontrol. İlk koşu: 84 geçti, 5 kaldı (1 gerçek hata: uygunsuz ad bataryası; 4'ü test aracı kaynaklı, aşağıda). Düzeltmelerden sonra 2. ve 3. (son, tüm düzeltmelerden sonra) koşu: **89/89 geçti**. Akışta **doğrulananlar**:

- Sayfa (`/`), `ad-kurallari.js`, `senkron.js`, `ogret.js`, `ogret-arayuz.js`, `ogretmen.html/js` ve `/api/*` **aynı kökenden** (127.0.0.1:8007) geliyor; `ogretmen.html` CSP ve `noindex` başlıklarıyla; `../` yol hilesi reddediliyor.
- Öğrenci 1 gerçek arayüzden "Cam kavanoz"u öğretti (12 örnek, sahte kamera + gerçek MobileNet): tek POST, alanlar tam olarak `ad, istemci, kategori, model, v` (fotoğraf/başka alan yok), model `{2,1}`, rozet "Eğitmen onayı bekleniyor", eğitmen API'sinde 12 örnek, öğrenci kodu 6 karakter.
- Öğrenci 2 (ayrı profil), onaydan önce: ortak liste boş, tahminler hiç "ogretilen" değil. Eğitmen onaylayınca **sayfa yenilenmeden** yoklamayla (yaklaşık 2 sn) eşya geldi, listede göründü ve yoklamada "Ortak eşya: Cam kavanoz" olarak **tanındı** (kaynak `ogretilen`, `ortak:true`). Ortak eşya öğrencinin kendi `localStorage` listesine yazılmadı.
- Eğitmen arayüzü (`/ogretmen.html`, gerçek PIN akışı): yanlış PIN reddedildi, doğru PIN ile panel açıldı, PIN alanı/URL/depoda PIN kalmadı; arayüzdeki **Onayla** ve **Sil (onay penceresiyle)** düğmeleri çalıştı; API ile reddet ve sıfırla da denendi.
- Reddet/sil/sıfırla senaryoları: reddedilen eşya öğrenci 1'de "Reddedildi"; silinen onaylı eşya öğrenci 1'de "Ortak havuzda değil"; öğrenci 2 yeniden açılınca silinen eşya yok; sıfırlamada açık öğrencinin ortak listesi yoklamayla boşaldı.
- Sunucu **yeniden başlatıldı** (bellek silindi, sürüm 0'a döndü): açık sayfa kendini toparladı (yeni onaylı eşyayı aldı). Sunucu kapalıyken "Ortak kayıt kullanılamıyor" gösterildi, sayfa hatası olmadı; sunucu geri gelince uyarı kalktı.
- (f) Uygunsuz ad bataryası: 41 ad (alkol sözcükleri, Türkçe/İngilizce, harf-rakam hileleri, ayraç, büyük harf, hal ekleri). İlk koşuda **9 ad sunucuda kabul edildi** (bulgu, düzeltildi, bkz. 0.4). Düzeltmeden sonra 41/41 reddedildi; sunucu mesajı reddedilen adı yansıtmıyor; istemci kuralı ile sunucu kararı birebir aynı; herkese açık `esyalar[].ad` ve eğitmen listesinde uygunsuz ad yok.

### 0.3 Madde madde sonuçlar (görevin 3. maddesi)

| Aday | Sonuç |
|---|---|
| (a) 409 `reddedilmis` | **Gerçek hata, düzeltildi.** `senkron.js` tüm 409'ları "dolu" sayıp 5 dk'da bir yeniden deniyordu. Düzeltmeden önce yeni regresyon testi kaldı (`'dolu'` ≠ `'reddedildi'`), sonra geçti. Gerçek akışta: reddedilen eşyaya yeni örnek eklenince POST atılmıyor, silip aynı adla yeniden öğretince sunucu 409 veriyor ve rozet "Reddedildi" kalıyor. Ek olarak (koordinatör isteği) 409 `model-uyumsuz` artık ayrı rozet/mesaj ("Ortak havuzla uyumsuz") |
| (b) q8 -128 | Sorun yok. İstemci `q8Kodla` en küçük değeri -127'ye kırpıyor (denendi), sunucu -128 içeren vektörü `400 vektor-gecersiz` ile reddediyor (denendi) |
| (c) `surum=0` ve sürüm artışı | Sorun yok. İlk yoklama `?surum=0`; sunucu 0 iken `degisti:false`. Sürüm yalnızca onay/silme/sıfırlamada artıyor, reddet artırmıyor (denendi). **Not (düzeltilmedi, kuramsal):** bellek depolu yerel sunucu yeniden başlarsa sürüm 0'a döner; istemci geride kalan sürüm farkını yakalıyor (test edildi) ama sunucu yeniden başladıktan sonra tam olarak istemcinin eski sürümüne denk sayıda onay verilirse değişiklik kaçırılabilir. Netlify Blobs kalıcı olduğu için gerçek yayında bu senaryo yok |
| (d) kimlikler/rozetler | Sorun yok. Onay yanıtındaki `id` grup kimliği (gönderim kimliğinden farklı); `durum?id=` hem gönderim hem grup kimliğiyle `onayli` döner; istemci gönderim kimliğiyle sorduğu için rozetler doğru (Herkese açıldı / Reddedildi / Ortak havuzda değil). **Gözlem (düzeltilmedi, tasarım):** onaylanmış eşyaya sonradan yeni örnek eklenip aynı istemciden gönderilirse sunucu `200 durum:onayli` döner ama yeni örnekleri kaydetmez; istemci bunları gönderilmiş sayar |
| (e) sıfırlama/yeniden başlatma | Sorun yok (yukarıda). Sıfırlamada bekleyen eşyalar öğrencide "Ortak havuzda değil" olur ve otomatik yeniden gönderilmez (bilinçli bırakıldı) |
| (f) uygunsuz ad sızıntısı | **Gerçek hata, düzeltildi** (bkz. 0.4) |

### 0.4 Bulunan hatalar ve yapılan düzeltmeler

1. `site/senkron.js`: 409 `reddedilmis` -> `reddedildi` (yeniden denenmez, yeni örnekle de gönderilmez); 409 `model-uyumsuz` -> yeni `uyumsuz` durumu ("Ortak havuzla uyumsuz"); diğer 409'lar eskisi gibi "dolu". Test: `site/_dev/senkron-test.js` içine yeni test.
2. `site/style.css`: `uyumsuz` rozeti `dolu` ile aynı renkte.
3. `site/ad-kurallari.js` (sunucu ile ortak): alkol sözcüğü listesi eksikti. Kabul edilen 9 ad: tekila, konyak, cognac, içki, absinthe, bira ve alkol sözcüklerinin hal ekli biçimleri ("-yla", "-lı"), "rom/gin" içeren adlar. Listeye hal ekli biçimler ve `tekila, konyak, cognac, brandy, bourbon, liqueur, absinth, whiskey, sarhos, icki, rom, gin, rum, lager, liquor` eklendi. Masum ad listesinde yeni yanlış alarm yok (`test/ad-kurallari-test.js`: 254 masum ad + 90.738 ikili: 0). Yeni test eklendi (sözcükler base64/parçalı). **Not:** liste hâlâ bir süzgeçtir, tam değildir (dosyanın kendi uyarısı); eğitmen onayı asıl güvence.
4. `site/ogret-arayuz.js`: "1 ile 30 harf" -> "2 ile 30 harf" (ad kurallarıyla tutarlı).
5. `netlify.toml`: `publish = "yayin"` (önceden `site`); ogretmen sayfası CSP `font-src` değerine `'self'` eklendi (yayındaki yerel yazı tipleri için); `sunucu/yerel-sunucu.js` içindeki aynı CSP satırı eşitlendi.
6. `test/NETLIFY_KURULUM.md`: yayın klasörü `yayin\`, deploy komutu `--dir=yayin`, öncesinde `python test\offline-build.py --yayin`. `test/YAYIN_REHBERI.md`: başına "sürükle-bırak ortak havuz için geçersiz" uyarısı, yayin içeriği listesi güncellendi.
7. `test/tarayici/cdp.js`: `profilKoru` seçeneği (aynı öğrenci profilini yeniden açmak için). Test aracı; uygulamayı etkilemez.
8. `test/offline-build.py`: yeni betikler (`ad-kurallari.js`, `ogret.js`, `senkron.js`, `ogret-arayuz.js`) kopyalanıyor; betik sırası `site/index.html` ile aynı olmak zorunda (betik başlarken denetler); `ogretmen.html/js` yalnızca `yayin\` içine (Google Fonts yerel `fonts.css`'e çevrilerek); denetim: dış adres yok, betik sırası, eksik dosya, `_dev`/test/sunucu/netlify dosyası yok, `yayin\` içinde ogretmen var, `offline\` içinde yok.

Test sırasında **uygulama hatası sanılan ama test aracı kaynaklı** bir bulgu: sahte tarayıcıyı çok hızlı kapatınca (Chrome zorla öldürülünce) `localStorage` diske yazılmadan kaybolabiliyor; ilk koşuda 4 "başarısız" bundan çıktı, `Browser.close` ile düzgün kapatınca gitti. Gerçek kullanımda sekme normal kapanır. Yine de not: sekmeyi öğretmeden hemen sonra zorla kapatan (pil bitmesi vb.) bir öğrencinin son eşyası kaybolabilir.

### 0.5 Yayın paketi

- `python test\offline-build.py --yayin`: `offline\` 15,2 MB (27 dosya), `yayin\` 15,3 MB; denetimler geçti (dış adres yok, betik sırası `labels, ad-kurallari, ogret, [ATIK_MODEL_URL], app, etiketler-tr, senkron, ogret-arayuz`, `_dev` ve test dosyası yok; `ogretmen.html/js` yalnızca `yayin\` içinde).
- Çevrimdışı statik kopya testi (python `http.server`, `/api` yok, Chrome dış ağ engelli `--host-resolver-rules`, sahte kamera) hem `offline\` hem `yayin\` için: sayfa bozulmadan "Ortak kayıt kullanılamıyor. Eşyaların bu cihazda kalır." gösteriyor, `/api/esyalar` 404 alıyor ama sayfa hatası ve beklenmeyen konsol hatası yok, dış adrese istek yok, yerel model + sahte kamera çalışıyor, öğrenci yerelde eşya öğretebiliyor ve tanınıyor, rozet "Ortak havuza gönderilecek". `yayin\ogretmen.html` statik kopyada "Ortak kayıt servisi bulunamadı (404). Site Netlify CLI ile ..." mesajını veriyor.

### 0.6 Netlify yerel denemeleri (yayın yapılmadı)

- `netlify build --offline` (CLI 27.23.0, yalnızca yerel): "Functions bundling completed", `esyalar.mjs` paketlendi; zip içinde `netlify/lib/*`, `site/ad-kurallari.js`, `@netlify/blobs` var. `included_files` yolları proje köküne göredir, `yayin\` ile çelişmiyor. Paketlenmiş function Node'da yüklendi; Blobs ortamı olmadan hepsine 503 `depolama` dönüyor (beklenen).
- `netlify dev --offline --port 8007` (yerel emülasyon): statik içerik `yayin\` klasöründen servis edildi, `/api/*` -> function yönlendirmesi çalıştı, Blobs "sandbox mode" ile yerel çalıştı. Doğrulanan akış: `/api/esyalar`, PIN'siz 401, doğru PIN ile bekleyen listesi, alkol adı 400, geçerli gönderim 201, onay, herkese açık liste, `durum` = onayli, sıfırla. `netlify.toml`'daki başlıklar (`ogretmen.html` CSP/noindex) geldi.
- **Çalıştırılmadı** (yasak): `netlify deploy`, `link`, `init`, `sites:create`. Netlify'a hiçbir şey gönderilmedi.

### 0.7 Doğrulanamayanlar

- **Gerçek Netlify** (deploy, ortam değişkeni kapsamı, `/api/*` yönlendirmesinin canlı davranışı, gerçek CDN başlıkları).
- **Gerçek Netlify Blobs** (yalnızca `netlify dev` yerel sandbox'ı ve sahte store ile denendi; gerçek tutarlılık, koşullu yazma ve kredi maliyeti denenmedi).
- **Gerçek kamera ve gerçek nesneler.** Sahte kamera tek bir test deseni verir: "öğret -> aynı görüntüyü göster -> eşleşir" mekanik olarak doğrulandı (benzerlik yaklaşık 0,91-0,99), ama **tanıma doğruluğu ve `OGRETILEN_ESIK` (0,80) / `FARK_ESIGI` (0,03) değerlerinin gerçek nesnelerde uygunluğu hiç ölçülmedi**; farklı nesneleri ayırt etme de ölçülmedi.
- Aynı anda birden çok gerçek öğrenci cihazı, okul ağı, hız sınırının (dakikada 6 / IP başına 60) 30 öğrencili sınıfta tökezleyip tökezlemediği (aynı okul ağı tek IP görünürse 60/dk sınırı aşılabilir: ölçülmedi).
- Edge/Safari/Firefox, dokunmatik cihazlar.
- Eğitmen sayfasında sıfırlama düğmesi (yazı onaylı pencere) ve toplu onay arayüzden denenmedi (sıfırlama API ile denendi).

---

# Test ve Kalite Raporu (Ajan 5)

**Future Spark** | Yapay Zekâ Atık Ayrıştırıcı | Test tarihi: 4 Aralık 2026

Kapsam: `site\` kaynak sürümü (internet açık), `offline\` çevrimdışı sürümü, `yayin\` yayın klasörü. Hiçbir kaynak dosyaya (`site\`, `materyal\`, `rapor\`, `SOZLESME.md`, `PROJE_PLANI.md`) yazılmadı. Hiçbir şey internete yüklenmedi. Tüm tarayıcı testleri sahte kamerayla yapıldı, gerçek kameradan görüntü alınmadı.

## En önemli 5 bulgu

1. **KRİTİK (atölye riski) | `site\index.html`, `materyal\ogretmen-kilavuzu.md`, `PROJE_PLANI.md`:** Kaynak sayfa **6 farklı alan adına** bağımlı (`cdn.jsdelivr.net`, `tfhub.dev`, `www.kaggle.com`, `storage.googleapis.com`, `fonts.googleapis.com`, `fonts.gstatic.com`). Kılavuz ve plan yalnızca iki tanesini sayıyor (`cdn.jsdelivr.net`, `storage.googleapis.com`); okul ağı `tfhub.dev` veya `kaggle.com`'u engellerse model yüklenmez ama kılavuzun kontrol listesi bunu yakalamaz. Ölçülen ek sorunlar: model adresi imzalı yönlendirmelerle geliyor ve **tarayıcı önbelleğine girmiyor** (sayfa yenilenince 14 MB yeniden iniyor); yazı tipi sunucusu sessizce cevap vermezse (kara delik simülasyonu) **ilk görüntü 21,6 sn gecikti** (render engelleyen CSS). **Çözüm:** yayın için `yayin\` klasörünü kullanın (tek adres, model ve yazı tipleri yerel), kılavuzdaki alan adı listesini 6 alan adına tamamlayın.
2. **ORTA | `site\index.html` satır 298:** Model yüklenemediğinde de kamera alanında **"Kamera açılamadı."** yazıyor (hata kodu ne olursa olsun). Çocuk kamerayı suçlar, oysa sorun internet. **Düzeltme:** `hataVar` dalında `d.hataKodu === "model-yuklenemedi"` için "Yapay zekâ modeli yüklenemedi." yazılsın.
3. **ORTA | `site\app.js` (kameraHatasiCevir, baslatIc), `site\index.html` (HATALAR):** Sayfa güvensiz adresten açılırsa (örn. `http://192.168.x.x:8005`, dosyaya çift tıklama) başlık "Beklenmeyen bir sorun oldu", ana metin "Sayfayı yenile (F5)" çıkıyor; asıl çözüm ("localhost ya da https:// adresiyle aç") küçük "ayrıntı" satırında. Üstelik bu hata **model 15 sn indirildikten sonra** geliyor. Aynı biçimde `NotReadableError` (kamerayı başka uygulama kullanıyor) da "Beklenmeyen sorun" başlığıyla gösteriliyor. **Düzeltme:** `baslatIc` başında `navigator.mediaDevices` kontrolü (model yüklemeden önce), arayüzde bu iki durum için ayrı başlık ve metin.
4. **ORTA | `materyal\*` ile `site\labels.js` / `site\app.js` çelişkisi:** (a) Materyal "kalem"i **Diğer** grubunda sayıyor (kılavuz bölüm 3, öğrenci kartları, Deney 6), ama `labels.js` `ballpoint` (tükenmez kalem) etiketini **plastik** yapıyor: sayfa "Bu bir plastik atık!" der. (b) `app.js` yorumu "ÖĞRENCİLER BURAYA BAKACAK: kuralUygula", kılavuz ise 85-95. dakikada `labels.js`'i gösteriyor; üstelik `kuralUygula` yalnızca **konsola (F12)** yazıyor, ekranda hiçbir şey değişmiyor (ekran metinleri `index.html` içindeki `KATEGORILER`'de). Öğrenci `kuralUygula`'daki mesajı değiştirse sayfada görmez. (c) Kılavuz "defter" ve "kâğıt/plastik bardak"ı aday listesine koyuyor; etiket raporuna göre bunların ImageNet karşılığı yok.
5. **ORTA | `site\app.js` sayaç mantığı (tasarım gözlemi):** Sınır değerde titreyen bir nesne **birden çok kez sayılıyor.** Gözlem (sahte kamera deseni, eşik %10): kategori `kagit` ile `diger` arasında gidip gelince 6 saniyede 2 sayım oldu; her "seri kopması" yeni sayım hakkı veriyor. Ayrıca `Sayaçları sıfırla` sonrası elde tutulan nesne **hemen yeniden sayılmıyor** (seri korunuyor) ve bu kılavuzda yazmıyor. Gerçek kamerada ölçülmedi; kılavuzdaki "Sayaç aynı nesne için tekrar artmıyor" cümlesi kesin doğru değil. **Öneri:** kılavuza "güven eşiğe yakınsa sayaç birden çok artabilir" notu, istenirse `belirsiz` için 1-2 tahmin tolerans.

## Bulgular tablosu

Önem: **kritik** = atölyeyi durdurabilir, **orta** = kullanıcı sorunu/yanıltma, **küçük** = iyileştirme. "Düzeltme" önerilerini baş ajan uygular; ben kaynak dosyalara dokunmadım.

| # | Önem | Dosya | Açıklama | Önerilen düzeltme |
|---|---|---|---|---|
| 1 | kritik | `site\index.html` (satır 11-13, 177-178), `app.js` (model adresi), kılavuz | 6 dış alan adı bağımlılığı, kılavuzda eksik liste, model önbelleğe girmiyor, yazı tipi CSS'i render engelliyor (21,6 sn ölçüldü, kara delik simülasyonu). | Yayın: `yayin\`. Kılavuz: 6 alan adını yaz, "model önceden bir kez açılırsa hızlanır" cümlesini kaldır (kaynak sürümde önbellek yok, ölçüldü). |
| 2 | orta | `site\index.html:298` | Model hatasında kamera alanı "Kamera açılamadı." diyor (ekran görüntüsü alındı). | Hata koduna göre metin seç. |
| 3 | orta | `site\app.js`, `index.html` | Güvensiz adres ve `NotReadableError` için başlık/metin uyumsuz, çözüm ayrıntıda; kontrol model yüklemeden sonra. | `mediaDevices` kontrolünü başa al; ayrı hata kodu/mesaj (`kamera-mesgul`, `guvensiz-adres`) ya da arayüzde `d.mesaj` göster. Sözleşme 5.4'e not düş. |
| 4 | orta | `materyal\*`, `labels.js`, `app.js` | Kalem Diğer mi Plastik mi; kuralUygula yalnızca konsola yazıyor; kılavuz labels.js diyor, app.js yorumu kuralUygula diyor. | Materyalde kalemi "plastik çıkabilir (karma atık, tartışma konusu)" yap veya `ballpoint`'i listeden çıkar; kuralUygula çıktısını ekranda göstermek ya da kılavuzu "F12 konsoluna bakın" diye düzeltmek. |
| 5 | orta | `site\app.js` (`sayacAdim`) | Eşik civarı titreyen nesne birden çok sayılıyor; sıfırlama sonrası aynı nesne sayılmıyor (belgesiz). | Kılavuza not; isteğe bağlı tolerans. |
| 6 | orta | `site\index.html` (`butonuAyarla`) | Başlat düğmesi "Hazırlanıyor…" iken `disabled` oluyor, klavye odağı `BODY`'ye düşüyor ve iş bitince geri gelmiyor (ölçüldü: `activeElement` = BODY). Klavye/ekran okuyucu kullanan öğrenci yeniden Tab ile başa dönmek zorunda. | `disabled` yerine `aria-disabled="true"` ve tıklamayı yok say; ya da işlem bitince `focus()` ver. |
| 7 | orta | `site\index.html` (`HATALAR["kamera-izni"]`) | Düğme "Tekrar dene" yazıyor, metin "sayfayı yenile (F5) ve Başlat düğmesine tekrar bas" diyor; iki talimat çelişiyor. Chrome'da izin ayarı değişince çoğu zaman yenileme gerekir (doğrulanamadı). | Metni "Sayfayı yenile (F5), sonra Başlat'a bas" yap veya düğme adını "Başlat" bırak. |
| 8 | orta | `materyal\ogretmen-kilavuzu.md` bölüm 3, 8 | "İlk açılış birkaç saniye" yazıyor; ölçülen soğuk açılış 13-17 sn (bu ağda, kaynak sürüm). Çevrimdışı/yayın sürümünde 8-9 sn (yerel sunucu; süre nereye harcanıyor, ölçülmedi). | Süreyi "10-20 sn" yap, "Hazırlanıyor" ekranında beklemelerini söyle. |
| 9 | küçük | `site\index.html` (`ilk3`, `etiket-ham`) | Etiketler ImageNet'in tam dizesi: "book jacket, dust cover, dust jacket, dust wrapper" (768 px'te 4 satır). Materyaldeki örnekler kısa ("water bottle"). | Arayüzde `etiket.split(",")[0]` göster, tam dizeyi `title` yap. Öğrenci tablosu da kısalır. |
| 10 | küçük | `site\style.css` (`#kamera { object-fit: cover }`) | Kamera kutusu 4:3, çoğu webcam 16:9: kenarlar kırpılıyor ama model **tüm kareyi** görüyor; ekranda görünmeyen bir nesne tahmini etkileyebilir. | `object-fit: contain` ya da kutuyu kameranın oranına uydur. |
| 11 | küçük | `site\index.html` (`#tahmin-yazi aria-live`) | Yazı her tahminde (300 ms) değişebiliyor; kararsız nesnede ekran okuyucu sık konuşur (15 sn'de 4 değişim ölçüldü, sahte kamera). | Duyuruyu 1-2 sn geciktir ya da yalnızca kategori 2 kez art arda değişince güncelle. |
| 12 | küçük | `site\index.html` (`<video id="kamera">`) | Erişilebilir ad yok (DOM taramasında adsız tek öğe). | `aria-label="Kamera görüntüsü"`. |
| 13 | küçük | `site\index.html` | `<noscript>` yok; JavaScript kapalıysa boş görünür. | Kısa Türkçe uyarı. |
| 14 | küçük | `site\app.js` (`DURUM_MESAJLARI`, `HATA_MESAJLARI`) ve `index.html` (`HATALAR`, `DURUM_YAZILARI`) | Aynı metinler iki yerde ve farklı ("..." ve "…" karışık, "Yapay zekâ yükleniyor" ve "Yapay zekâ modeli yükleniyor"). Arayüz `app.js` mesajını yalnızca `bilinmeyen` için kullanıyor. | Tek kaynak seç; `…` karakterini tutarlı kullan. |
| 15 | küçük | `site\index.html` altbilgi | "Kamera görüntün **bilgisayarında** kalır": tablet/telefonda yanlış. | "cihazında". |
| 16 | küçük | `site\index.html` (script etiketleri) | Dış script'lerde bütünlük (`integrity`) yok; bir CDN ele geçirilirse sayfa kod çalıştırır. | Kaynak sürümde SRI ekle (hash'ler aşağıda) veya yayın için `yayin\` kullan (dış script yok). |
| 17 | küçük | `site\app.js` (`MODEL_ZAMAN_ASIMI_MS = 120000`) | Model yükleme takılırsa 2 dakika "yükleniyor" gösterilir, düğme kapalı, ilerleme göstergesi yok. **Kod okunarak çıkarıldı, bu senaryo çalıştırılmadı.** | Yükleme ilerlemesi (`modelUrl` için `onProgress` yok) ya da 30-40 sn sonra "Yavaş görünüyor" notu, iptal düğmesi. |
| 18 | küçük | `site\index.html` / `SOZLESME.md` bölüm 2 | Sözleşme "app.js en sonda" diyor; arayüzün satır içi `<script>`'i app.js'ten sonra geliyor (gerekli, çünkü `AtikApp`'i kullanıyor). Çevrimdışı sürümde app.js'ten önce bir tek satır daha var (izinli). | Sözleşmeye "satır içi arayüz script'i app.js'ten sonra gelir" notu. |
| 19 | küçük | `materyal\*` | Sayfanın bölüm/düğme adları materyalde geçmiyor: "Emin olma seviyesi", "Atık kutuları", "Model ne gördü?", "En yüksek tahmin", "Başlat/Durdur/Sayaçları sıfırla/Tekrar dene" (0 geçiş). Materyal "güven eşiği", "ham etiket", "tanıma sayaçları" diyor. | Kılavuz bölüm 5 "Ekran turu" satırına sayfadaki adları parantezle ekle. |
| 20 | küçük | `materyal\ogretmen-kilavuzu.md` | "(sözleşmeye göre, sayfa sürümünüzde farklıysa düzeltin)" artık gereksiz: sayfada %50 doğrulandı. "Ekip çevrimdışı sürüm hazırladıysa" ifadesi artık geçerli: `offline\` var. | İfadeleri güncelle, `offline\OKU-BENI.txt` adımlarını yedek plana ekle. |
| 21 | küçük | `site\app.js` (`sayacYayinla`) | Sayaç olayı yalnızca değişince gidiyor (doğru), ama `Durdur` sonrası sayaç korunuyor ve seri bilgisi (son kategori) korunuyor: durdur-başlat sonrası aynı kategori ilk 4 tahminde hemen sayılmayabilir (kod okumadan çıkarıldı, ayrıca denenmedi). Belgesiz. | Kılavuza veya sözleşmeye not. |

Yazım denetimi (kullanıcıya görünen metinler): `site\index.html` ve `site\app.js` içinde "yapay zekâ" (7+ yerde) ve "kâğıt" yazımları tutarlı; "zeka", "kağıt", "kagıt" biçimleri aranıp **bulunmadı**. `materyal\` içinde de aynı arama temiz. Başka yazım hatası aradım ama tüm materyali satır satır denetlemedim.

## A. Entegrasyon testi sonuçları (kaynak sürüm)

**Yöntem:** Chrome `--headless=new` + sahte cihaz bayrakları + `--remote-debugging-port`; yerel sunucu `python -m http.server 8005 --directory d:/EmreK/site` (sonradan `--bind 127.0.0.1`). Puppeteer MCP yerine küçük bir CDP istemcisi (`test\tarayici\cdp.js`, Node'un yerleşik WebSocket'i, paket kurulumu yok) kullandım, çünkü konsol, `pageerror` ve başarısız ağ isteklerini sayfa yüklenmeden önce yakalamak gerekiyordu.

### A1. Uçtan uca akış (`test\tarayici\t1-akis.js`)
| Adım | Gerçek sonuç |
|---|---|
| Sayfa açılışı | `AtikApp`, `tf`, `mobilenet`, `ATIK_ETIKETLERI` tanımlı; durum `bosta`, düğme "Başlat", eşik 0.5 |
| Başlat | Düğme "Hazırlanıyor…" (devre dışı), durum "Yapay zekâ modeli yükleniyor, biraz bekle…" |
| Model + kamera | `calisiyor` durumuna 13,2 sn'de ulaştı (soğuk). `video` 640x480, `readyState` 4, durum yazısı "Çalışıyor. Kameraya bir nesne göster." |
| Tahmin paneli | Örnek: "Bu bir kâğıt atık!", `%66`, etiket "book jacket, dust cover, dust jacket, dust wrapper"; ilk3 üç satır doldu. Sahte kamera deseni (yeşil test videosu) `book jacket`, `digital clock`, `laptop`, `bib`, `wall clock` gibi etiketler döndürdü. Gözlenen kategoriler: `kagit`, `belirsiz`, `diger`. **`plastik` canlı akışta görülmedi** (sahte kamera ile üretilemez). |
| Durdur | Durum `durdu`, `srcObject = null`, kamera izi `ended` (kamera gerçekten kapanıyor), tahmin paneli sıfırlandı |
| Yeniden Başlat | 0,5 sn'de çalıştı (model bellekte), ikinci `getUserMedia`, ilk iz `ended`, ikincisi `live` (sızıntı yok). Durum dizisi: model-yukleniyor, kamera-aciliyor, calisiyor, durdu, model-yukleniyor, kamera-aciliyor, calisiyor |
| Konsol / pageerror / başarısız ağ | **Hepsi boş** (konsol hatası 0, sayfa hatası 0, 4xx/5xx ve engellenen istek 0). İstek sayısı 26, hepsi GET: statik dosyalar, jsDelivr, Google Fonts, model zinciri (`tfhub.dev` → `www.kaggle.com` → `storage.googleapis.com`). Kamera verisi taşıyabilecek bir istek yok |
| Taşma | 375 px'te yatay kaydırma yok (`scrollWidth` 375); 768 px'te yok (753 < 768) |

Beklenen konsol kaydı: "[Future Spark] Bu bir kâğıt atık! Mavi kutuya at." (`console.info`, `kuralUygula` çıktısı).

### A2. Sözleşme uyum kontrolü
| Madde | Sonuç |
|---|---|
| Script sırası (bölüm 2) | `index.html`: tf.min.js, mobilenet.min.js, labels.js, app.js, sonra satır içi arayüz script'i. Dört etiket aynen ve ardışık (DOM'dan okundu). |
| `<video id="kamera" playsinline muted autoplay>` | Var, üç öznitelik de doğru. |
| Olay adları | `atik:durum`, `atik:tahmin`, `atik:sayac` canlıda gözlendi. `atik:durum` detayında `durum`, `hataKodu`, `mesaj`; `atik:tahmin` detayında `kategori`, `etiket`, `guven`, `ilk3`. |
| Kategori kimlikleri | Gözlenen: `kagit`, `belirsiz`, `diger`. `plastik` canlıda görülmedi (yalnızca kod okuma). |
| Hata kodları | Dördü de tetiklendi ve gözlendi: `kamera-izni`, `kamera-yok`, `model-yuklenemedi`, `bilinmeyen` (sözleşme 5.4). `NotReadableError` ve güvensiz adres `bilinmeyen`'e düşüyor (sözleşme bu durumları tanımlamıyor). |
| Eşik kaydırıcı ↔ `AtikApp.durum().esik` | Uyuşuyor: kaydırıcı 10, 35, 50, 75, 95 iken uygulama 0.1, 0.35, 0.5, 0.75, 0.95; gösterge ve işaret konumu da eşleşti. Açılışta varsayılan 50 / 0.5. |
| `baslat()` tekrar çağrısı | 12 hızlı düğme tıklaması + 6 doğrudan `baslat()` çağrısı: `getUserMedia` **1 kez**, tek canlı iz. |
| `AtikApp` yoksa (bölüm 6) | `app.js` engellenince "Uygulama yüklenemedi." mesajı, düğme devre dışı (doğrulandı). |
| Sayaç kuralı (4 art arda) | Eşik %10'da ~30 tahminlik kararlı seride tam **1** sayım; `belirsiz` serisi (eşik %95) sonrası yeniden sayıyor; durdur-başlat sonrası sayaç korunuyor. Hız: 3,3 tahmin/sn. |

### A2b. Ekran görüntüleri (hepsi görülüp değerlendirildi)
Konum: `...\scratchpad\ajan5\ss_*.png` (yeniden üretilebilir). 375, 768, 1440 piksel:
- **1440:** iki sütun (kamera ve kontroller solda, tahmin ve kutular sağda), dört kutu tek satırda, taşma yok. Okunaklı, renkler tutarlı (plastik sarı, kâğıt mavi, diğer gri, belirsiz mor kesik çizgi).
- **768:** iki sütun, sol kart sağdan kısa kalıyor (boşluk var ama bozuk görünmüyor), kutular 2x2. Uzun ImageNet etiketi 4 satıra bölünüyor (bulgu 9).
- **375:** tek sütun, düğmeler tam genişlik, kutular 2x2, yatay kaydırma yok. Güven çubuğundaki eşik çizgisi görünüyor.
- Hata durumları (kamera izni, model yüklenemedi) kırmızı kutu, simge ve büyük düğmeyle net. Ama model hatasında kamera alanı "Kamera açılamadı." (bulgu 2).

### A3. Zorlanma testleri (`test\tarayici\t5-hatalar.js`, `t3`, `t4`, `t1`)
| Senaryo | Yöntem | Gerçek sonuç |
|---|---|---|
| Kamera izni yok | `getUserMedia`'yı `NotAllowedError` ile reddeden stub | `hata/kamera-izni`; başlık "Kameraya izin verilmedi", adım adım yönerge; düğme "Tekrar dene". Tekrar denemede yine aynı hata, takılma yok. Çocuk için anlaşılır. |
| Kamera yok | `NotFoundError` stub | "Kamera bulunamadı. Kameranın takılı olduğundan ... emin ol." Anlaşılır. |
| Kamera meşgul | `NotReadableError` stub | Başlık "Beklenmeyen bir sorun oldu", "Sayfayı yenile" önerisi, asıl neden küçük ayrıntıda. **Anlaşılırlığı zayıf** (bulgu 3). |
| Model engelli | `--host-resolver-rules` ile `tfhub.dev`, `www.kaggle.com`, `storage.googleapis.com` engeli | 0,7 sn'de "Yapay zekâ modeli yüklenemedi. İnternet bağlantını kontrol et..." + "Tekrar dene". Tekrar denemede yeniden deniyor, tutarlı. Ama kamera alanı "Kamera açılamadı." (bulgu 2). |
| İnternet tamamen yok | `MAP * ~NOTFOUND, EXCLUDE localhost` | Kütüphaneler yüklenmedi (`tf`/`mobilenet` undefined); Başlat'a basınca aynı "model yüklenemedi" mesajı. Çökme yok, pageerror yok. |
| Yazı tipi sunucusu engelli (anında hata) | `fonts.*` engeli | Sayfa sistem yazı tipleriyle çalışıyor, model ve kamera normal (16,5 sn soğuk). |
| Yazı tipi sunucusu sessiz (kara delik) | `fonts.googleapis.com` -> ulaşılamayan IP | İlk görüntü **21,6 sn** (bulgu 1). |
| Güvensiz adres | Sayfa `http://192.168.1.3:8005/` (LAN IP) ile açıldı | `KameraDestekYok` -> `bilinmeyen`; model 15 sn indirildikten sonra hata; mesaj yanıltıcı başlıkla (bulgu 3). |
| Hızlı art arda tıklama | 12 tıklama + 6 `baslat()`, sonra `durdur/baslat/durdur/baslat/durdur` karışık | Tek kamera akışı, durum dizisi temiz, sonunda `durdu`, canlı iz 0, `srcObject` boş. Hata yok. |
| Sekme gizlenme/dönme | Yeni sekme açıp öne alma (`visibilityState = hidden`), sonra ilk sekmeyi geri alma | Gizliyken 4 sn'de **0 tahmin** (döngü duruyor, kamera açık kalıyor), dönünce 4 sn'de 13 tahmin, durum `calisiyor`. Gizliyken `durdur+baslat` de sorunsuz. |
| Bellek | 65 sn çalışma (~200 tahmin) | `tf.memory().numTensors` 108 → 108, JS heap 22 MB sabit: **tensör sızıntısı yok** |

Not: Kamera yoksa ya da kamera izni verilmezse model yine önce indiriliyor (15 sn bekletiyor), sonra hata geliyor (bulgu 3).

## B. Çevrimdışı sürüm

**Dosyalar:** `d:\EmreK\offline\` ve `d:\EmreK\test\offline-build.py` (yeniden üretilebilir: `python test\offline-build.py`, yayın için `--yayin`, indirmeyi yenilemek için `--yeniden-indir`).

**İndirilen kaynaklar (yalnızca izinli alan adları, betik başka alan adını reddediyor):**
- `tf.min.js` 4.22.0 ve `mobilenet.min.js` 2.1.1: `cdn.jsdelivr.net`, sözleşmedeki aynı URL'ler.
- **Doğru model adresi** (tarayıcıdaki gerçek `performance.getEntriesByType('resource')` ve ağ olaylarından okundu): `https://tfhub.dev/google/imagenet/mobilenet_v2_100_224/classification/2/model.json?tfjs-format=file` ve `.../group1-shard1of4.bin ... shard4of4.bin?tfjs-format=file`. Bu adresler `www.kaggle.com/models/google/mobilenet-v2/tfJs/100-224-classification/2/...` üzerinden **imzalı** `storage.googleapis.com/kagglesdsdata/models/2599/3646/...` adreslerine yönleniyor (imzalı, süreli adresler, yani sabit `storage.googleapis.com` adresi yok; betik `tfhub.dev` adresinden başlayıp yönlendirmeyi izliyor).
- **Doğrulama:** `model.json` manifestinden hesaplanan ağırlık boyutu **13.956.396 bayt** = indirilen 4 parçanın toplamı = tarayıcıda `tf.memory().numBytes` (13.956.396). Yani tarayıcının yüklediği modelle birebir aynı.
- Yazı tipleri: Google Fonts `css2` yanıtı (modern Chrome kimliğiyle) → latin ve latin-ext, 4 woff2 dosyası (Baloo 2 x2, Nunito x2; değişken yazı tipleri, tek dosya tüm ağırlıklar). `fonts\fonts.css` içinde 14 `@font-face` bloğu yerel yollarla.
- Lisans: `licenses\OFL-Nunito.txt`, `OFL-Baloo2.txt` (npm `@fontsource` LICENSE dosyaları, jsDelivr), `LICENSES.md` (Baloo 2 ve Nunito: SIL OFL 1.1; TensorFlow.js ve MobileNet sarmalayıcı: Apache-2.0, `package.json`'dan okundu). **Model ağırlıklarının lisansı doğrulanamadı** (Kaggle sayfası betikle yükleniyor, metin alınamadı); `LICENSES.md` bunu açıkça belirtiyor.

**`offline\index.html` farkı** (`diff` ile kontrol edildi): Google Fonts yorum + 2 `preconnect` + css bağlantısı → `<link rel="stylesheet" href="fonts/fonts.css">`; iki CDN script'i → `vendor/tf.min.js`, `vendor/mobilenet.min.js`; `labels.js` ile `app.js` arasına tek satır: `<script>window.ATIK_MODEL_URL = 'model/model.json';</script>`. `app.js`, `labels.js`, `style.css` birebir aynı kopya (`cmp` ile `app.js` doğrulandı).

**Doğrulama (internet yokmuş gibi):** `chrome --headless=new --host-resolver-rules="MAP * ~NOTFOUND , EXCLUDE localhost"` + sahte kamera, `offline\` klasörü `python -m http.server 8005 --bind 127.0.0.1` ile (aynı test `t1-akis.js`):
| Kontrol | Sonuç |
|---|---|
| Model yükleniyor mu | Evet, `calisiyor` durumuna 8,9 sn'de (soğuk), `tf` arka ucu `webgl`, 108 tensör |
| Sahte kamera açılıyor mu | Evet (`fake_device_0`, 640x480) |
| Tahminler geliyor mu | Evet, 32 tahmin olayı, ilk3 doluyor |
| Dış ağ isteği | **Yok:** 16 istek, hepsi `http://localhost:8005/...` (`index.html`, `fonts\fonts.css`, `style.css`, `vendor\*.js`, `labels.js`, `app.js`, 4 woff2, `model\model.json`, 4 `.bin`) |
| Başarısız istek | **0** (konsol hatası 0, pageerror 0) |
| Yazı tipleri yerelden mi | Evet: `document.fonts.check('700 20px "Baloo 2"')` ve Nunito `true`; yüklenen yüzler Baloo 2 700/800, Nunito 400/600/700/800, istekler `localhost/fonts/*.woff2`. Ekran görüntüsünde Baloo 2 başlık ve Nunito metin doğru çiziliyor. |
| Durdur / yeniden Başlat | Çalışıyor (ilk deneme gibi) |
| Bellek | 65 sn'de tensör sayısı 108, heap 21 → 24 MB |
| `yayin\` klasörü | Aynı çevrimdışı testi `yayin\` üzerinde de yaptım: 16 istek hepsi yerel, hata yok, 7,8 sn'de çalıştı |

**Boyutlar (offline\):**

| Dosya | Bayt |
|---|---:|
| `model\group1-shard1of4.bin` | 4.194.304 |
| `model\group1-shard2of4.bin` | 4.194.304 |
| `model\group1-shard3of4.bin` | 4.194.304 |
| `model\group1-shard4of4.bin` | 1.373.484 |
| `model\model.json` | 86.414 |
| `vendor\tf.min.js` | 1.469.843 |
| `vendor\mobilenet.min.js` | 33.641 |
| `fonts\baloo2-latin.woff2` / `baloo2-latin-ext.woff2` | 33.188 / 27.384 |
| `fonts\nunito-latin.woff2` / `nunito-latin-ext.woff2` | 39.128 / 35.588 |
| `fonts\fonts.css` | 5.426 |
| `app.js` / `index.html` / `style.css` / `labels.js` | 23.731 / 19.695 / 17.297 / 2.027 |
| `licenses\*` (2 dosya) + `LICENSES.md` | 4.380 + 4.491 + 2.260 |
| `baslat.bat`, `OKU-BENI.txt`, `SHA256SUMS.txt` | 164 + 956 + 1.798 |
| **TOPLAM** | **15.763.807 bayt (15,0 MB)** |

`yayin\` toplamı 15.761.150 bayt (15,0 MB), 21 dosya.

**Kullanım:** klasörü kopyala, içinde `baslat.bat` (veya `python -m http.server 8000`, adres `http://localhost:8000/index.html`). `baslat.bat` bu oturumda **çalıştırılmadı** (yalnızca eşdeğer `python -m http.server` komutu denendi). Dosyaya çift tıklayarak açmak kamera yüzünden çalışmaz (OKU-BENI.txt'de yazıyor).

SRI hash'leri (kaynak sürümde `integrity` eklemek isterseniz, indirilen dosyalardan hesaplandı): `tf.min.js` `sha384-vE8hbVJ4lezako5rlvE7bY0BVzWlFhZncPlckrqNwcUQpVtgbENTgZ8TBbnPjZre`, `mobilenet.min.js` `sha384-oBAqwJ0tv9zzKlbIZyBhhXlEvU/PMrSMqDyOHlEZVC8xWHx4yPySuS7vRikRcYFq`. CDN'den servis edilen baytların aynı olduğu tarayıcıda denenmedi.

## C. Yayın hazırlığı (yayınlama yapılmadı)

1. **Öneri: `yayin\` klasörü yayınlansın** (çevrimdışı sürümden üretilir; `_dev\`, `baslat.bat`, `OKU-BENI.txt`, `SHA256SUMS.txt` içermez; `.nojekyll` ve Netlify `_headers` eklenir). Gerekçe: tek adres bağımlılığı, model önbelleğe girer (statik dosya), okul ağında 6 yerine 1 alan adı yeterli, yazı tipi engeli gecikmesi yok. Üretim: `python test\offline-build.py --yayin`. Betik sonunda denetler: dış adres yok, tüm `src/href/url()` başvuruları mevcut, script sırası doğru, `_dev` yok, istenmeyen dosya yok. Çıktı kontrol edildi: 21 dosya, `_dev` yok.
2. `test\YAYIN_REHBERI.md`: GitHub Pages (tarayıcıdan ve `git`/`gh` ile) ve Netlify (sürükle-bırak) Türkçe adım adım rehber, kullanıcıya özel bilgi yok (`<kullanici-adi>`, `<depo-adi>` yer tutucu). Arayüz adımları bu oturumda denenmedi.
3. Araçlar (yalnızca `--version`): `git version 2.55.0.windows.3`, `gh version 2.106.0 (2026-11-25)`. `gh auth status` çalıştırılmadı (oturum durumu bilinmiyor). Node v24.19.0, Python 3.12.10.

## Çalıştırdığım komutlar (özet)
- `python -m http.server 8005 --directory d:/EmreK/site` (sonra `--bind 127.0.0.1`, sırayla `offline\`, `yayin\`, tekrar `site\`)
- `node test\tarayici\t1-akis.js <adres> <ad>` (akış, sözleşme, eşik, ekran görüntüleri; kaynak ve çevrimdışı), `t3-sayac.js` (sayaç kuralı), `t4-sekme.js` (sekme gizleme), `t5-hatalar.js` (hata senaryoları), `t6-bellek.js` (bellek, yeniden açılış, önbellek). Tek kullanımlık ek kontroller (DOM id/ARIA taraması, odak testi, `app.js` engelleme, yazı tipi kara deliği) scratchpad'de kaldı.
- `python test\offline-build.py --yayin`
- `git --version`, `gh --version`, `node --version`, `python --version`
- Bitişte kendi başlattığım sunucu (8005) ve Chrome süreçleri kapatıldı (kontrol edildi). Bilgisayardaki 8000 portundaki başka bir `http.server` bana ait değil, dokunmadım.

## Doğrulayamadıklarım
- **Gerçek kamera ve gerçek nesne tanıma** (sözleşme 7). Sahte kamera yalnızca test deseni verir; bu yüzden `plastik` kategorisinin canlı arayüzde görünmesi, gerçek ışık/arka plan davranışı ve tahmin doğruluğu **doğrulanamadı**.
- Gerçek okul ağı (filtre, proxy) davranışı. Engellemeyi yalnızca `--host-resolver-rules` ile simüle ettim.
- Chrome dışındaki tarayıcılar (Edge, Safari/iOS, Firefox), tablet ve telefon dokunmatik davranışı. 375/768 px yalnızca ekran boyutu emülasyonuyla görüldü.
- Model yükleme gerçekten takılırsa (bağlantı açık ama cevap yok) 120 sn zaman aşımı arayüzü: kod okundu, çalıştırılmadı.
- `baslat.bat` çift tıklama, USB belleğe kopyalayıp başka bilgisayarda açma, `yayin\` klasörünün alt yoldan (örn. `kullanici.github.io/depo/`) servisi (yollar göreli, ama denenmedi).
- GitHub Pages ve Netlify arayüz adımları ile `gh` komutları (çalıştırılmadı).
- MobileNet model ağırlıklarının lisansı (Kaggle sayfasından okunamadı).
- Sayaç çift sayımının gerçek kamerada ne sıklıkta olduğu (yalnızca sahte desende gözlendi).
- Ekran okuyucu ile gerçek erişilebilirlik testi (NVDA vb.) yapılmadı; erişilebilirlik bulguları DOM taraması ve kod okumadan.

## SOZLESME.md bölüm 8 biçiminde kısa rapor

1. **Yazdıklarım:** `test\test-raporu.md`, `test\offline-build.py`, `test\YAYIN_REHBERI.md`, `test\tarayici\` (CDP test betikleri), `offline\` (çevrimdışı sürüm, 15,0 MB), `yayin\` (yayın klasörü, 15,0 MB). Kaynak dosyalara yazmadım.
2. **Doğruladıklarım / doğrulayamadıklarım:** Kaynak sürümde sahte kamerayla tam akış (Başlat → model → kamera → tahmin → Durdur → yeniden Başlat), 0 konsol/sayfa hatası, 0 başarısız istek; sözleşme maddeleri; 4 hata kodu ve ekran mesajları; hızlı tıklama, sekme gizleme, bellek. Çevrimdışı sürüm internet engelliyken çalışıyor (16 yerel istek, 0 dış). Gerçek kamera/nesne, gerçek okul ağı, diğer tarayıcılar ve yayın adımları **doğrulanamadı** (yukarıdaki liste).
3. **Sözleşmeden sapma / eksik:** Bölüm 5.4 `NotReadableError` ve güvensiz adres için hata kodu tanımlamıyor (ikisi `bilinmeyen`'e düşüyor, kullanıcıya yanıltıcı başlık). Bölüm 2 "app.js en sonda" ile arayüzün satır içi script'i çelişiyor (gerekli). Sözleşmede `ATIK_MODEL_URL` yok (baş ajan eklemiş, bölüm 5'e eklenmeli). Model URL'si imzalı yönlendirme zinciriyle geliyor.
4. **Riskler:** (a) 6 dış alan adı bağımlılığı, model önbelleğe girmiyor, yazı tipi CSS'i render engelleyici: yayın için `yayin\` kullanın. (b) Kılavuzdaki engelli alan adı listesi eksik. (c) Kılavuz/kartlar "kalem = Diğer" diyor, sayfa "plastik" diyor. (d) Model yüklemeden önce kamera erişilebilirliği kontrol edilmediği için güvensiz adreste 15 sn sonra anlamsız hata. (e) Sayaç eşik civarında çift sayım yapabilir. (f) Model lisansı doğrulanmadı.

## Ek: materyal tutarlılık tablosu (görev A5)

| Materyaldeki iddia (dosya) | Gerçek sayfa | Durum |
|---|---|---|
| Varsayılan eşik %50 (kılavuz, şablon, etiket raporu) | Kaydırıcı 50, `AtikApp.durum().esik` 0.5 | **Uyumlu** |
| "Nesneyi 1-2 sn sabit tutun, sayaç hemen artmaz" (kılavuz, kartlar) | 4 art arda tahmin, 3,3 tahmin/sn → yaklaşık 1,2 sn; yavaş cihazda daha uzun | **Uyumlu** (kural sayısı materyalde geçmiyor, yalnızca süre) |
| "Sayaç aynı nesne için tekrar artmaz; çıkarıp yeniden gösterin (kameradan çıkması veya Emin değilim yeterli)" (kılavuz bölüm 8) | Seri yalnızca `belirsiz` ya da **kategori değişince** kopar. Arka plan aynı kategoride (örn. Diğer) kalırsa yeniden sayılmaz; eşik civarında titreyen nesne ise **birden çok** sayılır | **Kısmen yanlış** |
| "Güven eşiği ayarı" (kılavuz, şablon) | Sayfada adı **"Emin olma seviyesi"** | **Terim çelişkisi** |
| "Ham etiket" (kılavuz, kartlar, şablon, sunum) | Sayfada **"Model ne gördü?" / "En yüksek tahmin"**; etiket ImageNet'in tam dizesi ("pop bottle, soda bottle") | **Terim çelişkisi**; örnekler ("water bottle") kısa |
| "Tanıma sayaçları" (kılavuz) | Bölüm adı **"Atık kutuları"** (Plastik, Kâğıt, Diğer, Toplam) | **Terim çelişkisi** |
| "Renkli kategori kutusu" (kılavuz) | İki ayrı yapı var: renkli tahmin paneli ve "Atık kutuları" sayaçları | **Belirsiz** |
| Plastik = sarı, kâğıt = mavi, diğer = gri (kılavuz bölüm 4) | Aynen (CSS) | **Uyumlu** (Emin değilim = mor kesik çizgili, materyalde geçmiyor) |
| "Emin değilim" metni (kılavuz, kartlar) | "Emin değilim, nesneyi biraz yaklaştır" | **Uyumlu** |
| Düğme adları | Materyalde "Başlat", "Durdur", "Sayaçları sıfırla", "Tekrar dene" hiç geçmiyor | **Eksik** |
| Hata: "kamera izni", "kamera bulunamadı", "model yüklenemedi" (kılavuz bölüm 8) | Sayfa: "Kameraya izin verilmedi", "Kamera bulunamadı", "Yapay zekâ modeli yüklenemedi" | **Uyumlu** |
| "Sayfa 'kamera için güvenli bağlantı' gerektiriyor" mesajı (kılavuz bölüm 8) | Sayfa: "Beklenmeyen bir sorun oldu" + küçük ayrıntıda "localhost ya da https://" | **Çelişki** |
| Engellenebilecek siteler: `cdn.jsdelivr.net`, `storage.googleapis.com` (kılavuz bölüm 4, `PROJE_PLANI.md` bölüm 7) | Ek olarak `tfhub.dev`, `www.kaggle.com`, `fonts.googleapis.com`, `fonts.gstatic.com` gerekli | **Eksik** (en önemli) |
| "İlk açılış birkaç saniye; önceden bir kez açılması süreyi kısaltabilir" (kılavuz bölüm 3, 4) | Soğuk açılış 13-17 sn; model **önbelleğe girmiyor**, yenilemede yine iniyor (kaynak sürüm) | **Yanlış/yanıltıcı** (kaynak sürüm için) |
| Diğer grubunda "kalem" (kılavuz, kartlar, Deney 6 "atık olmayan: kalem") | `labels.js` `ballpoint` → plastik | **Çelişki** |
| Kâğıt grubunda "defter", "kâğıt bardak"; plastikte "plastik bardak", "yoğurt kabı" (kılavuz aday listesi) | Etiket raporuna göre bu nesneler için ImageNet sınıfı yok, "Diğer" çıkması beklenir | **Uyarılmış** ("aday liste, önce deneyin" deniyor) ama kartlardaki kutular boş bırakıyor |
| "Kural dosyası: `labels.js`" (kılavuz 85-95. dk) ve anlatımda "70. dakikada kendi elinizle değiştireceğiniz kural" | `app.js` yorumu `kuralUygula`'yı gösteriyor; çıktısı yalnızca konsolda. Kılavuz "kod değişikliği zorunlu değil" diyor | **Çelişki** (anlatım notu ile kılavuz da birbirini tutmuyor) |
| "Sayfanın tasarımı görüntüyü cihazda işlemek üzere yapıldı; bir yere gönderilmiyor" (anlatım notları, "sayfanın son sürümüyle teyit edilmeli") | Ağ isteklerinde kamera verisi taşıyabilecek bir istek yok (yalnızca statik dosya, kütüphane, model, yazı tipi) | **Uyumlu** (teyit edildi; gerçek kullanımda üçüncü taraf Google Fonts IP bilgisi alır, kaynak sürümde) |
| "Ekip çevrimdışı sürüm hazırladıysa onu kullanın" (kılavuz bölüm 8) | `offline\` hazır | **Güncellenmeli** (`OKU-BENI.txt` adımlarını ekleyin) |
| "(sözleşmeye göre, sayfa sürümünüzde farklıysa düzeltin)" (kılavuz bölüm 4) | %50 doğrulandı | **Gereksiz ifade** |
