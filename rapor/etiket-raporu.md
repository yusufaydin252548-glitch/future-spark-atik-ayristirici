# Etiket Raporu — Plastik / Kâğıt / Diğer Eşlemesi

**Ekip: Future Spark** — Yapay Zekâ Atık Ayrıştırıcı, Ajan 1 (Model ve Etiket Uzmanı)

Bu rapor `site\labels.js` dosyasındaki eşleme tablosunun nasıl çıkarıldığını, neyin doğrulandığını ve nerelerde zayıf kaldığını anlatır. Hiçbir doğruluk yüzdesi uydurulmamıştır. Ölçülmeyen her şey "ölçülmedi" diye işaretlidir.

## 1. Sınıf listesi nereden alındı, nasıl doğrulandı

- Kaynak: `@tensorflow-models/mobilenet@2.1.1` paketinin `dist/imagenet_classes.js` dosyası (jsDelivr). Dosya listesi `data.jsdelivr.com` üzerinden doğrulandı.
- Dosya metin olarak ayrıştırıldı (çalıştırılmadı). Sonuç: **tam 1000 sınıf, 0–999 arası eksiksiz indeksler**.
- Paketin kendi kodunda (`dist/index.js`) `classify` sonucundaki `className` değeri doğrudan `IMAGENET_CLASSES[indeks]` dizesidir. Yani `className` eş anlamlıları da içeren **tam dizedir**, örneğin `"pop bottle, soda bottle"`. Sözleşmedeki "içeriyorsa" kuralı bu tam dize üzerinde çalışır.
- Tüm anahtar kelimeler bu gerçek listeye karşı betikle taranmıştır (bölüm 2).

## 2. Eşleme tablosu (anahtar kelime → yakaladığı gerçek ImageNet sınıfları)

Her anahtar kelime listeyi taranarak kontrol edildi ve **her biri yalnızca 1 sınıf** yakalıyor. Hiçbir sınıf iki anahtar kelimeyle eşleşmiyor, plastik–kâğıt çakışması yok.

### Plastik (10 anahtar kelime)

| Anahtar kelime | Yakaladığı sınıf (indeks: ad) | Gerekçe ve dikkat |
|---|---|---|
| `water bottle` | 898: water bottle | Su şişesi. Metal matara da bu sınıfa düşebilir (kategori yanlış olur). |
| `pop bottle` | 737: pop bottle, soda bottle | Gazoz, kola şişesi. Cam gazoz şişesi de olabilir. |
| `pill bottle` | 720: pill bottle | İlaç şişesi, genelde plastik. |
| `plastic bag` | 728: plastic bag | Plastik poşet. |
| `bottlecap` | 455: bottlecap | Şişe kapağı, çoğu plastik. Metal (bira/şişe) kapak da aynı sınıfa girebilir. |
| `water jug` | 899: water jug | Su sürahisi, bidon. Cam/seramik de olabilir. |
| `lotion` | 631: lotion | Losyon, krem şişesi (plastik ambalaj). |
| `sunscreen` | 838: sunscreen, sunblock, sun blocker | Güneş kremi şişesi/tüpü. |
| `soap dispenser` | 804: soap dispenser | Sıvı sabun şişesi. |
| `ballpoint` | 418: ballpoint, ballpoint pen, ballpen, Biro | Tükenmez kalem, gövdesi plastik. Gerçekte karma atıktır, bkz. bölüm 3. |

### Kâğıt (8 anahtar kelime, karton dahil)

| Anahtar kelime | Yakaladığı sınıf (indeks: ad) | Gerekçe ve dikkat |
|---|---|---|
| `envelope` | 549: envelope | Zarf. |
| `paper towel` | 700: paper towel | Kâğıt havlu. Kullanılmış/kirli ise geri dönüşmez (öğretmen konuşma konusu). |
| `toilet tissue` | 999: toilet tissue, toilet paper, bathroom tissue | Tuvalet kâğıdı rulosu. |
| `carton` | 478: carton | Karton kutu, süt/meyve suyu kutusu. (Süt kutusu aslında kâğıt-plastik-alüminyum karışımıdır.) |
| `book jacket` | 921: book jacket, dust cover, dust jacket, dust wrapper | Kitap kapağı, ciltsiz kitap, kâğıt kapak. |
| `comic book` | 917: comic book | Çizgi roman, dergi benzeri basılı kâğıt. |
| `crossword` | 918: crossword puzzle, crossword | Bulmaca, gazete gibi basılı kâğıt. |
| `menu` | 922: menu | Menü, broşür gibi basılı kâğıt. |

**Özet:** 2 kategori (`plastik`, `kagit`), toplam **18 anahtar kelime**. 1000 sınıfın dağılımı: 10 plastik, 8 kâğıt, **982 diğer**. Yani model neredeyse her şeyi "diğer" sayar. Bu bilinçli bir tercihtir (yanlış eşleşmeyi azaltmak için).

### Bilerek kullanılmayan anahtar kelimeler (betikle ölçüldü)

| Kelime | Listede kaç sınıfı yakalar | Neden kaçınıldı |
|---|---|---|
| `bag` | 9 | `plastic bag` yanında `mailbag`, `punching bag`, `sleeping bag`, `bagel`, `cabbage butterfly`, `head cabbage`, `ashcan...` |
| `box` | 6 | `box turtle`, `boxer`, `squeeze box`, `mailbox`, `pencil box`, `icebox` |
| `paper` | 3 | `letter opener, paper knife` (harf açacağı) de yakalanır |
| `notebook` | 1 | Tek sınıf ama **dizüstü bilgisayardır** (681: notebook, notebook computer), defter değil |
| `can` | 36 | Hayvan adlarının çoğu (`american`, `toucan`, `African...`) ve `can opener` |
| `cup` | 3 | `porcupine` ve `measuring cup` yakalanır, ayrıca `cup` kâğıt/plastik/seramik ayırmaz |
| `bottle` | 7 | `beer bottle`, `wine bottle` (cam) ve `corkscrew, bottle screw` yakalanır |
| `pen` | 17 | `penguin`, `Appenzeller`, `can opener`, `carpenter`, `suspension bridge`... |
| `book` | 6 | `bookcase`, `bookshop`, `notebook computer`, `wallet...notecase` |
| `packet` (tek sınıf) | 1 | Seçilmedi: cips/çerez paketi (metalize plastik) ile çay/ilaç kutusu (kâğıt) aynı sınıfa düşer, kategori yanlış çıkabilir. "Diğer" olarak kalması daha dürüst. |
| `plate`, `tray`, `bucket`, `crate` | — | Plastik/kâğıt/metal ayırt edilemez, atık olmayan nesneler de var |

Diğer kalan ve bilinçli olarak eşlenmeyen bazı sınıflar: `beer bottle`, `wine bottle` (cam), `milk can` (metal), `whiskey jug`, `rubber eraser`, `pencil box`, `binder`, `fountain pen`, `balloon`, `syringe` (tıbbi atık), `hair spray`, `lighter`, `mixing bowl`, `measuring cup`, `cup`, `coffee mug`, `ashcan` (çöp kutusu nesnesi, çöp değil).

## 3. Zayıf noktalar

Öğrencilerin okulda en sık göstereceği şeylerin çoğunun ImageNet'te iyi bir karşılığı yoktur. Bunlar **modelin eksiği**, tablonun eksiği değildir. Etiket tablosu olmayan sınıfı eşleyemez.

Not: Aşağıda "ölçüldü" denen satırlar yalnızca bölüm 5'teki 6 görselin sonucudur. Diğerleri tahmindir, kesin değildir.

| Nesne | ImageNet karşılığı | Ne olabilir / neden belirsiz |
|---|---|---|
| **Konserve / metal kutu** | **Yok.** En yakınları `milk can` (süt güğümü) ve `can opener` | **Ölçüldü (1 görsel):** parlak konserve kutusu `oil filter` (%92) çıktı, ikinci `can opener`. Sonuç "diğer". Zaten metal kategorisi tanımlı değil. Beklenen davranış: "Bu atık türü tanımlı değil". |
| **Kalem (kurşun, keçeli, tükenmez)** | Sadece `ballpoint` (tükenmez) ve `fountain pen`. Kurşun/keçeli kalem sınıfı yok | Kalem küçük ve ince olduğu için görüntüde az piksel kaplar. Tükenmez kalem `ballpoint` çıkarsa "plastik" der, ama kalem karma atıktır. Kurşun kalem muhtemelen `ballpoint`, `rubber eraser`, `pencil sharpener` gibi sınıflara kayar (ölçülmedi). |
| **Plastik kalem** | Yukarıdaki gibi `ballpoint` | Kalemin plastik gövdesi doğru ama içindeki mürekkep, metal uç nedeniyle gerçekte "karma". Model bunu ayırt etmez. |
| **Defter** | **Yok.** `notebook` = dizüstü bilgisayar. En yakınları `binder`, `book jacket`, `comic book` | Defter kapağı ve içi ayrı ayrı farklı sınıflara düşebilir. Açık defter `book jacket`/`comic book` (kâğıt) çıkabilir, kapalı spiralli defter `binder` (diğer) çıkabilir. Ölçülmedi. |
| **A4 kâğıt (tek yaprak)** | **Yok.** Düz beyaz kâğıdın sınıfı yok | **Ölçüldü (1 görsel, dağınık beyaz kâğıt yığını):** `wall clock` (%51), `walking stick`, `umbrella`. Sonuç "diğer". Düz beyaz yüzey modele neredeyse hiçbir şey vermez. Tek yaprak çoğu zaman `envelope`, `menu`, `paper towel` ya da `book jacket` gibi bir şeye kayabilir veya "emin değilim" çıkar (tahmin, ölçülmedi). |
| **Kâğıt bardak** | Yalnızca `cup` (968), `coffee mug` | `cup` sınıfı seramik/cam/plastik/kâğıt bardağı ayırmaz. `cup` bilerek eşlenmedi, sonuç "diğer" olur. Karton kapaklı bardak `carton` da diyebilir (ölçülmedi). |
| **Plastik bardak, plastik kap/tabak** | `cup`, `plate`, `mixing bowl`, `measuring cup`, `tray` | Hepsi malzeme-bağımsız sınıflar, bu yüzden eşlenmedi. "Diğer" çıkar. |
| **Pet şişe kapağı** | `bottlecap` var | Küçük bir nesne, kameraya yakın tutulmalı. Metal kapaklar da aynı sınıfa girer. Ölçülmedi. |
| **Cam şişe** | `beer bottle`, `wine bottle` var | Bilinçli olarak "diğer" (cam kategorisi yok). Öğrenci bunu plastik sanabilir, bu da güzel bir tartışma konusu. |
| **Cips/çerez paketi, ambalaj** | `packet` (belirsiz) | Kategori seçilemedi (bkz. bölüm 2), "diğer" olur. |
| **Karton rulo, yumurta kolisi, kâğıt poşet** | Doğrudan sınıf yok | `toilet tissue`, `carton`, `paper towel` ile karışabilir ya da hiç tanınmayabilir (ölçülmedi). |

### Genel sınırlamalar

- MobileNet atık için eğitilmedi, 1000 genel nesneyi tanır. Plastik/kâğıt eşlemesi bizim yaptığımız kaba bir **etiket → malzeme tahminidir**: aynı sınıf farklı malzemeden olabilir (örneğin `water bottle` metal matara olabilir).
- Arka plan ve ışık sonucu çok değiştirir. Tek bir nesnenin tek karedeki tahmini güvenilir değildir, sözleşmedeki "4 tahmin üst üste" kuralı bu yüzden önemlidir.
- Güven eşiği (varsayılan 0,5) altındaki sonuçlar "emin değilim" olur. Bu, yanlış eşlemeyi azaltır ama bazı doğru nesneler de belirsiz kalır.

## 4. Öğretmen için pratik öneri

**Atölyede daha güvenli denenebilecek nesneler** (hepsi kendi sınıfı olan nesneler):

- Plastik: **su şişesi** (şeffaf, etiketsiz ya da etiketli), **gazoz/kola şişesi**, **plastik poşet**, ilaç şişesi (boş, temiz).
- Kâğıt: **zarf**, **karton kutu**, **kâğıt havlu**, tuvalet kâğıdı rulosu, çizgi roman/dergi.

**Ölçüm sonucu (bölüm 5):** zarf, karton kutu, su şişesi ve plastik poşet ayrı birer görselle doğru kategoriye düştü. Bu sadece ortamı iyi bir fotoğrafın sonucudur, canlı kamera için bir garanti değildir.

**Önerilen yöntem:**
1. Nesneyi sade ve açık renkli bir arka planın önüne, kameraya yakın ve iyi ışıkta tutun. Nesne ekranın büyük kısmını kaplamalı.
2. Atölyeden **önce** kendi nesnelerinizle deneyin. Hangi nesnenin hangi etiketi verdiğine bakın, güvenilir olmayanı listeden çıkarın.
3. **Tek yaprak A4 kâğıt, defter, konserve kutusu, kâğıt/plastik bardak** ile başlamayın. Bunlar modeli şaşırtacağı için ilk başarıyı bozar.

**Zayıf noktaları dersin parçası yapın:** Planın 40–70. dakikası "modeli şaşırtma deneyleri". Konserve kutusu, düz kâğıt ve defter bu bölüm için iyi örneklerdir: "Neden yanlış anladı? Model ne gördü? Bu nesne için hangi veriyi toplamamız gerekirdi?" Hata, yapay zekânın eğitim verisine bağlı olduğunu anlatmak için iyi bir fırsattır.

**Öğrencilere söylenecek not:** Uygulama nesnenin *şeklini* tanır, malzemesini bilmez. Su şişesi diye metal matarayı da gösterebilir. Doğru kutuyu seçmek için yine insanın kontrolü gerekir.

## 5. İsteğe bağlı gerçek model denemesi (küçük örnek)

> **Örnek sayısı çok küçük (6 görsel), bu bir istatistik değildir.** Doğruluk yüzdesi hesaplanmamıştır. Sadece "model şu görselde şu etiketi verdi" gözlemidir.

**Yöntem:** Wikimedia Commons'tan 6 serbest lisanslı görsel (500 piksel genişlikli küçük sürümler) indirildi. Scratchpad içinde yerel kurulumla (`@tensorflow/tfjs@4.22.0`, `@tensorflow-models/mobilenet@2.1.1`, CPU arka ucu, Node.js) MobileNet v1 (alpha 1.0, sayfanın varsayılanıyla aynı) çalıştırıldı, `labels.js` aynen yüklenip kategoriye çevrildi. Global kurulum yapılmadı.

| Görsel (Commons) | Lisans | Modelin ilk 3 tahmini (güven) | Çıkan kategori (ilk tahmin) |
|---|---|---|---|
| Bottle of Water.jpg (su şişesi) | CC0 | water bottle (%96,5); vase (%1,6); water jug (%1,1) | **plastik** (doğru) |
| Plastic shopping bag of Sakae.JPG (poşet) | CC0 | plastic bag (%81,1); paper towel (%7,1); oxygen mask (%3,7) | **plastik** (doğru) |
| Briefumschlag (fcm).jpg (zarf) | CC BY-SA 2.5 | envelope (%98,9); binder (%0,4); carton (%0,3) | **kâğıt** (doğru) |
| Cardboard box.jpg (karton kutu) | CC BY-SA 4.0 | carton (%97,0); crate (%1,7); file cabinet (%0,8) | **kâğıt** (doğru) |
| Scattered white paper (Unsplash).jpg (kâğıt yaprakları) | CC0 | wall clock (%51,2); walking stick (%9,4); umbrella (%7,5) | **diğer** (beklenen kâğıt, **yanlış**; eşik 0,5 üstünde olduğu için "belirsiz" de olmaz) |
| Konservendose-1.jpg (konserve kutusu) | CC BY-SA 3.0 | oil filter (%92,0); can opener (%3,7); hamper (%1,2) | **diğer** (zaten metal, tanımlı değil) |

**Çıkarılabilecekler (sadece gözlem):**
- Sınıfı doğrudan olan, temiz arka planlı stüdyo benzeri fotoğraflarda 4/4 nesne doğru kategoriye düştü ve güven yüksekti (%81–99).
- Düz beyaz kâğıt ve konserve tanınmadı, bu bölüm 3'teki tahminle uyumlu.
- Önemli uyarı: konserve kutusuna **%92 güvenle yanlış sınıf** verildi (`oil filter`). Eşik tek başına yanlış tanımayı engellemez; yüksek güven her zaman doğru demek değildir.
- Bu görseller internet fotoğrafıdır. Sınıf bilgisayarındaki gerçek kamera, ışık, el ve arka plan ile sonuç **ölçülmedi** ve çok daha kötü olabilir. Gerçek nesneli canlı test ekibin yapacağı adımdır.

Görsellerin Commons sayfaları: `commons.wikimedia.org/wiki/File:Bottle_of_Water.jpg`, `File:Plastic_shopping_bag_of_Sakae.JPG`, `File:Briefumschlag_(fcm).jpg`, `File:Cardboard_box.jpg`, `File:Scattered_white_paper_(Unsplash).jpg`, `File:Konservendose-1.jpg`. CC BY-SA görseller yalnızca test için kullanıldı, projeye dahil edilmedi.

## 6. Doğrulanamayanlar

- Gerçek kamera ve gerçek nesneyle canlı doğruluk: **doğrulanamadı / ölçülmedi.**
- Kalem, defter, kâğıt bardak, pet kapağı, cips paketi gibi nesnelerin hangi sınıfa düştüğü: **ölçülmedi**, tablodaki ilgili yorumlar tahmindir.
- `app.js` ile gerçek entegrasyon (sözleşmedeki eşleşme kuralı) Ajan 2'nin işidir. Burada kural, aynı mantıkla (`className.toLowerCase().includes(anahtar)`) betikte uygulanıp denendi.
