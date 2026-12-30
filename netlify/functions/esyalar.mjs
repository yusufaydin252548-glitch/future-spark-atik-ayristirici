// Future Spark - Ortak eşya havuzu: Netlify Function (modern biçim: Request -> Response).
// İş mantığı netlify/lib/cekirdek.js içindedir; bu dosya yalnızca HTTP ve Netlify Blobs bağdaştırıcısıdır.
// /api/* istekleri netlify.toml içindeki yönlendirmeyle buraya gelir.
import { getStore } from '@netlify/blobs';
import cekirdek from '../lib/cekirdek.js';
import depoModulu from '../lib/depo.js';

const SABIT_BASLIK = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
};

// İstek gövdesini en çok `maks` bayt okur; aşarsa okumayı bırakır.
async function govdeOku(req, maks) {
  const uzunluk = Number(req.headers.get('content-length'));
  if (Number.isFinite(uzunluk) && uzunluk > maks) { return { buyuk: true }; }
  if (!req.body) { return { metin: '' }; }
  const okuyucu = req.body.getReader();
  const parcalar = [];
  let toplam = 0;
  for (;;) {
    const { done, value } = await okuyucu.read();
    if (done) { break; }
    toplam += value.length;
    if (toplam > maks) { try { await okuyucu.cancel(); } catch (e) { /* yok say */ } return { buyuk: true }; }
    parcalar.push(value);
  }
  return { metin: Buffer.concat(parcalar).toString('utf8') };
}

function jsonYanit(durum, govde, ek) {
  return new Response(JSON.stringify(govde), { status: durum, headers: Object.assign({}, SABIT_BASLIK, ek || {}) });
}

// depoUret: her çağrıda bir depo nesnesi döndüren işlev (Netlify'da Blobs, testte bellek).
export function handlerOlustur(depoUret, pinAl) {
  let cek = null;
  return async function (req, context) {
    try {
      if (!cek) {
        cek = cekirdek.olustur({ depo: depoUret(), pin: pinAl || (() => process.env.EGITMEN_PIN) });
      }
      const url = new URL(req.url);
      const yontem = req.method.toUpperCase();
      const istek = {
        yontem: yontem,
        yol: cekirdek.yolAyikla(url.pathname),
        sorgu: { surum: url.searchParams.get('surum') || undefined, id: url.searchParams.get('id') || undefined, bekleyen: url.searchParams.get('bekleyen') || undefined },
        pin: req.headers.get('x-egitmen-pin'),
        ip: (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || '',
        govde: null,
        govdeBuyuk: false
      };
      if (yontem === 'POST') {
        const g = await govdeOku(req, cekirdek.govdeSiniri(istek.yol));
        if (g.buyuk) { istek.govdeBuyuk = true; } else { istek.govde = g.metin; }
      }
      const y = await cek.isle(istek);
      return jsonYanit(y.durum, y.govde, y.basliklar);
    } catch (e) {
      // Blobs ortamı yoksa ya da beklenmeyen hata: iç ayrıntı verilmez.
      cek = null;
      console.error('esyalar işlevi hatası: ' + (e && e.name ? e.name : 'Hata'));
      return jsonYanit(503, { ok: false, hata: 'depolama', mesaj: 'Ortak kayıt şu an kullanılamıyor. Biraz sonra tekrar dene.' });
    }
  };
}

// Netlify Blobs: güçlü tutarlılık (silme/güncelleme hemen görünsün; sayaç ve onay sırası güvenilir olsun).
export default handlerOlustur(() => depoModulu.blobsDeposu(getStore({ name: 'esyalar', consistency: 'strong' })));
