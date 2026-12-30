// Future Spark - app.js saf fonksiyon testleri (Node). Çalıştır: node --test site/_dev/saf-test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.ATIK_ETIKETLERI = {
  plastik: ['water bottle', 'pop bottle', 'plastic bag'],
  kagit: ['envelope', 'paper towel', 'carton'],
  cam: ['beer bottle', 'goblet']
};
require(path.join(__dirname, '..', 'app.js'));
const T = globalThis.AtikApp._test;
const tablo = globalThis.ATIK_ETIKETLERI;

test('kategoriBul: temel eşleşmeler', () => {
  assert.equal(T.kategoriBul('water bottle', tablo), 'plastik');
  assert.equal(T.kategoriBul('pop bottle, soda bottle', tablo), 'plastik');
  assert.equal(T.kategoriBul('envelope', tablo), 'kagit');
  assert.equal(T.kategoriBul('golden retriever', tablo), 'diger');
});

test('kategoriBul: büyük/küçük harf ve includes', () => {
  assert.equal(T.kategoriBul('Water Bottle', tablo), 'plastik');
  assert.equal(T.kategoriBul('PAPER TOWEL', tablo), 'kagit');
  assert.equal(T.kategoriBul('plastic bag, carrier bag', tablo), 'plastik');
});

test('kategoriBul: çoklu eşleşmede tabloda önce gelen kazanır', () => {
  const cakisan = { kagit: ['box'], plastik: ['box'] };
  assert.equal(T.kategoriBul('shoe box', cakisan), 'kagit');
  const ters = { plastik: ['box'], kagit: ['box'] };
  assert.equal(T.kategoriBul('shoe box', ters), 'plastik');
  // etiket iki kategoriyi de içeriyor, önce gelen plastik
  const t2 = { plastik: ['bottle'], kagit: ['carton'] };
  assert.equal(T.kategoriBul('bottle carton', t2), 'plastik');
});

test('kategoriBul: bozuk tablo -> diger, çökmez', () => {
  for (const t of [undefined, null, 5, 'x', [], {}, { plastik: 'water bottle' }, { plastik: [] }, { plastik: [''] }, { plastik: [' ', 3, null] }]) {
    assert.equal(T.kategoriBul('water bottle', t), 'diger', JSON.stringify(t));
  }
  assert.equal(T.kategoriBul('', tablo), 'diger');
  assert.equal(T.kategoriBul(undefined, tablo), 'diger');
  assert.equal(T.kategoriBul(null, tablo), 'diger');
});

test('kategoriBul: tanımsız kategori anahtarı yok sayılır, anahtar boşlukları kırpılır', () => {
  assert.equal(T.kategoriBul('metal can', { metal: ['can'] }), 'diger');
  assert.equal(T.kategoriBul('water bottle', { plastik: ['  Water Bottle '] }), 'plastik');
});

test('tabloHazirla: uyarı üretir', () => {
  assert.ok(T.tabloHazirla(undefined).uyarilar.length > 0);
  assert.ok(T.tabloHazirla({ metal: ['x'], plastik: ['a'] }).uyarilar.length > 0);
  assert.equal(T.tabloHazirla(tablo).uyarilar.length, 0);
});

test('tahminHazirla: eşik ve ilk3', () => {
  const s = [
    { className: 'water bottle', probability: 0.87 },
    { className: 'pop bottle, soda bottle', probability: 0.05 },
    { className: 'envelope', probability: 0.02 },
    { className: 'fazla', probability: 0.01 }
  ];
  const t = T.tahminHazirla(s, 0.5, tablo);
  assert.equal(t.kategori, 'plastik');
  assert.equal(t.etiket, 'water bottle');
  assert.equal(t.guven, 0.87);
  assert.equal(t.ilk3.length, 3);
  assert.deepEqual(t.ilk3[0], { etiket: 'water bottle', guven: 0.87 });
  // guven < esik -> belirsiz
  assert.equal(T.tahminHazirla(s, 0.9, tablo).kategori, 'belirsiz');
  // guven == esik -> belirsiz değil (< kuralı)
  assert.equal(T.tahminHazirla([{ className: 'envelope', probability: 0.5 }], 0.5, tablo).kategori, 'kagit');
  // boş/bozuk girdi
  assert.equal(T.tahminHazirla([], 0.5, tablo).kategori, 'belirsiz');
  assert.equal(T.tahminHazirla(null, 0.5, tablo).kategori, 'belirsiz');
  // bozuk tablo -> diger
  assert.equal(T.tahminHazirla(s, 0.5, undefined).kategori, 'diger');
});

function calistir(diziler, n) {
  let d = T.sayacBaslangic();
  const sayildiAdimlari = [];
  diziler.forEach((k, i) => {
    const r = T.sayacAdim(d, k, n);
    d = r.durum;
    if (r.sayildi) sayildiAdimlari.push(i);
  });
  return { d, sayildiAdimlari };
}

test('sayac: 4 art arda -> bir kez, 3 art arda -> sayılmaz', () => {
  assert.equal(calistir(['plastik', 'plastik', 'plastik']).d.sayac.toplam, 0);
  const r = calistir(['plastik', 'plastik', 'plastik', 'plastik']);
  assert.equal(r.d.sayac.plastik, 1);
  assert.equal(r.d.sayac.toplam, 1);
  assert.deepEqual(r.sayildiAdimlari, [3]);
});

test('sayac: aynı seri uzasa da yalnızca bir kez', () => {
  const r = calistir(Array(20).fill('kagit'));
  assert.equal(r.d.sayac.kagit, 1);
  assert.equal(r.d.sayac.toplam, 1);
});

test('sayac: belirsiz seriyi bozar ve sayılmaz', () => {
  const r = calistir(['plastik', 'plastik', 'belirsiz', 'plastik', 'plastik']);
  assert.equal(r.d.sayac.toplam, 0);
  const r2 = calistir(Array(4).fill('plastik').concat(['belirsiz'], Array(4).fill('plastik')));
  assert.equal(r2.d.sayac.plastik, 2);
  assert.equal(calistir(Array(10).fill('belirsiz')).d.sayac.toplam, 0);
});

test('sayac: kategori değişince yeni seri, yeniden aynıya dönünce tekrar sayılır', () => {
  const seq = [].concat(Array(4).fill('plastik'), Array(4).fill('kagit'), Array(4).fill('plastik'), Array(4).fill('diger'));
  const r = calistir(seq);
  assert.deepEqual(r.d.sayac, { plastik: 2, kagit: 1, cam: 0, diger: 1, toplam: 4 });
});

test('sayac: değişim serisi kesen kategori (p p p k p p p p)', () => {
  const r = calistir(['plastik', 'plastik', 'plastik', 'kagit', 'plastik', 'plastik', 'plastik', 'plastik']);
  assert.deepEqual(r.d.sayac, { plastik: 1, kagit: 0, cam: 0, diger: 0, toplam: 1 });
});

test('sayac: girdi değiştirilmez (saf)', () => {
  const d0 = T.sayacBaslangic();
  const kopya = JSON.parse(JSON.stringify(d0));
  T.sayacAdim(d0, 'plastik', 1);
  assert.deepEqual(d0, kopya);
});

test('sayac: bilinmeyen kategori sayılmaz', () => {
  assert.equal(calistir(Array(6).fill('metal')).d.sayac.toplam, 0);
});

test('sayiDogrula / ayarla sınırları', () => {
  assert.equal(T.sayiDogrula(0.5, [0.1, 0.95]), 0.5);
  assert.equal(T.sayiDogrula('0.6', [0.1, 0.95]), 0.6);
  assert.equal(T.sayiDogrula(0.1, [0.1, 0.95]), 0.1);
  assert.equal(T.sayiDogrula(0.95, [0.1, 0.95]), 0.95);
  for (const v of [0.05, 1, NaN, Infinity, '', ' ', 'abc', null, undefined, {}, [], true]) {
    assert.equal(T.sayiDogrula(v, [0.1, 0.95]), null, String(v));
  }
});

test('AtikApp.ayarla / durum / sayaciSifirla (tarayıcısız)', () => {
  const A = globalThis.AtikApp;
  assert.deepEqual(A.durum(), { durum: 'bosta', esik: 0.5, aralikMs: 300, sayac: { plastik: 0, kagit: 0, cam: 0, diger: 0, toplam: 0 }, ogretilenEsik: 0.8, ogretilenFark: 0.03, kafaEsik: 0.7, arkaPlanEsik: 0.8, merkez: false, kafaEtkin: false, esyaSayisi: 0 });
  A.ayarla({ esik: 0.7, aralikMs: 500 });
  assert.equal(A.durum().esik, 0.7);
  assert.equal(A.durum().aralikMs, 500);
  A.ayarla({ esik: 2, aralikMs: -5 });
  A.ayarla(null); A.ayarla('x'); A.ayarla(); A.ayarla({ esik: 'abc' });
  assert.equal(A.durum().esik, 0.7);
  assert.equal(A.durum().aralikMs, 500);
  A.ayarla({ esik: 0.3 });
  assert.equal(A.durum().esik, 0.3);
  assert.equal(A.durum().aralikMs, 500);
  A.sayaciSifirla();
  A.durdur(); // bostayken zararsız
  assert.equal(A.durum().durum, 'bosta');
});

test('kameraHatasiCevir: hata kodları', () => {
  const k = (name) => T.kameraHatasiCevir({ name }).hataKodu;
  assert.equal(k('NotAllowedError'), 'kamera-izni');
  assert.equal(k('PermissionDeniedError'), 'kamera-izni');
  assert.equal(k('SecurityError'), 'kamera-izni');
  assert.equal(k('NotFoundError'), 'kamera-yok');
  assert.equal(k('DevicesNotFoundError'), 'kamera-yok');
  assert.equal(k('NotReadableError'), 'kamera-mesgul');
  assert.equal(k('TrackStartError'), 'kamera-mesgul');
  assert.equal(k('KameraDestekYok'), 'guvensiz-adres');
  assert.equal(k('Garip'), 'bilinmeyen');
  assert.equal(T.kameraHatasiCevir(null).hataKodu, 'bilinmeyen');
  assert.ok(T.kameraHatasiCevir({ name: 'NotAllowedError' }).mesaj.length > 10);
});

test('kuralUygula', () => {
  assert.match(T.kuralUygula('plastik'), /plastik/);
  assert.match(T.kuralUygula('kagit'), /kâğıt/);
  assert.match(T.kuralUygula('diger'), /tanımlı değil/);
  assert.match(T.kuralUygula('cam'), /cam/);
  assert.equal(T.kuralUygula('belirsiz'), '');
});

test('cam kategorisi: eşleşme, sayaç', () => {
  assert.equal(T.kategoriBul('beer bottle', tablo), 'cam');
  assert.equal(T.kategoriBul('goblet', tablo), 'cam');
  assert.equal(T.tahminHazirla([{ className: 'goblet', probability: 0.8 }], 0.5, tablo).kategori, 'cam');
  let d = T.sayacBaslangic();
  for (let i = 0; i < T.ARDISIK_SAYI; i++) { d = T.sayacAdim(d, 'cam', T.ARDISIK_SAYI).durum; }
  assert.deepEqual(d.sayac, { plastik: 0, kagit: 0, cam: 1, diger: 0, toplam: 1 });
});

test('karisikMi: iki farklı atık kategorisi ilk 3 içinde yeterli güvendeyse', () => {
  const k = (liste) => T.tahminHazirla(liste, 0.5, tablo).karisik;
  // plastik + kâğıt, ikisi de >= 0.15
  assert.equal(k([{ className: 'water bottle', probability: 0.5 }, { className: 'envelope', probability: 0.3 }, { className: 'goblet', probability: 0.02 }]), true);
  // plastik + cam
  assert.equal(k([{ className: 'water bottle', probability: 0.4 }, { className: 'goblet', probability: 0.2 }]), true);
  // ikinci kategori çok düşük güvende
  assert.equal(k([{ className: 'water bottle', probability: 0.8 }, { className: 'envelope', probability: 0.05 }]), false);
  // aynı kategoriden iki sınıf karışık sayılmaz
  assert.equal(k([{ className: 'envelope', probability: 0.5 }, { className: 'carton', probability: 0.3 }]), false);
  // atık olmayan (diger) kategori karışık sayılmaz
  assert.equal(k([{ className: 'water bottle', probability: 0.5 }, { className: 'laptop', probability: 0.4 }]), false);
  // tahmin boşsa
  assert.equal(T.tahminHazirla([], 0.5, tablo).karisik === undefined || T.tahminHazirla([], 0.5, tablo).karisik === false, true);
});

test('baslat: tarayıcısız ortamda istisna fırlatmaz, Promise çözülür', async () => {
  const A = globalThis.AtikApp;
  const sonuc = await A.baslat(); // tf yok -> model-yuklenemedi
  assert.equal(sonuc.durum, 'hata');
});
