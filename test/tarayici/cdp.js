// Küçük CDP istemcisi (paket kurmadan, Node 22+ yerleşik WebSocket/fetch ile).
// Future Spark test yardımcısı. Gerçek kamera ASLA açılmaz: sahte cihaz bayrakları her zaman eklenir.
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function baslat({ profil, port = 9225, extra = [], genislik = 1280, yukseklik = 800, sahteKamera = true, profilKoru = false }) {
  // profilKoru: true ise profil klasörü silinmez (aynı "öğrenci" tarayıcısını yeniden açıp localStorage'ını korumak için)
  if (!profilKoru && fs.existsSync(profil)) fs.rmSync(profil, { recursive: true, force: true });
  fs.mkdirSync(profil, { recursive: true });
  const args = ['--headless=new', '--user-data-dir=' + profil, '--no-first-run', '--disable-extensions',
    '--remote-debugging-port=' + port, '--window-size=' + genislik + ',' + yukseklik];
  if (sahteKamera) args.push('--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream');
  args.push(...extra, 'about:blank');
  const proc = spawn(CHROME, args, { stdio: 'ignore', windowsHide: true });
  let ver = null;
  for (let i = 0; i < 60; i++) {
    try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch (e) { await sleep(500); }
  }
  if (!ver) throw new Error('Chrome açılmadı');
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const hedef = list.find((t) => t.type === 'page');
  const ws = new WebSocket(hedef.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const bekleyen = new Map();
  const olaylar = { konsol: [], sayfaHata: [], aglar: [], basarisiz: [], istekler: [], durumlar: {}, onbellek: [] };
  const dinleyiciler = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && bekleyen.has(d.id)) { const { r, j } = bekleyen.get(d.id); bekleyen.delete(d.id); d.error ? j(new Error(JSON.stringify(d.error))) : r(d.result); return; }
    const p = d.params || {};
    switch (d.method) {
      case 'Runtime.consoleAPICalled':
        olaylar.konsol.push({ tur: p.type, metin: (p.args || []).map((a) => a.value !== undefined ? String(a.value) : (a.description || a.type)).join(' ') }); break;
      case 'Runtime.exceptionThrown':
        olaylar.sayfaHata.push((p.exceptionDetails.exception && p.exceptionDetails.exception.description) || p.exceptionDetails.text); break;
      case 'Log.entryAdded':
        olaylar.konsol.push({ tur: 'log-' + p.entry.level, metin: p.entry.text + (p.entry.url ? ' ' + p.entry.url : '') }); break;
      case 'Network.requestWillBeSent':
        olaylar.istekler.push({ id: p.requestId, url: p.request.url, tur: p.type }); break;
      case 'Network.responseReceived':
        olaylar.durumlar[p.requestId] = { durum: p.response.status, url: p.response.url, bayt: p.response.encodedDataLength };
        if (p.response.status >= 400) olaylar.basarisiz.push({ url: p.response.url, durum: p.response.status });
        break;
      case 'Network.requestServedFromCache': olaylar.onbellek.push(p.requestId); break;
      case 'Network.loadingFailed':
        olaylar.basarisiz.push({ id: p.requestId, hata: p.errorText, engel: p.blockedReason || null, iptal: p.canceled || false }); break;
    }
    dinleyiciler.forEach((f) => f(d));
  };
  const gonder = (method, params = {}) => new Promise((r, j) => { const i = ++id; bekleyen.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params })); });
  for (const e of ['Runtime.enable', 'Log.enable', 'Network.enable', 'Page.enable']) await gonder(e);
  await gonder('Emulation.setDeviceMetricsOverride', { width: genislik, height: yukseklik, deviceScaleFactor: 1, mobile: false });

  const api = {
    olaylar, gonder,
    async git(url, bekle = 3000) { await gonder('Page.navigate', { url }); await sleep(bekle); },
    async degerlendir(ifade) {
      const r = await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('evaluate: ' + JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails.text));
      return r.result.value;
    },
    async yeniBelgedeCalistir(src) { await gonder('Page.addScriptToEvaluateOnNewDocument', { source: src }); },
    async boyut(g, y) { await gonder('Emulation.setDeviceMetricsOverride', { width: g, height: y, deviceScaleFactor: 1, mobile: g < 600 }); },
    async ekran(dosya, tam = true) {
      const r = await gonder('Page.captureScreenshot', { format: 'png', captureBeyondViewport: tam });
      fs.writeFileSync(dosya, Buffer.from(r.data, 'base64'));
    },
    async bekleKadar(ifade, ms = 60000, aralik = 500) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { if (await api.degerlendir(ifade)) return true; } catch (e) {} await sleep(aralik); }
      return false;
    },
    sleep,
    async kapat() {
      try { ws.close(); } catch (e) {}
      try {
        const cmd = `Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${path.basename(profil)}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`;
        execSync('powershell -NoProfile -Command "' + cmd.replace(/"/g, '\\"') + '"', { stdio: 'ignore' });
      } catch (e) {}
      try { proc.kill(); } catch (e) {}
    }
  };
  return api;
}
module.exports = { baslat, sleep };
