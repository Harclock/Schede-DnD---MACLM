'use strict';
/* ====== FINESTRA "CLOUD E BACKUP": esporta/importa, GitHub, cartella sincronizzata ====== */

/* ---------- importazione guidata (file singolo, backup completo, libreria) ---------- */
async function importFlow(txt) {
  let pk; try { pk = BK.parse(txt); } catch { toast(t('File non valido')); return; }
  if (!pk.chars.length && !pk.lib) { toast(t('File non valido')); return; }
  const clash = pk.chars.filter((c) => c.id && S.chars[c.id]);
  const names = pk.chars.map((c) => esc(c.tab || (c.t && c.t.nome) || 'Scheda'));
  const m = modal(t('Importa'), `<p class="msg"><b>${pk.chars.length}</b> ${t('personaggi')}${pk.lib ? ` + ${t('libreria')} (${pk.lib.custom.length})` : ''}</p>
    <p class="hint">${names.slice(0, 12).join(', ')}${names.length > 12 ? '…' : ''}</p>
    ${clash.length ? `<div class="form"><label class="chk"><input type="radio" name="imp-mode" value="copy" checked> ${t('Importa come nuove schede')}</label><label class="chk"><input type="radio" name="imp-mode" value="replace"> ${t('Sostituisci quelle già presenti')} (${clash.length})</label></div>` : ''}
    ${pk.lib ? `<label class="chk"><input type="checkbox" id="imp-lib" checked> ${t('Aggiungi gli elementi della libreria')}</label>` : ''}
    <div class="btns"><button class="btn" data-x="no">${t('Annulla')}</button><button class="btn primary" data-x="ok">${t('Importa')}</button></div>`, { cls: 'sm' });
  m.el.addEventListener('click', async (e) => {
    const x = e.target.dataset.x; if (x === 'no') m.close(); if (x !== 'ok') return;
    const mode = (m.el.querySelector('input[name="imp-mode"]:checked') || {}).value || 'copy', wantLib = !m.el.querySelector('#imp-lib') || m.el.querySelector('#imp-lib').checked;
    m.close(); if (cur) saveNow();
    let first = null, n = 0;
    for (const raw of pk.chars) {
      const isClash = raw.id && S.chars[raw.id];
      const c = await BK.restoreChar(raw, !raw.id || (isClash && mode === 'copy'));
      if (isClash && mode === 'copy') c.tab = uniqueTab(c.tab || 'Scheda');
      else if (!isClash) c.tab = uniqueTab(c.tab || 'Scheda', c.id);
      if (isClash && mode === 'replace') { delete HIST[c.id]; if (cur && cur.id === c.id) cur = null; }
      S.chars[c.id] = c; Store.saveChar(c); Store.seed(c); if (!S.app.tabs.includes(c.id)) S.app.tabs.push(c.id);
      first = first || c.id; n++;
    }
    if (pk.lib && wantLib) { const mg = BK.mergeLib(LIBRARY, pk.lib); LIBRARY.custom = mg.custom; LIBRARY.over = mg.over; saveLib(); }
    Store.saveApp(S.app); if (first) { cur = null; switchTo(first); } else renderTabs();
    toast(`${t('Importa')} ✓ ${n}`);
  });
}

/* ---------- trascinare un file .json nella finestra ---------- */
document.addEventListener('dragover', (e) => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); });
document.addEventListener('drop', async (e) => {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f || !/\.json$/i.test(f.name)) return;
  e.preventDefault(); importFlow(await f.text());
});

/* ---------- sincronizzazione ---------- */
let syncing = false;
function reloadAfterSync() {
  if (!Object.keys(S.chars).length) { const c = newChar(t('Nuovo personaggio')); S.chars[c.id] = c; Store.saveChar(c); Store.seed(c); }
  S.app.tabs = S.app.tabs.filter((id) => S.chars[id]);
  for (const id of Object.keys(S.chars)) if (!S.app.tabs.includes(id)) S.app.tabs.push(id);
  const act = S.chars[S.app.active] ? S.app.active : S.app.tabs[0];
  if (cur) { delete HIST[cur.id]; } cur = null; switchTo(act); Store.saveApp(S.app);
}
/* sincronizza con tutte le destinazioni configurate (GitHub e/o cartella Drive/MEGA/…): schede + libreria insieme.
   onlyAuto = solo quelle con "sincronizza all'avvio" attivo. */
function syncTargets(onlyAuto) {
  const cl = S.app.cloud || {}, o = [];
  if (GH.ready() && (!onlyAuto || (cl.gh && cl.gh.auto))) o.push({ be: GHB, name: 'GitHub' });
  if (Store.el && FSB.ready() && window.api.syncList && (!onlyAuto || (cl.folder && cl.folder.auto))) o.push({ be: FSB, name: t('Cartella') });
  return o;
}
async function runSync(silent, onlyAuto) {
  if (syncing) return null; const tg = syncTargets(onlyAuto);
  if (!tg.length) { if (!silent) toast(t('Configura GitHub o una cartella sincronizzata')); return null; }
  syncing = true; if (cur) saveNow();
  const tot = { up: 0, down: 0, del: 0, conf: 0 }, errs = []; let changed = false;
  try {
    // due giri al massimo: ciò che una destinazione porta qui viene poi passato anche alle altre
    for (let pass = 0; pass < (tg.length > 1 ? 2 : 1); pass++) {
      let again = false;
      for (let i = 0; i < tg.length; i++) {
        if (pass && tg[i].err) continue;
        try {
          const r = await syncWith(tg[i].be); Store.saveApp(S.app); tg[i].err = null;
          for (const k in tot) tot[k] += r[k]; if (r.down || r.conf || r.del) { changed = true; if (i > 0) again = true; }
        } catch (e) { tg[i].err = e; if (!pass) errs.push(`${tg[i].name}: ${syncErr(e)}`); }
      }
      if (!again) break;
    }
    if (changed) reloadAfterSync();
    if (errs.length) toast('☁ ' + errs.join(' · '), 7000);
    else toast(`☁ ${t('Sincronizzato')}: ↑${tot.up} ↓${tot.down}${tot.del ? ' ✕' + tot.del : ''}${tot.conf ? ' ⚠' + tot.conf : ''}`, silent ? 2600 : 4000);
    return errs.length && errs.length === tg.length ? null : tot;
  } finally { syncing = false; }
}
function syncErr(e) {
  if (e.status === 401) return t('Token non valido o scaduto');
  if (e.status === 403) return t('Permessi insufficienti sul repository') + ' (' + e.message + ')';
  if (e.status === 404) return t('Repository non trovato (controlla nome e permessi del token)');
  if (/fetch|network/i.test(e.message)) return t('Nessuna connessione');
  if (/ENOENT|non trovata|EPERM|EACCES/.test(e.message)) return t('Cartella non raggiungibile (controlla che sia ancora lì e che Drive/MEGA sia avviato)');
  return e.message;
}
function autoSync() { if (syncTargets(true).length) runSync(true, true); }

/* ---------- finestra ---------- */
function openCloud() {
  const cl = (S.app.cloud = S.app.cloud || {}), g = (cl.gh = cl.gh || {});
  const last = () => (Math.max(cl.last || 0, cl.fLast || 0) ? new Date(Math.max(cl.last || 0, cl.fLast || 0)).toLocaleString(S.app.lang === 'en' ? 'en-GB' : 'it-IT') : '—');
  const m = modal(t('Cloud e backup'), `<div class="form cloud">
    <h4>${t('Esporta e importa')}</h4>
    <p class="hint">${t('Un file .json contiene il personaggio con la sua immagine: puoi mandarlo a un amico o spostarlo su un altro computer. Puoi anche trascinarlo dentro la finestra per importarlo.')}</p>
    <div class="btns left"><button class="btn" data-a="exp1">${t('Esporta questo personaggio')}</button><button class="btn" data-a="expall">${t('Esporta tutto (backup)')}</button><button class="btn" data-a="imp">${t('Importa file…')}</button></div>
    <h4>GitHub</h4>
    <p class="hint">${t('Crea su github.com un repository privato e un token (Settings › Developer settings › Fine-grained tokens) con permesso «Contents: Read and write» solo su quel repository. La sincronizzazione è a due vie: vince la modifica più recente.')}</p>
    <label>${t('Repository')}<input id="gh-repo" placeholder="nomeutente/schede-dnd" value="${escA(g.repo || '')}" autocomplete="off" spellcheck="false"></label>
    <label>${t('Token')}<input id="gh-tok" type="password" value="${escA(g.token || '')}" autocomplete="off" spellcheck="false"></label>
    <label>${t('Ramo (vuoto = predefinito)')}<input id="gh-br" value="${escA(g.branch || '')}" placeholder="main" autocomplete="off" spellcheck="false"></label>
    <label>${t('Cartella nel repository')}<input id="gh-dir" value="${escA(g.dir === undefined ? 'schede-dnd' : g.dir)}" autocomplete="off" spellcheck="false"></label>
    <label class="chk"><input type="checkbox" id="gh-auto" ${g.auto ? 'checked' : ''}> ${t('Sincronizza all\'avvio')}</label>
    <div class="btns left"><button class="btn" data-a="test">${t('Prova connessione')}</button><button class="btn primary" data-a="sync">${t('Sincronizza ora')}</button></div>
    <p class="hint" id="gh-st">${t('Ultima sincronizzazione')}: ${last()}</p>
    <p class="hint">${t('Vengono sincronizzati tutti i personaggi e la libreria insieme (la libreria è solo additiva: si aggiunge quello che manca, non si toglie mai nulla). Il token resta solo in questo computer (nel file app.json della cartella dati). Le schede eliminate qui vengono tolte anche dal cloud alla sincronizzazione successiva.')}</p>
    ${Store.el ? `<h4>Google Drive · MEGA · Dropbox · OneDrive</h4>
    <p class="hint">${t('Installa l\'app desktop del servizio e scegli una sua cartella sincronizzata: il programma ci mette tutti i personaggi e la libreria e li unisce con quelli di questo computer, come con GitHub. I tuoi dati restano anche qui in locale. La libreria è solo additiva: quello che manca si aggiunge, quello che c\'è in più non si toglie mai.')}</p>
    <p class="hint"><b id="fo-dir">${esc((cl.folder && cl.folder.dir) || '—')}</b></p>
    <label class="chk"><input type="checkbox" id="fo-auto" ${cl.folder && cl.folder.auto ? 'checked' : ''}> ${t('Sincronizza all\'avvio')}</label>
    <div class="btns left"><button class="btn" data-a="fchoose">${t('Scegli la cartella…')}</button><button class="btn primary" data-a="fsync">${t('Sincronizza ora')}</button><button class="btn" data-a="funlink">${t('Scollega')}</button></div>
    <h4>${t('Dati locali')}</h4>
    <p class="hint">${t('In alternativa (avanzato) puoi spostare l\'intera cartella dei dati dentro una cartella sincronizzata.')}</p>
    <p class="hint"><b>${esc(Store.dir)}</b></p>
    <div class="btns left"><button class="btn" data-a="dir">${t('Sposta la cartella dati…')}</button><button class="btn" data-a="open">${t('Apri la cartella')}</button></div>`
    : `<h4>${t('Questo dispositivo')}</h4>
    <p class="hint">${t('I dati stanno nella memoria di questo browser/telefono. Per non perderli e per averli su altri dispositivi usa GitHub qui sopra, oppure esporta un backup ogni tanto.')}</p>
    <div class="btns left" id="inst">${window.__installEvt ? `<button class="btn primary" data-a="install">${t('Installa l\'app')}</button>` : ''}</div>
    <p class="hint">${/iPhone|iPad/.test(navigator.userAgent) ? t('Su iPhone: tocca Condividi › «Aggiungi alla schermata Home».') : t('Su Android: menu del browser › «Installa app» / «Aggiungi a schermata Home».')}</p>`}
  </div>`, { cls: 'cloud' });
  const field = () => { g.repo = $('#gh-repo', m.el).value; g.token = $('#gh-tok', m.el).value; g.branch = $('#gh-br', m.el).value; g.dir = $('#gh-dir', m.el).value; g.auto = $('#gh-auto', m.el).checked; const fa = $('#fo-auto', m.el); if (fa) { cl.folder = cl.folder || {}; cl.folder.auto = fa.checked; } Store.saveApp(S.app); };
  m.el.addEventListener('change', field);
  const st = (txt) => { const el = $('#gh-st', m.el); if (el) el.textContent = txt; };
  m.el.addEventListener('click', async (e) => {
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'exp1') { m.close(); exportChar(cur.id); }
    if (a === 'expall') {
      if (cur) saveNow(); const txt = await BK.exportAll(Object.values(S.chars), LIBRARY);
      const r = await Store.saveText('Schede DnD backup ' + new Date().toISOString().slice(0, 10) + '.json', txt); if (r) toast(t('Esporta tutto (backup)') + ' ✓');
    }
    if (a === 'imp') { m.close(); importChar(); }
    if (a === 'open') Store.openFolder('');
    if (a === 'install' && window.__installEvt) { window.__installEvt.prompt(); window.__installEvt = null; }
    if (a === 'test') {
      field(); if (!GH.ready()) { st(t('Inserisci repository e token')); return; } st('…');
      try { const r = await GH.test(); st(`✓ ${r.name} (${r.priv ? t('privato') : t('pubblico')})${r.push ? '' : ' — ' + t('sola lettura')}`); } catch (er) { st('✕ ' + syncErr(er)); }
    }
    if (a === 'sync') {
      field(); if (!syncTargets().length) { st(t('Inserisci repository e token')); return; } st('…');
      const r = await runSync(false); st(r ? `${t('Ultima sincronizzazione')}: ${last()}` : '✕');
    }
    if (a === 'fchoose') {
      const d = await window.api.syncChoose(); if (!d) return; field(); cl.folder = cl.folder || {}; if (cl.folder.dir !== d) { cl.fBase = {}; cl.fTomb = []; delete cl.fLibBase; } cl.folder.dir = d; Store.saveApp(S.app);
      $('#fo-dir', m.el).textContent = d; st(t('Cartella scelta: ora premi «Sincronizza ora».'));
    }
    if (a === 'funlink') { field(); cl.folder = { auto: false }; cl.fBase = {}; cl.fTomb = []; delete cl.fLibBase; Store.saveApp(S.app); $('#fo-dir', m.el).textContent = '—'; }
    if (a === 'fsync') {
      field(); if (!FSB.ready()) { st(t('Scegli prima la cartella')); return; } st('…');
      const r = await runSync(false); st(r ? `${t('Ultima sincronizzazione')}: ${last()}` : '✕');
    }
    if (a === 'dir') {
      if (!Store.el) { toast(t('Solo nell\'app installata')); return; }
      if (cur) saveNow();
      const r = await Store.dataDirChoose(); if (!r) return;
      if (r.error) { toast(r.error, 6000); return; } if (r.same) { toast(t('È già questa la cartella dati')); return; }
      m.close(); toast(`${t('Cartella dati')}: ${r.dir} — ${t('riavvio…')}`, 5000);
    }
  });
}
