// Prüfung für den Bewegungsfluss: Stehen an Kanten, Sprunghilfe, Überklettern, Lauf gegen Wände, sicherer Punkt.
// Aufruf im Repo-Ordner: node werkzeuge/test/fluss.mjs
import { starten } from './rahmen.mjs';
let ok = true; const pruef = (b, t) => { console.log((b ? 'OK   ' : 'FEHL ') + t); if (!b) ok = false; };
const t = await starten({ speicher: { 'vaultline.kantensprung': 'aus' } }), { p } = t, hilfe = an => p.evaluate(async an => { const g = await import('/js/geraet.js?v=' + document.querySelector('script[src*="einstieg"]').src.split('v=')[1]); g.kanteSetzen(an); }, an);
// Start-Dach: Kante bei z = -12, gegenüber das Dach bei z = -22, dazwischen der Abgrund
await t.setze(0, 30.05, -12.15, 0); await t.bilder(5); const a = await t.stand(); await t.bilder(300); let s = await t.stand(); pruef(Math.abs(s.z - a.z) < 0.01 && s.boden, `Wer auf der Kante steht, bleibt stehen (${(s.z - a.z).toFixed(3)} m)`);
const lauf = async (rennen = true) => { await t.setze(0, 30.05, 2, 0); await t.bilder(5); await t.halte('KeyW'); if (rennen) await t.halte('ShiftLeft'); let sprung = false, tief = 99; for (let i = 0; i < 60; i++) { await t.bilder(3); const q = await t.stand(); tief = Math.min(tief, q.y); if (!q.boden && q.vy > 5) sprung = true; if (q.z < -23 || q.y < 20) break; } await t.los(); return { sprung, tief, z: await t.stand() }; };
let r = await lauf(); pruef(!r.sprung && r.tief < 29, 'Hilfe aus: kein Sprung von selbst');
await t.bilder(150); await hilfe(true); r = await lauf(); pruef(r.sprung && r.z.z < -22 && r.z.y > 24, `Hilfe an: springt an der Kante und kommt drüben an (${r.z.y.toFixed(1)}, ${r.z.z.toFixed(1)})`);
r = await lauf(false); pruef(!r.sprung, 'Hilfe an, aber nur laufend: kein Sprung, man kann sich fallen lassen');
await t.bilder(200); s = await t.stand(); pruef(s.y > 20 && await p.evaluate(() => __tg.sicher.p.z > -11.6 || __tg.sicher.p.z < -22), 'Der sichere Punkt liegt nicht auf der Kante');
// Kiste (1,2 m hoch, ab x = 5) auf dem Start-Dach: ohne Sprung hinüber
await t.setze(2, 30.05, 7, -Math.PI / 2); await t.bilder(5); await t.halte('KeyW', 'ShiftLeft'); let hoch = 0; for (let i = 0; i < 40; i++) { await t.bilder(3); s = await t.stand(); hoch = Math.max(hoch, s.y); if (s.x > 11) break; } await t.los();
pruef(hoch > 31.1 && s.x > 11 && s.v > 10, `Mit Anlauf über die Kiste, ohne Sprungtaste (bis ${hoch.toFixed(1)} m), danach ${s.v.toFixed(1)} m/s`);
// Schräg (30°) an einer Wand entlang geht es weiter, frontal hält sie auf
const w = await p.evaluate(async () => { const { Kapsel, festerQuader } = await import('/js/physik.js?v=' + document.querySelector('script[src*="einstieg"]').src.split('v=')[1]); festerQuader(__tg.welt, { x: 0, y: 200, z: 500 }, { x: 60, y: 0.5, z: 60 }); festerQuader(__tg.welt, { x: 0, y: 205, z: 480 }, { x: 60, y: 5, z: 1 }); return !!Kapsel; });
for (const [grad, min, max] of [[30, 10.5, 13], [90, 0, 2]]) { const g = grad * Math.PI / 180, gier = Math.PI / 2 - g; await t.setze(20, 200.55, 488, gier); await t.bilder(5); await t.halte('KeyW', 'ShiftLeft'); let v = 99; await t.bilder(60); for (let i = 0; i < 20; i++) { await t.bilder(2); v = Math.min(v, (await t.stand()).v); } s = await t.stand(); await t.los(); pruef(w && v >= min && v <= max, `${grad}° in die Wand: ${v.toFixed(1)} m/s`); }
pruef(!t.fehler.length, 'Keine Skriptfehler ' + t.fehler.join(' | ')); console.log(ok ? '\nAlles OK' : '\nFEHLER'); process.exit(ok ? 0 : 1);
