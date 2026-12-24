// Spieltest für das Stadtviertel „Glockenhof“: lädt das Viertel (Nacht-Look), prüft Sammelsachen (Einsammeln, Zähler,
// Speichern), das Zurücksetzen nach einem Sturz ins Wolkenmeer und fährt die Wege mit einem Test-Fahrer ab:
// Wandlauf Nord (S → A), Wand-Gasse Süd (S → P), Schwung West (B → D), Wandlauf West (D → H), lange Schiene vom Glockenturm.
// Aufruf im Repo-Ordner: node werkzeuge/test/viertel.mjs [--bilder ordner] [--nur name]
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HIER = dirname(fileURLToPath(import.meta.url)), W = join(HIER, '..', '..');
const arg = process.argv.slice(2), BILDER = arg.includes('--bilder') ? arg[arg.indexOf('--bilder') + 1] : null;
const NUR = arg.includes('--nur') ? arg[arg.indexOf('--nur') + 1] : null;
if (BILDER) mkdirSync(BILDER, { recursive: true });
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
let ok = true;
const pruef = (bed, text) => { console.log((bed ? 'OK   ' : 'FEHL ') + text); if (!bed) ok = false; };
const soll = name => !NUR || NUR === name;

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
await p.addInitScript(() => { try { localStorage.setItem('vaultline.wackeln', 'voll'); localStorage.setItem('vaultline.toene', 'aus'); } catch (e) { /* */ } });

await p.goto('http://vaultline.test/?ohnefang&webgl');
await p.waitForFunction(() => window.__tg && document.querySelector('#laden').hidden, null, { timeout: 120000 });
await p.evaluate(() => { localStorage.removeItem('vaultline.sammel.viertel'); __tg.sammeln.zuruecksetzen(); __tg.festDt = 1 / 60; __tg.schritte = 0; __tg.eingabe.fangen(); });
// Ohne --bilder nur die ersten Bilder wirklich zeichnen (Shader prüfen), danach rechnet der Test nur die Bewegung (viel schneller)
const ohneBild = an => p.evaluate(an => { __tg.ohneBild = an; }, an);
const bilder = n => p.evaluate(n => new Promise(r => { __tg.schritte = n; const t = () => __tg.schritte > 0 ? requestAnimationFrame(t) : r(); t(); }), n);
// Figur setzen: gier = Blickrichtung der Kamera (0 = nach -z, π = nach +z, π/2 = nach -x, -π/2 = nach +x)
const setze = (x, y, z, gier) => p.evaluate(([x, y, z, gier]) => { const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(x, y, z), gier + Math.PI); __tg.kam.gier = gier; __tg.kam.nick = -0.15; }, [x, y, z, gier]);
const st = () => p.evaluate(() => { const s = __tg.steuerung; return { x: s.fuss.x, y: s.fuss.y, z: s.fuss.z, v: Math.hypot(s.v.x, s.v.z), vy: s.vy, wand: !!s.wand, gleiten: !!s.gleiten, haken: !!s.haken, boden: s.amBoden, n: __tg.sammeln.anzahl }; });
const ankerBei = (x, y, z) => p.evaluate(([x, y, z]) => __tg.anker.findIndex(a => Math.abs(a.x - x) < 0.01 && Math.abs(a.y - y) < 0.01 && Math.abs(a.z - z) < 0.01), [x, y, z]);
const zielen = i => p.evaluate(i => { const a = __tg.haken.anker[i], k = __tg.kam.k.position, dx = a.x - k.x, dy = a.y - k.y, dz = a.z - k.z;
  __tg.kam.gier = Math.atan2(-dx, -dz); __tg.kam.nick = Math.max(-1.2, Math.min(0.8, Math.atan2(dy, Math.hypot(dx, dz)) - 0.05)); }, i);
const los = async () => { for (const k of ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft', 'KeyE', 'Space']) await p.keyboard.up(k); };
const SPUR = !!process.env.SPUR;

// ---------- Laden und Look ----------
pruef(await p.evaluate(() => __tg.karte === 'viertel' && !!__tg.grafik.figurLicht && !!__tg.grafik.lampenUniform), 'Viertel geladen, Nacht-Look an (' + await p.evaluate(() => document.querySelector('#technik').textContent) + ')');
const anz = await p.evaluate(() => ({ n: __tg.sammeln.punkte.length, anker: __tg.anker.length, waende: __tg.laufwaende.length, schienen: __tg.schienen.length }));
pruef(anz.n >= 20 && anz.anker >= 4 && anz.waende >= 3 && anz.schienen >= 2, `Karte hat ${anz.n} Sammelsachen (Glockenhof 50, Windhafen 35), ${anz.anker} Anker, ${anz.waende} Lauf-Wände, ${anz.schienen} Schienen`);
await bilder(3); if (!BILDER) await ohneBild(true);
await bilder(27);
const z0 = await st();
pruef(z0.boden && Math.abs(z0.y - 30) < 0.2, 'Figur steht auf dem Start-Dach (Höhe ' + z0.y.toFixed(2) + ' m)');
pruef(await p.isVisible('#sammel') && (await p.textContent('#sammel')).replace(/\s/g, '') === '0/50', 'Zähler sichtbar: ' + (await p.textContent('#sammel')).replace(/\s+/g, ' '));
if (BILDER) { await p.screenshot({ path: join(BILDER, 'v_start.png') }); }

// ---------- Einsammeln und Speichern ----------
if (soll('sammeln')) {
  await setze(6, 31.25, 9, 0); await bilder(5);
  await p.keyboard.down('KeyW'); await bilder(20); await los(); await bilder(10);
  const s1 = await st();
  const gesp = await p.evaluate(() => localStorage.getItem('vaultline.sammel.viertel'));
  pruef(s1.n === 1 && gesp === '[0]', 'Gold-Splitter eingesammelt, Zähler ' + s1.n + ', gespeichert ' + gesp);
}

// ---------- Sturz ins Wolkenmeer: zurück zum letzten sicheren Punkt ----------
if (soll('sturz')) {
  await setze(-2, 30.05, 4, 0); await bilder(40);
  await setze(0, 24, 18.5, 0); await bilder(120);
  const s2 = await st();
  pruef(s2.boden && Math.abs(s2.y - 30) < 0.3 && Math.hypot(s2.x + 2, s2.z - 4) < 1, `Nach dem Sturz wieder am sicheren Punkt (${s2.x.toFixed(1)}, ${s2.y.toFixed(1)}, ${s2.z.toFixed(1)})`);
}

// ---------- Wandlauf Nord: S → A über die 10-m-Lücke an der Wand von W1 ----------
if (soll('nord')) {
  await setze(11.7, 30.05, 2, 0); await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  for (let k = 0; k < 80; k++) { await bilder(2); if ((await st()).z < -10.5) break; }
  await p.keyboard.down('KeyD'); await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  let wand = false;
  for (let k = 0; k < 90; k++) { await bilder(2); const z = await st(); if (SPUR && k % 3 === 0) console.log('nord', z.x.toFixed(1), z.y.toFixed(1), z.z.toFixed(1), z.wand); if (z.wand) wand = true; if (wand && !z.wand) { await p.keyboard.up('KeyD'); await p.keyboard.up('KeyA'); } if (z.boden && k > 5) break; }
  await los(); await bilder(10);
  const z = await st();
  pruef(wand && z.boden && z.z < -22 && Math.abs(z.y - 30) < 0.5, `Wandlauf über die Lücke auf A (Wand ${wand}, landet bei z ${z.z.toFixed(1)}, Höhe ${z.y.toFixed(1)})`);
  // Spielvideo 16.12.: nach dem Wandlauf blieb die Figur gekippt (auf dem Kopf, Körper im Dach). Nach der Landung muss sie aufrecht stehen
  await bilder(30);
  const auf = await p.evaluate(() => { const h = __tg.held.huelle; h.updateMatrixWorld(true); return { y: h.up.clone().set(0, 1, 0).applyQuaternion(h.quaternion).y, x: h.rotation.x, z: h.rotation.z }; });
  pruef(auf.y > 0.995, `Figur nach dem Wandlauf aufrecht (Hochachse ${auf.y.toFixed(3)}, Kippung x ${auf.x.toFixed(2)} z ${auf.z.toFixed(2)})`);
}

// ---------- Wand-Gasse Süd: S → Gasse → P ----------
if (soll('sued')) {
  await setze(-3.65, 30.05, 0, Math.PI); await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  for (let k = 0; k < 80; k++) { await bilder(2); if ((await st()).z > 10.5) break; }
  await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  let wand = false;
  for (let k = 0; k < 120; k++) { await bilder(2); const z = await st(); if (SPUR && k % 3 === 0) console.log('sued', z.x.toFixed(1), z.y.toFixed(1), z.z.toFixed(1), z.wand); if (z.wand) wand = true; if (wand && !z.wand) { await p.keyboard.up('KeyD'); await p.keyboard.up('KeyA'); } if (z.boden && k > 5) break; }
  await los(); await bilder(10);
  const z = await st();
  pruef(wand && z.boden && z.z > 30 && Math.abs(z.y - 27) < 0.5, `Wand-Gasse bis aufs Landedach P (Wand ${wand}, landet bei z ${z.z.toFixed(1)}, Höhe ${z.y.toFixed(1)})`);
}

// ---------- Schwung West: B → Anker über der Schlucht → D ----------
if (soll('west')) {
  const ai = await ankerBei(-47, 40, -8);
  await setze(-25, 27.05, -6, Math.PI / 2); await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  for (let k = 0; k < 80; k++) { await bilder(2); if ((await st()).x < -35.5) break; }
  await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  let dran = false;
  for (let k = 0; k < 30 && !dran; k++) { await zielen(ai); await bilder(2); if (await p.evaluate(i => __tg.haken.ziel === __tg.haken.anker[i], ai)) { await p.keyboard.down('KeyE'); await bilder(2); dran = await p.evaluate(() => !!__tg.steuerung.haken); } }
  for (let k = 0; k < 120; k++) { await bilder(2); const z = await st(); if (SPUR) console.log('west', z.x.toFixed(1), z.y.toFixed(1), z.z.toFixed(1), z.v.toFixed(1)); if (z.x < -55.8 && z.y > 31.4) break; }
  // v0.7: das Seil trägt mehr Schwung; über D einfach loslassen und mit S abbremsen
  await p.keyboard.up('KeyE'); await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await p.keyboard.down('KeyS'); await bilder(10); await p.keyboard.up('KeyS');
  for (let k = 0; k < 90; k++) { await bilder(2); const z = await st(); if (SPUR) console.log('west flug', z.x.toFixed(1), z.y.toFixed(1), z.z.toFixed(1), z.v.toFixed(1), z.vy.toFixed(1)); if (z.boden) break; }
  await los(); await bilder(10);
  const z = await st();
  pruef(dran && z.boden && z.x < -55.4 && Math.abs(z.y - 31) < 0.6, `Schwung über die Schlucht auf D (eingehakt ${dran}, landet bei x ${z.x.toFixed(1)}, Höhe ${z.y.toFixed(1)})`);
}

// ---------- Wandlauf West: D → H an der Wand von W2 ----------
if (soll('westwand')) {
  await setze(-55.75, 31.05, -16, Math.PI); await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  for (let k = 0; k < 80; k++) { await bilder(2); if ((await st()).z > -3.5) break; }
  await p.keyboard.down('KeyA'); await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  let wand = false;
  for (let k = 0; k < 90; k++) { await bilder(2); const z = await st(); if (SPUR && k % 3 === 0) console.log('westwand', z.x.toFixed(1), z.y.toFixed(1), z.z.toFixed(1), z.wand); if (z.wand) wand = true; if (wand && !z.wand) { await p.keyboard.up('KeyD'); await p.keyboard.up('KeyA'); } if (z.boden && k > 5) break; }
  await los(); await bilder(10);
  const z = await st();
  pruef(wand && z.boden && z.z > 9 && Math.abs(z.y - 31) < 0.5, `Wandlauf über die Lücke auf H (Wand ${wand}, landet bei z ${z.z.toFixed(1)}, Höhe ${z.y.toFixed(1)})`);
}

// ---------- Lange Schiene vom Glockenturm-Deck bis aufs Dach C ----------
if (soll('schiene')) {
  await setze(2, 62.05, -62, -Math.PI / 2); await bilder(10);
  const n0 = (await st()).n;
  await p.keyboard.down('KeyW'); await bilder(25);
  await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  let gl = 0, vMax = 0;
  for (let k = 0; k < 240; k++) { await bilder(2); const z = await st(); if (z.gleiten) { gl += 2; vMax = Math.max(vMax, z.v); await p.keyboard.up('KeyW'); } if (SPUR) console.log('schiene', z.x.toFixed(1), z.y.toFixed(1), z.z.toFixed(1), z.v.toFixed(1), z.gleiten); if (BILDER && gl === 60) await p.screenshot({ path: join(BILDER, 'v_schiene.png') }); if (gl && !z.gleiten && z.boden) break; }
  await los(); await bilder(10);
  const z = await st();
  pruef(gl > 120 && z.boden && Math.abs(z.y - 34) < 0.6, `Schiene vom Glockenturm bis aufs Dach C (${(gl / 60).toFixed(1)} s gleiten, bis ${vMax.toFixed(1)} m/s, landet auf Höhe ${z.y.toFixed(1)}, ${z.n - n0} Splitter unterwegs)`);
}

// ---------- Anker-Kette Süd: von P über zwei Anker auf K ----------
if (soll('kette')) {
  const a1 = await ankerBei(-2, 44, 52), a2 = await ankerBei(2, 46, 66);
  await setze(0, 27.05, 33, Math.PI); await bilder(10);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  for (let k = 0; k < 60; k++) { await bilder(2); if ((await st()).z > 39.3) break; }
  await p.keyboard.down('Space'); await bilder(4); await p.keyboard.up('Space');
  const greifen = async (i, zLos, sprung = true) => {
    let dran = false;
    for (let k = 0; k < 40 && !dran; k++) { await zielen(i); await bilder(2); if (await p.evaluate(i => __tg.haken.ziel === __tg.haken.anker[i], i)) { await p.keyboard.down('KeyE'); await bilder(2); dran = await p.evaluate(() => !!__tg.steuerung.haken); } }
    for (let k = 0; k < 90 && dran; k++) { await bilder(2); const z = await st(); if (SPUR) console.log('kette', i, z.y.toFixed(1), z.z.toFixed(1), z.v.toFixed(1)); if (z.z > zLos && z.vy > 0) break; }
    if (sprung) { await p.keyboard.down('Space'); await bilder(2); await p.keyboard.up('Space'); }
    await p.keyboard.up('KeyE');
    return dran;
  };
  const d1 = await greifen(a1, 55);
  // v0.7: das Seil wirft weiter, darum am zweiten Anker ohne Absprung loslassen und ohne Vortrieb fliegen
  const d2 = await greifen(a2, 62, false);
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft');
  await p.evaluate(() => { __tg.kam.gier = Math.PI; __tg.kam.nick = -0.15; });
  await p.keyboard.down('KeyS'); await bilder(8); await p.keyboard.up('KeyS');
  for (let k = 0; k < 90; k++) { await bilder(2); const z = await st(); if (SPUR) console.log('kette flug', z.y.toFixed(1), z.z.toFixed(1)); if (z.boden) break; }
  await los(); await bilder(10);
  const z = await st();
  pruef(d1 && d2 && z.boden && z.z > 75 && Math.abs(z.y - 28) < 0.6, `Anker-Kette Süd bis auf K (Anker 1 ${d1}, Anker 2 ${d2}, landet bei z ${z.z.toFixed(1)}, Höhe ${z.y.toFixed(1)})`);
}

// ---------- Bilder ----------
if (BILDER) {
  await setze(0, 30.05, 8, 0); await p.evaluate(() => { __tg.kam.nick = 0.12; }); await bilder(20);
  await p.screenshot({ path: join(BILDER, 'v_glockenturm.png') });
  await setze(-6, 62.05, -58, Math.PI); await p.evaluate(() => { __tg.kam.nick = -0.25; }); await bilder(20);
  await p.screenshot({ path: join(BILDER, 'v_ausblick.png') });
}
pruef(!fehler.length, 'Keine Skriptfehler' + (fehler.length ? ':\n     ' + fehler.join('\n     ') : ''));
await b.close();
console.log(ok ? '\nAlles OK' : '\nFEHLER');
process.exit(ok ? 0 : 1);
