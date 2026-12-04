'use strict';
/* ====== TESTO FORMATTATO (per porzione di testo) e FORMULE NEL TESTO ======
   Nei campi di testo lunghi ogni parte del testo può avere la propria formattazione (grassetto, corsivo, sottolineato, barrato,
   apice/pedice, colore, font, dimensione). Il valore salvato resta una semplice stringa:
     - testo senza formattazione  -> testo semplice (come nelle versioni precedenti)
     - testo formattato           -> "<!--rt-->" + HTML ripulito (solo i tag/stili consentiti qui sotto)
   Formule nel testo: {des + comp}, {8 + comp + int}, {1d8 + for}, {+des + comp} (con segno) vengono sostituite dal risultato
   quando il campo non è in modifica; cliccando sul risultato si torna alla formula. */

const RT_MARK = '<!--rt-->';
const RT_COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s,.%]+\)|[a-z]{3,20})$/i;
const RT_FAMILY = /^[\w\s,'"\-.]+$/;
const RT_SIZE = /^\d+(\.\d+)?px$/;

/* ---------- formule nel testo ---------- */
const FXT = /\{([^{}\n]{1,120})\}/g;
// valuta una singola formula; null se non è una formula valida (il testo resta com'è)
function fxTextOne(expr, ctx) {
  let src = String(expr).trim(), sg = false; if (!src) return null;
  if (src[0] === '+') { sg = true; src = src.slice(1).trim(); }
  if (!/[a-zà-ú0-9]/i.test(src)) return null;
  const r = FX.run(src, ctx, sg ? 'sgn' : 'dice');
  if (!r || !r.ok || r.plain || r.empty) return null;
  return r.text;
}
// sostituisce {formula} nel testo semplice con il risultato
function fxText(str, ctx) {
  if (str == null || str === '' || str.indexOf('{') < 0) return String(str ?? '');
  return String(str).replace(FXT, (m, e) => { const v = fxTextOne(e, ctx); return v === null ? m : v; });
}

/* ---------- pulizia dell'HTML ---------- */
const escH = (s) => String(s).replace(/[&<>]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
const escA = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

function rtStyle(el) {
  const st = el.style, o = [];
  if (st.fontWeight && (st.fontWeight === 'bold' || +st.fontWeight >= 600)) o.push('font-weight:bold');
  if (st.fontStyle === 'italic') o.push('font-style:italic');
  const td = (st.textDecorationLine || st.textDecoration || '');
  if (/underline/.test(td)) o.push('text-decoration:' + (/line-through/.test(td) ? 'underline line-through' : 'underline')); else if (/line-through/.test(td)) o.push('text-decoration:line-through');
  if (st.color && RT_COLOR.test(st.color.trim())) o.push('color:' + st.color.trim());
  if (st.backgroundColor && RT_COLOR.test(st.backgroundColor.trim())) o.push('background-color:' + st.backgroundColor.trim());
  if (st.fontFamily && RT_FAMILY.test(st.fontFamily.trim())) o.push('font-family:' + st.fontFamily.trim().replace(/"/g, "'"));
  if (st.fontSize && RT_SIZE.test(st.fontSize.trim())) o.push('font-size:' + st.fontSize.trim());
  return o.join(';');
}
function rtWalk(node, out) {
  for (const ch of node.childNodes) {
    if (ch.nodeType === 3) { out.push(escH(ch.nodeValue.replace(/ /g, ' ').replace(/​/g, ''))); continue; }
    if (ch.nodeType !== 1) continue;
    const tg = ch.tagName;
    if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|HEAD)$/.test(tg)) continue;
    if (tg === 'BR') { out.push('<br>'); continue; }
    if (ch.classList && ch.classList.contains('fxv')) { out.push(escH('{' + (ch.dataset.f || '') + '}')); continue; }   // risultato di formula -> torna la formula
    if (/^(DIV|P|LI|H[1-6]|TR)$/.test(tg)) {   // blocchi incollati: ogni blocco è una riga
      const before = out.length; rtWalk(ch, out);
      if (out.length > before && !/<br>$/.test(out[out.length - 1])) out.push('<br>'); continue;
    }
    const map = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', SUB: 'sub', SUP: 'sup' };
    let tag = map[tg] || null, style = rtStyle(ch);
    if (tg === 'FONT') { const o = []; if (ch.getAttribute('color') && RT_COLOR.test(ch.getAttribute('color'))) o.push('color:' + ch.getAttribute('color')); if (ch.getAttribute('face') && RT_FAMILY.test(ch.getAttribute('face'))) o.push("font-family:" + ch.getAttribute('face')); if (o.length) style = (style ? style + ';' : '') + o.join(';'); }
    const inner = []; rtWalk(ch, inner); let body = inner.join('');
    if (body === '') continue;
    if (tag) body = `<${tag}>${body}</${tag}>`;
    out.push(style ? `<span style="${escA(style)}">${body}</span>` : body);
  }
}
// HTML qualsiasi -> HTML ripulito (stringa)
function rtClean(html) {
  const doc = new DOMParser().parseFromString('<body>' + String(html) + '</body>', 'text/html'), out = [];
  rtWalk(doc.body, out);
  let s = out.join('');
  return s.replace(/<(b|i|u|s|sub|sup)><\/\1>/g, '');
}
// valore salvato -> HTML da mostrare nel campo (ctx = contesto per le formule: ne mostra il risultato nei "gettoni")
function rtLoad(v, ctx) {
  v = String(v ?? ''); let h;
  if (v.startsWith(RT_MARK)) h = rtClean(v.slice(RT_MARK.length));
  else h = escH(v).replace(/\r?\n/g, '<br>');
  if (h.indexOf('{') >= 0 && ctx) h = rtTokens(h, ctx);
  return /<br>$/.test(h) ? h + '<br>' : h;   // una riga vuota finale deve restare visibile nel campo
}
// {formula} -> <span class="fxv" data-f="formula">risultato</span> (solo nel testo, mai dentro i tag)
function rtTokens(h, ctx) {
  return h.replace(/(<[^>]*>)|\{([^{}<>\n]{1,120})\}/g, (m, tag, e) => {
    if (tag) return tag; const v = fxTextOne(e.replace(/&amp;/g, '&'), ctx); if (v === null) return m;
    return `<span class="fxv" contenteditable="false" data-f="${escA(e)}" title="{${escA(e)}}">${escH(v)}</span>`;
  });
}
// contenuto del campo -> valore da salvare
function rtSave(el) {
  let h = rtClean(el.innerHTML);
  if (/<br>$/.test(h)) h = h.slice(0, -4);                    // il <br> finale è solo il segnaposto del campo
  if (!/<(?!br>)/.test(h)) return rtPlain(h);                 // niente formattazione: testo semplice
  return RT_MARK + h;
}
// HTML ripulito -> testo semplice
function rtPlain(h) {
  const d = document.createElement('div'); d.innerHTML = String(h).replace(/<br>/g, '\n'); return d.textContent;
}
// qualunque valore salvato -> testo semplice (per usi che non sono la visualizzazione)
function rtText(v) { v = String(v ?? ''); return v.startsWith(RT_MARK) ? rtPlain(rtClean(v.slice(RT_MARK.length))) : v; }
// qualunque valore salvato -> HTML da mostrare (anteprime, dialoghi); le formule sono già calcolate
function rtShow(v, ctx) {
  v = String(v ?? ''); let h = v.startsWith(RT_MARK) ? rtClean(v.slice(RT_MARK.length)) : escH(v).replace(/\r?\n/g, '<br>');
  if (ctx && h.indexOf('{') >= 0) h = h.replace(/(<[^>]*>)|\{([^{}<>\n]{1,120})\}/g, (m, tag, e) => { if (tag) return tag; const r = fxTextOne(e.replace(/&amp;/g, '&'), ctx); return r === null ? m : escH(r); });
  return h;
}
