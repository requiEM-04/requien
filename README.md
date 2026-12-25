# REQUIEN: Cut the Saints

Actionspiel aus der Sicht von hinten, im Browser und am Handy. Du bist ein Schnitter und schwingst dich an zwei Seilen durch den Wald Nimmerhain. Wer dort begraben wird, kehrt als Requiem zurück: ein Riese aus Holz und Knochen mit einer Maske. Ein schneller Schnitt in den Nacken erlöst ihn.

Stand r0.2: Hauptmenü, Vorspann, die Siedlung Schnitterstand als Übung, zwei kleinere Requien (der Novize, der Büßer) und Omen als Boss mit Auftritt und Finale. Der Fortschritt wird im Browser gemerkt.

## Steuerung
| | Maus und Tastatur | Finger | Controller |
|---|---|---|---|
| Linkes, rechtes Seil | linke, rechte Maustaste | zwei Knöpfe, Daumen dazwischen wirft beide | L2, R2 |
| Klingen | E | Knopf darüber, auch vom Seil hinaufwischen | R1 oder X |
| Springen, Gas, Stoß | Leertaste | Knopf, am Seil auch Stick ganz nach außen | L1 oder A |
| Laufen, Umschauen | WASD, Maus | linker Daumen, rechts wischen | Sticks |

## Aufbau
Statische Seite, Vanilla-ES-Module, GitHub Pages, nur relative Pfade. three.js r187 (WebGPU, am Handy WebGL 2), Physik Rapier 0.21, fester Takt 1/60 s.

- **Seite:** `index.html`, `css/`. `js/einstieg.js` Menü und Ladebild, `js/kulisse.js` das bewegte Bild dahinter (aus `bilder/`), `js/stand.js` Spielstand und Bestzeit, `js/steuerliste.js` Tafel „Steuerung“, `js/einstellungen.js`, `js/ui_pause.js`, `js/padmenue.js`.
- **Namen und Sätze:** alle sichtbaren Eigennamen, Untertitel und Aufträge stehen in `js/namen.js`.
- **Welt:** `js/wald.js` (Stämme, Siedlung, Brücken, Lichtungen, Orte), `js/baukasten.js`, `js/lichter.js`, `js/himmel.js`.
- **Kampf:** `js/kampf.js` (Ablauf der vier Etappen, Hieb, Treffer, Szenen), `js/gegner.js` (Verhalten und Angriffe), `js/riese.js` (Modell, Zonen, Bewegungen; `modelle/riese/`), `js/klingen.js`, `js/kampfanzeige.js`, `js/kampfton.js`, `js/kampftouch.js`.
- **Bewegung:** `js/zweiseil.js` (zwei Seile, Gas, Ausweichen vor Stämmen), `js/steuerung.js`, `js/kamera.js`, `js/physik.js`, `js/werte.js` (alle Zahlen), `js/eingabe.js`, `js/touch.js`, `js/pad.js`.
- **Figur:** `js/figur.js`, `js/kopf.js`, `js/tuch.js`, `modelle/figur/schnitter.glb`.
- **Grafik:** `js/farben.js` (einzige Farbquelle), `js/stoffe.js`, `js/grafik.js`, `js/nachbild.js`, `js/bildtakt.js`, `js/effekte.js`.
- **Ton:** `js/klang.js`, `js/bewegungston.js`, `js/musik.js`. Alles im Browser erzeugt, keine Tondateien.
- `vendor/` three.js und Rapier (Lizenzen in `vendor/LIZENZEN.md`). Schrift Figtree (OFL, `schrift/LIZENZ.txt`).

## Regeln
- Version `r0.2`, alle Modul-Importe tragen dieselbe `?v=`. Browser-Speicher nur mit Präfix `requien.`.
- Farben: Orange = Seile, Gas, Bewegung. Hellgrün = nur Schwachstellen. Weiß und Eisblau = Klingen und Wind. Ultramarin = Figur.
- Keine Geheimnisse ins Repo.

## Tests
Playwright mit Chromium, ohne Server und ohne Grafikkarte (sagt nichts über die Bildrate am echten Gerät).
- `node werkzeuge/test/spieltest.mjs [--nur menue,lauf,seile,siedlung,novize,buesser,omen,niederlage,touch,pad] [--bilder ordner]`: Menü, Bewegung, alle Etappen mit einem einfachen Spieler, echte Mehrfach-Berührung, nachgestellter Controller.
- `node werkzeuge/kulisse.mjs` malt das Menübild neu, `node werkzeuge/zeichen.mjs` die App-Zeichen.

## Adresse-Schalter
`?direkt` ohne Hauptmenü, `?etappe=0` bis `3` beginnt dort, `?ruhig` Menübild ohne Bewegung, `?webgl` erzwingt WebGL 2, `?webgpu` schaltet WebGPU am Handy ein, `?ohnefang` für Prüfungen (`window.__tg`).
