# ♻️ Future Spark: Yapay Zekâ Atık Ayrıştırıcı

**Kameraya bir eşya tut, yapay zekâ hangi geri dönüşüm kutusuna gideceğini söylesin. Tanımadığı eşyayı da ona sen öğret.**

🔗 **[Canlı dene](https://future-spark-atik.netlify.app)** (Chrome veya Edge, kamera izni gerekir)

![Uygulamanın kameraya gösterilen bir eşyayı tanıdığı ekran](docs/ekran.png)

*Ekran görüntüsünde kameraya canlı bir eşya yerine veri setinden bir fotoğraf gösterildi.*

Future Spark, ortaokul öğrencilerine yapay zekânın nasıl öğrendiğini ve nerede yanıldığını göstermek için tasarlanmış bir atölye uygulamasıdır. Tarayıcıda çalışır; kurulum ve öğrenci hesabı istemez.

## Neler yapıyor?

- **Tanır:** Eşyayı Plastik, Kâğıt, Cam veya Diğer kutusuna yönlendirir ve ne kadar emin olduğunu gösterir.
- **Öğrenir:** Öğrenci eşyanın adını yazar, kutusunu seçer ve birkaç saniyede örnek çeker.
- **Paylaşır:** Eğitmen onaylarsa öğretilen eşya bütün sınıfın cihazlarında tanınır.
- **"Emin değilim" der:** Güveni düşükse tahmini kesin sonuç gibi sunmaz.

## Gizlilik

Kamera görüntüsü cihazdan çıkmaz, fotoğraf saklanmaz. Bir eşya öğretildiğinde onaya yalnızca adı, atık türü, görüntüden hesaplanan sayılar, model sürümü ve rastgele bir cihaz kodu gönderilir.

## Nasıl çalışıyor?

```
Kamera → MobileNet V2 → 1280 sayılık "parmak izi" ─┬→ 4 sınıflı atık sınıflandırıcı
                                                   └→ öğretilen eşyalarla karşılaştırma
                                                                  ↓
                                                      doğru geri dönüşüm kutusu
```

Hazır MobileNet V2 modelinin üstüne, 15.000 atık görüntüsüyle eğittiğim küçük bir sınıflandırıcı ekledim. Öğretilen eşyalar modeli yeniden eğitmez; yeni görüntü, kaydedilen örneklere benzerliğiyle tanınır.

**Kullanılanlar:** JavaScript, TensorFlow.js, Netlify Functions, Netlify Blobs

## Ne kadar doğru?

| Ölçüm (eğitimde kullanılmayan 4.277 görüntü) | Sonuç |
|---|---|
| Her görüntüde karar verdiğinde doğruluk | %86,3 |
| Yalnızca %70 ve üzeri güvenle karar verdiğinde doğruluk | %92,6 (görüntülerin %81,6'sı) |

Bu sonuçlar veri setinin kendi fotoğraflarına aittir. Gerçek kamerada ışık, açı ve arka plan sonucu değiştirir; sınıf ortamındaki doğruluğu henüz ölçmedim.

## Bilgisayarında çalıştır

Python kuruluysa:

```bash
python -m http.server 8000 --directory site
```

Ardından `http://localhost:8000` adresini aç. Model ilk açılışta internetten iner. Bu yöntemde öğrettiğin eşyalar yalnızca kendi cihazında kalır.

Testler için Node.js 22.12 veya üstü gerekir:

```bash
npm install
npm test
```

## Klasörler

| Klasör | İçerik |
|---|---|
| [`site/`](site/) | Öğrenci sayfası ve tanıma kodu |
| [`netlify/`](netlify/) | Ortak eşya havuzunun sunucu kodu |
| [`materyal/`](materyal/) | 120 dakikalık atölye için öğretmen kılavuzu, deney kartları ve eşya öğretme görevi |
| [`test/`](test/) | Testler ve yayın paketini üreten betik |

Eğitmen onay sayfası bu depoda yer almaz.

## Bilinen sınırlar

- "Atık yok" sınıfı henüz yok; uygulama başlangıçta arka planı öğrenir, yine de boş zemine bazen "kâğıt" diyebilir.
- Malzemeyi değil görüntüyü değerlendirir; cam ile plastiği karıştırabilir. Denemelerimde yeşil bir plastik şişeye "cam" dedi.
- Eşya adı filtresi her uygunsuz sözcüğü yakalayamaz; bu yüzden eğitmen onayı gerekir.

## Geliştiren ve lisans

[Ngolo7aydin](https://github.com/yusufaydin252548-glitch) tarafından geliştirildi.

Bu proje açık kaynaktır: [MIT lisansıyla](LICENSE) kullanabilir, değiştirebilir ve paylaşabilirsin. Kullanılan model, veri seti, yazı tipleri ve ekran görüntüsündeki fotoğraf kendi lisanslarına tabidir: [LICENSES.md](LICENSES.md)
