// Bellek sızıntısı (tf tensör sayısı), model önbelleği, yeniden yükleme süresi
const { baslat, sleep } = require('./cdp.js');
const path = require('path'); const fs = require('fs');
const SP = (function(){ const d = require('path').join(require('os').tmpdir(), 'futurespark-test'); require('fs').mkdirSync(d, { recursive: true }); return d; })(); // geçici çıktılar (profil, ekran görüntüsü, sonuç json) sistem temp klasörüne yazılır const URL = process.argv[2] || 'http://localhost:8005/index.html'; const AD = process.argv[3] || 'kaynak';
const PORT = 9260 + Math.floor(Math.random()*20);
(async () => {
  const b = await baslat({ profil: path.join(SP, 'prof_t6_' + AD), port: PORT, extra: (process.env.EXTRA||'').split('|').filter(Boolean) });
  const s = {};
  try {
    const yukle = async () => { await b.git(URL, 1500); await b.bekleKadar(`document.readyState==='complete' && !!window.AtikApp`, 30000); };
    const calistir = async () => { const t0 = Date.now(); await b.degerlendir(`document.getElementById('btn-baslat').click(); 1`); const ok = await b.bekleKadar(`AtikApp.durum().durum==='calisiyor'`, 90000); return { ok, ms: Date.now() - t0 }; };
    await yukle();
    s.ilkAcilis = await calistir();
    await sleep(4000);
    const mem = () => b.degerlendir(`JSON.stringify({tensor: tf.memory().numTensors, bayt: tf.memory().numBytes, heapMB: Math.round(performance.memory.usedJSHeapSize/1048576), dinleyici: typeof getEventListeners})`);
    s.bellek_5sn = await mem();
    await sleep(60000);
    s.bellek_65sn = await mem();
    s.tahminHizi = await b.degerlendir(`new Promise(function(r){var n=0;function f(){n++}; window.addEventListener('atik:tahmin',f); setTimeout(function(){window.removeEventListener('atik:tahmin',f); r(n/10)},10000)})`);
    // yeniden yükleme: model önbellekten mi?
    b.olaylar.onbellek.length = 0; b.olaylar.istekler.length = 0; b.olaylar.basarisiz.length = 0;
    await yukle();
    s.ikinciAcilis = await calistir();
    const cache = new Set(b.olaylar.onbellek);
    s.ikinci_istekler = b.olaylar.istekler.map((r) => (cache.has(r.id) ? '[ÖNBELLEK] ' : '[AĞ] ') + r.url.slice(0, 110));
  } catch (e) { s.HATA = String(e.stack || e); }
  s.konsol = b.olaylar.konsol.slice(0, 10); s.sayfaHata = b.olaylar.sayfaHata;
  fs.writeFileSync(path.join(SP, `sonuc_t6_${AD}.json`), JSON.stringify(s, null, 1));
  await b.kapat(); console.log('bitti');
})();
