// Szenen und Käfige der Naht. naht.js reicht sie als szenen weiter, kampf.js ruft: bauen (beim Laden), bild (je Bild), ankunft, auf (ein
// Käfig ist zerschlagen), ausblick (auf der Waage gelandet), kommt (die Kleinen sind tot),
// tod (der letzte Schnitt an der Amme).
// Regie-Blatt:
// - Der eine Moment: man steht auf der Waage zwischen den Leuten, und hinter einem geht in der ganzen Wand Reihe um Reihe das Licht aus.
// - Die Ankunft zeigt erst nur Lichter im Dunst. Dass es Fenster sind, sieht man erst, wenn sich darin jemand bewegt.
// - Wer aus dem Käfig kommt, steht auf und bleibt stehen. Niemand jubelt: unten warten sie schon.
// - Das Ende: die Amme fällt vor der Wand auf die Knie, ihr Bauch geht auf, drei leben noch. Erst dann kommt in der Wand das Licht wieder.
import * as T from 'drei';
import { NAMEN, SAETZE, DAMM } from './namen.js?v=r0.7';
import { PALETTE } from './farben.js?v=r0.7';
import { WELT, toon } from './stoffe.js?v=r0.7';

const zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), farbe = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const F = { eisen: farbe(PALETTE.eisen[0]), staub: farbe(PALETTE.staub[0]) }, _q = new T.Quaternion(), _e = new T.Euler();

// ---------- Gefangene ----------
const KLEID = [{ rost: 'leinen', leinen: 'stein3', kohle: 'holz' }, { rost: 'stein3', leinen: 'hell', kohle: 'leder' }, { rost: 'hell', leinen: 'leinen', kohle: 'stein3' }];
export function bauen(K) {
  K.fliegt = []; K.angstZiel = 0;
  K.menschen = K.uebung.map((u, i) => { const f = K.held.klon({ zivil: true, stoff: rolle => toon(KLEID[i % 3][rolle] || rolle, { figur: true, ton: true }) }); f.huelle.position.copy(u.liegt); f.huelle.rotation.y = u.gier + 0.5; K.szene.add(f.huelle); const m = { f, u, frei: false, warte: 0, sitzt: null }; haltung(m, 0.016); return m; });
  for (const u of K.uebung) { u.ruheP = u.netz.position.clone(); u.ruheQ = u.netz.quaternion.clone(); }
}
// Im Käfig sitzt er, danach steht er auf (figur.js, auftreten)
function haltung(m, dt) {
  if (m.warte > 0) m.warte -= dt; const sitzt = !m.frei || m.warte > 0;
  if (sitzt !== m.sitzt) { m.f.auftreten(sitzt ? 'Sarg_sitzen' : null, { dauer: m.sitzt == null ? 0 : 0.7 }); m.sitzt = sitzt; }
  m.f.bild(dt, sitzt ? {} : { tempo: 0, amBoden: true, steigt: false });
}

// ---------- je Bild ----------
export function bild(K, dt, fuss) {
  // Sobald ein Requiem wach ist, löschen sie die Lampen; danach kommen die Lichter langsam wieder
  const angst = K.phase === 'kampf' || K.phase === 'auftritt' ? 1 : K.angstZiel || 0; WELT.angst.value += klemm(angst - WELT.angst.value, -dt * (K.phase === 'kampf' ? 0.12 : 0.2), dt * (K.phase === 'ausblick' ? 0.22 : 0.34));
  if (!(dt > 0)) return;
  // Bei der Ankunft ist die Luft klar, am Trog dichter. Ist die Amme wach, zieht roter Dampf vor die Wand: ihr Umriss hebt sich davon ab
  WELT.weite.value += ((K.E.id === 'amme' && (K.phase === 'kampf' || K.phase === 'auftritt') ? 250 : K.E.id === 'naht' ? 440 : 360) - WELT.weite.value) * Math.min(1, dt * 0.5);
  for (const [i, u] of K.uebung.entries()) {
    const m = K.menschen[i]; if (m.bauch) { ausDemBauch(K, m, dt); continue; } const l = u.p.distanceTo(fuss), zu = u.zustand === 'an'; if (zu === m.frei) { m.frei = !zu; if (zu) m.warte = 0; }
    m.f.huelle.visible = l < 58; const schatten = l < 26; if (schatten !== m.schatten) { m.schatten = schatten; m.f.huelle.traverse(o => { if (o.isMesh && o.name !== 'Umriss') o.castShadow = schatten; }); } if (m.f.huelle.visible) haltung(m, dt);
    if (zu) { const t = (K.zeitT + i * 1.7) % 4.2, s = [0, 0.3].reduce((a, b) => a + (t > b && t < b + 0.2 ? Math.sin((t - b) / 0.2 * Math.PI) : 0), 0); u.netz.position.copy(u.ruheP); u.netz.quaternion.copy(u.ruheQ).multiply(_q.setFromEuler(_e.set(s * 0.02, 0, s * 0.025))); if (s > 0 && !u.schlug) { const n = klemm(1.2 - l / 90); if (n > 0 && !K.regie) K.ton.klopfen(n); } u.schlug = s > 0; }
  }
  for (let i = K.fliegt.length - 1; i >= 0; i--) { const d = K.fliegt[i], n = d.u.netz; d.t += dt; d.v.y -= 16 * dt; n.position.addScaledVector(d.v, dt); n.quaternion.premultiply(_q.setFromEuler(_e.set(d.w.x * dt, d.w.y * dt, d.w.z * dt))); if (d.t > 4.5 || d.u.zustand === 'an') { K.fliegt.splice(i, 1); if (d.u.zustand !== 'an') n.visible = false; } }
}

// ---------- Ankunft ----------
export function ankunft(K) {
  const O = K.ort.ORTE.ankunft, a = O.p; K.anzeige.neu(); let titel = false; K.kam.gier = O.blick; K.kam.nick = -0.04;
  const ab = K.kam.sollAbstand, hinter = [a.x + 0.55, a.y + 1.95, a.z + ab], vorn = [a.x + 0.55, a.y + 3, a.z - 60];
  K.szeneAn([[0, [4, 31, 170], [0, 66, -130], 46], [5, [8, 44, 118], [0, 74, -130], 42], [5.02, [-19, 49, -84], [-66, 55, -108], 46], [9.6, [-33, 50, -86], [-74, 54, -106], 38],
    [9.62, [-7, 47.5, -84], [-24, 41, -108], 42], [14, [-13, 46, -88], [-24.5, 40.6, -108], 34],
    [14.02, [hinter[0], hinter[1] + 1.4, hinter[2] + 3.4], vorn, 50], [18.4, hinter, vorn, K.kam.grundSicht]], { welt: true, dauer: 18.4, skipAb: 0.5,
    bild: t => { const z = DAMM.find(v => t >= v[0] && t < v[1]); K.anzeige.untertitel(z?.[2] || ''); if (!titel && t > 14.4) { titel = true; K.anzeige.ort(NAMEN.naht, NAMEN.nahtUnter); } },
    ende: () => { K.anzeige.untertitel(''); K.kam.gier = O.blick; K.kam.nick = -0.04; K.gesagt.naht = false; K.beginn(); } });
}

// ---------- Ein Käfig ist auf ----------
export function auf(K, z) {
  const i = K.uebung.findIndex(u => u.p === z.p), u = K.uebung[i], m = K.menschen[i], rest = K.uebung.filter(q => q.zustand === 'an').length, erster = !K.gesagt.kaefig, v = K.S.v, sg = Math.sin(u.gier), cg = Math.cos(u.gier);
  u.netz.visible = true; K.fliegt.push({ u, t: 0, v: new T.Vector3(sg * 5 - cg * 9 + v.x * 0.15, 8, cg * 5 + sg * 9 + v.z * 0.15), w: new T.Vector3(zuf(-2, 2), zuf(-2, 2), zuf(3, 6)) }); m.frei = true; m.warte = erster ? 1.9 : 0.5;
  const p = u.p; for (let k = 0; k < 20; k++) K.fx.keil(p.x + zuf(-1.4, 1.4), p.y + zuf(-1, 1), p.z + zuf(-1.2, 1.2), zuf(-4, 4) + sg * 5, zuf(2, 9), zuf(-4, 4) + cg * 5, zuf(0.05, 0.12), zuf(0.3, 1), zuf(0.8, 1.6), { f: F.eisen, glut: 0, g: 20, zieh: 0.5 });
  if (!erster) { K.ton.atem(0.8); K.anzeige.zeile(rest ? 'Noch ein Mensch' : 'Alle drei sind frei', rest ? 'Ein Käfig ist noch zu' : 'Weiter zur Waage'); K.anzeige.sagen(NAMEN.alte, SAETZE.naht.auf[rest ? 1 : 2], 1); return; }
  K.gesagt.kaefig = true; K.anzeige.still(); K.zeitlupe = null;
  const am = (q, h, w) => [u.liegt.x + q * cg + w * sg, u.liegt.y + h, u.liegt.z - q * sg + w * cg], F0 = K.S.fuss.clone(), V0 = v.clone(); let a = 0;
  K.szeneAn([[0, am(3.4, 3.2, 6.6), am(0, 0.8, 0), 46], [1.5, am(2.4, 2, 4.4), am(0, 0.9, 0), 38], [4.2, am(1.5, 1.7, 2.9), am(0, 1.35, 0), 34], [4.22, am(7, 4.5, 11), am(0, 1.6, 0), 40], [7.4, am(12, 9, 21), am(0, 0.4, 0), 40]], { welt: true, dauer: 7.4, skipAb: 0.9,
    bild: t => { K.anzeige.untertitel(t > 1.6 && t < 4 ? SAETZE.naht.zahl : t > 4.5 ? SAETZE.naht.wende : ''); if (!a && t > 0.8) { a = 1; K.ton.atem(1); } if (a === 1 && t > 4.4) { a = 2; K.ton.herz(); } },
    ende: () => { K.anzeige.untertitel(''); K.S.v.copy(V0); K.S.vy = 9; K.S.amBoden = false; K.S.schwebe = 0.9; K.haken.gas = 1; const n = K.wohin; if (n) { K.kam.gier = Math.atan2(-(n.x - F0.x), -(n.z - F0.z)); K.kam.nick = -0.06; } K.anzeige.zeile('Frei', rest ? 'Zwei Käfige sind noch zu' : ''); if (rest) K.anzeige.sagen(NAMEN.alte, SAETZE.naht.auf[0], 0.8); } });
}

// ---------- Die Kleinen sind tot: hinten im Dunst liegt, wer sie großgezogen hat. Gibt wahr zurück, wenn die Szene läuft ----------
export function kommt(K) {
  if (K.E.id !== 'amme') return false; const G = K.G, S = K.S.fuss, m = G.mass, cg = Math.cos(G.gier) * m, sg = Math.sin(G.gier) * m, bei = (a, h, b) => [G.ort.x + a * cg + b * sg, h * m, G.ort.z - a * sg + b * cg]; K.angstZiel = 0; K.anzeige.still(); let da = false;
  K.szeneAn([[0, [10, 40, -30], [-20, 60, -130], 50], [3.4, [6, 45, -44], [-24, 64, -130], 44], [3.42, bei(20, 2.2, 13), bei(0, 3, -4), 50], [7.8, bei(13, 1.6, 17), bei(0, 4.4, -6), 44]], { welt: true, dauer: 7.8, skipAb: 0.5,
    bild: t => { K.anzeige.untertitel(t > 0.4 && t < 3.2 ? SAETZE.zehnt.klein : t > 3.9 ? SAETZE.zehnt.gross : ''); if (!da && t > 4.6) { da = true; K.ton.atem(1); K.ton.herz(); } },
    ende: () => { K.anzeige.untertitel(''); K.S.schwebe = 0.9; K.S.vy = 5; K.S.amBoden = false; K.haken.gas = 1; K.kam.gier = Math.atan2(-(G.ort.x - S.x), -(G.ort.z - S.z)); K.kam.nick = -0.06; K.beginn(); } });
  return true;
}

// ---------- Auf der Waage: Fütterungszeit ----------
export function ausblick(K) {
  const S = K.S.fuss, G = K.trupp[0], y = K.ort.STEG, x = G.ort.x - S.x, z = G.ort.z - S.z, l = Math.hypot(x, z) || 1, ux = x / l, uz = z / l, cg = Math.cos(G.gier) * G.mass, sg = Math.sin(G.gier) * G.mass, bei = (a, h, b) => [G.ort.x + a * cg + b * sg, h * G.mass, G.ort.z - a * sg + b * cg];
  K.phase = 'ausblick'; K.anzeige.still(); K.gesagt.zehnt = true; K.angstZiel = 0; let horn = false;
  K.szeneAn([[0, [-0.6, y + 2, -97.2], [-12.6, y + 1.8, -111], 42], [2.8, [-2.2, y + 1.8, -98.8], [-12.4, y + 1.5, -110.4], 36],
    [2.82, [4, 30, -34], [0, 66, -130], 58], [7.2, [2, 34, -46], [0, 70, -130], 52], [7.22, bei(-18, 9, 20), bei(0, 3, -4), 48], [10.4, bei(-13, 7, 17), bei(0, 3.4, -5), 42]], { welt: true, dauer: 10.4, skipAb: 0.5,
    bild: t => { K.S.v.set(0, 0, 0); if (!horn && t > 1.7) { horn = true; K.ton.atem(1); K.angstZiel = 1; } K.anzeige.untertitel(t > 0.4 && t < 2.7 ? SAETZE.naht.ausblick : t > 3.2 && t < 7 ? SAETZE.naht.dunkel : t > 7.4 ? SAETZE.naht.trog : ''); },
    ende: () => { K.anzeige.untertitel(''); K.phase = 'weg'; K.weiter(); K.kam.gier = Math.atan2(-(G.ort.x - S.x), -(G.ort.z - S.z)); K.kam.nick = -0.12; K.anzeige.sagen(NAMEN.alte, SAETZE.zehnt.beginn, 0.6); } });
}

// ---------- Der letzte Schnitt an der Amme. nah = die Kamera am Nacken, dann steht sie vor der Wand und geht auf die Knie ----------
const AB = 1.5, ENDE = new T.Vector3(0, 0, -54);   // ab hier fällt sie; hier steht nichts im Weg, die Waage hängt genau darüber
export function tod(K, nah, zeit) {
  if (K.E.id !== 'amme') return false; const G = K.G, m = G.mass, c = G.M.daten('Tod'), auf = AB + (c.bauchauf ?? 8.9), wach = auf + 3, licht = auf + 7.6, lang = licht + 5; let da = false, offen = false, fertig = false, puls = 0; K.angstZiel = 1;
  const fallen = () => { if (da) return; da = true; G.p.copy(ENDE); G.gier = 0; K.regie?.p.copy(ENDE); if (K.regie) K.regie.g = 0; K.S.zurueck(new T.Vector3(15, 0, -20), 0); K.S.lenker = () => { K.S.v.set(0, 0, 0); K.S.tempoEcht = 0; return 0; }; for (const n of G.paar) G.zone(n).setzen('zerschlagen'); G.fallen(); K.ausbluten(G, 4.4); K.verbluten(G, 3); K.zeitlupe = null; K.ton.knarren(1.6, 0.5); };
  const oeffnen = () => { if (offen) return; offen = true; const p = G.M.punkt('Mund', new T.Vector3()); K.ton.fleisch(1, m); K.ton.platschen(1); K.blut.schwall(p, new T.Vector3(0, -0.2, 1), 1, m); K.blut.strahl({ wo: v => G.M.punkt('Mund', v), hin: v => v.set(0, -0.7, 0.7), m: 1.4 * m, kraft: 0.8, dauer: 3, takt: 1.3 });
    for (const [i, x] of [-3.4, 0.6, 3.9].entries()) { const q = K.menschen[i]; q.bauch = { t: -0.35 * i, von: new T.Vector3(ENDE.x + x * 0.5, 5.2 * m, ENDE.z + 2 * m), nach: new T.Vector3(ENDE.x + x, 0.05, ENDE.z + (6.6 + (i % 2) * 0.7) * m), wach: 2.7 + i * 1.3, liegt: false }; q.sitzt = null; } };
  const ansagen = () => { if (fertig) return; fertig = true; K.angstZiel = 0; K.ton.erloest(); K.geschafft(zeit); };
  K.szeneAn([...nah.map(([t, a, z, f]) => [t, a.map(q => q * m), z.map(q => q * m), f]), [AB + 0.02, [26, 3, 64], [0, 32, 0], 56], [7.2, [20, 5, 56], [0, 19, 2], 50], [7.22, [-15, 24, 38], [0, 24, 2], 44], [auf - 0.5, [-10, 21, 34], [0, 19, 2], 38],
    [auf - 0.48, [9, 13, 34], [0, 17.5, 3], 46], [auf + 1, [7.5, 12, 30], [0, 16.5, 4], 40], [wach, [6, 4, 30], [0, 5, 8], 46], [wach + 0.02, [-6.5, 1.5, 26.5], [0.6, 1.5, 17], 42], [licht, [-4.2, 1.7, 25], [0.8, 1.7, 17], 36], [licht + 0.02, [9, 2.4, 39], [0, 22, -10], 58], [lang, [13, 7, 52], [0, 34, -20], 58]], { dauer: lang, skipAb: 2.4, still: false,
    bild: (t, dt) => { if (t > AB) fallen(); if (t > auf) oeffnen(); if (t > licht + 0.8) ansagen(); if (t > 7.4 && t < auf && (puls -= dt) <= 0) { puls = 1.1; K.ton.herz(); } K.anzeige.untertitel(t > auf - 2.4 && t < auf + 1.4 ? SAETZE.amme.drin : t > wach + 1.6 && t < licht - 0.2 ? SAETZE.amme.drei : ''); },
    ende: () => { fallen(); oeffnen(); ansagen(); K.anzeige.untertitel(''); K.phase = 'ende'; const f = K.S.fuss; K.kam.gier = Math.atan2(-(ENDE.x - f.x), -(ENDE.z - f.z)); K.kam.nick = -0.02; } });
  return true;
}
// Wer aus dem Bauch fällt, bleibt erst liegen, setzt sich auf und steht. Beim nächsten Anlauf sitzt er wieder im Käfig
function ausDemBauch(K, m, dt) {
  const q = m.bauch, h = m.f.huelle; if (K.phase !== 'tod' && K.phase !== 'ende') { m.bauch = null; m.sitzt = null; h.position.copy(m.u.liegt); h.rotation.set(0, m.u.gier + 0.5, 0); return; }
  q.t += dt; h.visible = q.t > 0; if (q.t <= 0) return; const u = Math.min(1, q.t / 1.15), zeig = (n, d) => { if (q.zeigt !== n) { q.zeigt = n; m.f.auftreten(n, { dauer: d }); } };
  h.position.lerpVectors(q.von, q.nach, u); h.position.y = q.von.y + (q.nach.y - q.von.y) * u * u; h.rotation.set(0, 0.4 - q.nach.x * 0.12, 0);
  if (u >= 1 && !q.liegt) { q.liegt = true; K.ton.platschen(0.7); K.blut.lache(q.nach.x, q.nach.z, 2.6, { y: 0, zeit: 1.6 }); K.blut.schwall(q.nach, new T.Vector3(0, 1, 0), 0.6, 1); }
  zeig(u < 1 ? 'Schlaff' : q.t < q.wach ? 'Sarg_liegen' : q.t < q.wach + 1.5 ? 'Sarg_sitzen' : null, u < 1 ? 0 : 0.6); m.f.bild(dt, q.zeigt ? {} : { tempo: 0, amBoden: true, steigt: false });
}
