const { baslat, sleep } = require('./cdp.js');
const path = require('path'); const fs = require('fs');
const SP = (function(){ const d = require('path').join(require('os').tmpdir(), 'futurespark-test'); require('fs').mkdirSync(d, { recursive: true }); return d; })(); // geçici çıktılar (profil, ekran görüntüsü, sonuç json) sistem temp klasörüne yazılır const PORT = 9234;
const KANCA = `window.__olay=[]; ['atik:durum','atik:tahmin','atik:sayac'].forEach(function(a){ window.addEventListener(a,function(e){ window.__olay.push({t:Date.now(),a:a,d:e.detail}); }); });`;
const ozet = `JSON.stringify({vis: document.visibilityState, durum: AtikApp.durum().durum, tahmin: window.__olay.filter(function(o){return o.a==='atik:tahmin'}).length, video: document.getElementById('kamera').readyState})`;
(async () => {
  const b = await baslat({ profil: path.join(SP, 'prof_t4'), port: PORT });
  const s = {};
  try {
    await b.yeniBelgedeCalistir(KANCA);
    await b.git('http://localhost:8005/index.html', 2000); await b.bekleKadar(`document.readyState==='complete' && !!window.AtikApp`, 30000);
    const ilk = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page');
    await b.degerlendir(`document.getElementById('btn-baslat').click(); 1`);
    await b.bekleKadar(`AtikApp.durum().durum==='calisiyor'`, 90000);
    await sleep(2000);
    s.on_calisiyor = await b.degerlendir(ozet);
    await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
    await sleep(1500);
    await b.degerlendir(`window.__olay.length=0;1`);
    await sleep(4000);
    s.gizli_4sn = await b.degerlendir(ozet);
    // gizliyken Durdur + Başlat
    await b.degerlendir(`AtikApp.durdur(); AtikApp.baslat(); 1`);
    await sleep(5000);
    s.gizliyken_baslat = await b.degerlendir(ozet);
    await fetch(`http://127.0.0.1:${PORT}/json/activate/${ilk.id}`);
    await sleep(500);
    await b.degerlendir(`window.__olay.length=0;1`);
    await sleep(4000);
    s.donunce_4sn = await b.degerlendir(ozet);
  } catch (e) { s.HATA = String(e.stack || e); }
  s.konsol = b.olaylar.konsol; s.sayfaHata = b.olaylar.sayfaHata;
  fs.writeFileSync(path.join(SP, 'sonuc_t4.json'), JSON.stringify(s, null, 1));
  await b.kapat(); console.log('bitti');
})();
