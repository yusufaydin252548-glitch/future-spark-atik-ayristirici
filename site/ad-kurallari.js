/* ==========================================================================
   Future Spark - Eşya adı kuralları (AtikAdKurallari)

   Tarayıcıda:  window.AtikAdKurallari
   Node'da:     module.exports   (sunucu, istemciye güvenmeden aynı dosyayı kullanır)

   Klasik script (ES2020), derleme yok, DOM yok, ağ yok. Hiçbir yöntem istisna fırlatmaz.

   Ana yöntem:
     AtikAdKurallari.kontrol(ad, kategori)
       -> { ok:true,  ad:"Cam kavanoz", uyarilar:[ "..." ], uyariKodlari:[ "..." ] }
       -> { ok:false, hata:"bos"|"kisa"|"uzun"|"karakter"|"yasakli"|"kisisel-bilgi"|"tekrar"|"sadece-sayi",
            mesaj:"Çocuğun anlayacağı Türkçe mesaj" }

   Bu kurallar bir "süzgeç"tir, mükemmel değildir: yasak sözcük listesi tam olamaz, yazım hileleri
   ve anlamsız ama zararsız adlar geçebilir. Bu yüzden sunucuda ayrıca EĞİTMEN ONAYI vardır.
   ========================================================================== */
(function (kok, fabrika) {
  'use strict';
  var modul = fabrika();
  if (typeof module === 'object' && module !== null && module.exports) { module.exports = modul; }
  if (kok) { kok.AtikAdKurallari = modul; }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  /* ========================================================================
     1) VERİ BÖLÜMÜ (düzenlenebilir)
     ------------------------------------------------------------------------
     Aşağıdaki listeler, adın "normalize edilmiş" halinde aranır. Normalize edilmiş halde:
       - her şey küçük harftir (Türkçe kurallarıyla),
       - Türkçe harfler sadeleşmiştir:  ı->i  ş->s  ğ->g  ü->u  ö->o  ç->c  â->a
       - harf yerine kullanılan karakterler harfe çevrilmiştir (0->o, 3->e, 4->a, 5->s, 7->t, @->a, $->s, !->i, 1->i ya da l)
       - art arda tekrarlanan harfler teke indirilir (kaavanoz -> kavanoz)
     Bu yüzden listelere HER ZAMAN ASCII ve küçük harfle, sadeleşmiş biçimde yazın
     (örnek: "küfür" -> "kufur", "şarap" -> "sarap").

     Üç tür giriş var:
       YASAK_TAM_TR / YASAK_TAM_EN : sözcüğün TAMAMI bu olursa yasak (kısa sözcükler için; masum sözcükleri vurmasın diye).
       YASAK_KOK    : sözcük bununla BAŞLARSA yasak (Türkçe ekler için). En az 4 harf olmalı.
       YASAK_ICERIR : sözcüğün İÇİNDE geçerse yasak (yalnızca uzun ve belirgin kökler). En az 4 harf olmalı.
                      6 harf ve üstü olanlar, boşlukla bölünmüş yazımlarda da (b o ş l u k) aranır.
     MASUM_KELIME   : Yanlışlıkla yakalanan masum sözcükler. Buraya eklenen sözcük asla yasak sayılmaz.

     Yeni sözcük eklerken: önce kısa bir kök seçin, sonra "test/ad-kurallari-test.js" içindeki masum
     eşya adı listesini çalıştırarak yanlış alarm olmadığını doğrulayın.
     ======================================================================== */

  // Sözcüğün tamamı eşleşmeli. Türkçe ve İngilizce ayrı tutulur; 4 harf ve üstü kökler için yaygın ekler
  // (çoğul, hal ekleri; İngilizcede -s, -es, -ed, -ing) otomatik eklenir (örnek: kök "xyzk" -> "xyzklar").
  var YASAK_TAM_TR = [
    // küfür, hakaret, cinsellik
    'sik', 'sikik', 'siker', 'sikerim', 'sikeyim', 'sikecem', 'sikim', 'sikimi', 'sikime', 'sikimin',
    'siktim', 'siktin', 'sikti', 'sikis', 'sikisme', 'sikismek',
    'got', 'gotu', 'gotum', 'gotun', 'gotler', 'gotos', 'gotlek',
    'oc', 'ocler', 'pic', 'picler', 'piclik', 'amk', 'amq', 'aq',
    'bok', 'boku', 'bokum', 'bokun', 'boklar', 'boktan', 'boklu',
    'cuk', 'cuku', 'cukum', 'tasak', 'sapik', 'pust',
    'sakso', 'sicmak', 'sictim', 'sicti', 'sicarim',
    'seks', 'seksi', 'seksuel', 'seksualite',
    // şiddet
    'oldururum', 'oldurecegim', 'oldurecem', 'gebertirim', 'gebertecem',
    // ayrımcılık
    'gavur',
    // uyuşturucu, alkol, sigara
    'bira', 'raki', 'sarap', 'sarabi', 'tutun', 'puro', 'esrar', 'esrarci', 'hasis', 'bonzai', 'bonzay',
    // alkol sözcüklerinin sık görülen hal ekli biçimleri (EK_TR'de olmayan ekler: yı, ya, da, dan, yla, lı)
    'birayi', 'biraya', 'birada', 'biradan', 'birayla', 'birali', 'rakiyi', 'rakiya', 'rakida', 'rakiyla', 'sarapla', 'sarapta',
    'icki', 'rom'
  ];
  var YASAK_TAM_EN = [
    'sex', 'sexy', 'penis', 'vajina', 'vagina', 'nude', 'horny', 'boner', 'dildo',
    'tits', 'titties', 'boob', 'cum', 'twat', 'cock', 'dick',
    'fck', 'fuk', 'fuq', 'fcuk', 'wtf', 'stfu', 'shit', 'shite', 'shitty', 'ass', 'arse', 'crap',
    'fag', 'negro', 'retard', 'retarded', 'idiot', 'moron', 'stupid', 'dumb',
    'rape', 'raped', 'raping', 'rapist', 'kill',
    'nazi',
    'weed', 'lsd', 'meth', 'drug', 'drunk', 'beer', 'wine', 'vodka', 'booze', 'vape', 'vaping', 'ganja', 'betting',
    'gin', 'rum', 'lager', 'liquor'
  ];
  // Eklenebilecek yaygın ekler (4 harf ve üstü TAM kökler için)
  var EK_TR = ['lar', 'ler', 'i', 'u', 'e', 'a', 'in', 'un', 'si', 'su', 'ci', 'cu', 'lik', 'luk', 'leri', 'lari', 'um', 'im'];
  var EK_EN = ['s', 'es', 'ed', 'ing'];

  // Sözcük bununla başlıyorsa yasak (Türkçe ekler için: kök + ek)
  var YASAK_KOK = [
    'kufur', 'orospu', 'oruspu', 'orspu', 'kahpe', 'ibne', 'gavat', 'kavat', 'kaltak', 'fahise', 'yavsak',
    'yarak', 'yarrak', 'amcik', 'amcig', 'aminako', 'aminis', 'aminoglu', 'dalyarak', 'gotveren', 'surtuk',
    'serefsiz', 'namussuz', 'haysiyetsiz', 'salak', 'aptal', 'gerizekal', 'gerzek', 'budala', 'dangalak',
    'embesil', 'ahmak', 'mankafa',
    'orgazm', 'erotik', 'erotic', 'cinsel', 'mastur', 'porn', 'pedofil', 'tecavuz', 'taciz',
    'bitch', 'bastard', 'pussy', 'whore', 'slut', 'cunt', 'wank', 'faggot',
    'nigg', 'nigga', 'zenci', 'cingene', 'hitler',
    'terorist', 'terroris', 'intihar', 'katliam', 'murder', 'suicid', 'genocid', 'massacr',
    'kokain', 'cocain', 'eroin', 'heroin', 'marihuana', 'marijuana', 'mariuana', 'cannabis', 'uyusturucu',
    'hashish', 'ecstasy', 'ekstazi', 'amphetamin', 'metamfetamin', 'opium',
    'alkol', 'alcohol', 'votka', 'viski', 'whisky', 'whiskey', 'tequila', 'tekila', 'champagne', 'sampanya', 'liker', 'likor',
    'konyak', 'konyac', 'cognac', 'brandy', 'bourbon', 'liqueur', 'absinth', 'sarhos',
    'sigara', 'cigar', 'tobacco', 'nikotin', 'nicotin', 'hookah', 'nargile',
    'kumar', 'bahis', 'iddaa', 'casino', 'kazino', 'gambl'
  ];

  // Sözcüğün içinde herhangi bir yerde geçerse yasak (çok uzun ve belirgin kökler)
  var YASAK_ICERIR = [
    'orospu', 'oruspu', 'orspu', 'siktir', 'pezevenk', 'amcik', 'aminakoy', 'aminakod', 'gerizekali',
    'fuck', 'motherfuck', 'bullshit', 'shithead', 'asshole', 'dumbass', 'jackass', 'cocksuck', 'dickhead'
  ];

  // Yanlışlıkla yakalanan masum sözcükler (normalize edilmiş biçimde). Test sırasında bulunan
  // çakışmalar buraya eklenir.
  var MASUM_KELIME = [];

  // "Çok genel" sayılan sözcükler (yumuşak uyarı verir, engellemez)
  var GENEL_KELIME = [
    'sey', 'esya', 'nesne', 'urun', 'obje', 'madde', 'cisim', 'malzeme', 'bir', 'bu', 'su', 'o',
    'thing', 'stuff', 'item', 'object', 'product', 'test', 'deneme', 'abc', 'xyz', 'yok', 'bilmiyorum'
  ];

  // Ad ile kategori uyumu için basit sözlük (yumuşak uyarı). Yanlış alarmı düşük tutmak için kısa ve temkinli.
  // "tam": sözcüğün tamamı, "kok": sözcüğün başı.
  var KATEGORI_ANAHTAR = {
    plastik: { tam: ['pet'], kok: ['plastik', 'plastic', 'poset', 'naylon', 'nylon', 'polietilen', 'pvc'] },
    kagit: {
      tam: ['koli', 'kitap', 'paper', 'papers'],
      kok: ['kagit', 'kagid', 'karton', 'defter', 'gazete', 'zarf', 'dergi', 'pecete', 'mukavva', 'cardboard', 'newspaper', 'notebook', 'magazine']
    },
    cam: { tam: ['cam', 'ayna', 'glass'], kok: ['kavanoz', 'kadeh'] }
  };
  var KATEGORI_ADI = { plastik: 'Plastik', kagit: 'Kâğıt', cam: 'Cam', diger: 'Diğer' };

  // Klavyeye rastgele basmaya benzeyen diziler (anlamsız ad sayılır)
  var KLAVYE_DIZILERI = ['asdf', 'sdfg', 'dfgh', 'fghj', 'ghjk', 'hjkl', 'qwer', 'zxcv', 'xcvb', 'qazw', 'wsxe', 'poiu', 'lkjh'];

  // Kişisel bilgi sayılan sözcükler (sosyal medya ve mesajlaşma adları)
  var SOSYAL_KELIME = ['instagram', 'insta', 'whatsapp', 'snapchat', 'tiktok', 'discord', 'telegram', 'facebook', 'twitter'];

  /* ---------- Çocuğa gösterilen mesajlar (yasak sözcük ASLA yansıtılmaz) ---------- */
  var MESAJ = {
    bos: 'Önce eşyanın adını yaz. Örneğin "Cam kavanoz".',
    kisa: 'Ad en az 2 karakter olmalı. Eşyanın adını yaz, örneğin "Süt kutusu".',
    uzun: 'Ad en fazla 30 karakter olabilir. Daha kısa yaz, örneğin "Süt kutusu".',
    karakter: 'Adda harf, rakam, boşluk ve şu işaretleri kullanabilirsin: - \' . ( ). Emoji ve başka işaretler olmaz.',
    yasakli: 'Bu ad atölyemize uygun değil. Eşyanın gerçek adını yaz, örneğin "Cam kavanoz".',
    'kisisel-bilgi': 'Adın içine kişisel bilgi (telefon, e-posta, adres, internet adresi, kullanıcı adı) yazma. Sadece eşyanın adını yaz, örneğin "Plastik şişe".',
    tekrar: 'Bu ad anlamsız görünüyor. Aynı harfleri tekrar etmeden eşyanın gerçek adını yaz, örneğin "Plastik şişe".',
    'sadece-sayi': 'Adda en az bir harf olmalı. Eşyanın adını yaz, örneğin "Cam kavanoz".'
  };

  var SINIRLAR = { min: 2, max: 30, hamUstSinir: 256 };

  /* ========================================================================
     2) NORMALİZASYON
     ======================================================================== */

  // Görünmeyen ve yön değiştiren karakterler (sıfır genişlik, ters yön işaretleri, boşluk benzeri doldurucular)
  var GORUNMEZ = /[\p{Cf}\p{Cc}­͏ᅟᅠ឴឵᠋-᠎⠀ㅤ︀-️ﾠ]/gu;

  // Gerçek harf gibi görünen başka alfabe karakterleri (Kiril, Yunan vb.) -> Latin karşılığı
  var BENZER_HARF = {
    'а': 'a', 'в': 'b', 'е': 'e', 'ё': 'e', 'з': '3', 'і': 'i', 'ї': 'i', 'ј': 'j', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o',
    'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'ѕ': 's', 'ь': 'b', 'ԁ': 'd', 'ӏ': 'i', 'һ': 'h', 'ԛ': 'q', 'ԝ': 'w',
    'α': 'a', 'β': 'b', 'γ': 'y', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'χ': 'x',
    'ω': 'w', 'η': 'n', 'μ': 'u',
    'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'ł': 'l', 'đ': 'd', 'ß': 'ss', 'ð': 'd', 'þ': 'p',
    'ɑ': 'a', 'ɡ': 'g', 'ɩ': 'i', 'ǀ': 'l'
  };

  // Harf yerine kullanılan karakterler. "1" hem i hem l olabileceği için iki varyant denenir.
  var LEET_ORTAK = { '0': 'o', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '+': 't', '€': 'e', '|': 'i' };

  function tumHarfleriBenzet(s) {
    var cikti = '';
    for (var ch of s) {
      cikti += (Object.prototype.hasOwnProperty.call(BENZER_HARF, ch) ? BENZER_HARF[ch] : ch);
    }
    return cikti;
  }

  // Temel sadeleştirme: NFKC, görünmezleri at, küçük harf (Türkçe), aksanları at, Türkçe harfleri sadeleştir.
  function sadelestir(s) {
    var t = String(s).normalize('NFKC').replace(GORUNMEZ, '');
    t = t.toLocaleLowerCase('tr');
    t = tumHarfleriBenzet(t);
    t = t.normalize('NFD').replace(/\p{M}/gu, '');
    t = t.replace(/ı/g, 'i');
    return t;
  }

  function leetUygula(t, birBirKarsiligi) {
    var cikti = '';
    for (var ch of t) {
      if (ch === '1') { cikti += birBirKarsiligi; }
      else if (Object.prototype.hasOwnProperty.call(LEET_ORTAK, ch)) { cikti += LEET_ORTAK[ch]; }
      else { cikti += ch; }
    }
    return cikti;
  }

  /* ========================================================================
     3) YASAK SÖZCÜK DENETİMİ
     ======================================================================== */

  function kolaps(s) { return s.replace(/(.)\1+/gu, '$1'); }
  // Yalnızca 3 ve daha fazla tekrarı teke indirir (kısa köklerde "sıııık" hilesi için; "book" gibi masum çiftleri bozmaz)
  function kolaps3(s) { return s.replace(/(.)\1{2,}/gu, '$1'); }

  // Tam eşleşme kümeleri (ekler dahil)
  var TAM_HAM = new Set();     // birebir eşleşme
  var TAM_KOL = new Set();     // tekrarları sadeleştirilmiş eşleşme (yalnızca 4+ harfli kökler)
  var TAM_KISA = new Set();    // 3 harf ve kısa kökler: yalnızca 3+ tekrar sadeleştirilir
  (function tamKumeleriniKur() {
    function ekle(ham, ekler) {
      var tum = [ham];
      if (ham.length >= 4) { ekler.forEach(function (e) { tum.push(ham + e); }); }
      tum.forEach(function (h) {
        TAM_HAM.add(h);
        var kol = kolaps(h);
        if (h.length >= 4 && kol.length >= 4) { TAM_KOL.add(kol); } else { TAM_KISA.add(h); }
      });
    }
    YASAK_TAM_TR.forEach(function (h) { ekle(h, EK_TR); });
    YASAK_TAM_EN.forEach(function (h) { ekle(h, EK_EN); });
  })();

  // Başlangıç ve içerik kökleri: birebir eşleşme; tekrarları sadeleştirilmiş eşleşme yalnızca sadeleşmiş kök yeterince uzunsa
  function kokHazirla(liste, enAz) {
    var sonuc = [];
    for (var i = 0; i < liste.length; i++) {
      var ham = liste[i];
      var kol = kolaps(ham);
      if (ham.length < 4) { continue; }
      sonuc.push({ ham: ham, kol: kol, kolOk: kol.length >= enAz });
    }
    return sonuc;
  }
  var KOK = kokHazirla(YASAK_KOK, 4);
  var ICERIR = kokHazirla(YASAK_ICERIR, 4);
  var UZUN_ICERIR = ICERIR.filter(function (r) { return r.kol.length >= 6; });
  var MASUM = new Set(MASUM_KELIME);

  // birebir: true ise harf tekrarı sadeleştirmesi yapılmaz (bitişik yazılan farklı sözcükler arasında
  // yanlış eşleşme çıkmasın diye, ayraçla birleştirilen parçalar için kullanılır)
  function kelimeYasakliMi(w, birebir) {
    if (!w || MASUM.has(w)) { return false; }
    var c = birebir ? w : kolaps(w), i, r;
    if (TAM_HAM.has(w)) { return true; }
    if (!birebir && (TAM_KOL.has(c) || TAM_KISA.has(kolaps3(w)))) { return true; }
    for (i = 0; i < KOK.length; i++) {
      r = KOK[i];
      if (w.startsWith(r.ham) || (!birebir && r.kolOk && c.startsWith(r.kol))) { return true; }
    }
    for (i = 0; i < ICERIR.length; i++) {
      r = ICERIR[i];
      if (w.includes(r.ham) || (!birebir && r.kolOk && c.includes(r.kol))) { return true; }
    }
    return false;
  }

  // Bütün harfler bitişik yazıldığında yalnızca birebir ve uzun köklerle aranır (sözcük sınırları aşıldığı için)
  function sikistirilmisYasakliMi(s) {
    for (var i = 0; i < UZUN_ICERIR.length; i++) {
      if (s.includes(UZUN_ICERIR[i].ham)) { return true; }
    }
    return false;
  }

  function ayracBirlesmesiGecerli(parcalar) {
    if (parcalar.length < 2) { return false; }
    if (parcalar.length >= 3) { return true; }
    return parcalar.some(function (x) { return x.length <= 2; });
  }

  // Bir "görünüm" (yazının harf yerine geçen karakterleri çözülmüş hali) üzerinde dört tür aramayı yapar:
  //   1) kelimeler (harf olmayan her şeyde bölünür)  2) boşluksuz parçalar (k.ü.f.ü.r, k-u-f-u-r)
  //   3) tek harflik art arda parçalar (k ü f ü r)   4) bütün harfler bitişik (uzun kökler için)
  function gorunumdeYasakVarMi(t) {
    var parcalar = t.split(/\s+/).filter(Boolean);
    var tumHarfler = '';
    var tekHarfDizisi = '';
    var i, j, p, harfler;
    for (i = 0; i < parcalar.length; i++) {
      p = parcalar[i];
      // 1) kelimeler
      var kelimeler = p.split(/[^a-z]+/).filter(Boolean);
      for (j = 0; j < kelimeler.length; j++) { if (kelimeYasakliMi(kelimeler[j])) { return true; } }
      // 2) parça içindeki ayraçlar atılmış hali (k.ü.f.ü.r). İki uzun sözcüğün tireyle birleşmesi
      //    ("cam-kavanoz") sayılmaz: en az 3 parça ya da en fazla 2 harflik bir parça gerekir.
      harfler = p.replace(/[^a-z]/g, '');
      if (harfler.length > 0 && kelimeler.length >= 1 && ayracBirlesmesiGecerli(kelimeler) && kelimeYasakliMi(harfler, true)) { return true; }
      tumHarfler += harfler;
      // 3) tek harflik parçaların art arda dizisi
      if (harfler.length === 1) {
        tekHarfDizisi += harfler;
      } else {
        if (tekHarfDizisi.length >= 2 && kelimeYasakliMi(tekHarfDizisi)) { return true; }
        tekHarfDizisi = '';
      }
    }
    if (tekHarfDizisi.length >= 2 && kelimeYasakliMi(tekHarfDizisi)) { return true; }
    // 4) hepsi bitişik
    return sikistirilmisYasakliMi(tumHarfler);
  }

  function yasakliMi(temiz) {
    var temel = sadelestir(temiz);
    var gorunumler = [temel, leetUygula(temel, 'i'), leetUygula(temel, 'l')];
    for (var i = 0; i < gorunumler.length; i++) {
      if (gorunumdeYasakVarMi(gorunumler[i])) { return true; }
    }
    return false;
  }

  /* ========================================================================
     4) KİŞİSEL BİLGİ
     ======================================================================== */
  function kisiselBilgiVarMi(t) {
    // e-posta ve @kullanıcı
    if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(t)) { return true; }
    if (/(^|\s)@[\p{L}\p{N}_.]{2,}/u.test(t)) { return true; }
    // bağlantı ve alan adı
    if (/(https?:|ftp:|www\.)/i.test(t)) { return true; }
    if (/(^|[^a-z0-9])[a-z0-9-]{2,}\.(com|net|org|edu|gov|info|biz|io|me|co|tr|xyz|app|dev|gg|tv|ly|ru|de|uk|us|cc)(?![a-z])/i.test(t)) { return true; }
    // 6 ve daha fazla rakam (aralarında yalnızca boşluk, tire, nokta, parantez olabilir): telefon, kimlik no vb.
    if (/\d(?:[\s().\-]*\d){5,}/.test(t)) { return true; }
    // sosyal medya ve mesajlaşma uygulaması adları
    var kelimeler = sadelestir(t).split(/[^a-z0-9]+/).filter(Boolean);
    for (var i = 0; i < kelimeler.length; i++) {
      if (SOSYAL_KELIME.indexOf(kelimeler[i]) !== -1) { return true; }
    }
    return false;
  }

  /* ========================================================================
     5) TEMİZLEME VE ANA KONTROL
     ======================================================================== */

  // Çevresindeki boşlukları kırpar, art arda boşlukları teke indirir, tipografik tırnak/tireyi düzleştirir.
  function temizle(ad) {
    if (typeof ad !== 'string') { return ''; }
    return ad
      .normalize('NFC')
      .replace(/[‘’ʼ´`]/g, '\'')
      .replace(/[‐‑–—]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var IZINLI_KARAKTER = /^[A-Za-z0-9ÇĞİıÖŞÜçğöşüÂÎÛâîû \-'.()]+$/;
  var HARF = /[A-Za-zÇĞİıÖŞÜçğöşüÂÎÛâîû]/;

  function hata(kod) { return { ok: false, hata: kod, mesaj: MESAJ[kod] }; }

  function kelimeListesi(temiz) {
    return sadelestir(temiz).split(/[^a-z0-9]+/).filter(Boolean);
  }

  function anlamsizMi(temiz) {
    var harfler = sadelestir(temiz).replace(/[^a-z]/g, '');
    if (/([a-z])\1{3,}/.test(harfler)) { return true; }            // aynı harf 4+ kez (ayraçla bölünmüş olsa bile)
    if (/([a-z]{2,4})\1{2,}/.test(harfler)) { return true; }       // "hahaha", "lalala", "ababab"
    for (var i = 0; i < KLAVYE_DIZILERI.length; i++) { if (harfler.includes(KLAVYE_DIZILERI[i])) { return true; } }
    return false;
  }

  function kategoriAnahtarlari(kelimeler) {
    var bulunan = {};
    Object.keys(KATEGORI_ANAHTAR).forEach(function (kat) {
      var k = KATEGORI_ANAHTAR[kat];
      kelimeler.forEach(function (w) {
        if (k.tam.indexOf(w) !== -1) { bulunan[kat] = true; return; }
        for (var i = 0; i < k.kok.length; i++) { if (w.startsWith(k.kok[i])) { bulunan[kat] = true; return; } }
      });
    });
    return bulunan;
  }

  function uyarilariHesapla(temiz, kategori) {
    var uyarilar = [];
    var kodlar = [];
    var kelimeler = kelimeListesi(temiz);

    // Çok genel
    if (kelimeler.length > 0 && kelimeler.every(function (w) { return GENEL_KELIME.indexOf(w) !== -1; })) {
      uyarilar.push('Ad çok genel. Eşyanın ne olduğunu daha açık yaz, örneğin "Cam kavanoz".');
      kodlar.push('genel');
    }

    // Okunaklı değil: 5+ harfli, hiç sesli harf içermeyen sözcük
    var okunaksiz = kelimeler.some(function (w) { return /^[a-z]{5,}$/.test(w) && !/[aeiouy]/.test(w); });
    if (okunaksiz) {
      uyarilar.push('Ad okunaklı görünmüyor. Eşyanın gerçek adını yazdığından emin ol.');
      kodlar.push('okunaksiz');
    }

    // Ad - kategori uyumu (yalnızca Plastik, Kâğıt, Cam seçiliyken; "Diğer" için uyarı verilmez)
    if (kategori === 'plastik' || kategori === 'kagit' || kategori === 'cam') {
      var anahtarlar = kategoriAnahtarlari(kelimeler);
      var onerilen = Object.keys(anahtarlar);
      if (onerilen.length > 0 && !anahtarlar[kategori]) {
        uyarilar.push('Bu ad ' + KATEGORI_ADI[onerilen[0]] + ' atığa benziyor ama ' + KATEGORI_ADI[kategori] + ' seçilmiş. Doğru kutuyu seçtiğinden emin ol.');
        kodlar.push('uyumsuz');
      }
    }
    return { uyarilar: uyarilar, kodlar: kodlar };
  }

  function kontrolIc(ad, kategori) {
    if (ad === null || ad === undefined) { return hata('bos'); }
    if (typeof ad !== 'string') { return hata('karakter'); }
    if (ad.length > SINIRLAR.hamUstSinir) { return hata('uzun'); }

    var temiz = temizle(ad);
    if (temiz === '') { return hata('bos'); }
    if (Array.from(temiz).length > SINIRLAR.max) { return hata('uzun'); }

    if (kisiselBilgiVarMi(temiz)) { return hata('kisisel-bilgi'); }
    if (yasakliMi(temiz)) { return hata('yasakli'); }
    if (Array.from(temiz).length < SINIRLAR.min) { return hata('kisa'); }
    if (!IZINLI_KARAKTER.test(temiz)) { return hata('karakter'); }
    if (!HARF.test(temiz)) { return hata('sadece-sayi'); }
    if (anlamsizMi(temiz)) { return hata('tekrar'); }

    var u = uyarilariHesapla(temiz, kategori);
    return { ok: true, ad: temiz, uyarilar: u.uyarilar, uyariKodlari: u.kodlar };
  }

  /** Ad kontrolü. İstisna fırlatmaz. kategori isteğe bağlıdır (yalnızca yumuşak uyarılar için). */
  function kontrol(ad, kategori) {
    try {
      return kontrolIc(ad, kategori);
    } catch (e) {
      // Beklenmeyen bir durumda güvenli tarafta kal: adı reddet.
      return hata('karakter');
    }
  }

  return {
    kontrol: kontrol,
    temizle: temizle,
    SINIRLAR: { min: SINIRLAR.min, max: SINIRLAR.max },
    // Eğitmen sayfası ve testler için yalnızca okunur bilgi (sözcük listesi açığa çıkarılmaz)
    surum: 1
  };
});
