'use strict';
/* ====== DATI FISSI: abilità, classi, tabelle slot, condizioni, catalogo, regole pagina 4 ====== */

const ABIL = ['for', 'des', 'cos', 'int', 'sag', 'car'];
const ABIL_N = { for: 'FORZA', des: 'DESTREZZA', cos: 'COSTITUZIONE', int: 'INTELLIGENZA', sag: 'SAGGEZZA', car: 'CARISMA' };
const ABIL_SHORT = { for: 'Forza', des: 'Destrezza', cos: 'Costituzione', int: 'Intelligenza', sag: 'Saggezza', car: 'Carisma' };

const SKILLS = {
  atletica: ['Atletica', 'for'], acrobazia: ['Acrobazia', 'des'], furtivita: ['Furtività', 'des'], rapidita: ['Rapidità di Mano', 'des'],
  arcano: ['Arcano', 'int'], indagare: ['Indagare', 'int'], natura: ['Natura', 'int'], religione: ['Religione', 'int'], storia: ['Storia', 'int'],
  gestire: ['Gestire Animali', 'sag'], intuizione: ['Intuizione', 'sag'], medicina: ['Medicina', 'sag'], percezione: ['Percezione', 'sag'], sopravvivenza: ['Sopravvivenza', 'sag'],
  inganno: ['Inganno', 'car'], intimidire: ['Intimidire', 'car'], intrattenere: ['Intrattenere', 'car'], persuasione: ['Persuasione', 'car'],
};

/* Blocchi abilità pagina 1 (coordinate in px a 96 dpi, ricavate dal PDF) */
const BLOCKS = [
  { ab: 'for', x: 18.9, y: 189.1, sk: ['atletica'] },
  { ab: 'des', x: 18.9, y: 321.4, sk: ['acrobazia', 'furtivita', 'rapidita'] },
  { ab: 'int', x: 18.9, y: 487.8, sk: ['arcano', 'indagare', 'natura', 'religione', 'storia'] },
  { ab: 'cos', x: 151.1, y: 189.1, sk: [] },
  { ab: 'sag', x: 151.1, y: 304.5, sk: ['gestire', 'intuizione', 'medicina', 'percezione', 'sopravvivenza'] },
  { ab: 'car', x: 151.1, y: 504.9, sk: ['inganno', 'intimidire', 'intrattenere', 'persuasione'] },
];

/* lancio: none | full | half | third | patto */
const CLASSES = {
  barbaro: { n: 'Barbaro', dv: 12, lancio: 'none' },
  bardo: { n: 'Bardo', dv: 8, lancio: 'full', ab: 'car' },
  chierico: { n: 'Chierico', dv: 8, lancio: 'full', ab: 'sag' },
  druido: { n: 'Druido', dv: 8, lancio: 'full', ab: 'sag' },
  guerriero: { n: 'Guerriero', dv: 10, lancio: 'none', ab: 'int' },
  ladro: { n: 'Ladro', dv: 8, lancio: 'none', ab: 'int' },
  mago: { n: 'Mago', dv: 6, lancio: 'full', ab: 'int' },
  monaco: { n: 'Monaco', dv: 8, lancio: 'none', ab: 'sag' },
  paladino: { n: 'Paladino', dv: 10, lancio: 'half', ab: 'car' },
  ranger: { n: 'Ranger', dv: 10, lancio: 'half', ab: 'sag' },
  stregone: { n: 'Stregone', dv: 6, lancio: 'full', ab: 'car' },
  warlock: { n: 'Warlock', dv: 8, lancio: 'patto', ab: 'car' },
  artefice: { n: 'Artefice', dv: 8, lancio: 'half', ab: 'int' },
};
const LANCIO_N = { none: 'Nessuno', full: 'Pieno', half: 'Metà (arr. per eccesso)', third: 'Terzo (sottoclasse)', patto: 'Patto (Warlock)' };

/* Slot incantesimo per livello da incantatore 1..20 (indici 0..8 = livelli 1..9) */
const SLOT_FULL = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
/* Patto del Warlock per livello 1..20: [numero slot, livello slot] */
const PATTO = [[1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5]];

const DAMAGE_TYPES = ['Acido', 'Contundente', 'Freddo', 'Forza', 'Fulmine', 'Fuoco', 'Necrotico', 'Perforante', 'Psichico', 'Radioso', 'Tagliente', 'Tuono', 'Veleno'];

/* Condizioni: testo identico a quello del PDF cartaceo */
const CONDITIONS = [
  ['accecato', 'ACCECATO', 'fallisci ogni prova che richiede vista, hai svantaggio ai tiri per colpire, chi ti attacca ha vantaggio'],
  ['affascinato', 'AFFASCINATO', 'non puoi attaccare chi ti ha affascinato, chi ti ha affascinato ha vantaggio ai tiri di Carisma contro di te'],
  ['afferrato', 'AFFERRATO', 'la tua velocità è ridotta a zero, svantaggio ai tiri per colpire gli altri'],
  ['assordato', 'ASSORDATO', "fallisci ogni tiro che riguarda l'udito"],
  ['avvelenato', 'AVVELENATO', 'hai svantaggio ai tiri abilità e per colpire'],
  ['incapacitato', 'INCAPACITATO', 'non puoi compiere azioni, azioni bonus, reazioni, svantaggio a iniziativa, muto, finisce concentrazione'],
  ['indebolito', 'INDEBOLITO', 'per ciascun livello -2 a prove con d20 e -1,5m velocità, morte a 6 livelli<br>FAME: TS10 Costituzione al giorno oppure +1 livello, dopo 5 giorni +1 automatico ogni giorno'],
  ['invisibile', 'INVISIBILE', 'hai vantaggio ai tiri per colpire e iniziativa, chi ti attacca ha svantaggio'],
  ['paralizzato', 'PARALIZZATO', 'INCAPACITATO, la tua velocità è ridotta a zero, vantaggio ai tiri per colpirti, colpi entro 1,5m sono critici, fallisci TS di Forza e Destrezza'],
  ['pietrificato', 'PIETRIFICATO', 'INCAPACITATO, la tua velocità è ridotta a zero, vantaggio ai tiri per colpirti, fallisci TS di Forza e Destrezza, resistente a ogni danno, immune ad avvelenamento'],
  ['incosciente', 'INCOSCIENTE', 'INCAPACITATO, la tua velocità è ridotta a zero, vantaggio ai tiri per colpirti, colpi entro 1,5m sono critici, fallisci TS di Forza e Destrezza'],
  ['prono', 'PRONO', 'hai svantaggio ai tiri per colpire, vantaggio ai tiri per colpirti (entro 1,5m) o svantaggio (oltre 1,5m)'],
  ['spaventato', 'SPAVENTATO', 'hai svantaggio ai tiri abilità e ai tiri per colpire finchè riesci a vedere la fonte di paura, e non puoi avvicinarti a essa'],
  ['stordito', 'STORDITO', 'INCAPACITATO, la tua velocità è ridotta a zero, chi ti attacca ha vantaggio, fallisci TS di Forza e Destrezza, svantaggio iniziativa'],
  ['trattenuto', 'TRATTENUTO', 'la tua velocità è ridotta a zero, hai svantaggio ai tiri per colpire e ai TS di Forza e Destrezza, chi ti attacca ha vantaggio'],
];
// impaginazione della lista condizioni (pagina 3): y del nome e righe di testo come nel PDF
const CONDLAYOUT = [[513.1, ["fallisci ogni prova che richiede vista,", "hai svantaggio ai tiri per colpire,", "chi ti attacca ha vantaggio"]], [550.9, ["non puoi attaccare chi ti ha affascinato,", "chi ti ha affascinato ha vantaggio ai tiri", "di Carisma contro di te"]], [587.8, ["la tua velocità è ridotta a zero,", "svantaggio ai tiri per colpire gli altri"]], [617.9, ["fallisci ogni tiro che riguarda l'udito"]], [637.3, ["hai svantaggio ai tiri abilità e per colpire"]], [656.8, ["non puoi compiere azioni, azioni bonus,", "reazioni, svantaggio a iniziativa, muto,", "finisce concentrazione"]], [693.4, ["per ciascun livello -2 a prove con d20 e", "-1,5m velocità, morte a 6 livelli", "FAME: TS10 Costituzione al giorno", "oppure +1 livello, dopo 5 giorni +1", "automatico ogni giorno"]], [750.9, ["hai vantaggio ai tiri per colpire e", "iniziativa, chi ti attacca ha svantaggio"]], [779.8, ["INCAPACITATO, la tua velocità è", "ridotta a zero, vantaggio ai tiri per", "colpirti, colpi entro 1,5m sono critici,", "fallisci TS di Forza e Destrezza"]], [826.6, ["INCAPACITATO, la tua velocità è", "ridotta a zero, vantaggio ai tiri per", "colpirti, fallisci TS di Forza e Destrezza,", "resistente a ogni danno, immune ad", "avvelenamento"]], [882.7, ["INCAPACITATO, la tua velocità è", "ridotta a zero, vantaggio ai tiri per", "colpirti, colpi entro 1,5m sono critici,", "fallisci TS di Forza e Destrezza"]], [929.4, ["hai svantaggio ai tiri per colpire,", "vantaggio ai tiri per colpirti (entro", "1,5m) o svantaggio (oltre 1,5m)"]], [968.2, ["hai svantaggio ai tiri abilità e ai tiri per", "colpire finchè riesci a vedere la fonte di", "paura, e non puoi avvicinarti a essa"]], [1006.7, ["INCAPACITATO, la tua velocità è", "ridotta a zero, chi ti attacca ha", "vantaggio, fallisci TS di Forza e", "Destrezza, svantaggio iniziativa"]], [1054.9, ["la tua velocità è ridotta a zero, hai", "svantaggio ai tiri per colpire e ai TS di", "Forza e Destrezza, chi ti attacca ha", "vantaggio"]]];
const SPEED_ZERO = ['afferrato', 'paralizzato', 'pietrificato', 'incosciente', 'stordito', 'trattenuto'];

/* Pagina 4: testo identico al PDF (compresi i refusi) */
const PG4 = [
  { t: 'MOVIMENTO: garantito in ciascun turno', y: 19, h: 311, p: [
    'MUOVERSI: puoi spezzare il movimento in più parti durante il turno, attraversando anche entità non ostili (a meno che non siano due taglie più grandi)',
    'ALZARSI IN PIEDI: consuma metà della tua velocità totale',
    'CADERE A TERRA: se cadi o vieni spinto a terra non perdi movimento e ottieni la condizione "prono"',
    'STRISCIARE: dopo essere caduto prono a terra puoi muoverti strisciando, consumando il doppio della tuà velocità',
    "TRASCINARE/SPINGERE: muoversi trasportando un'altra creatura dimezza la tua velocità (a meno che non sia due taglie più piccola)",
    'SALTARE IN ALTO: con una rincorsa di 3m puoi saltare fino a [(3 + Modificatore Forza)x30]cm, dimezzando il valore se si salta da fermi; alzare le braccia aumenta la propria altezza di metà, se lo scopo del salto è aggrapparsi a qualcosa',
    'SALTARE IN LUNGO: con una rincorsa di 3m puoi saltare fino a (Punteggio Forza)x30cm, dimezzando il valore se si salta da fermi; bisogna inoltre superare una prova di Acrobazia con CD10 per non scivolare atterrando su terreno difficile, e di Atletica con CD10 per superare eventuali ostacoli',
    'SCALARE: puoi scalare fino al doppio della tua velocità di base se superi un tiro su Atletica',
    'NUOTARE: puoi nuotare fino a metà della tua velocità di base',
    'ALTRO: puoi sempre provare a improvvisare qualcosa di unico e leggendario, rischiando di cadere in acqua finchè salti con fierezza da un osservatorio',
  ] },
  { t: 'AZIONE: garantita 1 per ciascun turno', y: 354, h: 459, p: [
    "ATTACCO: l'attacco include estrarre o riporre 1 arma. Puoi inoltre effettuare un attacco senza armi per colpire (tiro per colpire d20+Forza+Competenza, danni 1+Forza contundenti), afferrare (8+Forza+Competenza contro suo tiro salvezza su Forza o Destrezza) o spingere (8+Forza+Competenza contro suo tiro salvezza su Forza o Destrezza, solo se è fino a 1 taglia più grande di te) per allontanarlo di 1,5m oppure farlo cadere \"Prono\"",
    'MAGIA: puoi lanciare un incantesimo e, indipendentemente da qualsiasi altro fattore, non è possibile consumare più di uno slot incantesimo per turno',
    'SCATTO: raddoppi la tua velocità di base',
    "DISINGAGGIO: dopo aver disingaggiato, per il resto del turno il tuo spostamento non provocherà attacchi d'opportunità nemici",
    'SCHIVATA: fino al tuo prossimo turno ottieni vantaggio a tutti i tiri salvezza su Destrezza, e ogni tiro per colpire contro di te avrà svantaggio',
    'PREPARARE: puoi scegliere un\'azione oppure un movimento che verrà eseguito consumando la tua reazione quando si verifica uno specifico evento da te scelto in precedenza (esempi: mi preparo a tirare una freccia contro la porta appena qualcuno la apre; se qualcuno prova ad avvicinarsi a me arretro)',
    'NASCONDERSI: se sei fuori dal campo visivo di ogni creatura ostile e ti trovi in oscurità totale oppure dietro ad almeno ¾ di copertura puoi effettuare un tiro su Furtività con CD15 per ottenere la condizione "Invisibile"; il tiro da te effettuato sarà la CD in Percezione da superare per trovarti',
    "AIUTO: puoi fornire vantaggio a un tiro d'abilità alleato se ne possiedi la competenza, oppure al prossimo tiro per colpire contro un nemico a te adiacente",
    "INFLUENZARE: utilizzare la tua azione per effettuare un tiro su Gestire Animali, Inganno, Intimidire, Intrattenere, Persuasione con CD pari al punteggio di Intelligenza di quella creatura (minimo di 15) al fine di influenzare una creatura insicura o indecisa",
    'CERCARE: puoi utilizzare la tua azione per effettuare un tiro su Intuizione, Medicina, Percezione o Sopravvivenza al fine di cercare qualcosa',
    'STUDIARE: puoi utilizzare la tua azione per effettuare un tiro su Arcano, Indagare, Natura, Religione o Storia al fine di capire o ricordare qualcosa',
    'OGGETTI: puoi usare la tua azione per utilizzare alcuni oggetti',
    'PERSONAGGIO: a volte puoi utilizzare alcune abilità del tuo personaggio durante l\'azione',
    'ALTRO: puoi sempre provare a improvvisare qualcosa di unico e leggendario, rischiando di schiacciare una pozione o di far esplodere un alleato',
  ] },
  { t: 'AZIONE BONUS: 1 per ciascun turno, se specificato', y: 823, h: 149, p: [
    'ATTACCO: se stai impugnando due armi che possiedono la proprietà "leggera" puoi usare la tua azione bonus per effettuare un attacco con la seconda arma, senza però aggiungere alcun modificatore ai danni',
    'MAGIA: puoi lanciare un incantesimo se come tempo di lancio ha "azione bonus", senza però consumare più di uno slot incantesimo per turno',
    'OGGETTI: puoi usare la tua azione bonus per utilizzare la maggior parte degli oggetti, salvo diversamente indicato',
    'PERSONAGGIO: a volte puoi utilizzare alcune abilità del tuo personaggio utilizzando un\'azione bonus',
  ] },
  { t: 'REAZIONE: 1 tra il tuo turno attuale e quello successivo', y: 995.5, h: 107.5, p: [
    "ATTACCO: se una creatura esce dal tuo raggio d'azione puoi effettuare un attacco d'opportunità e interrompere così il suo movimento",
    'AZIONE PREPARATA: se durante il tuo turno hai usato l\'azione "Preparare" allora puoi utilizzare la tua azione per compiere quell\'azione',
    'MAGIA: puoi lanciare un incantesimo se come tempo di lancio ha "reazione" (non viene conteggiato nel limite di uno slot incantesimo per turno)',
  ] },
];
/* Numeri calcolati inseriti dopo certe frasi (il testo originale resta intatto) */
// [y della prima riga (px), numero di righe] di ogni paragrafo della pagina 4, misurati sul PDF
const PG4LAY = [[[59.4, 1], [84.8, 1], [110.4, 1], [135.9, 1], [161.5, 1], [187.1, 2], [225.5, 2], [263.9, 1], [289.5, 1], [314.9, 1]], [[394.6, 3], [445.9, 1], [471.5, 1], [497.1, 1], [522.6, 1], [548.2, 3], [588.8, 2], [627.1, 1], [652.5, 2], [690.9, 1], [716.5, 1], [741.9, 1], [767.4, 1], [793.0, 1]], [[863.2, 2], [901.6, 1], [927.2, 1], [952.7, 1]], [[1036.2, 1], [1061.8, 2], [1087.2, 1]]];
const PG4_NOTES = [
  ['consuma metà della tua velocità totale', 'half'],
  ['dimezza la tua velocità', 'half'],
  ['[(3 + Modificatore Forza)x30]cm', 'alto'],
  ['(Punteggio Forza)x30cm', 'lungo'],
  ['fino al doppio della tua velocità di base', 'dbl_b'],
  ['nuotare fino a metà della tua velocità di base', 'half_b'],
  ['raddoppi la tua velocità di base', 'dbl_b'],
  ['(tiro per colpire d20+Forza+Competenza,', 'hit'],
  ['danni 1+Forza contundenti)', 'dmg'],
  ['(8+Forza+Competenza contro suo tiro salvezza su Forza o Destrezza)', 'cd'],
  ['(8+Forza+Competenza contro suo tiro salvezza su Forza o Destrezza,', 'cd'],
];

/* ====== Catalogo di base (armi e armature 2024; i nomi italiani sono modificabili duplicandoli) ====== */
// [nome, dado, tipo danno, categoria, distanza?, proprietà, peso kg]
const W = (n, d, t, cat, dist, pr, kg) => ({ id: 'b_' + n.toLowerCase().replace(/[^a-z0-9]+/g, '_'), tipo: 'arma', nome: n, dado: d, tipoDanno: t, cat, dist, prop: pr, peso: kg, base: true });
const BASE_WEAPONS = [
  W('Randello', '1d4', 'contundente', 'Semplice', false, 'Leggera', 1),
  W('Pugnale', '1d4', 'perforante', 'Semplice', false, 'Accurata, Leggera, Da lancio (6/18 m)', 0.5),
  W('Randello pesante', '1d8', 'contundente', 'Semplice', false, 'A due mani', 5),
  W('Ascia', '1d6', 'tagliente', 'Semplice', false, 'Leggera, Da lancio (6/18 m)', 1),
  W('Giavellotto', '1d6', 'perforante', 'Semplice', false, 'Da lancio (9/36 m)', 1),
  W('Martello leggero', '1d4', 'contundente', 'Semplice', false, 'Leggera, Da lancio (6/18 m)', 1),
  W('Mazza', '1d6', 'contundente', 'Semplice', false, '', 2),
  W('Bastone ferrato', '1d6', 'contundente', 'Semplice', false, 'Versatile (1d8)', 2),
  W('Falcetto', '1d4', 'tagliente', 'Semplice', false, 'Leggera', 1),
  W('Lancia', '1d6', 'perforante', 'Semplice', false, 'Da lancio (6/18 m), Versatile (1d8)', 1.5),
  W('Dardo', '1d4', 'perforante', 'Semplice', true, 'Accurata, Da lancio (6/18 m)', 0.1),
  W('Balestra leggera', '1d8', 'perforante', 'Semplice', true, 'Munizioni (24/96 m), Ricarica, A due mani', 2.5),
  W('Arco corto', '1d6', 'perforante', 'Semplice', true, 'Munizioni (24/96 m), A due mani', 1),
  W('Fionda', '1d4', 'contundente', 'Semplice', true, 'Munizioni (9/36 m)', 0),
  W('Ascia da battaglia', '1d8', 'tagliente', 'Da guerra', false, 'Versatile (1d10)', 2),
  W('Mazzafrusto', '1d8', 'contundente', 'Da guerra', false, '', 1),
  W('Glaive', '1d10', 'tagliente', 'Da guerra', false, 'Pesante, Portata, A due mani', 3),
  W('Ascia bipenne', '1d12', 'tagliente', 'Da guerra', false, 'Pesante, A due mani', 3.5),
  W('Spadone', '2d6', 'tagliente', 'Da guerra', false, 'Pesante, A due mani', 3),
  W('Alabarda', '1d10', 'tagliente', 'Da guerra', false, 'Pesante, Portata, A due mani', 3),
  W('Lancia da cavaliere', '1d10', 'perforante', 'Da guerra', false, 'Portata, A due mani (se non in sella)', 3),
  W('Spada lunga', '1d8', 'tagliente', 'Da guerra', false, 'Versatile (1d10)', 1.5),
  W('Maglio', '2d6', 'contundente', 'Da guerra', false, 'Pesante, A due mani', 5),
  W('Stella del mattino', '1d8', 'perforante', 'Da guerra', false, '', 2),
  W('Picca', '1d10', 'perforante', 'Da guerra', false, 'Pesante, Portata, A due mani', 9),
  W('Stocco', '1d8', 'perforante', 'Da guerra', false, 'Accurata', 1),
  W('Scimitarra', '1d6', 'tagliente', 'Da guerra', false, 'Accurata, Leggera', 1.5),
  W('Spada corta', '1d6', 'perforante', 'Da guerra', false, 'Accurata, Leggera', 1),
  W('Tridente', '1d8', 'perforante', 'Da guerra', false, 'Da lancio (6/18 m), Versatile (1d10)', 2),
  W('Martello da guerra', '1d8', 'contundente', 'Da guerra', false, 'Versatile (1d10)', 2.5),
  W('Piccone da guerra', '1d8', 'perforante', 'Da guerra', false, '', 1),
  W('Frusta', '1d4', 'tagliente', 'Da guerra', false, 'Accurata, Portata', 1.5),
  W('Cerbottana', '1', 'perforante', 'Da guerra', true, 'Munizioni (7,5/30 m), Ricarica', 0.5),
  W('Balestra a mano', '1d6', 'perforante', 'Da guerra', true, 'Munizioni (9/36 m), Leggera, Ricarica', 1.5),
  W('Balestra pesante', '1d10', 'perforante', 'Da guerra', true, 'Munizioni (30/120 m), Pesante, Ricarica, A due mani', 9),
  W('Arco lungo', '1d8', 'perforante', 'Da guerra', true, 'Munizioni (45/180 m), Pesante, A due mani', 1),
];
const A = (n, ca, arm, maxdes, forza, furt, kg) => ({ id: 'b_' + n.toLowerCase().replace(/[^a-z0-9]+/g, '_'), tipo: 'armatura', nome: n, ca, arm, forzaMin: forza, furtSvant: furt, peso: kg, base: true });
const BASE_ARMORS = [
  A('Imbottita', 11, 'leggera', null, 0, true, 4),
  A('Cuoio', 11, 'leggera', null, 0, false, 5),
  A('Cuoio borchiato', 12, 'leggera', null, 0, false, 6.5),
  A('Pelle', 12, 'media', 2, 0, false, 6),
  A('Giaco di maglia', 13, 'media', 2, 0, false, 10),
  A('Cotta a scaglie', 14, 'media', 2, 0, true, 22.5),
  A('Pettorale', 14, 'media', 2, 0, false, 10),
  A('Mezza armatura', 15, 'media', 2, 0, true, 20),
  A('Cotta ad anelli', 14, 'pesante', 0, 0, true, 20),
  A('Cotta di maglia', 16, 'pesante', 0, 13, true, 27.5),
  A('Corazza a strisce', 17, 'pesante', 0, 15, true, 30),
  A('Armatura completa', 18, 'pesante', 0, 15, true, 32.5),
  A('Scudo', 2, 'scudo', 0, 0, false, 3),
];

/* ====== Traduzione inglese (interfaccia ed etichette; testi di regole/condizioni restano in italiano) ====== */
const EN = {
  'Questo dispositivo': 'This device', 'I dati stanno nella memoria di questo browser/telefono. Per non perderli e per averli su altri dispositivi usa GitHub qui sopra, oppure esporta un backup ogni tanto.': 'Data is kept in this browser/phone\'s memory. To avoid losing it and to have it on other devices use GitHub above, or export a backup now and then.',
  'Installa l\'app': 'Install the app', 'Su iPhone: tocca Condividi › «Aggiungi alla schermata Home».': 'On iPhone: tap Share › «Add to Home Screen».', 'Su Android: menu del browser › «Installa app» / «Aggiungi a schermata Home».': 'On Android: browser menu › «Install app» / «Add to Home screen».',
  'Cloud e backup': 'Cloud and backup', 'Esporta e importa': 'Export and import', 'Esporta questo personaggio': 'Export this character', 'Esporta tutto (backup)': 'Export everything (backup)', 'Importa file…': 'Import file…', 'Importa': 'Import',
  'personaggi': 'characters', 'libreria': 'library', 'Importa come nuove schede': 'Import as new sheets', 'Sostituisci quelle già presenti': 'Replace the ones already present', 'Aggiungi gli elementi della libreria': 'Add the library items',
  'Un file .json contiene il personaggio con la sua immagine: puoi mandarlo a un amico o spostarlo su un altro computer. Puoi anche trascinarlo dentro la finestra per importarlo.': 'A .json file holds the character with its image: send it to a friend or move it to another computer. You can also drag it into the window to import it.',
  'Crea su github.com un repository privato e un token (Settings › Developer settings › Fine-grained tokens) con permesso «Contents: Read and write» solo su quel repository. La sincronizzazione è a due vie: vince la modifica più recente.': 'Create a private repository on github.com and a token (Settings › Developer settings › Fine-grained tokens) with «Contents: Read and write» permission on that repository only. Sync works both ways: the most recent change wins.',
  'Repository': 'Repository', 'Token': 'Token', 'Ramo (vuoto = predefinito)': 'Branch (empty = default)', 'Cartella nel repository': 'Folder in the repository', 'Sincronizza all\'avvio': 'Sync at startup', 'Prova connessione': 'Test connection', 'Sincronizza ora': 'Sync now',
  'Ultima sincronizzazione': 'Last sync', 'Il token resta solo in questo computer (nel file app.json della cartella dati). Le schede eliminate qui vengono tolte anche dal cloud alla sincronizzazione successiva.': 'The token stays on this computer only (in app.json in the data folder). Sheets deleted here are also removed from the cloud at the next sync.',
  'Installa l\'app desktop del servizio e sposta la cartella dei dati dentro la sua cartella sincronizzata: le schede vengono caricate in automatico e le ritrovi su ogni computer.': 'Install the service\'s desktop app and move the data folder inside its synced folder: sheets are uploaded automatically and you will find them on every computer.',
  'Configura GitHub o una cartella sincronizzata': 'Set up GitHub or a synced folder', 'Cartella': 'Folder',
  'Cartella non raggiungibile (controlla che sia ancora lì e che Drive/MEGA sia avviato)': 'Folder not reachable (check it is still there and that Drive/MEGA is running)',
  'Installa l\'app desktop del servizio e scegli una sua cartella sincronizzata: il programma ci mette tutti i personaggi e la libreria e li unisce con quelli di questo computer, come con GitHub. I tuoi dati restano anche qui in locale. La libreria è solo additiva: quello che manca si aggiunge, quello che c\'è in più non si toglie mai.': 'Install the service\'s desktop app and pick one of its synced folders: the program puts all characters and the library there and merges them with the ones on this computer, just like GitHub. Your data also stays here locally. The library is add-only: what is missing is added, extra items are never removed.',
  'Scegli la cartella…': 'Choose the folder…', 'Scollega': 'Unlink', 'Dati locali': 'Local data', 'Scegli prima la cartella': 'Choose the folder first',
  'Cartella scelta: ora premi «Sincronizza ora».': 'Folder chosen: now press “Sync now”.',
  'In alternativa (avanzato) puoi spostare l\'intera cartella dei dati dentro una cartella sincronizzata.': 'Alternatively (advanced) you can move the whole data folder inside a synced folder.',
  'Vengono sincronizzati tutti i personaggi e la libreria insieme (la libreria è solo additiva: si aggiunge quello che manca, non si toglie mai nulla). Il token resta solo in questo computer (nel file app.json della cartella dati). Le schede eliminate qui vengono tolte anche dal cloud alla sincronizzazione successiva.': 'All characters and the library are synced together (the library is add-only: what is missing is added, nothing is ever removed). The token stays only on this computer (in app.json in the data folder). Sheets deleted here are removed from the cloud at the next sync.',
  'Sposta la cartella dati…': 'Move the data folder…', 'Apri la cartella': 'Open the folder', 'Inserisci repository e token': 'Enter repository and token', 'Sincronizzato': 'Synced', 'Token non valido o scaduto': 'Invalid or expired token',
  'Permessi insufficienti sul repository': 'Insufficient permissions on the repository', 'Repository non trovato (controlla nome e permessi del token)': 'Repository not found (check the name and the token permissions)', 'Nessuna connessione': 'No connection',
  'privato': 'private', 'pubblico': 'public', 'sola lettura': 'read-only', 'È già questa la cartella dati': 'This is already the data folder', 'riavvio…': 'restarting…', 'File non valido': 'Invalid file',
  'Grassetto': 'Bold', 'Corsivo': 'Italic', 'Sottolineato': 'Underline', 'Barrato': 'Strikethrough', 'copia': 'copy', 'Spendi': 'Spend', 'Slot del Patto': 'Pact slots',
  'Concludi riposo breve': 'Finish short rest', 'INDEBOLITO': 'EXHAUSTED', 'Personale': 'Custom', 'Modificato': 'Edited', 'Ripristina originale': 'Restore original',
  'Inverti logo e dadi nel tema scuro': 'Invert logo and dice in dark theme', 'Tiro salvezza del bersaglio': 'Target saving throw', 'Materiali': 'Materials', 'Componenti materiali': 'Material components',
  'CLASSE E SOTTOCLASSE': 'CLASS AND SUBCLASS', 'ARMI': 'WEAPONS', 'DURATA': 'DURATION', 'ETÀ E PESO': 'AGE AND WEIGHT',
  'Nuovo personaggio': 'New character', 'Senza nome': 'Unnamed', 'Rinomina': 'Rename', 'Duplica': 'Duplicate', 'Chiudi': 'Close', 'Elimina': 'Delete',
  'Elimina…': 'Delete…', 'Annulla': 'Cancel', 'Salva': 'Save', 'Applica': 'Apply', 'Fatto': 'Done', 'Sì': 'Yes', 'No': 'No', 'Apri': 'Open',
  'Tutti i personaggi': 'All characters', 'Importa personaggio': 'Import character', 'Esporta personaggio': 'Export character',
  'Riposo breve': 'Short rest', 'Riposo lungo': 'Long rest', 'Libreria': 'Library', 'Classi': 'Classes', 'Opzioni': 'Options', 'Impostazioni': 'Settings',
  'Esporta PDF': 'Export PDF', 'Cartella dati': 'Data folder', 'Tema': 'Theme', 'Chiaro': 'Light', 'Scuro': 'Dark', 'Lingua': 'Language', 'Italiano': 'Italian', 'Inglese': 'English',
  'Condizioni': 'Conditions', 'Nessuna condizione attiva': 'No active conditions', 'PF': 'HP', 'Danni / Cure': 'Damage / Healing',
  'Pagina': 'Page', 'Scheda': 'Sheet', 'Incantesimi': 'Spells', 'Background': 'Background', 'Regole': 'Rules', 'Adatta': 'Fit',
  'NOME DEL PERSONAGGIO': 'CHARACTER NAME', 'CLASSE': 'CLASS', 'BACKGROUND': 'BACKGROUND', 'SOTTOCLASSE': 'SUBCLASS', 'ALLINEAMENTO': 'ALIGNMENT',
  'LIVELLO': 'LEVEL', 'MULTICLASSE': 'MULTICLASS', 'PUNTI VITA': 'HIT POINTS', 'ATTUALI': 'CURRENT', 'MASSIMI': 'MAX', 'TEMPORANEI': 'TEMPORARY',
  'DADI': 'HIT DICE', 'SPESI': 'SPENT', 'TIRI MORTE': 'DEATH SAVES', 'SUCCESSI': 'SUCCESSES', 'FALLIMENTI': 'FAILURES',
  'FORZA': 'STRENGTH', 'DESTREZZA': 'DEXTERITY', 'COSTITUZIONE': 'CONSTITUTION', 'INTELLIGENZA': 'INTELLIGENCE', 'SAGGEZZA': 'WISDOM', 'CARISMA': 'CHARISMA',
  'PUNTEGGIO': 'SCORE', 'TIRO SALVEZZA': 'SAVING THROW', 'BONUS COMPETENZA': 'PROFICIENCY BONUS', 'VELOCITÀ': 'SPEED', 'CLASSE ARMATURA': 'ARMOR CLASS',
  'BONUS INIZIATIVA': 'INITIATIVE BONUS', 'PERCEZIONE PASSIVA': 'PASSIVE PERCEPTION', 'POTERE DI CLASSE': 'CLASS POWER', 'DENARO': 'MONEY',
  'ATTACCHI': 'ATTACKS', 'TIRO PER COLPIRE': 'TO HIT', 'DANNI E TIPOLOGIA': 'DAMAGE & TYPE', 'APPUNTI': 'NOTES', 'PRIVILEGI DELLE CLASSI': 'CLASS FEATURES',
  'COMPETENZE': 'PROFICIENCIES', 'ARMATURE': 'ARMOR', 'Leggera': 'Light', 'Media': 'Medium', 'Pesante': 'Heavy', 'Scudo': 'Shield',
  'SPECIE E LINGUAGGI': 'SPECIES & LANGUAGES', 'SPECIE': 'SPECIES', 'ETÀ': 'AGE', 'TALENTI': 'FEATS',
  'ABILITÀ DA INCANTATORE': 'SPELLCASTING ABILITY', 'BONUS PER COLPIRE': 'SPELL ATTACK', 'CAMBIO INCANTESIMI': 'SPELL CHANGES', 'SLOT INCANTESIMO': 'SPELL SLOTS',
  'LVL': 'LVL', 'TOTALI': 'TOTAL', 'RICARICA SLOT INCANTESIMO': 'SLOT RECOVERY', 'INVENTARIO': 'INVENTORY', 'INCANTESIMI PREPARATI': 'PREPARED SPELLS',
  'NOME': 'NAME', 'TEMPO DI LANCIO': 'CASTING TIME', 'GITTATA': 'RANGE', 'REQUISITI': 'COMPONENTS',
  'IMMAGINE DEL PERSONAGGIO': 'CHARACTER IMAGE', 'ALTEZZA E TAGLIA': 'HEIGHT & SIZE', 'CAPELLI E OCCHI': 'HAIR & EYES', 'PESO': 'WEIGHT', 'CARNAGIONE': 'SKIN',
  'BACKGROUND DEL PERSONAGGIO': 'CHARACTER BACKGROUND', 'CONDIZIONI': 'CONDITIONS', 'CARATTERE DEL PERSONAGGIO': 'CHARACTER TRAITS', 'OBIETTIVI E IDEALI': 'GOALS & IDEALS', 'LEGAMI E DIFETTI': 'BONDS & FLAWS',
  'Atletica': 'Athletics', 'Acrobazia': 'Acrobatics', 'Furtività': 'Stealth', 'Rapidità di Mano': 'Sleight of Hand', 'Arcano': 'Arcana', 'Indagare': 'Investigation', 'Natura': 'Nature', 'Religione': 'Religion', 'Storia': 'History',
  'Gestire Animali': 'Animal Handling', 'Intuizione': 'Insight', 'Medicina': 'Medicine', 'Percezione': 'Perception', 'Sopravvivenza': 'Survival', 'Inganno': 'Deception', 'Intimidire': 'Intimidation', 'Intrattenere': 'Performance', 'Persuasione': 'Persuasion',
  'Nuovo': 'New', 'Aggiungi': 'Add', 'Armi': 'Weapons', 'Armature': 'Armor', 'Oggetti': 'Items', 'Cerca…': 'Search…', 'Nome': 'Name', 'Descrizione': 'Description', 'Peso (kg)': 'Weight (kg)',
  'Danno': 'Damage', 'Cura': 'Heal', 'PF temporanei': 'Temp HP', 'Quantità': 'Amount', 'Tipo di danno': 'Damage type', 'Resistenze e vulnerabilità': 'Resistances & vulnerabilities',
  'Importa font': 'Import font', 'Font': 'Font', 'Dimensione': 'Size', 'Colore': 'Color', 'Ripristina': 'Reset', 'Logo e dadi': 'Logo & dice',
  'Zoom': 'Zoom', 'Modifica': 'Edit', 'Rimuovi': 'Remove', 'Scegli…': 'Choose…', 'Salvato': 'Saved', 'Peso trasportato': 'Carried weight', 'Peso': 'Weight',
  'Resistenza': 'Resistance', 'Vulnerabilità': 'Vulnerability', 'Immunità': 'Immunity', 'Normale': 'Normal',
  'Aggiungi classe': 'Add class', 'Livello': 'Level', 'Sottoclasse': 'Subclass', 'Dado vita': 'Hit die', 'Tipo di incantatore': 'Spellcaster type',
  'Aggiungi riga': 'Add row',
  'EQ.': 'EQP.', 'OGGETTO': 'ITEM', 'Q.TÀ': 'QTY', 'PESO kg': 'WT kg', 'ATTACCHI (continua)': 'ATTACKS (cont.)', 'INCANTESIMI PREPARATI (continua)': 'PREPARED SPELLS (cont.)', 'INVENTARIO (continua)': 'INVENTORY (cont.)',
  'Aggiungi 40 incantesimi': 'Add 40 spells', 'Peso per unità (kg)': 'Weight per unit (kg)', 'Condizioni attive': 'Active conditions', 'CD incantesimi': 'Spell DC',
  'Attivane una dal pulsante qui sotto o dalla lista nella pagina Background.': 'Turn one on with the button below or from the list on the Background page.',
  'Niente da annullare': 'Nothing to undo', 'Niente da ripetere': 'Nothing to redo', 'Ripeti': 'Redo', 'Formula': 'Formula', 'clic per modificare': 'click to edit',
  'Automatico': 'Automatic', 'Torna alla formula automatica': 'Back to the automatic formula', 'Variabili': 'Variables', 'modificatori': 'modifiers', 'competenza': 'proficiency', 'Operazioni': 'Operations', 'Esempio': 'Example',
  'Formula non valida: usa solo variabili, numeri e + − * / ( )': 'Invalid formula: use only variables, numbers and + − * / ( )', 'dadi': 'dice',
  'BONUS PER COLPIRE (incantesimi)': 'SPELL ATTACK BONUS', 'CD TIRO SALVEZZA (incantesimi)': 'SPELL SAVE DC',
 'Nessuno': 'None', 'Pieno': 'Full', 'Metà': 'Half', 'Terzo': 'Third', 'Patto': 'Pact',
};
