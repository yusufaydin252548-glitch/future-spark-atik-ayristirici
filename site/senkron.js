/*
 * Future Spark - Yapay Zekâ Atık Ayrıştırıcı
 * senkron.js (Ajan F) - ortak eşya havuzu eşitlemesi (istemci tarafı).
 *
 * Sözleşme: d:\EmreK\SOZLESME.md bölüm 10 (10.3 sunucu API'si, 10.4 istemci). window.AtikSenkron.
 * Klasik script (ES2020), derleme yok. Yüklenme sırası: ad-kurallari.js ve ogret.js'ten SONRA.
 * Node'da da çalışır (globalThis); orada otomatik başlamaz, olustur({...}) ile sahte fetch verilebilir.
 *
 * Ne yapar:
 *   1. Sürüm yoklaması: GET /api/esyalar?surum=<n>. Sayfa görünürken ~10 sn'de bir, gizliyken durur.
 *      Sürüm değiştiyse gelen ONAYLI eşyaları AtikOgret.ortakYukle ile "ortak" küme olarak yükler
 *      (salt okunur; kendi eşyası aynı adda varsa kendi eşyası kazanır, bkz. ogret.js).
 *   2. Öğrenci yeni eşya öğretince (atik:ogret "bitti") ad kuralı kontrol edilir ve sunucuya
 *      POST /api/esyalar ile EĞİTMEN ONAYINA gönderilir. Gönderilen: ad, kategori, model bilgisi, rastgele
 *      istemci kimliği ve q8 sayısal vektörler. FOTOĞRAF ASLA GÖNDERİLMEZ.
 *   3. Gönderilen eşyaların durumu GET /api/durum?id= ile izlenir: bekliyor / onayli / reddedildi.
 *   4. Sunucuya ulaşılamazsa (sunucu yok, çevrimdışı, yerel dosya) sayfa yerel çalışmaya devam eder;
 *      "Ortak kayıt kullanılamıyor" bilgisi atik:senkron olayıyla bildirilir. Hiçbir yöntem istisna fırlatmaz.
 *
 * Olay (window): atik:senkron, detail = durum() nesnesi:
 *   { durum:"baglaniyor"|"bagli"|"ulasilamiyor"|"durdu", mesaj, ortakSayisi, surum }
 * Eşya durumları: durumlar() -> { <kendiEsyaId>: { durum, etiket, aciklama } }
 */
(function (kok) {
  'use strict';

  /* ==================================================================
   * 1. SABİTLER
   * ================================================================== */

  const YOKLAMA_MS = 10000;            // sürüm yoklama aralığı (görünür sekmede)
  const GERI_CEKILME_MAKS_MS = 60000;  // sunucu yokken en seyrek yoklama
  const ISTEK_ZAMAN_ASIMI_MS = 8000;
  const KAYIT_ANAHTARI = 'futurespark.senkron.v1';
  const API_ESYALAR = '/api/esyalar';
  const API_DURUM = '/api/durum';
  const MAKS_KAYIT = 64;               // en çok bu kadar eşyanın gönderim kaydı tutulur
  const BEKLEME_429_MS = 65000;        // gönderim sınırı (dakikada 6) aşılınca beklenecek süre
  const BEKLEME_DOLU_MS = 5 * 60000;   // havuz doluyken yeniden deneme aralığı
  const BEKLEME_HATA_MS = 30000;       // başka hata sonrası

  const MESAJ_ULASILAMIYOR = 'Ortak kayıt kullanılamıyor. Eşyaların bu cihazda kalır.';

  // Öğrenciye gösterilen durum yazıları (sözleşme 10.4)
  const ETIKETLER = {
    gonderilmedi: { etiket: 'Ortak havuza gönderilecek', aciklama: 'Ortak kayıt açılınca eşyan eğitmen onayına gönderilecek.' },
    bekliyor: { etiket: 'Eğitmen onayı bekleniyor', aciklama: 'Eğitmen onaylarsa eşyanı herkes görür.' },
    onayli: { etiket: 'Herkese açıldı', aciklama: 'Eğitmen onayladı. Artık bu eşyayı herkes tanıtabilir.' },
    reddedildi: { etiket: 'Reddedildi', aciklama: 'Eğitmen bu eşyayı herkese açmadı. Eşya senin cihazında çalışmaya devam eder.' },
    yok: { etiket: 'Ortak havuzda değil', aciklama: 'Bu eşya ortak havuzdan kaldırılmış. Eşya senin cihazında çalışmaya devam eder.' },
    uygunsuz: { etiket: 'Ortak havuza gönderilmedi', aciklama: 'Bu eşya ortak havuza gönderilemedi. Eşya senin cihazında çalışmaya devam eder.' },
    dolu: { etiket: 'Ortak havuz şu an dolu', aciklama: 'Ortak havuz doldu. Biraz sonra yeniden denenecek.' },
    uyumsuz: { etiket: 'Ortak havuzla uyumsuz', aciklama: 'Ortak havuz başka bir yapay zekâ modeliyle hazırlanmış, bu yüzden eşyan gönderilemedi. Eşya senin cihazında çalışmaya devam eder. Eğitmenine haber ver.' }
  };
  const SUNUCU_DURUMLARI = ['bekliyor', 'onayli', 'reddedildi', 'yok'];

  function duzNesneMi(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

  /* ==================================================================
   * 2. ÖRNEK
   * ================================================================== */

  // sec: { fetch, depo, ogret, kurallar, pencere, belge, konum, taban, otomatik, zamanlayici, simdi }
  // Hepsi isteğe bağlıdır (varsayılanlar tarayıcı genelleridir); testler sahte değerler verir.
  function olustur(sec) {
    sec = duzNesneMi(sec) ? sec : {};
    const kendi = function (a) { return Object.prototype.hasOwnProperty.call(sec, a); };

    const fetchIslev = kendi('fetch') ? sec.fetch : (typeof kok.fetch === 'function' ? kok.fetch.bind(kok) : null);
    const ogret = kendi('ogret') ? sec.ogret : kok.AtikOgret;
    const kurallar = kendi('kurallar') ? sec.kurallar : kok.AtikAdKurallari;
    const pencere = kendi('pencere') ? sec.pencere : (typeof window !== 'undefined' ? window : null);
    const belge = kendi('belge') ? sec.belge : (typeof document !== 'undefined' ? document : null);
    const konum = kendi('konum') ? sec.konum : (typeof location !== 'undefined' ? location : null);
    const taban = typeof sec.taban === 'string' ? sec.taban : (typeof kok.ATIK_API_TABAN === 'string' ? kok.ATIK_API_TABAN : '');
    const zaman = sec.zamanlayici || { setTimeout: setTimeout.bind(globalThis), clearTimeout: clearTimeout.bind(globalThis) };
    const simdi = typeof sec.simdi === 'function' ? sec.simdi : function () { return Date.now(); };
    const yoklamaMs = typeof sec.yoklamaMs === 'number' ? sec.yoklamaMs : YOKLAMA_MS;

    let depo = null;
    try {
      depo = kendi('depo') ? sec.depo : (kok.localStorage || null);
      if (depo && (typeof depo.getItem !== 'function' || typeof depo.setItem !== 'function')) { depo = null; }
    } catch (e) { depo = null; }

    // ---- Durum ----
    const d = {
      baslatildi: false,
      durum: 'baglaniyor',      // baglaniyor | bagli | ulasilamiyor | durdu
      mesaj: '',
      surum: 0,                 // istemcide yüklü ortak havuz sürümü
      sunucu: null,             // null: bilinmiyor, true: ulaşıldı, false: ulaşılamadı
      hataSayisi: 0,
      yoklamaSozu: null,
      gonderiyor: false,
      yenidenDene: false,
      zamanlayici: null,
      onceki: {},               // örnek çekimi başlarken kendi eşyalarının örnek sayıları
      istemci: '',
      kayit: {}                 // kendi eşya kimliği -> gönderim kaydı
    };

    function bildir(ad, detail) {
      try {
        if (typeof sec.bildir === 'function') { sec.bildir(ad, detail); return; }
        if (pencere && typeof pencere.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
          pencere.dispatchEvent(new CustomEvent(ad, { detail: detail }));
        }
      } catch (e) { /* dinleyici hatası modülü bozmasın */ }
    }

    /* ---------------- kalıcı kayıt (istemci kimliği + gönderim durumları) ---------------- */

    function rastgeleKimlik() {
      let s = '';
      try {
        const c = kok.crypto;
        if (c && typeof c.getRandomValues === 'function') {
          const b = new Uint8Array(16);
          c.getRandomValues(b);
          for (let i = 0; i < b.length; i++) { s += (b[i] < 16 ? '0' : '') + b[i].toString(16); }
        }
      } catch (e) { s = ''; }
      while (s.length < 32) { s += Math.floor(Math.random() * 16).toString(16); }
      return s;
    }

    function kayitTemizle(k) {
      // Depodan okunan kaydı doğrula: yalnızca bilinen alanlar, bilinen durumlar.
      if (!duzNesneMi(k)) { return null; }
      const durumlar = Object.keys(ETIKETLER);
      const g = typeof k.gonderilen === 'number' && Number.isInteger(k.gonderilen) && k.gonderilen >= 0 && k.gonderilen <= 60 ? k.gonderilen : 0;
      return {
        sunucuId: typeof k.sunucuId === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(k.sunucuId) ? k.sunucuId : null,
        gonderilen: g,
        durum: durumlar.indexOf(k.durum) !== -1 ? k.durum : 'gonderilmedi',
        sonra: typeof k.sonra === 'number' && Number.isFinite(k.sonra) ? k.sonra : 0
      };
    }

    function kayitYukle() {
      d.istemci = '';
      d.kayit = {};
      try {
        const ham = depo ? depo.getItem(KAYIT_ANAHTARI) : null;
        if (ham) {
          const k = JSON.parse(ham);
          if (duzNesneMi(k)) {
            if (typeof k.istemci === 'string' && /^[A-Za-z0-9_-]{16,40}$/.test(k.istemci)) { d.istemci = k.istemci; }
            if (duzNesneMi(k.kayit)) {
              Object.keys(k.kayit).slice(0, MAKS_KAYIT).forEach(function (id) {
                if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) { return; }
                const t = kayitTemizle(k.kayit[id]);
                if (t) { d.kayit[id] = t; }
              });
            }
          }
        }
      } catch (e) { /* bozuk kayıt: boş başla */ }
      if (!d.istemci) { d.istemci = rastgeleKimlik(); kaydet(); }
    }

    function kaydet() {
      if (!depo) { return; }
      try { depo.setItem(KAYIT_ANAHTARI, JSON.stringify({ surum: 1, istemci: d.istemci, kayit: d.kayit })); } catch (e) { /* kota ya da erişim: bellek içi sürer */ }
    }

    /* ---------------- genel durum ---------------- */

    function ortakSayisi() {
      try { return ogret && typeof ogret.ortakListe === 'function' ? ogret.ortakListe().length : 0; } catch (e) { return 0; }
    }

    function durum() {
      return { durum: d.durum, mesaj: d.mesaj, ortakSayisi: ortakSayisi(), surum: d.surum, istemci: d.istemci ? d.istemci.slice(0, 6) : '' };
    }

    // Aynı bilgiyi tekrar tekrar duyurmamak için yalnızca değişince olay gönderilir.
    let sonImza = '';
    function durumBildir() {
      const b = durum();
      const imza = JSON.stringify([b, durumlar()]);
      if (imza === sonImza) { return; }
      sonImza = imza;
      bildir('atik:senkron', b);
    }

    function durumAyarla(yeni, mesaj) {
      const degisti = d.durum !== yeni || d.mesaj !== mesaj;
      d.durum = yeni;
      d.mesaj = mesaj || '';
      if (degisti) { durumBildir(); }
    }

    function sunucuAyarla(var_) {
      d.sunucu = var_;
      if (var_) {
        d.hataSayisi = 0;
      } else {
        d.hataSayisi += 1;
        durumAyarla('ulasilamiyor', MESAJ_ULASILAMIYOR);
      }
    }

    function dosyaMi() {
      const p = konum && typeof konum.protocol === 'string' ? konum.protocol : '';
      return !!p && p !== 'http:' && p !== 'https:';
    }

    /* ---------------- ağ ---------------- */

    // Dönen: { sunucu:false } (ağ hatası, zaman aşımı ya da bizim API'miz olmayan yanıt)
    //        { sunucu:true, http:<durum>, govde:<JSON nesnesi> }
    async function istek(yol, yontem, govde) {
      if (!fetchIslev) { return { sunucu: false }; }
      let ac = null, zamanlayici = null;
      try {
        const secenek = { method: yontem, headers: { 'Accept': 'application/json' }, cache: 'no-store' };
        if (govde !== undefined) {
          secenek.headers['Content-Type'] = 'application/json';
          secenek.body = JSON.stringify(govde);
        }
        if (typeof AbortController === 'function') {
          ac = new AbortController();
          secenek.signal = ac.signal;
          zamanlayici = zaman.setTimeout(function () { try { ac.abort(); } catch (e) { /* yok say */ } }, ISTEK_ZAMAN_ASIMI_MS);
        }
        const yanit = await fetchIslev(taban + yol, secenek);
        let j = null;
        try { j = await yanit.json(); } catch (e) { j = null; }
        // Sunucumuzun yanıtı { ok: true|false } taşır. Başka bir şey (HTML 404, tarayıcı hata sayfası,
        // statik sunucu) "ortak kayıt yok" demektir.
        if (!duzNesneMi(j) || typeof j.ok !== 'boolean') { return { sunucu: false }; }
        return { sunucu: true, http: yanit.status, govde: j };
      } catch (e) {
        return { sunucu: false };
      } finally {
        if (zamanlayici !== null) { zaman.clearTimeout(zamanlayici); }
      }
    }

    /* ---------------- ad denetimi (başkasının adı da, kendi adın da) ---------------- */

    // Kural dosyası yoksa güvenli tarafta kal: hiçbir şey gönderilmez, ortak eşya alınmaz.
    function adKontrol(ad, kategori) {
      try {
        if (!kurallar || typeof kurallar.kontrol !== 'function') {
          return { ok: false, hata: 'kurallar-yok', mesaj: 'Ad kontrolü şu an çalışmıyor. Sayfayı yenileyip tekrar dene.' };
        }
        return kurallar.kontrol(ad, kategori);
      } catch (e) {
        return { ok: false, hata: 'karakter', mesaj: 'Bu ad olmadı. Eşyanın adını yeniden yaz.' };
      }
    }

    // Ekranda gösterilecek eşya adı: uygunsuz (yasaklı sözcük, alkol vb. ya da kişisel bilgi) ise gizlenir.
    // İçe aktarılan dosya ve ortak havuz gibi dışarıdan gelen adlar için son süzgeç.
    const adOnbellek = new Map(); // ad -> gizli mi (tahmin yazısı sık güncellenir, her seferinde yeniden hesaplanmasın)
    function adGoster(ad) {
      const metin = typeof ad === 'string' ? ad : '';
      if (kurallar && typeof kurallar.kontrol === 'function') {
        let gizli = adOnbellek.get(metin);
        if (gizli === undefined) {
          const r = adKontrol(metin, undefined);
          gizli = !r.ok && (r.hata === 'yasakli' || r.hata === 'kisisel-bilgi');
          if (adOnbellek.size > 500) { adOnbellek.clear(); }
          adOnbellek.set(metin, gizli);
        }
        if (gizli) { return { gizli: true, ad: 'Uygun olmayan ad' }; }
      }
      return { gizli: false, ad: metin };
    }

    /* ---------------- ortak havuz: yoklama ---------------- */

    function filtre(ad, kategori) { return adKontrol(ad, kategori).ok === true; }

    function ortakUygula(g) {
      if (!ogret || typeof ogret.ortakYukle !== 'function') { return false; }
      if (!kurallar) { return false; } // kural yoksa ortak eşya alınmaz
      const esyalar = Array.isArray(g.esyalar) ? g.esyalar : [];
      ogret.ortakYukle(esyalar, g.model, { filtre: filtre });
      return true;
    }

    async function yoklaIc() {
      if (dosyaMi()) {
        durumAyarla('ulasilamiyor', MESAJ_ULASILAMIYOR);
        return { ok: false, neden: 'dosya' };
      }
      if (d.durum !== 'bagli' && d.durum !== 'ulasilamiyor') { durumAyarla('baglaniyor', ''); }
      let r = await istek(API_ESYALAR + '?surum=' + encodeURIComponent(String(d.surum)), 'GET');
      // Sunucu bizden DAHA ESKİ bir sürümdeyse (sunucu sıfırlanmış) baştan iste.
      if (r.sunucu && r.govde.ok && r.govde.degisti === false && typeof r.govde.surum === 'number' && r.govde.surum < d.surum) {
        d.surum = 0;
        r = await istek(API_ESYALAR + '?surum=0', 'GET');
      }
      if (!r.sunucu || !r.govde.ok || typeof r.govde.surum !== 'number' || !Number.isFinite(r.govde.surum)) {
        sunucuAyarla(false);
        return { ok: false, neden: 'sunucu' };
      }
      sunucuAyarla(true);
      const g = r.govde;
      let degisti = false;
      if (g.degisti === true) {
        if (ortakUygula(g)) { d.surum = g.surum; }
        degisti = true;
      } else if (g.surum !== d.surum && g.degisti === false) {
        d.surum = g.surum;
      }
      durumAyarla('bagli', '');
      durumBildir(); // ortak sayısı değişmişse duyurulur
      await bekleyenleriGonder();
      await durumlariGuncelle(degisti);
      return { ok: true, degisti: degisti };
    }

    // Aynı anda tek yoklama.
    function yokla() {
      if (!d.yoklamaSozu) {
        d.yoklamaSozu = yoklaIc().catch(function () { return { ok: false, neden: 'hata' }; }).then(function (s) {
          d.yoklamaSozu = null;
          return s;
        });
      }
      return d.yoklamaSozu;
    }

    /* ---------------- gönderim ---------------- */

    function kendiListe() {
      try { return ogret && typeof ogret.liste === 'function' ? ogret.liste() : []; } catch (e) { return []; }
    }

    // Çekim başlarken kendi eşyalarının örnek sayısını al (sonradan "yeni örnekler" hesaplanır).
    function onceyiAl() {
      const o = {};
      kendiListe().forEach(function (e) { if (e && typeof e.id === 'string') { o[e.id] = e.ornek || 0; } });
      d.onceki = o;
    }

    // Örnek çekimi bitti: bu eşyayı gönderim kuyruğuna ekle (kural dışıysa eklenmez).
    function ogretildi(urun) {
      if (!urun || typeof urun.id !== 'string' || urun.kategori === 'arkaplan') { return; }
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(urun.id)) { return; }
      let k = d.kayit[urun.id];
      if (!k) {
        if (Object.keys(d.kayit).length >= MAKS_KAYIT) { return; }
        // Eşyanın ÖNCEDEN var olan (ör. içe aktarılan) örnekleri gönderilmez, yalnızca bu çekimdekiler.
        k = d.kayit[urun.id] = { sunucuId: null, gonderilen: d.onceki[urun.id] || 0, durum: 'gonderilmedi', sonra: 0 };
      } else if (k.durum === 'uygunsuz' || k.durum === 'reddedildi') {
        return; // reddedilen eşyaya yeni örnek eklense de yeniden gönderilmez, rozet "Reddedildi" kalır
      } else if (k.durum !== 'dolu' && k.durum !== 'uyumsuz') {
        k.durum = 'gonderilmedi'; // eski eşyaya yeni örnekler eklendi: yeniden gönderilecek
      }
      kaydet();
      durumBildir();
      if (d.sunucu !== false && d.baslatildi) { bekleyenleriGonder(); }
    }

    // Kendi eşyaları arasında olmayanları (silinenleri) kayıttan çıkar.
    function kayitSupur() {
      const var_ = {};
      kendiListe().forEach(function (e) { if (e && typeof e.id === 'string') { var_[e.id] = true; } });
      let degisti = false;
      Object.keys(d.kayit).forEach(function (id) { if (!var_[id]) { delete d.kayit[id]; degisti = true; } });
      if (degisti) { kaydet(); durumBildir(); }
    }

    async function birGonder(id) {
      const k = d.kayit[id];
      if (!k || (k.durum !== 'gonderilmedi' && k.durum !== 'dolu' && k.durum !== 'uyumsuz') || simdi() < k.sonra) { return; }
      const disa = ogret && typeof ogret.disaAktar === 'function' ? ogret.disaAktar() : null;
      const u = disa && Array.isArray(disa.urunler) ? disa.urunler.filter(function (x) { return x.id === id; })[0] : null;
      if (!u || !disa.model) { delete d.kayit[id]; kaydet(); return; } // eşya silinmiş
      const kr = adKontrol(u.ad, u.kategori);
      if (!kr.ok) {
        if (kr.hata === 'kurallar-yok') { return; } // kural dosyası yok: gönderme, sonra yine dene
        k.durum = 'uygunsuz';
        kaydet(); durumBildir();
        return;
      }
      const bas = Math.min(k.gonderilen, u.vektorler.length);
      const dilim = u.vektorler.slice(bas, bas + 60);
      if (!dilim.length) { k.durum = k.sunucuId ? 'bekliyor' : 'gonderilmedi'; kaydet(); return; }
      const v = [];
      for (let i = 0; i < dilim.length; i++) {
        const q = ogret.q8Kodla(dilim[i]);
        if (!q.ok) { k.durum = 'uygunsuz'; kaydet(); durumBildir(); return; }
        v.push(q.q8);
      }
      const r = await istek(API_ESYALAR, 'POST', { istemci: d.istemci, ad: kr.ad, kategori: u.kategori, model: disa.model, v: v });
      if (!r.sunucu) { sunucuAyarla(false); return; }
      sunucuAyarla(true);
      if (r.govde.ok === true && typeof r.govde.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(r.govde.id)) {
        k.sunucuId = r.govde.id;
        k.gonderilen = bas + dilim.length;
        k.durum = SUNUCU_DURUMLARI.indexOf(r.govde.durum) !== -1 ? r.govde.durum : 'bekliyor';
        k.sonra = 0;
      } else if (r.http === 400) {
        k.durum = 'uygunsuz'; // sunucu kuralları adı kabul etmedi
      } else if (r.http === 429) {
        k.sonra = simdi() + BEKLEME_429_MS;
      } else if (r.http === 409 && r.govde.hata === 'reddedilmis') {
        k.durum = 'reddedildi'; // eğitmen bu adı daha önce reddetti: "Reddedildi" rozeti kalır, yeniden denenmez
        k.sonra = 0;
      } else if (r.http === 409 && r.govde.hata === 'model-uyumsuz') {
        k.durum = 'uyumsuz'; // havuz başka bir modelle hazırlanmış: ayrı mesaj, eğitmen sıfırlayınca yeniden denenir
        k.sonra = simdi() + BEKLEME_DOLU_MS;
      } else if (r.http === 409) {
        k.durum = 'dolu';
        k.sonra = simdi() + BEKLEME_DOLU_MS;
      } else {
        k.sonra = simdi() + BEKLEME_HATA_MS;
      }
      kaydet();
      durumBildir();
    }

    // Kuyruktakileri sırayla gönderir (aynı anda tek gönderim döngüsü). Döngü sürerken yeni bir eşya
    // kuyruğa girerse (d.yenidenDene) döngü bitince bir tur daha çalışır.
    async function bekleyenleriGonder() {
      if (dosyaMi()) { return; }
      if (d.gonderiyor) { d.yenidenDene = true; return; }
      d.gonderiyor = true;
      try {
        let tur = 0;
        do {
          d.yenidenDene = false;
          const idler = Object.keys(d.kayit);
          for (let i = 0; i < idler.length; i++) {
            if (d.sunucu === false) { break; }
            await birGonder(idler[i]);
          }
          tur += 1;
        } while (d.yenidenDene && tur < 5 && d.sunucu !== false);
      } catch (e) { /* sessiz: bir sonraki yoklamada yeniden denenir */ } finally {
        d.gonderiyor = false;
        d.yenidenDene = false;
      }
    }

    // "bekliyor" olanların (sürüm değiştiyse "onayli" olanların da) durumunu sunucudan sorar.
    async function durumlariGuncelle(onayliyiDaKontrolEt) {
      const idler = Object.keys(d.kayit).filter(function (id) {
        const k = d.kayit[id];
        return k.sunucuId && (k.durum === 'bekliyor' || (onayliyiDaKontrolEt && k.durum === 'onayli'));
      });
      let degisti = false;
      for (let i = 0; i < idler.length; i++) {
        const k = d.kayit[idler[i]];
        if (!k) { continue; }
        const r = await istek(API_DURUM + '?id=' + encodeURIComponent(k.sunucuId), 'GET');
        if (!r.sunucu) { sunucuAyarla(false); break; }
        if (r.govde.ok === true && SUNUCU_DURUMLARI.indexOf(r.govde.durum) !== -1 && r.govde.durum !== k.durum) {
          k.durum = r.govde.durum;
          degisti = true;
        }
      }
      if (degisti) { kaydet(); durumBildir(); }
    }

    // { <kendiEsyaId>: { durum, etiket, aciklama } } - yalnızca ortak havuza gönderim kaydı olanlar.
    function durumlar() {
      const s = {};
      Object.keys(d.kayit).forEach(function (id) {
        const k = d.kayit[id];
        const e = ETIKETLER[k.durum];
        if (e) { s[id] = { durum: k.durum, etiket: e.etiket, aciklama: e.aciklama }; }
      });
      return s;
    }

    /* ---------------- zamanlama ---------------- */

    function gorunur() {
      return !(belge && belge.hidden === true);
    }

    function zamanlayiciKapat() {
      if (d.zamanlayici !== null) { zaman.clearTimeout(d.zamanlayici); d.zamanlayici = null; }
    }

    function planla() {
      zamanlayiciKapat();
      if (!d.baslatildi || !gorunur() || dosyaMi()) { return; }
      const bekleme = d.hataSayisi > 0 ? Math.min(GERI_CEKILME_MAKS_MS, yoklamaMs * Math.pow(2, d.hataSayisi)) : yoklamaMs;
      d.zamanlayici = zaman.setTimeout(function () {
        d.zamanlayici = null;
        yokla().then(planla, planla);
      }, bekleme);
    }

    function gorunurlukDegisti() {
      if (!d.baslatildi) { return; }
      if (gorunur()) { yokla().then(planla, planla); } else { zamanlayiciKapat(); }
    }

    function olayKur() {
      if (!pencere || typeof pencere.addEventListener !== 'function') { return; }
      pencere.addEventListener('atik:ogret', function (e) {
        try {
          const a = (e && e.detail) || {};
          if (a.asama === 'cekiliyor' && (a.yapilan === 0 || a.yapilan === undefined)) { onceyiAl(); }
          else if (a.asama === 'bitti') { ogretildi(a.urun); }
        } catch (x) { /* sessiz */ }
      });
      pencere.addEventListener('atik:esyalar', function () { try { kayitSupur(); } catch (x) { /* sessiz */ } });
      if (belge && typeof belge.addEventListener === 'function') {
        belge.addEventListener('visibilitychange', gorunurlukDegisti);
      }
    }

    let olaylarKuruldu = false;
    function baslat() {
      try {
        if (d.baslatildi) { return yokla(); }
        d.baslatildi = true;
        kayitYukle();
        kayitSupur();
        if (!olaylarKuruldu) { olaylarKuruldu = true; olayKur(); }
        if (dosyaMi() || !fetchIslev) {
          durumAyarla('ulasilamiyor', MESAJ_ULASILAMIYOR);
          return Promise.resolve({ ok: false, neden: 'dosya' });
        }
        durumBildir();
        const s = gorunur() ? yokla() : Promise.resolve({ ok: false, neden: 'gizli' });
        s.then(planla, planla);
        return s;
      } catch (e) {
        return Promise.resolve({ ok: false, neden: 'hata' });
      }
    }

    function durdur() {
      d.baslatildi = false;
      zamanlayiciKapat();
      durumAyarla('durdu', '');
    }

    return {
      baslat: baslat,
      durdur: durdur,
      yokla: yokla,
      durum: durum,
      durumlar: durumlar,
      adKontrol: adKontrol,
      adGoster: adGoster,
      olustur: olustur,
      SABITLER: Object.freeze({
        YOKLAMA_MS: YOKLAMA_MS, KAYIT_ANAHTARI: KAYIT_ANAHTARI, MESAJ_ULASILAMIYOR: MESAJ_ULASILAMIYOR,
        ETIKETLER: ETIKETLER
      }),
      // Yalnızca test için
      _test: {
        bekleyenleriGonder: bekleyenleriGonder,
        istemci: function () { return d.istemci; },
        kayit: function () { return JSON.parse(JSON.stringify(d.kayit)); },
        planla: planla
      }
    };
  }

  const ornek = olustur();
  kok.AtikSenkron = ornek;

  // Tarayıcıda sayfa yüklenince kendiliğinden başlar. Başka scriptlerin (arayüz) olay dinleyicilerini
  // kurabilmesi için bir sonraki turda başlatılır. Node'da (document yok) otomatik başlamaz.
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    const ac = function () { setTimeout(function () { ornek.baslat(); }, 0); };
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', ac); } else { ac(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
