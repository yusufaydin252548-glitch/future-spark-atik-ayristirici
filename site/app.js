/*
 * Future Spark - Yapay Zekâ Atık Ayrıştırıcı
 * app.js (Ajan 2: Çekirdek) - kamera, model, tahmin döngüsü, sayaç.
 *
 * Sözleşme: d:\EmreK\SOZLESME.md bölüm 5 (window.AtikApp, olaylar, hata kodları).
 * Klasik script (ES2020), derleme yok. Global olarak tf, mobilenet ve
 * window.ATIK_ETIKETLERI (labels.js) beklenir.
 *
 * Dosya düzeni:
 *   1. AYARLAR            - kolay değiştirilebilir sabitler (model, sayma sayısı...)
 *   2. SAF FONKSİYONLAR   - ekransız, test edilebilir: kategoriBul, sayacAdim...
 *   3. KURAL (eğer-ise)   - kuralUygula: öğrencilerin inceleyeceği bölüm
 *   4. KAMERA VE MODEL    - tarayıcıya bağlı işler
 *   5. DÖNGÜ VE AtikApp   - dışarıya açılan arayüz
 *
 * Eşya öğretme (sözleşme bölüm 9): ogret.js (window.AtikOgret) yüklüyse tahmin döngüsü
 * önce öğretilen eşyalara bakar, sonra MobileNet'e düşer. Kare yakalama, embedding çıkarma
 * ve AtikApp.ogret.* burada; benzerlik/depolama mantığı ogret.js içindedir.
 */
(function (kok) {
  'use strict';

  /* ==================================================================
   * 1. AYARLAR
   * ================================================================== */

  // Model seçimi. Tek yerden değişir.
  //   version 2 + alpha 1.0  : en doğru, en büyük/yavaş (~14 MB).
  //   alpha 0.75 / 0.5       : daha küçük ve hızlı, doğruluk biraz düşer.
  // Gerekçe ve ölçümler için Ajan 2 raporuna bakın. Test sayfası bu nesneyi
  // AtikApp._test.modelAyari üzerinden değiştirebilir (baslat'tan önce).
  // modelUrl: çevrimdışı sürümde index.html'den önce window.ATIK_MODEL_URL tanımlanırsa model oradan yüklenir.
  const MODEL_AYARI = {
    version: 2,
    alpha: 1.0,
    modelUrl: (typeof globalThis !== 'undefined' && globalThis.ATIK_MODEL_URL) || null
  };

  const VARSAYILAN_ESIK = 0.5;       // 0.1 - 0.95 arası
  const VARSAYILAN_ARALIK_MS = 300;  // iki tahmin arası en az süre
  const ESIK_ARALIGI = [0.1, 0.95];
  const ARALIK_SINIRI = [50, 5000];  // ms
  const ARDISIK_SAYI = 4;            // aynı kategori art arda bu kadar tahminse 1 sayılır
  const KAMERA_HAZIR_BEKLEME_MS = 10000;
  const MODEL_ZAMAN_ASIMI_MS = 120000;
  const ARDISIK_HATA_SINIRI = 5;     // tahmin üst üste bu kadar çökerse durur

  // Birden fazla nesne uyarısı: ilk 3 tahminde en az iki FARKLI atık kategorisi
  // (plastik, kâğıt, cam) bu güvenin üstündeyse tahmin "karışık" sayılır.
  // Gerçek kamerayla denenmedi: çok sık ya da çok az uyarı çıkarsa bu değeri değiştir.
  const KARISIK_ESIK = 0.15;

  // Öğretilen eşya eşiği (kosinüs benzerliği). Varsayılan ogret.js'ten gelir (0.80).
  // GERÇEK nesnelerle ayarlanmadı: gerçek kamerayla denerken değiştir (ayarla({ogretilenEsik})).
  const OGRETILEN_ESIK_ARALIGI = [0.1, 0.99];
  // Tanıma eşikleri skorlamaya bağlıdır (merkezlenmiş ya da ham kosinüs); sabitler ogret.js'te.
  function skorEsikleri() {
    const O = kok.AtikOgret;
    const S = (O && O.SABITLER) || {};
    const mk = !!(O && typeof O.merkezEtkin === 'function' && O.merkezEtkin());
    return mk
      ? { ogretilenEsik: S.OGRETILEN_ESIK, ogretilenFark: S.FARK_ESIGI, arkaPlanEsik: S.ARKAPLAN_ESIK }
      : { ogretilenEsik: S.HAM_OGRETILEN_ESIK || 0.80, ogretilenFark: S.HAM_FARK_ESIGI || 0.03, arkaPlanEsik: S.HAM_ARKAPLAN_ESIK || 0.80 };
  }
  const OGRETILEN_FARK_ARALIGI = [0, 0.3];
  // Doğrusal kafa (kafa.js): MobileNet V2 vektörünün üstünde 4 sınıflı karar. Kafanın güveni bu eşiğin
  // altındaysa tahmin "belirsiz" olur. Veri seti test fotoğraflarında 0,70 ile görüntülerin %81,6'sında karar
  // verdi, kararların %92,6'sı doğruydu. GERÇEK kamerayla ayarlanmadı: ayarla({kafaEsik}) ile değiştir.
  // Kafanın "hiçbiri" sınıfı yok: boş el/masa için ?debug panelindeki kafa puanlarına bak.
  const VARSAYILAN_KAFA_ESIK = 0.70;
  const KAFA_ESIK_ARALIGI = [0.3, 0.99];
  // Arka plan kilidi: odak kutusunun görüntüsü en çok "Arka plan" örneklerine benziyorsa ve benzerlik bu
  // eşiğe ulaşıyorsa tahmin "belirsiz" olur (tanınan öğretilmiş eşya varsa o kazanır). Başlangıç değeri
  // skorlamaya göre ogret.js'ten gelir, gerçek kamerayla ölçülmedi: ayarla({arkaPlanEsik}) ile değiştir.
  const ARKAPLAN_ESIK_ARALIGI = [0.1, 0.99];
  // Odak kutusu: kamera karesinin ortasındaki kare bölge. Hem öğretme hem tanıma YALNIZCA bu
  // bölgeye bakar (el, masa, arka plan vektöre karışmasın). Değer, kısa kenarın oranıdır (1 = tüm kare).
  const KUTU_ORANI = 0.7;
  const KUTU_ARALIGI = [0.3, 1];
  const VARSAYILAN_ORNEK_ADEDI = 20;     // ornekCek için varsayılan kare sayısı (~4-5 sn)
  const ORNEK_ARALIK_MS = 250;           // örnek kareleri arası süre (çekim başlangıcına göre sabit takvim: 20 x 250 ms ≈ 5 sn)
  const ORNEK_MIN_BEKLEME_MS = 30;       // yavaş cihazda bile kareler arası en az bu kadar beklenir (tahmin döngüsü nefes alsın)
  const ORNEK_ADET_SINIRI = [1, 60];
  const ORNEK_KARE_HATA_SINIRI = 20;     // üst üste bu kadar kare alınamazsa çekim iptal

  const KATEGORILER = ['plastik', 'kagit', 'cam', 'diger', 'belirsiz'];
  const TABLO_KATEGORILERI = ['plastik', 'kagit', 'cam']; // labels.js'te geçerli anahtarlar
  const ATIK_KATEGORILERI = ['plastik', 'kagit', 'cam'];  // 'diger' ve 'belirsiz' atık sayılmaz

  const DURUM_MESAJLARI = {
    'bosta': '',
    'model-yukleniyor': 'Yapay zekâ yükleniyor, biraz bekle...',
    'kamera-aciliyor': 'Kamera açılıyor...',
    'calisiyor': 'Çalışıyor. Bir nesneyi kameraya göster.',
    'durdu': 'Durduruldu.'
  };

  const HATA_MESAJLARI = {
    'kamera-izni': 'Kamerayı kullanmama izin verilmedi. Adres çubuğundaki kamera simgesine tıkla, izin ver ve tekrar dene.',
    'kamera-yok': 'Kamera bulunamadı. Kameranın takılı ve açık olduğundan emin ol, sonra tekrar dene.',
    'model-yuklenemedi': 'Yapay zekâ modeli yüklenemedi. İnternet bağlantını kontrol et ve tekrar dene.',
    'kamera-mesgul': 'Kamera açılamadı. Başka bir uygulama (ya da sekme) kamerayı kullanıyor olabilir. Onu kapatıp tekrar dene.',
    'guvensiz-adres': 'Bu sayfa adresinde kamera kullanılamıyor. Sayfayı localhost ya da https:// adresiyle aç.',
    'bilinmeyen': 'Beklenmeyen bir sorun oldu. Sayfayı yenileyip tekrar dene.'
  };

  // atik:ogret olayındaki hata kodları (sözleşme 9.3). Başka kodlar 'bilinmeyen' olur.
  const OGRET_HATA_KODLARI = ['kamera-kapali', 'mesgul', 'ad-gecersiz', 'kategori-gecersiz',
    'ad-kategori-celisiyor', 'sinir-doldu', 'depolama-dolu', 'bilinmeyen'];
  const OGRET_MESAJLARI = {
    'kamera-kapali': 'Önce kamerayı başlat.',
    'mesgul': 'Şu anda başka bir örnek çekiliyor. Bitmesini bekle.',
    'modul-yok': 'Öğretme özelliği yüklenemedi. Sayfayı yenileyip tekrar dene.',
    'kare-yok': 'Kamera görüntüsü alınamadı. Kameranın açık olduğundan emin ol ve tekrar dene.',
    'bilinmeyen': 'Beklenmeyen bir sorun oldu. Tekrar dene.'
  };

  /* ==================================================================
   * 2. SAF FONKSİYONLAR (DOM, kamera, model kullanmaz)
   * ================================================================== */

  // Ham etiket tablosunu (labels.js) temiz bir listeye çevirir.
  // Dönen: { liste: [[kategori, [anahtar, ...]], ...], uyarilar: [metin, ...] }
  // Sıra, tablodaki tanım sırasıdır (önce gelen kategori önceliklidir).
  // Bozuk girdiler atlanır; boş anahtar kelime ASLA kabul edilmez
  // (''.includes eşleşmesi her etiketi kapsardı).
  function tabloHazirla(tablo) {
    const liste = [];
    const uyarilar = [];
    if (!tablo || typeof tablo !== 'object' || Array.isArray(tablo)) {
      uyarilar.push('Etiket tablosu (ATIK_ETIKETLERI) yok ya da bozuk.');
      return { liste: liste, uyarilar: uyarilar };
    }
    Object.keys(tablo).forEach(function (kategori) {
      if (TABLO_KATEGORILERI.indexOf(kategori) === -1) {
        uyarilar.push('Tabloda tanımsız kategori yok sayıldı: "' + kategori + '".');
        return;
      }
      const ham = tablo[kategori];
      if (!Array.isArray(ham)) {
        uyarilar.push('"' + kategori + '" için liste bekleniyordu, yok sayıldı.');
        return;
      }
      const anahtarlar = [];
      ham.forEach(function (a) {
        if (typeof a !== 'string') { return; }
        const temiz = a.trim().toLowerCase();
        if (temiz) { anahtarlar.push(temiz); }
      });
      if (anahtarlar.length) { liste.push([kategori, anahtarlar]); }
    });
    if (!liste.length) {
      uyarilar.push('Etiket tablosunda kullanılabilir anahtar kelime yok.');
    }
    return { liste: liste, uyarilar: uyarilar };
  }

  // Sözleşme bölüm 4: etiket küçük harfe çevrilir, anahtar kelimeyi İÇERİYORSA
  // kategoriye girer. Birden çok kategori eşleşirse tabloda ÖNCE gelen kazanır.
  // Hiçbiri eşleşmezse 'diger'. Tablo bozuksa her şey 'diger'.
  function kategoriBul(etiket, tablo) {
    if (typeof etiket !== 'string' || !etiket) { return 'diger'; }
    const kucuk = etiket.toLowerCase();
    const liste = tabloHazirla(tablo).liste;
    for (let i = 0; i < liste.length; i++) {
      const anahtarlar = liste[i][1];
      for (let j = 0; j < anahtarlar.length; j++) {
        if (kucuk.includes(anahtarlar[j])) { return liste[i][0]; }
      }
    }
    return 'diger';
  }

  // MobileNet çıktısını ([{className, probability}, ...]) sözleşmedeki
  // atik:tahmin biçimine çevirir. guven < esik ise kategori her zaman 'belirsiz'.
  function tahminHazirla(siniflar, esik, tablo) {
    const ilk3 = (Array.isArray(siniflar) ? siniflar : []).slice(0, 3).map(function (s) {
      const g = Number(s && s.probability);
      return {
        etiket: String((s && s.className) || ''),
        guven: Number.isFinite(g) ? Math.min(1, Math.max(0, g)) : 0
      };
    });
    if (!ilk3.length) {
      return { kategori: 'belirsiz', etiket: '', guven: 0, ilk3: [], karisik: false, kaynak: 'model', urun: null };
    }
    const en = ilk3[0];
    const kategori = en.guven < esik ? 'belirsiz' : kategoriBul(en.etiket, tablo);
    return {
      kategori: kategori, etiket: en.etiket, guven: en.guven, ilk3: ilk3,
      karisik: karisikMi(ilk3, tablo), kaynak: 'model', urun: null
    };
  }

  // Öğretilen eşya eşleşmesini (AtikOgret.tani çıktısı) sözleşme 9.4'teki tahmine çevirir.
  // kategori = eşyanın kategorisi (diger olabilir), etiket = eşya adı (arayüz çevirmez),
  // guven = benzerlik, karisik = false, ilk3 = MobileNet'in ilk 3'ü. guven < esik kuralı uygulanmaz.
  // Eşleşme bozuksa model tahmini aynen döner.
  function ogretilenTahmin(modelTahmini, eslesme) {
    const gecerli = eslesme && typeof eslesme === 'object' && typeof eslesme.ad === 'string' &&
      ATIK_KATEGORILERI.concat(['diger']).indexOf(eslesme.kategori) !== -1 &&
      typeof eslesme.id === 'string' && Number.isFinite(Number(eslesme.benzerlik));
    if (!gecerli) { return modelTahmini; }
    const b = Math.min(1, Math.max(0, Number(eslesme.benzerlik)));
    const urun = { id: eslesme.id, ad: eslesme.ad, kategori: eslesme.kategori, benzerlik: b };
    // Ortak havuzdan (eğitmen onaylı, sözleşme 10) gelen eşleşme: kaynak yine "ogretilen" kalır
    // (sözleşme 9.4: kaynak yalnızca "model" | "ogretilen"), urun'e ek olarak ortak:true yazılır.
    if (eslesme.kaynak === 'ortak') { urun.ortak = true; }
    return {
      kategori: eslesme.kategori,
      etiket: eslesme.ad,
      guven: b,
      ilk3: (modelTahmini && Array.isArray(modelTahmini.ilk3)) ? modelTahmini.ilk3 : [],
      karisik: false,
      kaynak: 'ogretilen',
      urun: urun
    };
  }

  // ornekCek adedi: tam sayı 1-60, yoksa varsayılan 12 ("5" gibi metin de kabul).
  function adetDogrula(adet) {
    if (typeof adet === 'string' && adet.trim() !== '') { adet = Number(adet); }
    if (typeof adet !== 'number' || !Number.isInteger(adet)) { return VARSAYILAN_ORNEK_ADEDI; }
    if (adet < ORNEK_ADET_SINIRI[0] || adet > ORNEK_ADET_SINIRI[1]) { return VARSAYILAN_ORNEK_ADEDI; }
    return adet;
  }

  // AtikOgret hata kodunu atik:ogret olayının kod listesine indirger.
  function ogretHataKodu(kod) {
    if (kod === 'vektor-gecersiz' || kod === 'vektor-boyutu') { return 'bilinmeyen'; }
    return OGRET_HATA_KODLARI.indexOf(kod) !== -1 ? kod : 'bilinmeyen';
  }

  // İki ayrı geçişin (infer + classify) sonucuyla tek geçişin sonucu aynı mı? (hızlı yol doğrulaması)
  // a, b: { emb: Float32Array, siniflar: [{className, probability}] }
  function analizlerAyni(a, b, tolerans) {
    const tol = tolerans || 1e-3;
    if (!a || !b || !a.emb || !b.emb || a.emb.length !== b.emb.length || a.emb.length === 0) { return false; }
    let fark = 0, norm = 0;
    for (let i = 0; i < a.emb.length; i++) {
      const d = a.emb[i] - b.emb[i];
      fark += d * d; norm += a.emb[i] * a.emb[i];
    }
    if (norm === 0 || Math.sqrt(fark / norm) > tol) { return false; }
    if (!Array.isArray(a.siniflar) || !Array.isArray(b.siniflar) || a.siniflar.length !== b.siniflar.length || !a.siniflar.length) { return false; }
    for (let i = 0; i < a.siniflar.length; i++) {
      if (a.siniflar[i].className !== b.siniflar[i].className) { return false; }
      if (Math.abs(a.siniflar[i].probability - b.siniflar[i].probability) > tol) { return false; }
    }
    return true;
  }

  // Birden fazla nesne olabilir mi? İlk 3 tahminin KARISIK_ESIK ve üstünde olanları
  // en az iki farklı atık kategorisine (plastik/kâğıt/cam) düşüyorsa evet.
  function karisikMi(ilk3, tablo) {
    const gorulen = [];
    ilk3.forEach(function (o) {
      if (o.guven < KARISIK_ESIK) { return; }
      const k = kategoriBul(o.etiket, tablo);
      if (ATIK_KATEGORILERI.indexOf(k) !== -1 && gorulen.indexOf(k) === -1) { gorulen.push(k); }
    });
    return gorulen.length >= 2;
  }

  // Sayaç durum makinesi başlangıcı.
  //   son      : en son görülen (belirsiz olmayan) kategori
  //   ardisik  : o kategorinin art arda kaç tahmindir görüldüğü
  //   sayildi  : bu seri için sayaç zaten arttı mı
  function sayacBaslangic() {
    return {
      son: null, ardisik: 0, sayildi: false,
      sayac: { plastik: 0, kagit: 0, cam: 0, diger: 0, toplam: 0 }
    };
  }

  // Sayma kuralı (sözleşme 5.3). Girdiyi DEĞİŞTİRMEZ, yeni durum döndürür.
  //  - belirsiz: seriyi bozar (tekrar saymaya izin verir), sayılmaz.
  //  - aynı kategori art arda `gerekli` kez: sayaç bir kez artar.
  //  - kategori değişince yeni seri başlar.
  // Dönen: { durum: yeniDurum, sayildi: true/false (bu adımda arttı mı) }
  function sayacAdim(onceki, kategori, gerekli) {
    const n = gerekli || ARDISIK_SAYI;
    const d = {
      son: onceki.son, ardisik: onceki.ardisik, sayildi: onceki.sayildi,
      sayac: Object.assign({}, onceki.sayac)
    };
    if (kategori === 'belirsiz' || KATEGORILER.indexOf(kategori) === -1) {
      d.son = null; d.ardisik = 0; d.sayildi = false;
      return { durum: d, sayildi: false };
    }
    if (kategori === d.son) {
      d.ardisik += 1;
    } else {
      d.son = kategori; d.ardisik = 1; d.sayildi = false;
    }
    let sayildi = false;
    if (d.ardisik >= n && !d.sayildi) {
      d.sayac[kategori] += 1;
      d.sayac.toplam += 1;
      d.sayildi = true;
      sayildi = true;
    }
    return { durum: d, sayildi: sayildi };
  }

  // ayarla() için doğrulama. Geçersizse null döner. Sayı metni ("0.6")
  // da kabul edilir (arayüzde input.value metin olarak gelir).
  function sayiDogrula(deger, aralik) {
    if (typeof deger === 'string' && deger.trim() !== '') { deger = Number(deger); }
    if (typeof deger !== 'number' || !Number.isFinite(deger)) { return null; }
    if (deger < aralik[0] || deger > aralik[1]) { return null; }
    return deger;
  }

  // Tarayıcı/getUserMedia hatasını sözleşmedeki hata koduna çevirir.
  function kameraHatasiCevir(hata) {
    const ad = (hata && hata.name) || '';
    if (ad === 'KameraDestekYok') {
      return { hataKodu: 'guvensiz-adres', mesaj: HATA_MESAJLARI['guvensiz-adres'] };
    }
    if (ad === 'NotAllowedError' || ad === 'PermissionDeniedError' || ad === 'SecurityError') {
      return { hataKodu: 'kamera-izni', mesaj: HATA_MESAJLARI['kamera-izni'] };
    }
    if (ad === 'NotFoundError' || ad === 'DevicesNotFoundError' || ad === 'OverconstrainedError') {
      return { hataKodu: 'kamera-yok', mesaj: HATA_MESAJLARI['kamera-yok'] };
    }
    if (ad === 'NotReadableError' || ad === 'TrackStartError' || ad === 'AbortError') {
      return { hataKodu: 'kamera-mesgul', mesaj: HATA_MESAJLARI['kamera-mesgul'] };
    }
    return { hataKodu: 'bilinmeyen', mesaj: HATA_MESAJLARI['bilinmeyen'] };
  }

  /* ==================================================================
   * 3. KURAL KATMANI ("eğer-ise")  --  ÖĞRENCİLER BURAYA BAKACAK
   * ================================================================== */

  // Bir atık SAYILDIĞINDA (aynı kategori art arda 4 tahmin) çalışır.
  // Modelin tahmini ile yapılacak iş arasındaki bağ burasıdır:
  //
  //     EĞER kategori plastikse  İSE  sarı kutuyu göster
  //     EĞER kategori kâğıtsa    İSE  mavi kutuyu göster
  //     EĞER kategori camsa      İSE  yeşil kutuyu göster
  //     DEĞİLSE                       gri kutuyu göster
  //
  // Denemek için mesajları değiştirebilirsin. Dönen metin tarayıcı
  // konsoluna (F12) yazılır. Ekrandaki yazılar ise arayüzde (index.html).
  function kuralUygula(kategori) {
    if (kategori === 'plastik') {
      return 'Bu bir plastik atık! Sarı kutuya at.';
    } else if (kategori === 'kagit') {
      return 'Bu bir kâğıt atık! Mavi kutuya at.';
    } else if (kategori === 'cam') {
      return 'Bu bir cam atık! Yeşil kutuya at.';
    } else if (kategori === 'diger') {
      return 'Bu atık türü tanımlı değil. Gri kutuya at.';
    }
    // 'belirsiz' ya da bilinmeyen kategori: hiçbir şey yapma
    return '';
  }

  /* ==================================================================
   * 4. OLAY, KAMERA VE MODEL (tarayıcıya bağlı)
   * ================================================================== */

  const state = {
    durum: 'bosta',
    esik: VARSAYILAN_ESIK,
    aralikMs: VARSAYILAN_ARALIK_MS,
    sayacDurumu: sayacBaslangic(),
    model: null,
    modelSozu: null,       // yükleme sürerken/bittiğinde aynı Promise (tekrar yüklenmez)
    stream: null,
    oturum: 0,             // baslat/durdur her çağrıldığında artar; eski işleri iptal eder
    baslatSozu: null,
    zamanlayici: null,
    tahminde: false,       // aynı anda iki classify olmasın
    ardisikHata: 0,
    tablo: null,           // baslat anında temizlenmiş tablo (liste biçimi)
    ogretilenEsik: skorEsikleri().ogretilenEsik,
    ogretilenFark: skorEsikleri().ogretilenFark,
    kafaEsik: VARSAYILAN_KAFA_ESIK,
    arkaPlanEsik: skorEsikleri().arkaPlanEsik,
    odak: KUTU_ORANI,
    tarama: true,          // tanımada tüm görüntü taranır (false = yalnızca tam kare, eski davranış)
    cokluYol: null,        // toplu pencere taraması doğrulandı mı (null: henüz bilinmiyor)
    sonTaramaMs: null,     // son pencere taramasının süresi (ölçüm için)
    cekimde: false,        // ornekCek sürerken true: tahminler sürer ama sayaç artmaz
    hizliYol: null,        // null: henüz denenmedi, true: tek geçiş doğrulandı, false: iki ayrı geçiş
    sonAnalizMs: 0,        // son kare analizinin süresi (ms), ölçüm için
    analizSayisi: 0
  };

  function olayGonder(ad, detail) {
    try {
      if (typeof kok.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        kok.dispatchEvent(new CustomEvent(ad, { detail: detail }));
      }
    } catch (e) {
      // Arayüzdeki bir dinleyici hata verse bile uygulama çökmesin.
      uyar('Olay dinleyicisinde hata: ' + (e && e.message));
    }
  }

  function uyar(metin) {
    if (typeof console !== 'undefined') { console.warn('[Future Spark] ' + metin); }
  }

  function durumYayinla(durum, hataKodu, mesaj) {
    state.durum = durum;
    kutuGoster();
    olayGonder('atik:durum', {
      durum: durum,
      hataKodu: hataKodu || null,
      mesaj: mesaj !== undefined ? mesaj : (DURUM_MESAJLARI[durum] || '')
    });
  }

  function hataYayinla(hataKodu, mesaj) {
    durumYayinla('hata', hataKodu, mesaj || HATA_MESAJLARI[hataKodu] || HATA_MESAJLARI['bilinmeyen']);
  }

  function sayacYayinla() {
    olayGonder('atik:sayac', Object.assign({}, state.sayacDurumu.sayac));
  }

  function videoBul() {
    return (typeof document !== 'undefined') ? document.getElementById('kamera') : null;
  }

  function kameraKapat() {
    const akis = state.stream;
    state.stream = null;
    if (akis) {
      try { akis.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); } catch (e) { /* yok say */ }
    }
    const v = videoBul();
    if (v) {
      try { v.pause(); } catch (e) { /* yok say */ }
      try { v.srcObject = null; } catch (e) { /* yok say */ }
    }
  }

  function dongudurdur() {
    if (state.zamanlayici !== null) {
      clearTimeout(state.zamanlayici);
      state.zamanlayici = null;
    }
  }

  // Model bir kez yüklenir; sonraki baslat() çağrıları aynı sözü kullanır.
  function modelYukle() {
    if (state.model) { return Promise.resolve(state.model); }
    if (!state.modelSozu) {
      state.modelSozu = Promise.resolve().then(function () {
        if (typeof tf === 'undefined' || typeof mobilenet === 'undefined') {
          throw new Error('tf ya da mobilenet kütüphanesi yüklenmemiş');
        }
        return tf.ready();
      }).then(function () {
        const yuklemeAyari = { version: MODEL_AYARI.version, alpha: MODEL_AYARI.alpha };
        if (MODEL_AYARI.modelUrl) { yuklemeAyari.modelUrl = MODEL_AYARI.modelUrl; }
        return mobilenet.load(yuklemeAyari);
      }).then(function (m) {
        state.model = m;
        return m;
      }).catch(function (e) {
        state.modelSozu = null; // sonraki denemede yeniden dene
        throw e;
      });
    }
    return state.modelSozu;
  }

  function zamanAsimli(soz, ms) {
    return new Promise(function (coz, red) {
      const z = setTimeout(function () { red(new Error('zaman aşımı')); }, ms);
      soz.then(function (d) { clearTimeout(z); coz(d); }, function (e) { clearTimeout(z); red(e); });
    });
  }

  function kameraAc() {
    const md = (typeof navigator !== 'undefined') && navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== 'function') {
      const e = new Error('mediaDevices yok (sayfa localhost ya da HTTPS değil olabilir)');
      e.name = 'KameraDestekYok';
      return Promise.reject(e);
    }
    // Arka kamerayı tercih et ("ideal": yoksa hata vermez, ön kameraya düşer).
    return md.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .catch(function (e) {
        // Kısıtlama yüzünden olduysa sadeleştirip bir kez daha dene.
        if (e && e.name === 'OverconstrainedError') {
          return md.getUserMedia({ video: true, audio: false });
        }
        throw e;
      });
  }

  function videoHazirBekle(video) {
    return new Promise(function (coz, red) {
      if (video.readyState >= 2 && video.videoWidth > 0) { coz(); return; }
      const z = setTimeout(function () { temizle(); red(new Error('video hazır olmadı')); }, KAMERA_HAZIR_BEKLEME_MS);
      function hazir() {
        if (video.readyState >= 2 && video.videoWidth > 0) { temizle(); coz(); }
      }
      function temizle() {
        clearTimeout(z);
        video.removeEventListener('loadeddata', hazir);
        video.removeEventListener('playing', hazir);
      }
      video.addEventListener('loadeddata', hazir);
      video.addEventListener('playing', hazir);
    });
  }

  /* ==================================================================
   * 4b. KARE ANALİZİ: embedding (öğretme) + MobileNet sınıflandırması
   * ================================================================== */

  // Odak kutusunun video pikselleri cinsinden geometrisi: ortalanmış kare. Geçersiz video için null.
  function kutuGeometri(video) {
    const vw = video && video.videoWidth, vh = video && video.videoHeight;
    if (!(vw > 0 && vh > 0)) { return null; }
    const s = Math.max(16, Math.round(Math.min(vw, vh) * state.odak));
    return { sx: Math.round((vw - s) / 2), sy: Math.round((vh - s) / 2), s: s };
  }

  // Ekrandaki çerçeveyi (id="odak-kutu") videonun gerçek görünen alanına göre yerleştirir.
  // Kamera çalışmıyorsa ya da sayfada çerçeve yoksa sessizce gizler/atlar.
  function kutuGoster() {
    try {
      if (typeof document === 'undefined') { return; }
      const kutu = document.getElementById('odak-kutu');
      if (!kutu) { return; }
      const video = videoBul();
      const g = (state.durum === 'calisiyor') ? kutuGeometri(video) : null;
      if (!g || !video.parentElement) { kutu.hidden = true; return; }
      const alan = video.getBoundingClientRect();
      // object-fit: contain: video, alanın içine oranı korunarak sığar.
      const olcek = Math.min(alan.width / video.videoWidth, alan.height / video.videoHeight);
      if (!(olcek > 0)) { kutu.hidden = true; return; }
      const gorunenW = video.videoWidth * olcek, gorunenH = video.videoHeight * olcek;
      const ofsX = (alan.width - gorunenW) / 2, ofsY = (alan.height - gorunenH) / 2;
      const kenar = g.s * olcek;
      kutu.style.width = kenar + 'px';
      kutu.style.height = kenar + 'px';
      kutu.style.left = (ofsX + g.sx * olcek) + 'px';
      kutu.style.top = (ofsY + g.sy * olcek) + 'px';
      kutu.hidden = false;
    } catch (e) { /* görsel yardımcı: hata sayfayı bozmasın */ }
  }
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('resize', kutuGoster);
  }

  // TANIMA TARAMASI: öğretilmiş eşya tüm görüntüde aranır. Öğretirken kutu kullanıldığı için
  // (eşya kutu ölçeğinde görünür), tanırken de kutu ölçeğinde kareler görüntü üzerinde ızgara
  // biçiminde gezdirilir. Sonuç, en iyi eşleşen pencere olur. Pencereler video pikseli cinsindendir.
  function taniPencereleri(video) {
    const g = kutuGeometri(video);
    if (!g) { return []; }
    const vw = video.videoWidth, vh = video.videoHeight;
    const s = g.s;
    const kayX = vw - s, kayY = vh - s;
    const nx = kayX > 8 ? 3 : 1, ny = kayY > 8 ? 3 : 1;
    const liste = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        liste.push({
          sx: Math.round(nx === 1 ? kayX / 2 : (i * kayX) / (nx - 1)),
          sy: Math.round(ny === 1 ? kayY / 2 : (j * kayY) / (ny - 1)),
          s: s
        });
      }
    }
    // Eşya kutudan büyükse: kısa kenar boyunda, ortalanmış bir pencere de eklenir.
    const m = Math.min(vw, vh);
    if (m > s + 8) { liste.push({ sx: Math.round((vw - m) / 2), sy: Math.round((vh - m) / 2), s: m }); }
    return liste;
  }

  // Her pencerenin embedding'ini TEK toplu geçişte çıkarır (K ayrı geçişten çok daha hızlı).
  // Pencereler, öğretme örnekleriyle aynı yolla (tuvale çizim, aynı ön işleme) hazırlanır.
  // Dönen: Float32Array listesi. İlk kullanımda tek geçişli sonuç, sıradan (pencere pencere)
  // sonuçla karşılaştırılır; uyuşmazsa kalıcı olarak sıralı yola dönülür.
  let taraTuvali = null;
  function pencereTuvaliHazirla() {
    if (!taraTuvali) { taraTuvali = document.createElement('canvas'); taraTuvali.width = 224; taraTuvali.height = 224; }
    return taraTuvali;
  }
  async function pencereleriSirayla(model, video, pencereler) {
    const tuval = pencereTuvaliHazirla();
    const c = tuval.getContext('2d');
    const cikis = [];
    for (let i = 0; i < pencereler.length; i++) {
      const p = pencereler[i];
      c.drawImage(video, p.sx, p.sy, p.s, p.s, 0, 0, 224, 224);
      cikis.push(new Float32Array(await yalnizEmbedding(model, tuval)));
    }
    return cikis;
  }
  async function pencereleriTopluca(model, video, pencereler) {
    const graf = model.model;
    if (!graf || typeof graf.execute !== 'function') { throw new Error('iç model yok'); }
    const gomme = MODEL_AYARI.version === 1
      ? 'module_apply_default/MobilenetV1/Logits/global_pool'
      : 'module_apply_default/MobilenetV2/Logits/AvgPool';
    const tuval = pencereTuvaliHazirla();
    const c = tuval.getContext('2d');
    let t = null;
    try {
      t = tf.tidy(function () {
        const tensorler = pencereler.map(function (p) {
          c.drawImage(video, p.sx, p.sy, p.s, p.s, 0, 0, 224, 224);
          const ham = tf.browser.fromPixels(tuval);
          return tf.add(tf.mul(tf.cast(ham, 'float32'), model.normalizationConstant), model.inputMin);
        });
        const o = graf.execute(tf.stack(tensorler), [gomme]);
        return tf.reshape(Array.isArray(o) ? o[0] : o, [pencereler.length, -1]);
      });
      const veri = await t.data();
      const n = veri.length / pencereler.length;
      const cikis = [];
      for (let i = 0; i < pencereler.length; i++) { cikis.push(new Float32Array(veri.subarray(i * n, (i + 1) * n))); }
      return cikis;
    } finally {
      if (t && !t.isDisposed) { t.dispose(); }
    }
  }
  function kosinus(a, b) {
    let d = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
    return d / (Math.sqrt(na * nb) || 1);
  }
  async function pencereEmbeddingleri(model, video, pencereler) {
    if (!pencereler.length) { return []; }
    if (typeof document === 'undefined') { return []; }
    if (state.cokluYol === null) {
      // Bir kez doğrula: toplu sonuç, sıralı sonuçla (neredeyse) aynı mı? Canlı kamera karesi iki
      // çağrı arasında değişebilir; bu yüzden ikisi de aynı DONMUŞ kareden (tuvale kopya) beslenir.
      try {
        const don = document.createElement('canvas');
        don.width = video.videoWidth; don.height = video.videoHeight;
        don.getContext('2d').drawImage(video, 0, 0);
        const ref = await pencereleriSirayla(model, don, pencereler.slice(0, 2));
        const hizli = await pencereleriTopluca(model, don, pencereler.slice(0, 2));
        state.cokluYol = ref.every(function (r, i) { return kosinus(r, hizli[i]) > 0.999; });
        if (!state.cokluYol) { uyar('Toplu tarama doğrulanamadı, sıralı taramaya dönüldü.'); }
      } catch (e) {
        state.cokluYol = false;
        uyar('Toplu tarama kullanılamıyor (' + ((e && e.message) || e) + '), sıralı taramaya dönüldü.');
      }
    }
    if (state.cokluYol) {
      try { return await pencereleriTopluca(model, video, pencereler); }
      catch (e) { state.cokluYol = false; uyar('Toplu tarama çöktü, sıralı taramaya dönüldü: ' + (e && e.message)); }
    }
    return pencereleriSirayla(model, video, pencereler);
  }

  function ogretModul() { return kok.AtikOgret || null; }

  // Doğrusal kafa (kafa.js) yalnızca MobileNet V2 alpha 1.0 ile eğitildi; başka modelde kullanılmaz
  // (eski labels.js yolu devam eder).
  function kafaModul() {
    const K = kok.AtikKafa;
    return (K && typeof K.tahmin === 'function' && typeof K.uygun === 'function' && K.uygun(MODEL_AYARI)) ? K : null;
  }

  // Kafa sonucunu (AtikKafa.tahmin çıktısı) sözleşme 9.4'teki tahmine çevirir. kaynak yine "model" kalır
  // (kafa, modelin parçasıdır). Güven eşiğin altındaysa kategori 'belirsiz'. ilk3, etiket ve karisik
  // MobileNet'ten olduğu gibi korunur. Kafa sonucu bozuksa model tahmini aynen döner.
  function kafaTahmin(modelTahmini, kafa, esik) {
    if (!kafa || kafa.ok !== true || !Number.isFinite(Number(kafa.guven)) || ATIK_KATEGORILERI.concat(['diger']).indexOf(kafa.kategori) === -1) {
      return modelTahmini;
    }
    const g = Math.min(1, Math.max(0, Number(kafa.guven)));
    return Object.assign({}, modelTahmini, {
      kategori: g >= esik ? kafa.kategori : 'belirsiz',
      guven: g,
      kaynak: 'model',
      urun: null
    });
  }

  // Yüklü modelin bilgisini ogret.js'e bildirir (model değişirse kayıtlı eşyalar atılır).
  function modeliBildir() {
    try {
      const O = ogretModul();
      if (O && typeof O.modelAyarla === 'function') {
        O.modelAyarla({ version: MODEL_AYARI.version, alpha: MODEL_AYARI.alpha });
      }
    } catch (e) {
      uyar('Model bilgisi bildirilemedi: ' + (e && e.message));
    }
  }

  function gercekEsyaSayisi() {
    try {
      const O = ogretModul();
      return (O && typeof O.durum === 'function') ? (O.durum().esyaSayisi || 0) : 0;
    } catch (e) {
      return 0;
    }
  }

  // Tanımada kullanılabilecek eşya var mı (kendi + ortak)? Varsa karede embedding da çıkarılır.
  // AtikApp.durum().esyaSayisi yalnızca kendi eşyalarını sayar (sözleşme 9.4); bu sayı iç kullanım içindir.
  function taniEsyaSayisi() {
    try {
      const O = ogretModul();
      if (!O || typeof O.durum !== 'function') { return 0; }
      const d = O.durum();
      return (d.esyaSayisi || 0) + (d.ortakSayisi || 0);
    } catch (e) {
      return 0;
    }
  }

  // "Arka plan" öğretilmiş mi? (taniEsyaSayisi onu saymaz.)
  function arkaPlanVar() {
    try {
      const O = ogretModul();
      return !!(O && typeof O.durum === 'function' && O.durum().arkaPlanVar);
    } catch (e) {
      return false;
    }
  }

  // Yalnızca embedding: model.infer(giris, true). Tensör temizlenir. Dönen: Float32Array.
  async function yalnizEmbedding(model, giris) {
    let t = null;
    try {
      t = model.infer(giris, true);
      return await t.data();
    } finally {
      if (t && !t.isDisposed) { t.dispose(); }
    }
  }

  // İki ayrı geçiş (yedek yol): infer(true) + classify. Her zaman çalışır, ~2 kat yavaş.
  async function ikiGecis(model, giris) {
    const emb = await yalnizEmbedding(model, giris);
    const siniflar = await model.classify(giris, 3);
    return { emb: emb, siniflar: siniflar };
  }

  // Tek ileri geçişte hem embedding hem 1000 sınıf logit'i: MobileNet'in kendi ön işlemesi
  // (infer içindekiyle aynı) uygulanır, grafik iki çıktıyla bir kez çalıştırılır. Sınıf adları
  // ve olasılıklar için model.classify'ın KENDİ kodu kullanılır (infer'i logit'e yönlendiren
  // ince bir sarmalayıcı üzerinden), böylece sonuç classify ile birebir aynıdır.
  // mobilenet 2.1.1'in iç alanlarına (model.model, normalizationConstant, inputMin) dayanır;
  // bu yüzden ilk kullanımda iki geçişli yolla doğrulanır (hizliYolDogrula).
  async function tekGecis(model, giris) {
    const graf = model.model;
    if (!graf || typeof graf.execute !== 'function') { throw new Error('iç model yok'); }
    const cikisAdlari = graf.outputNodes;
    if (!Array.isArray(cikisAdlari) || !cikisAdlari.length) { throw new Error('model çıktı adı yok'); }
    const gomme = MODEL_AYARI.version === 1
      ? 'module_apply_default/MobilenetV1/Logits/global_pool'
      : 'module_apply_default/MobilenetV2/Logits/AvgPool';
    let embT = null, logitT = null;
    try {
      const ciktilar = tf.tidy(function () {
        const ham = (giris instanceof tf.Tensor) ? giris : tf.browser.fromPixels(giris);
        let x = tf.add(tf.mul(tf.cast(ham, 'float32'), model.normalizationConstant), model.inputMin);
        if (ham.shape[0] !== 224 || ham.shape[1] !== 224) { x = tf.image.resizeBilinear(x, [224, 224], true); }
        const toplu = tf.reshape(x, [-1, 224, 224, 3]);
        const o = graf.execute(toplu, [gomme, cikisAdlari[0]]);
        return [tf.squeeze(o[0], [1, 2]), tf.slice(o[1], [0, 1], [-1, 1000])];
      });
      embT = ciktilar[0]; logitT = ciktilar[1];
      const emb = await embT.data();
      embT.dispose(); embT = null;
      const sarmal = Object.create(model);
      sarmal.infer = function () { const l = logitT; return l; }; // classify bunu kendisi dispose eder
      const siniflar = await sarmal.classify(null, 3);
      return { emb: emb, siniflar: siniflar };
    } finally {
      if (embT && !embT.isDisposed) { embT.dispose(); }
      if (logitT && !logitT.isDisposed) { logitT.dispose(); }
    }
  }

  // Hızlı yolu bir kez, tek bir kare (tensör) üzerinde iki geçişli yolla karşılaştırır.
  async function hizliYolDogrula(model, video) {
    let kare = null;
    try {
      kare = tf.browser.fromPixels(video);
      const ref = await ikiGecis(model, kare);
      const hizli = await tekGecis(model, kare);
      const ayni = analizlerAyni(ref, hizli, 1e-3);
      if (!ayni) { uyar('Tek geçişli analiz doğrulanamadı, iki geçişli yola dönüldü.'); }
      return ayni;
    } catch (e) {
      uyar('Tek geçişli analiz kullanılamıyor (' + ((e && e.message) || e) + '), iki geçişli yola dönüldü.');
      return false;
    } finally {
      if (kare && !kare.isDisposed) { kare.dispose(); }
    }
  }

  // Bir kareyi analiz eder. embIste=false ise yalnızca classify (öğretilen eşya yokken eski davranış).
  // Dönen: { emb: Float32Array|null, siniflar: [...] }
  async function kareAnaliz(model, video, embIste) {
    const t0 = Date.now();
    let sonuc;
    if (!embIste) {
      sonuc = { emb: null, siniflar: await model.classify(video, 3) };
    } else {
      if (state.hizliYol === null) { state.hizliYol = await hizliYolDogrula(model, video); }
      if (state.hizliYol) {
        try {
          sonuc = await tekGecis(model, video);
        } catch (e) {
          // Tek geçiş beklenmedik biçimde bozulursa kalıcı olarak iki geçişli yola dön.
          uyar('Tek geçişli analiz çöktü, iki geçişli yola dönüldü: ' + (e && e.message));
          state.hizliYol = false;
          sonuc = await ikiGecis(model, video);
        }
      } else {
        sonuc = await ikiGecis(model, video);
      }
    }
    state.sonAnalizMs = Date.now() - t0;
    state.analizSayisi += 1;
    return sonuc;
  }

  /* ==================================================================
   * 4c. ÖRNEK ÇEKME (eşya öğretme)
   * ================================================================== */

  function bekle(ms) {
    return new Promise(function (coz) { setTimeout(coz, ms); });
  }

  // Sayaç serisini sıfırlar (çekimden sonra: elde tutulan eşya hemen sayılmasın / eski seri sürmesin).
  function seriyiSifirla() {
    state.sayacDurumu = Object.assign({}, state.sayacDurumu, { son: null, ardisik: 0, sayildi: false });
  }

  function ogretOlayi(asama, ek) {
    const d = Object.assign({
      asama: asama, yapilan: 0, hedef: 0, urun: null, hata: null, mesaj: ''
    }, ek || {});
    olayGonder('atik:ogret', d);
  }

  // Hata sonucu üretir ve atik:ogret olayıyla bildirir. Promise ASLA reddedilmez.
  function ogretHata(kod, mesaj, yapilan, hedef) {
    const k = ogretHataKodu(kod);
    const m = mesaj || OGRET_MESAJLARI[kod] || OGRET_MESAJLARI[k] || OGRET_MESAJLARI.bilinmeyen;
    ogretOlayi('hata', { yapilan: yapilan || 0, hedef: hedef || 0, hata: k, mesaj: m });
    return { ok: false, hata: k, mesaj: m };
  }

  // Örnek çeşitlemesi: aynı pozdan çekilen kareler birbirinin kopyası olunca sistem eşyayı değil
  // "o açıdaki sahneyi" ezberler. Her örnek, kameranın anlık karesinin biraz farklı bir görünümünden
  // alınır (rastgele kırpma/ölçek, yatay çevirme, parlaklık). Her 4. örnek değişmemiş tam karedir
  // (tanıma sırasında kullanılan görünüm). Dönen: tanımada kullanılan girdiyle uyumlu bir tuval
  // (224x224, tanımadaki gibi ezilmiş) ya da çeşitleme yapılamazsa video.
  // Çeşitleme ODAK KUTUSUNUN içinde yapılır: kutunun alt bölgesi (kenarın %75-100'ü) rastgele
  // seçilir, bu yüzden kutunun dışındaki hiçbir şey örneğe girmez.
  const CESIT_OLCEK_MIN = 0.75;          // kutunun kenarının oranı olarak kırpma alt sınırı (1 = tüm kutu)
  let cesitTuval = null;
  function cesitliKare(video, sira) {
    try {
      const k = kutuGeometri(video);
      if (!k || typeof document === 'undefined') { return video; }
      if (!cesitTuval) { cesitTuval = document.createElement('canvas'); cesitTuval.width = 224; cesitTuval.height = 224; }
      const g = cesitTuval.getContext('2d');
      if (!g) { return video; }
      const plain = (sira % 4 === 0); // her 4. örnek tanımada kullanılan görünümün aynısı (düz kutu)
      const olcek = plain ? 1 : CESIT_OLCEK_MIN + Math.random() * (1 - CESIT_OLCEK_MIN);
      const s = k.s * olcek;
      const sx = k.sx + (k.s - s) / 2 + (plain ? 0 : (Math.random() - 0.5) * (k.s - s));
      const sy = k.sy + (k.s - s) / 2 + (plain ? 0 : (Math.random() - 0.5) * (k.s - s));
      g.save();
      if (!plain) {
        if ('filter' in g) { g.filter = 'brightness(' + (0.8 + Math.random() * 0.4).toFixed(2) + ') contrast(' + (0.9 + Math.random() * 0.2).toFixed(2) + ')'; }
        if (Math.random() < 0.5) { g.translate(224, 0); g.scale(-1, 1); }
      }
      g.drawImage(video, sx, sy, s, s, 0, 0, 224, 224);
      g.restore();
      return cesitTuval;
    } catch (e) {
      return video;
    }
  }

  async function ornekCekIc(ad, kategori, adetHam) {
    const O = ogretModul();
    if (!O || typeof O.ornekEkleCoklu !== 'function') { return ogretHata('bilinmeyen', OGRET_MESAJLARI['modul-yok']); }
    if (state.cekimde) { return ogretHata('mesgul'); }
    if (state.durum !== 'calisiyor' || !state.model) { return ogretHata('kamera-kapali'); }

    // Çekmeden ÖNCE ad/kategori/sınır kontrolü: boşuna kare çekilmesin.
    const on = O.onKontrol(ad, kategori);
    if (!on.ok) { return ogretHata(on.hata, on.mesaj); }
    const adet = Math.min(adetDogrula(adetHam), on.kalan);

    state.cekimde = true;
    const oturum = state.oturum;
    try {
      ogretOlayi('cekiliyor', { yapilan: 0, hedef: adet });
      const vektorler = [];
      let kareHata = 0;
      const cekimBasi = Date.now();
      let dilim = 0;                     // kaç kare zamanı geçti (başarısız denemeler dahil)
      while (vektorler.length < adet) {
        if (oturum !== state.oturum || state.durum !== 'calisiyor') {
          return ogretHata('kamera-kapali', undefined, vektorler.length, adet);
        }
        const video = videoBul();
        let alindi = false;
        if (video && video.readyState >= 2 && video.videoWidth > 0 && !(typeof document !== 'undefined' && document.hidden)) {
          try {
            const emb = await yalnizEmbedding(state.model, cesitliKare(video, vektorler.length));
            if (oturum !== state.oturum) { continue; } // döngü başında kamera-kapali olarak ele alınır
            vektorler.push(new Float32Array(emb));
            alindi = true;
            kareHata = 0;
            ogretOlayi('cekiliyor', { yapilan: vektorler.length, hedef: adet });
          } catch (e) {
            uyar('Örnek karesi alınamadı: ' + (e && e.message));
          }
        }
        if (!alindi) {
          kareHata += 1;
          if (kareHata >= ORNEK_KARE_HATA_SINIRI) { return ogretHata('bilinmeyen', OGRET_MESAJLARI['kare-yok'], vektorler.length, adet); }
        }
        // Sabit bekleme yerine takvim: süre cihaz hızına bağlı kalmaz, kareler çevirme süresine eşit yayılır.
        dilim += 1;
        if (vektorler.length < adet) { await bekle(Math.max(ORNEK_MIN_BEKLEME_MS, cekimBasi + dilim * ORNEK_ARALIK_MS - Date.now())); }
      }
      if (oturum !== state.oturum || state.durum !== 'calisiyor') {
        return ogretHata('kamera-kapali', undefined, vektorler.length, adet);
      }
      const s = O.ornekEkleCoklu(ad, kategori, vektorler);
      if (!s.ok) { return ogretHata(s.hata, s.mesaj, vektorler.length, adet); }
      ogretOlayi('bitti', { yapilan: adet, hedef: adet, urun: s.urun });
      return { ok: true, urun: s.urun, eklenen: s.eklenen, toplam: s.toplam };
    } catch (e) {
      uyar('Örnek çekme hatası: ' + (e && e.message));
      return ogretHata('bilinmeyen');
    } finally {
      state.cekimde = false;
      seriyiSifirla();
    }
  }

  // Her zaman çözülen Promise: beklenmeyen istisna { ok:false } olur.
  function guvenliSoz(islev) {
    try {
      return Promise.resolve(islev()).catch(function (e) {
        uyar('Öğretme hatası: ' + (e && e.message));
        return { ok: false, hata: 'bilinmeyen', mesaj: OGRET_MESAJLARI.bilinmeyen };
      });
    } catch (e) {
      uyar('Öğretme hatası: ' + (e && e.message));
      return Promise.resolve({ ok: false, hata: 'bilinmeyen', mesaj: OGRET_MESAJLARI.bilinmeyen });
    }
  }

  function ogretYok() {
    return { ok: false, hata: 'bilinmeyen', mesaj: OGRET_MESAJLARI['modul-yok'] };
  }

  // Dönen değerler hem "doğrudan değer" hem "{ok,...}" biçiminde kullanılabilsin diye
  // numaralanamaz (JSON'a girmeyen) bir "ok" alanı eklenir.
  function okIsaretle(nesne, ek) {
    try {
      Object.defineProperty(nesne, 'ok', { value: true, enumerable: false });
      if (ek) { Object.keys(ek).forEach(function (k) { Object.defineProperty(nesne, k, { value: ek[k], enumerable: false }); }); }
    } catch (e) { /* yok say */ }
    return nesne;
  }


  /* ==================================================================
   * 5. TAHMİN DÖNGÜSÜ
   * ================================================================== */

  function sonrakiniPlanla(oturum, baslangic) {
    if (oturum !== state.oturum || state.durum !== 'calisiyor') { return; }
    const gecen = Date.now() - baslangic;
    const bekle = Math.max(20, state.aralikMs - gecen);
    state.zamanlayici = setTimeout(function () { adim(oturum); }, bekle);
  }

  // Tek tahmin adımı. Çakışmaz, gizli sekmede çalışmaz, hata fırlatmaz.
  async function adim(oturum) {
    state.zamanlayici = null;
    if (oturum !== state.oturum || state.durum !== 'calisiyor') { return; }
    // Sekme gizliyken döngü durur; görünür olunca visibilitychange yeniden başlatır.
    if (typeof document !== 'undefined' && document.hidden) { return; }
    if (state.tahminde) { return; }

    const baslangic = Date.now();
    const video = videoBul();
    if (!video || video.readyState < 2 || !video.videoWidth) {
      sonrakiniPlanla(oturum, baslangic);
      return;
    }
    state.tahminde = true;
    kutuGoster();
    try {
      // Öğretilmiş eşya varsa embedding da çıkarılır (tek kare, mümkünse tek geçiş).
      const ogr = ogretModul();
      const kafa = kafaModul();
      const analiz = await kareAnaliz(state.model, video, !!kafa || taniEsyaSayisi() > 0 || arkaPlanVar());
      if (oturum !== state.oturum) { return; } // bu arada durduruldu: sonucu at
      state.ardisikHata = 0;

      let tahmin = tahminHazirla(analiz.siniflar, state.esik, state.tablo);
      // Doğrusal kafa: MobileNet vektöründen 4 sınıflı karar (labels.js eşlemesinin yerine geçer).
      // Kafa kullanılamıyorsa (başka model, bozuk vektör) yukarıdaki eski sonuç aynen kalır.
      if (kafa && analiz.emb) {
        const kr = kafa.tahmin(analiz.emb);
        if (kr && kr.ok) { tahmin = kafaTahmin(tahmin, kr, state.kafaEsik); }
        if (globalThis.ATIK_DEBUG) {
          globalThis.ATIK_DEBUG_KAFA = kr && kr.ok
            ? { puanlar: kr.puanlar, kategori: kr.kategori, guven: kr.guven, esik: state.kafaEsik, karar: tahmin.kategori }
            : { hata: (kr && kr.hata) || 'bilinmeyen' };
        }
      }
      // Önce öğretilen eşya: eşleşirse model sonucunun yerine geçer (ilk3 yine MobileNet'in).
      // Öğretilmiş eşya da Arka plan da yoksa tanıma ve pencere taraması hiç çalışmaz.
      if (analiz.emb && ogr && (taniEsyaSayisi() > 0 || arkaPlanVar())) {
        const taniSecenek = { esik: state.ogretilenEsik, fark: state.ogretilenFark };
        // Adaylar: tam kare + (tarama açıksa) odak kutusu ölçeğinde, tüm görüntüyü gezen pencereler.
        // Her aday ayrı değerlendirilir; en yüksek benzerlikle eşleşen kazanır. "Arka plan" sınıfı
        // her pencerede ayrı yarışır: boş bir pencerede arka plan kazanır, eşyanın olduğu pencerede eşya.
        const adaylar = [{ emb: analiz.emb, ad: 'tam kare' }];
        // Örnek çekilirken tarama atlanır: o sırada tahminler sayılmıyor, tarama yalnızca çekimi yavaşlatır.
        if (state.tarama && !state.cekimde && typeof document !== 'undefined') {
          try {
            const tt0 = Date.now();
            const pen = taniPencereleri(video);
            const embler = await pencereEmbeddingleri(state.model, video, pen);
            state.sonTaramaMs = Date.now() - tt0;
            if (oturum !== state.oturum) { return; }
            embler.forEach(function (e, i) { adaylar.push({ emb: e, ad: 'pencere ' + (i + 1) + '/' + pen.length }); });
          } catch (e) {
            uyar('Tarama hatası, yalnızca tam kare kullanıldı: ' + ((e && e.message) || e));
          }
        }
        let eslesme = null, enIyiAd = '', debugPuan = null, debugAd = '';
        adaylar.forEach(function (a) {
          const e = ogr.tani(a.emb, taniSecenek);
          if (e && (!eslesme || e.benzerlik > eslesme.benzerlik)) { eslesme = e; enIyiAd = a.ad; }
          // Tanılama (yalnızca adreste ?debug varsa): en yüksek puanlı adayın puanları gösterilir.
          if (globalThis.ATIK_DEBUG) {
            try {
              const pp = ogr.puanlar(a.emb);
              if (pp.length && (!debugPuan || pp[0].benzerlik > debugPuan[0].benzerlik)) { debugPuan = pp; debugAd = a.ad; }
            } catch (x) { /* yoksay */ }
          }
        });
        if (globalThis.ATIK_DEBUG && debugPuan) {
          const en = debugPuan[0];
          let karar = 'eşleşme yok';
          if (eslesme) { karar = 'TANINDI: ' + eslesme.ad + ' [' + enIyiAd + ']'; }
          else if (en.kategori === 'arkaplan') { karar = 'arka plan en yakın [' + debugAd + ']'; }
          else if (en.benzerlik < state.ogretilenEsik) { karar = 'reddedildi: eşik altı [' + debugAd + ']'; }
          else { karar = 'reddedildi: fark yetersiz [' + debugAd + ']'; }
          globalThis.ATIK_DEBUG_PUAN = debugPuan.slice(0, 4);
          globalThis.ATIK_DEBUG_KARAR = { karar: karar, esik: state.ogretilenEsik, fark: state.ogretilenFark };
        }
        if (eslesme) { tahmin = ogretilenTahmin(tahmin, eslesme); }
        // Arka plan kilidi. Örnekler odak kutusundan çekildiği için karşılaştırma da kutu görüntüsüyle yapılır.
        let arkaBilgi = null;
        if (arkaPlanVar() && !state.cekimde) {
          try {
            const kutuEmb = (await pencereEmbeddingleri(state.model, video, [kutuGeometri(video)]))[0];
            if (oturum !== state.oturum) { return; }
            const pp = ogr.puanlar(kutuEmb);
            const arka = pp.filter(function (p) { return p.kategori === 'arkaplan'; })[0];
            if (arka) {
              const sustur = !eslesme && pp[0] === arka && arka.benzerlik >= state.arkaPlanEsik;
              if (sustur) { tahmin = Object.assign({}, tahmin, { kategori: 'belirsiz', urun: null }); }
              arkaBilgi = { skor: arka.benzerlik, esik: state.arkaPlanEsik, susturuldu: sustur, enYakin: pp[0] === arka };
            }
          } catch (e) {
            uyar('Arka plan kontrolü yapılamadı: ' + ((e && e.message) || e));
          }
        }
        if (globalThis.ATIK_DEBUG) { globalThis.ATIK_DEBUG_ARKA = arkaBilgi; }
      }
      // Karışık (birden fazla nesne olabilir) tahmin sayılmaz: belirsiz gibi seriyi böler.
      const sayilacak = tahmin.karisik ? 'belirsiz' : tahmin.kategori;
      // Örnek çekilirken sayaç artmaz (çekilen kareler sayılmasın); tahmin olayları sürer.
      const sonuc = state.cekimde
        ? { durum: state.sayacDurumu, sayildi: false }
        : sayacAdim(state.sayacDurumu, sayilacak, ARDISIK_SAYI);
      state.sayacDurumu = sonuc.durum;

      // ?debug: kafa ve Arka plan kilidinden sonra gönderilen son karar.
      if (globalThis.ATIK_DEBUG) { globalThis.ATIK_DEBUG_SON = sayilacak; }
      olayGonder('atik:tahmin', tahmin);
      if (sonuc.sayildi) {
        const mesaj = kuralUygula(tahmin.kategori);
        if (mesaj) { console.info('[Future Spark] ' + mesaj); }
        sayacYayinla();
      }
    } catch (e) {
      state.ardisikHata += 1;
      uyar('Tahmin hatası: ' + (e && e.message));
      if (oturum === state.oturum && state.ardisikHata >= ARDISIK_HATA_SINIRI) {
        dongudurdur();
        kameraKapat();
        state.oturum += 1;
        hataYayinla('bilinmeyen');
        return;
      }
    } finally {
      state.tahminde = false;
    }
    sonrakiniPlanla(oturum, baslangic);
  }

  function dongubaslat(oturum) {
    dongudurdur();
    state.zamanlayici = setTimeout(function () { adim(oturum); }, 0);
  }

  // Sekme tekrar görünür olunca döngüyü devam ettir (gizliyken durmuştu).
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.durum === 'calisiyor' && state.zamanlayici === null && !state.tahminde) {
        // Gizlilik sırasında kalan seri yeni bir nesneye ait olabilir: sıfırla.
        state.sayacDurumu = Object.assign({}, state.sayacDurumu, { son: null, ardisik: 0, sayildi: false });
        dongubaslat(state.oturum);
      }
    });
  }

  /* ==================================================================
   * AtikApp (dışarıya açılan arayüz)
   * ================================================================== */

  // Otomatik ortam (geçici Arka plan): kamera her açıldığında ve "Ortamı yenile" ile çekilir, yalnızca bellekte
  // tutulur (ogret.js geciciArkaPlan). Elle çekilen kalıcı Arka plan olduğu gibi yanında çalışır.
  const ORTAM_ORNEK_ADEDI = 12;          // 12 x 250 ms = yaklaşık 3 sn
  async function ortamCek() {
    const O = ogretModul();
    if (!O || typeof O.geciciArkaPlan !== 'function') { return { ok: false, hata: 'modul-yok' }; }
    if (state.cekimde) { return { ok: false, hata: 'mesgul' }; }
    if (state.durum !== 'calisiyor' || !state.model) { return { ok: false, hata: 'kamera-kapali' }; }
    state.cekimde = true;
    const oturum = state.oturum;
    try {
      olayGonder('atik:ortam', { asama: 'cekiliyor', yapilan: 0, hedef: ORTAM_ORNEK_ADEDI });
      const vektorler = [];
      let kareHata = 0;
      const cekimBasi = Date.now();
      let dilim = 0;
      while (vektorler.length < ORTAM_ORNEK_ADEDI) {
        if (oturum !== state.oturum || state.durum !== 'calisiyor') {
          olayGonder('atik:ortam', { asama: 'iptal', yapilan: vektorler.length, hedef: ORTAM_ORNEK_ADEDI });
          return { ok: false, hata: 'kamera-kapali' };
        }
        const video = videoBul();
        let alindi = false;
        if (video && video.readyState >= 2 && video.videoWidth > 0 && !(typeof document !== 'undefined' && document.hidden)) {
          try {
            const emb = await yalnizEmbedding(state.model, cesitliKare(video, vektorler.length));
            if (oturum !== state.oturum) { continue; }
            vektorler.push(new Float32Array(emb));
            alindi = true;
            kareHata = 0;
            olayGonder('atik:ortam', { asama: 'cekiliyor', yapilan: vektorler.length, hedef: ORTAM_ORNEK_ADEDI });
          } catch (e) {
            uyar('Ortam karesi alınamadı: ' + (e && e.message));
          }
        }
        if (!alindi) {
          kareHata += 1;
          if (kareHata >= ORNEK_KARE_HATA_SINIRI) {
            olayGonder('atik:ortam', { asama: 'hata', yapilan: vektorler.length, hedef: ORTAM_ORNEK_ADEDI });
            return { ok: false, hata: 'kare-yok' };
          }
        }
        dilim += 1;
        if (vektorler.length < ORTAM_ORNEK_ADEDI) { await bekle(Math.max(ORNEK_MIN_BEKLEME_MS, cekimBasi + dilim * ORNEK_ARALIK_MS - Date.now())); }
      }
      const s = O.geciciArkaPlan(vektorler);
      if (!s.ok) {
        olayGonder('atik:ortam', { asama: 'hata', yapilan: vektorler.length, hedef: ORTAM_ORNEK_ADEDI });
        return { ok: false, hata: s.hata || 'bilinmeyen' };
      }
      olayGonder('atik:ortam', { asama: 'hazir', yapilan: s.ornek, hedef: ORTAM_ORNEK_ADEDI });
      return { ok: true, ornek: s.ornek };
    } catch (e) {
      uyar('Ortam çekme hatası: ' + (e && e.message));
      olayGonder('atik:ortam', { asama: 'hata', yapilan: 0, hedef: ORTAM_ORNEK_ADEDI });
      return { ok: false, hata: 'bilinmeyen' };
    } finally {
      state.cekimde = false;
      seriyiSifirla();
    }
  }

  async function baslatIc(oturum) {
    // 1) Etiket tablosunu hazırla (bozuksa her şey 'diger' olur, çökme yok)
    const hazir = tabloHazirla(kok.ATIK_ETIKETLERI);
    state.tablo = kok.ATIK_ETIKETLERI;
    hazir.uyarilar.forEach(function (u) { uyar(u + ' Tüm tahminler "diger" olabilir.'); });

    // 2a) Kamera bu adreste kullanılabilir mi? Model indirilmeden ÖNCE kontrol et
    //     (güvensiz adreste boşuna 15 sn model indirilmesin).
    const md = (typeof navigator !== 'undefined') && navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== 'function') {
      uyar('mediaDevices yok (sayfa localhost ya da HTTPS değil olabilir).');
      hataYayinla('guvensiz-adres');
      return;
    }

    // 2) Model
    durumYayinla('model-yukleniyor');
    try {
      await zamanAsimli(modelYukle(), MODEL_ZAMAN_ASIMI_MS);
    } catch (e) {
      uyar('Model yüklenemedi: ' + (e && e.message));
      if (oturum === state.oturum) { hataYayinla('model-yuklenemedi'); }
      return;
    }
    modeliBildir(); // ogret.js'e hangi model olduğunu söyle (uyumsuz kayıtlı eşyalar atılır)
    if (oturum !== state.oturum) { return; }

    // 3) Kamera
    durumYayinla('kamera-aciliyor');
    const video = videoBul();
    if (!video) {
      uyar('Sayfada id="kamera" olan video öğesi yok.');
      hataYayinla('bilinmeyen', 'Sayfada kamera görüntüsü için yer yok. Sayfayı yenileyip tekrar dene.');
      return;
    }
    let akis;
    try {
      akis = await kameraAc();
    } catch (e) {
      if (oturum !== state.oturum) { return; }
      const c = kameraHatasiCevir(e);
      uyar('Kamera açılamadı (' + ((e && e.name) || 'bilinmeyen') + ').');
      hataYayinla(c.hataKodu, c.mesaj);
      return;
    }
    if (oturum !== state.oturum) {
      // Beklerken durdur() çağrıldı: açılan kamerayı hemen kapat.
      try { akis.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* yok say */ }
      return;
    }
    state.stream = akis;
    try {
      akis.getVideoTracks().forEach(function (t) {
        t.onended = function () {
          // Kamera çıkarıldı ya da başka yerden kapatıldı.
          if (state.stream === akis && state.durum === 'calisiyor') {
            dongudurdur();
            kameraKapat();
            state.oturum += 1;
            hataYayinla('kamera-yok');
          }
        };
      });
      video.srcObject = akis;
      try { await video.play(); } catch (e) { /* autoplay zaten başlatmış olabilir */ }
      await videoHazirBekle(video);
    } catch (e) {
      if (oturum !== state.oturum) { return; }
      uyar('Kamera görüntüsü alınamadı: ' + (e && e.message));
      kameraKapat();
      hataYayinla('bilinmeyen');
      return;
    }
    if (oturum !== state.oturum) { return; }

    // 4) Döngü
    state.ardisikHata = 0;
    durumYayinla('calisiyor');
    dongubaslat(oturum);
    ortamCek().catch(function (e) { uyar('Ortam çekilemedi: ' + (e && e.message)); });
  }

  const AtikApp = {
    baslat: function () {
      try {
        if (state.durum === 'calisiyor') { return Promise.resolve(AtikApp.durum()); }
        if (state.durum === 'model-yukleniyor' || state.durum === 'kamera-aciliyor') {
          return state.baslatSozu || Promise.resolve(AtikApp.durum());
        }
        state.oturum += 1;
        const oturum = state.oturum;
        const soz = baslatIc(oturum).catch(function (e) {
          // Beklenmeyen her şey olayla bildirilir, istisna dışarı çıkmaz.
          uyar('Beklenmeyen hata: ' + (e && e.message));
          if (oturum === state.oturum) { kameraKapat(); hataYayinla('bilinmeyen'); }
        }).then(function () {
          if (state.baslatSozu === soz) { state.baslatSozu = null; }
          return AtikApp.durum();
        });
        state.baslatSozu = soz;
        return soz;
      } catch (e) {
        uyar('Beklenmeyen hata: ' + (e && e.message));
        try { hataYayinla('bilinmeyen'); } catch (e2) { /* yok say */ }
        return Promise.resolve(AtikApp.durum());
      }
    },

    // Geçici Arka planı (ortamı) yeniden çeker; kamera çalışıyor olmalı. Promise döner, reddedilmez.
    ortamiYenile: function () {
      return guvenliSoz(function () { return ortamCek(); });
    },

    durdur: function () {
      try {
        const oncekiDurum = state.durum;
        state.oturum += 1; // bekleyen baslat/döngü işlerini iptal eder
        dongudurdur();
        kameraKapat();
        state.baslatSozu = null;
        if (ogretModul() && typeof ogretModul().geciciArkaPlanTemizle === 'function') { ogretModul().geciciArkaPlanTemizle(); }
        if (oncekiDurum !== 'bosta' && oncekiDurum !== 'durdu') {
          durumYayinla('durdu');
        }
      } catch (e) {
        uyar('Durdurma hatası: ' + (e && e.message));
      }
    },

    sayaciSifirla: function () {
      try {
        // Seri bilgisi (son/ardisik/sayildi) korunur: elde tutulan nesne hemen yeniden sayılmasın.
        state.sayacDurumu = Object.assign({}, state.sayacDurumu, {
          sayac: { plastik: 0, kagit: 0, cam: 0, diger: 0, toplam: 0 }
        });
        sayacYayinla();
      } catch (e) {
        uyar('Sayaç sıfırlama hatası: ' + (e && e.message));
      }
    },

    ayarla: function (ayar) {
      try {
        if (!ayar || typeof ayar !== 'object') { return; }
        // Skorlama değişirse eşikler o skorlamanın başlangıç değerlerine döner; aynı çağrıdaki değerler sonra uygulanır.
        if (typeof ayar.merkez === 'boolean' && ogretModul() && typeof ogretModul().merkezAyarla === 'function') {
          ogretModul().merkezAyarla(ayar.merkez);
          Object.assign(state, skorEsikleri());
        }
        const e = sayiDogrula(ayar.esik, ESIK_ARALIGI);
        if (e !== null) { state.esik = e; }
        const a = sayiDogrula(ayar.aralikMs, ARALIK_SINIRI);
        if (a !== null) { state.aralikMs = a; }
        const oe = sayiDogrula(ayar.ogretilenEsik, OGRETILEN_ESIK_ARALIGI);
        if (oe !== null) { state.ogretilenEsik = oe; }
        const of = sayiDogrula(ayar.ogretilenFark, OGRETILEN_FARK_ARALIGI);
        if (of !== null) { state.ogretilenFark = of; }
        const ke = sayiDogrula(ayar.kafaEsik, KAFA_ESIK_ARALIGI);
        if (ke !== null) { state.kafaEsik = ke; }
        const ae = sayiDogrula(ayar.arkaPlanEsik, ARKAPLAN_ESIK_ARALIGI);
        if (ae !== null) { state.arkaPlanEsik = ae; }
        if (typeof ayar.tarama === 'boolean') { state.tarama = ayar.tarama; }
        const od = sayiDogrula(ayar.odak, KUTU_ARALIGI);
        if (od !== null) { state.odak = od; kutuGoster(); }
      } catch (e) {
        uyar('Ayar hatası: ' + (e && e.message));
      }
    },

    durum: function () {
      return {
        durum: state.durum,
        esik: state.esik,
        aralikMs: state.aralikMs,
        sayac: Object.assign({}, state.sayacDurumu.sayac),
        ogretilenEsik: state.ogretilenEsik,
        ogretilenFark: state.ogretilenFark,
        kafaEsik: state.kafaEsik,
        arkaPlanEsik: state.arkaPlanEsik,
        merkez: !!(ogretModul() && ogretModul().merkezEtkin && ogretModul().merkezEtkin()),
        kafaEtkin: !!kafaModul(),
        esyaSayisi: gercekEsyaSayisi()   // "Arka plan" hariç, öğretilen eşya sayısı
      };
    },

    // Eşya öğretme (sözleşme 9.3). Hepsi Promise döner, ASLA reddedilmez, istisna fırlatmaz.
    ogret: {
      ornekCek: function (ad, kategori, adet) {
        return guvenliSoz(function () { return ornekCekIc(ad, kategori, adet); });
      },
      arkaPlanCek: function (adet) {
        return guvenliSoz(function () {
          const O = ogretModul();
          const k = (O && O.SABITLER) ? O.SABITLER : { ARKAPLAN_AD: 'Arka plan', ARKAPLAN_KATEGORI: 'arkaplan' };
          return ornekCekIc(k.ARKAPLAN_AD, k.ARKAPLAN_KATEGORI, adet);
        });
      },
      // Düz dizi olarak da, { ok:true, esyalar } olarak da kullanılır (ok/esyalar numaralanamaz alanlar).
      liste: function () {
        return guvenliSoz(function () {
          const O = ogretModul();
          if (!O) { return okIsaretle([], { esyalar: [] }); }
          const l = O.liste();
          return okIsaretle(l, { esyalar: l });
        });
      },
      sil: function (id) {
        return guvenliSoz(function () { const O = ogretModul(); return O ? O.sil(id) : ogretYok(); });
      },
      tumunuSil: function () {
        return guvenliSoz(function () { const O = ogretModul(); return O ? O.tumunuSil() : ogretYok(); });
      },
      // Dışa aktarma nesnesi (JSON.stringify'a hazır; numaralanamaz "ok:true" alanı JSON'a girmez).
      disaAktar: function () {
        return guvenliSoz(function () {
          const O = ogretModul();
          return O ? okIsaretle(O.disaAktar()) : ogretYok();
        });
      },
      iceAktar: function (nesne) {
        return guvenliSoz(function () {
          const O = ogretModul();
          return O ? O.iceAktar(nesne, { birlestir: true }) : ogretYok();
        });
      }
    },

    // Test için: saf fonksiyonlar ve ayar nesnesi (arayüz kullanmamalı).
    _test: {
      ogretilenTahmin: ogretilenTahmin,
      kafaTahmin: kafaTahmin,
      adetDogrula: adetDogrula,
      ogretHataKodu: ogretHataKodu,
      analizlerAyni: analizlerAyni,
      // Ölçüm/doğrulama yardımcıları (tarayıcı testleri): model yüklüyken çalışır.
      analizOlcum: function () { return { hizliYol: state.hizliYol, sonAnalizMs: state.sonAnalizMs, analizSayisi: state.analizSayisi, cekimde: state.cekimde, cokluYol: state.cokluYol, sonTaramaMs: state.sonTaramaMs }; },
      kareAnaliz: function (video, embIste) { return kareAnaliz(state.model, video, embIste); },
      ikiGecis: function (giris) { return ikiGecis(state.model, giris); },
      tekGecis: function (giris) { return tekGecis(state.model, giris); },
      modelNesnesi: function () { return state.model; },
      hizliYolAyarla: function (v) { state.hizliYol = v; },
      kategoriBul: kategoriBul,
      tabloHazirla: tabloHazirla,
      tahminHazirla: tahminHazirla,
      karisikMi: karisikMi,
      sayacBaslangic: sayacBaslangic,
      sayacAdim: sayacAdim,
      sayiDogrula: sayiDogrula,
      kameraHatasiCevir: kameraHatasiCevir,
      kuralUygula: kuralUygula,
      modelAyari: MODEL_AYARI,
      ARDISIK_SAYI: ARDISIK_SAYI
    }
  };

  kok.AtikApp = AtikApp;
})(typeof window !== 'undefined' ? window : globalThis);
