/* ==========================================================================
   Future Spark - "Yapay zekâya yeni eşya öğret" paneli (arayüz kodu)
   Sözleşme: d:\EmreK\SOZLESME.md bölüm 9.3 ve 9.5.

   Bu dosya yalnızca window.AtikApp.ogret ve şu olaylarla konuşur:
     atik:ogret   (asama: cekiliyor | bitti | hata)
     atik:esyalar (detail.esyalar: öğretilen eşyaların listesi)
     atik:durum   (kamera çalışıyor mu)
   Öğrencinin yazdığı ad ASLA innerHTML ile yazılmaz, hep textContent.
   window.AtikApp.ogret yoksa panel "Bu özellik şu an kullanılamıyor" der ve kapanır.
   Test için window.OgretArayuz.yenile() paneli yeniden kontrol eder.

   Ortak havuz (sözleşme 10, Ajan F): eşya adı önce window.AtikAdKurallari.kontrol ile denetlenir, uygunsuz
   adda nazik bir mesaj gösterilir ve hiçbir şey kaydedilmez. Mesaj yasaklı sözcüğü ASLA yansıtmaz.
   Alkol vb. uygunsuz adlar (içe aktarılan dosya, ortak havuz) window.AtikSenkron.adGoster ile ekrandan
   süzülür. Kendi eşyalarının yanında "Eğitmen onayı bekleniyor / Herkese açıldı / Reddedildi" rozeti,
   ayrıca salt okunur "Herkesin öğrettikleri" listesi gösterilir (olaylar: atik:senkron, atik:ortak).
   ========================================================================== */
(function () {
  "use strict";

  var MAKS_DOSYA_BAYT = 5 * 1024 * 1024;   // içe aktarılacak dosya için üst sınır
  var VARSAYILAN_HEDEF = 20;               // sözleşme 9.2: tek seferde çekilecek örnek sayısı
  var ZAMAN_ASIMI_MS = 40000;              // çekim bu kadar sürede bitmezse arayüz kilidini aç
  var DOSYA_ADI = "future-spark-esyalar.json";
  var SVG_NS = "http://www.w3.org/2000/svg";

  var KATEGORILER = {
    plastik:  { ad: "Plastik",           ikon: "#i-plastik" },
    kagit:    { ad: "Kâğıt",             ikon: "#i-kagit" },
    cam:      { ad: "Cam",               ikon: "#i-cam" },
    diger:    { ad: "Diğer",             ikon: "#i-diger" },
    arkaplan: { ad: "Arka plan (boş)",   ikon: "#i-bos" }
  };

  // Sözleşme 9.3 hata kodları -> çocuğa uygun Türkçe yönlendirme
  var HATA_YAZILARI = {
    "kamera-kapali": "Önce kamerayı başlat.",
    "mesgul": "Şu an örnek çekiyorum. Bitmesini bekle.",
    "ad-gecersiz": "Bu ad olmadı. 2 ile 30 harf arasında bir ad yaz.",
    "kategori-gecersiz": "Eşyanın hangi atık kutusuna girdiğini seç.",
    "ad-kategori-celisiyor": "Bu adla başka bir kutuda eşya var. Önce onu sil ya da farklı bir ad ver.",
    "sinir-doldu": "Hafızam doldu. En fazla 30 eşya ve her eşya için 60 örnek öğrenebilirim. Listeden bir eşyayı sil.",
    "depolama-dolu": "Tarayıcının hafızası doldu. Listeden bazı eşyaları sil, sonra tekrar dene.",
    "bilinmeyen": "Bir sorun oldu. Tekrar dene."
  };
  var KULLANILAMIYOR = "Bu özellik şu an kullanılamıyor.";

  function al(id) { return document.getElementById(id); }

  var el = {
    bolum: al("ogret"),
    kapali: al("ogret-kapali"),
    govde: al("ogret-govde"),
    form: al("ogret-form"),
    ad: al("ogret-ad"), adSay: al("ogret-ad-say"), adHata: al("ogret-ad-hata"),
    katGrup: al("ogret-kat"), katHata: al("ogret-kat-hata"),
    liste: al("ogret-liste"), listeBos: al("liste-bos"), listeSayi: al("liste-sayi"),
    listeBaslik: al("liste-baslik"), listeMesaj: al("liste-mesaj"),
    gelismis: al("ogret-gelismis"), gelismisMesaj: al("gelismis-mesaj"),
    btnDisa: al("btn-disa"), btnIce: al("btn-ice"), btnHepsiniSil: al("btn-hepsini-sil"),
    dosya: al("ogret-dosya"),
    onay: al("ogret-onay"),
    ortakKutu: al("ortak-kutu"), ortakBilgi: al("ortak-bilgi"), ortakBos: al("ortak-bos"),
    ortakListe: al("ortak-liste"), ortakSayi: al("ortak-sayi")
  };
  // Çekim grupları: "esya" (Örnek çek) ve "arka" (Arka plan örneği çek)
  var gruplar = {
    esya: {
      ad: "esya", btn: al("btn-ogret-cek"), uyari: al("ogret-kamera-uyari"), kaliciUyari: true,
      ilerleme: al("ogret-ilerleme"), ilerlemeYazi: al("ogret-ilerleme-yazi"),
      cubuk: null, sonuc: al("ogret-sonuc"), hata: al("ogret-hata")
    },
    arka: {
      ad: "arka", btn: al("btn-arka-cek"), uyari: al("arka-kamera-uyari"), kaliciUyari: false,
      ilerleme: al("arka-ilerleme"), ilerlemeYazi: al("arka-ilerleme-yazi"),
      cubuk: null, sonuc: al("arka-sonuc"), hata: al("arka-hata")
    }
  };
  Object.keys(gruplar).forEach(function (k) {
    var g = gruplar[k];
    g.cubuk = g.ilerleme.querySelector(".ilerleme-cubuk");
    g.dolgu = g.ilerleme.querySelector(".ilerleme-dolgu");
  });

  if (!el.bolum || !el.form) return; // sayfada panel yoksa sessizce çık

  // ---- Durum ----
  var durum = {
    kullanilabilir: false,
    aktif: false,        // bir çekim sürüyor mu
    grup: null,          // çekimi başlatan grup
    id: 0,               // çekim numarası (eski sonuçları yok saymak için)
    zamanlayici: null,
    esyalar: [],
    kurulduOlaylar: false
  };

  // ---- Yardımcılar ----
  function ogret() {
    var a = window.AtikApp;
    return a && a.ogret && typeof a.ogret.ornekCek === "function" ? a.ogret : null;
  }

  function ikonYap(href, sinif) {
    var s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("class", sinif || "ikon");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    var u = document.createElementNS(SVG_NS, "use");
    u.setAttribute("href", href);
    s.appendChild(u);
    return s;
  }

  // Mesaj kapsayıcısı (role=status/alert) hep sayfada kalır; içine kutu eklenip silinir.
  // tur: hata | uyari | iyi. metin: dize ya da dize dizisi (her biri ayrı satır). Boşsa kutuyu temizler.
  function mesajGoster(kap, tur, metin, vurgu) {
    kap.textContent = "";
    if (!metin || (Array.isArray(metin) && !metin.length)) return;
    var satirlar = Array.isArray(metin) ? metin : [metin];
    var p = document.createElement("p");
    p.className = "mesaj mesaj-" + tur + (vurgu ? " mesaj-vurgu" : "");
    p.appendChild(ikonYap(tur === "iyi" ? "#i-toplam" : "#i-uyari"));
    var kutu = document.createElement("span");
    kutu.className = "mesaj-yazi";
    satirlar.forEach(function (s) {
      var span = document.createElement("span");
      span.textContent = String(s);
      kutu.appendChild(span);
    });
    p.appendChild(kutu);
    kap.appendChild(p);
  }

  function hataYazisi(kod) { return HATA_YAZILARI[kod] || HATA_YAZILARI.bilinmeyen; }

  function sayiMi(n) { return typeof n === "number" && isFinite(n); }

  // ---- Ad kuralları ve ortak havuz (senkron.js, ad-kurallari.js) ----
  function senkron() {
    var s = window.AtikSenkron;
    return s && typeof s.adGoster === "function" ? s : null;
  }

  // Ekranda gösterilecek eşya adı: uygunsuz (alkol vb.) adlar asla gösterilmez.
  function gorunenAd(ad) {
    var s = senkron();
    var metin = typeof ad === "string" ? ad : String(ad == null ? "" : ad);
    return s ? s.adGoster(metin).ad : metin;
  }

  // Öğretmeden ÖNCE ad denetimi. Kural dosyası yüklenmediyse güvenli tarafta kalır: kayıt yok.
  function adKurali(ad, kat) {
    try {
      var K = window.AtikAdKurallari;
      if (K && typeof K.kontrol === "function") return K.kontrol(ad, kat);
    } catch (e) { /* aşağıdaki güvenli yanıt */ }
    return { ok: false, hata: "kurallar-yok", mesaj: "Ad kontrolü şu an çalışmıyor. Sayfayı yenileyip tekrar dene." };
  }

  function kameraAcik() {
    try {
      var d = window.AtikApp && window.AtikApp.durum && window.AtikApp.durum();
      return !!d && d.durum === "calisiyor";
    } catch (e) { return false; }
  }

  // ---- Uygunluk: window.AtikApp.ogret yoksa panel kapanır ----
  function uygunluguUygula() {
    var hazir = !!ogret();
    durum.kullanilabilir = hazir;
    el.kapali.hidden = hazir;
    if (hazir) {
      el.govde.removeAttribute("inert");
      el.govde.removeAttribute("aria-hidden");
    } else {
      el.govde.setAttribute("inert", "");
      el.govde.setAttribute("aria-hidden", "true");
    }
    return hazir;
  }

  // ---- Kamera uyarısı ----
  function kameraUyarisiniGuncelle() {
    var acik = kameraAcik();
    var g = gruplar.esya;
    if (durum.kullanilabilir && !acik) {
      if (!g.uyari.firstChild) mesajGoster(g.uyari, "uyari", hataYazisi("kamera-kapali"));
    } else {
      g.uyari.textContent = "";
    }
    // Arka plan düğmesinin uyarısı sadece tıklanınca çıkar; kamera açılınca silinir
    if (acik) gruplar.arka.uyari.textContent = "";
  }

  function kameraUyarisiVurgula(g) {
    // Aynı yazı yeniden yazılır: ekran okuyucu tekrar duyursun, görünüm de sallansın
    g.uyari.textContent = "";
    window.setTimeout(function () { mesajGoster(g.uyari, "uyari", hataYazisi("kamera-kapali"), true); }, 30);
  }

  // ---- Düğmeleri kilitle (disabled yerine aria-disabled: odak düğmede kalır) ----
  function kilitle(kilit) {
    Object.keys(gruplar).forEach(function (k) {
      gruplar[k].btn.setAttribute("aria-disabled", kilit ? "true" : "false");
    });
    var silDugmeleri = el.liste.querySelectorAll(".dugme-sil");
    for (var i = 0; i < silDugmeleri.length; i++) silDugmeleri[i].setAttribute("aria-disabled", kilit ? "true" : "false");
    [el.btnDisa, el.btnIce, el.btnHepsiniSil].forEach(function (b) { b.setAttribute("aria-disabled", kilit ? "true" : "false"); });
  }

  function kilitli(dugme) { return dugme.getAttribute("aria-disabled") === "true"; }

  // ---- İlerleme çubuğu ----
  function ilerlemeGoster(g, yapilan, hedef) {
    hedef = sayiMi(hedef) && hedef > 0 ? hedef : VARSAYILAN_HEDEF;
    yapilan = sayiMi(yapilan) ? Math.max(0, Math.min(yapilan, hedef)) : 0;
    g.ilerleme.hidden = false;
    g.cubuk.setAttribute("aria-valuemax", String(hedef));
    g.cubuk.setAttribute("aria-valuenow", String(yapilan));
    g.cubuk.setAttribute("aria-valuetext", yapilan + " / " + hedef);
    g.dolgu.style.width = Math.round((yapilan / hedef) * 100) + "%";
    var yazi = yapilan + " / " + hedef;
    if (g.ilerlemeYazi.textContent !== yazi) g.ilerlemeYazi.textContent = yazi;
  }

  // ---- Alan hataları (adım 1 ve 2) ----
  function adHatasiniTemizle() {
    el.ad.removeAttribute("aria-invalid");
    el.adHata.textContent = "";
  }
  function katHatasiniTemizle() {
    el.katGrup.removeAttribute("data-hatali");
    el.katHata.textContent = "";
  }
  function adHatasi(metin) {
    el.ad.setAttribute("aria-invalid", "true");
    mesajGoster(el.adHata, "hata", metin);
  }
  function katHatasi(metin) {
    el.katGrup.setAttribute("data-hatali", "true");
    mesajGoster(el.katHata, "hata", metin);
  }
  function secilenKategori() {
    var r = el.form.querySelector('input[name="ogret-kat"]:checked');
    return r ? r.value : "";
  }

  // ---- Çekim ----
  function cek(grupAdi) {
    var g = gruplar[grupAdi];
    var o = ogret();
    if (!o) { uygunluguUygula(); return; }
    if (durum.aktif) return; // çekim sürerken ikinci çekim yok

    mesajGoster(g.sonuc, "iyi", "");
    mesajGoster(g.hata, "hata", "");
    mesajGoster(el.listeMesaj, "iyi", "");      // eski "silindi" gibi mesajlar kalmasın
    mesajGoster(el.gelismisMesaj, "iyi", "");

    var ad = "", kat = "";
    if (grupAdi === "esya") {
      ad = el.ad.value.trim();
      kat = secilenKategori();
      adHatasiniTemizle();
      katHatasiniTemizle();
      var ilkHata = null;
      if (!ad) { adHatasi("Önce eşyanın adını yaz."); ilkHata = el.ad; }
      if (!kat) {
        katHatasi(hataYazisi("kategori-gecersiz"));
        if (!ilkHata) ilkHata = el.form.querySelector('input[name="ogret-kat"]');
      }
      if (ilkHata) { ilkHata.focus(); return; }

      // Ad kuralları: uygunsuz ad hiç kaydedilmez. Mesaj nazik ve yasaklı sözcüğü yansıtmaz.
      var kural = adKurali(ad, kat);
      if (!kural.ok) {
        adHatasi(kural.mesaj);
        el.ad.focus();
        return;
      }
      ad = kural.ad; // kırpılmış, tek boşluklu ad
      if (Array.isArray(kural.uyarilar) && kural.uyarilar.length) {
        mesajGoster(el.adHata, "uyari", kural.uyarilar); // yumuşak uyarı: engellemez
      }
    }

    if (!kameraAcik()) {
      kameraUyarisiVurgula(g);
      return;
    }
    g.uyari.textContent = "";

    durum.aktif = true;
    durum.grup = grupAdi;
    var id = ++durum.id;
    kilitle(true);
    ilerlemeGoster(g, 0, VARSAYILAN_HEDEF);
    window.clearTimeout(durum.zamanlayici);
    durum.zamanlayici = window.setTimeout(function () {
      bitir(id, { ok: false, hata: "bilinmeyen" });
    }, ZAMAN_ASIMI_MS);

    var sozu;
    try {
      sozu = grupAdi === "arka" ? o.arkaPlanCek() : o.ornekCek(ad, kat);
    } catch (e) {
      bitir(id, { ok: false, hata: "bilinmeyen" });
      return;
    }
    Promise.resolve(sozu).then(function (sonuc) {
      bitir(id, sonuc && typeof sonuc === "object" ? sonuc : { ok: false, hata: "bilinmeyen" });
    }, function () {
      bitir(id, { ok: false, hata: "bilinmeyen" });
    });
  }

  // Çekim bitti (olaydan ya da sözden, hangisi önce gelirse; ikincisi yok sayılır)
  function bitir(id, sonuc) {
    if (!durum.aktif || id !== durum.id) return;
    var g = gruplar[durum.grup];
    durum.aktif = false;
    window.clearTimeout(durum.zamanlayici);
    kilitle(false);
    g.ilerleme.hidden = true;

    if (sonuc.ok) {
      var urun = sonuc.urun || {};
      var ad = typeof urun.ad === "string" && urun.ad ? gorunenAd(urun.ad) : (g.ad === "arka" ? "Arka plan" : gorunenAd(el.ad.value.trim()));
      var n = sayiMi(urun.ornek) ? urun.ornek : VARSAYILAN_HEDEF;
      if (g.ad === "arka") {
        mesajGoster(g.sonuc, "iyi", "Tamam! Arka plan için " + n + " örnek öğrendim.");
      } else {
        mesajGoster(g.sonuc, "iyi", [
          "Tamam! " + ad + " için " + n + " örnek öğrendim.",
          "Şimdi eşyayı tekrar göster, tanıyor mu bak."
        ]);
      }
      listeyiYenile();
      return;
    }

    var kod = sonuc.hata;
    if (!HATA_YAZILARI[kod]) kod = "bilinmeyen";
    if (g.ad === "esya" && (kod === "ad-gecersiz" || kod === "ad-kategori-celisiyor")) {
      adHatasi(hataYazisi(kod));
      el.ad.focus();
    } else if (g.ad === "esya" && kod === "kategori-gecersiz") {
      katHatasi(hataYazisi(kod));
      var r = el.form.querySelector('input[name="ogret-kat"]');
      if (r) r.focus();
    } else if (kod === "kamera-kapali") {
      kameraUyarisiVurgula(g);
    } else {
      mesajGoster(g.hata, "hata", hataYazisi(kod));
    }
  }

  // ---- Liste ----
  function listeyiNormallestir(r) {
    if (Array.isArray(r)) return r;
    if (r && typeof r === "object") {
      if (Array.isArray(r.esyalar)) return r.esyalar;
      if (Array.isArray(r.liste)) return r.liste;
      if (Array.isArray(r.urunler)) return r.urunler;
    }
    return null;
  }

  function listeyiYenile() {
    var o = ogret();
    if (!o || typeof o.liste !== "function") return Promise.resolve();
    var sonuc;
    try { sonuc = o.liste(); } catch (e) { return Promise.resolve(); }
    return Promise.resolve(sonuc).then(function (r) {
      var l = listeyiNormallestir(r);
      if (l) listeyiCiz(l);
    }, function () { /* liste okunamadı: eski liste kalır */ });
  }

  function listeyiCiz(esyalar) {
    durum.esyalar = esyalar.filter(function (e) { return e && typeof e === "object"; });
    var n = durum.esyalar.length;
    el.liste.textContent = "";
    el.liste.hidden = n === 0;
    el.listeBos.hidden = n > 0;
    el.listeSayi.textContent = n > 0 ? n + " eşya" : "";

    durum.esyalar.forEach(function (e) {
      var kat = KATEGORILER[e.kategori] ? e.kategori : "diger";
      var bilgi = KATEGORILER[kat];
      var adMetni = gorunenAd(e.ad);                    // uygunsuz ad (alkol vb.) gizlenir

      var li = document.createElement("li");
      li.className = "oge kat";
      li.setAttribute("data-kategori", kat);
      li.setAttribute("data-id", String(e.id));

      var metin = document.createElement("div");
      metin.className = "oge-metin";
      var adEl = document.createElement("span");
      adEl.className = "oge-ad";
      adEl.textContent = adMetni;                      // öğrenci metni: asla innerHTML değil
      metin.appendChild(adEl);

      var satir = document.createElement("div");
      satir.className = "oge-bilgi";
      var pil = document.createElement("span");
      pil.className = "kat-pil";
      pil.setAttribute("data-kategori", kat);
      pil.appendChild(ikonYap(bilgi.ikon));
      var pilYazi = document.createElement("span");
      pilYazi.textContent = bilgi.ad;
      pil.appendChild(pilYazi);
      satir.appendChild(pil);
      var ornek = document.createElement("span");
      ornek.className = "oge-ornek";
      ornek.textContent = (sayiMi(e.ornek) ? e.ornek : 0) + " örnek";
      satir.appendChild(ornek);
      // Ortak havuz durumu rozeti ("Eğitmen onayı bekleniyor" vb.); içeriği rozetleriGuncelle doldurur
      var rozet = document.createElement("span");
      rozet.className = "durum-rozet";
      rozet.hidden = true;
      satir.appendChild(rozet);
      metin.appendChild(satir);
      li.appendChild(metin);

      var sil = document.createElement("button");
      sil.type = "button";
      sil.className = "dugme dugme-sil";
      sil.setAttribute("data-id", String(e.id));
      sil.setAttribute("aria-label", "Sil: " + adMetni);
      sil.setAttribute("aria-disabled", durum.aktif ? "true" : "false");
      sil.appendChild(ikonYap("#i-sil", "ikon dugme-ikon"));
      var silYazi = document.createElement("span");
      silYazi.textContent = "Sil";
      sil.appendChild(silYazi);
      li.appendChild(sil);

      el.liste.appendChild(li);
    });
    rozetleriGuncelle();
  }

  // Kendi eşyalarının yanındaki ortak havuz durum rozetleri (listeyi yeniden çizmeden yerinde günceller)
  function rozetleriGuncelle() {
    var s = window.AtikSenkron;
    var durumlar = {};
    try { durumlar = s && typeof s.durumlar === "function" ? s.durumlar() : {}; } catch (e) { durumlar = {}; }
    var liler = el.liste.children;
    for (var i = 0; i < liler.length; i++) {
      var li = liler[i];
      var rozet = li.querySelector(".durum-rozet");
      if (!rozet) continue;
      var d = durumlar[li.getAttribute("data-id")];
      if (!d) { if (!rozet.hidden) { rozet.hidden = true; rozet.textContent = ""; } continue; }
      if (rozet.textContent !== d.etiket) rozet.textContent = d.etiket;
      if (rozet.getAttribute("data-durum") !== d.durum) rozet.setAttribute("data-durum", d.durum);
      rozet.title = d.aciklama || "";
      rozet.hidden = false;
    }
  }

  // ---- Ortak havuz listesi (salt okunur) ve bağlantı bilgisi ----
  function ortakCiz(esyalar) {
    if (!el.ortakKutu || !el.ortakListe) return;
    var n = 0;
    el.ortakListe.textContent = "";
    (Array.isArray(esyalar) ? esyalar : []).forEach(function (e) {
      if (!e || typeof e !== "object") return;
      var ad = senkron() ? senkron().adGoster(e.ad) : { gizli: false, ad: String(e.ad == null ? "" : e.ad) };
      if (ad.gizli) return; // uygunsuz ad: hiç gösterilmez
      var kat = KATEGORILER[e.kategori] && e.kategori !== "arkaplan" ? e.kategori : "diger";
      var bilgi = KATEGORILER[kat];
      var li = document.createElement("li");
      li.className = "oge oge-ortak kat";
      li.setAttribute("data-kategori", kat);
      var metin = document.createElement("div");
      metin.className = "oge-metin";
      var adEl = document.createElement("span");
      adEl.className = "oge-ad";
      adEl.textContent = ad.ad;                       // başkasının yazdığı metin: asla innerHTML değil
      metin.appendChild(adEl);
      var satir = document.createElement("div");
      satir.className = "oge-bilgi";
      var pil = document.createElement("span");
      pil.className = "kat-pil";
      pil.setAttribute("data-kategori", kat);
      pil.appendChild(ikonYap(bilgi.ikon));
      var pilYazi = document.createElement("span");
      pilYazi.textContent = bilgi.ad;
      pil.appendChild(pilYazi);
      satir.appendChild(pil);
      var ornek = document.createElement("span");
      ornek.className = "oge-ornek";
      ornek.textContent = (sayiMi(e.ornek) ? e.ornek : 0) + " örnek";
      satir.appendChild(ornek);
      metin.appendChild(satir);
      li.appendChild(metin);
      el.ortakListe.appendChild(li);
      n++;
    });
    el.ortakListe.hidden = n === 0;
    el.ortakBos.hidden = n > 0;
    el.ortakSayi.textContent = n > 0 ? n + " eşya" : "";
  }

  function senkronBilgisiniGuncelle(d) {
    if (!el.ortakBilgi) return;
    if (d && d.durum === "ulasilamiyor") {
      mesajGoster(el.ortakBilgi, "uyari", typeof d.mesaj === "string" && d.mesaj ? d.mesaj : "Ortak kayıt kullanılamıyor.");
    } else {
      mesajGoster(el.ortakBilgi, "uyari", "");
    }
    rozetleriGuncelle();
  }

  function ortakBaslangic() {
    if (!el.ortakKutu) return;
    var O = window.AtikOgret;
    try { ortakCiz(O && typeof O.ortakListe === "function" ? O.ortakListe() : []); } catch (e) { ortakCiz([]); }
    var s = window.AtikSenkron;
    try { senkronBilgisiniGuncelle(s && typeof s.durum === "function" ? s.durum() : null); } catch (e) { /* sessiz */ }
  }

  function esyaSil(dugme) {
    var o = ogret();
    if (!o || typeof o.sil !== "function") { mesajGoster(el.listeMesaj, "hata", KULLANILAMIYOR); return; }
    if (kilitli(dugme)) return;
    var id = dugme.getAttribute("data-id");
    var sira = -1, ad = "";
    durum.esyalar.forEach(function (e, i) { if (String(e.id) === id) { sira = i; ad = gorunenAd(e.ad); } });
    var sozu;
    try { sozu = o.sil(id); } catch (e) { sozu = { ok: false }; }
    Promise.resolve(sozu).then(function (r) {
      if (r && r.ok === false) {
        mesajGoster(el.listeMesaj, "hata", "Silemedim. Tekrar dene.");
        return;
      }
      return listeyiYenile().then(function () {
        mesajGoster(el.listeMesaj, "iyi", ad ? ad + " silindi." : "Silindi.");
        // Odak kaybolmasın: aynı sıradaki (ya da sondaki) Sil düğmesine, liste boşsa başlığa git
        var dugmeler = el.liste.querySelectorAll(".dugme-sil");
        if (dugmeler.length) dugmeler[Math.min(sira < 0 ? 0 : sira, dugmeler.length - 1)].focus();
        else el.listeBaslik.focus();
      });
    }, function () { mesajGoster(el.listeMesaj, "hata", "Silemedim. Tekrar dene."); });
  }

  // ---- Gelişmiş: dışa aktar ----
  function disaNesneBul(r) {
    if (!r || typeof r !== "object") return null;
    if (Array.isArray(r.urunler)) return r;
    var anahtarlar = ["veri", "nesne", "data", "sonuc", "dosya"];
    for (var i = 0; i < anahtarlar.length; i++) {
      var a = r[anahtarlar[i]];
      if (a && typeof a === "object" && Array.isArray(a.urunler)) return a;
    }
    return null;
  }

  function dosyaIndir(nesne) {
    var json = JSON.stringify(nesne);
    var blob = new Blob([json], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = DOSYA_ADI;
    a.hidden = true;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function disaAktar() {
    var o = ogret();
    if (!o || typeof o.disaAktar !== "function") { mesajGoster(el.gelismisMesaj, "hata", KULLANILAMIYOR); return; }
    if (kilitli(el.btnDisa)) return;
    if (!durum.esyalar.length) {
      mesajGoster(el.gelismisMesaj, "uyari", "Henüz dışa aktaracak bir eşya yok.");
      return;
    }
    var sozu;
    try { sozu = o.disaAktar(); } catch (e) { sozu = null; }
    Promise.resolve(sozu).then(function (r) {
      var nesne = disaNesneBul(r);
      if (!nesne) {
        mesajGoster(el.gelismisMesaj, "hata", "Dosyayı hazırlayamadım. Tekrar dene.");
        return;
      }
      try {
        dosyaIndir(nesne);
        mesajGoster(el.gelismisMesaj, "iyi", DOSYA_ADI + " dosyası indirildi.");
      } catch (e) {
        mesajGoster(el.gelismisMesaj, "hata", "Dosyayı indiremedim. Tekrar dene.");
      }
    }, function () { mesajGoster(el.gelismisMesaj, "hata", "Dosyayı hazırlayamadım. Tekrar dene."); });
  }

  // ---- Gelişmiş: içe aktar ----
  function dosyaOku(dosya) {
    if (typeof dosya.text === "function") return dosya.text();
    return new Promise(function (coz, reddet) {
      var fr = new FileReader();
      fr.onload = function () { coz(String(fr.result)); };
      fr.onerror = function () { reddet(fr.error); };
      fr.readAsText(dosya);
    });
  }

  function iceAktar(dosya) {
    var o = ogret();
    if (!o || typeof o.iceAktar !== "function") { mesajGoster(el.gelismisMesaj, "hata", KULLANILAMIYOR); return; }
    if (!dosya) return;
    if (dosya.size > MAKS_DOSYA_BAYT) {
      mesajGoster(el.gelismisMesaj, "hata", "Bu dosya çok büyük. En fazla 5 MB olabilir.");
      return;
    }
    dosyaOku(dosya).then(function (metin) {
      var nesne;
      try { nesne = JSON.parse(metin); }
      catch (e) {
        mesajGoster(el.gelismisMesaj, "hata", "Bu dosyayı okuyamadım. Bu sayfadan indirdiğin " + DOSYA_ADI + " dosyasını seç.");
        return;
      }
      // Dosyadaki uygunsuz adlı eşyalar (alkol, küfür, kişisel bilgi) hiç eklenmez; adları gösterilmez.
      var uygunsuz = 0;
      var S = senkron();
      if (S && nesne && typeof nesne === "object" && Array.isArray(nesne.urunler)) {
        nesne.urunler = nesne.urunler.filter(function (u) {
          if (u && typeof u === "object" && typeof u.ad === "string" && S.adGoster(u.ad).gizli) { uygunsuz++; return false; }
          return true;
        });
      }
      var sozu;
      try { sozu = o.iceAktar(nesne); } catch (e) { sozu = { ok: false }; }
      return Promise.resolve(sozu).then(function (r) {
        if (r && r.ok) {
          var eklenen = sayiMi(r.eklenen) ? r.eklenen : 0;
          var atlanan = sayiMi(r.atlanan) ? r.atlanan : 0;
          var ek = uygunsuz > 0 ? " " + uygunsuz + " eşya adı uygun olmadığı için eklenmedi." : "";
          mesajGoster(el.gelismisMesaj, "iyi", eklenen + " eşya eklendi, " + atlanan + " atlandı." + ek);
          return listeyiYenile();
        }
        var neden = r && typeof r.mesaj === "string" && r.mesaj ? " " + r.mesaj : "";
        mesajGoster(el.gelismisMesaj, "hata", "Bu dosya kullanılamıyor." + neden);
      });
    }, function () {
      mesajGoster(el.gelismisMesaj, "hata", "Dosyayı okuyamadım. Tekrar dene.");
    });
  }

  // ---- Gelişmiş: hepsini sil (onay penceresi) ----
  function hepsiniSilOnayla() {
    var o = ogret();
    if (!o || typeof o.tumunuSil !== "function") { mesajGoster(el.gelismisMesaj, "hata", KULLANILAMIYOR); return; }
    if (kilitli(el.btnHepsiniSil)) return;
    if (!durum.esyalar.length) {
      mesajGoster(el.gelismisMesaj, "uyari", "Silinecek bir eşya yok.");
      return;
    }
    if (el.onay && typeof el.onay.showModal === "function") {
      el.onay.returnValue = "";
      el.onay.showModal();
    } else if (window.confirm("Öğrettiğin tüm eşyalar silinecek. Emin misin?")) {
      hepsiniSil();
    }
  }

  function hepsiniSil() {
    var o = ogret();
    if (!o) return;
    var sozu;
    try { sozu = o.tumunuSil(); } catch (e) { sozu = { ok: false }; }
    Promise.resolve(sozu).then(function (r) {
      if (r && r.ok === false) { mesajGoster(el.gelismisMesaj, "hata", "Silemedim. Tekrar dene."); return; }
      return listeyiYenile().then(function () {
        mesajGoster(el.gelismisMesaj, "iyi", "Öğrettiğin tüm eşyalar silindi.");
        mesajGoster(el.listeMesaj, "iyi", "");
      });
    }, function () { mesajGoster(el.gelismisMesaj, "hata", "Silemedim. Tekrar dene."); });
  }

  // ---- Olaylar ----
  function olaylariKur() {
    if (durum.kurulduOlaylar) return;
    durum.kurulduOlaylar = true;

    // Ad kutusu: sayaç + hata temizleme
    el.ad.addEventListener("input", function () {
      el.adSay.textContent = el.ad.value.length + " / 30";
      if (el.ad.getAttribute("aria-invalid") === "true") adHatasiniTemizle();
    });
    el.form.addEventListener("change", function (e) {
      if (e.target && e.target.name === "ogret-kat") katHatasiniTemizle();
    });

    // Form gönderimi: Enter tuşu ve "Örnek çek"
    el.form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (kilitli(gruplar.esya.btn)) return; // "Hazırlanıyor" iken tıklama yok sayılır
      cek("esya");
    });
    gruplar.arka.btn.addEventListener("click", function () {
      if (kilitli(gruplar.arka.btn)) return;
      cek("arka");
    });

    // Liste: Sil düğmeleri
    el.liste.addEventListener("click", function (e) {
      var d = e.target.closest && e.target.closest(".dugme-sil");
      if (d) esyaSil(d);
    });

    // Gelişmiş
    el.btnDisa.addEventListener("click", disaAktar);
    el.btnIce.addEventListener("click", function () {
      if (kilitli(el.btnIce)) return;
      if (!ogret()) { mesajGoster(el.gelismisMesaj, "hata", KULLANILAMIYOR); return; }
      el.dosya.click();
    });
    el.dosya.addEventListener("change", function () {
      var dosya = el.dosya.files && el.dosya.files[0];
      iceAktar(dosya);
      el.dosya.value = ""; // aynı dosyayı yeniden seçebilmek için
    });
    el.btnHepsiniSil.addEventListener("click", hepsiniSilOnayla);

    if (el.onay) {
      el.onay.addEventListener("close", function () {
        var evet = el.onay.returnValue === "evet";
        if (evet) hepsiniSil();
        el.btnHepsiniSil.focus();
      });
      // Pencerenin dışına (perdeye) tıklayınca kapansın
      el.onay.addEventListener("click", function (e) { if (e.target === el.onay) el.onay.close("iptal"); });
    }

    // atik:* olayları
    window.addEventListener("atik:durum", function () { kameraUyarisiniGuncelle(); });
    window.addEventListener("atik:esyalar", function (e) {
      var l = listeyiNormallestir(e.detail);
      if (l) listeyiCiz(l);
    });
    window.addEventListener("atik:ortak", function (e) {
      ortakCiz(e && e.detail && e.detail.esyalar);
    });
    window.addEventListener("atik:senkron", function (e) {
      senkronBilgisiniGuncelle(e && e.detail);
    });
    window.addEventListener("atik:ogret", function (e) {
      var d = e.detail || {};
      if (!durum.aktif) return;
      var g = gruplar[durum.grup];
      if (d.asama === "cekiliyor") {
        ilerlemeGoster(g, d.yapilan, d.hedef);
      } else if (d.asama === "bitti") {
        bitir(durum.id, { ok: true, urun: d.urun });
      } else if (d.asama === "hata") {
        bitir(durum.id, { ok: false, hata: d.hata, mesaj: d.mesaj });
      }
    });
  }

  // ---- Başlangıç ve yeniden kontrol ----
  function yenile() {
    var hazir = uygunluguUygula();
    kameraUyarisiniGuncelle();
    if (hazir) listeyiYenile();
    else listeyiCiz([]);
    return hazir;
  }

  olaylariKur();
  ortakBaslangic();
  el.adSay.textContent = el.ad.value.length + " / 30";
  yenile();

  // Test ve baş ajan için: panel sonradan hazır olan AtikApp.ogret'i bu çağrıyla yeniden dener
  window.OgretArayuz = { yenile: yenile };
})();

// Tanılama kutusu: yalnızca adres ?debug ile açılırsa görünür. Öğretilen eşyaların benzerlik puanlarını canlı gösterir.
(function () {
  if (!/[?&]debug(=|&|$)/.test(window.location.search)) { return; }
  window.ATIK_DEBUG = true;
  const kutu = document.createElement('pre');
  kutu.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:9999;margin:0;padding:8px 10px;background:#000c;color:#0f0;font:12px/1.4 monospace;border-radius:8px;max-width:92vw;white-space:pre-wrap';
  kutu.textContent = 'Tanılama: kamerayı başlat, öğretilen eşyayı göster.';
  document.body.appendChild(kutu);
  // Son satırlar bellekte tutulur (yalnızca bu sekmede, hiçbir yere gönderilmez); "Kopyala" ile panoya alınır.
  const gunluk = [];
  const dugme = document.createElement('button');
  dugme.type = 'button';
  dugme.textContent = 'Skorları kopyala';
  dugme.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:10000;transform:translateY(-100%);margin-bottom:4px;font:12px monospace;padding:4px 8px;cursor:pointer';
  dugme.addEventListener('click', function () {
    const metin = gunluk.join('\n');
    const bitti = function (ok) { dugme.textContent = ok ? 'Kopyalandı (' + gunluk.length + ' satır)' : 'Kopyalanamadı'; };
    try { navigator.clipboard.writeText(metin).then(function () { bitti(true); }, function () { bitti(false); }); } catch (e) { bitti(false); }
  });
  document.body.appendChild(dugme);
  let sonMetin = '';
  setInterval(function () {
    const p = window.ATIK_DEBUG_PUAN;
    const k = window.ATIK_DEBUG_KARAR;
    // Doğrusal kafanın 4 sınıf puanı (app.js yazar). Öğretilmiş eşya olmasa da gösterilir.
    const kf = window.ATIK_DEBUG_KAFA;
    let kafaMetin = '';
    if (kf) {
      kafaMetin = kf.puanlar
        ? 'KAFA kâğıt ' + kf.puanlar.kagit.toFixed(2) + ' | cam ' + kf.puanlar.cam.toFixed(2) + ' | plastik ' + kf.puanlar.plastik.toFixed(2) +
          ' | diğer ' + kf.puanlar.diger.toFixed(2) + ' | eşik ' + kf.esik + ' -> ' + kf.karar
        : 'KAFA hata: ' + kf.hata;
    }
    const eslesmeVar = !!(p && p.length);
    if (!eslesmeVar && !kafaMetin) { return; }
    let eslesmeMetin = '';
    if (eslesmeVar) {
      const baslik = 'eşik ' + (k ? k.esik : '?') + ' | fark ' + (k ? k.fark : '?') + ' | karar: ' + (k ? k.karar : '?');
      const fark = p.length > 1 ? (p[0].benzerlik - p[1].benzerlik) : null;
      const satirlar = p.map(function (x, i) {
        return (i + 1) + '. ' + x.ad + ' (' + x.kategori + (x.kaynak ? ', ortak' : '') + '): ' + x.benzerlik.toFixed(3);
      });
      eslesmeMetin = baslik + (fark !== null ? ' | 1-2 farkı ' + fark.toFixed(3) : '') + '\n' + satirlar.join('\n');
    }
    const ap = window.ATIK_DEBUG_ARKA;
    const arkaMetin = ap
      ? 'ARKA PLAN kutu ' + ap.skor.toFixed(3) + (ap.enYakin ? ' (en yakın)' : '') + ' | eşik ' + ap.esik +
        ' -> ' + (ap.susturuldu ? 'SUSTURULDU' : 'susturulmadı')
      : '';
    const sonMetinKarar = window.ATIK_DEBUG_SON ? 'SON KARAR: ' + window.ATIK_DEBUG_SON : '';
    const skorlama = window.AtikOgret && window.AtikOgret.merkezEtkin
      ? 'SKORLAMA: ' + (window.AtikOgret.merkezEtkin() ? 'merkezli' : 'ham') : '';
    const od = window.AtikOgret && window.AtikOgret.durum ? window.AtikOgret.durum() : null;
    const ortamMetin = od ? 'ORTAM: geçici ' + (od.geciciOrnek || 0) + ' örnek' : '';
    const metin = [skorlama, ortamMetin, sonMetinKarar, kafaMetin, arkaMetin, eslesmeMetin].filter(Boolean).join('\n');
    kutu.textContent = metin;
    if (metin !== sonMetin) {
      sonMetin = metin;
      gunluk.push(new Date().toTimeString().slice(0, 8) + ' ' + metin.replace(/\n/g, ' | '));
      if (gunluk.length > 200) { gunluk.shift(); }
    }
  }, 300);
})();

// Otomatik ortam adımı arayüzü: atik:ortam olayı yazıyı gösterir/gizler, "Ortamı yenile" düğmesi yeniden çektirir.
(function () {
  const yazi = document.getElementById('ortam-yazi');
  const say = document.getElementById('ortam-say');
  const dugme = document.getElementById('btn-ortam');
  if (!yazi || !dugme) { return; }
  let kapatZamani = null;
  window.addEventListener('atik:ortam', function (e) {
    const d = (e && e.detail) || {};
    if (kapatZamani) { clearTimeout(kapatZamani); kapatZamani = null; }
    if (d.asama === 'cekiliyor') {
      yazi.hidden = false;
      say.textContent = ' (' + d.yapilan + '/' + d.hedef + ')';
      dugme.disabled = true;
    } else {
      dugme.disabled = false;
      if (d.asama === 'hazir') {
        say.textContent = '';
        yazi.querySelector('strong').textContent = 'Ortam tanındı. Atığı kameraya tutabilirsin.';
        kapatZamani = setTimeout(function () {
          yazi.hidden = true;
          yazi.querySelector('strong').textContent = 'Atığı şimdilik indir, ortam tanınıyor…';
        }, 1500);
      } else {
        yazi.hidden = true;
        yazi.querySelector('strong').textContent = 'Atığı şimdilik indir, ortam tanınıyor…';
      }
    }
  });
  window.addEventListener('atik:durum', function (e) {
    const calisiyor = !!(e && e.detail && e.detail.durum === 'calisiyor');
    dugme.hidden = !calisiyor;
    if (!calisiyor) { yazi.hidden = true; }
  });
  dugme.addEventListener('click', function () {
    if (window.AtikApp && typeof window.AtikApp.ortamiYenile === 'function') { window.AtikApp.ortamiYenile(); }
  });
})();
