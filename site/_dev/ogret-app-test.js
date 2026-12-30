// Future Spark - app.js eşya öğretme entegrasyonunun TARAYICISIZ testleri (Node).
// Çalıştır: node --test site/_dev/ogret-app-test.js
// ogret.js + app.js birlikte yüklenir; tf/mobilenet/kamera yok. Model gerektiren kısımlar
// (embedding, tek geçiş, bellek) tarayıcı testindedir: ogret-test.html.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.ATIK_ETIKETLERI = {
  plastik: ['water bottle', 'pop bottle'],
  kagit: ['envelope', 'carton'],
  cam: ['perfume', 'goblet']
};
require(path.join(__dirname, '..', 'ogret.js'));
require(path.join(__dirname, '..', 'app.js'));
const A = globalThis.AtikApp;
const T = A._test;
const O = globalThis.AtikOgret;
const tablo = globalThis.ATIK_ETIKETLERI;

const sinif = [
  { className: 'water bottle', probability: 0.6 },
  { className: 'envelope', probability: 0.2 },
  { className: 'goblet', probability: 0.05 }
];
const eslesme = { id: 'e1', ad: 'Cam kavanoz', kategori: 'cam', benzerlik: 0.93 };

test('tahminHazirla: kaynak "model" ve urun null eklenir, eski alanlar aynen', () => {
  const t = T.tahminHazirla(sinif, 0.5, tablo);
  assert.equal(t.kaynak, 'model');
  assert.equal(t.urun, null);
  assert.equal(t.kategori, 'plastik');
  assert.equal(t.etiket, 'water bottle');
  assert.equal(t.guven, 0.6);
  assert.equal(t.ilk3.length, 3);
  assert.equal(typeof t.karisik, 'boolean');
  const bos = T.tahminHazirla([], 0.5, tablo);
  assert.equal(bos.kaynak, 'model');
  assert.equal(bos.urun, null);
  assert.equal(bos.kategori, 'belirsiz');
});

test('ogretilenTahmin: sözleşme 9.4 biçimi', () => {
  const m = T.tahminHazirla(sinif, 0.5, tablo);
  const t = T.ogretilenTahmin(m, eslesme);
  assert.equal(t.kaynak, 'ogretilen');
  assert.equal(t.kategori, 'cam');
  assert.equal(t.etiket, 'Cam kavanoz'); // çevrilmeden eşya adı
  assert.equal(t.guven, 0.93);
  assert.equal(t.karisik, false);
  assert.deepEqual(t.ilk3, m.ilk3); // ilk3 MobileNet'in
  assert.deepEqual(t.urun, { id: 'e1', ad: 'Cam kavanoz', kategori: 'cam', benzerlik: 0.93 });
  assert.deepEqual(Object.keys(t).sort(), ['etiket', 'guven', 'ilk3', 'karisik', 'kategori', 'kaynak', 'urun']);
});

test('ogretilenTahmin: guven < esik kuralı uygulanmaz, kategori diger olabilir, karışık model tahmini yok sayılır', () => {
  const karisik = T.tahminHazirla([{ className: 'water bottle', probability: 0.5 }, { className: 'envelope', probability: 0.4 }], 0.5, tablo);
  assert.equal(karisik.karisik, true);
  const t = T.ogretilenTahmin(karisik, { id: 'x', ad: 'Kalem', kategori: 'diger', benzerlik: 0.81 });
  assert.equal(t.kategori, 'diger');
  assert.equal(t.guven, 0.81);
  assert.equal(t.karisik, false);
  // model belirsiz olsa da öğretilen kazanır
  const belirsiz = T.tahminHazirla([{ className: 'x', probability: 0.01 }], 0.9, tablo);
  assert.equal(belirsiz.kategori, 'belirsiz');
  assert.equal(T.ogretilenTahmin(belirsiz, eslesme).kategori, 'cam');
});

test('ogretilenTahmin: bozuk eşleşme model tahminini aynen döndürür', () => {
  const m = T.tahminHazirla(sinif, 0.5, tablo);
  for (const e of [null, undefined, 5, 'x', {}, { id: 'a', ad: 'b', kategori: 'metal', benzerlik: 0.9 }, { id: 'a', ad: 'b', kategori: 'cam', benzerlik: NaN },
    { id: 5, ad: 'b', kategori: 'cam', benzerlik: 0.9 }, { id: 'a', ad: 7, kategori: 'cam', benzerlik: 0.9 }, { id: 'a', ad: 'b', kategori: 'arkaplan', benzerlik: 0.9 }]) {
    assert.equal(T.ogretilenTahmin(m, e), m);
  }
  assert.equal(T.ogretilenTahmin(m, { id: 'a', ad: 'b', kategori: 'cam', benzerlik: 1.7 }).guven, 1);
});

test('adetDogrula', () => {
  assert.equal(T.adetDogrula(undefined), 20);
  assert.equal(T.adetDogrula(5), 5);
  assert.equal(T.adetDogrula('7'), 7);
  assert.equal(T.adetDogrula(60), 60);
  for (const v of [0, -3, 61, 1.5, NaN, Infinity, 'abc', '', null, {}, []]) { assert.equal(T.adetDogrula(v), 20, String(v)); }
});

test('ogretHataKodu: yalnızca sözleşmedeki kodlar', () => {
  for (const k of ['kamera-kapali', 'mesgul', 'ad-gecersiz', 'kategori-gecersiz', 'ad-kategori-celisiyor', 'sinir-doldu', 'depolama-dolu', 'bilinmeyen']) {
    assert.equal(T.ogretHataKodu(k), k);
  }
  for (const k of ['vektor-gecersiz', 'vektor-boyutu', 'xyz', undefined, null, 5]) { assert.equal(T.ogretHataKodu(k), 'bilinmeyen'); }
});

test('analizlerAyni: tek geçiş doğrulama kuralı', () => {
  const emb = new Float32Array([1, 2, 3, 4]);
  const a = { emb, siniflar: [{ className: 'a', probability: 0.5 }, { className: 'b', probability: 0.3 }] };
  const kopya = () => ({ emb: new Float32Array(emb), siniflar: a.siniflar.map((s) => Object.assign({}, s)) });
  assert.equal(T.analizlerAyni(a, kopya()), true);
  const b1 = kopya(); b1.emb[0] = 1.5;
  assert.equal(T.analizlerAyni(a, b1), false);
  const b2 = kopya(); b2.siniflar[0].probability = 0.6;
  assert.equal(T.analizlerAyni(a, b2), false);
  const b3 = kopya(); b3.siniflar[1].className = 'z';
  assert.equal(T.analizlerAyni(a, b3), false);
  const b4 = kopya(); b4.emb = new Float32Array(3);
  assert.equal(T.analizlerAyni(a, b4), false);
  for (const x of [null, undefined, {}, { emb: new Float32Array(0), siniflar: [] }]) { assert.equal(T.analizlerAyni(a, x), false); }
});

test('ayarla({ogretilenEsik}) ve durum()', () => {
  assert.equal(A.durum().ogretilenEsik, 0.8);
  assert.equal(A.durum().esyaSayisi, 0);
  A.ayarla({ ogretilenEsik: 0.9 });
  assert.equal(A.durum().ogretilenEsik, 0.9);
  for (const v of [0.09, 1, 'x', NaN, null, undefined, {}]) { A.ayarla({ ogretilenEsik: v }); }
  assert.equal(A.durum().ogretilenEsik, 0.9);
  A.ayarla({ ogretilenEsik: '0.6' });
  assert.equal(A.durum().ogretilenEsik, 0.6);
  A.ayarla({ ogretilenEsik: 0.5 }); assert.equal(A.durum().ogretilenEsik, 0.5);
  A.ayarla({ ogretilenEsik: 0.99 }); assert.equal(A.durum().ogretilenEsik, 0.99);
  A.ayarla({ ogretilenEsik: 0.8 });
  assert.deepEqual(Object.keys(A.durum()).sort(), ['aralikMs', 'arkaPlanEsik', 'durum', 'esik', 'esyaSayisi', 'kafaEsik', 'kafaEtkin', 'merkez', 'ogretilenEsik', 'ogretilenFark', 'sayac']);
  // diğer ayarlar etkilenmez
  assert.equal(A.durum().esik, 0.5);
});

test('AtikApp.ogret: kamera kapalıyken ornekCek / arkaPlanCek reddedilir, Promise çözülür, olay gelir', async () => {
  const olaylar = [];
  globalThis.dispatchEvent = (e) => { olaylar.push(e); return true; };
  try {
    const r = await A.ogret.ornekCek('Kalem', 'plastik');
    assert.deepEqual(r, { ok: false, hata: 'kamera-kapali', mesaj: 'Önce kamerayı başlat.' });
    const r2 = await A.ogret.arkaPlanCek();
    assert.equal(r2.hata, 'kamera-kapali');
    const r3 = await A.ogret.ornekCek();
    assert.equal(r3.hata, 'kamera-kapali');
    const hatalar = olaylar.filter((e) => e.type === 'atik:ogret');
    assert.equal(hatalar.length, 3);
    for (const e of hatalar) {
      assert.deepEqual(Object.keys(e.detail).sort(), ['asama', 'hata', 'hedef', 'mesaj', 'urun', 'yapilan']);
      assert.equal(e.detail.asama, 'hata');
      assert.equal(e.detail.hata, 'kamera-kapali');
    }
    assert.equal(O.liste().length, 0); // hiçbir şey kaydedilmedi
  } finally {
    delete globalThis.dispatchEvent;
  }
});

test('AtikApp.ogret: liste / sil / tumunuSil / disaAktar / iceAktar Promise döner, istisna fırlatmaz', async () => {
  O.modelAyarla({ version: 2, alpha: 1 });
  const v = Array.from({ length: 32 }, (_, i) => (i % 5) + 1);
  assert.equal(O.ornekEkle('Kalem', 'plastik', v).ok, true);
  O.ornekEkle('Arka plan', 'arkaplan', v.map((x) => 6 - x));

  const p = A.ogret.liste();
  assert.ok(p instanceof Promise);
  const l = await p;
  assert.ok(Array.isArray(l));
  assert.equal(l.length, 2);
  assert.equal(l.ok, true);          // hem dizi hem { ok, esyalar }
  assert.equal(l.esyalar.length, 2);
  assert.equal(JSON.stringify(l).includes('"ok"'), false);
  assert.equal(A.durum().esyaSayisi, 1); // arka plan eşya sayılmaz

  const d = await A.ogret.disaAktar();
  assert.equal(d.ok, true);
  assert.equal(JSON.stringify(d).includes('"ok"'), false);
  assert.equal(d.surum, 1);
  assert.equal(d.urunler.length, 2);

  assert.equal((await A.ogret.sil('yok')).ok, false);
  assert.equal((await A.ogret.sil(l[0].id)).ok, true);
  assert.equal((await A.ogret.tumunuSil()).ok, true);
  assert.equal((await A.ogret.liste()).length, 0);

  const ic = await A.ogret.iceAktar(d);
  assert.deepEqual([ic.ok, ic.eklenen, ic.atlanan], [true, 2, 0]);
  assert.equal(A.durum().esyaSayisi, 1);
  for (const kotu of [null, undefined, 5, 'x', {}, [], { surum: 1 }]) {
    const r = await A.ogret.iceAktar(kotu);
    assert.equal(r.ok, false);
  }
  assert.equal((await A.ogret.liste()).length, 2);
  await A.ogret.tumunuSil();
});

test('AtikApp.ogret: her yöntem reddedilmeyen Promise döner (tuhaf girdilerle)', async () => {
  const tuhaf = [undefined, null, 0, NaN, '', 'x', {}, [], () => 1, Symbol('s'), 10n];
  for (const a of tuhaf) {
    for (const [ad, f] of [['ornekCek', () => A.ogret.ornekCek(a, a, a)], ['arkaPlanCek', () => A.ogret.arkaPlanCek(a)],
      ['liste', () => A.ogret.liste()], ['sil', () => A.ogret.sil(a)], ['tumunuSil', () => A.ogret.tumunuSil()],
      ['disaAktar', () => A.ogret.disaAktar()], ['iceAktar', () => A.ogret.iceAktar(a)]]) {
      let p;
      assert.doesNotThrow(() => { p = f(); }, ad);
      assert.ok(p instanceof Promise, ad);
      await assert.doesNotReject(p, ad);
    }
  }
});

test('ogret.js yüklü değilse AtikApp.ogret güvenle { ok:false } döner', async () => {
  const saklanan = globalThis.AtikOgret;
  delete globalThis.AtikOgret;
  try {
    assert.equal((await A.ogret.ornekCek('a', 'cam')).ok, false);
    assert.equal((await A.ogret.sil('x')).ok, false);
    assert.equal((await A.ogret.iceAktar({})).ok, false);
    assert.equal((await A.ogret.liste()).length, 0);
    assert.equal(A.durum().esyaSayisi, 0);
  } finally {
    globalThis.AtikOgret = saklanan;
  }
});

test('baslat: tarayıcısız ortamda istisna fırlatmaz (öğretme modülü yüklüyken de)', async () => {
  const s = await A.baslat();
  assert.equal(s.durum, 'hata');
  assert.equal((await A.ogret.ornekCek('Kalem', 'plastik')).hata, 'kamera-kapali');
});
