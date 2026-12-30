// Future Spark - ortak havuz eşitlemesi (senkron.js) ve ogret.js ortak küme testleri (Node, ağ YOK).
// Çalıştır: node --test site/_dev/senkron-test.js
// Sahte fetch ve sahte depo kullanılır; gerçek sunucu, gerçek ağ, gerçek model/kamera gerekmez.
// Bu testler yalnızca MEKANİĞİ doğrular (sözleşme 10.3 biçimi, kural akışı, hata davranışı).
// Gerçek sunucu uç noktalarıyla uyum ve gerçek nesnelerle tanıma burada ÖLÇÜLMEZ.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.ATIK_ETIKETLERI = { plastik: ['water bottle'], kagit: ['envelope'], cam: ['goblet'] };
const AdKurallari = require(path.join(__dirname, '..', 'ad-kurallari.js'));
require(path.join(__dirname, '..', 'ogret.js'));
require(path.join(__dirname, '..', 'app.js'));
require(path.join(__dirname, '..', 'senkron.js'));
const O0 = globalThis.AtikOgret;           // varsayılan örnek; testlerde olustur() ile yenileri
const A = globalThis.AtikApp;
const S0 = globalThis.AtikSenkron;

const MODEL = { version: 2, alpha: 1 };
const BOYUT = 16;

// ---- yardımcılar ----
function tohum(n) { // deterministik sözde rastgele
  let x = (n * 2654435761) >>> 0;
  return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
function vektor(n, gurultu) { // n numaralı "nesne" + küçük gürültü
  const r = tohum(n * 7919 + 13);
  const g = tohum((gurultu || 0) * 104729 + 5);
  const v = [];
  for (let i = 0; i < BOYUT; i++) { v.push((r() - 0.5) * 2 + (gurultu ? (g() - 0.5) * 0.05 : 0)); }
  return v;
}
function yeniOgret(depo) {
  const o = globalThis.AtikOgret.olustur({ depo: depo === undefined ? null : depo, bildir: function () {} });
  o.modelAyarla(MODEL);
  return o;
}
function ortakEsya(O, id, ad, kategori, n, adet) {
  const v = [];
  for (let i = 0; i < (adet || 3); i++) { const q = O.q8Kodla(vektor(n, i + 1)); assert.ok(q.ok); v.push(q.q8); }
  return { id: id, ad: ad, kategori: kategori, ornek: v.length, v: v };
}
function kosinus(a, b) {
  let t = 0, x = 0, y = 0;
  for (let i = 0; i < a.length; i++) { t += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; }
  return t / Math.sqrt(x * y);
}

// ======================================================================
// 1. ogret.js: q8
// ======================================================================
test('q8: kodla/çöz gidiş-dönüş, normalize eder, geçersiz girdiyi reddeder', () => {
  const O = yeniOgret();
  const v = vektor(1);
  const k = O.q8Kodla(v);
  assert.ok(k.ok);
  assert.match(k.q8, /^[A-Za-z0-9+/]+={0,2}$/);
  const geri = O.q8Coz(k.q8);
  assert.equal(geri.length, BOYUT);
  assert.ok(kosinus(v, geri) > 0.995, 'kuantizasyon sonrası benzerlik yüksek kalmalı');
  // 1280 boyutlu (MobileNet v2 alpha 1.0) vektör: 1280 bayt -> 1708 karakter
  const buyuk = new Float32Array(1280).map(function (_, i) { return Math.sin(i + 1); });
  const kb = O.q8Kodla(buyuk);
  assert.equal(Buffer.from(kb.q8, 'base64').length, 1280);
  assert.equal(O.q8Coz(kb.q8).length, 1280);
  // Node'un kendi base64 çözümüyle aynı baytlar (Int8)
  const bayt = new Int8Array(Buffer.from(kb.q8, 'base64'));
  assert.ok(bayt.every(function (b) { return b >= -127 && b <= 127; }));
  // geçersizler
  for (const kotu of [null, undefined, 5, '', 'abc', 'abcd!', '====', 'AAAA=AAA', 'AA', {}, 'A'.repeat(9000)]) {
    assert.equal(O.q8Coz(kotu), null, String(kotu).slice(0, 12));
  }
  assert.equal(O.q8Kodla([0, 0, 0, 0]).ok, false);
  assert.equal(O.q8Kodla('x').ok, false);
});

// ======================================================================
// 2. ogret.js: ortak küme
// ======================================================================
test('ortakYukle: yükler, listeler, salt okunur; kendi liste/disaAktar etkilenmez', () => {
  const O = yeniOgret();
  const r = O.ortakYukle([ortakEsya(O, 'o1', 'Süt kutusu', 'kagit', 1), ortakEsya(O, 'o2', 'Pet şişe', 'plastik', 2)], MODEL);
  assert.deepEqual(r, { ok: true, yuklenen: 2, atlanan: 0 });
  assert.deepEqual(O.ortakListe().map(function (e) { return [e.id, e.ad, e.kategori, e.ornek, e.kaynak]; }),
    [['o1', 'Süt kutusu', 'kagit', 3, 'ortak'], ['o2', 'Pet şişe', 'plastik', 3, 'ortak']]);
  assert.deepEqual(O.liste(), []);
  assert.equal(O.disaAktar().urunler.length, 0);
  assert.equal(O.durum().ortakSayisi, 2);
  assert.equal(O.durum().esyaSayisi, 0);
  assert.equal(O.sil('o1').ok, false); // ortak eşya silinemez (kendi listede yok)
  O.tumunuSil();
  assert.equal(O.ortakListe().length, 2, 'tumunuSil yalnızca kendi eşyalarını siler');
});

test('ortak eşya tanıma: kaynak "ortak" döner; kendi eşyası yoksa da çalışır', () => {
  const O = yeniOgret();
  O.ortakYukle([ortakEsya(O, 'o1', 'Süt kutusu', 'kagit', 1), ortakEsya(O, 'o2', 'Pet şişe', 'plastik', 2)], MODEL);
  const t = O.tani(vektor(1, 9));
  assert.ok(t, 'ortak eşya tanınmalı');
  assert.equal(t.ad, 'Süt kutusu');
  assert.equal(t.kategori, 'kagit');
  assert.equal(t.kaynak, 'ortak');
  assert.equal(t.id, 'o1');
  assert.equal(O.tani(vektor(77)), null, 'alakasız vektör eşleşmemeli');
});

test('ad çakışması: kendi eşyası kazanır (kategori farklı olsa bile), silince ortak geri gelir', () => {
  const O = yeniOgret();
  O.ortakYukle([ortakEsya(O, 'o1', 'Kavanoz', 'cam', 1)], MODEL);
  assert.equal(O.ortakListe().length, 1);
  // Kendi "kavanoz" (büyük/küçük harf duyarsız) öğret, FARKLI vektör ve kategori
  const e = O.ornekEkle('KAVANOZ', 'plastik', vektor(50));
  assert.ok(e.ok);
  assert.equal(O.ortakListe().length, 0, 'aynı adlı ortak eşya gizlenir');
  assert.equal(O.durum().ortakSayisi, 0);
  // ortak vektörüne benzer kare artık ortak olarak tanınmaz (kendi eşyası ya da hiç)
  const t = O.tani(vektor(1, 3));
  assert.ok(!t || t.kaynak !== 'ortak');
  // kendi eşyasının kendi vektörü kendi eşyası olarak tanınır
  const k = O.tani(vektor(50, 2));
  assert.ok(k && k.ad === 'KAVANOZ' && k.kategori === 'plastik' && k.kaynak === undefined);
  // kendi eşyasını sil -> ortak yeniden etkin
  assert.ok(O.sil(e.urun.id).ok);
  assert.equal(O.ortakListe().length, 1);
  assert.equal(O.tani(vektor(1, 3)).kaynak, 'ortak');
});

test('ad çakışması: Türkçe harf duyarsızlığı (I/ı, İ/i)', () => {
  const O = yeniOgret();
  O.ortakYukle([ortakEsya(O, 'o1', 'ISIK şişesi', 'cam', 1)], MODEL);
  O.ornekEkle('ısık ŞİŞESİ', 'cam', vektor(60));
  assert.equal(O.ortakListe().length, 0);
});

test('kendi "Arka plan" sınıfı ortak eşyayı bastırabilir (tani null)', () => {
  const O = yeniOgret();
  O.ortakYukle([ortakEsya(O, 'o1', 'Süt kutusu', 'kagit', 1)], MODEL);
  // arka plan örneği, ortak eşyanın vektörüyle (neredeyse) aynı: arka plan kazanır
  O.ornekEkle('Arka plan', 'arkaplan', vektor(1, 1));
  assert.equal(O.tani(vektor(1, 2)), null);
});

test('ortak eşyalar arasında aynı kategoride yakın sınıf rakip sayılmaz', () => {
  const O = yeniOgret();
  // iki öğrenci aynı şeyi farklı adlarla öğretmiş: vektörler neredeyse aynı, kategori aynı
  O.ortakYukle([ortakEsya(O, 'o1', 'Pet şişe', 'plastik', 3), ortakEsya(O, 'o2', 'Su şişesi', 'plastik', 3)], MODEL);
  const t = O.tani(vektor(3, 4));
  assert.ok(t, 'aynı kategorideki iki ortak sınıf birbirini engellememeli');
  assert.equal(t.kategori, 'plastik');
  // ama FARKLI kategorideki yakın ortak sınıf gerçekten karışıklıktır
  const O2 = yeniOgret();
  O2.ortakYukle([ortakEsya(O2, 'o1', 'Pet şişe', 'plastik', 3), ortakEsya(O2, 'o2', 'Cam şişe', 'cam', 3)], MODEL);
  assert.equal(O2.tani(vektor(3, 4)), null);
});

test('kendi eşyaları arasında eski fark kuralı değişmedi (aynı kategoride yakın iki kendi eşya engeller)', () => {
  const O = yeniOgret();
  O.ornekEkle('Pet şişe', 'plastik', vektor(3, 1));
  O.ornekEkle('Su şişesi', 'plastik', vektor(3, 2));
  assert.equal(O.tani(vektor(3, 4)), null);
});

test('ortakYukle: geçersiz, tekrarlı, arka plan adlı, uygunsuz eşyalar atlanır; atomik değiştirir', () => {
  const O = yeniOgret();
  const iyi = ortakEsya(O, 'o1', 'Süt kutusu', 'kagit', 1);
  const liste = [
    iyi,
    ortakEsya(O, 'o1', 'Başka ad', 'cam', 2),                       // aynı kimlik
    ortakEsya(O, 'o3', 'süt KUTUSU', 'cam', 3),                     // aynı ad
    ortakEsya(O, 'o4', 'Arka plan', 'diger', 4),                    // ayrılmış ad
    Object.assign(ortakEsya(O, 'o5', 'Kalem', 'metal', 5), {}),     // geçersiz kategori
    Object.assign(ortakEsya(O, 'o6', 'Defter', 'kagit', 6), { v: ['bozuk!'] }),
    Object.assign(ortakEsya(O, 'o7', 'Bardak', 'cam', 7), { v: [] }),
    Object.assign(ortakEsya(O, 'o8', 'Kalem', 'diger', 8), { id: '../x' }),
    null, 5, 'x',
    ortakEsya(O, 'o9', 'Zararlı', 'diger', 9)
  ];
  const r = O.ortakYukle(liste, MODEL, { filtre: function (ad) { return ad !== 'Zararlı'; } });
  assert.equal(r.ok, true);
  assert.equal(r.yuklenen, 1);
  assert.equal(r.atlanan, liste.length - 1);
  assert.deepEqual(O.ortakListe().map(function (e) { return e.id; }), ['o1']);
  // filtre istisna fırlatırsa eşya atlanır, modül çökmez
  const r2 = O.ortakYukle([ortakEsya(O, 'p1', 'Kutu', 'kagit', 1)], MODEL, { filtre: function () { throw new Error('x'); } });
  assert.equal(r2.yuklenen, 0);
  assert.equal(O.ortakListe().length, 0);
});

test('ortakYukle: boyutu tutarsız eşya atlanır; kendi eşyalarından farklı boyutlu ortaklar etkin değildir', () => {
  const O = yeniOgret();
  const kisa = ortakEsya(O, 'o2', 'Kısa vektör', 'cam', 2);
  kisa.v = [O.q8Kodla([1, 2, 3, 4, 5, 6, 7, 8]).q8];
  const r = O.ortakYukle([ortakEsya(O, 'o1', 'Kutu', 'kagit', 1), kisa], MODEL);
  assert.equal(r.yuklenen, 1);
  assert.equal(r.atlanan, 1);
  // kendi eşyası 8 boyutlu: 16 boyutlu ortak etkin sayılmaz, tani çökmez
  const O2 = yeniOgret();
  O2.ornekEkle('Kendi', 'cam', [1, 2, 3, 4, 5, 6, 7, 8]);
  O2.ortakYukle([ortakEsya(O2, 'o1', 'Kutu', 'kagit', 1)], MODEL);
  assert.equal(O2.ortakListe().length, 0);
  assert.doesNotThrow(function () { O2.tani([1, 2, 3, 4, 5, 6, 7, 8]); });
});

test('ortakYukle: model uyumsuzsa ortak küme boşalır; model sonradan değişirse de', () => {
  const O = yeniOgret();
  O.ortakYukle([ortakEsya(O, 'o1', 'Kutu', 'kagit', 1)], MODEL);
  const r = O.ortakYukle([ortakEsya(O, 'o1', 'Kutu', 'kagit', 1)], { version: 1, alpha: 1 });
  assert.equal(r.ok, false);
  assert.equal(r.hata, 'model-uyumsuz');
  assert.equal(O.ortakListe().length, 0);
  assert.equal(O.ortakYukle([ortakEsya(O, 'o1', 'Kutu', 'kagit', 1)], null).hata, 'model-uyumsuz');

  // model henüz bilinmiyorken yüklenir, sonra uyumsuz model gelirse atılır ve uyarı verilir
  const olaylar = [];
  const O3 = globalThis.AtikOgret.olustur({ depo: null, bildir: function (ad, d) { olaylar.push(ad); } });
  O3.ortakYukle([ortakEsya(O3, 'o1', 'Kutu', 'kagit', 1)], MODEL);
  assert.equal(O3.ortakListe().length, 1);
  O3.modelAyarla({ version: 2, alpha: 0.5 });
  assert.equal(O3.ortakListe().length, 0);
  assert.ok(olaylar.indexOf('atik:ogret-uyari') !== -1);
  // uyumlu model ortak kümeyi korur
  const O4 = globalThis.AtikOgret.olustur({ depo: null, bildir: function () {} });
  O4.ortakYukle([ortakEsya(O4, 'o1', 'Kutu', 'kagit', 1)], MODEL);
  O4.modelAyarla(MODEL);
  assert.equal(O4.ortakListe().length, 1);
});

test('ortakYukle: boş liste kümeyi boşaltır, dizi olmayan girdi hata döner; atik:ortak olayı', () => {
  const olaylar = [];
  const O = globalThis.AtikOgret.olustur({ depo: null, bildir: function (ad, d) { olaylar.push([ad, d]); } });
  O.modelAyarla(MODEL);
  O.ortakYukle([ortakEsya(O, 'o1', 'Kutu', 'kagit', 1)], MODEL);
  const son = olaylar.filter(function (o) { return o[0] === 'atik:ortak'; }).pop();
  assert.equal(son[1].esyalar.length, 1);
  assert.deepEqual(O.ortakYukle([], MODEL), { ok: true, yuklenen: 0, atlanan: 0 });
  assert.equal(O.ortakListe().length, 0);
  assert.equal(O.ortakYukle('x', MODEL).ok, false);
  assert.equal(O.ortakYukle(null, MODEL).ok, false);
  assert.equal(O.ortakYukle({}, MODEL).ok, false);
});

test('ortak eşyalar localStorage benzeri depoya YAZILMAZ', () => {
  const kayitlar = {};
  const depo = { getItem: function (k) { return k in kayitlar ? kayitlar[k] : null; }, setItem: function (k, v) { kayitlar[k] = v; }, removeItem: function (k) { delete kayitlar[k]; } };
  const O = yeniOgret(depo);
  O.ortakYukle([ortakEsya(O, 'o1', 'Kutu', 'kagit', 1)], MODEL);
  assert.deepEqual(Object.keys(kayitlar), []);
  O.ornekEkle('Kendi eşyam', 'cam', vektor(8));
  assert.ok(!JSON.stringify(kayitlar).includes('Kutu'));
});

test('app.js ogretilenTahmin: ortak eşleşmede kaynak "ogretilen" kalır, urun.ortak:true eklenir', () => {
  const T = A._test;
  const m = T.tahminHazirla([{ className: 'water bottle', probability: 0.6 }], 0.5, globalThis.ATIK_ETIKETLERI);
  const y = T.ogretilenTahmin(m, { id: 'e1', ad: 'Cam kavanoz', kategori: 'cam', benzerlik: 0.9 });
  assert.deepEqual(Object.keys(y.urun).sort(), ['ad', 'benzerlik', 'id', 'kategori']);
  assert.equal(y.kaynak, 'ogretilen');
  const o = T.ogretilenTahmin(m, { id: 'o1', ad: 'Süt kutusu', kategori: 'kagit', benzerlik: 0.9, kaynak: 'ortak' });
  assert.equal(o.kaynak, 'ogretilen');
  assert.equal(o.urun.ortak, true);
  assert.equal(o.etiket, 'Süt kutusu');
  assert.deepEqual(Object.keys(o).sort(), ['etiket', 'guven', 'ilk3', 'karisik', 'kategori', 'kaynak', 'urun']);
});

// ======================================================================
// 3. senkron.js (sahte fetch)
// ======================================================================
function sahteDepo() {
  const k = {};
  return { getItem: function (a) { return a in k ? k[a] : null; }, setItem: function (a, v) { k[a] = String(v); }, removeItem: function (a) { delete k[a]; }, _k: k };
}
function yanit(govde, http) {
  return { status: http || 200, json: async function () { if (govde === undefined) { throw new Error('json yok'); } return govde; } };
}

// Sahte sunucu: sözleşme 10.3'e göre yanıt verir. İstekleri kaydeder.
function sahteSunucu(ayar) {
  const s = Object.assign({
    surum: 0, model: MODEL, onayli: [], istekler: [], bekleyen: {}, durumlar: {}, kapali: false, postYaniti: null, sayac: 0
  }, ayar || {});
  s.fetch = async function (url, sec) {
    s.istekler.push({ url: url, yontem: sec.method, govde: sec.body ? JSON.parse(sec.body) : null, basliklar: sec.headers });
    if (s.kapali) { throw new TypeError('Failed to fetch'); }
    const u = new URL(url, 'http://yerel.test');
    if (u.pathname === '/api/esyalar' && sec.method === 'GET') {
      const n = Number(u.searchParams.get('surum'));
      if (n === s.surum) { return yanit({ ok: true, surum: s.surum, degisti: false }); }
      return yanit({ ok: true, surum: s.surum, degisti: true, model: s.onayli.length ? s.model : null, esyalar: s.onayli });
    }
    if (u.pathname === '/api/esyalar' && sec.method === 'POST') {
      if (s.postYaniti) { return yanit(s.postYaniti.govde, s.postYaniti.http); }
      const g = JSON.parse(sec.body);
      s.sayac += 1;
      const id = 'sunucu' + s.sayac;
      s.bekleyen[id] = g;
      s.durumlar[id] = 'bekliyor';
      return yanit({ ok: true, id: id, durum: 'bekliyor' });
    }
    if (u.pathname === '/api/durum') {
      const id = u.searchParams.get('id');
      return yanit({ ok: true, durum: s.durumlar[id] || 'yok' });
    }
    return yanit({ ok: false, hata: 'yok', mesaj: 'Bulunamadı.' }, 404);
  };
  return s;
}

function kur(sunucu, ek) {
  const olaylar = [];
  const pencere = new EventTarget();
  const O = yeniOgret();
  const sec = Object.assign({
    fetch: sunucu.fetch, depo: sahteDepo(), ogret: O, kurallar: AdKurallari, pencere: pencere,
    belge: { hidden: false }, konum: { protocol: 'https:' }, taban: '',
    zamanlayici: { setTimeout: function () { return 0; }, clearTimeout: function () {} },
    bildir: function (ad, d) { olaylar.push([ad, d]); }
  }, ek || {});
  const Z = S0.olustur(sec);
  const yay = function (ad, detail) { pencere.dispatchEvent(new CustomEvent(ad, { detail: detail })); };
  return { Z: Z, O: O, sec: sec, olaylar: olaylar, yay: yay, depo: sec.depo };
}

// Öğrenci bir eşya öğretir: örnekleri ekler ve app.js'in gönderdiği olayları taklit eder.
function ogretTaklit(k, ad, kategori, tohumNo, adet) {
  k.yay('atik:ogret', { asama: 'cekiliyor', yapilan: 0, hedef: adet || 4, urun: null, hata: null, mesaj: '' });
  const vek = [];
  for (let i = 0; i < (adet || 4); i++) { vek.push(vektor(tohumNo, i + 1)); }
  const s = k.O.ornekEkleCoklu(ad, kategori, vek);
  assert.ok(s.ok, JSON.stringify(s));
  k.yay('atik:ogret', { asama: 'bitti', yapilan: vek.length, hedef: vek.length, urun: s.urun, hata: null, mesaj: '' });
  return s.urun;
}

const bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms || 5); }); };

test('yoklama: ilk istek surum=0, sürüm değişince ortak yüklenir, aynı sürümde degisti:false', async () => {
  const O0b = yeniOgret();
  const sunucu = sahteSunucu({ surum: 3, onayli: [ortakEsya(O0b, 'o1', 'Süt kutusu', 'kagit', 1), ortakEsya(O0b, 'o2', 'Pet şişe', 'plastik', 2)] });
  const k = kur(sunucu);
  const s = await k.Z.baslat();
  assert.equal(s.ok, true);
  assert.equal(sunucu.istekler[0].url, '/api/esyalar?surum=0');
  assert.equal(sunucu.istekler[0].yontem, 'GET');
  assert.equal(k.O.ortakListe().length, 2);
  assert.equal(k.Z.durum().durum, 'bagli');
  assert.equal(k.Z.durum().surum, 3);
  assert.equal(k.Z.durum().ortakSayisi, 2);
  await k.Z.yokla();
  assert.equal(sunucu.istekler[1].url, '/api/esyalar?surum=3');
  assert.equal(k.O.ortakListe().length, 2);
  // sunucuda sürüm artar, eşyalar değişir
  sunucu.surum = 4; sunucu.onayli = [ortakEsya(O0b, 'o1', 'Süt kutusu', 'kagit', 1)];
  await k.Z.yokla();
  assert.equal(k.O.ortakListe().length, 1);
  assert.equal(k.Z.durum().surum, 4);
  // atik:senkron olayı geldi
  assert.ok(k.olaylar.some(function (o) { return o[0] === 'atik:senkron' && o[1].durum === 'bagli'; }));
});

test('yoklama: sunucu sıfırlandıysa (sürüm geriye gitti) baştan alınır', async () => {
  const O0b = yeniOgret();
  const sunucu = sahteSunucu({ surum: 5, onayli: [ortakEsya(O0b, 'o1', 'Kutu', 'kagit', 1)] });
  const k = kur(sunucu);
  await k.Z.baslat();
  assert.equal(k.O.ortakListe().length, 1);
  sunucu.surum = 1; sunucu.onayli = [ortakEsya(O0b, 'o9', 'Yeni kutu', 'cam', 9)];
  // sahte sunucu: istemcinin 5'i sunucunun 1'inden büyük -> "değişmedi" demez, ama gerçek sunucu diyebilir
  const asil = sunucu.fetch;
  sunucu.fetch = async function (url, sec) {
    const u = new URL(url, 'http://x.test');
    if (u.pathname === '/api/esyalar' && sec.method === 'GET' && Number(u.searchParams.get('surum')) >= sunucu.surum && u.searchParams.get('surum') !== '0') {
      sunucu.istekler.push({ url: url, yontem: 'GET' });
      return yanit({ ok: true, surum: sunucu.surum, degisti: false });
    }
    return asil(url, sec);
  };
  await k.Z.yokla();
  assert.deepEqual(k.O.ortakListe().map(function (e) { return e.id; }), ['o9']);
  assert.equal(k.Z.durum().surum, 1);
});

test('sunucuya ulaşılamıyor (fetch hatası): sayfa bozulmaz, "Ortak kayıt kullanılamıyor" bildirilir; sonra toparlanır', async () => {
  const O0b = yeniOgret();
  const sunucu = sahteSunucu({ surum: 1, onayli: [ortakEsya(O0b, 'o1', 'Kutu', 'kagit', 1)], kapali: true });
  const k = kur(sunucu);
  const s = await k.Z.baslat();
  assert.equal(s.ok, false);
  assert.equal(k.Z.durum().durum, 'ulasilamiyor');
  assert.match(k.Z.durum().mesaj, /Ortak kayıt kullanılamıyor/);
  assert.equal(k.O.ortakListe().length, 0);
  // yerel öğretme sürer ve istisna yok
  const urun = ogretTaklit(k, 'Kalem kutusu', 'kagit', 11);
  assert.ok(urun.id);
  assert.equal(k.Z.durumlar()[urun.id].durum, 'gonderilmedi');
  assert.equal(k.O.liste().length, 1);
  // sunucu geri gelir: ortak yüklenir ve bekleyen gönderim yapılır
  sunucu.kapali = false;
  const s2 = await k.Z.yokla();
  assert.equal(s2.ok, true);
  assert.equal(k.Z.durum().durum, 'bagli');
  assert.equal(k.O.ortakListe().length, 1);
  assert.equal(k.Z.durumlar()[urun.id].durum, 'bekliyor');
});

test('sunucu bizim API\'miz değil (HTML 404 / JSON olmayan yanıt / python http.server): ulasilamiyor, istisna yok', async () => {
  for (const fetchIslev of [
    async function () { return { status: 404, json: async function () { throw new SyntaxError('Unexpected token <'); } }; },
    async function () { return { status: 200, json: async function () { return { baska: 1 }; } }; },
    async function () { return { status: 501, json: async function () { return 'metin'; } }; },
    async function () { throw new DOMException('abort', 'AbortError'); }
  ]) {
    const k = kur({ fetch: fetchIslev });
    const s = await k.Z.baslat();
    assert.equal(s.ok, false);
    assert.equal(k.Z.durum().durum, 'ulasilamiyor');
    assert.equal(k.O.ortakListe().length, 0);
  }
});

test('yerel dosya (file:) ya da fetch yok: hiç istek atılmaz, "Ortak kayıt kullanılamıyor"', async () => {
  const sunucu = sahteSunucu({ surum: 1 });
  const k = kur(sunucu, { konum: { protocol: 'file:' } });
  const s = await k.Z.baslat();
  assert.equal(s.ok, false);
  assert.equal(sunucu.istekler.length, 0);
  assert.equal(k.Z.durum().durum, 'ulasilamiyor');
  assert.match(k.Z.durum().mesaj, /Ortak kayıt kullanılamıyor/);
  ogretTaklit(k, 'Kalem kutusu', 'kagit', 11);
  assert.equal(sunucu.istekler.length, 0);
  const k2 = kur(sunucu, { fetch: null });
  assert.equal((await k2.Z.baslat()).ok, false);
  assert.equal(k2.Z.durum().durum, 'ulasilamiyor');
});

test('gönderim: POST gövdesi sözleşme 10.3 biçiminde (istemci, ad, kategori, model, q8 vektörler); fotoğraf yok', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  const k = kur(sunucu);
  await k.Z.baslat();
  const urun = ogretTaklit(k, '  Cam   kavanoz ', 'cam', 21, 5);
  await bekle();
  const post = sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; });
  assert.equal(post.length, 1);
  assert.equal(post[0].url, '/api/esyalar');
  const g = post[0].govde;
  assert.deepEqual(Object.keys(g).sort(), ['ad', 'istemci', 'kategori', 'model', 'v']);
  assert.match(g.istemci, /^[A-Za-z0-9_-]{16,40}$/);
  assert.equal(g.ad, 'Cam kavanoz');          // kurallar tarafından kırpılmış ad
  assert.equal(g.kategori, 'cam');
  assert.deepEqual(g.model, MODEL);
  assert.equal(g.v.length, 5);
  g.v.forEach(function (q) { assert.equal(k.O.q8Coz(q).length, BOYUT); });
  assert.equal(post[0].basliklar['Content-Type'], 'application/json');
  assert.equal(k.Z.durumlar()[urun.id].durum, 'bekliyor');
  assert.equal(k.Z.durumlar()[urun.id].etiket, 'Eğitmen onayı bekleniyor');
  // gönderilen vektör, yerel vektöre çok benzer (kuantizasyon kaybı küçük)
  const yerel = k.O.disaAktar().urunler[0].vektorler[0];
  assert.ok(kosinus(yerel, k.O.q8Coz(g.v[0])) > 0.99);
});

test('gönderim: yeni örnekler eklenince yalnızca YENİ vektörler gönderilir; içe aktarılan eski örnekler gönderilmez', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  const k = kur(sunucu);
  // önceden var olan (ör. içe aktarılmış) eşya: 3 örnek, hiç gönderilmemiş
  k.O.ornekEkleCoklu('Defter', 'kagit', [vektor(31, 1), vektor(31, 2), vektor(31, 3)]);
  await k.Z.baslat();
  assert.equal(sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; }).length, 0, 'otomatik gönderim yok');
  assert.deepEqual(k.Z.durumlar(), {});
  const id = k.O.liste()[0].id;
  // aynı eşyaya 2 örnek daha öğret
  k.yay('atik:ogret', { asama: 'cekiliyor', yapilan: 0, hedef: 2 });
  const s = k.O.ornekEkleCoklu('Defter', 'kagit', [vektor(31, 4), vektor(31, 5)]);
  k.yay('atik:ogret', { asama: 'bitti', yapilan: 2, hedef: 2, urun: s.urun });
  await bekle();
  const post = sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; });
  assert.equal(post.length, 1);
  assert.equal(post[0].govde.v.length, 2, 'yalnızca 2 yeni örnek');
  assert.equal(k.Z._test.kayit()[id].gonderilen, 5);
  // bir kez daha 3 örnek: yalnızca onlar
  k.yay('atik:ogret', { asama: 'cekiliyor', yapilan: 0, hedef: 3 });
  const s2 = k.O.ornekEkleCoklu('Defter', 'kagit', [vektor(31, 6), vektor(31, 7), vektor(31, 8)]);
  k.yay('atik:ogret', { asama: 'bitti', yapilan: 3, hedef: 3, urun: s2.urun });
  await bekle();
  const post2 = sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; });
  assert.equal(post2.length, 2);
  assert.equal(post2[1].govde.v.length, 3);
});

test('gönderim: arka plan örneği ve kural dışı ad ASLA gönderilmez', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  const k = kur(sunucu);
  await k.Z.baslat();
  // arka plan
  k.yay('atik:ogret', { asama: 'cekiliyor', yapilan: 0, hedef: 3 });
  const a = k.O.ornekEkleCoklu('Arka plan', 'arkaplan', [vektor(41, 1), vektor(41, 2)]);
  k.yay('atik:ogret', { asama: 'bitti', yapilan: 2, hedef: 2, urun: a.urun });
  // kural dışı adlar (UI engellemese bile senkron son kapı): alkol, küfür, telefon
  for (const [ad, kat] of [['Bira şişesi', 'cam'], ['Şarap kadehi', 'cam'], ['0532 123 45 67', 'diger'], ['x@y.com', 'diger']]) {
    ogretTaklit(k, ad, kat, 42 + ad.length, 3);
  }
  await bekle();
  assert.equal(sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; }).length, 0);
  Object.values(k.Z.durumlar()).forEach(function (d) { assert.equal(d.durum, 'uygunsuz'); });
});

test('gönderim: kural dosyası yoksa hiçbir şey gönderilmez ve ortak eşya alınmaz (güvenli taraf)', async () => {
  const O0b = yeniOgret();
  const sunucu = sahteSunucu({ surum: 2, onayli: [ortakEsya(O0b, 'o1', 'Kutu', 'kagit', 1)] });
  const k = kur(sunucu, { kurallar: null });
  await k.Z.baslat();
  assert.equal(k.O.ortakListe().length, 0);
  ogretTaklit(k, 'Cam kavanoz', 'cam', 51);
  await bekle();
  assert.equal(sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; }).length, 0);
});

test('ortak havuzdan gelen uygunsuz (alkol vb.) adlar yüklenmez ve ekranda gösterilmez', async () => {
  const O0b = yeniOgret();
  const sunucu = sahteSunucu({
    surum: 1,
    onayli: [ortakEsya(O0b, 'o1', 'Süt kutusu', 'kagit', 1), ortakEsya(O0b, 'o2', 'Bira şişesi', 'cam', 2),
      ortakEsya(O0b, 'o3', 'Şarap bardağı', 'cam', 3), ortakEsya(O0b, 'o4', 'Ali 05321234567', 'diger', 4)]
  });
  const k = kur(sunucu);
  await k.Z.baslat();
  assert.deepEqual(k.O.ortakListe().map(function (e) { return e.ad; }), ['Süt kutusu']);
  assert.equal(k.O.tani(vektor(2, 3)), null);
  // adGoster: dışarıdan gelen (ör. içe aktarılan) adları gizler
  assert.deepEqual(k.Z.adGoster('Bira şişesi'), { gizli: true, ad: 'Uygun olmayan ad' });
  assert.equal(k.Z.adGoster('b1ra').gizli, true);
  assert.equal(k.Z.adGoster('Cam kavanoz').gizli, false);
  assert.equal(k.Z.adGoster('Cam kavanoz').ad, 'Cam kavanoz');
  assert.equal(k.Z.adGoster(null).gizli, false);
});

test('durum izleme: bekliyor -> onayli / reddedildi; onaylı eşya ortak havuzda görününce kendi eşyası öncelikli kalır', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  const k = kur(sunucu);
  await k.Z.baslat();
  const u1 = ogretTaklit(k, 'Cam kavanoz', 'cam', 61);
  const u2 = ogretTaklit(k, 'Plastik kap', 'plastik', 62);
  await bekle();
  assert.equal(k.Z.durumlar()[u1.id].durum, 'bekliyor');
  const idler = Object.values(k.Z._test.kayit()).map(function (x) { return x.sunucuId; });
  sunucu.durumlar[idler[0]] = 'onayli';
  sunucu.durumlar[idler[1]] = 'reddedildi';
  await k.Z.yokla();
  assert.equal(k.Z.durumlar()[u1.id].etiket, 'Herkese açıldı');
  assert.equal(k.Z.durumlar()[u2.id].etiket, 'Reddedildi');
  // durum sorguları kodlanmış kimlikle yapıldı
  assert.ok(sunucu.istekler.some(function (i) { return /^\/api\/durum\?id=sunucu\d$/.test(i.url); }));
  // reddedilene artık sorulmaz; onaylıya yalnızca sürüm değişince sorulur
  const sayi = sunucu.istekler.length;
  await k.Z.yokla();
  assert.equal(sunucu.istekler.slice(sayi).filter(function (i) { return i.url.indexOf('/api/durum') === 0; }).length, 0);
  // eğitmen sonradan onaylıyı kaldırır: sürüm artınca "yok" olur
  sunucu.surum = 9; sunucu.durumlar[idler[0]] = 'yok';
  await k.Z.yokla();
  assert.equal(k.Z.durumlar()[u1.id].durum, 'yok');
  // eşya yerelde silinince kayıt temizlenir
  k.O.sil(u1.id);
  k.yay('atik:esyalar', { esyalar: k.O.liste() });
  assert.equal(k.Z.durumlar()[u1.id], undefined);
});

test('gönderim hata kodları: 400 kalıcı, 429 beklemeli, 409 dolu; ağ hatasında kuyrukta kalır', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  let t = 1000;
  const k = kur(sunucu, { simdi: function () { return t; } });
  await k.Z.baslat();

  sunucu.postYaniti = { http: 400, govde: { ok: false, hata: 'yasakli', mesaj: 'Uygun değil.' } };
  const u1 = ogretTaklit(k, 'Kalem', 'diger', 71);
  await bekle();
  assert.equal(k.Z.durumlar()[u1.id].durum, 'uygunsuz');
  const n400 = sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; }).length;
  await k.Z.yokla();
  assert.equal(sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; }).length, n400, '400 sonrası tekrar denenmez');

  sunucu.postYaniti = { http: 429, govde: { ok: false, hata: 'cok-sik', mesaj: 'Biraz bekle.' } };
  const u2 = ogretTaklit(k, 'Silgi', 'diger', 72);
  await bekle();
  assert.equal(k.Z.durumlar()[u2.id].durum, 'gonderilmedi');
  let post = sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; }).length;
  await k.Z.yokla();                                   // süre dolmadı: tekrar denenmez
  assert.equal(sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; }).length, post);
  sunucu.postYaniti = null; t += 70000;                // süre doldu ve sunucu düzeldi
  await k.Z.yokla();
  assert.equal(k.Z.durumlar()[u2.id].durum, 'bekliyor');

  sunucu.postYaniti = { http: 409, govde: { ok: false, hata: 'dolu', mesaj: 'Dolu.' } };
  const u3 = ogretTaklit(k, 'Cetvel', 'plastik', 73);
  await bekle();
  assert.equal(k.Z.durumlar()[u3.id].durum, 'dolu');
  assert.equal(k.Z.durumlar()[u3.id].etiket, 'Ortak havuz şu an dolu');
  sunucu.postYaniti = null; t += BEKLEME_DOLU();
  await k.Z.yokla();
  assert.equal(k.Z.durumlar()[u3.id].durum, 'bekliyor');
});
function BEKLEME_DOLU() { return 5 * 60000 + 1; }

test('409 "reddedilmis" (sunucunun gerçek kodu): "Reddedildi" rozeti kalır, yeniden denenmez, yeni örnek gelse de gönderilmez', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  let t = 1000;
  const k = kur(sunucu, { simdi: function () { return t; } });
  await k.Z.baslat();
  sunucu.postYaniti = { http: 409, govde: { ok: false, hata: 'reddedilmis', mesaj: 'Bu eşya eğitmen tarafından uygun bulunmadı. Farklı bir ad dene.' } };
  const u = ogretTaklit(k, 'Kavanoz', 'cam', 81);
  await bekle();
  assert.equal(k.Z.durumlar()[u.id].durum, 'reddedildi');
  assert.equal(k.Z.durumlar()[u.id].etiket, 'Reddedildi');
  const post = function () { return sunucu.istekler.filter(function (i) { return i.yontem === 'POST'; }).length; };
  const n = post();
  t += BEKLEME_DOLU() * 2;
  await k.Z.yokla();
  assert.equal(post(), n, 'süre dolsa da yeniden denenmez');
  ogretTaklit(k, 'Kavanoz', 'cam', 82);               // aynı eşyaya yeni örnekler
  await bekle();
  await k.Z.yokla();
  assert.equal(post(), n, 'yeni örnekler reddedilen eşya için gönderilmez');
  assert.equal(k.Z.durumlar()[u.id].durum, 'reddedildi');
  // diğer 409 kodları (havuz dolu vb.) eskisi gibi "dolu" olup yeniden denenir
  sunucu.postYaniti = { http: 409, govde: { ok: false, hata: 'onayli-dolu', mesaj: 'Dolu.' } };
  const u2 = ogretTaklit(k, 'Bardak', 'cam', 83);
  await bekle();
  assert.equal(k.Z.durumlar()[u2.id].durum, 'dolu');
  // model uyuşmazlığı ayrı bir mesaj gösterir, "dolu" değil; süre dolunca yeniden denenir
  sunucu.postYaniti = { http: 409, govde: { ok: false, hata: 'model-uyumsuz', mesaj: 'Başka model.' } };
  const u3 = ogretTaklit(k, 'Tabak', 'cam', 84);
  await bekle();
  assert.equal(k.Z.durumlar()[u3.id].durum, 'uyumsuz');
  assert.match(k.Z.durumlar()[u3.id].etiket, /uyumsuz/);
  assert.notEqual(k.Z.durumlar()[u3.id].etiket, k.Z.durumlar()[u2.id].etiket);
  sunucu.postYaniti = null; t += BEKLEME_DOLU() * 2;
  await k.Z.yokla();
  assert.equal(k.Z.durumlar()[u3.id].durum, 'bekliyor');
});

test('istemci kimliği ve gönderim kayıtları depoda kalıcıdır; bozuk kayıt sessizce yok sayılır', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  const depo = sahteDepo();
  const k = kur(sunucu, { depo: depo });
  await k.Z.baslat();
  const kimlik = k.Z._test.istemci();
  assert.match(kimlik, /^[A-Za-z0-9_-]{16,40}$/);
  ogretTaklit(k, 'Cam kavanoz', 'cam', 81);
  await bekle();
  const kayit = JSON.parse(depo.getItem(S0.SABITLER.KAYIT_ANAHTARI));
  assert.equal(kayit.istemci, kimlik);
  assert.equal(Object.keys(kayit.kayit).length, 1);
  assert.ok(!JSON.stringify(kayit).includes('Cam kavanoz'), 'depoda ad ya da vektör yok');
  // yeni örnek (sayfa yenilendi): aynı kimlik
  const k2 = kur(sahteSunucu({ surum: 0 }), { depo: depo });
  await k2.Z.baslat();
  assert.equal(k2.Z._test.istemci(), kimlik);
  // bozuk depo
  for (const bozuk of ['{', 'null', '[]', '{"istemci":5,"kayit":{"a b":{"durum":"onayli"},"ok1":{"durum":"hile","gonderilen":-5}}}']) {
    const d2 = sahteDepo(); d2.setItem(S0.SABITLER.KAYIT_ANAHTARI, bozuk);
    const k3 = kur(sahteSunucu({ surum: 0 }), { depo: d2 });
    await k3.Z.baslat();
    assert.match(k3.Z._test.istemci(), /^[A-Za-z0-9_-]{16,40}$/);
  }
  // depo erişilemiyor
  const kd = kur(sahteSunucu({ surum: 0 }), { depo: { getItem: function () { throw new Error('x'); }, setItem: function () { throw new Error('x'); } } });
  assert.equal((await kd.Z.baslat()).ok, true);
});

test('zamanlama: sekme gizliyken yoklama zamanlayıcısı kurulmaz, görünür olunca hemen yoklar', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  const kurulan = [];
  const belge = new EventTarget(); belge.hidden = false;
  const k = kur(sunucu, {
    belge: belge,
    zamanlayici: { setTimeout: function (f, ms) { kurulan.push(ms); return kurulan.length; }, clearTimeout: function () {} }
  });
  await k.Z.baslat();
  await bekle();
  assert.ok(kurulan.indexOf(10000) !== -1, 'görünürken 10 sn sonrasına planlanır');
  belge.hidden = true;
  const once = sunucu.istekler.length;
  belge.dispatchEvent(new Event('visibilitychange'));
  await bekle();
  assert.equal(sunucu.istekler.length, once, 'gizliyken istek yok');
  belge.hidden = false;
  belge.dispatchEvent(new Event('visibilitychange'));
  await bekle(20);
  assert.ok(sunucu.istekler.length > once, 'görünür olunca yoklar');
  // sunucu yokken geri çekilme: 20 sn, 40 sn, en çok 60 sn
  const sunucu2 = sahteSunucu({ surum: 0, kapali: true });
  const kurulan2 = [];
  const k2 = kur(sunucu2, { zamanlayici: { setTimeout: function (f, ms) { kurulan2.push(ms); return 1; }, clearTimeout: function () {} } });
  await k2.Z.baslat(); await bekle();
  assert.equal(kurulan2[kurulan2.length - 1], 20000);
  await k2.Z.yokla(); k2.Z._test.planla();
  assert.equal(kurulan2[kurulan2.length - 1], 40000);
  await k2.Z.yokla(); await k2.Z.yokla(); k2.Z._test.planla();
  assert.equal(kurulan2[kurulan2.length - 1], 60000);
});

test('durdur: zamanlayıcı kapanır, olay dinleyicisi çökmez; eşzamanlı yokla tek istek yapar', async () => {
  const sunucu = sahteSunucu({ surum: 0 });
  const k = kur(sunucu);
  await k.Z.baslat();
  const once = sunucu.istekler.length;
  await Promise.all([k.Z.yokla(), k.Z.yokla(), k.Z.yokla()]);
  assert.equal(sunucu.istekler.length - once, 1, 'eşzamanlı yoklamalar birleşir');
  k.Z.durdur();
  assert.equal(k.Z.durum().durum, 'durdu');
  assert.doesNotThrow(function () { k.yay('atik:ogret', { asama: 'bitti', urun: null }); k.yay('atik:ogret', null); k.yay('atik:esyalar', {}); });
});

test('hiçbir yöntem istisna fırlatmaz (bozuk girdiler)', async () => {
  const k = kur(sahteSunucu({ surum: 0 }));
  await k.Z.baslat();
  for (const u of [null, undefined, 5, 'x', {}, { id: '../x', kategori: 'cam' }, { id: 'a', kategori: 'arkaplan' }, { id: 'zz', kategori: 'cam', ad: 'x' }]) {
    assert.doesNotThrow(function () { k.yay('atik:ogret', { asama: 'bitti', urun: u }); });
  }
  await bekle();
  assert.ok(S0.olustur({}).durum());
  assert.equal(S0.adKontrol('Bira', 'cam').ok, false); // varsayılan örnekte kurallar globalde yok (Node)
  assert.equal(typeof S0.adGoster('x').ad, 'string');
  assert.equal(S0.durum().durum, 'baglaniyor'); // varsayılan örnek Node'da başlamaz
});

test('ad kuralları: öğrenciye gösterilen mesajlar yasaklı sözcüğü yansıtmaz; alkol adları reddedilir', () => {
  for (const ad of ['Bira şişesi', 'Şarap kadehi', 'Votka', 'Rakı şişesi', 'wine bottle', 'B i r a', 'bır@', 'Beer can', 'Alkol', 'Viski bardağı']) {
    const r = AdKurallari.kontrol(ad, 'cam');
    assert.equal(r.ok, false, ad);
    assert.equal(r.hata, 'yasakli', ad);
    assert.ok(!r.mesaj.toLocaleLowerCase('tr').includes(ad.toLocaleLowerCase('tr')), 'mesaj adı yansıtmamalı: ' + ad);
    assert.ok(!/alkol|bira|sarap|şarap|votka|raki|rakı|viski|wine|beer/i.test(r.mesaj), 'mesajda alkol sözcüğü olmamalı: ' + ad);
  }
  assert.equal(AdKurallari.kontrol('Cam kavanoz', 'cam').ok, true);
  assert.equal(AdKurallari.kontrol('Süt kutusu', 'kagit').ok, true);
});
