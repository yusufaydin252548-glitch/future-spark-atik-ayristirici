'use strict';
/* Havuz dışa/içe aktarma testleri.  Çalıştır:  node --test test/ice-disa-test.js
   Bellek deposu ve yerel HTTP sunucusu kullanılır; gerçek Netlify / Blobs KULLANILMAZ. */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { olustur, SINIRLAR } = require('../netlify/lib/cekirdek.js');
const { bellekDeposu } = require('../netlify/lib/depo.js');
const { sunucuOlustur } = require('../sunucu/yerel-sunucu.js');

const PIN = 'Kivilcim-2468';
const MODEL = { version: 2, alpha: 1 };

function vektor(tohum, boyut = 1280) {
  let t = (tohum * 2654435761) >>> 0;
  const rnd = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  const x = Array.from({ length: boyut }, () => rnd());
  const norm = Math.sqrt(x.reduce((a, b) => a + b * b, 0));
  return Buffer.from(Int8Array.from(x.map((d) => Math.round((d / norm) * 127))).buffer).toString('base64');
}
const vektorler = (n, b = 1, boyut = 1280) => Array.from({ length: n }, (_, i) => vektor(b + i, boyut));
let sayac = 0;
const yeniIstemci = () => 'istemci-' + String(++sayac).padStart(10, '0') + 'abcdef';

function kur() {
  const depo = bellekDeposu();
  const c = olustur({ depo, pin: () => PIN, simdi: () => 1700000000000, gunluk: () => {} });
  const api = (yontem, yol, o = {}) => c.isle({
    yontem, yol, sorgu: o.sorgu || {}, pin: o.pin === undefined ? null : o.pin, ip: '10.0.0.1',
    govde: o.govde === undefined ? null : (typeof o.govde === 'string' ? o.govde : JSON.stringify(o.govde))
  });
  const egitmen = (yontem, yol, govde, sorgu) => api(yontem, yol, { pin: PIN, govde, sorgu });
  async function esyaOnayla(ad, kategori, v, istemci) {
    const g = await api('POST', 'esyalar', { govde: { istemci: istemci || yeniIstemci(), ad, kategori, model: MODEL, v } });
    assert.ok(g.durum === 200 || g.durum === 201, 'gönderim ' + g.durum);
    const r = await egitmen('POST', 'onayla', { id: g.govde.id });
    assert.equal(r.durum, 200);
    return g.govde.id;
  }
  const herkes = async () => (await api('GET', 'esyalar', { sorgu: {} })).govde;
  return { depo, api, egitmen, esyaOnayla, herkes };
}
const ice = (s, dosya) => s.egitmen('POST', 'ice-aktar', dosya);
const dosyaYap = (esyalar, model = MODEL) => ({ bicim: 1, model, onayli: esyalar });

test('PIN: dışa/içe aktarma PIN\'siz 401, yanlış PIN 401, PIN tanımsızken 503, yanlış yöntem 405', async () => {
  const s = kur();
  let r = await s.api('GET', 'disa-aktar'); assert.equal(r.durum, 401); assert.equal(r.govde.hata, 'pin-gerekli');
  r = await s.api('POST', 'ice-aktar', { govde: dosyaYap([]) }); assert.equal(r.durum, 401);
  r = await s.api('GET', 'disa-aktar', { pin: 'yanlis' }); assert.equal(r.durum, 401); assert.equal(r.govde.hata, 'pin-yanlis');
  r = await s.api('POST', 'ice-aktar', { pin: 'yanlis', govde: dosyaYap([]) }); assert.equal(r.durum, 401);
  r = await s.api('POST', 'disa-aktar', { pin: PIN }); assert.equal(r.durum, 405);
  r = await s.api('GET', 'ice-aktar', { pin: PIN }); assert.equal(r.durum, 405);
  const pinsiz = olustur({ depo: bellekDeposu(), pin: () => undefined, gunluk: () => {} });
  r = await pinsiz.isle({ yontem: 'GET', yol: 'disa-aktar', sorgu: {}, pin: 'x', govde: null, ip: '1' });
  assert.equal(r.durum, 503);
  // başarısız denemeler öğrenci verisini sızdırmaz
  assert.ok(!JSON.stringify((await s.api('GET', 'disa-aktar')).govde).includes('onayli"'));
});

test('dışa aktar -> boş yeni depoya içe aktar: ad, kategori, vektör ve kimlik eşit; sızıntı yok', async () => {
  const a = kur();
  const istemciler = [yeniIstemci(), yeniIstemci(), yeniIstemci()];
  await a.esyaOnayla('Cam kavanoz', 'cam', vektorler(3, 1), istemciler[0]);
  await a.esyaOnayla('Cam kavanoz', 'cam', vektorler(2, 100), istemciler[1]); // aynı grupta birleşir
  await a.esyaOnayla('Süt kutusu', 'kagit', vektorler(4, 200), istemciler[2]);
  await a.esyaOnayla('Pet şişe', 'plastik', vektorler(1, 300), istemciler[0]);
  // bir de bekleyen
  await a.api('POST', 'esyalar', { govde: { istemci: istemciler[1], ad: 'Teneke kutu', kategori: 'diger', model: MODEL, v: vektorler(2, 400) } });

  const r = await a.egitmen('GET', 'disa-aktar');
  assert.equal(r.durum, 200);
  const dosya = r.govde;
  assert.equal(dosya.bicim, 1); assert.equal(dosya.ok, true);
  assert.ok(!isNaN(Date.parse(dosya.tarih)));
  assert.deepEqual(dosya.model, MODEL);
  assert.equal(dosya.onayli.length, 3);
  assert.equal(dosya.bekleyen, undefined, 'bekleyen yalnızca ?bekleyen=1 ile');
  const metin = JSON.stringify(dosya);
  assert.ok(!metin.includes(PIN));
  for (const i of istemciler) { assert.ok(!metin.includes(i), 'istemci kimliği sızdı'); assert.ok(!metin.includes(i.slice(0, 6) + '"'), 'kısa istemci kimliği sızdı'); }
  assert.ok(!/istemci|"ip"|10\.0\.0\.1|x-egitmen/i.test(metin), 'hassas alan adı sızdı');
  const cam = dosya.onayli.find((e) => e.ad === 'Cam kavanoz');
  assert.equal(cam.ornek, 5); assert.equal(cam.v.length, 5);

  // bekleyenli dışa aktarma
  const rb = await a.egitmen('GET', 'disa-aktar', undefined, { bekleyen: '1' });
  assert.equal(rb.govde.bekleyen.length, 1);
  assert.equal(rb.govde.bekleyen[0].ad, 'Teneke kutu');
  assert.ok(!/istemci/.test(JSON.stringify(rb.govde)));

  // yeni boş depoya aktar (yalnızca JSON dosyası üzerinden, bekleyenli sürümle)
  const b = kur();
  const dosyaMetni = JSON.stringify(rb.govde);
  const ir = await b.egitmen('POST', 'ice-aktar', dosyaMetni);
  assert.equal(ir.durum, 200);
  assert.equal(ir.govde.eklenen, 3); assert.equal(ir.govde.birlesen, 0); assert.equal(ir.govde.ayni, 0);
  assert.deepEqual(ir.govde.atlanan, []); assert.equal(ir.govde.yoksayilan, 1); assert.equal(ir.govde.surum, 1);
  const x = await a.herkes(); const y = await b.herkes();
  assert.deepEqual(y.model, x.model);
  const sirala = (l) => l.slice().sort((p, q) => p.id.localeCompare(q.id));
  assert.deepEqual(sirala(y.esyalar).map((e) => [e.id, e.ad, e.kategori, e.ornek, e.v]), sirala(x.esyalar).map((e) => [e.id, e.ad, e.kategori, e.ornek, e.v]));
  // bekleyen içe aktarılmadı
  assert.equal((await b.egitmen('GET', 'bekleyen')).govde.bekleyen.length, 0);

  // tekrar içe aktarma: değişiklik yok, sürüm artmaz
  const ir2 = await b.egitmen('POST', 'ice-aktar', dosyaMetni);
  assert.equal(ir2.govde.ayni, 3); assert.equal(ir2.govde.eklenen, 0); assert.equal(ir2.govde.surum, 1);
  assert.equal((await b.herkes()).surum, 1);

  // dolu havuzla birleştirme: yeni örnek eklenir, sürüm artar
  const c = kur();
  await c.esyaOnayla('Cam kavanoz', 'cam', vektorler(2, 900));
  const ir3 = await ice(c, JSON.parse(dosyaMetni));
  assert.equal(ir3.govde.eklenen, 2); assert.equal(ir3.govde.birlesen, 1);
  assert.equal(ir3.govde.surum, 2);
  assert.equal((await c.herkes()).esyalar.find((e) => e.ad === 'Cam kavanoz').ornek, 7);
});

test('dışa aktarma boş havuzda geçerli dosya verir; boş dosya içe aktarılır (0 eşya)', async () => {
  const s = kur();
  const r = await s.egitmen('GET', 'disa-aktar');
  assert.equal(r.durum, 200); assert.equal(r.govde.model, null); assert.deepEqual(r.govde.onayli, []);
  const ir = await ice(kur(), r.govde);
  assert.equal(ir.durum, 200); assert.equal(ir.govde.eklenen, 0); assert.equal(ir.govde.surum, 0);
});

test('bozuk ve zararlı dosyalar: kayıt kayıt atlanır, sebep raporlanır, havuz bozulmaz', async () => {
  const s = kur();
  const iyi = vektorler(2, 1);
  const alk = ['al', 'kol'].join('') + ' şişesi';                      // parçalı kurulan yasaklı sözcük
  const alkB64 = Buffer.from('YWxrb2w=', 'base64').toString('utf8') + ' kutusu'; // base64'ten çözülen yasaklı sözcük
  const k128 = Buffer.from(Int8Array.from(Array.from({ length: 1280 }, (_, i) => (i === 0 ? -128 : 3))).buffer).toString('base64');
  const norm0 = Buffer.alloc(1280, 0).toString('base64');
  const dosya = dosyaYap([
    { ad: alk, kategori: 'cam', v: iyi },                                   // 1 yasaklı
    { ad: alkB64, kategori: 'cam', v: iyi },                                // 2 yasaklı
    { ad: '<img src=x onerror=alert(1)>', kategori: 'cam', v: iyi },        // 3 HTML
    { ad: '<script>x</script>', kategori: 'plastik', v: iyi },              // 4
    { ad: 'Cam kavanoz', kategori: 'metal', v: iyi },                       // 5 kategori
    { ad: 'Cam kavanoz', kategori: 'cam', v: [k128] },                      // 6 q8 aralığı
    { ad: 'Cam kavanoz', kategori: 'cam', v: [norm0] },                     // 7 norm
    { ad: 'Cam kavanoz', kategori: 'cam', v: vektorler(1, 5, 1024) },       // 8 model boyutu
    { ad: 'Cam kavanoz', kategori: 'cam', v: vektorler(61, 1) },            // 9 vektör sayısı
    { ad: 'Cam kavanoz', kategori: 'cam', v: ['%%%bozuk%%%'] },             // 10 base64
    { ad: 'Cam kavanoz', kategori: 'cam', v: [] },                          // 11 boş
    { ad: 12345, kategori: 'cam', v: iyi },                                 // 12 ad türü
    { ad: '5551234567', kategori: 'cam', v: iyi },                          // 13 telefon
    'metin', null, [],                                                      // 14-16 kayıt biçimi
    { ad: 'Cam kavanoz', kategori: 'cam', v: iyi }                          // 17 tek geçerli
  ]);
  const r = await ice(s, dosya);
  assert.equal(r.durum, 200);
  assert.equal(r.govde.eklenen, 1);
  assert.equal(r.govde.atlanan.length, 16);
  const neden = r.govde.atlanan.map((a) => a.neden);
  assert.equal(neden[0], 'yasakli'); assert.equal(neden[1], 'yasakli');
  assert.ok(['karakter', 'yasakli'].includes(neden[2]));
  assert.equal(neden[4], 'kategori-gecersiz');
  assert.ok(neden.slice(5, 11).every((n) => n === 'vektor-gecersiz' || n === 'boyut-model'));
  assert.equal(neden[13], 'kayit-gecersiz');
  const h = await s.herkes();
  assert.equal(h.esyalar.length, 1); assert.equal(h.esyalar[0].ad, 'Cam kavanoz');
  assert.ok(!JSON.stringify(h).includes(alk));

  // geçerli kaydın adı yeniden kuralla normalize edilir (boşluklar teke iner)
  const r2 = await ice(kur(), dosyaYap([{ ad: '  Süt   kutusu ', kategori: 'kagit', v: iyi }]));
  assert.equal(r2.govde.eklenen, 1);
});

test('bozuk dosya biçimleri ve model uyumsuzluğu', async () => {
  const s = kur();
  await s.esyaOnayla('Cam kavanoz', 'cam', vektorler(2, 1));
  const onceki = await s.herkes();
  let r = await s.egitmen('POST', 'ice-aktar', '{bozuk'); assert.equal(r.durum, 400); assert.equal(r.govde.hata, 'gecersiz-json');
  r = await ice(s, { bicim: 2, model: MODEL, onayli: [] }); assert.equal(r.durum, 400); assert.equal(r.govde.hata, 'bicim-desteklenmiyor');
  r = await ice(s, [1, 2]); assert.equal(r.durum, 400);
  r = await ice(s, { bicim: 1, model: MODEL, onayli: 'x' }); assert.equal(r.durum, 400);
  r = await ice(s, { bicim: 1, model: { version: 'a', alpha: 1 }, onayli: [{ ad: 'Kitap', kategori: 'kagit', v: vektorler(1) }] });
  assert.equal(r.durum, 400); assert.equal(r.govde.hata, 'model-gecersiz');
  // model uyumsuz: havuz MODEL, dosya başka model
  r = await ice(s, dosyaYap([{ ad: 'Kitap', kategori: 'kagit', v: vektorler(1, 7, 1280) }], { version: 2, alpha: 0.75 }));
  assert.equal(r.durum, 409); assert.equal(r.govde.hata, 'model-uyumsuz');
  r = await ice(s, dosyaYap([{ ad: 'Kitap', kategori: 'kagit', v: vektorler(1, 7, 1024) }], { version: 1, alpha: 1 }));
  assert.equal(r.durum, 409);
  // prototip kirletme denemesi
  r = await s.egitmen('POST', 'ice-aktar', '{"bicim":1,"model":{"version":2,"alpha":1},"onayli":[{"ad":"Kitap","kategori":"__proto__","v":[]}],"__proto__":{"x":1}}');
  assert.equal(r.durum, 200); assert.equal(r.govde.eklenen, 0); assert.equal(({}).x, undefined);
  assert.deepEqual(await s.herkes(), onceki);
});

test('sınırlar: gövde 5 MB, onaylı en çok 60, havuz bayt sınırı, kayıt sayısı', async () => {
  assert.equal(SINIRLAR.iceAktarBayt, 5000000);
  assert.ok(SINIRLAR.iceAktarBayt < 6 * 1024 * 1024, 'Netlify function istek sınırının altında olmalı');
  let s = kur();
  let r = await s.egitmen('POST', 'ice-aktar', 'x'.repeat(SINIRLAR.iceAktarBayt + 1)); assert.equal(r.durum, 413);

  // 61 farklı eşya: 60 eklenir, 1 atlanır
  s = kur();
  const v1 = vektorler(1, 3);
  const altmisBir = Array.from({ length: 61 }, (_, i) => ({ ad: 'Kutu ' + String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + Math.floor(i / 26)), kategori: 'diger', v: v1 }));
  r = await ice(s, dosyaYap(altmisBir));
  assert.equal(r.govde.eklenen, 60);
  assert.equal(r.govde.atlanan.length, 1); assert.equal(r.govde.atlanan[0].neden, 'onayli-dolu');
  assert.equal((await s.herkes()).esyalar.length, 60);

  // kayıt sayısı üst sınırı
  s = kur();
  const cok = Array.from({ length: SINIRLAR.iceAktarEsyaMaks + 5 }, () => 'x');
  r = await ice(s, dosyaYap(cok));
  assert.equal(r.govde.atlanan.filter((a) => a.neden === 'fazla-kayit').length, 5);

  // havuz bayt sınırı: 45 eşya x 60 örnek (~4,6 MB) 4,5 MB sınırını aşar
  s = kur();
  const tum = vektorler(60, 1000);
  const buyuk = Array.from({ length: 45 }, (_, i) => ({ ad: 'Eşya ' + String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + Math.floor(i / 26)), kategori: 'plastik', v: tum.map((x, j) => (j === 0 ? vektor(5000 + i) : x)) }));
  const govde = JSON.stringify(dosyaYap(buyuk));
  assert.ok(govde.length < SINIRLAR.iceAktarBayt, 'test dosyası 5 MB altında olmalı: ' + govde.length);
  r = await s.egitmen('POST', 'ice-aktar', govde);
  assert.equal(r.durum, 200);
  assert.ok(r.govde.atlanan.some((a) => a.neden === 'havuz-dolu'));
  const bl = (await s.egitmen('GET', 'bekleyen')).govde.sinirlar;
  assert.ok(bl.bayt <= SINIRLAR.havuzBaytMaks);
});

/* ---------- Gerçek HTTP (yerel sunucu): 1 MB üstü gövde yalnızca ice-aktar için serbest ---------- */
function istek(port, yontem, yol, { govde, basliklar } = {}) {
  return new Promise((coz, red) => {
    const r = http.request({ host: '127.0.0.1', port, method: yontem, path: yol, headers: Object.assign(govde !== undefined ? { 'Content-Length': Buffer.byteLength(govde) } : {}, basliklar) }, (res) => {
      const p = []; res.on('data', (d) => p.push(d));
      res.on('end', () => coz({ durum: res.statusCode, metin: Buffer.concat(p).toString('utf8') }));
    });
    r.on('error', red);
    if (govde !== undefined) { r.write(govde); }
    r.end();
  });
}

test('yerel sunucu HTTP: büyük (4 MB) dosya içe aktarılır, dışa aktarma geri verir; diğer uçlar 1 MB sınırında kalır', async () => {
  const sunucu = sunucuOlustur({ kok: path.join(__dirname, '..', 'site'), depo: bellekDeposu(), pin: PIN, gunluk: () => {} });
  await new Promise((coz) => sunucu.listen(0, '127.0.0.1', coz));
  const { port } = sunucu.address();
  const pin = { 'x-egitmen-pin': PIN };
  try {
    const tum = vektorler(60, 2000);
    const esyalar = Array.from({ length: 38 }, (_, i) => ({ ad: 'Parça ' + String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + Math.floor(i / 26)), kategori: 'cam', v: tum.map((x, j) => (j === 0 ? vektor(7000 + i) : x)) }));
    const govde = JSON.stringify(dosyaYap(esyalar));
    assert.ok(govde.length > 3000000 && govde.length < SINIRLAR.iceAktarBayt, String(govde.length));
    let r = await istek(port, 'POST', '/api/ice-aktar', { govde, basliklar: {} });
    assert.equal(r.durum, 401, 'PIN\'siz büyük gövde de kabul edilmez');
    r = await istek(port, 'POST', '/api/ice-aktar', { govde, basliklar: pin });
    assert.equal(r.durum, 200); assert.equal(JSON.parse(r.metin).eklenen, 38);
    r = await istek(port, 'GET', '/api/disa-aktar', { basliklar: pin });
    assert.equal(r.durum, 200);
    const d = JSON.parse(r.metin);
    assert.equal(d.onayli.length, 38); assert.ok(r.metin.length < 6 * 1024 * 1024);
    // diğer uçlarda 1 MB sınırı sürer
    r = await istek(port, 'POST', '/api/onayla', { govde: 'x'.repeat(1100000), basliklar: pin }); assert.equal(r.durum, 413);
    // ice-aktar 5 MB üstü
    r = await istek(port, 'POST', '/api/ice-aktar', { govde: 'x'.repeat(5100000), basliklar: pin }); assert.equal(r.durum, 413);
  } finally { await new Promise((coz) => sunucu.close(coz)); }
});

test('Netlify bağdaştırıcısı: ice-aktar 1 MB üstü gövdeyi alır, diğer uçlar 1 MB\'ta keser; disa-aktar yönlendirilir', async () => {
  const { handlerOlustur } = await import('../netlify/functions/esyalar.mjs');
  const depo = bellekDeposu();
  const h = handlerOlustur(() => depo, () => PIN);
  const tum = vektorler(60, 3000);
  const esyalar = Array.from({ length: 20 }, (_, i) => ({ ad: 'Parça ' + String.fromCharCode(97 + i), kategori: 'kagit', v: tum.map((x, j) => (j === 0 ? vektor(9000 + i) : x)) }));
  const govde = JSON.stringify(dosyaYap(esyalar));
  assert.ok(govde.length > 1000000);
  const baslik = { 'x-egitmen-pin': PIN, 'content-type': 'application/json' };
  let r = await h(new Request('http://x/api/ice-aktar', { method: 'POST', headers: baslik, body: govde }), { ip: '1.2.3.4' });
  assert.equal(r.status, 200); assert.equal((await r.json()).eklenen, 20);
  r = await h(new Request('http://x/api/onayla', { method: 'POST', headers: baslik, body: govde }), {});
  assert.equal(r.status, 413);
  r = await h(new Request('http://x/api/disa-aktar?bekleyen=1', { headers: { 'x-egitmen-pin': PIN } }), {});
  assert.equal(r.status, 200); const d = await r.json(); assert.equal(d.onayli.length, 20); assert.deepEqual(d.bekleyen, []);
  r = await h(new Request('http://x/api/disa-aktar'), {}); assert.equal(r.status, 401);
});
