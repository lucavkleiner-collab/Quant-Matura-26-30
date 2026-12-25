/* Regeln des Rennens. Keine Anzeige, kein Netz: alles hier lässt sich mit node testen. */
import { ETAPPEN, START } from './etappen.js';

export const LAEUFER = { k: 'Luca K.', g: 'Luca G.' };
export const WER = ['k', 'g'];
export const andere = w => (w === 'k' ? 'g' : 'k');
export const TAG = 864e5;
const ms = s => Date.parse(s + 'T12:00:00Z');
export const anzahl = i => ETAPPEN[i].z.length + ETAPPEN[i].k.length;
export const TOTAL = ETAPPEN.reduce((s, _, i) => s + anzahl(i), 0);
/* Schritte bis und mit Etappe i */
export const BIS = ETAPPEN.map((_, i) => ETAPPEN.slice(0, i + 1).reduce((s, _, j) => s + anzahl(j), 0));
export const text = (i, s) => [...ETAPPEN[i].z, ...ETAPPEN[i].k][s];
export const ZIELTAG = ms(ETAPPEN.at(-1).d);
export const STARTTAG = ms(START);

/* Der Zeitplan läuft innerhalb jeder Etappe gleichmässig bis zum Prüfungstag. */
export function plan(t) {
  let von = STARTTAG, schon = 0;
  for (let i = 0; i < ETAPPEN.length; i++) {
    const bis = ms(ETAPPEN[i].d);
    if (t < bis) return schon + Math.max(0, (t - von) / (bis - von)) * anzahl(i);
    von = bis; schon = BIS[i];
  }
  return TOTAL;
}

/* Ein GitHub-Issue wird zum Eintrag, wenn es von einem Mitglied des Repos stammt. */
const DARF = ['OWNER', 'COLLABORATOR', 'MEMBER'];
export function lies(issue) {
  if (!issue || issue.pull_request || !/^Rennen\b/.test(issue.title || '')) return null;
  if (!DARF.includes(issue.author_association)) return null;
  if (issue.state === 'closed' && issue.state_reason !== 'completed') return null;
  const text = issue.body || '';
  const name = /^Läufer: Luca ([KG])\./m.exec(text);
  if (!name) return null;
  const schritte = [...text.matchAll(/^\s*[-*] \[[xX]\] (\d+)\.(\d+)\b/gm)].map(m => m[1] + '.' + m[2]).filter(gibts);
  const zeit = Date.parse(issue.created_at);
  return schritte.length && zeit ? { wer: name[1].toLowerCase(), zeit, schritte } : null;
}
export function gibts(id) {
  const [e, s] = id.split('.').map(Number);
  return e >= 1 && e <= ETAPPEN.length && s >= 1 && s <= anzahl(e - 1);
}

/* Rechnet das ganze Rennen aus den Einträgen nach.
   Regel: Eine neue Etappe öffnet erst, wenn beide die vorherige bestanden haben.
   Früher Eingetragenes zählt ab dem Moment, in dem das Tor aufgeht. */
export function zustand(eintraege, jetzt = Date.now()) {
  const zeit = { k: new Map(), g: new Map() };
  for (const e of eintraege) if (e.zeit <= jetzt) for (const s of e.schritte)
    if (!zeit[e.wer].has(s) || zeit[e.wer].get(s) > e.zeit) zeit[e.wer].set(s, e.zeit);

  const r = { wer: {}, etappe: 0, sieger: [], offen: [STARTTAG], fertig: false, jetzt };
  const punkte = { k: [], g: [] }, fertigAm = { k: [], g: [] };
  for (let i = 0; i < ETAPPEN.length; i++) {
    for (const w of WER) {
      const da = [];
      for (let s = 1; s <= anzahl(i); s++) { const t = zeit[w].get(i + 1 + '.' + s); if (t !== undefined) da.push(t); }
      punkte[w].push(...da.map(t => Math.max(t, i ? r.offen[i] : t)));
      /* Für den Etappensieg zählt, wann der letzte Schritt eingetragen wurde. */
      if (da.length === anzahl(i)) fertigAm[w][i] = Math.max(...da);
    }
    const a = fertigAm.k[i], b = fertigAm.g[i];
    r.sieger[i] = a === undefined && b === undefined ? null : b === undefined || a < b ? 'k' : a === undefined || b < a ? 'g' : 'beide';
    r.etappe = i;
    if (a === undefined || b === undefined) break;
    r.offen[i + 1] = Math.max(a, b);
    if (i === ETAPPEN.length - 1) r.fertig = true;
  }
  for (const w of WER) r.wer[w] = {
    schritte: punkte[w].length,
    verlauf: punkte[w].sort((a, b) => a - b),
    siege: r.sieger.filter(s => s === w).length,
    hat: zeit[w],
    amTor: !r.fertig && fertigAm[w][r.etappe] !== undefined,
    letzter: Math.max(0, ...punkte[w]),
  };
  r.bestanden = r.fertig ? ETAPPEN.length : r.etappe;
  r.plan = plan(jetzt);
  const d = r.wer.k.schritte - r.wer.g.schritte || r.wer.k.siege - r.wer.g.siege;
  r.vorne = d > 0 ? 'k' : d < 0 ? 'g' : null;
  r.abstand = Math.abs(r.wer.k.schritte - r.wer.g.schritte);
  return r;
}

/* Wochen mit mindestens einem Commit, die neuste zuletzt. */
export function wochen(commits, besitzer, jetzt = Date.now(), n = 12) {
  const r = { k: Array(n).fill(false), g: Array(n).fill(false) };
  const montag = t => Math.floor((t / TAG + 3) / 7);
  for (const c of commits) {
    const a = c.author;
    if (!a?.login || a.type === 'Bot' || a.login === 'claude') continue;
    const i = n - 1 - (montag(jetzt) - montag(Date.parse(c.commit.author.date)));
    if (i >= 0 && i < n) r[a.login.toLowerCase() === besitzer.toLowerCase() ? 'k' : 'g'][i] = true;
  }
  return r;
}

/* Erfundenes Rennen zum Vorspulen. Immer derselbe Ablauf. */
export function probelauf() {
  let s = 7; const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const aus = []; let von = STARTTAG;
  ETAPPEN.forEach((e, i) => {
    const bis = ms(e.d), n = anzahl(i); let tor = 0;
    for (const w of WER) {
      const ende = von + (bis - von) * (.72 + .33 * z());
      const t = Array.from({ length: n }, () => von + (ende - von) * Math.pow(z(), .8)).sort((a, b) => a - b); t[n - 1] = ende;
      t.forEach((x, j) => aus.push({ wer: w, zeit: x, schritte: [i + 1 + '.' + (j + 1)] })); tor = Math.max(tor, ende);
    }
    von = tor;
  });
  return aus;
}
