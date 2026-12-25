import { ETAPPEN } from './etappen.js';
import { zustand, lies, wochen, plan, probelauf, text, anzahl, andere, LAEUFER, WER, TOTAL, BIS, STARTTAG, ZIELTAG, TAG } from './rennen.js';
import { szene } from './laeufer.js';
import { TEILE } from './teile.js';

/* Auf GitHub Pages steht der Repo-Name in der Adresse. So stimmt alles auch nach einem Umbenennen. */
const BESITZER = 'lucavkleiner-collab', NAME = (location.hostname.endsWith('.github.io') && location.pathname.split('/')[1]) || 'Quant-Matura-26-30', REPO = BESITZER + '/' + NAME, HUB = 'https://github.com/' + REPO, API = 'https://api.github.com/repos/' + REPO;
const $ = i => document.getElementById(i), M = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const datum = t => { const d = new Date(t); return `${d.getDate()}. ${M[d.getMonth()]} ${d.getFullYear()}`; };
const kurz = s => s.split('-').reverse().map((x, i) => i < 2 ? +x : x).join('.');
const zahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
const schreib = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
const merk = { lies: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, setz: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat */ } } };

let eintraege = [], commits = [], sim = null, Z = zustand([]), ich = merk.lies('rennen-ich');

/* ---------- Anzeige ---------- */
let titel = '';
function kopfzeile() {
  const t = Z.fertig ? ['Im Ziel'] : Z.vorne ? [LAEUFER[Z.vorne], 'führt'] : ['Gleichstand'], schmal = innerWidth < 760, neu = t.join('|') + schmal;
  if (neu !== titel) { titel = neu; const zeilen = schmal ? t : [t.join(' ')]; $('titel').replaceChildren(...zeilen.flatMap((x, i) => { const s = document.createElement('span'); s.textContent = x; return i ? [document.createElement('br'), s] : [s]; })); }
  passe();
}
function passe() {
  const h = $('titel'), sp = [...h.querySelectorAll('span')], B = h.parentElement; h.style.fontSize = '100px';
  h.style.fontSize = Math.min(100 * B.clientWidth * .94 / Math.max(...sp.map(x => x.offsetWidth)), B.clientHeight * (sp.length > 1 ? .27 : .48)) + 'px';
}
const art = w => Z.fertig ? 'ziel' : Z.wer[w].amTor ? 'tor' : 'lauf';
const bild = szene($('bild'), () => ({ vorne: Z.vorne, abstand: Z.abstand, k: art('k'), g: art('g') }), () => { const h = $('titel'), B = h.parentElement.getBoundingClientRect(), r = h.getBoundingClientRect(); return r.top - B.top + r.height * (h.querySelector("br") ? .8 : .64); });

function lagesatz() {
  const p = Z.plan, best = Math.max(Z.wer.k.schritte, Z.wer.g.schritte), diff = Math.floor(p) - best;
  if (Z.fertig) return 'Beide sind durch alle 14 Prüfungen. Die App ist fertig.';
  const wart = WER.find(w => Z.wer[w].amTor);
  if (wart) return `${LAEUFER[wart]} steht am Tor von Etappe ${Z.etappe + 2} und wartet auf ${LAEUFER[andere(wart)]}`;
  if (!best) return 'Etappe 1 ist offen. Wer trägt den ersten Schritt ein?';
  const v = Z.vorne ? (Z.abstand ? `${zahl(Z.abstand, 'Schritt', 'Schritte')} Vorsprung. ` : 'Gleich viele Schritte, aber mehr Etappensiege. ') : 'Beide haben gleich viele Schritte. ';
  return v + (diff > 0 ? `Der Zeitplan liegt ${zahl(diff, 'Schritt', 'Schritte')} vor euch.` : 'Ihr liegt im Zeitplan.');
}
function zeig() {
  const jetzt = sim ? sim.t : Date.now(); Z = zustand(sim ? sim.e : eintraege, jetzt);
  kopfzeile(); schreib('lage', lagesatz());
  for (const w of WER) { schreib('z' + w, String(Z.wer[w].schritte)); schreib('s' + w, `von ${TOTAL} Schritten, ${zahl(Z.wer[w].siege, 'Etappensieg', 'Etappensiege')}`); }
  const e = ETAPPEN[Z.etappe], tage = Math.ceil((Date.parse(e.d + 'T23:59:59') - jetzt) / TAG);
  schreib('etitel', Z.fertig ? 'Ihr seid im Ziel' : `Etappe ${Z.etappe + 1}: ${e.t}`);
  schreib('etext', Z.fertig ? 'Alle 100 Schritte sind bei beiden eingetragen.' : `Diese Etappe baut das Teil «${e.teil}». Hak ab, was du geschafft hast, und trag es auf GitHub ein.`);
  schreib('tage', Z.fertig ? '100' : String(Math.abs(tage))); schreib('tagetext', Z.fertig ? 'Schritte geschafft' : `${Math.abs(tage) === 1 ? 'Tag' : 'Tage'} ${tage < 0 ? 'über dem Termin vom' : 'bis zur Prüfung am'} ${datum(Date.parse(e.d + 'T12:00:00'))}`);
  formular(); app(); kurve(); liste(); serie(jetzt); bild.los();
}

/* Formular */
let formstand = '';
function formular() {
  const f = $('schritte'), s = JSON.stringify([ich, Z.etappe, Z.fertig, !!sim, ich && [...Z.wer[ich].hat.keys()].sort()]);
  if (s === formstand) return; formstand = s;
  if (ich) $('wer' + ich).checked = true;
  f.replaceChildren(); f.className = ich || ''; $('senden').hidden = !ich || Z.fertig || Z.wer[ich].amTor;
  if (!ich) { schreib('hinweis', 'Wähl zuerst deinen Namen.'); return; }
  if (Z.fertig) { schreib('hinweis', 'Es gibt nichts mehr einzutragen.'); return; }
  const i = Z.etappe, hat = Z.wer[ich].hat;
  const block = (name, von, bis) => { const h = document.createElement('h3'); h.textContent = name; f.append(h); for (let n = von; n < bis; n++) { const id = `${i + 1}.${n + 1}`, l = document.createElement('label'), x = document.createElement('input'), t = document.createElement('span'); x.type = 'checkbox'; x.id = 's' + id; x.value = id; x.checked = x.disabled = hat.has(id); t.textContent = text(i, n); l.append(x, t); f.append(l); } };
  block('Training', 0, ETAPPEN[i].z.length); block('Prüfung', ETAPPEN[i].z.length, anzahl(i)); knopf();
}
const neue = () => [...document.querySelectorAll('#schritte input:checked:not(:disabled)')].map(x => x.value);
function knopf() {
  const n = neue().length; $('senden').disabled = !n || !!sim; $('senden').textContent = n ? `${zahl(n, 'Schritt', 'Schritte')} auf GitHub eintragen` : 'Auf GitHub eintragen';
  schreib('hinweis', Z.wer[ich].amTor ? `Du hast diese Etappe geschafft. Das Tor geht auf, sobald ${LAEUFER[andere(ich)]} auch durch ist.` : sim ? 'Während der Simulation kannst du nichts eintragen.' : 'GitHub öffnet sich mit dem fertigen Text. Drück dort nur noch auf «Create». Nach etwa einer Minute steht der Schritt hier.');
}
$('form').addEventListener('change', ev => { if (ev.target.name === 'wer') { ich = ev.target.value; merk.setz('rennen-ich', ich); formular(); } else knopf(); });
$('form').addEventListener('submit', ev => {
  ev.preventDefault(); const n = neue(); if (!n.length || sim) return; const i = Z.etappe;
  const body = `Läufer: ${LAEUFER[ich]}\n\nEtappe ${i + 1}, ${ETAPPEN[i].t}:\n${n.map(id => `- [x] ${id} ${text(i, id.split('.')[1] - 1)}`).join('\n')}\n\nBeweis (Link, Foto oder ein Satz): \n\n_Falsch eingetragen? Dieses Issue mit «Close as not planned» schliessen._`;
  open(`${HUB}/issues/new?${new URLSearchParams({ title: `Rennen: ${LAEUFER[ich]}, Etappe ${i + 1}, ${zahl(n.length, 'Schritt', 'Schritte')}`, body })}`, '_blank', 'noopener');
});

/* App-Teile */
$('app').innerHTML = ETAPPEN.map((e, i) => { const s = `<svg viewBox="0 0 120 80" aria-hidden="true">${TEILE[i]}</svg>`; return `<li><div class="kunst">${s}${s}</div><b>${e.teil}</b><small></small></li>`; }).join('');
function app() {
  [...$('app').children].forEach((li, i) => {
    const hab = i < Z.bestanden ? 2 * anzahl(i) : i > Z.etappe ? 0 : WER.reduce((s, w) => s + stufe(w, i), 0), f = hab / (2 * anzahl(i));
    li.classList.toggle('an', f === 1); li.firstChild.style.setProperty('--f', f); const t = f === 1 ? 'Fertig' : i === Z.etappe ? `In Arbeit, ${Math.round(f * 100)} %` : `Etappe ${i + 1}`; if (li.lastChild.textContent !== t) li.lastChild.textContent = t;
  });
  schreib('appstand', `${Z.bestanden} von 14 Teilen fertig.`);
}
const stufe = (w, i) => { let n = 0; for (let s = 1; s <= anzahl(i); s++) n += Z.wer[w].hat.has(`${i + 1}.${s}`); return n; };

/* Kurs */
let W = 0, H = 0; const R = { l: 38, r: 16, o: 16, u: 34 }, T0 = STARTTAG, T1 = Date.parse('2030-04-15T12:00:00Z');
const X = t => R.l + (t - T0) / (T1 - T0) * (W - R.l - R.r), Y = n => H - R.u - n / TOTAL * (H - R.o - R.u);
function kurve() {
  if (!W) return; const s = [], jetzt = Math.min(Z.jetzt, T1), breit = W > 700;
  for (const n of [0, 25, 50, 75, 100]) s.push(`<path d="M${R.l} ${Y(n)}H${W - R.r}" stroke="#333"/><text x="${R.l - 8}" y="${Y(n) + 5}" text-anchor="end">${n}</text>`);
  for (const j of [2027, 2028, 2029, 2030]) { const x = X(Date.parse(j + '-01-01T12:00:00Z')); s.push(`<path d="M${x} ${H - R.u}v7" stroke="#888"/><text x="${x + 4}" y="${H - 8}">${j}</text>`); }
  s.push(`<path d="M${X(T0)} ${Y(0)}${ETAPPEN.map((e, i) => `L${X(Date.parse(e.d))} ${Y(BIS[i])}`).join('')}" fill="none" stroke="#8a8a8a" stroke-width="2" stroke-dasharray="5 6"/>`);
  ETAPPEN.forEach((e, i) => { const x = X(Date.parse(e.d)), y = Y(BIS[i]), an = i < Z.bestanden; s.push(`<circle cx="${x}" cy="${y}" r="${breit && !an ? 11 : 4}" fill="${an ? '#fff' : '#000'}" stroke="${an ? '#fff' : '#8a8a8a'}" stroke-width="2"/>`); if (breit && !an) s.push(`<text x="${x}" y="${y + 4.5}" text-anchor="middle" style="font-size:13px;font-weight:800;fill:#fff">${i + 1}</text>`); });
  s.push(`<text x="${X(Date.parse('2029-04-28')) - 16}" y="${Y(BIS[9]) - 10}" text-anchor="end">Zeitplan</text>`);
  s.push(`<path d="M${X(jetzt)} ${R.o}V${H - R.u}" stroke="#666"/>`);
  const enden = WER.map(w => [w, Y(Z.wer[w].schritte)]).sort((a, b) => a[1] - b[1]);
  for (const w of ['g', 'k']) { let n = 0, d = `M${X(T0)} ${Y(0)}`; for (const t of Z.wer[w].verlauf) { d += `H${X(t).toFixed(1)}V${Y(++n).toFixed(1)}`; } s.push(`<path d="${d}H${X(jetzt)}" fill="none" stroke="${w === 'k' ? '#6f7bff' : '#fff'}" stroke-width="3" stroke-linejoin="round"/>`); }
  const eng = Math.abs(enden[0][1] - enden[1][1]) < 20, mitteY = (enden[0][1] + enden[1][1]) / 2, links = X(jetzt) > W - 120;
  enden.forEach(([w, y], i) => { let ty = eng ? mitteY + (i ? 11 : -11) : y; ty = Math.min(ty, H - R.u - (i ? 6 : 28)); s.push(`<circle cx="${X(jetzt)}" cy="${y}" r="${w === 'g' && eng ? 8 : 5}" fill="${w === 'k' ? '#6f7bff' : '#fff'}" stroke="#000" stroke-width="2"/>`, `<text class="name" x="${X(jetzt) + (links ? -14 : 14)}" y="${ty + 5}" text-anchor="${links ? 'end' : 'start'}" style="paint-order:stroke;stroke:#000;stroke-width:5px">${LAEUFER[w]}, ${Z.wer[w].schritte}</text>`); });
  $('kurs').innerHTML = s.join('');
}
const beob = new ResizeObserver(() => { W = $('kurs').clientWidth; H = $('kurs').clientHeight; $('kurs').setAttribute('viewBox', `0 0 ${W} ${H}`); kurve(); }); beob.observe($('kurs'));
$('kurs').addEventListener('pointermove', ev => {
  const x = ev.clientX - $('kurs').getBoundingClientRect().left, t = Math.min(T1, Math.max(T0, T0 + (x - R.l) / (W - R.l - R.r) * (T1 - T0))), p = $('tipp');
  const zeilen = [datum(t), `Zeitplan: ${Math.floor(plan(t))} Schritte`]; if (t <= Z.jetzt) for (const w of WER) zeilen.push(`${LAEUFER[w]}: ${zahl(Z.wer[w].verlauf.filter(v => v <= t).length, 'Schritt', 'Schritte')}`);
  p.replaceChildren(...zeilen.map((z, i) => { const d = document.createElement(i ? 'div' : 'b'); d.textContent = z; return d; })); p.hidden = false; p.style.left = Math.min(W - p.offsetWidth, Math.max(0, x + (x > W / 2 ? -p.offsetWidth - 16 : 16))) + 'px';
});
$('kurs').addEventListener('pointerleave', () => { $('tipp').hidden = true; });

/* Etappenliste */
$('liste').innerHTML = ETAPPEN.map((e, i) => `<details><summary><span class="gross">${i + 1}</span><b></b><span class="balken"><i class="k"></i><i class="g"></i></span><span></span></summary><ul>${Array.from({ length: anzahl(i) }, () => '<li><i class="k"></i><i class="g"></i><span></span></li>').join('')}</ul></details>`).join('');
[...$('liste').children].forEach((d, i) => { d.querySelector('b').textContent = ETAPPEN[i].t; d.querySelectorAll('li span').forEach((x, s) => { x.textContent = text(i, s); }); });
function liste() {
  [...$('liste').children].forEach((d, i) => {
    const sieg = Z.sieger[i], rechts = d.querySelector('summary').lastElementChild, t = sieg ? `Sieg: ${sieg === 'beide' ? 'beide gleichzeitig' : LAEUFER[sieg]}` : `Prüfung ${kurz(ETAPPEN[i].d)}`; if (rechts.textContent !== t) rechts.textContent = t;
    const b = d.querySelectorAll('.balken i'); WER.forEach((w, j) => { const n = stufe(w, i); b[j].style.setProperty('--w', n / anzahl(i) * 100 + '%'); b[j].title = `${LAEUFER[w]}: ${n} von ${anzahl(i)}`; });
    d.querySelectorAll('li').forEach((li, s) => WER.forEach((w, j) => { const an = Z.wer[w].hat.has(`${i + 1}.${s + 1}`), x = li.children[j]; x.classList.toggle('an', an); x.title = `${LAEUFER[w]}: ${an ? 'geschafft' : 'offen'}`; }));
  });
}
function serie(jetzt) {
  const s = $('wochen'); s.hidden = !!sim; if (sim) return; const r = wochen(commits, BESITZER, jetzt);
  s.innerHTML = '<p>Wochen mit mindestens einem Commit im Projekt, die laufende Woche ganz rechts. Zählt nicht für das Rennen, verrät aber, wer dranbleibt.</p>' + WER.map(w => `<div class="${w}"><b>${LAEUFER[w]}</b><span role="img" aria-label="${r[w].filter(Boolean).length} von 12 Wochen">${r[w].map(x => `<i class="${x ? 'an' : ''}"></i>`).join('')}</span></div>`).join('');
}

/* ---------- Stand von GitHub ---------- */
let holt = false, geholt = 0;
async function hol(pfad) {
  const alle = [];
  for (let s = 1; s <= 10; s++) { const a = await fetch(`${API}/${pfad}&per_page=100&page=${s}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } }); if (!a.ok) throw Object.assign(Error(a.status), { status: a.status }); const d = await a.json(); alle.push(...d); if (d.length < 100) break; }
  return alle;
}
async function lade() {
  if (holt) return; holt = true; schreib('meld', 'Stand wird von GitHub geladen.');
  try {
    const seit = new Date(Date.now() - 90 * TAG).toISOString();
    const [i, c] = await Promise.all([hol('issues?state=all'), hol('commits?since=' + seit).catch(() => null)]);
    eintraege = i.map(lies).filter(Boolean); if (c) commits = c.map(x => ({ author: x.author && { login: x.author.login, type: x.author.type }, commit: { author: { date: x.commit.author.date } } }));
    geholt = Date.now(); merk.setz('rennen-stand', { geholt, eintraege, commits }); schreib('meld', `Stand von ${new Date(geholt).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })} Uhr.`); zeig();
  } catch (f) {
    const alt = geholt ? ` Du siehst den Stand vom ${datum(geholt)}.` : '';
    schreib('meld', (f.status === 403 || f.status === 429 ? 'GitHub erlaubt nur 60 Abfragen pro Stunde. Versuch es später nochmals.' : f.status === 404 ? 'Das Projekt ist auf GitHub nicht öffentlich. Ohne das kann die Seite den Stand nicht lesen.' : 'GitHub ist nicht erreichbar. Prüfe deine Verbindung und lade neu.') + alt);
  } finally { holt = false; }
}
const alt = merk.lies('rennen-stand'); if (alt) { eintraege = alt.eintraege || []; commits = alt.commits || []; geholt = alt.geholt || 0; }
$('laden').addEventListener('click', lade);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - geholt > 45e3) lade(); });

/* ---------- Vorspulen ---------- */
const DAUER = 18e3, ENDE = ZIELTAG + 12 * TAG;
function spule(ab = 0) {
  sim = { e: probelauf(), t: STARTTAG, start: performance.now() - ab * DAUER, letzte: 0 }; $('sim').hidden = false;
  const lauf = z => { if (!sim) return; const f = Math.min(1, (z - sim.start) / DAUER); if (z - sim.letzte > 90 || f === 1) { sim.letzte = z; sim.t = STARTTAG + f * (ENDE - STARTTAG); schreib('simtext', `Erfundenes Rennen: ${datum(sim.t)}`); zeig(); } if (f < 1) requestAnimationFrame(lauf); }; requestAnimationFrame(lauf);
}
$('spulen').addEventListener('click', () => { scrollTo({ top: 0 }); spule(); });
$('simaus').addEventListener('click', () => { sim = null; $('sim').hidden = true; zeig(); });

$('teilen').addEventListener('click', async () => {
  const url = location.href.split('#')[0];
  try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); schreib('meld', 'Link kopiert.'); } } catch (f) { if (f.name !== 'AbortError') schreib('meld', 'Link zum Kopieren: ' + url); }
});
$('repo').href = HUB;
addEventListener('resize', kopfzeile); document.fonts?.ready.then(() => { kopfzeile(); bild.mal(); });
zeig(); lade();
export const pruef = { stell(t) { sim = { e: probelauf(), t }; $('sim').hidden = false; schreib('simtext', `Erfundenes Rennen: ${datum(t)}`); zeig(); }, setz(e) { eintraege = e; zeig(); } };
