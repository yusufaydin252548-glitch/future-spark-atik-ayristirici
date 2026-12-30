'use strict';
/* Ortak havuz sunucusu testleri.  Çalıştır:  node --test test/sunucu-test.js
   Çekirdek mantık bellek deposuyla, uçtan uca API düzeyinde sınanır; ayrıca Netlify bağdaştırıcısı (Request/Response),
   Blobs deposu (sahte store ile) ve yerel HTTP sunucusu sınanır.
   Gerçek Netlify ya da gerçek Blobs hizmeti bu testlerde KULLANILMAZ. */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { olustur, SINIRLAR, yolAyikla } = require('../netlify/lib/cekirdek.js');
const { bellekDeposu, blobsDeposu, DepoHatasi } = require('../netlify/lib/depo.js');
const { sunucuOlustur } = require('../sunucu/yerel-sunucu.js');

const PIN = 'Kivilcim-2468';
const MODEL = { version: 2, alpha: 1 };

/* ---------- yardımcılar ---------- */
function vektor(tohum, boyut = 1280) {
  let t = (tohum * 2654435761) >>> 0;
  const rnd = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  const x = Array.from({ length: boyut }, () => rnd());
  const norm = Math.sqrt(x.reduce((a, b) => a + b * b, 0));
  const q = Int8Array.from(x.map((d) => Math.round((d / norm) * 127)));
  return Buffer.from(q.buffer).toString('base64');
}
const adN = (i) => 'Kutu ' + i;
function vektorler(n, baslangic = 1, boyut = 1280) { return Array.from({ length: n }, (_, i) => vektor(baslangic + i, boyut)); }

let istemciSayac = 0;
function yeniIstemci() { istemciSayac += 1; return 'istemci-' + String(istemciSayac).padStart(10, '0') + 'abcdef'; }

function kur(secenek = {}) {
  const saat = { simdi: 1700000000000 };
  const depo = secenek.depo || bellekDeposu();
  const gunlukler = [];
  const c = olustur({
    depo, pin: () => (Object.prototype.hasOwnProperty.call(secenek, 'pin') ? secenek.pin : PIN), simdi: () => saat.simdi,
    gunluk: (m) => gunlukler.push(m)
  });
  async function api(yontem, yol, o = {}) {
    const govde = o.govde === undefined ? null : (typeof o.govde === 'string' ? o.govde : JSON.stringify(o.govde));
    return c.isle({ yontem, yol, sorgu: o.sorgu || {}, pin: o.pin === undefined ? null : o.pin, govde, ip: o.ip || '10.0.0.1' });
  }
  const gonder = (ek = {}, o = {}) => api('POST', 'esyalar', Object.assign({ govde: Object.assign({
    istemci: yeniIstemci(), ad: 'Cam kavanoz', kategori: 'cam', model: MODEL, v: vektorler(3)
  }, ek) }, o));
  const egitmen = (yontem, yol, govde, pin = PIN) => api(yontem, yol, { pin, govde });
  return { c, depo, saat, api, gonder, egitmen, gunlukler };
}

/* ---------- temel akış ---------- */
test('akış: gönder -> bekleyen -> PIN denetimi -> onayla -> öğrenci görür -> sürüm -> degisti:false', async () => {
  const { api, gonder, egitmen } = kur();

  // Başlangıç: boş havuz
  let r = await api('GET', 'esyalar', { sorgu: {} });
  assert.equal(r.durum, 200);
  assert.deepEqual(r.govde, { ok: true, surum: 0, degisti: true, model: null, esyalar: [] });
  assert.equal(r.basliklar['Content-Type'], 'application/json; charset=utf-8');
  assert.equal(r.basliklar['Cache-Control'], 'no-store');

  // Gönder
  const g = await gonder({ istemci: yeniIstemci(), ad: '  Cam   kavanoz ' });
  assert.equal(g.durum, 201);
  assert.equal(g.govde.ok, true);
  assert.equal(g.govde.durum, 'bekliyor');
  assert.match(g.govde.id, /^[a-f0-9]{24}$/);
  const id = g.govde.id;

  // Öğrenci durumu
  r = await api('GET', 'durum', { sorgu: { id } });
  assert.deepEqual(r.govde, { ok: true, durum: 'bekliyor' });

  // Henüz herkese görünmez
  r = await api('GET', 'esyalar', { sorgu: {} });
  assert.equal(r.govde.esyalar.length, 0);

  // Eğitmen uçları PIN'siz: reddedilir
  r = await api('GET', 'bekleyen', {});
  assert.equal(r.durum, 401); assert.equal(r.govde.hata, 'pin-gerekli'); assert.equal(r.govde.ok, false); assert.equal(typeof r.govde.mesaj, 'string');
  // Yanlış PIN
  r = await api('GET', 'bekleyen', { pin: 'yanlis' });
  assert.equal(r.durum, 401); assert.equal(r.govde.hata, 'pin-yanlis');
  // Doğru PIN
  r = await api('GET', 'bekleyen', { pin: PIN });
  assert.equal(r.durum, 200);
  assert.equal(r.govde.bekleyen.length, 1);
  const b = r.govde.bekleyen[0];
  assert.equal(b.id, id); assert.equal(b.ad, 'Cam kavanoz'); assert.equal(b.kategori, 'cam'); assert.equal(b.ornek, 3);
  assert.equal(b.istemci.length, 6);
  assert.equal(b.kuralSonucu.ok, true);
  assert.ok(!isNaN(Date.parse(b.zaman)));
  assert.equal(r.govde.onayli.length, 0);
  assert.ok(!JSON.stringify(r.govde).includes('"v"'), 'bekleyen listesi vektör içermemeli');

  // Onayla
  r = await egitmen('POST', 'onayla', { id });
  assert.equal(r.durum, 200); assert.equal(r.govde.surum, 1);
  const grup = r.govde.id;

  // Öğrenci GET: görünür, sürüm 1
  r = await api('GET', 'esyalar', { sorgu: { surum: '0' } });
  assert.equal(r.govde.degisti, true); assert.equal(r.govde.surum, 1);
  assert.deepEqual(r.govde.model, MODEL);
  assert.equal(r.govde.esyalar.length, 1);
  const e = r.govde.esyalar[0];
  assert.equal(e.id, grup); assert.equal(e.ad, 'Cam kavanoz'); assert.equal(e.kategori, 'cam'); assert.equal(e.ornek, 3); assert.equal(e.v.length, 3);
  assert.equal(Buffer.from(e.v[0], 'base64').length, 1280);

  // degisti:false
  r = await api('GET', 'esyalar', { sorgu: { surum: '1' } });
  assert.deepEqual(r.govde, { ok: true, surum: 1, degisti: false });
  r = await api('GET', 'esyalar', { sorgu: { surum: '2' } });  // ileri sürüm bile "değişti" sayılır
  assert.equal(r.govde.degisti, true);
  r = await api('GET', 'esyalar', { sorgu: { surum: 'abc' } });
  assert.equal(r.govde.degisti, true);

  // Durum: onaylı. Bekleyen listesi boş, onaylı listesi vektörsüz
  r = await api('GET', 'durum', { sorgu: { id } });
  assert.equal(r.govde.durum, 'onayli');
  r = await api('GET', 'bekleyen', { pin: PIN });
  assert.equal(r.govde.bekleyen.length, 0); assert.equal(r.govde.onayli.length, 1);
  assert.ok(!JSON.stringify(r.govde).includes('"v"'));

  // Aynı gönderim tekrar: zaten onaylı, değişiklik yok
  r = await gonder({ istemci: undefined });
  assert.equal(r.durum, 400); // istemci eksik
});

test('aynı istemci aynı gönderimi tekrarlarsa örnekler eklenir (en çok 60); onaylıysa değişiklik yok', async () => {
  const { api, gonder, egitmen, saat } = kur();
  const ist = yeniIstemci();
  let r = await gonder({ istemci: ist, v: vektorler(10, 1) });
  assert.equal(r.durum, 201); const id = r.govde.id;
  r = await gonder({ istemci: ist, v: vektorler(10, 100) });
  assert.equal(r.durum, 200); assert.equal(r.govde.ornek, 20); assert.equal(r.govde.id, id);
  r = await gonder({ istemci: ist, v: vektorler(10, 1) }); // aynı örnekler: eklenmez
  assert.equal(r.govde.ornek, 20);
  for (let i = 0; i < 5; i++) { r = await gonder({ istemci: ist, v: vektorler(10, 1000 + i * 10) }); }
  // hız sınırı (6/dk) devreye girer; zamanı ilerletip devam et
  assert.ok([200, 429].includes(r.durum));
  const bl = await api('GET', 'bekleyen', { pin: PIN });
  assert.ok(bl.govde.bekleyen[0].ornek <= 60);
  // onayla; sonra aynı istemci tekrar gönderirse "onayli" döner ve havuz değişmez
  saat.simdi += 61000;
  r = await egitmen('POST', 'onayla', { id }); assert.equal(r.durum, 200);
  const once = await api('GET', 'esyalar', { sorgu: {} });
  r = await gonder({ istemci: ist, v: vektorler(3, 5000) });
  assert.equal(r.durum, 200); assert.equal(r.govde.durum, 'onayli');
  const sonra = await api('GET', 'esyalar', { sorgu: {} });
  assert.deepEqual(sonra.govde, once.govde);
});

test('60 örnek sınırı: tek gönderimde 61 örnek reddedilir, birleşimde 60 üstü kırpılır', async () => {
  const { gonder, api } = kur();
  let r = await gonder({ v: vektorler(61, 1) });
  assert.equal(r.durum, 400); assert.equal(r.govde.hata, 'vektor-gecersiz');
  const ist = yeniIstemci();
  r = await gonder({ istemci: ist, v: vektorler(40, 1) }); assert.equal(r.durum, 201);
  r = await gonder({ istemci: ist, v: vektorler(40, 500) }); assert.equal(r.govde.ornek, 60);
  const b = await api('GET', 'bekleyen', { pin: PIN });
  assert.equal(b.govde.bekleyen[0].ornek, 60);
});

test('aynı ad ve kategori farklı istemcilerden: onayda tek grupta birleşir', async () => {
  const { api, gonder, egitmen, saat } = kur();
  const a = await gonder({ ad: 'Süt kutusu', kategori: 'kagit', v: vektorler(5, 1) });
  const b = await gonder({ ad: 'süt KUTUSU', kategori: 'kagit', v: vektorler(5, 100) });
  assert.notEqual(a.govde.id, b.govde.id);
  let r = await egitmen('POST', 'onayla', { id: a.govde.id }); const grup = r.govde.id;
  r = await egitmen('POST', 'onayla', { id: b.govde.id });
  assert.equal(r.govde.id, grup);
  r = await api('GET', 'esyalar', { sorgu: {} });
  assert.equal(r.govde.esyalar.length, 1);
  assert.equal(r.govde.esyalar[0].ornek, 10);
  assert.equal(r.govde.surum, 2);
  // Farklı kategori ayrı eşyadır
  const c = await gonder({ ad: 'Süt kutusu', kategori: 'plastik', v: vektorler(2, 7) });
  r = await egitmen('POST', 'onayla', { id: c.govde.id });
  assert.notEqual(r.govde.id, grup);
  r = await api('GET', 'esyalar', { sorgu: {} });
  assert.equal(r.govde.esyalar.length, 2);
  void saat;
});

test('reddet, sil, durum ve yeniden gönderim', async () => {
  const { api, gonder, egitmen } = kur();
  const ist = yeniIstemci();
  let g = await gonder({ istemci: ist, ad: 'Plastik şişe', kategori: 'plastik' });
  let r = await egitmen('POST', 'reddet', { id: g.govde.id });
  assert.equal(r.durum, 200);
  r = await api('GET', 'durum', { sorgu: { id: g.govde.id } });
  assert.equal(r.govde.durum, 'reddedildi');
  // aynı gönderim tekrar: reddedilmiş
  r = await gonder({ istemci: ist, ad: 'Plastik şişe', kategori: 'plastik' });
  assert.equal(r.durum, 409); assert.equal(r.govde.hata, 'reddedilmis');
  // reddedilen bulunamaz
  r = await egitmen('POST', 'reddet', { id: g.govde.id });
  assert.equal(r.durum, 404);

  // onaylı sil: sürüm artar, durum "yok" olur
  g = await gonder({ ad: 'Tabak', kategori: 'cam' });
  r = await egitmen('POST', 'onayla', { id: g.govde.id }); const grup = r.govde.id; const s1 = r.govde.surum;
  r = await egitmen('POST', 'sil', { id: grup });
  assert.equal(r.durum, 200); assert.equal(r.govde.surum, s1 + 1);
  r = await api('GET', 'esyalar', { sorgu: {} });
  assert.equal(r.govde.esyalar.length, 0);
  r = await api('GET', 'durum', { sorgu: { id: g.govde.id } });
  assert.equal(r.govde.durum, 'yok');
  r = await egitmen('POST', 'sil', { id: grup });
  assert.equal(r.durum, 404);

  // silinen eşya aynı istemciyle yeniden gönderilebilir
  const ist2 = yeniIstemci();
  g = await gonder({ istemci: ist2, ad: 'Bardak', kategori: 'cam' });
  r = await egitmen('POST', 'onayla', { id: g.govde.id });
  await egitmen('POST', 'sil', { id: r.govde.id });
  g = await gonder({ istemci: ist2, ad: 'Bardak', kategori: 'cam' });
  assert.equal(g.durum, 201);

  // bekleyen sil (onaysız kaldırma)
  g = await gonder({ ad: 'Kitap', kategori: 'kagit' });
  r = await egitmen('POST', 'sil', { id: g.govde.id });
  assert.equal(r.durum, 200);
  r = await api('GET', 'durum', { sorgu: { id: g.govde.id } });
  assert.equal(r.govde.durum, 'yok');
});

test('sıfırla: onay kelimesi şart, her şeyi siler, sürüm artar, model sıfırlanır', async () => {
  const { api, gonder, egitmen } = kur();
  const g = await gonder({ ad: 'Defter', kategori: 'kagit' });
  await egitmen('POST', 'onayla', { id: g.govde.id });
  await gonder({ ad: 'Kalem', kategori: 'plastik' });
  let r = await egitmen('POST', 'sifirla', { onay: 'sifirla' });
  assert.equal(r.durum, 400); assert.equal(r.govde.hata, 'onay-gerekli');
  r = await egitmen('POST', 'sifirla', {});
  assert.equal(r.durum, 400);
  r = await egitmen('POST', 'sifirla', '{bozuk');
  assert.equal(r.durum, 400);
  const once = (await api('GET', 'esyalar', { sorgu: {} })).govde.surum;
  r = await egitmen('POST', 'sifirla', { onay: 'SIFIRLA' });
  assert.equal(r.durum, 200); assert.ok(r.govde.silinen >= 4); assert.equal(r.govde.surum, once + 1);
  r = await api('GET', 'esyalar', { sorgu: {} });
  assert.equal(r.govde.esyalar.length, 0); assert.equal(r.govde.model, null);
  r = await api('GET', 'bekleyen', { pin: PIN });
  assert.equal(r.govde.bekleyen.length, 0); assert.equal(r.govde.onayli.length, 0);
  // model sıfırlandığı için farklı bir model artık kabul edilir
  const y = await gonder({ model: { version: 1, alpha: 1 }, v: vektorler(2, 1, 1024) });
  assert.equal(y.durum, 201);
});

/* ---------- ad kuralları sunucuda yeniden uygulanır ---------- */
test('uygunsuz, kişisel bilgi içeren ve HTML içeren adlar sunucuda reddedilir (400, kural kodu)', async () => {
  const { gonder, api } = kur();
  const yasak = Buffer.from('c2lrdGly', 'base64').toString();
  let r = await gonder({ ad: yasak });
  assert.equal(r.durum, 400); assert.equal(r.govde.hata, 'yasakli');
  assert.ok(!r.govde.mesaj.toLowerCase().includes(yasak));
  r = await gonder({ ad: '05321234567' }); assert.equal(r.govde.hata, 'kisisel-bilgi');
  r = await gonder({ ad: '<img src=x onerror=alert(1)>' }); assert.equal(r.durum, 400); assert.equal(r.govde.hata, 'karakter');
  r = await gonder({ ad: '<script>alert(1)</script>' }); assert.equal(r.durum, 400);
  r = await gonder({ ad: 'A' }); assert.equal(r.govde.hata, 'kisa');
  r = await gonder({ ad: '' }); assert.equal(r.govde.hata, 'bos');
  r = await gonder({ ad: 'x'.repeat(31) }); assert.equal(r.govde.hata, 'uzun');
  r = await gonder({ ad: 'aaaa' }); assert.equal(r.govde.hata, 'tekrar');
  r = await gonder({ ad: '1234' }); assert.equal(r.govde.hata, 'sadece-sayi');
  r = await gonder({ ad: null }); assert.equal(r.govde.hata, 'bos');
  r = await gonder({ ad: 5 }); assert.equal(r.durum, 400);
  r = await gonder({ ad: { toString: 1 } }); assert.equal(r.durum, 400);
  r = await gonder({ ad: ['Cam kavanoz'] }); assert.equal(r.durum, 400);
  const b = await api('GET', 'bekleyen', { pin: PIN });
  assert.equal(b.govde.bekleyen.length, 0);
});

test('kategori ve alan doğrulaması', async () => {
  const { gonder } = kur();
  for (const k of ['arkaplan', 'metal', '', null, 5, 'PLASTIK', ['cam'], {}]) {
    const r = await gonder({ kategori: k });
    assert.equal(r.durum, 400, JSON.stringify(k)); assert.equal(r.govde.hata, 'kategori-gecersiz');
  }
  for (const i of [undefined, '', 'kisa', 'x'.repeat(41), 'bosluk iceren istemci kimligi', 5, null, 'ü'.repeat(20)]) {
    const r = await gonder({ istemci: i });
    assert.equal(r.durum, 400, JSON.stringify(i)); assert.equal(r.govde.hata, 'gecersiz-istek');
  }
  for (const m of [undefined, null, 5, 'x', [], {}, { version: 2 }, { alpha: 1 }, { version: '2', alpha: 1 }, { version: 2, alpha: NaN }, { version: 99, alpha: 1 }, { version: 2, alpha: 0 }, { version: 2, alpha: 1000 }]) {
    const r = await gonder({ model: m });
    assert.equal(r.durum, 400, JSON.stringify(m)); assert.equal(r.govde.hata, 'model-gecersiz');
  }
});

/* ---------- vektör doğrulama ---------- */
test('vektör doğrulaması: sayı, bozuk base64, boyut, model uyumu, norm, değer aralığı', async () => {
  const { gonder } = kur();
  const hatali = async (v, kod = 'vektor-gecersiz', model) => {
    const r = await gonder(model ? { v, model } : { v });
    assert.equal(r.durum, 400, String(JSON.stringify(v)).slice(0, 80)); assert.equal(r.govde.hata, kod);
  };
  await hatali([]);
  await hatali(undefined); await hatali(null); await hatali('abc'); await hatali(5); await hatali({}); await hatali({ length: 2 });
  await hatali([5]); await hatali([null]); await hatali([['a']]); await hatali([{}]);
  await hatali(['']); await hatali(['!!!!!!!!']); await hatali(['abc']);               // bozuk/kısa
  await hatali([vektor(1) + '=']);                                                      // uzunluk 4'ün katı değil
  await hatali([vektor(1).slice(0, -4)]);                                               // boyut modelle uyumsuz (1276 bayt)
  await hatali([vektor(1, 1024)]);                                                      // v2 modeli 1280 olmalı
  await hatali([vektor(1), vektor(2, 1024)]);                                           // tutarsız boyut
  await hatali([vektor(1).slice(0, 10) + '!' + vektor(1).slice(11)]);                   // geçersiz karakter
  await hatali([Buffer.alloc(1280).toString('base64')]);                                // hepsi sıfır: norm yok
  await hatali([Buffer.alloc(1280, 127).toString('base64')]);                           // norm çok büyük
  const sekiz = Buffer.alloc(1280); sekiz[0] = 0x80; sekiz[1] = 127;
  await hatali([sekiz.toString('base64')]);                                              // -128 geçersiz
  await hatali(['A'.repeat(8200)]);                                                     // çok uzun metin
  await hatali([vektor(1, 2)]);                                                         // 2 baytlık (çok kısa)
  await hatali(Array(61).fill(vektor(1)));
  await hatali([vektor(1, 8192)]);                                                      // boyut üst sınırı aşıldı
  // doğru boyutta ama bilinmeyen modelde olur
  const ok = await gonder({ model: { version: 3, alpha: 0.5 }, v: [vektor(1, 768)] });
  assert.equal(ok.durum, 201);
});

test('model uyumsuzluğu: havuzun modeli ilk gönderimle belirlenir (409)', async () => {
  const { gonder } = kur();
  assert.equal((await gonder({ model: { version: 2, alpha: 1 } })).durum, 201);
  let r = await gonder({ model: { version: 1, alpha: 1 }, v: vektorler(2, 1, 1024) });
  assert.equal(r.durum, 409); assert.equal(r.govde.hata, 'model-uyumsuz');
  r = await gonder({ model: { version: 2, alpha: 0.5 } });
  assert.equal(r.durum, 409);
  // aynı model ama farklı boyut (bilinmeyen modelde)
  const kur2 = kur();
  assert.equal((await kur2.gonder({ model: { version: 3, alpha: 0.5 }, v: [vektor(1, 768)] })).durum, 201);
  r = await kur2.gonder({ model: { version: 3, alpha: 0.5 }, v: [vektor(1, 512)] });
  assert.equal(r.durum, 409);
});

/* ---------- gövde sınırı ve kötü niyetli girdi ---------- */
test('gövde 1 MB sınırı ve bozuk JSON', async () => {
  const { api, gonder } = kur();
  const buyuk = JSON.stringify({ istemci: yeniIstemci(), ad: 'Cam kavanoz', kategori: 'cam', model: MODEL, v: [vektor(1)], pislik: 'x'.repeat(1000001) });
  let r = await api('POST', 'esyalar', { govde: buyuk });
  assert.equal(r.durum, 413); assert.equal(r.govde.hata, 'govde-buyuk');
  r = await api('POST', 'esyalar', { govde: 'x'.repeat(1000001) }); assert.equal(r.durum, 413);
  r = await api('POST', 'esyalar', { govde: '{bozuk' }); assert.equal(r.durum, 400); assert.equal(r.govde.hata, 'gecersiz-json');
  r = await api('POST', 'esyalar', { govde: '' }); assert.equal(r.durum, 400);
  r = await api('POST', 'esyalar', {}); assert.equal(r.durum, 400); // gövde yok
  for (const g of ['[]', 'null', '"metin"', '5', 'true', '[{"ad":"x"}]']) {
    r = await api('POST', 'esyalar', { govde: g }); assert.equal(r.durum, 400, g); assert.equal(r.govde.hata, 'gecersiz-istek');
  }
  // Adaptör "gövde çok büyük" bildirirse
  r = await (olustur({ depo: bellekDeposu(), pin: () => PIN })).isle({ yontem: 'POST', yol: 'esyalar', sorgu: {}, pin: null, govde: null, govdeBuyuk: true, ip: '1.1.1.1' });
  assert.equal(r.durum, 413);
  // Tam sınırda geçerli bir gövde kabul edilir (60 vektör x 4096 boyut ≈ 328 KB)
  const dev = await gonder({ model: { version: 3, alpha: 2 }, v: vektorler(60, 1, 4096) });
  assert.equal(dev.durum, 201);
});

test('kötü niyetli girdiler: __proto__, constructor, iç içe nesne, yanlış tipler, rota adı hileleri', async () => {
  const { api, c } = kur();
  const ist = yeniIstemci();
  const govde = '{"__proto__":{"admin":true,"polluted":1},"constructor":{"prototype":{"x":1}},"istemci":"' + ist + '","ad":"Cam kavanoz","kategori":"cam","model":{"version":2,"alpha":1,"__proto__":{"y":1}},"v":["' + vektor(1) + '"]}';
  let r = await api('POST', 'esyalar', { govde });
  assert.ok([201, 400].includes(r.durum));
  assert.equal({}.admin, undefined); assert.equal({}.polluted, undefined); assert.equal(Object.prototype.y, undefined); assert.equal(Object.prototype.x, undefined);
  // iç içe çok derin JSON
  const derin = '['.repeat(5000) + ']'.repeat(5000);
  r = await api('POST', 'esyalar', { govde: derin }); assert.ok(r.durum >= 400 && r.durum < 500);
  // v içinde nesne sayıları, ad içinde nesne
  r = await api('POST', 'esyalar', { govde: { istemci: yeniIstemci(), ad: { a: 1 }, kategori: 'cam', model: MODEL, v: [vektor(1)] } }); assert.equal(r.durum, 400);
  // rota adı hileleri
  for (const yol of ['constructor', '__proto__', 'hasOwnProperty', 'toString', '', 'ESYALAR/../x', 'esyalar%2f', 'x'.repeat(5000), 'api', 'netlify']) {
    r = await c.isle({ yontem: 'GET', yol, sorgu: {}, pin: PIN, govde: null, ip: '1.1.1.1' });
    assert.ok(r.durum === 404 || (yol.toLowerCase() === 'esyalar/../x' && r.durum === 404), yol + ' -> ' + r.durum);
  }
  // yöntem hileleri
  for (const y of ['GET', 'PUT', 'DELETE', 'HEAD', 'OPTIONS', 'PATCH', 'constructor', '', undefined]) {
    r = await c.isle({ yontem: y, yol: 'onayla', sorgu: {}, pin: PIN, govde: '{}', ip: '1.1.1.1' });
    assert.equal(r.durum, 405, String(y)); assert.ok(r.basliklar.Allow);
  }
  r = await c.isle({ yontem: 'DELETE', yol: 'esyalar', sorgu: {}, pin: null, govde: null, ip: '1' }); assert.equal(r.durum, 405);
  // id hileleri (eğitmen uçları)
  for (const id of ['../x', 'bekleyen/x', '__proto__', 'constructor', '', null, 5, ['a'], { a: 1 }, 'A'.repeat(24), 'g'.repeat(24), 'a'.repeat(25), 'a'.repeat(23)]) {
    for (const yol of ['onayla', 'reddet', 'sil']) {
      r = await api('POST', yol, { pin: PIN, govde: { id } });
      assert.equal(r.durum, 400, yol + ' ' + JSON.stringify(id));
    }
  }
  r = await api('GET', 'durum', { sorgu: { id: '../../x' } }); assert.equal(r.durum, 400);
  r = await api('GET', 'durum', { sorgu: {} }); assert.equal(r.durum, 400);
  r = await api('GET', 'durum', { sorgu: { id: 'a'.repeat(24) } }); assert.equal(r.govde.durum, 'yok');
  // sürüm parametresi hileleri
  for (const s of ['__proto__', '-1', '1e9', '1'.repeat(40), '0x10', ' 1', '']) {
    r = await api('GET', 'esyalar', { sorgu: { surum: s } }); assert.equal(r.durum, 200);
  }
  r = await api('POST', 'onayla', { pin: PIN, govde: '[]' }); assert.equal(r.durum, 400);
  r = await api('POST', 'onayla', { pin: PIN, govde: 'x'.repeat(2000000) }); assert.equal(r.durum, 413);
});

/* ---------- hız sınırı ---------- */
test('istemci başına dakikada 6 gönderim; süre dolunca açılır; IP sınırı ayrı', async () => {
  const { gonder, saat } = kur();
  const ist = yeniIstemci();
  const kodlar = [];
  for (let i = 0; i < 8; i++) { kodlar.push((await gonder({ istemci: ist, ad: 'Kutu ' + 'abcdefgh'[i], v: vektorler(1, i + 1) })).durum); }
  assert.deepEqual(kodlar.map((k) => (k === 201 ? 'ok' : k)), ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 429, 429]);
  const son = await gonder({ istemci: ist, ad: 'Kutu z' });
  assert.equal(son.govde.hata, 'cok-sik'); assert.ok(son.basliklar['Retry-After']);
  assert.match(son.govde.mesaj, /dakika/);
  // başka istemci etkilenmez
  assert.equal((await gonder({ ad: 'Kutu y' })).durum, 201);
  saat.simdi += 61000;
  assert.equal((await gonder({ istemci: ist, ad: 'Kutu x' })).durum, 201);
  // IP sınırı: aynı IP'den 60 farklı istemci, 61. reddedilir
  const k2 = kur();
  let ret = null;
  for (let i = 0; i < 61; i++) {
    const r = await k2.gonder({ ad: adN(i) }, { ip: '192.168.1.5' });
    if (r.durum === 429) { ret = i; break; }
  }
  assert.equal(ret, 60);
  assert.equal((await k2.gonder({ ad: 'Baska ip' }, { ip: '192.168.1.6' })).durum, 201);
});

/* ---------- sınırlar: bekleyen, onaylı, havuz boyutu ---------- */
test('toplam bekleyen en çok 200', async () => {
  const { gonder, saat } = kur();
  let son = null;
  const v = vektorler(1, 1);
  for (let i = 0; i < 201; i++) {
    saat.simdi += 1000;
    son = await gonder({ ad: adN(i), v }, { ip: 'ip-' + i });
    if (i < 200) { assert.equal(son.durum, 201, 'i=' + i + ' ' + JSON.stringify(son.govde)); }
  }
  assert.equal(son.durum, 409); assert.equal(son.govde.hata, 'bekleyen-dolu');
});

test('toplam onaylı en çok 60 eşya', async () => {
  const { gonder, egitmen, saat } = kur();
  const idler = [];
  for (let i = 0; i < 61; i++) {
    saat.simdi += 1000;
    const r = await gonder({ ad: adN(i), v: vektorler(1, i + 1) }, { ip: 'ip-' + i });
    assert.equal(r.durum, 201);
    idler.push(r.govde.id);
  }
  for (let i = 0; i < 60; i++) { assert.equal((await egitmen('POST', 'onayla', { id: idler[i] })).durum, 200, 'i=' + i); }
  const r = await egitmen('POST', 'onayla', { id: idler[60] });
  assert.equal(r.durum, 409); assert.equal(r.govde.hata, 'onayli-dolu');
});

test('onaylı vektörlerin toplam boyutu sınırı (Netlify 6 MB yanıt sınırının altında kalmak için)', async () => {
  const { gonder, egitmen, api, saat } = kur();
  const model = { version: 3, alpha: 2 };
  let kabul = 0;
  let reddedilen = null;
  for (let i = 0; i < 20; i++) {
    saat.simdi += 1000;
    const g = await gonder({ ad: 'Büyük ' + i, model, v: vektorler(60, 1 + i * 60, 4096) }, { ip: 'ip-' + i });
    assert.equal(g.durum, 201);
    const r = await egitmen('POST', 'onayla', { id: g.govde.id });
    if (r.durum === 200) { kabul++; } else { reddedilen = r; break; }
  }
  assert.ok(reddedilen, 'sınır devreye girmedi');
  assert.equal(reddedilen.durum, 409); assert.equal(reddedilen.govde.hata, 'havuz-dolu');
  assert.ok(kabul >= 10 && kabul <= 14, 'kabul edilen: ' + kabul);
  const r = await api('GET', 'esyalar', { sorgu: {} });
  assert.ok(JSON.stringify(r.govde).length < 5500000, 'yanıt boyutu: ' + JSON.stringify(r.govde).length);
});

/* ---------- PIN ---------- */
test('PIN kilidi kapalı (kullanıcı kararı): çok sayıda yanlış denemeden sonra da doğru PIN geçer', async () => {
  const { api } = kur();
  for (let i = 0; i < 50; i++) {
    assert.equal((await api('GET', 'bekleyen', { pin: 'yanlis' + i })).durum, 401);
  }
  assert.equal((await api('GET', 'bekleyen', { pin: PIN })).durum, 200);
});

test('PIN eski denemelerden sonra unutulur (15 dk)', async () => {
  const { api, saat } = kur();
  for (let i = 0; i < 4; i++) { await api('GET', 'bekleyen', { pin: 'x' + i }); }
  saat.simdi += 16 * 60000;
  for (let i = 0; i < 4; i++) { assert.equal((await api('GET', 'bekleyen', { pin: 'y' + i })).durum, 401); }
  assert.equal((await api('GET', 'bekleyen', { pin: PIN })).durum, 200);
});

test('EGITMEN_PIN tanımsızsa eğitmen uçları 503; öğrenci uçları çalışır; PIN başlığı yoksa 401', async () => {
  for (const pin of [undefined, '', '   ', null]) {
    const { api, gonder } = kur({ pin });
    for (const [y, yol] of [['GET', 'bekleyen'], ['POST', 'onayla'], ['POST', 'reddet'], ['POST', 'sil'], ['POST', 'sifirla']]) {
      const r = await api(y, yol, { pin: 'herhangi', govde: y === 'POST' ? { id: 'a'.repeat(24) } : undefined });
      assert.equal(r.durum, 503, JSON.stringify(pin) + ' ' + yol); assert.equal(r.govde.hata, 'pin-yok');
      assert.match(r.govde.mesaj, /PIN/);
    }
    assert.equal((await gonder()).durum, 201);
    assert.equal((await api('GET', 'esyalar', {})).durum, 200);
  }
  const { api } = kur();
  assert.equal((await api('GET', 'bekleyen', { pin: '' })).durum, 401);
  assert.equal((await api('GET', 'bekleyen', { pin: null })).durum, 401);
  assert.equal((await api('GET', 'bekleyen', { pin: 'x'.repeat(10000) })).durum, 401);
});

test('doğru PIN\'in ön ek / son ek / büyük-küçük harf varyasyonları reddedilir', async () => {
  const { api, saat } = kur();
  for (const p of [PIN.toUpperCase(), PIN + ' ', ' ' + PIN, PIN.slice(0, -1), PIN + 'x']) {
    const r = await api('GET', 'bekleyen', { pin: p });
    assert.equal(r.durum, 401, p);
    saat.simdi += 20 * 60000; // kilide takılmamak için
  }
});

/* ---------- sızıntı ve hata biçimi ---------- */
test('depolama hatası: 503 JSON, iç ayrıntı ya da PIN sızmaz', async () => {
  const bozuk = bellekDeposu();
  bozuk.oku = async () => { throw new DepoHatasi('Blobs hatası: X', new Error('gizli yol C:\\Users\\biri\\proje\\node_modules\\x.js ' + PIN)); };
  const { api, gunlukler } = kur({ depo: bozuk });
  for (const [y, yol, o] of [['GET', 'esyalar', {}], ['GET', 'durum', { sorgu: { id: 'a'.repeat(24) } }], ['POST', 'esyalar', { govde: { istemci: yeniIstemci(), ad: 'Cam kavanoz', kategori: 'cam', model: MODEL, v: [vektor(1)] } }], ['GET', 'bekleyen', { pin: PIN }]]) {
    const r = await api(y, yol, o);
    const metin = JSON.stringify(r.govde);
    assert.ok([503].includes(r.durum), yol + ' ' + r.durum);
    assert.equal(r.govde.hata, 'depolama'); assert.equal(r.govde.ok, false);
    assert.ok(!metin.includes('node_modules') && !metin.includes('Users') && !metin.includes(PIN) && !/\bat\s+\S+\s*\(/.test(metin));
  }
  assert.ok(gunlukler.length > 0);
  assert.ok(gunlukler.every((m) => !m.includes(PIN) && !m.includes('node_modules')), 'günlük PIN/iç yol içermemeli');
});

test('beklenmeyen hata: 500 genel mesaj, yığın izi yok', async () => {
  const d = bellekDeposu();
  d.oku = async () => { const e = new TypeError('içeride patladı ' + PIN); e.stack = 'TypeError: x\n    at C:\\gizli\\yol.js:1:1'; throw e; };
  const { api } = kur({ depo: d });
  const r = await api('GET', 'esyalar', {});
  assert.equal(r.durum, 500); assert.equal(r.govde.hata, 'sunucu');
  const metin = JSON.stringify(r.govde);
  assert.ok(!metin.includes(PIN) && !metin.includes('gizli') && !metin.includes('TypeError'));
});

test('tüm hata yanıtları { ok:false, hata, mesaj } biçiminde ve Türkçe', async () => {
  const { api, gonder } = kur();
  const hatalar = [
    await api('GET', 'yok', {}), await api('PUT', 'esyalar', {}), await api('GET', 'bekleyen', {}), await api('GET', 'durum', {}),
    await gonder({ ad: '' }), await gonder({ kategori: 'x' }), await gonder({ model: null }), await gonder({ v: [] }),
    await api('POST', 'esyalar', { govde: '{' })
  ];
  for (const r of hatalar) {
    assert.ok(r.durum >= 400, JSON.stringify(r.govde));
    assert.equal(r.govde.ok, false); assert.equal(typeof r.govde.hata, 'string'); assert.equal(typeof r.govde.mesaj, 'string');
    assert.ok(r.govde.mesaj.length > 3);
    assert.equal(r.basliklar['Content-Type'], 'application/json; charset=utf-8');
    assert.equal(r.basliklar['X-Content-Type-Options'], 'nosniff');
  }
});

test('yolAyikla: Netlify ve /api yolları', () => {
  assert.equal(yolAyikla('/api/esyalar'), 'esyalar');
  assert.equal(yolAyikla('/api/esyalar/'), 'esyalar');
  assert.equal(yolAyikla('/.netlify/functions/esyalar/esyalar'), 'esyalar');
  assert.equal(yolAyikla('/.netlify/functions/esyalar/Bekleyen?x=1'), 'bekleyen');
  assert.equal(yolAyikla('/.netlify/functions/esyalar'), 'esyalar');
  assert.equal(yolAyikla(''), ''); assert.equal(yolAyikla(null), '');
});

/* ---------- sürüm sayacı eşzamanlılığı ---------- */
test('sürüm sayacı: eşzamanlı onaylarda hiçbir artış kaybolmaz', async () => {
  const { gonder, egitmen, api } = kur();
  const idler = [];
  for (let i = 0; i < 10; i++) { idler.push((await gonder({ ad: adN(i), v: vektorler(1, i + 1) }, { ip: 'ip' + i })).govde.id); }
  const sonuc = await Promise.all(idler.map((id) => egitmen('POST', 'onayla', { id })));
  assert.ok(sonuc.every((r) => r.durum === 200), JSON.stringify(sonuc.map((r) => r.durum)));
  const r = await api('GET', 'esyalar', { sorgu: {} });
  assert.equal(r.govde.surum, 10); assert.equal(r.govde.esyalar.length, 10);
  const surumler = sonuc.map((x) => x.govde.surum).sort((a, b) => a - b);
  assert.deepEqual(surumler, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('eşzamanlı onay: aynı gruba iki gönderim birleşir, örnek kaybolmaz', async () => {
  const { gonder, egitmen, api } = kur();
  const a = await gonder({ ad: 'Pet şişe', kategori: 'plastik', v: vektorler(5, 1) }, { ip: 'a' });
  const b = await gonder({ ad: 'Pet şişe', kategori: 'plastik', v: vektorler(5, 100) }, { ip: 'b' });
  const [r1, r2] = await Promise.all([egitmen('POST', 'onayla', { id: a.govde.id }), egitmen('POST', 'onayla', { id: b.govde.id })]);
  assert.equal(r1.durum, 200); assert.equal(r2.durum, 200);
  const r = await api('GET', 'esyalar', { sorgu: {} });
  assert.equal(r.govde.esyalar.length, 1);
  assert.equal(r.govde.esyalar[0].ornek, 10);
});

/* ---------- Blobs deposu (sahte store ile: gerçek Netlify hizmeti DEĞİL) ---------- */
function sahteBlobsStore() {
  const harita = new Map(); let n = 0;
  const cagrilar = [];
  return {
    cagrilar,
    async getWithMetadata(k, o) { cagrilar.push(['getWithMetadata', k, o]); const e = harita.get(k); return e ? { data: JSON.parse(e.json), etag: e.etag, metadata: {} } : null; },
    async setJSON(k, d, o = {}) {
      cagrilar.push(['setJSON', k, o]);
      const e = harita.get(k);
      if (o.onlyIfNew && e) { return { modified: false }; }
      if (o.onlyIfMatch !== undefined && (!e || e.etag !== o.onlyIfMatch)) { return { modified: false }; }
      n += 1; const etag = '"w' + n + '"'; harita.set(k, { json: JSON.stringify(d), etag }); return { modified: true, etag };
    },
    async delete(k) { cagrilar.push(['delete', k]); harita.delete(k); },
    async list(o = {}) { cagrilar.push(['list', o]); return { blobs: [...harita.keys()].filter((k) => k.startsWith(o.prefix || '')).map((key) => ({ key, etag: harita.get(key).etag })), directories: [] }; }
  };
}

test('Blobs deposu bağdaştırıcısı: oku/yaz/koşullu yaz/sil/listele ve güçlü okuma isteği', async () => {
  const store = sahteBlobsStore();
  const d = blobsDeposu(store);
  assert.equal(await d.oku('a'), null);
  assert.equal(await d.yaz('a', { x: 1 }, { yeni: true }), true);
  assert.equal(await d.yaz('a', { x: 2 }, { yeni: true }), false);
  const k = await d.oku('a'); assert.deepEqual(k.veri, { x: 1 }); assert.ok(k.etag);
  assert.equal(await d.yaz('a', { x: 3 }, { etag: '"yanlis"' }), false);
  assert.equal(await d.yaz('a', { x: 3 }, { etag: k.etag }), true);
  assert.equal(await d.yaz('b', { y: 1 }), true);
  assert.deepEqual(await d.listele('a'), ['a']);
  assert.deepEqual(await d.listele(''), ['a', 'b']);
  await d.sil('a'); assert.equal(await d.oku('a'), null);
  assert.ok(store.cagrilar.some((c) => c[0] === 'getWithMetadata' && c[2].type === 'json' && c[2].consistency === 'strong'));
  // depo hatası DepoHatasi olur
  const bozuk = blobsDeposu({ getWithMetadata: async () => { throw Object.assign(new Error('x'), { name: 'MissingBlobsEnvironmentError' }); } });
  await assert.rejects(() => bozuk.oku('a'), (e) => e instanceof DepoHatasi);
});

test('çekirdek Blobs deposu üzerinde de uçtan uca çalışır (sahte store)', async () => {
  const k = kur({ depo: blobsDeposu(sahteBlobsStore()) });
  const g = await k.gonder({ ad: 'Zarf', kategori: 'kagit' });
  assert.equal(g.durum, 201);
  const o = await k.egitmen('POST', 'onayla', { id: g.govde.id });
  assert.equal(o.durum, 200);
  const r = await k.api('GET', 'esyalar', { sorgu: { surum: '0' } });
  assert.equal(r.govde.esyalar.length, 1); assert.equal(r.govde.esyalar[0].ad, 'Zarf');
  const s = await k.egitmen('POST', 'sifirla', { onay: 'SIFIRLA' });
  assert.equal(s.durum, 200);
});

/* ---------- Netlify bağdaştırıcısı (Request -> Response) ---------- */
test('Netlify function bağdaştırıcısı: yönlendirilmiş yollar, PIN başlığı, gövde sınırı, hata biçimi', async () => {
  const { handlerOlustur } = await import('../netlify/functions/esyalar.mjs');
  const mod = await import('../netlify/functions/esyalar.mjs');
  assert.equal(typeof mod.default, 'function');
  const depo = bellekDeposu();
  const h = handlerOlustur(() => depo, () => PIN);
  const ctx = { ip: '203.0.113.7' };
  const govde = { istemci: yeniIstemci(), ad: 'Cam kavanoz', kategori: 'cam', model: MODEL, v: vektorler(2) };
  let r = await h(new Request('https://site.test/.netlify/functions/esyalar/esyalar', { method: 'POST', body: JSON.stringify(govde), headers: { 'content-type': 'application/json' } }), ctx);
  assert.equal(r.status, 201);
  assert.equal(r.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const id = (await r.json()).id;
  r = await h(new Request('https://site.test/api/bekleyen'), ctx); assert.equal(r.status, 401);
  r = await h(new Request('https://site.test/api/bekleyen', { headers: { 'x-egitmen-pin': PIN } }), ctx);
  assert.equal(r.status, 200); assert.equal((await r.json()).bekleyen.length, 1);
  r = await h(new Request('https://site.test/api/onayla', { method: 'POST', body: JSON.stringify({ id }), headers: { 'x-egitmen-pin': PIN } }), ctx);
  assert.equal(r.status, 200);
  r = await h(new Request('https://site.test/api/esyalar?surum=1'), ctx);
  assert.deepEqual(await r.json(), { ok: true, surum: 1, degisti: false });
  r = await h(new Request('https://site.test/api/durum?id=' + id), ctx);
  assert.equal((await r.json()).durum, 'onayli');
  // büyük gövde (Content-Length ile ve akışla)
  r = await h(new Request('https://site.test/api/esyalar', { method: 'POST', body: 'x'.repeat(1100000) }), ctx);
  assert.equal(r.status, 413);
  const akis = new ReadableStream({ start(c) { for (let i = 0; i < 12; i++) { c.enqueue(new TextEncoder().encode('y'.repeat(100000))); } c.close(); } });
  r = await h(new Request('https://site.test/api/esyalar', { method: 'POST', body: akis, duplex: 'half' }), ctx);
  assert.equal(r.status, 413);
  r = await h(new Request('https://site.test/api/bilinmeyen'), ctx); assert.equal(r.status, 404);
  r = await h(new Request('https://site.test/api/esyalar', { method: 'DELETE' }), ctx); assert.equal(r.status, 405);
  // depo oluşturulamıyorsa (Blobs ortamı yok): 503 JSON
  const bozukH = handlerOlustur(() => { throw new Error('MissingBlobsEnvironmentError ' + PIN); }, () => PIN);
  r = await bozukH(new Request('https://site.test/api/esyalar'), ctx);
  const j = await r.json();
  assert.equal(r.status, 503); assert.equal(j.hata, 'depolama'); assert.ok(!JSON.stringify(j).includes(PIN));
});

/* ---------- Yerel HTTP sunucusu: gerçek HTTP ile uçtan uca ---------- */
function istek(port, yontem, yol, { govde, basliklar } = {}) {
  return new Promise((coz, red) => {
    const r = http.request({ host: '127.0.0.1', port, method: yontem, path: yol, headers: basliklar || {} }, (res) => {
      const parcalar = []; res.on('data', (p) => parcalar.push(p));
      res.on('end', () => coz({ durum: res.statusCode, basliklar: res.headers, metin: Buffer.concat(parcalar).toString('utf8') }));
    });
    r.on('error', red);
    if (govde !== undefined) { r.write(govde); }
    r.end();
  });
}

test('yerel sunucu: gerçek HTTP ile akış, statik dosyalar, yol hileleri, yalnızca 127.0.0.1', async () => {
  const sunucu = sunucuOlustur({ kok: path.join(__dirname, '..', 'site'), depo: bellekDeposu(), pin: PIN, gunluk: () => {} });
  await new Promise((coz) => sunucu.listen(0, '127.0.0.1', coz));
  const { port, address } = sunucu.address();
  try {
    assert.equal(address, '127.0.0.1');
    const json = (r) => JSON.parse(r.metin);
    let r = await istek(port, 'GET', '/api/esyalar');
    assert.equal(r.durum, 200); assert.equal(json(r).degisti, true);
    assert.match(r.basliklar['content-type'], /application\/json; charset=utf-8/);
    const gov = JSON.stringify({ istemci: yeniIstemci(), ad: 'Süt kutusu', kategori: 'kagit', model: MODEL, v: vektorler(3) });
    r = await istek(port, 'POST', '/api/esyalar', { govde: gov, basliklar: { 'content-type': 'application/json' } });
    assert.equal(r.durum, 201); const id = json(r).id;
    r = await istek(port, 'GET', '/api/bekleyen'); assert.equal(r.durum, 401);
    r = await istek(port, 'GET', '/api/bekleyen', { basliklar: { 'x-egitmen-pin': 'yanlis' } }); assert.equal(r.durum, 401);
    r = await istek(port, 'GET', '/api/bekleyen', { basliklar: { 'x-egitmen-pin': PIN } }); assert.equal(r.durum, 200); assert.equal(json(r).bekleyen.length, 1);
    r = await istek(port, 'POST', '/api/onayla', { govde: JSON.stringify({ id }), basliklar: { 'x-egitmen-pin': PIN } }); assert.equal(r.durum, 200);
    r = await istek(port, 'GET', '/api/esyalar?surum=0'); assert.equal(json(r).esyalar.length, 1);
    r = await istek(port, 'GET', '/api/esyalar?surum=1'); assert.equal(json(r).degisti, false);
    r = await istek(port, 'POST', '/api/esyalar', { govde: 'x'.repeat(1100000) }); assert.equal(r.durum, 413);
    r = await istek(port, 'POST', '/api/esyalar', { govde: '{bozuk' }); assert.equal(r.durum, 400);
    r = await istek(port, 'GET', '/api/yok'); assert.equal(r.durum, 404);
    r = await istek(port, 'POST', '/api/sifirla', { govde: JSON.stringify({ onay: 'SIFIRLA' }), basliklar: { 'x-egitmen-pin': PIN } }); assert.equal(r.durum, 200);
    // statik
    r = await istek(port, 'GET', '/'); assert.equal(r.durum, 200); assert.match(r.basliklar['content-type'], /text\/html/);
    r = await istek(port, 'GET', '/ad-kurallari.js'); assert.equal(r.durum, 200); assert.match(r.basliklar['content-type'], /javascript/);
    r = await istek(port, 'GET', '/olmayan.html'); assert.equal(r.durum, 404);
    for (const yol of ['/../package.json', '/..%2fpackage.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/%00', '/%zz', '/....//package.json', '/..%2f..%2f..%2fWindows%2fwin.ini']) {
      r = await istek(port, 'GET', yol);
      assert.ok([400, 403, 404].includes(r.durum), yol + ' -> ' + r.durum);
      assert.ok(!r.metin.includes('future-spark-atik'), yol + ' içerik sızdırdı');
    }
    r = await istek(port, 'DELETE', '/index.html'); assert.equal(r.durum, 405);
  } finally {
    await new Promise((coz) => sunucu.close(coz));
  }
});

test('yerel sunucu PIN\'siz başlatılınca eğitmen uçları 503', async () => {
  const sunucu = sunucuOlustur({ kok: path.join(__dirname, '..', 'site'), depo: bellekDeposu(), pin: undefined, gunluk: () => {} });
  await new Promise((coz) => sunucu.listen(0, '127.0.0.1', coz));
  const { port } = sunucu.address();
  try {
    const r = await istek(port, 'GET', '/api/bekleyen', { basliklar: { 'x-egitmen-pin': 'a' } });
    assert.equal(r.durum, 503); assert.equal(JSON.parse(r.metin).hata, 'pin-yok');
  } finally { await new Promise((coz) => sunucu.close(coz)); }
});

test('SINIRLAR değerleri sözleşmeyle uyumlu', () => {
  assert.equal(SINIRLAR.govdeBayt, 1000000);
  assert.equal(SINIRLAR.vektorMaks, 60); assert.equal(SINIRLAR.vektorMin, 1);
  assert.equal(SINIRLAR.istemciBasinaDakika, 6);
  assert.equal(SINIRLAR.bekleyenMaks, 200); assert.equal(SINIRLAR.onayliMaks, 60);
  assert.ok(SINIRLAR.pinYanlisMaks >= 1000000, 'PIN kilidi kapalı olmalı');
});
