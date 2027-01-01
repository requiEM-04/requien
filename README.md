# REQUIEN: Cut the Saints

Actionspiel im Browser und am Handy, aus der Sicht über die Schulter oder mit den Augen der Figur (Einstellung „Sicht“). Du bist ein Schnitter und schwingst dich an zwei Seilen durch den Wald Nimmerhain, die Grabstadt Immerruh an der Naht entlang, einem Damm, in dem Menschen wohnen, und am Ende in den ersten Baum hinein. Wer im Wald begraben wird, stirbt nicht, sondern steht als Requiem wieder auf: ein Riese aus Holz, Fleisch und Knochen mit einer Maske, der Menschen frisst. In seinem Nacken steckt noch der, der er war. Ein schneller Schnitt holt ihn heraus.

Das Spiel zeigt Blut, Wunden und Tote. Wie viel Blut fließt, stellt „Blut“ in den Einstellungen ein (Voll, Wenig).

Stand r0.7, vier Teile:
- **Nimmerhain:** Vorspann, die Siedlung Schnitterstand als Übung, der Novize, der Büßer, die Kantorin, der Küster und Omen als Boss.
- **Immerruh:** Ankunft in der Stadt der Vesper, drei Särge in der Unterstadt, die Zwillinge (zwei Requien zugleich) und der Prior als Boss.
- **Die Naht:** eine riesige Mauer mit Stuben, Stegen und Leuten darin. Jeder Zehnte wird hinausgehängt. Drei Käfige, die Waage mitten in der Wand, der Trog (zwei Requien zugleich) und die Amme als Boss: Sie greift in die Wand und holt Menschen heraus.
- **Aeterna:** das Finale im ersten Baum, einem hohlen Schacht mit einem schlagenden Herzen. Drei Adern kappen, hinter jeder steht eine Erinnerung aus Holz. Omen und der Novize stehen noch einmal auf, dann reißt das Herz auf. Der letzte Gegner hängt an drei Strängen, wirft Haken wie du und hat sich den Mund zugenäht. Danach entscheidest du dich, es gibt zwei Enden.

Überall sind Leute am Boden: Pilger, Trauernde, der Zehnte. Hat ein Requiem Hunger, geht es einem nach, packt ihn und frisst ihn. So lange achtet es nicht auf dich, sein Nacken liegt frei, und wer rechtzeitig schneidet, rettet den Menschen und bekommt ein Herz zurück.

Jedes Requiem hat ein eigenes Aufwachen (danach holt es sich gleich den Ersten) und Finale. Der Fortschritt wird im Browser gemerkt, im Menü lässt sich jedes erreichte Kapitel noch einmal spielen.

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
- **Welten:** `js/wald.js`, `js/stadt.js`, `js/naht.js` und `js/aeterna.js` haben dieselbe Schnittstelle (Orte, Übungsziele, Anker, Stämme oder Türme). Gemeinsame Bauteile in `js/werkstatt.js` und `js/holzbau.js` (Stege, Hütten), dazu `js/baukasten.js`, `js/lichter.js`, `js/himmel.js`. Szenen und Särge der Stadt in `js/stadtszenen.js`, Szenen und Käfige der Naht in `js/nahtszenen.js`, Szenen, Erinnerungen, Wahl und beide Enden von Aeterna in `js/aeternaszenen.js`. Adern und Stränge sind lebende Schläuche (`js/schlauch.js`). Die Leute in der Ferne sind Instanzen (`js/volk.js`), die Fenster rechnet `js/stoffe.js` (Muster `stuben`).
- **Kampf:** `js/kampf.js` (Etappen, Hieb, Treffer, Szenen), `js/gegner.js` (Verhalten und Angriffe), `js/riese.js` (Modell, Zonen, Bewegungen; `modelle/riese/`), `js/bruder.js` (Stränge, Hülle und Haken des letzten Gegners), `js/auftritt.js` (Aufwachen eines Requiems als Szene), `js/bewohner.js` (die Leute am Boden: laufen, stolpern, liegen, gepackt werden; ein Zeichenaufruf), `js/fressen.js` (was beim Fressen zu sehen und zu hören ist, auch wenn es dich erwischt), `js/darm.js` (was aus Zerrissenen hängt), `js/klingen.js`, `js/kampfanzeige.js`, `js/kampfton.js`, `js/kampftouch.js`.
- **Blut:** `js/blut.js` (Tropfen, Strahlen, Lachen; feste Felder, zwei Zeichenaufrufe), `js/wunden.js` (offene Schnitte am Modell), `js/blutbild.js` (Spritzer auf dem Bild), `js/schrecken.js` (aufgeschnittene Bäume, eingenähte Menschen, Häute, Knochen, Rinnsale für alle Welten).
- **Bewegung:** `js/zweiseil.js` (zwei Seile, Gas, Wahl der Stämme), `js/lenken.js` (dreht den Flug, ohne Tempo zu nehmen), `js/steuerung.js`, `js/kamera.js`, `js/physik.js`, `js/werte.js` (alle Zahlen), `js/eingabe.js`, `js/touch.js`, `js/pad.js`.
- **Figur:** `js/figur.js`, `js/kopf.js`, `js/tuch.js`, `modelle/figur/schnitter.glb`.
- **Grafik:** `js/farben.js` (einzige Farbquelle), `js/stoffe.js`, `js/grafik.js`, `js/nachbild.js`, `js/bildtakt.js`, `js/effekte.js`.
- **Ton:** `js/klang.js`, `js/bewegungston.js`, `js/musik.js`. Alles im Browser erzeugt, keine Tondateien.
- `vendor/` three.js und Rapier (Lizenzen in `vendor/LIZENZEN.md`). Schrift Figtree (OFL, `schrift/LIZENZ.txt`).

## Regeln
- Version `r0.7`, alle Modul-Importe tragen dieselbe `?v=`. Browser-Speicher nur mit Präfix `requien.`.
- Farben: erdig, gedeckt, dunstig. Orange = Seile, Gas, Bewegung. Hellgrün = nur Schwachstellen. Rot = Blut und Fleisch, nass oder trocken, nie leuchtend. Rostrot = Schärpe der Figur und Banner. Dunst und Licht rötlich.
- Grausam und grotesk ja, nichts Sexuelles, keine Kinder als Opfer.
- Keine Geheimnisse ins Repo.

## Tests
Playwright mit Chromium, ohne Server und ohne Grafikkarte (sagt nichts über die Bildrate am echten Gerät).
- `node werkzeuge/test/spieltest.mjs [--nur menue,lauf,seile,siedlung,novize,buesser,kantorin,kuester,omen,niederlage,touch,daumen,pad,stadt,zwei,prior,naht,zehnt,amme,aeterna,wieder,bruder,fressen] [--bilder ordner]`: Menü, Bewegung, alle Etappen mit einem einfachen Spieler, Jagd, Mahl und Rettung der Leute, echte Mehrfach-Berührung, ein absichtlich träger Daumen gegen jedes Requiem (der Kampf muss für Menschen zu schaffen sein), nachgestellter Controller.
- `node werkzeuge/kulisse.mjs [--welt stadt | naht | aeterna]` malt das Menübild einer Welt neu, `node werkzeuge/zeichen.mjs` die App-Zeichen.

## Adresse-Schalter
`?direkt` ohne Hauptmenü, `?etappe=weg`, `schmal`, `vier`, `weide`, `hoch`, `omen`, `stadt`, `zwei`, `prior`, `naht`, `zehnt`, `amme`, `aeterna`, `wieder` oder `bruder` beginnt dort, `?ruhig` Menübild ohne Bewegung, `?webgl` erzwingt WebGL 2, `?webgpu` schaltet WebGPU am Handy ein, `?ohnefang` für Prüfungen (`window.__tg`).
