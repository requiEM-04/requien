# REQUIEN: Cut the Saints

Actionspiel im Browser und am Handy, aus der Sicht über die Schulter oder mit den Augen der Figur (Einstellung „Sicht“). Du bist ein Schnitter und schwingst dich an zwei Seilen durch den Wald Nimmerhain und die Grabstadt Immerruh. Wer im Wald begraben wird, kehrt als Requiem zurück: ein Riese aus Holz und Knochen mit einer Maske. Ein schneller Schnitt in den Nacken erlöst ihn.

Stand r0.3, zwei Teile:
- **Nimmerhain:** Vorspann, die Siedlung Schnitterstand als Übung, der Novize, der Büßer, die Kantorin, der Küster und Omen als Boss.
- **Immerruh:** Ankunft in der Stadt der Vesper, drei Särge in der Unterstadt, die Zwillinge (zwei Requien zugleich) und der Prior als Boss.

Jedes Requiem hat ein eigenes Aufwachen und Finale. Der Fortschritt wird im Browser gemerkt, im Menü lässt sich jedes erreichte Kapitel noch einmal spielen.

## Steuerung
| | Maus und Tastatur | Finger | Controller |
|---|---|---|---|
| Linkes, rechtes Seil | linke, rechte Maustaste | ein großer Knopf für beide (Einstellung „Seil-Knopf“: links und rechts) | L2, R2 |
| Im Flug lenken | A und D | linker Daumen zur Seite | linker Stick |
| Blick aufs Requiem | R | Auge oben rechts | rechten Stick drücken |
| Klingen | E | Knopf darüber, auch vom Seil hinaufwischen | R1 oder X |
| Springen, Gas, Stoß | Leertaste | Knopf neben dem Seil | L1 oder A |
| Laufen, Umschauen | WASD, Maus | linker Daumen, rechts wischen | Sticks |

## Aufbau
Statische Seite, Vanilla-ES-Module, GitHub Pages, nur relative Pfade. three.js r187 (WebGPU, am Handy WebGL 2), Physik Rapier 0.21, fester Takt 1/60 s.

- **Seite:** `index.html`, `css/`. `js/einstieg.js` Menü und Ladebild, `js/kulisse.js` das bewegte Bild dahinter (aus `bilder/`), `js/stand.js` Spielstand und Bestzeit, `js/steuerliste.js` Tafel „Steuerung“, `js/einstellungen.js`, `js/ui_pause.js`, `js/padmenue.js`.
- **Namen und Sätze:** alle sichtbaren Eigennamen, Untertitel und Aufträge stehen in `js/namen.js`.
- **Ablauf:** `js/etappen.js` (welche Etappe in welcher Welt spielt, wer dort wartet, alle Werte der Requien). `js/start.js` lädt nur die Welt, die man braucht; beim Wechsel der Welt lädt die Seite neu.
- **Welten:** `js/wald.js` und `js/stadt.js` haben dieselbe Schnittstelle (Orte, Übungsziele, Anker, Stämme oder Türme). Gemeinsame Bauteile in `js/werkstatt.js`, dazu `js/baukasten.js`, `js/lichter.js`, `js/himmel.js`. Szenen und Särge der Stadt in `js/stadtszenen.js`.
- **Kampf:** `js/kampf.js` (Etappen, Hieb, Treffer, Szenen), `js/gegner.js` (Verhalten und Angriffe), `js/riese.js` (Modell, Zonen, Bewegungen; `modelle/riese/`), `js/auftritt.js` (Aufwachen eines Requiems als Szene), `js/klingen.js`, `js/kampfanzeige.js`, `js/kampfton.js`, `js/kampftouch.js`.
- **Bewegung:** `js/zweiseil.js` (zwei Seile, Gas, Wahl der Stämme), `js/lenken.js` (dreht den Flug, ohne Tempo zu nehmen), `js/steuerung.js`, `js/kamera.js`, `js/physik.js`, `js/werte.js` (alle Zahlen), `js/eingabe.js`, `js/touch.js`, `js/pad.js`.
- **Figur:** `js/figur.js`, `js/kopf.js`, `js/tuch.js`, `modelle/figur/schnitter.glb`.
- **Grafik:** `js/farben.js` (einzige Farbquelle), `js/stoffe.js`, `js/grafik.js`, `js/nachbild.js`, `js/bildtakt.js`, `js/effekte.js`.
- **Ton:** `js/klang.js`, `js/bewegungston.js`, `js/musik.js`. Alles im Browser erzeugt, keine Tondateien.
- `vendor/` three.js und Rapier (Lizenzen in `vendor/LIZENZEN.md`). Schrift Figtree (OFL, `schrift/LIZENZ.txt`).

## Regeln
- Version `r0.3`, alle Modul-Importe tragen dieselbe `?v=`. Browser-Speicher nur mit Präfix `requien.`.
- Farben: erdig, gedeckt, dunstig. Orange = Seile, Gas, Bewegung. Hellgrün = nur Schwachstellen. Rostrot = Schärpe der Figur und Banner.
- Keine Geheimnisse ins Repo.

## Tests
Playwright mit Chromium, ohne Server und ohne Grafikkarte (sagt nichts über die Bildrate am echten Gerät).
- `node werkzeuge/test/spieltest.mjs [--nur menue,lauf,seile,siedlung,novize,buesser,kantorin,kuester,omen,niederlage,touch,daumen,pad,stadt,zwei,prior] [--bilder ordner]`: Menü, Bewegung, alle Etappen mit einem einfachen Spieler, echte Mehrfach-Berührung, ein absichtlich träger Daumen gegen jedes Requiem (der Kampf muss für Menschen zu schaffen sein), nachgestellter Controller.
- `node werkzeuge/kulisse.mjs` malt das Menübild neu, `node werkzeuge/zeichen.mjs` die App-Zeichen.

## Adresse-Schalter
`?direkt` ohne Hauptmenü, `?etappe=weg`, `schmal`, `vier`, `weide`, `hoch`, `omen`, `stadt`, `zwei` oder `prior` beginnt dort, `?ruhig` Menübild ohne Bewegung, `?webgl` erzwingt WebGL 2, `?webgpu` schaltet WebGPU am Handy ein, `?ohnefang` für Prüfungen (`window.__tg`).
