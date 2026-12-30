const { baslat, sleep } = require('./cdp.js');
const path = require('path'); const fs = require('fs');
const SP = (function(){ const d = require('path').join(require('os').tmpdir(), 'futurespark-test'); require('fs').mkdirSync(d, { recursive: true }); return d; })(); // geçici çıktılar (profil, ekran görüntüsü, sonuç json) sistem temp klasörüne yazılır
const KANCA = `window.__olay=[]; ['atik:durum','atik:tahmin','atik:sayac'].forEach(function(a){ window.addEventListener(a,function(e){ window.__olay.push({t:Date.now(),a:a,d:e.detail}); }); });`;
const ozet = `JSON.stringify({sayac: AtikApp.durum().sayac, tahmin: window.__olay.filter(function(o){return o.a==='atik:tahmin'}).map(function(o){return o.d.kategori[0]+Math.round(o.d.guven*100)}).join(' '), sayacOl: window.__olay.filter(function(o){return o.a==='atik:sayac'}).length}); `;
(async () => {
  const b = await baslat({ profil: path.join(SP, 'prof_t3'), port: 9233 });
  const s = {};
  try {
    await b.yeniBelgedeCalistir(KANCA);
    await b.git('http://localhost:8005/index.html', 2000);
    await b.degerlendir(`document.getElementById('btn-baslat').click(); 1`);
    await b.bekleKadar(`AtikApp.durum().durum==='calisiyor'`, 90000);
    const set = (v) => b.degerlendir(`(function(){ var k=document.getElementById('esik'); k.value=${v}; k.dispatchEvent(new Event('input',{bubbles:true})); return 1})()`);
    await set(10); await sleep(7000);
    s.a_esik10 = await b.degerlendir(ozet);
    await b.degerlendir(`window.__olay.length=0;1`);
    await set(95); await sleep(3000);
    s.b_esik95 = await b.degerlendir(ozet);
    await b.degerlendir(`window.__olay.length=0;1`);
    await set(10); await sleep(6000);
    s.c_esik10_tekrar = await b.degerlendir(ozet);
    await b.degerlendir(`document.getElementById('btn-sifirla').click(); window.__olay.length=0; 1`);
    await sleep(5000);
    s.d_sifirla_sonrasi = await b.degerlendir(ozet);
    // Durdur -> Başlat: aynı nesne yeniden sayılır mı?
    await b.degerlendir(`window.__olay.length=0; AtikApp.durdur(); 1`);
    await sleep(500);
    await b.degerlendir(`AtikApp.baslat(); 1`);
    await b.bekleKadar(`AtikApp.durum().durum==='calisiyor'`, 30000);
    await sleep(6000);
    s.e_durdur_baslat_sonrasi = await b.degerlendir(ozet);
  } catch (e) { s.HATA = String(e.stack || e); }
  fs.writeFileSync(path.join(SP, 'sonuc_t3.json'), JSON.stringify(s, null, 1));
  await b.kapat(); console.log('bitti');
})();
