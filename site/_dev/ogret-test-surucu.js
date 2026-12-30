// Future Spark - eşya öğretme tarayıcı testi sürücüsü (Ajan A).
// Önce sunucu: python -m http.server 8002 --bind 127.0.0.1 --directory d:\EmreK\site
// Sonra:       node site/_dev/ogret-test-surucu.js [sunucu-adresi]
// Chrome sahte kamera bayraklarıyla açılır (cdp.js, GERÇEK kamera asla), CDP portu 9232,
// profil klasörü sistem temp dizininde. Aşama 1: öğret ve sına; sayfa yenilenir; aşama 2: geri geldi mi.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { baslat } = require(path.join(__dirname, '..', '..', 'test', 'tarayici', 'cdp.js'));

const SUNUCU = process.argv[2] || 'http://127.0.0.1:8002';
const CIKTI = process.env.OGRET_CIKTI || path.join(os.tmpdir(), 'futurespark-test');
fs.mkdirSync(CIKTI, { recursive: true });

(async () => {
  const b = await baslat({ profil: path.join(CIKTI, 'prof_ogret_9232'), port: 9232 });
  const sonuc = { asama1: null, asama2: null };
  let cikis = 0;
  try {
    for (const asama of [1, 2]) {
      await b.git(`${SUNUCU}/_dev/ogret-test.html?asama=${asama}`, 1500);
      const bitti = await b.bekleKadar('window.__bitti === true', 600000, 1000);
      const ham = await b.degerlendir('JSON.stringify(window.__S)');
      sonuc['asama' + asama] = ham ? JSON.parse(ham) : null;
      if (!bitti) { console.log('ASAMA', asama, 'ZAMAN ASIMI'); cikis = 1; }
    }
  } catch (e) { sonuc.HATA = String(e && e.stack || e); cikis = 1; }
  sonuc.konsol = b.olaylar.konsol.filter((k) => /error|log-error|log-warning/i.test(k.tur)).slice(0, 40);
  sonuc.sayfaHata = b.olaylar.sayfaHata;
  sonuc.ag = b.olaylar.basarisiz;
  fs.writeFileSync(path.join(CIKTI, 'sonuc_ogret.json'), JSON.stringify(sonuc, null, 1));
  await b.kapat();
  for (const a of ['asama1', 'asama2']) {
    const s = sonuc[a]; if (!s) { cikis = 1; console.log(a, 'sonuç yok'); continue; }
    const tamam = s.kontroller.filter((k) => k.tamam).length;
    console.log(`${a}: ${tamam}/${s.kontroller.length} kontrol geçti, ${s.toplamMs} ms, hata=${s.hatalar.length}`);
    s.kontroller.filter((k) => !k.tamam).forEach((k) => { cikis = 1; console.log('  BAŞARISIZ:', k.ad, JSON.stringify(k.ayrinti)); });
    s.hatalar.forEach((h) => { cikis = 1; console.log('  SAYFA HATASI:', h.slice(0, 300)); });
  }
  if (sonuc.sayfaHata.length || sonuc.HATA) { cikis = 1; console.log('sayfaHata/HATA:', sonuc.sayfaHata, sonuc.HATA); }
  console.log('çıktı:', path.join(CIKTI, 'sonuc_ogret.json'));
  process.exit(cikis);
})();
