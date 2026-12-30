// Future Spark tarayıcı testi. Kullanım: önce bir sunucu başlatın (örn. python -m http.server 8005 --directory d:/EmreK/offline),
// sonra: node d:/EmreK/test/tarayici/t1-akis.js http://localhost:8005/index.html ad  (diğer betikler de aynı klasörde: t3, t4, t5, t6)
// Çevrimdışı doğrulama için: EXTRA="--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost" ortam değişkenini ekleyin.
// Gerçek kamera ASLA açılmaz (sahte cihaz bayrakları cdp.js içinde sabit). Gereken: Chrome + Node 22+, ek paket yok.
// A1+A2: uçtan uca akış, sözleşme uyumu, ekran görüntüleri
const { baslat, sleep } = require('./cdp.js');
const path = require('path');
const SP = (function(){ const d = require('path').join(require('os').tmpdir(), 'futurespark-test'); require('fs').mkdirSync(d, { recursive: true }); return d; })(); // geçici çıktılar (profil, ekran görüntüsü, sonuç json) sistem temp klasörüne yazılır
const URL = process.argv[2] || 'http://localhost:8005/index.html';
const AD = process.argv[3] || 'kaynak';

const KANCA = `
window.__olay = [];
['atik:durum','atik:tahmin','atik:sayac'].forEach(function(a){
  window.addEventListener(a, function(e){ window.__olay.push({t: Date.now(), a: a, d: e.detail}); });
});
// kamera akışı izleme (track.stop() çağrıldı mı?)
(function(){
  var gum = navigator.mediaDevices && navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  window.__akislar = [];
  if (gum) navigator.mediaDevices.getUserMedia = function(c){ window.__gumCagri = (window.__gumCagri||0)+1; return gum(c).then(function(s){ window.__akislar.push(s); return s; }); };
})();
`;

(async () => {
  const b = await baslat({ profil: path.join(SP, 'prof_t1_' + AD), port: 9231, extra: (process.env.EXTRA||'').split('|').filter(Boolean) });
  const sonuc = {};
  try {
    await b.yeniBelgedeCalistir(KANCA);
    await b.git(URL, 4000);
    // Script sırası ve temel varlıklar
    sonuc.baslangic = await b.degerlendir(`JSON.stringify({
      scripts: Array.from(document.scripts).map(function(s){return s.src ? s.getAttribute('src') : '(satır içi)'}),
      kamera: !!document.getElementById('kamera'),
      kameraAttr: (function(){var v=document.getElementById('kamera');return v?{playsinline:v.hasAttribute('playsinline'),muted:v.muted,autoplay:v.autoplay}:null})(),
      AtikApp: typeof window.AtikApp, tf: typeof tf, mobilenet: typeof mobilenet, etiket: typeof window.ATIK_ETIKETLERI,
      durum: window.AtikApp && AtikApp.durum(),
      esikKaydirici: document.getElementById('esik').value,
      btn: document.getElementById('btn-baslat-yazi').textContent,
      durumYazi: document.getElementById('durum-yazi').textContent,
      lang: document.documentElement.lang, title: document.title
    })`);
    await b.ekran(path.join(SP, `ss_${AD}_1440_bos.png`));
    await b.boyut(1440, 900); await sleep(300);
    await b.ekran(path.join(SP, `ss_${AD}_1440_bos.png`));

    // Başlat
    const t0 = Date.now();
    await b.degerlendir(`document.getElementById('btn-baslat').click(); 1`);
    await sleep(600);
    sonuc.yuklenirkenBtn = await b.degerlendir(`JSON.stringify({btn: document.getElementById('btn-baslat-yazi').textContent, disabled: document.getElementById('btn-baslat').disabled, durum: document.getElementById('durum-yazi').textContent, kamerabos: document.getElementById('kamera-bos-yazi').textContent})`);
    await b.ekran(path.join(SP, `ss_${AD}_1440_yukleniyor.png`), false);
    const calisti = await b.bekleKadar(`AtikApp.durum().durum==='calisiyor'`, 90000);
    sonuc.calistiMi = calisti; sonuc.calismaSuresiMs = Date.now() - t0;
    await sleep(6000);
    sonuc.calisirken = await b.degerlendir(`JSON.stringify({
      durum: AtikApp.durum(),
      btn: document.getElementById('btn-baslat-yazi').textContent,
      durumYazi: document.getElementById('durum-yazi').textContent,
      videoW: document.getElementById('kamera').videoWidth, videoH: document.getElementById('kamera').videoHeight,
      readyState: document.getElementById('kamera').readyState,
      kameraBosGizli: document.getElementById('kamera-bos').hidden,
      tahminYazi: document.getElementById('tahmin-yazi').textContent,
      kategori: document.getElementById('tahmin').dataset.kategori,
      guven: document.getElementById('guven-yuzde').textContent,
      etiket: document.getElementById('etiket-ham').textContent,
      ilk3: Array.from(document.getElementById('ilk3').children).map(function(l){return l.textContent}),
      sayaclar: ['plastik','kagit','diger','toplam'].map(function(k){return document.getElementById('sayac-'+k).textContent}),
      gum: window.__gumCagri, akisSayisi: window.__akislar.length,
      izler: window.__akislar.map(function(s){return s.getTracks().map(function(t){return t.readyState+':'+t.label})})
    })`);
    await b.ekran(path.join(SP, `ss_${AD}_1440_calisiyor.png`));
    // Eşik kaydırıcı <-> AtikApp.durum().esik
    sonuc.esik = await b.degerlendir(`(function(){
      var r = []; var k = document.getElementById('esik');
      [10, 35, 50, 75, 95].forEach(function(v){ k.value = v; k.dispatchEvent(new Event('input', {bubbles:true})); r.push({kaydirici: v, app: AtikApp.durum().esik, gosterge: document.getElementById('esik-deger').textContent, isaret: document.getElementById('esik-isaret').style.left}); });
      k.value = 50; k.dispatchEvent(new Event('input', {bubbles:true}));
      return JSON.stringify(r); })()`);
    // Durdur
    await b.degerlendir(`document.getElementById('btn-baslat').click(); 1`);
    await sleep(800);
    sonuc.durdurdu = await b.degerlendir(`JSON.stringify({
      durum: AtikApp.durum().durum, btn: document.getElementById('btn-baslat-yazi').textContent,
      srcObject: document.getElementById('kamera').srcObject, izler: window.__akislar.map(function(s){return s.getTracks().map(function(t){return t.readyState})}),
      tahminYazi: document.getElementById('tahmin-yazi').textContent, durumYazi: document.getElementById('durum-yazi').textContent })`);
    await b.ekran(path.join(SP, `ss_${AD}_1440_durdu.png`), false);
    // Yeniden başlat
    const t1 = Date.now();
    await b.degerlendir(`document.getElementById('btn-baslat').click(); 1`);
    sonuc.yenidenCalisti = await b.bekleKadar(`AtikApp.durum().durum==='calisiyor'`, 30000);
    sonuc.yenidenSureMs = Date.now() - t1;
    await sleep(2500);
    sonuc.yenidenSon = await b.degerlendir(`JSON.stringify({durum: AtikApp.durum().durum, gum: window.__gumCagri, izler: window.__akislar.map(function(s){return s.getTracks().map(function(t){return t.readyState})}), kategori: document.getElementById('tahmin').dataset.kategori})`);
    // Olay günlüğü özeti
    sonuc.olaylar = await b.degerlendir(`JSON.stringify({
      durumlar: window.__olay.filter(function(o){return o.a==='atik:durum'}).map(function(o){return o.d.durum+(o.d.hataKodu?'/'+o.d.hataKodu:'')}),
      tahminSayisi: window.__olay.filter(function(o){return o.a==='atik:tahmin'}).length,
      ornekTahmin: (window.__olay.filter(function(o){return o.a==='atik:tahmin'})[0]||{}).d,
      tahminKategorileri: Array.from(new Set(window.__olay.filter(function(o){return o.a==='atik:tahmin'}).map(function(o){return o.d.kategori}))),
      sayacOlaylari: window.__olay.filter(function(o){return o.a==='atik:sayac'}).map(function(o){return o.d})
    })`);
    sonuc.fontlar = await b.degerlendir(`JSON.stringify({baloo: document.fonts.check('700 20px "Baloo 2"'), nunito: document.fonts.check('400 16px Nunito'), yuklu: Array.from(document.fonts).filter(function(f){return f.status==='loaded'}).map(function(f){return f.family+' '+f.weight}), tf: tf.memory().numTensors, tfBackend: tf.getBackend()})`);
    // Ağ
    sonuc.kaynaklar = await b.degerlendir(`JSON.stringify(performance.getEntriesByType('resource').map(function(r){return {ad:r.name.slice(0,140), tur:r.initiatorType, bayt:r.transferSize}}))`);
    // Boyutlar
    for (const [g, y] of [[375, 812], [768, 1024]]) {
      await b.boyut(g, y); await sleep(500);
      await b.ekran(path.join(SP, `ss_${AD}_${g}_calisiyor.png`));
      sonuc['tasma_' + g] = await b.degerlendir(`JSON.stringify({scrollW: document.documentElement.scrollWidth, innerW: innerWidth})`);
    }
    await b.boyut(1440, 900);
  } catch (e) { sonuc.HATA = String(e && e.stack || e); }
  sonuc.konsol = b.olaylar.konsol; sonuc.sayfaHata = b.olaylar.sayfaHata; sonuc.basarisiz = b.olaylar.basarisiz;
  sonuc.istekSayisi = b.olaylar.istekler.length;
  sonuc.istekListesi = b.olaylar.istekler.map((r) => r.url.slice(0, 150));
  require('fs').writeFileSync(path.join(SP, `sonuc_t1_${AD}.json`), JSON.stringify(sonuc, null, 1));
  await b.kapat();
  console.log('bitti', AD);
})();
