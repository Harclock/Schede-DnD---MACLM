'use strict';
/* ====== SALVATAGGIO: Electron (cartella Documenti\Schede DnD) oppure localStorage (solo per prove nel browser) ====== */

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = (o) => JSON.parse(JSON.stringify(o));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

/* sfondo bianco -> trasparente (conserva i colori dell'inchiostro); non tocca SVG né immagini che hanno già trasparenza */
async function whiteToAlpha(file) {
  const raw = await file.arrayBuffer(); const ext = (file.name.split('.').pop() || 'png').toLowerCase();
  if (/svg/i.test(file.type) || ext === 'svg') return { buf: raw, ext: 'svg' };
  try {
    const bmp = await createImageBitmap(new Blob([raw], { type: file.type || 'image/png' }));
    const sc = Math.min(1, 2400 / bmp.width), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(bmp.width * sc)); cv.height = Math.max(1, Math.round(bmp.height * sc));
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, cv.width, cv.height);
    const d = g.getImageData(0, 0, cv.width, cv.height), px = d.data; let hasAlpha = false;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { hasAlpha = true; break; }
    if (!hasAlpha) {
      for (let i = 0; i < px.length; i += 4) {
        const al = Math.min(1, Math.max(0, (1 - Math.min(px[i], px[i + 1], px[i + 2]) / 255 - 0.02) / 0.98));
        if (al < 0.004) { px[i] = px[i + 1] = px[i + 2] = 0; px[i + 3] = 0; continue; }
        for (let k = 0; k < 3; k++) px[i + k] = Math.max(0, Math.min(255, (px[i + k] - 255 * (1 - al)) / al));
        px[i + 3] = Math.round(al * 255);
      }
      g.putImageData(d, 0, 0);
    } else g.drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    return { buf: await blob.arrayBuffer(), ext: 'png' };
  } catch { return { buf: raw, ext }; }
}

/* IndexedDB: nella versione web (telefono/browser) immagini dei personaggi e font importati stanno qui, non in localStorage */
const IDB = {
  db: null, tried: false,
  async open() {
    if (this.tried) return this.db; this.tried = true;
    try {
      if (!window.indexedDB) return null;
      this.db = await new Promise((res, rej) => { const r = indexedDB.open('schede-dnd', 1); r.onupgradeneeded = () => { r.result.createObjectStore('img'); r.result.createObjectStore('font'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); });
    } catch { this.db = null; }
    return this.db;
  },
  run(store, mode, fn) { return new Promise((res, rej) => { const tx = this.db.transaction(store, mode); let out; tx.oncomplete = () => res(out); tx.onerror = tx.onabort = () => rej(tx.error); const rq = fn(tx.objectStore(store)); if (rq) rq.onsuccess = () => { out = rq.result; }; }); },
  async put(store, key, val) { if (!(await this.open())) return false; try { await this.run(store, 'readwrite', (s) => s.put(val, key)); return true; } catch { return false; } },
  async get(store, key) { if (!(await this.open())) return null; try { return await this.run(store, 'readonly', (s) => s.get(key)); } catch { return null; } },
  async del(store, key) { if (!(await this.open())) return; try { await this.run(store, 'readwrite', (s) => s.delete(key)); } catch {} },
  async all(store) {
    if (!(await this.open())) return [];
    return new Promise((res) => { const out = []; try { const rq = this.db.transaction(store, 'readonly').objectStore(store).openCursor(); rq.onsuccess = () => { const c = rq.result; if (c) { out.push([c.key, c.value]); c.continue(); } else res(out); }; rq.onerror = () => res(out); } catch { res(out); } });
  },
};
// riduce una foto (max 1600 px, JPEG) così i ritratti pesano poco anche sul telefono
async function shrinkImage(file, max = 1600) {
  try {
    if (/svg/i.test(file.type) || /\.svg$/i.test(file.name || '')) return { blob: file, ext: 'svg' };
    const bmp = await createImageBitmap(file), sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(bmp.width * sc)); cv.height = Math.max(1, Math.round(bmp.height * sc));
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.88)); if (blob) return { blob, ext: 'jpg' };
  } catch {}
  return { blob: file, ext: ((file.name || '').split('.').pop() || 'png').toLowerCase() };
}
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
const blobToDataUrl = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });

const Store = {
  el: !!window.api, dir: '', imgBase: '', blobs: {}, webFonts: [],
  async init() {
    if (this.el) {
      const d = await window.api.load(); this.dir = d.dir; this.imgBase = d.imgBase; return d;
    }
    const app = LS.get('dnd.app', null); const ids = LS.get('dnd.ids', []);
    for (const [k, b] of await IDB.all('img')) this.blobs[k] = URL.createObjectURL(b);
    this.webFonts = (await IDB.all('font')).map(([nome, b]) => ({ nome, url: URL.createObjectURL(b) }));
    const old = LS.get('dnd.fonts', []).filter((f) => !this.webFonts.some((x) => x.nome === f.nome));   // font salvati da versioni precedenti
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
    return { app, chars: ids.map((i) => LS.get('dnd.char.' + i, null)).filter(Boolean), lib: LS.get('dnd.lib', { custom: [] }), fonts: this.webFonts.concat(old), res: LS.get('dnd.res', {}) };
  },
  saveApp(o) { return this.el ? window.api.saveApp(o) : LS.set('dnd.app', o); },
  _sig: {},
  seed(c) { this._sig[c.id] = JSON.stringify(Object.assign({}, c, { mod: 0 })); },
  // aggiorna "mod" (data dell'ultima modifica, serve alla sincronizzazione) solo se il contenuto è cambiato davvero
  saveChar(c, keepMod) {
    const sig = JSON.stringify(Object.assign({}, c, { mod: 0 }));
    if (!keepMod && this._sig[c.id] !== undefined && this._sig[c.id] !== sig) c.mod = Date.now();
    this._sig[c.id] = sig;
    if (this.el) return window.api.saveChar(c);
    const ids = LS.get('dnd.ids', []); if (!ids.includes(c.id)) { ids.push(c.id); LS.set('dnd.ids', ids); }
    return LS.set('dnd.char.' + c.id, c);
  },
  delChar(id) { if (this.el) return window.api.delChar(id); LS.set('dnd.ids', LS.get('dnd.ids', []).filter((i) => i !== id)); LS.del('dnd.char.' + id); },
  saveLib(o) { return this.el ? window.api.saveLib(o) : LS.set('dnd.lib', o); },

  /* immagini nei file di backup e nel cloud */
  async readImage(ref) { if (!ref) return null; if (/^data:/.test(ref)) return ref; if (this.el) return window.api.readImage(ref); const b = await IDB.get('img', ref); return b ? blobToDataUrl(b) : null; },
  async hasImage(ref) { return /^data:/.test(ref) || (this.el ? window.api.hasImage(ref) : !!this.blobs[ref]); },
  async putImage(ref, bytes) {
    if (this.el) return window.api.addImage(ref, bytes.buffer ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes);
    const b = new Blob([bytes], { type: MIME[(ref.split('.').pop() || '').toLowerCase()] || 'image/jpeg' });
    if (await IDB.put('img', ref, b)) this.blobs[ref] = URL.createObjectURL(b); return ref;
  },
  async addImageData(dataUrl) {
    if (!this.el) {
      const m = /^data:([^;,]+)/.exec(dataUrl) || [], ext = Object.keys(MIME).find((k) => MIME[k] === m[1]) || 'png', name = uid() + '.' + ext;
      const blob = await (await fetch(dataUrl)).blob(); if (await IDB.put('img', name, blob)) { this.blobs[name] = URL.createObjectURL(blob); return name; }
      return dataUrl;
    }
    const m = /^data:([^;,]+)/.exec(dataUrl) || [], ext = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' })[m[1]] || 'png';
    const buf = await (await fetch(dataUrl)).arrayBuffer(); return window.api.addImage(uid() + '.' + ext, buf);
  },
  dataDirChoose() { return this.el ? window.api.chooseDataDir() : null; },

  /* font importati -> [{nome,url}] */
  async addFont(file) {
    const buf = await file.arrayBuffer(); const ext = (file.name.split('.').pop() || 'ttf').toLowerCase();
    const nome = file.name.replace(/\.[^.]+$/, '');
    if (this.el) return window.api.addFont(nome, buf, ext);
    if (await IDB.put('font', nome, new Blob([buf], { type: file.type || 'font/ttf' }))) {
      this.webFonts = this.webFonts.filter((x) => x.nome !== nome); this.webFonts.push({ nome, url: URL.createObjectURL(new Blob([buf], { type: file.type || 'font/ttf' })) }); return this.webFonts.slice();
    }
    const url = await blobToDataUrl(file);
    const f = LS.get('dnd.fonts', []).filter((x) => x.nome !== nome); f.push({ nome, url }); LS.set('dnd.fonts', f); return f;
  },
  async delFont(nome) {
    if (this.el) return window.api.delFont(nome);
    await IDB.del('font', nome); this.webFonts = this.webFonts.filter((x) => x.nome !== nome);
    const f = LS.get('dnd.fonts', []).filter((x) => x.nome !== nome); LS.set('dnd.fonts', f); return this.webFonts.concat(f);
  },

  /* immagini personaggio: restituisce un riferimento; imgSrc() lo trasforma in URL */
  async addImage(file) {
    if (this.el) { const buf = await file.arrayBuffer(); const ext = (file.name.split('.').pop() || 'png').toLowerCase(); return window.api.addImage(uid() + '.' + ext, buf); }
    const { blob, ext } = await shrinkImage(file), name = uid() + '.' + ext;
    if (await IDB.put('img', name, blob)) { this.blobs[name] = URL.createObjectURL(blob); return name; }
    return blobToDataUrl(blob);   // senza IndexedDB (navigazione privata): resta dentro la scheda
  },
  imgSrc(ref) { if (!ref) return ''; if (/^data:/.test(ref)) return ref; return this.el ? this.imgBase + encodeURIComponent(ref) : (this.blobs[ref] || ''); },

  /* logo e dadi (cartella "risorse"): lo sfondo bianco viene reso trasparente (così nel tema scuro si possono invertire) */
  async setRes(kind, file) {
    const p = await whiteToAlpha(file);
    if (this.el) return window.api.setRes(kind, p.ext, p.buf);
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob([p.buf], { type: p.ext === 'svg' ? 'image/svg+xml' : 'image/png' })); });
    const o = LS.get('dnd.res', {}); o[kind] = url; LS.set('dnd.res', o); return url;
  },
  async clearRes(kind) { if (this.el) return window.api.clearRes(kind); const o = LS.get('dnd.res', {}); delete o[kind]; LS.set('dnd.res', o); return null; },

  openFolder(sub) { return this.el ? window.api.openFolder(sub) : null; },
  async savePdf(name) { if (this.el) return window.api.pdf(name); window.print(); return 'print'; },
  async saveText(name, text) {
    if (this.el) return window.api.saveText(name, text);
    // sul telefono si apre il foglio di condivisione (Salva su File, Drive, WhatsApp…); altrimenti scarica il file
    try {
      const f = new File([text], name, { type: 'application/json' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: name }); return name; } catch (e) { if (e && e.name === 'AbortError') return null; } }
    } catch {}
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return name;
  },
  async openText() {
    if (this.el) return window.api.openText();
    return new Promise((res) => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
      i.onchange = () => { const f = i.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(r.result); r.readAsText(f); };
      i.click();
    });
  },
};

/* ====== Personaggio vuoto e normalizzazione ====== */
const MIN_ATT = 5, MIN_INV = 25, MIN_INC = 40;
const blankAtt = () => ({ n: '', lib: null, notes: '' });
const blankInv = () => ({ n: '', lib: null, q: '', w: '', eq: false, note: '' });
const blankInc = () => ({ n: '', lib: null, lvl: '', gitt: '', dur: '', v: 0, s: 0, m: 0, mat: '', ts: '', note: '' });

function newChar(nome) {
  const c = {
    id: uid(), v: 1,
    tab: nome || 'Nuovo personaggio',   // nome della scheda (linguetta e file locale): indipendente dal nome del personaggio
    t: { nome: '', vel: '9' },
    ov: {}, stili: {}, opt: { ca_mode: 'standard', ca_bonus: '', inc_ab: 'auto' },
    classi: [{ cls: 'guerriero', nome: 'Guerriero', sub: '', lv: 1, dv: 10, lancio: 'none' }],
    comp: { sal: {}, abil: {}, arm: {} },
    morte: { s: [0, 0, 0], f: [0, 0, 0] }, cond: {}, res: {}, spesi: {}, spesiP: 0,
    att: [], inv: [], inc: [], img: { ref: '', zoom: 1, x: 0, y: 0 },
  };
  ABIL.forEach((a) => (c.t['pt_' + a] = '10'));
  return normChar(c);
}
function normChar(c) {
  c.t = c.t || {}; if (typeof c.tab !== 'string' || !c.tab.trim()) c.tab = (c.t.nome || '').trim() || 'Personaggio'; c.ov = c.ov || {}; c.stili = c.stili || {}; c.opt = Object.assign({ ca_mode: 'standard', ca_bonus: '', inc_ab: 'auto' }, c.opt || {});
  c.classi = c.classi && c.classi.length ? c.classi : [{ cls: 'guerriero', nome: 'Guerriero', sub: '', lv: 1, dv: 10, lancio: 'none' }];
  c.comp = c.comp || {}; c.comp.sal = c.comp.sal || {}; c.comp.abil = c.comp.abil || {}; c.comp.arm = c.comp.arm || {};
  c.morte = c.morte || { s: [0, 0, 0], f: [0, 0, 0] }; c.cond = c.cond || {}; c.res = c.res || {}; c.spesi = c.spesi || {}; c.spesiP = c.spesiP || 0;
  // migrazione dal vecchio design: l'età è passata in "ETÀ E PESO"; "potere di classe" non c'è più (il testo va in fondo ai privilegi)
  if (c.t.eta) { c.t.peso = c.t.peso ? c.t.eta + ' / ' + c.t.peso : c.t.eta; delete c.t.eta; }
  if (c.t.potere) { c.t.priv_l = (c.t.priv_l ? c.t.priv_l + '\n' : '') + c.t.potere; delete c.t.potere; }
  c.att = c.att || []; c.inv = c.inv || []; c.inc = c.inc || []; c.img = c.img || { ref: '', zoom: 1, x: 0, y: 0 };
  while (c.att.length < MIN_ATT) c.att.push(blankAtt());
  while (c.inv.length < MIN_INV) c.inv.push(blankInv());
  while (c.inc.length < MIN_INC) c.inc.push(blankInc());
  return c;
}
