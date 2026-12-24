// Prüfung für „Weck die Stadt“: Stadtlicht, Glocke, Lotse, Schwärme, Finale, Liste in der Pause.
// Aufruf im Repo-Ordner: node werkzeuge/test/wecken.mjs [--nur licht,lotse,schwarm,finale,stand]   (Teile einzeln startbar)
import { starten } from './rahmen.mjs';
const arg = process.argv.slice(2), NUR = arg.includes('--nur') ? arg[arg.indexOf('--nur') + 1].split(',') : null;
let ok = true; const pruef = (b, t) => { console.log((b ? 'OK   ' : 'FEHL ') + t); if (!b) ok = false; };
const wert = t => t.p.evaluate(async () => { const { WELT } = await import('/js/stoffe.js?v=' + document.querySelector('script[src*="einstieg"]').src.split('v=')[1]); return { wach: WELT.wach.value, alt: WELT.wachAlt.value, w: WELT.welle.value.w }; });
// n Splitter ab Nummer a als gefunden eintragen, den letzten davon melden
const finde = (t, a, n) => t.p.evaluate(([a, n]) => { for (let i = a; i < a + n; i++) __tg.sammeln.gefunden.add(i); __tg.funde.splitter(); }, [a, n]);
const WEGE = {
  async licht(t) {
    pruef((await wert(t)).wach === 0, 'Am Anfang ist noch kein Fenster geweckt');
    const q = await t.p.evaluate(() => { const p = __tg.sammeln.punkte[0]; return [p.x, p.y, p.z]; }); await t.setze(q[0], q[1] - 0.9, q[2]); await t.bilder(4); let w = await wert(t);
    pruef(w.wach > 0 && w.alt === 0 && w.w < 20, 'Ein Splitter startet die Welle am Fundort'); await t.bilder(600); w = await wert(t); pruef(w.w > 900 && w.alt === w.wach, 'Welle ist durch, der neue Stand gilt überall');
    await finde(t, 0, 24); await t.bilder(5); pruef(!await t.p.evaluate(() => __tg.funde.bezirke[0].zeichen.brennt), '24 von 50: die Glocke schläft noch');
    await finde(t, 24, 1); let hoch = 0, schlaege = 0; await t.p.evaluate(() => { const z = __tg.funde.bezirke[0].zeichen, f = z.beiSchlag; window._s = 0; z.beiSchlag = (...a) => { _s++; f(...a); }; });
    for (let i = 0; i < 90; i++) { await t.bilder(10); hoch = Math.max(hoch, Math.abs(await t.p.evaluate(() => __tg.funde.bezirke[0].zeichen.winkel))); } schlaege = await t.p.evaluate(() => _s);
    pruef(hoch > 0.3 && hoch < 0.45 && schlaege >= 5 && schlaege <= 10, `25 von 50: die Glocke schwingt (${hoch.toFixed(2)}) und schlägt ${schlaege} Mal in 15 s`);
    await t.bilder(900); pruef(Math.abs(await t.p.evaluate(() => __tg.funde.bezirke[0].zeichen.winkel)) < 0.05, 'Danach kommt sie zur Ruhe');
  },
  async lotse(t) {
    await t.setze(0, 30.05, 0); await t.bilder(60); pruef(!await t.p.evaluate(() => __tg.lotse.sichtbar), 'Der Lotse drängt sich nicht sofort auf'); await t.bilder(1200);
    const lage = () => t.p.evaluate(() => { const l = __tg.lotse, f = __tg.steuerung.fuss, z = __tg.sammeln.punkte[l.ziel]; return { da: l.sichtbar, d: l.p.distanceTo(f), zuF: f.distanceTo(z), zuL: l.p.distanceTo(z), ziel: l.ziel, gier: Math.atan2(-(z.x - f.x), -(z.z - f.z)) }; });
    let l = await lage(); pruef(l.da && l.d < 18 && l.zuL < l.zuF, `Er fliegt voraus: ${l.d.toFixed(1)} m vor der Figur, Ziel ${l.ziel} noch ${l.zuF.toFixed(1)} m weit`);
    const z = l.ziel; await t.p.evaluate(z => { const p = __tg.sammeln.punkte[z]; __tg.steuerung.zurueck(__tg.steuerung.fuss.clone().set(p.x + 5, p.y - 0.8, p.z), 0); }, z); await t.bilder(60); l = await lage(); pruef(l.zuL < 5, `Nah am Ziel kreist er darüber (${l.zuL.toFixed(1)} m)`);
    const q = await t.p.evaluate(z => { const p = __tg.sammeln.punkte[z]; return [p.x, p.y, p.z]; }, z); await t.setze(q[0], q[1] - 0.9, q[2]); await t.bilder(90); l = await lage(); pruef(!l.da && l.ziel !== z, 'Nach dem Fund fliegt er davon, das nächste Ziel steht');
    // Tempo: im Windstrom vorn bleiben, ohne wild zu springen
    await t.p.evaluate(() => { __tg.lotse.still = 99; }); await t.setze(108, 40.05, -72, 0); await t.bilder(40); let weit = 0; for (let i = 0; i < 40; i++) { await t.bilder(5); await t.p.evaluate(() => { __tg.lotse.still = 99; }); weit = Math.max(weit, (await lage()).d); } pruef(weit < 45, `Bei 36 m/s höchstens ${weit.toFixed(0)} m entfernt`);
    // Viertel leer: er zeigt ins nächste
    await t.setze(0, 30.05, 0); await finde(t, 0, 50); await t.p.evaluate(() => { __tg.lotse.still = 99; }); await t.bilder(90); l = await lage(); pruef(l.da && l.ziel >= 50, 'Viertel leer: er zeigt ins nächste (Splitter ' + l.ziel + ')');
    await finde(t, 0, 125); await t.p.evaluate(() => { __tg.lotse.still = 99; }); await t.bilder(120); pruef(!await t.p.evaluate(() => __tg.lotse.sichtbar), 'Alles gefunden: der Lotse bleibt weg');
  },
  async schwarm(t) {
    const s = await t.p.evaluate(() => __tg.schwaerme.liste.map(s => [s.m.x, s.m.y, s.m.z, s.voegel.length])); pruef(s.length >= 10 && s.every(q => q[3] === 8), s.length + ' Schwärme sitzen auf ebenen Dächern'); const je = await t.p.evaluate(() => __tg.funde.bezirke.map(b => __tg.schwaerme.liste.filter(s => b.in(s.m)).length)); pruef(je.every(n => n >= 3), 'Schwärme je Viertel: ' + je.join(', '));
    const [x, y, z] = s[0]; await t.setze(x + 5, y + 0.05, z); await t.bilder(20); pruef(!await t.p.evaluate(() => __tg.schwaerme.liste[0].oben), 'Wer ruhig danebensteht, stört sie nicht');
    await t.setze(x + 1, y + 0.05, z); await t.bilder(50); const h = await t.p.evaluate(() => { const s = __tg.schwaerme.liste[0]; return { oben: s.oben, h: Math.min(...s.voegel.map(q => q.p.y - q.h.y)) }; }); pruef(h.oben && h.h > 1.5, `Mittendrin fliegen alle auf (mindestens ${h.h.toFixed(1)} m hoch)`);
    const fern = s.find(q => Math.hypot(q[0] - x, q[2] - z) > 40 && Math.hypot(q[0] - x, q[2] - z) < 200); await t.setze(fern[0] + 5, fern[1] + 0.05, fern[2]); await t.bilder(60 * 28); const r = await t.p.evaluate(() => { const s = __tg.schwaerme.liste[0], f = __tg.steuerung.fuss; return { oben: s.oben, weit: Math.max(...s.voegel.map(q => q.p.distanceTo(q.h))), d: s.m.distanceTo(f) }; }); pruef(!r.oben && r.weit < 0.01 && r.d > 30, `Ist es ruhig, sitzen sie wieder (${r.weit.toFixed(2)} m, Figur ${r.d.toFixed(0)} m weg)`);
  },
  async finale(t) {
    await finde(t, 0, 25); await finde(t, 50, 18); await t.bilder(30); pruef(!await t.p.evaluate(() => __tg.funde.fertig), 'Zwei Viertel wach: noch kein Finale');
    await t.p.evaluate(() => { __tg.funde.zeigen(); }); let txt = await t.p.evaluate(() => document.querySelector('#funde').textContent); pruef(/2 von 3 Vierteln wach/.test(txt) && /Das Windrad steht fast still, noch 20 Splitter/.test(txt) && /Die große Glocke läutet/.test(txt), 'Pause zeigt den Stand und was noch fehlt');
    await finde(t, 85, 20); await t.bilder(60 * 9); const orte = new Set(); for (let i = 0; i < 20; i++) { orte.add(await t.p.evaluate(() => document.querySelector('#ort b').textContent)); await t.bilder(30); }
    pruef(await t.p.evaluate(() => __tg.funde.fertig) && orte.has('Die Stadt ist wach'), 'Drei Viertel wach: Finale mit Meldung (' + [...orte].join(', ') + ')');
    await t.p.evaluate(() => { __tg.funde.zeigen(); }); txt = await t.p.evaluate(() => document.querySelector('#funde').textContent); pruef(/alles leuchtet/.test(txt), 'Pause: alles leuchtet');
  },
  async stand() {   // gespeicherter Stand: alles ist beim Laden sofort wach, ohne Meldungen
    const l = [...Array(25).keys(), ...Array.from({ length: 18 }, (_, i) => 50 + i), ...Array.from({ length: 20 }, (_, i) => 85 + i)], u = await starten({ speicher: { 'vaultline.sammel.viertel': JSON.stringify(l) } });
    pruef(await u.p.evaluate(() => __tg.funde.fertig && __tg.funde.wache === 3 && !__tg.funde.warten.length), 'Gespeicherter Stand: Stadt ist sofort wach'); pruef(Math.abs((await wert(u)).alt - 63 / 125) < 1e-6, 'Fenster passen zum Stand'); pruef(!u.fehler.length, 'Keine Skriptfehler ' + u.fehler.join(' | ')); await u.b.close();
    const h = await starten({ adresse: '?ohnefang&webgl&karte=hochhaus' }); await h.bilder(30); pruef(!h.fehler.length && !(await wert(h)).wach, 'Hochhäuser laufen ohne Stadtlicht wie bisher ' + h.fehler.join(' | ')); await h.b.close();
  },
};
for (const [name, f] of Object.entries(WEGE)) if (!NUR || NUR.includes(name)) {
  console.log('-- ' + name); const t = name === 'stand' ? null : await starten(); try { await f(t); } catch (e) { pruef(false, name + ': ' + e.message.split('\n')[0]); }
  if (t) { pruef(!t.fehler.length, name + ': keine Skriptfehler ' + t.fehler.join(' | ')); await t.b.close(); }
}
console.log(ok ? '\nAlles OK' : '\nFEHLER'); process.exit(ok ? 0 : 1);
