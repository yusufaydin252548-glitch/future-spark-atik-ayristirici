// Future Spark - ogret.js saf mantık testleri (Node). Çalıştır: node --test site/_dev/ogret-test.js
// DOM, kamera ve model yok: vektörler elle/rastgele üretilir. Eşikler gerçek nesnelerle AYARLANMADI;
// buradaki testler yalnızca mekaniği (kosinüs, eşik, fark, sınırlar, doğrulama, depolama) sınar.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

require(path.join(__dirname, '..', 'ogret.js'));
const Global = globalThis.AtikOgret;
const S = Global.SABITLER;
const MODEL = { version: 2, alpha: 1 };

// ---- yardımcılar -------------------------------------------------------
function rng(tohum) { // küçük, tekrarlanabilir rastgele sayı üreteci (mulberry32)
  let a = tohum >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Negatif olmayan "embedding benzeri" vektör (ReLU sonrası ortalama gibi).
function rastgele(tohum, boyut = 1280) {
  const r = rng(tohum);
  const v = new Array(boyut);
  for (let i = 0; i < boyut; i++) { v[i] = r() < 0.3 ? 0 : r() * 2; }
  return v;
}
function gurultu(v, tohum, oran) { // v'ye göreli gürültü ekler
  const r = rng(tohum);
  return v.map((x) => Math.max(0, x + (r() - 0.5) * 2 * oran));
}
function yeni(sec) {
  const depo = (sec && 'depo' in sec) ? sec.depo : null;
  const olaylar = [];
  const o = Global.olustur({ depo: depo, bildir: (ad, d) => olaylar.push({ ad, d }) });
  o.modelAyarla(MODEL);
  o._olaylar = olaylar;
  return o;
}
class SahteDepo {
  constructor(sinir) { this.m = new Map(); this.sinir = sinir || Infinity; this.yazma = 0; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    this.yazma++;
    if (this.sinir !== Infinity && String(v).length > this.sinir) {
      const e = new Error('kota'); e.name = 'QuotaExceededError'; e.code = 22; throw e;
    }
    this.m.set(k, String(v));
  }
  removeItem(k) { this.m.delete(k); }
}
const norm = (f) => Math.sqrt(Array.from(f).reduce((t, x) => t + x * x, 0));

// ---- sabitler ----------------------------------------------------------
test('sabitler sözleşmeyle uyumlu', () => {
  assert.equal(S.MAKS_ESYA, 30);
  assert.equal(S.MAKS_ORNEK, 60);
  assert.equal(S.AD_MIN, 1);
  assert.equal(S.AD_MAX, 30);
  assert.equal(S.VARSAYILAN_CEKIM, 20);
  assert.equal(S.OGRETILEN_ESIK, 0.45);
  assert.equal(S.HAM_OGRETILEN_ESIK, 0.80);
  assert.equal(S.ARKAPLAN_ESIK, 0.55);
  assert.equal(S.FARK_ESIGI, 0.05);
  assert.equal(S.HAM_FARK_ESIGI, 0.03);
  assert.equal(S.DEPO_ANAHTARI, 'futurespark.esyalar.v1');
  assert.deepEqual(S.KATEGORILER, ['plastik', 'kagit', 'cam', 'diger']);
  assert.throws(() => { 'use strict'; S.MAKS_ESYA = 99; });
});

// ---- ad doğrulama ------------------------------------------------------
test('ad: kırpma, tek boşluk, düz metin', () => {
  const t = Global._test.adTemizle;
  assert.equal(t('  Cam   kavanoz  ').ad, 'Cam kavanoz');
  assert.equal(t('a\tb\nc').ad, 'a b c');
  assert.equal(t('x\u0000y​z‮q').ad, 'x y z q');
  assert.equal(t('Süt kutusu şişe ığü').ad, 'Süt kutusu şişe ığü');
  // HTML metin olarak kalır (arayüz textContent kullanır), yorumlanmaz ya da silinmez
  assert.equal(t('<b>x</b>').ad, '<b>x</b>');
  assert.equal(t('<img src=x onerror=a()>').ad, '<img src=x onerror=a()>');
});

test('ad: uzunluk 1-30 (kod noktası), geçersiz türler', () => {
  const t = Global._test.adTemizle;
  assert.equal(t('a'.repeat(30)).ok, true);
  assert.equal(t('a'.repeat(31)).ok, false);
  assert.equal(t('😀'.repeat(30)).ok, true);   // emoji tek karakter sayılır
  assert.equal(t('😀'.repeat(31)).ok, false);
  for (const v of ['', '   ', '​​', null, undefined, 5, {}, [], true, Symbol('x')]) {
    const r = t(v);
    assert.equal(r.ok, false, String(typeof v));
    assert.equal(r.hata, 'ad-gecersiz');
  }
  assert.equal(t('\uD800abc').ok, false); // eşleşmemiş vekil karakter
});

// ---- vektör doğrulama --------------------------------------------------
test('vektör: L2 normalize edilir, girdi değişmez', () => {
  const g = [3, 4, 0, 0, 0];
  const kopya = g.slice();
  const r = Global._test.vektorHazirla(g);
  assert.equal(r.ok, true);
  assert.ok(r.v instanceof Float32Array);
  assert.ok(Math.abs(norm(r.v) - 1) < 1e-6);
  assert.ok(Math.abs(r.v[0] - 0.6) < 1e-6 && Math.abs(r.v[1] - 0.8) < 1e-6);
  assert.deepEqual(g, kopya);
  // çok büyük ve çok küçük değerlerde de birim uzunluk (taşma/yutma yok)
  for (const olcek of [1e-30, 1e-6, 1, 1e3, 4e5]) {
    const v = Global._test.vektorHazirla(rastgele(1, 64).map((x) => x * olcek));
    assert.ok(v.ok, 'ölçek ' + olcek);
    assert.ok(Math.abs(norm(v.v) - 1) < 1e-5, 'ölçek ' + olcek);
  }
});

test('vektör: Float32Array / Float64Array kabul, geçersizler reddedilir', () => {
  const t = Global._test.vektorHazirla;
  assert.equal(t(new Float32Array([1, 2, 3, 4])).ok, true);
  assert.equal(t(new Float64Array([1, 2, 3, 4])).ok, true);
  const kotu = [
    null, undefined, 5, 'abcd', {}, { length: 4 }, [], [1, 2, 3], // çok kısa
    [1, 2, 3, NaN], [1, 2, 3, Infinity], [1, 2, -Infinity, 4], ['1', 2, 3, 4], [1, null, 3, 4],
    [1, 2, 3, undefined], [1, 2, 3, {}], [1, 2, 3, true], [1, 2, 3, 1e7], [0, 0, 0, 0],
    new Array(5), // delikli dizi
    new Array(S.VEKTOR_MAKS_BOYUT + 1).fill(1), new DataView(new ArrayBuffer(16)), new BigInt64Array(8)
  ];
  kotu.forEach((v, i) => {
    const r = t(v);
    assert.equal(r.ok, false, 'kötü #' + i);
    assert.equal(r.hata, 'vektor-gecersiz', 'kötü #' + i);
  });
  assert.equal(t(new Array(S.VEKTOR_MAKS_BOYUT).fill(1)).ok, true);
});

// ---- ekleme, çakışma, sınırlar -----------------------------------------
test('ornekEkle: yeni eşya, aynı ada örnek ekleme, dönen biçim', () => {
  const o = yeni();
  const r1 = o.ornekEkle('Cam kavanoz', 'cam', rastgele(1));
  assert.equal(r1.ok, true);
  assert.deepEqual(Object.keys(r1.urun).sort(), ['ad', 'id', 'kategori', 'ornek']);
  assert.equal(r1.urun.ornek, 1);
  assert.equal(r1.toplam, 1);
  const r2 = o.ornekEkle('  cam   KAVANOZ ', 'cam', rastgele(2)); // aynı ad (büyük/küçük, boşluk farkı)
  assert.equal(r2.ok, true);
  assert.equal(r2.urun.id, r1.urun.id);
  assert.equal(r2.urun.ornek, 2);
  assert.equal(r2.urun.ad, 'Cam kavanoz'); // ilk yazım korunur
  assert.equal(o.liste().length, 1);
  assert.deepEqual(o.liste()[0], { id: r1.urun.id, ad: 'Cam kavanoz', kategori: 'cam', ornek: 2 });
});

test('ornekEkle: Türkçe büyük/küçük harf (I/ı, İ/i) aynı ad sayılır', () => {
  const o = yeni();
  assert.equal(o.ornekEkle('IŞIK', 'diger', rastgele(1)).ok, true);
  const r = o.ornekEkle('ışık', 'diger', rastgele(2));
  assert.equal(r.ok, true);
  assert.equal(o.liste().length, 1);
});

test('aynı ad farklı kategori: ad-kategori-celisiyor, hiçbir şey eklenmez', () => {
  const o = yeni();
  o.ornekEkle('Kutu', 'kagit', rastgele(1));
  const r = o.ornekEkle('kutu', 'plastik', rastgele(2));
  assert.equal(r.ok, false);
  assert.equal(r.hata, 'ad-kategori-celisiyor');
  assert.match(r.mesaj, /Bu adla başka bir kutuda eşya var/);
  assert.equal(o.liste().length, 1);
  assert.equal(o.liste()[0].ornek, 1);
});

test('geçersiz kategori ve ad reddedilir', () => {
  const o = yeni();
  for (const k of ['metal', '', null, undefined, 5, 'PLASTIK', 'belirsiz', {}, ['cam']]) {
    const r = o.ornekEkle('x', k, rastgele(1));
    assert.equal(r.hata, 'kategori-gecersiz', String(k));
  }
  assert.equal(o.ornekEkle('', 'cam', rastgele(1)).hata, 'ad-gecersiz');
  assert.equal(o.ornekEkle('a'.repeat(31), 'cam', rastgele(1)).hata, 'ad-gecersiz');
  assert.equal(o.ornekEkle(null, 'cam', rastgele(1)).hata, 'ad-gecersiz');
  assert.equal(o.liste().length, 0);
});

test('en fazla 30 eşya, 31. reddedilir; mevcut eşyaya örnek eklenir', () => {
  const o = yeni();
  for (let i = 0; i < 30; i++) { assert.equal(o.ornekEkle('Eşya ' + i, 'diger', rastgele(i + 1)).ok, true, 'eşya ' + i); }
  const r = o.ornekEkle('Eşya 30', 'diger', rastgele(99));
  assert.equal(r.ok, false);
  assert.equal(r.hata, 'sinir-doldu');
  assert.equal(o.ornekEkle('Eşya 3', 'diger', rastgele(98)).ok, true);
  // arka plan 30 eşya sınırına dahil değildir, yine eklenebilir
  assert.equal(o.ornekEkle('Arka plan', 'arkaplan', rastgele(97)).ok, true);
  assert.equal(o.durum().esyaSayisi, 30);
  assert.equal(o.liste().length, 31);
});

test('eşya başına en fazla 60 örnek; toplu ekleme hepsi-ya-hiçbiri', () => {
  const o = yeni();
  const elli = []; for (let i = 0; i < 50; i++) { elli.push(rastgele(i + 1, 16)); }
  assert.equal(o.ornekEkleCoklu('Top', 'plastik', elli).ok, true);
  const on = []; for (let i = 0; i < 11; i++) { on.push(rastgele(i + 100, 16)); }
  const r = o.ornekEkleCoklu('Top', 'plastik', on); // 61 olur
  assert.equal(r.ok, false);
  assert.equal(r.hata, 'sinir-doldu');
  assert.equal(o.liste()[0].ornek, 50); // hiçbiri eklenmedi
  assert.equal(o.ornekEkleCoklu('Top', 'plastik', on.slice(0, 10)).ok, true);
  assert.equal(o.liste()[0].ornek, 60);
  const t = o.ornekEkle('top', 'plastik', rastgele(500, 16));
  assert.equal(t.hata, 'sinir-doldu');
  // onKontrol kalan kapasiteyi bildirir
  assert.equal(o.onKontrol('Top', 'plastik').hata, 'sinir-doldu');
  assert.equal(o.onKontrol('Yeni', 'cam').kalan, 60);
});

test('toplu ekleme: biri bozuksa hiçbiri eklenmez', () => {
  const o = yeni();
  const iyi = rastgele(1, 16);
  const r = o.ornekEkleCoklu('A', 'cam', [iyi, iyi, [1, 2, NaN, 4]]);
  assert.equal(r.ok, false);
  assert.equal(o.liste().length, 0);
  assert.equal(o.ornekEkleCoklu('A', 'cam', []).hata, 'vektor-gecersiz');
  assert.equal(o.ornekEkleCoklu('A', 'cam', 'x').hata, 'vektor-gecersiz');
  assert.equal(o.ornekEkleCoklu('A', 'cam', [iyi, rastgele(2, 20)]).hata, 'vektor-boyutu');
  assert.equal(o.liste().length, 0);
});

test('vektör boyutu tutarlılığı: ilk eklenenden farklı boyut reddedilir', () => {
  const o = yeni();
  assert.equal(o.ornekEkle('A', 'cam', rastgele(1, 32)).ok, true);
  assert.equal(o.ornekEkle('A', 'cam', rastgele(2, 33)).hata, 'vektor-boyutu');
  assert.equal(o.ornekEkle('B', 'diger', rastgele(3, 64)).hata, 'vektor-boyutu');
  assert.equal(o.liste().length, 1);
  assert.equal(o.liste()[0].ornek, 1);
  o.tumunuSil(); // boşalınca boyut serbest
  assert.equal(o.ornekEkle('B', 'diger', rastgele(3, 64)).ok, true);
});

test('ornekEkle: NaN/Infinity/yanlış tip vektörler reddedilir, durum bozulmaz', () => {
  const o = yeni();
  for (const v of [[1, 2, 3, NaN], [1, 2, 3, Infinity], null, 'abc', {}, [], new Float32Array(0)]) {
    const r = o.ornekEkle('X', 'cam', v);
    assert.equal(r.ok, false);
    assert.ok(['vektor-gecersiz'].includes(r.hata), r.hata);
  }
  assert.equal(o.liste().length, 0);
});

test('arka plan: adı sabit, başka eşya bu adı alamaz', () => {
  const o = yeni();
  const r = o.ornekEkle('herhangi', 'arkaplan', rastgele(1));
  assert.equal(r.ok, true);
  assert.equal(r.urun.ad, 'Arka plan');
  assert.equal(r.urun.kategori, 'arkaplan');
  assert.equal(o.ornekEkle('arka PLAN', 'plastik', rastgele(2)).hata, 'ad-kategori-celisiyor');
  assert.equal(o.ornekEkle('Arka plan', 'arkaplan', rastgele(3)).urun.ornek, 2);
  assert.equal(o.durum().esyaSayisi, 0);
  assert.equal(o.durum().arkaPlanVar, true);
});

// ---- tanıma ------------------------------------------------------------
// Kontrollü kosinüs: q = [1,0,0,0], örnek = [c, sqrt(1-c^2), 0, 0] -> kosinüs tam c.
const Q = [1, 0, 0, 0];
const cs = (c) => [c, Math.sqrt(1 - c * c), 0, 0];

test('tani: aynı vektör eşleşir, benzerlik 1\'e yakın', () => {
  const o = yeni();
  const v = rastgele(1);
  o.ornekEkle('Kalem', 'plastik', v);
  const t = o.tani(v);
  assert.ok(t);
  assert.deepEqual(Object.keys(t).sort(), ['ad', 'benzerlik', 'id', 'kategori']);
  assert.equal(t.ad, 'Kalem');
  assert.equal(t.kategori, 'plastik');
  assert.ok(t.benzerlik > 0.999 && t.benzerlik <= 1);
});

test('tani: ölçek değişse de aynı sonuç (kosinüs ölçekten bağımsız)', () => {
  const o = yeni();
  const v = rastgele(1);
  o.ornekEkle('Kalem', 'plastik', v);
  const t = o.tani(v.map((x) => x * 7.5));
  assert.ok(t && t.benzerlik > 0.999);
});

test('tani: eşik tam sınırda (>= 0.80) eşleşir, altında eşleşmez', () => {
  const o = yeni();
  o.ornekEkle('A', 'cam', cs(0.80));
  // float32 depolama nedeniyle sınırı biraz aşağı/yukarı yoklayalım
  assert.ok(o.tani(Q, { esik: 0.7999 }));
  assert.equal(o.tani(Q, { esik: 0.8001 }), null);
  const o2 = yeni();
  o2.ornekEkle('A', 'cam', cs(0.85));
  assert.ok(o2.tani(Q));                      // 0.85 >= 0.80
  const o3 = yeni();
  o3.ornekEkle('A', 'cam', cs(0.75));
  assert.equal(o3.tani(Q), null);             // 0.75 < 0.80
  assert.ok(o3.tani(Q, { esik: 0.7 }));       // eşik geçersiz kılınabilir
});

test('tani: sınıf puanı en iyi 3 örneğin ortalaması', () => {
  const o = yeni();
  // benzerlikler: 0.95, 0.90, 0.85, 0.10, 0.05  -> en iyi 3 ortalaması 0.90
  [0.95, 0.90, 0.85, 0.10, 0.05].forEach((c) => o.ornekEkle('A', 'cam', cs(c)));
  const p = o.puanlar(Q);
  assert.equal(p.length, 1);
  assert.ok(Math.abs(p[0].benzerlik - 0.90) < 1e-5, String(p[0].benzerlik));
  assert.ok(o.tani(Q));
  // iki yüksek + çok düşük örnek: 1 örnekli yüksek puan tek başına yetmez
  const o2 = yeni();
  [0.99, 0.60, 0.55, 0.50].forEach((c) => o2.ornekEkle('B', 'cam', cs(c)));
  assert.ok(Math.abs(o2.puanlar(Q)[0].benzerlik - (0.99 + 0.60 + 0.55) / 3) < 1e-5);
  assert.equal(o2.tani(Q), null);
  // 3'ten az örnek: eldekilerin ortalaması
  const o3 = yeni();
  o3.ornekEkle('C', 'cam', cs(0.9));
  o3.ornekEkle('C', 'cam', cs(0.7));
  assert.ok(Math.abs(o3.puanlar(Q)[0].benzerlik - 0.8) < 1e-5);
});

test('enIyiOrtalama: sıra ve kenar durumlar', () => {
  const f = Global._test.enIyiOrtalama;
  assert.equal(f([], 3), 0);
  assert.ok(Math.abs(f([0.1, 0.9, 0.5, 0.7], 3) - (0.9 + 0.7 + 0.5) / 3) < 1e-12);
  assert.ok(Math.abs(f([0.9, 0.8, 0.7, 0.1], 3) - 0.8) < 1e-12);
  assert.equal(f([0.4], 3), 0.4);
});

test('tani: fark eşiği (ikinci sınıfla en az 0.03 fark)', () => {
  const o = yeni();
  o.ornekEkle('A', 'cam', cs(0.95));
  o.ornekEkle('B', 'plastik', cs(0.93)); // fark 0.02 < 0.03
  assert.equal(o.tani(Q), null);
  const o2 = yeni();
  o2.ornekEkle('A', 'cam', cs(0.95));
  o2.ornekEkle('B', 'plastik', cs(0.90)); // fark 0.05 >= 0.03
  const t = o2.tani(Q);
  assert.ok(t && t.ad === 'A');
  // fark eşiği geçersiz kılınabilir
  assert.ok(o.tani(Q, { fark: 0.01 }));
  assert.equal(o2.tani(Q, { fark: 0.06 }), null);
});

test('tani: arka plan kazanırsa null; uzak ikinci olursa eşya tanınır', () => {
  const o = yeni();
  o.ornekEkle('Arka plan', 'arkaplan', cs(0.97));
  o.ornekEkle('A', 'cam', cs(0.90));
  assert.equal(o.tani(Q), null);               // arka plan kazandı
  const o2 = yeni();
  o2.ornekEkle('Arka plan', 'arkaplan', cs(0.82));
  o2.ornekEkle('A', 'cam', cs(0.90));
  assert.equal(o2.tani(Q).ad, 'A');            // A kazandı, fark 0.08 >= 0.03 -> eşleşir
});

test('tani: arka plan uzaksa eşya yine tanınır', () => {
  const o = yeni();
  o.ornekEkle('Arka plan', 'arkaplan', cs(0.20));
  o.ornekEkle('A', 'cam', cs(0.90));
  const t = o.tani(Q);
  assert.ok(t && t.ad === 'A');
  // arka plan yakın (fark < 0.03) olunca eşya yok sayılır
  const o2 = yeni();
  o2.ornekEkle('Arka plan', 'arkaplan', cs(0.88));
  o2.ornekEkle('A', 'cam', cs(0.90));
  assert.equal(o2.tani(Q), null);
});

test('tani: yalnızca arka plan varsa her zaman null', () => {
  const o = yeni();
  const v = rastgele(5);
  o.ornekEkle('Arka plan', 'arkaplan', v);
  assert.equal(o.tani(v), null);
});

test('tani: boş depo, boyut uyuşmazlığı ve bozuk vektör null döner, istisna yok', () => {
  const o = yeni();
  assert.equal(o.tani(rastgele(1)), null);
  o.ornekEkle('A', 'cam', rastgele(1, 32));
  for (const v of [rastgele(2, 33), null, undefined, 'x', [1, 2, NaN, 4], {}, [], new Array(5)]) {
    assert.equal(o.tani(v), null);
  }
  assert.equal(o.tani(rastgele(1, 32)).ad, 'A');
});

test('tani: farklı eşyalar birbirinden ayrılır (rastgele küme testi)', () => {
  const o = yeni();
  const merkezler = [rastgele(11), rastgele(22), rastgele(33)];
  const adlar = ['Bir', 'İki', 'Üç'];
  merkezler.forEach((m, i) => { for (let k = 0; k < 8; k++) { o.ornekEkle(adlar[i], 'diger', gurultu(m, 100 * i + k, 0.4)); } });
  merkezler.forEach((m, i) => {
    const t = o.tani(gurultu(m, 9000 + i, 0.4));
    assert.ok(t, 'eşleşme yok: ' + adlar[i]);
    assert.equal(t.ad, adlar[i]);
  });
  assert.equal(o.tani(rastgele(777)), null); // hiçbirine benzemeyen vektör
});

// ---- liste / silme -----------------------------------------------------
test('liste vektör içermez; sil ve tumunuSil', () => {
  const o = yeni();
  const a = o.ornekEkle('A', 'cam', rastgele(1)).urun;
  const b = o.ornekEkle('B', 'diger', rastgele(2)).urun;
  const l = o.liste();
  assert.equal(l.length, 2);
  l.forEach((e) => assert.deepEqual(Object.keys(e).sort(), ['ad', 'id', 'kategori', 'ornek']));
  l[0].ad = 'DEĞİŞTİ'; // dönen liste kopya: iç durumu bozmaz
  assert.equal(o.liste()[0].ad, 'A');
  assert.equal(o.sil(a.id).ok, true);
  assert.equal(o.liste().length, 1);
  assert.equal(o.sil(a.id).hata, 'bulunamadi');
  for (const x of [null, undefined, 5, {}, 'yok']) { assert.equal(o.sil(x).ok, false); }
  assert.equal(o.tani(rastgele(1)), null);
  assert.equal(o.tumunuSil().ok, true);
  assert.equal(o.liste().length, 0);
  assert.equal(b.ad, 'B');
});

test('olaylar: her değişiklikte atik:esyalar, vektör içermeden', () => {
  const o = yeni();
  o.ornekEkle('A', 'cam', rastgele(1));
  const id = o.liste()[0].id;
  o.sil(id);
  o.tumunuSil();
  const e = o._olaylar.filter((x) => x.ad === 'atik:esyalar');
  assert.equal(e.length, 3);
  assert.equal(e[0].d.esyalar.length, 1);
  assert.equal(e[1].d.esyalar.length, 0);
  assert.equal(JSON.stringify(e[0].d).includes('vek'), false);
});

// ---- dışa / içe aktarma ------------------------------------------------
test('disaAktar biçimi: sürüm, model, 3 ondalık, JSON boyutu', () => {
  const o = yeni();
  o.ornekEkle('Cam kavanoz', 'cam', rastgele(1));
  o.ornekEkle('Cam kavanoz', 'cam', rastgele(2));
  o.ornekEkle('Arka plan', 'arkaplan', rastgele(3));
  const d = o.disaAktar();
  assert.deepEqual(Object.keys(d).sort(), ['model', 'surum', 'urunler']);
  assert.equal(d.surum, 1);
  assert.deepEqual(d.model, MODEL);
  assert.equal(d.urunler.length, 2);
  assert.deepEqual(Object.keys(d.urunler[0]).sort(), ['ad', 'id', 'kategori', 'vektorler']);
  assert.equal(d.urunler[0].vektorler.length, 2);
  assert.equal(d.urunler[0].vektorler[0].length, 1280);
  for (const u of d.urunler) for (const v of u.vektorler) for (const x of v) {
    assert.equal(typeof x, 'number');
    assert.ok(Number.isFinite(x));
    assert.ok(Math.abs(Math.round(x * 1000) / 1000 - x) < 1e-12, 'üçten fazla ondalık: ' + x);
  }
  const metin = JSON.stringify(d);
  // 3 örnek x 1280 sayı; boyut makul kalmalı (örnek başına en çok ~9 KB)
  assert.ok(metin.length < 3 * 9000 + 500, 'JSON çok büyük: ' + metin.length);
  assert.doesNotMatch(metin, /\d\.\d{4,}/);
  assert.doesNotMatch(metin, /-0[,\]]/);
});

test('gidiş-dönüş: dışa aktar, JSON, yeni örneğe içe aktar; tanıma aynı kalır (yuvarlama sonrası da)', () => {
  const o = yeni();
  const merkezler = [rastgele(11), rastgele(22), rastgele(33)];
  const adlar = ['Bir', 'İki', 'Üç'];
  const kat = ['plastik', 'kagit', 'cam'];
  merkezler.forEach((m, i) => { for (let k = 0; k < 6; k++) { o.ornekEkle(adlar[i], kat[i], gurultu(m, 100 * i + k, 0.4)); } });
  o.ornekEkle('Arka plan', 'arkaplan', rastgele(44));
  const sorgular = merkezler.map((m, i) => gurultu(m, 9000 + i, 0.4)).concat([rastgele(777), rastgele(44)]);
  const once = sorgular.map((q) => o.tani(q));
  const metin = JSON.stringify(o.disaAktar());

  const o2 = yeni();
  const r = o2.iceAktar(JSON.parse(metin));
  assert.deepEqual([r.ok, r.eklenen, r.atlanan], [true, 4, 0]);
  assert.equal(o2.liste().length, 4);
  const sonra = sorgular.map((q) => o2.tani(q));
  once.forEach((e, i) => {
    if (e === null) { assert.equal(sonra[i], null, 'sorgu ' + i); return; }
    assert.ok(sonra[i], 'sorgu ' + i);
    assert.equal(sonra[i].ad, e.ad);
    assert.equal(sonra[i].kategori, e.kategori);
    assert.ok(Math.abs(sonra[i].benzerlik - e.benzerlik) < 0.002, 'benzerlik farkı: ' + (sonra[i].benzerlik - e.benzerlik));
  });
  // JSON metni doğrudan da kabul edilir
  const o3 = yeni();
  assert.equal(o3.iceAktar(metin).ok, true);
  assert.equal(o3.liste().length, 4);
  assert.deepEqual(o3.liste().map((e) => e.ornek).sort(), [1, 6, 6, 6]);
});

test('yuvarlama etkisi: yuvarlanmış vektörle kosinüs benzerliği çok az değişir', () => {
  const o = yeni();
  const v = rastgele(1);
  o.ornekEkle('A', 'cam', v);
  const d = o.disaAktar();
  const o2 = yeni();
  o2.iceAktar(d);
  const b1 = o.puanlar(v)[0].benzerlik;
  const b2 = o2.puanlar(v)[0].benzerlik;
  assert.ok(Math.abs(b1 - b2) < 0.001, `${b1} ${b2}`);
  assert.ok(b2 > 0.99);
});

test('içe aktarma: birleştir (varsayılan) ve değiştir', () => {
  const kaynak = yeni();
  kaynak.ornekEkle('A', 'cam', rastgele(1)); kaynak.ornekEkle('A', 'cam', rastgele(2)); kaynak.ornekEkle('B', 'diger', rastgele(3));
  const dosya = kaynak.disaAktar();

  const hedef = yeni();
  hedef.ornekEkle('A', 'cam', rastgele(9)); hedef.ornekEkle('C', 'plastik', rastgele(8));
  let r = hedef.iceAktar(dosya); // birleştir
  assert.deepEqual([r.ok, r.eklenen, r.atlanan], [true, 2, 0]);
  assert.equal(hedef.liste().length, 3);
  assert.equal(hedef.liste().find((e) => e.ad === 'A').ornek, 3);

  r = hedef.iceAktar(dosya, { birlestir: false }); // değiştir
  assert.equal(r.ok, true);
  assert.deepEqual(hedef.liste().map((e) => e.ad).sort(), ['A', 'B']);
  assert.equal(hedef.liste().find((e) => e.ad === 'A').ornek, 2);

  // çakışma: aynı ad farklı kategori atlanır, kalanı eklenir
  const hedef2 = yeni();
  hedef2.ornekEkle('A', 'plastik', rastgele(9));
  r = hedef2.iceAktar(dosya);
  assert.deepEqual([r.ok, r.eklenen, r.atlanan], [true, 1, 1]);
  assert.equal(hedef2.liste().find((e) => e.ad === 'A').kategori, 'plastik');

  // sınır: 30 eşyalı hedefe yeni eşya eklenmez (atlanan), 60 dolu eşyaya örnek eklenmez
  const dolu = yeni();
  for (let i = 0; i < 30; i++) dolu.ornekEkle('E' + i, 'diger', rastgele(i + 1));
  r = dolu.iceAktar(dosya);
  assert.deepEqual([r.ok, r.eklenen, r.atlanan], [true, 0, 2]);
  assert.equal(dolu.liste().length, 30);
});

test('içe aktarma: dosyadaki id yok sayılabilir/çakışırsa yenilenir, kimlikler benzersiz', () => {
  const o = yeni();
  o.ornekEkle('A', 'cam', rastgele(1));
  const dosya = o.disaAktar();
  dosya.urunler[0].ad = 'B';             // aynı id, farklı ad
  const r = o.iceAktar(dosya);
  assert.equal(r.eklenen, 1);
  const idler = o.liste().map((e) => e.id);
  assert.equal(new Set(idler).size, 2);
  // kötü kimlik biçimi de sorun çıkarmaz
  const d2 = o.disaAktar(); d2.urunler = d2.urunler.slice(0, 1); d2.urunler[0].id = '<script>';
  d2.urunler[0].ad = 'Yeni';
  assert.equal(o.iceAktar(d2).ok, true);
  assert.ok(o.liste().every((e) => /^[A-Za-z0-9_-]+$/.test(e.id)));
});

function gecerliDosya() {
  const o = yeni();
  o.ornekEkle('Cam kavanoz', 'cam', rastgele(1));
  o.ornekEkle('Cam kavanoz', 'cam', rastgele(2));
  o.ornekEkle('Kalem', 'plastik', rastgele(3));
  return JSON.parse(JSON.stringify(o.disaAktar()));
}

test('içe aktarma: geçersiz/kötü niyetli girdiler reddedilir, mevcut veri bozulmaz', () => {
  const o = yeni();
  o.ornekEkle('Mevcut', 'diger', rastgele(5));
  const onceki = JSON.stringify(o.disaAktar());
  const olaylarOnce = o._olaylar.length;
  const kotu = {};
  const degis = (f) => { const d = gecerliDosya(); f(d); return d; };

  kotu['null'] = null;
  kotu['sayı'] = 5;
  kotu['dizi'] = [];
  kotu['metin bozuk'] = '{bozuk json';
  kotu['boş metin'] = '';
  kotu['sürüm yok'] = degis((d) => { delete d.surum; });
  kotu['sürüm 2'] = degis((d) => { d.surum = 2; });
  kotu['sürüm metin'] = degis((d) => { d.surum = '1'; });
  kotu['model yok'] = degis((d) => { delete d.model; });
  kotu['model null'] = degis((d) => { d.model = null; });
  kotu['model alpha yok'] = degis((d) => { d.model = { version: 2 }; });
  kotu['model metin'] = degis((d) => { d.model = { version: '2', alpha: '1' }; });
  kotu['urunler dizi değil'] = degis((d) => { d.urunler = {}; });
  kotu['urunler yok'] = degis((d) => { delete d.urunler; });
  kotu['ürün null'] = degis((d) => { d.urunler[0] = null; });
  kotu['ürün dizi'] = degis((d) => { d.urunler[0] = []; });
  kotu['kategori kötü'] = degis((d) => { d.urunler[0].kategori = 'metal'; });
  kotu['kategori yok'] = degis((d) => { delete d.urunler[0].kategori; });
  kotu['ad yok'] = degis((d) => { delete d.urunler[0].ad; });
  kotu['ad boş'] = degis((d) => { d.urunler[0].ad = '   '; });
  kotu['ad uzun'] = degis((d) => { d.urunler[0].ad = 'x'.repeat(31); });
  kotu['ad sayı'] = degis((d) => { d.urunler[0].ad = 5; });
  kotu['vektorler yok'] = degis((d) => { delete d.urunler[0].vektorler; });
  kotu['vektorler boş'] = degis((d) => { d.urunler[0].vektorler = []; });
  kotu['vektorler 61 örnek'] = degis((d) => { d.urunler[0].vektorler = new Array(61).fill(d.urunler[0].vektorler[0]); });
  kotu['vektör NaN (null)'] = degis((d) => { d.urunler[0].vektorler[0][3] = null; });
  kotu['vektör metin'] = degis((d) => { d.urunler[0].vektorler[0][3] = '0.5'; });
  kotu['vektör iç içe'] = degis((d) => { d.urunler[0].vektorler[0][3] = [0.5]; });
  kotu['vektör sayı değil'] = degis((d) => { d.urunler[0].vektorler[0] = 'abc'; });
  kotu['vektör çok kısa'] = degis((d) => { d.urunler[0].vektorler = [[1, 2]]; });
  kotu['vektör aşırı büyük sayı'] = degis((d) => { d.urunler[0].vektorler[0][0] = 1e300; });
  kotu['vektör sıfır'] = degis((d) => { d.urunler[0].vektorler[0] = new Array(1280).fill(0); });
  kotu['yanlış boyut (ürün içinde)'] = degis((d) => { d.urunler[0].vektorler[1] = d.urunler[0].vektorler[1].slice(0, 1000); });
  kotu['yanlış boyut (ürünler arası)'] = degis((d) => { d.urunler[1].vektorler = [new Array(512).fill(0.5)]; });
  kotu['çok büyük boyut'] = degis((d) => { d.urunler[0].vektorler = [new Array(S.VEKTOR_MAKS_BOYUT + 1).fill(0.1)]; });
  kotu['32 ürün'] = degis((d) => { d.urunler = new Array(32).fill(d.urunler[0]); });
  kotu['aynı ad iki kez'] = degis((d) => { d.urunler[1].ad = 'cam KAVANOZ'; });
  kotu['aynı ad farklı kategori'] = degis((d) => { d.urunler[1].ad = 'Cam kavanoz'; d.urunler[1].kategori = 'plastik'; });
  kotu['arka plan adı başka kategoride'] = degis((d) => { d.urunler[1].ad = 'Arka plan'; });
  kotu['arkaplan kategorisi, başka ad'] = degis((d) => { d.urunler[1].kategori = 'arkaplan'; });
  kotu['dev dizi (sahte uzunluk)'] = degis((d) => { const a = []; a.length = 4294967295; d.urunler[0].vektorler = a; });
  kotu['devasa metin'] = '{"surum":1,"x":"' + 'a'.repeat(S.MAKS_JSON_KARAKTER + 1) + '"}';
  kotu['Float32Array ürün'] = degis((d) => { d.urunler[0] = new Float32Array(8); });

  for (const [ad, girdi] of Object.entries(kotu)) {
    let r;
    assert.doesNotThrow(() => { r = o.iceAktar(girdi); }, ad);
    assert.equal(r.ok, false, 'reddedilmedi: ' + ad);
    assert.equal(typeof r.hata, 'string', ad);
    assert.ok(r.mesaj && r.mesaj.length > 5, ad);
  }
  assert.equal(JSON.stringify(o.disaAktar()), onceki, 'mevcut veri değişmemeli');
  assert.equal(o._olaylar.length, olaylarOnce, 'reddedilen içe aktarma olay göndermemeli');
});

test('içe aktarma hata kodları: model-uyumsuz, surum-desteklenmiyor, vektor-boyutu, dosya-cok-buyuk', () => {
  const o = yeni();
  const d = gecerliDosya();
  d.model = { version: 1, alpha: 1 };
  assert.equal(o.iceAktar(d).hata, 'model-uyumsuz');
  const d2 = gecerliDosya(); d2.model = { version: 2, alpha: 0.5 };
  assert.equal(o.iceAktar(d2).hata, 'model-uyumsuz');
  const d3 = gecerliDosya(); d3.surum = 7;
  assert.equal(o.iceAktar(d3).hata, 'surum-desteklenmiyor');
  assert.equal(o.iceAktar('x'.repeat(S.MAKS_JSON_KARAKTER + 1)).hata, 'dosya-cok-buyuk');
  // mevcut verinin boyutundan farklı boyutlu dosya (model aynı olsa da)
  const o2 = yeni();
  o2.ornekEkle('A', 'cam', rastgele(1, 64));
  assert.equal(o2.iceAktar(gecerliDosya()).hata, 'vektor-boyutu');
  // değiştir modunda boyut farkı sorun değil
  assert.equal(o2.iceAktar(gecerliDosya(), { birlestir: false }).ok, true);
});

test('içe aktarma: __proto__ ve kirletme girişimleri etkisiz, ad düz metin kalır', () => {
  const dosya = gecerliDosya();
  const metin = JSON.stringify(dosya);
  // gerçek JSON ayrıştırması "__proto__" anahtarını kendi özelliği olarak üretir
  const kotu = JSON.parse(metin.replace('{"surum":1,', '{"__proto__":{"kirli":1},"constructor":{"prototype":{"kirli2":1}},"surum":1,'));
  assert.ok(Object.prototype.hasOwnProperty.call(kotu, '__proto__'));
  const kotuUrun = JSON.parse(JSON.stringify(dosya).replace('"ad":"Kalem"', '"__proto__":{"kirli3":1},"ad":"Kalem"'));
  for (const girdi of [kotu, kotuUrun, JSON.stringify(kotu)]) {
    const o = yeni();
    const r = o.iceAktar(girdi);
    assert.equal(r.ok, true);
    const l = o.liste();
    assert.equal(l.length, 2);
    l.forEach((e) => assert.deepEqual(Object.keys(e).sort(), ['ad', 'id', 'kategori', 'ornek']));
  }
  assert.equal({}.kirli, undefined);
  assert.equal({}.kirli2, undefined);
  assert.equal({}.kirli3, undefined);
  assert.equal(Object.prototype.kirli, undefined);

  // ürün adı olarak "__proto__" / "constructor" / "toString" sorunsuz
  const o = yeni();
  for (const ad of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    assert.equal(o.ornekEkle(ad, 'diger', rastgele(1)).ok, true, ad);
  }
  assert.equal(o.liste().length, 4);
  const o2 = yeni();
  assert.equal(o2.iceAktar(o.disaAktar()).eklenen, 4);
  assert.equal({}.polluted, undefined);
});

test('içe aktarma: HTML içeren ad metin olarak alınır (silinmez, yorumlanmaz)', () => {
  const ad = '<img src=x onerror=alert(1)>';
  const o = yeni();
  assert.equal(o.ornekEkle(ad, 'diger', rastgele(1)).ok, true);
  assert.equal(o.liste()[0].ad, ad);
  const d = o.disaAktar();
  assert.equal(d.urunler[0].ad, ad);
  const o2 = yeni();
  assert.equal(o2.iceAktar(JSON.stringify(d)).ok, true);
  assert.equal(o2.liste()[0].ad, ad);
  assert.equal(typeof o2.liste()[0].ad, 'string');
  // 30 karakteri aşan HTML reddedilir
  assert.equal(o.ornekEkle('<script>alert("x")</script><b>aaa</b>', 'diger', rastgele(2)).hata, 'ad-gecersiz');
});

test('içe aktarma: model uyumu — etkin modelle farklıysa reddedilir; model henüz bilinmiyorsa dosyanınki benimsenir', () => {
  const kaynak = yeni();
  kaynak.ornekEkle('A', 'cam', rastgele(1));
  const dosya = kaynak.disaAktar();
  // model henüz bilinmiyor (modelAyarla çağrılmadı)
  const o = Global.olustur({ depo: null, bildir: () => {} });
  assert.equal(o.iceAktar(dosya).ok, true);
  assert.deepEqual(o.durum().model, MODEL);
  // sonra farklı model yüklenirse veri atılır ve uyarı gelir
  const olaylar = [];
  const o2 = Global.olustur({ depo: null, bildir: (a, d) => olaylar.push({ a, d }) });
  o2.iceAktar(dosya);
  const r = o2.modelAyarla({ version: 2, alpha: 0.5 });
  assert.deepEqual([r.ok, r.uyumlu, r.atilan], [true, false, 1]);
  assert.equal(o2.liste().length, 0);
  assert.ok(olaylar.some((e) => e.a === 'atik:ogret-uyari' && e.d.kod === 'model-uyumsuz' && /model/i.test(e.d.mesaj)));
  assert.equal(o2.durum().uyari.kod, 'model-uyumsuz');
  // bozuk model bilgisi reddedilir
  for (const m of [null, 5, {}, { version: 2 }, { version: NaN, alpha: 1 }, { version: 2, alpha: -1 }, { version: 'a', alpha: 1 }]) {
    assert.equal(o2.modelAyarla(m).ok, false);
  }
});

// ---- depolama ----------------------------------------------------------
test('depolama: kayıt ve sayfa yenileme (aynı depodan yeni örnek) eşyaları geri getirir', () => {
  const depo = new SahteDepo();
  const o = yeni({ depo });
  const v = rastgele(1);
  o.ornekEkle('Kalem', 'plastik', v);
  o.ornekEkle('Kalem', 'plastik', gurultu(v, 3, 0.2));
  o.ornekEkle('Arka plan', 'arkaplan', rastgele(2));
  assert.ok(depo.getItem(S.DEPO_ANAHTARI));
  const kayit = JSON.parse(depo.getItem(S.DEPO_ANAHTARI));
  assert.equal(kayit.surum, 1);
  assert.deepEqual(kayit.model, MODEL);

  const yenilenen = yeni({ depo }); // "sayfa yenilendi"
  assert.deepEqual(yenilenen.liste(), o.liste()); // kimlikler de aynı
  assert.equal(yenilenen.durum().depolama, 'localStorage');
  assert.equal(yenilenen.tani(v).ad, 'Kalem'); // yuvarlama sonrası da tanır
  // silme depoya yansır
  yenilenen.sil(yenilenen.liste()[0].id);
  assert.equal(yeni({ depo }).liste().length, 1);
  yenilenen.tumunuSil();
  assert.equal(depo.getItem(S.DEPO_ANAHTARI), null);
  assert.equal(yeni({ depo }).liste().length, 0);
});

test('depolama yok (null): bellek içi çalışır, sessizce', () => {
  const o = yeni({ depo: null });
  assert.equal(o.durum().depolama, 'bellek');
  assert.equal(o.ornekEkle('A', 'cam', rastgele(1)).ok, true);
  assert.equal(o.tani(rastgele(1)).ad, 'A');
  assert.equal(o.sil(o.liste()[0].id).ok, true);
});

test('depolama erişilemez (getItem fırlatır / localStorage özelliği fırlatır): çökmeden bellek içi', () => {
  const kotuDepo = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); }, removeItem() { throw new Error('x'); } };
  const o = Global.olustur({ depo: kotuDepo, bildir: () => {} });
  o.modelAyarla(MODEL);
  assert.equal(o.durum().depolama, 'bellek');
  assert.equal(o.ornekEkle('A', 'cam', rastgele(1)).ok, true);
  assert.equal(o.liste().length, 1);
  assert.equal(o.tumunuSil().ok, true);

  // setItem sırasında kota dışı bir hata: sessizce bellek içine düşer, ekleme başarılı
  const yazamaz = { getItem: () => null, setItem() { throw new Error('beklenmeyen'); }, removeItem() {} };
  const o2 = Global.olustur({ depo: yazamaz, bildir: () => {} });
  o2.modelAyarla(MODEL);
  assert.equal(o2.ornekEkle('A', 'cam', rastgele(1)).ok, true);
  assert.equal(o2.durum().depolama, 'bellek');

  // globalThis.localStorage erişimi fırlatırsa varsayılan örnek yine çalışır
  const eski = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try {
    const o3 = Global.olustur({ bildir: () => {} });
    assert.equal(o3.durum().depolama, 'bellek');
    assert.equal(o3.ornekEkle('A', 'cam', rastgele(1)).ok, true);
  } finally {
    if (eski) Object.defineProperty(globalThis, 'localStorage', eski); else delete globalThis.localStorage;
  }
});

test('varsayılan depo: globalThis.localStorage varsa kullanılır', () => {
  const sahte = new SahteDepo();
  const eski = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: sahte });
  try {
    const o = Global.olustur({ bildir: () => {} });
    o.modelAyarla(MODEL);
    assert.equal(o.durum().depolama, 'localStorage');
    o.ornekEkle('A', 'cam', rastgele(1));
    assert.ok(sahte.getItem(S.DEPO_ANAHTARI));
  } finally {
    if (eski) Object.defineProperty(globalThis, 'localStorage', eski); else delete globalThis.localStorage;
  }
});

test('depolama dolu: depolama-dolu, bellek değişmez; yer açılınca devam', () => {
  const v1 = rastgele(1, 64);
  const depo = new SahteDepo(2500); // küçük kota
  const o = yeni({ depo });
  assert.equal(o.ornekEkle('A', 'cam', v1).ok, true);
  let dolduMu = null;
  for (let i = 0; i < 30; i++) {
    const r = o.ornekEkle('A', 'cam', rastgele(i + 10, 64));
    if (!r.ok) { dolduMu = r; break; }
  }
  assert.ok(dolduMu, 'kota hiç dolmadı');
  assert.equal(dolduMu.hata, 'depolama-dolu');
  assert.match(dolduMu.mesaj, /kayıt alanı doldu/);
  const sayi = o.liste()[0].ornek;
  assert.equal(yeni({ depo }).liste()[0].ornek, sayi); // depo ile bellek tutarlı
  assert.equal(o.puanlar(v1)[0].ad, 'A');
  // yeni eşya da aynı kotada reddedilir ve eklenmez
  assert.equal(o.ornekEkle('B', 'diger', rastgele(500, 64)).ok, false);
  assert.equal(o.liste().length, 1);
  // içe aktarma da kota dolunca reddedilir
  const dosya = gecerliDosya();
  const o2 = yeni({ depo: new SahteDepo(1000) });
  o2.iceAktar(dosya, { birlestir: true });
  assert.equal(o2.liste().length, 0);
  // silince yer açılır
  o.sil(o.liste()[0].id);
  assert.equal(o.ornekEkle('C', 'cam', rastgele(1, 64)).ok, true);
});

test('depolama bozuk/uyumsuz: yok sayılır, uyarı verilir, çökme yok', () => {
  for (const ham of ['{bozuk', 'null', '[]', '5', JSON.stringify({ surum: 9, model: MODEL, urunler: [] }),
    JSON.stringify({ surum: 1, model: MODEL, urunler: [{ id: 'x', ad: 'A', kategori: 'metal', vektorler: [[1, 2, 3, 4]] }] }),
    JSON.stringify({ surum: 1, model: MODEL, urunler: [{ id: 'x', ad: 'A', kategori: 'cam', vektorler: [[1, 2, 3, null]] }] })]) {
    const depo = new SahteDepo();
    depo.setItem(S.DEPO_ANAHTARI, ham);
    const o = yeni({ depo });
    assert.equal(o.liste().length, 0, ham.slice(0, 40));
    assert.ok(o.durum().uyari, ham.slice(0, 40));
    // sonra normal çalışır
    assert.equal(o.ornekEkle('A', 'cam', rastgele(1)).ok, true);
  }
});

test('depodaki veri başka modelden: modelAyarla ile atılır ve uyarı olayı gelir', () => {
  const depo = new SahteDepo();
  const eski = yeni({ depo });
  eski.ornekEkle('A', 'cam', rastgele(1));
  const olaylar = [];
  const o = Global.olustur({ depo, bildir: (a, d) => olaylar.push({ a, d }) });
  assert.equal(o.liste().length, 1); // model henüz bilinmiyor: veri görünür
  const r = o.modelAyarla({ version: 2, alpha: 0.5 });
  assert.equal(r.uyumlu, false);
  assert.equal(o.liste().length, 0);
  assert.ok(olaylar.some((e) => e.a === 'atik:ogret-uyari'));
  assert.ok(olaylar.some((e) => e.a === 'atik:esyalar' && e.d.esyalar.length === 0));
  // uyumlu model: veri kalır
  const o2 = Global.olustur({ depo, bildir: () => {} });
  assert.equal(o2.modelAyarla(MODEL).uyumlu, true);
  assert.equal(o2.liste().length, 1);
});

test('depodaki veri boyutu / kayıt metni makul', () => {
  const depo = new SahteDepo();
  const o = yeni({ depo });
  for (let e = 0; e < 3; e++) for (let k = 0; k < 12; k++) o.ornekEkle('E' + e, 'diger', rastgele(e * 100 + k + 1));
  const bayt = depo.getItem(S.DEPO_ANAHTARI).length;
  assert.ok(bayt < 36 * 9000, 'kayıt çok büyük: ' + bayt);
});

// ---- dayanıklılık ------------------------------------------------------
test('hiçbir yöntem istisna fırlatmaz (tuhaf girdiler)', () => {
  const o = yeni();
  const tuhaf = [undefined, null, 0, -1, NaN, Infinity, '', 'x', true, Symbol('s'), {}, [], [[]], () => 1,
    { get ad() { throw new Error('getter'); } }, new Proxy({}, { get() { throw new Error('proxy'); }, has() { throw new Error('proxy'); }, ownKeys() { throw new Error('proxy'); } }),
    Object.create(null), new Date(), /x/, 10n];
  for (const a of tuhaf) for (const b of tuhaf) {
    assert.doesNotThrow(() => o.ornekEkle(a, b, a));
    assert.doesNotThrow(() => o.ornekEkleCoklu(a, b, b));
    assert.doesNotThrow(() => o.onKontrol(a, b));
    assert.doesNotThrow(() => o.tani(a, b));
    assert.doesNotThrow(() => o.iceAktar(a, b));
    assert.doesNotThrow(() => o.sil(a));
    assert.doesNotThrow(() => o.modelAyarla(a));
  }
  assert.doesNotThrow(() => o.puanlar());
  assert.doesNotThrow(() => o.liste());
  assert.doesNotThrow(() => o.durum());
  assert.doesNotThrow(() => Global.olustur(null));
  assert.doesNotThrow(() => Global.olustur({ depo: 5 }));
  assert.equal(o.liste().length, 0);
});

test('olay dinleyicisi hata fırlatsa da modül çalışır', () => {
  const o = Global.olustur({ depo: null, bildir: () => { throw new Error('dinleyici'); } });
  o.modelAyarla(MODEL);
  assert.equal(o.ornekEkle('A', 'cam', rastgele(1)).ok, true);
});

test('birden çok örnek bağımsız: aynı sabit vektörle iki örnek farklı kopya', () => {
  const o = yeni();
  const v = rastgele(1);
  const kopya = v.slice();
  o.ornekEkle('A', 'cam', v);
  v[0] = 999; // çağıranın dizisi sonradan değişse de saklanan etkilenmez
  assert.ok(o.tani(kopya));
  assert.ok(o.tani(kopya).benzerlik > 0.999);
});

test('boş girdi/varsayılanlar: genel AtikOgret tarayıcısız çalışır', () => {
  assert.equal(typeof Global.olustur, 'function');
  assert.equal(Global.durum().depolama, 'bellek');
  assert.equal(Global.liste().length, 0);
  assert.equal(Global.tani(rastgele(1)), null);
  assert.deepEqual(Global.disaAktar().urunler, []);
});

// ---- merkezlenmiş skorlama --------------------------------------------
test('merkez: yalnızca tanımada uygulanır, kapatılabilir, saklanan örnek değişmez', () => {
  const ekle = new Float32Array(1280).fill(0);
  ekle[0] = 1; ekle[1] = 1;
  globalThis.ATIK_MERKEZ = new Float32Array(1280).fill(0);
  globalThis.ATIK_MERKEZ[0] = 0.7;
  try {
    const o = Global.olustur();
    o.modelAyarla(MODEL);
    assert.equal(o.merkezEtkin(), true);
    const v = Array.from(ekle);
    assert.equal(o.ornekEkle('Kalem', 'plastik', v).ok, true);
    const onceki = o.disaAktar();
    const q = new Array(1280).fill(0); q[0] = 1;
    const merkezli = o.puanlar(q)[0].benzerlik;
    o.merkezAyarla(false);
    const ham = o.puanlar(q)[0].benzerlik;
    assert.ok(Math.abs(ham - Math.SQRT1_2) < 1e-5);
    assert.ok(merkezli < ham - 0.1);
    o.merkezAyarla(true);
    assert.ok(Math.abs(o.puanlar(q)[0].benzerlik - merkezli) < 1e-9);
    assert.deepEqual(o.disaAktar(), onceki);
  } finally {
    delete globalThis.ATIK_MERKEZ;
  }
});

// ---- geçici Arka plan (bellekte) ---------------------------------------
test('geçici Arka plan: puanlarda görünür, kalıcı depoya/dışa aktarmaya/listeye girmez', () => {
  const o = yeni();
  assert.equal(o.durum().arkaPlanVar, false);
  assert.deepEqual(o.puanlar(rastgele(1)), []);
  const sonuc = o.geciciArkaPlan([rastgele(1), rastgele(2), rastgele(3)]);
  assert.equal(sonuc.ok, true);
  assert.equal(sonuc.ornek, 3);
  assert.equal(o.durum().arkaPlanVar, true);
  assert.equal(o.durum().geciciOrnek, 3);
  const p = o.puanlar(rastgele(1));
  assert.equal(p.length, 1);
  assert.equal(p[0].kategori, 'arkaplan');
  assert.ok(p[0].benzerlik > 0.5 && p[0].benzerlik < 0.9, 'top-3 ortalaması: 1 + iki ~0,5 örnek');
  assert.equal(o.tani(rastgele(1)), null, 'Arka plan tanınmış eşya sayılmaz');
  assert.deepEqual(o.disaAktar().urunler, []);
  assert.equal(o.liste().length, 0);
  assert.equal(o.durum().esyaSayisi, 0);
  assert.equal(o.durum().ornekSayisi, 0);
  o.geciciArkaPlanTemizle();
  assert.equal(o.durum().arkaPlanVar, false);
  assert.deepEqual(o.puanlar(rastgele(1)), []);
});

test('geçici Arka plan: bozuk girdiyi reddeder, öğretilmiş eşyayla birlikte çalışır', () => {
  const o = yeni();
  assert.equal(o.geciciArkaPlan([]).ok, false);
  assert.equal(o.geciciArkaPlan([[1, 2]]).ok, false);
  assert.equal(o.geciciArkaPlan([rastgele(1), rastgele(2, 1000)]).ok, false);
  assert.equal(o.durum().geciciOrnek, 0);
  assert.equal(o.ornekEkle('Kutu', 'kagit', rastgele(5)).ok, true);
  assert.equal(o.geciciArkaPlan([rastgele(9)]).ok, true);
  const kutu = o.tani(rastgele(5));
  assert.ok(kutu && kutu.ad === 'Kutu');
  assert.equal(o.puanlar(rastgele(9))[0].kategori, 'arkaplan');
  assert.equal(o.liste().length, 1);
});
