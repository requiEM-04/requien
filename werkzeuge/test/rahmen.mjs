// Gemeinsamer Rahmen für Weg-Prüfungen: lädt eine Karte ohne Server und ohne Bilder, steuert die Figur über echte Tasten.
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const W = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };

export async function starten({ adresse = '?ohnefang&webgl', kontext = { viewport: { width: 640, height: 360 } }, speicher = {} } = {}) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext(kontext), fehler = [];
  await ctx.route('http://vaultline.test/**', r => {
    let f = join(W, decodeURIComponent(new URL(r.request().url()).pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    r.fulfill(existsSync(f) ? { status: 200, contentType: TYPEN[extname(f)] || 'application/octet-stream', body: readFileSync(f) } : { status: 404, body: 'fehlt' });
  });
  await ctx.route(/^https?:\/\/(?!vaultline\.test)/, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => { if (m.type() === 'error') fehler.push(m.text().slice(0, 200)); });
  await p.addInitScript(s => { try { localStorage.setItem('vaultline.toene', 'aus'); for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) == null) localStorage.setItem(k, v); } catch (e) { /* */ } }, speicher);
  await p.goto('http://vaultline.test/' + adresse);
  await p.waitForFunction(() => window.__tg && document.querySelector('#laden').hidden, null, { timeout: 120000 });
  await p.evaluate(() => { __tg.festDt = 1 / 60; __tg.schritte = 0; __tg.eingabe.fangen(); });
  const bilder = n => p.evaluate(n => new Promise(r => { __tg.schritte = n; const t = () => __tg.schritte > 0 ? requestAnimationFrame(t) : r(); t(); }), n);
  await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; });
  const T = { p, ctx, b, fehler, bilder };
  T.stand = () => p.evaluate(() => { const s = __tg.steuerung; return { x: s.fuss.x, y: s.fuss.y, z: s.fuss.z, v: Math.hypot(s.v.x, s.v.z), vy: s.vy, wand: !!s.wand, gleiten: !!s.gleiten, haken: !!s.haken, wind: !!s.wind, boden: s.amBoden, n: __tg.sammeln?.anzahl, sterne: __tg.geheim?.anzahl, sturz: s.fuss.y < 9 }; });
  // gier: 0 = Blick nach -z, π = +z, π/2 = -x, -π/2 = +x
  T.setze = (x, y, z, gier = 0) => p.evaluate(([x, y, z, g]) => { const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(x, y, z), g + Math.PI); __tg.kam.gier = g; __tg.kam.nick = -0.15; }, [x, y, z, gier]);
  T.schau = (x, z) => p.evaluate(([x, z]) => { const f = __tg.steuerung.fuss; __tg.kam.gier = Math.atan2(-(x - f.x), -(z - f.z)); }, [x, z]);
  const unten = new Set();
  T.halte = async (...k) => { for (const c of k) if (!unten.has(c)) { unten.add(c); await p.keyboard.down(c); } };
  T.los = async (...k) => { for (const c of k.length ? k : [...unten]) if (unten.delete(c)) await p.keyboard.up(c); };
  // Mit W zum Ziel laufen, dabei immer dorthin schauen. sprung(z), doppel(z): wann gesprungen wird; bis(z): fertig. Gibt { ok, z, wind, wand, gleiten }.
  // weiter: Tasten gedrückt lassen, wenn der nächste Abschnitt in der Luft anschließt (Umschalt neu drücken wäre ein Luft-Dash)
  T.gehe = async (x, z, { rennen = true, sprung = null, doppel = null, bis, takte = 400, halten = 14, nach = null, weiter = false } = {}) => {
    await T.halte('KeyW'); if (rennen) await T.halte('ShiftLeft'); else await T.los('ShiftLeft');
    let s = 0, d = 0, leer = 0; const war = { wind: 0, wand: 0, gleiten: 0 };
    for (let i = 0; i < takte; i++) {
      await T.schau(x, z); await bilder(2); const a = await T.stand(); if (process.env.SPUR && i % 4 === 0) console.log(a.x.toFixed(1), a.y.toFixed(1), a.z.toFixed(1), 'v', a.v.toFixed(1), 'vy', a.vy.toFixed(1), a.boden ? 'B' : '', a.wind ? 'W' : '', a.wand ? 'L' : '', a.gleiten ? 'S' : '');
      for (const k in war) if (a[k]) war[k]++;
      if (leer && --leer === 0) await T.los('Space');
      if (sprung && !s && a.boden && sprung(a)) { s = 1; leer = halten; await T.halte('Space'); }
      else if (doppel && (s || !sprung) && !d && !leer && !a.boden && doppel(a)) { d = 1; leer = halten; await T.halte('Space'); }
      if (nach) await nach(a);
      if (bis(a)) { if (!weiter) await T.los(); await bilder(1); return { ok: true, z: await T.stand(), ...war }; }
      if (a.sturz) break;
    }
    const e = await T.stand(); await T.los(); await bilder(e.sturz ? 150 : 1); return { ok: false, z: e, ...war };   // nach einem Sturz erst das Zurücksetzen abwarten
  };
  T.ankerBei = (x, y, z) => p.evaluate(([x, y, z]) => __tg.anker.findIndex(a => Math.hypot(a.x - x, a.y - y, a.z - z) < 0.1), [x, y, z]);
  // In der Luft zu Anker i zielen und einhaken, bis los(z) halten
  T.schwinge = async (i, los) => {
    let dran = false;
    for (let k = 0; k < 40 && !dran; k++) {
      await p.evaluate(i => { const a = __tg.haken.anker[i], k = __tg.kam.k.position, dx = a.x - k.x, dy = a.y - k.y, dz = a.z - k.z; __tg.kam.gier = Math.atan2(-dx, -dz); __tg.kam.nick = Math.max(-1.2, Math.min(0.8, Math.atan2(dy, Math.hypot(dx, dz)) - 0.05)); }, i);
      await bilder(2); if (await p.evaluate(i => __tg.haken.ziel === __tg.haken.anker[i], i)) { await T.halte('KeyE'); await bilder(2); dran = (await T.stand()).haken; }
    }
    for (let k = 0; k < 120 && dran; k++) { await bilder(2); const a = await T.stand(); if (process.env.SPUR && k % 4 === 0) console.log('seil', a.x.toFixed(1), a.y.toFixed(1), a.z.toFixed(1), a.v.toFixed(1)); if (los(a)) break; }
    await T.los('KeyE'); return dran;
  };
  return T;
}
