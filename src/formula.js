'use strict';
/* ====== FORMULE: "des + comp", "8 + comp + int", "1d8 + for + 1 tagliente" ======
   Variabili (modificatori): for des cos int sag car  (anche str dex con wis cha)
   comp = bonus competenza · liv = livello totale · pen = penalità d20 da Indebolito
   Operatori + - * / ( ) e funzioni min max floor ceil round abs. I numeri decimali usano il punto. */

const FX = {};
const fxNorm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const FX_ALIAS = { for: 'for', str: 'for', forza: 'for', des: 'des', dex: 'des', destrezza: 'des', cos: 'cos', con: 'cos', costituzione: 'cos', int: 'int', intelligenza: 'int', sag: 'sag', wis: 'sag', saggezza: 'sag', car: 'car', cha: 'car', carisma: 'car' };

FX.tokenize = (src) => {
  const out = []; let i = 0; const s = String(src);
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    let m;
    if ((m = /^(\d*)[dD](\d+)(?![A-Za-zÀ-ÿ_\d])/.exec(s.slice(i)))) { out.push({ t: 'dice', n: m[1] ? +m[1] : 1, d: +m[2], s: i, e: i + m[0].length }); i += m[0].length; continue; }
    if ((m = /^\d+(\.\d+)?/.exec(s.slice(i)))) { out.push({ t: 'num', v: parseFloat(m[0]), s: i, e: i + m[0].length }); i += m[0].length; continue; }
    if ((m = /^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_']*/.exec(s.slice(i)))) { out.push({ t: 'id', v: fxNorm(m[0]), s: i, e: i + m[0].length }); i += m[0].length; continue; }
    const op = { '+': '+', '-': '-', '−': '-', '–': '-', '*': '*', '×': '*', '/': '/', '÷': '/', '(': '(', ')': ')', ',': ',', ';': ',' }[ch];
    if (op) { out.push({ t: 'op', v: op, s: i, e: i + 1 }); i++; continue; }
    out.push({ t: 'bad', s: i, e: i + 1 }); i++;
  }
  return out;
};

const FX_FN = { min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round, abs: Math.abs };

// parser ricorsivo su st = { t: token[], p: indice, ctx }
function fxExpr(st) {
  let v = fxTerm(st);
  while (st.p < st.t.length && st.t[st.p].t === 'op' && (st.t[st.p].v === '+' || st.t[st.p].v === '-')) { const o = st.t[st.p++].v; const r = fxTerm(st); v = o === '+' ? v + r : v - r; }
  return v;
}
function fxTerm(st) {
  let v = fxUnary(st);
  while (st.p < st.t.length && st.t[st.p].t === 'op' && (st.t[st.p].v === '*' || st.t[st.p].v === '/')) { const o = st.t[st.p++].v; const r = fxUnary(st); v = o === '*' ? v * r : v / r; }
  return v;
}
function fxUnary(st) {
  const k = st.t[st.p]; if (!k) throw new Error('fine');
  if (k.t === 'op' && (k.v === '-' || k.v === '+')) { st.p++; const v = fxUnary(st); return k.v === '-' ? -v : v; }
  return fxPrimary(st);
}
function fxPrimary(st) {
  const k = st.t[st.p++]; if (!k) throw new Error('fine');
  if (k.t === 'num') return k.v;
  if (k.t === 'op' && k.v === '(') { const v = fxExpr(st); const c = st.t[st.p++]; if (!c || c.v !== ')') throw new Error('parentesi'); return v; }
  if (k.t === 'id') {
    if (FX_FN[k.v] && st.t[st.p] && st.t[st.p].v === '(') {
      st.p++; const args = [];
      if (st.t[st.p] && st.t[st.p].v === ')') st.p++;
      else { for (;;) { args.push(fxExpr(st)); const c = st.t[st.p++]; if (!c) throw new Error('parentesi'); if (c.v === ')') break; if (c.v !== ',') throw new Error('argomenti'); } }
      return FX_FN[k.v](...args);
    }
    const a = FX_ALIAS[k.v]; if (a && st.ctx[a] !== undefined) return st.ctx[a];
    if (st.ctx[k.v] !== undefined) return st.ctx[k.v];
    const al = { competenza: 'comp', prof: 'comp', pb: 'comp', livello: 'liv', lvl: 'liv', penalita: 'pen' }[k.v]; if (al && st.ctx[al] !== undefined) return st.ctx[al];
    throw new Error('sconosciuto:' + k.v);
  }
  throw new Error('inatteso');
}

/* Valuta il testo. kind: 'sgn' (+N), 'num' (N), 'dice' (dadi + costante + testo finale).
   Ritorna { ok, text, value } oppure { ok:false } (testo non valido). */
FX.run = (text, ctx, kind) => {
  const src = String(text ?? '').trim(); if (!src) return { ok: true, empty: true, text: '' };
  const toks = FX.tokenize(src); if (toks.some((k) => k.t === 'bad')) return kind === 'dice' ? { ok: true, plain: true, text: src } : { ok: false };
  if (kind !== 'dice') {
    const st = { t: toks, p: 0, ctx };
    try {
      const v = fxExpr(st); if (st.p < toks.length) return { ok: false };
      const n = Math.floor(v + 1e-9); if (!Number.isFinite(n)) return { ok: false };
      return { ok: true, value: n, text: kind === 'sgn' ? (n >= 0 ? '+' + n : '-' + Math.abs(n)) : String(n) };
    } catch (e) { return { ok: false }; }
  }
  // modalità dadi: somma di termini con segno; i dadi restano dadi, il resto è numerico; il testo finale è conservato
  let p = 0, konst = 0; const dice = []; let started = false;
  while (p < toks.length) {
    let sg = 1, q = p;
    if (toks[q].t === 'op' && (toks[q].v === '+' || toks[q].v === '-')) { sg = toks[q].v === '-' ? -1 : 1; q++; }
    else if (started) break;
    if (!toks[q]) break;
    if (toks[q].t === 'dice' && !(toks[q + 1] && toks[q + 1].t === 'op' && (toks[q + 1].v === '*' || toks[q + 1].v === '/'))) { dice.push({ sg, n: toks[q].n, d: toks[q].d }); p = q + 1; started = true; continue; }
    const st = { t: toks, p: q, ctx };
    try { const v = fxTerm(st); konst += sg * v; p = st.p; started = true; }
    catch (e) { if (!started) return { ok: true, plain: true, text: src }; break; }
  }
  if (!started) return { ok: true, plain: true, text: src };
  const rest = p < toks.length ? src.slice(toks[p].s).trim() : '';
  const k = Math.floor(konst + 1e-9);
  let out = dice.map((d, i) => `${d.sg < 0 ? '-' : i ? '+' : ''}${d.n}d${d.d}`).join('');
  if (out) { if (k) out += (k > 0 ? '+' : '-') + Math.abs(k); } else out = String(k);
  return { ok: true, value: k, text: out + (rest ? ' ' + rest : '') };
};

// il tipo di risultato di ogni campo calcolato
FX.kind = (key) => {
  if (/^(sk_|sal_)/.test(key) || key === 'ini' || key === 'prof' || key === 'inc_hit' || /^att:\d+:hit$/.test(key)) return 'sgn';
  if (key === 'ca' || key === 'pass' || key === 'inc_cd' || /^inc:\d+:cd$/.test(key)) return 'num';
  if (/^att:\d+:dmg$/.test(key)) return 'dice';
  return null;
};
FX.has = (key) => !!FX.kind(key);
