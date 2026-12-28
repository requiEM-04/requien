// Spieltest für REQUIEN: Versionen, Menü, Einstellungen, Laufen, Seile, alle Etappen, Niederlage, Finger und Controller.
// Die Teile hängen nicht voneinander ab und laufen gleichzeitig (je ein eigener Prozess); --nur lauf,seile wählt einzelne aus.
// Ohne Server: Playwright liefert die Dateien direkt aus dem Repo. SwiftShader und ?webgl (Headless-WebGPU bricht ab).
// Aufruf im Repo-Ordner: node werkzeuge/test/spieltest.mjs [--nur menue,lauf,seile,siedlung,novize,buesser,kantorin,kuester,omen,niederlage,touch,daumen,pad,stadt,zwei,prior,naht,zehnt,amme,aeterna,wieder,bruder,fressen] [--bilder ordner]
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
const TEILE = ['menue', 'lauf', 'seile', 'siedlung', 'novize', 'buesser', 'kantorin', 'kuester', 'omen', 'niederlage', 'touch', 'daumen', 'pad', 'stadt', 'zwei', 'prior', 'naht', 'zehnt', 'amme', 'aeterna', 'wieder', 'bruder', 'fressen'];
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

// ---------- Versionen: jeder Modul-Import trägt dieselbe ?v=, nur requien.-Schlüssel ----------
const VERSION = 'r0.7';
if (TEIL === 'menue') {
  const dateien = ['index.html', ...readdirSync(join(W, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)], falsch = [];
  for (const f of dateien) {
    const s = readFileSync(join(W, f), 'utf8');
    for (const m of s.matchAll(/['"`](\.{1,2}\/[^'"`]*?\.(?:js|css))(\?v=[^'"`]*)?['"`]/g)) if (!m[1].includes('vendor/') && m[2] !== '?v=' + VERSION) falsch.push(f + ': ' + m[0]);
    if (/(ashveil|vaultline)\./i.test(s)) falsch.push(f + ': alter Name');
    if (/(?:src|href)="\/|https:\/\/requiem/.test(s)) falsch.push(f + ': fester Pfad');
  }
  pruef(!falsch.length, 'Alle Importe mit ?v=' + VERSION + ', Pfade relativ, kein alter Name' + (falsch.length ? '\n     ' + falsch.join('\n     ') : ''));
  pruef(JSON.parse(readFileSync(join(W, 'version.json'), 'utf8')).version === VERSION && readFileSync(join(W, 'index.html'), 'utf8').includes('REQUIEN · ' + VERSION), 'version.json und Fußzeile passen');
  { let m = {}; try { m = JSON.parse(readFileSync(join(W, 'manifest.webmanifest'), 'utf8')); } catch (e) { /* leer oder kaputt */ } pruef(m.display === 'fullscreen' && m.icons?.every(i => existsSync(join(W, i.src))), 'Home-Bildschirm: Manifest gültig, Zeichen da'); }
}

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await b.newContext(['touch', 'daumen', 'pad', 'stadt', 'zwei', 'prior', 'naht', 'zehnt', 'amme', 'aeterna', 'wieder', 'bruder'].includes(TEIL) ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
await ctx.route('http://requien.test/**', r => {
  const u = new URL(r.request().url());
  let f = join(W, decodeURIComponent(u.pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) return r.fulfill({ status: 404, body: 'fehlt' });
  r.fulfill({ status: 200, contentType: TYPEN[extname(f)] || 'application/octet-stream', body: readFileSync(f) });
});
await ctx.route(/^https?:\/\/(?!requien\.test)/, r => r.abort());
const fehler = [];
const p = await ctx.newPage();
p.on('pageerror', e => fehler.push(e.message));
p.on('console', m => { if (m.type() === 'error') fehler.push(m.text().slice(0, 200)); });

// Spiel laden (etappe 0 bis 3), Zeit von Hand weiterstellen; vorspann = Szene am Anfang stehen lassen
const laden = async (etappe, { vorspann = false } = {}) => {
  await p.goto('http://requien.test/?ohnefang&webgl&etappe=' + etappe);
  await p.waitForFunction(() => window.__tg && document.querySelector('#laden').hidden, null, { timeout: 120000 });
  await p.evaluate(v => { __tg.festDt = 1 / 60; __tg.schritte = 0; if (!v) __tg.kampf.gesehenVorspann = true; __tg.eingabe.fangen(); }, vorspann);
  await bilder(3); await p.evaluate(() => { __tg.ohneBild = true; });   // drei Bilder wirklich zeichnen, danach nur rechnen (viel schneller)
};
// Zählt, was nach dem Laden noch übersetzt oder in großen Stücken hochgeladen wird: das ruckt am Handy
const nachladen = () => p.addInitScript(() => { const z = window.__neu = { shader: 0, netze: 0 }, P = WebGL2RenderingContext.prototype, l = P.linkProgram, d = P.bufferData;
    P.linkProgram = function (...a) { z.shader++; return l.apply(this, a); }; P.bufferData = function (...a) { if ((typeof a[1] === 'number' ? a[1] : a[1]?.byteLength || 0) > 20000) z.netze++; return d.apply(this, a); }; });
const foto = async name => { if (!BILDER) return; await p.evaluate(() => { __tg.ohneBild = false; }); await bilder(1); await p.screenshot({ path: join(BILDER, name + '.png') }); await p.evaluate(() => { __tg.ohneBild = true; }); };
const bilder = n => p.evaluate(n => new Promise(r => { __tg.schritte = n; const t = () => __tg.schritte > 0 ? requestAnimationFrame(t) : r(); t(); }), n);
const zustand = () => p.evaluate(() => { const s = __tg.steuerung, h = __tg.haken; return { x: s.fuss.x, y: s.fuss.y, z: s.fuss.z, v: Math.hypot(s.v.x, s.v.z), v3: Math.hypot(s.v.x, s.vy, s.v.z), boden: s.amBoden, ereignis: s.ereignis, slide: !!s.slide, dash: !!s.luftDash, seile: h.seiten.filter(q => q.dran).length, gas: h.gas, gasAn: !!h.gasAn, etappe: __tg.kampf.etappe, phase: __tg.kampf.phase, herzen: __tg.kampf.herzen }; });
const setze = (x, y, z, gier, nick = -0.1) => p.evaluate(([x, y, z, g, n]) => { const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(x, y, z), g + Math.PI); __tg.kam.gier = g; __tg.kam.nick = n; }, [x, y, z, gier, nick]);
const text = s => p.evaluate(s => document.querySelector(s)?.textContent || '', s);

// Einfacher Spieler: zielt ungenau, wirft Seile in unregelmäßigem Takt, fliegt an, schlägt zu und zieht wieder weg.
// Läuft in der Seite, bis die nächste Etappe beginnt oder das Ende kommt. Fester Zufall, damit jeder Lauf gleich ist
const spieler = (n, saat = 1) => p.evaluate(([n, saat]) => new Promise(fertig => {
  let a = saat * 7919; Math.random = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  const g = __tg, K = g.kampf, S = g.steuerung, e = g.eingabe, von = K.etappe, B = { modus: 'weg', t: 60, fx: 0, fy: 0, seil: 0 }, Q = { treffer: 0, abprall: 0, verletzt: 0, angriffe: 0, tempo: 0, n: 0, boden: 0, i: 0 };
  const an = c => { if (!e.unten.has(c)) { e.unten.add(c); e.gedrueckt.add(c); } }, aus = c => { if (e.unten.delete(c)) e.losgelassen.add(c); };
  const huelle = (o, k, f) => { const w = o[k].bind(o); o[k] = (...x) => { const r = w(...x); f(r); return r; }; };
  huelle(K, 'verletzen', r => { if (r) Q.verletzt++; }); for (const G of Object.values(K.riesen)) { huelle(G, 'treffer', r => { if (r === 'abprall') Q.abprall++; else Q.treffer++; }); huelle(G, 'beginnen', () => Q.angriffe++); }
  let i = 0; const t = () => {
    if (g.schritte > 0) return requestAnimationFrame(t);
    if (i++ >= n || K.etappe !== von || K.phase === 'ende') { for (const c of [...e.unten]) aus(c); Q.i = i; Q.tempo /= Q.n; Q.boden /= Q.n; return fertig(Q); }
    if (K.regie) { if (K.regie.t > 1) e.gedrueckt.add('Space'); } else if (K.griffT) { if (i % 14 === 0) e.gedrueckt.add('Hieb'); } else if (K.phase !== 'verloren') {
      an('KeyW'); B.t--; Q.n++; Q.tempo += Math.hypot(S.v.x, S.vy, S.v.z); if (S.amBoden) Q.boden++;
      if (i % 25 === 0) { B.fx = (Math.random() - 0.5) * 0.25; B.fy = (Math.random() - 0.5) * 0.18; }
      const G = K.G, w = K.wohin, u = K.E.uebung ? K.uebung.find(u => u.zustand === 'an') : null, h = 10 + 18 * G.mass; let z;
      if (w) z = u ? u.p : { x: w.x, y: Math.max(w.y, 14), z: w.z };
      else {
        if (B.t <= 0) { B.modus = B.modus === 'weg' ? 'an' : 'weg'; B.t = B.modus === 'weg' ? 70 + Math.random() * 60 : 150 + Math.random() * 120; }
        const auf = G.schwachstellen.map(q => G.zone(q)).find(q => q.zustand === 'an');
        z = B.modus === 'weg' && !(G.gelenke && auf) ? { x: S.fuss.x * 1.6 - G.p.x * 0.6 + (S.fuss.z - G.p.z) * 0.8, y: h, z: S.fuss.z * 1.6 - G.p.z * 0.6 - (S.fuss.x - G.p.x) * 0.8 } : auf ? auf.p : { x: G.p.x + 10, y: h, z: G.p.z + 14 };
      }
      const k = g.kam.k.position, dx = z.x - k.x, dz = z.z - k.z, zw = Math.atan2(-dx, -dz) + B.fx - g.kam.gier, zn = Math.max(-0.9, Math.min(0.9, Math.atan2(z.y - k.y, Math.hypot(dx, dz)) + 0.1)) + B.fy - g.kam.nick;
      g.kam.gier += Math.max(-0.07, Math.min(0.07, Math.atan2(Math.sin(zw), Math.cos(zw)) * 0.12)); g.kam.nick += Math.max(-0.05, Math.min(0.05, zn * 0.12));
      if (--B.seil <= 0) { B.halt = !B.halt; B.seil = B.halt ? 35 + Math.random() * 45 : 8 + Math.random() * 20; B.nur = Math.random(); }
      if (B.halt && B.nur < 0.7) an('Maus0'); else aus('Maus0'); if (B.halt && B.nur > 0.3) an('Maus2'); else aus('Maus2');
      if (S.amBoden && i % 30 === 0) an('Space'); else if (i % 30 === 14) aus('Space');
      if (K.ziel && !K.hieb && K.hiebKalt <= 0) { if (++B.w > 14) { e.gedrueckt.add('Hieb'); B.w = 0; if (B.modus === 'an') B.t = 0; } } else B.w = 0;
    }
    g.schritte = 1; requestAnimationFrame(t);
  }; t();
}), [n, saat]);
const bericht = q => `${(q.i / 60).toFixed(0)} s, ${q.treffer} Treffer, ${q.angriffe} Angriffe, ${q.verletzt}-mal verletzt, im Schnitt ${q.tempo.toFixed(0)} m/s, ${(q.boden * 100).toFixed(0)} % am Boden`;

// ---------- Bildtakt: Auflösung pendelt nicht, einzelne Haker und der Stromsparmodus ändern nichts ----------
if (TEIL === 'menue') {
  const { Bildtakt } = await import('../../js/bildtakt.js');
  const lauf = (abschnitte, handy = true) => { const t = new Bildtakt({ handy }); let skala = 1, n = 0, leicht = false; for (const [s, fps, o = {}] of abschnitte) for (let z = 0, i = 0; z < s; i++) { const dt = o.haker && i % 40 === 0 ? 0.12 : 1 / fps; z += dt; const e = t.bild(dt, { spielt: true, skala, ...o }); if (e?.skala) { skala = e.skala; n++; } if (e?.leicht) leicht = true; } return { skala, n, leicht }; };
  const pause = { spielt: false }, a = lauf([[2, 60, pause], [60, 60, { haker: true }]]), b2 = lauf([[2, 30, pause], [60, 30, { stufeFrei: true }]]), c = lauf([[2, 60, pause], [12, 33], [40, 60], [3, 60, { steht: true }]]), d = lauf([[2, 60, pause], [12, 24, { stufeFrei: true }]]);
  pruef(a.n === 0 && b2.n === 0 && !b2.leicht, 'Bildtakt: einzelne Haker und fest 30 Bilder/s im Stromsparmodus ändern nichts');
  pruef(c.n > 0 && c.n <= 4 && c.skala < 1 && d.leicht, 'Bildtakt: dauerhaft langsam wird kleiner, ohne zu pendeln (' + c.n + ' Änderungen in 1 min), sehr langsam geht auf „leicht“');
}

// ---------- Hauptmenü, Einstellungen, Spielstand ----------
if (TEIL === 'menue') {
  await p.goto('http://requien.test/?webgl'); await p.waitForSelector('body.menue-da #hauptmenue:not([hidden])');
  pruef(await p.title() === 'REQUIEN: Cut the Saints' && await p.isVisible('.punkt.haupt') && await p.isHidden('[data-tafel-auf=kapitel]') && (await text('.punkt.haupt em')) === 'Spielen', 'Erster Besuch: Titel, „Spielen“, keine Kapitel');
  await p.click('[data-tafel-auf=einstellungen]'); pruef(await p.isVisible('#hauptmenue [data-tafel=einstellungen]'), 'Einstellungen öffnen');
  await p.click('#hauptmenue [data-wahl="grafik"] [data-wert="leicht"]'); await p.click('#hauptmenue [data-wahl="blitze"] [data-wert="gedaempft"]'); await p.click('#hauptmenue [data-wahl="wackeln"] [data-wert="halb"]'); await p.click('#hauptmenue [data-ton-aus]');
  const ls = await p.evaluate(() => ({ ...localStorage }));
  pruef(ls['requien.grafik'] === 'leicht' && ls['requien.blitze'] === 'gedaempft' && ls['requien.wackeln'] === 'halb' && ls['requien.toene'] === 'aus' && Object.keys(ls).every(k => k.startsWith('requien.')), 'Einstellungen gemerkt, nur Schlüssel mit requien.');
  pruef(await p.evaluate(() => getComputedStyle(document.querySelector('#hauptmenue h1')).userSelect) === 'none', 'Text nicht markierbar');
  await p.keyboard.press('Escape'); pruef(await p.isHidden('#hauptmenue [data-tafel=einstellungen]') && await p.isVisible('nav.menue'), 'Esc schließt die Einstellungen');
  await p.click('[data-tafel-auf=steuerung]'); pruef(await p.isVisible('#hauptmenue .liste.nur-maus') && await p.isHidden('#hauptmenue .liste.nur-touch'), 'Steuerung zeigt Maus und Tastatur'); await p.click('[data-tafel=steuerung] .zurueck');
  await p.evaluate(() => { localStorage.setItem('requien.stand', '6'); localStorage.setItem('requien.omen', '83.4'); }); await p.reload(); await p.waitForSelector('body.menue-da');
  pruef((await text('.punkt.haupt')).includes('Weiterspielen') && (await text('.punkt.haupt')).includes('Immerruh'), 'Nach Omen geht es in der Stadt weiter');
  await p.click('[data-tafel-auf=kapitel]'); pruef(await p.locator('[data-kapitel] button').count() === 7 && (await text('[data-kapitel] button:nth-child(6)')).includes('Omen'), 'Kapitel: alles Erreichte lässt sich noch einmal spielen'); await p.click('[data-tafel=kapitel] .zurueck');
  await p.evaluate(() => localStorage.setItem('requien.stand', '1')); await p.reload(); await p.waitForSelector('body.menue-da');
  pruef((await text('.punkt.haupt')).includes('Weiterspielen') && (await text('.punkt.haupt')).includes('Der Novize') && await p.isVisible('[data-tafel-auf=kapitel]'), 'Mit Spielstand: Weiterspielen beim Novizen, Kapitel');
  // Vom Menü bis ins Spiel, Pause und zurück ins Menü
  await p.click('.punkt.haupt'); await p.waitForSelector('#pause:not([hidden])', { timeout: 150000 });
  pruef((await text('#pauseTitel')) === 'Der Novize' && (await text('#los em')) === 'Los', 'Geladen: Auftrag und „Los“');
  await p.click('#los'); await p.waitForTimeout(600); pruef(await p.isHidden('#pause') && await p.evaluate(() => document.body.classList.contains('gefangen')), '„Los“ startet das Spiel');
  await p.evaluate(() => document.exitPointerLock()); await p.waitForSelector('#pause:not([hidden])'); pruef((await text('#los em')) === 'Weiter' && (await text('#pauseArt')) === 'Pause', 'Maus frei: Pause');
  await Promise.all([p.waitForNavigation(), p.click('#zumMenue')]); await p.waitForSelector('body.menue-da'); pruef(await p.isVisible('.punkt.haupt'), 'Zurück ins Hauptmenü');
}

// ---------- Laufen, Springen, Slide, Dash auf der großen Lichtung ----------
if (TEIL === 'lauf') {
  await laden(5); await p.evaluate(() => { __tg.kampf.phase = 'pruefung'; });
  await setze(-20, 0.1, 16, -Math.PI / 2 - 0.4); await bilder(20);
  await p.keyboard.down('KeyW'); await bilder(50); const z1 = await zustand(); pruef(z1.v > 6.1 && z1.v < 6.9, 'Laufen ' + z1.v.toFixed(1) + ' m/s');
  await setze(-20, 0.1, 16, -Math.PI / 2 - 0.4); await p.keyboard.down('ShiftLeft'); await bilder(60); const z2 = await zustand(); pruef(z2.v > 12.1 && z2.v < 12.9, 'Rennen ' + z2.v.toFixed(1) + ' m/s');
  await p.keyboard.press('KeyC'); await bilder(4); pruef((await zustand()).slide, 'Slide aus dem Rennen'); await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await bilder(60);
  await setze(-20, 0.1, 16, 0); await bilder(20); const y0 = (await zustand()).y; let hoch = 0; await p.keyboard.down('Space'); await bilder(3); await p.keyboard.up('Space'); for (let i = 0; i < 40; i++) { await bilder(1); hoch = Math.max(hoch, (await zustand()).y - y0); }
  pruef(hoch > 1.2 && hoch < 3.4, 'Sprung ' + hoch.toFixed(1) + ' m'); await bilder(60); pruef((await zustand()).boden, 'Wieder am Boden');
}

// ---------- Zwei Seile, Gas, Stoß ----------
if (TEIL === 'seile') {
  await laden(1); await p.evaluate(() => { __tg.kampf.phase = 'pruefung'; }); await setze(0, 42.2, 96, 0, 0.12); await bilder(20);
  await p.keyboard.down('KeyW'); await bilder(20); await p.mouse.move(640, 360);
  let z = await zustand(), v = 0; await p.evaluate(() => { for (const c of ['Maus0']) { __tg.eingabe.unten.add(c); __tg.eingabe.gedrueckt.add(c); } }); await bilder(4); z = await zustand(); pruef(z.seile === 1 && await p.evaluate(() => !!__tg.haken.seiten[0].dran), 'Linksklick wirft das linke Seil');
  await p.evaluate(() => { __tg.eingabe.unten.add('Maus2'); __tg.eingabe.gedrueckt.add('Maus2'); }); await bilder(4); z = await zustand(); pruef(z.seile === 2, 'Rechtsklick wirft das rechte dazu');
  for (let i = 0; i < 20; i++) { await bilder(3); v = Math.max(v, (await zustand()).v3); } await foto('seile'); pruef(v > 12 && v < 27, 'Beide Seile ziehen in 1 s sanft auf ' + v.toFixed(0) + ' m/s');
  await p.evaluate(() => { for (const c of ['Maus0', 'Maus2']) { __tg.eingabe.unten.delete(c); __tg.eingabe.losgelassen.add(c); } }); await bilder(3); z = await zustand(); pruef(z.seile === 0 && z.v3 > 10, 'Loslassen nimmt den Schwung mit (' + z.v3.toFixed(0) + ' m/s)');
  const g0 = z.gas; await p.keyboard.down('Space'); await bilder(20); z = await zustand(); pruef(z.gasAn && z.gas < g0, 'Leertaste gehalten: Gas'); await p.keyboard.up('Space'); await p.keyboard.up('KeyW');
}

// ---------- Die Etappen, jede bis zur nächsten durchgespielt ----------
if (TEIL === 'siedlung') {
  await laden(0, { vorspann: true }); await bilder(60); pruef(await p.evaluate(() => !!__tg.kampf.regie) && (await text('#kampf .satz')).includes('Nimmerhain'), 'Vorspann läuft mit Untertiteln'); await foto('vorspann');
  await p.keyboard.press('Space'); await bilder(3); pruef(await p.evaluate(() => !__tg.kampf.regie), 'Vorspann lässt sich überspringen');
  const q = await spieler(2700, 2), z = await zustand(); pruef(z.etappe === 1, 'Zum Ausguck geschwungen (' + (q.i / 60).toFixed(0) + ' s)');
  pruef(await p.evaluate(() => localStorage.getItem('requien.stand')) === '1', 'Spielstand gemerkt');
}
for (const [teil, nr, name] of [['novize', 1, 'Der Novize'], ['buesser', 2, 'Der Büßer'], ['kantorin', 3, 'Die Kantorin'] /* wartet auf ihr Lied, dauert länger */, ['kuester', 4, 'Der Küster'] /* hoch oben, braucht mehrere Anflüge */]) if (TEIL === teil) {
  await laden(nr); const q = await spieler(['kantorin', 'kuester'].includes(teil) ? 5700 : 4500, 1), z = await zustand(); pruef(z.etappe === nr + 1 && z.herzen === 4, name + ' erlöst, nächste Etappe mit vollen Herzen: ' + bericht(q)); pruef(q.tempo > 12, 'Im Fluss geblieben');
}
if (TEIL === 'omen') {
  await laden(5); const q = await spieler(4200, 3), z = await zustand(); pruef(z.phase === 'ende', 'Omen erlöst: ' + bericht(q)); await bilder(30); await foto('ende');
  pruef(await p.isVisible('#kampf .ende [data-e=noch]') && await p.evaluate(() => localStorage.getItem('requien.stand') === '6' && +localStorage.getItem('requien.omen') > 0) && (await text('#kampf .ende [data-e=weiter]')).includes('Immerruh'), 'Schlusstafel, Stand, Bestzeit, weiter in die Stadt');
  pruef(await p.isHidden('#pause') && await p.evaluate(() => !document.body.classList.contains('gefangen')), 'Maus frei, keine Pause darüber'); await p.click('#kampf .ende [data-e=noch]'); await bilder(5); const n = await zustand(); pruef(n.phase !== 'ende' && n.herzen === 4 && await p.isHidden('#kampf .ende'), '„Noch einmal“ beginnt den Kampf neu');
}
if (TEIL === 'niederlage') {
  await laden(5); await setze(0, 0.1, 44, 0); await bilder(30); pruef((await zustand()).phase === 'auftritt', 'Omen erwacht mit Auftritt'); await p.keyboard.press('Space'); await bilder(60); await p.keyboard.press('Space'); await bilder(5);
  pruef((await zustand()).phase === 'kampf', 'Auftritt übersprungen, Kampf läuft'); let h = 4, still = 0; for (; still < 60 && h > 0; still++) { await bilder(60); const z = await zustand(); h = z.herzen; if (z.phase === 'verloren') break; }
  pruef(h < 4, 'Wer am Boden stehen bleibt, wird getroffen (nach ' + still + ' s noch ' + h + ' Herzen)');
  await p.evaluate(() => { const K = __tg.kampf; K.schonT = 0; K.griffT = 0; K.herzen = 1; K.verletzen({ x: 0, y: 1, z: 1 }, 10); }); pruef((await zustand()).phase === 'verloren', 'Letztes Herz: verloren');
  await bilder(260); const z = await zustand(); pruef(z.phase === 'weg' && z.herzen === 4 && z.y > 20, 'Zurück am Ausguck mit vollen Herzen');
}

// ---------- Finger: echte Mehrfach-Berührung ----------
if (TEIL === 'touch') {
  const cdp = await ctx.newCDPSession(p), finger = new Map();
// beim Aufsetzen und Ziehen alle Finger nennen, beim Loslassen nur den einen
  const senden = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...finger].map(([id, q]) => ({ id, ...q })) });
  const runter = async (id, x, y) => { finger.set(id, { x, y }); await senden('touchStart'); };
  const zieh = async (id, x, y) => { finger.set(id, { x, y }); await senden('touchMove'); };
  const hoch = async id => { const q = finger.get(id); finger.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, ...q }] }); };
  const mitte = k => p.evaluate(k => { const r = document.querySelector('#touch .k-' + k).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k);
  const raus = sel => p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent && (r => r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)(e.getBoundingClientRect())).map(e => e.textContent.trim()), sel);
  await p.addInitScript(() => { if (localStorage.getItem('requien.stand') == null) localStorage.setItem('requien.stand', '2'); });
  await p.goto('http://requien.test/?ruhig'); await p.waitForSelector('body.menue-da #hauptmenue:not([hidden])'); await p.waitForTimeout(900);
  pruef(!(await raus('#hauptmenue .punkt, #hauptmenue h1')).length, 'Hauptmenü mit allen fünf Punkten passt quer aufs Handy'); if (BILDER) await p.screenshot({ path: join(BILDER, 't_menue.png') });
  await p.tap('[data-tafel-auf=einstellungen]'); pruef(await p.isVisible('[data-wahl="folgt"]') && !(await p.innerText('#hauptmenue [data-tafel=einstellungen]')).toUpperCase().includes('MAUS'), 'Einstellungen: „Kamera folgt“ da, keine Maus');

  // Nach dem Laden darf nichts mehr übersetzt oder in großen Stücken hochgeladen werden, das ruckt am Handy
  await nachladen();
  await laden(5);
  await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; });
  for (const [x, y, z] of [[0, 42.2, 98], [3, 42.2, 193], [89, 36.2, 85], [0, 20, 44]]) { await setze(x, y, z, 0); await bilder(2); await p.evaluate(() => { __tg.kam.gier += Math.PI; }); await bilder(2); }
  await p.evaluate(() => { const K = __tg.kampf; K.regie && K.szeneAus(); K.haken.alleLoesen(); }); await bilder(3);
  await p.evaluate(() => { const K = __tg.kampf, G = K.riesen.omen; K.verletzen({ x: 0, y: 1, z: 1 }, 10); K.schockwelle(G.p.clone(), 20); K.splittern(G.zone('Nacken').p.clone(), G.p.clone().set(0, 0, -1), 1); K.G = G; K.aufreissen(G.zone('Nacken'), G.zone('Nacken').p.clone(), G.p.clone().set(0, 0, -1), 1, 'kerbe'); const q = K.fressen.beginnen(G, G.mahlzeiten[0].c, null, 1), o = q.opfer[0]; K.fressen.schau = { G, q }; K.fressen.schritt(q, o.greift + 0.01); K.fressen.schritt(q, o.biss + 0.01); if (o.b) o.b.halb = 2; K.anzeige.spritzen(1); K.gasRing(__tg.steuerung.fuss, G.p.clone().set(0, 0, -1)); G.zone('Knie_L').setzen('zerschlagen'); }); await bilder(4);
  const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Siedlung, Omen, Treffer, Druckwelle: nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');

  await laden(1); await p.evaluate(() => { __tg.kampf.phase = 'pruefung'; }); await setze(0, 42.2, 97, 0, 0); await bilder(20);
  pruef(await p.isVisible('#touch .k-seil') && await p.isHidden('#touch .k-seilL') && await p.isHidden('#pause'), 'Stick, ein großer Seil-Knopf, Klingen und Gas da'); await foto('t_spiel');
  const M = {}; for (const k of ['seil', 'hieb', 'sprung', 'blick']) M[k] = await mitte(k); pruef(Object.values(M).every(([x, y]) => x > 0 && y > 0 && x < 844 && y < 390) && !(await raus('#touch .knopf')).length, 'Alle Knöpfe im Bild');
  const kurs = () => p.evaluate(() => Math.atan2(__tg.steuerung.v.x, __tg.steuerung.v.z)), dreh = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 57.3;
  await runter(1, 150, 260); await zieh(1, 150, 205); await bilder(12); await runter(2, ...M.seil); await bilder(4); pruef((await zustand()).seile === 2, 'Ein Daumen auf „Seil“ wirft beide Seile');
  await bilder(26); const z1 = await zustand(); await bilder(60); const z2 = await zustand(); pruef(z1.v3 < 19 && z2.v3 > 17 && z2.v3 < 31 && !z2.gasAn, 'Beschleunigt sanft: nach 0,5 s ' + z1.v3.toFixed(0) + ' m/s, nach 1,5 s ' + z2.v3.toFixed(0) + ' m/s, kein Gas von selbst'); await foto('t_flug');
  const w0 = await kurs(), g0 = await p.evaluate(() => __tg.kam.gier); await zieh(1, 210, 215); await bilder(60); const w1 = await kurs(), g1 = await p.evaluate(() => __tg.kam.gier); pruef(dreh(w0, w1) > 60 && dreh(g0, g1) > 40, 'Stick zur Seite: Flug dreht in 1 s um ' + dreh(w0, w1).toFixed(0) + '°, der Blick um ' + dreh(g0, g1).toFixed(0) + '°');
  await zieh(1, 150, 205); await bilder(5); const g2 = await p.evaluate(() => __tg.kam.gier); for (let i = 1; i <= 12; i++) { await zieh(2, M.seil[0] - i * 4, M.seil[1] + i * 0.5); await bilder(1); } pruef(Math.abs(await p.evaluate(() => __tg.kam.gier) - g2) > 0.05, 'Der Daumen auf dem Seil lenkt beim Ziehen die Kamera');
  await zieh(2, ...M.seil); await zieh(2, ...M.hieb); await bilder(2); pruef((await zustand()).seile === 0 && await p.evaluate(() => __tg.kampf.hiebKalt > 0 || __tg.kampf.wunschT > 0), 'Auf die Klingen gewischt: Seile los, geschlagen'); await hoch(2);
  await p.evaluate(async v => { (await import('./js/geraet.js?v=' + v)).knoepfeSetzen(true); }, VERSION); await bilder(2); pruef(await p.isVisible('#touch .k-seilL') && await p.isVisible('#touch .k-seilR') && await p.isHidden('#touch .k-seil') && !(await raus('#touch .knopf')).length, 'Einstellung „Links und rechts“: zwei Seil-Knöpfe');
  for (const k of ['seilL', 'seilR']) M[k] = await mitte(k); await runter(2, (M.seilL[0] + M.seilR[0]) / 2, M.seilL[1]); await bilder(4); pruef((await zustand()).seile === 2, 'Daumen dazwischen wirft beide'); await hoch(2); await bilder(3);
  await runter(2, ...M.seilL); await bilder(5); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); finger.clear(); await bilder(5);
  pruef(await p.evaluate(() => !__tg.eingabe.unten.size && !__tg.eingabe.achse.y), 'Abgebrochene Berührung lässt alles los');
  await setze(0, 42.2, 98, 0); await bilder(20); await runter(3, ...(await mitte('pause'))); await bilder(2); await hoch(3); await p.waitForSelector('#pause:not([hidden])'); pruef(!(await raus('#pause .punkt')).length && await p.isVisible('#zumStart'), 'Pause passt aufs Handy');
}

// ---------- Ein träger Daumen gegen jedes Requiem ----------
// Der Kampf muss für einen Menschen am Handy zu schaffen sein. Dieser Spieler hat nur Stick, Seil-Knopf und Klingen, sieht alles 0,6 s zu
// spät, ändert den Stick zweimal je Sekunde, zittert beim Zielen und übersieht den grünen Knopf oft. Die Kamera fasst er nie an
const daumen = max => p.evaluate(max => new Promise(async fertig => {
  let a = 7919; Math.random = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  const g = __tg, K = g.kampf, S = g.steuerung, E = g.eingabe, bild = n => new Promise(ok => { g.schritte = n; const w = () => g.schritte > 0 ? requestAnimationFrame(w) : ok(); w(); });
  const Q = { verletzt: 0, tode: 0, drehung: 0 }, wahr = []; let t = 0, stick = [0, 1], stickT = 0, kalt = 0, blickT = 0, herz = K.herzen, war = '', seite = 1, G = K.G, gier = G.gier;
  while (t < max && K.trupp.some(q => q.lebt)) {
    if (G !== K.G) { G = K.G; gier = G.gier; }
    const n = G.zone('Nacken'), x = S.fuss.x - G.p.x, z = S.fuss.z - G.p.z, w = Math.atan2(x, z) - G.gier;
    wahr.push({ d: Math.hypot(x, z), a: Math.atan2(Math.sin(w), Math.cos(w)), auf: n.zustand === 'an' || G.kniet, knie: G.paar.some(q => G.zone(q).zustand === 'an'), marke: K.phase === 'kampf' && !!K.wohin, bereit: !!K.ziel, griff: K.griffT > 0, phase: K.phase });
    const W = wahr[Math.max(0, wahr.length - 9)]; if (wahr.length > 12) wahr.shift(); stickT -= 1 / 15; kalt -= 1 / 15; let hieb = false;
    if (W.griff) { if (kalt <= 0) { hieb = true; kalt = 0.17; } } else {
      if (stickT <= 0) {
        stickT = 0.5; const zittern = (Math.random() - 0.5) * 0.7;
        if (W.phase !== 'kampf') { stick = [zittern, 1]; if ((blickT -= 0.5) <= 0) { blickT = 1.5; g.touch.hinsehen = true; } }
        else if ((W.auf && (Math.abs(W.a) > 1.75 || G.kniet || G.gelenke)) || (!W.auf && (W.knie || W.marke))) stick = [zittern, 1];
        else { if (Math.abs(W.a) > 0.5) seite = W.a > 0 ? 1 : -1; stick = [seite, Math.max(-0.6, Math.min(0.8, (W.d - 26 * G.mass - 8) / 18))]; }
      }
      if (W.bereit && kalt <= 0 && Math.random() < 0.12) { hieb = true; kalt = 0.6; }
    }
    const l = Math.max(1, Math.hypot(...stick)); E.achse.x = stick[0] / l; E.achse.y = stick[1] / l;
    if (hieb) { E.unten.delete('Seil'); E.gedrueckt.add('Hieb'); } else if (!E.unten.has('Seil')) { E.unten.add('Seil'); E.gedrueckt.add('Seil'); }
    if (K.regie && K.regie.t > 1) K.tipp = true;
    await bild(4); t += 1 / 15; Q.drehung = Math.max(Q.drehung, Math.abs(Math.atan2(Math.sin(G.gier - gier), Math.cos(G.gier - gier))) * 57.3 * 15); gier = G.gier;
    if (K.herzen < herz) Q.verletzt++; herz = K.herzen; if (K.phase === 'verloren' && war !== 'verloren') Q.tode++; war = K.phase;
  }
  E.unten.delete('Seil'); E.achse.x = E.achse.y = 0; fertig({ ...Q, sieg: !K.trupp.some(q => q.lebt), t });
}), max);
if (TEIL === 'daumen') {
  for (const [nr, name, zeit] of [[1, 'Novize', 60], [2, 'Büßer', 90], [3, 'Kantorin', 120], [4, 'Küster', 170], [5, 'Omen', 150]]) { await laden(nr); const q = await daumen(zeit); pruef(q.sieg && q.tode < 2, `${name}: vom trägen Daumen erlöst in ${q.t.toFixed(0)} s, ${q.verletzt}-mal verletzt, ${q.tode}-mal verloren, dreht höchstens ${q.drehung.toFixed(0)}° je Sekunde`); }
}

// ---------- Unterwegs: Ziele aufschlagen und landen ----------
// Der Daumen hält den Stick nach vorn und das Seil, schaut alle 1,2 s zur Marke und schlägt, wenn der Knopf grün ist
const unterwegs = () => p.evaluate(() => new Promise(async fertig => {
  let a = 7919; Math.random = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  const g = __tg, K = g.kampf, E = g.eingabe, bild = n => new Promise(ok => { g.schritte = n; const w = () => g.schritte > 0 ? requestAnimationFrame(w) : ok(); w(); }), Q = { t: 0, szenen: 0, auf: 0 }, hier = K.E.id; let kalt = 0, blick = 0, stick = 0, war = false;
  while (Q.t < 120 && K.E.id === hier) {
    Q.t += 1 / 15; kalt -= 1 / 15; if ((blick -= 1 / 15) <= 0) { blick = 1.2; g.touch.hinsehen = true; } if ((stick -= 1 / 15) <= 0) { stick = 0.5; E.achse.x = (Math.random() - 0.5) * 0.7; E.achse.y = 1; }
    if (K.ziel && kalt <= 0 && Math.random() < 0.3) { kalt = 0.6; E.unten.delete('Seil'); E.gedrueckt.add('Hieb'); } else if (!E.unten.has('Seil')) { E.unten.add('Seil'); E.gedrueckt.add('Seil'); }
    if (K.regie && !war) Q.szenen++; war = !!K.regie; Q.auf = Math.max(Q.auf, K.uebung.filter(u => u.zustand !== 'an').length); await bild(4);
  }
  E.unten.delete('Seil'); E.achse.x = E.achse.y = 0; fertig(Q);
}));

// ---------- Stadt: Ankunft, drei Särge, Kanzel ----------
if (TEIL === 'stadt') {
  await nachladen(); await laden('zwei'); await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; });
  for (const [x, y, z] of [[0, 42.2, 95], [142, 42.2, 166], [-106, 20, 100], [0, 30, 40], [60, 50, 40]]) { await setze(x, y, z, 0); await bilder(2); await p.evaluate(() => { __tg.kam.gier += Math.PI; }); await bilder(2); }
  await p.evaluate(() => { const K = __tg.kampf; K.regie && K.szeneAus(); K.haken.alleLoesen(); for (const u of K.uebung) u.setzen('an'); for (const m of K.menschen) m.f.huelle.visible = true; }); await bilder(3);
  await p.evaluate(() => { const K = __tg.kampf, G = K.G; K.verletzen({ x: 0, y: 1, z: 1 }, 10); K.schockwelle(G.p.clone(), 20); K.splittern(G.zone('Nacken').p.clone(), G.p.clone().set(0, 0, -1), 1); K.G = G; K.aufreissen(G.zone('Nacken'), G.zone('Nacken').p.clone(), G.p.clone().set(0, 0, -1), 1, 'kerbe'); const q = K.fressen.beginnen(G, G.mahlzeiten[0].c, null, 1), o = q.opfer[0]; K.fressen.schau = { G, q }; K.fressen.schritt(q, o.greift + 0.01); K.fressen.schritt(q, o.biss + 0.01); if (o.b) o.b.halb = 2; K.anzeige.spritzen(1); }); await bilder(4);
  const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Stadt, Zwillinge, Särge: nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');
  await laden('stadt', { vorspann: true }); await bilder(90); pruef(await p.evaluate(() => !!__tg.kampf.regie ) && (await text('#kampf .satz')).length > 10, 'Ankunft läuft mit Untertiteln'); await foto('ankunft');
  await p.keyboard.press('Space'); await bilder(3); pruef(await p.evaluate(() => !__tg.kampf.regie), 'Ankunft lässt sich überspringen');
  await bilder(30); await p.evaluate(() => { __tg.ohneBild = false; }); await bilder(3); const marke = await p.evaluate(() => { const m = document.querySelector('#kampf .ziel'), r = m.getBoundingClientRect(); return { x: r.left, y: r.top, t: m.textContent.trim() }; }); await p.evaluate(() => { __tg.ohneBild = true; });
  pruef(/\d+ m/.test(marke.t) && marke.x + marke.y > 20, 'Zielmarke steht im Bild und nennt die Entfernung (' + marke.t + ')');
  const q = await unterwegs();
  pruef(q.auf === 3 && await p.evaluate(() => __tg.kampf.E.id === 'zwei'), 'Drei Särge aufgeschlagen, auf der Kanzel gelandet (' + q.t.toFixed(0) + ' s, ' + q.szenen + ' Szenen)');
  pruef(await p.evaluate(() => localStorage.getItem('requien.stand')) === '7', 'Spielstand gemerkt');
}

// ---------- Zwillinge: zwei Requien zugleich ----------
if (TEIL === 'zwei') {
  await laden('zwei'); pruef(await p.evaluate(() => __tg.kampf.trupp.length === 2), 'Zwei Requien im Westhof');
  const q = await daumen(150); pruef(q.sieg && q.tode < 2, `Zwillinge: vom trägen Daumen erlöst in ${q.t.toFixed(0)} s, ${q.verletzt}-mal verletzt, ${q.tode}-mal verloren`);
  await laden('zwei'); const m = await spieler(4500, 1), z = await zustand(); pruef(z.etappe === 8, 'Zwillinge mit zwei einzelnen Seilen (Maus): ' + bericht(m));
}

// ---------- Der Prior: drei Gesichter, Hände über dem Nacken ----------
if (TEIL === 'prior') {
  await nachladen(); await laden('prior'); await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; }); await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; });
  const zeigen = async name => { await p.evaluate(() => { __tg.ohneBild = false; }); await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; }); await foto(name); };
  await p.evaluate(() => { const K = __tg.kampf, G = K.G; K.gesehen = { prior: true }; K.auftritt(); K.verletzenEcht = K.verletzen; K.verletzen = () => false; G.waehlen = () => {}; K.S.lenker = () => 0; }); await bilder(20);
  const lage = () => p.evaluate(() => { const G = __tg.kampf.G; return ['Nacken', 'Maske_L', 'Maske_R'].map(n => G.zone(n).zustand).join(' ') + (G.blind ? ' blind' : ''); }), hieb = n => p.evaluate(n => { const G = __tg.kampf.G; return G.treffer(G.zone(n), 25); }, n);
  pruef(await lage() === 'aus an an', 'Hände über dem Nacken, zwei Masken im Rücken');
  pruef(await hieb('Maske_L') === 'maske', 'Eine Maske bricht'); await bilder(90); await zeigen('prior_maske'); pruef(await lage() === 'an zerschlagen aus', 'Der Nacken liegt frei, die andere Maske dreht er weg');
  pruef(await hieb('Nacken') === 'kerbe', 'Erster Schnitt'); await bilder(300); pruef(await lage() === 'aus zerschlagen an', 'Danach ist er wieder zu');
  pruef(await hieb('Maske_R') === 'blind', 'Zweite Maske: blind'); await bilder(620); pruef(await lage() === 'an zerschlagen zerschlagen blind', 'Blind bleibt der Nacken frei'); await zeigen('prior_blind');
  const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');
  await laden('prior'); const q = await daumen(150); pruef(q.sieg && q.tode < 2, `Prior: vom trägen Daumen erlöst in ${q.t.toFixed(0)} s, ${q.verletzt}-mal verletzt, ${q.tode}-mal verloren, dreht höchstens ${q.drehung.toFixed(0)}° je Sekunde`);
  await bilder(700); pruef(await p.isVisible('#kampf .ende [data-e=noch]') && (await text('#kampf .ende [data-e=weiter]')) === 'Weiter nach Die Naht' && await p.evaluate(() => localStorage.getItem('requien.stand') === '9' && +localStorage.getItem('requien.prior') > 0), 'Schlusstafel, weiter zur Naht, Bestzeit'); await foto('prior_ende');
  await laden('prior'); const m = await spieler(5700, 1); pruef((await zustand()).phase === 'ende', 'Prior mit zwei einzelnen Seilen (Maus): ' + bericht(m));
}

// ---------- Die Naht: Ankunft, drei Käfige, Waage ----------
if (TEIL === 'naht') {
  await nachladen(); await laden('amme'); await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; });
  for (const [x, y, z] of [[3, 42.2, 190], [0, 42.2, -95], [-80, 60, -40], [60, 20, 40], [0, 90, -60]]) { await setze(x, y, z, 0); await bilder(2); await p.evaluate(() => { __tg.kam.gier += Math.PI; }); await bilder(2); }
  await p.evaluate(() => { const K = __tg.kampf; K.regie && K.szeneAus(); K.haken.alleLoesen(); for (const u of K.uebung) u.setzen('an'); for (const m of K.menschen) m.f.huelle.visible = true; for (const g of Object.values(K.riesen)) g.M.gruppe.visible = true; K.angstZiel = 1; K.wandBruch(K.ort.ernte[0].loch, K.ort.ernte[0].gier, 20); }); await bilder(3);
  const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Naht, Käfige, drei Requien: nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');
  await laden('zehnt'); for (const [name, x, y, z, vx, vz] of [['Wand', 16, 60, -100, 0, -40], ['Kamm', 20, 135, -80, 0, -45], ['Felsen', 140, 150, 40, 45, 0], ['Rückweg', 30, 80, 230, 0, 45]]) {
    await setze(x, y, z, 0); for (let i = 0; i < 12; i++) { await p.evaluate(([vx, vz]) => { const S = __tg.steuerung; S.amBoden = false; S.v.set(vx, 0, vz); if (S.vy < 0) S.vy = 0.5; }, [vx, vz]); await bilder(12); }
    const f = await zustand(); pruef(Math.hypot(f.x, f.z - 60) < 230 && f.y > 1, name + ' hält einen auf (' + [f.x, f.y, f.z].map(Math.round).join(', ') + ')'); }
  await laden('naht', { vorspann: true }); await bilder(90); pruef(await p.evaluate(() => !!__tg.kampf.regie) && (await text('#kampf .satz')).length > 10, 'Ankunft läuft mit Untertiteln'); await foto('naht_ankunft');
  await p.keyboard.press('Space'); await bilder(3); pruef(await p.evaluate(() => !__tg.kampf.regie), 'Ankunft lässt sich überspringen');
  const q = await unterwegs(); pruef(q.auf === 3 && await p.evaluate(() => __tg.kampf.E.id === 'zehnt' && localStorage.getItem('requien.stand') === '10'), 'Drei Käfige aufgeschlagen, auf der Waage gelandet (' + q.t.toFixed(0) + ' s, ' + q.szenen + ' Szenen)'); await foto('naht_waage');
}

// ---------- Fütterungszeit: ein Büßer und ein Novize zugleich, danach zeigt sich die Amme ----------
if (TEIL === 'zehnt') {
  await laden('zehnt'); pruef(await p.evaluate(() => { const K = __tg.kampf; return K.trupp.length === 2 && !K.riesen.amme.M.gruppe.visible; }), 'Zwei Requien am Trog, die Amme ist noch nicht zu sehen');
  const q = await daumen(150); pruef(q.sieg && q.tode < 2, `Fütterungszeit: vom trägen Daumen erlöst in ${q.t.toFixed(0)} s, ${q.verletzt}-mal verletzt, ${q.tode}-mal verloren`);
  for (let i = 0; i < 20 && await p.evaluate(() => __tg.kampf.E.id !== 'amme' || !__tg.kampf.regie); i++) await bilder(60); pruef(await p.evaluate(() => __tg.kampf.E.id === 'amme' && !!__tg.kampf.regie && __tg.kampf.riesen.amme.M.gruppe.visible), 'Danach zeigt eine Szene die Amme'); await bilder(300); await foto('amme_liegt');
  await laden('zehnt'); const m = await spieler(4500, 1), z = await zustand(); pruef(z.etappe === 11, 'Fütterungszeit mit zwei einzelnen Seilen (Maus): ' + bericht(m));
}

// ---------- Die Amme: greift in die Wand, Handgelenk, dann der Nacken ----------
if (TEIL === 'amme') {
  await nachladen(); await laden('amme'); await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; }); await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; });
  const zeigen = async name => { await p.evaluate(() => { __tg.ohneBild = false; }); await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; }); await foto(name); };
  await p.evaluate(() => { const K = __tg.kampf, G = K.G; K.gesehen = { amme: true }; K.auftritt(); K.verletzen = () => false; G.waehlen = () => {}; K.S.lenker = () => { K.S.v.set(0, 0, 0); K.S.vy = 0; return 0; }; G.ernteT = 0.1; }); await setze(4, 62, -70, 0); await bilder(20);
  const lage = () => p.evaluate(() => { const G = __tg.kampf.G; return ['Nacken', 'Gelenk_L', 'Gelenk_R'].map(n => G.zone(n).zustand).join(' ') + ' ' + G.kerben; }), hieb = n => p.evaluate(n => { const G = __tg.kampf.G; return G.treffer(G.zone(n), 25); }, n);
  const warte = async (wort, max = 60) => { for (let i = 0; i < max && !(await lage()).includes(wort); i++) await bilder(30); return (await lage()).includes(wort); };
  pruef(await lage() === 'aus aus aus 0', 'Die Haube deckt den Nacken'); pruef(await warte(' an '), 'Sie geht an die Wand und steckt fest'); await zeigen('amme_wand');
  const s = await p.evaluate(() => { const G = __tg.kampf.G, n = G.paar.find(q => G.zone(q).zustand === 'an'), o = G.angriff.o; return { n, weit: G.zone(n).p.distanceTo(o.loch) }; }); pruef(s.weit < 14, 'Das Handgelenk ist am Loch (' + s.weit.toFixed(0) + ' m)');
  pruef(await hieb(s.n) === 'gelenk', 'Handgelenk aufgeschnitten'); pruef(await warte('an ', 6), 'Die Haube reißt auf, der Nacken liegt frei'); await zeigen('amme_offen');
  pruef(await hieb('Nacken') === 'kerbe' && await lage() !== 'an', 'Erster Schnitt'); await bilder(200); pruef(await lage() === 'aus aus aus 1', 'Danach ist sie wieder zu');
  pruef(await warte(' an '), 'Sie greift noch einmal zu'); for (let i = 0; i < 40 && !(await lage()).endsWith(' 0'); i++) await bilder(30); pruef(await lage() === 'aus aus aus 0', 'Wer sie lässt, sieht sie fressen: eine Wunde schließt sich'); await zeigen('amme_frisst');
  const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');
  await laden('amme'); const q = await daumen(200); pruef(q.sieg && q.tode < 2, `Amme: vom trägen Daumen erlöst in ${q.t.toFixed(0)} s, ${q.verletzt}-mal verletzt, ${q.tode}-mal verloren, dreht höchstens ${q.drehung.toFixed(0)}° je Sekunde`);
  await bilder(1400); pruef(await p.isVisible('#kampf .ende [data-e=noch]') && (await text('#kampf .ende [data-e=weiter]')) === 'Weiter nach Aeterna' && await p.evaluate(() => localStorage.getItem('requien.stand') === '12' && +localStorage.getItem('requien.amme') > 0), 'Schlusstafel, weiter nach Aeterna, Bestzeit'); await foto('amme_ende');
  await laden('amme'); const m = await spieler(13000, 1); pruef((await zustand()).phase === 'ende', 'Amme mit zwei einzelnen Seilen (Maus): ' + bericht(m));
}

// ---------- Aeterna: Ankunft im Schacht, drei Adern, je eine Erinnerung, der Altar ----------
if (TEIL === 'aeterna') {
  await nachladen(); await laden('bruder'); await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; });
  await p.evaluate(() => { const K = __tg.kampf, G = K.G; K.regie && K.szeneAus(); K.haken.alleLoesen(); for (const u of K.uebung) u.setzen('an'); for (const g of K.bilder) g.visible = true; for (const g of Object.values(K.riesen)) g.M.gruppe.visible = true; K.endet = 'b'; K.bruderFigur.visible = true; K.teile.fliegt = 'R'; K.teile.p.set(0, 5, 20); G.M.hakenFlug('R', K.teile.p, K.teile.hin.set(0, 0, 1)); G.M.mundAuf(true); G.M.maskeAb(true); });
  for (const [zu, y] of [[true, 42.2], [false, 42.2], [true, 90], [false, 14]]) { await p.evaluate(zu => { __tg.kampf.herzZu = zu; }, zu); await setze(20, y, -60, 0); await bilder(2); await p.evaluate(() => { __tg.kam.gier += Math.PI; }); await bilder(2); }
  await p.evaluate(() => { const K = __tg.kampf; K.teile.platzen(); K.teile.kappen('Strang_L'); K.uebung[0].ader.kappen(0, K.teile.p.clone()); }); await bilder(3);
  const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Schacht, Herz, Hülle, Stränge, drei Requien: nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');
  await laden('wieder'); await p.evaluate(() => { __tg.kampf.E.wach = 0; }); for (const [name, x, y, z, vx, vz] of [['Wand vorn', 0, 60, -80, 0, -45], ['Wand rechts', 70, 30, 0, 45, 0], ['Wand hinten', -20, 110, 60, 0, 45]]) {
    await setze(x, y, z, 0); for (let i = 0; i < 12; i++) { await p.evaluate(([vx, vz]) => { const S = __tg.steuerung; S.amBoden = false; S.v.set(vx, 0, vz); if (S.vy < 0) S.vy = 0.5; }, [vx, vz]); await bilder(12); }
    const f = await zustand(); pruef(Math.hypot(f.x, f.z) < 170 && f.y > -1, name + ' hält einen auf (' + [f.x, f.y, f.z].map(Math.round).join(', ') + ')'); }
  await laden('aeterna', { vorspann: true }); await bilder(90); pruef(await p.evaluate(() => !!__tg.kampf.regie) && (await text('#kampf .satz')).length > 10, 'Ankunft läuft mit Untertiteln'); await foto('aeterna_ankunft');
  await p.keyboard.press('Space'); await bilder(3); pruef(await p.evaluate(() => !__tg.kampf.regie), 'Ankunft lässt sich überspringen');
  const q = await unterwegs(); pruef(q.auf === 3 && await p.evaluate(() => __tg.kampf.E.id === 'wieder' && localStorage.getItem('requien.stand') === '13'), 'Drei Adern gekappt, auf dem Altar gelandet (' + q.t.toFixed(0) + ' s, ' + q.szenen + ' Szenen)'); await foto('aeterna_altar');
}

// ---------- Noch einmal: Omen und der Novize zugleich, danach reißt das Herz auf ----------
if (TEIL === 'wieder') {
  await laden('wieder'); pruef(await p.evaluate(() => { const K = __tg.kampf; return K.trupp.length === 2 && !K.riesen.bruder.M.gruppe.visible; }), 'Omen und der Novize liegen da, der Bruder ist noch nicht zu sehen');
  const q = await daumen(170); pruef(q.sieg && q.tode < 2, `Noch einmal: vom trägen Daumen erlöst in ${q.t.toFixed(0)} s, ${q.verletzt}-mal verletzt, ${q.tode}-mal verloren`);
  for (let i = 0; i < 20 && await p.evaluate(() => __tg.kampf.E.id !== 'bruder' || !__tg.kampf.regie); i++) await bilder(60); pruef(await p.evaluate(() => __tg.kampf.E.id === 'bruder' && !!__tg.kampf.regie), 'Danach reißt das Herz auf'); await bilder(500); await foto('bruder_haengt');
  for (let i = 0; i < 20 && await p.evaluate(() => !!__tg.kampf.regie); i++) await bilder(30); pruef(await p.evaluate(() => { const K = __tg.kampf; return K.G.name === 'bruder' && K.G.M.gruppe.visible && K.G.clip === 'Schlafen' && K.teile.haeute[0].visible && !K.regie; }), 'Er hängt schlafend in seiner Hülle, das Spiel geht weiter');
  await laden('wieder'); const m = await spieler(6500, 1), z = await zustand(); pruef(z.etappe === 14, 'Noch einmal mit zwei einzelnen Seilen (Maus): ' + bericht(m));
}

// ---------- Der Bruder: drei Stränge, vier Schnitte, der zugenähte Mund, die Wahl, zwei Enden ----------
if (TEIL === 'bruder') {
  await nachladen(); await laden('bruder'); await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; }); await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; });
  const zeigen = async name => { await p.evaluate(() => { __tg.ohneBild = false; }); await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; }); await foto(name); };
  await p.evaluate(() => { const K = __tg.kampf, G = K.G; K.gesehen = { bruder: true }; K.auftritt(); K.verletzenEcht = K.verletzen; K.verletzen = () => false; G.waehlenEcht = G.waehlen; G.waehlen = () => {}; K.S.lenker = () => { K.S.v.set(0, 0, 0); K.S.vy = 0; return 0; }; }); await bilder(20);
  const lage = () => p.evaluate(() => { const G = __tg.kampf.G; return ['Nacken', 'Strang_L', 'Strang_M', 'Strang_R'].map(n => G.zone(n).zustand).join(' ') + ' ' + G.kerben; }), hieb = n => p.evaluate(n => { const G = __tg.kampf.G; return G.treffer(G.zone(n), 25); }, n);
  const warte = async (wort, max = 40) => { for (let i = 0; i < max && !(await lage()).startsWith(wort); i++) await bilder(30); return (await lage()).startsWith(wort); };
  pruef(await lage() === 'aus an an an 0', 'Drei Stränge halten ihn, der Nacken ist zu');
  // Er wirft einen Haken: wer stehen bleibt, wird getroffen
  await p.evaluate(() => { const K = __tg.kampf, G = K.G, S = K.S; S.zurueck(S.fuss.clone().set(G.p.x + Math.sin(G.gier) * 52, 0.1, G.p.z + Math.cos(G.gier) * 52), G.gier); }); await bilder(4);
  await p.evaluate(() => { const K = __tg.kampf, G = K.G; window.__getroffen = 0; K.verletzen = () => { __getroffen++; return true; }; G.beginnen('Wurf_R', { art: 'wurf', s: 'R' }); }); let flog = false; for (let i = 0; i < 60; i++) { await bilder(5); flog ||= await p.evaluate(() => __tg.kampf.teile.fliegt === 'R'); }
  pruef(flog && await p.evaluate(() => __getroffen === 1 && !__tg.kampf.teile.fliegt), 'Er wirft einen Haken, trifft einmal und holt ihn wieder ein'); await p.evaluate(() => { __tg.kampf.verletzen = () => false; });
  pruef(await hieb('Strang_L') === 'strang', 'Der erste Strang ist durch'); pruef(await warte('an ') && (await lage()).includes('zerschlagen aus aus'), 'Der Nacken liegt frei, die anderen Stränge zieht er weg'); await zeigen('bruder_strang');
  pruef(await hieb('Nacken') === 'kerbe', 'Erster Schnitt'); pruef(await warte('aus zerschlagen an an 1'), 'Danach ist er wieder zu');
  await hieb('Strang_M'); await warte('an '); await hieb('Nacken'); await warte('aus zerschlagen zerschlagen an 2'); pruef(await hieb('Strang_R') === 'frei', 'Der letzte Strang: er steht frei'); await warte('an '); await hieb('Nacken');
  pruef(await p.evaluate(() => __tg.kampf.G.zugenaeht), 'Sein Mund ist noch zugenäht'); for (let i = 0; i < 20 && await p.evaluate(() => __tg.kampf.G.clip !== 'Naht_auf'); i++) await bilder(20); await bilder(220); await zeigen('bruder_mund');
  pruef((await lage()).startsWith('aus ') && await p.evaluate(() => !__tg.kampf.G.zugenaeht), 'Beim dritten Schnitt reißt er sich den Mund auf'); for (let i = 0; i < 90 && await p.evaluate(() => __tg.kampf.G.angriff?.art !== 'mahl'); i++) await bilder(30);
  pruef(await p.evaluate(() => __tg.kampf.G.angriff?.art === 'mahl') && (await lage()).startsWith('an '), 'Jetzt frisst er auch, und der Nacken liegt frei'); await bilder(200); await zeigen('bruder_frisst');
  const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');
  await laden('bruder'); const q = await daumen(220); pruef(q.sieg && q.tode < 2, `Bruder: vom trägen Daumen erlöst in ${q.t.toFixed(0)} s, ${q.verletzt}-mal verletzt, ${q.tode}-mal verloren, dreht höchstens ${q.drehung.toFixed(0)}° je Sekunde`);
  const wahl = async () => { for (let i = 0; i < 40 && !(await p.evaluate(() => document.querySelector('#kampf .ende').classList.contains('wahl'))); i++) await bilder(60); return await p.isVisible('#kampf .ende [data-e=a]') && await p.isVisible('#kampf .ende [data-e=b]') && await p.isHidden('#kampf .ende [data-e=noch]'); };
  pruef(await wahl(), 'Er kniet, die Maske fällt, das Spiel fragt'); await bilder(600); await p.evaluate(() => { __tg.kampf.tipp = true; }); await bilder(6800); pruef(await wahl() && await p.evaluate(() => !!__tg.kampf.regie), 'Und wartet, so lange man will'); await zeigen('bruder_wahl');
  const ende = async (n, titel) => { await p.click(`#kampf .ende [data-e=${n}]`); await bilder(1200); pruef(await p.isVisible('#kampf .abspann') && await p.evaluate(() => !!__tg.kampf.regie), 'Abspann läuft'); await zeigen('ende_' + n); await bilder(1700); pruef(await p.isVisible('#kampf .ende [data-e=noch]') && await p.isHidden('#kampf .ende [data-e=weiter]') && await p.isHidden('#kampf .ende [data-e=a]') && (await text('#kampf .ende b')) === titel && await p.evaluate(n => localStorage.getItem('requien.stand') === '15' && localStorage.getItem('requien.ende') === n && +localStorage.getItem('requien.bruder') > 0, n), 'Ende: ' + titel); };
  await ende('a', 'Aeterna ist gefallen');
  await p.click('#kampf .ende [data-e=noch]'); await bilder(60); await p.evaluate(() => { __tg.kampf.auftritt(); }); await bilder(20); pruef(await lage() === 'aus an an an 0' && await p.evaluate(() => { const K = __tg.kampf; return !K.endet && !K.heldWeg && K.teile.straenge.every(s => !s.lose) && K.G.zugenaeht; }), 'Noch einmal: alles wieder wie vorher');
  await laden('bruder'); const m = await spieler(11000, 1); pruef(await p.evaluate(() => !__tg.kampf.G.lebt), 'Bruder mit zwei einzelnen Seilen (Maus): ' + bericht(m));
  if (await wahl()) await ende('b', 'Du schlägst jetzt');
}

// ---------- Bewohner: Hunger, Jagd, Mahl, Rettung, Zertreten, die Szene nach dem Erwachen, der Küster ----------
if (TEIL === 'fressen') {
  const los = () => p.evaluate(() => { const K = __tg.kampf; K.gesehen = { [K.E.id]: true }; K.auftritt(); K.verletzen = () => false; K.schonT = 1e9; for (const g of K.trupp) { g.waehlen = () => { g.kalt = 1; }; g.mahlT = 0.5; } });
  const warte = async (f, max = 120) => { for (let i = 0; i < max; i++) { if (await p.evaluate(f)) return true; await bilder(12); } return false; }, leute = () => p.evaluate(() => { const B = __tg.kampf.bewohner; return { hier: B.hier.length, zahl: B.zahl, tot: B.tot, leben: B.leben }; });
  await nachladen(); await laden('schmal'); await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; }); await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; });
  await los(); const a = await leute(); pruef(a.hier === 7 && a.tot === 0, 'Sieben Pilger auf der Lichtung');
  pruef(await warte(() => !!__tg.kampf.G.jagd, 60), 'Der Novize hat Hunger und sucht sich einen aus'); pruef(await warte(() => __tg.kampf.G.angriff?.art === 'mahl'), 'Er geht hin, der Mensch stolpert, die Hand kommt');
  pruef(await warte(() => __tg.kampf.fressen.mahle[0]?.opfer[0].da), 'Gepackt'); const weit = await p.evaluate(() => { const q = __tg.kampf.fressen.mahle[0], o = q.opfer[0]; return o.b.p.distanceTo(q.G.M.punkt(o.knoten, o.b.p.clone())); }); pruef(weit < 2, 'Er steckt wirklich in der Hand (' + weit.toFixed(1) + ' m)');
  await p.evaluate(() => { __tg.ohneBild = false; }); await bilder(1); await p.evaluate(() => { __tg.ohneBild = true; }); pruef(await p.evaluate(() => __tg.kampf.G.zone('Nacken').zustand === 'an'), 'Dabei liegt sein Nacken frei');
  pruef(await warte(() => __tg.kampf.bewohner.tot === 1), 'Gefressen'); await foto('fressen'); pruef(await warte(() => !__tg.kampf.G.angriff), 'Danach geht der Kampf weiter'); const b = await leute(); pruef(b.leben === b.zahl - 1, b.leben + ' von ' + b.zahl + ' leben noch');
  // Rettung: schneiden, solange er noch ganz ist
  await p.evaluate(() => { const K = __tg.kampf; K.herzen = 2; K.G.mahlT = 0; }); pruef(await warte(() => { const o = __tg.kampf.fressen.mahle[0]?.opfer[0]; return o?.da && !o.nr; }, 300), 'Er holt sich den Nächsten');
  await p.evaluate(() => { const G = __tg.kampf.G; G.treffer(G.zone('Nacken'), 30); }); await bilder(3); const c = await p.evaluate(() => { const K = __tg.kampf; return { herzen: K.herzen, frei: K.fressen.frei }; }); await bilder(240); const d = await leute(); pruef(c.herzen === 3 && c.frei && d.tot === b.tot, 'Wer rechtzeitig schneidet, rettet ihn und bekommt ein Herz');
  // Unter den Füßen
  const e = await p.evaluate(() => { const B = __tg.kampf.bewohner, x = B.hier.find(q => !q.G && q.art !== 'faellt'), t = B.tot; B.tritt(x.p, 2); return [t, B.tot, x.art]; }); pruef(e[1] > e[0] && e[2] === 'weg', 'Wer unter den Fuß gerät, ist hin'); await bilder(30);
  await p.evaluate(() => { __tg.ohneBild = false; }); await bilder(2); await p.evaluate(() => { __tg.ohneBild = true; }); const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');
  // Der Küster stopft ihn in den Kopf, den er trägt, und unten läuft es heraus. Alles in der Szene nach dem Erwachen
  for (const name of ['Fressen', 'Fressen_2']) {
    await laden('hoch'); await p.evaluate(n => { const K = __tg.kampf, G = K.G, s = __tg.steuerung; G.mahlzeiten = G.mahlzeiten.filter(m => m.name === n); s.zurueck(s.fuss.clone().set(G.p.x + 20, 1, G.p.z + 60), 0); }, name); pruef(await warte(() => __tg.kampf.phase === 'auftritt', 10), 'Küster erwacht (' + name + ')');
    pruef(await warte(() => __tg.kampf.fressen.mahle[0]?.opfer[0].nr > 0, 160), 'Er frisst gleich den Ersten'); const maul = await p.evaluate(() => { const G = __tg.kampf.G; return G.M.punkt('Mund', G.p.clone()).distanceTo(G.M.punkt('Ausfluss', G.p.clone())) / G.mass; }); pruef(maul < 12, 'Maul und offener Hals gehören zum Kopf in seiner Hand (' + maul.toFixed(1) + ')');
    pruef(await warte(() => __tg.kampf.fressen.mahle[0]?.laeuft, 60), 'Unten läuft es wieder heraus'); await foto('kuester_' + name); pruef(await warte(() => __tg.kampf.phase === 'kampf' && !__tg.kampf.regie, 60), 'Danach beginnt der Kampf'); pruef(await warte(() => __tg.kampf.fressen.frei, 80), 'Er kaut zu Ende');
  }
}

// ---------- Controller (nachgestellt) ----------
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

  await p.goto('http://requien.test/?ruhig'); await p.waitForSelector('body.menue-da #hauptmenue:not([hidden])'); pruef(await p.isHidden('#padleiste'), 'Ohne Controller keine Tastenleiste');
  await p.evaluate(() => __padAn(true)); await tipp(R3); pruef(await da('#padleiste') && (await gewaehlt()).includes('spielen'), 'Erster Knopf: Tastenleiste da, „Spielen“ gewählt');
  await tipp(RUNTER); await tipp(A); pruef(await da('#hauptmenue .liste.nur-pad') && await p.isHidden('#hauptmenue .liste.nur-maus'), 'A öffnet die Steuerung mit Controller-Tasten'); await tipp(B);
  await tipp(RUNTER); if (!(await gewaehlt()).includes('einstellungen')) await tipp(RUNTER); await tipp(A); pruef(await da('#hauptmenue [data-tafel=einstellungen]') && (await gewaehlt()).includes('grafik'), 'Einstellungen: Grafik gewählt');
  await tipp(RECHTS); pruef(await p.evaluate(() => localStorage.getItem('requien.grafik')) === 'hoch', 'Rechts stellt die Grafik'); await tipp(B); pruef(await p.isHidden('#hauptmenue [data-tafel=einstellungen]'), 'B geht zurück'); await p.evaluate(() => localStorage.clear());

  await laden(1); await p.evaluate(() => { __tg.kampf.phase = 'pruefung'; __padAn(true); }); await setze(0, 42.2, 97, 0, 0.05); await stick(0, -1); await bilder(12); pruef(await p.isHidden('#touch .k-seil'), 'Stick bewegt: Finger-Knöpfe weg');
  await knopf(LT, 0.8); await bilder(4); pruef(await p.evaluate(() => !!__tg.haken.seiten[0].dran && !__tg.haken.seiten[1].dran), 'L2 wirft das linke Seil'); await knopf(RT, 0.8); await bilder(4); pruef((await zustand()).seile === 2, 'R2 wirft das rechte dazu'); await bilder(25); await foto('p_spiel');
  const v = (await zustand()).v3; pruef(v > 12, 'Schwung mit dem Controller: ' + v.toFixed(0) + ' m/s'); await knopf(LT, 0); await knopf(RT, 0); await bilder(3); pruef((await zustand()).seile === 0, 'Losgelassen');
  await knopf(LB); await bilder(15); pruef((await zustand()).gasAn, 'L1 gehalten in der Luft: Gas'); await knopf(LB, 0); await knopf(RB); await bilder(2); pruef(await p.evaluate(() => __tg.kampf.hiebKalt > 0), 'R1 schlägt zu'); await knopf(RB, 0); await stick(0, 0);
  await setze(0, 42.2, 98, 0); await bilder(20); await knopf(MENUE); await bilder(2); await knopf(MENUE, 0); await ruhe(); pruef(await da('#pause') && (await gewaehlt()).includes('los') || (await gewaehlt()).includes('weiter'), 'Menü-Taste öffnet die Pause'); await tipp(B); pruef(await p.isHidden('#pause'), 'B spielt weiter');
  await p.evaluate(() => __padAn(false)); await ruhe(); await ruhe(); pruef(await da('#padWeg'), 'Controller weg: hält an und sagt es');
}

pruef(!fehler.length, 'Keine Skriptfehler' + (fehler.length ? ':\n     ' + fehler.join('\n     ') : ''));
await b.close();
console.log(ok ? '\nAlles OK' : '\nFEHLER');
process.exit(ok ? 0 : 1);
