// Future Spark - ortak havuz arayüzü TARAYICI testi (Ajan F). GERÇEK KAMERA AÇILMAZ (kamera hiç başlatılmaz;
// ayrıca Chrome sahte kamera bayraklarıyla açılır). Sunucu da GERÇEK DEĞİL: senkron-sahte-sunucu.js.
// Çalıştır: node site/_dev/senkron-tarayici-test.js <profil-klasoru> [sunucu-port=8006] [cdp-port=9233] [ekran-klasoru]
const path = require('node:path');
const fs = require('node:fs');
const cdp = require(path.join(__dirname, '..', '..', 'test', 'tarayici', 'cdp.js'));
const sunucuModul = require(path.join(__dirname, 'senkron-sahte-sunucu.js'));

const profil = process.argv[2];
const PORT = Number(process.argv[3]) || 8006;
const CDP = Number(process.argv[4]) || 9233;
const EKRAN = process.argv[5] || null;
if (!profil) { console.error('profil klasörü gerekli'); process.exit(2); }

const sonuclar = [];
function K(ad, kosul, ek) {
  sonuclar.push({ ad: ad, ok: !!kosul });
  console.log((kosul ? 'GEÇTİ  ' : 'KALDI  ') + ad + (kosul ? '' : '  -> ' + JSON.stringify(ek)));
}

(async () => {
  const s = await sunucuModul.baslat(PORT);
  const t = await cdp.baslat({ profil: profil, port: CDP, genislik: 1280, yukseklik: 900 });
  const url = 'http://127.0.0.1:' + PORT + '/index.html';
  const ev = (x) => t.degerlendir(x);
  const sleep = cdp.sleep;
  // Sayfa (CDN betikleri dahil) yüklenene ve ilk yoklama bitene kadar bekle; sabit süre yerine koşul.
  const yukle = async () => { await t.git(url, 300); await t.bekleKadar(`!!(window.OgretArayuz && window.AtikSenkron && AtikSenkron.durum().durum !== 'baglaniyor')`, 30000, 200); await sleep(300); };
  try {
    // ---------- 1. API YOK (statik sunucu gibi): sayfa bozulmadan çalışır ----------
    await yukle();
    await ev(`localStorage.clear()`);
    await yukle();
    K('script sırası: ad-kurallari, ogret, app, etiketler-tr, senkron, ogret-arayuz',
      JSON.stringify(await ev(`Array.from(document.scripts).map(s=>s.getAttribute('src')||'').filter(x=>x&&!x.startsWith('http'))`)) ===
      JSON.stringify(['labels.js', 'ad-kurallari.js', 'ogret.js', 'app.js', 'etiketler-tr.js', 'senkron.js', 'ogret-arayuz.js']));
    K('AtikSenkron, AtikAdKurallari, AtikOgret.ortakYukle yüklü', await ev(`!!(window.AtikSenkron && window.AtikAdKurallari && AtikOgret.ortakYukle)`));
    K('sunucu yokken: durum ulasilamiyor', await ev(`AtikSenkron.durum().durum`) === 'ulasilamiyor', await ev(`AtikSenkron.durum()`));
    const bilgi = await ev(`document.getElementById('ortak-bilgi').textContent`);
    K('sunucu yokken: "Ortak kayıt kullanılamıyor" görünür', /Ortak kayıt kullanılamıyor/.test(bilgi), bilgi);
    K('sunucu yokken: öğretme paneli açık ve kullanılabilir', await ev(`document.getElementById('ogret-kapali').hidden === true`));
    K('sunucu yokken: sayfa hatası yok', t.olaylar.sayfaHata.length === 0, t.olaylar.sayfaHata);

    // ---------- 2. Ad kuralları (öğretme paneli) ----------
    const dene = async (ad, kat) => ev(`(async()=>{
      const a=document.getElementById('ogret-ad'); a.value=${JSON.stringify(ad)}; a.dispatchEvent(new Event('input',{bubbles:true}));
      document.getElementById('kat-${kat}').checked=true;
      document.getElementById('ogret-form').requestSubmit();
      await new Promise(r=>setTimeout(r,150));
      return { hata: document.getElementById('ogret-ad-hata').textContent, invalid: a.getAttribute('aria-invalid'),
               kamera: document.getElementById('ogret-kamera-uyari').textContent, liste: AtikOgret.liste().length };
    })()`);
    for (const ad of ['Bira şişesi', 'Şarap kadehi', 'Votka', 'b1ra', 'Rakı']) {
      const r = await dene(ad, 'cam');
      K('alkol adı reddedilir, nazik mesaj, adı yansıtmaz: ' + ad.replace(/./g, (c, i) => i === 0 ? c : '*'),
        r.invalid === 'true' && /uygun değil/.test(r.hata) && !/bira|şarap|votka|rakı|alkol/i.test(r.hata) && r.liste === 0, r);
    }
    let r = await dene('0532 123 45 67', 'diger');
    K('telefon numarası reddedilir', r.invalid === 'true' && /kişisel bilgi/.test(r.hata) && r.liste === 0, r);
    r = await dene('<img src=x onerror=alert(1)>', 'diger');
    K('HTML benzeri ad reddedilir (karakter)', r.invalid === 'true' && r.liste === 0, r);
    r = await dene('Cam kavanoz', 'cam');
    K('geçerli ad kuralı geçer; kamera kapalı olduğu için "Önce kamerayı başlat." (ad hatası yok)', r.invalid === null && /Önce kamerayı başlat/.test(r.kamera) && r.hata === '', r);
    r = await dene('Plastik şişe', 'cam');
    K('uyumsuz ad-kategori: yumuşak uyarı (engellemez)', r.invalid === null && /benziyor/.test(r.hata), r);

    // ---------- 3. API AÇIK: ortak havuz, gönderim, rozetler ----------
    await t.git('http://127.0.0.1:' + PORT + '/__ayar?api=acik', 300);
    await yukle();
    K('API açıkken: bağlı', await ev(`AtikSenkron.durum().durum`) === 'bagli', await ev(`AtikSenkron.durum()`));
    const ortak = await ev(`Array.from(document.querySelectorAll('#ortak-liste .oge-ad')).map(e=>e.textContent)`);
    K('ortak liste: yalnızca uygun ad ("Süt kutusu"), alkol adlı eşya yok', JSON.stringify(ortak) === '["Süt kutusu"]', ortak);
    K('ortak sayacı "1 eşya", boş yazısı gizli', await ev(`document.getElementById('ortak-sayi').textContent`) === '1 eşya' && await ev(`document.getElementById('ortak-bos').hidden`));
    K('"Ortak kayıt kullanılamıyor" mesajı kalktı', await ev(`document.getElementById('ortak-bilgi').textContent`) === '');
    K('AtikOgret.ortakListe 1 eşya (süzgeç ogret katmanında)', await ev(`AtikOgret.ortakListe().length`) === 1);

    // Öğrenci eşya öğretir (kamera yerine app.js olaylarını ve ogret.js'i doğrudan kullanarak, gerçek kamera yok)
    await ev(`(()=>{
      const v=n=>{const a=[];for(let i=0;i<1280;i++)a.push(Math.sin(n*i+1)+0.01*Math.cos(i*n*3));return a;};
      AtikOgret.modelAyarla({version:2,alpha:1});
      window.dispatchEvent(new CustomEvent('atik:ogret',{detail:{asama:'cekiliyor',yapilan:0,hedef:3}}));
      const s=AtikOgret.ornekEkleCoklu('Cam kavanoz','cam',[v(1),v(1.001),v(1.002)]);
      window.__urun=s.urun;
      window.dispatchEvent(new CustomEvent('atik:ogret',{detail:{asama:'bitti',yapilan:3,hedef:3,urun:s.urun}}));
    })()`);
    await sleep(800);
    const rozet = await ev(`(()=>{const r=document.querySelector('#ogret-liste .durum-rozet');return r?{t:r.textContent,h:r.hidden,d:r.dataset.durum}:null})()`);
    K('öğretilen eşyanın yanında rozet: "Eğitmen onayı bekleniyor"', rozet && rozet.t === 'Eğitmen onayı bekleniyor' && !rozet.h && rozet.d === 'bekliyor', rozet);
    const ozet = await (await fetch('http://127.0.0.1:' + PORT + '/__ayar/ozet')).json();
    K('sunucuya tek POST gitti: ad, kategori, model, 3 vektör, istemci (fotoğraf/başka alan yok)',
      ozet.bekleyen.length === 1 && ozet.bekleyen[0].ad === 'Cam kavanoz' && ozet.bekleyen[0].vSayisi === 3 &&
      JSON.stringify(ozet.bekleyen[0].alanlar) === JSON.stringify(['ad', 'istemci', 'kategori', 'model', 'v']), ozet);
    K('kendi eşyası ortak listede ÇİFT görünmez ve ortak sayısı değişmedi', await ev(`AtikOgret.ortakListe().length`) === 1);

    // eğitmen onaylar -> rozet "Herkese açıldı"
    const sid = ozet.bekleyen[0].id;
    await t.git('http://127.0.0.1:' + PORT + '/__ayar/durum?id=' + sid + '&durum=onayli', 200);
    await yukle(); // sayfa yenilenir: durum kayıtlı, yoklamada onaylandığı öğrenilir
    const rozet2 = await ev(`(()=>{const r=document.querySelector('#ogret-liste .durum-rozet');return r?{t:r.textContent,h:r.hidden,d:r.dataset.durum}:null})()`);
    K('sayfa yenilenince rozet "Herkese açıldı"', rozet2 && rozet2.t === 'Herkese açıldı' && rozet2.d === 'onayli', rozet2);
    K('yenilemeden sonra eşya yerelde duruyor (localStorage)', await ev(`AtikOgret.liste().length`) === 1);

    // reddedildi
    await t.git('http://127.0.0.1:' + PORT + '/__ayar/durum?id=' + sid + '&durum=reddedildi', 200);
    await yukle();
    await ev(`AtikSenkron.yokla()`); await sleep(300);
    // onaylı eşyalar yalnızca sürüm değişince yeniden sorulur; sunucu bunu sürümü artırarak sağladı
    await ev(`AtikSenkron.yokla()`); await sleep(500);
    const rozet3 = await ev(`(()=>{const r=document.querySelector('#ogret-liste .durum-rozet');return r?r.textContent:null})()`);
    K('eğitmen sonradan reddedince rozet "Reddedildi"', rozet3 === 'Reddedildi', rozet3);

    // ---------- 4. Güvenlik: HTML ad, textContent ----------
    await ev(`(()=>{ AtikOgret.ornekEkle('<img src=x onerror=__xss=1>','diger',Array.from({length:1280},(_,i)=>Math.cos(i*7+2))); })()`);
    await sleep(300);
    K('ad HTML olarak yazılmaz (img öğesi oluşmaz, XSS tetiklenmez)', await ev(`document.querySelectorAll('#ogret-liste img').length === 0 && !window.__xss && Array.from(document.querySelectorAll('#ogret-liste .oge-ad')).some(e=>e.textContent.startsWith('<img'))`));
    // içe aktarma: alkol adlı eşya süzülür
    await ev(`(async()=>{
      const dos=AtikOgret.disaAktar();
      const v=Array.from({length:1280},(_,i)=>Math.sin(i*11+3));
      dos.urunler=[{id:'xa1',ad:'Bira şişesi',kategori:'cam',vektorler:[v.map(x=>Math.round(x*1000)/1000)]},{id:'xa2',ad:'Defter',kategori:'kagit',vektorler:[v.map(x=>Math.round(x*1000)/1000)]}];
      const f=new File([JSON.stringify(dos)],'x.json',{type:'application/json'});
      const dt=new DataTransfer(); dt.items.add(f);
      const inp=document.getElementById('ogret-dosya'); inp.files=dt.files; inp.dispatchEvent(new Event('change',{bubbles:true}));
      await new Promise(r=>setTimeout(r,500));
    })()`);
    const iceMsj = await ev(`document.getElementById('gelismis-mesaj').textContent`);
    const adlar = await ev(`AtikOgret.liste().map(e=>e.ad)`);
    K('içe aktarmada alkol adlı eşya eklenmez, mesaj adı göstermez', adlar.indexOf('Defter') !== -1 && adlar.indexOf('Bira şişesi') === -1 && /uygun olmadığı için eklenmedi/.test(iceMsj) && !/bira/i.test(iceMsj), { adlar, iceMsj });
    // saklanmış (eski) uygunsuz ad bile ekranda gösterilmez
    await ev(`(()=>{ AtikOgret.ornekEkle('Votka şişesi','cam',Array.from({length:1280},(_,i)=>Math.sin(i*13+1))); })()`);
    await sleep(300);
    const gorunen = await ev(`Array.from(document.querySelectorAll('#ogret-liste .oge-ad')).map(e=>e.textContent)`);
    K('listede uygunsuz ad "Uygun olmayan ad" olarak gizlenir', gorunen.indexOf('Uygun olmayan ad') !== -1 && !gorunen.some((x) => /votka/i.test(x)), gorunen);

    // ---------- 5. Tahmin paneli: ortak eşya etiketi ----------
    const tah = async (ad, ortak) => ev(`(()=>{
      window.dispatchEvent(new CustomEvent('atik:durum',{detail:{durum:'calisiyor',hataKodu:null,mesaj:''}}));
      window.dispatchEvent(new CustomEvent('atik:tahmin',{detail:{kategori:'kagit',etiket:${JSON.stringify(ad)},guven:0.9,ilk3:[],karisik:false,kaynak:'ogretilen',urun:{id:'o1',ad:${JSON.stringify(ad)},kategori:'kagit',benzerlik:0.9${ortak ? ',ortak:true' : ''}}}}));
      return { etiket: document.getElementById('ogretilen-etiket').textContent, ad: document.getElementById('ogretilen-ad').textContent,
               ham: document.getElementById('etiket-ham').textContent, satirGizli: document.getElementById('ogretilen-satir').hidden,
               not: document.getElementById('ogretilen-not').textContent.slice(0,30) };
    })()`);
    let p = await tah('Süt kutusu', true);
    K('ortak eşya tanınınca "Ortak eşya: Süt kutusu"', p.etiket === 'Ortak eşya:' && p.ad === 'Süt kutusu' && p.ham === 'Süt kutusu' && !p.satirGizli, p);
    p = await tah('Süt kutusu', false);
    K('kendi eşyası: "Öğrettiğin eşya:" (eski davranış)', p.etiket === 'Öğrettiğin eşya:' && p.ad === 'Süt kutusu', p);
    p = await tah('Bira şişesi', true);
    K('tahmin panelinde uygunsuz ad gösterilmez', !/bira/i.test(p.ad + p.ham) && p.ad === 'Uygun olmayan ad', p);

    // ---------- 6. Ekran görüntüsü ----------
    await yukle();
    await ev(`document.getElementById('ogret').scrollIntoView()`);
    if (EKRAN) { fs.mkdirSync(EKRAN, { recursive: true }); await t.ekran(path.join(EKRAN, 'ortak-panel.png'), true); }
    K('sayfa hatası yok (tüm test boyunca)', t.olaylar.sayfaHata.length === 0, t.olaylar.sayfaHata);
    const konsolHata = t.olaylar.konsol.filter((k) => (k.tur === 'error' || k.tur === 'log-error') && !/Failed to load resource|ERR_|cdn\.jsdelivr|404/.test(k.metin));
    K('konsolda beklenmeyen hata yok', konsolHata.length === 0, konsolHata);
  } catch (e) {
    K('test çökmedi', false, String(e && e.stack || e));
  } finally {
    await t.kapat();
    await s.kapat();
  }
  const kalan = sonuclar.filter((x) => !x.ok).length;
  console.log('\nTOPLAM ' + sonuclar.length + ' kontrol, ' + kalan + ' başarısız');
  process.exit(kalan ? 1 : 0);
})();
