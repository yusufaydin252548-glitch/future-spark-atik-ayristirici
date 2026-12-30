'use strict';
/* Depolama arayüzü (çekirdek yalnızca bunu bilir). Üç gerçekleme:
     bellekDeposu()          : testler ve yerel sunucu (süreç kapanınca veri gider)
     dosyaDeposu(yol)        : yerel sunucu, isteğe bağlı kalıcılık (tek JSON dosyası)
     blobsDeposu(store)      : Netlify Blobs (store = @netlify/blobs getStore(...) nesnesi)

   Arayüz (hepsi async):
     oku(anahtar)                    -> { veri, etag } | null
     yaz(anahtar, veri, kosul?)      -> boolean (yazıldı mı)
                                         kosul: undefined  = koşulsuz yaz
                                                { yeni:true } = yalnızca anahtar yoksa yaz
                                                { etag:"..." } = yalnızca etag hâlâ aynıysa yaz
     sil(anahtar)                    -> void
     listele(onek)                   -> string[]  (anahtarlar)

   Değerler JSON ile saklanır (düz nesneler). Hata olursa DepoHatasi fırlatılır. */

const fs = require('node:fs');
const path = require('node:path');

class DepoHatasi extends Error {
  constructor(mesaj, neden) {
    super(mesaj);
    this.name = 'DepoHatasi';
    this.neden = neden;
  }
}

function bellekDeposu(baslangic) {
  const harita = new Map(); // anahtar -> { json, etag }
  let sayac = 0;
  if (baslangic) {
    for (const [k, v] of Object.entries(baslangic)) { harita.set(k, { json: v.json, etag: v.etag }); sayac = Math.max(sayac, Number(String(v.etag).replace(/\D/g, '')) || 0); }
  }
  const depo = {
    async oku(anahtar) {
      const k = harita.get(anahtar);
      if (!k) { return null; }
      return { veri: JSON.parse(k.json), etag: k.etag };
    },
    async yaz(anahtar, veri, kosul) {
      const mevcut = harita.get(anahtar);
      if (kosul && kosul.yeni && mevcut) { return false; }
      if (kosul && kosul.etag !== undefined && (!mevcut || mevcut.etag !== kosul.etag)) { return false; }
      sayac += 1;
      harita.set(anahtar, { json: JSON.stringify(veri), etag: '"' + sayac + '"' });
      if (depo._degisti) { depo._degisti(); }
      return true;
    },
    async sil(anahtar) {
      if (harita.delete(anahtar) && depo._degisti) { depo._degisti(); }
    },
    async listele(onek) {
      const out = [];
      for (const k of harita.keys()) { if (k.startsWith(onek)) { out.push(k); } }
      return out.sort();
    },
    // Test ve hata ayıklama için
    _anahtarlar() { return Array.from(harita.keys()); },
    _dokum() { const o = {}; for (const [k, v] of harita) { o[k] = v; } return o; },
    _degisti: null
  };
  return depo;
}

// Bellek deposu + tek JSON dosyasına yazma (yalnızca yerel geliştirme için; eşzamanlı çok süreç desteklenmez)
function dosyaDeposu(dosyaYolu) {
  let baslangic = null;
  try {
    baslangic = JSON.parse(fs.readFileSync(dosyaYolu, 'utf8'));
  } catch (e) { baslangic = null; }
  const depo = bellekDeposu(baslangic && typeof baslangic === 'object' ? baslangic : null);
  let bekliyor = false;
  depo._degisti = function () {
    if (bekliyor) { return; }
    bekliyor = true;
    setTimeout(() => {
      bekliyor = false;
      try {
        const gecici = dosyaYolu + '.tmp';
        fs.mkdirSync(path.dirname(path.resolve(dosyaYolu)), { recursive: true });
        fs.writeFileSync(gecici, JSON.stringify(depo._dokum()), 'utf8');
        fs.renameSync(gecici, dosyaYolu);
      } catch (e) { console.error('Dosya deposuna yazılamadı:', e && e.message); }
    }, 50);
  };
  return depo;
}

// Netlify Blobs gerçeklemesi. store: getStore({ name, consistency:'strong' }) sonucu.
function blobsDeposu(store) {
  function sar(islem) {
    return async function (...args) {
      try { return await islem(...args); }
      catch (e) { throw new DepoHatasi('Blobs hatası: ' + (e && e.name ? e.name : 'bilinmeyen'), e); }
    };
  }
  return {
    oku: sar(async (anahtar) => {
      const s = await store.getWithMetadata(anahtar, { type: 'json', consistency: 'strong' });
      if (!s || s.data === null || s.data === undefined) { return null; }
      return { veri: s.data, etag: s.etag };
    }),
    yaz: sar(async (anahtar, veri, kosul) => {
      const secenek = {};
      if (kosul && kosul.yeni) { secenek.onlyIfNew = true; }
      if (kosul && kosul.etag !== undefined) { secenek.onlyIfMatch = kosul.etag; }
      const r = await store.setJSON(anahtar, veri, secenek);
      return !kosul || r === undefined || r === null || r.modified !== false;
    }),
    sil: sar(async (anahtar) => { await store.delete(anahtar); }),
    listele: sar(async (onek) => {
      const r = await store.list({ prefix: onek });
      return (r && r.blobs ? r.blobs : []).map((b) => b.key).sort();
    })
  };
}

module.exports = { bellekDeposu, dosyaDeposu, blobsDeposu, DepoHatasi };
