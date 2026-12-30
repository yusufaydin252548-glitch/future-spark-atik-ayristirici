'use strict';
/* Future Spark - YEREL GELİŞTİRME / TEST SUNUCUSU (sınıfta ve yayında kullanılmaz)

   - site/ klasörünü statik sunar.
   - /api/* isteklerini, Netlify'daki ile AYNI çekirdek modül (netlify/lib/cekirdek.js) üzerinden yanıtlar.
   - Depolama varsayılan olarak bellektedir (sunucu kapanınca silinir). --dosya=<yol> ile tek dosyaya yazılır.
   - Yalnızca 127.0.0.1'e bağlanır (ağdaki başka cihazlar erişemez).

   Çalıştırma:
     node sunucu/yerel-sunucu.js --pin=1234 --port=8004
     (PIN yerine ortam değişkeni de olur:  EGITMEN_PIN=1234 node sunucu/yerel-sunucu.js)
   Seçenekler: --port=<n> (varsayılan 8004), --pin=<metin>, --dosya=<yol>
   PIN verilmezse eğitmen uçları 503 döner (Netlify'daki davranışla aynı). */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const cekirdek = require('../netlify/lib/cekirdek.js');
const { bellekDeposu, dosyaDeposu } = require('../netlify/lib/depo.js');

function argumanlar(argv) {
  const s = {};
  for (const a of argv) {
    const m = /^--([a-z]+)=(.*)$/.exec(a);
    if (m) { s[m[1]] = m[2]; }
  }
  return s;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8',
  '.bin': 'application/octet-stream', '.md': 'text/markdown; charset=utf-8', '.map': 'application/json; charset=utf-8'
};

// Netlify'daki /ogretmen.html başlığıyla aynı (netlify.toml): yerelde de aynı kurallar altında denenir.
const OGRETMEN_CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function sunucuOlustur(secenek) {
  const kok = path.resolve(secenek.kok);
  const depo = secenek.depo;
  const cek = cekirdek.olustur({ depo: depo, pin: () => secenek.pin, gunluk: secenek.gunluk });

  function jsonGonder(res, durum, govde, basliklar) {
    const metin = JSON.stringify(govde);
    res.writeHead(durum, Object.assign({ 'Content-Length': Buffer.byteLength(metin) }, basliklar));
    res.end(metin);
  }

  function govdeOku(req, GOVDE_MAKS) {
    return new Promise((coz) => {
      const uzunluk = Number(req.headers['content-length']);
      if (Number.isFinite(uzunluk) && uzunluk > GOVDE_MAKS) { req.resume(); coz({ buyuk: true }); return; }
      const parcalar = [];
      let toplam = 0;
      let bitti = false;
      req.on('data', (p) => {
        if (bitti) { return; }
        toplam += p.length;
        if (toplam > GOVDE_MAKS) { bitti = true; req.resume(); coz({ buyuk: true }); return; }
        parcalar.push(p);
      });
      req.on('end', () => { if (!bitti) { bitti = true; coz({ metin: Buffer.concat(parcalar).toString('utf8') }); } });
      req.on('error', () => { if (!bitti) { bitti = true; coz({ metin: '' }); } });
    });
  }

  async function apiIsle(req, res, url) {
    const istek = {
      yontem: req.method,
      yol: cekirdek.yolAyikla(url.pathname),
      sorgu: { surum: url.searchParams.get('surum') || undefined, id: url.searchParams.get('id') || undefined, bekleyen: url.searchParams.get('bekleyen') || undefined },
      pin: typeof req.headers['x-egitmen-pin'] === 'string' ? req.headers['x-egitmen-pin'] : null,
      ip: req.socket.remoteAddress || '',
      govde: null,
      govdeBuyuk: false
    };
    if (req.method === 'POST') {
      const g = await govdeOku(req, cekirdek.govdeSiniri(istek.yol));
      if (g.buyuk) { istek.govdeBuyuk = true; } else { istek.govde = g.metin; }
    }
    const y = await cek.isle(istek);
    jsonGonder(res, y.durum, y.govde, y.basliklar);
  }

  function statikGonder(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return; }
    let yol;
    try { yol = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400); res.end('Hatalı adres'); return; }
    if (yol.includes('\0')) { res.writeHead(400); res.end('Hatalı adres'); return; }
    if (yol.endsWith('/')) { yol += 'index.html'; }
    const dosya = path.resolve(kok, '.' + path.posix.normalize(yol));
    if (dosya !== kok && !dosya.startsWith(kok + path.sep)) { res.writeHead(403); res.end('Yasak'); return; }
    fs.stat(dosya, (hata, st) => {
      if (hata || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Bulunamadı'); return; }
      const tur = MIME[path.extname(dosya).toLowerCase()] || 'application/octet-stream';
      const basliklar = {
        'Content-Type': tur, 'Content-Length': st.size, 'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY'
      };
      if (path.basename(dosya) === 'ogretmen.html') {
        basliklar['Content-Security-Policy'] = OGRETMEN_CSP;
        basliklar['X-Robots-Tag'] = 'noindex, nofollow';
      }
      res.writeHead(200, basliklar);
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(dosya).pipe(res);
    });
  }

  const sunucu = http.createServer((req, res) => {
    let url;
    try { url = new URL(req.url, 'http://127.0.0.1'); } catch (e) { res.writeHead(400); res.end('Hatalı istek'); return; }
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      apiIsle(req, res, url).catch(() => {
        try { jsonGonder(res, 500, { ok: false, hata: 'sunucu', mesaj: 'Sunucuda beklenmeyen bir sorun oldu.' }, { 'Content-Type': 'application/json; charset=utf-8' }); } catch (e) { /* yok say */ }
      });
      return;
    }
    statikGonder(req, res, url);
  });
  sunucu.requestTimeout = 15000;
  return sunucu;
}

module.exports = { sunucuOlustur, argumanlar };

if (require.main === module) {
  const arg = argumanlar(process.argv.slice(2));
  const port = Number(arg.port || process.env.PORT || 8004);
  const pin = arg.pin !== undefined ? arg.pin : process.env.EGITMEN_PIN;
  const depo = arg.dosya ? dosyaDeposu(path.resolve(arg.dosya)) : bellekDeposu();
  const sunucu = sunucuOlustur({ kok: path.join(__dirname, '..', 'site'), depo: depo, pin: pin });
  sunucu.listen(port, '127.0.0.1', () => {
    console.log('Future Spark yerel sunucu: http://127.0.0.1:' + port + '/');
    console.log('Eğitmen sayfası: http://127.0.0.1:' + port + '/ogretmen.html');
    console.log(pin ? 'Eğitmen PIN\'i ayarlı.' : 'UYARI: PIN verilmedi, eğitmen uçları 503 döner (--pin=... ya da EGITMEN_PIN).');
    console.log(arg.dosya ? 'Depolama: dosya (' + arg.dosya + ')' : 'Depolama: bellek (sunucu kapanınca silinir)');
    console.log('Bu sunucu yalnızca geliştirme/test içindir.');
  });
}
