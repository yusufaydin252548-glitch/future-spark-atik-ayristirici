'use strict';
/* Doğrusal kafa (site/kafa.js) ve app.js entegrasyonu testleri.  Çalıştır:  node --test test/kafa-test.js
   Referans: test/kafa-sabit.json (gerçek MobileNet V2 vektörleri + Python/numpy ile hesaplanmış olasılıklar).
   Kamera ve model KULLANMAZ. app.js için window = globalThis takımı kullanılır. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.window = globalThis;
const site = (f) => path.join(__dirname, '..', 'site', f);
require(site('labels.js'));
require(site('ad-kurallari.js'));
require(site('ogret.js'));
require(site('kafa.js'));
require(site('app.js'));

const K = globalThis.AtikKafa;
const A = globalThis.AtikApp;
const sabit = require('./kafa-sabit.json');

test('kafa.js: JS olasılıkları Python (numpy) ile aynı (6 gerçek vektör)', () => {
  assert.equal(sabit.ornekler.length, 6);
  for (const o of sabit.ornekler) {
    const s = K.tahmin(o.vektor);
    assert.equal(s.ok, true);
    for (const c of K.SINIFLAR) {
      assert.ok(Math.abs(s.puanlar[c] - o.olasilik[c]) < 1e-6, `${c}: JS ${s.puanlar[c]} / Python ${o.olasilik[c]}`);
    }
    assert.equal(s.kategori, o.kategori);
    assert.ok(Math.abs(s.guven - Math.max(...Object.values(o.olasilik))) < 1e-6);
  }
});

test('kafa.js: olasılıklar 1\'e toplanır, vektör ölçeğinden bağımsız (L2 normalizasyon)', () => {
  const v = sabit.ornekler[1].vektor;
  const a = K.tahmin(v), b = K.tahmin(v.map((x) => x * 3.7));
  const toplam = Object.values(a.puanlar).reduce((x, y) => x + y, 0);
  assert.ok(Math.abs(toplam - 1) < 1e-9);
  for (const c of K.SINIFLAR) { assert.ok(Math.abs(a.puanlar[c] - b.puanlar[c]) < 1e-9); }
  assert.ok(K.tahmin(Float32Array.from(v)).ok, 'Float32Array de kabul edilir');
});

test('kafa.js: bozuk girdide istisna fırlatmaz, ok:false döner (negatif durumlar)', () => {
  const sifir = new Array(1280).fill(0);
  const nan = sabit.ornekler[0].vektor.slice(); nan[10] = NaN;
  const sonsuz = sabit.ornekler[0].vektor.slice(); sonsuz[5] = Infinity;
  const metin = sabit.ornekler[0].vektor.slice(); metin[3] = '0.5';
  for (const [ad, girdi, hata] of [
    ['null', null, 'boyut'], ['undefined', undefined, 'boyut'], ['boş dizi', [], 'boyut'], ['kısa', [1, 2, 3], 'boyut'],
    ['1024 boyut', new Array(1024).fill(0.1), 'boyut'], ['sıfır vektör', sifir, 'sifir-vektor'],
    ['NaN', nan, 'sayi-degil'], ['Infinity', sonsuz, 'sayi-degil'], ['metin sayı', metin, 'sayi-degil'], ['nesne', {}, 'boyut']
  ]) {
    const s = K.tahmin(girdi);
    assert.equal(s.ok, false, ad);
    assert.equal(s.hata, hata, ad);
  }
});

test('kafa.js: yalnızca MobileNet V2 alpha 1.0 için uygun', () => {
  assert.equal(K.uygun({ version: 2, alpha: 1.0 }), true);
  assert.equal(K.uygun({ version: 1, alpha: 1.0 }), false);
  assert.equal(K.uygun({ version: 2, alpha: 0.75 }), false);
  assert.equal(K.uygun(null), false);
  assert.equal(K.uygun({}), false);
});

test('app.js kafaTahmin: eşik üstü kategori, eşik altı belirsiz, kaynak model kalır', () => {
  const model = { kategori: 'diger', etiket: 'water bottle', guven: 0.4, ilk3: [{ etiket: 'water bottle', guven: 0.4 }], karisik: false, kaynak: 'model', urun: null };
  const kafa = { ok: true, kategori: 'plastik', guven: 0.85, puanlar: {} };
  const ust = A._test.kafaTahmin(model, kafa, 0.70);
  assert.equal(ust.kategori, 'plastik');
  assert.equal(ust.guven, 0.85);
  assert.equal(ust.kaynak, 'model');
  assert.equal(ust.urun, null);
  assert.equal(ust.etiket, 'water bottle', 'MobileNet etiketi ham etiket olarak korunur');
  assert.deepEqual(ust.ilk3, model.ilk3);
  const alt = A._test.kafaTahmin(model, { ok: true, kategori: 'cam', guven: 0.69, puanlar: {} }, 0.70);
  assert.equal(alt.kategori, 'belirsiz');
  assert.equal(alt.guven, 0.69);
  const tam = A._test.kafaTahmin(model, { ok: true, kategori: 'cam', guven: 0.70, puanlar: {} }, 0.70);
  assert.equal(tam.kategori, 'cam', 'eşit güven kabul edilir (>=)');
  for (const k of ['kagit', 'cam', 'plastik', 'diger']) {
    assert.equal(A._test.kafaTahmin(model, { ok: true, kategori: k, guven: 0.9, puanlar: {} }, 0.7).kategori, k);
  }
});

test('app.js kafaTahmin: bozuk kafa sonucunda model tahmini aynen döner (negatif durumlar)', () => {
  const model = { kategori: 'plastik', etiket: 'pop bottle', guven: 0.9, ilk3: [], karisik: false, kaynak: 'model', urun: null };
  for (const bozuk of [null, undefined, { ok: false, hata: 'boyut' }, { ok: true, kategori: 'metal', guven: 0.9 },
    { ok: true, kategori: 'cam', guven: NaN }, { ok: true, kategori: 'cam' }, { ok: true, kategori: 'arkaplan', guven: 0.9 }]) {
    assert.equal(A._test.kafaTahmin(model, bozuk, 0.7), model);
  }
});

test('app.js ayarla({kafaEsik}) ve durum(): sınırlar ve geçersiz değerler', () => {
  assert.equal(A.durum().kafaEsik, 0.7, 'varsayılan 0,70');
  assert.equal(A.durum().kafaEtkin, true);
  A.ayarla({ kafaEsik: 0.85 }); assert.equal(A.durum().kafaEsik, 0.85);
  A.ayarla({ kafaEsik: 5 }); assert.equal(A.durum().kafaEsik, 0.85, 'aralık dışı yok sayılır');
  A.ayarla({ kafaEsik: 0.1 }); assert.equal(A.durum().kafaEsik, 0.85, 'aralık dışı yok sayılır');
  A.ayarla({ kafaEsik: 'abc' }); assert.equal(A.durum().kafaEsik, 0.85);
  A.ayarla({ kafaEsik: null }); assert.equal(A.durum().kafaEsik, 0.85);
  A.ayarla({ kafaEsik: 0.3 }); assert.equal(A.durum().kafaEsik, 0.3, 'alt sınır kabul');
  A.ayarla({ kafaEsik: 0.99 }); assert.equal(A.durum().kafaEsik, 0.99, 'üst sınır kabul');
  A.ayarla({ esik: 0.6 }); assert.equal(A.durum().kafaEsik, 0.99, 'başka ayar kafayı değiştirmez');
  A.ayarla({ kafaEsik: 0.7 }); assert.equal(A.durum().kafaEsik, 0.7);
});

test('app.js: model V2 alpha 1.0 değilse kafa devre dışı (eski labels.js yolu)', () => {
  const eski = { ...A._test.modelAyari };
  try {
    A._test.modelAyari.version = 1;
    assert.equal(A.durum().kafaEtkin, false);
    A._test.modelAyari.version = 2; A._test.modelAyari.alpha = 0.75;
    assert.equal(A.durum().kafaEtkin, false);
  } finally {
    A._test.modelAyari.version = eski.version; A._test.modelAyari.alpha = eski.alpha;
  }
  assert.equal(A.durum().kafaEtkin, true);
});
