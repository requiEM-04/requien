# Vaultline

Schnelles Movement-Spiel aus der Sicht von hinten, im Browser. Stand v0.9: Stadtviertel „Glockenhof“ bei Nacht als Start (Dächer, Glockenturm mit Gerüst, Wandläufe, Anker, Schienen, 24 Gold-Splitter, Wolkenmeer). Daneben das Hochhaus-Gelände (Menü „Hochhäuser“ oder `?karte=hochhaus`) und das flache Testgelände (Menü „Testgelände“ oder `?karte=test`). Bewegungskern mit Tempo-Stufe, Wurfhaken, Wandlauf, Gleiten und Rennen-Effekten.

Live: https://requiem-04.github.io/vaultline/

## Aufbau
- Statische Seite, Vanilla-ES-Module, GitHub Pages. three.js r187 (WebGPU, Rückfall WebGL 2), Physik Rapier 0.21.
- `index.html` Hauptmenü, Laden, Pause. `js/einstieg.js` Menü und Ladebildschirm, `js/kulisse.js` gezeichnete Nacht-Kulisse dahinter (2D-Canvas, ohne drei.js), `css/menue.css` ihr Look, `js/start.js` Spiel-Schleife.
- Bewegung: `steuerung.js`, `physik.js`, `werte.js`, `kamera.js`, `held.js`, `fuss_ik.js`; Gefühl: `staub.js`, `druckwelle.js`, `windschweif.js`, `windstreifen.js`, `bewegungston.js`; Rahmen: `eingabe.js`, `browser_tasten.js`, `grafik.js`, `ruhe.js`, `ton_einstellung.js`, `klang.js`, `regler.js`, `pruefstand.js`, `parkour.js`, `testgelaende.js`; Karten `viertel.js`, `hochhaeuser.js`.
- `vendor/` three.js, Rapier, supabase-js (Lizenzen in `vendor/LIZENZEN.md`). Schrift Figtree (OFL, `schrift/LIZENZ.txt`).
- `modelle/` Testkörper und Bewegungs-Clips (nur zum Testen, eigene Figur folgt).

## Regeln
- Version `v0.9`, alle Modul-Importe tragen dieselbe `?v=`.
- Browser-Speicher nur mit Präfix `vaultline.`.
- Keine Geheimnisse ins Repo (nur der öffentliche Supabase-Schlüssel darf rein).

## Tests
- `node werkzeuge/test/spieltest.mjs` (Bewegung, Hochhäuser), `node werkzeuge/test/viertel.mjs` (Wege im Viertel), nacheinander laufen lassen.

## Adresse-Schalter
- `?direkt` ohne Hauptmenü, `?ruhig` Kulisse als stehendes Bild, `?webgl` erzwingt WebGL 2, `?ohnefang` für Prüfungen (`window.__tg`, `__tg.festDt = 1/60` + `__tg.schritte = n`).

## Tests
`node werkzeuge/test/spieltest.mjs [--bilder ordner]` (Playwright mit Chromium, SwiftShader, ohne Server).
