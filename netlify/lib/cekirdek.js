'use strict';
/* ==========================================================================
   Future Spark - Ortak eşya havuzu çekirdeği (depolamadan ve HTTP sunucusundan bağımsız)

   Bu modül yalnızca iş mantığıdır: doğrulama, ad kuralları, hız sınırı, PIN denetimi,
   onay/ret, sürüm sayacı. Depolama arayüzü netlify/lib/depo.js içinde tanımlıdır
   (Netlify Blobs, bellek, dosya). HTTP biçimi (Request/Response) ince bir bağdaştırıcıdadır:
   netlify/functions/esyalar.mjs (Netlify) ve sunucu/yerel-sunucu.js (yerel deneme).

   Kullanım:
     const { olustur } = require('./cekirdek.js');
     const c = olustur({ depo, pin: () => process.env.EGITMEN_PIN });
     const yanit = await c.isle({ yontem:'GET', yol:'esyalar', sorgu:{ surum:'3' }, pin:null, govde:null, ip:'1.2.3.4' });
     // yanit = { durum:200, govde:{...}, basliklar:{...} }

   Depolama anahtarları:
     sayac               { surum }                         ortak eşya kümesi her değiştiğinde artar
     model               { version, alpha, boyut }         havuzun yapay zekâ modeli (ilk gönderim belirler)
     bekleyen/<id>       üst veri (ad, kategori, ornek, bayt, zaman, ...)
     bekleyen-v/<id>     { v:[ "<q8-base64>", ... ] }
     onayli/<grup>       üst veri (aynı ad + kategori tek grupta birleşir)
     onayli-v/<grup>     { v:[...] }
     onaylandi/<id>      { grup, zaman }                   onaylanmış gönderim izi (durum sorgusu için)
     reddedilen/<id>     { zaman }
     hiz/<...>           gönderim hız sayaçları
     kilit               PIN deneme sayacı
   ========================================================================== */

const crypto = require('node:crypto');
const AdKurallari = require('../../site/ad-kurallari.js');
const { DepoHatasi } = require('./depo.js');

const SINIRLAR = Object.freeze({
  govdeBayt: 1000000,          // gövde en çok 1 MB
  iceAktarBayt: 5000000,       // yalnızca /api/ice-aktar: gövde en çok 5 MB (havuz en çok 4,5 MB vektör + üst veri; Netlify function istek sınırı 6 MB)
  iceAktarEsyaMaks: 300,       // içe aktarma dosyasında işlenecek en çok kayıt sayısı
  disaAktarBaytMaks: 5400000,  // dışa aktarma yanıtı (vektör metni) en çok bu kadar; Netlify function yanıt sınırı 6 MB
  vektorMin: 1,
  vektorMaks: 60,              // bir eşya için en çok 60 örnek
  boyutMin: 4,
  boyutMaks: 4096,
  vektorMetinMaks: 8192,       // tek bir base64 metni en çok bu kadar karakter
  istemciBasinaDakika: 6,      // istemci kimliği başına dakikada gönderim
  ipBasinaDakika: 60,          // ortak ağ (okul) için geniş tutuldu
  bekleyenMaks: 200,
  onayliMaks: 60,
  havuzBaytMaks: 4500000,      // onaylı vektör metinlerinin toplamı (Netlify 6 MB yanıt sınırının altında kalmak için)
  pinYanlisMaks: 1000000000,  // kullanıcı kararı: PIN kilidi yok (yanlış denemede kilitlenmez)
  pinYoldaMaks: 10,            // aynı anda sonuçlanmamış en çok bu kadar PIN denemesi
  pinKilitMs: 60000,           // ilk kilit 1 dk, her tekrarda 2 katı
  pinKilitEnFazlaMs: 900000,   // en çok 15 dk
  pinUnutmaMs: 900000,         // son denemeden 15 dk sonra yanlış sayacı sıfırlanır
  normKareAralik: [0.85, 1.15] // q8 vektörün L2 normunun karesi bu aralıkta olmalı
});
const KATEGORILER = ['plastik', 'kagit', 'cam', 'diger'];
const ID_DESENI = /^[a-f0-9]{24}$/;
const ISTEMCI_DESENI = /^[A-Za-z0-9_-]{16,40}$/;

const MESAJ = {
  'gecersiz-istek': 'İstek biçimi geçersiz.',
  'gecersiz-json': 'Gönderilen veri okunamadı.',
  'govde-buyuk': 'Gönderilen veri çok büyük.',
  'kategori-gecersiz': 'Atık türü geçersiz.',
  'model-gecersiz': 'Yapay zekâ modeli bilgisi geçersiz.',
  'vektor-gecersiz': 'Örnek verisi geçersiz.',
  'model-uyumsuz': 'Ortak kayıt başka bir yapay zekâ modeliyle hazırlanmış. Eğitmenine haber ver.',
  'cok-sik': 'Çok sık gönderdin. Bir dakika bekleyip tekrar dene.',
  'bekleyen-dolu': 'Onay bekleyen eşya sayısı sınıra ulaştı. Biraz sonra tekrar dene.',
  'onayli-dolu': 'Ortak havuz dolu (en fazla 60 eşya). Önce bir eşyayı sil.',
  'havuz-dolu': 'Ortak havuzun veri boyutu sınıra ulaştı. Önce bir eşyayı sil.',
  'reddedilmis': 'Bu eşya eğitmen tarafından uygun bulunmadı. Farklı bir ad dene.',
  'pin-yok': 'Eğitmen PIN\'i ayarlanmamış.',
  'pin-gerekli': 'Eğitmen PIN\'i gerekli.',
  'pin-yanlis': 'PIN yanlış.',
  'kilitli': 'Çok fazla yanlış PIN denendi. Bir süre bekleyip tekrar dene.',
  'bulunamadi': 'Bulunamadı.',
  'yontem': 'Bu istek türü bu adreste desteklenmiyor.',
  'bicim-desteklenmiyor': 'Bu dosya Future Spark havuz yedeği değil ya da sürümü desteklenmiyor.',
  'onay-gerekli': 'Hepsini silmek için onay kelimesi gerekli.',
  'depolama': 'Ortak kayıt şu an kullanılamıyor. Biraz sonra tekrar dene.',
  'sunucu': 'Sunucuda beklenmeyen bir sorun oldu. Biraz sonra tekrar dene.'
};

const USTBILGI = Object.freeze({
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
});

function yanit(durum, govde, ek) {
  return { durum: durum, govde: govde, basliklar: Object.assign({}, USTBILGI, ek || {}) };
}
function hata(durum, kod, ek, mesaj) {
  return yanit(durum, { ok: false, hata: kod, mesaj: mesaj || MESAJ[kod] || MESAJ.sunucu }, ek);
}

function sha(metin) { return crypto.createHash('sha256').update(metin, 'utf8').digest('hex'); }

// Sabit zamanlı karşılaştırma: iki metin de aynı uzunlukta özetlenir.
function sabitZamanliEsit(a, b) {
  const x = crypto.createHash('sha256').update(String(a), 'utf8').digest();
  const y = crypto.createHash('sha256').update(String(b), 'utf8').digest();
  return crypto.timingSafeEqual(x, y);
}

function al(nesne, alan) {
  return (nesne && typeof nesne === 'object' && Object.prototype.hasOwnProperty.call(nesne, alan)) ? nesne[alan] : undefined;
}
function duzNesneMi(x) {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}

// "/api/esyalar", "/.netlify/functions/esyalar/esyalar", "/api/bekleyen/" gibi yollardan son parçayı alır.
function yolAyikla(yol) {
  const parcalar = String(yol || '').split('?')[0].split('/').filter(Boolean);
  return parcalar.length ? parcalar[parcalar.length - 1].toLowerCase() : '';
}

// Yola göre izin verilen en büyük istek gövdesi (bayt). Yalnızca içe aktarma uzun gövde alır.
function govdeSiniri(yol) {
  return String(yol || '').toLowerCase() === 'ice-aktar' ? SINIRLAR.iceAktarBayt : SINIRLAR.govdeBayt;
}

/* ---------- Model ve vektör doğrulama ---------- */
function modelDogrula(m) {
  if (!duzNesneMi(m)) { return null; }
  const version = al(m, 'version');
  const alpha = al(m, 'alpha');
  if (typeof version !== 'number' || !Number.isFinite(version) || version < 1 || version > 10) { return null; }
  if (typeof alpha !== 'number' || !Number.isFinite(alpha) || alpha < 0.1 || alpha > 4) { return null; }
  return { version: version, alpha: alpha };
}
// Bilinen modeller için beklenen boyut (bilinmeyen için null: yalnızca tutarlılık aranır)
function beklenenBoyut(m) {
  if (m.alpha === 1 && m.version === 2) { return 1280; }
  if (m.alpha === 1 && m.version === 1) { return 1024; }
  return null;
}
function modelEsit(a, b) { return !!a && !!b && a.version === b.version && a.alpha === b.alpha; }

function q8Coz(metin) {
  if (typeof metin !== 'string' || metin.length < 8 || metin.length > SINIRLAR.vektorMetinMaks || metin.length % 4 !== 0) { return null; }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(metin)) { return null; }
  const tampon = Buffer.from(metin, 'base64');
  if (tampon.toString('base64') !== metin) { return null; }
  return tampon;
}

// v: base64 metinler dizisi. Dönen: { ok:true, boyut } ya da { ok:false }
function vektorleriDogrula(v, beklenen) {
  if (!Array.isArray(v) || v.length < SINIRLAR.vektorMin || v.length > SINIRLAR.vektorMaks) { return { ok: false, neden: 'sayi' }; }
  let boyut = null;
  for (let i = 0; i < v.length; i++) {
    const tampon = q8Coz(v[i]);
    if (!tampon) { return { ok: false, neden: 'bicim' }; }
    if (tampon.length < SINIRLAR.boyutMin || tampon.length > SINIRLAR.boyutMaks) { return { ok: false, neden: 'boyut' }; }
    if (boyut === null) { boyut = tampon.length; }
    if (tampon.length !== boyut) { return { ok: false, neden: 'boyut-tutarsiz' }; }
    let kare = 0;
    for (let j = 0; j < tampon.length; j++) {
      const x = (tampon[j] << 24) >> 24; // işaretli 8 bit
      if (x === -128) { return { ok: false, neden: 'aralik' }; }
      kare += x * x;
    }
    const norm2 = kare / (127 * 127);
    if (!(norm2 >= SINIRLAR.normKareAralik[0] && norm2 <= SINIRLAR.normKareAralik[1])) { return { ok: false, neden: 'norm' }; }
  }
  if (beklenen && boyut !== beklenen) { return { ok: false, neden: 'boyut-model' }; }
  return { ok: true, boyut: boyut };
}

function vektorBayti(v) { let n = 0; for (const s of v) { n += s.length; } return n; }

/* ---------- Çekirdek ---------- */
function olustur(secenek) {
  const depo = secenek.depo;
  const pinAl = typeof secenek.pin === 'function' ? secenek.pin : () => secenek.pin;
  const zaman = typeof secenek.simdi === 'function' ? secenek.simdi : () => Date.now();
  const gunluk = typeof secenek.gunluk === 'function' ? secenek.gunluk : (m) => { try { console.error(m); } catch (e) { /* yok say */ } };

  /* --- Sürüm sayacı: koşullu yazma ile güvenli artış --- */
  async function surumOku() {
    const k = await depo.oku('sayac');
    return k && Number.isInteger(k.veri.surum) ? k.veri.surum : 0;
  }
  async function surumArtir() {
    for (let d = 0; d < 10; d++) {
      const k = await depo.oku('sayac');
      const yeni = { surum: (k && Number.isInteger(k.veri.surum) ? k.veri.surum : 0) + 1 };
      if (await depo.yaz('sayac', yeni, k ? { etag: k.etag } : { yeni: true })) { return yeni.surum; }
    }
    throw new Error('sayac-cekisme');
  }

  /* --- Hız sınırı (sabit pencere, 60 sn) --- */
  async function hizKullan(anahtar, limit) {
    for (let d = 0; d < 8; d++) {
      const k = await depo.oku(anahtar);
      const simdi = zaman();
      let yeni;
      if (!k || simdi - k.veri.t0 >= 60000) { yeni = { t0: simdi, n: 1 }; }
      else if (k.veri.n >= limit) { return { izin: false, bekle: Math.max(1, Math.ceil((k.veri.t0 + 60000 - simdi) / 1000)) }; }
      else { yeni = { t0: k.veri.t0, n: k.veri.n + 1 }; }
      if (await depo.yaz(anahtar, yeni, k ? { etag: k.etag } : { yeni: true })) { return { izin: true }; }
    }
    return { izin: false, bekle: 1 };
  }

  /* --- PIN kilidi ---
     Deneme, karşılaştırmadan ÖNCE atomik (koşullu yazma) olarak "yolda" sayılır; böylece paralel bir deneme
     patlaması kilidi aşamaz: en çok pinYanlisMaks + pinYoldaMaks karşılaştırma yapılabilir.
     Sonuç belli olunca: doğruysa sayaç sıfırlanır, yanlışsa yanlış sayısı artar ve sınıra varınca kilit başlar. */
  const KILIT_BOS = { yanlis: 0, yolda: 0, son: 0, kilitBitis: 0, seviye: 0 };
  function kilitSuresi(seviye) { return Math.min(SINIRLAR.pinKilitMs * Math.pow(2, seviye || 0), SINIRLAR.pinKilitEnFazlaMs); }

  async function kilitGuncelle(degistir) {
    // degistir(v, simdi) -> yeni durum (v bozulmadan) ya da null (yazma). Koşullu yazma ile yeniden dener.
    for (let d = 0; d < 12; d++) {
      const k = await depo.oku('kilit');
      const simdi = zaman();
      let v = k ? Object.assign({}, KILIT_BOS, k.veri) : Object.assign({}, KILIT_BOS);
      if (v.kilitBitis && v.kilitBitis <= simdi) { v = { yanlis: 0, yolda: v.yolda, son: v.son, kilitBitis: 0, seviye: v.seviye }; }
      if (v.son && simdi - v.son > SINIRLAR.pinUnutmaMs) { v = Object.assign({}, KILIT_BOS); }
      const sonuc = degistir(v, simdi);
      if (!sonuc.yeni) { return sonuc; }
      if (await depo.yaz('kilit', sonuc.yeni, k ? { etag: k.etag } : { yeni: true })) { return sonuc; }
    }
    return { izin: false, bekle: 1 };
  }

  function denemeAyir() {
    return kilitGuncelle((v, simdi) => {
      if (v.kilitBitis > simdi) { return { izin: false, bekle: Math.max(1, Math.ceil((v.kilitBitis - simdi) / 1000)) }; }
      if (v.yanlis >= SINIRLAR.pinYanlisMaks) {
        const sure = kilitSuresi(v.seviye);
        return { izin: false, bekle: Math.ceil(sure / 1000), yeni: { yanlis: v.yanlis, yolda: v.yolda, son: simdi, kilitBitis: simdi + sure, seviye: (v.seviye || 0) + 1 } };
      }
      if (v.yolda >= SINIRLAR.pinYoldaMaks) { return { izin: false, bekle: 1 }; }
      return { izin: true, yeni: { yanlis: v.yanlis, yolda: v.yolda + 1, son: simdi, kilitBitis: 0, seviye: v.seviye } };
    });
  }
  function denemeBitir(dogru) {
    return kilitGuncelle((v, simdi) => {
      const yolda = Math.max(0, v.yolda - 1);
      if (dogru) {
        if (v.kilitBitis > simdi) { return { yeni: Object.assign({}, v, { yolda: yolda }) }; }
        return { yeni: { yanlis: 0, yolda: yolda, son: simdi, kilitBitis: 0, seviye: 0 } };
      }
      const yanlis = v.yanlis + 1;
      if (yanlis >= SINIRLAR.pinYanlisMaks && !(v.kilitBitis > simdi)) {
        return { yeni: { yanlis: yanlis, yolda: yolda, son: simdi, kilitBitis: simdi + kilitSuresi(v.seviye), seviye: (v.seviye || 0) + 1 } };
      }
      return { yeni: { yanlis: yanlis, yolda: yolda, son: simdi, kilitBitis: v.kilitBitis, seviye: v.seviye } };
    });
  }

  // Eğitmen doğrulaması. Başarılıysa null, değilse hata yanıtı döner.
  async function egitmenDogrula(istek) {
    const ayar = pinAl();
    if (typeof ayar !== 'string' || ayar.trim() === '') { return hata(503, 'pin-yok'); }
    const gelen = typeof istek.pin === 'string' ? istek.pin : '';
    if (gelen === '') { return hata(401, 'pin-gerekli'); }
    const ayirma = await denemeAyir();
    if (!ayirma.izin) { return hata(429, 'kilitli', { 'Retry-After': String(ayirma.bekle) }, MESAJ.kilitli + ' (' + ayirma.bekle + ' saniye)'); }
    const dogru = gelen.length <= 200 && sabitZamanliEsit(gelen, ayar);
    await denemeBitir(dogru);
    if (dogru) { return null; }
    return hata(401, 'pin-yanlis');
  }

  /* --- Öğrenci: ortak eşyaları getir --- */
  async function onayliListele() {
    const anahtarlar = await depo.listele('onayli/');
    const metalar = await Promise.all(anahtarlar.map((a) => depo.oku(a)));
    return metalar.filter(Boolean).map((k) => k.veri);
  }

  async function esyalarGet(istek) {
    const surum = await surumOku();
    const s = istek.sorgu && istek.sorgu.surum;
    if (typeof s === 'string' && /^\d{1,12}$/.test(s) && Number(s) === surum) {
      return yanit(200, { ok: true, surum: surum, degisti: false });
    }
    const metalar = await onayliListele();
    const vektorler = await Promise.all(metalar.map((m) => depo.oku('onayli-v/' + m.id)));
    const esyalar = [];
    metalar.forEach((m, i) => {
      const vk = vektorler[i];
      if (vk && Array.isArray(vk.veri.v)) { esyalar.push({ id: m.id, ad: m.ad, kategori: m.kategori, ornek: vk.veri.v.length, v: vk.veri.v }); }
    });
    const mk = await depo.oku('model');
    return yanit(200, {
      ok: true, surum: surum, degisti: true,
      model: mk ? { version: mk.veri.version, alpha: mk.veri.alpha } : null,
      esyalar: esyalar
    });
  }

  /* --- Öğrenci: gönder --- */
  async function esyalarPost(istek) {
    if (typeof istek.govde !== 'string') { return hata(400, 'gecersiz-json'); }
    if (Buffer.byteLength(istek.govde, 'utf8') > SINIRLAR.govdeBayt) { return hata(413, 'govde-buyuk'); }
    let g;
    try { g = JSON.parse(istek.govde); } catch (e) { return hata(400, 'gecersiz-json'); }
    if (!duzNesneMi(g)) { return hata(400, 'gecersiz-istek'); }

    const istemci = al(g, 'istemci');
    if (typeof istemci !== 'string' || !ISTEMCI_DESENI.test(istemci)) { return hata(400, 'gecersiz-istek'); }
    const kategori = al(g, 'kategori');
    if (typeof kategori !== 'string' || KATEGORILER.indexOf(kategori) === -1) { return hata(400, 'kategori-gecersiz'); }
    const kural = AdKurallari.kontrol(al(g, 'ad'), kategori);
    if (!kural.ok) { return hata(400, kural.hata, null, kural.mesaj); }
    const model = modelDogrula(al(g, 'model'));
    if (!model) { return hata(400, 'model-gecersiz'); }
    const v = al(g, 'v');
    const vd = vektorleriDogrula(v, beklenenBoyut(model));
    if (!vd.ok) { return hata(400, 'vektor-gecersiz'); }

    // Hız sınırı (doğrulamadan sonra: bozuk istekler sayaç anahtarı üretmesin)
    const ip = typeof istek.ip === 'string' && istek.ip ? istek.ip : 'bilinmeyen';
    const h1 = await hizKullan('hiz/c-' + sha('c|' + istemci).slice(0, 20), SINIRLAR.istemciBasinaDakika);
    if (!h1.izin) { return hata(429, 'cok-sik', { 'Retry-After': String(h1.bekle) }); }
    const h2 = await hizKullan('hiz/ip-' + sha('ip|' + ip).slice(0, 20), SINIRLAR.ipBasinaDakika);
    if (!h2.izin) { return hata(429, 'cok-sik', { 'Retry-After': String(h2.bekle) }); }

    // Havuzun modeli: ilk gönderim belirler, sonrakiler uyumlu olmalı
    let mk = await depo.oku('model');
    if (!mk) {
      const yazildi = await depo.yaz('model', { version: model.version, alpha: model.alpha, boyut: vd.boyut }, { yeni: true });
      mk = yazildi ? { veri: { version: model.version, alpha: model.alpha, boyut: vd.boyut } } : await depo.oku('model');
    }
    if (!mk || !modelEsit(mk.veri, model)) { return hata(409, 'model-uyumsuz'); }
    if (mk.veri.boyut !== vd.boyut) { return hata(409, 'model-uyumsuz'); }

    const adAnahtar = kural.ad.toLocaleLowerCase('tr');
    const id = sha('b|' + istemci + '|' + kategori + '|' + adAnahtar).slice(0, 24);
    const grup = sha('g|' + kategori + '|' + adAnahtar).slice(0, 24);

    // Aynı gönderim daha önce onaylandı mı / reddedildi mi?
    const reddi = await depo.oku('reddedilen/' + id);
    if (reddi) { return hata(409, 'reddedilmis'); }
    const izi = await depo.oku('onaylandi/' + id);
    if (izi) {
      const hala = await depo.oku('onayli/' + izi.veri.grup);
      if (hala) { return yanit(200, { ok: true, id: id, durum: 'onayli' }); }
      await depo.sil('onaylandi/' + id); // onaylı eşya silinmiş: yeniden gönderilebilir
    }

    // Mevcut bekleyen kayıt: örnekleri ekle (en çok 60 örnek)
    for (let d = 0; d < 6; d++) {
      const mevcut = await depo.oku('bekleyen/' + id);
      if (mevcut) {
        const mv = await depo.oku('bekleyen-v/' + id);
        const eski = mv && Array.isArray(mv.veri.v) ? mv.veri.v : [];
        const kume = new Set(eski);
        const birlesik = eski.slice();
        for (const s of v) { if (!kume.has(s) && birlesik.length < SINIRLAR.vektorMaks) { kume.add(s); birlesik.push(s); } }
        const yazV = await depo.yaz('bekleyen-v/' + id, { v: birlesik }, mv ? { etag: mv.etag } : { yeni: true });
        if (!yazV) { continue; }
        const yeniMeta = Object.assign({}, mevcut.veri, { ornek: birlesik.length, bayt: vektorBayti(birlesik) });
        if (!(await depo.yaz('bekleyen/' + id, yeniMeta, { etag: mevcut.etag }))) { continue; }
        return yanit(200, { ok: true, id: id, durum: 'bekliyor', ornek: birlesik.length });
      }
      // Yeni kayıt
      const bekleyenler = await depo.listele('bekleyen/');
      if (bekleyenler.length >= SINIRLAR.bekleyenMaks) { return hata(409, 'bekleyen-dolu'); }
      const meta = {
        id: id, grup: grup, ad: kural.ad, kategori: kategori, istemci: istemci.slice(0, 6),
        ornek: v.length, bayt: vektorBayti(v), zaman: zaman(), model: { version: model.version, alpha: model.alpha }
      };
      await depo.yaz('bekleyen-v/' + id, { v: v.slice() });
      if (await depo.yaz('bekleyen/' + id, meta, { yeni: true })) {
        return yanit(201, { ok: true, id: id, durum: 'bekliyor', ornek: v.length });
      }
    }
    return hata(409, 'bekleyen-dolu', null, 'Şu an yoğunluk var, biraz sonra tekrar dene.');
  }

  /* --- Öğrenci: durum --- */
  async function durumGet(istek) {
    const id = istek.sorgu && istek.sorgu.id;
    if (typeof id !== 'string' || !ID_DESENI.test(id)) { return hata(400, 'gecersiz-istek'); }
    if (await depo.oku('bekleyen/' + id)) { return yanit(200, { ok: true, durum: 'bekliyor' }); }
    const izi = await depo.oku('onaylandi/' + id);
    if (izi) {
      return yanit(200, { ok: true, durum: (await depo.oku('onayli/' + izi.veri.grup)) ? 'onayli' : 'yok' });
    }
    if (await depo.oku('onayli/' + id)) { return yanit(200, { ok: true, durum: 'onayli' }); }
    if (await depo.oku('reddedilen/' + id)) { return yanit(200, { ok: true, durum: 'reddedildi' }); }
    return yanit(200, { ok: true, durum: 'yok' });
  }

  /* --- Eğitmen: liste --- */
  async function bekleyenGet() {
    const bAnahtar = await depo.listele('bekleyen/');
    const bMetalar = (await Promise.all(bAnahtar.map((a) => depo.oku(a)))).filter(Boolean).map((k) => k.veri);
    const oMetalar = await onayliListele();
    bMetalar.sort((a, b) => a.zaman - b.zaman);
    oMetalar.sort((a, b) => a.zaman - b.zaman);
    const bayt = oMetalar.reduce((t, m) => t + (m.bayt || 0), 0);
    const mk = await depo.oku('model');
    return yanit(200, {
      ok: true,
      surum: await surumOku(),
      model: mk ? { version: mk.veri.version, alpha: mk.veri.alpha } : null,
      bekleyen: bMetalar.map((m) => {
        const k = AdKurallari.kontrol(m.ad, m.kategori);
        return {
          id: m.id, ad: m.ad, kategori: m.kategori, ornek: m.ornek, istemci: m.istemci,
          zaman: new Date(m.zaman).toISOString(),
          kuralSonucu: k.ok ? { ok: true, uyarilar: k.uyarilar } : { ok: false, uyarilar: [], hata: k.hata, mesaj: k.mesaj }
        };
      }),
      onayli: oMetalar.map((m) => ({ id: m.id, ad: m.ad, kategori: m.kategori, ornek: m.ornek, zaman: new Date(m.zaman).toISOString() })),
      sinirlar: {
        bekleyen: bMetalar.length, bekleyenMaks: SINIRLAR.bekleyenMaks,
        onayli: oMetalar.length, onayliMaks: SINIRLAR.onayliMaks,
        bayt: bayt, baytMaks: SINIRLAR.havuzBaytMaks
      }
    });
  }

  function idAl(istek) {
    if (typeof istek.govde !== 'string' || Buffer.byteLength(istek.govde, 'utf8') > SINIRLAR.govdeBayt) { return { hata: hata(413, 'govde-buyuk') }; }
    let g;
    try { g = JSON.parse(istek.govde); } catch (e) { return { hata: hata(400, 'gecersiz-json') }; }
    const id = al(g, 'id');
    if (!duzNesneMi(g) || typeof id !== 'string' || !ID_DESENI.test(id)) { return { hata: hata(400, 'gecersiz-istek') }; }
    return { id: id, govde: g };
  }

  /* --- Eğitmen: onayla (aynı ad + kategori varsa örnekler birleştirilir) --- */
  async function onayla(istek) {
    const a = idAl(istek);
    if (a.hata) { return a.hata; }
    const id = a.id;
    const bm = await depo.oku('bekleyen/' + id);
    if (!bm) { return hata(404, 'bulunamadi', null, 'Bekleyen eşya bulunamadı (başka biri onaylamış ya da silmiş olabilir).'); }
    const bv = await depo.oku('bekleyen-v/' + id);
    if (!bv || !Array.isArray(bv.veri.v) || bv.veri.v.length === 0) {
      await depo.sil('bekleyen/' + id); await depo.sil('bekleyen-v/' + id);
      return hata(404, 'bulunamadi', null, 'Bu eşyanın örnek verisi bozuk, kayıt silindi.');
    }
    const meta = bm.veri;
    const grup = meta.grup;
    if (typeof grup !== 'string' || !ID_DESENI.test(grup)) { return hata(500, 'sunucu'); }

    // Birleştirme: vektörler ve üst veri koşullu (etag / "yeni") yazılır; çakışmada baştan okunup yeniden denenir.
    // Dedupe sayesinde tekrar deneme güvenlidir (aynı örnek iki kez eklenmez).
    let tamam = false;
    for (let d = 0; d < 8 && !tamam; d++) {
      const mevcutMeta = await depo.oku('onayli/' + grup);
      const mv = await depo.oku('onayli-v/' + grup);
      const anahtarlar = await depo.listele('onayli/');
      const digerleri = (await Promise.all(anahtarlar.filter((k) => k !== 'onayli/' + grup).map((k) => depo.oku(k)))).filter(Boolean).map((k) => k.veri);
      const digerBayt = digerleri.reduce((t, m) => t + (m.bayt || 0), 0);
      if (!mevcutMeta && anahtarlar.length >= SINIRLAR.onayliMaks) { return hata(409, 'onayli-dolu'); }
      const eski = mv && Array.isArray(mv.veri.v) ? mv.veri.v : [];
      const kume = new Set(eski);
      const birlesik = eski.slice();
      for (const s of bv.veri.v) { if (!kume.has(s) && birlesik.length < SINIRLAR.vektorMaks) { kume.add(s); birlesik.push(s); } }
      const yeniBayt = vektorBayti(birlesik);
      if (digerBayt + yeniBayt > SINIRLAR.havuzBaytMaks) { return hata(409, 'havuz-dolu'); }
      if (!(await depo.yaz('onayli-v/' + grup, { v: birlesik }, mv ? { etag: mv.etag } : { yeni: true }))) { continue; }
      const yeniMeta = mevcutMeta
        ? Object.assign({}, mevcutMeta.veri, { ornek: birlesik.length, bayt: yeniBayt })
        : { id: grup, ad: meta.ad, kategori: meta.kategori, ornek: birlesik.length, bayt: yeniBayt, zaman: zaman() };
      if (await depo.yaz('onayli/' + grup, yeniMeta, mevcutMeta ? { etag: mevcutMeta.etag } : { yeni: true })) { tamam = true; }
    }
    if (!tamam) { return hata(409, 'bekleyen-dolu', null, 'Aynı anda başka bir değişiklik oldu, tekrar dene.'); }

    await depo.yaz('onaylandi/' + id, { grup: grup, zaman: zaman() });
    await depo.sil('bekleyen/' + id);
    await depo.sil('bekleyen-v/' + id);
    const surum = await surumArtir();
    return yanit(200, { ok: true, id: grup, surum: surum });
  }

  async function reddet(istek) {
    const a = idAl(istek);
    if (a.hata) { return a.hata; }
    const bm = await depo.oku('bekleyen/' + a.id);
    if (!bm) { return hata(404, 'bulunamadi', null, 'Bekleyen eşya bulunamadı.'); }
    await depo.yaz('reddedilen/' + a.id, { zaman: zaman() });
    await depo.sil('bekleyen/' + a.id);
    await depo.sil('bekleyen-v/' + a.id);
    return yanit(200, { ok: true });
  }

  async function sil(istek) {
    const a = idAl(istek);
    if (a.hata) { return a.hata; }
    if (await depo.oku('onayli/' + a.id)) {
      await depo.sil('onayli/' + a.id);
      await depo.sil('onayli-v/' + a.id);
      const surum = await surumArtir();
      return yanit(200, { ok: true, surum: surum });
    }
    if (await depo.oku('bekleyen/' + a.id)) {
      await depo.sil('bekleyen/' + a.id);
      await depo.sil('bekleyen-v/' + a.id);
      return yanit(200, { ok: true });
    }
    return hata(404, 'bulunamadi');
  }

  async function sifirla(istek) {
    if (typeof istek.govde !== 'string' || Buffer.byteLength(istek.govde, 'utf8') > SINIRLAR.govdeBayt) { return hata(413, 'govde-buyuk'); }
    let g;
    try { g = JSON.parse(istek.govde); } catch (e) { return hata(400, 'gecersiz-json'); }
    if (al(g, 'onay') !== 'SIFIRLA') { return hata(400, 'onay-gerekli'); }
    let silinen = 0;
    for (const onek of ['bekleyen/', 'bekleyen-v/', 'onayli/', 'onayli-v/', 'onaylandi/', 'reddedilen/', 'hiz/']) {
      const anahtarlar = await depo.listele(onek);
      for (let i = 0; i < anahtarlar.length; i += 20) {
        await Promise.all(anahtarlar.slice(i, i + 20).map((k) => depo.sil(k)));
      }
      silinen += anahtarlar.length;
    }
    await depo.sil('model');
    const surum = await surumArtir();
    return yanit(200, { ok: true, silinen: silinen, surum: surum });
  }

  /* --- Eğitmen: havuzu dışa aktar (yedek dosyası) ---
     Dosyaya yalnızca ortak içerik girer: model, ad, kategori, örnek sayısı, q8 vektörleri, grup kimliği.
     PIN, istemci kimliği (kısaltılmış olanı da), IP ve zaman damgaları girmez. */
  async function disaAktar(istek) {
    const metalar = (await onayliListele()).sort((a, b) => a.zaman - b.zaman);
    const vektorler = await Promise.all(metalar.map((m) => depo.oku('onayli-v/' + m.id)));
    const onayli = [];
    let bayt = 0;
    metalar.forEach((m, i) => {
      const vk = vektorler[i];
      if (vk && Array.isArray(vk.veri.v) && vk.veri.v.length) {
        bayt += vektorBayti(vk.veri.v);
        onayli.push({ id: m.id, ad: m.ad, kategori: m.kategori, ornek: vk.veri.v.length, v: vk.veri.v });
      }
    });
    const mk = await depo.oku('model');
    const dosya = {
      bicim: 1,
      uygulama: 'future-spark-atik',
      tarih: new Date(zaman()).toISOString(),
      surum: await surumOku(),
      model: mk ? { version: mk.veri.version, alpha: mk.veri.alpha } : null,
      onayli: onayli
    };
    if (istek.sorgu && istek.sorgu.bekleyen === '1') {
      // Bekleyenler yalnızca bilgi içindir (içe aktarma bunları almaz). Yanıt 6 MB sınırını aşmasın diye bayt üst sınırı vardır.
      const bAnahtar = await depo.listele('bekleyen/');
      const bMetalar = (await Promise.all(bAnahtar.map((a) => depo.oku(a)))).filter(Boolean).map((k) => k.veri).sort((a, b) => a.zaman - b.zaman);
      const bekleyen = [];
      let kesilen = 0;
      for (const m of bMetalar) {
        const vk = await depo.oku('bekleyen-v/' + m.id);
        if (!vk || !Array.isArray(vk.veri.v) || !vk.veri.v.length) { continue; }
        const b = vektorBayti(vk.veri.v);
        if (bayt + b > SINIRLAR.disaAktarBaytMaks) { kesilen++; continue; }
        bayt += b;
        bekleyen.push({ ad: m.ad, kategori: m.kategori, ornek: vk.veri.v.length, v: vk.veri.v });
      }
      dosya.bekleyen = bekleyen;
      if (kesilen) { dosya.bekleyenKesilen = kesilen; }
    }
    return yanit(200, Object.assign({ ok: true }, dosya));
  }

  /* --- Eğitmen: yedek dosyasını içe aktar (mevcut havuzla birleştirir) ---
     Her kayıt, öğrencinin gönderimiyle AYNI kurallardan geçer (ad kuralları, kategori, model uyumu, boyut, q8 aralığı,
     norm, vektör sayısı <= 60, onaylı <= 60, bayt sınırı). Geçersiz kayıt atlanır ve sebebiyle raporlanır.
     Aynı ad + kategori mevcut eşyayla birleşir (yinelenen örnek eklenmez). Dosyadaki "bekleyen" bölümü yok sayılır. */
  async function iceAktar(istek) {
    if (typeof istek.govde !== 'string') { return hata(400, 'gecersiz-json'); }
    if (Buffer.byteLength(istek.govde, 'utf8') > SINIRLAR.iceAktarBayt) { return hata(413, 'govde-buyuk'); }
    let g;
    try { g = JSON.parse(istek.govde); } catch (e) { return hata(400, 'gecersiz-json'); }
    if (!duzNesneMi(g) || al(g, 'bicim') !== 1) { return hata(400, 'bicim-desteklenmiyor'); }
    const liste = al(g, 'onayli');
    if (!Array.isArray(liste)) { return hata(400, 'gecersiz-istek'); }

    const rapor = { eklenen: 0, birlesen: 0, ayni: 0, atlanan: [], yoksayilan: 0 };
    const atla = (sira, ad, neden) => {
      rapor.atlanan.push({ sira: sira + 1, ad: typeof ad === 'string' ? ad.slice(0, 40) : '', neden: neden });
    };
    const model = modelDogrula(al(g, 'model'));
    if (liste.length > 0 && !model) { return hata(400, 'model-gecersiz'); }
    const bekleyenListe = al(g, 'bekleyen');
    if (Array.isArray(bekleyenListe)) { rapor.yoksayilan = bekleyenListe.length; }

    // 1) Her kaydı doğrula (depoya yazmadan)
    const gecerli = [];
    const gorulen = Math.min(liste.length, SINIRLAR.iceAktarEsyaMaks);
    for (let i = 0; i < liste.length; i++) {
      if (i >= gorulen) { atla(i, '', 'fazla-kayit'); continue; }
      const o = liste[i];
      if (!duzNesneMi(o)) { atla(i, '', 'kayit-gecersiz'); continue; }
      const ham = al(o, 'ad');
      const kategori = al(o, 'kategori');
      if (typeof kategori !== 'string' || KATEGORILER.indexOf(kategori) === -1) { atla(i, ham, 'kategori-gecersiz'); continue; }
      const kural = AdKurallari.kontrol(ham, kategori);
      if (!kural.ok) { atla(i, ham, kural.hata); continue; }
      const vd = vektorleriDogrula(al(o, 'v'), beklenenBoyut(model));
      if (!vd.ok) { atla(i, kural.ad, vd.neden === 'boyut-model' ? 'boyut-model' : 'vektor-gecersiz'); continue; }
      gecerli.push({ sira: i, ad: kural.ad, kategori: kategori, v: al(o, 'v'), boyut: vd.boyut });
    }

    // 2) Model uyumu: havuzda model varsa aynı olmalı; yoksa ilk geçerli kayıt belirler
    let hedefBoyut = null;
    if (gecerli.length) {
      let mk = await depo.oku('model');
      if (!mk) {
        const yeni = { version: model.version, alpha: model.alpha, boyut: gecerli[0].boyut };
        mk = (await depo.yaz('model', yeni, { yeni: true })) ? { veri: yeni } : await depo.oku('model');
      }
      if (!mk || !modelEsit(mk.veri, model)) { return hata(409, 'model-uyumsuz'); }
      hedefBoyut = mk.veri.boyut;
    }

    // 3) Mevcut havuzun sayımı (sınırlar için), sonra kayıt kayıt birleştir
    const mevcutMetalar = new Map();
    for (const m of await onayliListele()) { mevcutMetalar.set(m.id, m.bayt || 0); }
    let degisti = false;
    for (const e of gecerli) {
      if (e.boyut !== hedefBoyut) { atla(e.sira, e.ad, 'boyut-model'); continue; }
      const adAnahtar = e.ad.toLocaleLowerCase('tr');
      const grup = sha('g|' + e.kategori + '|' + adAnahtar).slice(0, 24);
      let sonuc = null;
      for (let d = 0; d < 8 && !sonuc; d++) {
        const mevcutMeta = await depo.oku('onayli/' + grup);
        const mv = await depo.oku('onayli-v/' + grup);
        if (!mevcutMeta && mevcutMetalar.size >= SINIRLAR.onayliMaks) { sonuc = { hata: 'onayli-dolu' }; break; }
        const eski = mv && Array.isArray(mv.veri.v) ? mv.veri.v : [];
        const kume = new Set(eski);
        const birlesik = eski.slice();
        for (const s of e.v) { if (!kume.has(s) && birlesik.length < SINIRLAR.vektorMaks) { kume.add(s); birlesik.push(s); } }
        if (mevcutMeta && birlesik.length === eski.length) { sonuc = { ayni: true }; break; }
        const yeniBayt = vektorBayti(birlesik);
        let digerBayt = 0;
        mevcutMetalar.forEach((b, k) => { if (k !== grup) { digerBayt += b; } });
        if (digerBayt + yeniBayt > SINIRLAR.havuzBaytMaks) { sonuc = { hata: 'havuz-dolu' }; break; }
        if (!(await depo.yaz('onayli-v/' + grup, { v: birlesik }, mv ? { etag: mv.etag } : { yeni: true }))) { continue; }
        const yeniMeta = mevcutMeta
          ? Object.assign({}, mevcutMeta.veri, { ornek: birlesik.length, bayt: yeniBayt })
          : { id: grup, ad: e.ad, kategori: e.kategori, ornek: birlesik.length, bayt: yeniBayt, zaman: zaman() };
        if (await depo.yaz('onayli/' + grup, yeniMeta, mevcutMeta ? { etag: mevcutMeta.etag } : { yeni: true })) {
          mevcutMetalar.set(grup, yeniBayt);
          sonuc = { eklendi: !mevcutMeta };
        }
      }
      if (!sonuc) { atla(e.sira, e.ad, 'cakisma'); }
      else if (sonuc.hata) { atla(e.sira, e.ad, sonuc.hata); }
      else if (sonuc.ayni) { rapor.ayni++; }
      else { degisti = true; if (sonuc.eklendi) { rapor.eklenen++; } else { rapor.birlesen++; } }
    }
    const surum = degisti ? await surumArtir() : await surumOku();
    return yanit(200, Object.assign({ ok: true, surum: surum }, rapor));
  }

  /* --- Yönlendirme --- */
  const ROTALAR = {
    esyalar: { GET: { egitmen: false, f: esyalarGet }, POST: { egitmen: false, f: esyalarPost } },
    durum: { GET: { egitmen: false, f: durumGet } },
    bekleyen: { GET: { egitmen: true, f: bekleyenGet } },
    onayla: { POST: { egitmen: true, f: onayla } },
    reddet: { POST: { egitmen: true, f: reddet } },
    sil: { POST: { egitmen: true, f: sil } },
    sifirla: { POST: { egitmen: true, f: sifirla } },
    'disa-aktar': { GET: { egitmen: true, f: disaAktar } },
    'ice-aktar': { POST: { egitmen: true, f: iceAktar } }
  };

  async function isle(istek) {
    try {
      if (istek.govdeBuyuk) { return hata(413, 'govde-buyuk'); }
      const yol = typeof istek.yol === 'string' ? istek.yol.toLowerCase() : '';
      const rota = Object.prototype.hasOwnProperty.call(ROTALAR, yol) ? ROTALAR[yol] : null;
      if (!rota) { return hata(404, 'bulunamadi', null, 'Böyle bir adres yok.'); }
      const yontem = String(istek.yontem || '').toUpperCase();
      const islem = Object.prototype.hasOwnProperty.call(rota, yontem) ? rota[yontem] : null;
      if (!islem) { return hata(405, 'yontem', { Allow: Object.keys(rota).join(', ') }); }
      if (islem.egitmen) {
        const red = await egitmenDogrula(istek);
        if (red) { return red; }
      }
      return await islem.f(istek);
    } catch (e) {
      // İç ayrıntı (yol, yığın, PIN) istemciye ASLA verilmez; yalnızca kısa tür/ileti günlüğe yazılır.
      gunluk('esyalar hatası: ' + (e && e.name ? e.name : 'Hata') + ': ' + String(e && e.message ? e.message : '').slice(0, 120));
      if (e instanceof DepoHatasi) { return hata(503, 'depolama'); }
      return hata(500, 'sunucu');
    }
  }

  return { isle: isle };
}

module.exports = { olustur, yolAyikla, govdeSiniri, SINIRLAR, KATEGORILER, vektorleriDogrula, modelDogrula, sabitZamanliEsit };
