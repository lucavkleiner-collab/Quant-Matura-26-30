import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ETAPPEN } from './etappen.js';
import { zustand, lies, plan, wochen, probelauf, anzahl, TOTAL, BIS, STARTTAG, ZIELTAG, TAG } from './rennen.js';

const T = STARTTAG, alle = i => Array.from({ length: anzahl(i) }, (_, s) => `${i + 1}.${s + 1}`);
const e = (wer, tag, schritte) => ({ wer, zeit: T + tag * TAG, schritte });
const issue = x => ({ title: 'Rennen: Luca K., Etappe 1', author_association: 'OWNER', state: 'open', created_at: '2027-01-02T10:00:00Z', body: 'Läufer: Luca K.\n\n- [x] 1.1 Regel\n- [ ] 1.2 Fragen\n- [X] 1.3 Colab', ...x });

test('Strecke hat genau 100 Schritte und steigende Termine', () => {
  assert.equal(TOTAL, 100);
  ETAPPEN.forEach((x, i) => i && assert.ok(x.d > ETAPPEN[i - 1].d));
});
test('Start ist Gleichstand', () => {
  const r = zustand([], T);
  assert.equal(r.vorne, null); assert.equal(r.etappe, 0); assert.equal(r.wer.k.schritte, 0); assert.equal(r.plan, 0);
});
test('Wer mehr Schritte hat, führt; doppelte zählen einmal', () => {
  const r = zustand([e('g', 1, ['1.1', '1.2']), e('g', 2, ['1.2']), e('k', 1, ['1.1'])], T + 9 * TAG);
  assert.equal(r.vorne, 'g'); assert.equal(r.abstand, 1);
});
test('Tor: Vorarbeit zählt erst, wenn beide durch sind', () => {
  const a = [e('k', 1, alle(0)), e('k', 2, ['2.1'])];
  let r = zustand(a, T + 9 * TAG);
  assert.equal(r.wer.k.schritte, 8); assert.ok(r.wer.k.amTor); assert.equal(r.sieger[0], 'k'); assert.equal(r.etappe, 0);
  r = zustand([...a, e('g', 5, alle(0))], T + 9 * TAG);
  assert.equal(r.etappe, 1); assert.equal(r.wer.k.schritte, 9); assert.equal(r.wer.k.verlauf[8], T + 5 * TAG); assert.equal(r.wer.k.siege, 1); assert.equal(r.vorne, 'k');
});
test('Bei gleich vielen Schritten entscheidet der Etappensieg', () => {
  const r = zustand([e('k', 5, alle(0)), e('g', 3, alle(0))], T + 9 * TAG);
  assert.equal(r.abstand, 0); assert.equal(r.vorne, 'g');
});
test('Ziel gibt es nur zu zweit', () => {
  const a = ETAPPEN.flatMap((_, i) => [e('k', i + 1, alle(i)), e('g', i + 1.5, alle(i))]);
  assert.ok(zustand(a, ZIELTAG).fertig); assert.equal(zustand(a, ZIELTAG).bestanden, 14);
  assert.ok(!zustand(a.slice(0, -1), ZIELTAG).fertig);
});
test('Zukünftige Einträge zählen nicht', () => assert.equal(zustand([e('k', 5, ['1.1'])], T).wer.k.schritte, 0));
test('Zeitplan trifft jede Prüfung', () => {
  ETAPPEN.forEach((x, i) => assert.equal(plan(Date.parse(x.d + 'T12:00:00Z')), BIS[i]));
  assert.equal(plan(ZIELTAG + TAG), 100); assert.equal(plan(T - TAG), 0);
});
test('Einträge: nur Mitglieder, nur Häkchen, nur echte Schritte', () => {
  assert.deepEqual(lies(issue()).schritte, ['1.1', '1.3']);
  assert.equal(lies(issue({ author_association: 'NONE' })), null);
  assert.equal(lies(issue({ author_association: 'CONTRIBUTOR' })), null);
  assert.equal(lies(issue({ title: 'Frage' })), null);
  assert.equal(lies(issue({ pull_request: {} })), null);
  assert.equal(lies(issue({ body: null })), null);
  assert.equal(lies(issue({ body: 'Läufer: Luca G.\r\n- [x] 99.1 a\r\n- [x] 1.9 b' })), null);
  assert.equal(lies(issue({ body: 'Läufer: Luca G.\r\n- [x] 1.8 a\r\n' })).wer, 'g');
});
test('Zurückgezogene Einträge zählen nicht, erledigte schon', () => {
  assert.equal(lies(issue({ state: 'closed', state_reason: 'not_planned' })), null);
  assert.equal(lies(issue({ state: 'closed', state_reason: 'duplicate' })), null);
  assert.ok(lies(issue({ state: 'closed', state_reason: 'completed' })));
});
test('Commit-Wochen', () => {
  const c = (login, d, type = 'User') => ({ author: login && { login, type }, commit: { author: { date: d } } });
  const jetzt = Date.parse('2027-01-13T12:00:00Z');
  const r = wochen([c('Chef', '2027-01-11T00:30:00Z'), c('chef', '2027-01-10T23:00:00Z'), c('kollege', '2027-01-05T10:00:00Z'), c('claude', '2027-01-12T10:00:00Z'), c('x', '2027-01-12T10:00:00Z', 'Bot'), c(null, '2027-01-12T10:00:00Z')], 'chef', jetzt, 3);
  assert.deepEqual(r, { k: [false, true, true], g: [false, true, false] });
});
test('Probelauf kommt ins Ziel', () => {
  const r = zustand(probelauf(), ZIELTAG + 60 * TAG);
  assert.ok(r.fertig); assert.ok(r.wer.k.siege && r.wer.g.siege);
});
