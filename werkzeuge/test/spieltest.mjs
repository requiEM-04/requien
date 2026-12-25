// Spieltest für Vaultline: Versionen, Hauptmenü, Einstellungen, Testgelände mit Bewegungskern (Messläufe), Hochhäuser.
// Die Teile hängen nicht voneinander ab und laufen gleichzeitig (je ein eigener Prozess); --nur lauf,haken wählt einzelne aus.
// Ohne Server: Playwright liefert die Dateien direkt aus dem Repo. SwiftShader und ?webgl (Headless-WebGPU bricht ab).
// Aufruf im Repo-Ordner: node werkzeuge/test/spieltest.mjs [--nur menue,lauf,tempo,haken,wand,hochhaus,touch,pad] [--bilder ordner]
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HIER = dirname(fileURLToPath(import.meta.url)), W = join(HIER, '..', '..');
const arg = process.argv.slice(2), BILDER = arg.includes('--bilder') ? arg[arg.indexOf('--bilder') + 1] : null;
if (BILDER) mkdirSync(BILDER, { recursive: true });
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };

// ---------- Verteiler: ohne --teil je Teil ein Prozess, höchstens vier zugleich ----------
const TEILE = ['menue', 'lauf', 'tempo', 'haken', 'wand', 'hochhaus', 'touch', 'pad'];
const TEIL = arg.includes('--teil') ? arg[arg.indexOf('--teil') + 1] : null;
if (!TEIL) {
  const nur = arg.includes('--nur') ? arg[arg.indexOf('--nur') + 1].split(',') : TEILE, schlange = [...nur];
  let schlecht = 0;
  const arbeiter = async () => {
    for (let t; (t = schlange.shift());) await new Promise(fertig => {
      const k = spawn(process.execPath, [fileURLToPath(import.meta.url), '--teil', t, ...(BILDER ? ['--bilder', BILDER] : [])]); let aus = '';
      k.stdout.on('data', d => aus += d); k.stderr.on('data', d => aus += d);
      k.on('close', c => { if (c) schlecht++; console.log('== ' + t + '\n' + aus.trimEnd()); fertig(); });
    });
  };
  await Promise.all([1, 2, 3, 4].map(arbeiter));
  console.log(schlecht ? 'FEHLER in ' + schlecht + ' Teil(en)' : 'ALLES GRÜN');
  process.exit(schlecht ? 1 : 0);
}

let ok = true;
const pruef = (bed, text) => { console.log((bed ? 'OK   ' : 'FEHL ') + text); if (!bed) ok = false; };

// ---------- 1. Versionen: jeder Modul-Import trägt dieselbe ?v= ----------
const VERSION = 'v0.16';
if (TEIL === 'menue') {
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
const ctx = await b.newContext(TEIL === 'touch' || TEIL === 'pad' ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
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

// Karte laden, Zeit von Hand weiterstellen
const karteLaden = async name => {
  await p.goto('http://vaultline.test/?ohnefang&webgl&karte=' + name);
  await p.waitForFunction(() => window.__tg && document.querySelector('#laden').hidden, null, { timeout: 120000 });
  await p.evaluate(() => { __tg.festDt = 1 / 60; __tg.schritte = 0; __tg.eingabe.fangen(); });
  await bilder(3); await p.evaluate(() => { __tg.ohneBild = true; });   // drei Bilder wirklich zeichnen, danach nur rechnen (viel schneller)
};
// Foto mitten im Lauf: ein Bild zeichnen, dann weiter nur rechnen
const foto = async name => { await p.evaluate(() => { __tg.ohneBild = false; }); await bilder(1); await p.screenshot({ path: join(BILDER, name + '.png') }); await p.evaluate(() => { __tg.ohneBild = true; }); };
const bilder = n => p.evaluate(n => new Promise(r => { __tg.schritte = n; const t = () => __tg.schritte > 0 ? requestAnimationFrame(t) : r(); t(); }), n);
const zustand = () => p.evaluate(() => { const s = __tg.steuerung; return { x: s.fuss.x, y: s.fuss.y, z: s.fuss.z, v: Math.hypot(s.v.x, s.v.z), boden: s.amBoden, ereignis: s.ereignis, slide: !!s.slide }; });
const zielen = i => p.evaluate(i => { const a = __tg.haken.anker[i], k = __tg.kam.k.position, dx = a.x - k.x, dy = a.y - k.y, dz = a.z - k.z;
  __tg.kam.gier = Math.atan2(-dx, -dz); __tg.kam.nick = Math.max(-1.2, Math.min(0.8, Math.atan2(dy, Math.hypot(dx, dz)) - 0.05)); }, i);
const setze = (x, y, z, gier) => p.evaluate(([x, y, z, gier]) => { const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(x, y, z), gier + Math.PI); __tg.kam.gier = gier; __tg.kam.nick = -0.15; }, [x, y, z, gier]);
const st = () => p.evaluate(() => { const s = __tg.steuerung; return { x: s.fuss.x, y: s.fuss.y, z: s.fuss.z, v: Math.hypot(s.v.x, s.v.z), wand: s.wand ? s.laufwaende.indexOf(s.wand.w) : -1, gleiten: !!s.gleiten, gt: s.gleiten?.tempo || 0, boden: s.amBoden }; });

// ---------- 1b. Bildtakt: Auflösung pendelt nicht, einzelne Haker und der Stromsparmodus ändern nichts ----------
if (TEIL === 'menue') {
  const { Bildtakt } = await import('../../js/bildtakt.js');
  const lauf = (abschnitte, handy = true) => { const t = new Bildtakt({ handy }); let skala = 1, n = 0, leicht = false; for (const [s, fps, o = {}] of abschnitte) for (let z = 0, i = 0; z < s; i++) { const dt = o.haker && i % 40 === 0 ? 0.12 : 1 / fps; z += dt; const e = t.bild(dt, { spielt: true, skala, ...o }); if (e?.skala) { skala = e.skala; n++; } if (e?.leicht) leicht = true; } return { skala, n, leicht }; };
  const pause = { spielt: false }, a = lauf([[2, 60, pause], [60, 60, { haker: true }]]), b2 = lauf([[2, 30, pause], [60, 30, { stufeFrei: true }]]), c = lauf([[2, 60, pause], [12, 33], [40, 60], [3, 60, { steht: true }]]), d = lauf([[2, 60, pause], [12, 24, { stufeFrei: true }]]);
  pruef(a.n === 0 && b2.n === 0 && !b2.leicht, 'Bildtakt: einzelne Haker und fest 30 Bilder/s im Stromsparmodus ändern nichts');
  pruef(c.n > 0 && c.n <= 4 && c.skala < 1 && d.leicht, 'Bildtakt: dauerhaft langsam wird kleiner, ohne zu pendeln (' + c.n + ' Änderungen in 1 min), sehr langsam geht auf „leicht“');
}

// ---------- 2. Hauptmenü und Einstellungen ----------
if (TEIL === 'menue') {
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
}

// ---------- 3. Testgelände mit Bewegungskern ----------
if (TEIL === 'lauf') {
await karteLaden('test');
pruef(true, 'Testgelände geladen (' + await p.evaluate(() => document.querySelector('#technik').textContent) + ')');
pruef(await p.evaluate(() => ['Idle', 'Walk', 'Run', 'Sprint'].every(n => __tg.held.hat(n))), 'Figur hat Idle, Walk, Run, Sprint');
await bilder(30);
const z0 = await zustand();
pruef(z0.boden && Math.abs(z0.y) < 0.05, 'Figur steht am Start auf dem Boden');
// Laufen (nur W): Tempo nach 1 s
await p.keyboard.down('KeyW'); await bilder(60);
const zLauf = await zustand();
pruef(zLauf.v > 6.1 && zLauf.v < 6.9, 'Laufen ' + zLauf.v.toFixed(2) + ' m/s');
// Rennen (Umschalt)
await p.keyboard.down('ShiftLeft'); await bilder(60);
const zRenn = await zustand();
pruef(zRenn.v > 12.2 && zRenn.v < 12.8, 'Rennen ' + zRenn.v.toFixed(2) + ' m/s');
await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
await bilder(60);
// zurück zum Start, Sprunghöhe im Stand
await p.evaluate(() => __tg.zumStart()); await bilder(20);
const yStart = (await zustand()).y;
await p.keyboard.down('Space');
let hoch = 0;
for (let i = 0; i < 50; i++) { await bilder(1); hoch = Math.max(hoch, (await zustand()).y - yStart); }
await p.keyboard.up('Space');
pruef(hoch > 2.85 && hoch < 3.35, 'Sprunghöhe ' + hoch.toFixed(2) + ' m');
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
pruef(zSlide.slide && zSlide.v > 10, 'Slide aus dem Rennen, Tempo ' + zSlide.v.toFixed(2) + ' m/s');
await p.keyboard.down('Space'); await bilder(3); await p.keyboard.up('Space');
const zSprung = await zustand();
pruef(!zSprung.boden && zSprung.v > zSlide.v + 1.5, 'Sprung aus dem Slide gibt Schwung dazu: ' + zSprung.v.toFixed(2) + ' m/s');
// Luft-Dash: Umschalt in der Luft drücken
await p.keyboard.up('ShiftLeft'); await bilder(2);
const vVor = (await zustand()).v;
await p.keyboard.down('ShiftLeft'); await bilder(2);
const zDash = await zustand();
pruef(zDash.v > vVor + 3, 'Luft-Dash: ' + vVor.toFixed(2) + ' → ' + zDash.v.toFixed(2) + ' m/s');
await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
await bilder(90);
// ---------- 3b. Schwung (v0.6): bergab laufen gibt Tempo, Landung mit Schwung, Sprung beim Rutschen am Steilhang ----------
{
  // sanfter Hügel bei (-38, 22), Radius 26, Höhe 7: von der Kuppe nach Süden (+z) hinunterrennen
  await p.evaluate(() => { const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(-38, 7.2, 20), 0); __tg.kam.gier = Math.PI; __tg.kam.nick = -0.15; });
  await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  let vHang = 0;
  for (let k = 0; k < 60; k++) { await bilder(2); const z = await zustand(); if (z.boden) vHang = Math.max(vHang, z.v); if (z.z > 44) break; }
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await bilder(60);
  pruef(vHang > 14, 'Bergab rennen gibt Tempo: bis ' + vHang.toFixed(1) + ' m/s (Renntempo 12,5)');
  // Landung mit Schwung: im Rennen von 6 m Höhe fallen (in die Luft gesetzt), Tempo vor und nach dem Aufkommen
  await p.evaluate(() => { const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(0, 6, 40), Math.PI); __tg.kam.gier = 0; s.v.set(0, 0, -10.5); });
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  let vVorL = 0, vNachL = 0;
  for (let k = 0; k < 60; k++) { const z0 = await zustand(); await bilder(1); const z = await zustand(); if (!z0.boden && z.boden) { vVorL = z0.v; vNachL = z.v; break; } }
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await bilder(60);
  pruef(vNachL > vVorL + 1, 'Landung mit Schwung: ' + vVorL.toFixed(1) + ' → ' + vNachL.toFixed(1) + ' m/s');
  // Steilhang bei (-30, -26): oben absetzen, rutschen lassen, dann springen
  await p.evaluate(() => { const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(-30, 7.5, -22.5), 0); });
  let rutsch = false;
  for (let k = 0; k < 40 && !rutsch; k++) { await bilder(1); rutsch = await p.evaluate(() => __tg.steuerung.rutscht); }
  await p.keyboard.down('Space'); await bilder(3); await p.keyboard.up('Space');
  const vyR = await p.evaluate(() => __tg.steuerung.vy);
  await bilder(90);
  pruef(rutsch && vyR > 3, 'Sprung beim Rutschen am Steilhang (rutscht ' + rutsch + ', Steigen ' + vyR.toFixed(1) + ' m/s)');
}
}
// ---------- 4. Tempo-Stufe: Slide-Sprung-Kette auf der Tempobahn ----------
if (TEIL === 'tempo') {
await karteLaden('test');
const aufBahn = () => p.evaluate(() => { const s = __tg.steuerung, q = s.fuss.clone().set(-148, 0.05, 70); s.zurueck(q, Math.PI / 2); __tg.kam.gier = -Math.PI / 2; __tg.kam.nick = -0.18; });
await aufBahn(); await bilder(10);
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await bilder(40);
await p.keyboard.down('KeyC');   // gehalten: Slide beim Landen
let vKette = 0, maxFov = 0, maxLinien = 0, maxZug = 0;
const verlauf = [];
for (let r = 0; r < 7; r++) {
  await bilder(8);
  await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  for (let i = 0; i < 6; i++) {
    await bilder(10);
    const z = await p.evaluate(() => ({ v: Math.hypot(__tg.steuerung.v.x, __tg.steuerung.v.z), fov: __tg.kam.k.fov, li: __tg.fx.st, u: __tg.grafik.nachbild.U.tempo.value }));
    vKette = Math.max(vKette, z.v); maxFov = Math.max(maxFov, z.fov); maxLinien = Math.max(maxLinien, z.li); maxZug = Math.max(maxZug, z.u);
  }
  verlauf.push(vKette.toFixed(1));
}
pruef(vKette > 25, 'Slide-Sprung-Kette baut Tempo auf: ' + verlauf.join(' → ') + ' m/s');
pruef(vKette <= 30.01, 'Höchsttempo hält (30 m/s): ' + vKette.toFixed(2));
pruef(maxFov > 64 + 10 && maxFov <= 64 + 15.01, 'Sichtfeld-Stoß bei hohem Tempo: ' + maxFov.toFixed(1) + '°');
pruef(maxLinien > 0.6 && maxZug > 0.5, 'Windlinien (' + maxLinien.toFixed(2) + ') und Tempo-Zug am Bildrand (' + maxZug.toFixed(2) + ') an');
const anzeige = await p.evaluate(() => document.querySelector('#tempo b').textContent + ' · ' + document.querySelector('#tempo small').textContent);
pruef(/Bestwert (2[4-9]|30),\d m\/s/.test(anzeige), 'Tempo-Anzeige: ' + anzeige);
if (BILDER) await foto('tempo');
// Schwung bleibt: nach der Kette nur W gehalten, Tempo sinkt langsam statt sofort aufs Lauftempo
await p.keyboard.up('KeyC'); await p.keyboard.up('ShiftLeft'); await bilder(60);
const vNach = (await zustand()).v;
pruef(vNach > 14, 'Schwung bleibt nach 1 s nur mit W: ' + vNach.toFixed(2) + ' m/s');
await p.keyboard.up('KeyW'); await bilder(90);
// Wackeln aus: keine Windlinien, kein Tempo-Sichtfeld
await p.evaluate(() => localStorage.setItem('vaultline.wackeln', 'aus'));
await p.evaluate(async () => { const { ruheSetzen } = await import('./js/ruhe.js?v=v0.17'); ruheSetzen('wackeln', 'aus'); });
await aufBahn(); await bilder(10);
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyC'); await bilder(40);
let liAus = 0, fovAus = 0;
for (let r = 0; r < 5; r++) {
  await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  for (let i = 0; i < 5; i++) { await bilder(10); const z = await p.evaluate(() => ({ li: Math.max(__tg.fx.st, __tg.grafik.nachbild.U.tempo.value), fov: __tg.kam.k.fov })); liAus = Math.max(liAus, z.li); fovAus = Math.max(fovAus, z.fov); }
}
await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyC'); await bilder(60);
pruef(liAus < 0.01 && fovAus < 64.5, 'Wackeln aus: keine Windlinien, kein Tempo-Zug, kein Sichtfeld-Stoß (' + liAus.toFixed(2) + ', ' + fovAus.toFixed(1) + '°)');
await p.evaluate(async () => { const { ruheSetzen } = await import('./js/ruhe.js?v=v0.17'); ruheSetzen('wackeln', 'voll'); });
}

// ---------- 5. Wurfhaken: Haken-Strecke vom Startturm über vier Anker zum Zielturm ----------
if (TEIL === 'haken') {
await karteLaden('test');
await p.evaluate(() => { const s = __tg.steuerung, a0 = __tg.haken.anker[0]; s.zurueck(s.fuss.clone().set(-70, 10.05, a0.z + 16), Math.PI); __tg.kam.gier = 0; __tg.kam.nick = 0.3; });
await bilder(20); await zielen(0); await bilder(3);
const zielOk = await p.evaluate(() => __tg.haken.ziel === __tg.haken.anker[0] && !document.querySelector('#zielring').hidden);
pruef(zielOk, 'Ziel-Ring liegt auf dem ersten Anker');
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await bilder(30);
await p.keyboard.down('Space'); await bilder(6); await p.keyboard.up('Space');
let minY = 99, vMaxSeil = 0, haengt = false, losV = [], abschnitte = 0, hakenFehler = '';
for (let i = 0; i < 4; i++) {
  await zielen(i); await bilder(2);
  // einhaken, sobald der Anker gewählt ist (höchstens 1,5 s warten)
  let bereit = false;
  for (let k = 0; k < 45 && !bereit; k++) { await zielen(i); await bilder(2); bereit = await p.evaluate(i => __tg.haken.ziel === __tg.haken.anker[i], i); }
  if (!bereit) { hakenFehler = 'Anker ' + (i + 1) + ' nicht erreichbar'; break; }
  await p.keyboard.down('KeyE'); await bilder(2);
  haengt ||= await p.evaluate(() => !!__tg.steuerung.haken);
  // halten, bis die Figur am Anker vorbei ist und wieder steigt (oder 3 s)
  for (let k = 0; k < 90; k++) {
    await bilder(2);
    const z = await p.evaluate(i => { const s = __tg.steuerung, a = __tg.haken.anker[i]; return { y: s.fuss.y, v: Math.hypot(s.v.x, s.vy, s.v.z), vorbei: s.fuss.z < a.z - 3, vy: s.vy, hoch: s.fuss.y > a.y - 6 }; }, i);
    minY = Math.min(minY, z.y); vMaxSeil = Math.max(vMaxSeil, z.v);
        if (z.vorbei && (z.vy > 0 || z.hoch)) break;
  }
  await p.keyboard.down('Space'); await bilder(2); await p.keyboard.up('Space'); await p.keyboard.up('KeyE'); await bilder(1);
  losV.push(await p.evaluate(() => { const s = __tg.steuerung; return { v: Math.hypot(s.v.x, s.v.z), haken: !!s.haken, doppel: s.luftSprung }; }));
  abschnitte++;
}
await p.keyboard.up('ShiftLeft');
for (let k = 0; k < 60; k++) { await bilder(3); if (await p.evaluate(() => __tg.steuerung.amBoden)) break; }
await p.keyboard.up('KeyW'); await bilder(30);
const ende = await zustand();
pruef(!hakenFehler, 'Alle vier Anker erreicht' + (hakenFehler ? ': ' + hakenFehler : ''));
pruef(haengt && losV.every(l => !l.haken && l.doppel), 'Einhaken und Loslassen (danach Doppelsprung frei)');
pruef(minY > 1.5, 'Schwung bleibt über dem Boden: tiefster Punkt ' + minY.toFixed(2) + ' m');
pruef(vMaxSeil > 14, 'Tempo am Seil bis ' + vMaxSeil.toFixed(1) + ' m/s');
pruef(losV.every(l => l.v > 7), 'Schwung beim Loslassen: ' + losV.map(l => l.v.toFixed(1)).join(', ') + ' m/s');
const zLetzt = await p.evaluate(() => __tg.haken.anker[3].z);
pruef(ende.boden && ende.z < zLetzt - 10, 'Ganze Strecke ohne Halt, Landung ' + (zLetzt - ende.z).toFixed(1) + ' m hinter dem letzten Anker (Höhe ' + ende.y.toFixed(1) + ' m)');
if (BILDER) {
  await p.evaluate(() => { const s = __tg.steuerung, a = __tg.haken.anker[0]; s.zurueck(s.fuss.clone().set(-70, 10.05, a.z + 16), Math.PI); });
  await bilder(10); await zielen(0); await bilder(2);
  await p.keyboard.down('KeyE'); await bilder(40);
  await foto('haken');
  await p.keyboard.up('KeyE'); await bilder(120);
}

}
// ---------- 6. Wandlauf: Gasse mit zwei Lauf-Wänden, Absprung von Wand zu Wand ----------
if (TEIL === 'wand') {
await karteLaden('test');
await setze(56.4, 0.05, 26, Math.PI); await bilder(10);
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await bilder(20);
await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
let w1 = -1, wHoch = 99, wT = 0;
for (let k = 0; k < 40; k++) { await bilder(2); const z = await st(); if (z.wand >= 0) { if (w1 < 0) w1 = z.wand; wT += 2; wHoch = Math.min(wHoch, z.y); } else if (w1 >= 0) break; if (wT >= 40) break; }
pruef(w1 >= 0 && wT >= 30, 'Wandlauf beginnt und trägt (' + (wT / 60).toFixed(2) + ' s, tiefste Höhe ' + wHoch.toFixed(2) + ' m)');
const vWand = (await st()).v;
await p.keyboard.up('KeyD'); await p.keyboard.down('KeyA'); await p.keyboard.down('Space'); await bilder(3); await p.keyboard.up('Space');
let w2 = -1;
for (let k = 0; k < 40 && w2 < 0; k++) { await bilder(2); const z = await st(); if (z.wand >= 0 && z.wand !== w1) w2 = z.wand; }
pruef(w2 >= 0, 'Absprung zur anderen Wand und weiter laufen (Tempo an der Wand ' + vWand.toFixed(1) + ' m/s)');
await p.keyboard.up('KeyA'); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW'); await bilder(90);
if (BILDER) {
  await setze(56.4, 0.05, 26, Math.PI); await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await bilder(20);
  await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space'); await bilder(30);
  await foto('wandlauf');
  await p.keyboard.up('KeyD'); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW'); await bilder(90);
}

// ---------- 7. Gleiten: auf die Übungsschiene springen ----------
await setze(48, 0.05, 12, Math.PI); await bilder(10);
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await bilder(40);
await p.keyboard.down('Space'); await bilder(6); await p.keyboard.up('Space');
let gl = false, glT = 0, glMin = 99;
for (let k = 0; k < 200; k++) { await bilder(2); const z = await st(); if (z.gleiten) { gl = true; glT += 2; glMin = Math.min(glMin, z.gt); if (BILDER && glT === 40) await foto('gleiten'); } else if (gl) break; }
const glEnde = await st();
pruef(gl && glMin >= 8.9, 'Gleiten auf der Schiene (' + (glT / 60).toFixed(2) + ' s, mindestens ' + glMin.toFixed(1) + ' m/s)');
pruef(gl && !glEnde.gleiten && glEnde.z > 49, 'Vom Ende der Schiene weiter (z ' + glEnde.z.toFixed(1) + ', ' + glEnde.v.toFixed(1) + ' m/s)');
await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW'); await bilder(90);

// ---------- 8. Kette Wand → Haken → Schiene ohne Halt ----------
await setze(88.1, 0.05, 15, 0); await bilder(10);
const kette = [];
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
for (let k = 0; k < 60; k++) { await bilder(2); if ((await st()).z < 6.5) break; }
await p.keyboard.down('KeyA'); await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
let anW = false;
for (let k = 0; k < 60; k++) { await bilder(2); const z = await st(); if (z.wand >= 0) anW = true; if (anW && (z.wand < 0 || z.z < -14)) break; }
kette.push(anW ? 'Wand' : '-');
for (let k = 0; k < 30; k++) { if ((await st()).z < -12) break; await bilder(2); }
await p.keyboard.down('Space'); await bilder(3); await p.keyboard.up('Space'); await p.keyboard.up('KeyA');
const ankerK = await p.evaluate(() => __tg.haken.anker.findIndex(a => a.x === 88 && a.z === -27));
let angehakt = false;
for (let k = 0; k < 40 && !angehakt; k++) { await zielen(ankerK); await bilder(2); if (await p.evaluate(i => __tg.haken.ziel === __tg.haken.anker[i], ankerK)) { await p.keyboard.down('KeyE'); await bilder(2); angehakt = await p.evaluate(() => !!__tg.steuerung.haken); } }
kette.push(angehakt ? 'Haken' : '-');
for (let k = 0; k < 90; k++) { await bilder(2); const z = await st(); if (z.z < -38 && z.y > 7 && (await p.evaluate(() => __tg.steuerung.vy)) < 2) break; }
await p.keyboard.up('KeyE');
let aufSchiene = false;
for (let k = 0; k < 90; k++) { await bilder(2); const z = await st(); if (z.gleiten) aufSchiene = true; if (aufSchiene && !z.gleiten) break; if (z.boden) break; }
kette.push(aufSchiene ? 'Schiene' : '-');
await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW'); await bilder(90);
pruef(kette.join(' → ') === 'Wand → Haken → Schiene', 'Kette ohne Halt: ' + kette.join(' → '));

if (BILDER) {
  await p.evaluate(() => __tg.zumStart()); await bilder(30);
  await foto('testgelaende');
}
// Pause (Maus frei): Einstellungen der Pause wirken
await p.evaluate(() => { __tg.eingabe.gefangen = false; document.body.classList.remove('gefangen'); __tg.eingabe.beiFang(false); });
pruef(await p.isVisible('#pause'), 'Pause sichtbar, wenn die Maus frei ist');
await p.click('#pause [data-wahl="wackeln"] [data-wert="aus"]');
pruef(await p.evaluate(() => localStorage.getItem('vaultline.wackeln')) === 'aus', 'Wackeln aus in der Pause');
if (BILDER) await foto('pause');
}

// ---------- 9. Hochhaus-Gelände: laden, Rennen-Effekte, Schwung über die Straße, Schiene vom Dach ----------
if (TEIL === 'hochhaus') {
await karteLaden('hochhaus');
const hh = await p.evaluate(() => ({ karte: __tg.karte, anker: __tg.anker.length, waende: __tg.laufwaende.length, schienen: __tg.schienen.length, gold: __tg.sammeln?.punkte.length || 0 }));
pruef(hh.karte === 'hochhaus' && hh.anker > 200 && hh.waende >= 4 && hh.schienen >= 4, `Hochhaus-Gelände geladen: ${hh.anker} Anker, ${hh.waende} Lauf-Wände, ${hh.schienen} Schienen, ${hh.gold} Gold-Splitter`);
await bilder(20);
// Rennen-Effekte: Slide-Kette auf dem Platz bis über 12 m/s, dann zählen
await setze(-30, 0.05, 40, 0); await bilder(5);
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await bilder(40);
let fxMax = 0, schweif = 0, vFx = 0;
for (let k = 0; k < 6; k++) {
  await p.keyboard.down('KeyC'); await bilder(8); await p.keyboard.down('Space'); await bilder(3); await p.keyboard.up('Space');
  for (let j = 0; j < 30; j++) { await bilder(1); const f = await p.evaluate(() => ({ n: __tg.fx.zahl, s: __tg.fx.baender.staerke, v: Math.hypot(__tg.steuerung.v.x, __tg.steuerung.v.z) })); fxMax = Math.max(fxMax, f.n); schweif = Math.max(schweif, f.s); vFx = Math.max(vFx, f.v); if (await p.evaluate(() => __tg.steuerung.amBoden)) break; }
  await p.keyboard.up('KeyC');
}
if (BILDER) await foto('h_rennen');
await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await bilder(60);
pruef(fxMax >= 6 && schweif > 0.5, `Rennen-Effekte bei ${vFx.toFixed(1)} m/s: bis ${fxMax} Staubballen und Funken, Bänder ${schweif.toFixed(2)}`);
// Schwung über die Straße: vom Dach des Hauses im Norden (innerer Ring) nach Norden abspringen, einen Anker am nächsten
// Haus greifen, schwingen, loslassen
{
  const dach = await p.evaluate(async () => {
    // Dachhöhe des Hauses bei (0, -64): von oben nach unten tasten
    const m = await import('./js/physik.js?v=v0.17');
    const frei = m.freieStrecke(__tg.welt, { x: 0, y: 400, z: -60 }, { x: 0, y: -1, z: 0 }, 400, null);
    return 400 - frei;
  });
  await setze(0, dach + 0.05, -56, 0); await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  for (let k = 0; k < 60; k++) { await bilder(2); if ((await st()).z < -74) break; }
  await p.keyboard.down('Space'); await bilder(6); await p.keyboard.up('Space');
  let hh1 = false;
  for (let k = 0; k < 40 && !hh1; k++) { await p.evaluate(() => { __tg.kam.nick = 0.15; __tg.kam.gier = 0; }); await bilder(2); if (await p.evaluate(() => !!__tg.haken.ziel)) { await p.keyboard.down('KeyE'); await bilder(2); hh1 = await p.evaluate(() => !!__tg.steuerung.haken); } }
  const z1 = await st();
  let yMin = 999, vMaxH = 0;
  for (let k = 0; k < 90; k++) { await bilder(2); const z = await st(); yMin = Math.min(yMin, z.y); vMaxH = Math.max(vMaxH, Math.hypot(z.v, 0)); if (BILDER && k === 20) await foto('h_schwung'); if (k > 20 && (await p.evaluate(() => __tg.steuerung.vy)) > 0 && z.z < z1.z - 10) break; }
  await p.keyboard.down('Space'); await bilder(2); await p.keyboard.up('Space'); await p.keyboard.up('KeyE');
  const z2 = await st();
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await bilder(30);
  pruef(hh1 && yMin > 3 && vMaxH > 14 && z2.z < z1.z - 10, `Schwung über die Straße vom Dach (${dach.toFixed(0)} m): eingehakt ${hh1}, tiefster Punkt ${yMin.toFixed(1)} m, bis ${vMaxH.toFixed(1)} m/s, ${(z1.z - z2.z).toFixed(0)} m weit am Seil`);
}
// Schiene: vom Dach eines Eckhauses auf die Schiene springen und bis auf den Platz gleiten
{
  const a = await p.evaluate(() => { const s = __tg.schienen[0]; return { a: s.p[0], b: s.p[3] }; });
  const gierS = Math.atan2(-(a.b.x - a.a.x), -(a.b.z - a.a.z));
  await setze(a.a.x - (a.b.x - a.a.x) / Math.hypot(a.b.x - a.a.x, a.b.z - a.a.z) * 3, a.a.y - 0.95, a.a.z - (a.b.z - a.a.z) / Math.hypot(a.b.x - a.a.x, a.b.z - a.a.z) * 3, gierS); await bilder(10);
  await p.keyboard.down('KeyW'); await bilder(10); await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  let gl2 = 0;
  for (let k = 0; k < 300; k++) { await bilder(2); const z = await st(); if (z.gleiten) { gl2 += 2; await p.keyboard.up('KeyW'); } if (BILDER && gl2 === 80) await foto('h_schiene'); if (gl2 && !z.gleiten && z.boden) break; }
  const ze = await st();
  await p.keyboard.up('KeyW'); await bilder(30);
  pruef(gl2 > 120 && ze.boden && ze.y < 1 && Math.hypot(ze.x, ze.z) < 50, `Schiene vom Dach bis auf den Platz (${(gl2 / 60).toFixed(1)} s gleiten, landet bei ${ze.x.toFixed(0)}, ${ze.z.toFixed(0)})`);
}
// Schräge Häuser (v0.7): die Auffahrt vom Platz hinauf rennen, oben abspringen; auf einem schwebenden Haus stehen
{
  await setze(-32, 0.05, 2, 0); await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  let yMaxB = 0, vAuf = 0;
  for (let k = 0; k < 320; k++) { await bilder(2); const z = await st(); if (z.boden) { yMaxB = Math.max(yMaxB, z.y); if (z.y > 8) vAuf = Math.max(vAuf, z.v); } if (BILDER && k === 150) await foto('h_schraeg'); if (!z.boden && z.y > 30) break; }
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await bilder(20);
  pruef(yMaxB > 28 && vAuf > 9, `Schräges Haus hinauf gerannt: bis ${yMaxB.toFixed(1)} m hoch, ${vAuf.toFixed(1)} m/s am Hang`);
  const s23 = Math.sin(23 * Math.PI / 180), c23 = Math.cos(23 * Math.PI / 180);
  await setze(96, 42 + 40 * s23 + 0.4, 22 - 40 * c23, 0); await bilder(40);
  const zS = await st();
  pruef(zS.boden && zS.y > 55, `Auf schwebendem schrägem Haus stehen (y ${zS.y.toFixed(1)}, am Boden ${zS.boden})`);
  // hinunter rennen: Hangschub
  await p.evaluate(() => { __tg.kam.gier = Math.PI; }); await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  let vAb = 0;
  for (let k = 0; k < 60; k++) { await bilder(2); const z = await st(); if (!z.boden) break; vAb = Math.max(vAb, z.v); }
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await bilder(10);
  pruef(vAb > 14, `Schräges Haus hinunter: Hangschub bis ${vAb.toFixed(1)} m/s`);
}
// Kamera frei bis fast senkrecht (v0.7)
{
  const n = await p.evaluate(() => { __tg.kam.maus(0, -99999); const o = __tg.kam.nick; __tg.kam.maus(0, 199999); const u = __tg.kam.nick; __tg.kam.nick = -0.15; return [o, u]; });
  pruef(n[0] > 1.5 && n[1] < -1.5, `Kamera bis fast senkrecht: ${(n[0] * 180 / Math.PI).toFixed(0)}° hoch, ${(n[1] * 180 / Math.PI).toFixed(0)}° runter`);
}
if (BILDER) {
  await setze(0, 0.05, 30, 0); await p.evaluate(() => { __tg.kam.nick = 0.3; }); await bilder(20);
  await foto('h_platz');
}
}

// ---------- 10. Touch: Handy quer, zwei Daumen gleichzeitig (echte Berührungen über das Prüf-Protokoll des Browsers) ----------
if (TEIL === 'touch') {
  const cdp = await ctx.newCDPSession(p), finger = new Map();
// beim Aufsetzen und Ziehen alle Finger nennen, beim Loslassen nur den einen
  const senden = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...finger].map(([id, q]) => ({ id, ...q })) });
  const runter = async (id, x, y) => { finger.set(id, { x, y }); await senden('touchStart'); };
  const zieh = async (id, x, y) => { finger.set(id, { x, y }); await senden('touchMove'); };
  const hoch = async id => { const q = finger.get(id); finger.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, ...q }] }); };
  const mitte = k => p.evaluate(k => { const r = document.querySelector('#touch .k-' + k).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k);
  await p.goto('http://vaultline.test/?ruhig');
  await p.waitForSelector('body.menue-da #hauptmenue:not([hidden])'); await p.waitForTimeout(1500);
  const raus = sel => p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent && (r => r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)(e.getBoundingClientRect())).map(e => e.textContent.trim()), sel);
  pruef(!(await raus('#hauptmenue .punkt')).length, 'Hauptmenü passt quer aufs Handy');
  if (BILDER) await p.screenshot({ path: join(BILDER, 't_menue.png') });
  await p.tap('#hauptmenue [data-einstellungen]');
  pruef(await p.isVisible('[data-wahl="folgt"]') && !(await p.innerText('#hauptmenue .einstellungen')).toUpperCase().includes('MAUS'), 'Einstellungen: „Kamera folgt“ da, keine Maus');
  if (BILDER) await p.screenshot({ path: join(BILDER, 't_einstellungen.png') });

  // Nach dem Laden darf nichts mehr übersetzt oder in großen Stücken hochgeladen werden, das ruckt am Handy
  await p.addInitScript(() => { const z = window.__neu = { shader: 0, netze: 0 }, P = WebGL2RenderingContext.prototype, l = P.linkProgram, d = P.bufferData;
    P.linkProgram = function (...a) { z.shader++; return l.apply(this, a); }; P.bufferData = function (...a) { if ((typeof a[1] === 'number' ? a[1] : a[1]?.byteLength || 0) > 20000) z.netze++; return d.apply(this, a); }; });
  await karteLaden('viertel');
  await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; });
  for (let i = 0; i < 4; i++) { await p.evaluate(i => { __tg.kam.gier = i * Math.PI / 2; }, i); await bilder(1); }
  await p.evaluate(() => { const s = __tg.steuerung, a = __tg.anker.reduce((b, a) => a.distanceTo(s.fuss) < b.distanceTo(s.fuss) ? a : b); s.einhaken(a); __tg.haken.seil.werfen(a); __tg.haken.sternBei = a; __tg.haken.sternT = 0; __tg.haken.sternLaeuft = true; __tg.eingabe.unten.add('KeyE'); });
  await bilder(3); await p.evaluate(() => { __tg.eingabe.unten.clear(); const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(0, 45, -170), 0); s.v.set(20, 0, 0); });
  for (let i = 0; i < 4; i++) { await p.evaluate(i => { __tg.kam.gier = i * Math.PI / 2; }, i); await bilder(2); }
  const neu = await p.evaluate(() => ({ ...__neu }));
  pruef(neu.shader === 0 && neu.netze === 0, 'Umdrehen, erster Haken, Windhafen: nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');
  await karteLaden('test');
  pruef(await p.isVisible('#touch .k-haken') && await p.isHidden('#pause'), 'Stick und Knöpfe da');
  pruef(await p.evaluate(() => __tg.grafik.r.getPixelRatio()) > 1.5, 'Auflösung fürs Handy: ' + (await p.evaluate(() => __tg.grafik.r.getPixelRatio())).toFixed(2) + ' Bildpunkte je CSS-Pixel');
  const [sx, sy] = await mitte('sprung'), [hx, hy] = await mitte('haken'), [tx, ty] = await mitte('tempo');
  const frei = [[sx, sy], [hx, hy], [tx, ty]].every(([x, y], i, a) => a.every(([u, v], j) => i === j || Math.hypot(x - u, y - v) > 70));
  pruef(frei, 'Knöpfe liegen weit genug auseinander');
  await bilder(20);
  await runter(1, 150, 260); await zieh(1, 150, 236); await bilder(60);
  const vL = (await zustand()).v; pruef(vL > 3.5 && vL < 7, 'Stick leicht: laufen ' + vL.toFixed(1) + ' m/s');
  await zieh(1, 150, 180); await bilder(60);
  const vR = (await zustand()).v; pruef(vR > 12.2 && vR < 12.8, 'Stick weit: rennen ' + vR.toFixed(1) + ' m/s');
  // rechter Daumen wischt, während der linke rennt
  const g0 = await p.evaluate(() => __tg.kam.gier);
  await runter(2, 480, 150); for (let i = 1; i <= 10; i++) { await zieh(2, 480 + i * 8, 150); await bilder(1); } await hoch(2);
  const g1 = await p.evaluate(() => __tg.kam.gier); pruef(Math.abs(g1 - g0) > 0.25 && (await zustand()).v > 11, 'Umschauen beim Rennen: ' + ((g0 - g1) * 57.3).toFixed(0) + '° bei 80 px');
  // auf der langen Tempobahn weiter, dort steht nichts im Weg
  await setze(-148, 0.05, 70, -Math.PI / 2); await bilder(40);
  // kurzer Tipp springt, zweiter Tipp springt noch einmal, dann Dash, gehalten bis zum Slide
  await bilder(20); const y0 = (await zustand()).y;
  await runter(2, sx, sy); await bilder(2); await hoch(2); await bilder(14); const y1 = (await zustand()).y;
  await runter(2, sx + 20, sy - 10); await bilder(2); await hoch(2); await bilder(10); const y2 = (await zustand()).y;
  pruef(y1 > y0 + 0.7 && y2 > y1 + 0.7, 'Tippen: Sprung und Doppelsprung (' + (y1 - y0).toFixed(1) + ' m, ' + (y2 - y0).toFixed(1) + ' m)');
  const v0 = (await zustand()).v; await runter(2, tx, ty); await bilder(3); const v1 = (await zustand()).v;
  pruef(v1 > v0 + 3, 'Tempo-Knopf in der Luft: Dash ' + v0.toFixed(1) + ' → ' + v1.toFixed(1) + ' m/s');
  if (BILDER) await foto('t_dash');
  let sl = false; for (let i = 0; i < 90 && !sl; i++) { await bilder(1); sl = (await zustand()).slide; }
  pruef(sl, 'Gehalten bis zur Landung: gleich in den Slide'); await hoch(2); await hoch(1); await bilder(90);
  pruef((await zustand()).v < 0.3, 'Alles losgelassen: Figur steht');
  // Kamera folgt der Laufrichtung, wenn niemand wischt
  await p.evaluate(() => { __tg.zumStart(); __tg.touch.schauRuhe = 9; }); await bilder(5);
  const f0 = await p.evaluate(() => __tg.kam.gier); await runter(1, 150, 260); await zieh(1, 210, 260); await bilder(40);
  const f1 = await p.evaluate(() => __tg.kam.gier); await hoch(1); await bilder(60);
  pruef(f1 < f0 - 0.2 && f1 > f0 - 1.6, 'Kamera folgt nach rechts: ' + ((f0 - f1) * 57.3).toFixed(0) + '° in 0,7 s');
  // Haken: halten, mit demselben Daumen weiter wischen, loslassen
  await p.evaluate(() => { const s = __tg.steuerung, a = __tg.haken.anker[0]; s.zurueck(s.fuss.clone().set(-70, 10.05, a.z + 16), Math.PI); }); await bilder(10); await zielen(0); await bilder(3);
  pruef(await p.evaluate(() => document.querySelector('#touch .k-haken').classList.contains('ziel')), 'Haken-Knopf leuchtet beim Ziel');
  await runter(1, 150, 260); await zieh(1, 150, 190); await runter(2, hx, hy); await bilder(30);
  const am = await p.evaluate(() => !!__tg.steuerung.haken), h0 = await p.evaluate(() => __tg.kam.gier);
  for (let i = 1; i <= 10; i++) { await zieh(2, hx - i * 7, hy - i); await bilder(1); }
  if (BILDER) await foto('t_haken');
  const am2 = await p.evaluate(() => !!__tg.steuerung.haken), h1 = await p.evaluate(() => __tg.kam.gier); await hoch(2); await bilder(3);
  pruef(am && am2 && h1 > h0 + 0.1 && !(await p.evaluate(() => !!__tg.steuerung.haken)), 'Am Seil umschauen mit dem Daumen auf dem Haken, loslassen löst');
  await hoch(1); await bilder(60);
  // Berührung bricht ab (Anruf): nichts klemmt
  await runter(1, 150, 260); await zieh(1, 150, 180); await runter(2, hx, hy); await bilder(5);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); finger.clear(); await bilder(5);
  pruef(await p.evaluate(() => !__tg.eingabe.unten.size && !__tg.eingabe.achse.y), 'Abgebrochene Berührung lässt alles los');
  const [px, py] = await mitte('pause'); await runter(1, px, py); await hoch(1); await p.waitForTimeout(500);
  pruef(await p.isVisible('#pause') && await p.isHidden('#touch') && await p.isVisible('#zumStart'), 'Pause-Knopf öffnet die Pause');
  pruef(!(await raus('#pause .punkt')).length, 'Pause passt quer aufs Handy');
  if (BILDER) { await foto('t_pause'); await p.tap('[data-reiter=steuerung]'); await foto('t_steuerung'); }
  await p.tap('#los'); pruef(await p.isHidden('#pause') && await p.isVisible('#touch'), 'Weiter spielt weiter');
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(400);
  pruef(await p.isVisible('#drehen') && await p.isVisible('#pause'), 'Hochkant: hält an und bittet ums Drehen');
  if (BILDER) await p.screenshot({ path: join(BILDER, 't_hochkant.png') });
  await p.setViewportSize({ width: 740, height: 320 }); await p.waitForTimeout(300);
  pruef(await p.isHidden('#drehen') && !(await raus('#pause .punkt')).length, 'Kleines Handy (740 × 320): Pause passt');
  await p.tap('#los'); await bilder(2);
  pruef(!(await raus('#touch .knopf')).length, 'Kleines Handy: Knöpfe im Bild'); if (BILDER) await foto('t_klein');
}

// ---------- Controller: nachgestellt über navigator.getGamepads, vom Hauptmenü bis zum Haken ----------
if (TEIL === 'pad') {
  await p.addInitScript(() => {
    const q = window.__pad = { id: 'Xbox Wireless Controller Extended Gamepad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), stoesse: 0, da: false };
    q.vibrationActuator = { playEffect: () => { q.stoesse++; return Promise.resolve('complete'); } };
    navigator.getGamepads = () => q.da ? [null, q] : [null];
    window.__padAn = an => { q.da = an; const e = new Event(an ? 'gamepadconnected' : 'gamepaddisconnected'); e.gamepad = q; dispatchEvent(e); };
  });
  const knopf = (i, w = 1) => p.evaluate(([i, w]) => { __pad.buttons[i] = { value: w, pressed: w > 0 }; }, [i, w]);
  const stick = (lx, ly, rx = 0, ry = 0) => p.evaluate(a => { __pad.axes = a; }, [lx, ly, rx, ry]);
  const ruhe = () => p.evaluate(() => new Promise(r => { let n = 4; const t = () => n-- ? requestAnimationFrame(t) : r(); t(); }));   // vier echte Bilder: die Menüs lesen je Bild
  const tipp = async i => { await knopf(i); await ruhe(); await knopf(i, 0); await ruhe(); };
  const im = i => p.evaluate(i => !!__tg.pad.halt && __tg.eingabe.unten.has(i), i), da = s => p.isVisible(s), gewaehlt = () => p.evaluate(() => document.querySelector('.pf')?.innerText.trim().toLowerCase() || '');
  const A = 0, B = 1, Y0 = 12, LB = 4, RB = 5, LT = 6, RT = 7, ANSICHT = 8, MENUE = 9, R3 = 11, RUNTER = 13, LINKS = 14, RECHTS = 15;

  // Menü
  await p.goto('http://vaultline.test/?ruhig'); await p.waitForSelector('body.menue-da #hauptmenue:not([hidden])');
  pruef(await p.isHidden('#padleiste'), 'Ohne Controller keine Tastenleiste');
  await p.evaluate(() => __padAn(true)); await tipp(R3);
  pruef(await da('#padleiste') && (await gewaehlt()).includes('spielen'), 'Erster Knopf: Tastenleiste da, „Spielen“ gewählt');
  await p.waitForTimeout(900); if (BILDER) await p.screenshot({ path: join(BILDER, 'p_menue.png') });
  for (let i = 0; i < 3; i++) await tipp(RUNTER);
  await tipp(A); pruef(await da('#hauptmenue .einstellungen') && (await gewaehlt()).includes('grafik'), 'A öffnet die Einstellungen');
  await tipp(RECHTS); const laut = () => p.evaluate(() => [localStorage.getItem('vaultline.grafik'), document.querySelector('#hauptmenue [data-ton-regler]').value]);
  const g1 = await laut(); await tipp(RUNTER); await tipp(LINKS); await tipp(LINKS); const g2 = await laut();
  pruef(g1[0] === 'hoch' && g2[0] === 'hoch' && +g2[1] < +g1[1], 'Rechts stellt die Grafik, links macht die Töne leiser (' + g1[1] + ' → ' + g2[1] + ')');
  pruef(await da('#hauptmenue [data-pad]') && await p.isHidden('#hauptmenue [data-maus]'), 'Einstellungen zeigen den Controller statt der Maus');
  if (BILDER) await p.screenshot({ path: join(BILDER, 'p_einstellungen.png') });
  await tipp(B); pruef(await p.isHidden('#hauptmenue .einstellungen'), 'B geht zurück');
  await p.evaluate(() => localStorage.clear());
  await p.tap('#hauptmenue [data-einstellungen]'); pruef(await p.isHidden('#padleiste') && await p.evaluate(() => !document.body.classList.contains('pad')), 'Finger im Menü: Leiste weg');

  // Spiel: im Testgelände, Controller schon da
  await karteLaden('test'); await p.evaluate(() => __padAn(true));
  pruef(await da('#touch .k-haken'), 'Beginnt mit Fingern');
  await stick(0, -1); await bilder(70); let z = await zustand();
  pruef(z.v > 12 && await p.isHidden('#touch .k-haken') && await da('#tempo .kann'), 'Stick nach vorn: rennt mit ' + z.v.toFixed(1) + ' m/s, Finger-Knöpfe weg');
  await stick(0, -0.5); await bilder(150); z = await zustand(); pruef(z.v > 2 && z.v < 9, 'Halber Ausschlag: ' + z.v.toFixed(1) + ' m/s');
  pruef((await p.innerHTML('#hinweis')).includes('pad-taste'), 'Hinweis zeigt Controller-Tasten'); if (BILDER) await foto('p_spiel');
  await stick(0.09, 0.08, 0.06, -0.05); await bilder(60); const k0 = await p.evaluate(() => [__tg.kam.gier, __tg.kam.nick]); await bilder(30); const k1 = await p.evaluate(() => [__tg.kam.gier, __tg.kam.nick]);
  pruef((await zustand()).v < 0.1 && k0[0] === k1[0] && k0[1] === k1[1], 'Abgenutzte Sticks in Ruhe: nichts wandert');
  // Kamera: fein, voll, mit Schub am Anschlag
  const dreh = async (x, n) => { await stick(0, 0, x, 0); const a = await p.evaluate(() => __tg.kam.gier); await bilder(n); const b = await p.evaluate(() => __tg.kam.gier); await stick(0, 0); await bilder(2); return (a - b) * 57.3 / n * 60; };
  const d1 = await dreh(0.3, 30), d2 = await dreh(0.8, 30), d3 = await dreh(1, 60);
  pruef(d1 > 5 && d1 < 40 && d2 > 70 && d2 < 170 && d3 > 230 && d3 < 330, 'Rechter Stick: 30 % = ' + d1.toFixed(0) + '°/s, 80 % = ' + d2.toFixed(0) + '°/s, voll = ' + d3.toFixed(0) + '°/s');
  await stick(0, 0, 0, -1); await bilder(20); const n1 = await p.evaluate(() => __tg.kam.nick); await stick(0, 0); pruef(n1 > k1[1] + 0.3, 'Stick hoch schaut hoch');
  await tipp(R3); await knopf(R3); await bilder(1); await knopf(R3, 0); await bilder(40);
  pruef(await p.evaluate(() => Math.abs(Math.sin((__tg.steuerung.blick - Math.PI - __tg.kam.gier) / 2)) < 0.05), 'R3: Kamera hinter der Figur');
  // Springen über L1 und A, Dash, Slide bei der Landung
  await p.evaluate(() => __tg.zumStart()); await stick(0, -1); await bilder(60);
  await knopf(LB); await bilder(12); await knopf(A); await bilder(1); const e2 = (await zustand()).ereignis; await knopf(LB, 0); await knopf(A, 0); await bilder(4);
  pruef(e2 === 'doppel', 'L1 springt, A dazu ist der Doppelsprung');
  await knopf(LT, 0.5); await bilder(1); const v0 = await p.evaluate(() => !!__tg.steuerung.luftDash); let sl = false; for (let i = 0; i < 140 && !sl; i++) { await bilder(1); sl = (await zustand()).slide; }
  pruef(v0 && sl, 'L2 halb gedrückt: Dash in der Luft, gehalten Slide beim Landen'); await knopf(LT, 0); await stick(0, 0); await bilder(90);
  // Haken: Abzug halten, dabei umschauen, langsam loslassen
  await p.evaluate(() => { const s = __tg.steuerung, a = __tg.haken.anker[0]; s.zurueck(s.fuss.clone().set(-70, 10.05, a.z + 16), Math.PI); }); await bilder(10); await zielen(0); await bilder(3);
  const r0 = await p.evaluate(() => __pad.stoesse); await stick(0, -1); await knopf(RT, 0.6); await bilder(25); await stick(0, -1, 0.7, 0); await bilder(10); await knopf(RT, 0.22); await bilder(3);
  const am = await p.evaluate(() => !!__tg.steuerung.haken); if (BILDER) await foto('p_haken'); await knopf(RT, 0.1); await bilder(2);
  pruef(am && !(await p.evaluate(() => !!__tg.steuerung.haken)) && await p.evaluate(() => __pad.stoesse) > r0, 'R2 hält den Haken beim Umschauen, loslassen löst, Controller rüttelt');
  await stick(0, 0); await knopf(RT, 0); await bilder(90);
  // Pause, blättern, zurück ins Spiel ohne Sprung
  await knopf(MENUE); await bilder(1); await knopf(MENUE, 0); await ruhe(); pruef(await da('#pause') && (await gewaehlt()) === 'weiter', 'Menü-Taste: Pause, „Weiter“ gewählt');
  if (BILDER) await p.screenshot({ path: join(BILDER, 'p_pause.png') });
  await tipp(RB); const s1 = await da('[data-reiter-inhalt=steuerung]'); if (BILDER) await p.screenshot({ path: join(BILDER, 'p_steuerung.png') });
  await tipp(LB); await tipp(RECHTS); const s2 = await gewaehlt(); await tipp(B); const s3 = await da('#pause');
  pruef(s1 && s2.includes('grafik') && s3, 'R1 und L1 blättern, rechts geht in die Tafel, B zurück ins Menü');
  if (BILDER) { await tipp(RECHTS); for (let i = 0; i < 6; i++) await tipp(RUNTER); await p.screenshot({ path: join(BILDER, 'p_pause_einst.png') }); await tipp(B); }
  await stick(0, -1); await ruhe(); await stick(0, 0); await ruhe(); await p.evaluate(() => document.querySelector('#los').scrollIntoView());
  for (let i = 0; i < 9 && (await gewaehlt()) !== 'weiter'; i++) await tipp(Y0);
  await knopf(A); await ruhe(); await bilder(20); z = await zustand();
  pruef(await p.isHidden('#pause') && z.boden && !(await im('Space')), 'A auf „Weiter“ spielt weiter und springt nicht'); await knopf(A, 0); await bilder(2);
  // Finger dazwischen: erste Berührung holt nur die Knöpfe zurück
  const [hx, hy] = await p.evaluate(() => { const r = document.querySelector('#touch .k-sprung').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await p.touchscreen.tap(hx, hy); await bilder(3); const f1 = (await zustand()).boden && await da('#touch .k-sprung'); await p.touchscreen.tap(hx, hy); await bilder(4);
  pruef(f1 && !(await zustand()).boden, 'Finger mitten im Spiel: erst kommen die Knöpfe, der zweite Tipp springt'); await bilder(90);
  await stick(0, -1); await bilder(10); pruef(await p.isHidden('#touch .k-sprung') && (await zustand()).v > 3, 'Stick übernimmt wieder');
  // Controller aus
  await p.evaluate(() => { __pad.axes = [0, 0, 0, 0]; __padAn(false); }); await ruhe();
  pruef(await da('#padWeg') && await da('#pause') && await p.evaluate(() => !__tg.eingabe.unten.size && !__tg.eingabe.achse.y), 'Controller weg: Pause mit Meldung, nichts klemmt');
  if (BILDER) await p.screenshot({ path: join(BILDER, 'p_weg.png') });
  await p.evaluate(() => { __pad.id = 'DualSense Wireless Controller Extended Gamepad'; __padAn(true); }); await tipp(RUNTER);
  pruef(await p.isHidden('#padWeg') && await p.evaluate(() => document.querySelector('#padleiste .pad-taste').classList.contains('ps')), 'Anderer Controller: Zeichen passen sich an');
  await tipp(RB); if (BILDER) await p.screenshot({ path: join(BILDER, 'p_ps.png') });
  await tipp(B); await bilder(2); await knopf(ANSICHT); await bilder(1); await knopf(ANSICHT, 0); await ruhe(); pruef(await da('#pause'), 'Ansicht-Taste hält an');
  await tipp(B); await bilder(2); pruef(await p.isHidden('#pause'), 'B in der Pause spielt weiter');

  // Rechner: Controller, dann Maus und Tasten, mitten im Spiel
  const c2 = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await c2.route('http://vaultline.test/**', r => { let f = join(W, decodeURIComponent(new URL(r.request().url()).pathname)); if (statSync(f, { throwIfNoEntry: false })?.isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: TYPEN[extname(f)] || 'application/octet-stream', body: readFileSync(f) }); });
  const q = await c2.newPage(); q.on('pageerror', e => fehler.push(e.message));
  await q.addInitScript(() => { const g = window.__pad = { id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }; navigator.getGamepads = () => [g]; });
  await q.goto('http://vaultline.test/?direkt&webgl&karte=test'); await q.waitForFunction(() => document.querySelector('#laden').hidden, null, { timeout: 120000 });
  const qk = async i => { for (const w of [1, 0]) { await q.evaluate(([i, w]) => { __pad.buttons[i] = { value: w, pressed: !!w }; }, [i, w]); await q.waitForTimeout(400); } };
  const qs = () => q.evaluate(() => ({ klasse: document.body.className, lock: !!document.pointerLockElement, pause: !document.querySelector('#pause').hidden }));
  await qk(0); await qk(0); let w = await qs(); pruef(!w.pause && /gefangen/.test(w.klasse) && /pad/.test(w.klasse) && !w.lock, 'Rechner: Controller startet das Spiel ohne gefangene Maus');
  await q.waitForTimeout(300); await q.mouse.move(400, 300); await q.mouse.move(480, 340); await q.waitForTimeout(400); w = await qs(); pruef(!/pad/.test(w.klasse) && /freieMaus/.test(w.klasse) && !w.pause, 'Maus bewegt: Maus übernimmt sofort');
  await q.mouse.click(480, 340); await q.waitForTimeout(1200); w = await qs(); pruef(w.lock && !w.pause && !/freieMaus/.test(w.klasse), 'Klick fängt die Maus, das Spiel läuft weiter');
  await qk(4); w = await qs(); pruef(/pad/.test(w.klasse) && !w.pause, 'Controller übernimmt bei gefangener Maus'); await qk(9); w = await qs(); pruef(w.pause && !w.lock, 'Menü-Taste hält an und gibt die Maus frei');
  await c2.close();
}

pruef(!fehler.length, 'Keine Skriptfehler' + (fehler.length ? ':\n     ' + fehler.join('\n     ') : ''));
await b.close();
console.log(ok ? '\nAlles OK' : '\nFEHLER');
process.exit(ok ? 0 : 1);
