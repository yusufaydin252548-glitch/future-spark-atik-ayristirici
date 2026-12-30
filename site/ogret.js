/*
 * Future Spark - Yapay Zekâ Atık Ayrıştırıcı
 * ogret.js (Ajan A: Çekirdek, eşya öğretme) - saf veri / benzerlik / depolama modülü.
 *
 * Sözleşme: d:\EmreK\SOZLESME.md bölüm 9.2 (window.AtikOgret).
 * Klasik script (ES2020), derleme yok. DOM, kamera ve model KULLANMAZ; Node'da da çalışır
 * (globalThis). Yalnızca app.js çağırır.
 *
 * Fikir: MobileNet'in her kare için çıkardığı sayısal özellik vektörü (embedding)
 * saklanır, yeni karelerle KOSİNÜS benzerliğiyle karşılaştırılır. Fotoğraf saklanmaz,
 * sadece sayılar. Veri cihazdan dışarı çıkmaz (localStorage ya da bellek).
 *
 * Dosya düzeni:
 *   1. SABİTLER           - sınırlar ve eşikler (burayı değiştir)
 *   2. YARDIMCILAR        - ad, vektör doğrulama / normalleştirme
 *   3. KAYIT DOĞRULAMA    - içe aktarma ve depodan okuma için tek sıkı doğrulayıcı
 *   4. olustur()          - AtikOgret örneği (durum, tanıma, depolama, dışa/içe aktarma)
 *
 * Tüm yöntemler istisna fırlatmaz; hata { ok:false, hata:"kod", mesaj:"Türkçe" } olarak döner.
 */
(function (kok) {
  'use strict';

  /* ==================================================================
   * 1. SABİTLER
   * ================================================================== */

  const SURUM = 1;                       // kayıt / dışa aktarma biçimi sürümü
  const DEPO_ANAHTARI = 'futurespark.esyalar.v1';

  const MAKS_ESYA = 30;                  // "Arka plan" hariç eşya sayısı sınırı
  const MAKS_ORNEK = 60;                 // eşya başına örnek sınırı
  const AD_MIN = 1;                      // ad uzunluğu (karakter)
  const AD_MAX = 30;
  const VARSAYILAN_CEKIM = 20;           // tek seferde çekilecek örnek sayısı

  // Tanıma kuralı. DİKKAT: bu değerler gerçek kamerayla ve gerçek nesnelerle AYARLANMADI,
  // yalnızca sahte (sentetik) görüntülerle mekanik olarak denendi. Gerçek denemede değiştir.
  // Merkezlenmiş skorlama (merkez.js yüklüyse): benzerlik normalize(v - merkez) üzerinden. Eşikler başlangıç değeri.
  const OGRETILEN_ESIK = 0.45;           // en iyi sınıfın en az bu benzerliği olmalı
  const FARK_ESIGI = 0.05;               // en iyi sınıf ikinciden en az bu kadar önde olmalı
  const ARKAPLAN_ESIK = 0.55;            // app.js Arka plan kilidi için
  // Ham kosinüs (eski skorlama: merkez.js yok ya da merkezAyarla(false))
  const HAM_OGRETILEN_ESIK = 0.80;
  const HAM_FARK_ESIGI = 0.03;
  const HAM_ARKAPLAN_ESIK = 0.80;
  const EN_IYI_ORNEK = 3;                // sınıf puanı: en iyi bu kadar örneğin ortalaması

  // Vektör sınırları (MobileNet v1: 1024, v2: 1280 boyut).
  const VEKTOR_MIN_BOYUT = 4;
  const VEKTOR_MAKS_BOYUT = 4096;
  const VEKTOR_MAKS_DEGER = 1e6;         // tek bir sayının en büyük mutlak değeri (taşmayı önler)
  const YUVARLAMA = 1000;                // dışa aktarma / depolama: 3 ondalık

  // Bir JSON metninin kabul edilen en büyük uzunluğu (karakter). Tam dolu bir dışa aktarma
  // (31 eşya x 60 örnek x 1280 sayı, 3 ondalık) yaklaşık 15 MB tutar.
  const MAKS_JSON_KARAKTER = 25000000;

  const KATEGORILER = ['plastik', 'kagit', 'cam', 'diger'];
  const ARKAPLAN_KATEGORI = 'arkaplan';
  const ARKAPLAN_AD = 'Arka plan';

  // Ortak havuz (sözleşme 10): sunucudan gelen, eğitmen onaylı, SALT OKUNUR eşyalar. Kendi
  // eşyalarından ayrı bir kümede tutulur, depoya (localStorage) yazılmaz.
  const MAKS_ORTAK_ESYA = 100;           // sunucu sınırı 60; istemci tarafı biraz payla kabul eder

  const MODEL_ALPHA_ARALIGI = [0.1, 4];
  const MODEL_VERSION_ARALIGI = [1, 10];

  const HATA_MESAJLARI = {
    'ad-gecersiz': 'Eşyanın adı 1 ile 30 karakter arasında, düz bir yazı olmalı.',
    'kategori-gecersiz': 'Bu eşyanın hangi atık kutusuna girdiğini seç.',
    'ad-kategori-celisiyor': 'Bu adla başka bir kutuda eşya var. Önce onu sil ya da farklı bir ad ver.',
    'sinir-doldu': 'Sınıra ulaşıldı. Önce bir eşyayı sil.',
    'sinir-esya': 'En fazla ' + MAKS_ESYA + ' eşya öğretebilirsin. Önce bir eşyayı sil.',
    'sinir-ornek': 'Bu eşya için en fazla ' + MAKS_ORNEK + ' örnek olur. Önce eşyayı sil, sonra yeniden öğret.',
    'vektor-gecersiz': 'Örnek bozuk: sayılardan oluşan, boş olmayan bir liste olmalı.',
    'vektor-boyutu': 'Örneğin boyutu, daha önce öğretilenlerle uyuşmuyor.',
    'depolama-dolu': 'Tarayıcının kayıt alanı doldu. Bir eşyayı sil ve tekrar dene.',
    'dosya-gecersiz': 'Bu dosya geçerli bir Future Spark eşya dosyası değil.',
    'dosya-cok-buyuk': 'Dosya çok büyük, içe aktarılamadı.',
    'surum-desteklenmiyor': 'Bu dosyanın sürümü desteklenmiyor.',
    'model-uyumsuz': 'Bu dosya başka bir yapay zekâ modeliyle hazırlanmış, bu sayfayla uyumlu değil.',
    'bulunamadi': 'Bu eşya bulunamadı.',
    'bilinmeyen': 'Beklenmeyen bir sorun oldu.'
  };

  function hata(kod, mesaj, ek) {
    const r = { ok: false, hata: kod, mesaj: mesaj || HATA_MESAJLARI[kod] || HATA_MESAJLARI.bilinmeyen };
    if (ek) { Object.keys(ek).forEach(function (k) { r[k] = ek[k]; }); }
    return r;
  }

  /* ==================================================================
   * 2. YARDIMCILAR (saf)
   * ================================================================== */

  function duzNesneMi(x) {
    return x !== null && typeof x === 'object' && !Array.isArray(x) && !ArrayBuffer.isView(x);
  }

  function kendi(nesne, anahtar) {
    return Object.prototype.hasOwnProperty.call(nesne, anahtar);
  }

  // Ad: düz metin. Kontrol / görünmez / yön değiştirici karakterler atılır, boşluklar tek
  // boşluğa indirilir, uçlar kırpılır. HTML olarak yorumlanmaz (arayüz textContent kullanır).
  // Dönen: { ok:true, ad } ya da hata nesnesi.
  function adTemizle(ad) {
    if (typeof ad !== 'string') { return hata('ad-gecersiz'); }
    let s = ad;
    try { s = s.normalize('NFC'); } catch (e) { /* yok say */ }
    s = s.replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB]/g, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    const uzunluk = Array.from(s).length; // kod noktası sayısı (emoji tek karakter)
    if (uzunluk < AD_MIN || uzunluk > AD_MAX) { return hata('ad-gecersiz'); }
    if (/[\uD800-\uDFFF]/.test(s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ''))) {
      return hata('ad-gecersiz'); // eşleşmemiş vekil karakter
    }
    return { ok: true, ad: s };
  }

  // Büyük/küçük harf duyarsız (Türkçe kurallı) karşılaştırma anahtarı.
  function adAnahtari(ad) {
    try { return ad.toLocaleLowerCase('tr-TR'); } catch (e) { return ad.toLowerCase(); }
  }

  const ARKAPLAN_ANAHTARI = adAnahtari(ARKAPLAN_AD);

  function kategoriGecerli(k) {
    return typeof k === 'string' && (KATEGORILER.indexOf(k) !== -1 || k === ARKAPLAN_KATEGORI);
  }

  function sayiDizisiMi(v) {
    if (Array.isArray(v)) { return true; }
    return ArrayBuffer.isView(v) && !(v instanceof DataView) && typeof v.length === 'number';
  }

  // Vektörü doğrular ve L2-normalize eder (birim uzunluk). Girdiyi değiştirmez.
  // Dönen: { ok:true, v: Float32Array } ya da hata nesnesi.
  function vektorHazirla(vektor) {
    if (!sayiDizisiMi(vektor)) { return hata('vektor-gecersiz'); }
    const n = vektor.length;
    if (n < VEKTOR_MIN_BOYUT || n > VEKTOR_MAKS_BOYUT) { return hata('vektor-gecersiz', 'Örneğin boyutu kabul edilen aralıkta değil.'); }
    let enBuyuk = 0;
    for (let i = 0; i < n; i++) {
      const x = vektor[i];
      if (typeof x !== 'number' || !Number.isFinite(x) || Math.abs(x) > VEKTOR_MAKS_DEGER) {
        return hata('vektor-gecersiz');
      }
      const a = Math.abs(x);
      if (a > enBuyuk) { enBuyuk = a; }
    }
    if (enBuyuk === 0) { return hata('vektor-gecersiz', 'Örnek tamamen sıfır, kullanılamaz.'); }
    let kareToplam = 0;
    for (let i = 0; i < n; i++) { const o = vektor[i] / enBuyuk; kareToplam += o * o; }
    const norm = enBuyuk * Math.sqrt(kareToplam);
    const cikis = new Float32Array(n);
    for (let i = 0; i < n; i++) { cikis[i] = vektor[i] / norm; }
    return { ok: true, v: cikis };
  }

  function nokta(a, b) {
    let t = 0;
    for (let i = 0; i < a.length; i++) { t += a[i] * b[i]; }
    return t;
  }

  function yuvarla(f32) {
    const d = new Array(f32.length);
    for (let i = 0; i < f32.length; i++) {
      const r = Math.round(f32[i] * YUVARLAMA) / YUVARLAMA;
      d[i] = r === 0 ? 0 : r; // -0 yazılmasın
    }
    return d;
  }

  function modelGecerli(m) {
    return duzNesneMi(m) && kendi(m, 'version') && kendi(m, 'alpha') &&
      typeof m.version === 'number' && Number.isFinite(m.version) &&
      m.version >= MODEL_VERSION_ARALIGI[0] && m.version <= MODEL_VERSION_ARALIGI[1] &&
      typeof m.alpha === 'number' && Number.isFinite(m.alpha) &&
      m.alpha >= MODEL_ALPHA_ARALIGI[0] && m.alpha <= MODEL_ALPHA_ARALIGI[1];
  }

  function modelKopya(m) { return { version: m.version, alpha: m.alpha }; }
  function modelEsit(a, b) { return !!a && !!b && a.version === b.version && a.alpha === b.alpha; }

  // q8 vektör biçimi (sözleşme 10.3): L2-normalize vektör, her eleman round(x*127) -> Int8, dizi base64.
  const B64_HARFLER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const B64_ARA = (function () {
    const t = new Int16Array(128).fill(-1);
    for (let i = 0; i < B64_HARFLER.length; i++) { t[B64_HARFLER.charCodeAt(i)] = i; }
    return t;
  })();

  // Vektörü (Float32Array/dizi) q8 base64 metnine çevirir. Dönen: { ok:true, q8 } ya da hata nesnesi.
  function q8Kodla(vektor) {
    const h = vektorHazirla(vektor);
    if (!h.ok) { return h; }
    const n = h.v.length;
    const bayt = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let d = Math.round(h.v[i] * 127);
      if (d > 127) { d = 127; } else if (d < -127) { d = -127; }
      bayt[i] = d & 255;
    }
    let s = '';
    for (let i = 0; i < n; i += 3) {
      const a = bayt[i], b = i + 1 < n ? bayt[i + 1] : 0, c = i + 2 < n ? bayt[i + 2] : 0;
      s += B64_HARFLER[a >> 2] + B64_HARFLER[((a & 3) << 4) | (b >> 4)] +
        (i + 1 < n ? B64_HARFLER[((b & 15) << 2) | (c >> 6)] : '=') +
        (i + 2 < n ? B64_HARFLER[c & 63] : '=');
    }
    return { ok: true, q8: s };
  }

  // q8 base64 metnini Float32Array'e çevirir (henüz normalize değil: vektorHazirla normalize eder).
  // Geçersizse null. Boyut VEKTOR_MIN_BOYUT..VEKTOR_MAKS_BOYUT arasında olmalı.
  function q8Coz(metin) {
    if (typeof metin !== 'string' || metin.length < 4 || metin.length % 4 !== 0 || metin.length > 8000) { return null; }
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(metin)) { return null; }
    const dolgu = metin.endsWith('==') ? 2 : (metin.endsWith('=') ? 1 : 0);
    const n = (metin.length / 4) * 3 - dolgu;
    if (n < VEKTOR_MIN_BOYUT || n > VEKTOR_MAKS_BOYUT) { return null; }
    const cikis = new Float32Array(n);
    let j = 0;
    for (let i = 0; i < metin.length; i += 4) {
      const a = B64_ARA[metin.charCodeAt(i)], b = B64_ARA[metin.charCodeAt(i + 1)];
      const c = metin[i + 2] === '=' ? 0 : B64_ARA[metin.charCodeAt(i + 2)];
      const d = metin[i + 3] === '=' ? 0 : B64_ARA[metin.charCodeAt(i + 3)];
      const x = (a << 18) | (b << 12) | (c << 6) | d;
      const bayt = [(x >> 16) & 255, (x >> 8) & 255, x & 255];
      for (let k = 0; k < 3 && j < n; k++) {
        const v = bayt[k] > 127 ? bayt[k] - 256 : bayt[k];
        cikis[j++] = v === -128 ? -1 : v / 127;
      }
    }
    return cikis;
  }

  // Sınıf puanı: sınıfın örnekleriyle benzerlikten en iyi `k` tanesinin ortalaması.
  function enIyiOrtalama(benzerlikler, k) {
    const en = [];
    for (let i = 0; i < benzerlikler.length; i++) {
      const b = benzerlikler[i];
      let j = en.length;
      if (en.length < k) { en.push(b); } else if (b > en[en.length - 1]) { j = en.length - 1; en[j] = b; } else { continue; }
      while (j > 0 && en[j] > en[j - 1]) { const t = en[j]; en[j] = en[j - 1]; en[j - 1] = t; j--; }
    }
    let t = 0;
    for (let i = 0; i < en.length; i++) { t += en[i]; }
    return en.length ? t / en.length : 0;
  }

  /* ==================================================================
   * 3. KAYIT DOĞRULAMA (içe aktarma + depodan okuma için ortak, sıkı)
   * ================================================================== */

  // Girdi: JSON metni ya da nesne. Dönen: { ok:true, model, urunler:[{id,ad,kategori,vek:[Float32Array]}], boyut }
  // ya da hata nesnesi. Hiçbir alan doğrudan kopyalanmaz (yalnızca bilinen alanlar okunur;
  // "__proto__" gibi anahtarlar etkisizdir). Tüm girdi doğrulanır, biri bozuksa hepsi reddedilir.
  // depodan: true ise model bilgisi eksik (null) olabilir (model henüz bilinmezken kaydedilmişse).
  function kayitCoz(girdi, depodan) {
    let k = girdi;
    if (typeof k === 'string') {
      if (k.length > MAKS_JSON_KARAKTER) { return hata('dosya-cok-buyuk'); }
      try { k = JSON.parse(k); } catch (e) { return hata('dosya-gecersiz'); }
    }
    if (!duzNesneMi(k)) { return hata('dosya-gecersiz'); }
    if (!kendi(k, 'surum') || k.surum !== SURUM) {
      return hata(typeof k.surum === 'number' && kendi(k, 'surum') ? 'surum-desteklenmiyor' : 'dosya-gecersiz');
    }
    if (!kendi(k, 'urunler') || !Array.isArray(k.urunler)) { return hata('dosya-gecersiz'); }
    if (k.urunler.length > MAKS_ESYA + 1) { return hata('dosya-gecersiz', 'Dosyada çok fazla eşya var.'); }
    const modelYok = !!depodan && kendi(k, 'model') && k.model === null;
    if (!modelYok && (!kendi(k, 'model') || !modelGecerli(k.model))) { return hata('model-uyumsuz'); }

    const urunler = [];
    const anahtarlar = Object.create(null);
    let boyut = null;
    let gercek = 0;
    for (let i = 0; i < k.urunler.length; i++) {
      const u = k.urunler[i];
      if (!duzNesneMi(u)) { return hata('dosya-gecersiz'); }
      if (!kendi(u, 'kategori') || !kategoriGecerli(u.kategori)) { return hata('dosya-gecersiz', 'Dosyada geçersiz bir atık türü var.'); }
      const adSonuc = adTemizle(kendi(u, 'ad') ? u.ad : undefined);
      if (!adSonuc.ok) { return hata('dosya-gecersiz', 'Dosyada geçersiz bir eşya adı var.'); }
      const anahtar = adAnahtari(adSonuc.ad);
      if (u.kategori === ARKAPLAN_KATEGORI) {
        if (anahtar !== ARKAPLAN_ANAHTARI) { return hata('dosya-gecersiz', 'Arka plan kaydının adı bozuk.'); }
      } else {
        if (anahtar === ARKAPLAN_ANAHTARI) { return hata('dosya-gecersiz', 'Arka plan adı başka bir eşyaya verilemez.'); }
        gercek++;
      }
      if (anahtarlar[anahtar]) { return hata('dosya-gecersiz', 'Dosyada aynı adlı iki eşya var.'); }
      anahtarlar[anahtar] = true;
      if (!kendi(u, 'vektorler') || !Array.isArray(u.vektorler)) { return hata('dosya-gecersiz'); }
      if (u.vektorler.length < 1 || u.vektorler.length > MAKS_ORNEK) { return hata('dosya-gecersiz', 'Bir eşyanın örnek sayısı sınırın dışında.'); }
      const vek = [];
      for (let j = 0; j < u.vektorler.length; j++) {
        const h = vektorHazirla(u.vektorler[j]);
        if (!h.ok) { return hata('dosya-gecersiz', 'Dosyada bozuk bir örnek var.'); }
        if (boyut === null) { boyut = h.v.length; } else if (h.v.length !== boyut) { return hata('vektor-boyutu', 'Dosyadaki örneklerin boyutları birbirini tutmuyor.'); }
        vek.push(h.v);
      }
      let id = null;
      if (kendi(u, 'id') && typeof u.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(u.id)) { id = u.id; }
      urunler.push({ id: id, ad: adSonuc.ad, kategori: u.kategori, vek: vek });
    }
    if (gercek > MAKS_ESYA) { return hata('dosya-gecersiz', 'Dosyada çok fazla eşya var.'); }
    return { ok: true, model: modelYok ? null : modelKopya(k.model), urunler: urunler, boyut: boyut };
  }

  /* ==================================================================
   * 4. AtikOgret ÖRNEĞİ
   * ================================================================== */

  function varsayilanDepo() {
    try {
      const d = kok.localStorage; // erişim bile SecurityError verebilir
      if (d && typeof d.getItem === 'function' && typeof d.setItem === 'function') {
        d.getItem(DEPO_ANAHTARI);
        return d;
      }
    } catch (e) { /* yok say */ }
    return null;
  }

  function kotaHatasiMi(e) {
    if (!e) { return false; }
    return e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      e.code === 22 || e.code === 1014;
  }

  // sec.depo: Storage benzeri nesne ya da null (yalnızca bellek). Verilmezse localStorage denenir.
  // sec.bildir(ad, detail): olay göndericisi (varsayılan: window üzerinde CustomEvent).
  function olustur(sec) {
    sec = duzNesneMi(sec) ? sec : {};
    let depo = (kendi(sec, 'depo')) ? sec.depo : varsayilanDepo();
    if (depo && (typeof depo.getItem !== 'function' || typeof depo.setItem !== 'function')) { depo = null; }

    let urunler = [];          // [{id, ad, kategori, vek:[Float32Array]}]
    let aktifModel = null;     // sayfada yüklü modelin bilgisi (modelAyarla ile)
    let kayitModeli = null;    // bellekteki verinin hangi modelden geldiği
    let sonUyari = null;
    let idSayaci = 0;
    let ortak = [];            // ortak havuz: [{id, ad, kategori, vek:[Float32Array]}] (salt okunur, depoya yazılmaz)
    let ortakModel = null;     // ortak havuzun hazırlandığı model {version, alpha}

    function bildir(ad, detail) {
      try {
        if (typeof sec.bildir === 'function') { sec.bildir(ad, detail); return; }
        if (typeof kok.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
          kok.dispatchEvent(new CustomEvent(ad, { detail: detail }));
        }
      } catch (e) { /* dinleyici hatası modülü bozmasın */ }
    }

    function uyar(kod, mesaj) {
      sonUyari = { kod: kod, mesaj: mesaj };
      bildir('atik:ogret-uyari', { kod: kod, mesaj: mesaj });
    }

    function yeniId() {
      idSayaci += 1;
      let r = '';
      try { r = Math.floor(Math.random() * 1679616).toString(36); } catch (e) { /* yok say */ }
      return 'e' + Date.now().toString(36) + idSayaci.toString(36) + r;
    }

    function kimlikBenzersiz(id, kullanilan) { return id && !kullanilan[id]; }

    function boyutuBul(liste) {
      return liste.length ? liste[0].vek[0].length : null;
    }

    function gercekSayisi(liste) {
      let n = 0;
      liste.forEach(function (u) { if (u.kategori !== ARKAPLAN_KATEGORI) { n++; } });
      return n;
    }

    function ornekSayisi(liste) {
      let n = 0;
      liste.forEach(function (u) { n += u.vek.length; });
      return n;
    }

    function listeOlustur() {
      return urunler.map(function (u) { return { id: u.id, ad: u.ad, kategori: u.kategori, ornek: u.vek.length }; });
    }

    // Kendi eşyalarının adı ortak bir eşyayla aynıysa KENDİ eşyası kazanır: ortaktaki aynı adlı eşya
    // (kategorisi farklı olsa bile) tanımada kullanılmaz ve ortak listede görünmez. Kendi eşyasını
    // silince ortak olan yeniden etkin olur. Boyutu kendi eşyalarınınkinden farklı olan ortak
    // eşyalar da (başka model) kullanılmaz.
    function etkinOrtak() {
      if (!ortak.length) { return []; }
      const adlar = Object.create(null);
      urunler.forEach(function (u) { adlar[adAnahtari(u.ad)] = true; });
      const boyut = boyutuBul(urunler);
      return ortak.filter(function (o) {
        return !adlar[adAnahtari(o.ad)] && (boyut === null || o.vek[0].length === boyut);
      });
    }

    function ortakListeOlustur() {
      return etkinOrtak().map(function (o) { return { id: o.id, ad: o.ad, kategori: o.kategori, ornek: o.vek.length, kaynak: 'ortak' }; });
    }

    function ortakDegisti() {
      bildir('atik:ortak', { esyalar: ortakListeOlustur() });
    }

    function degisti() {
      bildir('atik:esyalar', { esyalar: listeOlustur() });
      if (ortak.length) { ortakDegisti(); } // ad çakışması değişmiş olabilir
    }

    function kayitNesnesi(liste) {
      return {
        surum: SURUM,
        model: (kayitModeli || aktifModel) ? modelKopya(kayitModeli || aktifModel) : null,
        urunler: liste.map(function (u) {
          return { id: u.id, ad: u.ad, kategori: u.kategori, vektorler: u.vek.map(yuvarla) };
        })
      };
    }

    // Depoya yazar. Kota dolarsa hata döner (bellek değişmez). Başka depo hataları sessizce
    // yok sayılır ve modül bellek içi çalışmaya devam eder.
    function kaliciYaz(liste) {
      if (!depo) { return { ok: true }; }
      try {
        if (!liste.length) { depo.removeItem(DEPO_ANAHTARI); return { ok: true }; }
        const metin = JSON.stringify(kayitNesnesi(liste));
        if (metin.length > MAKS_JSON_KARAKTER) { return hata('depolama-dolu'); }
        depo.setItem(DEPO_ANAHTARI, metin);
        return { ok: true };
      } catch (e) {
        if (kotaHatasiMi(e)) { return hata('depolama-dolu'); }
        depo = null; // erişilemiyor: sessizce bellek içi
        return { ok: true };
      }
    }

    // Yeni listeyi kalıcılaştırıp bellekte etkinleştirir.
    function uygula(yeni, yeniKayitModeli) {
      const model = (yeniKayitModeli !== undefined) ? yeniKayitModeli : kayitModeli;
      const eskiModel = kayitModeli;
      kayitModeli = model || null;
      const y = kaliciYaz(yeni);
      if (!y.ok) { kayitModeli = eskiModel; return y; }
      urunler = yeni;
      degisti();
      return { ok: true };
    }

    // Ad ve kategori kontrolü (çakışma ve eşya sınırı dahil). Vektörsüz: çekimden ÖNCE çağrılabilir.
    // Dönen: { ok:true, ad, kategori, mevcut, kalan } ya da hata nesnesi.
    function onKontrol(ad, kategori) {
      try {
        if (!kategoriGecerli(kategori)) { return hata('kategori-gecersiz'); }
        let temiz;
        if (kategori === ARKAPLAN_KATEGORI) {
          temiz = { ok: true, ad: ARKAPLAN_AD };
        } else {
          temiz = adTemizle(ad);
          if (!temiz.ok) { return temiz; }
        }
        const anahtar = adAnahtari(temiz.ad);
        if (kategori !== ARKAPLAN_KATEGORI && anahtar === ARKAPLAN_ANAHTARI) {
          return hata('ad-kategori-celisiyor', 'Bu ad arka plan için ayrılmış. Farklı bir ad ver.');
        }
        let mevcut = null;
        for (let i = 0; i < urunler.length; i++) {
          if (adAnahtari(urunler[i].ad) === anahtar) { mevcut = urunler[i]; break; }
        }
        if (mevcut) {
          if (mevcut.kategori !== kategori) { return hata('ad-kategori-celisiyor'); }
          const kalan = MAKS_ORNEK - mevcut.vek.length;
          if (kalan <= 0) { return hata('sinir-doldu', HATA_MESAJLARI['sinir-ornek']); }
          return { ok: true, ad: mevcut.ad, kategori: kategori, mevcut: mevcut.vek.length, kalan: kalan };
        }
        if (kategori !== ARKAPLAN_KATEGORI && gercekSayisi(urunler) >= MAKS_ESYA) {
          return hata('sinir-doldu', HATA_MESAJLARI['sinir-esya']);
        }
        return { ok: true, ad: temiz.ad, kategori: kategori, mevcut: 0, kalan: MAKS_ORNEK };
      } catch (e) {
        return hata('bilinmeyen');
      }
    }

    // Birden çok örneği TEK adımda (hepsi ya da hiçbiri) ekler.
    function ornekEkleCoklu(ad, kategori, vektorler) {
      try {
        const on = onKontrol(ad, kategori);
        if (!on.ok) { return on; }
        if (!Array.isArray(vektorler) || vektorler.length < 1) { return hata('vektor-gecersiz'); }
        if (vektorler.length > on.kalan) { return hata('sinir-doldu', HATA_MESAJLARI['sinir-ornek']); }
        const boyut = boyutuBul(urunler);
        const yeniVek = [];
        for (let i = 0; i < vektorler.length; i++) {
          const h = vektorHazirla(vektorler[i]);
          if (!h.ok) { return h; }
          if (boyut !== null && h.v.length !== boyut) { return hata('vektor-boyutu'); }
          if (yeniVek.length && h.v.length !== yeniVek[0].length) { return hata('vektor-boyutu'); }
          yeniVek.push(h.v);
        }
        const anahtar = adAnahtari(on.ad);
        const yeni = urunler.slice();
        let hedef = null;
        for (let i = 0; i < yeni.length; i++) {
          if (adAnahtari(yeni[i].ad) === anahtar) {
            hedef = { id: yeni[i].id, ad: yeni[i].ad, kategori: yeni[i].kategori, vek: yeni[i].vek.concat(yeniVek) };
            yeni[i] = hedef;
            break;
          }
        }
        if (!hedef) {
          hedef = { id: yeniId(), ad: on.ad, kategori: kategori, vek: yeniVek };
          yeni.push(hedef);
        }
        const yeniModel = (kayitModeli || aktifModel) || null;
        const s = uygula(yeni, yeniModel);
        if (!s.ok) { return s; }
        return {
          ok: true,
          urun: { id: hedef.id, ad: hedef.ad, kategori: hedef.kategori, ornek: hedef.vek.length },
          eklenen: yeniVek.length,
          toplam: ornekSayisi(urunler),
          esyaSayisi: gercekSayisi(urunler)
        };
      } catch (e) {
        return hata('bilinmeyen');
      }
    }

    function ornekEkle(ad, kategori, vektor) {
      return ornekEkleCoklu(ad, kategori, [vektor]);
    }

    // Geçici Arka plan: yalnızca bellekte (kalıcı depoya, listeye, dışa aktarmaya ve ortak havuza girmez).
    // app.js kamera her açıldığında doldurur; durdurulunca ya da yenilenince değişir.
    let gecici = [];
    function geciciArkaPlan(vektorler) {
      try {
        if (!Array.isArray(vektorler) || !vektorler.length) { return hata('vektor-gecersiz'); }
        const temiz = [];
        for (let i = 0; i < vektorler.length; i++) {
          const h = vektorHazirla(vektorler[i]);
          if (!h.ok) { return h; }
          if (temiz.length && h.v.length !== temiz[0].length) { return hata('vektor-gecersiz'); }
          temiz.push(h.v);
        }
        gecici = temiz;
        return { ok: true, ornek: gecici.length };
      } catch (e) {
        return hata('bilinmeyen');
      }
    }
    function geciciArkaPlanTemizle() { gecici = []; }

    // Merkezleme yalnızca bellekte, tanıma anında: saklanan örnekler (localStorage, ortak havuz) değişmez.
    let merkezAcik = true;
    const merkezli = typeof WeakMap === 'function' ? new WeakMap() : null;
    function merkezEtkin() {
      const m = kok.ATIK_MERKEZ;
      return merkezAcik && !!m && m.length > 0;
    }
    function merkezAyarla(acik) { merkezAcik = acik !== false; return merkezEtkin(); }
    function merkezCikar(v) {
      const m = kok.ATIK_MERKEZ;
      const c = new Float32Array(v.length);
      let kare = 0;
      for (let i = 0; i < v.length; i++) { c[i] = v[i] - m[i]; kare += c[i] * c[i]; }
      const norm = Math.sqrt(kare) || 1;
      for (let i = 0; i < c.length; i++) { c[i] /= norm; }
      return c;
    }
    function merkezliOrnek(v) {
      let c = merkezli.get(v);
      if (!c) { c = merkezCikar(v); merkezli.set(v, c); }
      return c;
    }

    // Tüm sınıfların puanları, büyükten küçüğe: [{id, ad, kategori, benzerlik}]. Boyut uyuşmazsa [].
    // Ortak havuzdaki (etkin) eşyalar da yarışır; onların sonucunda kaynak:'ortak' alanı vardır.
    function puanlar(vektor) {
      try {
        const ortakEtkin = etkinOrtak();
        if (!urunler.length && !ortakEtkin.length && !gecici.length) { return []; }
        const h = vektorHazirla(vektor);
        const boyut = urunler.length ? boyutuBul(urunler) : (ortakEtkin.length ? ortakEtkin[0].vek[0].length : gecici[0].length);
        if (!h.ok || h.v.length !== boyut) { return []; }
        const mk = merkezEtkin() && !!merkezli && boyut === kok.ATIK_MERKEZ.length;
        const q = mk ? merkezCikar(h.v) : h.v;
        function puanla(u, ortakMi) {
          const b = new Array(u.vek.length);
          for (let i = 0; i < u.vek.length; i++) { b[i] = nokta(q, mk ? merkezliOrnek(u.vek[i]) : u.vek[i]); }
          const r = { id: u.id, ad: u.ad, kategori: u.kategori, benzerlik: enIyiOrtalama(b, EN_IYI_ORNEK) };
          if (ortakMi) { r.kaynak = 'ortak'; }
          return r;
        }
        const sonuc = urunler.map(function (u) { return puanla(u, false); })
          .concat(ortakEtkin.map(function (u) { return puanla(u, true); }));
        if (gecici.length && gecici[0].length === boyut) {
          sonuc.push(puanla({ id: 'gecici-arkaplan', ad: ARKAPLAN_AD, kategori: ARKAPLAN_KATEGORI, vek: gecici }, false));
        }
        sonuc.sort(function (a, b) { return b.benzerlik - a.benzerlik; });
        return sonuc;
      } catch (e) {
        return [];
      }
    }

    // Eşleşme: null ya da { id, ad, kategori, benzerlik }.
    // secenek.esik / secenek.fark varsayılan sabitleri geçersiz kılar (app.js ayarlari).
    function tani(vektor, secenek) {
      try {
        const esik = (secenek && typeof secenek.esik === 'number' && Number.isFinite(secenek.esik)) ? secenek.esik : (merkezEtkin() ? OGRETILEN_ESIK : HAM_OGRETILEN_ESIK);
        const fark = (secenek && typeof secenek.fark === 'number' && Number.isFinite(secenek.fark)) ? secenek.fark : (merkezEtkin() ? FARK_ESIGI : HAM_FARK_ESIGI);
        const p = puanlar(vektor);
        if (!p.length) { return null; }
        const en = p[0];
        if (en.kategori === ARKAPLAN_KATEGORI) { return null; }
        if (en.benzerlik < esik) { return null; }
        // Fark kuralı: en iyi sınıf, "rakip" sınıftan en az `fark` önde olmalı. Ortak havuzda aynı
        // şeyi birçok öğrenci öğretmiş olabilir; en iyi ile aynı kategoride olan ve ikisinden biri
        // ortak olan sınıf rakip sayılmaz (kategori aynı, karışıklık yok). Yalnızca kendi
        // eşyalarında kural eskisi gibidir.
        let rakip = null;
        for (let i = 1; i < p.length; i++) {
          const q = p[i];
          if ((q.kaynak === 'ortak' || en.kaynak === 'ortak') && q.kategori === en.kategori) { continue; }
          rakip = q;
          break;
        }
        if (rakip && (en.benzerlik - rakip.benzerlik) < fark) { return null; }
        const sonuc = { id: en.id, ad: en.ad, kategori: en.kategori, benzerlik: Math.min(1, Math.max(0, en.benzerlik)) };
        if (en.kaynak === 'ortak') { sonuc.kaynak = 'ortak'; }
        return sonuc;
      } catch (e) {
        return null;
      }
    }

    function liste() {
      return listeOlustur();
    }

    function sil(id) {
      try {
        if (typeof id !== 'string') { return hata('bulunamadi'); }
        const yeni = urunler.filter(function (u) { return u.id !== id; });
        if (yeni.length === urunler.length) { return hata('bulunamadi'); }
        const eskiModel = kayitModeli;
        const s = uygula(yeni, yeni.length ? kayitModeli : null);
        if (!s.ok) { kayitModeli = eskiModel; return s; }
        return { ok: true };
      } catch (e) {
        return hata('bilinmeyen');
      }
    }

    function tumunuSil() {
      try {
        const n = urunler.length;
        urunler = [];
        kayitModeli = null;
        if (depo) { try { depo.removeItem(DEPO_ANAHTARI); } catch (e) { depo = null; } }
        degisti();
        return { ok: true, silinen: n };
      } catch (e) {
        return hata('bilinmeyen');
      }
    }

    function disaAktar() {
      try {
        return {
          surum: SURUM,
          model: (kayitModeli || aktifModel) ? modelKopya(kayitModeli || aktifModel) : null,
          urunler: urunler.map(function (u) {
            return { id: u.id, ad: u.ad, kategori: u.kategori, vektorler: u.vek.map(yuvarla) };
          })
        };
      } catch (e) {
        return { surum: SURUM, model: null, urunler: [] };
      }
    }

    // Dönen: { ok, eklenen (eşya), atlanan (eşya), eklenenOrnek }.
    function iceAktar(girdi, secenek) {
      try {
        const birlestir = !(secenek && secenek.birlestir === false);
        const k = kayitCoz(girdi);
        if (!k.ok) { return k; }
        const mevcutModel = aktifModel || (birlestir ? kayitModeli : null);
        if (mevcutModel && !modelEsit(mevcutModel, k.model)) { return hata('model-uyumsuz'); }
        if (birlestir && urunler.length && k.boyut !== null && k.boyut !== boyutuBul(urunler)) {
          return hata('vektor-boyutu');
        }

        const kullanilan = Object.create(null);
        let yeni = birlestir ? urunler.slice() : [];
        yeni.forEach(function (u) { kullanilan[u.id] = true; });
        let eklenen = 0, atlanan = 0, eklenenOrnek = 0;
        k.urunler.forEach(function (u) {
          const anahtar = adAnahtari(u.ad);
          let idx = -1;
          for (let i = 0; i < yeni.length; i++) { if (adAnahtari(yeni[i].ad) === anahtar) { idx = i; break; } }
          if (idx !== -1) {
            const m = yeni[idx];
            const kalan = MAKS_ORNEK - m.vek.length;
            if (m.kategori !== u.kategori || kalan <= 0) { atlanan++; return; }
            const ek = u.vek.slice(0, kalan);
            yeni[idx] = { id: m.id, ad: m.ad, kategori: m.kategori, vek: m.vek.concat(ek) };
            eklenen++; eklenenOrnek += ek.length;
            return;
          }
          if (u.kategori !== ARKAPLAN_KATEGORI && gercekSayisi(yeni) >= MAKS_ESYA) { atlanan++; return; }
          // Dosyadaki kimlik yalnızca kullanılmıyorsa korunur; yoksa yenisi üretilir.
          let id = kimlikBenzersiz(u.id, kullanilan) ? u.id : yeniId();
          while (kullanilan[id]) { id = yeniId(); }
          kullanilan[id] = true;
          yeni.push({ id: id, ad: u.ad, kategori: u.kategori, vek: u.vek.slice() });
          eklenen++; eklenenOrnek += u.vek.length;
        });
        if (eklenen === 0 && birlestir) { return { ok: true, eklenen: 0, atlanan: atlanan, eklenenOrnek: 0 }; }
        const s = uygula(yeni, (birlestir && kayitModeli) ? kayitModeli : (aktifModel || k.model));
        if (!s.ok) { return s; }
        return { ok: true, eklenen: eklenen, atlanan: atlanan, eklenenOrnek: eklenenOrnek };
      } catch (e) {
        return hata('bilinmeyen');
      }
    }

    // Ortak havuzu (sunucudan gelen onaylı eşyalar) TÜMÜYLE değiştirir; salt okunur, depoya yazılmaz.
    // esyalar: [{ id, ad, kategori, ornek, v:[q8-base64, ...] }] (sözleşme 10.3), model: {version, alpha}.
    // secenek.filtre(ad, kategori) -> false ise o eşya atlanır (ör. AtikAdKurallari ile).
    // Hepsi geçersizse bile istisna fırlatmaz. Dönen: { ok:true, yuklenen, atlanan } ya da hata nesnesi
    // (model uyumsuzsa ortak küme BOŞALTILIR).
    function ortakYukle(esyalar, model, secenek) {
      try {
        const filtre = (secenek && typeof secenek.filtre === 'function') ? secenek.filtre : null;
        if (!Array.isArray(esyalar)) { return hata('dosya-gecersiz'); }
        if (esyalar.length === 0) {
          ortak = []; ortakModel = null; ortakDegisti();
          return { ok: true, yuklenen: 0, atlanan: 0 };
        }
        if (!modelGecerli(model)) { ortak = []; ortakModel = null; ortakDegisti(); return hata('model-uyumsuz'); }
        const ref = aktifModel || kayitModeli;
        if (ref && !modelEsit(ref, model)) { ortak = []; ortakModel = null; ortakDegisti(); return hata('model-uyumsuz'); }

        const yeni = [];
        const adlar = Object.create(null);
        const kimlikler = Object.create(null);
        let boyut = null;
        let atlanan = 0;
        for (let i = 0; i < esyalar.length; i++) {
          const e = esyalar[i];
          if (yeni.length >= MAKS_ORTAK_ESYA) { atlanan += esyalar.length - i; break; }
          if (!duzNesneMi(e) || typeof e.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(e.id) || kimlikler[e.id] ||
              !Array.isArray(e.v) || e.v.length < 1 || e.v.length > MAKS_ORNEK ||
              typeof e.kategori !== 'string' || KATEGORILER.indexOf(e.kategori) === -1) { atlanan++; continue; }
          const a = adTemizle(e.ad);
          if (!a.ok) { atlanan++; continue; }
          const anahtar = adAnahtari(a.ad);
          if (anahtar === ARKAPLAN_ANAHTARI || adlar[anahtar]) { atlanan++; continue; }
          if (filtre) {
            let izin = false;
            try { izin = filtre(a.ad, e.kategori) === true; } catch (x) { izin = false; }
            if (!izin) { atlanan++; continue; }
          }
          const vek = [];
          let bozuk = false;
          for (let j = 0; j < e.v.length; j++) {
            const ham = q8Coz(e.v[j]);
            const h = ham ? vektorHazirla(ham) : null;
            if (!h || !h.ok || (boyut !== null && h.v.length !== boyut)) { bozuk = true; break; }
            if (boyut === null) { boyut = h.v.length; }
            vek.push(h.v);
          }
          if (bozuk || !vek.length) { atlanan++; continue; }
          kimlikler[e.id] = true;
          adlar[anahtar] = true;
          yeni.push({ id: e.id, ad: a.ad, kategori: e.kategori, vek: vek });
        }
        ortak = yeni;
        ortakModel = yeni.length ? modelKopya(model) : null;
        ortakDegisti();
        return { ok: true, yuklenen: yeni.length, atlanan: atlanan };
      } catch (e) {
        return hata('bilinmeyen');
      }
    }

    // Etkin (kendi eşyasıyla ad çakışması olmayan) ortak eşyaların listesi (vektörsüz).
    function ortakListe() {
      try { return ortakListeOlustur(); } catch (e) { return []; }
    }

    // app.js model yüklenince çağırır. Depodan gelen veri başka bir modelden ise atılır
    // ve "atik:ogret-uyari" olayı gönderilir (depodaki eski kayıt ilk değişikliğe kadar durur).
    function modelAyarla(model) {
      try {
        if (!modelGecerli(model)) { return hata('model-uyumsuz'); }
        aktifModel = modelKopya(model);
        if (ortak.length && ortakModel && !modelEsit(ortakModel, aktifModel)) {
          ortak = [];
          ortakModel = null;
          uyar('ortak-model-uyumsuz', 'Ortak eşyalar başka bir yapay zekâ modeliyle hazırlanmış. Bu sayfayla uyumlu olmadığı için kullanılmadı.');
          ortakDegisti();
        }
        if (urunler.length && kayitModeli && !modelEsit(kayitModeli, aktifModel)) {
          const atilan = urunler.length;
          urunler = [];
          kayitModeli = null;
          uyar('model-uyumsuz', 'Daha önce öğrettiğin eşyalar başka bir yapay zekâ modeliyle kaydedilmiş. Bu sayfayla uyumlu olmadığı için kullanılmadı.');
          degisti();
          return { ok: true, uyumlu: false, atilan: atilan };
        }
        if (urunler.length && !kayitModeli) { kayitModeli = aktifModel; }
        return { ok: true, uyumlu: true, atilan: 0 };
      } catch (e) {
        return hata('bilinmeyen');
      }
    }

    function durum() {
      return {
        esyaSayisi: gercekSayisi(urunler),
        ornekSayisi: ornekSayisi(urunler),
        arkaPlanVar: gecici.length > 0 || urunler.some(function (u) { return u.kategori === ARKAPLAN_KATEGORI; }),
        geciciOrnek: gecici.length,
        boyut: boyutuBul(urunler),
        model: (kayitModeli || aktifModel) ? modelKopya(kayitModeli || aktifModel) : null,
        depolama: depo ? 'localStorage' : 'bellek',
        uyari: sonUyari,
        ortakSayisi: etkinOrtak().length   // kendi eşyasıyla ad çakışması olmayan ortak eşyalar
      };
    }

    // Açılışta depodan oku. Bozuk ya da uyumsuz kayıt yok sayılır (bellek boş başlar).
    if (depo) {
      try {
        const ham = depo.getItem(DEPO_ANAHTARI);
        if (ham !== null && ham !== undefined) {
          const k = kayitCoz(ham, true);
          if (k.ok) {
            const kullanilan = Object.create(null);
            urunler = k.urunler.map(function (u) {
              let id = kimlikBenzersiz(u.id, kullanilan) ? u.id : yeniId();
              while (kullanilan[id]) { id = yeniId(); }
              kullanilan[id] = true;
              return { id: id, ad: u.ad, kategori: u.kategori, vek: u.vek };
            });
            kayitModeli = urunler.length ? k.model : null;
          } else {
            uyar('depo-bozuk', 'Kayıtlı eşyalar okunamadı, boş başlandı.');
          }
        }
      } catch (e) {
        depo = null; // okuma hatası: sessizce bellek içi
      }
    }

    return {
      ornekEkle: ornekEkle,
      ornekEkleCoklu: ornekEkleCoklu,
      onKontrol: onKontrol,
      tani: tani,
      puanlar: puanlar,
      merkezEtkin: merkezEtkin,
      geciciArkaPlan: geciciArkaPlan,
      geciciArkaPlanTemizle: geciciArkaPlanTemizle,
      merkezAyarla: merkezAyarla,
      liste: liste,
      sil: sil,
      tumunuSil: tumunuSil,
      disaAktar: disaAktar,
      iceAktar: iceAktar,
      modelAyarla: modelAyarla,
      ortakYukle: ortakYukle,
      ortakListe: ortakListe,
      q8Kodla: q8Kodla,
      q8Coz: q8Coz,
      durum: durum,
      olustur: olustur,
      SABITLER: Object.freeze({
        SURUM: SURUM, DEPO_ANAHTARI: DEPO_ANAHTARI, MAKS_ESYA: MAKS_ESYA, MAKS_ORNEK: MAKS_ORNEK,
        AD_MIN: AD_MIN, AD_MAX: AD_MAX, VARSAYILAN_CEKIM: VARSAYILAN_CEKIM,
        OGRETILEN_ESIK: OGRETILEN_ESIK, FARK_ESIGI: FARK_ESIGI, ARKAPLAN_ESIK: ARKAPLAN_ESIK, EN_IYI_ORNEK: EN_IYI_ORNEK,
        HAM_OGRETILEN_ESIK: HAM_OGRETILEN_ESIK, HAM_FARK_ESIGI: HAM_FARK_ESIGI, HAM_ARKAPLAN_ESIK: HAM_ARKAPLAN_ESIK,
        VEKTOR_MIN_BOYUT: VEKTOR_MIN_BOYUT, VEKTOR_MAKS_BOYUT: VEKTOR_MAKS_BOYUT,
        MAKS_JSON_KARAKTER: MAKS_JSON_KARAKTER, KATEGORILER: KATEGORILER.slice(),
        ARKAPLAN_KATEGORI: ARKAPLAN_KATEGORI, ARKAPLAN_AD: ARKAPLAN_AD
      }),
      _test: { vektorHazirla: vektorHazirla, adTemizle: adTemizle, kayitCoz: kayitCoz, enIyiOrtalama: enIyiOrtalama, yuvarla: yuvarla }
    };
  }

  kok.AtikOgret = olustur();
})(typeof window !== 'undefined' ? window : globalThis);
