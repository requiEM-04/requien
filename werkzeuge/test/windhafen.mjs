// Weg-Prüfung für den Windhafen und die Verstecke: jeder Weg wird mit echten Tasten abgefahren (Rennen, Sprung, Doppelsprung, Seil).
// Aufruf im Repo-Ordner: node werkzeuge/test/windhafen.mjs [--nur name[,name]]   (Teile einzeln startbar, je etwa 20 s)
import { starten } from './rahmen.mjs';
const arg = process.argv.slice(2), NUR = arg.includes('--nur') ? arg[arg.indexOf('--nur') + 1].split(',') : null;
const T = await starten(), { setze, gehe, bilder, stand, schwinge, ankerBei, halte, los, p } = T;
let ok = true; const pruef = (b, t) => { console.log((b ? 'OK   ' : 'FEHL ') + t); if (!b) ok = false; };
const ort = z => `(${z.x.toFixed(1)}, ${z.y.toFixed(1)}, ${z.z.toFixed(1)})`, N = 0, S = Math.PI, WEST = Math.PI / 2, OST = -Math.PI / 2;
const warte = async (n, f) => { for (let i = 0; i < n; i++) { await bilder(3); const z = await stand(); if (f(z)) return z; } return null; };

const WEGE = {
  // ---------- hinüber und Ankunft ----------
  async ankunft() {
    await setze(5, 39.05, -106, N); await bilder(5);
    const r = await gehe(5, -140, { sprung: z => z.z < -112.5, bis: z => z.gleiten });
    pruef(r.ok, 'Auf die Hafenschiene gesprungen ' + ort(r.z)); await p.evaluate(() => { __tg.kam.gier = 1.3; }); await halte('KeyW');
    const z = await warte(200, z => z.boden || z.sturz); await los(); pruef(!!z && z.boden && Math.abs(z.y - 32) < 0.3, 'Schiene bringt auf den Zollkai ' + (z ? ort(z) : ''));
    await bilder(60); pruef(await p.evaluate(() => __tg.funde.bezirk.name === 'Windhafen' && document.querySelector('#sammel span').textContent === '/ 35'), 'Bezirk Windhafen, Zähler zeigt seine 35 Splitter');
    await p.evaluate(() => __tg.zumStart()); await bilder(20); const s = await stand(); pruef(s.boden && s.z < -128, 'Zum Start bleibt im Windhafen ' + ort(s));
  },
  async faehre() {
    const amAnfang = async (nr, x) => { for (let i = 0; i < 500 && !(await p.evaluate(([nr, x]) => { const q = __tg.plattformen[nr]; return Math.hypot(q.p.x - x[0], q.p.z - x[1]) < 0.2 && Math.hypot(q.delta.x, q.delta.z) < 1e-4; }, [nr, x])); i++) await bilder(3); };
    await amAnfang(0, [-36, -101.6]); await setze(-36, 36.1, -101.6, N); let z = await warte(400, z => z.z < -137.8); pruef(!!z && Math.abs(z.x + 36) < 0.4, 'Fähre trägt zum Zollkai ' + (z ? ort(z) : ort(await stand())));
    const r = await gehe(-36, -146, { rennen: false, bis: z => z.boden && z.z < -142 }); pruef(r.ok && Math.abs(r.z.y - 32) < 0.2, 'Vom Korb auf den Kai gelaufen ' + ort(r.z));
    await amAnfang(1, [-41, -262]);
    await setze(-41, 31.1, -262, N); z = await warte(400, z => z.x > -8.4); pruef(!!z, 'Zweite Fähre trägt vom Leuchtturm zur Werft ' + (z ? ort(z) : ort(await stand())));
  },
  async kette() {
    const a = await ankerBei(-45, 57, -121); await setze(-41, 36.05, -88, N); await bilder(5);
    await gehe(-43, -110, { sprung: z => z.z < -98.4, bis: z => z.z < -101 }); await halte('KeyW');
    const d = await schwinge(a, z => z.z < -126 && z.vy > 0); const r = await gehe(-45, -141, { rennen: false, bis: z => z.boden });
    pruef(d && r.ok && Math.abs(r.z.y - 32) < 0.3, 'Am Seil vom Garten-Dach zum Zollkai ' + ort(r.z));
  },
  // ---------- Westen: Speicher, Segel, Mole ----------
  async speicher() {
    await setze(-60, 32.05, -143.6, WEST); await bilder(5);
    let r = await gehe(-86, -146, { bis: z => z.x < -82 && z.vy > 10 }); pruef(r.ok, 'Sprungtuch am Kai federt (' + r.z.vy.toFixed(1) + ' m/s)');
    r = await gehe(-100, -160, { doppel: z => z.vy < 0, bis: z => z.boden }); pruef(r.ok && r.z.y > 35, 'Auf dem Tonnendach gelandet ' + ort(r.z));
    r = await gehe(-100, -186, { sprung: z => z.z < -169, bis: z => z.boden && z.z < -177 }); pruef(r.ok, 'Zweiter Speicher ' + ort(r.z));
    r = await gehe(-100, -210, { sprung: z => z.z < -192, bis: z => z.boden && z.z < -200 }); pruef(r.ok, 'Dritter Speicher ' + ort(r.z));
  },
  async segel() {
    await setze(-102.4, 37.6, -203, N); await bilder(8);
    let w1 = false, w2 = false;
    let r = await gehe(-102.6, -240, { sprung: z => z.z < -216.6, bis: z => { if (z.wand) w1 = true; return (w1 && z.z < -231) || z.sturz; }, weiter: true });
    pruef(w1, 'Wandlauf am ersten Segel ' + ort(r.z));
    await halte('KeyW'); await p.evaluate(() => { __tg.kam.gier = 0; }); await halte('Space'); await bilder(6); await los('Space');
    r = await gehe(-98.6, -243, { bis: z => z.wand || z.boden, weiter: true }); w2 = r.z.wand; r = await gehe(-100.4, -262, { bis: z => z.boden });
    pruef(w2 && r.ok && Math.abs(r.z.y - 32) < 0.3, `Hinüber zum zweiten Segel und auf die Nordmole (Segel 2 ${w2}) ` + ort(r.z));
  },
  async ballon() {
    await setze(-101, 38.7, -185, WEST); await bilder(5);
    let r = await gehe(-125, -185, { bis: z => z.x < -108.4 && z.vy > 10, weiter: true }); pruef(r.ok, 'Sprungtuch an der Verladebühne');
    r = await gehe(-138, -186, { doppel: z => z.vy < -1, bis: z => z.sterne > 0 || z.boden }); await bilder(30); const z = await stand();
    pruef(z.sterne === 1 || r.z.sterne === 1, 'Wetterballon erreicht, Sternlicht gefunden ' + ort(z));
    const a = await ankerBei(-122, 56, -195); await setze(-138, 41.05, -186, OST); await bilder(5); await gehe(-120, -190, { sprung: z => z.x > -137.2, bis: z => z.x > -135 }); await halte('KeyW');
    const d = await schwinge(a, z => z.x > -115 && z.vy > 0); r = await gehe(-100, -185, { rennen: false, doppel: z => z.vy < 0, bis: z => z.boden && z.x > -109 }); pruef(d && r.ok, 'Am Seil zurück zum Speicher ' + ort(r.z));
  },
  // ---------- Leuchtturm ----------
  async leuchtturm() {
    await setze(-82, 32.05, -257, OST); await bilder(5);
    let r = await gehe(-73.4, -256.4, { rennen: false, bis: z => z.wind && z.y > 59, weiter: true }); pruef(r.ok, 'Aufwind trägt zum Ringbalkon hinauf ' + ort(r.z));
    r = await gehe(-60.1, -263.8, { doppel: z => z.vy < -4, bis: z => z.boden }); pruef(r.ok && Math.abs(r.z.y - 51) < 0.3, 'Ringbalkon ' + ort(r.z));
    const P = k => { const w = 0.4 + k * 0.72, r = 8.2 + Math.max(0, k - 3) * 1.2; return { x: -56 + Math.sin(w) * r, z: -270 + Math.cos(w) * r, y: 54.4 + k * 3.3 }; };
    const a = P(0); await setze(-56 + Math.sin(-0.35) * 7.6, 51.05, -270 + Math.cos(-0.35) * 7.6, OST); await bilder(5);
    r = await gehe(a.x, a.z, { rennen: false, sprung: () => true, doppel: z => z.vy < 3, bis: z => z.boden && z.y > a.y - 0.3 }); let n = r.ok ? 1 : 0;
    for (let k = 1; k < 6 && n === k; k++) { const b = P(k); r = await gehe(b.x, b.z, { rennen: false, sprung: () => true, doppel: z => z.vy < 3, bis: z => z.boden && z.y > b.y - 0.3 }); if (r.ok) n++; }
    pruef(n === 6, n + ' von 6 Tritten ' + ort(r.z));
    const w = 0.4 + 5.6 * 0.72, g = { x: -56 + Math.sin(w) * 6.6, z: -270 + Math.cos(w) * 6.6 }; r = await gehe(g.x, g.z, { rennen: false, sprung: () => true, doppel: z => z.vy < 3, bis: z => z.boden && z.y > 73.8 }); pruef(r.ok, 'Galerie erreicht ' + ort(r.z));
    await setze(-56, 74.05, -276.5, S); await bilder(3); r = await gehe(-56, -272, { rennen: false, bis: z => z.sterne > 0, takte: 60 }); pruef(r.ok, 'Sternlicht im Laternenhaus');
  },
  async schiene() {
    await setze(-58, 74.05, -263.2, WEST); await bilder(5);
    let r = await gehe(-72, -256.6, { sprung: () => true, bis: z => z.gleiten || z.y < 70 }); pruef(r.z.gleiten, 'Große Schiene ab der Galerie ' + ort(r.z)); let v = 0;
    await p.evaluate(() => { __tg.kam.gier = -1.6; }); const z = await warte(300, z => { v = Math.max(v, z.v); return z.boden || z.sturz; }); pruef(!!z && z.boden && Math.abs(z.y - 32) < 0.3, `Rundfahrt endet auf dem Zollkai, bis ${v.toFixed(1)} m/s ` + (z ? ort(z) : ''));
  },
  // ---------- Mitte: Pier, Schiff, Windturm, Hülle, Kran ----------
  async schiff() {
    await setze(-50, 32.05, -156, N); await bilder(5);
    let r = await gehe(-50, -192, { bis: z => z.z < -176 && z.vy > 10, weiter: true }); pruef(r.ok, 'Sprungtuch am Pier');
    r = await gehe(-50, -192, { doppel: z => z.vy < 4, bis: z => z.boden }); pruef(r.ok && Math.abs(r.z.y - 44) < 0.4, 'An Deck des Nachtfalters ' + ort(r.z));
    await setze(-33.5, 44.05, -192, WEST); await bilder(3); r = await gehe(-39, -192, { rennen: false, bis: z => z.sterne > 0, takte: 80 }); pruef(r.ok, 'Kajüte: Tür offen, Sternlicht gefunden ' + ort(r.z));
    await setze(-31, 44.05, -192, OST); await bilder(3); r = await gehe(-14, -192, { rennen: false, bis: z => z.wind && z.y > 76, weiter: true }); pruef(r.ok, 'Windturm trägt über die Hülle ' + ort(r.z));
    r = await gehe(-50, -192, { doppel: z => z.vy < -6, bis: z => z.x < -24 && z.vy > 10, weiter: true }); pruef(r.ok, 'Die Hülle federt ' + ort(r.z));
    r = await gehe(-50, -166, { doppel: z => z.vy < 0 && z.z > -180, bis: z => z.boden || z.y < 60 }); pruef(r.ok && r.z.boden && Math.abs(r.z.y - 65) < 0.6, 'Von der Hülle auf den Kran-Ausleger ' + ort(r.z));
  },
  // ---------- Osten: Werft ----------
  async werft() {
    const a = await ankerBei(3, 45, -181), b = await ankerBei(3, 45, -205); await setze(-12, 32.05, -147, OST); await bilder(3);
    let r = await gehe(0, -156, { sprung: z => z.x > -10.8, bis: z => z.boden && z.x > -7.5 }); pruef(r.ok, 'Vom Zollkai auf den Werftkai ' + ort(r.z));
    const flug = async (i, ab, landung) => { await setze(3, 28.05, ab + 5, N); await bilder(3); await gehe(3, ab - 20, { sprung: z => z.z < ab + 0.8, bis: z => z.z < ab - 1 }); await halte('KeyW'); const d = await schwinge(i, z => z.z < landung + 3 && z.vy > -2); const q = await gehe(3, landung - 6, { rennen: false, bis: z => z.boden }); return { d, ...q }; };
    r = await flug(a, -174, -187); pruef(r.d && r.ok && r.z.y > 27.5, 'Erste Lücke am Seil ' + ort(r.z)); r = await flug(b, -198, -211); pruef(r.d && r.ok && r.z.y > 27.5, 'Zweite Lücke am Seil ' + ort(r.z));
    await setze(3, 28.05, -216, N); await bilder(3); r = await gehe(3, -230, { sprung: z => z.z < -219.5, bis: z => z.boden && z.z < -224.5 }); pruef(r.ok, 'Auf den hinteren Kai ' + ort(r.z));
    r = await gehe(8, -228.4, { rennen: false, bis: z => z.wind && z.y > 63.5 }); pruef(r.ok, 'Aufwind zum zweiten Kran ' + ort(r.z)); r = await gehe(6, -246, { bis: z => z.boden || z.y < 60, doppel: z => z.vy < 0 }); pruef(r.ok && Math.abs(r.z.y - 62) < 0.5, 'Auf dem zweiten Ausleger ' + ort(r.z));
  },
  async werkboden() {
    await setze(3, 28.05, -172, N); await bilder(3); let r = await gehe(3, -178, { rennen: false, bis: z => z.boden && z.y < 17 }); pruef(r.ok, 'Durch die Lücke auf den Werkboden ' + ort(r.z));
    r = await gehe(3, -172.6, { rennen: false, bis: z => z.sterne > 0, takte: 100 }); pruef(r.ok, 'Sternlicht unter dem Kiel');
    r = await gehe(3, -181, { rennen: false, bis: z => z.wind && z.y > 35 }); pruef(r.ok, 'Aufwind trägt zurück ' + ort(r.z)); r = await gehe(3, -190, { bis: z => z.boden }); pruef(r.ok && r.z.y > 27.5, 'Wieder auf dem Kiel ' + ort(r.z));
  },
  // ---------- Verstecke im Glockenhof ----------
  async verstecke() {
    await setze(-10, 30.05, 8.2, WEST); await bilder(3); let r = await gehe(-14.8, 5.6, { rennen: false, bis: z => z.boden && z.y < 20 }); pruef(r.ok, 'Hinunter aufs Hängegerüst ' + ort(r.z));
    r = await gehe(-14.2, 4, { rennen: false, bis: z => z.sterne > 0, takte: 100 }); pruef(r.ok, 'Sternlicht am Hängegerüst'); r = await gehe(-14.2, 9, { rennen: false, bis: z => z.wind && z.y > 33 }); r = await gehe(-6, 9.5, { rennen: false, bis: z => z.boden }); pruef(r.ok && Math.abs(r.z.y - 30) < 0.3, 'Aufwind zurück aufs Start-Dach ' + ort(r.z));
    await setze(11.8, 37.05, -56.4, WEST); await bilder(3); r = await gehe(4, -56, { rennen: false, sprung: () => true, doppel: z => z.vy < 2, bis: z => z.boden && z.y > 41.8 }); pruef(r.ok, 'Vom Gerüst auf den Sims unter der Uhr ' + ort(r.z)); r = await gehe(-3.4, -56, { rennen: false, bis: z => z.sterne > 1, takte: 100 }); pruef(r.ok, 'Sternlicht unter der Uhr');
    await setze(-86.3, 38.05, -38.6, OST); await bilder(3); r = await gehe(-82, -38.6, { rennen: false, bis: z => z.sterne > 2, takte: 60 }); pruef(r.ok, 'Taubenschlag');
    await setze(63, 43.05, 90.6, N); await bilder(3); r = await gehe(63, 85, { rennen: false, bis: z => z.sterne > 3, takte: 60 }); pruef(r.ok, 'Sternwarte'); pruef(await p.evaluate(() => JSON.parse(localStorage.getItem('vaultline.sterne.viertel')).length === 4), 'Vier Sternlichter gespeichert');
  },
  async belohnung() {
    await p.evaluate(() => { const g = __tg.funde, b = g.bezirke[1]; for (let i = b.ab; i < b.ab + 18; i++) __tg.sammeln.gefunden.add(i); g.splitter(); for (const s of __tg.geheim.sterne) __tg.geheim.gefunden.add(s.name); g.stern(__tg.geheim.sterne[0]); __tg.geheim.zeichnen(); }); await bilder(3);
    pruef(await p.evaluate(() => __tg.funde.bezirke[1].zeichen.brennt), 'Leuchtfeuer brennt ab 18 Splittern'); pruef(await p.evaluate(() => { let n = 0; __tg.held.innen.traverse(o => { if (o.material?.o?.rolle === 'gold') n++; }); return n > 0; }), 'Goldener Schal nach acht Sternlichtern');
  },
  // jeder Splitter liegt frei (nicht in einer Wand) und der Bezirk stimmt
  async lage() {
    const s = await p.evaluate(async () => { const { R } = await import('/js/physik.js?v=' + document.querySelector('script[src*="einstieg"]').src.split('v=')[1]); const schlecht = []; __tg.sammeln.punkte.forEach((q, i) => { __tg.welt.intersectionsWithShape({ x: q.x, y: q.y, z: q.z }, { x: 0, y: 0, z: 0, w: 1 }, new R.Ball(0.35), c => { if (c.handle !== __tg.kapsel.collider.handle) schlecht.push([i, q.x, q.y, q.z]); return true; }); }); const b = __tg.funde.bezirke; return { n: __tg.sammeln.punkte.length, schlecht, falsch: __tg.sammeln.punkte.filter((q, i) => !b.find(x => i >= x.ab && i < x.bis).in(q)).length }; });
    pruef(!s.schlecht.length && !s.falsch, `${s.n} Splitter liegen frei und im richtigen Bezirk ` + JSON.stringify(s.schlecht) + ' ' + s.falsch);
  },
};
// ---------- mit dem Daumen: eigener Start als Handy, nur der Stick (kein Knopf nötig für Wind und Tuch) ----------
async function mitDaumen() {
  const t = await starten({ kontext: { viewport: { width: 740, height: 320 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } }), q = t.p, cdp = await t.ctx.newCDPSession(q);
  const stick = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ id: 1, x: 130, y: type === 'touchStart' ? 220 : 150 }] });
  const vor = async bis => { await stick('touchStart'); await stick('touchMove'); let z = null; for (let i = 0; i < 260 && !z; i++) { await t.bilder(3); const a = await t.stand(); if (bis(a)) z = a; if (a.sturz) break; } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id: 1, x: 130, y: 150 }] }); await t.bilder(2); return z || await t.stand(); };
  await t.setze(-50, 32.05, -165, N); await t.bilder(5); let z = await vor(z => z.vy > 10); pruef(z.vy > 10, 'Daumen: Sprungtuch am Pier federt ' + ort(z));
  await t.setze(-82, 32.05, -256.4, OST); await t.bilder(5); z = await vor(z => z.wind); for (let i = 0; i < 60; i++) { await t.bilder(3); z = await t.stand(); if (z.y > 51) break; } pruef(z.y > 51, 'Daumen: Aufwind am Leuchtturm trägt, Stick losgelassen ' + ort(z));
  await t.setze(5, 39.05, -106, N); await t.bilder(5);
  const m = await q.evaluate(() => { const r = document.querySelector('#touch .k-pause').getBoundingClientRect(); return { id: 1, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  for (const type of ['touchStart', 'touchEnd']) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [m] }); await q.waitForSelector('#pause', { state: 'visible', timeout: 5000 }); await q.tap('[data-reiter="funde"]'); await q.waitForTimeout(400);
  const e = await q.evaluate(() => { const f = document.querySelector('#funde'), r = f.getBoundingClientRect(), k = [...document.querySelectorAll('#pause button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()); return { da: r.height > 40, quer: document.documentElement.scrollWidth <= innerWidth, knoepfe: k.every(a => a.left >= 0 && a.right <= innerWidth && a.top >= 0 && a.bottom <= innerHeight), n: k.length }; });
  pruef(e.da && e.quer && e.knoepfe, 'Daumen: Liste „Funde“ passt auf ein kleines Handy ' + JSON.stringify(e)); if (process.env.BILD) await q.screenshot({ path: process.env.BILD });
  pruef(!t.fehler.length, 'Daumen: keine Skriptfehler ' + t.fehler.join(' | ')); await t.ctx.close();
}
if (!NUR || NUR.includes('daumen')) { console.log('-- daumen'); try { await mitDaumen(); } catch (e) { pruef(false, 'daumen: ' + e.message.split('\n')[0]); } }
for (const [name, f] of Object.entries(WEGE)) if (!NUR || NUR.includes(name)) { await p.evaluate(() => { __tg.sammeln.zuruecksetzen(); }); console.log('-- ' + name); try { await f(); } catch (e) { pruef(false, name + ': ' + e.message.split('\n')[0]); } await los(); }
pruef(!T.fehler.length, 'Keine Skriptfehler ' + T.fehler.join(' | '));
console.log(ok ? '\nAlles OK' : '\nFEHLER'); process.exit(ok ? 0 : 1);
