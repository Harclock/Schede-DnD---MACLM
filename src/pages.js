'use strict';
/* ====== MODELLI DELLE PAGINE (A4 = 794 x 1123 px a 96 dpi) ======
   Le quote sono misurate sul PDF originale: font Cambria, righe a passo 17 px. */

let LANG = 'it';
const t = (s) => (LANG === 'en' && EN[s] ? EN[s] : s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const f1 = (n) => Math.round(n * 100) / 100;
const P = (x, y, w, h) => `left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px` + (h != null ? `;height:${f1(h)}px` : '');
const PITCH = 17;

// etichetta di testo: s = dimensione in px; o.w = larghezza (centrata); o.a = allineamento
const lbl = (text, x, y, s, o = {}) => `<span class="lb ${o.c || ''}" style="left:${f1(x)}px;top:${f1(y)}px;font-size:${s}px;${o.w ? `width:${o.w}px;text-align:${o.a || 'center'};` : ''}">${t(text)}</span>`;
const hl = (x, y, w, th) => `<i class="hl" style="${P(x, y, w)}${th ? `;border-top-width:${th}px` : ''}"></i>`;
const vl = (x, y, h, th) => `<i class="vl" style="left:${f1(x)}px;top:${f1(y)}px;height:${f1(h)}px${th ? `;border-left-width:${th}px` : ''}"></i>`;
// riquadro con titolo: fs = dimensione titolo, tu = distanza della sottolineatura, tt = distanza del testo, ins = rientro
const box = (x, y, w, h, title, o = {}) => {
  const tu = o.tu || 19, fs = o.fs || 11.2, tt = o.tt ?? 3.9, ins = o.ins ?? 11.2;
  return `<div class="box" style="${P(x, y, w, h)}"></div>` + (title
    ? `<div class="bt" style="left:${f1(x + (o.dx || 0))}px;top:${f1(y + tt)}px;width:${f1(w)}px;font-size:${fs}px">${t(title)}</div>${hl(x + ins, y + tu, w - 2 * ins)}` : '');
};
const inp = (bind, x, y, w, h, cls = '', attr = '') => `<input class="f ${cls}" data-b="${bind}" data-sk="${bind}" style="${P(x, y, w, h)}" autocomplete="off" spellcheck="false" ${attr}>`;
const cal = (key, x, y, w, h, cls = '') => { const fx = FX.has(key); return `<input class="f calc ${fx ? 'fxf ' : ''}${cls}" data-calc="${key}" data-sk="calc:${key}" ${fx ? 'data-fx="1" readonly ' : ''}style="${P(x, y, w, h)}" autocomplete="off" spellcheck="false">`; };
const ta = (bind, x, y, w, h, cls = '', attr = '') => `<textarea class="f ${cls}" data-b="${bind}" data-sk="${bind}" style="${P(x, y, w, h)}" spellcheck="false" ${attr}></textarea>`;
const STAR = '<svg viewBox="-6 -6 12 12"><path d="M0,-5.6 Q.9,-.9 5.6,0 Q.9,.9 0,5.6 Q-.9,.9 -5.6,0 Q-.9,-.9 0,-5.6Z"/></svg>';
const star = (path, cx, cy, s = 11) => `<i class="st" data-tog="${path}" style="left:${f1(cx - s / 2)}px;top:${f1(cy - s / 2)}px;width:${s}px;height:${s}px">${STAR}</i>`;
const pc = (path, n, cx, cy, d = 9) => `<i class="pc" data-cyc="${path}" data-n="${n}" style="left:${f1(cx - d / 2)}px;top:${f1(cy - d / 2)}px;width:${d}px;height:${d}px"></i>`;
// finestra scorrevole: il contenuto interno usa le coordinate della pagina (scin è spostato di -x,-y); ch = altezza del contenuto
const scl = (id, x, y, w, h, inner, ch) => `<div class="scl" data-scl="${id}" style="${P(x, y, w, h)}"><div class="scin" style="left:${f1(-x)}px;top:${f1(-y)}px;width:${f1(x + w)}px;height:${f1(y + ch)}px">${inner}</div></div>`;
const rm = (act, x, y) => `<button class="rm noprint" data-act="${act}" title="${t('Rimuovi')}" style="left:${f1(x)}px;top:${f1(y)}px">×</button>`;
// campo a righe: le righe sono lo sfondo, il testo ci scorre sopra (la riga n è sotto la riga di testo n)
// n = numero di righe tracciate (la prima è il bordo superiore della prima riga di testo): le righe di testo sono n-1
// il testo è formattabile per porzioni (div modificabile, vedi rich.js)
const ruled = (bind, x, firstLine, w, n) => `<div class="f rl rt" contenteditable="true" role="textbox" aria-multiline="true" data-b="${bind}" data-rt="1" data-sk="${bind}" spellcheck="false" style="${P(x, firstLine + 1, w, (n - 1) * PITCH - 1)}"></div>`;
const ruleBg = (x, firstLine, w, n) => `<i class="rules" style="${P(x, firstLine, w, (n - 1) * PITCH + 1)}"></i>`;

/* ------------------------------------------------------------ PAGINA 1 */
// riquadro caratteristica: cerchio del modificatore sovrapposto a un trapezio (punteggio); la Costituzione (senza abilità) è un po' più alta
function abilityBlock(b) {
  const { ab, x, y, sk } = b, n = sk.length, z = n ? 0 : 1.9;
  const H = n ? 90.7 + 22.8 + (n - 1) * 17.04 : 96.5;
  let h = box(x, y, 113.5, H, ABIL_N[ab]);
  h += `<svg class="trap" style="left:${f1(x + 5.6)}px;top:${f1(y + 32.1)}px;width:102.5px;height:22.7px" viewBox="0 0 102.5 22.7"><polygon points="0,0 102.5,0 90.8,22.7 11.4,22.7"/></svg>`;
  h += `<div class="modc" style="left:${f1(x + 17)}px;top:${f1(y + 24.4)}px"><span data-mod="${ab}"></span></div>`;
  h += inp('t.pt_' + ab, x + 58, y + 32.1, 41, 22.7, 'score');
  h += lbl('PUNTEGGIO', x + 54.4, y + 56.2, 5.6);
  h += hl(x, y + 68.1, 113.5);
  const row = (path, n3, lineY, label, key) =>
    pc(path, n3, x + 9.5, lineY - 3.8) + hl(x + 18.9, lineY, 20.8) + cal(key, x + 18.9, lineY - 12.6, 20.8, 12.6, 'bon') +
    lbl(label, x + 44.9, lineY - 6.6, 8.4);
  h += row('comp.sal.' + ab, 2, y + 84.3 + z, 'TIRO SALVEZZA', 'sal_' + ab);
  if (n) h += hl(x, y + 90.7, 113.5);
  sk.forEach((id, i) => { h += row('comp.abil.' + id, 3, y + 107 + i * 17.04, SKILLS[id][0], 'sk_' + id); });
  return h;
}
const PILL_W = 109.7;
const pill = (x, y, title, inner, o = {}) =>
  box(x, y, PILL_W, 56.8, title, o) + `<i class="pill" style="left:${x + 18.9}px;top:${y + 19.6}px;width:72px;height:36px"></i>` + inner(x + 18.9, y + 19.6, 72, 36);

const ATT_X = 292.9, ATT_W = 482.1, ATT_VL = [406.4, 463.1, 576.5];
const ATT_Y = 302.6, ATT_P = 28.4, ATT_VIS = 5;
const ATT_COLS = { n: [302.4, 94.4], h: [415.9, 37.8], d: [472.6, 94.4], o: [585.9, 173.6] };
function attRow(i, y, k, rmx) {
  const ih = 15, iy = y + ATT_P - ih - 1; let h = '';
  h += hl(k.n[0], y + ATT_P, k.n[1]) + hl(k.h[0], y + ATT_P, k.h[1]) + hl(k.d[0], y + ATT_P, k.d[1]) + hl(k.o[0], y + ATT_P, k.o[1] + 6);
  h += inp(`att.${i}.n`, k.n[0], iy, k.n[1], ih, 'l', 'data-sug="att"');
  h += cal(`att:${i}:hit`, k.h[0], iy, k.h[1], ih);
  h += cal(`att:${i}:dmg`, k.d[0], iy, k.d[1], ih, 'l');
  h += cal(`att:${i}:note`, k.o[0], iy, k.o[1], ih, 'l');
  if (rmx != null) h += rm(`rm:att:${i}`, rmx, y + 1);
  return h;
}
function attackRows(c) {
  let h = ''; c.att.forEach((r, i) => { h += attRow(i, ATT_Y + ATT_P * i, ATT_COLS, 765); });
  return scl('att', 293.5, ATT_Y, 481, 152.6, h, ATT_P * c.att.length);
}
// risorse grafiche: file dell'utente (cartella "risorse") oppure quelli di default dell'app
const resSrc = (res, k) => (res && res[k]) || `assets/${k === 'dadi' ? 'dadi' : 'logo'}.png`;

function pg1(c, res) {
  let h = '';
  h += `<svg class="deco" viewBox="0 0 794 1123"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M18.9,19H775"/><path d="M18.9,19L75.6,132.4H340.2"/><path d="M340.2,132.4L397,170.2L453.7,132.4"/><path d="M453.7,132.4H718.3L775,19"/>
    <path d="M340.2,19V132.4M453.7,19V132.4M585.9,19V132.4M652.2,19V132.4"/></g>
    <g fill="none" stroke="currentColor" stroke-width="1"><path d="M44.3,47.4H328.8M58.6,75.7H328.8M72.7,104.1H186.7M196.6,104.1H328.8M359.1,89.8H434.8M359.1,132.4H434.8M459.3,47.4H580.3M519.8,58.7V121M465,118.3H508.4M531.1,88H574.7M531.1,118.3H574.7M591.7,47.4H646.4M597.3,88H640.8M597.3,118.3H640.8M657.8,47.4H755.1"/></g></svg>`;
  // intestazione
  h += inp('t.nome', 44.3, 31, 284.5, 16, 'nm') + lbl('NOME DEL PERSONAGGIO', 49.4, 48.6, 8.4);
  h += `<input class="f l ro" data-fill="cs" data-open="classi" readonly style="${P(58.6, 61, 270.2, 14.5)}">` + lbl('CLASSE E SOTTOCLASSE', 63.7, 76.9, 8.4);
  h += `<input class="f l ro" data-fill="multi" data-open="classi" readonly style="${P(72.7, 89.5, 114, 14.5)}">` + lbl('MULTICLASSE', 77.9, 105.2, 8.4);
  h += inp('t.background', 196.6, 89.5, 132.2, 14.5, 'l') + lbl('BACKGROUND', 201.6, 105.2, 8.4);
  // scudo del livello: numero grande + bonus competenza
  h += `<input class="f ro lvbig" data-fill="liv" data-open="classi" readonly style="${P(345, 27, 104, 62)}">`;
  h += lbl('LIVELLO', 340.2, 90.5, 14, { w: 113.5 });
  h += cal('prof', 359.1, 108, 75.7, 24, 'profbig') + lbl('BONUS COMPETENZA', 340.2, 133.6, 8.4, { w: 113.5 });
  // punti vita
  h += lbl('PUNTI VITA', 459.3, 27.5, 11.2, { w: 121 });
  const HPL = 7.4;   // dimensione delle etichette ATTUALI / MASSIMI / TEMPORANEI
  h += cal('pf_att', 465, 84, 43.4, 34, 'hpbig') + lbl('ATTUALI', 465, 119.3, HPL, { w: 43.4 });
  h += `<button class="hpbtn noprint" data-act="hp" style="left:463px;top:27px" title="${t('Danni / Cure')}">±</button>`;   // calcolo automatico di danni e cure
  h += cal('pf_max', 527, 64, 51.6, 24, 'hpmid') + lbl('MASSIMI', 527, 89.2, HPL, { w: 51.6 });
  h += inp('t.pf_temp', 527, 94, 51.6, 24, 'ctr hpmid') + lbl('TEMPORANEI', 527, 119.3, HPL, { w: 51.6 });
  h += lbl('DADI', 585.9, 27.5, 11.2, { w: 66.3 });
  h += cal('dv_max', 593, 64, 51.6, 24, 'hpmid') + lbl('MASSIMI', 593, 89.2, HPL, { w: 51.6 });
  h += inp('t.dv_spesi', 593, 94, 51.6, 24, 'ctr hpmid') + lbl('SPESI', 593, 119.3, HPL, { w: 51.6 });
  h += lbl('TIRI MORTE', 652.2, 27.5, 11.2, { w: 122.8 });
  [673.1, 692, 710.9].forEach((cx, i) => { h += star(`morte.s.${i}`, cx, 73.8, 10) + star(`morte.f.${i}`, cx, 104.1, 10); });
  h += lbl('SUCCESSI', 668.3, 79.8, 8.4) + lbl('FALLIMENTI', 668.3, 110, 8.4);
  // logo e dadi (default dell'app; i file nella cartella "risorse" li sostituiscono)
  h += `<div class="res" style="${P(62.8, 146.8, 265.4, 28)}"><img src="${resSrc(res, 'logo')}" alt=""></div>` + (res && res.logo ? rm('resdel:logo', 322, 146.8) : '');
  h += `<div class="res" style="${P(496, 146, 179.6, 28.3)}"><img src="${resSrc(res, 'dadi')}" alt=""></div>` + (res && res.dadi ? rm('resdel:dadi', 666, 146) : '');
  BLOCKS.forEach((b) => { h += abilityBlock(b); });
  // riquadri a pillola
  h += pill(302.4, 189.1, 'VELOCITÀ', (x, y, w, hh) => inp('t.vel', x, y, w, hh, 'pillin') + `<span class="badge" data-badge="vel" style="left:${x + w - 4}px;top:${y + hh - 11}px"></span>`, { tt: 6.1 });
  h += pill(423.4, 189.1, 'CLASSE ARMATURA', (x, y, w, hh) => cal('ca', x, y, w, hh, 'pillin') + `<button class="gear noprint" data-act="opz" title="${t('Opzioni')}" style="left:${x + w - 4}px;top:${y - 2}px">⚙</button>`);
  h += pill(544.4, 189.1, 'BONUS INIZIATIVA', (x, y, w, hh) => cal('ini', x, y, w, hh, 'pillin'));
  h += pill(665.3, 189.1, 'PERCEZIONE PASSIVA', (x, y, w, hh) => cal('pass', x, y, w, hh, 'pillin'));
  // attacchi
  h += box(ATT_X, 274.2, ATT_W, 181.5, '');
  h += lbl('ATTACCHI', 311.5, 282.1, 16.8);
  h += lbl('TIRO PER COLPIRE', ATT_VL[0], 278.9, 11.2, { w: 56.7, c: 'two' }) + lbl('DANNI E TIPOLOGIA', ATT_VL[1], 282.6, 11.2, { w: 113.4 }) + lbl('APPUNTI', 585.6, 282.6, 11.2);
  h += hl(ATT_X, 302.2, ATT_W) + ATT_VL.map((v) => vl(v, 274.2, 181.5)).join('');
  h += attackRows(c) + `<button class="addrow noprint" data-act="add:att" style="left:752px;top:277px" title="${t('Aggiungi riga')}">＋</button>`;
  // privilegi delle classi: 20 righe, passo 17 (le righe partono dal bordo sinistro e finiscono prima del destro, come nel PDF)
  h += box(292.9, 482.2, 482.1, 362.9, 'PRIVILEGI DELLE CLASSI', { fs: 14, tu: 28.3, tt: 6.3, ins: 11.4 });
  h += ruleBg(292.9, 515, 472.6, 20) + vl(534, 521.9, 312);
  h += ruled('t.priv_l', 297.5, 515, 235, 20) + ruled('t.priv_r', 538, 515, 226, 20);
  // talenti (colonna sinistra, sotto le caratteristiche)
  const bot = { fs: 14, tu: 28.3, tt: 9.4, ins: 9.5 };
  h += box(18.9, 697.6, 245.7, 406.5, 'TALENTI', { fs: 14, tu: 28.4, tt: 9.5, ins: 9.4 });
  h += ruleBg(18.9, 736.2, 245.7, 22) + ruled('t.talenti', 24, 736.2, 235, 22);
  // specie e linguaggi
  h += box(292.9, 873.6, 226.9, 230.5, 'SPECIE E LINGUAGGI', { ...bot, tt: 8.0 });
  h += inp('t.specie', 304.3, 910, 100.2, 14.5, 'l') + hl(304.3, 924.5, 100.2) + lbl('SPECIE', 309.3, 925.4, 8.4);
  h += inp('t.allineamento', 415.9, 910, 92.5, 14.5, 'l') + hl(415.9, 924.5, 92.5) + lbl('ALLINEAMENTO', 421.3, 925.4, 8.4);
  h += hl(302.4, 937.8, 207.9) + ruleBg(292.9, 940.3, 226.8, 10) + ruled('t.linguaggi', 298, 940.3, 216, 10);
  // competenze: armature, armi, altro
  h += box(548.1, 873.6, 226.9, 230.5, 'COMPETENZE', { ...bot, tt: 8.9 });
  h += lbl('ARMATURE', 559.2, 911.9, 11.2) + hl(625, 915, 139);
  [['leggera', 'Leggera', 634.6], ['media', 'Media', 674.3], ['pesante', 'Pesante', 714], ['scudo', 'Scudo', 753.7]].forEach(([k, n, cx]) => {
    h += star('comp.arm.' + k, cx, 915, 11) + lbl(n, cx - 20, 920.6, 8.4, { w: 40 });
  });
  h += hl(557.6, 937.8, 207.9);
  h += lbl('ARMI', 559.2, 947.7, 11.2) + hl(625, 951, 139);
  [['semplici', 'Semplici', 634.7], ['guerra', 'da Guerra', 694.3], ['altro', 'Altro', 754]].forEach(([k, n, cx]) => {
    h += star('comp.arm.' + k, cx, 951, 11) + lbl(n, cx - 25, 956.8, 8.4, { w: 50 });
  });
  h += hl(557.6, 973.8, 207.9) + ruleBg(548.1, 974.4, 226.8, 8) + ruled('t.competenze', 553.5, 974.4, 217, 8);
  return h;
}

/* ------------------------------------------------------------ PAGINA 2 */
// colonne delle due metà della tabella incantesimi: LVL | NOME | GITTATA | DURATA | REQUISITI
const SPC = [[220.1, 240.9, 365.3, 405, 444.7, 484.4], [499.5, 520.3, 644.6, 684.3, 724, 763.7]];
const SPS = [[452.1, 464.5, 476.9], [731.5, 743.9, 756.3]];   // centri delle stelline V S M
const SPSEP = [208.7, 491.9];
const SPELL_TS = ['', 'for', 'des', 'cos', 'int', 'sag', 'car'];
const tsOpts = () => SPELL_TS.map((a) => `<option value="${a}">${a ? a.toUpperCase() : 'TS'}</option>`).join('');
function spellEntry(c, i, half, k, pp) {
  let h = '';
  const C = SPC[half], S = SPS[half], bt = 83.2 + 51.05 * k, bh = 20.9, sep = bt + 43.6;
  // la cella è chiusa da una riga sotto; i bordi verticali partono dall'alto; la riga di separazione è a larghezza piena
  h += hl(SPSEP[half], sep, 283.1) + hl(C[0], bt + bh, 264.3);
  C.forEach((x) => { h += vl(x, bt, 20.8); });
  h += inp(`inc.${i}.lvl`, C[0] + 0.5, bt + 4, C[1] - C[0] - 1, bh - 5, 'ctr');
  h += inp(`inc.${i}.n`, C[1] + 1, bt + 4, C[2] - C[1] - 2, bh - 5, 'l', 'data-sug="inc"');
  h += inp(`inc.${i}.gitt`, C[2] + 0.5, bt + 4, C[3] - C[2] - 1, bh - 5, 'ctr xs');
  h += inp(`inc.${i}.dur`, C[3] + 0.5, bt + 4, C[4] - C[3] - 1, bh - 5, 'ctr xs');
  // requisiti: lettera + stellina (piena = richiesto)
  S.forEach((cx, q) => { h += `<span class="vsm" style="left:${f1(cx - 4)}px;top:${f1(bt + 0.9)}px" title="${['Verbale', 'Somatico', 'Materiale'][q]}">${'VSM'[q]}</span>` + star(`inc.${i}.${'vsm'[q]}`, cx, bt + 12.6, 10); });
  // fascia inferiore: tiro salvezza + CD | componenti materiali | nota
  const sx = C[0] + 1, sy = bt + bh + 1.3;
  h += `<select class="f sel ts" data-b="inc.${i}.ts" data-sk="inc.${i}.ts" style="${P(sx, sy, 31, 9.8)}" title="${t('Tiro salvezza del bersaglio')}">${tsOpts()}</select>`;
  h += cal(`inc:${i}:cd`, sx + 31, sy, 29, 9.8, 'sm cd');
  h += inp(`inc.${i}.mat`, sx + 62, sy, 174, 9.8, 'l sm mat', `placeholder="${t('Materiali')}" title="${t('Componenti materiali')}"`);
  h += ta(`inc.${i}.note`, sx, sy + 10.2, 236, 10.6, 'note', `data-sugnote="${i}"`);
  if (!pp) h += rm(`rm:inc:${i}`, C[0] + 251, sep - 13) + `<button class="info noprint" data-act="info:inc:${i}" style="left:${f1(C[0] + 238)}px;top:${f1(sep - 12)}px" title="Info">i</button>`;
  return h;
}
// 40 voci per blocco (20 + 20); k = riga (0..19) dentro la finestra, il blocco b scende di 20 righe
function spellBlock(c, b, rowBase, pp) {
  let h = '';
  for (let k = 0; k < 40; k++) h += spellEntry(c, b * 40 + k, k < 20 ? 0 : 1, rowBase + (k % 20), pp);
  return h;
}
function spellHead(first) {
  let h = box(208.7, 19, 566.3, 1084.5, first ? 'INCANTESIMI PREPARATI' : 'INCANTESIMI PREPARATI (continua)', { fs: 16.8, tu: 28.3, tt: 7.5, ins: 9 });
  h += vl(491.9, 47.4, 1056.7);
  SPC.forEach((C) => {
    h += vl(C[0], 54.9, 20.8, 2) + hl(C[0], 75.7, 264.3, 2) + vl(C[1], 54.9, 20.8, 1) + vl(C[2], 54.9, 20.8) + vl(C[3], 54.9, 20.8) + vl(C[4], 54.9, 20.8) + vl(C[5], 54.9, 20.8);
    h += lbl('LVL', C[0], 61.7, 8.4, { w: C[1] - C[0] }) + lbl('NOME', C[1], 60.5, 11.2, { w: C[2] - C[1] }) + lbl('GITTATA', C[2], 61.7, 8.4, { w: C[3] - C[2] }) +
      lbl('DURATA', C[3], 61.7, 8.4, { w: C[4] - C[3] }) + lbl('REQUISITI', C[4], 61.1, 8.4, { w: C[5] - C[4] });
  });
  return h;
}
function spellBox(c) {
  const nb = Math.ceil(c.inc.length / 40); let rows = '';
  for (let b = 0; b < nb; b++) rows += spellBlock(c, b, b * 20, false);
  return spellHead(true) + scl('inc', 210, 77, 571, 1026, rows, 1020 * nb - 1) +
    `<button class="addrow noprint" data-act="add:incpage" style="left:752px;top:24px" title="${t('Aggiungi 40 incantesimi')}">＋</button>`;
}
const INV_Y = 607, INV_BOTTOM = 1043.2;
// geometria di una riga: stellina | nome | quantità | peso | ×
const invGeo = (x, w) => { const nw = w - 78; return { sx: x + 6, nx: x + 14, nw, qx: x + 16 + nw, wx: x + 38 + nw, rx: x + w - 11 }; };
function invRow(c, i, x, y, w, rmBtn = true) {
  const g = invGeo(x, w);
  return star(`inv.${i}.eq`, g.sx, y + 9.5, 9) + inp(`inv.${i}.n`, g.nx, y + 3, g.nw, 14, 'l sm', 'data-sug="inv"') +
    inp(`inv.${i}.q`, g.qx, y + 3, 20, 14, 'ctr sm', `placeholder="n." title="${t('Quantità')}"`) + inp(`inv.${i}.w`, g.wx, y + 3, 28, 14, 'ctr sm', `placeholder="kg" title="${t('Peso per unità (kg)')}"`) +
    (rmBtn ? rm(`rm:inv:${i}`, g.rx, y + 3) : '');
}
// intestazione delle colonne dell'inventario (testo fisso sopra la lista)
function invHead(x, w, y, s = 7) {
  const g = invGeo(x, w);
  return lbl('EQ.', g.sx - 7, y, s, { w: 14 }) + lbl('OGGETTO', g.nx, y, s, { w: g.nw }) + lbl('Q.TÀ', g.qx, y, s, { w: 20 }) + lbl('PESO kg', g.wx - 2, y, s, { w: 32 });
}
function pg2(c) {
  let h = '';
  h += box(18.9, 19, 163.4, 47.5, ''); h += cal('inc_ab_txt', 28, 31, 145, 16, 'ctr printonly') + hl(28, 47.4, 145) + lbl('ABILITÀ DA INCANTATORE', 41.4, 50, 8.4);
  h += `<select class="f sel noprint" data-b="opt.inc_ab" style="${P(28, 29, 145, 18)}" title="${t('ABILITÀ DA INCANTATORE')}"></select>`;
  h += box(18.9, 75, 163.4, 57.5, 'BONUS PER COLPIRE', { tt: 4.5 }) + `<i class="pill" style="${P(62, 97, 77, 33)}"></i>` + cal('inc_hit', 62, 97, 77, 33, 'pillin');
  h += box(18.9, 141, 163.4, 57.5, 'TIRO SALVEZZA', { tt: 4.5 }) + `<i class="pill" style="${P(62, 163, 77, 33)}"></i>` + cal('inc_cd', 62, 163, 77, 33, 'pillin');
  h += box(18.9, 208, 163.4, 47.5, ''); h += inp('t.cambio', 28, 220, 145, 16, 'ctr') + hl(28, 236.4, 145) + lbl('CAMBIO INCANTESIMI', 41.4, 238.9, 8.4);
  h += box(18.9, 274, 163.4, 213.5, 'SLOT INCANTESIMO', { fs: 13.6, tu: 28, tt: 9.3 });
  h += lbl('LVL', 28, 315.8, 8.4, { w: 33 }) + lbl('TOTALI', 61, 315.8, 8.4, { w: 42 }) + lbl('SPESI', 103, 315.8, 8.4, { w: 68 });
  h += vl(61, 311, 166) + vl(103, 311, 166) + hl(28, 323, 143);
  for (let l = 1; l <= 9; l++) {
    const line = 323 + 17 * l;
    h += lbl(String(l), 28, line - 7.2, 8.4, { w: 33 }) + cal('slot_' + l, 62, line - 14.5, 41, 13, 'ctr') +
      `<div class="stars" id="sl${l}" style="left:106px;top:${line - 9.5}px;width:66px;height:13px"></div>` + hl(28, line, 143);
  }
  h += box(18.9, 497, 163.4, 47.5, ''); h += cal('ric', 24, 502, 153, 21, 'ctr xs3') + hl(28, 525, 145) + lbl('RICARICA SLOT INCANTESIMO', 41.4, 526.7, 8.4);
  // inventario: 25 righe (603,8 … 1029,2)
  h += box(18.9, 570.2, 163.4, INV_BOTTOM - 570.2, 'INVENTARIO', { fs: 14, tu: 29.1, tt: 8.7, ins: 9.4, dx: -4.9 });
  h += `<span class="wtot" data-fill="peso" title="${t('Peso trasportato')}" style="left:24px;top:1033.5px"></span><button class="addrow noprint" data-act="add:inv" style="left:160px;top:574px" title="${t('Aggiungi riga')}">＋</button>`;
  h += invHead(20.5, 161, 599.4);
  const n = c.inv.length; let rows = ruleBg(18.9, INV_Y, 163.4, n + 1);
  c.inv.forEach((r, i) => { rows += invRow(c, i, 20.5, INV_Y + i * PITCH, 161); });
  h += scl('inv', 19.5, INV_Y, 170, INV_BOTTOM - 1 - INV_Y, rows, PITCH * n);
  // denaro (pagina 2, sotto l'inventario)
  h += box(18.9, 1052.5, 163.4, 51, 'DENARO', { ins: 5.6, tu: 18.9, tt: 3.3, dx: 2.5 });
  [['mr', 'MR', 35.2], ['ma', 'MA', 67.85], ['me', 'ME', 100.6], ['mo', 'MO', 133.35], ['mp', 'MP', 166]].forEach(([k, nm, cx]) => {
    h += lbl(nm, cx - 18, 1074, 8.4, { w: 36 }) + inp('t.' + k, cx - 15.5, 1085.5, 31, 15, 'coin');
  });
  [[51.5, '(X10)'], [84.2, '(X5)'], [117, '(X2)'], [149.7, '(X10)']].forEach(([vx, f]) => { h += vl(vx, 1082.8, 21.3) + lbl(f, vx - 18, 1075.4, 5.6, { w: 36 }); });
  h += spellBox(c);
  return h;
}
/* Fogli di sola stampa: sullo schermo le liste scorrono; in PDF le righe oltre la finestra visibile vanno su pagine di continuazione. */
const usedAtt = (c, i) => { const r = c.att[i]; return !!(r && (r.n || r.lib || r.notes)) || Object.keys(c.ov).some((k) => k.startsWith(`att:${i}:`)); };
const usedInv = (r) => !!(r && (r.n || r.lib || r.note));
const usedInc = (r) => !!(r && (r.n || r.lib || r.note || r.lvl));
const lastIdx = (arr, f) => { for (let i = arr.length - 1; i >= 0; i--) if (f(i)) return i; return -1; };
function ppAtt(c) {
  const last = lastIdx(c.att, (i) => usedAtt(c, i)); let h = ''; const per = 35, k = { n: [30, 190], h: [232, 64], d: [308, 204], o: [524, 235] };
  for (let s = ATT_VIS, p = 0; s <= last; s += per, p++) {
    let b = box(18.9, 19, 756, 1084.5, 'ATTACCHI (continua)', { fs: 16.8, tu: 28.3, tt: 7.5, ins: 9 });
    b += lbl('NOME', 30, 58, 11.2, { w: 190 }) + lbl('TIRO PER COLPIRE', 232, 53.5, 11.2, { w: 64, c: 'two' }) + lbl('DANNI E TIPOLOGIA', 308, 58, 11.2, { w: 204 }) + lbl('APPUNTI', 524, 58, 11.2, { w: 235 });
    b += hl(18.9, 79.5, 756) + vl(225, 52, 1051.5) + vl(302.5, 52, 1051.5) + vl(517.5, 52, 1051.5);
    for (let i = s; i < Math.min(c.att.length, s + per); i++) b += attRow(i, 80 + ATT_P * (i - s), k, null);
    h += `<section class="page pp" data-pg="pa${p}" data-label="Attacchi (continua)">${b}</section>`;
  }
  return h;
}
function ppInc(c) {
  let h = ''; const nb = Math.ceil(c.inc.length / 40);
  let last = 0; for (let b = 1; b < nb; b++) if (c.inc.slice(b * 40, b * 40 + 40).some(usedInc)) last = b;
  for (let b = 1; b <= last; b++) h += `<section class="page pp" data-pg="2p${b}" data-label="Incantesimi">${spellHead(false) + spellBlock(c, b, 0, true)}</section>`;
  return h;
}
function ppInv(c) {
  let h = ''; const last = lastIdx(c.inv, (i) => usedInv(c.inv[i])), first = MIN_INV, per = 2 * 56;
  for (let s = first, p = 0; s <= last; s += per, p++) {
    let b = box(18.9, 19, 756, 1084.5, 'INVENTARIO (continua)', { fs: 14, tu: 28, tt: 9.3, ins: 9 });
    for (let k = 0; k < per; k++) {
      const i = s + k; if (i >= c.inv.length) break;
      const col = k < 56 ? 0 : 1, row = k % 56;
      b += hl(26 + col * 372, 52 + (row + 1) * 18.4, 350) + invRow(c, i, 26 + col * 372, 52 + row * 18.4, 350, false);
    }
    h += `<section class="page pp" data-pg="inv${p}" data-label="Inventario (continua)">${b}</section>`;
  }
  return h;
}

/* ------------------------------------------------------------ PAGINA 3 */
function pg3(c) {
  let h = `<svg class="deco" viewBox="0 0 794 1123"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M26,416L43,453.3H259L277,416"/></g><g fill="none" stroke="currentColor" stroke-width="1"><path d="M46,448.3H256.7"/></g></svg>`;
  h += box(18.9, 19, 264.6, 396.7, '');
  h += `<div class="imgbox" id="imgbox" style="${P(37, 38, 228, 303)}"><div class="imgph">${t('IMMAGINE DEL PERSONAGGIO')}</div><img alt="" draggable="false"><div class="imgctl noprint"></div></div>`;
  h += hl(28, 359, 245) + inp('t.altezza', 28, 364, 121, 17, 'l') + hl(28, 381, 121) + lbl('ALTEZZA E TAGLIA', 35.8, 381.2, 8.4);
  h += inp('t.capelli', 165, 364, 108, 17, 'l') + hl(165, 381, 108) + lbl('CAPELLI E OCCHI', 165.8, 381.2, 8.4);
  h += inp('t.peso', 28, 385, 121, 17, 'l') + hl(28, 402, 121) + lbl('ETÀ E PESO', 35.4, 404.8, 8.4);
  h += inp('t.carnagione', 165, 385, 108, 17, 'l') + hl(165, 402, 108) + lbl('CARNAGIONE', 165.8, 403.8, 8.4);
  h += inp('t.imgnome', 52, 420.5, 199, 27, 'ctr imgname');
  // condizioni (testo identico al PDF)
  h += box(18.9, 476, 264.6, 627.5, 'CONDIZIONI', { fs: 16.8, tu: 28, tt: 8, ins: 9 });
  h += '<div class="clist" style="left:31.7px;top:513.1px;width:241px">';
  CONDITIONS.forEach(([id, n], i) => { const [cy, ls] = CONDLAYOUT[i]; h += `<div class="crow" style="top:${f1(cy - 513.1)}px"><i class="pc" data-cond="${id}"></i><b>${t(n)}${i === 14 ? '' : ':'}</b><span>${ls.map(esc).join('<br>')}</span></div>`; });
  h += '</div>';
  const tb = (x, y, H, title, bind, first, n) => box(x, y, 454, H, title, { fs: 16.8, tu: 28.3, tt: 8, ins: 9 }) + ruleBg(x, first, 454, n) + ruled(bind, x + 5, first, 444, n);
  h += tb(321, 19, 434.5, 'BACKGROUND DEL PERSONAGGIO', 't.bg', 54, 24);
  h += tb(321, 476, 189, 'CARATTERE DEL PERSONAGGIO', 't.carattere', 513, 9);
  h += tb(321, 684, 211.5, 'OBIETTIVI E IDEALI', 't.obiettivi', 719, 11);
  h += tb(321, 914, 189.5, 'LEGAMI E DIFETTI', 't.legami', 957, 9);
  return h;
}

/* ------------------------------------------------------------ PAGINA 4 (sola lettura) */
function pg4(c) {
  const a = R.pg4(c); let h = '';
  const LBL = { hit: (v) => 'Tiro per colpire ' + v, dmg: (v) => 'Danni ' + v };
  PG4.forEach((s, si) => {
    h += box(18.9, s.y, 756, s.h, s.t, { fs: 16.8, tu: 28.3, tt: 7.5, ins: 9 });
    h += `<div class="rules4" style="${P(29.4, s.y, 735, s.h)}">`;
    s.p.forEach((txt, pi) => {
      const [py, nl] = PG4LAY[si][pi], top = py - 0.8 - s.y;
      h += `<p style="top:${f1(top)}px">${esc(txt)}</p>`;
      // valori calcolati per il personaggio attivo: in piccolo, nello spazio vuoto sotto il paragrafo (il testo del PDF resta identico)
      const vals = [];
      PG4_NOTES.forEach(([ph, key]) => {
        if (txt.includes(ph) && a[key]) { const v = LBL[key] ? LBL[key](a[key]) : a[key]; if (!vals.includes(v)) vals.push(v); }
      });
      if (vals.length) h += `<div class="ann" style="top:${f1(top + nl * 12.8 + 0.5)}px">${vals.map(esc).join(' · ')}</div>`;
    });
    h += '</div>';
  });
  return h;
}

function pagesHTML(c, res) {
  const pg = (id, label, inner) => `<section class="page" data-pg="${id}" data-label="${label}">${inner}</section>`;
  return pg('1', 'Scheda', pg1(c, res)) + ppAtt(c) + pg('2', 'Incantesimi', pg2(c)) + ppInc(c) + ppInv(c) + pg('3', 'Background', pg3(c)) + pg('4', 'Regole', pg4(c));
}
