# Anlatım Notları: "Yapay zekâ nasıl öğrenir?" (0-20 dk)

**Future Spark** | Yapay Zekâ Atık Ayrıştırıcı atölyesi | Eğitmen konuşma notları

> Bu notlar bir metin değil, **konuşma iskeletidir**. Kendi cümlelerinizle söyleyin. Kısa cümleler, çok soru, az terim. Eğitmen cümleleri "..." içinde verilmiştir.

## Zaman çizelgesi

| Zaman | Bölüm |
|---|---|
| 0-2 | Açılış: günün sorusu |
| 2-8 | Veri seti ve sınıflandırma + **Etkinlik 1: "Yapay zekâ olan sen"** |
| 8-13 | Olasılık + **Etkinlik 2: "Kaç eminsin?"** |
| 13-16 | Hazır eğitilmiş model + **Etkinlik 3: "Hiçbiri" tuzağı** + **"Şekil mi, malzeme mi?"** sorusu |
| 16-20 | **Etkinlik 4: "Eğer-ise" oyunu**, yanlılık notu, geçiş |
| 83 (ayrı, 2-3 dk) | **"Model nasıl öğrenir ve biz ona nasıl öğretiriz?"** (eşya öğretme görevinin girişi; dosyanın sonuna yakın) |

---

## 0-2 dk: Açılış

"Merhaba, biz Future Spark ekibiyiz. Bugün bir yapay zekâyı sınayacağız. Elimizde çöpler var: plastik, kâğıt, cam, başka şeyler. Soru şu: Bir makine bir çöpün plastik mi kâğıt mı olduğunu nasıl anlar?"

Birkaç cevap alın (kimse "yapay zekâ bilir" demiyorsa siz sorun: "Peki yapay zekâ bunu nereden bilir?"). Cevapları tahtaya yazmayın, geçin.

---

## 2-8 dk: Veri seti ve sınıflandırma

### Günlük benzetme: küçük kardeş ve hayvan kartları
"Küçük bir çocuğa kedi ve köpeği nasıl öğretirsiniz? Bir kez göstermek yetmez. Birçok kedi, birçok köpek gösterirsiniz: büyük, küçük, siyah, beyaz. Bir süre sonra daha önce hiç görmediği bir kediyi de tanır."

### Veri seti nedir?
"Yapay zekâ için bu örnekler **veri seti**. Bir sürü fotoğraf ve her fotoğrafın yanında 'bu şu' yazan bir etiket."

### Sınıflandırma nedir?
"Yeni bir fotoğraf gelince, yapay zekâ onu hangi **gruba** (sınıfa) koyacağına karar verir. Buna **sınıflandırma** diyoruz. Bizim atölyemizdeki kutular: plastik, kâğıt, cam, diğer."

### Etkinlik 1: "Yapay zekâ olan sen" (yaklaşık 5 dk)

**Amaç:** Az örneğe bakarak karar vermenin zor olduğunu, çok örnekle kolaylaştığını yaşamak.

**Hazırlık (atölyeden önce):** Kartlar hazırlayın (yaklaşık 4x4 cm). Her karta bir şekil ve renk çizin. Gizli kural: **A grubu = köşesiz şekiller (daire, oval, bulut)**, **B grubu = köşeli şekiller (kare, üçgen, yıldız)**. Kural öğrencilere söylenmez.

- **Eğitim kartları** (arkasında "A" veya "B" yazılı): A için 4 örnek, B için 4 örnek.
- **Sınav kartları** (arkası boş, 6 adet): 2 net daire/kare, 2 üçgen/oval, **2 zor kart**: köşeleri çok yuvarlatılmış bir kare ve yarım daire.

**Yapılışı:**
1. Sınıfı iki yarıya bölün. **Yarı 1 yalnızca 2 eğitim kartı** (1 A, 1 B), **Yarı 2 8 eğitim kartı** görür. Hiçbirine kural söylenmez.
2. Her öğrenci sınav kartlarını "A mı, B mi?" diye ayırır, ve her karar için **ne kadar emin olduğunu** (örn. "çok", "biraz", "hiç") yazar.
3. Cevapları açın.

**Sormak için sorular:**
- "Hangi yarı daha çok doğru buldu? Neden?"
- "Hangi kartlarda tereddüt ettiniz?" (zor kartlar)
- "Biz tam bir 'yapay zekâ' gibi davrandık: örneklere baktık, bir **kural** çıkardık."

**Çıkarım (söyleyin):** "Yapay zekâ da böyle. Ne kadar çok ve çeşitli örnek görürse o kadar iyi. Az örnekle ya da hiç görmediği tipte bir nesneyle yanılabilir."

> Zor kartlar tartışmayı açar; kimseyi "yanlış" diye yargılamayın.

---

## 8-13 dk: Olasılık, yani "Güven %92" ne demek?

### Benzetme: hava durumu
"Hava durumu 'yarın %90 yağmur' dediğinde yağmur kesin yağacak mı? Hayır. Ama büyük ihtimal. Yapay zekâ da böyle konuşur: 'Bence bu %92 plastik.' Bu, modelin **kendi puanı**; **kesinlik değil**."

### Basit anlatım
- Model bir fotoğrafa baktığında birçok seçeneğe puan verir. Puanların toplamı 100'dür: biri yükselirse diğerleri düşer.
- En yüksek puanlı seçenek tahmindir. O puana biz "**güven**" diyoruz (sayfada **Güven** yazar).
- Puan yüksekse model "buna epey eminim" diyor demektir. Ama **yüksek puan yanlış olamaz demek değildir**; bir model çok emin olup yine de yanılabilir.

### Etkinlik 2: "Kaç eminsin?" (yaklaşık 4 dk)

1. Eğitmen bir nesneyi kısmen kapalı gösterir (örneğin torbanın içinden yalnızca üst kısmı görünen bir şişe).
2. Öğrencilere sorun: "Bu üç şeyden hangisi? **Şişe / bardak / sprey.**"
3. Her öğrenci kâğıda **toplamı 100** olacak şekilde puan dağıtır. Örnek: Şişe 70, Bardak 20, Sprey 10.
4. Nesneyi tam gösterin; puanlar nasıl değişirdi? Birkaç öğrenciden okumasını isteyin.

**Çıkarım:** "Siz de bir olasılık hesabı yaptınız. Yeni bilgi gelince puanlarınız değişti. Model de görüntü değişince puanlarını değiştirir. Ekranda göreceğiniz yüzde, modelin böyle bir puanı."

> **Dikkat:** "Güven %90 ise 100 denemenin 90'ında doğru bulur" demeyin. Bu doğru olmayabilir; model gerçekte olduğundan daha emin görünebilir. Bunu "Kaç eminsin?" ve sonra denemelerle keşfedeceğiz diye bağlayın.

---

## 13-16 dk: Model hazır eğitilmiş, biz kullanıyoruz

### Benzetme: yeni gelen öğrenci
"Sınıfa başka okuldan yeni bir arkadaş geliyor. Orada binlerce şey öğrenmiş. Biz ona **öğretmiyoruz**, ona sadece sorular soruyoruz ve cevaplarını kullanıyoruz. Bugün de böyle: bir model var, **önceden eğitilmiş**."

### Neyi bilmeleri yeterli?
- "Bu modelin adı **MobileNet**. Google'ın hazırladığı, çok sayıda fotoğrafla (bir milyondan fazla etiketli fotoğraf) eğitilmiş bir model."
- "Model **1000 farklı nesne** adını tanıyacak şekilde eğitilmiş: köpek, ağaç, sandalye, su şişesi, zarf gibi."
- "Bu 1000 şeyin içinde 'plastik atık' ya da 'kâğıt atık' diye bir şey **yok**. Model sadece nesnenin adını tahmin eder (ör. 'su şişesi'). Biz de bir tablo yazdık: 'su şişesi → plastik kutusu'."
- "Biz modelin kendisini **eğitmiyoruz**. Sadece kullanıyoruz ve davranışını inceliyoruz. Atölyenin ilerisinde ona kendi örneklerimizi de ekleyeceğiz; onu da zamanı gelince anlatacağım."

> Bu atölyede öğrenciler model eğitmez. Başka platformlardan söz etmeyin. (İkinci yarıda öğrenciler modele **örnek ekler**; bu, modelin kendisini yeniden eğitmek değildir. Konuşma notu aşağıda: "83. dk".)

### Etkinlik 3: "Hiçbiri" tuzağı (yaklaşık 2 dk)
1. Sınıfa sorun: "Sadece iki seçenek var: **kedi** ya da **köpek**. Ben size bir ayakkabı gösteriyorum. Ne diyeceksiniz?"
2. Öğrenciler "ikisi de değil!" diyecek. Sonra: "Ama makine sadece bu iki seçeneği bildiği için **birini seçmek zorunda**. Bizim model 1000 şeyden birini seçer. Atık olmayan bir şey gösterirsem bile bir cevap verir."

**Çıkarım:** "Bu yüzden yapay zekânın cevabına bakarken 'Ben de aynı şeyi düşünüyor muyum?' diye sormalıyız."

### Ek soru: Şekil mi, malzeme mi? (yaklaşık 30 sn)
Elinize bir şişe alın. "Bu şişe plastik mi, cam mı? Nereden anladınız?" (Öğrenciler dokunarak, ağırlığından, parlaklığından diyecek.) Sonra:

"Kameranın bunların hiçbiri yok: yalnızca bir fotoğraf görüyor. Yapay zekâ **şekle bakıyor, malzemeye değil**. Cam gazoz şişesiyle plastik gazoz şişesi ona benzer görünebilir. Bakalım sayfa ne diyecek; bunu bugün deneyeceğiz."

(Bu soru Deney 6'ya, yaklaşık 55-60. dakikaya bağlanır. Cevabı şimdi vermeyin, sayfanın ne diyeceğini öğrencilere söylemeyin.)

---

## 16-20 dk: "Eğer-ise" ve kapanış

### Etkinlik 4: "Eğer-ise" hareket oyunu (yaklaşık 2 dk)
"Bir kural söylüyorum: **Eğer** ben mavi kalem kaldırırsam **ise** ayağa kalkın. **Eğer** kırmızı kalem kaldırırsam **ise** oturun." Birkaç tur oynayın, sonra çarpıtın: "**Eğer** hiçbir şey göstermezsem?" (Ne olacak? Kural tanımsız bırakmış!). Sonra:

"Bilgisayar da böyle kurallarla çalışır. Bizim sayfada kural şöyle:
**Eğer** yapay zekâ, ayarlanan **emin olma seviyesi** kadar emin değilse **ise** 'Emin değilim' yaz. **Değilse**, nesnenin adına bak ve doğru kutuya koy: plastik, kâğıt, cam ya da diğer."

"Bu kuralı atölyenin 65. dakikasında kâğıda yazacağız. Emin olma seviyesini kendi cihazınızda kaydırıcıyla siz değiştireceksiniz. Kuralın kodda nerede durduğunu ise ben ekrandan göstereceğim."

### Yanlılık ve etik (1-2 cümle, yaşa uygun)
"Bir yapay zekâ yalnızca gördüğü örneklerden öğrenir. Örneklerde hep aynı tip nesneler varsa, farklı olanları tanıyamaz ve haksız davranabilir. Bu yüzden bir yapay zekâyı yaparken örneklerin çeşitli olmasına dikkat edilir." Gerekirse ekleyin: "Bugünkü deneylerde de göreceğiz: ışık, arka plan ya da nesnenin şekli değişince sonuç değişebilir."

### Geçiş
"Şimdi bir yapay zekâyı karşımıza alıyoruz. Önce **tahmin** yazacağız, sonra deneyeceğiz. Yanılırsa ne mutlu bize, çünkü nedenini arayacağız. Sayfayı açıyoruz. **Başlat**'a basınca 'Hazırlanıyor…' yazısı çıkacak; 10-20 saniye sabırla bekleyeceğiz. Kameraya hep **tek nesne** göstereceğiz."

---

## 83. dk (yaklaşık 2-3 dk): Model nasıl öğrenir ve biz ona nasıl öğretiriz?

> Bu bölüm 0-20 dk'da değil, **83. dakikada**, eşya öğretme görevinin başında (panel turundan önce) söylenir. Kendi cümlelerinizle, kısa.

### Hatırlatma
"Başta söylemiştik: model hazır, **1000 nesne** biliyor. Köpek, sandalye, su şişesi, zarf... Ama bugün deneylerde gördünüz: bazı şeyleri bilmiyor ya da başka bir şey sanıyor. Cam kavanoz mesela: listede kavanoz yok. (Ön denemede ne çıktığına bakın; 'tanımıyor' ya da 'başka bir şey diyor' diyebilirsiniz.)"

### Biz ona nasıl öğretiriz?
"Modelin içine dokunmuyoruz, onu yeniden eğitmiyoruz. Ona **örnek ekliyoruz.** Şöyle çalışıyor:
1. Kameradan bir görüntü geliyor. Model o görüntüye bakıp bir **sayı listesi** çıkarıyor. Bu liste, görüntünün özeti gibi.
2. Siz 'Örnek çek' dediğinizde sayfa **görüntüyü değil, bu sayı listesini** saklıyor. Fotoğraf saklanmıyor.
3. Sonra yeni bir görüntü gelince sayfa yeni listeyi eskilerle **karşılaştırıyor**. Çok benziyorsa 'Bu, öğrettiğin cam kavanoz' diyor.
4. Sonra eşyanızın adı, kutusu ve bu sayılar **bana (eğitmene) onaya gelir**. Ben bakarım. **Onaylarsam** sınıftaki herkesin sayfası bu eşyayı tanımaya başlar. Onaylamazsam eşya yalnızca sizde kalır."

"Küçük kardeşe hayvan kartı gösterme oyununu hatırlayın (Etkinlik 1). Kartlar çoğaldıkça ve farklılaştıkça tanıma kolaylaşıyordu. Burada kartlar sizin çektiğiniz örnekler."

### Örnek sayısı ve çeşitliliği
- "**Bir kez, tek açıdan** gösterirseniz sayfa yalnızca o görünüşü bilir. Ya **farklı açılardan, uzaklıklardan, ışıkta** gösterirseniz? Bunu bugün **deneyeceğiz**. Sonucu görmeden ben de bilmiyorum: ölçmedik."
- "Her eşya için en az iki kez 'Örnek çek' yapacağız. Eşyayı döndürerek çekmek, bir fotoğraf yerine birkaç farklı görünüş vermek demek."
- "Birbirine benzeyen iki eşyayı öğretirseniz karışabilir. Neden? Bunu sunumda konuşacağız."

### Dürüst olun (söyleyin)
- "Bu yapay zekâ cam kavanozun **ne işe yaradığını** bilmiyor. Görüntünün sayılarını **benzetiyor**. Bu 'anlamak' mı? Sonunda konuşacağız."
- "Yanlış öğretirseniz yanlışı tekrar eder: sayfa size güveniyor. 'Çöp girerse çöp çıkar.'"
- "Her eşyayı her zaman doğru tanımayacak. Işık ve arka plan değişince tanımayabilir. Bunların hepsi bulgu."

### Gizlilik ve eğitmen onayı (kısa)
"Sayfa **fotoğrafınızı saklamıyor ve hiçbir yere göndermiyor**. Yalnızca sayıları saklıyor. Öğrettiğiniz eşya önce **kendi bilgisayarınızda** çalışır. Sonra eşyanın **adı, kutusu ve bu sayılar internet üzerinden bana onaya gelir**. Bunlarla birlikte yalnızca rastgele bir kod ve modelin sürüm bilgisi gider. Fotoğraf yok, sizin adınız yok."

"Yazdığınız **eşya adını** onaylanınca herkes görür. O yüzden adı eşyayı anlatan kibar bir sözcük yapalım, kimsenin adını ya da telefonunu yazmayalım. Sayfa da bazı adları kabul etmiyor, ama bu kontrol **kuralla** çalışıyor ve **her şeyi yakalayamaz**. Bu yüzden ben bakıyorum: **eşyanız ben onaylayınca herkese açılır**. Onaylamadığım eşya kimsede görünmez."

"İnternet ya da ortak kayıt çalışmazsa sayfa size **'Ortak kayıt kullanılamıyor'** der. O zaman eşyanız yalnızca sizin bilgisayarınızda kalır; çalışmaya devam eder, ama başkası görmez."

### Önce tahmin
Öğrencilere sorun: "Hangi eşyayı öğretmek isterdiniz? Sizce sayfa bu eşyayı **kaç örnekten sonra** tanır? Kâğıda tahmininizi yazın." (Cevabı doğru/yanlış diye yargılamayın. Sonra tahminle sonucu karşılaştıracaklar.)

---

## Eğitmen kontrol listesi (0-20 dk)

- [ ] Etkinlik 1 kartları hazır (10 eğitim + 6 sınav kartı; gizli kural: köşeli / köşesiz).
- [ ] Etkinlik 2 için bir nesne ve bir torba/örtü.
- [ ] Etkinlik 3 ek sorusu için bir şişe (plastik ya da cam; cam ise yalnızca eğitmen elinde).
- [ ] Kâğıt ve kalem (öğrenci başına küçük kâğıt).
- [ ] Mavi/kırmızı kalem (Etkinlik 4).
- [ ] Tahtada günün sorusu yazılı.
- [ ] 83. dk için: öğretmeye uygun bir eşya (cam eşya ise yalnızca eğitmen elinde) ve projeksiyonda sayfa açık; **öğretmeden önce** sayfanın o eşyaya ne dediğini ön denemede bildiniz.

## Sık sorulan çocuk sorular

| Soru | Önerilen cevap |
|---|---|
| "Yapay zekâ düşünür mü?" | "İnsan gibi düşünmez. Çok örnekten bir **örüntü** (benzerlik) bulur ve ona göre puan verir." |
| "Kamera görüntüsü bir yere gidiyor mu?" | "Sayfa görüntüyü senin cihazında işliyor, bir yere göndermiyor. Sayfanın en altında da böyle yazıyor. Ekibimiz testte kamera görüntüsü taşıyan bir ağ isteği görmedi. (Sonradan eklenen eşya öğretmede de görüntü gitmez; yalnızca eşyanın adı, kutusu ve sayıları eğitmen onayı için gönderilir.)" |
| "Neden İngilizce de yazıyor?" | "Model nesne adlarını İngilizce öğrenmiş. Biz Türkçesini ekledik; parantez içinde modelin kendi adı yazar. Bazı sınıflarda yalnız Türkçe ad görünür." |
| "Model nasıl bu kadar şey biliyor?" | "Çok sayıda fotoğrafa bakarak. Ama bildiği şeylerin sınırı var, 1000 nesneyle sınırlı." |
| "Cam kavanozu neden tanımıyor?" | "Modelin bildiği 1000 şeyin içinde kavanoz yok. Bu modelin bir sınırı. Biz de bunu bugün bulacağız ve **ona öğreteceğiz**." |
| "Sayfa fotoğrafımı saklıyor mu?" | "Hayır. Fotoğraf saklanmıyor ve hiçbir yere gönderilmiyor. Eşyanın görüntüsünden çıkan **sayılar** saklanıyor. Eşyanın adı, kutusu ve bu sayılar eğitmenin onayına gönderiliyor." |
| "Öğrettiğim başka bilgisayarda da görünür mü?" | "Önce yalnızca senin bilgisayarında. Eğitmen onaylarsa **herkesin bilgisayarında** görünür. Onaylamazsa ya da ortak kayıt çalışmıyorsa yalnızca sende kalır." |
| "Eğitmen neden bakıyor?" | "Çünkü bir eşyayı herkes görecek. Yanlış bir ad ya da yanlış bir kutu herkesi şaşırtır. Sayfanın ad kontrolü kurallarla çalışıyor ve her şeyi yakalayamaz. Bu yüzden son bakışı bir insan yapıyor." |
| "Eşyam neden 'Reddedildi' oldu?" | "Eşyanın adı ya da kutusu uygun bulunmamış olabilir. Eğitmene sor. Eşya sende çalışmaya devam eder. Aynı adla yeniden gönderemezsin, farklı bir ad dene." |
| "Bu yapay zekâ gerçekten öğrendi mi?" | "Bir yeni eşya için **örnek sayıları sakladı** ve yeni görüntüleri onlara benzetiyor. Bu, bir çocuğun kavanozun ne olduğunu anlamasından farklı. Ne kadar iyi çalıştığını bugün birlikte **gözlemleyeceğiz**." |
| "Yanlış öğretirsem ne olur?" | "Sayfa size güvenir ve yanlışı tekrar eder. Düzeltmek için eşyayı 'Sil' ve doğrusunu yeniden öğret." |
| "Tükenmez kalem neden plastik?" | "Biz tükenmez kalemin adını plastik kutusuna koyduk, çünkü gövdesi plastik. Ama içinde metal uç ve mürekkep de var. Sence doğru mu? Bu bir tartışma." |
| "Neden iki şeyi birden göstermeyelim?" | "Model bütün görüntüye bakıp bir ana tahmin veriyor. İki şey olunca şaşırabilir. Bunu bugün deneyeceğiz." |

---
*Future Spark | Yapay Zekâ Atık Ayrıştırıcı atölyesi*
