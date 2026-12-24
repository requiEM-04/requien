# Vaultline

Schnelles Movement-Spiel aus der Sicht von hinten, im Browser. Stand v0.11. Drei Karten bei Nacht: das Stadtviertel „Glockenhof“ (Start: Dächer über einem Wolkenmeer, Glockenturm, Wandläufe, Anker, Schienen, goldene Splitter), die „Hochhäuser“ (`?karte=hochhaus`: 48 Türme mit Ankern an jeder Fassade) und das „Testgelände“ (`?karte=test`: Übungshof mit Tempobahn, Hakenstrecke und Parkour). Bewegung: Laufen, Rennen, Slide, Doppelsprung, Luft-Dash, Kante, Wandlauf, Wandtritt, Wurfhaken, Schienen.

Live: https://requiem-04.github.io/vaultline/

## Aufbau
Statische Seite, Vanilla-ES-Module, GitHub Pages. three.js r187 (WebGPU, Rückfall WebGL 2), Physik Rapier 0.21.

- **Seite:** `index.html` (Hauptmenü, Laden, Anzeige, Pause), `css/stil.css`, `css/menue.css`. `js/einstieg.js` Menü und Ladebildschirm, `js/kulisse.js` das bewegte Bild dahinter (Farbbild und Tiefenbild aus `bilder/`, eigener kleiner WebGL-Shader), `js/einstellungen.js` die Einstellungen für Menü und Pause.
- **Schleife:** `js/start.js`. Fester Takt 1/60 s für Bewegung und Physik, gezeichnet wird dazwischen.
- **Bewegung:** `steuerung.js`, `haken.js`, `strecke.js` (Lauf-Wände, Schienen, Anker), `kamera.js`, `physik.js`, `werte.js` (alle Zahlen), `eingabe.js` (Tastatur, Maus), `touch.js` (Stick und Knöpfe für zwei Daumen, drückt dieselben Tasten), `geraet.js` (Finger oder Maus, Handy oder Rechner).
- **Figur:** `figur.js` (Zustände, Überblenden, Füße), `tuch.js` (Schal), `modelle/figur/laeufer.glb`.
- **Grafik:** `farben.js` (einzige Farbquelle), `stoffe.js` (Toon-Licht in drei harten Stufen, gemalte Muster, Fenster mit Zimmern, Dunst), `lichter.js` (Laternen), `himmel.js`, `dampf.js`, `nachbild.js` (Umrisse, Leuchten, Tempo-Zug), `grafik.js` (Renderer, Mondlicht, Grafikstufen), `effekte.js` (Staub, Ringe, Windlinien, Bänder), `seil.js`, `sammeln.js`.
- **Welt:** `baukasten.js` sammelt Formen und backt sie zu wenigen Netzen, `bauwerke.js` baut daraus Häuser, Dächer, Laternen und die ferne Stadt. Karten: `viertel.js`, `hochhaeuser.js`, `testgelaende.js`. Bild und feste Formen sind getrennt: Schmuck steht höchstens 0,3 m vor.
- **Ton:** `klang.js` (Ausgang), `bewegungston.js`, `musik.js`, `ton_einstellung.js`. Alles im Browser erzeugt, keine Tondateien.
- `vendor/` three.js, Rapier, supabase-js (Lizenzen in `vendor/LIZENZEN.md`). Schrift Figtree (OFL, `schrift/LIZENZ.txt`).

## Regeln
- Version `v0.11`, alle Modul-Importe tragen dieselbe `?v=`.
- Browser-Speicher nur mit Präfix `vaultline.`.
- Farben: Signalorange = nutzt die Bewegung, Gold = Sammeln, Ultramarin = Figur, Weiß und Eisblau = Wind.
- Keine Geheimnisse ins Repo (nur der öffentliche Supabase-Schlüssel darf rein).

## Tests
Playwright mit Chromium, ohne Server und ohne Grafikkarte.
- `node werkzeuge/test/spieltest.mjs [--nur menue,lauf,tempo,haken,wand,hochhaus,touch] [--bilder ordner]`: Menü, Einstellungen, Bewegung, Hochhäuser. Die Teile laufen gleichzeitig.
- `node werkzeuge/test/viertel.mjs [--nur name] [--bilder ordner]`: die Wege im Glockenhof.
- `node werkzeuge/kulisse.mjs` malt das Menübild neu (nach sichtbaren Änderungen an Viertel oder Figur).

## Adresse-Schalter
`?direkt` ohne Hauptmenü, `?ruhig` Menübild ohne Bewegung, `?webgl` erzwingt WebGL 2, `?webgpu` schaltet WebGPU am Handy ein (dort sonst immer WebGL 2), `?ohnefang` für Prüfungen (`window.__tg`, `__tg.festDt = 1/60` + `__tg.schritte = n`).
