// Weg-Prüfung für die Sturmklamm: Windstrom, Lücke, Windrad, Wege hin und zurück, Dächer, Verstecke, Belohnungen, Daumen.
// Aufruf im Repo-Ordner: node werkzeuge/test/klamm.mjs [--nur name[,name]]   (Teile einzeln startbar, je etwa 20 s)
import { starten } from './rahmen.mjs';
const arg = process.argv.slice(2), NUR = arg.includes('--nur') ? arg[arg.indexOf('--nur') + 1].split(',') : null;
let ok = true; const pruef = (b, t) => { console.log((b ? 'OK   ' : 'FEHL ') + t); if (!b) ok = false; };
const ort = z => `(${z.x.toFixed(1)}, ${z.y.toFixed(1)}, ${z.z.toFixed(1)})`, N = 0, S = Math.PI, WEST = Math.PI / 2, OST = -Math.PI / 2;

// Fahrt durch den Strom: alle drei Bilder messen, bis fertig(z) oder Sturz
const fahrt = (t, fertig, nach = null, takte = 420) => t.p.evaluate(async ([takte, f, n]) => {
  const S = __tg.steuerung, fertig = eval(f), nach = n && eval(n); let v = 0, aus = 0, amStueck = 0, langsam = 0, auge = 9, d = 0;
  for (let i = 0; i < takte; i++) {
    __tg.schritte = 3; await new Promise(r => { const k = () => __tg.schritte > 0 ? requestAnimationFrame(k) : r(); k(); });
    const q = S.fuss, w = Math.hypot(S.v.x, S.v.z), z = { x: q.x, y: q.y, z: q.z, v: w, vy: S.vy, boden: S.amBoden, strom: !!S.strom, gleiten: !!S.gleiten, wand: !!S.wand, d: S.strom?.d || 0 };
    v = Math.max(v, w); d = Math.max(d, Math.abs(z.d)); if (z.strom) amStueck++; if (z.strom && v > 30 && !S.strom.luft && w < 25) langsam++; auge = Math.min(auge, Math.hypot(q.x - 84, q.y + 0.9 - 50.9, q.z + 202));
    nach?.(z, __tg); if (fertig(z)) return { ok: true, z, v, langsam, auge, d, s: i * 0.05 }; if (q.y < 9) return { ok: false, z, v, langsam, auge, d };
  }
  return { ok: false, z: { x: S.fuss.x, y: S.fuss.y, z: S.fuss.z }, v, langsam, auge, d };
}, [takte, fertig, nach]);
const DA = 'z => z.boden && z.x < 61 && z.z > -176';

const WEGE = {
  async strom(t) {
    await t.setze(108, 40.05, -62, N); await t.bilder(5); await t.halte('KeyW');
    let r = await fahrt(t, DA); await t.los(); pruef(r.ok && r.v > 35 && !r.langsam && r.auge < 2.5, `Vom Tor durch das Auge des Rads auf die Terrasse, bis ${r.v.toFixed(1)} m/s, nie gebremst, ${r.auge.toFixed(1)} m neben der Mitte, ${(r.s || 0).toFixed(1)} s ` + ort(r.z));
    const n = (await t.stand()).n; pruef(n >= 6, n + ' Splitter allein durch die Mitte');
    // mit Springen und Rutschen im Strom, dabei hin und her gelenkt
    await t.setze(108, 40.05, -62, N); await t.bilder(5); await t.halte('KeyW', 'ShiftLeft');
    r = await fahrt(t, DA, `(() => { let i = 0; return (z, g) => { i++; const e = g.eingabe; e.achse.x = z.strom && z.v > 20 ? Math.sin(i * 0.14) : 0; if (i % 22 === 0) { e.unten.add('Space'); e.gedrueckt.add('Space'); } if (i % 22 === 5) e.unten.delete('Space'); if (i % 22 === 12) { e.unten.add('KeyC'); e.gedrueckt.add('KeyC'); } if (i % 22 === 16) e.unten.delete('KeyC'); }; })()`);
    await t.p.evaluate(() => { __tg.eingabe.achse.x = 0; for (const k of ['Space', 'KeyC']) __tg.eingabe.unten.delete(k); }); await t.los();
    pruef(r.ok && r.v > 35 && !r.langsam && r.d > 2.5, `Mit Sprüngen, Slides und Ausweichen bis zur Terrasse, bis ${r.d.toFixed(1)} m neben der Mitte, langsame Takte ${r.langsam} ` + ort(r.z));
  },
  async kamera(t) {   // Kamera dreht mit, auch wer nichts drückt, kommt an; rückwärts lässt es sich anhalten
    await t.setze(108, 40.05, -71, N); await t.bilder(2); let r = await fahrt(t, DA); pruef(r.ok, 'Ohne Eingabe trägt der Strom bis zur Terrasse ' + ort(r.z)); const g = await t.p.evaluate(() => __tg.kam.gier); pruef(Math.abs(g - Math.PI * 0.75) < 0.4, 'Kamera zeigt am Ende in Fahrtrichtung (' + g.toFixed(2) + ')');
    await t.setze(108, 39, -90, N); await t.bilder(60); await t.halte('KeyS'); await t.bilder(100); const v = (await t.stand()).v; await t.los(); pruef(v < 8, 'Rückwärts bremst den Strom auf ' + v.toFixed(1) + ' m/s');
  },
  async hin(t) {
    await t.setze(48, 34.05, 0, N); await t.bilder(5); let r = await t.gehe(53.5, -4.4, { rennen: false, sprung: () => true, bis: z => z.gleiten || z.sturz }); pruef(r.z.gleiten, 'Auf die Klammschiene gesprungen ' + ort(r.z)); await t.halte('KeyW');
    r = await fahrt(t, 'z => z.boden'); await t.los(); pruef(r.ok && Math.abs(r.z.y - 40) < 0.3, 'Schiene bringt vom Glockenhof ans Tor ' + ort(r.z)); await t.bilder(60);
    pruef(await t.p.evaluate(() => __tg.funde.bezirk.name === 'Sturmklamm' && document.querySelector('#sammel span').textContent === '/ ' + (__tg.funde.bezirke[2].bis - __tg.funde.bezirke[2].ab)), 'Bezirk Sturmklamm, Zähler zeigt seine Splitter');
    await t.setze(79, 44.05, -48.5, N); await t.bilder(3); r = await t.gehe(97.5, -61.8, { rennen: false, bis: z => z.boden && z.x > 97.2, takte: 260 }); pruef(r.ok && Math.abs(r.z.y - 40) < 0.4, 'Steg vom Garten-Dach zum Tor ' + ort(r.z));
  },
  async weiter(t) {
    await t.setze(46, 35.05, -165, WEST); await t.bilder(5); let r = await t.gehe(26, -165, { sprung: z => z.x < 41.5, bis: z => z.gleiten || z.sturz }); pruef(r.z.gleiten, 'Hafenschiene ' + ort(r.z)); await t.halte('KeyW'); r = await fahrt(t, 'z => z.boden'); await t.los(); pruef(r.ok && Math.abs(r.z.y - 30) < 0.3 && r.z.x < 14, 'bringt auf den Werftkai ' + ort(r.z));
    await t.setze(52, 35.05, -162, OST); await t.bilder(3); r = await t.gehe(56.4, -161.4, { rennen: false, bis: z => z.wind && z.y > 62 }); pruef(r.ok, 'Aufwind an der Terrasse ' + ort(r.z));
    r = await t.gehe(61.6, -155.6, { rennen: false, doppel: () => true, bis: z => z.gleiten || z.y < 50 }); pruef(r.z.gleiten, 'Dachschiene ' + ort(r.z)); await t.halte('KeyW'); r = await fahrt(t, 'z => z.boden'); await t.los(); pruef(r.ok && Math.abs(r.z.y - 40) < 0.3 && r.z.x > 95, 'führt zurück ans Tor ' + ort(r.z));
  },
  async daecher(t) {
    await t.setze(108, 38.2, -96.5, WEST); await t.bilder(1); await t.p.evaluate(() => { __tg.steuerung.stroeme = []; });
    let r = await t.gehe(98.8, -96.5, { rennen: false, sprung: z => z.x < 105.5, doppel: z => z.vy < 3, bis: z => z.wind && z.y > 64 }); pruef(r.ok, 'Aus der Klamm in den Aufwind der Nische ' + ort(r.z));
    r = await t.gehe(97, -108, { rennen: false, bis: z => z.boden }); pruef(r.ok && Math.abs(r.z.y - 62) < 0.3, 'aufs hohe Dach ' + ort(r.z));
    await t.setze(100, 62.05, -110.4, OST); await t.bilder(3); r = await t.gehe(116, -107.5, { rennen: false, bis: z => z.boden && z.x > 114.5 }); pruef(r.ok && Math.abs(r.z.y - 58) < 0.3, 'Steg über die Klamm ' + ort(r.z));
    r = await t.gehe(131, -117, { sprung: z => z.x > 124, doppel: z => z.vy < 1, bis: z => z.boden && z.x > 121 }); r = await t.p.evaluate(() => __tg.steuerung.fuss.y); pruef(r > 57, 'Richtung Wendelturm gesprungen, Höhe ' + r.toFixed(1));
    await t.setze(136, 60.05, -157, S); await t.p.evaluate(() => { __tg.kam.gier = 0; });
    for (const [von, zu, y, name] of [[[141, 60, -153], [149, -167], 58, 'zum runden Turm'], [[154, 58, -169], [158.5, -183], 56, 'zum Haus an der Lücke'], [[157.4, 56, -193], [144, -208], 54, 'zum Haus am Rad']]) { await t.setze(von[0], von[1] + 0.05, von[2], N); await t.bilder(3); r = await t.gehe(...zu, { rennen: false, bis: z => z.boden && Math.hypot(z.x - zu[0], z.z - zu[1]) < 3.5, takte: 260 }); pruef(r.ok && Math.abs(r.z.y - y) < 0.4, 'Steg ' + name + ' ' + ort(r.z)); }
  },
  async haken(t) {   // aus dem Strom an den Anker und hinauf
    const a = await t.ankerBei(107, 52, -88); await t.setze(108, 40.05, -66, N); await t.bilder(2); await t.halte('KeyW'); for (let i = 0; i < 60 && (await t.stand()).z > -74; i++) await t.bilder(1);
    const d = await t.schwinge(a, z => z.vy > 6 && z.z < -90); const z = await t.stand(); await t.los(); pruef(d && z.vy > 4, 'Aus dem Strom am Haken hochgeschwungen ' + ort(z) + ' vy ' + z.vy.toFixed(1));
    await t.setze(56.4, 60, -161.4, N); let r = await t.gehe(53.2, -170, { rennen: false, doppel: () => true, bis: z => z.gleiten || z.y < 50 }); pruef(r.z.gleiten, 'Windwärterschiene ' + ort(r.z)); await t.halte('KeyW'); r = await fahrt(t, 'z => z.boden'); await t.los(); pruef(r.ok && Math.abs(r.z.y - 58) < 0.4, 'führt am Rad vorbei zum Windwärter ' + ort(r.z));
    const b = await t.ankerBei(53, 66, -204); await t.setze(56.4, 60, -161.4, N); await t.halte('KeyW'); const e = await t.schwinge(b, z => z.z < -209 && z.vy > 20); r = await t.stand(); pruef(e && r.v > 25, 'Am Anker neben dem Rad geschwungen, ' + r.v.toFixed(0) + ' m/s');
  },
  async verstecke(t) {
    await t.setze(172, 31.05, -170, N); await t.bilder(1); await t.p.evaluate(() => { __tg._s = __tg.steuerung.stroeme; __tg.steuerung.stroeme = []; });
    let r = await t.gehe(172, -176, { rennen: false, bis: z => z.boden && z.y < 18 }); pruef(r.ok, 'Durch die Lücke auf den Werkboden ' + ort(r.z)); r = await t.gehe(172, -176.4, { rennen: false, bis: z => z.sterne > 0, takte: 60 }); pruef(r.ok, 'Sternlicht unter dem Sprung');
    r = await t.gehe(172, -182.6, { rennen: false, bis: z => z.wind && z.y > 32.5 }); pruef(r.ok, 'Aufwind hebt zurück ' + ort(r.z)); r = await t.gehe(172, -192, { rennen: false, bis: z => z.boden }); pruef(r.ok && r.z.y > 27, 'wieder auf der Bahn ' + ort(r.z));
    await t.setze(133, 63.05, -164, S); await t.bilder(2); r = await t.gehe(133, -160.6, { rennen: false, bis: z => z.boden && z.y < 40 }); pruef(r.ok, 'Hinunter in die enge Gasse ' + ort(r.z)); r = await t.gehe(141, -160.6, { rennen: false, bis: z => z.sterne > 1, takte: 120 }); pruef(r.ok, 'Sternlicht in der Gasse');
    r = await t.gehe(127, -160.6, { rennen: false, bis: z => z.wind && z.y > 63.5 }); pruef(r.ok, 'Aufwind aus der Gasse ' + ort(r.z)); r = await t.gehe(130, -154, { rennen: false, bis: z => z.boden }); pruef(r.ok && r.z.y > 59, 'aufs Dach ' + ort(r.z));
    await t.setze(131, 66.05, -109.6, N); await t.bilder(2); r = await t.gehe(131, -117, { rennen: false, bis: z => z.sterne > 2, takte: 120 }); pruef(r.ok, 'Sternlicht im Wendelturm ' + ort(r.z));
    await t.setze(68, 58.05, -222, WEST); await t.bilder(2); r = await t.gehe(63.6, -222, { rennen: false, bis: z => z.sterne > 3, takte: 120 }); pruef(r.ok, 'Sternlicht beim Windwärter ' + ort(r.z)); await t.bilder(5);
    pruef(await t.p.evaluate(() => __tg.geheim.fertig('schwalbe') && !__tg.geheim.fertig('anker') && __tg.fx.baender.rand.value.x > 1), 'Schwalbe vollständig, Luftfahnen golden, der Anker bleibt für sich');
  },
  async belohnung(t) {
    await t.p.evaluate(() => { const g = __tg.funde, b = g.bezirke[2]; for (let i = b.ab; i < b.ab + Math.ceil((b.bis - b.ab) / 2); i++) __tg.sammeln.gefunden.add(i); g.splitter(); }); await t.bilder(5); pruef(await t.p.evaluate(() => __tg.funde.bezirke[2].zeichen.brennt && !__tg.funde.bezirke[1].zeichen.brennt), 'Windrad läuft ab der Hälfte der Splitter, das Leuchtfeuer bleibt davon unberührt');
    // Alte Spielstände: acht Sternlichter von früher zählen weiter als fertiger Anker
    const u = await starten({ speicher: { 'vaultline.sterne.viertel': JSON.stringify(['Das Hängegerüst', 'Der Sims unter der Uhr', 'Der Taubenschlag', 'Die Sternwarte', 'Der Wetterballon', 'Das Laternenhaus', 'Die Kajüte des Kapitäns', 'Der Werkboden unter dem Kiel']), 'vaultline.sammel.viertel': '[0,49,50,84]' } });
    pruef(await u.p.evaluate(() => { let n = 0; __tg.held.innen.traverse(o => { if (o.material?.o?.rolle === 'gold') n++; }); return n > 0 && __tg.sammeln.anzahl === 4 && __tg.sammeln.zahl([85, 200]) === 0; }), 'Alter Spielstand: Schal bleibt golden, Splitter bleiben gezählt'); await u.b.close();
  },
  async lage(t) {
    const s = await t.p.evaluate(async () => { const { R } = await import('/js/physik.js?v=' + document.querySelector('script[src*="einstieg"]').src.split('v=')[1]); const schlecht = [], frei = q => { let f = true; __tg.welt.intersectionsWithShape({ x: q.x, y: q.y, z: q.z }, { x: 0, y: 0, z: 0, w: 1 }, new R.Ball(0.35), c => { if (c.handle !== __tg.kapsel.collider.handle) f = false; return true; }); return f; }; __tg.sammeln.punkte.forEach((q, i) => { if (!frei(q)) schlecht.push([i, q.x, q.y, q.z]); }); for (const q of [...__tg.geheim.sterne.map(s => s.p), ...__tg.anker]) if (!frei(q)) schlecht.push(['S/A', q.x, q.y, q.z]); const b = __tg.funde.bezirke; return { n: __tg.sammeln.punkte.length, schlecht, falsch: __tg.sammeln.punkte.map((q, i) => [i, q, b.filter(x => x.in(q))]).filter(([i, q, l]) => l.length !== 1 || i < l[0].ab || i >= l[0].bis).map(([i, q]) => [i, q.x, q.z]) }; });
    pruef(!s.schlecht.length && !s.falsch.length, `${s.n} Splitter, Sternlichter und Anker liegen frei und im richtigen Bezirk ` + JSON.stringify(s));
  },
  async daumen() {
    const t = await starten({ kontext: { viewport: { width: 740, height: 320 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } }), cdp = await t.ctx.newCDPSession(t.p);
    await t.setze(108, 40.05, -64, N); await t.bilder(3); for (const [type, y] of [['touchStart', 220], ['touchMove', 150]]) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ id: 1, x: 130, y }] });
    const r = await fahrt(t, DA); pruef(r.ok && !r.langsam && r.v > 35, `Daumen: nur Stick nach vorn, bis ${r.v.toFixed(1)} m/s auf die Terrasse ` + ort(r.z)); pruef(!t.fehler.length, 'Daumen: keine Skriptfehler ' + t.fehler.join(' | ')); await t.b.close();
  },
};
let t = null;
for (const [name, f] of Object.entries(WEGE)) if (!NUR || NUR.includes(name)) {
  if (name !== 'daumen') { t ||= await starten(); await t.p.evaluate(() => { __tg.sammeln.zuruecksetzen(); if (__tg._s) __tg.steuerung.stroeme = __tg._s; }); }
  console.log('-- ' + name); try { await f(t); } catch (e) { pruef(false, name + ': ' + e.message.split('\n')[0]); } await t?.los();
}
if (t) pruef(!t.fehler.length, 'Keine Skriptfehler ' + t.fehler.join(' | '));
console.log(ok ? '\nAlles OK' : '\nFEHLER'); process.exit(ok ? 0 : 1);
