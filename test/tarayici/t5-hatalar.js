// A3: hata senaryoları (kamera izni yok, kamera yok, model engelli, tam çevrimdışı, güvensiz adres)
const { baslat, sleep } = require('./cdp.js');
const path = require('path'); const fs = require('fs');
const SP = (function(){ const d = require('path').join(require('os').tmpdir(), 'futurespark-test'); require('fs').mkdirSync(d, { recursive: true }); return d; })(); // geçici çıktılar (profil, ekran görüntüsü, sonuç json) sistem temp klasörüne yazılır
const BASE = process.env.BASE || 'http://localhost:8005/index.html';
const KANCA = `window.__olay=[]; ['atik:durum','atik:tahmin','atik:sayac'].forEach(function(a){ window.addEventListener(a,function(e){ window.__olay.push({t:Date.now(),a:a,d:e.detail}); }); });`;
const stub = (ad) => `(function(){ if(!navigator.mediaDevices) return; navigator.mediaDevices.getUserMedia = function(){ window.__gum=(window.__gum||0)+1; return Promise.reject(new DOMException('test', '${ad}')); }; })();`;
const ui = `JSON.stringify({
  durum: AtikApp.durum().durum, durumYazi: document.getElementById('durum-yazi').textContent,
  hataGorunur: !document.getElementById('hata').hidden, hataBaslik: document.getElementById('hata-baslik').textContent,
  hataMetin: document.getElementById('hata-metin').textContent, hataAyrinti: document.getElementById('hata-ayrinti').hidden ? '' : document.getElementById('hata-ayrinti').textContent,
  kameraBos: document.getElementById('kamera-bos-yazi').textContent, btn: document.getElementById('btn-baslat-yazi').textContent, btnDisabled: document.getElementById('btn-baslat').disabled,
  olaylar: window.__olay.filter(function(o){return o.a==='atik:durum'}).map(function(o){return o.d.durum+(o.d.hataKodu?'/'+o.d.hataKodu:'')+(o.d.mesaj?' | '+o.d.mesaj:'')}) })`;

async function senaryo(ad, { extra = [], kanca = '', url = BASE, bekle = 'AtikApp.durum().durum==="hata"', sure = 120000, tekrar = false }) {
  const b = await baslat({ profil: path.join(SP, 'prof_t5_' + ad), port: 9240 + Math.floor(Math.random() * 50), extra });
  const r = { ad };
  try {
    await b.yeniBelgedeCalistir(KANCA + kanca);
    await b.git(url, 1500);
    await b.bekleKadar(`document.readyState==='complete'`, 60000);
    await sleep(1500);
    r.sayfa = await b.degerlendir(`JSON.stringify({AtikApp: typeof window.AtikApp, tf: typeof tf, mobilenet: typeof mobilenet, fontlar: Array.from(document.fonts).map(function(f){return f.family+':'+f.status}).slice(0,6), govdeFont: getComputedStyle(document.body).fontFamily.slice(0,60)})`);
    const t0 = Date.now();
    await b.degerlendir(`document.getElementById('btn-baslat').click(); 1`);
    r.beklemeBasladi = await (async () => { await sleep(700); return b.degerlendir(ui); })();
    r.hataGeldi = await b.bekleKadar(bekle, sure);
    r.sureMs = Date.now() - t0;
    r.ui = await b.degerlendir(ui);
    await b.boyut(1280, 800); await sleep(300);
    await b.ekran(path.join(SP, `ss_hata_${ad}_1280.png`), false);
    await b.boyut(375, 812); await sleep(300);
    await b.ekran(path.join(SP, `ss_hata_${ad}_375.png`), true);
    await b.boyut(1280, 800);
    if (tekrar) {
      await b.degerlendir(`window.__olay.length=0; document.getElementById('btn-baslat').click(); 1`);
      await sleep(800);
      r.tekrarBasladi = await b.degerlendir(ui);
      await b.bekleKadar(bekle, sure);
      r.tekrarSonu = await b.degerlendir(ui);
    }
  } catch (e) { r.HATA = String(e.stack || e); }
  r.konsol = b.olaylar.konsol.slice(0, 15); r.sayfaHata = b.olaylar.sayfaHata; r.basarisiz = b.olaylar.basarisiz.slice(0, 12);
  await b.kapat();
  return r;
}
(async () => {
  const hedef = process.argv[2] || 'hepsi';
  const tum = {
    izin: () => senaryo('izin', { kanca: stub('NotAllowedError'), tekrar: true }),
    yok: () => senaryo('yok', { kanca: stub('NotFoundError') }),
    mesgul: () => senaryo('mesgul', { kanca: stub('NotReadableError') }),
    modelEngelli: () => senaryo('modelEngelli', { extra: ['--host-resolver-rules=MAP tfhub.dev ~NOTFOUND, MAP www.kaggle.com ~NOTFOUND, MAP storage.googleapis.com ~NOTFOUND'], tekrar: true }),
    tamCevrimdisi: () => senaryo('tamCevrimdisi', { extra: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] }),
    fontEngelli: () => senaryo('fontEngelli', { extra: ['--host-resolver-rules=MAP fonts.googleapis.com ~NOTFOUND, MAP fonts.gstatic.com ~NOTFOUND'], bekle: 'AtikApp.durum().durum==="calisiyor"' }),
    guvensiz: () => senaryo('guvensiz', { url: process.env.LANURL, extra: ['--unsafely-treat-insecure-origin-as-secure=http://zzz'] })
  };
  const secilen = hedef === 'hepsi' ? Object.keys(tum).filter((k) => k !== 'guvensiz') : [hedef];
  const hepsi = [];
  for (const k of secilen) { console.log('->', k); hepsi.push(await tum[k]()); fs.writeFileSync(path.join(SP, 'sonuc_t5_' + (hedef === 'hepsi' ? 'hepsi' : hedef) + '.json'), JSON.stringify(hepsi, null, 1)); }
  console.log('bitti');
})();
