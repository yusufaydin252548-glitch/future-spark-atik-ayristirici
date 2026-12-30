// Future Spark - Yapay Zekâ Atık Ayrıştırıcı
// Etiket tablosu: MobileNet (ImageNet 1000 sınıf) tahminini kategoriye eşler.
//
// Kural (app.js uygular): MobileNet'in verdiği sınıf adı küçük harfe çevrilir,
// aşağıdaki anahtar kelimelerden birini İÇERİYORSA o kategoriye girer.
// Hem plastik hem kâğıt eşleşirse önce yazılan kategori (plastik) kazanır.
// Hiçbiri eşleşmezse sonuç "diğer" olur.
//
// Tüm anahtar kelimeler ImageNet sınıf listesine (@tensorflow-models/mobilenet@2.1.1,
// imagenet_classes.js) karşı kontrol edildi: her biri tek bir gerçek sınıfı yakalıyor.
// Bilerek "bag", "box", "paper", "notebook", "can", "cup" gibi kısa/geniş kelimeler
// kullanılmadı: "bag" sırt çantasını/uyku tulumunu, "paper" harf açacağını,
// "notebook" dizüstü bilgisayarı, "can" onlarca hayvan adını yakalardı.
window.ATIK_ETIKETLERI = {
  // PLASTİK atıklar
  plastik: [
    "water bottle",    // su şişesi (metal matara da bu sınıfa düşebilir)
    "pop bottle",      // gazoz / kola şişesi ("soda bottle" ile aynı sınıf)
    "pill bottle",     // ilaç şişesi
    "plastic bag",     // plastik poşet
    "bottlecap",       // şişe kapağı (çoğu plastik; metal kapak da olabilir)
    "water jug",       // su sürahisi / bidon
    "lotion",          // losyon / krem şişesi
    "sunscreen",       // güneş kremi şişesi
    "soap dispenser",  // sıvı sabun şişesi
    "ballpoint"        // tükenmez kalem (gövdesi plastik)
  ],

  // KÂĞIT atıklar (karton dahil)
  kagit: [
    "envelope",        // zarf
    "paper towel",     // kâğıt havlu
    "toilet tissue",   // tuvalet kâğıdı rulosu
    "carton",          // karton kutu / süt-meyve suyu kutusu
    "book jacket",     // kitap kapağı / ciltsiz kitap
    "comic book",      // çizgi roman / dergi benzeri basılı kâğıt
    "crossword",       // bulmaca (gazete / basılı kâğıt)
    "menu"             // menü, broşür gibi basılı kâğıt
  ],

  // CAM atıklar (cam şişe, cam bardak, kadeh, parfüm şişesi)
  // Not: ImageNet'te "kavanoz" sınıfı yok, cam kavanoz bu gruba girmez.
  cam: [
    "beer bottle",     // cam şişe
    "wine bottle",     // cam şişe
    "beer glass",      // cam bardak
    "goblet",          // kadeh
    "red wine",        // kadeh (içindekiyle birlikte görülür)
    "perfume"          // parfüm şişesi
  ]
};
