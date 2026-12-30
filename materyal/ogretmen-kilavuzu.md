# Yapay Zekâ Atık Ayrıştırıcı: Eğitmen Kılavuzu

**Future Spark** | Ortaokul atölyesi (11-14 yaş) | Süre: 120 dakika

> Bu kılavuz atölyeyi yürütecek öğretmen ve eğitmenler içindir. Yanında şu dosyalar vardır: `anlatim-notlari.md` (0-20 dk konuşma notları; 83. dk için "Model nasıl öğrenir ve biz ona nasıl öğretiriz?" bölümü de içinde), `ogrenci-deney-kartlari.md` (yazdırılacak deney kartları), `ogrenci-gorevi-esya-ogret.md` (yazdırılacak **Eşya Öğretme Kartı**), `deneme-sonuclari-sablonu.md` (atölyeden önce doldurulacak tablo; eşya öğretme ön denemesi bölüm 8), `sunum-cercevesi.md` (son bölüm), `esya-adi-kurallari.md` (sayfanın ad kontrolü ve eğitmen onay ölçütleri) ve `test/NETLIFY_KURULUM.md` (ortak havuzun kurulumu; kurulumu genellikle ekip yapar). **Eğitmen paneli, yayın sonrası kontrol listesi ve ortak havuz sorun giderme** bu kılavuzun 11., 12. ve 13. bölümlerindedir.

---

## 1. Atölyenin özeti

Öğrenciler kameraya bir atık nesne tutar. Sayfa, Google'ın hazır eğitilmiş **MobileNet** modeliyle nesneye bir ad verir (sayfada **"Model ne gördü?"** bölümünde, örneğin "su şişesi (water bottle)"), bu adı **Plastik / Kâğıt / Cam / Diğer** kutularından birine eşler ve modelin ne kadar emin olduğunu **Güven** yüzdesiyle gösterir. Model, ayarlanan **Emin olma seviyesi**ne ulaşamazsa sayfa "Emin değilim" der.

**Önemli ilkeler:**
- Model bu proje için atık verisiyle eğitilmedi. Atık nesnelerde ne kadar doğru çalıştığı **henüz ölçülmedi**. Atölyenin amacı "yapay zekâ her şeyi bilir" göstermek değil, **"yapay zekâ bazen yanılır; nerede, neden?"** sorusunu araştırmaktır. Yanlış tanıma atölyenin başarısızlığı değil, ana konusudur.
- **Yapay zekâ şekle bakıyor, malzemeye değil.** Cam gazoz şişesi de plastik gazoz şişesi de "gazoz şişesi" olabilir. Sayfa bazı sınıfları malzemeye göre kutuya koyar (gazoz şişesi: Plastik); gerçek malzeme farklıysa yanılır. Bu atölyenin en güçlü öğretim fırsatlarından biridir (Deney 6).
- Öğrenciler modelin kendisini **eğitmez**. Eğitilmiş bir modeli kullanır, davranışını gözlemler ve ayarlarla oynar.
- **Yeni eşya öğretme görevi (83-103. dk):** Öğrenci sayfaya bir eşyanın adını yazar, atık kutusunu seçer, eşyayı kameraya tutup **"Örnek çek"** der. Sayfa, MobileNet'in her kareden çıkardığı sayısal özeti (sayı listesi, "parmak izi") saklar ve yeni karelerle karşılaştırır. MobileNet'in kendisi değişmez; ona **örnek eklenir**. **Fotoğraf saklanmaz ve hiçbir yere gönderilmez; yalnızca sayılar** saklanır. Eşya önce o cihazda çalışır (kayıt **o cihazın tarayıcısındadır**).
- **Ortak havuz ve eğitmen onayı:** Öğrencinin öğrettiği eşyanın **adı, atık kutusu ve sayıları** (ve modelin sürüm bilgisi ile rastgele bir istemci kodu) ortak havuza, yani **Netlify bulutuna eğitmen onayı için gönderilir**. Siz `/ogretmen.html` sayfasında **eğitmen PIN'i** ile girip **onaylarsanız eşya sınıftaki bütün öğrencilerin cihazında görünür** ve herkesin sayfası onu tanır. Onaylamazsanız ya da reddederseniz yalnızca öğrencinin kendi cihazında kalır. Ad kontrolü **yalnızca kurallarla** yapılır (yapay zekâ ya da dış servis yok) ve **tam değildir**; bu yüzden onay şarttır (bölüm 7 ve 11). Ortak havuza ulaşılamazsa eşya yalnızca o cihazda kalır ve sayfa "Ortak kayıt kullanılamıyor" der.
- Görev, "yapay zekâ nasıl öğrenir" dersinin uygulamasıdır: veri seti, örnek çeşitliliği, deneme-yanılma. Öğretilen eşyaları sayfanın ne kadar iyi tanıdığı **ölçülmedi** (bölüm 7).

## 2. Amaç ve kazanımlar

Atölyenin sonunda öğrenci:

| Konu | Kazanım |
|---|---|
| Veri ve sınıflandırma | Bir yapay zekâ modelinin çok sayıda örneğe bakarak öğrendiğini ve yeni bir nesneyi bir gruba (sınıfa) koyduğunu açıklar. |
| Olasılık | "Güven %92" ifadesinin "model buna %92 puan veriyor" anlamına geldiğini, bunun kesin doğru demek olmadığını söyler. |
| Eğer-ise mantığı | "Eğer güven, emin olma seviyesinin altındaysa Emin değilim, değilse modelin gördüğü ada bak" gibi bir kuralı kendi sözleriyle yazar ve **Emin olma seviyesi**ni değiştirince ne olduğunu gözlemler. |
| Yapay zekânın sınırları | Işık, açı, arka plan, kısmi görünürlük ve **malzemenin görünmemesi** gibi nedenlerin sonucu değiştirebileceğini kendi deneyiyle gösterir; bir yanlış tanıma için en az bir olası neden söyler. |
| Yapay zekâya örnek öğretme | Bir yapay zekâya yeni bir şey öğretmenin örnek göstermek olduğunu söyler; örnek sayısının ve çeşitliliğinin (açı, uzaklık, ışık, arka plan) sonucu etkileyip etkilemediğini **kendi gözlemiyle** anlatır; iki benzer eşyanın karışabileceğini gösterir. |
| Bilimsel yöntem | Tahmin yazar, dener, sonucu tabloya kaydeder, nedenini tartışır. |

## 3. Gerekli malzeme

**Teknoloji**
- Grup başına 1 bilgisayar veya tablet (kameralı). Chrome veya Edge önerilir. Safari, Firefox ve tabletler denenmedi: kullanacaksanız önceden deneyin.
- **Önerilen yol: Netlify'da yayınlanan sürüm.** Öğrenci sayfası: **[SAYFA ADRESİ: yayın sonrası buraya yazılacak]**. Eğitmen sayfası: **[SAYFA ADRESİ]/ogretmen.html**. Ortak havuz (eşyaların eğitmen onayından sonra herkese görünmesi) **yalnızca bu yayınlanmış sürümde** çalışır. **Yayın henüz yapılmadı** (`test/NETLIFY_KURULUM.md`). Netlify'a `site\` klasörü yayınlanır; bu sürüm kütüphane ve modeli dış alan adlarından indirir (bölüm 4'teki ağ kontrolü).
- **Yedek: çevrimdışı klasör** (`offline\`). USB ile götürülür, internet gerekmez (adımlar bölüm 8). **Dikkat:** Bu klasör şu an **eşya öğretme ve ortak havuzdan önceki** sürümdür; yenilenmesi ekipte bekliyor (proje planı, bölüm 8). Yenilenmiş olsa bile çevrimdışı klasörde ortak havuz çalışmaz: eşyalar yalnızca o cihazda kalır ve eğitmen onayı yoktur.
- **Kamera kuralı:** Sayfa yalnızca `localhost` ya da `https://` adresinde kamera açabilir. Dosyaya çift tıklayarak ya da IP adresiyle (örn. `http://192.168...`) açmak kamerayı kapatır.
- **Yükleme süresi:** Başlat'a basınca düğme "Hazırlanıyor…" olur. İlk açılışta model yüklenmesi ölçümlerde 13-17 sn (kaynak sürüm), çevrimdışı sürümde 8-9 sn sürdü. Öğrencilere "**10-20 sn bekleyin, Hazırlanıyor yazısı çıkar**" deyin. Sayfayı yenilerseniz (F5) kaynak sürümde model yeniden iner (önbelleğe girmiyor). Yayın sürümünde bunu ölçmedik: ön denemede kontrol edin. **Durdur** sonrası tekrar **Başlat**, sayfa yenilenmediyse hızlıdır (model bellekte kalır; kaynak sürümde yaklaşık yarım sn ölçüldü).
- Projeksiyon veya akıllı tahta (eğitmen gösterimi için).

**Atık nesneler** (her grup için küçük bir kutu; hepsi **temiz, kuru, keskin kenarsız**)
Nesne seçimi `deneme-sonuclari-sablonu.md` ile yapılan ön denemeye göre kesinleşir. Aday liste:

| Grup | Örnekler (sayfada karşılığı olan nesneler) |
|---|---|
| Plastik | su şişesi, gazoz şişesi, plastik poşet, şişe kapağı, ilaç şişesi (boş), sıvı sabun ya da güneş kremi şişesi (boş, temiz) |
| Kâğıt | zarf, karton kutu (süt/kurabiye kutusu), kâğıt havlu, tuvalet kâğıdı rulosu, dergi/çizgi roman. Gazetenin hangi etikete düşeceği belirsiz: ön denemeyle karar verin. |
| Cam (yalnızca eğitmen gösterisi, bkz. güvenlik) | cam şişe, cam bardak, kadeh, parfüm şişesi (boş) |
| Diğer | alüminyum içecek kutusu, ahşap kaşık, kumaş parçası, oyuncak |

**Tartışmalı nesne: tükenmez kalem.** Sayfa tükenmez kalemi **Plastik** sayar ("Bu bir plastik atık!"). Gerçekte kalem karma atıktır (plastik gövde, metal uç, mürekkep). Bunu bir hata değil, tartışma konusu olarak kullanın. Kurşun ya da keçeli kalemin sınıfı yoktur; ne çıkacağı ölçülmedi.

**Modeli şaşırtma adayları** (Deney 8'de ya da gösteride kullanın, "Deney 1 için güvenli nesne" olarak vaat etmeyin): defter, kâğıt bardak, plastik bardak, yoğurt/ayran kabı, tek yaprak kâğıt, konserve/alüminyum kutu, **cam kavanoz**. Bunların çoğunun modelde karşılığı yoktur: örneğin "notebook" sınıfı dizüstü bilgisayardır, sayfada "dizüstü bilgisayar" görünür; cam kavanoz sınıfı da yoktur (modelin sınırı, ne çıktığı ön denemede görülür).

**Diğer**
- Deney kartlarının çıktısı (grup başına 1 takım), kalem.
- Koyu renkli ve düz açık renkli karton/kâğıt (arka plan deneyi için).
- Küçük bir masa lambası veya telefon feneri (ışık deneyi için; **ışık göze tutulmaz**).
- Deney 6 için bir metal matara/termos (su şişesiyle karşılaştırma).
- Atık nesneleri sonda koymak için torba/kutu.

**Eşya öğretme görevi için malzeme kutusu** (grup başına 1 kutu; hepsi **temiz, kuru, keskin kenarsız**)
- 3-4 eşya ve **en az 1 benzer çift** (örneğin plastik bardak + kâğıt bardak). Öneri: defter, karton kutu, süt kutusu (boş, durulanmış), tükenmez kalem, plastik su şişesi, yoğurt/ayran kabı, ahşap kaşık. Tam liste öğrenci kartında (`ogrenci-gorevi-esya-ogret.md`, bölüm 6).
- Konserve kutusu yalnızca **kenarını siz kontrol ettiyseniz**, kenarı keskin değilse.
- **Cam eşya (cam kavanoz, cam bardak) yalnızca eğitmen kutusunda**: bkz. güvenlik. Kimyasal ya da içinde madde olan şişe/kutu, yiyecek artığı, ıslak ya da kirli ambalaj **yok**.
- Boş bir arka plan: düz açık renkli karton ya da boş duvar ("Arka plan örneği çek" için).
- **Her cihazda kamera gerekir.** Öğretilen eşyalar (ve onay durumu rozetleri) o cihazın tarayıcısına kaydedildiği için gruplar görev boyunca **aynı cihazı ve aynı tarayıcıyı** kullanmalı. Onaylanan eşyalar ise ortak havuzdan **bütün cihazlarda** görünür.
- **Eğitmen için ayrı bir cihaz ya da sekme:** Görev sırasında `/ogretmen.html` sayfası açık kalır (bölüm 11). Öğrencilerin görmeyeceği bir ekranda (kendi bilgisayarınız) açın; **eğitmen PIN'ini** ekranda ya da projeksiyonda göstermeyin.

## 4. Atölye öncesi hazırlık kontrol listesi

**Bir hafta önce**
- [ ] Sayfa adresi atölyede kullanılacak okul ağında (ev ağında değil) ve kullanılacak cihazda açılıyor mu? Başlat'a basıp kamera açılıp "Çalışıyor" yazana kadar deneyin. Ekranda **beş kutu** (Plastik, Kâğıt, Cam, Diğer, Toplam) ve "Model ne gördü?" altında Türkçe adlar görünmeli. Yayın ve çevrimdışı klasörler sayfanın **son sürümünden** üretilmiş olmalı; eski sürümde dört kutu ve İngilizce adlar vardır.
- [ ] **Ağ kontrolü.** Okul ağı **Netlify adresine** (`*.netlify.app`; sayfa ve ortak havuz bu adresten gelir) izin vermeli. Netlify'a `site\` (kaynak sürüm) yayınlandığı için **6 alan adının hepsi de açık olmalı**; biri engelliyse model yüklenmez ya da sayfa gecikmeli açılır. (Dış alan adı gerektirmeyen `yayin\` klasörü şu an eşya öğretme ve ortak havuzdan önceki sürümdür; Netlify için hangisinin kullanılacağı ekipte belirsiz, `PROJE_PLANI.md` bölüm 9.)

| Alan adı | Ne için |
|---|---|
| `cdn.jsdelivr.net` | Yapay zekâ kütüphaneleri (TensorFlow.js, MobileNet) |
| `tfhub.dev` | Model adresi (yönlendirir) |
| `www.kaggle.com` | Model adresi (yönlendirme zincirinde) |
| `storage.googleapis.com` | Model dosyalarının asıl indiği yer |
| `fonts.googleapis.com` | Yazı tipleri |
| `fonts.gstatic.com` | Yazı tipleri |

  Yazı tipi alan adları sessizce cevap vermezse sayfanın ilk görüntüsü 20 sn'yi aşabilir (benzetimle ölçüldü).
- [ ] Sınıf bilgisayarlarında kamera izni verilebiliyor mu? Okul yönetimi kamerayı kapatmış olabilir.
- [ ] Chrome/Edge güncel mi?
- [ ] **Çevrimdışı yedek:** `offline\` klasörü USB'de mi? En az eğitmen bilgisayarında açıldı mı (Python kurulu mu, `baslat.bat` çalışıyor mu)? `baslat.bat` ekip testinde çalıştırılmadı: ön denemede kontrol edin.
- [ ] `deneme-sonuclari-sablonu.md` dolduruldu mu? (Nesneleri gerçek kamerayla en az 3'er kez deneyin; **"Birden fazla nesne" uyarısını** ve **cam nesneleri** mutlaka deneyin: uyarı eşiği gerçek kamerayla denenmedi.)
- [ ] Deney kartları ve **Eşya Öğretme Kartı** çıktısı alındı mı?
- [ ] Yayın ve çevrimdışı klasörde **"Yapay zekâya yeni eşya öğret"** bölümü görünüyor mu? (Eski sürümde yoktur.) Her cihazda kamera açılıyor ve **"Örnek çek"** çalışıyor mu?
- [ ] **Ortak havuz ve eğitmen paneli çalışıyor mu?** Bölüm 12'deki **yayın sonrası kontrol listesini** baştan sona uygulayın: `/ogretmen.html` açılıyor, **eğitmen PIN'i** kabul ediliyor, bir deneme eşyası gönderilip onaylanınca öğrenci sayfasında **"Herkesin öğrettikleri"** listesinde görünüyor. **Bu uçtan uca akış ekip tarafından henüz hiç denenmedi.**
- [ ] **Eğitmen PIN'ini** biliyor musunuz? Siteyi kim yayınladıysa ondan alın; PIN'in kendisi bu kılavuzda yazılı değildir. Yanlış girmeyin: 5 yanlışta kilitlenir (bölüm 11).
- [ ] **Netlify ücretsiz plan kredisi:** Aylık 300 kredi sert sınırdır, bitince site duraklatılır (`test/NETLIFY_KURULUM.md`, bölüm 9). Atölye gününden önce siteyi **yeniden yayınlamayın** (her canlı yayın 15 kredi). Kalan krediyi Netlify hesabından kontrol edin.
- [ ] **Eşya öğretme ön denemesi** (`deneme-sonuclari-sablonu.md`, bölüm 8): kendi eşyalarınızı öğretip tanımayı deneyin. **Benzerlik eşiği gerçek kamerayla ayarlanmadı** (bölüm 7). Bir eşyayı öğretip test etmenin **kaç dakika sürdüğünü** not edin: 12 dakikalık görev süresi (bölüm 5) buna göre ayarlanır.
- [ ] Atölyede kullanacağınız **adresi ve tarayıcıyı** ön denemede de kullanın. Öğretilen eşyalar adres ve tarayıcıya bağlıdır (bölüm 7).

**Bir gün önce**
- [ ] Nesneler toplandı, yıkandı, kurutuldu. Grup kutularına bölündü. Cam nesneler ayrı, eğitmen kutusunda.
- [ ] **Eşya öğretme malzeme kutuları** hazır (bölüm 3): grup başına 3-4 eşya ve bir benzer çift. Keskin kenar, kimyasal, yiyecek artığı elendi.
- [ ] (İsteğe bağlı) **Hazır eşya seti** dosyası hazırlandı (`future-spark-esyalar.json`, bölüm 6'daki "Hazır eşya seti dağıtma"). USB'de ya da okul paylaşımında.
- [ ] Yedek plan hazır: internet kesilirse ne yapılacağı belirlendi (bkz. bölüm 8).
- [ ] Sayfa adresi kısa bağlantı olarak tahtaya yazılacak ya da QR koda çevrildi.

**Atölyeden 15 dakika önce**
- [ ] Her cihazda sayfayı açın, kamera iznini verin, bir nesneyle deneyin. İlk Başlat 10-20 sn sürer; atölye başında da aynı beklemeyi plan içinde tutun.
- [ ] Işık yeterli mi? Pencereden arkadan gelen güçlü ışık görüntüyü karartır.
- [ ] Projeksiyonda sayfa görünüyor mu?
- [ ] **Öğrettiklerim** listesi boş mu? Cihaz daha önce kullanıldıysa eski eşyalar kalmış olabilir (**Gelişmiş > Hepsini sil** ya da tek tek **Sil**).
- [ ] **Ortak havuz temiz mi?** `/ogretmen.html` sayfasında deneme eşyaları kaldıysa **Sil** / **Reddet** ya da **Hepsini sıfırla** ile temizleyin (bölüm 11). Böylece atölyede önceki denemelerden kalan eşyalar görünmez.
- [ ] `/ogretmen.html` sayfası kendi cihazınızda **girişli ve açık** (PIN girildi, "Son güncelleme" yazıyor).

**Güvenlik ve hijyen**
- Yalnızca temiz ve kuru atık kullanın. Yiyecek artığı, ıslak veya yağlı ambalaj yok.
- Kenarı kesik konserve, açılmış kutu kapağı, pil, makas, bıçak gibi **keskin ve zararlı nesne yok**. Alüminyum kutu kullanılacaksa kenarları kontrol edin.
- **Cam nesneler (cam şişe, bardak, kadeh, parfüm şişesi, kavanoz):** yalnızca eğitmen elinde ya da yetişkin gözetiminde, boş, temiz, çatlaksız ve kırıksız olanlar. Öğrenciler cam nesneyi elden ele vermez, masa kenarında bırakmaz. İsterseniz cam bölümünü tamamen eğitmen gösterisi olarak yapın. (Cam nesnenin fotoğrafını başka bir ekrandan kameraya göstermek güvenli bir seçenektir; sayfa bunu nasıl tanır, ön denemede kontrol edin.)
- Kamerayı arkadaşlarının yüzüne **izinsiz** tutmayın. Sayfa, kamera görüntüsünü cihazda işler ve başka yere göndermez (ekip testinde kamera verisi taşıyan bir ağ isteği görülmedi, sayfanın altında da yazıyor); sınıf kuralı yine de olsun.
- Atölye sonunda eller yıkanır, nesneler ilgili kutulara (plastik, kâğıt, cam, diğer) bırakılır. Bu da bir "ayrıştırma" etkinliğidir.
- **Eşya öğretme görevinde cam kuralı değişmez:** cam kavanoz ve cam bardak yalnızca eğitmen elinde ya da eğitmen gözetiminde tutulur. Önerilen: kamerada cam eşyayı eğitmen tutar, öğrenci kaydı yapar ve ekrana bakar. Öğrenci tutacaksa yalnızca eğitmen yanındayken. Keskin kenar (konserve kutusu kapağı dahil), kimyasal, yiyecek artığı yok.

**Gizlilik ve sınıf kuralları (eşya öğretme)**
- **Kamera görüntüsü ve fotoğraf hiçbir yere gönderilmez ve saklanmaz** (ekip, ilk sürümde kamera verisi taşıyan bir ağ isteği görmedi; eşya öğretme ve ortak havuz eklendikten sonra bu ağ testi **yeniden yapılmadı**, ama kod fotoğraf göndermez).
- **Ortak havuza giden:** öğrencinin öğrettiği eşyanın **adı, atık kutusu, eşyanın görüntüsünden çıkarılmış sayısal vektörler (parmak izi), modelin sürüm bilgisi** ve tarayıcının ürettiği **rastgele bir istemci kodu**. Öğrenci adı, e-posta, okul bilgisi ya da hesap yoktur. Bunlar **Netlify'ın bulutunda** (ABD merkezli bir hizmet) saklanır. Okul yönetimine ve velilere bunu söylemenizi öneririz (ayrıntı: `test/NETLIFY_KURULUM.md`, bölüm 10).
- **"Arka plan örneği"** ve dosyadan **içe aktarılan** eski örnekler ortak havuza gönderilmez.
- **Eşya adını eğitmen onayladıktan sonra bütün öğrenciler görür.** Atölye başında şu **sınıf kuralını** koyun: "Eşya adı, eşyayı anlatan kibar bir sözcüktür (Cam kavanoz). Kişi adı, telefon, okul bilgisi ya da uygunsuz söz yazmak yasak. Yazdığın adı sınıftaki herkes görecek."
- **Sayfanın ad kontrolü kurallarla çalışır ve tam değildir** (`esya-adi-kurallari.md`). Uygunsuz, kişi adı içeren ya da eşya olmayan bir ad kuraldan geçebilir. **Asıl güvence sizin onayınızdır:** onaylamadığınız eşya başka öğrencilerin ekranında görünmez. Alkolle ilgili adlar sayfada **hiçbir zaman gösterilmez** (ekranda "Uygun olmayan ad" yazar ya da listeye alınmaz).
- Öğrencinin **kendi cihazındaki** listesinde, kuraldan geçen her ad görünür (onayınızdan bağımsız). Eğitmen dolaşırken **Öğrettiklerim** listelerine göz atar. Uygunsuz ad görürse **Sil** ile kaldırtır, kuralı yeniden hatırlatır; ortak havuza gitmişse `/ogretmen.html` sayfasında **Reddet** / **Sil** yapar.
- Ortak ya da okula ait cihazlarda atölye sonunda eşyaları temizleyin (bölüm 10).

## 5. Dakika dakika akış (120 dk)

**Toplam 120 dk korundu.** Eşya öğretme görevi için yeni bir blok (Bölüm 5, **83-103 dk**, 20 dk) eklendi; süre aşağıdaki bölümlerden kısıldı:

| Bölüm | Önceki süre | Yeni süre | Fark |
|---|---|---|---|
| 1. Yapay zekâ nasıl öğrenir? | 0-20 (20) | 0-20 (20) | 0 |
| 2. Sayfayı aç, nesneleri dene | 20-40 (20) | 20-40 (20) | 0 |
| 3. Modeli şaşırtma deneyleri | 40-70 (30) | 40-65 (25) | -5 |
| 4. "Eğer-ise" kuralı | 70-100 (30, son 5 dk sunum hazırlığı dahil) | 65-83 (18) | -12 (5'i sunum hazırlığı, Bölüm 5'e taşındı) |
| **5. Yapay zekâya yeni eşya öğretme (yeni)** | yok | **83-103 (20)** | +20 |
| 6. Sunum ve tartışma | 100-120 (20) | 103-120 (17) | -3 |

**Gerekçe:**
- Eşya öğretme, "yapay zekâ nasıl öğrenir" dersinin uygulamasıdır. Öğrenci önce modelin sınırlarını deneylerle bulur (cam kavanozu bilmemesi, defterin "dizüstü bilgisayar" çıkması), sonra bu sınırı kendisi kapatmayı dener. Bu yüzden deneylerden **sonra**, sunumdan **önce** gelir. Gruplar sunumda doğrudan bu görevin bulgularını anlatır.
- En çok **koddaki "eğer-ise" gösterisi** kısıldı: öğrenci cihazında dosya değiştirmediği için eğitmen gösterisine indirilebilir. **Emin olma seviyesi deneyi** korundu (öğrencinin kendi yaptığı kısım).
- Deney süreleri 1'er dakika kısıldı, **önceliklendirme** (Işık, Yarım nesne, Şekil mi malzeme mi?) korundu.
- **Bu sürelerin hiçbiri atölyede denenmedi.** Ön denemede ölçün (bölüm 4). Yetmezse: Eşya öğretmeyi **15 dk'ya** (2 eşya), Deney 7'yi eğitmen gösterisine indirin.

### Bölüm 1: 0-20 dk, Yapay zekâ nasıl öğrenir?

Ayrıntılı konuşma notları: `anlatim-notlari.md`.

| Zaman | Ne yapılır |
|---|---|
| 0-2 | Karşılama, Future Spark tanıtımı, günün sorusu: "Bir makine çöpün plastik mi kâğıt mı olduğunu nasıl anlar?" |
| 2-8 | Etkinlik 1: "Yapay zekâ olan sen" (kartlarla sınıflandırma) |
| 8-13 | Etkinlik 2: "Kaç eminsin?" (olasılık) |
| 13-16 | Etkinlik 3: "Hiçbiri" tuzağı, "model hazır eğitilmiş, biz kullanıyoruz" ve 30 sn'lik "Şekil mi, malzeme mi?" sorusu |
| 16-20 | Etkinlik 4: "Eğer-ise" hareket oyunu, yanlılık notu, geçiş |

**Bitirme ölçütü:** Öğrenciler "veri", "sınıflandırma", "güven" sözcüklerini duydu ve bir örnek verebiliyor.
**Zaman yetmezse:** Etkinlik 3'ü kısaltın, Etkinlik 4'ü yalnızca eğitmen gösterisi olarak yapın. Etkinlik 1 ve 2'yi atlamayın.

### Bölüm 2: 20-40 dk, Sayfayı aç, kamerayı tanıt, nesneleri dene

| Zaman | Ne yapılır |
|---|---|
| 20-24 | Gruplar kurulur, roller dağıtılır (bölüm 6). Sayfa açılır, **Başlat**'a basılır. Düğme "Hazırlanıyor…" olur: **10-20 sn bekleyin.** Tarayıcı kamera iznini sorar, "İzin ver". Sorunu olan gruba eğitmen yardım eder. |
| 24-28 | **Ekran turu** (projeksiyonda), sayfadaki adlarla: canlı **kamera** ve altındaki ipucu "Kameraya aynı anda **tek nesne** göster"; **"Yapay zekâ ne diyor?"** bölümü (büyük tahmin yazısı ve renkli kutu: Plastik sarı, Kâğıt mavi, **Cam yeşil**, Diğer gri, Emin değilim mor kesik çizgili); **Güven** yüzdesi ve çubuk; **"Model ne gördü?"** ("En yüksek tahmin" ve ilk üç tahmin); **"Atık kutuları"** (sayaçlar: Plastik, Kâğıt, Cam, Diğer, Toplam); **"Emin olma seviyesi"** kaydırıcısı (başlangıç %50); düğmeler **Başlat / Durdur** ve **Sayaçları sıfırla**. Bir nesneyle gösterin. Önce sorun: "Sence ne diyecek?" |
| 28-38 | **Deney 1: Tanıt.** Gruplar nesneleri sırayla kameraya tutar, **önce tahmin yazar**, sonra tabloyu doldurur. |
| 38-40 | Ortak: "Hangi nesne seni şaşırttı?" Tahtaya 2-3 örnek yazılır. |

**Söylenecekler:**
- "'Model ne gördü?' bölümünde nesnenin adı Türkçe yazılır, parantez içinde modelin kendi İngilizce adı olur (örn. 'su şişesi (water bottle)'). Bazı sınıflarda yalnız Türkçe ad görünür. Biz bu adı Plastik, Kâğıt, Cam ya da Diğer kutusuna eşleyen bir kural ekledik."
- "Atık kutularındaki sayılar, sayfanın **kararını** sayar; gerçek doğruluğu değil. Karar yanlışsa sayaç da yanlış sayar. Kartta 'Doğru muydu?' sütununu siz dolduracaksınız."
- "Nesneyi kameraya yaklaşık 1-2 saniye sabit tutun; sayaç hemen artmaz. Kameraya **aynı anda tek nesne** gösterin."
- "'Diğer' = 'bu atık türü tanımlı değil'. Atık değil demek değildir."
- "Sayfada **'Yapay zekâya yeni eşya öğret'** diye bir bölüm de görüyorsunuz. Ona **83. dakikada** geleceğiz. Şimdi dokunmayın." (Merak eden öğrenci öğretmeye başlarsa kaydı silmek için **Sil** yeterlidir.)

**Bitirme ölçütü:** Her grup en az 4 nesneyi denedi ve tablosunda en az 4 satır var.
**Zaman yetmezse:** Deney 1'de nesne sayısını 4'e indirin.

### Bölüm 3: 40-65 dk, Modeli şaşırtma deneyleri

| Zaman | Ne yapılır |
|---|---|
| 40-42 | Kural: her deneyde **önce tahmin**, sonra deney. "Yanıldıysak ne mutlu bize, çünkü nedenini araştıracağız." Zaman kısa: her deneyde tablonun 3 satırı yeterli. |
| 42-46 | **Deney 2: Işık** (normal, loş, parlak, arkadan ışık) |
| 46-49 | **Deney 3: Açı** (önden, yandan, üstten, uzak, yakın) |
| 49-52 | **Deney 4: Arka plan** (düz, karışık, renkli, elde/elsiz) |
| 52-55 | **Deney 5: Yarım nesne** (tam, yarısı kapalı, sadece bir parçası) |
| 55-60 | **Deney 6: Şekil mi, malzeme mi?** (plastik şişe ve metal matara; eğitmen gösterisi: cam gazoz şişesi, cam kavanoz) |
| 60-64 | **Deney 7: İki nesne** ("İki nesneyi birden tut, ne oluyor?") |
| 64-65 | Her grup "en şaşırtıcı sonucumuz" satırını işaretler. |

**Hızlı biten gruplar:** **Deney 8: Yapay zekâyı kandır** (isteğe bağlı görev; modeli şaşırtma adayı nesneler burada kullanılır). Modelin **tanımadığı** bir nesne bulan grup (örneğin cam kavanoz) bunu not eder: 83. dakikada ona öğretecek.

**Deney 6 (eğitmen notu):** Öğrencilerin tahmini "plastik" olsa da, model **şekle** bakar. Sayfa gazoz şişesini Plastik sayar; cam gazoz şişesine de Plastik diyebilir. Cam şişe ya da bardak şekillerinde **Cam** (yeşil) çıkabilir. Hangi şişenin hangi kutuyu verdiği ölçülmedi: ön denemede görün, sonucu öğrencilere söylemeyin. Metal matara için de "su şişesi" çıkabilir ve sayfa Plastik der (ön denemede kontrol edin). Cam kavanoz ImageNet'te yoktur: ne çıktığı ön denemede görülür, "modelin sınırı" olarak anlatın. Cam yoksa ya da güvenlik nedeniyle gösterilmeyecekse deney yalnızca plastik şişe ve metal matarayla yapılır.

**Deney 7 (eğitmen notu):** Sayfa, ilk üç tahmininde **iki farklı atık türü** (Plastik, Kâğıt, Cam) yeterince güvenle görünürse "Birden fazla nesne görmüş olabilirim. Birini göster." der, kutu "Emin değilim" görünümüne döner ve **sayaç artmaz**. Yeterli güven eşiği kodda %15'tir ve **gerçek kamerayla denenmedi**: **ön denemede kontrol edin** (iki nesnede hiç çıkmıyor mu, tek nesnede sık çıkıyor mu?). İki nesne aynı türdense (iki plastik şişe) ya da biri Diğer'e düşüyorsa uyarı çıkmayabilir. Bu da bir bulgudur.

**Bitirme ölçütü:** Her grup en az 3 deneyi tamamladı ve kartlarında en az bir "neden olabilir?" cevabı var.
**Zaman yetmezse:** Işık (Deney 2), Yarım nesne (Deney 5) ve Şekil mi, malzeme mi? (Deney 6) öncelikli. Açı ve arka planı 1-2 satırla geçin. Alternatif: **bölüşme**: her grup 3 deney yapar, sunumda diğer deneylerin sonucunu dinler. (Süreler önceki sürümden kısaldığı için **bölüşme önerilir**.)

**Olabilecek gözlemler (garanti değil, grupların bulduğunu yönlendirmeyin):** Sonuçlar ışığa, açıya veya arka plana göre değişebilir; model kısmi nesnede farklı bir ad verebilir; Güven yüzdesi nesne hareket ederken oynayabilir; malzeme farklı olsa da şekil benzerse aynı kutu çıkabilir. Hangisinin ne zaman olduğu ön denemeyle ve atölyede gözlemle görülür.

### Bölüm 4: 65-83 dk, "Eğer-ise" kuralını inceleme ve küçük değişiklikler

| Zaman | Ne yapılır |
|---|---|
| 65-69 | **Kuralı kâğıda döküyoruz.** Tahtaya sade bir kural yazın (aşağıda). Öğrenciler "Bu kuralı sen nasıl değiştirirdin?" diye düşünür. |
| 69-77 | **Emin olma seviyesi deneyi.** Aynı nesne, seviye düşük / başlangıç (%50) / yüksek. Ne oluyor? "Emin değilim" ne zaman çok çıkıyor? Yanlış tanıma ne zaman geçiyor? Sonuç tabloya yazılır. Bu deneyi öğrenciler kendi cihazlarında kaydırıcıyla yapar (dosya değiştirmeden). |
| 77-83 | **Kuralın koddaki yeri (eğitmen gösterisi, kısa).** Eğitmen, kuralı projeksiyonda gösterir (aşağıdaki tablo). Öğrenci önerisi: "Mesaj şöyle olsun" ya da "Bu ad başka kutuya gitsin". Değişiklik **yalnızca eğitmenin yerel kopyasında** yapılır; öğrenciler kendi cihazlarında dosya değiştirmez. Sayfa yenileme gerektiren gösteriyi (aşağıdaki "labels.js" örneği) bu sürede **yapmayın**, yalnızca konsol gösterisiyle yetinin. |

**Tahtaya yazılacak kural (örnek):**
```
EĞER Güven, Emin olma seviyesinden küçükse  ->  "Emin değilim"
DEĞİLSE EĞER model ne gördü plastik listesindeyse  ->  PLASTİK (sarı)
DEĞİLSE EĞER ... kâğıt listesindeyse               ->  KÂĞIT (mavi)
DEĞİLSE EĞER ... cam listesindeyse                 ->  CAM (yeşil)
DEĞİLSE                                            ->  DİĞER (gri): "Bu atık türü tanımlı değil"

EK KURAL: İlk üç tahminde iki farklı atık türü varsa  ->  "Birden fazla nesne görmüş olabilirim" (sayaç artmaz)
SAYAÇ:    Aynı sonuç art arda 4 tahmin sürerse  ->  Atık kutusu 1 artar
```
**83. dakikada eklenecek kural (eşya öğretildikten sonra):** Bu zincirin **en başına**: "Kamerada, öğretilmiş bir eşyaya yeterince benzeyen bir şey varsa -> öğretilen adı ve kutuyu söyle." Öğretilen eşyalar için ayrı bir benzerlik eşiği kullanılır; **Emin olma seviyesi** kaydırıcısı onları etkilemeyebilir (ön denemede kontrol edin). Öğretilen eşya, "Arka plan" örneğiyle daha çok benziyorsa bu kural işlemez, sayfa her zamanki MobileNet kuralına döner.
Emin olma seviyesi kaydırıcısı %10-%95 arasındadır, başlangıç **%50**. Aynı nesne bir listeyle eşleşmezse "Diğer" gösterilir: bu "atık değil" demek değil, "bu adı plastik, kâğıt ya da cam listesine koymadık" demektir. Bunu mutlaka vurgulayın.

**Kuralı nerede göstereceksiniz (eğitmen için):**

| Ne | Dosya | Ekranda/konsolda nerede görünür |
|---|---|---|
| "Eğer-ise" mesajı: kural katmanı (`kuralUygula`, "KURAL KATMANI" bölümü) | `app.js` | **Yalnızca tarayıcı konsolunda** (F12, Console sekmesi): bir atık sayıldığında "[Future Spark] Bu bir plastik atık! Sarı kutuya at." gibi bir satır. **Ekran değişmez.** |
| Ekrandaki yazılar ("Bu bir plastik atık!", "Emin değilim, nesneyi biraz yaklaştır") | `index.html` (`KATEGORILER`) | Ekranda, "Yapay zekâ ne diyor?" bölümünde |
| Hangi model adı hangi kutuya gider (Plastik / Kâğıt / Cam listeleri) | `labels.js` | Kutu rengi ve Atık kutuları sayacı. Listede olmayan her ad Diğer olur. |

- `kuralUygula`'daki mesajı değiştirmek **ekrandaki yazıyı değiştirmez**; yalnızca konsol satırını değiştirir. Ekrandaki yazıyı değiştirmek için `index.html` gerekir. Bunu karıştırmayın.
- İyi bir gösteri: `labels.js`'ten "ballpoint" (tükenmez kalem) satırını silip kalemin Plastik'ten Diğer'e geçmesini göstermek, ardından "Kalem gerçekten Diğer mi? Plastik mi? Karma mı?" diye tartışmak.
- Dosyayı kaydettikten sonra sayfayı yenilemek (F5) gerekir; model yeniden iner, **10-20 sn** bekleyin. Bu yüzden değişikliği öncesinde hazırlayın ya da yalnızca konsol gösterisiyle yetinin.
- Dosya değişikliği için internetteki yayın adresi değil, eğitmenin yerel kopyası (çevrimdışı klasör ve `localhost`, bölüm 8) kullanılır.

**Bitirme ölçütü:** Her grup, Emin olma seviyesini değiştirince ne olduğunu bir cümleyle yazdı.
**Zaman yetmezse:** Kuralın koddaki yerini gösterme kısmını (77-83) kısaltın veya atlayın. Emin olma seviyesi deneyi ve kâğıt üzerindeki kural yeterlidir.

### Bölüm 5: 83-103 dk, Yapay zekâya yeni eşya öğretme

Öğrenci kartı: `ogrenci-gorevi-esya-ogret.md` (**Eşya Öğretme Kartı**). Konuşma notu: `anlatim-notlari.md`, "Model nasıl öğrenir ve biz ona nasıl öğretiriz?"

| Zaman | Ne yapılır |
|---|---|
| 83-86 | **Panel turu ve gösterim (projeksiyonda).** 2 dk konuşma (anlatim-notlari). Sonra eğitmen bir eşyayı **önce öğretmeden** gösterir ("sayfa ne diyor?"), sonra **"1. Eşyanın adı"**, **"2. Hangi atık kutusuna girer?"**, **"3. Eşyayı kameraya tut"** ve **"Örnek çek"** ile öğretir, yeniden gösterir ve **"Öğrettiğin eşya: …"** satırına bakar. Sınıf kuralı: eşya adı kibar olur (bölüm 4). |
| 86-98 | **Gruplar kartla çalışır.** Eşyalarını alır, roller dağıtılır (aşağıda). Hedef: **3 eşya**, her biri en az 2 "Örnek çek" ve test. Eğitmen dolaşır, her gruba iki soru sorar: "Kaç örnek çektiniz, hangi açılardan?" ve "Tanımadı mı? Sence neden?" Cevabı vermeyin. **Aynı sırada** `/ogretmen.html` sayfasını (kendi cihazınızda) açık tutun: gelen eşyalara göz atın, uygun olanları **Onayla** (bölüm 11). **92. dk ara kontrol:** her grup en az 1-2 eşya öğretmiş olmalı; bekleyen eşyaları onaylayın. |
| 98-103 | **"Ne gördüm?" tablosu** tamamlanır, düşünme soruları yanıtlanır, kartın **Sunuma hazırlık** bölümü doldurulur. Hızlı biten grup **Meydan okuma**'yı yapar. Son bekleyen eşyaları onaylayın ya da reddedin; öğrenciler **"Herkesin öğrettikleri"** listesine bakıp başka grupların eşyalarını kendi cihazlarında deneyebilir. |

**Roller:** Kart dört rol kullanır; yeni rol dağıtmanıza gerek yok: Kamera tutan = Kameracı, Yazıcı = Kayıtçı, Test eden = Tahmin sorumlusu, Sunan = Sözcü. Üç kişilik grupta iki rol birleşir.

**Eğitmen notları:**
- **Süre gerçekçi mi?** Bir eşya için adı yazma + kutu seçme + iki "Örnek çek" (her biri yaklaşık 3 sn) + kısa test yaklaşık 3 dakika olabilir; bu **ölçülmedi**. Ön denemede kendi sürenizi görün (şablon bölüm 8). Yetmezse hedefi 2 eşyaya indirin.
- **Kategori tartışmalıdır.** Tükenmez kalem, süt kutusu, kâğıt bardak gibi eşyalar için iki grup farklı kutu seçebilir. Doğru cevabı siz vermeyin: bu da bir bulgudur (sunumda sorun).
- **Sayaç:** Atık kutularındaki sayaç, öğretilen kategoriyle de çalışır. Çekim sırasındaki karelerin sayaca eklenmemesi beklenir (ön denemede kontrol edin).
- **Yanlış öğretme:** Öğrenci yanlış ad ya da kutu öğrettiyse sayfa yanlışı güvenle tekrar eder. Bu iyi bir ders: "Çöp girerse çöp çıkar." **Sil** ile düzeltilir.
- **Sınırlar:** Sözleşmeye göre en fazla **30 eşya** ve eşya başına **60 örnek** kaydedilir (yaklaşık 12 örnek/çekim, yani bir eşya için en çok yaklaşık 5 çekim). Sayfanın son sürümünde kontrol edin.
- **Ortak cihaz:** Gruplar görev boyunca aynı cihazda kalsın. Bir eşya, siz **onaylayana kadar** başka cihazda görünmez; onaylayınca öğrenci sayfaları onu yaklaşık **10 saniyede bir** yapılan kontrolle alır (bu süre ölçülmedi; sayfa arka sekmedeyse kontrol durur).
- **Onay yükü:** 6 grup x 3 eşya = yaklaşık 18 eşya gelebilir. Her kartta ad, kutu, örnek sayısı ve ad kuralı sonucu görünür. **Sarı uyarısı olmayanları** toplu onaylayabilirsiniz, uyarılı olanlara tek tek bakın (bölüm 11). Her eşyayı onaylamak zorunda değilsiniz: reddedilen eşya öğrencide **"Reddedildi"** rozeti alır ve o öğrencide çalışmaya devam eder. Nedenini öğrenciye **sözlü** söyleyin; sayfa söylemez.
- **Aynı ad:** Bir öğrencinin eşyasının adı ortak bir eşyayla aynıysa sayfa **öğrencinin kendi eşyasını** kullanır. İki grup aynı ad ve kutuyla eşya gönderirse onayda örnekleri **birleşir** (tek eşya olur).
- **Havuz sınırı:** Ortak havuzda en çok **60** onaylı eşya olur; dolarsa yeni onay verilemez (önce gereksiz birini **Sil**).

**Bitirme ölçütü:** Her grupta en az 3 eşya, her biri için test sonucu ve "Ne gördüm?" tablosunda en az bir yanılma + olası neden.
**Zaman yetmezse:** Hedefi 2 eşyaya indirin, **Arka plan örneği** adımını eğitmen gösterisi yapın, Meydan okuma'yı atlayın. Düşünme sorularını sunum tartışmasına bırakın.

### Bölüm 6: 103-120 dk, Sunum ve tartışma

Ayrıntı: `sunum-cercevesi.md`.

| Zaman | Ne yapılır |
|---|---|
| 103-113 | Her grup **1,5 dk**: ne öğrettik (kaç örnekle), nerede yanıldı, neden, ne öğrendik. (6 grup için 9 dk + geçiş. 4 grup ya da daha azsa 2 dk.) |
| 113-117 | Ortak tartışma (2 soru). |
| 117-120 | Katılım formu, nesneleri kutulara bırakma, kapanış. |

**Zaman yetmezse:** Her gruba 1 dk. Tartışmada tek soru. Form çıkış bileti olarak tek soruya inebilir.

## 6. Sınıf yönetimi

- **Gruplar:** 3-4 kişilik. 24 öğrenci için 6 grup, grup başına 1 cihaz.
- **Roller** (her deneyde dönüşümlü olsun):

| Rol | Görevi |
|---|---|
| Kameracı | Nesneyi kameraya tutar (aynı anda tek nesne). |
| Tahmin sorumlusu | "Yapay zekâ ne diyecek?" sorusunu sorar, grubun tahminini yazdırır. |
| Kayıtçı | Tabloyu doldurur ("Model ne gördü?", kutu, Güven %). |
| Sözcü | Gruba sorulduğunda sonucu söyler, sunumda konuşur. |

- **Kural:** "Önce tahmin, sonra deney." Tahmin yazılmadan nesne kameraya girmez.
- **Yanıt verme hakkı:** "Model yanıldı" demek serbest. "Model kötü" yerine "model neden böyle düşünmüş olabilir?" sorusunu teşvik edin.
- **Ses düzeni:** Gruplar arası dolaşırken her gruba "Ne gördün? Neden olabilir?" diye iki soru sorun. Cevabı siz vermeyin.
- **Hızlı biten grup:** Deney 8'e geçer. **Yavaş grup:** Deney 1'de kalır, eğitmen yanına gelir.
- **Cihaz paylaşımı:** Cihaz yetmiyorsa grup büyütülür. Kamerayı tutan öğrencilere sırayla söz verin.
- **Sayfa yenileme yasağı:** "Takılırsa F5'e basma, önce bana sor." Kaynak sürümde yenileme modeli yeniden indirir (10-20 sn) ve sayaçları sıfırlar. Öğretilen eşyaların yenilemeden sonra **listede kalması** beklenir (tarayıcıya kaydedilir); ön denemede kontrol edin.
- **Eşya adı kuralı:** Eşya adı eşyayı anlatan kibar bir sözcüktür. Kişi adı, telefon, uygunsuz söz yazılmaz (bölüm 4).
- **Eşya öğretme rolleri:** Kameracı = Kamera tutan, Kayıtçı = Yazıcı, Tahmin sorumlusu = Test eden, Sözcü = Sunan. Her eşyada roller değişsin.

### Hazır eşya seti dağıtma (isteğe bağlı)

Eğitmen kendi cihazında eşya öğretip bunu öğrenci cihazlarına dağıtabilir. **Öğrencilerin kendi öğretmesi görevin amacıdır**; hazır seti görevin yerine değil, şunlar için kullanın: (a) yedek (cihazı bozulan gruba hızlı başlangıç), (b) "bizim setimiz ile eğitmenin seti" karşılaştırması, (c) meydan okuma.

> **Not:** Ortak havuz çalışıyorsa bunun için dosya taşımak çoğu zaman gerekmez. Kendi cihazınızda öğrettiğiniz eşya da eğitmen onayına gider; `/ogretmen.html` sayfasında kendiniz **Onayla**yınca bütün öğrencilerin cihazında **"Herkesin öğrettikleri"** listesinde görünür. Aşağıdaki dosya yolu, ortak havuz kullanılamıyorsa (internet yok, çevrimdışı klasör) işe yarar. Dosyadan **içe aktarılan** eşyalar ortak havuza gönderilmez, yalnızca o cihazda kalır.

1. Eğitmen cihazında eşyaları öğretir, **Gelişmiş > Dışa aktar**'a basar. Dosya adı `future-spark-esyalar.json`.
2. Dosyayı USB ya da okul paylaşımıyla cihazlara taşıyın. (Yalnızca kendi hazırladığınız dosyayı kullanın, bilinmeyen kaynaktan gelen dosyayı açmayın.)
3. Öğrenci cihazında **Gelişmiş > İçe aktar**'a basıp dosyayı seçer. Eşyalar öğrencinin kendi eşyalarına **eklenir** (birleştirilir).
4. **Sınırlar:** Dosya uyumsuz model sürümünden ya da geçersizse sayfa **reddeder** (bölüm 8). Başka kamerayla ve başka ışıkta çekilmiş örnekler öğrencinin cihazında **daha zayıf çalışabilir**: ön denemede bir öğrenci cihazında deneyin.
5. Dosyada eşya **adları** vardır; paylaşmadan önce adlara bakın.

## 7. Dürüstlük notu (eğitmen için)

- "Bu model plastik şişeyi her zaman bulur" gibi sözler söylemeyin; ölçülmedi.
- Öğrenci "Neden hep böyle yanlış?" derse: "Bu model atık için değil, 1000 genel nesne sınıfı için hazırlanmış. Biz sadece adları kutulara eşledik. Atık için ayrıca eğitilseydi sonuç değişebilirdi." (Bu bir açıklamadır, kesin başarı iddiası değildir.)
- Güven yüzdesi, modelin kendi puanıdır. "Kesin doğru" anlamına gelmez; model %90 emin olup yanılabilir.
- **Model malzemeyi göremez, şekle bakar.** "Cam" kutusu da şekil tahminidir: cam kavanoz sınıfı yoktur, cam gazoz şişesi Plastik çıkabilir.
- **Atık kutularındaki sayaç modelin kararını sayar, gerçek doğruluğu değil.** "Toplam" da Diğer kararlarını içerir.
- Tükenmez kalem gibi karma atıkların tek kutuya girmediğini, sayfanın bunu bilmediğini açıkça söyleyin.

### Dürüst sınırlar: eşya öğretme

- **Tanıma doğruluğu ölçülmedi.** "Öğrettiğiniz eşyayı kesin tanır", "yüzde şu kadar doğru" gibi sözler söylemeyin. Örnek sayısı arttıkça tanımanın düzeleceği de **ölçülmedi**: öğrenciler bunu kendi gözlemleriyle sınar, "her zaman düzelir" demeyin.
- **Benzerlik eşiği gerçek kamerayla ayarlanmadı.** Sayfa, öğretilen eşya için ayrı bir benzerlik eşiği ve "ikinci eşyayla fark" eşiği kullanır (kodda `ogret.js` dosyasının başında; varsayılanlar 0,80 ve 0,03). Bunlar yalnızca sahte kamerayla mekanik olarak denendi. **Ön denemede kendi eşyalarınızla kontrol edin:**
  - Öğretilen eşyayı hiç tanımıyorsa eşik fazla yüksek olabilir.
  - Boş arka planda ya da başka eşyada öğretilen adı söylüyorsa eşik fazla düşük olabilir.
  - Sonucu şablon bölüm 8'e yazın ve ekibe bildirin. Öğrenci cihazlarında dosya değiştirmeyin.
- **Işık, arka plan ve uzaklık değişince tanıma düşebilir.** Eşya bir ışıkta öğretilip başka ışıkta gösterilirse sayfa tanımayabilir. Bu bir hata değil, görevin öğrettiği şeydir (örnek çeşitliliği).
- **İki benzer eşya karışabilir.** İki eşyanın örnekleri birbirine çok yakınsa sayfa hiçbirini söylemeyebilir (MobileNet'in eski tahminine döner) ya da yanlış olanı söyleyebilir.
- **Arka plan örneği iki yönlüdür.** Yanlış alarmı azaltabilir; ama eşyanın örnekleri arka plana benziyorsa eşyayı da bastırabilir. Ön denemede kontrol edin.
- **Yanlış öğretilirse yanlışı tekrar eder.** Sayfa, öğrencinin verdiği ad ve kutuya güvenir; doğru olup olmadığını bilmez.
- **Yapay zekâ "anlamıyor".** Sayfa, bir kareyi daha önce kaydedilmiş sayılarla **benzetiyor**. Eşyanın ne işe yaradığını ya da malzemesini bilmez. Bu konu sunumda tartışma sorusudur.
- **Kendi eşyalar tarayıcıya bağlıdır.** Aynı cihazda bile farklı adres (yayın adresi ile `localhost`), farklı port (`localhost:8000` ile `localhost:8001`), farklı tarayıcı, farklı kullanıcı profili ya da gizli pencere ayrı depolama kullanır; öğrencinin kendi öğrettikleri ve onay durumu rozetleri görünmez. Tarayıcı verisi (site verileri, geçmiş) silinirse bunlar da gider. Bu, web tarayıcılarının genel davranışıdır; sayfanın son sürümünde ön denemede doğrulayın. **Önemli kayıtları "Dışa aktar" ile dosyaya alın.** (Eğitmenin onayladığı ortak eşyalar sunucuda durur; tarayıcı verisinin silinmesinden etkilenmez.)
- **Ortak havuz ve onay akışı gerçek hizmetle denenmedi.** Sunucu kodu, Netlify'ın veri deposu (Netlify Blobs) ile **hiç denenmedi**; yalnızca sahte bir depoyla denendi. Yayın sonrası kontrol listesi (bölüm 12) bu yüzden zorunludur.
- **Ad kontrolü tam değildir.** Kurallar uygunsuz sözcükleri ve kişisel bilgiyi engellemeye çalışır, ama hiçbir kural listesi her yolu kapatamaz: yazım hileleri, lakaplar, kişi adları ve "eşya olmayan" adlar geçebilir (`esya-adi-kurallari.md`, "Sistemin kontrol edemedikleri"). **Eğitmen onayı bu yüzden şarttır.** Kural testlerindeki başarı oranları ekibin kendi örnekleriyle ölçüldü; gerçek öğrenci yaratıcılığı bunun dışında kalabilir.
- **Kategori doğruluğu denetlenmez.** Öğrenci "Cam kavanoz"u Plastik seçse bile sayfa yalnızca basit bir sarı uyarı verebilir. Seçilen atık kutusunun doğru olup olmadığına **siz** onay sırasında bakın.
- **Ortak eşya tanıması da ölçülmedi.** Başka bir öğrencinin, başka kameradan ve ışıkta çektiği örneklerin sizin öğrencinizin cihazında ne kadar işe yaradığı bilinmiyor. Ön denemede iki farklı cihazla deneyin.

## 8. Sık sorunlar ve çözümleri

| Ekranda ne yazıyor / ne oluyor | Olası neden | Çözüm |
|---|---|---|
| **"Kameraya izin verilmedi"** | Tarayıcı izni reddedildi | Adres çubuğundaki kamera simgesine tıklayıp "İzin ver" yapın, sayfayı yenileyin (F5), Başlat'a basın. |
| **"Kamera bulunamadı"** | Cihazda kamera yok, takılı değil ya da çalışırken çıkarıldı | Kamerayı kontrol edip **Tekrar dene**'ye basın. Olmazsa başka cihaz verin. |
| **"Kamera şu an kullanılamıyor"** | Kamerayı başka uygulama ya da sekme kullanıyor (görüntülü görüşme vb.) | Onu kapatın, **Tekrar dene**. |
| **"Bu adreste kamera açılamıyor"** | Sayfa dosyaya çift tıklanarak ya da IP adresiyle (`http://192.168...`) açılmış. Kamera yalnızca `localhost` ve `https://` adreslerinde çalışır. | Yayın adresini (https) kullanın ya da çevrimdışı klasörü `http://localhost:8000/index.html` ile açın. Bu hata model indirilmeden hemen çıkar. |
| **"Yapay zekâ modeli yüklenemedi"** | İnternet yok ya da okul ağı gerekli bir alan adını engelliyor (kaynak sürümde 6 alan adı, bölüm 4) | **Tekrar dene**. Olmazsa başka ağ (telefon paylaşımı) ya da çevrimdışı klasör. Atölyeden önce okul ağında denendiyse beklenmez. |
| "Hazırlanıyor…" uzun sürüyor | Model iniyor | İlk açılışta **10-20 sn** normal. Bu sürede "Etkinlik 2" gibi kâğıt-kalem işi yapın. **Sayfayı yenilemeyin**, yenilemek işi baştan başlatır. |
| Kamera hatası 10-20 sn sonra geliyor | Kamera izni ya da kamera yokken model yine önce iner, hata sonra çıkar | Bekleyin; sorun kamerada, internette değil. |
| **"Beklenmeyen bir sorun oldu"** ya da **"Uygulama yüklenemedi"** | Dosyalar eksik yüklenmiş, ağ kesintisi, tarayıcı sorunu | F5, olmazsa başka tarayıcı/cihaz. |
| Tahminler duruyor | Başka sekmeye geçildi (sekme gizliyken tahmin durur) | Sayfanın sekmesine dönün, devam eder. |
| **"Emin değilim, nesneyi biraz yaklaştır"** çok çıkıyor | Emin olma seviyesi yüksek, nesne uzak/küçük, ışık zayıf, görüntü bulanık | Nesneyi yaklaştırın, ışığı artırın, seviyeyi biraz düşürün. Bu da bir deneydir: seviye düşünce ne değişiyor? |
| **"Birden fazla nesne görmüş olabilirim. Birini göster."** | İlk üç tahminde iki farklı atık türü var: kamerada iki nesne olabilir, ya da tek nesne iki türe benziyor | Tek nesne tutun, arkada başka nesne bırakmayın. Tek nesnede sık çıkıyorsa not alın (uyarı eşiği gerçek kamerayla denenmedi, şablon bölüm 5'e yazın). |
| "Bu atık türü tanımlı değil" (Diğer) çok çıkıyor | Model nesneyi tanımıyor ya da adı listede yok | Hata değil, bulgu. Diğer = "listede yok", "atık değil" demek değildir. |
| Her nesneye aynı ad veriyor | Nesne model için net değil, arka plan karışık | Düz arka plan, daha yakın görüntü deneyin. Kayda alın, çünkü bu bir bulgudur. |
| Yanlış kutu (ör. şişeye "Kâğıt", cam gazoz şişesine "Plastik") | Model atık için eğitilmedi; ışık/açı/arka plan; **malzemeyi göremez** | Hata değil, deney verisi: "Model ne gördü?" bölümünü okuyun, "Bu ad neden bu kutuya gitti?" diye sorun (`labels.js`, eğitmen gösterir). |
| El, yüz veya masa gibi "atık olmayan" şeye bir kutu söylüyor | Model her zaman 1000 sınıftan birini seçer; "hiçbiri" diye bir seçeneği yok | Etkinlik 3'ü hatırlatın. |
| Atık kutusu artmıyor | Nesne yeterince sabit durmadı, güven emin olma seviyesinin altında kaldı ya da "Birden fazla nesne" uyarısı çıktı | Nesneyi 1-2 sn sabit ve tek başına tutun. Aynı sonuç art arda 4 tahmin sürmeli. |
| Atık kutusu aynı nesne için birden çok kez artıyor | Güven, emin olma seviyesi civarında titreyen nesnede sonuç "Emin değilim" ile bir kutu arasında gidip gelirse her seferinde yeni sayılır (sahte kamerayla gözlendi, gerçek kamerada ölçülmedi) | Nesneyi sabit tutun, ışığı artırın. Bu da sayaç ile gerçek arasındaki fark için güzel bir tartışma. |
| "Sayaçları sıfırla"dan sonra elde tuttuğum nesne sayılmıyor | Sıfırlama sayıları siler ama "aynı nesne görülüyor" bilgisini silmez | Nesneyi kameradan çekip tekrar gösterin. Aradaki karede sayfa "Emin değilim" ya da başka bir kutu göstermeli ki yeni sayım başlasın (ön denemede kontrol edin). **Durdur** sonrası **Başlat** için de aynısı geçerli olabilir: sayılar korunur, ilk tahminlerde aynı kutu hemen sayılmayabilir (koddan çıkarıldı, ayrıca denenmedi). |

### Eşya öğretme: sık sorunlar

Metinler sayfadaki ifadelerdir; birebir ifade sayfanın son sürümünde değişmiş olabilir.

| Ekranda ne yazıyor / ne oluyor | Olası neden | Çözüm |
|---|---|---|
| **"Örnek çek"** çalışmıyor ya da yanında **"Önce kamerayı başlat."** yazıyor | Kamera çalışmıyor (Başlat'a basılmamış, model hâlâ yükleniyor, kamera izni yok ya da hata var). Eşya öğretmek için kameranın "Çalışıyor" olması gerekir. | **Başlat**'a basın, "Hazırlanıyor…" bitip kamera görüntüsü gelene kadar bekleyin (10-20 sn). Kamera hatası varsa yukarıdaki kamera satırlarına bakın. |
| "Örnek çek"e basınca bir şey olmuyor ya da uyarı çıkıyor | Önceki çekim sürüyor olabilir (aynı anda iki çekim yapılamaz) | Yaklaşık 3 sn bekleyin, ilerleme çubuğu bitince tekrar basın. |
| Eşyaya **yanlış ad** söylüyor (öğretilmiş başka bir eşyanın adı) | İki eşyanın örnekleri benziyor; örnek az ya da hep aynı açıdan; ışık/arka plan öğretme anından farklı | Eşyayı farklı açı ve uzaklıkta **bir kez daha** öğretin. Karışan eşyanın örneği çok benziyorsa farklı özelliğini (renk, yazı) gösterin. Gerekirse yanlış öğretilen kaydı **Sil**. **Bu bir deney verisidir**, tabloya yazılır. |
| **Hiçbir şeyi tanımıyor** (öğretilen eşyalar çıkmıyor, hep eski MobileNet tahmini) | Örnek az, eşya öğretme anından farklı koşulda; kamera karanlık ya da bulanık; **benzerlik eşiği yüksek olabilir** (ayarlanmadı); eşya "Arka plan" örneğine fazla benziyor | Eşyayı yaklaştırın, ışığı artırın, daha çok ve çeşitli örnek çekin. Sürekli oluyorsa eşyayı hiç "Arka plan" örneği çekilmemiş yeni bir cihazda deneyin (arka plan örneği eşyayı bastırıyor olabilir) ve bulguyu ekibe bildirin. |
| Boşken ya da başka şeyde **öğretilen adı söylüyor** (yanlış alarm) | Eşiğin gevşek olması; arka plan örneği eksik | **"Arka plan örneği çek"** (farklı yerlerde 1-2 kez). Hâlâ oluyorsa not alın, ekibe bildirin. |
| **"Bu adla başka bir kutuda eşya var. Önce onu sil ya da farklı bir ad ver."** | Aynı ad iki farklı kutuya öğretilmeye çalışılmış | **Öğrettiklerim**'den eskisini **Sil** ya da farklı bir ad verin ("Cam kavanoz" yerine "Küçük cam kavanoz"). |
| **"Önce eşyanın adını yaz."**, **"Ad en az 2 karakter olmalı…"**, **"Ad en fazla 30 karakter olabilir…"** ya da **"Eşyanın hangi atık kutusuna girdiğini seç."** | Ad boş, çok kısa ya da çok uzun; atık kutusu seçilmemiş | Eşyanın gerçek adını (2-30 karakter) yazın, kutuyu seçin. |
| **"Bu ad atölyemize uygun değil…"**, **"Adın içine kişisel bilgi … yazma…"**, **"Bu ad anlamsız görünüyor…"**, **"Adda en az bir harf olmalı…"** ya da **"Adda harf, rakam, boşluk ve şu işaretleri kullanabilirsin…"** | Ad kuralı (`esya-adi-kurallari.md`): uygunsuz sözcük, kişisel bilgi, anlamsız yazı, sadece rakam/işaret ya da emoji. Sayfa yasak sözcüğü ekrana **yazmaz**. | Öğrenciye eşyanın gerçek adını yazmasını söyleyin. Sayfa bazen masum bir adı da reddedebilir: adı başka biçimde yazdırın. Eşya kaydedilmez ve sunucuya gönderilmez. |
| Eşya adının altında **sarı uyarı** ("Bu ad … benziyor ama … seçilmiş", "Ad çok genel…") | Yumuşak uyarı: engel değil. Ad ile seçilen kutu uyuşmuyor gibi görünüyor ya da ad çok genel | Öğrenciyle kutuyu birlikte gözden geçirin. Eşya kaydedilir; uyarı **eğitmen sayfasında da** görünür. |
| **Depolama dolu** ya da **sınır doldu** uyarısı | Tarayıcının yerel depolaması dolu, ya da 30 eşya / eşya başına 60 örnek sınırına gelinmiş | Gerekmeyen eşyaları **Sil**. Gerekirse **Dışa aktar** ile dosyaya alıp **Hepsini sil**. Tarayıcıda site verisi sınırı okul politikasıyla kısıtlı olabilir: ön denemede kontrol edin. |
| **İçe aktarma reddedildi** | Dosya geçersiz, bozuk, çok büyük ya da farklı model sürümüyle alınmış; sınırları (30 eşya, 60 örnek) aşıyor | Dosyanın `future-spark-esyalar.json` olduğunu ve **sizin dışa aktardığınız** dosya olduğunu doğrulayın. Aynı sayfa sürümüyle yeniden dışa aktarıp deneyin. Kaynağı bilinmeyen dosyayı kullanmayın. |
| Yenileyince ya da ertesi gün **Öğrettiklerim boş** | Gizli pencere, farklı adres/tarayıcı/profil, ya da tarayıcı verisi silindi (okul cihazı kapanışta temizleyebilir) | Aynı adres ve tarayıcıyı kullanın; gizli pencere kullanmayın. Atölye başında **Dışa aktar** ile yedek alın. |
| Uygunsuz bir eşya adı yazılmış (kuraldan geçmiş) | Sınıf kuralı unutulmuş; ad kuralları tam değildir | Öğrencinin kendi cihazında **Sil**, kuralı hatırlatın. Ortak havuza gitmişse `/ogretmen.html` sayfasında **Reddet** (bekliyorsa) ya da **Sil** (onaylıysa). Adı sayfada ya da yazışmalarda herkese göstermeyin. |

Ortak havuzla ilgili sorunlar (rozetler, eğitmen sayfası, kilit, bağlantı) için **bölüm 13**'e bakın.

### İnternet tamamen yoksa: yedek plan

1. **Çevrimdışı klasör (önerilen yedek).** `offline\` klasörü internet olmadan çalışır; kütüphaneler, model ve yazı tipleri içindedir (ekip testinde internet engelliyken çalıştı, model yükleme 8-9 sn). **Bu test eşya öğretme ve ortak havuz eklenmeden önceki sürümle yapıldı.** Çevrimdışı klasörde **ortak havuz ve eğitmen onayı yoktur**: eşya öğretilebilir (klasör yenilendiyse), ama eşyalar yalnızca o cihazda kalır ve sayfa "Ortak kayıt kullanılamıyor" der.
   1. Klasörü bilgisayara kopyalayın (USB'den doğrudan da açılabilir).
   2. Klasörün içindeki **`baslat.bat`** dosyasına çift tıklayın (Python kurulu olmalı). Elle: klasörde terminal açıp `python -m http.server 8000` yazın, tarayıcıda `http://localhost:8000/index.html` adresini açın. (Windows dışı bilgisayarlarda komut `python3` olabilir; denenmedi.)
   3. Chrome veya Edge kullanın, kamera iznini verin, **Başlat**'a basın.
   - `index.html` dosyasına çift tıklamak **işe yaramaz** (kamera yalnızca `localhost` ya da `https` adresinde çalışır).
   - Sunucu penceresi açık kaldığı sürece sayfa çalışır; kapatmak için pencereyi kapatın (Ctrl+C).
   - Başka bilgisayardan IP adresiyle (`http://192.168...`) açmak kamerayı engeller: **her bilgisayar kendi `localhost`'unu kullanmalı.** Python ve klasör her bilgisayarda olmalı.
2. Öğrenci bilgisayarlarına kurulum mümkün değilse: yalnızca **eğitmen bilgisayarında** çevrimdışı sürümü açın, deneyleri projeksiyonda sınıfça yapın (öğrenciler nesneyi tutar, sonuçları tabloya yazar).
3. O da olmazsa: telefon internet paylaşımıyla eğitmen cihazını bağlayın ve yayın adresini açın.
4. Hiçbiri olmazsa Etkinlik 1-4'ü uzatıp kâğıt tabanlı oyunlarla devam edin; sonuçları bir sonraki derse bırakın.

## 9. Değerlendirme soruları

**Kavram soruları (çıkış bileti)**
1. "Sınıflandırma" ne demek? Bir örnek ver.
2. "Güven %80, Plastik" yazıyorsa bu ne anlama gelir? Kesin plastik midir?
3. Sayfadaki "eğer-ise" kuralını kendi cümlelerinle yaz.
4. Emin olma seviyesini yükseltirsek ne olur? Düşürürsek?

**Düşünme soruları**
5. Yapay zekâyı en çok ne şaşırttı? Neden olabilir?
6. Model hiç görmediği bir şeyi gösterirsen ne yapar? Bunun atık ayrıştırmada riski ne olur?
7. Sayfa cam gazoz şişesine "Plastik" dediyse neden? Yapay zekâ neye bakıyor, neyi göremiyor? Doğru kutuyu bulmak için başka ne bilgi gerekir?
8. Kameraya iki nesneyi birden tutunca ne oldu? Neden "Birini göster" diyor olabilir?
9. Gerçek bir geri dönüşüm tesisinde bu sistem kullanılsaydı yanılma nelere yol açardı? Kim kontrol etmeli?
10. Daha iyi bir ayrıştırıcı için neler gerekir? (Daha çok örnek, farklı ışık, farklı nesneler, malzemeyi anlayan bir yöntem...)

**Eşya öğretme soruları**
11. Yapay zekâya yeni bir eşyayı nasıl öğrettik? Kaç örnek, hangi açılar?
12. Örnek sayısı ve çeşitliliği tanımayı nasıl etkiledi? (Gözleminle cevapla, tahmin etme.)
13. İki benzer eşya karışırsa ne yaparız?
14. Yapay zekâ eşyayı **anlıyor** mu, yoksa **benzerlik mi buluyor**?
15. Yanlış ad ya da kutu öğretseydik ne olurdu? Gerçek hayatta bunun karşılığı ne olabilir?
16. Öğrettiğimiz eşyayı eğitmen onaylayınca herkes kullanıyor. Eğitmen neden önce bakıyor? Herkesin öğrettiğini kimse denetlemeseydi ne olabilirdi? (Ad süzgecinin neden tam olmadığını da konuşabilirsiniz.)

**Gözlem listesi (eğitmen için)**
- Her deneyden önce tahmin yazdı mı?
- Sonuçları tabloya yazdı mı?
- Bir yanlışı nedenle ilişkilendirebildi mi?
- "Şekil mi, malzeme mi?" ayrımını kendi sözleriyle söyledi mi?
- Grup içinde rol paylaşımı ve işbirliği var mıydı?
- Eşya öğretirken **farklı açı, uzaklık, ışık** denediler mi, yoksa tek açıdan mı çektiler?
- Öğrettikten sonra **test ettiler** mi? Yanılmayı nedenle ilişkilendirebildiler mi?
- Cam eşya kuralına ve eşya adı kuralına uydular mı?

## 10. Atölye sonrası

- Nesneleri toplayın, hijyen için ellerin yıkandığından emin olun. Cam nesneleri ayrı toplayın.
- **Cihazları temizleyin:** Öğrenci cihazlarında öğretilen eşyalar (ve yazılan adlar) tarayıcıda kalır. Ortak ya da okula ait cihazlarda **Gelişmiş > Hepsini sil** ("Öğrettiğin tüm eşyalar silinecek. Emin misin?") ile temizleyin. Saklamak istediğiniz set varsa önce **Dışa aktar**.
- **Ortak havuzu temizleyin ya da bilerek bırakın:** Onayladığınız eşyalar sunucuda kalır ve siteyi açan **her cihazda** görünmeye devam eder. Sonraki atölyede kalmasını istemiyorsanız `/ogretmen.html` sayfasında **Hepsini sıfırla** yapın (bölüm 11). **Hepsini sıfırla** öğrenci cihazlarındaki kendi eşyaları silmez; öğrencideki rozetler "Ortak havuzda değil" olabilir. Kalmasını istiyorsanız bilerek bırakın ve bunu bir sonraki gruba söyleyin.
- **Verinin sorumlusu siz olabilirsiniz:** Ortak havuzda öğrencilerin yazdığı eşya adları ve sayısal vektörler Netlify'da durur. İşiniz bitince **Hepsini sıfırla** ile silin. Siteyi tamamen kaldırmak için `test/NETLIFY_KURULUM.md`, bölüm 10'a bakın (önce sıfırlayın).
- Eşya öğretme için ekibe şunları bildirin: hangi eşyalar tanındı, hangileri karıştı, **benzerlik eşiğinin** işe yarayıp yaramadığı, **kaç örnekte** tanımanın düzeldiği ya da düzelmediği, depolama/içe aktarma sorunları.
- Doldurulan deney kartlarını toplayın: hangi nesnelerin yanlış tanındığı, sayfa/etiket listesinin geliştirilmesi için Future Spark ekibine değerli veridir. Özellikle **"Birden fazla nesne" uyarısının ne sıklıkta çıktığını** ve **sayaç davranışını** ekibe bildirin.
- Atölye sonrası geri bildirimlerinizi ekibe iletin.

## 11. Eğitmen paneli (`/ogretmen.html`)

Ortak havuzu **yalnızca siz** yönetirsiniz: öğrencilerin gönderdiği eşyaları görür, onaylar, reddeder, silersiniz. Bu bölüm sayfanın ekrandaki adlarıyla yazıldı; sayfa Netlify'da henüz yayınlanmadığı için **gerçek ortamda denenmedi** (bölüm 12).

### 11.1 Adres, giriş ve eğitmen PIN'i

- **Adres:** öğrenci sayfasının adresine `/ogretmen.html` ekleyin (`[SAYFA ADRESİ]/ogretmen.html`). Sayfa öğrenci sayfasından **linklenmez** ve arama motorlarına kapalıdır. Adresi öğrencilerle paylaşmayın.
- **Giriş:** "Eğitmen girişi" kutusuna **eğitmen PIN'ini** yazıp **Giriş yap**'a basın. PIN, siteyi yayınlayan kişi tarafından Netlify'da belirlenir (`EGITMEN_PIN`); **bu kılavuzda yazılı değildir**. PIN'i değiştirmek yeni bir yayın (15 kredi) gerektirir.
- **PIN nerede tutulur:** Yalnızca açık sekmenin belleğinde. Sekmeyi kapatınca ya da **Çıkış**'a basınca unutulur; tarayıcıya kaydedilmez. Başka bir sekmede ya da cihazda yeniden girmeniz gerekir.
- **Gizli tutun:** PIN'i projeksiyonda, öğrencilerin göreceği bir ekranda yazmayın. Paneli kendi cihazınızda açın. PIN olmadan sayfa hiçbir eşya göstermez ve hiçbir işlem yaptırmaz.
- **Giriş mesajları:** "PIN yanlış. Tekrar dene." • "PIN gerekli. Lütfen PIN'i gir." • "Sunucuda eğitmen PIN'i ayarlanmamış. Netlify'da EGITMEN_PIN değişkenini tanımlayıp siteyi yeniden yayınla (test/NETLIFY_KURULUM.md)." • "Çok fazla yanlış PIN denendi. … saniye bekleyip tekrar dene." (bkz. 11.4).

### 11.2 Ekran

| Bölüm | Ne gösterir |
|---|---|
| **Genel durum** | "Son güncelleme: saat" bilgisi, **Şimdi yenile** ve **Çıkış** düğmeleri, iki sayaç: **Onay bekleyen (en çok 200)** ve **Herkese açık (en çok 60)**. Sayfa açıkken ve sekme görünürken **10 saniyede bir** kendiliğinden yenilenir. |
| **Onay bekleyen eşyalar** | Her eşya için bir kart: **ad**, atık kutusu rozeti, **kaç örnek**, "Gönderildi: az önce / … dk önce", **Öğrenci kodu** (rastgele kodun ilk 6 karakteri; öğrencinin kim olduğunu söylemez) ve bir **ad kuralı kutusu**. Liste boşsa: "Şu an onay bekleyen eşya yok." |
| **Herkese açık eşyalar** | Onayladığınız eşyalar (ad, kutu, örnek sayısı, "Onaylandı: …") ve her birinde **Sil**. Liste boşsa: "Henüz onaylanmış eşya yok." |
| **Tehlikeli işlem** | **Hepsini sıfırla**. |

**Ad kuralı kutusu** (her bekleyen kartta):
- Yeşil: "Ad kurallarına uygun, uyarı yok."
- Sarı: "Uyarı: …" (ör. ad ile seçilen kutu uyuşmuyor gibi görünüyor, ad çok genel). **Engel değildir**, sizi bir daha bakmaya çağırır.
- Kırmızı: "Ad kurallarına uymuyor. …". Bu eşyada **Onayla düğmesi pasiftir**; yalnızca **Reddet** yapabilirsiniz.

### 11.3 İşlemler

| İşlem | Ne yapar | Öğrenciye etkisi | Geri alınır mı? |
|---|---|---|---|
| **Onayla** (bekleyen kartta) | Eşyayı **Herkese açık eşyalar**'a taşır. Aynı ad ve aynı kutuyla başka eşya zaten varsa **örnekler birleşir**. Mesaj: "… onaylandı, artık herkese açık." | Öğrencide rozet **"Herkese açıldı"** olur. Bütün öğrenci sayfaları eşyayı yaklaşık 10 sn içinde alır ve **"Herkesin öğrettikleri"** listesinde gösterir (süre ölçülmedi). | **Sil** ile kaldırılır. |
| **Reddet** (bekleyen kartta) | Eşyayı bekleyenlerden çıkarır. **Onay penceresi sormaz.** Mesaj: "… reddedildi." | Rozet **"Reddedildi"**. Eşya öğrencinin kendi cihazında çalışmaya devam eder. Aynı öğrenci cihazı **aynı adı ve aynı kutuyu yeniden gönderemez** (409; mesaj: "Bu eşya eğitmen tarafından uygun bulunmadı. Farklı bir ad dene."). | Hayır (yalnızca **Hepsini sıfırla** reddedilenler kaydını da siler). |
| **Uyarısı olmayanların hepsini onayla (n)** | Yalnızca **yeşil** (kurala uyan ve uyarısı olmayan) kartları onaylar. Önce "n eşya onaylansın mı?" penceresi çıkar ve adları sayar; **Evet, hepsini onayla**. Uyarılı eşyalar listede kalır. | Yukarıdaki **Onayla** ile aynı. | **Sil** ile. |
| **Sil** (herkese açık eşyada) | "Eşya herkesten kaldırılsın mı?" penceresi: **Evet, sil**. Mesaj: "… silindi." | Eşya öğrenci sayfalarından yaklaşık 10 sn içinde kalkar (ölçülmedi). Öğrencide rozet "Ortak havuzda değil" olabilir; eşya öğrencinin **kendi** cihazında kalır. | Hayır. |
| **Hepsini sıfırla** | Bütün **bekleyen, reddedilen ve herkese açık** eşyaları ve havuzun model bilgisini siler. Bir pencere "Bütün eşyalar silinsin mi?" der; devam için kutuya **SIFIRLA** yazmanız gerekir, sonra **Hepsini sil**. Mesaj: "Hepsi sıfırlandı (n kayıt silindi)." | Öğrenci cihazlarındaki **kendi eşyalar silinmez.** Ortak listeler boşalır. Daha önce reddedilen adlar yeniden gönderilebilir hâle gelir. | **Hayır, geri alınamaz.** |

**Ne zaman onaylayıp ne zaman reddedeceksiniz?** Ayrıntılı ölçütler `esya-adi-kurallari.md` içindedir ("Eğitmenin onay / ret ölçütleri"). Kısaca: ad bir eşyayı anlatıyor mu, sınıfa uygun mu, seçilen atık kutusu doğru mu, örnek sayısı yeterli mi (`esya-adi-kurallari.md` önerisi: en az 8-12 örnek; tek örnek zayıf kalır). Emin değilseniz **onaylamayın**: onaylanmayan eşya kimsenin ekranında görünmez.

### 11.3a Yedek ve taşıma (Havuzu dışa aktar / İçe aktar)

Panelin altındaki **Yedek ve taşıma** bölümü, herkese açık eşyaları bir dosyaya yedeklemenizi ve başka bir siteye ya da sisteme taşımanızı sağlar. Netlify kredisi bitmeden önce **mutlaka bir yedek alın**.

- **Havuzu dışa aktar:** `future-spark-havuz-YYYY-AA-GG.json` dosyasını indirir. İçinde yalnızca eşya adları, atık türleri, sayısal örnekler ve model bilgisi vardır. **PIN, öğrenci kodu ve fotoğraf yoktur.** Dosyayı güvenli bir yerde saklayın.
- **İçe aktar:** bir yedek dosyası seçersiniz. Sayfa "kaç eşya geçerli, kaç eşya geçersiz" önizlemesini gösterir ve onayınızı ister; sonra sonuç raporu çıkar (kaç eşya eklendi, kaç eşyaya örnek eklendi, kaç eşya zaten vardı, kaç kayıt neden atlandı). Dosya, öğrencilerin gönderdiği eşyayla aynı ad kurallarından geçer; uygunsuz adlar atlanır. Aynı ad ve türdeki eşya mevcutla **birleşir**; havuz dolarsa (60 eşya) kalanlar atlanır.
- Dosya 5 MB'tan büyük olamaz; başka bir yapay zekâ modeliyle alınmış yedek içe aktarılmaz. Onay bekleyenler yedeğe girmez ve içe aktarılmaz.
- Bu özellik gerçek Netlify'da henüz denenmedi (yalnızca yerel sunucuda).

### 11.4 PIN kilidi

- **5 yanlış PIN** denemesinden sonra sunucu girişi **kilitler**: ilk kilit **1 dakika**; kilit bittikten sonra yine 5 yanlış olursa süre **iki katına çıkar**, en çok **15 dakika**. Kilit sürerken **doğru PIN de kabul edilmez**. Mesaj: "Çok fazla yanlış PIN denendi. … saniye bekleyip tekrar dene."
- Son yanlış denemeden **15 dakika sonra** yanlış sayısı sıfırlanır.
- **Kilit sunucu geneldedir.** Sınıftaki biri eğitmen sayfasını bulup rastgele PIN yazarsa **siz de** bir süre giremezsiniz. Bu bir arıza değil, korumadır. Önlem: sayfa adresini öğrencilerle paylaşmayın; PIN'i göstermeyin; kilitlendiyseniz süreyi bekleyin (sayfa yeniden denemeye izin verir). Bu saldırıya karşı **tam bir önlem yoktur**; atölye sırasında onay vermeye çalışırken kilitlenirseniz öğrenci eşyaları bekleyen listesinde kalır, kaybolmaz.
- Eğitmen PIN'ini hiç hatırlamıyorsanız siteyi yayınlayan kişi Netlify'dan değiştirebilir; **değişiklik yeni bir yayınla geçerli olur** (`test/NETLIFY_KURULUM.md`, bölüm 4.4).

## 12. Yayın sonrası kontrol listesi

Siteyi Netlify'a yayınladıktan sonra, **atölyeden önce** (tercihen bir gün önce, okul ağında) bu listeyi baştan sona yapın. **Bu adımların hiçbiri ekip tarafından henüz yapılmadı**; kutular boştur. Teknik ayrıntı ve komutlar: `test/NETLIFY_KURULUM.md`, bölüm 6.

- [ ] **Öğrenci sayfası** `https://…netlify.app/` açılıyor, sekme başlığında **Future Spark** var. **Başlat**'a basınca model yükleniyor, kamera açılıyor ("Çalışıyor").
- [ ] **Ortak kayıt ulaşılabilir:** `/api/esyalar` adresini tarayıcıda açınca bir **JSON** görünüyor (ilk açılışta şuna benzer olmalı: `{"ok":true,"surum":0,"degisti":true,"model":null,"esyalar":[]}`). Yönlendirme sayfa (HTML) ya da "Page not found" gösteriyorsa Function yayınlanmamıştır (bölüm 13).
- [ ] **Öğrenci sayfasında**, **"Herkesin öğrettikleri"** kutusunda **"Ortak kayıt kullanılamıyor…"** uyarısı **yok**.
- [ ] **Eğitmen sayfası** `/ogretmen.html` açılıyor. Önce **yanlış** bir PIN'le **bir kez** deneyin: "PIN yanlış. Tekrar dene." çıkmalı. (**5 kez denemeyin, kilitlenir.**) Sonra **eğitmen PIN'iyle** girin: "Genel durum", iki sayaç ve "Şu an onay bekleyen eşya yok." / "Henüz onaylanmış eşya yok." görünmeli.
- [ ] **Uçtan uca deneme (iki cihazla):**
  - [ ] Cihaz 1: kamerayı başlatın, bir deneme eşyası öğretin (ör. "Deneme kutusu"). Listede rozet **"Eğitmen onayı bekleniyor"** olmalı.
  - [ ] Eğitmen sayfasında eşya **Onay bekleyen eşyalar** altında görünmeli (en geç yaklaşık 10-20 sn; sayfa kendiliğinden yeniler ya da **Şimdi yenile**).
  - [ ] **Onayla**'ya basın. Cihaz 1'de rozet **"Herkese açıldı"** olmalı.
  - [ ] Cihaz 2 (eşya öğretilmemiş, başka bir tarayıcı ya da gizli pencere): **"Herkesin öğrettikleri"** listesinde eşya görünmeli. Eşyayı kameraya tutunca **"Ortak eşya: …"** yazmalı. (Tanıma **ölçülmedi**; tanımazsa bu bir bulgudur, hata olmayabilir: bölüm 7.)
  - [ ] İkinci bir deneme eşyası gönderin, **Reddet**'e basın: rozet **"Reddedildi"** olmalı.
  - [ ] Onaylı bir eşyada **Sil**'e basın: eşya cihaz 2'nin listesinden kalkmalı.
- [ ] **Ad kuralı denemesi:** Öğrenci sayfasında kasıtlı olarak bir telefon numarası yazmaya çalışın: sayfa kabul etmemeli ("Adın içine kişisel bilgi … yazma…"). Uygunsuz sözcük denemesini sayfaya **yazıp başkalarına göstermeyin**.
- [ ] **İnternet kesilince:** Cihaz 1'in ağını kapatın: sayfa **"Ortak kayıt kullanılamıyor. Eşyaların bu cihazda kalır."** demeli ve eşya öğretmeye devam edilebilmeli.
- [ ] **Temizlik:** Denemeler bitince eğitmen sayfasında **Hepsini sıfırla** ile (SIFIRLA yazarak) deneme eşyalarını silin; cihazlardaki deneme eşyalarını **Hepsini sil** ile temizleyin.
- [ ] **Sınıf ağı:** Atölyede kullanılacak ağdan, kullanılacak cihazlardan hem öğrenci hem eğitmen sayfası açılıyor. Ağ `netlify.app` adresini ve (kaynak sürümde) bölüm 4'teki 6 alan adını engellemiyor.
- [ ] **Kredi:** Netlify hesabında kalan kredi yeterli. Atölye gününe kadar yeniden yayın **yapılmayacak** (15 kredi/yayın; kredi bitince site duraklatılır).
- [ ] **Adres ve PIN:** Sayfa adresi bu kılavuzdaki `[SAYFA ADRESİ]` yerine yazıldı, kısa bağlantı ya da QR kod hazır. Eğitmen PIN'i **güvenli bir yerde** (öğrenciler görmez) ve en az iki eğitmen biliyor.
- [ ] **Not edin:** Gönderilen eşyanın eğitmen sayfasına **ne kadar sürede** düştüğü, onaydan **ne kadar sonra** öğrenci sayfasında göründüğü. Bu süreleri kılavuzdaki ("yaklaşık 10 sn") tahminlerle karşılaştırıp ekibe bildirin.

## 13. Ortak havuz ve eğitmen paneli: sorun giderme

Metinler sayfadaki ifadelerdir; sayfanın son sürümünde değişmiş olabilir. Teknik ayrıntı: `test/NETLIFY_KURULUM.md`, bölüm 7. Aşağıdaki nedenler **koddan çıkarılmıştır; gerçek ortamda doğrulanmadı.**

### Öğrenci sayfasında

| Ekranda ne yazıyor / ne oluyor | Olası neden | Çözüm |
|---|---|---|
| **"Ortak kayıt kullanılamıyor. Eşyaların bu cihazda kalır."** | İnternet yok; sayfa dosyadan ya da çevrimdışı klasörden (`localhost`) açılmış; site yayınlanmamış ya da Function yok; Netlify hesabında kredi bitmiş; okul ağı engelliyor | Bağlantıyı ve adresi kontrol edin. Yayınlanmış adresi (`https://…netlify.app`) kullanın. Sürerse bölüm 12'yi ve aşağıdaki "Eğitmen sayfasında" satırlarını uygulayın. Eşya öğretmeye cihazda devam edilir. |
| Rozet hep **"Eğitmen onayı bekleniyor"** | Henüz onaylamadınız ya da reddetmediniz; öğrenci sayfası **arka sekmede** (kontrol durur) ya da cihaz çevrimdışı | Eğitmen sayfasında bekleyenlere bakın. Öğrenciye sayfanın sekmesini ön plana getirmesini söyleyin; ~10 sn bekleyin. **Sayfayı yenilemeyin**. |
| Rozet **"Reddedildi"** | Eşyayı reddettiniz | Öğrenciye nedenini sözlü söyleyin. Eşya öğrencinin cihazında çalışır. Farklı bir adla yeniden öğretebilir. |
| Rozet **"Ortak havuza gönderilecek"** | Ortak kayıt şu an ulaşılamıyor ya da çok sık gönderim yapıldı (sayfa kısa süre bekleyip yeniden dener) | Biraz bekleyin. Gönderimleri sınıfta dağıtın (öğrenci başına dakikada en çok 6; okul ağı toplamı dakikada en çok 60 gönderim). |
| Rozet **"Ortak havuz şu an dolu"** | Sayfa, sunucunun "çakışma" (409) yanıtlarının **hepsini** böyle gösterir. Gerçek neden şunlardan biri olabilir: **havuz dolu** (60 onaylı eşya ya da veri sınırı), **reddedilmiş bir adın yeniden gönderilmesi**, ya da **havuzun başka bir model sürümüyle hazırlanmış olması** | Eğitmen sayfasındaki sayaçlara bakın (60'a ulaştıysa gereksizleri **Sil**). Reddettiğiniz bir adsa öğrenciye farklı bir ad verdirin. Model uyuşmazlığı şüphesinde **Hepsini sıfırla**. (Koddan çıkarıldı; denenmedi.) |
| Rozet **"Ortak havuza gönderilmedi"** | Sunucu adı kabul etmedi (400) ya da örnek verisi geçersiz | Eşya öğrencinin cihazında çalışır. Adı değiştirtip yeniden öğretin. |
| Onayladım ama öğrencide **"Herkesin öğrettikleri"** listesinde görünmüyor | Öğrenci sayfası arka sekmede ya da henüz yoklamadı (~10 sn); öğrencinin **aynı adlı kendi eşyası** var (sayfa kendi eşyasını kullanır, ortak olan listede görünmez); ad, sayfanın kendi kontrolünden geçmedi (ortak eşyalar da istemcide yeniden kontrol edilir); ortak eşya başka model sürümüyle hazırlanmış ("Ortak eşyalar başka bir yapay zekâ modeliyle hazırlanmış…" uyarısı) | Bekleyin, sayfayı ön plana getirin. Aynı adlı kendi eşyasını silerse ortak olan görünür. Sürerse başka cihazda deneyin. |
| **"Bu eşya eğitmen tarafından uygun bulunmadı. Farklı bir ad dene."** | Aynı öğrenci cihazından, aynı ad ve kutuyla reddedilmiş bir eşya yeniden gönderildi | Farklı bir ad. |
| **"Çok sık gönderdin. Bir dakika bekleyip tekrar dene."** | Dakikada 6'dan fazla gönderim ya da aynı ağdan çok sayıda gönderim (okuldaki cihazlar sunucuya aynı adresle görünebilir) | Bir dakika bekleyin. Gruplara gönderimi birkaç dakikaya yayın. |
| **"Onay bekleyen eşya sayısı sınıra ulaştı…"** | 200 bekleyen dolu | Bekleyenleri onaylayın ya da reddedin. |

### Eğitmen sayfasında

| Ekranda ne yazıyor / ne oluyor | Olası neden | Çözüm |
|---|---|---|
| **"Sunucuda eğitmen PIN'i ayarlanmamış…"** | `EGITMEN_PIN` Netlify'da tanımlı değil ya da tanımlandıktan sonra siteyi **yeniden yayınlamadınız** | Siteyi yayınlayan kişi PIN'i tanımlayıp yeniden yayınlar (`NETLIFY_KURULUM.md`, 4.4 ve 4.5). |
| **"PIN yanlış. Tekrar dene."** | PIN hatalı; başında/sonunda boşluk; Türkçe karakter; PIN'i değiştirip yeniden yayınlamadınız | Yeniden yazın. **5 kez deneme:** kilitlenir (11.4). |
| **"Çok fazla yanlış PIN denendi. … saniye bekleyip tekrar dene."** | 5 yanlış deneme (sizin ya da bir öğrencinin); kilit sunucu geneldedir | Yazan süreyi bekleyin; doğru PIN de kilit sürerken kabul edilmez. Adresi öğrencilerle paylaşmayın. |
| **"Ortak kayıt (Netlify Blobs) şu an kullanılamıyor…"** | Sunucu depoya erişemiyor: site CLI ile yayınlanmamış, `npm install` yapılmadan yayınlanmış, Node sürümü eski ya da Netlify'da geçici sorun. **Blobs gerçek hizmetle denenmedi.** | Siteyi yayınlayan kişi `NETLIFY_KURULUM.md` bölüm 7'ye bakar (Netlify'da Logs > Functions). Atölyede çözülemezse öğrenciler yalnızca kendi cihazlarında çalışır. |
| **"Ortak kayıt servisi bulunamadı (404). Site Netlify CLI ile (Functions dahil) yayınlanmamış olabilir…"** | Function yayınlanmamış | Yeniden yayın gerekir (15 kredi); bunu atölye günü yapmayın. |
| **"Sunucuya ulaşılamıyor. İnternet bağlantını ve sunucunun açık olduğunu kontrol et."** ya da "Güncellenemedi (son başarılı: …)" | İnternet yok, adres yanlış, Netlify'da kesinti ya da kredi bitmiş ("Site not available") | Bağlantıyı kontrol edin; sayfa kendiliğinden yeniden dener. Kredi bittiyse bir sonraki fatura döngüsüne kadar site açılmaz: **atölye için çevrimdışı yedeğe geçin** (bölüm 8; ortak havuz olmadan). |
| **Onayla** düğmesi **pasif**, kutu **kırmızı** | Ad, kurallara uymuyor | **Reddet**. |
| **"Bu eşya zaten işlenmiş ya da silinmiş. Liste yenilendi."** | Eşya bu arada onaylanmış, reddedilmiş ya da silinmiş | Listeye bakın; sorun yok. |
| **"Ortak havuz dolu (en fazla 60 eşya). Önce bir eşyayı sil."** ya da veri boyutu sınırı | 60 onaylı eşya doldu | Gereksiz bir eşyayı **Sil**. |
| Öğrencilerde sürekli **"Ortak havuz şu an dolu"** ve havuz dolu değil (sunucunun asıl mesajı: "Ortak kayıt başka bir yapay zekâ modeliyle hazırlanmış…") | Havuza ilk eşya başka bir model sürümüyle gönderilmiş; sonrakiler uyuşmuyor | **Hepsini sıfırla** (havuzun model bilgisi de sıfırlanır). |

### Güvenlik ve veri olayları

- **Uygunsuz bir ad onayladıysanız:** Hemen **Sil**. Öğrenci sayfalarından yaklaşık 10 sn içinde kalkar (ölçülmedi). Öğrencilerle birlikte "kibar ad" konuşması yapın; sistem öğrencinin kim olduğunu bilmez (yalnızca rastgele bir kod vardır).
- **Çok sayıda uygunsuz gönderim varsa:** **Hepsini sıfırla**. Öğrencilerin kendi cihazlarındaki eşyalar silinmez.
- **Kural açığı bulursanız:** Adı not edip ekibe bildirin; adı sayfada ya da yazışmalarda herkese göstermeyin (`esya-adi-kurallari.md`).

---
*Future Spark | Yapay Zekâ Atık Ayrıştırıcı atölyesi*
