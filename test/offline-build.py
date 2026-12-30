#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Future Spark - Yapay Zekâ Atık Ayrıştırıcı
Çevrimdışı sürüm ve yayın klasörü üretici (yeniden üretilebilir).

Kullanım (d:\\EmreK klasöründen ya da herhangi bir yerden):
    python test\\offline-build.py                  -> offline\\ klasörünü üretir (USB / yerel sunucu için)
    python test\\offline-build.py --yeniden-indir  -> indirilen dosyaları da yeniden indirir
    python test\\offline-build.py --yayin          -> offline\\ + yayin\\ (GitHub Pages / Netlify için) üretir

Ne yapar:
  1. site\\ içindeki index.html, style.css, labels.js, ad-kurallari.js, ogret.js, app.js, etiketler-tr.js, senkron.js,
     ogret-arayuz.js dosyalarını offline\\ içine KOPYALAR (site\\ dosyalarına dokunmaz; _dev\\ kopyalanmaz).
     Değişiklikler yalnızca kopyada yapılır. Betik sırası site\\index.html ile aynı olmak ZORUNDA (denetlenir).
     Eğitmen sayfası (ogretmen.html, ogretmen.js) yalnızca yayin\\ içine girer: USB/çevrimdışı kopyada /api yoktur,
     eğitmen sayfasının anlamı yoktur. Çevrimdışı kopyada /api olmadığı için öğrenci sayfası "Ortak kayıt kullanılamıyor,
     eşyaların bu cihazda kalır" gösterir ve yerelde çalışmaya devam eder.
  2. Sözleşmedeki aynı sürümleri indirir: tf.min.js 4.22.0, mobilenet.min.js 2.1.1,
     MobileNet v2 alpha 1.0 model dosyaları (tfhub.dev -> kaggle.com -> storage.googleapis.com
     yönlendirme zinciri izlenir), Baloo 2 ve Nunito (latin + latin-ext) woff2 dosyaları.
  3. offline\\index.html kopyasında: script adreslerini yerel dosyalara, Google Fonts bağlantısını
     yerel fonts\\fonts.css dosyasına çevirir; labels.js ile app.js arasına TEK satırlık
     window.ATIK_MODEL_URL tanımını koyar.
  4. Lisans notlarını (LICENSES.md, licenses\\*.txt) ve SHA256SUMS.txt dosyasını yazar.
  5. Üretilen klasörde: göreli yol / dış adres / eksik dosya denetimi yapar.

Güvenlik: yalnızca aşağıdaki alan adlarından indirme yapılır (yönlendirmeler dahil).
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import urllib.parse
import urllib.request

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # d:\EmreK
SITE = os.path.join(KOK, "site")
OFFLINE = os.path.join(KOK, "offline")
YAYIN = os.path.join(KOK, "yayin")

IZINLI_ALANLAR = {
    "cdn.jsdelivr.net", "tfhub.dev", "www.kaggle.com", "kaggle.com",
    "storage.googleapis.com", "fonts.googleapis.com", "fonts.gstatic.com",
}
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
      "Chrome/131.0.0.0 Safari/537.36")  # woff2 + unicode-range blokları için modern tarayıcı kimliği

TF_URL = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js"
MN_URL = "https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js"
MODEL_TABAN = "https://tfhub.dev/google/imagenet/mobilenet_v2_100_224/classification/2/"
MODEL_SORGU = "?tfjs-format=file"
FONT_CSS_URL = ("https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800"
                "&family=Nunito:wght@400;600;700;800&display=swap")
ALT_KUMELER = ("latin", "latin-ext")
LISANS_URLLERI = {
    "OFL-Nunito.txt": "https://cdn.jsdelivr.net/npm/@fontsource/nunito/LICENSE",
    "OFL-Baloo2.txt": "https://cdn.jsdelivr.net/npm/@fontsource/baloo-2/LICENSE",
}
# Betik sırası (index.html ile aynı): labels.js, ad-kurallari.js, ogret.js, kafa.js, app.js, etiketler-tr.js, senkron.js, ogret-arayuz.js
BETIKLER = ["labels.js", "ad-kurallari.js", "merkez.js", "ogret.js","kafa.js", "app.js", "etiketler-tr.js", "senkron.js", "ogret-arayuz.js"]
KOPYALANACAK = ["index.html", "style.css"] + BETIKLER
# Yalnızca yayin\\ içine giren dosyalar (eğitmen sayfası; Netlify'da /api ile birlikte çalışır)
YAYIN_EK = ["ogretmen.html", "ogretmen.js"]
# Yayın klasörüne ASLA girmemesi gereken ad parçaları (geliştirme/test dosyaları)
YASAK_DOSYA = re.compile(r"(^|/)(_dev|node_modules|test|sunucu|netlify|rapor|materyal)(/|$)|-test\.(js|html)$|sahte-sunucu|\.log$|\.pyc$|^sonuc_")


class IzinliYonlendirme(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        host = urllib.parse.urlparse(newurl).hostname
        if host not in IZINLI_ALANLAR:
            raise RuntimeError("İzinli olmayan alan adına yönlendirme reddedildi: %s" % host)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_acici = urllib.request.build_opener(IzinliYonlendirme)


def indir(url, hedef=None, zaman_asimi=120):
    host = urllib.parse.urlparse(url).hostname
    if host not in IZINLI_ALANLAR:
        raise RuntimeError("İzinli olmayan alan adı: %s" % host)
    istek = urllib.request.Request(url, headers={"User-Agent": UA})
    with _acici.open(istek, timeout=zaman_asimi) as yanit:
        veri = yanit.read()
        son_adres = yanit.geturl()
    if hedef:
        os.makedirs(os.path.dirname(hedef), exist_ok=True)
        with open(hedef, "wb") as f:
            f.write(veri)
    return veri, son_adres


def oku(yol):
    with open(yol, "r", encoding="utf-8", newline="") as f:
        return f.read()


def yaz(yol, metin):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, "w", encoding="utf-8", newline="\n") as f:
        f.write(metin)


def sha256(yol):
    h = hashlib.sha256()
    with open(yol, "rb") as f:
        for blok in iter(lambda: f.read(1 << 20), b""):
            h.update(blok)
    return h.hexdigest()


def hazir_mi(yol):
    return os.path.isfile(yol) and os.path.getsize(yol) > 0


def tam_degistir(metin, eski, yeni, ad):
    """Tam olarak 1 eşleşme bekler; yoksa ya da çoksa dur (site\\ değişirse sessizce bozulmasın)."""
    n = metin.count(eski)
    if n != 1:
        raise SystemExit("HATA: index.html içinde '%s' için %d eşleşme bulundu (1 bekleniyordu). "
                         "site\\index.html değişmiş olabilir; betiği güncelle." % (ad, n))
    return metin.replace(eski, yeni)


# ----------------------------------------------------------------------------------------------
def site_betik_sirasi():
    """site\\index.html içindeki YEREL <script src> sırası (dış adresler hariç)."""
    html = oku(os.path.join(SITE, "index.html"))
    return [m for m in re.findall(r'<script src="([^"]+)"', html) if not m.startswith("http")]


def kopyala_site():
    if site_betik_sirasi() != BETIKLER:
        raise SystemExit("HATA: site\\index.html betik sırası beklenenden farklı: %r (beklenen %r). "
                         "Önce offline-build.py içindeki BETIKLER listesini güncelle." % (site_betik_sirasi(), BETIKLER))
    os.makedirs(OFFLINE, exist_ok=True)
    for ad in KOPYALANACAK:
        kaynak = os.path.join(SITE, ad)
        if not os.path.isfile(kaynak):
            raise SystemExit("HATA: %s yok" % kaynak)
        shutil.copyfile(kaynak, os.path.join(OFFLINE, ad))
    print("[1] site\\ dosyaları offline\\ içine kopyalandı:", ", ".join(KOPYALANACAK))


def indir_kutuphaneler(yeniden):
    for url, ad in ((TF_URL, "tf.min.js"), (MN_URL, "mobilenet.min.js")):
        hedef = os.path.join(OFFLINE, "vendor", ad)
        if yeniden or not hazir_mi(hedef):
            veri, _ = indir(url, hedef)
            print("[2] indirildi: vendor/%s (%d bayt)" % (ad, len(veri)))
        else:
            print("[2] var, atlandı: vendor/%s" % ad)


def bayt_boyutu(dtype):
    return {"float32": 4, "int32": 4, "float16": 2, "uint8": 1, "int8": 1, "uint16": 2, "int16": 2, "bool": 1}.get(dtype, 4)


def indir_model(yeniden):
    mdir = os.path.join(OFFLINE, "model")
    mj = os.path.join(mdir, "model.json")
    if yeniden or not hazir_mi(mj):
        veri, son = indir(MODEL_TABAN + "model.json" + MODEL_SORGU, mj)
        print("[3] model.json indirildi (%d bayt). Yönlendirme sonucu: %s" % (len(veri), son.split("?")[0]))
    manifest = json.loads(oku(mj))["weightsManifest"]
    yollar = []
    beklenen = 0
    for grup in manifest:
        yollar += grup["paths"]
        for w in grup["weights"]:
            n = 1
            for d in w["shape"]:
                n *= d
            beklenen += n * bayt_boyutu(w.get("quantization", {}).get("dtype") or w["dtype"])
    for p in yollar:
        hedef = os.path.join(mdir, p)
        if yeniden or not hazir_mi(hedef):
            veri, son = indir(MODEL_TABAN + p + MODEL_SORGU, hedef)
            print("[3] indirildi: model/%s (%d bayt)" % (p, len(veri)))
        else:
            print("[3] var, atlandı: model/%s" % p)
    toplam = sum(os.path.getsize(os.path.join(mdir, p)) for p in yollar)
    durum = "UYUŞUYOR" if toplam == beklenen else "UYUŞMUYOR (beklenen %d)" % beklenen
    print("[3] ağırlık parçaları toplamı %d bayt, model.json manifestinden hesaplanan %s" % (toplam, durum))
    if toplam != beklenen:
        raise SystemExit("HATA: model ağırlık boyutu manifestle uyuşmuyor, indirme eksik/bozuk olabilir.")


def indir_fontlar(yeniden):
    fdir = os.path.join(OFFLINE, "fonts")
    css_yol = os.path.join(fdir, "fonts.css")
    if not yeniden and hazir_mi(css_yol):
        print("[4] var, atlandı: fonts/fonts.css")
        return
    css, _ = indir(FONT_CSS_URL)
    css = css.decode("utf-8")
    bloklar = re.findall(r"/\*\s*([\w-]+)\s*\*/\s*@font-face\s*\{(.*?)\}", css, re.S)
    cikti = ["/* Future Spark - yerel yazı tipleri (Baloo 2, Nunito). SIL Open Font License 1.1, bkz. ../LICENSES.md.",
             "   Bu dosya test\\offline-build.py tarafından Google Fonts css2 yanıtından üretildi. Yalnızca latin ve latin-ext alt kümeleri. */"]
    dosya_adlari = {}
    sayac = 0
    for alt_kume, govde in bloklar:
        if alt_kume not in ALT_KUMELER:
            continue
        aile = re.search(r"font-family:\s*'([^']+)'", govde).group(1)
        stil = re.search(r"font-style:\s*(\w+)", govde).group(1)
        agirlik = re.search(r"font-weight:\s*([\d ]+);", govde).group(1).strip()
        url = re.search(r"url\((https://[^)]+\.woff2)\)", govde).group(1)
        aralik = re.search(r"unicode-range:\s*([^;]+);", govde).group(1).strip()
        if url not in dosya_adlari:
            ad = "%s-%s.woff2" % (aile.lower().replace(" ", ""), alt_kume)
            if ad in dosya_adlari.values():  # aynı aile/alt küme için ikinci (farklı) dosya olursa numarala
                sayac += 1
                ad = ad.replace(".woff2", "-%d.woff2" % sayac)
            dosya_adlari[url] = ad
            veri, _ = indir(url, os.path.join(fdir, ad))
            print("[4] indirildi: fonts/%s (%d bayt)" % (ad, len(veri)))
        cikti.append("")
        cikti.append("/* %s */" % alt_kume)
        cikti.append("@font-face {\n  font-family: '%s';\n  font-style: %s;\n  font-weight: %s;\n  font-display: swap;\n"
                     "  src: url(%s) format('woff2');\n  unicode-range: %s;\n}" % (aile, stil, agirlik, dosya_adlari[url], aralik))
    if not dosya_adlari:
        raise SystemExit("HATA: Google Fonts yanıtında latin/latin-ext bloğu bulunamadı.")
    yaz(css_yol, "\n".join(cikti) + "\n")
    print("[4] fonts/fonts.css yazıldı (%d @font-face bloğu, %d dosya)" % (len(cikti) // 3, len(dosya_adlari)))


def lisanslar(yeniden):
    ldir = os.path.join(OFFLINE, "licenses")
    for ad, url in LISANS_URLLERI.items():
        hedef = os.path.join(ldir, ad)
        if yeniden or not hazir_mi(hedef):
            indir(url, hedef)
            print("[5] lisans indirildi: licenses/%s" % ad)
    yaz(os.path.join(OFFLINE, "LICENSES.md"), LISANS_METNI)
    print("[5] LICENSES.md yazıldı")


YEREL_FONT = ('  <!-- Yazı tipleri: Baloo 2 (başlıklar) ve Nunito (metin), yerel kopya (fonts\\fonts.css). SIL Open Font License 1.1. -->\n'
              '  <link rel="stylesheet" href="fonts/fonts.css">\n')


def fontlari_yerel(html, ad):
    """Google Fonts bloğunu (isteğe bağlı yorum + 2 preconnect + css bağlantısı) yerel fonts.css ile değiştirir."""
    desen = re.compile(r"(?:  <!-- Yazı tipleri:.*?-->\n)?  <link rel=\"preconnect\" href=\"https://fonts\.googleapis\.com\">\n"
                       r"  <link rel=\"preconnect\" href=\"https://fonts\.gstatic\.com\" crossorigin>\n"
                       r"  <link rel=\"stylesheet\" href=\"https://fonts\.googleapis\.com/css2\?family=Baloo\+2[^>]*>\n", re.S)
    if len(desen.findall(html)) != 1:
        raise SystemExit("HATA: %s içindeki Google Fonts bloğu beklenen biçimde bulunamadı." % ad)
    return desen.sub(lambda m: YEREL_FONT, html)


def yaz_index():
    html = oku(os.path.join(SITE, "index.html")).replace("\r\n", "\n")
    html = fontlari_yerel(html, "index.html")
    html = tam_degistir(html, 'src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js"',
                        'src="vendor/tf.min.js"', "tf.min.js")
    html = tam_degistir(html, 'src="https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js"',
                        'src="vendor/mobilenet.min.js"', "mobilenet.min.js")
    html = tam_degistir(html, '  <script src="app.js"></script>',
                        "  <script>window.ATIK_MODEL_URL = 'model/model.json';</script>\n  <script src=\"app.js\"></script>", "app.js")
    yaz(os.path.join(OFFLINE, "index.html"), html)
    print("[6] offline\\index.html düzenlendi (yerel script, yerel font, ATIK_MODEL_URL)")


def yardimci_dosyalar():
    yaz(os.path.join(OFFLINE, "baslat.bat"),
        "@echo off\r\nrem Future Spark - Yapay Zeka Atik Ayristirici (cevrimdisi surum)\r\n"
        "cd /d \"%~dp0\"\r\nstart \"\" http://localhost:8000/index.html\r\npython -m http.server 8000\r\n")
    yaz(os.path.join(OFFLINE, "OKU-BENI.txt"),
        "Future Spark - Yapay Zeka Atik Ayristirici (cevrimdisi surum)\n"
        "==========================================================\n"
        "Bu klasor internet olmadan calisir (kutuphaneler, model ve yazi tipleri icinde).\n\n"
        "NASIL ACILIR\n"
        "1. Klasoru bilgisayara kopyalayin (USB'den dogrudan da acilabilir).\n"
        "2. Klasorun icinde 'baslat.bat' dosyasina cift tiklayin. (Python kurulu olmalidir.)\n"
        "   Elle: bu klasorde terminal acip  python -m http.server 8000  yazin, tarayicida\n"
        "   http://localhost:8000/index.html adresini acin.\n"
        "3. Chrome veya Edge kullanin, kamera iznini verin, Baslat'a basin.\n\n"
        "NOT\n"
        "- index.html dosyasina cift tiklayarak acmak ISE YARAMAZ: kamera yalnizca localhost veya HTTPS adresinde calisir.\n"
        "- Sunucu penceresi acik kaldigi surece sayfa calisir. Kapatmak icin pencereyi kapatin (Ctrl+C).\n"
        "- Baska bilgisayardan IP adresiyle (http://192.168...) acmak kamerayi engeller; her bilgisayar kendi localhost'unu kullanmali.\n"
        "- Lisanslar icin LICENSES.md dosyasina bakin.\n")


def sha_dosyasi():
    satirlar = []
    for kok, dizinler, dosyalar in os.walk(OFFLINE):
        dizinler.sort()
        for d in sorted(dosyalar):
            if d == "SHA256SUMS.txt":
                continue
            yol = os.path.join(kok, d)
            satirlar.append("%s  %s" % (sha256(yol), os.path.relpath(yol, OFFLINE).replace("\\", "/")))
    yaz(os.path.join(OFFLINE, "SHA256SUMS.txt"), "\n".join(sorted(satirlar, key=lambda s: s.split("  ", 1)[1])) + "\n")


# ----------------------------------------------------------------------------------------------
def boyut_tablosu(klasor):
    satirlar = []
    toplam = 0
    for kok, dizinler, dosyalar in os.walk(klasor):
        dizinler.sort()
        for d in sorted(dosyalar):
            yol = os.path.join(kok, d)
            b = os.path.getsize(yol)
            toplam += b
            satirlar.append((os.path.relpath(yol, klasor).replace("\\", "/"), b))
    return satirlar, toplam


HARICI = re.compile(r"""(?:src|href)\s*=\s*["'](https?:)?//|url\(\s*["']?(https?:)?//|@import\s+["']?(https?:)?//""", re.I)


def denetle(klasor, ad):
    """Üretilen klasörde dış adres, eksik dosya, dev dosyası var mı?"""
    hatalar = []
    kontrol_dosyalari = ["index.html", "style.css", "fonts/fonts.css"] + BETIKLER
    if os.path.isfile(os.path.join(klasor, "ogretmen.html")):
        kontrol_dosyalari += ["ogretmen.html", "ogretmen.js"]
    for dosya in kontrol_dosyalari:
        yol = os.path.join(klasor, dosya)
        if not os.path.isfile(yol):
            hatalar.append("eksik: " + dosya)
            continue
        m = HARICI.search(oku(yol))
        if m:
            hatalar.append("dış adres bulundu (%s): %s" % (dosya, m.group(0)))
    html = oku(os.path.join(klasor, "index.html"))
    # script sırası (sözleşme bölüm 2 + tek satır içi tanım)
    srcler = re.findall(r'<script(?: src="([^"]+)")?>', html)
    beklenen = ["vendor/tf.min.js", "vendor/mobilenet.min.js", "labels.js", "ad-kurallari.js", "merkez.js", "ogret.js", "kafa.js", "",
                "app.js", "etiketler-tr.js", "senkron.js", "ogret-arayuz.js", ""]
    if srcler != beklenen:
        hatalar.append("script sırası beklenenden farklı: %r" % (srcler,))
    sayfalar = ["index.html"] + (["ogretmen.html"] if os.path.isfile(os.path.join(klasor, "ogretmen.html")) else [])
    for sayfa in sayfalar:
        for g in re.findall(r'(?:src|href)="([^"#:]+)"', oku(os.path.join(klasor, sayfa))):
            if g.startswith("data") or g.startswith("#"):
                continue
            if not os.path.isfile(os.path.join(klasor, g)):
                hatalar.append("%s'in başvurduğu dosya yok: %s" % (sayfa, g))
    for g in re.findall(r"url\(([^)]+)\)", oku(os.path.join(klasor, "fonts", "fonts.css"))):
        if not os.path.isfile(os.path.join(klasor, "fonts", g)):
            hatalar.append("fonts.css'in başvurduğu dosya yok: " + g)
    if os.path.exists(os.path.join(klasor, "_dev")):
        hatalar.append("_dev klasörü yayın/çevrimdışı klasöründe olmamalı")
    for kok, dizinler, dosyalar in os.walk(klasor):
        for d in list(dizinler) + dosyalar:
            goreli = os.path.relpath(os.path.join(kok, d), klasor).replace("\\", "/")
            if YASAK_DOSYA.search(goreli):
                hatalar.append("istenmeyen dosya/klasör (geliştirme/test): " + goreli)
    # offline\\ içinde eğitmen sayfası olmamalı, yayin\\ içinde olmalı
    if ad == "yayin":
        for d in YAYIN_EK:
            if not os.path.isfile(os.path.join(klasor, d)):
                hatalar.append("yayin\\ içinde eksik: " + d)
    elif os.path.isfile(os.path.join(klasor, "ogretmen.html")):
        hatalar.append("offline\\ içinde ogretmen.html olmamalı")
    # ortak havuz API'si için gereken dosya kümesi
    for d in ("ad-kurallari.js", "senkron.js", "ogret-arayuz.js", "ogret.js"):
        if not os.path.isfile(os.path.join(klasor, d)):
            hatalar.append("eksik: " + d)
    if "ATIK_MODEL_URL" not in html:
        hatalar.append("ATIK_MODEL_URL tanımı yok")
    if hatalar:
        print("DENETİM BAŞARISIZ (%s):" % ad)
        for h in hatalar:
            print("  -", h)
        raise SystemExit(1)
    print("[denetim] %s: dış adres yok, tüm başvurular mevcut, script sırası doğru (ad-kurallari, ogret, app, senkron, ogret-arayuz), _dev/test dosyası yok." % ad)


def yaz_ogretmen():
    """Eğitmen sayfasını yayin\\ için hazırlar: Google Fonts -> yerel fonts.css; ogretmen.js aynen kopyalanır."""
    html = oku(os.path.join(SITE, "ogretmen.html")).replace("\r\n", "\n")
    html = fontlari_yerel(html, "ogretmen.html")
    yaz(os.path.join(YAYIN, "ogretmen.html"), html)
    shutil.copyfile(os.path.join(SITE, "ogretmen.js"), os.path.join(YAYIN, "ogretmen.js"))
    print("[yayin] ogretmen.html (yerel font) ve ogretmen.js eklendi")


def yayin_uret():
    """offline\\ içinden yayin\\ üretir: geliştirme/USB yardımcıları (baslat.bat, OKU-BENI.txt, SHA256SUMS.txt) hariç."""
    if os.path.isdir(YAYIN):
        shutil.rmtree(YAYIN)
    os.makedirs(YAYIN)
    haric = {"baslat.bat", "OKU-BENI.txt", "SHA256SUMS.txt"}
    for kok, dizinler, dosyalar in os.walk(OFFLINE):
        goreli = os.path.relpath(kok, OFFLINE)
        for d in dosyalar:
            if goreli == "." and d in haric:
                continue
            hedef_dizin = YAYIN if goreli == "." else os.path.join(YAYIN, goreli)
            os.makedirs(hedef_dizin, exist_ok=True)
            shutil.copyfile(os.path.join(kok, d), os.path.join(hedef_dizin, d))
    # GitHub Pages: Jekyll işlemesini kapat. Netlify: büyük, değişmeyen dosyalar için önbellek başlığı.
    yaz(os.path.join(YAYIN, ".nojekyll"), "")
    yaz(os.path.join(YAYIN, "_headers"),
        "# Netlify: değişmeyen büyük dosyalar tarayıcıda 7 gün saklansın (model her açılışta yeniden inmesin)\n"
        "/model/*\n  Cache-Control: public, max-age=604800\n"
        "/vendor/*\n  Cache-Control: public, max-age=604800\n"
        "/fonts/*\n  Cache-Control: public, max-age=604800\n")
    yaz_ogretmen()
    print("[yayin] yayin\\ klasörü üretildi (kaynak: offline\\; _dev, baslat.bat, OKU-BENI.txt, SHA256SUMS.txt dahil değil)")


LISANS_METNI = """# Lisanslar ve atıflar (çevrimdışı sürüm)

Bu klasör, Future Spark ekibinin "Yapay Zekâ Atık Ayrıştırıcı" sayfasını internet olmadan çalıştırmak için
üçüncü taraf dosyalarının kopyalarını içerir. Dosyalar `test\\offline-build.py` ile aşağıdaki kaynaklardan indirilmiştir.

| Bileşen | Sürüm | Lisans | Kaynak |
|---|---|---|---|
| TensorFlow.js (`vendor/tf.min.js`) | 4.22.0 | Apache-2.0 | npm `@tensorflow/tfjs` (jsDelivr) |
| MobileNet modeli sarmalayıcısı (`vendor/mobilenet.min.js`) | 2.1.1 | Apache-2.0 | npm `@tensorflow-models/mobilenet` (jsDelivr) |
| MobileNet V2 (alpha 1.0, 224) ağırlıkları (`model/`) | TF Hub v2 / Kaggle Models "google/mobilenet-v2" (tfJs, 100-224-classification, sürüm 2) | Apache-2.0 olarak yayımlanır (bu oturumda Kaggle model sayfasından doğrulanamadı, yayımdan önce sayfadan kontrol edin) | tfhub.dev -> kaggle.com -> storage.googleapis.com |
| Baloo 2 (`fonts/baloo2-*.woff2`) | Google Fonts v23 | SIL Open Font License 1.1 | Google Fonts; telif: The Baloo 2 Project Authors (https://github.com/EkType/Baloo2) |
| Nunito (`fonts/nunito-*.woff2`) | Google Fonts v32 | SIL Open Font License 1.1 | Google Fonts; telif: The Nunito Project Authors (https://github.com/googlefonts/nunito) |

## Yazı tipleri (SIL OFL 1.1)
Baloo 2 ve Nunito, SIL Open Font License 1.1 ile dağıtılır. Lisans metni ve telif bildirimi
`licenses/OFL-Baloo2.txt` ve `licenses/OFL-Nunito.txt` dosyalarındadır (npm `@fontsource` paketlerinin LICENSE dosyalarından alındı).
OFL, yazı tipi dosyalarının lisans metniyle birlikte dağıtılmasını ve yazı tiplerinin tek başına satılmamasını ister.
Dosyaları bu klasörle birlikte dağıtmak bu şartı karşılar. Yazı tipi dosyaları değiştirilmemiştir.

## TensorFlow.js ve MobileNet (Apache-2.0)
Apache License 2.0 metni: https://www.apache.org/licenses/LICENSE-2.0 (dosyaların başlık satırlarında da lisans bildirimi vardır).
Bu projede kod değiştirilmemiştir.

## MobileNet ağırlıkları ve veri
Model, ImageNet (ILSVRC-2012, 1000 sınıf) üzerinde eğitilmiştir. MobileNet'in kendisi atık nesneleri için ayrıca eğitilmemiştir.

## Doğrusal kafa (`kafa.js`) ve eğitim verisi: TrashBusters (MIT)
`kafa.js`, MobileNet V2 vektörünün üstünde çalışan 4 sınıflı (Kâğıt, Cam, Plastik, Diğer) küçük bir doğrusal sınıflandırıcıdır.
Yalnızca sayısal ağırlıkları içerir; veri setinin hiçbir görüntüsü bu klasörde bulunmaz. Ağırlıklar, **TrashBusters/combined**
veri setinden (Hugging Face, `TrashBusters/combined`, lisans: MIT) temizlenmiş 15.000 görüntüyle eğitilmiştir.
Veri seti, kendi veri kartına göre şu açık veri setlerinin birleşimidir (kartta hepsi MIT olarak bildirilmiştir; kaynak
sayfaları ayrıca doğrulanmadı): TrashNet (Gary Thung ve Mindy Yang), Recyclable and Household Waste Classification (Kaggle),
The Garbage Dataset / Garbage Classification V2 (Suman Kunwar, arXiv:2602.10500) ve TriCascade WasteImage (Kaggle).
MIT lisansı gereği bu atıf ve lisans bildirimi korunur. Eğitimde strafor, ilaç blisteri ve hayvan ölüsü görüntüleri dışarıda bırakılmıştır.

## Projenin kendi dosyaları
`index.html`, `style.css`, `labels.js`, `ad-kurallari.js`, `ogret.js`, `kafa.js`, `app.js`, `etiketler-tr.js`, `senkron.js`, `ogret-arayuz.js` (ve yayın klasöründe `ogretmen.html`, `ogretmen.js`): Future Spark ekibi.
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--yeniden-indir", action="store_true", help="indirilen tüm dosyaları yeniden indir")
    ap.add_argument("--yayin", action="store_true", help="offline\\ üretildikten sonra yayin\\ klasörünü de üret")
    a = ap.parse_args()

    if not os.path.isdir(SITE):
        raise SystemExit("site\\ klasörü bulunamadı: " + SITE)
    kopyala_site()
    indir_kutuphaneler(a.yeniden_indir)
    indir_model(a.yeniden_indir)
    indir_fontlar(a.yeniden_indir)
    lisanslar(a.yeniden_indir)
    yaz_index()
    yardimci_dosyalar()
    sha_dosyasi()
    denetle(OFFLINE, "offline")
    satirlar, toplam = boyut_tablosu(OFFLINE)
    print("\noffline\\ boyutları:")
    for ad, b in satirlar:
        print("  %-42s %12s bayt" % (ad, format(b, ",")))
    print("  %-42s %12s bayt (%.1f MB)" % ("TOPLAM", format(toplam, ","), toplam / 1048576))

    if a.yayin:
        yayin_uret()
        denetle(YAYIN, "yayin")
        satirlar, toplam = boyut_tablosu(YAYIN)
        print("\nyayin\\ içeriği:")
        for ad, b in satirlar:
            print("  %-42s %12s bayt" % (ad, format(b, ",")))
        print("  %-42s %12s bayt (%.1f MB)" % ("TOPLAM", format(toplam, ","), toplam / 1048576))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
