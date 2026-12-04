'use strict';
/* ====== BACKUP, CONDIVISIONE E CLOUD ======
   Modulo indipendente dalla piattaforma: usa solo fetch e le funzioni di Store, così potrà essere riusato tale e quale
   in una futura app Android/iPhone.
   - Backup/Condivisione: file .json (un personaggio, oppure tutti + libreria). Le immagini dei personaggi sono incluse nel file.
   - GitHub: sincronizzazione a due vie con un repository (privato) tramite le API REST; vince la modifica più recente. */

const BK = {
  /* ---------- file di backup ---------- */
  async imageData(ref) {   // riferimento immagine -> data URL (o null)
    if (!ref) return null;
    if (/^data:/.test(ref)) return ref;
    return Store.readImage ? Store.readImage(ref) : null;
  },
  async packChar(c) {
    const o = clone(c); const d = await BK.imageData(c.img && c.img.ref); if (d) o.imgData = d; return o;
  },
  async exportOne(c) { return JSON.stringify({ dndScheda: 1, char: await BK.packChar(c) }, null, 1); },
  async exportAll(chars, lib) {
    const list = []; for (const c of chars) list.push(await BK.packChar(c));
    return JSON.stringify({ dndBackup: 1, date: new Date().toISOString(), chars: list, lib: { custom: lib.custom || [], over: lib.over || {}, mod: lib.mod || 0 } }, null, 1);
  },
  // testo -> { chars: [...], lib: {...}|null }; accetta personaggio singolo, backup completo o file di versioni precedenti
  parse(txt) {
    const o = JSON.parse(txt); if (!o || typeof o !== 'object') throw new Error('formato');
    if (Array.isArray(o.chars)) return { chars: o.chars.filter((c) => c && typeof c === 'object'), lib: o.lib && Array.isArray(o.lib.custom) ? o.lib : null };
    if (o.char && typeof o.char === 'object') return { chars: [o.char], lib: null };
    if (o.t && o.classi) return { chars: [o], lib: null };
    if (Array.isArray(o.custom)) return { chars: [], lib: o };   // solo libreria
    throw new Error('formato');
  },
  // porta l'immagine incorporata nella cartella dati e restituisce il personaggio pronto
  async restoreChar(raw, forceNewId) {
    const c = clone(raw); const data = c.imgData; delete c.imgData;
    if (data && c.img) { try { c.img.ref = await Store.addImageData(data); } catch { c.img.ref = ''; } }
    if (forceNewId) c.id = uid();
    return normChar(c);
  },
  /* unione delle librerie: gli elementi personali si sommano per id, le modifiche agli elementi base si uniscono */
  /* se preferB, per gli elementi presenti in entrambe vale la versione di b (modifica fatta altrove); in ogni caso non si toglie mai nulla */
  mergeLib(a, b, preferB) {
    const custom = (a.custom || []).slice(), pos = new Map(custom.map((i, k) => [i.id, k]));
    for (const i of b.custom || []) { if (!pos.has(i.id)) { pos.set(i.id, custom.length); custom.push(i); } else if (preferB) custom[pos.get(i.id)] = i; }
    return { custom, over: preferB ? Object.assign({}, a.over || {}, b.over || {}) : Object.assign({}, b.over || {}, a.over || {}) };
  },
};

/* ---------- GitHub ---------- */
const GH = {
  cfg() { const c = (S.app.cloud && S.app.cloud.gh) || {}; return { repo: (c.repo || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/, '').replace(/\/+$/, ''), branch: (c.branch || '').trim(), token: (c.token || '').trim(), dir: (c.dir || 'schede-dnd').trim().replace(/^\/+|\/+$/g, '') }; },
  ready() { const c = GH.cfg(); return /^[\w.-]+\/[\w.-]+$/.test(c.repo) && !!c.token; },
  async api(path, opt = {}) {
    const c = GH.cfg(), r = await fetch('https://api.github.com' + path, Object.assign({}, opt, { headers: Object.assign({ Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + c.token, 'X-GitHub-Api-Version': '2022-11-28' }, opt.headers || {}, opt.body ? { 'Content-Type': 'application/json' } : {}) }));
    if (r.status === 204) return null;
    let j = null; try { j = await r.json(); } catch {}
    if (!r.ok) { const e = new Error((j && j.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
    return j;
  },
  b64(str) { const b = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); },
  b64bin(buf) { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); },
  unb64(s) { const bin = atob(String(s).replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; },
  async branch() {
    const c = GH.cfg(); if (c.branch) return c.branch;
    const r = await GH.api(`/repos/${c.repo}`); return r.default_branch || 'main';
  },
  // elenco dei file del repository (path -> sha); repository vuoto = nessun file
  async tree(br) {
    const c = GH.cfg();
    try {
      const j = await GH.api(`/repos/${c.repo}/git/trees/${encodeURIComponent(br)}?recursive=1`);
      const m = {}; for (const e of j.tree || []) if (e.type === 'blob') m[e.path] = e.sha; return m;
    } catch (e) { if (e.status === 404 || e.status === 409) return {}; throw e; }
  },
  async getText(sha) { const c = GH.cfg(); const j = await GH.api(`/repos/${c.repo}/git/blobs/${sha}`); return new TextDecoder().decode(GH.unb64(j.content)); },
  async getBin(sha) { const c = GH.cfg(); const j = await GH.api(`/repos/${c.repo}/git/blobs/${sha}`); return GH.unb64(j.content); },
  async put(path, b64, br, sha, msg) {
    const c = GH.cfg();
    const j = await GH.api(`/repos/${c.repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'PUT', body: JSON.stringify({ message: msg, content: b64, branch: br, ...(sha ? { sha } : {}) }) });
    return j.content.sha;
  },
  async del(path, sha, br, msg) {
    const c = GH.cfg();
    await GH.api(`/repos/${c.repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'DELETE', body: JSON.stringify({ message: msg, sha, branch: br }) });
  },
  blank(c) { const n = newChar(c.tab); n.id = c.id; n.mod = c.mod; return JSON.stringify(n) === JSON.stringify(c); },
  async test() { const c = GH.cfg(); const r = await GH.api(`/repos/${c.repo}`); return { name: r.full_name, priv: r.private, push: !r.permissions || r.permissions.push !== false }; },

};

/* ---------- "destinazioni" di sincronizzazione: GitHub e cartella sincronizzata (Drive, MEGA, Dropbox, OneDrive…) ----------
   Hanno la stessa forma: key = prefisso dei dati di stato in S.app.cloud; dir = cartella dentro la destinazione;
   open() -> elenco file { percorso: gettone di versione }; text/bin/put/del lavorano sui percorsi. */
const GHB = {
  key: '', dir: () => GH.cfg().dir, ready: () => GH.ready(),
  async open() { this.br = await GH.branch(); return GH.tree(this.br); },
  text: (p, tok) => GH.getText(tok), bin: (p, tok) => GH.getBin(tok),
  put(p, b64, tok, msg) { return GH.put(p, b64, this.br, tok, msg); }, del(p, tok, msg) { return GH.del(p, tok, this.br, msg); },
};
const FSB = {
  key: 'f', dir: () => '', ready: () => FSB.root() !== '',
  root() { const f = S.app.cloud && S.app.cloud.folder; return (f && f.dir) || ''; },
  open() { return window.api.syncList(FSB.root()); },
  text: (p) => window.api.syncRead(FSB.root(), p, true),
  async bin(p) { return new Uint8Array(await window.api.syncRead(FSB.root(), p, false)); },
  put(p, b64) { return window.api.syncWrite(FSB.root(), p, b64); }, del(p) { return window.api.syncDel(FSB.root(), p); },
};
GH.sync = (log) => syncWith(GHB, log);

/* sincronizzazione di TUTTI i personaggi + libreria: per ogni personaggio confronta "com'era all'ultima sincronizzazione" con locale e remoto.
   Stato: cloud[base][id] = { sha (versione remota), mod (versione locale) }; La libreria è solo additiva (vedi sotto). */
async function syncWith(be, log) {
  if (!be.ready()) throw new Error('Repository o token mancanti');
  const cl = (S.app.cloud = S.app.cloud || {}), K = (n) => (be.key ? be.key + n[0].toUpperCase() + n.slice(1) : n);
  cl[K('base')] = cl[K('base')] || {}; cl[K('tomb')] = cl[K('tomb')] || []; const base0 = cl[K('base')], res = { up: 0, down: 0, del: 0, conf: 0 };
  const tree = await be.open(), dirp = be.dir(), P = (n) => (dirp ? dirp + '/' : '') + n;
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  // 1) cancellazioni fatte in locale
  for (const id of cl[K('tomb')].slice()) { const p = P(`personaggi/${id}.json`); if (tree[p]) { await be.del(p, tree[p], `Elimina ${id}`); delete tree[p]; res.del++; } delete base0[id]; }
  cl[K('tomb')] = [];
  // 2) personaggi
  const remoteIds = new Set(Object.keys(tree).map((p) => (p.startsWith(P('personaggi/')) && p.endsWith('.json') ? p.slice(P('personaggi/').length, -5) : null)).filter(Boolean));
  const imgPath = (ref) => P('immagini/' + ref);
  const pushChar = async (ch) => {
    const o = clone(ch); if (o.img && o.img.ref && !/^data:/.test(o.img.ref)) {   // l'immagine viaggia come file a parte (solo se manca nella destinazione)
      const p = imgPath(o.img.ref);
      if (!tree[p]) { const d = await BK.imageData(o.img.ref); if (d) { tree[p] = await be.put(p, d.split(',')[1], null, `Immagine ${ch.tab || ch.id}`); } }
    }
    const p = P(`personaggi/${ch.id}.json`);
    const sha = await be.put(p, GH.b64(JSON.stringify(o, null, 1)), tree[p], `Scheda: ${ch.tab || ch.id} (${stamp})`);
    tree[p] = sha; base0[ch.id] = { sha, mod: ch.mod || 0 }; res.up++;
  };
  const pullChar = async (id) => {
    const p = P(`personaggi/${id}.json`), raw = JSON.parse(await be.text(p, tree[p]));
    if (raw.img && raw.img.ref && !/^data:/.test(raw.img.ref)) {   // scarica l'immagine se non c'è già in locale
      const ip = imgPath(raw.img.ref);
      if (tree[ip] && Store.hasImage && !(await Store.hasImage(raw.img.ref))) { const bin = await be.bin(ip, tree[ip]); await Store.putImage(raw.img.ref, bin); }
    }
    const ch = normChar(raw); ch.id = id; return ch;
  };
  for (const id of new Set([...Object.keys(S.chars), ...remoteIds])) {
    const loc = S.chars[id], p = P(`personaggi/${id}.json`), rsha = tree[p], base = base0[id];
    if (loc && !rsha) {                                                                   // solo qui
      if (base && base.mod === (loc.mod || 0)) { Store.delChar(id); delete S.chars[id]; delete base0[id]; res.del++; }   // tolta da un altro dispositivo e qui non modificata -> si toglie anche qui
      else if (!base && GH.blank(loc)) continue;                                          // scheda vuota mai toccata: non vale la pena caricarla
      else await pushChar(loc);                                                           // nuova (o modificata dopo l'eliminazione) -> carica
      continue;
    }
    if (!loc && rsha) { const ch = await pullChar(id); ch.mod = ch.mod || Date.now(); S.chars[id] = ch; Store.saveChar(ch, true); base0[id] = { sha: rsha, mod: ch.mod }; res.down++; if (log) log('new', ch); continue; }
    if (!loc || !rsha) continue;
    const lch = !base || base.mod !== (loc.mod || 0), rch = !base || base.sha !== rsha;
    if (!lch && !rch) continue;
    if (lch && !rch) { await pushChar(loc); continue; }
    if (!lch && rch) { const ch = await pullChar(id); S.chars[id] = ch; Store.saveChar(ch, true); base0[id] = { sha: rsha, mod: ch.mod || 0 }; res.down++; if (log) log('upd', ch); continue; }
    // modificato da entrambe le parti: vince la più recente, l'altra versione resta come copia
    const rem = await pullChar(id);
    if ((rem.mod || 0) > (loc.mod || 0)) {
      const cp = clone(loc); cp.id = uid(); cp.tab = uniqueTab((loc.tab || 'Scheda') + ' (copia locale)'); cp.mod = Date.now(); S.chars[cp.id] = normChar(cp); Store.saveChar(S.chars[cp.id], true);
      S.chars[id] = rem; Store.saveChar(rem, true); base0[id] = { sha: rsha, mod: rem.mod || 0 }; res.down++; if (log) log('conf', rem);
    } else {
      const cp = clone(rem); cp.id = uid(); cp.tab = uniqueTab((rem.tab || 'Scheda') + ' (copia cloud)'); cp.mod = Date.now(); S.chars[cp.id] = normChar(cp); Store.saveChar(S.chars[cp.id], true);
      await pushChar(loc);
    }
    res.conf++;
  }
  // 3) libreria: SOLO ADDITIVA. Quello che manca si aggiunge da entrambe le parti, quello che c'è in più non si toglie mai
  //    (un elemento eliminato in un posto torna dall'altro). Se un elemento c'è da entrambe le parti e qui non l'ho toccato, vale la versione più nuova.
  const lp = P('libreria.json'), ls = tree[lp], lb = cl[K('libBase')], lmod = LIBRARY.mod || 0, sig = (o) => JSON.stringify({ c: o.custom || [], o: o.over || {} });
  const putLib = async () => { const s = await be.put(lp, GH.b64(JSON.stringify(LIBRARY, null, 1)), ls, `Libreria (${stamp})`); cl[K('libBase')] = { sha: s, mod: LIBRARY.mod || 0 }; res.up++; };
  if (!ls) await putLib();
  else {
    const lch = !lb || lb.mod !== lmod, rch = !lb || lb.sha !== ls;
    if (lch || rch) {
      const rem = JSON.parse(await be.text(lp, ls)), mg = BK.mergeLib(LIBRARY, rem, !lch);
      if (sig(mg) !== sig(LIBRARY)) { LIBRARY.custom = mg.custom; LIBRARY.over = mg.over; saveLib(true); res.down++; }
      if (sig(mg) !== sig(rem)) await putLib(); else cl[K('libBase')] = { sha: ls, mod: LIBRARY.mod || 0 };
    }
  }
  cl[K('last')] = Date.now(); return res;
}
