# Etiket Çeviri Notları (Ajan 6)

Dosya: `site\etiketler-tr.js` (`window.ATIK_ETIKET_TR`). Anahtar, ImageNet `className` dizesinin tamamıdır (eş anlamlılarıyla).

## Belirsiz bırakılan girdiler (2)

Değer olarak İngilizce adın ilk eş anlamlısı bırakıldı. Doğru Türkçe karşılıktan emin olunamadı, uydurma kelime üretilmedi.

| İndeks | Anahtar | Dosyadaki değer | Not |
|---|---|---|---|
| 20 | `water ouzel, dipper` | `water ouzel` | Kuşun yaygın Türkçe adı kesin doğrulanamadı ("su serçesi" / "dere kuşu" arasında kaldı) |
| 358 | `polecat, fitch, foulmart, foumart, Mustela putorius` | `polecat` | Yaygın bir Türkçe adı yok. Kokarca (skunk, 361) ile karışmasın diye bilerek kullanılmadı |

## Açıklayıcı / yaklaşık çeviriler (kontrol edilmesi iyi olur)

Tam karşılığı olmayan ya da adı yaygın olmayan, kısa açıklamayla verilen girdiler:

- Kuş ve hayvan: coucal = "coucal (guguk kuşu türü)", limpkin = "limpkin (bataklık kuşu)", dowitcher = "dowitcher (kıyı kuşu)", oystercatcher = "istiridye avcısı kuş", red-breasted merganser = "kızıl göğüslü ördek", junco = "junko kuşu", house finch = "ev ispinozu", barracouta = "snoek balığı", gar = "uzun burunlu gar balığı", tench = "kadife balığı", eft = "genç semender", tusker = "büyük dişli fil", hartebeest = "hartebeest antilobu", isopod = "izopod (küçük kabuklu)".
- Köpek ırkları: Türkçede yerleşik adı olmayanlar İngilizce ırk adı korunup "köpek", "çoban köpeği" ya da "teriyer" gibi bir ek aldı (ör. "Rhodesian ridgeback (köpek)", "Groenendael çoban köpeği").
- Eşyalar: bearskin = "ayı postlu askerî şapka", bell cote = "küçük çan kulesi", megalith = "dev taş yapı", pickelhaube = "sivri uçlu Alman miğferi", shoji = "Japon kâğıt kapısı", stupa = "Budist stupa anıtı", maypole = "süslü bahar direği", solar dish = "güneş enerjisi çanağı", mitten = "tek parmaklı eldiven".
- Yiyecek: custard apple = "kremalı tropik meyve", acorn squash = "palamut kabağı", trifle = "kremalı tatlı", meat loaf = "kıyma ekmeği", bagel = "bagel (halka ekmek)", pretzel = "pretzel (kıvrık çörek)".
- Bitki: yellow lady's slipper = "sarı orkide (kadın terliği)".

## Karşılaşılan zorluklar

1. **Listede 1000 sınıf var ama yalnızca 999 benzersiz dize var.** `crane` hem kuş (indeks 134) hem inşaat vinci (indeks 517) olarak geçiyor ve className dizesi aynı. JS nesnesinde tek anahtar olabildiği için "tam 1000 anahtar" mümkün değil. Bu girdi `"crane": "vinç / turna"` biçiminde iki anlamı birlikte veriyor. `classify` yalnızca `className` döndürdüğü için sayfa iki sınıfı ayıramaz. Her ikisi de atık kategorilerine bağlı değildir.
2. **`notebook` ve `laptop` aynı çeviriyi aldı** ("dizüstü bilgisayar"). Bu görevde özellikle istenen bir istisnadır.
3. **Ayırt edici tutulan yakın sınıflar**: bassinet "bebek sepeti" / cradle "beşik" / crib "bebek yatağı"; breastplate "göğüs zırhı" / cuirass "metal gövde zırhı"; doormat "kapı paspası" / swab "yer paspası"; paddle "kano küreği" / shovel "bahçe küreği"; dock "rıhtım" / pier "iskele"; cassette player "kasetçalar" / tape player "teyp"; buckle "kemer tokası" / hair slide "saç tokası"; sunglass "güneş gözlüğü camı" / sunglasses "güneş gözlüğü"; maillot "mayo" / maillot, tank suit "tek parça mayo"; stove "mutfak ocağı" / space heater "elektrikli soba"; monitor "bilgisayar monitörü" / screen "tüplü ekran"; wood rabbit "pamuk kuyruklu tavşan" / hare "yaban tavşanı"; fire salamander "ateş semenderi" / spotted salamander "benekli semender".
4. Birden çok anlamı olan sözcükler ImageNet'teki görsel içeriğe göre seçildi: `pitcher` = sürahi, `mouse` = bilgisayar faresi, `ram` = koç, `bow` = yay, `plane` = rende (uçak değil), `pot` = çiçek saksısı, `hip` = kuşburnu, `ear` = başak.
5. Türkçe yazım: "kâğıt" (kâğıt havlu, tuvalet kâğıdı, Japon kâğıt kapısı), "dükkânı", "rüzgâr gülü", "askerî" şapkalı yazıldı. Özel adlar (köpek ırkları, ülkeler, Model T, Noel) büyük harfle başlıyor, diğerleri küçük harfle.
6. Çeviri bilgi birikimiyle elle yapıldı. Toplu çeviri servisi kullanılmadı ve her satırın İngilizce ilk eş anlamlısı, betikle sınıf listesinin ilgili indeksiyle birebir karşılaştırıldı (1000/1000 uyumlu), yani satır kayması yok.
7. Alkollü içecek sınıfları (red wine, wine bottle, beer bottle, beer glass, whiskey jug) çocuklara gösterileceği için sade ve nötr çevrildi.
