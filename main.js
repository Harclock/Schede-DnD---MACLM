'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

// Cartella dati: Documenti\Schede DnD  (tutto è locale, nessun cloud). I percorsi si calcolano ad app pronta.
let DATA = '', D = {};
// la cartella dati si può spostare (ad esempio dentro Google Drive, MEGA, Dropbox o OneDrive per avere il cloud): la scelta è in config.json
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
function initPaths() {
  let custom = ''; try { custom = JSON.parse(fs.readFileSync(cfgFile(), 'utf8')).dataDir || ''; } catch {}
  DATA = custom && fs.existsSync(custom) ? custom : path.join(app.getPath('documents'), 'Schede DnD');
  D = {
    pers: path.join(DATA, 'personaggi'),
    img: path.join(DATA, 'immagini'),
    fonts: path.join(DATA, 'font'),
    res: path.join(DATA, 'risorse'),
    app: path.join(DATA, 'app.json'),
    lib: path.join(DATA, 'libreria.json'),
  };
}
const safe = (n) => String(n).replace(/[\\/:*?"<>|]/g, '_').slice(0, 120);
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJson = (f, o) => { const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o, null, 1)); fs.renameSync(t, f); };


// i file dei personaggi hanno lo stesso nome della scheda (la linguetta): "Nome scheda.json"; in caso di doppioni "Nome scheda (2).json"
const FILES = new Map();   // id personaggio -> nome del file (nella cartella "personaggi")
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const fileBase = (name) => {
  let s = String(name || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
  if (!s) s = 'Scheda'; if (RESERVED.test(s)) s += '_';
  return s.slice(0, 100).trim();
};
const sheetName = (c) => c.tab || (c.t && c.t.nome) || 'Scheda';
function wantName(c) {
  const base = fileBase(sheetName(c)), cur = FILES.get(c.id);
  if (cur) { const cb = cur.replace(/\.json$/i, '').replace(/ \(\d+\)$/, ''); if (cb.toLowerCase() === base.toLowerCase()) return cur; }
  const free = (f) => {
    const low = f.toLowerCase();
    for (const [id, ff] of FILES) if (id !== c.id && ff.toLowerCase() === low) return false;
    return (cur && cur.toLowerCase() === low) || !fs.existsSync(path.join(D.pers, f));
  };
  for (let n = 1; n < 1000; n++) { const f = base + (n > 1 ? ` (${n})` : '') + '.json'; if (free(f)) return f; }
  return safe(c.id) + '.json';
}

function ensure() {
  for (const k of ['pers', 'img', 'fonts', 'res']) fs.mkdirSync(D[k], { recursive: true });
  const note = path.join(D.res, 'LEGGIMI.txt');
  if (!fs.existsSync(note)) {
    fs.writeFileSync(note,
      'Metti qui i tuoi file (se non ci sono, l\'app usa il logo e i dadi predefiniti):\r\n' +
      '  logo.png  (anche .jpg .jpeg .webp .svg)  -> logo in alto nella scheda (ca. 290 x 28 px)\r\n' +
      '  dadi.png  (anche .jpg .jpeg .webp .svg)  -> dadi in alto a destra (ca. 190 x 34 px)\r\n' +
      'Puoi anche usare Impostazioni > Logo e dadi dentro l\'app.\r\n' +
      'La cartella "font" contiene i font importati, "immagini" le immagini dei personaggi,\r\n' +
      '"personaggi" i file dei personaggi (.json) e "libreria.json" gli oggetti/armi/incantesimi personalizzati.\r\n');
  }
}
const resFile = (kind) => {
  for (const e of ['png', 'jpg', 'jpeg', 'webp', 'svg']) {
    const f = path.join(D.res, kind + '.' + e);
    if (fs.existsSync(f)) return pathToFileURL(f).href + '?t=' + fs.statSync(f).mtimeMs;
  }
  return null;
};
const listFonts = () => {
  try {
    return fs.readdirSync(D.fonts).filter((f) => /\.(ttf|otf|woff2?)$/i.test(f)).map((f) => ({
      nome: f.replace(/\.[^.]+$/, ''), file: f, url: pathToFileURL(path.join(D.fonts, f)).href,
    }));
  } catch { return []; }
};

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 900, minHeight: 600, backgroundColor: '#e4e2dd',
    title: 'Schede DnD', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, spellcheck: false },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  // ispezione (strumenti sviluppatore): F12 oppure Ctrl+Maiusc+I
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type === 'keyDown' && (i.key === 'F12' || (i.control && i.shift && i.key.toLowerCase() === 'i'))) { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
}

ipcMain.handle('load', () => {
  ensure();
  const chars = [];
  FILES.clear();
  for (const f of fs.readdirSync(D.pers)) if (f.endsWith('.json')) { const c = readJson(path.join(D.pers, f), null); if (c && c.id && !FILES.has(c.id)) { chars.push(c); FILES.set(c.id, f); } }
  // file creati da versioni precedenti (nome = id): li rinomina come la scheda
  for (const c of chars) { const want = wantName(c), old = FILES.get(c.id); if (want !== old) { try { fs.renameSync(path.join(D.pers, old), path.join(D.pers, want)); FILES.set(c.id, want); } catch {} } }
  return {
    dir: DATA, imgBase: pathToFileURL(D.img).href + '/',
    app: readJson(D.app, null), chars, lib: readJson(D.lib, { custom: [] }),
    fonts: listFonts(), res: { logo: resFile('logo'), dadi: resFile('dadi') },
  };
});
ipcMain.handle('saveApp', (_e, o) => { writeJson(D.app, o); return true; });
ipcMain.handle('saveChar', (_e, c) => {
  const want = wantName(c), old = FILES.get(c.id);
  writeJson(path.join(D.pers, want), c);
  if (old && old.toLowerCase() !== want.toLowerCase()) { try { fs.unlinkSync(path.join(D.pers, old)); } catch {} }
  FILES.set(c.id, want); return want;
});
ipcMain.handle('delChar', (_e, id) => { try { fs.unlinkSync(path.join(D.pers, FILES.get(id) || safe(id) + '.json')); } catch {} FILES.delete(id); return true; });
ipcMain.handle('readImage', (_e, ref) => {
  try { const f = path.join(D.img, safe(ref)); const ext = path.extname(f).slice(1).toLowerCase(); const mime = ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' })[ext] || 'application/octet-stream'; return `data:${mime};base64,` + fs.readFileSync(f).toString('base64'); } catch { return null; }
});
ipcMain.handle('hasImage', (_e, ref) => fs.existsSync(path.join(D.img, safe(ref))));
ipcMain.handle('chooseDataDir', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Scegli la cartella dei dati (anche dentro Google Drive, MEGA, Dropbox, OneDrive)', properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  let dest = r.filePaths[0];
  if (path.resolve(dest).toLowerCase() === path.resolve(DATA).toLowerCase()) return { same: true, dir: DATA };
  // se la cartella scelta non è già una cartella dati, ne uso una "Schede DnD" al suo interno
  if (!fs.existsSync(path.join(dest, 'personaggi')) && !fs.existsSync(path.join(dest, 'app.json'))) dest = path.join(dest, 'Schede DnD');
  fs.mkdirSync(dest, { recursive: true });
  let copied = false;
  if (!fs.existsSync(path.join(dest, 'personaggi')) && !fs.existsSync(path.join(dest, 'app.json'))) { try { fs.cpSync(DATA, dest, { recursive: true }); copied = true; } catch (e) { return { error: String(e.message || e) }; } }
  fs.mkdirSync(path.dirname(cfgFile()), { recursive: true }); fs.writeFileSync(cfgFile(), JSON.stringify({ dataDir: dest }));
  setTimeout(() => { app.relaunch(); app.exit(0); }, 600);
  return { dir: dest, copied };
});
/* ---- cartella di sincronizzazione (Google Drive, MEGA, Dropbox, OneDrive…): il programma legge/scrive i file lì dentro e li unisce con i dati locali ---- */
const SYNCNAME = 'Schede DnD (sincronizzazione)';
const inSync = (root, rel) => { if (!root || !fs.existsSync(root)) throw new Error('Cartella di sincronizzazione non trovata: ' + root); const f = path.resolve(root, ...String(rel).split('/')); if (!(f + path.sep).startsWith(path.resolve(root) + path.sep)) throw new Error('Percorso non valido'); return f; };
const syncTok = (f, rel) => (rel.endsWith('.json') ? require('crypto').createHash('sha1').update(fs.readFileSync(f)).digest('hex') : 's' + fs.statSync(f).size);
ipcMain.handle('syncChoose', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Scegli una cartella sincronizzata (Google Drive, MEGA, Dropbox, OneDrive…)', properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  let dest = r.filePaths[0];
  if (path.basename(dest) !== SYNCNAME) dest = path.join(dest, SYNCNAME);
  fs.mkdirSync(dest, { recursive: true }); return dest;
});
ipcMain.handle('syncList', (_e, root) => {
  inSync(root, '.'); const out = {};
  const walk = (dir, pre) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const rel = pre + e.name; if (e.isDirectory()) walk(path.join(dir, e.name), rel + '/'); else if (e.isFile()) out[rel] = syncTok(path.join(dir, e.name), rel); } };
  walk(path.resolve(root), ''); return out;
});
ipcMain.handle('syncRead', (_e, root, rel, asText) => { const b = fs.readFileSync(inSync(root, rel)); return asText ? b.toString('utf8') : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); });
ipcMain.handle('syncWrite', (_e, root, rel, b64) => { const f = inSync(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(b64, 'base64')); return syncTok(f, rel); });
ipcMain.handle('syncDel', (_e, root, rel) => { try { fs.unlinkSync(inSync(root, rel)); } catch {} return true; });
ipcMain.handle('saveLib', (_e, o) => { writeJson(D.lib, o); return true; });
ipcMain.handle('addFont', (_e, name, buf, ext) => {
  const f = safe(name) + '.' + safe(ext || 'ttf'); fs.writeFileSync(path.join(D.fonts, f), Buffer.from(buf)); return listFonts();
});
ipcMain.handle('delFont', (_e, name) => {
  for (const f of listFonts()) if (f.nome === name) { try { fs.unlinkSync(path.join(D.fonts, f.file)); } catch {} }
  return listFonts();
});
ipcMain.handle('addImage', (_e, name, buf) => { const f = safe(name); fs.writeFileSync(path.join(D.img, f), Buffer.from(buf)); return f; });
ipcMain.handle('setRes', (_e, kind, ext, buf) => {
  for (const e of ['png', 'jpg', 'jpeg', 'webp', 'svg']) { try { fs.unlinkSync(path.join(D.res, kind + '.' + e)); } catch {} }
  fs.writeFileSync(path.join(D.res, kind + '.' + safe(ext)), Buffer.from(buf)); return resFile(kind);
});
ipcMain.handle('clearRes', (_e, kind) => {
  for (const e of ['png', 'jpg', 'jpeg', 'webp', 'svg']) { try { fs.unlinkSync(path.join(D.res, kind + '.' + e)); } catch {} }
  return null;
});
ipcMain.handle('openFolder', async (_e, sub) => shell.openPath(sub ? path.join(DATA, sub) : DATA));
ipcMain.handle('pdf', async (_e, name) => {
  const r = await dialog.showSaveDialog(win, { title: 'Esporta in PDF', defaultPath: path.join(app.getPath('documents'), safe(name) + '.pdf'), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (r.canceled || !r.filePath) return null;
  const data = await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4', preferCSSPageSize: true, margins: { marginType: 'none' } });
  fs.writeFileSync(r.filePath, data); return r.filePath;
});
ipcMain.handle('saveText', async (_e, name, text) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), safe(name)), filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, text, 'utf8'); return r.filePath;
});
ipcMain.handle('openText', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  return fs.readFileSync(r.filePaths[0], 'utf8');
});

const lock = app.requestSingleInstanceLock();
if (!lock) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { initPaths(); createWindow(); });
  app.on('window-all-closed', () => app.quit());
}
