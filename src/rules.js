'use strict';
/* ====== REGOLE E CALCOLI (D&D 5.5e / 2024) ====== */

const $n = (v, d = 0) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : d; };
const modOf = (s) => Math.floor(($n(s, 10) - 10) / 2);
const sgn = (n) => (n >= 0 ? '+' + n : '-' + Math.abs(n));
const fmtM = (n) => String(Math.round(n * 100) / 100).replace('.', ',');   // metri/pesi con virgola

let LIBRARY = { custom: [], over: {} };   // impostata da app.js; over = modifiche agli oggetti di base (stesso id)
const libAll = () => [...BASE_WEAPONS, ...BASE_ARMORS].map((b) => (LIBRARY.over && LIBRARY.over[b.id]) || b).concat(LIBRARY.custom || []);
const libGet = (id) => (id ? libAll().find((i) => i.id === id) || null : null);

const R = {};
R.liv = (c) => c.classi.reduce((a, k) => a + Math.max(0, $n(k.lv)), 0);
R.prof = (c) => 2 + Math.floor((Math.max(R.liv(c), 1) - 1) / 4);
R.score = (c, a) => c.t['pt_' + a];
R.mod = (c, a) => modOf(c.t['pt_' + a]);
R.exh = (c) => { const v = c.cond.indebolito; return typeof v === 'number' ? v : v ? 1 : 0; };
R.pen = (c) => 2 * R.exh(c);                      // penalità ai tiri d20 per Indebolito
R.classInfo = (k) => { const b = CLASSES[k.cls] || {}; return { dv: $n(k.dv, b.dv || 8), lancio: k.lancio || b.lancio || 'none', ab: k.ab || b.ab || null }; };

/* ---- Valore calcolato di un campo (chiave -> valore automatico) ---- */
R.skillBonus = (c, id, pen = true) => {
  const [, ab] = SKILLS[id];
  const st = $n(c.comp.abil[id], 0);
  const base = R.mod(c, ab) + R.prof(c) * st;
  return base - (pen ? R.pen(c) : 0);
};
R.saveBonus = (c, a) => R.mod(c, a) + R.prof(c) * ($n(c.comp.sal[a]) ? 1 : 0) - R.pen(c);
R.ov = (c, key) => (c.ov[key] !== undefined && c.ov[key] !== '' ? c.ov[key] : undefined);
// valore finale numerico di un campo calcolato (override se presente)
R.val = (c, key) => {
  const o = R.ov(c, key); if (o === undefined) return $n(R.calc(c, key));
  const kd = FX.kind(key); if (kd) { const f = FX.run(o, R.ctx(c), kd); if (f.ok && f.value !== undefined) return f.value; }
  return $n(o);
};

R.speedBase = (c) => $n(c.t.vel, NaN);
R.speedEff = (c) => {
  const b = R.speedBase(c); if (!Number.isFinite(b)) return NaN;
  if (SPEED_ZERO.some((k) => c.cond[k])) return 0;
  return Math.max(0, b - 1.5 * R.exh(c));
};

R.incAb = (c) => {
  if (c.opt.inc_ab && c.opt.inc_ab !== 'auto') return c.opt.inc_ab;
  for (const k of c.classi) { const i = R.classInfo(k); if (i.lancio !== 'none' && i.ab) return i.ab; }
  return null;
};
R.hasCaster = (c) => c.classi.some((k) => R.classInfo(k).lancio !== 'none');

/* Slot: livello da incantatore = pieni + metà(arr. su) + terzo(arr. giù); il Patto è separato */
R.slots = (c) => {
  let cl = 0, pl = 0;
  for (const k of c.classi) {
    const lv = Math.max(0, $n(k.lv)), t = R.classInfo(k).lancio;
    if (t === 'full') cl += lv; else if (t === 'half') cl += Math.ceil(lv / 2); else if (t === 'third') cl += Math.floor(lv / 3); else if (t === 'patto') pl += lv;
  }
  const row = cl > 0 ? SLOT_FULL[Math.min(20, cl) - 1] : [];
  const n = Array.from({ length: 9 }, (_, i) => row[i] || 0);
  const p = pl > 0 ? PATTO[Math.min(20, pl) - 1] : [0, 0];
  return { n, patto: { n: p[0], lv: p[1] }, casterLv: cl, pattoLv: pl };
};
R.slotTotal = (c, l) => { const o = R.ov(c, 'slot_' + l); return Math.max(0, o !== undefined ? Math.floor($n(o)) : R.slots(c).n[l - 1]); };
R.pattoAt = (c, l) => { const s = R.slots(c).patto; return s.n > 0 && s.lv === l ? s.n : 0; };

R.hpMaxAuto = (c) => {
  let tot = 0, first = true; const cm = R.mod(c, 'cos');
  for (const k of c.classi) {
    const dv = R.classInfo(k).dv;
    for (let i = 0; i < Math.max(0, $n(k.lv)); i++) { tot += (first ? dv : Math.floor(dv / 2) + 1) + cm; first = false; }
  }
  return Math.max(0, tot);
};
R.hpMax = (c) => R.val(c, 'pf_max');
R.hpCur = (c) => R.val(c, 'pf_att');
R.hitDiceText = (c) => {
  const m = {}; c.classi.forEach((k) => { const d = R.classInfo(k).dv; m[d] = (m[d] || 0) + Math.max(0, $n(k.lv)); });
  return Object.keys(m).sort((a, b) => b - a).filter((d) => m[d] > 0).map((d) => m[d] + 'd' + d).join(' + ') || '—';
};

R.armorClass = (c) => {
  const dm = R.mod(c, 'des'); let base = null, shield = 0, bonus = 0;
  for (const r of c.inv) {
    if (!r.eq) continue; const it = libGet(r.lib); if (!it) continue;
    if (it.tipo === 'armatura') {
      if (it.arm === 'scudo') shield += $n(it.ca, 2);
      else if (base === null) base = $n(it.ca) + (it.arm === 'pesante' ? 0 : it.arm === 'media' ? Math.min(dm, 2) : dm);
    }
    bonus += $n(it.cabonus);
  }
  if (base === null) {
    const m = c.opt.ca_mode || 'standard';
    base = m === 'barbaro' ? 10 + dm + R.mod(c, 'cos') : m === 'monaco' ? 10 + dm + R.mod(c, 'sag') : m === 'mago' ? 13 + dm : 10 + dm;
  }
  return base + shield + bonus + $n(c.opt.ca_bonus);
};

R.attack = (c, row) => {
  const it = libGet(row.lib); if (!it) return null;
  if (it.tipo === 'arma') {
    const fin = /accurata/i.test(it.prop || ''), ab = it.dist ? 'des' : fin ? (R.mod(c, 'des') > R.mod(c, 'for') ? 'des' : 'for') : 'for';
    const m = R.mod(c, ab), mg = $n(it.bonus);
    const dm = m + mg;
    return { hit: sgn(m + mg + R.prof(c) - R.pen(c)), dmg: it.dado + (dm ? (dm > 0 ? '+' : '-') + Math.abs(dm) : '') + ' ' + it.tipoDanno, note: it.prop || '' };
  }
  if (it.tipo === 'incantesimo') {
    const ab = R.incAb(c); const hit = ab ? sgn(R.mod(c, ab) + R.prof(c) - R.pen(c)) : '';
    return { hit: it.attacco === false ? '' : hit, dmg: it.danni || '', note: [it.gittata, it.ts ? `TS ${String(it.ts).toUpperCase()} CD ${R.val(c, 'inc_cd')}` : ''].filter(Boolean).join(' · ') };
  }
  return null;
};

R.weight = (c) => c.inv.reduce((a, r) => a + $n(r.q, 1) * $n(r.w, 0) * (r.n || r.lib ? 1 : 0), 0);

/* Registro dei calcoli: chiave -> valore automatico (stringa/numero) */
R.calc = (c, key) => {
  if (key === 'liv') return R.liv(c);
  if (key === 'prof') return sgn(R.prof(c));
  if (key === 'ini') return sgn(R.mod(c, 'des') - R.pen(c));
  if (key === 'ca') return R.armorClass(c);
  if (key === 'pass') return 10 + R.skillBonus(c, 'percezione', false);
  if (key === 'pf_max') return R.hpMaxAuto(c);
  if (key === 'pf_att') return R.hpMax(c);
  if (key === 'dv_max') return R.liv(c);
  if (key === 'inc_ab_txt') { const a = R.incAb(c); return a ? ABIL_SHORT[a] : ''; }
  if (key === 'inc_hit') { const a = R.incAb(c); return a ? sgn(R.mod(c, a) + R.prof(c) - R.pen(c)) : ''; }
  if (key === 'inc_cd') { const a = R.incAb(c); return a ? 8 + R.mod(c, a) + R.prof(c) - R.pen(c) : ''; }
  if (key === 'ric') {
    const ids = c.classi.map((k) => k.cls); const out = ['Riposo lungo'];
    if (c.classi.some((k) => R.classInfo(k).lancio === 'patto')) out.push('Patto: riposo breve');
    if (ids.includes('mago')) out.push('Recupero Arcano: riposo breve');
    return out.join(' · ');
  }
  if (key.startsWith('sal_')) { const a = key.slice(4); return sgn(R.saveBonus(c, a)); }
  if (key.startsWith('sk_')) return sgn(R.skillBonus(c, key.slice(3)));
  if (key.startsWith('slot_')) return R.slots(c).n[$n(key.slice(5)) - 1] || 0;
  if (key.startsWith('att:')) { const [, i, f] = key.split(':'); const r = c.att[+i]; const a = r && R.attack(c, r); return a ? a[f] : ''; }
  if (key.startsWith('inc:')) { const r = c.inc[+key.split(':')[1]]; return r && r.ts ? R.val(c, 'inc_cd') : ''; }   // CD del tiro salvezza di un incantesimo
  return '';
};

/* ---- Danni, resistenze, riposi ---- */
R.applyDamage = (c, amount, type) => {
  const st = c.res[type] || 'n'; let a = Math.max(0, Math.floor($n(amount)));
  let how = '';
  if (st === 'imm') { a = 0; how = 'immunità'; }
  else if (st === 'res') { a = Math.floor(a / 2); how = 'resistenza: dimezzato'; }
  else if (st === 'vul') { a = a * 2; how = 'vulnerabilità: raddoppiato'; }
  const out = { subiti: a, how, temp: 0, pf: 0, zero: false, morto: false };
  let temp = $n(c.t.pf_temp);
  const t = Math.min(temp, a); temp -= t; out.temp = t; c.t.pf_temp = temp ? String(temp) : '';
  const rest = a - t; const cur = R.hpCur(c); const max = R.hpMax(c);
  const nv = Math.max(0, cur - rest); out.pf = cur - nv; c.ov.pf_att = String(nv);
  if (nv === 0 && cur > 0) out.zero = true;
  if (rest - cur >= max && max > 0 && cur > 0) out.morto = true;   // morte istantanea: danni residui >= PF massimi
  return out;
};
R.heal = (c, amount) => {
  const a = Math.max(0, Math.floor($n(amount))); const cur = R.hpCur(c), max = R.hpMax(c);
  const nv = Math.min(max, cur + a); c.ov.pf_att = String(nv);
  if (cur === 0 && nv > 0) c.morte = { s: [0, 0, 0], f: [0, 0, 0] };
  return nv - cur;
};
R.tempHp = (c, amount) => { const a = Math.max(0, Math.floor($n(amount))); if (a > $n(c.t.pf_temp)) c.t.pf_temp = String(a); };

R.longRest = (c) => {
  c.ov.pf_att = String(R.hpMax(c)); c.t.pf_temp = '';
  c.morte = { s: [0, 0, 0], f: [0, 0, 0] };
  c.spesi = {}; c.spesiP = 0;
  const max = R.val(c, 'dv_max'); const rec = Math.max(1, Math.floor(max / 2));
  c.t.dv_spesi = String(Math.max(0, $n(c.t.dv_spesi) - rec));
  const e = R.exh(c); if (e > 0) { if (e - 1 <= 0) delete c.cond.indebolito; else c.cond.indebolito = e - 1; }
};
R.shortRest = (c) => { c.spesiP = 0; };

/* ---- Annotazioni numeriche della pagina 4 ---- */
R.pg4 = (c) => {
  const sv = R.speedEff(c), sb = R.speedBase(c), f = R.mod(c, 'for'), fs = $n(c.t.pt_for, 10), pb = R.prof(c);
  const m = (x) => (Number.isFinite(x) ? fmtM(x) + ' m' : null);
  const alto = Math.max(0, 3 + f) * 30, lungo = Math.max(0, fs) * 30;
  return {
    half: Number.isFinite(sv) ? '= ' + m(sv / 2) : null, dbl_b: Number.isFinite(sb) ? '= ' + m(sb * 2) : null, half_b: Number.isFinite(sb) ? '= ' + m(sb / 2) : null,
    alto: `= ${alto} cm (da fermo ${alto / 2})`, lungo: `= ${lungo} cm (da fermo ${lungo / 2})`,
    hit: sgn(f + pb - R.pen(c)), dmg: String(Math.max(0, 1 + f)), cd: 'CD ' + (8 + f + pb),
  };
};

/* ====== FORMULE DEI CAMPI CALCOLATI ====== */
R.ctx = (c) => ({ for: R.mod(c, 'for'), des: R.mod(c, 'des'), cos: R.mod(c, 'cos'), int: R.mod(c, 'int'), sag: R.mod(c, 'sag'), car: R.mod(c, 'car'), comp: R.prof(c), liv: R.liv(c), pen: R.pen(c) });
const stTerm = (st) => (st >= 2 ? ' + comp*2' : st === 1 ? ' + comp' : '');
// formula automatica (testo) di un campo; null se il campo non ha una formula (es. slot, PF)
R.formula = (c, key) => {
  const pen = R.pen(c) ? ' - pen' : '';
  if (key === 'prof') return '2 + floor((liv - 1) / 4)';
  if (key === 'ini') return 'des' + pen;
  if (key === 'pass') return '10 + sag' + stTerm($n(c.comp.abil.percezione));
  if (key.startsWith('sk_')) { const id = key.slice(3); return SKILLS[id] ? SKILLS[id][1] + stTerm($n(c.comp.abil[id])) + pen : null; }
  if (key.startsWith('sal_')) { const a = key.slice(4); return a + ($n(c.comp.sal[a]) ? ' + comp' : '') + pen; }
  if (key === 'inc_hit') { const a = R.incAb(c); return a ? a + ' + comp' + pen : null; }
  if (key === 'inc_cd') { const a = R.incAb(c); return a ? '8 + ' + a + ' + comp' + pen : null; }
  if (key === 'ca') return R.acFormula(c);
  if (/^inc:\d+:cd$/.test(key)) return R.formula(c, 'inc_cd');
  const m = /^att:(\d+):(hit|dmg)$/.exec(key);
  if (m) {
    const row = c.att[+m[1]], it = row && libGet(row.lib); if (!it) return null;
    if (it.tipo === 'arma') {
      const fin = /accurata/i.test(it.prop || ''), ab = it.dist ? 'des' : fin ? (R.mod(c, 'des') > R.mod(c, 'for') ? 'des' : 'for') : 'for', mg = $n(it.bonus);
      if (m[2] === 'hit') return ab + ' + comp' + (mg ? (mg > 0 ? ' + ' : ' - ') + Math.abs(mg) : '') + pen;
      return `${it.dado} + ${ab}${mg ? (mg > 0 ? ' + ' : ' - ') + Math.abs(mg) : ''} ${it.tipoDanno}`;
    }
    if (it.tipo === 'incantesimo') {
      if (m[2] === 'dmg') return it.danni || null;
      const ab = R.incAb(c); return it.attacco === false || !ab ? null : ab + ' + comp' + pen;
    }
  }
  return null;
};
R.acFormula = (c) => {
  let base = null, shield = 0, bonus = 0;
  for (const r of c.inv) {
    if (!r.eq) continue; const it = libGet(r.lib); if (!it) continue;
    if (it.tipo === 'armatura') {
      if (it.arm === 'scudo') shield += $n(it.ca, 2);
      else if (base === null) base = it.arm === 'pesante' ? String($n(it.ca)) : it.arm === 'media' ? `${$n(it.ca)} + min(des, 2)` : `${$n(it.ca)} + des`;
    }
    bonus += $n(it.cabonus);
  }
  if (base === null) { const m = c.opt.ca_mode || 'standard'; base = m === 'barbaro' ? '10 + des + cos' : m === 'monaco' ? '10 + des + sag' : m === 'mago' ? '13 + des' : '10 + des'; }
  bonus += $n(c.opt.ca_bonus);
  return base + (shield ? ' + ' + shield : '') + (bonus ? (bonus > 0 ? ' + ' : ' - ') + Math.abs(bonus) : '');
};
// testo mostrato nel campo: risultato della formula personalizzata, altrimenti il valore automatico
R.shown = (c, key) => {
  const o = R.ov(c, key); if (o === undefined) return String(R.calc(c, key));
  const kd = FX.kind(key); if (!kd) return String(o);
  const f = FX.run(o, R.ctx(c), kd); return f.ok ? f.text : String(o);
};
R.fxBad = (c, key) => { const o = R.ov(c, key), kd = FX.kind(key); if (o === undefined || !kd) return false; return !FX.run(o, R.ctx(c), kd).ok; };
// nome leggibile del campo (per la finestrella della formula)
R.fxLabel = (c, key) => {
  if (key === 'prof') return 'BONUS COMPETENZA'; if (key === 'ini') return 'BONUS INIZIATIVA'; if (key === 'ca') return 'CLASSE ARMATURA'; if (key === 'pass') return 'PERCEZIONE PASSIVA';
  if (key === 'inc_hit') return 'BONUS PER COLPIRE (incantesimi)'; if (key === 'inc_cd') return 'CD TIRO SALVEZZA (incantesimi)';
  if (key.startsWith('sk_')) return SKILLS[key.slice(3)] ? SKILLS[key.slice(3)][0] : key;
  const mc = /^inc:(\d+):cd$/.exec(key); if (mc) return 'CD TIRO SALVEZZA · ' + ((c.inc[+mc[1]] && c.inc[+mc[1]].n) || '#' + (+mc[1] + 1));
  if (key.startsWith('sal_')) return 'TIRO SALVEZZA ' + (ABIL_N[key.slice(4)] || '');
  const m = /^att:(\d+):(hit|dmg)$/.exec(key); if (m) return (m[2] === 'hit' ? 'TIRO PER COLPIRE' : 'DANNI E TIPOLOGIA') + ' · ' + ((c.att[+m[1]] && c.att[+m[1]].n) || '#' + (+m[1] + 1));
  return key;
};

