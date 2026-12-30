# Yayın Rehberi (GitHub Pages ve Netlify)

**Future Spark** | Yapay Zekâ Atık Ayrıştırıcı

> **UYARI (ortak eşya havuzu için):** Aşağıdaki Netlify "sürükle-bırak" yolu **yalnızca statik sayfa** içindir. Ortak eşya havuzu (eğitmen onayı, `/api/*`) bir Netlify Function ve Netlify Blobs kullanır; sürükle-bırak ile yayınlanan sitede function çalışmaz ve ortak kayıt kullanılamaz (sayfa yine de yerelde çalışır). Ortak havuz istiyorsanız **`test\NETLIFY_KURULUM.md`** içindeki CLI yolunu izleyin (yayın klasörü yine `yayin\`). GitHub Pages de function çalıştırmaz.
>
> Bu rehber **hazırlık** içindir. Hiçbir şey henüz internete yüklenmedi. Yüklemeden önce ekibin açık kararı gerekir.
> Kamera yalnızca `localhost` veya **HTTPS** adreslerinde çalışır. GitHub Pages ve Netlify otomatik HTTPS verir, bu yüzden ikisi de uygundur.

## 0. Hangi klasör yayınlanmalı?

**Öneri: `d:\EmreK\yayin\` klasörü** (içeriği çevrimdışı sürümden üretilir, kaynak `site\` klasörü değildir).

| Seçenek | Artısı | Eksisi |
|---|---|---|
| `site\` (kaynak) | Küçük (yaklaşık 63 KB). | Sayfa 6 farklı alan adına bağımlı: `cdn.jsdelivr.net`, `tfhub.dev`, `www.kaggle.com`, `storage.googleapis.com`, `fonts.googleapis.com`, `fonts.gstatic.com`. Okul ağı bunlardan birini engellerse sayfa açılmaz. Ölçüm: yazı tipi sunucusu sessizce cevap vermezse sayfanın ilk görüntüsü yaklaşık 21 saniye gecikti. Model her sayfa açılışında 14 MB yeniden indi (tarayıcı önbelleğinden gelmedi). `_dev\` klasörü de yayına girer. |
| `offline\` | Her şey içinde, USB'ye kopyalanabilir. | `baslat.bat`, `OKU-BENI.txt`, `SHA256SUMS.txt` gibi USB yardımcıları da içerir. Web yayını için gerekmez. |
| **`yayin\` (önerilen)** | Her şey tek adresten gelir (model, kütüphaneler, yazı tipleri). Okul ağında yalnızca yayın adresine erişim yeterli. `_dev\` ve USB yardımcıları yoktur. GitHub Pages için `.nojekyll`, Netlify için `_headers` (önbellek) dosyası hazırdır. | Yaklaşık 15 MB (en büyük dosya 4 MB). |

Yayın klasörünü üretmek ve denetlemek (her `site\` değişikliğinden sonra yeniden çalıştırın):

```
python d:\EmreK\test\offline-build.py --yayin
```

Betik `offline\` ve `yayin\` klasörlerini baştan üretir, sonra denetler: dış adres yok mu, `index.html`'in başvurduğu her dosya var mı, script sırası doğru mu, `_dev` yok mu. Başarısız olursa hata verir ve çıkar.

`yayin\` içinde olması gerekenler: `index.html`, `style.css`, `labels.js`, `ad-kurallari.js`, `ogret.js`, `app.js`, `etiketler-tr.js`, `senkron.js`, `ogret-arayuz.js`, `ogretmen.html`, `ogretmen.js` (eğitmen sayfası; yalnızca Netlify + Function ile anlamlı), `vendor\`, `model\`, `fonts\`, `licenses\`, `LICENSES.md`, `.nojekyll`, `_headers`.
`yayin\` içinde **olmaması** gerekenler: `_dev\`, `baslat.bat`, `OKU-BENI.txt`, `SHA256SUMS.txt`, test sonuç dosyaları.

## 1. GitHub Pages

Gerekenler: ücretsiz bir GitHub hesabı. Ücretsiz hesapta Pages için depo **herkese açık (public)** olmalıdır. Depodaki her şey (ve kullanıcı adınız adreste) herkese görünür. Depoya kişisel bilgi koymayın.

### Yol A: Tarayıcıdan (en kolay)
1. github.com'da oturum açın, sağ üstteki **+** menüsünden **New repository** seçin.
2. **Repository name** alanına bir ad yazın (örnek: `atik-ayristirici`). **Public** seçin. **Create repository** düğmesine basın.
3. Açılan sayfada **uploading an existing file** bağlantısına tıklayın.
4. `d:\EmreK\yayin\` klasörünün **içindekileri** (klasörün kendisini değil) pencereye sürükleyip bırakın. `index.html` deponun kök dizininde olmalıdır.
   - `.nojekyll` gizli bir dosya gibi görünebilir. Dosya Gezgini'nde **Görünüm → Göster → Gizli öğeler** işaretliyse sürüklenebilir. Yüklenmezse sorun değildir, sadece Jekyll işlemesi kapatılamaz ve bu proje için gerekmez.
   - Bir seferde çok dosya yüklenirken tarayıcı sekmesini kapatmayın. Yükleme sınırı: dosya başına 25 MB (en büyük dosyamız 4 MB).
5. **Commit changes** düğmesine basın.
6. Depoda **Settings → Pages** bölümüne gidin. **Build and deployment** altında **Source: Deploy from a branch** seçin. **Branch: main** ve klasör **/ (root)** seçip **Save** deyin.
7. 1-3 dakika bekleyin. Sayfanın üstünde adres görünür:
   `https://<kullanici-adi>.github.io/<depo-adi>/`
8. Adresi açıp bölüm 3'teki kontrol listesini uygulayın.

### Yol B: Komut satırından (`git` ve `gh` kurulu ise)
Bu bilgisayarda `git --version` ve `gh --version` çalışıyor (sürümler rapora yazıldı). `gh auth status` bilerek çalıştırılmadı, oturumun açık olup olmadığı bilinmiyor. Açık değilse önce `gh auth login` gerekir.

```
cd d:\EmreK\yayin
git init -b main
git add .
git commit -m "Future Spark: ilk yayin"
gh repo create <depo-adi> --public --source=. --remote=origin --push
gh api -X POST repos/<kullanici-adi>/<depo-adi>/pages -f "source[branch]=main" -f "source[path]=/"
```

Adreste `<kullanici-adi>` ve `<depo-adi>` yerine kendi değerlerinizi yazın. Son komut Pages'i açar. Çalışmazsa Yol A'daki 6. adımı elle yapın. (Bu komutlar bu oturumda çalıştırılmadı, doğrulanmadı.)

### Güncelleme
`site\` değiştiyse: `python d:\EmreK\test\offline-build.py --yayin`, sonra `yayin\` içindeki değişen dosyaları aynı depoya yeniden yükleyin (Yol A: **Add file → Upload files**; Yol B: `git add .`, `git commit`, `git push`). GitHub Pages önbelleği yaklaşık 10 dakikadır, değişiklik hemen görünmeyebilir.

## 2. Netlify

Gerekenler: ücretsiz bir Netlify hesabı. Hesapsız yükleme geçicidir ve süre sonunda silinebilir, kalıcı kullanım için hesap açın.

### Yol A: Sürükle-bırak (en kolay)
1. app.netlify.com'da oturum açın.
2. **Sites** sayfasında **Add new site → Deploy manually** (ya da netlify.com/drop adresi) seçin.
3. `d:\EmreK\yayin\` klasörünün **kendisini** yükleme kutusuna sürükleyin.
4. Birkaç saniye sonra rastgele bir adres verilir: `https://<rastgele-ad>.netlify.app`.
5. Adresi değiştirmek için **Site configuration → Change site name** ile anlamlı bir ad girin (örnek: `future-spark-atik`).
6. Adresi açıp bölüm 3'teki kontrol listesini uygulayın.

`_headers` dosyası Netlify tarafından kendiliğinden okunur: `model\`, `vendor\` ve `fonts\` dosyaları tarayıcıda 7 gün saklanır, model her açılışta yeniden inmez. (Netlify arayüzü zamanla değişebilir, menü adları farklıysa "Deploy manually" ya da "Drop" ifadesini arayın. Bu adımlar bu oturumda denenmedi.)

### Yol B: Komut satırından (isteğe bağlı)
Node kuruluysa `npx netlify-cli deploy --dir=d:\EmreK\yayin --prod`. İlk kullanımda tarayıcıdan oturum açma ister ve paketi indirir. Bu projede gerekmez, sürükle-bırak yeterlidir. (Denenmedi.)

### Güncelleme
Aynı siteye gidin, **Deploys** sekmesinde yeni `yayin\` klasörünü sürükleyin.

## 3. Yayın sonrası kontrol listesi (ekip yapar)

- [ ] Adres `https://` ile açılıyor ve sekme başlığında **Future Spark** görünüyor.
- [ ] **Başlat** düğmesine basınca model yükleniyor, kamera izni isteniyor, kamera açılıyor, tahmin yazısı değişiyor.
- [ ] Tarayıcıda **F12 → Network** sekmesinde kırmızı (başarısız) istek yok. Tüm istekler yayın adresinden geliyor (başka alan adı yok).
- [ ] Gerçek nesnelerle (su şişesi, zarf, karton kutu, boş arka plan) deneme yapıldı. Bunu otomatik testler yapamaz.
- [ ] **Okul ağında** (ev ağında değil) ve atölyede kullanılacak cihazlarda denendi.
- [ ] Telefon/tablet ile de açıldı (HTTPS adresi olduğu için kamera çalışmalı).
- [ ] Adres `ogretmen-kilavuzu.md` içindeki `[SAYFA ADRESİ]` yerine yazıldı ve kısa bağlantı ya da QR kod hazırlandı.
- [ ] Çevrimdışı yedek (`offline\` klasörü) en az bir USB belleğe kopyalandı ve internetsiz denendi.

## 4. Sık sorunlar

| Sorun | Çözüm |
|---|---|
| Sayfa 404 veriyor (GitHub Pages) | `index.html` deponun kök dizininde olmalı (bir alt klasörün içinde değil). Pages ayarında dal ve `/ (root)` seçili mi bakın. İlk yayın birkaç dakika sürebilir. |
| Sayfa açılıyor ama tasarım bozuk | Klasör yapısı bozulmuş olabilir: `fonts`, `vendor`, `model` klasörleri `index.html` ile aynı yerde olmalı. |
| Kamera açılmıyor | Adres `https://` ile başlıyor mu? Tarayıcıda kamera izni verildi mi? |
| Model yüklenemedi | F12 → Network'te `model/model.json` isteğine bakın (404 ise `model` klasörü yüklenmemiş). |
| Değişiklik görünmüyor | Tarayıcıda Ctrl+F5 yapın. GitHub Pages'te birkaç dakika bekleyin. |

## 5. Güvenlik ve gizlilik notları

- Yalnızca `yayin\` klasörünü yükleyin. `d:\EmreK\` klasörünün tamamını (rapor, materyal, test sonuçları) yüklemeyin.
- Depoya ya da siteye kişisel bilgi (e-posta, telefon, öğrenci adı) koymayın.
- Kamera görüntüsü sayfadan dışarı gönderilmez. Yayın sürümü kendi adresinden model ve kütüphane indirir, üçüncü taraf istek yapmaz.
- Üçüncü taraf dosyaların lisansları `LICENSES.md` ve `licenses\` içindedir ve yayınla birlikte gider (yazı tipleri için SIL OFL 1.1 şartı).
- MobileNet model ağırlıklarının lisansı (Apache-2.0 olarak biliniyor) bu oturumda kaynak sayfadan **doğrulanamadı**; yayımdan önce Kaggle model sayfasından kontrol edin.
