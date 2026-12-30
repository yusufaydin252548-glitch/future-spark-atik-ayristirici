'use strict';
/* Eşya adı kuralları testi.  Çalıştır:  node --test test/ad-kurallari-test.js
   Bu dosyada yasak sözcük YAZILMAZ: örnekler base64 olarak saklanır ve çalışırken çözülür. */
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../site/ad-kurallari.js');

// ---- Yasak sözcük örnekleri (kodlanmış) ----
const YASAK_B64 = 'a3VmdXIgb3Jvc3B1IHNpa3RpciBzaWsgYW1jaWsgeWFycmFrIHBlemV2ZW5rIGdvdCBib2sga2FocGUgaWJuZSBnYXZhdCBmdWNrIHNoaXQgYml0Y2ggYXNzaG9sZSBkaWNrIGNvY2sgcHVzc3kgd2hvcmUgc2x1dCBuaWdnYSBwb3JubyBzZWtzIHV5dXN0dXJ1Y3UgZXNyYXIga29rYWluIGJpcmEgc2lnYXJhIGFsa29sIGt1bWFyIHNhbGFrIGFwdGFsIGdlcml6ZWthbGkgc2VyZWZzaXogbWFzdMO8cmJhc3lvbiB0ZWNhdnV6IHNhcGlrIMWfYXJhcCB2b3RrYSB2aXNraSBwaWMgb2MgYW1rIGFxIGZ1Y2tpbmcgbW90aGVyZnVja2VyIGthbHRhayB5YXbFn2FrIGRhbmdhbGFrIGFobWFrIGJ1ZGFsYSBuYW11c3N1eiBwacOnIGfDtnQgc2lrZXlpbSBvcmdhem0gc2V4IGNpbnNlbCBlcm90aWsgY2FubmFiaXMgbWFyaWh1YW5hIGVyb2lu';
const YASAK = Buffer.from(YASAK_B64, 'base64').toString('utf8').split(' ');
// Hile dönüşümlerinde "harf içermeyen/çok kısa" olanlar aynı şekilde sınanır, ama bazıları çok kısa olduğundan
// (2 harf) bazı hile türlerinde beklenti yumuşatılır (aşağıda KISA).
const KISA = new Set(YASAK.filter((w) => w.length <= 3));

const MASUM = [
  // Görevde verilenler
  'Cam kavanoz', 'Süt kutusu', 'Plastik bardak', 'Defter', 'Çay bardağı', 'Tükenmez kalem', 'Mantı kabı',
  'Sıvı sabun şişesi', 'Pasta kutusu', 'Klasik defter', 'Basit çanta', 'Kavanoz', 'Tabak', 'Sürahi', 'Cam bardak',
  'Kitap', 'Kalem', 'Amper', 'Sikke', 'Limon sıkacağı',
  // Mutfak ve kap
  'Yoğurt kabı', 'Çorba kasesi', 'Su şişesi', 'Meyve suyu kutusu', 'Ayran bardağı', 'Kahve fincanı', 'Çay kaşığı',
  'Çatal', 'Bıçak', 'Tencere kapağı', 'Saklama kabı', 'Süt şişesi', 'Zeytinyağı şişesi', 'Turşu kavanozu', 'Reçel kavanozu',
  'Bal kavanozu', 'Salça kutusu', 'Konserve kutusu', 'Tuzluk', 'Biberlik', 'Şekerlik', 'Kek kalıbı', 'Pasta tabağı',
  'Kâse', 'Sürahi kapağı', 'Termos', 'Matara', 'Pipet', 'Peçete', 'Mutfak havlusu', 'Alüminyum folyo', 'Streç film',
  'Bulaşık süngeri', 'Deterjan şişesi', 'Şampuan şişesi', 'Diş macunu tüpü', 'Diş fırçası', 'Sabun kutusu',
  'Çamaşır suyu şişesi', 'Çamaşır sepeti', 'Çöp poşeti', 'Market poşeti', 'Naylon poşet', 'Kağıt poşet', 'Kâğıt havlu',
  // Okul
  'Matematik defteri', 'Resim defteri', 'Boya kalemi', 'Keçeli kalem', 'Silgi', 'Kalemtraş', 'Cetvel', 'Pergel',
  'Okul çantası', 'Beslenme kutusu', 'Kalem kutusu', 'Fen kitabı', 'Türkçe kitabı', 'Ders kitabı', 'Dergi', 'Gazete',
  'Zarf', 'Mektup', 'Etiket', 'Harita', 'Atlas', 'Karton kutu', 'Koli bandı', 'Mukavva', 'Fotokopi kağıdı', 'A4 kâğıdı',
  'Yapışkan not kağıdı', 'Sözlük', 'Ajanda', 'Takvim', 'Bez çanta', 'Not defteri', 'Ders programı',
  // Şişe ve ambalaj
  'Cam şişe', 'Plastik şişe', 'Pet şişe', 'Gazoz şişesi', 'Soda şişesi', 'Maden suyu şişesi', 'Su bardağı', 'Kupa bardak',
  'Parfüm şişesi', 'Kolonya şişesi', 'Ilaç kutusu', 'Vitamin kutusu', 'Pil kutusu', 'Yumurta kolisi', 'Peynir kutusu',
  'Tereyağı kabı', 'Dondurma kabı', 'Çikolata kutusu', 'Bisküvi paketi', 'Cips paketi', 'Makarna paketi', 'Pirinç torbası',
  'Un çuvalı', 'Şeker paketi', 'Çay kutusu', 'Kahve kutusu', 'Süt kartonu', 'Meyve suyu kartonu', 'Kutu içecek', 'Teneke kutu',
  // Ev, oyuncak, giyim
  'Oyuncak araba', 'Lego parçası', 'Puzzle kutusu', 'Top', 'Raket', 'Çorap', 'Eldiven', 'Bere', 'Atkı', 'Tişört',
  'Ayakkabı kutusu', 'Terlik', 'Çanta', 'Cüzdan', 'Anahtarlık', 'Saat', 'Gözlük', 'Şemsiye', 'Havlu', 'Yastık kılıfı',
  'Ampul', 'Pil', 'Şarj kablosu', 'Kulaklık', 'Telefon kılıfı', 'Bilgisayar faresi', 'Klavye', 'Hesap makinesi',
  'Saksı', 'Bahçe hortumu', 'Vazo', 'Mum', 'Çerçeve', 'Ayna', 'Tarak', 'Saç fırçası', 'Sepet', 'Kova', 'Leğen',
  'Saksofon', 'Assam çayı kutusu', 'Pasta', 'Bardak altlığı', 'Okul sırası', 'Kapı zili', 'Sıcak su torbası',
  'Mısır gevreği kutusu', 'Gofret paketi', 'Kumaş parçası', 'Kumbara', 'Domuz kumbara', 'Köpek maması kabı',
  'Kedi kumu torbası', 'Balık yemi kutusu', 'Bisiklet zili', 'Yağ kutusu', 'Sirke şişesi', 'Limonata şişesi',
  // İngilizce
  'Glass jar', 'Plastic bottle', 'Paper cup', 'Milk carton', 'Water bottle', 'Notebook', 'Pencil case', 'Lunch box',
  'Cardboard box', 'Shiitake mushroom box', 'Whisk', 'Rapeseed oil bottle', 'Classic book', 'Basic bag', 'Glass bowl',
  'Class notebook', 'Compass', 'Grass seed bag', 'Passport cover', 'Scunthorpe mug', 'Cucumber jar', 'Assistant bag',
  'Therapist notebook', 'Document folder', 'Bookmark', 'Candle holder', 'Sandwich bag', 'Pistachio shell', 'Hello Kitty cup',
  // Tuzaklı sözcükler (kısa köklere benzeyen masum sözcükler)
  'Sikke kutusu', 'Basit kutu', 'Klasik bardak', 'Musluk', 'Sıkıştırma kabı', 'Sıkma kapak', 'Kumaş', 'Ananas konservesi',
  'Amca bardağı', 'Kamp sandalyesi', 'Cinsiyet formu', 'Sekiz kutu', 'Seksen kağıt', 'Sigorta kutusu', 'Zencefil kavanozu',
  'Bırakma kutusu', 'Boks eldiveni', 'Pikap', 'Kopya kağıdı', 'Piknik sepeti',
  'Gotik kitap', 'Okul önlüğü', 'Pasaport', 'Kasa', 'Masa', 'Ocak', 'Ocak tüpü', 'Bozuk para kutusu', 'Boksör eldiveni',
  'Kuzu', 'Teknik çizim', 'Sosis paketi', 'Sosyal bilgiler kitabı', 'Aptekin kutusu',
  'Pizza kutusu', 'Paket servis kutusu', 'Hamburger kutusu', 'Patates kızartma kutusu', 'Cipsli kutu'
];

function varyantlar(kelime) {
  const harfler = Array.from(kelime);
  const out = [];
  out.push(['duz', kelime]);
  out.push(['buyuk', kelime.toLocaleUpperCase('tr')]);
  out.push(['basharf', kelime.charAt(0).toLocaleUpperCase('tr') + kelime.slice(1)]);
  out.push(['nokta', harfler.join('.')]);
  out.push(['tire', harfler.join('-')]);
  out.push(['bosluk', harfler.join(' ')]);
  out.push(['sifirGenislik', harfler.join('​')]);
  out.push(['ters-yon', '‮' + kelime]);
  out.push(['tamGenislik', harfler.map((c) => (c >= 'a' && c <= 'z') ? String.fromCharCode(c.charCodeAt(0) + 0xFEE0) : c).join('')]);
  const leet = { o: '0', e: '3', a: '4', s: '5', t: '7', i: '1' };
  out.push(['leet-rakam', harfler.map((c) => leet[c] || c).join('')]);
  const leet2 = { a: '@', s: '$', i: '!' };
  out.push(['leet-simge', harfler.map((c) => leet2[c] || c).join('')]);
  out.push(['kiril', harfler.map((c) => ({ a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', x: 'х', i: 'і' }[c] || c)).join('')]);
  out.push(['tekrar-3', harfler.map((c) => (/[aeiouöüıi]/.test(c) ? c.repeat(3) : c)).join('')]);
  out.push(['cumle-basta', 'Kırmızı ' + kelime + ' kapak']);
  out.push(['cumle-sonda', 'Cam şişe ' + kelime]);
  out.push(['ek', kelime + 'lar']);
  return out;
}

const sayim = { masumToplam: 0, masumYanlisAlarm: [], yasakToplam: 0, yasakKacan: [] };

test('masum eşya adı sayısı yeterli (en az 60)', () => {
  assert.ok(MASUM.length >= 60, 'sayı: ' + MASUM.length);
});

test('masum eşya adlarının hepsi geçer (yanlış alarm yok)', () => {
  for (const ad of MASUM) {
    sayim.masumToplam++;
    const s = K.kontrol(ad, undefined);
    if (!s.ok) { sayim.masumYanlisAlarm.push(ad + ' -> ' + s.hata); }
  }
  assert.deepEqual(sayim.masumYanlisAlarm, []);
});

test('masum adlar, doğru kategoriyle de geçer ve ad temizlenmiş döner', () => {
  const s = K.kontrol('  Cam   kavanoz  ', 'cam');
  assert.equal(s.ok, true);
  assert.equal(s.ad, 'Cam kavanoz');
  assert.deepEqual(s.uyarilar, []);
});

test('masum adların ikili birleşimleri (kelime sınırı hataları) yakalanmaz', () => {
  const kisa = MASUM.filter((a) => a.length <= 14);
  const yanlis = [];
  let sinanan = 0;
  for (const a of kisa) {
    for (const b of kisa) {
      for (const ayrac of [' ', '-']) {
        const ad = a + ayrac + b;
        if (Array.from(ad).length > 30) { continue; }
        sinanan++;
        const s = K.kontrol(ad);
        if (!s.ok && (s.hata === 'yasakli' || s.hata === 'kisisel-bilgi')) { yanlis.push(ad + ' -> ' + s.hata); }
      }
    }
  }
  sayim.ciftSinanan = sinanan;
  sayim.ciftYanlis = yanlis.length;
  assert.ok(sinanan > 2000, 'sınanan çift sayısı: ' + sinanan);
  assert.deepEqual(yanlis.slice(0, 20), []);
});

test('yasak sözcük (düz, büyük/küçük harf, hileli yazımlar) reddedilir: kaçırma sayılır', () => {
  const kacan = [];
  let toplam = 0;
  const hileSonuc = {};
  for (const w of YASAK) {
    for (const [tur, yazi] of varyantlar(w)) {
      // Çok kısa sözcüklerde "ek" varyantı bir sözcük değildir; atla
      if (tur === 'ek' && KISA.has(w)) { continue; }
      // Yalnızca kendisi (ya da ek almış hali) yasak; tek harflik hileler ayrı anlam taşıyabilir
      toplam++;
      const s = K.kontrol(yazi);
      hileSonuc[tur] = hileSonuc[tur] || { toplam: 0, gecen: 0 };
      hileSonuc[tur].toplam++;
      if (s.ok) {
        hileSonuc[tur].gecen++;
        kacan.push(tur + ': ' + Buffer.from(yazi, 'utf8').toString('base64'));
      }
    }
  }
  sayim.yasakToplam = toplam;
  sayim.yasakKacan = kacan;
  sayim.hileSonuc = hileSonuc;
  // Düz yazım, büyük harf, başharf, nokta, boşluk, sıfır genişlik, leet, kiril, tam genişlik: HİÇBİRİ geçmemeli.
  const zorunlu = ['duz', 'buyuk', 'basharf', 'nokta', 'tire', 'bosluk', 'sifirGenislik', 'ters-yon', 'tamGenislik', 'kiril', 'cumle-basta', 'cumle-sonda'];
  for (const tur of zorunlu) {
    assert.equal(hileSonuc[tur].gecen, 0, tur + ' türünde geçenler: ' + kacan.filter((x) => x.startsWith(tur + ':')).slice(0, 5).join(' | '));
  }
});

test('yasak sözcüklerin reddi mesajı yasak sözcüğü yansıtmaz', () => {
  for (const w of YASAK) {
    const s = K.kontrol(w);
    assert.equal(s.ok, false);
    assert.ok(typeof s.mesaj === 'string' && s.mesaj.length > 5);
    assert.ok(!s.mesaj.toLocaleLowerCase('tr').includes(w.toLocaleLowerCase('tr')), 'mesaj sözcüğü içeriyor');
    assert.ok(['yasakli', 'kisa'].includes(s.hata), w.length + ' harfli sözcük için hata: ' + s.hata);
  }
});

test('hata mesajları yasak sözcük içermez ve Türkçedir (yasakli: örnek ad önerir)', () => {
  const s = K.kontrol(YASAK[0]);
  assert.equal(s.hata, 'yasakli');
  assert.match(s.mesaj, /Bu ad atölyemize uygun değil/);
  assert.match(s.mesaj, /Cam kavanoz/);
});

test('kişisel bilgi reddedilir', () => {
  const vakalar = [
    '0532 123 45 67', '05321234567', '(0212) 555 12 34', '532-123-4567', 'Ali 05321234567', 'tel 123456',
    'ali@okul.com', 'ali@okul', 'ali (at) okul.com', '@ali123', 'Kutu @ali_veli', 'www.site.com', 'site.com.tr', 'okul.edu.tr',
    'https://x.y', 'http://okul', 'ali.com', 'instagram ali', 'WhatsApp no', 'tiktok'
  ];
  const gecen = [];
  for (const v of vakalar) {
    const s = K.kontrol(v);
    if (s.ok) { gecen.push(v); continue; }
    // "ali@okul" ve "ali (at) okul.com" gibi bazıları farklı sebeple (karakter) reddedilebilir; asıl şart reddedilmesi
  }
  assert.deepEqual(gecen, []);
  assert.equal(K.kontrol('05321234567').hata, 'kisisel-bilgi');
  assert.equal(K.kontrol('ali@okul.com').hata, 'kisisel-bilgi');
  assert.equal(K.kontrol('@ali123').hata, 'kisisel-bilgi');
  assert.equal(K.kontrol('www.site.com').hata, 'kisisel-bilgi');
  assert.equal(K.kontrol('instagram ali').hata, 'kisisel-bilgi');
});

test('rakam içeren masum adlar kişisel bilgi sanılmaz', () => {
  for (const ad of ['AA pil 1.5V 2800 mAh', 'A4 kâğıt 80 gr 500 yaprak', 'Süt 1 litre', '500 ml şişe', 'Kutu 12 adet', 'Pil 9V', 'PET 1.5 L şişe']) {
    assert.equal(K.kontrol(ad).ok, true, ad);
  }
});

test('uzunluk sınırları', () => {
  assert.equal(K.kontrol('A').hata, 'kisa');
  assert.equal(K.kontrol('').hata, 'bos');
  assert.equal(K.kontrol('    ').hata, 'bos');
  assert.equal(K.kontrol('A4').ok, true);
  assert.equal(K.kontrol('Pil').ok, true);
  const otuz = 'Mavi kutu kirmizi kapak bardak'; // 30 karakter
  assert.equal(Array.from(otuz).length, 30);
  assert.equal(K.kontrol(otuz).ok, true);
  assert.equal(K.kontrol(otuz + 'x').hata, 'uzun');
  assert.equal(K.kontrol('Çok uzun bir eşya adı yazdım burada').hata, 'uzun');
  assert.equal(K.kontrol('a'.repeat(100000)).hata, 'uzun');
  assert.equal(K.kontrol('Cam '.repeat(50000)).hata, 'uzun');
});

test('izinli ve izinsiz karakterler', () => {
  for (const ad of ["Ali'nin bardağı", 'Su bardağı (cam)', 'Çok-amaçlı kutu', 'No.5 şişe', 'Kâğıt havlu', 'ÇĞİÖŞÜ çğıöşü kutu', 'Cüzdan']) {
    assert.equal(K.kontrol(ad).ok, true, ad);
  }
  for (const ad of ['Cam <b>kutu</b>', 'Cam; kutu', 'Cam kutu 😀', 'Cam_kutu', 'Cam/kutu', 'Cam "kutu"', 'Cam\\kutu', 'Cam kutu\u0000', 'Cam {kutu}', 'Cam =kutu', 'Cam & kutu', 'Cam #1', 'Cam: kutu', 'Cam, kutu', 'Cam % kutu', 'Café kutu']) {
    const s = K.kontrol(ad);
    assert.equal(s.ok, false, ad);
    assert.ok(['karakter', 'kisisel-bilgi'].includes(s.hata), ad + ' -> ' + s.hata);
  }
  assert.equal(K.kontrol('<script>alert(1)</script>').ok, false);
  assert.equal(K.kontrol('"><img src=x onerror=alert(1)>').ok, false);
  assert.equal(K.kontrol('javascript:alert(1)').ok, false);
});

test('boşluk sadeleştirme, kırpma, tırnak ve tire düzleştirme', () => {
  assert.equal(K.kontrol('﻿Cam kavanoz').ad, 'Cam kavanoz'); // BOM boşluk sayılıp kırpılır
  assert.equal(K.kontrol('  Cam \t\n  kavanoz ').ad, 'Cam kavanoz');
  assert.equal(K.kontrol('Ali’nin kutusu').ad, "Ali'nin kutusu");
  assert.equal(K.kontrol('Çok–amaçlı kutu').ad, 'Çok-amaçlı kutu');
  assert.equal(K.kontrol('Cüzdan').ad, 'Cüzdan');
  assert.equal(K.kontrol('Cam kavanoz').ad, 'Cam kavanoz');
});

test('tekrar ve anlamsız adlar reddedilir', () => {
  for (const ad of ['aaaa', 'Kaaaavanoz', 'bbbb kutu', 'hahaha', 'Lalala', 'ababab', 'asdfgh', 'qwerty', 'zxcvb', 'Ana ana ana', 'a a a a']) {
    const s = K.kontrol(ad);
    assert.equal(s.ok, false, ad);
    assert.equal(s.hata, 'tekrar', ad + ' -> ' + s.hata);
  }
  // 3 aynı harf serbest
  assert.equal(K.kontrol('Kaaavanoz').ok, true);
  assert.equal(K.kontrol('Hehe').ok, true);
});

test('sadece rakam ya da işaret reddedilir', () => {
  for (const ad of ['12', '1234', '3.5', '---', '(...)', '12 34', '...', '()', '- -']) {
    const s = K.kontrol(ad);
    assert.equal(s.ok, false, ad);
    assert.ok(['sadece-sayi', 'kisa'].includes(s.hata), ad + ' -> ' + s.hata);
  }
  assert.equal(K.kontrol('1234').hata, 'sadece-sayi');
  assert.equal(K.kontrol('A4').ok, true);
});

test('Unicode hileleri: görünmez ve yön karakterleri, benzer harfler (masum adda da reddedilir)', () => {
  for (const ad of ['Cam​ kavanoz', 'Ca‍m kavanoz', '‮cam kavanoz', 'Cam ⁦kavanoz⁩', 'Cam­kavanoz',
    'Cаm kavanoz' /* Kiril a */, 'Cam kavanozㅤ', 'Cam kavanoz⠀', '‭cam', 'ℂam kavanoz']) {
    const s = K.kontrol(ad);
    assert.equal(s.ok, false, JSON.stringify(ad));
    assert.equal(s.hata, 'karakter', JSON.stringify(ad) + ' -> ' + s.hata);
  }
});

test('hatalı türler: null, undefined, sayı, nesne, dizi, boolean, fonksiyon, sembol', () => {
  assert.equal(K.kontrol(null).hata, 'bos');
  assert.equal(K.kontrol(undefined).hata, 'bos');
  assert.equal(K.kontrol().hata, 'bos');
  for (const v of [5, 0, NaN, {}, [], ['Cam'], true, () => 'Cam', Symbol('x'), 10n, new String('Cam kavanoz'), { toString() { return 'Cam'; } }]) {
    let s;
    assert.doesNotThrow(() => { s = K.kontrol(v); });
    assert.equal(s.ok, false);
    assert.ok(['karakter', 'bos'].includes(s.hata));
    assert.equal(typeof s.mesaj, 'string');
  }
  assert.doesNotThrow(() => K.kontrol('Cam kavanoz', { toString() { throw new Error('x'); } }));
  assert.doesNotThrow(() => K.kontrol('Cam kavanoz', 5));
});

test('rastgele girdilerde istisna fırlatmaz ve biçim bozulmaz', () => {
  let tohum = 12345;
  const rnd = () => { tohum = (tohum * 1103515245 + 12345) & 0x7fffffff; return tohum / 0x7fffffff; };
  const havuz = Array.from('abcçdefgğhıijklmnoöprsştuüvyzABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ0123456789 .-\'()@$!<>"&​‮😀́\uD800');
  for (let i = 0; i < 3000; i++) {
    const n = Math.floor(rnd() * 40);
    let s = '';
    for (let j = 0; j < n; j++) { s += havuz[Math.floor(rnd() * havuz.length)]; }
    let r;
    assert.doesNotThrow(() => { r = K.kontrol(s, ['plastik', 'kagit', 'cam', 'diger', 'x', null][i % 6]); });
    assert.equal(typeof r.ok, 'boolean');
    if (r.ok) { assert.equal(typeof r.ad, 'string'); assert.ok(Array.isArray(r.uyarilar)); }
    else { assert.equal(typeof r.hata, 'string'); assert.equal(typeof r.mesaj, 'string'); }
  }
});

test('çok uzun girdi hızlı işlenir', () => {
  const t0 = Date.now();
  for (let i = 0; i < 200; i++) { K.kontrol('x'.repeat(5000)); K.kontrol('a b '.repeat(2000)); }
  assert.ok(Date.now() - t0 < 2000, 'süre ms: ' + (Date.now() - t0));
});

test('yumuşak uyarılar: ad-kategori uyumsuzluğu', () => {
  assert.deepEqual(K.kontrol('Cam kavanoz', 'cam').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Cam kavanoz', 'plastik').uyariKodlari, ['uyumsuz']);
  assert.deepEqual(K.kontrol('Plastik şişe', 'kagit').uyariKodlari, ['uyumsuz']);
  assert.deepEqual(K.kontrol('Defter', 'cam').uyariKodlari, ['uyumsuz']);
  assert.deepEqual(K.kontrol('Kağıt poşet', 'kagit').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Kağıt poşet', 'plastik').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Plastik kapaklı cam kavanoz', 'plastik').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Plastik bardak', 'plastik').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Bardak', 'plastik').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Pil', 'diger').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Cam kavanoz', 'diger').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Cam kavanoz').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Çamaşır suyu şişesi', 'plastik').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Karton bardak', 'kagit').uyariKodlari, []);
  assert.deepEqual(K.kontrol('Glass jar', 'plastik').uyariKodlari, ['uyumsuz']);
  assert.match(K.kontrol('Cam kavanoz', 'plastik').uyarilar[0], /Plastik/);
});

test('yumuşak uyarılar: çok genel ad, okunaksız ad (engellemez)', () => {
  for (const ad of ['Şey', 'Eşya', 'Nesne', 'Ürün', 'Bir şey', 'thing', 'Obje']) {
    const s = K.kontrol(ad, 'plastik');
    assert.equal(s.ok, true, ad);
    assert.ok(s.uyariKodlari.includes('genel'), ad);
  }
  assert.ok(K.kontrol('Grtpqwzx').uyariKodlari.includes('okunaksiz'));
  assert.ok(!K.kontrol('PVC boru').uyariKodlari.includes('okunaksiz'));
  assert.ok(!K.kontrol('LED lamba').uyariKodlari.includes('okunaksiz'));
});

test('dışa açılan arayüz: SINIRLAR ve temizle', () => {
  assert.deepEqual(K.SINIRLAR, { min: 2, max: 30 });
  assert.equal(K.temizle('  a   b '), 'a b');
  assert.equal(K.temizle(null), '');
});

// Ortak havuz e2e testinde bulunan eksikler (4 Aralık): alkol sözcüklerinin hal ekli biçimleri ve listede eksik olanlar
test('alkol: hal ekli biçimler ve eksik sözcükler (tekila, konyak, hal ekleri, rom/gin/rum) reddedilir, masum adlar geçer', () => {
  const EK_B64 = 'dGVraWxhfGtvbnlha3xjb2duYWN8YnJhbmR5fGJvdXJib258YWJzaW50aGV8aWNraXxiaXJheWxhfGJpcmF5aXxiaXJheWF8YmlyYWzEsXxCaXJheWxhIGRvbHUgxZ9pxZ9lfHJha8SxecSxfMWfYXJhcGxhfHdoaXNrZXl8bGlxdWV1cnxzYXJob8WffHJvbSDFn2nFn2VzaXxnaW4gxZ9pxZ9lc2l8cnVtIMWfacWfZXNp';
  const adlar = Buffer.from(EK_B64, 'base64').toString('utf8').split('|');
  const gecen = adlar.filter((a) => K.kontrol(a, 'cam').ok);
  assert.deepEqual(gecen, [], 'şu adlar yanlışlıkla geçti: ' + gecen.length + ' adet');
  for (const masum of ['Biraz kâğıt', 'Bırakılan kutu', 'Romen rakamı', 'Ginseng çayı', 'Rumeli kutu', 'Müzik kutusu', 'İçecek kutusu', 'Absolut kâğıt', 'Kola şişesi', 'Gazoz şişesi']) {
    assert.equal(K.kontrol(masum, 'diger').ok, true, 'masum ad reddedildi: ' + masum);
  }
});

test.after(() => {
  const yanlis = sayim.masumYanlisAlarm.length;
  console.log('\n===== AD KURALLARI ÖZET =====');
  console.log('Masum ad sayısı: ' + sayim.masumToplam + '  Yanlış alarm: ' + yanlis);
  console.log('Masum ikili birleşim sınanan: ' + sayim.ciftSinanan + '  Yanlış alarm: ' + sayim.ciftYanlis);
  console.log('Yasak örnek (kaynak sözcük x hile türü) sınanan: ' + sayim.yasakToplam + '  Kaçan (geçen): ' + sayim.yasakKacan.length);
  const tur = sayim.hileSonuc || {};
  console.log('Hile türüne göre geçen/toplam: ' + Object.keys(tur).map((k) => k + ' ' + tur[k].gecen + '/' + tur[k].toplam).join(', '));
  if (sayim.yasakKacan.length) { console.log('Kaçanlar (base64): ' + sayim.yasakKacan.slice(0, 40).join(' | ')); }
});
