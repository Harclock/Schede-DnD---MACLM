'use strict';
/* ====== LOGICA DELL'APPLICAZIONE ====== */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setP = (o, p, v) => { const ks = p.split('.'); let a = o; for (let i = 0; i < ks.length - 1; i++) a = a[ks[i]] ?? (a[ks[i]] = {}); a[ks[ks.length - 1]] = v; };

const S = { app: { tabs: [], active: null, theme: 'light', lang: 'it', zoom: 1, side: true }, chars: {} };
let cur = null, RES = {}, FONTS = [];
const pagesEl = () => $('#pages');
const SYS_FONTS = ['Cambria', 'Georgia', 'Times New Roman', 'Palatino Linotype', 'Book Antiqua', 'Garamond', 'Arial', 'Verdana', 'Calibri', 'Trebuchet MS', 'Courier New', 'Comic Sans MS', 'Segoe Script', 'Impact'];

/* ---------- utilità UI ---------- */
function toast(msg, ms = 2600) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; $('#toasts').appendChild(d);
  setTimeout(() => d.classList.add('out'), ms); setTimeout(() => d.remove(), ms + 400);
}
function modal(title, body, o = {}) {
  const back = document.createElement('div'); back.className = 'modal-back';
  back.innerHTML = `<div class="modal ${o.cls || ''}" role="dialog"><div class="mh"><b>${title}</b><button class="mx" aria-label="x">×</button></div><div class="mb"></div></div>`;
  const mb = $('.mb', back); if (typeof body === 'string') mb.innerHTML = body; else mb.appendChild(body);
  $('#layer').appendChild(back);
  const close = () => { back.remove(); document.removeEventListener('keydown', esc); if (o.onClose) o.onClose(); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  $('.mx', back).onclick = close;
  return { el: back, mb, close };
}
function confirmBox(msg, okLabel, cb) {
  const m = modal(t('Elimina'), `<p class="msg">${msg}</p><div class="btns"><button class="btn" data-x="no">${t('Annulla')}</button><button class="btn danger" data-x="ok">${okLabel}</button></div>`, { cls: 'sm' });
  m.el.addEventListener('click', (e) => { const x = e.target.dataset.x; if (x === 'no') m.close(); if (x === 'ok') { m.close(); cb(); } });
}
let saveT;
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveNow, 350); const s = $('#saved'); if (s) s.textContent = '…'; }
function dirty(key) { track(key); saveSoon(); }
const modalOpen = () => $('#layer').children.length > 0;

/* ---------- annulla / ripeti (per personaggio, solo in memoria) ----------
   Ogni modifica fa una "fotografia" del personaggio; più battute nello stesso campo entro 1,5 s contano come un solo passo. */
const HIST = {};
const snap = (c) => JSON.stringify(c, (k, v) => (k === 'mod' ? undefined : v));   // "mod" (data di modifica per la sincronizzazione) non fa parte dei passi di annulla
const histOf = (c) => HIST[c.id] || (HIST[c.id] = { u: [], r: [], base: snap(c), key: null, t: 0 });
function track(key) {
  if (!cur) return; const h = histOf(cur), now = snap(cur); if (now === h.base) return;
  const tm = Date.now();
  if (!(key && key === h.key && tm - h.t < 1500)) { h.u.push(h.base); if (h.u.length > 300) h.u.shift(); }
  h.r.length = 0; h.base = now; h.key = key || null; h.t = tm; histBtns();
}
function histBtns() {
  const h = cur && HIST[cur.id], u = $('#b-undo'), r = $('#b-redo');
  if (u) u.disabled = !(h && h.u.length); if (r) r.disabled = !(h && h.r.length);
}
function histApply(s) {
  const a = document.activeElement, sel = a && a.dataset && (a.dataset.b ? `[data-b="${a.dataset.b}"]` : a.dataset.calc ? `[data-calc="${a.dataset.calc}"]` : null);
  const o = JSON.parse(s), mod = cur.mod; Object.keys(cur).forEach((k) => delete cur[k]); Object.assign(cur, o); cur.mod = mod; normChar(cur);
  const h = histOf(cur); h.base = snap(cur); h.key = null; h.t = 0;
  hideSug(); closeFx(false); renderPages(); renderTabs(); histBtns(); saveSoon();
  if (sel) { const e = $(sel, pagesEl()); if (e && !e.readOnly) e.focus({ preventScroll: true }); }
}
function undo() { if (!cur || modalOpen()) return; const h = histOf(cur); if (!h.u.length) { toast(t('Niente da annullare')); return; } h.r.push(h.base); histApply(h.u.pop()); }
function redo() { if (!cur || modalOpen()) return; const h = histOf(cur); if (!h.r.length) { toast(t('Niente da ripetere')); return; } h.u.push(h.base); histApply(h.r.pop()); }
function saveNow() { clearTimeout(saveT); if (cur) { Store.saveChar(cur); } Store.saveApp(S.app); const s = $('#saved'); if (s) s.textContent = '✓ ' + t('Salvato'); }

/* ---------- font ---------- */
async function loadFonts(list) {
  FONTS = [];
  for (const f of list || []) {
    try { const ff = new FontFace(f.nome, `url("${f.url}")`); await ff.load(); document.fonts.add(ff); FONTS.push(f.nome); } catch (e) { console.warn('font', f.nome, e); }
  }
  const dl = $('#fontlist'); if (dl) dl.innerHTML = [...FONTS, ...SYS_FONTS].map((n) => `<option value="${esc(n)}">`).join('');
}
function applyStyles() {
  $$('[data-sk]', pagesEl()).forEach((el) => {
    const s = cur.stili[el.dataset.sk] || {};
    el.style.fontFamily = s.ff ? `'${s.ff}', var(--sheetfont)` : '';
    el.style.fontSize = s.fs ? s.fs + 'px' : ''; el.style.fontWeight = s.b ? 'bold' : ''; el.style.fontStyle = s.i ? 'italic' : ''; el.style.color = s.c || '';
    el.style.textDecoration = [s.u && 'underline', s.st && 'line-through'].filter(Boolean).join(' ');
  });
}
let tbEl = null, rtSel = null;
const isRT = (el) => !!(el && el.dataset && el.dataset.rt);
// stile dell'intero campo (usato dai campi di una riga e, nei campi di testo, quando non c'è niente di selezionato)
function styleUpd(el, fn) { if (!el) return; const k = el.dataset.sk; const s = (cur.stili[k] = cur.stili[k] || {}); fn(s); if (!Object.values(s).some((v) => v)) delete cur.stili[k]; applyStyles(); dirty('sk:' + k); }
// selezione corrente del campo: quella viva se il campo è attivo, altrimenti l'ultima ricordata (la barra strumenti può aver tolto il fuoco)
function rtRange(el) {
  const s = getSelection(); if (document.activeElement === el && s.rangeCount && el.contains(s.anchorNode)) rtSel = s.getRangeAt(0).cloneRange();
  return rtSel && el.contains(rtSel.commonAncestorContainer) ? rtSel : null;
}
const rtHasSel = (el) => { const r = rtRange(el); return !!(r && !r.collapsed); };
function rtFocus(el) {
  const r = rtRange(el); if (document.activeElement === el) return;
  el.focus({ preventScroll: true });
  if (r) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
}
// esegue una modifica sulla selezione del campo e la salva (l'evento input aggiorna dati, annulla e salvataggio)
function rtDo(el, fn) { rtFocus(el); fn(); el.dispatchEvent(new Event('input', { bubbles: true })); const s = getSelection(); if (s.rangeCount && el.contains(s.anchorNode)) rtSel = s.getRangeAt(0).cloneRange(); syncTB(); }
const rtCmd = (el, cmd, val, css) => rtDo(el, () => { document.execCommand('styleWithCSS', false, !!css); document.execCommand(cmd, false, val); });
function rtSize(el, px) {
  rtDo(el, () => {
    document.execCommand('styleWithCSS', false, true); document.execCommand('fontSize', false, '7');
    el.querySelectorAll('font[size="7"]').forEach((f) => { const sp = document.createElement('span'); sp.style.fontSize = 'xxx-large'; while (f.firstChild) sp.appendChild(f.firstChild); f.replaceWith(sp); });
    el.querySelectorAll('[style]').forEach((sp) => { if (sp.style.fontSize === 'xxx-large') { sp.style.fontSize = px + 'px'; sp.querySelectorAll('[style]').forEach((c) => { if (c.style.fontSize) c.style.fontSize = ''; }); } });
  });
}
function rtAnchorStyle(el) { const s = getSelection(); let n = rtSel && el.contains(rtSel.startContainer) ? rtSel.startContainer : (s.rangeCount && el.contains(s.anchorNode) ? s.anchorNode : el); if (n.nodeType === 3) n = n.parentElement; return getComputedStyle(n || el); }
// a capo con un vero <br> (se è l'ultima riga ne serve un secondo, altrimenti il campo non mostra la riga vuota)
function rtBreak(el) {
  const s = getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode)) return;
  const r = s.getRangeAt(0); r.deleteContents(); const br = document.createElement('br'); r.insertNode(br); el.normalize();   // normalize toglie i nodi di testo vuoti lasciati dalla divisione
  let n = br; while (n !== el && !n.nextSibling) n = n.parentNode;
  if (n === el) br.after(document.createElement('br'));
  const q = document.createRange(); q.setStartAfter(br); q.collapse(true); s.removeAllRanges(); s.addRange(q);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
// azioni di formattazione (barra e scorciatoie): campo di testo -> sulla porzione selezionata; campo a una riga -> sull'intero campo
const FMT = {
  b: ['bold', 'b'], i: ['italic', 'i'], u: ['underline', 'u'], st: ['strikeThrough', 'st'], sup: ['superscript', null], sub: ['subscript', null],
};
function fmtToggle(el, k) {
  const [cmd, key] = FMT[k];
  if (isRT(el)) rtCmd(el, cmd, null, false);
  else if (key) { styleUpd(el, (s) => { s[key] = !s[key]; }); syncTB(); }
}
function fmtSize(el, delta) {
  if (isRT(el) && rtHasSel(el)) rtSize(el, Math.max(4, Math.min(60, Math.round(parseFloat(rtAnchorStyle(el).fontSize) + delta))));
  else { const cs = parseFloat(getComputedStyle(el).fontSize); styleUpd(el, (s) => { s.fs = Math.max(4, Math.min(60, Math.round(((s.fs || cs) + delta) * 2) / 2)); }); syncTB(); }
}
function fmtClear(el) {
  if (isRT(el) && rtHasSel(el)) rtCmd(el, 'removeFormat');
  else { if (isRT(el)) { el.innerHTML = rtLoad(rtText(getP(cur, el.dataset.b)), R.ctx(cur)); setP(cur, el.dataset.b, rtText(getP(cur, el.dataset.b))); } delete cur.stili[el.dataset.sk]; applyStyles(); dirty(); syncTB(); }
}
function buildFontTB() {
  const tb = $('#fonttb');
  tb.innerHTML = `<input id="tb-font" list="fontlist" placeholder="${t('Font')}" title="${t('Font')}"><input id="tb-size" type="number" min="4" max="60" step="0.5" title="${t('Dimensione')} (Ctrl+Maiusc+. / ,)">
    <button id="tb-b" title="${t('Grassetto')} (Ctrl+B)"><b>B</b></button><button id="tb-i" title="${t('Corsivo')} (Ctrl+I)"><i>I</i></button><button id="tb-u" title="${t('Sottolineato')} (Ctrl+U)"><u>U</u></button><button id="tb-s" title="${t('Barrato')} (Ctrl+Maiusc+X)"><s>S</s></button>
    <input id="tb-c" type="color" title="${t('Colore')}">
    <button id="tb-r" title="${t('Ripristina')} (Ctrl+\\)">↺</button><button id="tb-imp" title="${t('Importa font')}">${t('Importa font')}…</button>`;
  // nei campi di testo font, dimensione e colore agiscono sulla selezione (se non c'è selezione, sull'intero campo)
  const sel = (fn, whole) => (e) => { if (!tbEl) return; if (isRT(tbEl) && rtHasSel(tbEl)) fn(tbEl, e.target.value); else styleUpd(tbEl, (s) => whole(s, e.target.value)); syncTB(); };
  $('#tb-font').onchange = sel((el, v) => { if (v.trim()) rtCmd(el, 'fontName', v.trim(), true); }, (s, v) => { s.ff = v.trim(); });
  $('#tb-size').onchange = sel((el, v) => { const n = parseFloat(v); if (n) rtSize(el, n); }, (s, v) => { s.fs = parseFloat(v) || 0; });
  const colorH = sel((el, v) => rtCmd(el, 'foreColor', v, true), (s, v) => { s.c = v; });
  $('#tb-c').oninput = (e) => { if (tbEl && !isRT(tbEl)) colorH(e); }; $('#tb-c').onchange = colorH;
  $('#tb-b').onclick = () => tbEl && fmtToggle(tbEl, 'b'); $('#tb-i').onclick = () => tbEl && fmtToggle(tbEl, 'i');
  $('#tb-u').onclick = () => tbEl && fmtToggle(tbEl, 'u'); $('#tb-s').onclick = () => tbEl && fmtToggle(tbEl, 'st');
  $('#tb-r').onclick = () => tbEl && fmtClear(tbEl);
  $('#tb-imp').onclick = () => importFontDialog((name) => { if (!tbEl) return; if (isRT(tbEl) && rtHasSel(tbEl)) rtCmd(tbEl, 'fontName', name, true); else styleUpd(tbEl, (s) => { s.ff = name; }); syncTB(); });
  tb.addEventListener('mousedown', (e) => { if (!/INPUT|SELECT/.test(e.target.tagName)) e.preventDefault(); });
}
function syncTB() {
  if (!tbEl) return; const s = cur.stili[tbEl.dataset.sk] || {}, rt = isRT(tbEl); const cs = rt ? rtAnchorStyle(tbEl) : getComputedStyle(tbEl);
  const act = document.activeElement; if (act && act.id === 'tb-font' || act && act.id === 'tb-size') { /* non si sovrascrive ciò che si sta scrivendo */ } else {
    $('#tb-font').value = rt && rtHasSel(tbEl) ? '' : (s.ff || ''); $('#tb-size').value = rt && rtHasSel(tbEl) ? '' : (s.fs || '');
  }
  $('#tb-font').placeholder = (cs.fontFamily.split(',')[0] || '').replace(/['"]/g, ''); $('#tb-size').placeholder = parseFloat(cs.fontSize) || '';
  const st = (cmd) => { try { return document.queryCommandState(cmd); } catch { return false; } };
  const on = rt && document.activeElement === tbEl ? { b: st('bold'), i: st('italic'), u: st('underline'), st: st('strikeThrough') } : { b: !!s.b, i: !!s.i, u: !!s.u, st: !!s.st };
  $('#tb-b').classList.toggle('on', !!on.b); $('#tb-i').classList.toggle('on', !!on.i); $('#tb-u').classList.toggle('on', !!on.u); $('#tb-s').classList.toggle('on', !!on.st);
  $('#tb-c').value = s.c || '#111111';
}
function showTB(el) {
  tbEl = el; const tb = $('#fonttb'); tb.classList.add('show'); syncTB();
  const r = el.getBoundingClientRect(), w = tb.offsetWidth, h = tb.offsetHeight;
  let top = r.top - h - 6; if (top < 70) top = r.bottom + 6;
  tb.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; tb.style.top = top + 'px';
}
function hideTB() { const e = tbEl; tbEl = null; $('#fonttb').classList.remove('show'); if (isRT(e) && e.isConnected && document.activeElement !== e) rtRender(e); }
// mostra il contenuto del campo di testo (con le formule calcolate)
function rtRender(el) { const h = rtLoad(getP(cur, el.dataset.b) ?? '', R.ctx(cur)); if (el._h === h && el.innerHTML) return; const st = el.scrollTop; el.innerHTML = h; el._h = h; el.scrollTop = st; }
function importFontDialog(cb) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.ttf,.otf,.woff,.woff2'; i.multiple = true;
  i.onchange = async () => {
    let last = null; for (const f of i.files) { const list = await Store.addFont(f); await loadFonts(list); last = f.name.replace(/\.[^.]+$/, ''); }
    if (last) { toast(t('Importa font') + ': ' + last); if (cb) cb(last); }
  };
  i.click();
}

/* ---------- rendering ---------- */
function applyTheme() { document.documentElement.dataset.theme = S.app.theme; document.documentElement.dataset.resinv = S.app.resinv === false ? '0' : '1'; document.documentElement.lang = S.app.lang; LANG = S.app.lang; }
function setZoom(z) { z = Math.max(0.3, Math.min(3, z)); S.app.zoom = z; pagesEl().style.zoom = z; $('#zl').textContent = Math.round(z * 100) + '%'; dirty(); }
// telefono/tablet in verticale: pannelli e condizioni a cassetto, zoom a pizzico (vedi mobile.js)
const detectMob = () => matchMedia('(max-width: 900px)').matches || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820 && innerWidth < 1000);
document.documentElement.classList.toggle('mob', detectMob()); document.documentElement.classList.toggle('web', !window.api);
const isMob = () => document.documentElement.classList.contains('mob');
const sideOpen = () => (isMob() ? S.app.sideM === true : S.app.side !== false);
function fitZoom() { const w = $('#scroll').clientWidth - (isMob() ? 12 : 36); S.app.fit = true; setZoom(w / 794); }

// reset = true: le liste scorrevoli tornano in cima (cambio scheda, PDF); altrimenti ogni lista conserva la sua posizione
function renderPages(reset) {
  const sc = $('#scroll'), top = sc.scrollTop, st = {};
  $$('.scl', pagesEl()).forEach((s) => (st[s.dataset.scl] = s.scrollTop));
  pagesEl().innerHTML = pagesHTML(cur, RES);
  bindValues(); setupImg(); applyStyles(); refresh(); renderPageNav();
  if (!reset) $$('.scl', pagesEl()).forEach((s) => { if (st[s.dataset.scl]) s.scrollTop = st[s.dataset.scl]; });
  sc.scrollTop = top;
}
function bindValues() {
  $$('[data-b]', pagesEl()).forEach((el) => { if (el.dataset.rt) { el._h = null; rtRender(el); } else if (el.tagName !== 'SELECT' || el.options.length) el.value = getP(cur, el.dataset.b) ?? ''; });
}
function renderPageNav() {
  $('#pnav').innerHTML = $$('.page:not(.pp)', pagesEl()).map((p) => `<button data-go="${p.dataset.pg}">${t(p.dataset.label)}</button>`).join('');
}
function refresh(skip) {
  const c = cur; if (!c) return;
  $$('[data-calc]', pagesEl()).forEach((el) => {
    if (el === skip) return; const key = el.dataset.calc, ov = R.ov(c, key), fx = !!el.dataset.fx;
    el.classList.toggle('auto', ov === undefined); el.classList.toggle('err', fx && R.fxBad(c, key));
    const v = ov === undefined ? R.calc(c, key) : fx ? R.shown(c, key) : ov;
    if (fx || document.activeElement !== el) el.value = v;
    if (fx) { const f = ov !== undefined ? ov : R.formula(c, key); el.title = (f ? `${t('Formula')}: ${f} — ` : '') + t('clic per modificare'); }
  });
  $$('[data-rt]', pagesEl()).forEach((el) => { if (document.activeElement !== el) rtRender(el); });
  const fctx = R.ctx(c);   // testi con formule {des + comp}: il campo mostra il risultato, in modifica mostra la formula
  $$('input[data-b], textarea[data-b]', pagesEl()).forEach((el) => {
    if (el.type === 'checkbox' || el === document.activeElement) return; const raw = getP(c, el.dataset.b); if (typeof raw !== 'string' || raw.indexOf('{') < 0) { if (el._fx) { el._fx = false; el.value = raw ?? ''; } return; }
    const d = fxText(raw, fctx); el._fx = d !== raw; if (el.value !== d) el.value = d; el.title = el._fx ? raw : '';
  });
  $$('[data-mod]', pagesEl()).forEach((el) => (el.textContent = sgn(R.mod(c, el.dataset.mod))));
  const cl0 = c.classi[0], others = c.classi.slice(1);
  const fills = { cs: (cl0.nome || '') + (cl0.sub ? ' (' + cl0.sub + ')' : ''), classe: cl0.nome || '', sub: cl0.sub || '', liv: R.liv(c), multi: others.map((k) => `${k.nome} ${k.lv}`).join(', '), peso: `${t('Peso')}: ${fmtM(R.weight(c))} kg` };
  $$('[data-fill]', pagesEl()).forEach((el) => { const v = fills[el.dataset.fill]; if ('value' in el) el.value = v; else el.textContent = v; });
  $$('[data-tog]', pagesEl()).forEach((el) => el.classList.toggle('on', !!getP(c, el.dataset.tog)));
  $$('[data-cyc]', pagesEl()).forEach((el) => { const v = Math.min(2, +getP(c, el.dataset.cyc) || 0); el.className = 'pc s' + v; });
  $$('[data-cond]', pagesEl()).forEach((el) => { const v = c.cond[el.dataset.cond]; el.className = 'pc' + (v ? ' s1' : ''); el.dataset.lv = typeof v === 'number' && v > 1 ? v : ''; });
  for (let l = 1; l <= 9; l++) {
    const box = $('#sl' + l, pagesEl()); if (!box) continue;
    const n = R.slotTotal(c, l), p = R.pattoAt(c, l), tot = n + p, s = Math.min(n, $n(c.spesi[l])), sp = Math.min(p, c.spesiP || 0);
    const sz = tot > 4 ? Math.max(8, 66 / tot) : 11.5; let h = '';
    for (let i = 0; i < n; i++) h += `<i class="st${i < s ? ' on' : ''}" data-slot="${l}:${i}:n" style="width:${sz}px;height:${sz}px">${STAR}</i>`;
    for (let i = 0; i < p; i++) h += `<i class="st pact${i < sp ? ' on' : ''}" data-slot="${l}:${i}:p" title="Patto" style="width:${sz}px;height:${sz}px">${STAR}</i>`;
    box.innerHTML = h;
  }
  const sel = $('select[data-b="opt.inc_ab"]', pagesEl());
  if (sel && document.activeElement !== sel) {
    const auto = (() => { const o = { ...c.opt, inc_ab: 'auto' }; const a = R.incAb({ ...c, opt: o }); return a ? ABIL_SHORT[a] : '—'; })();
    sel.innerHTML = `<option value="auto">Auto: ${t(auto)}</option>` + ABIL.map((a) => `<option value="${a}">${t(ABIL_N[a].charAt(0) + ABIL_N[a].slice(1).toLowerCase())}</option>`).join('');
    sel.value = c.opt.inc_ab || 'auto';
  }
  $$('select.ts', pagesEl()).forEach((el) => el.classList.toggle('on', !!el.value));
  const sv = R.speedEff(c), sb = R.speedBase(c);
  $$('[data-badge="vel"]', pagesEl()).forEach((el) => { el.textContent = Number.isFinite(sv) && sv !== sb ? '→ ' + fmtM(sv) : ''; });
  $$('textarea[data-sugnote]', pagesEl()).forEach((el) => { const it = libGet(cur.inc[+el.dataset.sugnote].lib); el.placeholder = it ? fxText(it.descrizione || '', R.ctx(cur)).slice(0, 220) : ''; });
  const p4 = $('[data-pg="4"]', pagesEl()); if (p4 && p4.dataset.sig !== JSON.stringify(R.pg4(c))) { p4.dataset.sig = JSON.stringify(R.pg4(c)); p4.innerHTML = pg4(c); }
  renderCondBar(); renderSide();
}

/* ---------- barra delle condizioni (sempre visibile) ---------- */
function renderCondBar() {
  const c = cur, bar = $('#condbar'); if (!c || !bar) return;
  const act = CONDITIONS.filter(([id]) => c.cond[id]);
  const tmp = $n(c.t.pf_temp), sv = R.speedEff(c), sb = R.speedBase(c);
  let h = `<button class="chip hp" data-act="hp" title="${t('Danni / Cure')}">${t('PF')} <b>${R.hpCur(c)}</b>/${R.hpMax(c)}${tmp ? ` <i>+${tmp}</i>` : ''} ±</button>`;
  h += `<span class="cbl">${t('Condizioni')}:</span>`;
  h += act.length ? act.map(([id, n, d]) => `<span class="chip cond" title="${esc(d.replace(/<br>/g, ' · '))}"><b>${t(n)}</b>${id === 'indebolito' ? ` ${R.exh(c)} <button data-exh="-1">−</button><button data-exh="1">+</button>` : ''}<button data-condoff="${id}" title="${t('Rimuovi')}">×</button></span>`).join('')
    : `<span class="none">${t('Nessuna condizione attiva')}</span>`;
  if (R.pen(c)) h += `<span class="chip warn">d20 −${R.pen(c)}</span>`;
  if (Number.isFinite(sv) && sv !== sb) h += `<span class="chip warn">${t('VELOCITÀ')} ${fmtM(sv)} m</span>`;
  h += `<button class="chip add" data-act="conds">＋ ${t('Condizioni')}</button>`;
  setHTML(bar, h);
}
const setHTML = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
/* ---------- pannello laterale: condizioni attive con descrizione ---------- */
function renderSide() {
  const c = cur, el = $('#side'); if (!c || !el) return;
  const open = sideOpen(); el.classList.toggle('closed', !open); const b = $('#b-side'); if (b) b.classList.toggle('on', open);
  if (!open) return;
  const act = CONDITIONS.filter(([id]) => c.cond[id]), pen = R.pen(c), sv = R.speedEff(c), sb = R.speedBase(c);
  let h = `<div class="sh"><span>${t('Condizioni attive')}${act.length ? ` (${act.length})` : ''}</span><button data-act="side" title="${t('Chiudi')}">×</button></div>`;
  const eff = [];
  if (pen) eff.push(`d20 −${pen}`, `${t('CD incantesimi')} −${pen}`);
  if (Number.isFinite(sv) && sv !== sb) eff.push(`${t('VELOCITÀ')} ${fmtM(sv)} m`);
  if (eff.length) h += `<div class="seff">${eff.map((x) => `<span class="chip warn">${x}</span>`).join('')}</div>`;
  if (!act.length) h += `<p class="sempty">${t('Nessuna condizione attiva')}.<br>${t('Attivane una dal pulsante qui sotto o dalla lista nella pagina Background.')}</p>`;
  act.forEach(([id, n, d]) => {
    h += `<div class="sc"><div class="sn"><span>${t(n)}${id === 'indebolito' ? ` · ${t('Livello')} ${R.exh(c)} <button data-exh="-1" title="−1">−</button><button data-exh="1" title="+1">+</button>` : ''}</span><button data-condoff="${id}" title="${t('Rimuovi')}">×</button></div><div class="sd">${d}</div></div>`;
  });
  h += `<button class="chip add" data-act="conds">＋ ${t('Condizioni')}</button>`;
  setHTML(el, h);
}
function toggleCond(id) {
  if (cur.cond[id]) delete cur.cond[id]; else cur.cond[id] = id === 'indebolito' ? 1 : true;
  dirty(); refresh();
}
function setExh(n) { n = Math.max(0, Math.min(6, n)); if (n === 0) delete cur.cond.indebolito; else cur.cond.indebolito = n; dirty(); refresh(); }
function openConds() {
  const draw = () => CONDITIONS.map(([id, n, d]) => `<label class="crow2"><input type="checkbox" data-c="${id}" ${cur.cond[id] ? 'checked' : ''}><b>${t(n)}</b><span>${d}</span>${id === 'indebolito' && cur.cond[id] ? `<span class="exh">${t('Livello')}: <button data-exh="-1">−</button> <b>${R.exh(cur)}</b> <button data-exh="1">+</button></span>` : ''}</label>`).join('');
  const m = modal(t('Condizioni'), `<div class="clist2">${draw()}</div>`, { cls: 'wide' });
  m.el.addEventListener('change', (e) => { if (e.target.dataset.c) { toggleCond(e.target.dataset.c); $('.clist2', m.el).innerHTML = draw(); } });
  m.el.addEventListener('click', (e) => { const x = e.target.dataset.exh; if (x) { e.preventDefault(); setExh(R.exh(cur) + +x); $('.clist2', m.el).innerHTML = draw(); } });
}

/* ---------- schede (tab) ---------- */
function charLabel(c) { return c.tab || c.t.nome || t('Senza nome'); }
// nome scheda libero (le linguette si distinguono anche per il numero)
function uniqueTab(base, except) { const used = new Set(Object.values(S.chars).filter((c) => c.id !== except).map((c) => (c.tab || '').toLowerCase())); let n = 1, nm = base; while (used.has(nm.toLowerCase())) nm = base + ' ' + ++n; return nm; }
function renderTabs() {
  const tabs = $('#tabs');
  tabs.innerHTML = S.app.tabs.map((id) => { const c = S.chars[id]; return `<div class="tab${id === S.app.active ? ' active' : ''}" draggable="true" data-id="${id}"><span class="tn">${esc(charLabel(c))}</span><button class="tx" data-closetab="${id}" title="${t('Chiudi')}">×</button></div>`; }).join('');
}
function switchTo(id) {
  if (cur) saveNow();
  if (!S.app.tabs.includes(id)) S.app.tabs.push(id);
  S.app.active = id; cur = S.chars[id];
  const h = histOf(cur), now = snap(cur); if (h.base !== now) { h.u = []; h.r = []; h.base = now; h.key = null; }   // modificato fuori dall'app: la cronologia riparte
  closeFx(false); hideSug(); renderTabs(); renderPages(true); Store.saveApp(S.app); histBtns();
  setZoom(S.app.zoom); $('#scroll').scrollTop = 0;
}
function newCharacter() { const c = newChar(uniqueTab(t('Nuovo personaggio'))); S.chars[c.id] = c; Store.saveChar(c); switchTo(c.id); }
function duplicateChar(id) {
  const c = clone(S.chars[id]); c.id = uid(); c.tab = uniqueTab(charLabel(S.chars[id]) + ' (' + t('copia') + ')');
  S.chars[c.id] = c; const i = S.app.tabs.indexOf(id); S.app.tabs.splice(i + 1, 0, c.id); Store.saveChar(c); switchTo(c.id);
}
function closeTab(id) {
  if (S.app.tabs.length <= 1) { toast(t('Chiudi') + ': min. 1'); return; }
  const i = S.app.tabs.indexOf(id); S.app.tabs.splice(i, 1);
  if (S.app.active === id) switchTo(S.app.tabs[Math.max(0, i - 1)]); else { renderTabs(); Store.saveApp(S.app); }
}
function deleteChar(id) {
  confirmBox(`${t('Elimina')} «${esc(charLabel(S.chars[id]))}»? `, t('Elimina'), () => {
    { const cl = S.app.cloud;   // al prossimo sync viene tolta anche dalle destinazioni (GitHub / cartella) in cui era già stata caricata
      if (cl && cl.base && cl.base[id]) (cl.tomb = cl.tomb || []).push(id);
      if (cl && cl.fBase && cl.fBase[id]) (cl.fTomb = cl.fTomb || []).push(id); }
    Store.delChar(id); delete S.chars[id]; delete HIST[id]; S.app.tabs = S.app.tabs.filter((x) => x !== id);
    if (!Object.keys(S.chars).length) { const c = newChar(t('Nuovo personaggio')); S.chars[c.id] = c; Store.saveChar(c); }
    if (!S.app.tabs.length) S.app.tabs = [Object.keys(S.chars)[0]];
    if (S.app.active === id || !S.chars[S.app.active]) { cur = null; switchTo(S.app.tabs[0]); } else renderTabs();
    Store.saveApp(S.app);
  });
}
function renameTab(id) {
  const tab = $(`.tab[data-id="${id}"] .tn`); if (!tab) return; const c = S.chars[id];
  const i = document.createElement('input'); i.className = 'tabedit'; i.value = c.tab || ''; tab.replaceWith(i); i.focus(); i.select();
  const done = () => { const v = i.value.trim(); if (v && v !== c.tab) { if (c === cur) track('tab'); c.tab = uniqueTab(v, c.id); Store.saveChar(c); } renderTabs(); if (c === cur) { track('tab'); saveSoon(); } };
  i.onblur = done; i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); if (e.key === 'Escape') { i.value = c.tab || ''; i.onblur = null; renderTabs(); } };
}
function tabMenu(id, x, y) {
  const m = $('#ctx'); m.innerHTML = `<button data-m="ren">${t('Rinomina')}</button><button data-m="dup">${t('Duplica')}</button><button data-m="cls">${t('Chiudi')}</button><button data-m="exp">${t('Esporta personaggio')}</button><button data-m="del" class="danger">${t('Elimina…')}</button>`;
  m.style.left = x + 'px'; m.style.top = y + 'px'; m.classList.add('show');
  m.onclick = (e) => { const a = e.target.dataset.m; m.classList.remove('show'); if (a === 'ren') renameTab(id); if (a === 'dup') duplicateChar(id); if (a === 'cls') closeTab(id); if (a === 'del') deleteChar(id); if (a === 'exp') exportChar(id); };
}
async function exportChar(id) { const c = S.chars[id]; if (c === cur) saveNow(); await Store.saveText(charLabel(c).replace(/[\\/:*?"<>|]+/g, '_') + '.json', await BK.exportOne(c)); toast(t('Esporta personaggio') + ' ✓'); }
async function importChar() { const txt = await Store.openText(); if (txt) importFlow(txt); }
function openAll() {
  const draw = () => Object.values(S.chars).map((c) => `<div class="lrow"><b>${esc(charLabel(c))}</b><span>${esc(c.classi.map((k) => `${k.nome} ${k.lv}`).join(' / '))}</span><button class="btn" data-o="${c.id}">${t('Apri')}</button><button class="btn danger" data-d="${c.id}">${t('Elimina')}</button></div>`).join('');
  const m = modal(t('Tutti i personaggi'), `<div id="allist">${draw()}</div><div class="btns"><button class="btn" data-imp="1">${t('Importa personaggio')}</button></div>`);
  m.el.addEventListener('click', (e) => {
    const d = e.target.dataset; if (d.o) { m.close(); switchTo(d.o); } if (d.imp) { m.close(); importChar(); }
    if (d.d) { m.close(); deleteChar(d.d); }
  });
}

/* ---------- classi ---------- */
function openClassi() {
  const draw = () => `<table class="ctable"><tr><th>${t('CLASSE')}</th><th>${t('Nome')}</th><th>${t('Sottoclasse')}</th><th>${t('Livello')}</th><th>${t('Dado vita')}</th><th>${t('Tipo di incantatore')}</th><th></th></tr>` +
    cur.classi.map((k, i) => `<tr data-i="${i}"><td><select data-f="cls">${Object.entries(CLASSES).map(([id, v]) => `<option value="${id}" ${k.cls === id ? 'selected' : ''}>${v.n}</option>`).join('')}<option value="custom" ${k.cls === 'custom' ? 'selected' : ''}>…</option></select></td>
      <td><input data-f="nome" value="${esc(k.nome)}"></td><td><input data-f="sub" value="${esc(k.sub)}"></td><td><input data-f="lv" type="number" min="1" max="20" value="${k.lv}" style="width:52px"></td>
      <td><select data-f="dv">${[6, 8, 10, 12].map((d) => `<option ${R.classInfo(k).dv === d ? 'selected' : ''} value="${d}">d${d}</option>`).join('')}</select></td>
      <td><select data-f="lancio">${Object.entries(LANCIO_N).map(([id, n]) => `<option value="${id}" ${R.classInfo(k).lancio === id ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
      <td>${cur.classi.length > 1 ? `<button class="btn danger" data-rm="${i}">×</button>` : ''}</td></tr>`).join('') + '</table>' +
    `<div class="btns"><button class="btn" data-add="1">＋ ${t('Aggiungi classe')}</button></div>
     <p class="hint">${t('LIVELLO')}: <b>${R.liv(cur)}</b> · ${t('BONUS COMPETENZA')}: <b>${sgn(R.prof(cur))}</b> · ${t('DADI')}: <b>${R.hitDiceText(cur)}</b> · Slot: ${R.slots(cur).casterLv ? 'liv. incantatore ' + R.slots(cur).casterLv : '—'}${R.slots(cur).pattoLv ? ' · Patto: ' + R.slots(cur).patto.n + '× liv.' + R.slots(cur).patto.lv : ''}</p>`;
  const m = modal(t('Classi'), `<div id="cbody">${draw()}</div>`, { cls: 'wide', onClose: () => { renderPages(); dirty(); } });
  const redraw = () => { $('#cbody', m.el).innerHTML = draw(); refresh(); dirty(); };
  m.el.addEventListener('change', (e) => {
    const tr = e.target.closest('tr[data-i]'); if (!tr) return; const k = cur.classi[+tr.dataset.i], f = e.target.dataset.f, v = e.target.value;
    if (f === 'cls') { k.cls = v; if (CLASSES[v]) { k.nome = CLASSES[v].n; k.dv = CLASSES[v].dv; k.lancio = CLASSES[v].lancio; delete k.ab; } }
    else if (f === 'lv') k.lv = Math.max(1, Math.min(20, +v || 1)); else if (f === 'dv') k.dv = +v; else k[f] = v;
    redraw();
  });
  m.el.addEventListener('click', (e) => {
    if (e.target.dataset.add) { cur.classi.push({ cls: 'custom', nome: 'Classe', sub: '', lv: 1, dv: 8, lancio: 'none' }); redraw(); }
    if (e.target.dataset.rm !== undefined) { cur.classi.splice(+e.target.dataset.rm, 1); redraw(); }
  });
}

/* ---------- PF: danni / cure / resistenze ---------- */
function openHP() {
  const RES_N = { n: t('Normale'), res: t('Resistenza'), vul: t('Vulnerabilità'), imm: t('Immunità') };
  const draw = () => `<div class="hpd"><div class="hpnow">${t('PF')} <b id="hpc">${R.hpCur(cur)}</b> / ${R.hpMax(cur)}${$n(cur.t.pf_temp) ? ` <i>(+${cur.t.pf_temp} temp)</i>` : ''}</div>
    <div class="hprow"><input id="hpa" type="number" min="0" placeholder="${t('Quantità')}" autofocus><select id="hpt">${DAMAGE_TYPES.map((d) => `<option>${d}</option>`).join('')}</select></div>
    <div class="btns"><button class="btn danger" data-hp="dmg">${t('Danno')}</button><button class="btn ok" data-hp="heal">${t('Cura')}</button><button class="btn" data-hp="temp">${t('PF temporanei')}</button></div>
    <div class="quick">${[1, 5, 10].map((n) => `<button class="btn danger" data-q="-${n}">−${n}</button>`).join('')}${[1, 5, 10].map((n) => `<button class="btn ok" data-q="${n}">+${n}</button>`).join('')}</div>
    <div id="hplog" class="hplog"></div>
    <details><summary>${t('Resistenze e vulnerabilità')}</summary><div class="resgrid">${DAMAGE_TYPES.map((d) => `<button class="rb r-${cur.res[d] || 'n'}" data-r="${d}">${d}<small>${RES_N[cur.res[d] || 'n']}</small></button>`).join('')}</div></details></div>`;
  const m = modal(t('Danni / Cure'), draw(), { cls: 'sm', onClose: () => refresh() });
  const log = (s) => { $('#hplog', m.el).innerHTML = s; $('#hpc', m.el).textContent = R.hpCur(cur); dirty(); refresh(); };
  m.el.addEventListener('click', (e) => {
    const d = e.target.closest('[data-hp],[data-q],[data-r]'); if (!d) return; const amt = $n($('#hpa', m.el).value), type = $('#hpt', m.el).value;
    if (d.dataset.r) { const s = cur.res[d.dataset.r] || 'n', nx = { n: 'res', res: 'vul', vul: 'imm', imm: 'n' }[s]; if (nx === 'n') delete cur.res[d.dataset.r]; else cur.res[d.dataset.r] = nx; dirty(); const op = m.el.querySelector('details').open; $('.mb', m.el).innerHTML = draw(); m.el.querySelector('details').open = op; return; }
    let a = amt, kind = d.dataset.hp;
    if (d.dataset.q) { a = Math.abs(+d.dataset.q); kind = +d.dataset.q < 0 ? 'dmg' : 'heal'; }
    if (!(a > 0)) { $('#hpa', m.el).focus(); return; }
    if (kind === 'dmg') {
      const r = R.applyDamage(cur, a, type);
      log(`${type}: ${a}${r.how ? ` → ${r.subiti} (${r.how})` : ''}. ${r.temp ? `PF temp −${r.temp}. ` : ''}PF −${r.pf}.${r.morto ? ' <b class="bad">Morte istantanea (danni ≥ PF massimi)!</b>' : r.zero ? ' <b class="bad">0 PF: tiri salvezza contro la morte.</b>' : ''}`);
    } else if (kind === 'heal') { const g = R.heal(cur, a); log(`+${g} PF.`); }
    else { R.tempHp(cur, a); log(`PF temporanei: ${cur.t.pf_temp}.`); bindValues(); }
    $('#hpa', m.el).value = '';
    if (kind !== 'temp') bindValues();
  });
}

/* ---------- riposi ---------- */
function openShortRest() {
  const draw = () => {
    const max = R.val(cur, 'dv_max'), sp = $n(cur.t.dv_spesi), av = Math.max(0, max - sp), dice = [...new Set(cur.classi.map((k) => R.classInfo(k).dv))].sort((a, b) => b - a);
    const patto = cur.classi.some((k) => R.classInfo(k).lancio === 'patto'), mago = cur.classi.some((k) => k.cls === 'mago');
    return `<p>${t('PF')}: <b>${R.hpCur(cur)}</b>/${R.hpMax(cur)} · ${t('DADI')}: <b>${av}</b> / ${max} (${R.hitDiceText(cur)})</p>
      <div class="btns">${dice.map((d) => `<button class="btn" data-roll="${d}" ${av <= 0 ? 'disabled' : ''}>${t('Spendi')} d${d} (+${sgn(R.mod(cur, 'cos'))})</button>`).join('')}</div>
      <div id="rlog" class="hplog"></div>
      ${patto ? `<p class="hint">${t('Slot del Patto')}: ✓ recuperati alla fine del riposo breve.</p>` : ''}
      ${mago ? '<p class="hint">Mago – Recupero Arcano: durante un riposo breve puoi recuperare (una volta al giorno) slot per un totale di livelli ≤ metà livello da Mago (arr. per eccesso), nessuno di livello 6+. Spunta a mano gli slot che recuperi nella tabella.</p>' : ''}
      <div class="btns"><button class="btn ok" data-end="1">${t('Concludi riposo breve')}</button></div>`;
  };
  const m = modal(t('Riposo breve'), draw(), { cls: 'sm' });
  m.el.addEventListener('click', (e) => {
    const d = e.target.dataset;
    if (d.roll) {
      const roll = 1 + Math.floor(Math.random() * +d.roll), mod = R.mod(cur, 'cos'), g = Math.max(0, roll + mod);
      cur.t.dv_spesi = String($n(cur.t.dv_spesi) + 1); const healed = R.heal(cur, g); dirty(); bindValues(); refresh();
      const keep = $('#rlog', m.el).innerHTML; $('.mb', m.el).innerHTML = draw(); $('#rlog', m.el).innerHTML = keep + `d${d.roll}: ${roll}${mod ? sgn(mod) : ''} → +${healed} PF<br>`;
    }
    if (d.end) { R.shortRest(cur); dirty(); refresh(); m.close(); toast(t('Riposo breve') + ' ✓'); }
  });
}
function openLongRest() {
  const rec = Math.max(1, Math.floor(R.val(cur, 'dv_max') / 2));
  const m = modal(t('Riposo lungo'), `<ul class="rest"><li>PF → ${R.hpMax(cur)} (PF temporanei azzerati)</li><li>Slot incantesimo (e Patto) recuperati</li><li>${t('DADI')}: +${rec} (metà del totale, minimo 1)</li><li>Tiri contro la morte azzerati</li>${R.exh(cur) ? `<li>${t('INDEBOLITO')}: −1 livello</li>` : ''}</ul>
    <div class="btns"><button class="btn" data-x="no">${t('Annulla')}</button><button class="btn ok" data-x="ok">${t('Riposo lungo')}</button></div>`, { cls: 'sm' });
  m.el.addEventListener('click', (e) => { const x = e.target.dataset.x; if (x === 'no') m.close(); if (x === 'ok') { R.longRest(cur); dirty(); bindValues(); refresh(); m.close(); toast(t('Riposo lungo') + ' ✓'); } });
}

/* ---------- opzioni personaggio ---------- */
function openOpz() {
  const m = modal(t('Opzioni'), `<div class="form"><label>${t('CLASSE ARMATURA')} (senza armatura equipaggiata)<select id="o-ca"><option value="standard">10 + DES</option><option value="barbaro">10 + DES + COS (Barbaro)</option><option value="monaco">10 + DES + SAG (Monaco)</option><option value="mago">13 + DES (Armatura magica)</option></select></label>
    <label>Bonus alla CA (scudi magici, anelli…)<input id="o-cab" type="number" value="${esc(cur.opt.ca_bonus)}"></label>
    <p class="hint">Armature e scudi si equipaggiano spuntando la stellina accanto all'oggetto nell'inventario (pagina Incantesimi). I valori automatici sono in <span class="autoex">blu</span>: scrivendo un numero in un campo lo sovrascrivi, svuotandolo torna automatico.</p></div>`, { cls: 'sm', onClose: refresh });
  $('#o-ca', m.el).value = cur.opt.ca_mode || 'standard';
  m.el.addEventListener('change', (e) => { if (e.target.id === 'o-ca') cur.opt.ca_mode = e.target.value; if (e.target.id === 'o-cab') cur.opt.ca_bonus = e.target.value; dirty(); refresh(); });
}

/* ---------- libreria condivisa ---------- */
const LIB_KINDS = [['arma', 'Armi'], ['armatura', 'Armature'], ['oggetto', 'Oggetti'], ['incantesimo', 'Incantesimi']];
const FORMS = {
  arma: [['nome', 'Nome', 'text'], ['dado', 'Dado di danno (es. 1d8)', 'text'], ['tipoDanno', 'Tipo di danno', 'dmg'], ['cat', 'Categoria', 'text'], ['dist', 'Arma a distanza', 'bool'], ['prop', 'Proprietà', 'text'], ['bonus', 'Bonus magico (+N)', 'number'], ['peso', 'Peso (kg)', 'number'], ['descrizione', 'Descrizione', 'area']],
  armatura: [['nome', 'Nome', 'text'], ['ca', 'CA base (scudo: bonus)', 'number'], ['arm', 'Tipo', 'armsel'], ['cabonus', 'Bonus magico alla CA (+N)', 'number'], ['forzaMin', 'Forza minima', 'number'], ['furtSvant', 'Svantaggio a Furtività', 'bool'], ['peso', 'Peso (kg)', 'number'], ['descrizione', 'Descrizione', 'area']],
  oggetto: [['nome', 'Nome', 'text'], ['peso', 'Peso (kg)', 'number'], ['cabonus', 'Bonus alla CA se equipaggiato (+N)', 'number'], ['descrizione', 'Descrizione', 'area']],
  incantesimo: [['nome', 'Nome', 'text'], ['livello', 'Livello (0 = trucchetto)', 'number'], ['scuola', 'Scuola', 'text'], ['tempo', 'Tempo di lancio', 'text'], ['gittata', 'Gittata', 'text'], ['durata', 'Durata', 'text'], ['v', 'Verbale (V)', 'bool'], ['s', 'Somatica (S)', 'bool'], ['m', 'Materiale (M)', 'bool'], ['mat', 'Componenti materiali (testo)', 'text'], ['ts', 'Tiro salvezza del bersaglio', 'tssel'], ['conc', 'Concentrazione', 'bool'], ['rituale', 'Rituale', 'bool'], ['danni', 'Danni (es. 1d10 fuoco)', 'text'], ['attacco', 'Usa tiro per colpire', 'bool'], ['descrizione', 'Descrizione', 'area']],
};
function saveLib(keepMod) { if (!keepMod) LIBRARY.mod = Date.now(); Store.saveLib(LIBRARY); }
function itemSummary(it) {
  if (it.tipo === 'arma') return `${it.dado} ${it.tipoDanno}${it.prop ? ' · ' + it.prop : ''}`;
  if (it.tipo === 'armatura') return it.arm === 'scudo' ? `Scudo +${it.ca}` : `CA ${it.ca}${it.arm === 'media' ? ' + DES (max 2)' : it.arm === 'leggera' ? ' + DES' : ''} · ${it.arm}`;
  if (it.tipo === 'incantesimo') return [`Liv. ${it.livello ?? '?'} ${it.scuola || ''}`.trim(), it.gittata, it.durata, it.ts ? 'TS ' + String(it.ts).toUpperCase() : ''].filter(Boolean).join(' · ');
  return it.peso ? it.peso + ' kg' : '';
}
function showItem(it, after) {
  if (!it) return;
  const rows = FORMS[it.tipo].filter(([k]) => k !== 'descrizione' && k !== 'nome' && it[k] !== undefined && it[k] !== '' && it[k] !== false).map(([k, l]) => `<tr><td>${t(l)}</td><td>${it[k] === true ? '✓' : esc(it[k])}</td></tr>`).join('');
  const m = modal(esc(it.nome), `<table class="kv">${rows}</table><div class="desc">${rtShow(it.descrizione || '', R.ctx(cur)) || '<i>—</i>'}</div><div class="btns"><button class="btn" data-e="1">${t('Modifica')}</button></div>`, { cls: 'sm' });
  m.el.addEventListener('click', (e) => { if (e.target.dataset.e) { m.close(); itemForm(it.tipo, it, after, {}, true); } });
}
function itemForm(kind, it, after, preset = {}, edit = false) {
  // nuovo | modifica di un oggetto personale | modifica di un oggetto di base (si salva come variante con lo stesso id) | duplicato di un oggetto di base
  const isBase = !!(it && it.base), editBase = isBase && edit, old = it && (!isBase || edit) ? { ...it } : null;
  const o = !it ? { tipo: kind, id: 'c_' + uid(), custom: true, ...preset }
    : !isBase ? it : editBase ? { ...it } : { ...it, base: undefined, mod: undefined, id: 'c_' + uid(), custom: true, nome: it.nome + ' (mio)' };
  const f = (k, l, ty) => {
    const v = o[k] ?? '';
    if (ty === 'bool') return `<label class="chk"><input type="checkbox" data-k="${k}" ${o[k] ? 'checked' : ''}> ${t(l)}</label>`;
    if (ty === 'area') return `<label>${t(l)}<textarea data-k="${k}" rows="5">${esc(v)}</textarea></label>`;
    if (ty === 'dmg') return `<label>${t(l)}<select data-k="${k}">${DAMAGE_TYPES.map((d) => `<option ${String(v).toLowerCase() === d.toLowerCase() ? 'selected' : ''}>${d.toLowerCase()}</option>`).join('')}</select></label>`;
    if (ty === 'armsel') return `<label>${t(l)}<select data-k="${k}">${['leggera', 'media', 'pesante', 'scudo'].map((d) => `<option ${v === d ? 'selected' : ''}>${d}</option>`).join('')}</select></label>`;
    if (ty === 'tssel') return `<label>${t(l)}<select data-k="${k}"><option value="">—</option>${ABIL.map((a) => `<option value="${a}" ${v === a ? 'selected' : ''}>${t(ABIL_SHORT[a])}</option>`).join('')}</select></label>`;
    return `<label>${t(l)}<input data-k="${k}" type="${ty}" ${ty === 'number' ? 'step="any"' : ''} value="${esc(v)}"></label>`;
  };
  const kn = t(LIB_KINDS.find((x) => x[0] === kind)[1]);
  const m = modal((old ? t('Modifica') : t('Nuovo')) + ' · ' + kn, `<div class="form two">${FORMS[kind].map(([k, l, ty]) => f(k, l, ty)).join('')}</div><div class="btns"><button class="btn" data-x="no">${t('Annulla')}</button><button class="btn ok" data-x="ok">${t('Salva')}</button></div>`, { cls: 'wide' });
  m.el.addEventListener('click', (e) => {
    const x = e.target.dataset.x; if (x === 'no') m.close();
    if (x === 'ok') {
      const nw = { ...o };
      $$('[data-k]', m.el).forEach((el) => { const k = el.dataset.k; nw[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value; });
      if (!String(nw.nome || '').trim()) { toast(t('Nome') + '?'); return; }
      nw.tipo = kind;
      if (editBase) { nw.base = true; nw.mod = true; delete nw.custom; LIBRARY.over = LIBRARY.over || {}; LIBRARY.over[nw.id] = nw; }
      else {
        nw.custom = true; delete nw.base;
        const i = LIBRARY.custom.findIndex((z) => z.id === nw.id); if (i >= 0) LIBRARY.custom[i] = nw; else LIBRARY.custom.push(nw);
      }
      if (old) syncLinked(old, nw);
      saveLib(); m.close(); refresh(); if (after) after(nw);
    }
  });
}
// dopo la modifica di un elemento della libreria, le righe (di tutti i personaggi) che lo usano seguono le novità; i valori scritti a mano dall'utente restano
function syncLinked(o, n) {
  const same = (a, b) => String(a ?? '') === String(b ?? '');
  let changed = 0;
  Object.values(S.chars).forEach((c) => {
    let touch = false;
    c.inc.forEach((r) => {
      if (r.lib !== n.id || n.tipo !== 'incantesimo') return;
      const set = (k, ov, nv) => { if (same(r[k], ov) || r[k] === '' || r[k] === undefined) { if (!same(r[k], nv)) { r[k] = nv; touch = true; } } };
      set('n', o.nome, n.nome); set('lvl', o.livello, n.livello ?? ''); set('gitt', o.gittata, n.gittata || ''); set('dur', o.durata, n.durata || ''); set('mat', o.mat, n.mat || ''); set('ts', o.ts, n.ts || '');
      ['v', 's', 'm'].forEach((k) => { if (!!r[k] === !!o[k] && !!r[k] !== !!n[k]) { r[k] = n[k] ? 1 : 0; touch = true; } });
    });
    c.inv.forEach((r) => {
      if (r.lib !== n.id || n.tipo === 'incantesimo') return;
      if (same(r.n, o.nome) && !same(r.n, n.nome)) { r.n = n.nome; touch = true; }
      if (same(r.w, o.peso) && !same(r.w, n.peso ?? '')) { r.w = n.peso ?? ''; touch = true; }
    });
    c.att.forEach((r) => { if (r.lib === n.id && same(r.n, o.nome) && !same(r.n, n.nome)) { r.n = n.nome; touch = true; } });
    if (touch) { changed++; if (c !== cur) Store.saveChar(c); }
  });
  if (cur) { bindValues(); dirty(); }
  return changed;
}
function openLibrary(kind = 'arma') {
  let q = '';
  const draw = () => {
    const items = libAll().filter((i) => i.tipo === kind && (!q || i.nome.toLowerCase().includes(q.toLowerCase())));
    return `<div class="ltabs">${LIB_KINDS.map(([k, n]) => `<button class="${k === kind ? 'on' : ''}" data-k="${k}">${t(n)}</button>`).join('')}</div>
      <div class="lbar"><input id="lq" placeholder="${t('Cerca…')}" value="${esc(q)}"><button class="btn ok" data-new="1">＋ ${t('Nuovo')}</button></div>
      <div class="llist">${items.map((i) => `<div class="lrow"><b>${esc(i.nome)}${i.custom ? ' <em title="' + t('Personale') + '">★</em>' : ''}${i.mod ? ' <em title="' + t('Modificato') + '">✎</em>' : ''}</b><span>${esc(itemSummary(i))}</span><button class="btn" data-v="${i.id}">Info</button><button class="btn" data-ed="${i.id}">${t('Modifica')}</button><button class="btn" data-dup="${i.id}">${t('Duplica')}</button>${i.mod ? `<button class="btn" data-rst="${i.id}" title="${t('Ripristina originale')}">↺</button>` : ''}${i.custom ? `<button class="btn danger" data-del="${i.id}">×</button>` : ''}</div>`).join('') || '<p class="hint">—</p>'}</div>
      <div class="btns"><button class="btn" data-exp="1">${t('Esporta personaggio').replace(/personaggio|character/i, 'libreria')}</button><button class="btn" data-imp="1">Importa libreria</button></div>`;
  };
  const m = modal(t('Libreria'), `<div id="lbody">${draw()}</div>`, { cls: 'wide' });
  const redraw = () => { const v = $('#lq', m.el)?.value; if (v !== undefined) q = v; $('#lbody', m.el).innerHTML = draw(); const el = $('#lq', m.el); if (el) { el.focus(); el.setSelectionRange(q.length, q.length); } };
  m.el.addEventListener('input', (e) => { if (e.target.id === 'lq') redraw(); });
  m.el.addEventListener('click', async (e) => {
    const d = e.target.dataset;
    if (d.k) { kind = d.k; q = ''; redraw(); }
    if (d.new) itemForm(kind, null, redraw);
    if (d.v) showItem(libGet(d.v), redraw);
    if (d.ed) itemForm(kind, libGet(d.ed), redraw, {}, true);
    if (d.rst) confirmBox(t('Ripristina originale') + '?', t('Ripristina originale'), () => { const cu = libGet(d.rst), orig = [...BASE_WEAPONS, ...BASE_ARMORS].find((b) => b.id === d.rst); delete LIBRARY.over[d.rst]; if (orig && cu) syncLinked(cu, orig); saveLib(); redraw(); refresh(); });
    if (d.dup) { const it = libGet(d.dup); itemForm(kind, { ...it, base: true }, redraw); }
    if (d.del) confirmBox(t('Elimina') + '?', t('Elimina'), () => { LIBRARY.custom = LIBRARY.custom.filter((z) => z.id !== d.del); saveLib(); redraw(); refresh(); });
    if (d.exp) await Store.saveText('libreria-dnd.json', JSON.stringify({ dndLibreria: 1, custom: LIBRARY.custom, over: LIBRARY.over || {} }, null, 1));
    if (d.imp) {
      const txt = await Store.openText(); if (!txt) return;
      try { const o = JSON.parse(txt); const add = o.custom || []; let n = 0; add.forEach((it) => { if (!it.nome || !FORMS[it.tipo]) return; if (!LIBRARY.custom.some((z) => z.id === it.id)) { it.id = it.id && it.id.startsWith('c_') ? it.id : 'c_' + uid(); LIBRARY.custom.push(it); n++; } }); Object.entries(o.over || {}).forEach(([id, it]) => { if (!LIBRARY.over[id] && it && it.nome) { LIBRARY.over[id] = it; n++; } }); saveLib(); redraw(); refresh(); toast(n + ' ✓'); } catch { toast('File non valido'); }
    }
  });
}

/* ---------- suggerimenti (autocompletamento dalla libreria) ---------- */
let sugEl = null, sugItems = [], sugIdx = 0, sugKind = '', sugRow = -1;
function showSug(el) {
  const kind = el.dataset.sug, i = +el.dataset.b.split('.')[1], q = el.value.trim().toLowerCase();
  const types = kind === 'att' ? ['arma', 'incantesimo'] : kind === 'inc' ? ['incantesimo'] : ['arma', 'armatura', 'oggetto'];
  sugItems = libAll().filter((it) => types.includes(it.tipo) && (!q || it.nome.toLowerCase().includes(q))).slice(0, 9);
  sugKind = kind; sugRow = i; sugEl = el; sugIdx = 0;
  const box = $('#sug');
  box.innerHTML = sugItems.map((it, k) => `<div class="si${k === 0 ? ' on' : ''}" data-i="${k}"><b>${esc(it.nome)}</b><small>${esc(itemSummary(it))}</small></div>`).join('') +
    (q ? `<div class="si new" data-new="1">＋ «${esc(el.value.trim())}» → ${t('Libreria')}</div>` : '');
  box.classList.toggle('show', !!box.innerHTML); placeSug();
}
// la lista dei suggerimenti segue il campo se la finestra scorrevole si muove; se il campo esce dalla finestra si chiude
function placeSug() {
  const box = $('#sug'); if (!sugEl || !box.classList.contains('show')) return;
  if (!sugEl.isConnected) { hideSug(); return; }
  const r = sugEl.getBoundingClientRect(), w = sugEl.closest('.scl');
  if (w) { const wr = w.getBoundingClientRect(); if (r.bottom < wr.top + 2 || r.top > wr.bottom - 2) { hideSug(); return; } }
  box.style.left = r.left + 'px'; box.style.top = r.bottom + 2 + 'px'; box.style.minWidth = Math.max(220, r.width) + 'px';
}
function hideSug() { $('#sug').classList.remove('show'); sugEl = null; }
function pickItem(it) {
  const i = sugRow;
  if (sugKind === 'att') { const r = cur.att[i]; r.lib = it.id; r.n = it.nome; Object.keys(cur.ov).forEach((k) => k.startsWith(`att:${i}:`) && delete cur.ov[k]); }
  if (sugKind === 'inv') { const r = cur.inv[i]; r.lib = it.id; r.n = it.nome; r.w = it.peso ?? ''; r.q = r.q || 1; }
  if (sugKind === 'inc') { const r = cur.inc[i]; Object.assign(r, { lib: it.id, n: it.nome, lvl: it.livello ?? '', gitt: it.gittata || '', dur: it.durata || '', v: it.v ? 1 : 0, s: it.s ? 1 : 0, m: it.m ? 1 : 0, mat: it.mat || '', ts: it.ts || '' }); }
  hideSug(); bindValues(); refresh(); dirty();
}
function newFromSug() {
  const el = sugEl, kind = sugKind, i = sugRow, name = el.value.trim(); hideSug();
  const k = kind === 'inc' ? 'incantesimo' : kind === 'att' ? 'arma' : 'oggetto';
  itemForm(k, null, (nw) => { sugKind = kind; sugRow = i; pickItem(nw); }, { nome: name });
}
function showInfo(kind, i) {
  const r = cur[kind][i]; const it = libGet(r.lib);
  if (it) showItem(it, () => refresh());
  else if (r.n) { itemForm(kind === 'inc' ? 'incantesimo' : 'oggetto', null, (nw) => { r.lib = nw.id; bindValues(); refresh(); dirty(); }, kind === 'inc' ? { nome: r.n, livello: r.lvl, gittata: r.gitt, durata: r.dur, v: !!r.v, s: !!r.s, m: !!r.m, mat: r.mat, ts: r.ts, descrizione: r.note } : { nome: r.n, peso: r.w }); }
}

/* ---------- finestrella delle formule (campi calcolati) ---------- */
let fxKey = null, fxEl = null;
const fxSame = (a, b) => String(a ?? '').trim().replace(/\s+/g, ' ').toLowerCase() === String(b ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
function placeFx() {
  const box = $('#fxed'); if (!fxKey || !box.classList.contains('show')) return;
  if (!fxEl || !fxEl.isConnected) fxEl = $(`[data-calc="${fxKey}"][data-fx]`, pagesEl());
  if (!fxEl) { closeFx(false); return; }
  const r = fxEl.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
  let top = r.bottom + 6; if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
  box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; box.style.top = top + 'px';
}
function closeFx(apply) {
  const box = $('#fxed'); if (!fxKey) return;
  if (apply && box.classList.contains('show')) { if (!applyFx(true)) return; }
  const el = fxEl; fxKey = null; fxEl = null; box.classList.remove('show'); box.innerHTML = '';
  if (el && el.isConnected && apply === 'focus') el.focus({ preventScroll: true });
}
// salva la formula scritta (se uguale a quella automatica torna automatico); silent = chiusura cliccando fuori: se non valida si scarta
function applyFx(silent) {
  const inp = $('#fx-in'); if (!inp || !fxKey) return true;
  const key = fxKey, kd = FX.kind(key), txt = inp.value.trim(), def = R.formula(cur, key) || '';
  if (txt && !FX.run(txt, R.ctx(cur), kd).ok) { if (silent) return true; inp.classList.add('bad'); inp.focus(); return false; }
  if (!txt || fxSame(txt, def)) delete cur.ov[key]; else cur.ov[key] = txt;
  dirty('fx:' + key); refresh(); return true;
}
function openFx(el) {
  const key = el.dataset.calc, kd = FX.kind(key); if (!kd || !cur) return;
  if (fxKey === key && $('#fxed').classList.contains('show')) return;
  closeFx(true); hideTB();
  const c = cur, box = $('#fxed'), def = R.formula(c, key) || '', ov = R.ov(c, key);
  fxKey = key; fxEl = el;
  box.innerHTML = `<div class="fh"><b>${esc(t(R.fxLabel(c, key)))}</b><span id="fx-res"></span></div>
    <input id="fx-in" value="${esc(ov !== undefined ? ov : def)}" spellcheck="false" autocomplete="off" placeholder="${esc(def || (kd === 'dice' ? '1d8 + for tagliente' : 'des + comp'))}">
    <div class="fe" id="fx-err"></div>
    <div class="fb"><button class="btn" data-fx="auto" title="${t('Torna alla formula automatica')}">↺ ${t('Automatico')}</button><div><button class="btn" data-fx="no">${t('Annulla')}</button><button class="btn ok" data-fx="ok">${t('Applica')}</button></div></div>
    <div class="fk">${t('Variabili')}: <code>for</code> <code>des</code> <code>cos</code> <code>int</code> <code>sag</code> <code>car</code> (${t('modificatori')}), <code>comp</code> (${t('competenza')}), <code>liv</code>.<br>${t('Operazioni')}: <code>+ − * /</code> <code>( )</code> <code>min() max() floor()</code>${kd === 'dice' ? `<br>${t('Esempio')}: <code>1d8 + for + 1 tagliente</code>` : ''}</div>`;
  box.classList.add('show');
  const inp = $('#fx-in', box), res = $('#fx-res', box), err = $('#fx-err', box);
  const upd = () => {
    const txt = inp.value.trim(); inp.classList.remove('bad');
    if (!txt) { res.textContent = String(R.calc(c, key)) || '—'; err.textContent = ''; return; }
    const r = FX.run(txt, R.ctx(c), kd); res.textContent = r.ok ? '= ' + (r.text || '—') : '= ?'; err.textContent = r.ok ? '' : t('Formula non valida: usa solo variabili, numeri e + − * / ( )');
  };
  inp.addEventListener('input', upd); upd();
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const f = fxEl; if (applyFx(false)) { fxKey && closeFx(false); if (f && f.isConnected) f.focus({ preventScroll: true }); } }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const f = fxEl; closeFx(false); if (f && f.isConnected) f.focus({ preventScroll: true }); }
  });
  box.onclick = (e) => {
    const a = e.target.dataset.fx; if (!a) return; const f = fxEl;
    if (a === 'auto') { delete cur.ov[key]; dirty('fx:' + key); refresh(); closeFx(false); }
    if (a === 'ok') { if (!applyFx(false)) return; closeFx(false); }
    if (a === 'no') closeFx(false);
    if (f && f.isConnected) f.focus({ preventScroll: true });
  };
  placeFx(); inp.focus(); inp.select();
}

/* ---------- righe dinamiche ---------- */
function shiftKeys(kind, i) {
  const re = new RegExp(`^(calc:)?${kind}([.:])(\\d+)([.:].*)$`);
  [cur.ov, cur.stili].forEach((obj) => {
    Object.keys(obj).forEach((k) => {
      const m = k.match(re); if (!m) return; const idx = +m[3]; if (idx < i) return;
      const v = obj[k]; delete obj[k]; if (idx > i) obj[`${m[1] || ''}${kind}${m[2]}${idx - 1}${m[4]}`] = v;
    });
  });
}
function addRow(kind) {
  let focus;
  if (kind === 'att') { cur.att.push(blankAtt()); focus = `att.${cur.att.length - 1}.n`; }
  else if (kind === 'inv') { cur.inv.push(blankInv()); focus = `inv.${cur.inv.length - 1}.n`; }
  else if (kind === 'incpage') { for (let i = 0; i < 40; i++) cur.inc.push(blankInc()); focus = `inc.${cur.inc.length - 40}.n`; }
  renderPages(); dirty();
  const s = $(`.scl[data-scl="${kind === 'incpage' ? 'inc' : kind}"]`, pagesEl());   // porta in vista la riga appena creata
  if (s) { s.scrollTop = kind === 'incpage' ? 1020 * (Math.ceil(cur.inc.length / 40) - 1) : s.scrollHeight; const e = $(`[data-b="${focus}"]`, s); if (e) e.focus({ preventScroll: true }); }
}
function removeRow(kind, i) {
  cur[kind].splice(i, 1); shiftKeys(kind, i);
  const mk = { att: [blankAtt, MIN_ATT], inv: [blankInv, MIN_INV], inc: [blankInc, MIN_INC] }[kind];
  if (kind === 'inc') { while (cur.inc.length % 40) cur.inc.push(blankInc()); while (cur.inc.length > 40 && cur.inc.slice(-40).every((r) => !r.n && !r.note && !r.lvl)) cur.inc.splice(-40, 40); }
  while (cur[kind].length < mk[1]) cur[kind].push(mk[0]());
  renderPages(); dirty();
}

/* ---------- immagine del personaggio ---------- */
function setupImg() {
  const box = $('#imgbox'); if (!box) return; const img = $('img', box), ph = $('.imgph', box), ctl = $('.imgctl', box); let edit = false;
  const scale = () => box.getBoundingClientRect().width / box.offsetWidth || 1;
  const draw = () => {
    const m = cur.img;
    if (m.ref) { img.src = Store.imgSrc(m.ref); img.style.display = 'block'; ph.style.display = 'none'; img.style.transform = `translate(${m.x}px,${m.y}px) scale(${m.zoom})`; }
    else { img.removeAttribute('src'); img.style.display = 'none'; ph.style.display = 'flex'; }
    box.classList.toggle('editing', edit && !!m.ref);
    ctl.innerHTML = m.ref
      ? `<button data-i="pick">${t('Scegli…')}</button><button data-i="edit" class="${edit ? 'on' : ''}">✥ ${t('Modifica')}</button>${edit ? `<label>${t('Zoom')} <input type="range" data-i="zoom" min="0.1" max="6" step="0.01" value="${m.zoom}"><span>${Math.round(m.zoom * 100)}%</span></label><button data-i="reset">${t('Adatta')}</button>` : ''}<button data-i="rm">${t('Rimuovi')}</button>`
      : `<button data-i="pick">${t('Scegli…')}</button>`;
  };
  const setFile = async (file) => {
    if (!file || !/^image\//.test(file.type)) return; const ref = await Store.addImage(file);
    if (!ref) { toast('Errore immagine'); return; } cur.img = { ref, zoom: 1, x: 0, y: 0 }; edit = true; draw(); dirty();
  };
  ctl.addEventListener('click', (e) => {
    const a = e.target.dataset.i; if (!a) return;
    if (a === 'pick') { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => setFile(i.files[0]); i.click(); }
    if (a === 'edit') { edit = !edit; draw(); }
    if (a === 'reset') { cur.img.zoom = 1; cur.img.x = 0; cur.img.y = 0; draw(); dirty(); }
    if (a === 'rm') { cur.img = { ref: '', zoom: 1, x: 0, y: 0 }; edit = false; draw(); dirty(); }
  });
  ctl.addEventListener('input', (e) => { if (e.target.dataset.i === 'zoom') { cur.img.zoom = +e.target.value; img.style.transform = `translate(${cur.img.x}px,${cur.img.y}px) scale(${cur.img.zoom})`; e.target.nextElementSibling.textContent = Math.round(cur.img.zoom * 100) + '%'; dirty('imgzoom'); } });
  ph.addEventListener('click', () => $('[data-i="pick"]', ctl).click());
  box.addEventListener('dragover', (e) => e.preventDefault());
  box.addEventListener('drop', (e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]); });
  let drag = null;
  box.addEventListener('pointerdown', (e) => { if (!edit || !cur.img.ref || e.target.closest('.imgctl')) return; drag = { x: e.clientX, y: e.clientY, ox: cur.img.x, oy: cur.img.y }; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', (e) => { if (!drag) return; const s = scale(); cur.img.x = drag.ox + (e.clientX - drag.x) / s; cur.img.y = drag.oy + (e.clientY - drag.y) / s; img.style.transform = `translate(${cur.img.x}px,${cur.img.y}px) scale(${cur.img.zoom})`; });
  box.addEventListener('pointerup', () => { if (drag) { drag = null; dirty(); } });
  box.addEventListener('wheel', (e) => { if (!edit || !cur.img.ref) return; e.preventDefault(); cur.img.zoom = Math.max(0.1, Math.min(6, cur.img.zoom * (e.deltaY < 0 ? 1.06 : 1 / 1.06))); draw(); dirty('imgzoom'); }, { passive: false });
  draw();
}

/* ---------- impostazioni dell'app ---------- */
function openSettings() {
  const draw = () => `<div class="form"><label>${t('Tema')}<select id="s-theme"><option value="light">${t('Chiaro')}</option><option value="dark">${t('Scuro')}</option></select></label>
    <label>${t('Lingua')}<select id="s-lang"><option value="it">${t('Italiano')}</option><option value="en">${t('Inglese')}</option></select></label>
    <h4>${t('Logo e dadi')}</h4><label class="chk"><input type="checkbox" id="s-resinv" ${S.app.resinv === false ? '' : 'checked'}> ${t('Inverti logo e dadi nel tema scuro')}</label><div class="btns left"><button class="btn" data-res="logo">Logo…</button><button class="btn" data-res="dadi">${t('DADI')}…</button><button class="btn" data-resdel="logo">${t('Ripristina')} logo</button><button class="btn" data-resdel="dadi">${t('Ripristina')} ${t('dadi')}</button><button class="btn" data-folder="risorse">${t('Cartella dati')} › risorse</button></div>
    <h4>${t('Font')}</h4><div class="fontl">${FONTS.map((f) => `<span class="fchip" style="font-family:'${f}'">${esc(f)} <button data-delfont="${esc(f)}">×</button></span>`).join('') || '<i>—</i>'}</div>
    <div class="btns left"><button class="btn" data-impfont="1">${t('Importa font')}…</button><button class="btn" data-folder="font">${t('Cartella dati')} › font</button></div>
    <h4>${t('Cartella dati')}</h4><p class="hint">${esc(Store.dir || 'localStorage (browser)')}</p><div class="btns left"><button class="btn" data-folder="">${t('Cartella dati')}</button></div></div>`;
  const m = modal(t('Impostazioni'), draw(), { cls: 'sm' });
  const set = () => { $('#s-theme', m.el).value = S.app.theme; $('#s-lang', m.el).value = S.app.lang; }; set();
  m.el.addEventListener('change', (e) => {
    if (e.target.id === 's-theme') { S.app.theme = e.target.value; applyTheme(); dirty(); }
    if (e.target.id === 's-resinv') { S.app.resinv = e.target.checked; applyTheme(); dirty(); }
    if (e.target.id === 's-lang') { S.app.lang = e.target.value; applyTheme(); chrome(); renderTabs(); renderPages(); buildFontTB(); dirty(); m.close(); }
  });
  m.el.addEventListener('click', async (e) => {
    const d = e.target.dataset;
    if (d.res) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = async () => { RES[d.res] = await Store.setRes(d.res, i.files[0]); renderPages(); }; i.click(); }
    if (d.resdel) { await Store.clearRes(d.resdel); delete RES[d.resdel]; renderPages(); toast('✓'); }
    if (d.folder !== undefined) Store.openFolder(d.folder);
    if (d.impfont) importFontDialog(() => { $('.mb', m.el).innerHTML = draw(); set(); });
    if (d.delfont) { await loadFonts(await Store.delFont(d.delfont)); applyStyles(); $('.mb', m.el).innerHTML = draw(); set(); }
  });
}

/* ---------- PDF ---------- */
async function exportPdf() {
  const th = S.app.theme, z = S.app.zoom, st = {}; $$('.scl', pagesEl()).forEach((s) => (st[s.dataset.scl] = s.scrollTop));
  renderPages(true);   // rigenera i fogli di continuazione (righe oltre la finestra) con i dati attuali
  document.documentElement.classList.add('printing'); document.documentElement.dataset.theme = 'light'; pagesEl().style.zoom = 1;
  hideTB(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  try { const r = await Store.savePdf(charLabel(cur).replace(/[\\/:*?"<>|]+/g, '_')); if (r && r !== 'print') toast('PDF: ' + r, 5000); } catch (e) { toast('Errore PDF'); console.error(e); }
  document.documentElement.classList.remove('printing'); document.documentElement.dataset.theme = th; pagesEl().style.zoom = z;
  $$('.scl', pagesEl()).forEach((s) => { s.scrollTop = st[s.dataset.scl] || 0; });
}

/* ---------- interfaccia fissa ---------- */
function chrome() {
  $('#addtab').title = t('Nuovo personaggio'); $('#alltabs').title = t('Tutti i personaggi');
  $('#tools').innerHTML = `<div class="tg" id="pnav"></div>
    <div class="tg"><button data-act="zout">−</button><span id="zl">100%</span><button data-act="zin">+</button><button data-act="zfit">${t('Adatta')}</button></div>
    <div class="tg"><button id="b-undo" data-act="undo" title="${t('Annulla')} (Ctrl+Z)">↶<span class="w"> ${t('Annulla')}</span></button><button id="b-redo" data-act="redo" title="${t('Ripeti')} (Ctrl+Y)">↷<span class="w"> ${t('Ripeti')}</span></button></div>
    <div class="tg"><button data-act="rest-short">${t('Riposo breve')}</button><button data-act="rest-long">${t('Riposo lungo')}</button></div>
    <div class="tg"><button data-act="classi">${t('Classi')}</button><button data-act="lib">${t('Libreria')}</button><button data-act="opz">${t('Opzioni')}</button></div>
    <div class="tg right"><span id="saved"></span><button data-act="pdf">${t('Esporta PDF')}</button><button data-act="cloud" title="${t('Cloud e backup')}">☁</button><button data-act="folder" title="${t('Cartella dati')}">📁</button><button data-act="theme" title="${t('Tema')}">◐</button><button id="b-side" data-act="side" title="${t('Condizioni attive')}">◨</button><button data-act="settings" title="${t('Impostazioni')}">⚙</button></div>`;
  $('#zl').textContent = Math.round(S.app.zoom * 100) + '%'; if (cur) { renderPageNav(); renderSide(); } histBtns();
}
const ACTS = {
  undo, redo, side: () => { if (isMob()) S.app.sideM = !sideOpen(); else S.app.side = S.app.side === false; renderSide(); dirty(); },
  zin: () => setZoom(S.app.zoom + 0.1), zout: () => setZoom(S.app.zoom - 0.1), zfit: fitZoom,
  'rest-short': openShortRest, 'rest-long': openLongRest, hp: openHP, conds: openConds, classi: openClassi, lib: () => openLibrary('arma'), opz: openOpz,
  cloud: () => openCloud(), pdf: exportPdf, folder: () => (Store.el ? Store.openFolder('') : toast('Solo nell\'app installata')), settings: openSettings,
  theme: () => { S.app.theme = S.app.theme === 'dark' ? 'light' : 'dark'; applyTheme(); dirty(); },
};

function wire() {
  const pg = pagesEl();
  pg.addEventListener('input', (e) => {
    const el = e.target; if (el.dataset.calc) {
      const key = el.dataset.calc, v = el.value, comp = String(R.calc(cur, key));
      if (v === '' || v === comp) delete cur.ov[key]; else cur.ov[key] = v;
    } else if (el.dataset.b) {
      setP(cur, el.dataset.b, el.dataset.rt ? rtSave(el) : el.value); if (el.dataset.rt) el._h = null;
      const m = el.dataset.b.match(/^(att|inv|inc)\.(\d+)\.n$/); if (m) { const r = cur[m[1]][+m[2]]; const it = libGet(r.lib); if (it && it.nome !== el.value) r.lib = null; }
    }
    if (el.dataset.sug) showSug(el);
    dirty(el.dataset.b || 'calc:' + el.dataset.calc); refresh(el);
  });
  pg.addEventListener('change', (e) => { const el = e.target; if (el.tagName === 'SELECT' && el.dataset.b) { setP(cur, el.dataset.b, el.value); dirty(); refresh(); } });
  pg.addEventListener('focusin', (e) => { const el = e.target; if (el._fx) { const raw = getP(cur, el.dataset.b); if (typeof raw === 'string' && el.value !== raw) { el.value = raw; const n = raw.length; try { el.setSelectionRange(n, n); } catch {} } } if (el.dataset.sug) showSug(el); const sk = el.closest('[data-sk]'); if (sk && (!sk.readOnly || sk.dataset.fx)) showTB(sk); });
  // ----- campi di testo formattabile: a capo, incolla solo testo, scorciatoie di formattazione, formule -----
  document.addEventListener('selectionchange', () => {
    const a = document.activeElement, s = getSelection();
    if (isRT(a) && s.rangeCount && a.contains(s.anchorNode)) { rtSel = s.getRangeAt(0).cloneRange(); if (tbEl === a) syncTB(); }
  });
  pg.addEventListener('focusout', (e) => { const el = e.target; if (el.dataset && el.dataset.b && !el.dataset.rt && /^(INPUT|TEXTAREA)$/.test(el.tagName)) refresh(); if (isRT(el) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('#fonttb'))) { el._h = null; rtRender(el); } });
  pg.addEventListener('paste', (e) => {
    if (!isRT(e.target)) return; e.preventDefault();
    const tx = (e.clipboardData.getData('text/plain') || '').replace(/\r/g, '').split('\n');
    tx.forEach((l, i) => { if (i) rtBreak(e.target); if (l) document.execCommand('insertText', false, l); });
  });
  pg.addEventListener('drop', (e) => { if (isRT(e.target)) e.preventDefault(); });
  pg.addEventListener('dragover', (e) => { if (isRT(e.target)) e.preventDefault(); });
  pg.addEventListener('click', (e) => {   // clic su una formula calcolata -> torna il testo della formula, da modificare
    const f = e.target.closest && e.target.closest('.fxv'); if (!f) return;
    const host = f.closest('[data-rt]'); if (!host) return; host.focus({ preventScroll: true });
    const tn = document.createTextNode('{' + (f.dataset.f || '') + '}'); f.replaceWith(tn);
    const r = document.createRange(); r.setStart(tn, tn.length - 1); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  });
  // scorciatoie: Ctrl+B/I/U, Ctrl+Maiusc+X (barrato), Ctrl+. (apice), Ctrl+, (pedice), Ctrl+Maiusc+. / , (dimensione), Ctrl+\ (togli formattazione)
  document.addEventListener('keydown', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-sk]') : null;
    if (!el || (el.readOnly && !el.dataset.fx) || el.disabled || el.tagName === 'SELECT') return;
    if (e.key === 'Enter' && isRT(el) && !e.ctrlKey) { e.preventDefault(); rtBreak(el); return; }
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase(); let act = null;
    if (!e.shiftKey && k === 'b') act = () => fmtToggle(el, 'b');
    else if (!e.shiftKey && k === 'i') act = () => fmtToggle(el, 'i');
    else if (!e.shiftKey && k === 'u') act = () => fmtToggle(el, 'u');
    else if (e.shiftKey && k === 'x') act = () => fmtToggle(el, 'st');
    else if (!e.shiftKey && e.code === 'Period' && isRT(el)) act = () => fmtToggle(el, 'sup');
    else if (!e.shiftKey && e.code === 'Comma' && isRT(el)) act = () => fmtToggle(el, 'sub');
    else if (e.shiftKey && e.code === 'Period') act = () => fmtSize(el, 1);
    else if (e.shiftKey && e.code === 'Comma') act = () => fmtSize(el, -1);
    else if (e.key === '\\' || e.code === 'Backslash' || e.code === 'IntlBackslash') act = () => fmtClear(el);
    if (act) { e.preventDefault(); e.stopPropagation(); if (tbEl !== el) showTB(el); act(); }
  }, true);
  pg.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === 'F2') && e.target.dataset && e.target.dataset.fx) { e.preventDefault(); openFx(e.target); return; }
    if (!sugEl || !$('#sug').classList.contains('show')) return; const n = sugItems.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + n) % Math.max(n, 1); $$('#sug .si').forEach((s, i) => s.classList.toggle('on', i === sugIdx)); }
    if (e.key === 'Enter' && sugItems[sugIdx]) { e.preventDefault(); pickItem(sugItems[sugIdx]); }
    if (e.key === 'Escape') hideSug();
  });
  pg.addEventListener('dblclick', (e) => { const el = e.target; const m = el.dataset.b && el.dataset.b.match(/^(inv|inc)\.(\d+)\.n$/); if (m) showInfo(m[1], +m[2]); });
  pg.addEventListener('click', (e) => {
    const g = (s) => e.target.closest(s); let x;
    if ((x = g('[data-fx]'))) { openFx(x); return; }
    if ((x = g('[data-act^="resdel:"]'))) { const k = x.dataset.act.slice(7); Store.clearRes(k); delete RES[k]; renderPages(); return; }
    if ((x = g('[data-tog]'))) { const p = x.dataset.tog; setP(cur, p, getP(cur, p) ? 0 : 1); dirty(); refresh(); return; }
    if ((x = g('[data-cyc]'))) { const p = x.dataset.cyc; setP(cur, p, ((+getP(cur, p) || 0) + 1) % +x.dataset.n); dirty(); refresh(); return; }
    if ((x = g('[data-cond]'))) { toggleCond(x.dataset.cond); return; }
    if ((x = g('[data-slot]'))) { const [l, i, k] = x.dataset.slot.split(':'); const on = x.classList.contains('on');
      if (k === 'n') cur.spesi[l] = on ? +i : +i + 1; else cur.spesiP = on ? +i : +i + 1; dirty(); refresh(); return; }
    if ((x = g('[data-open="classi"]'))) { openClassi(); return; }
    if ((x = g('[data-act]'))) {
      const a = x.dataset.act;
      if (a.startsWith('rm:')) { const [, k, i] = a.split(':'); removeRow(k, +i); }
      else if (a.startsWith('add:')) addRow(a.slice(4));
      else if (a.startsWith('info:')) { const [, k, i] = a.split(':'); showInfo(k, +i); }
      else if (ACTS[a]) ACTS[a]();
    }
  });
  document.addEventListener('click', (e) => {
    const g = (s) => e.target.closest(s); let x;
    if (!g('#sug') && !g('[data-sug]')) hideSug();
    if (!g('#ctx')) $('#ctx').classList.remove('show');
    if (g('#sug')) { const s = g('.si'); if (s) { if (s.dataset.new) newFromSug(); else pickItem(sugItems[+s.dataset.i]); } return; }
    if ((x = g('#tools [data-act], #condbar [data-act], #side [data-act]'))) { ACTS[x.dataset.act]?.(); return; }
    if ((x = g('[data-go]'))) { const p = $(`.page[data-pg="${x.dataset.go}"]`, pagesEl()); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if ((x = g('[data-condoff]'))) { delete cur.cond[x.dataset.condoff]; dirty(); refresh(); return; }
    if ((x = g('#condbar [data-exh], #side [data-exh]'))) { setExh(R.exh(cur) + +x.dataset.exh); return; }
    if ((x = g('[data-closetab]'))) { closeTab(x.dataset.closetab); return; }
    if ((x = g('.tab'))) { if (!g('.tabedit') && x.dataset.id !== S.app.active) switchTo(x.dataset.id); return; }
    if (g('#addtab')) newCharacter(); if (g('#alltabs')) openAll();
  });
  document.addEventListener('mousedown', (e) => { if (!e.target.closest('#fonttb') && !e.target.closest('[data-sk]')) hideTB(); if (!e.target.closest('#fxed') && !e.target.closest('[data-fx]')) closeFx(true); });
  pg.addEventListener('scroll', () => { placeSug(); placeFx(); }, true);
  $('#tabs').addEventListener('dblclick', (e) => { const t1 = e.target.closest('.tab'); if (t1) renameTab(t1.dataset.id); });
  $('#tabs').addEventListener('contextmenu', (e) => { const t1 = e.target.closest('.tab'); if (t1) { e.preventDefault(); tabMenu(t1.dataset.id, e.clientX, e.clientY); } });
  let dragId = null;
  $('#tabs').addEventListener('dragstart', (e) => { const t1 = e.target.closest('.tab'); if (t1) { dragId = t1.dataset.id; e.dataTransfer.effectAllowed = 'move'; t1.classList.add('dragging'); } });
  $('#tabs').addEventListener('dragend', () => { dragId = null; renderTabs(); });
  $('#tabs').addEventListener('dragover', (e) => { if (!dragId) return; e.preventDefault(); const t1 = e.target.closest('.tab'); if (!t1 || t1.dataset.id === dragId) return;
    const r = t1.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2, tabs = S.app.tabs.filter((i) => i !== dragId); let idx = tabs.indexOf(t1.dataset.id) + (after ? 1 : 0);
    tabs.splice(idx, 0, dragId); if (tabs.join() !== S.app.tabs.join()) { S.app.tabs = tabs; renderTabs(); $(`.tab[data-id="${dragId}"]`).classList.add('dragging'); Store.saveApp(S.app); } });
  const sc = $('#scroll');
  sc.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); setZoom(S.app.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); } }, { passive: false });
  sc.addEventListener('scroll', () => { const r = sc.getBoundingClientRect(); let best = null; $$('.page:not(.pp)', pg).forEach((p) => { const b = p.getBoundingClientRect(); if (b.top < r.top + r.height * 0.4) best = p; }); $$('#pnav button').forEach((b) => b.classList.toggle('on', best && b.dataset.go === best.dataset.pg)); });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && (e.key === '+' || e.key === '=')) { e.preventDefault(); ACTS.zin(); }
    if (e.ctrlKey && e.key === '-') { e.preventDefault(); ACTS.zout(); }
    if (e.ctrlKey && e.key === '0') { e.preventDefault(); setZoom(1); }
    if (e.ctrlKey && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(); }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'z' || k === 'y')) {
      if (e.target.closest && e.target.closest('#layer, #fxed, .tabedit, #fonttb')) return;   // nelle finestre e nei campi di servizio resta l'annulla del campo
      e.preventDefault(); if (k === 'y' || e.shiftKey) redo(); else undo();
    }
  });
  window.addEventListener('beforeunload', saveNow);
}

(async function main() {
  const d = await Store.init();
  LIBRARY = d.lib && d.lib.custom ? d.lib : { custom: [] }; LIBRARY.over = LIBRARY.over || {}; RES = d.res || {};
  (d.chars || []).forEach((c) => { S.chars[c.id] = normChar(c); Store.seed(S.chars[c.id]); });
  S.app = Object.assign(S.app, d.app || {}); S.app.tabs = (S.app.tabs || []).filter((id) => S.chars[id]);
  if (!Object.keys(S.chars).length) { const c = newChar('Nuovo personaggio'); S.chars[c.id] = c; Store.saveChar(c); }
  if (!S.app.tabs.length) S.app.tabs = [Object.keys(S.chars)[0]];
  if (!S.app.tabs.includes(S.app.active)) S.app.active = S.app.tabs[0];
  applyTheme(); chrome(); buildFontTB(); wire(); await loadFonts(d.fonts); switchTo(S.app.active);
  setTimeout(() => { if (typeof autoSync === 'function') autoSync(); }, 1500);
  window.__app = { S, get cur() { return cur; }, R, refresh, renderPages, undo, redo, HIST, openFx };
})();
