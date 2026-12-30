# Lisanslar ve atıflar

Bu depo üçüncü taraf kitaplık, model ya da yazı tipi dosyası içermez. Sayfa bunları çalışırken aşağıdaki kaynaklardan indirir. `test/offline-build.py` çalıştırılırsa yerel kopyalarını lisans metinleriyle birlikte oluşturur.

| Bileşen | Sürüm | Lisans | Kaynak |
|---|---|---|---|
| TensorFlow.js | 4.22.0 | Apache-2.0 | npm `@tensorflow/tfjs` |
| MobileNet sarmalayıcısı | 2.1.1 | Apache-2.0 | npm `@tensorflow-models/mobilenet` |
| MobileNet V2 (alpha 1.0, 224) ağırlıkları | - | Apache-2.0 | [Kaggle Models: google/mobilenet-v2](https://www.kaggle.com/models/google/mobilenet-v2) |
| Baloo 2 | Google Fonts | SIL OFL 1.1 | [The Baloo 2 Project Authors](https://github.com/EkType/Baloo2) |
| Nunito | Google Fonts | SIL OFL 1.1 | [The Nunito Project Authors](https://github.com/googlefonts/nunito) |

## Eğitim verisi

`site/kafa.js` ve `site/merkez.js` yalnızca sayısal değerler içerir. Bu değerler, Hugging Face'teki `TrashBusters/combined` veri setinden seçilen 15.000 görüntüyle hesaplanmıştır. Veri kartı, lisansı MIT olarak bildirir ve şu kaynakları sayar:

- TrashNet (Gary Thung ve Mindy Yang)
- Recyclable and Household Waste Classification (Kaggle)
- The Garbage Dataset / Garbage Classification V2 (Suman Kunwar, arXiv:2602.10500)
- TriCascade WasteImage (Kaggle)

Kaynak veri setlerinin lisansları kendi sayfalarından ayrıca doğrulanmamıştır. README'deki ekran görüntüsünde kameraya gösterilen fotoğraf da `TrashBusters/combined` veri setindendir.
