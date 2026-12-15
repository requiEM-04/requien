// Spieltest für Vaultline: Hauptmenü, Einstellungen, Testgelände mit Bewegungskern (Messläufe), Versionen.
// Ohne Server: Playwright liefert die Dateien direkt aus dem Repo. SwiftShader und ?webgl (Headless-WebGPU bricht ab).
// Aufruf im Repo-Ordner: node werkzeuge/test/spieltest.mjs [--bilder ordner]
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HIER = dirname(fileURLToPath(import.meta.url)), W = join(HIER, '..', '..');
const arg = process.argv.slice(2), BILDER = arg.includes('--bilder') ? arg[arg.indexOf('--bilder') + 1] : null;
if (BILDER) mkdirSync(BILDER, { recursive: true });
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };

let ok = true;
const pruef = (bed, text) => { console.log((bed ? 'OK   ' : 'FEHL ') + text); if (!bed) ok = false; };

// ---------- 1. Versionen: jeder Modul-Import trägt dieselbe ?v= ----------
const VERSION = 'v0.1';
{
  const dateien = ['index.html', ...readdirSync(join(W, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)];
  const falsch = [];
  for (const f of dateien) {
    const s = readFileSync(join(W, f), 'utf8');
    for (const m of s.matchAll(/['"`](\.{1,2}\/[^'"`]*?\.(?:js|css))(\?v=[^'"`]*)?['"`]/g)) if (!m[1].includes('vendor/') && m[2] !== '?v=' + VERSION) falsch.push(f + ': ' + m[0]);
    if (/ashveil\./.test(s)) falsch.push(f + ': Schlüssel ashveil.');
    if (/kampf\//.test(s)) falsch.push(f + ': Verweis auf kampf/');
  }
  pruef(!falsch.length, 'Alle Importe mit ?v=' + VERSION + ', kein ashveil.-Schlüssel, kein kampf/' + (falsch.length ? '\n     ' + falsch.join('\n     ') : ''));
}

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
await ctx.route('http://vaultline.test/**', r => {
  const u = new URL(r.request().url());
  let f = join(W, decodeURIComponent(u.pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) return r.fulfill({ status: 404, body: 'fehlt' });
  r.fulfill({ status: 200, contentType: TYPEN[extname(f)] || 'application/octet-stream', body: readFileSync(f) });
});
await ctx.route(/^https?:\/\/(?!vaultline\.test)/, r => r.abort());
const fehler = [];
const p = await ctx.newPage();
p.on('pageerror', e => fehler.push(e.message));
p.on('console', m => { if (m.type() === 'error') fehler.push(m.text().slice(0, 200)); });

// ---------- 2. Hauptmenü und Einstellungen ----------
await p.goto('http://vaultline.test/');
await p.waitForSelector('#hauptmenue:not([hidden])');
pruef(await p.isVisible('#hauptmenue [data-spiel]') && await p.isVisible('#hauptmenue [data-einstellungen]'), 'Hauptmenü mit Start und Einstellungen');
await p.click('#hauptmenue [data-einstellungen]');
pruef(await p.isVisible('#hauptmenue [data-tafel="einstellungen"]'), 'Einstellungen öffnen');
await p.click('#hauptmenue [data-wahl="grafik"] [data-wert="hoch"]');
await p.click('#hauptmenue [data-wahl="blitze"] [data-wert="gedaempft"]');
await p.click('#hauptmenue [data-wahl="wackeln"] [data-wert="halb"]');
await p.click('#hauptmenue [data-ton-aus]');
const ls = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
pruef(ls['vaultline.grafik'] === 'hoch' && ls['vaultline.blitze'] === 'gedaempft' && ls['vaultline.wackeln'] === 'halb' && ls['vaultline.toene'] === 'aus', 'Einstellungen gemerkt unter vaultline.* (' + JSON.stringify(ls) + ')');
pruef(Object.keys(ls).every(k => k.startsWith('vaultline.')), 'Nur Schlüssel mit Präfix vaultline.');
const sel = await p.evaluate(() => getComputedStyle(document.querySelector('#hauptmenue h1')).userSelect);
pruef(sel === 'none', 'Text nicht markierbar');
if (BILDER) await p.screenshot({ path: join(BILDER, 'menue.png') });
await p.keyboard.press('Escape');
pruef(await p.isHidden('#hauptmenue [data-tafel="einstellungen"]'), 'Esc schließt die Einstellungen');
await p.evaluate(() => localStorage.clear());

// ---------- 3. Testgelände mit Bewegungskern ----------
await p.goto('http://vaultline.test/?ohnefang&webgl');
await p.waitForFunction(() => window.__tg && document.querySelector('#laden').hidden, null, { timeout: 120000 });
pruef(true, 'Testgelände geladen (' + await p.evaluate(() => document.querySelector('#technik').textContent) + ')');
pruef(await p.evaluate(() => ['Idle', 'Walk', 'Run', 'Sprint'].every(n => __tg.held.hat(n))), 'Figur hat Idle, Walk, Run, Sprint');
await p.evaluate(() => { __tg.festDt = 1 / 60; __tg.schritte = 0; __tg.eingabe.fangen(); });
const bilder = n => p.evaluate(n => new Promise(r => { __tg.schritte = n; const t = () => __tg.schritte > 0 ? requestAnimationFrame(t) : r(); t(); }), n);
const zustand = () => p.evaluate(() => { const s = __tg.steuerung; return { x: s.fuss.x, y: s.fuss.y, z: s.fuss.z, v: Math.hypot(s.v.x, s.v.z), boden: s.amBoden, ereignis: s.ereignis, slide: !!s.slide }; });
await bilder(30);
const z0 = await zustand();
pruef(z0.boden && Math.abs(z0.y) < 0.05, 'Figur steht am Start auf dem Boden');
// Laufen (nur W): Tempo nach 1 s
await p.keyboard.down('KeyW'); await bilder(60);
const zLauf = await zustand();
pruef(zLauf.v > 4 && zLauf.v < 5.5, 'Laufen ' + zLauf.v.toFixed(2) + ' m/s');
// Rennen (Umschalt)
await p.keyboard.down('ShiftLeft'); await bilder(60);
const zRenn = await zustand();
pruef(zRenn.v > 6.5 && zRenn.v < 8, 'Rennen ' + zRenn.v.toFixed(2) + ' m/s');
await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
await bilder(60);
// zurück zum Start, Sprunghöhe im Stand
await p.evaluate(() => __tg.zumStart()); await bilder(20);
const yStart = (await zustand()).y;
await p.keyboard.down('Space');
let hoch = 0;
for (let i = 0; i < 50; i++) { await bilder(1); hoch = Math.max(hoch, (await zustand()).y - yStart); }
await p.keyboard.up('Space');
pruef(hoch > 1.9 && hoch < 2.4, 'Sprunghöhe ' + hoch.toFixed(2) + ' m');
await bilder(60);
// Doppelsprung: zweiter Druck in der Luft
await p.keyboard.down('Space'); await bilder(20); await p.keyboard.up('Space'); await bilder(2);
await p.keyboard.down('Space');
let hoch2 = 0;
for (let i = 0; i < 60; i++) { await bilder(1); hoch2 = Math.max(hoch2, (await zustand()).y - yStart); }
await p.keyboard.up('Space');
pruef(hoch2 > hoch + 1, 'Doppelsprung höher: ' + hoch2.toFixed(2) + ' m');
await bilder(90);
// Slide aus dem Lauf (C), dann Sprung aus dem Slide behält den Schwung
await p.evaluate(() => __tg.zumStart()); await bilder(10);
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await bilder(50);
await p.keyboard.press('KeyC'); await bilder(4);
const zSlide = await zustand();
pruef(zSlide.slide && zSlide.v > 7.5, 'Slide aus dem Rennen, Tempo ' + zSlide.v.toFixed(2) + ' m/s');
await p.keyboard.down('Space'); await bilder(3); await p.keyboard.up('Space');
const zSprung = await zustand();
pruef(!zSprung.boden && zSprung.v > 7, 'Sprung aus dem Slide behält Schwung: ' + zSprung.v.toFixed(2) + ' m/s');
// Luft-Dash: Umschalt in der Luft drücken
await p.keyboard.up('ShiftLeft'); await bilder(2);
const vVor = (await zustand()).v;
await p.keyboard.down('ShiftLeft'); await bilder(2);
const zDash = await zustand();
pruef(zDash.v > vVor + 3, 'Luft-Dash: ' + vVor.toFixed(2) + ' → ' + zDash.v.toFixed(2) + ' m/s');
await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
await bilder(90);
if (BILDER) {
  await p.evaluate(() => __tg.zumStart()); await bilder(30);
  await p.screenshot({ path: join(BILDER, 'testgelaende.png') });
}
// Pause (Maus frei): Einstellungen der Pause wirken
await p.evaluate(() => { __tg.eingabe.gefangen = false; document.body.classList.remove('gefangen'); __tg.eingabe.beiFang(false); });
pruef(await p.isVisible('#pause'), 'Pause sichtbar, wenn die Maus frei ist');
await p.click('#pause [data-wahl="wackeln"] [data-wert="aus"]');
pruef(await p.evaluate(() => localStorage.getItem('vaultline.wackeln')) === 'aus', 'Wackeln aus in der Pause');
if (BILDER) await p.screenshot({ path: join(BILDER, 'pause.png') });

pruef(!fehler.length, 'Keine Skriptfehler' + (fehler.length ? ':\n     ' + fehler.join('\n     ') : ''));
await b.close();
console.log(ok ? '\nAlles OK' : '\nFEHLER');
process.exit(ok ? 0 : 1);
