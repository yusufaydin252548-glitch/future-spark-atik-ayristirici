// Future Spark - TARAYICI testi için sahte sunucu (Ajan F). Gerçek sunucu DEĞİLDİR (o Ajan E'nin işi).
// site/ klasörünü sunar ve sözleşme 10.3'teki uç noktaları BELLEKTE taklit eder:
//   GET /api/esyalar?surum=<n>, POST /api/esyalar, GET /api/durum?id=<id>
// Test denetimi: GET /__ayar?api=acik|kapali, POST /__ayar/durum?id=..&durum=.., GET /__ayar/durum-ozeti
// Kullanım: node senkron-sahte-sunucu.js <port>   ya da   require(...).baslat(port) -> Promise<{kapat, durum}>
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

require(path.join(__dirname, '..', 'ogret.js'));
const O = globalThis.AtikOgret;
const SITE = path.join(__dirname, '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };

function rastgeleQ8(tohum, boyut) {
  let x = (tohum * 2654435761) >>> 0;
  const v = new Float32Array(boyut);
  for (let i = 0; i < boyut; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; v[i] = x / 4294967296 - 0.5; }
  return O.q8Kodla(v).q8;
}

function baslat(port) {
  const d = {
    api: false, surum: 3, model: { version: 2, alpha: 1 },
    onayli: [
      { id: 'o1', ad: 'Süt kutusu', kategori: 'kagit', ornek: 3, v: [1, 2, 3].map(function (i) { return rastgeleQ8(100 + i, 1280); }) },
      { id: 'o2', ad: 'Bira şişesi', kategori: 'cam', ornek: 2, v: [4, 5].map(function (i) { return rastgeleQ8(200 + i, 1280); }) }
    ],
    bekleyen: {}, durumlar: {}, sayac: 0, istekler: []
  };
  const sunucu = http.createServer(function (istek, yanit) {
    const url = new URL(istek.url, 'http://x.test');
    const json = function (govde, durum) {
      yanit.writeHead(durum || 200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      yanit.end(JSON.stringify(govde));
    };
    if (url.pathname === '/__ayar') { d.api = url.searchParams.get('api') === 'acik'; return json({ ok: true, api: d.api }); }
    if (url.pathname === '/__ayar/durum') { d.durumlar[url.searchParams.get('id')] = url.searchParams.get('durum'); d.surum += 1; return json({ ok: true }); }
    if (url.pathname === '/__ayar/ozet') { return json({ ok: true, istekler: d.istekler, bekleyen: Object.keys(d.bekleyen).map(function (k) { const g = d.bekleyen[k]; return { id: k, ad: g.ad, kategori: g.kategori, vSayisi: g.v.length, model: g.model, alanlar: Object.keys(g).sort() }; }) }); }
    if (url.pathname.indexOf('/api/') === 0) {
      if (!d.api) { yanit.writeHead(404, { 'Content-Type': 'text/html' }); return yanit.end('<h1>404</h1>'); }
      d.istekler.push(istek.method + ' ' + url.pathname + url.search);
      if (url.pathname === '/api/esyalar' && istek.method === 'GET') {
        const n = Number(url.searchParams.get('surum'));
        if (n === d.surum) { return json({ ok: true, surum: d.surum, degisti: false }); }
        return json({ ok: true, surum: d.surum, degisti: true, model: d.model, esyalar: d.onayli });
      }
      if (url.pathname === '/api/esyalar' && istek.method === 'POST') {
        const parcalar = [];
        istek.on('data', function (c) { parcalar.push(c); });
        istek.on('end', function () {
          let g; try { g = JSON.parse(Buffer.concat(parcalar).toString('utf8')); } catch (e) { return json({ ok: false, hata: 'gecersiz', mesaj: 'Bozuk istek.' }, 400); }
          d.sayac += 1; const id = 'sunucu' + d.sayac;
          d.bekleyen[id] = g; d.durumlar[id] = 'bekliyor';
          json({ ok: true, id: id, durum: 'bekliyor' });
        });
        return;
      }
      if (url.pathname === '/api/durum') { return json({ ok: true, durum: d.durumlar[url.searchParams.get('id')] || 'yok' }); }
      return json({ ok: false, hata: 'yok', mesaj: 'Bulunamadı.' }, 404);
    }
    // statik dosya (site/ içinde kal)
    let yol = decodeURIComponent(url.pathname); if (yol === '/') { yol = '/index.html'; }
    const tam = path.normalize(path.join(SITE, yol));
    if (!tam.startsWith(SITE) || !fs.existsSync(tam) || !fs.statSync(tam).isFile()) { yanit.writeHead(404, { 'Content-Type': 'text/html' }); return yanit.end('<h1>404</h1>'); }
    yanit.writeHead(200, { 'Content-Type': TUR[path.extname(tam)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(tam).pipe(yanit);
  });
  return new Promise(function (coz) {
    sunucu.listen(port, '127.0.0.1', function () { coz({ kapat: function () { return new Promise(function (c) { sunucu.close(c); sunucu.closeAllConnections && sunucu.closeAllConnections(); }); }, durum: d }); });
  });
}

module.exports = { baslat: baslat };
if (require.main === module) { baslat(Number(process.argv[2]) || 8006).then(function () { console.log('dinleniyor'); }); }
