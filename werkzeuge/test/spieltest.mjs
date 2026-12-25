// Spieltest für REQUIEN: Versionen, Menü, Einstellungen, Laufen, Seile, alle vier Etappen, Niederlage, Finger und Controller.
// Die Teile hängen nicht voneinander ab und laufen gleichzeitig (je ein eigener Prozess); --nur lauf,seile wählt einzelne aus.
// Ohne Server: Playwright liefert die Dateien direkt aus dem Repo. SwiftShader und ?webgl (Headless-WebGPU bricht ab).
// Aufruf im Repo-Ordner: node werkzeuge/test/spieltest.mjs [--nur menue,lauf,seile,siedlung,novize,buesser,omen,niederlage,touch,pad] [--bilder ordner]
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
const TEILE = ['menue', 'lauf', 'seile', 'siedlung', 'novize', 'buesser', 'omen', 'niederlage', 'touch', 'pad'];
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
const VERSION = 'r0.1';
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
}

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await b.newContext(TEIL === 'touch' || TEIL === 'pad' ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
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
      const G = K.G, w = K.wohin, u = K.etappe ? null : K.uebung.find(u => u.zustand === 'an'), h = 10 + 18 * G.mass; let z;
      if (w) z = u ? u.p : { x: w.x, y: Math.max(w.y, 14), z: w.z };
      else {
        if (B.t <= 0) { B.modus = B.modus === 'weg' ? 'an' : 'weg'; B.t = B.modus === 'weg' ? 70 + Math.random() * 60 : 150 + Math.random() * 120; }
        const auf = ['Nacken', 'Knie_L', 'Knie_R'].map(q => G.zone(q)).find(q => q.zustand === 'an');
        z = B.modus === 'weg' ? { x: S.fuss.x * 1.6 - G.p.x * 0.6 + (S.fuss.z - G.p.z) * 0.8, y: h, z: S.fuss.z * 1.6 - G.p.z * 0.6 - (S.fuss.x - G.p.x) * 0.8 } : auf ? auf.p : { x: G.p.x + 10, y: h, z: G.p.z + 14 };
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
  pruef(await p.title() === 'REQUIEN: Cut the Saints' && await p.isVisible('.punkt.haupt') && await p.isHidden('[data-spiel=neu]') && (await text('.punkt.haupt em')) === 'Spielen', 'Erster Besuch: Titel, „Spielen“, kein „Neu beginnen“');
  await p.click('[data-tafel-auf=einstellungen]'); pruef(await p.isVisible('#hauptmenue [data-tafel=einstellungen]'), 'Einstellungen öffnen');
  await p.click('#hauptmenue [data-wahl="grafik"] [data-wert="leicht"]'); await p.click('#hauptmenue [data-wahl="blitze"] [data-wert="gedaempft"]'); await p.click('#hauptmenue [data-wahl="wackeln"] [data-wert="halb"]'); await p.click('#hauptmenue [data-ton-aus]');
  const ls = await p.evaluate(() => ({ ...localStorage }));
  pruef(ls['requien.grafik'] === 'leicht' && ls['requien.blitze'] === 'gedaempft' && ls['requien.wackeln'] === 'halb' && ls['requien.toene'] === 'aus' && Object.keys(ls).every(k => k.startsWith('requien.')), 'Einstellungen gemerkt, nur Schlüssel mit requien.');
  pruef(await p.evaluate(() => getComputedStyle(document.querySelector('#hauptmenue h1')).userSelect) === 'none', 'Text nicht markierbar');
  await p.keyboard.press('Escape'); pruef(await p.isHidden('#hauptmenue [data-tafel=einstellungen]') && await p.isVisible('nav.menue'), 'Esc schließt die Einstellungen');
  await p.click('[data-tafel-auf=steuerung]'); pruef(await p.isVisible('#hauptmenue .liste.nur-maus') && await p.isHidden('#hauptmenue .liste.nur-touch'), 'Steuerung zeigt Maus und Tastatur'); await p.click('[data-tafel=steuerung] .zurueck');
  await p.evaluate(() => { localStorage.setItem('requien.stand', '4'); localStorage.setItem('requien.omen', '83.4'); }); await p.reload(); await p.waitForSelector('body.menue-da');
  pruef((await text('.punkt.haupt')).includes('Omen herausfordern') && (await text('.punkt.haupt')).includes('1:23'), 'Nach dem Sieg: Omen herausfordern, Bestzeit');
  await p.evaluate(() => localStorage.setItem('requien.stand', '1')); await p.reload(); await p.waitForSelector('body.menue-da');
  pruef((await text('.punkt.haupt')).includes('Weiterspielen') && (await text('.punkt.haupt')).includes('Der Novize') && await p.isVisible('[data-spiel=neu]'), 'Mit Spielstand: Weiterspielen beim Novizen, Neu beginnen');
  // Vom Menü bis ins Spiel, Pause und zurück ins Menü
  await p.click('.punkt.haupt'); await p.waitForSelector('#pause:not([hidden])', { timeout: 60000 });
  pruef((await text('#pauseTitel')) === 'Der Novize' && (await text('#los em')) === 'Los', 'Geladen: Auftrag und „Los“');
  await p.click('#los'); await p.waitForTimeout(600); pruef(await p.isHidden('#pause') && await p.evaluate(() => document.body.classList.contains('gefangen')), '„Los“ startet das Spiel');
  await p.evaluate(() => document.exitPointerLock()); await p.waitForSelector('#pause:not([hidden])'); pruef((await text('#los em')) === 'Weiter' && (await text('#pauseArt')) === 'Pause', 'Maus frei: Pause');
  await Promise.all([p.waitForNavigation(), p.click('#zumMenue')]); await p.waitForSelector('body.menue-da'); pruef(await p.isVisible('.punkt.haupt'), 'Zurück ins Hauptmenü');
}

// ---------- Laufen, Springen, Slide, Dash auf der großen Lichtung ----------
if (TEIL === 'lauf') {
  await laden(3); await p.evaluate(() => { __tg.kampf.phase = 'pruefung'; });
  await setze(-20, 0.1, 16, -Math.PI / 2 - 0.4); await bilder(20);
  await p.keyboard.down('KeyW'); await bilder(50); const z1 = await zustand(); pruef(z1.v > 6.1 && z1.v < 6.9, 'Laufen ' + z1.v.toFixed(1) + ' m/s');
  await setze(-20, 0.1, 16, -Math.PI / 2 - 0.4); await p.keyboard.down('ShiftLeft'); await bilder(60); const z2 = await zustand(); pruef(z2.v > 12.1 && z2.v < 12.9, 'Rennen ' + z2.v.toFixed(1) + ' m/s');
  await p.keyboard.press('KeyC'); await bilder(4); pruef((await zustand()).slide, 'Slide aus dem Rennen'); await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await bilder(60);
  await setze(-20, 0.1, 16, 0); await bilder(20); const y0 = (await zustand()).y; let hoch = 0; await p.keyboard.down('Space'); await bilder(3); await p.keyboard.up('Space'); for (let i = 0; i < 40; i++) { await bilder(1); hoch = Math.max(hoch, (await zustand()).y - y0); }
  pruef(hoch > 1.2 && hoch < 3.4, 'Sprung ' + hoch.toFixed(1) + ' m'); await bilder(60); pruef((await zustand()).boden, 'Wieder am Boden');
}

// ---------- Zwei Seile, Gas, Stoß ----------
if (TEIL === 'seile') {
  await laden(1); await p.evaluate(() => { __tg.kampf.phase = 'pruefung'; }); await setze(0, 26.2, 55.5, 0, 0.12); await bilder(20);
  await p.keyboard.down('KeyW'); await bilder(20); await p.mouse.move(640, 360);
  let z = await zustand(), v = 0; await p.evaluate(() => { for (const c of ['Maus0']) { __tg.eingabe.unten.add(c); __tg.eingabe.gedrueckt.add(c); } }); await bilder(4); z = await zustand(); pruef(z.seile === 1 && await p.evaluate(() => !!__tg.haken.seiten[0].dran), 'Linksklick wirft das linke Seil');
  await p.evaluate(() => { __tg.eingabe.unten.add('Maus2'); __tg.eingabe.gedrueckt.add('Maus2'); }); await bilder(4); z = await zustand(); pruef(z.seile === 2, 'Rechtsklick wirft das rechte dazu');
  for (let i = 0; i < 20; i++) { await bilder(3); v = Math.max(v, (await zustand()).v3); } await foto('seile'); pruef(v > 18, 'Beide Seile ziehen auf ' + v.toFixed(0) + ' m/s');
  await p.evaluate(() => { for (const c of ['Maus0', 'Maus2']) { __tg.eingabe.unten.delete(c); __tg.eingabe.losgelassen.add(c); } }); await bilder(3); z = await zustand(); pruef(z.seile === 0 && z.v3 > 12, 'Loslassen nimmt den Schwung mit (' + z.v3.toFixed(0) + ' m/s)');
  const g0 = z.gas; await p.keyboard.down('Space'); await bilder(20); z = await zustand(); pruef(z.gasAn && z.gas < g0, 'Leertaste gehalten: Gas'); await p.keyboard.up('Space'); await p.keyboard.up('KeyW');
}

// ---------- Die vier Etappen, jede bis zur nächsten durchgespielt ----------
if (TEIL === 'siedlung') {
  await laden(0, { vorspann: true }); await bilder(60); pruef(await p.evaluate(() => !!__tg.kampf.regie) && (await text('#kampf .satz')).includes('Nimmerhain'), 'Vorspann läuft mit Untertiteln'); await foto('vorspann');
  await p.keyboard.press('Space'); await bilder(3); pruef(await p.evaluate(() => !__tg.kampf.regie), 'Vorspann lässt sich überspringen');
  const q = await spieler(2700, 2), z = await zustand(); pruef(z.etappe === 1, 'Zum Ausguck geschwungen (' + (q.i / 60).toFixed(0) + ' s)');
  pruef(await p.evaluate(() => localStorage.getItem('requien.stand')) === '1', 'Spielstand gemerkt');
}
for (const [teil, nr, name] of [['novize', 1, 'Der Novize'], ['buesser', 2, 'Der Büßer']]) if (TEIL === teil) {
  await laden(nr); const q = await spieler(4500, 1), z = await zustand(); pruef(z.etappe === nr + 1 && z.herzen === 4, name + ' erlöst, nächste Etappe mit vollen Herzen: ' + bericht(q)); pruef(q.tempo > 12, 'Im Fluss geblieben');
}
if (TEIL === 'omen') {
  await laden(3); const q = await spieler(4200, 3), z = await zustand(); pruef(z.phase === 'ende', 'Omen erlöst: ' + bericht(q)); await bilder(30); await foto('ende');
  pruef(await p.isVisible('#kampf .ende [data-e=noch]') && await p.evaluate(() => localStorage.getItem('requien.stand') === '4' && +localStorage.getItem('requien.omen') > 0), 'Schlusstafel, Stand und Bestzeit');
  pruef(await p.isHidden('#pause') && await p.evaluate(() => !document.body.classList.contains('gefangen')), 'Maus frei, keine Pause darüber'); await p.click('#kampf .ende [data-e=noch]'); await bilder(5); const n = await zustand(); pruef(n.phase !== 'ende' && n.herzen === 4 && await p.isHidden('#kampf .ende'), '„Noch einmal“ beginnt den Kampf neu');
}
if (TEIL === 'niederlage') {
  await laden(3); await setze(0, 0.1, 24, 0); await bilder(30); pruef((await zustand()).phase === 'auftritt', 'Omen erwacht mit Auftritt'); await p.keyboard.press('Space'); await bilder(60); await p.keyboard.press('Space'); await bilder(5);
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
  await p.addInitScript(() => { const z = window.__neu = { shader: 0, netze: 0 }, P = WebGL2RenderingContext.prototype, l = P.linkProgram, d = P.bufferData;
    P.linkProgram = function (...a) { z.shader++; return l.apply(this, a); }; P.bufferData = function (...a) { if ((typeof a[1] === 'number' ? a[1] : a[1]?.byteLength || 0) > 20000) z.netze++; return d.apply(this, a); }; });
  await laden(3);
  await p.evaluate(() => { __tg.ohneBild = false; __tg.grafik.stufeSetzen = __tg.grafik.aufloesung = () => {}; __neu.shader = __neu.netze = 0; });
  for (const [x, y, z] of [[0, 26.2, 60], [-1, 26.2, 119], [48, 22.2, 53], [0, 12, 26]]) { await setze(x, y, z, 0); await bilder(2); await p.evaluate(() => { __tg.kam.gier += Math.PI; }); await bilder(2); }
  await p.evaluate(() => { const K = __tg.kampf; K.regie && K.szeneAus(); K.haken.alleLoesen(); }); await bilder(3);
  await p.evaluate(() => { const K = __tg.kampf, G = K.riesen.omen; K.verletzen({ x: 0, y: 1, z: 1 }, 10); K.schockwelle(G.p.clone(), 20); K.schnitt(G.zone('Nacken').p.clone(), G.p.clone().set(0, 0, -1), 1); K.gasRing(__tg.steuerung.fuss, G.p.clone().set(0, 0, -1)); G.zone('Knie_L').setzen('zerschlagen'); }); await bilder(4);
  const neu = await p.evaluate(() => ({ ...__neu })); pruef(neu.shader === 0 && neu.netze === 0, 'Siedlung, Omen, Treffer, Druckwelle: nichts wird nachgeladen (' + neu.shader + ' Shader, ' + neu.netze + ' Netze)');

  await laden(1); await p.evaluate(() => { __tg.kampf.phase = 'pruefung'; }); await setze(0, 26.2, 57, 0, 0.12); await bilder(20);
  pruef(await p.isVisible('#touch .k-seilL') && await p.isVisible('#touch .k-seilR') && await p.isHidden('#pause'), 'Stick und Knöpfe da'); await foto('t_spiel');
  const M = {}; for (const k of ['seilL', 'seilR', 'hieb', 'sprung']) M[k] = await mitte(k); pruef(Object.values(M).every(([x, y]) => x > 0 && y > 0 && x < 844 && y < 390) && !(await raus('#touch .knopf')).length, 'Alle Knöpfe im Bild');
  await runter(1, 150, 260); await zieh(1, 150, 215); await bilder(8); await runter(2, (M.seilL[0] + M.seilR[0]) / 2, M.seilL[1]); await bilder(4);
  pruef((await zustand()).seile === 2, 'Rechter Daumen zwischen den Knöpfen wirft beide Seile'); await zieh(1, 150, 180); await bilder(25); const z = await zustand(); pruef(z.gasAn && z.v3 > 12, 'Stick ganz nach vorn am Seil: Gas (' + z.v3.toFixed(0) + ' m/s)');
  const g0 = await p.evaluate(() => __tg.kam.gier); for (let i = 1; i <= 8; i++) { await zieh(2, (M.seilL[0] + M.seilR[0]) / 2 - i * 4, M.seilL[1] + i); await bilder(1); } pruef(Math.abs(await p.evaluate(() => __tg.kam.gier) - g0) > 0.05, 'Derselbe Daumen lenkt die Kamera');
  await zieh(2, ...M.hieb); await bilder(2); pruef((await zustand()).seile === 0 && await p.evaluate(() => __tg.kampf.hiebKalt > 0), 'Auf die Klingen gewischt: Seile los, sofort geschlagen'); await hoch(2);
  await runter(2, ...M.seilL); await bilder(5); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); finger.clear(); await bilder(5);
  pruef(await p.evaluate(() => !__tg.eingabe.unten.size && !__tg.eingabe.achse.y), 'Abgebrochene Berührung lässt alles los');
  await setze(0, 26.2, 60, 0); await bilder(20); await runter(3, ...(await mitte('pause'))); await bilder(2); await hoch(3); await p.waitForSelector('#pause:not([hidden])'); pruef(!(await raus('#pause .punkt')).length && await p.isVisible('#zumStart'), 'Pause passt aufs Handy');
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

  await laden(1); await p.evaluate(() => { __tg.kampf.phase = 'pruefung'; __padAn(true); }); await setze(0, 26.2, 57, 0, 0.12); await stick(0, -1); await bilder(12); pruef(await p.isHidden('#touch .k-seilL'), 'Stick bewegt: Finger-Knöpfe weg');
  await knopf(LT, 0.8); await bilder(4); pruef(await p.evaluate(() => !!__tg.haken.seiten[0].dran && !__tg.haken.seiten[1].dran), 'L2 wirft das linke Seil'); await knopf(RT, 0.8); await bilder(4); pruef((await zustand()).seile === 2, 'R2 wirft das rechte dazu'); await bilder(25); await foto('p_spiel');
  const v = (await zustand()).v3; pruef(v > 12, 'Schwung mit dem Controller: ' + v.toFixed(0) + ' m/s'); await knopf(LT, 0); await knopf(RT, 0); await bilder(3); pruef((await zustand()).seile === 0, 'Losgelassen');
  await knopf(LB); await bilder(15); pruef((await zustand()).gasAn, 'L1 gehalten in der Luft: Gas'); await knopf(LB, 0); await knopf(RB); await bilder(2); pruef(await p.evaluate(() => __tg.kampf.hiebKalt > 0), 'R1 schlägt zu'); await knopf(RB, 0); await stick(0, 0);
  await setze(0, 26.2, 60, 0); await bilder(20); await knopf(MENUE); await bilder(2); await knopf(MENUE, 0); await ruhe(); pruef(await da('#pause') && (await gewaehlt()).includes('los') || (await gewaehlt()).includes('weiter'), 'Menü-Taste öffnet die Pause'); await tipp(B); pruef(await p.isHidden('#pause'), 'B spielt weiter');
  await p.evaluate(() => __padAn(false)); await ruhe(); await ruhe(); pruef(await da('#padWeg'), 'Controller weg: hält an und sagt es');
}

pruef(!fehler.length, 'Keine Skriptfehler' + (fehler.length ? ':\n     ' + fehler.join('\n     ') : ''));
await b.close();
console.log(ok ? '\nAlles OK' : '\nFEHLER');
process.exit(ok ? 0 : 1);
