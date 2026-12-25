# Wettrennen zur Quant-Matura

Webseite: https://lucavkleiner-collab.github.io/Quant-Matura-26-30/

Zwei Läufer, 14 Etappen, 100 Schritte. Der Branch `gh-pages` enthält nur diese Webseite, der Code der Maturaarbeit liegt auf `main`.

## So funktioniert es

- Jeder Eintrag ist ein GitHub-Issue. Die Seite öffnet ihn mit fertigem Text, ihr drückt nur noch auf «Create».
- Es zählen nur Issues vom Besitzer und von eingeladenen Mitgliedern (Settings, Collaborators).
- Falsch eingetragen: Issue mit «Close as not planned» schliessen.
- Die Seite liest den Stand direkt aus den öffentlichen Issues. Es gibt keinen Server und kein Passwort.

## Ändern

| Datei | Inhalt |
|---|---|
| `etappen.js` | Etappen, Termine und Schritte. Reihenfolge und Anzahl nach dem Start nicht mehr ändern |
| `rennen.js` | Regeln und Berechnung, Tests mit `node --test` |
| `laeufer.js`, `teile.js` | Läufer und Zeichnungen der App-Teile |
| `seite.js`, `stil.css`, `index.html` | Anzeige |

Schriften: Anton und Archivo (SIL Open Font License, siehe `schrift/`). Gebaut mit Claude Code.

Den Namen des Repos liest die Seite aus ihrer Adresse. Nach einem Umbenennen muss nur die Vorschau (`og:image` in `index.html`) angepasst werden.
