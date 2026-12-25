# Vaultline

Schnelles Movement-Spiel aus der Sicht von hinten, im Browser. Stand v0.17. Drei Karten bei Nacht: die Stadt aus drei Vierteln, dem „Glockenhof“ (Start: Dächer über einem Wolkenmeer, Glockenturm, Wandläufe, Anker, Schienen), dem „Windhafen“ nördlich davon (Luftschiffe, Kräne, Leuchtturm, Aufwinde, Sprungtücher, Fähren) und der „Sturmklamm“ im Osten (enge Schlucht, in der ein Windstrom mit 36 m/s um die Kurven und durch das Auge eines großen Windrads trägt), mit 125 goldenen Splittern und 12 versteckten Sternlichtern. Roter Faden ist „Weck die Stadt“: jeder Splitter lässt mehr Fenster leuchten, ab der Hälfte erwacht das Wahrzeichen eines Viertels (Glocke, Leuchtfeuer, Windrad), sind alle drei wach, folgt das Finale. Dazu kommen zwei weitere Karten: die „Hochhäuser“ (`?karte=hochhaus`: 48 Türme mit Ankern an jeder Fassade) und das „Testgelände“ (`?karte=test`: Übungshof mit Tempobahn, Hakenstrecke und Parkour). Bewegung: Laufen, Rennen, Slide, Doppelsprung, Luft-Dash, Kante, Wandlauf, Wandtritt, Wurfhaken, Schienen.

Live: https://requiem-04.github.io/vaultline/

## Aufbau
Statische Seite, Vanilla-ES-Module, GitHub Pages. three.js r187 (WebGPU, Rückfall WebGL 2), Physik Rapier 0.21.

- **Seite:** `index.html` (Hauptmenü, Laden, Anzeige, Pause), `css/stil.css`, `css/menue.css`. `js/einstieg.js` Menü und Ladebildschirm, `js/kulisse.js` das bewegte Bild dahinter (Farbbild und Tiefenbild aus `bilder/`, eigener kleiner WebGL-Shader), `js/einstellungen.js` die Einstellungen für Menü und Pause.
- **Schleife:** `js/start.js`. Fester Takt 1/60 s für Bewegung und Physik, gezeichnet wird dazwischen.
- **Bewegung:** `steuerung.js`, `haken.js`, `strecke.js` (Lauf-Wände, Schienen, Anker), `kamera.js`, `physik.js`, `werte.js` (alle Zahlen), `eingabe.js` (Tastatur, Maus), `touch.js` (Stick und Knöpfe für zwei Daumen, drückt dieselben Tasten), `pad.js` (Controller: Sticks, Tasten, Rütteln, Tastenbilder), `padmenue.js` (Menüs mit dem Controller), `druecker.js` (Knopf → Taste, für Finger und Controller), `geraet.js` (welche Eingabe gerade gilt: Maus, Finger oder Controller), `wach.js` (Bildschirm bleibt an).
- **Figur:** `figur.js` (Zustände, Überblenden, Füße), `kopf.js` (Blick, Blinzeln, Haare im Wind), `tuch.js` (Schal), `modelle/figur/laeufer.glb`.
- **Grafik:** `farben.js` (einzige Farbquelle), `stoffe.js` (Toon-Licht in drei harten Stufen, gemalte Muster, Fenster mit Zimmern, Dunst), `lichter.js` (Laternen), `himmel.js`, `dampf.js`, `nachbild.js` (Umrisse, Leuchten, Tempo-Zug), `grafik.js` (Renderer, Mondlicht, Grafikstufen, Vorwärmen beim Laden), `bildtakt.js` (Auflösung nachführen, ohne zu pendeln), `effekte.js` (Staub, Ringe, Windlinien, Bänder), `seil.js`, `sammeln.js`.
- **Welt:** `baukasten.js` sammelt Formen und backt sie zu wenigen Netzen, `bauwerke.js` baut daraus Häuser, Dächer, Laternen und die ferne Stadt. Karten: `viertel.js` (Glockenhof, bindet `windhafen.js` und `klamm.js` ein), `hochhaeuser.js`, `testgelaende.js`. `bauplatz.js` hat die gemeinsamen Bauteile der drei Viertel (Haus, Steg, Lauf-Wand, Mast, Schiene, Stube), `luftschiff.js` Rumpf und Hülle, `wind.js` Aufwinde und Sprungtücher, `strom.js` der Windstrom (Bahn, Abfrage, Bild; die Bewegung steht in `steuerung.js` unter `stromSchritt`), `windrad.js` das große Rad. Bild und feste Formen sind getrennt: Schmuck steht höchstens 0,3 m vor.
- **Finden:** `sammeln.js` (Splitter), `geheimnisse.js` (Sternlichter und ihre zwei Sternbilder, Anker und Schwalbe), `funde.js` (Zähler je Viertel, Belohnungen, Finale, Liste in der Pause), `stadtlicht.js` (Fenster gehen mit den Splittern an, Welle vom Fundort), `glocke.js` (große Glocke), `voegel.js` (goldener Lotse zum nächsten Splitter, Taubenschwärme). Die Splitter werden nach ihrer Nummer gespeichert: neue immer hinten anhängen.
- **Ton:** `klang.js` (Ausgang), `bewegungston.js`, `musik.js`, `ton_einstellung.js`. Alles im Browser erzeugt, keine Tondateien.
- `vendor/` three.js, Rapier, supabase-js (Lizenzen in `vendor/LIZENZEN.md`). Schrift Figtree (OFL, `schrift/LIZENZ.txt`).

## Regeln
- Version `v0.17`, alle Modul-Importe tragen dieselbe `?v=`.
- Browser-Speicher nur mit Präfix `vaultline.`.
- Farben: Signalorange = nutzt die Bewegung, Gold = Sammeln, Ultramarin = Figur, Weiß und Eisblau = Wind.
- Keine Geheimnisse ins Repo (nur der öffentliche Supabase-Schlüssel darf rein).

## Tests
Playwright mit Chromium, ohne Server und ohne Grafikkarte.
- `node werkzeuge/test/spieltest.mjs [--nur menue,lauf,tempo,haken,wand,hochhaus,touch,pad] [--bilder ordner]`: Menü, Einstellungen, Bewegung, Hochhäuser, Finger und nachgestellter Controller. Die Teile laufen gleichzeitig.
- `node werkzeuge/test/viertel.mjs [--nur name] [--bilder ordner]`: die Wege im Glockenhof.
- `node werkzeuge/test/windhafen.mjs [--nur name,name]`: die Wege im Windhafen, alle Verstecke, Belohnungen, Lage der Splitter und `daumen` (Touch). Mehrere Aufrufe mit `--nur` können gleichzeitig laufen.
- `node werkzeuge/test/klamm.mjs [--nur name,name]`: Windstrom, Wege, Verstecke und Belohnungen der Sturmklamm, dazu `daumen` (Touch).
- `node werkzeuge/test/wecken.mjs [--nur licht,lotse,schwarm,finale,stand]`: Stadtlicht, Glocke, Lotse, Schwärme, Finale, gespeicherter Stand.
- `node werkzeuge/test/fluss.mjs`: Kanten, Sprunghilfe, Überklettern, Lauf gegen Wände. Die Sprunghilfe (Einstellungen, bei Fingerbedienung ab Werk an) springt im Rennen an tiefen Kanten von selbst ab.
- `node werkzeuge/kulisse.mjs` malt das Menübild neu (nach sichtbaren Änderungen an Viertel oder Figur).

## Adresse-Schalter
`?direkt` ohne Hauptmenü, `?ruhig` Menübild ohne Bewegung, `?webgl` erzwingt WebGL 2, `?webgpu` schaltet WebGPU am Handy ein (dort sonst immer WebGL 2), `?ohnefang` für Prüfungen (`window.__tg`, `__tg.festDt = 1/60` + `__tg.schritte = n`).
