// Erwachen eines Requiems: Kamerafahrt, Ton, Staub und Licht zum Clip „Auftritt“ (riese.js, Zeiten aus daten('Auftritt')).
// Regie-Blatt:
// - Der eine Moment: es liegt aufgebahrt wie im Grab und klappt aus der Hüfte starr hoch, ohne Hände, ohne Schwung. Danach nichts. Stille.
// - Die Kamera bewegt sich beim Aufklappen nicht. Erst der Kopf, der sich zu uns dreht, holt sie heran.
// - Aufstehen von ganz unten und ganz nah am Boden, damit man die Masse spürt; die letzte Einstellung steht hinter dem Spieler und geht
//   ohne Schnitt in die Spielkamera über.
import * as T from 'drei';
import { NAMEN } from './namen.js?v=r0.7';
import { PALETTE } from './farben.js?v=r0.7';
import { freieStrecke } from './physik.js?v=r0.7';

const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), zuf = (a, b) => a + Math.random() * (b - a), farbe = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const F = { staub: farbe(PALETTE.staub[1]), erde: farbe(PALETTE.rinde[2]), holz: farbe(PALETTE.rinde[1]), laub: farbe(PALETTE.laub[1]) };
// Spieltempo des Clips und Orte des Kopfs im Rahmen des Riesen (x quer, y hoch, z nach vorn, Maß 26 m hoch): liegend, sitzend, stehend, beim Schrei
const ART = {
  omen: { tempo: 1.12, liegt: [0, 2.6, -16], sitzt: [0, 11.9, -6.4], steht: [0, 18.6, 3.3], schrei: [0, 19.6, 1], breit: 1 },
  schmal: { tempo: 1.2, liegt: [0, 1.9, -16], sitzt: [0, 11.1, -6.4], steht: [0, 18.2, 3.6], schrei: [0, 19.6, 1], breit: 0.92 },
  vier: { tempo: 0.95, liegt: [0, 4.9, -24.5], sitzt: [0, 19.1, -9.8], steht: [0, 15.5, 7.8], schrei: [0, 27.5, -4.5], breit: 1.5 },
  // Der Küster: „Kopf“ ist die Laterne, rumpf der Oberkörper beim Aufsetzen. Die Kantorin steht als Baum da (erst: eigene erste Einstellung, waechst: eigene beim Aufstehen) und wird mehr von vorn gezeigt, durch den Spalt im Schleier (quer)
  hoch: { tempo: 1.4, liegt: [0.5, 4.2, -7], sitzt: [-3.1, 5.6, 5], rumpf: [0, 9.4, -5], steht: [0, 31, 3], schrei: [0, 32.2, 4], breit: 1.25 },
  weide: { tempo: 1.12, liegt: [0, 16, 7], sitzt: [0.5, 17.5, 5.6], steht: [0, 21.5, 3.3], schrei: [0, 22.6, 0.4], breit: 1.1, quer: 0.3, erst: [[17, 2.2, 31], [0, 12.5, 0], [13, 2.2, 24], [0, 13.5, 3]] },
  // Der Prior kniet als Standbild im Gebet, wächst beim Aufstehen aus dem Boden und breitet die hinteren Arme aus: Kamera weiter weg, erste Einstellung auf Maske und gefaltete Hände
  prior: { tempo: 1.15, liegt: [0, 12.6, 7.6], sitzt: [0.4, 16.9, 3.6], steht: [0, 20, 2.4], schrei: [0, 21.4, 1.2], breit: 1.15, erst: [[13, 6.5, 24], [0, 12.6, 4], [7.5, 8.5, 20], [0, 13, 5]], waechst: [[10, 3, 24], [0, 13.5, 1], [7, 1.6, 31], [0, 16, 0]] },
  // Die Amme sitzt mit dem Bauch im Schoß, die Arme darum. Darin bewegt sich etwas, bevor sie selbst den Kopf hebt: erste Einstellung auf die Rippen
  amme: { tempo: 1.2, liegt: [0, 11.4, 1.4], sitzt: [0, 14.4, -0.5], rumpf: [0, 9.6, -2], steht: [0, 20.4, 3.5], schrei: [0, 21.6, 1.3], breit: 1.15, erst: [[8.2, 12.2, 10.5], [0.8, 9.8, 0], [5.6, 8.6, 8.4], [1.4, 8.4, 0.4]], waechst: [[11, 2.4, 24], [0, 10.5, 1], [8, 1.6, 31], [0, 15.5, 0]] },
  // Der Bruder hängt in seiner Hülle unter dem Herzen: erst sie von unten, dann reißt sie, er fällt heraus und kommt hockend auf. Er schreit mit zugenähtem Mund
  bruder: { tempo: 1.12, liegt: [0, 19.9, 7.4], sitzt: [0, 10.2, 8.7], rumpf: [0, 15.4, 3.4], steht: [0, 18.8, 3.2], schrei: [0, 17, 4], breit: 1.15, erst: [[13, 1.6, 27], [0, 15.5, 4.5], [9.5, 1.4, 24], [0, 14.5, 4.5]], faellt: [[21, 3, 27], [0, 16.5, 3], [19, 2.6, 24], [0, 7, 4]], waechst: [[10, 2.6, 24], [0, 11, 2], [8, 1.6, 30], [0, 16.5, 0]] },
};
const _a = new T.Vector3(), _b = new T.Vector3(), _n = new T.Vector3();

// K: der Kampf (kampf.js). Setzt die Phase, spielt die Szene und übergibt am Ende an den Kampf. Beim zweiten Versuch geht es sofort los
export function auftritt(K) {
  const G = K.G, art = G.name, id = K.E.id, S = K.S; K.gesehen ||= {};
  // Blick der Spielkamera auf das Requiem
  const schau = () => ({ gier: Math.atan2(-(G.p.x - S.fuss.x), -(G.p.z - S.fuss.z)), nick: klemm(Math.atan2(13 * G.mass - S.fuss.y, Math.hypot(G.p.x - S.fuss.x, G.p.z - S.fuss.z)), -0.5, 0.4) });
  const andere = K.trupp.filter(g => g !== G), an = frisst => { K.phase = 'kampf'; K.uhr = 0; for (const g of K.trupp) g.wach(g === frisst); K.schonT = 1.2; const s = schau(); K.kam.gier = s.gier; K.kam.nick = s.nick; K.anzeige.kampf(true); };
  if (K.gesehen[id]) { for (const g of K.trupp) g.neu(true); K.anzeige.still(); an(); K.anzeige.name(NAMEN[id]); return; }
  K.phase = 'auftritt'; K.gesehen[id] = true; K.anzeige.still();

  const A = ART[art] || { ...ART.omen, ...G.M.auftrittOrte }, c = G.M.daten('Auftritt'), tp = A.tempo, m = G.mass, w = A.breit, z = t => t / tp, tief = 1 / Math.sqrt(m);
  const a0 = z(c.aufsitz[0]), a1 = z(c.aufsitz[1]), dr = z(c.dreh), au = z(c.augen), st = z(c.stehen), br = z(c.stoss[0]), be = z(c.stoss[1]), ende = z(c.dauer) - 0.1;
  // Womit es gleich frisst, und wie es dabei dasteht
  const M_ = G.mahlzeiten.length && !G.zugenaeht ? G.mahlzeiten[Math.floor(Math.random() * G.mahlzeiten.length)] : null, Z = M_?.zeiten, haut = (...t) => G.umriss(M_.name, t); let U = null;
  if (M_) U = { griff: haut(Z.g - 0.4, Z.g), zug: haut(...[0.25, 0.5, 0.75, 0.95].map(u => Z.g + u * (Z.b - Z.g))), biss: haut(Z.b - 0.25, Z.b + 0.1, Z.b + 0.8), rest: haut(Z.b + 1, Z.e), lauf: Z.fl ? haut(Z.fl - 0.8, Z.fl + 0.2, Z.fl + 1.3) : null };
  G.aufwachen(null, tp); for (const g of andere) g.aufwachen(null, tp * 0.94);   // mehrere erwachen miteinander, nicht im Gleichschritt

  // ---------- Kamera: je Einstellung [von, bis, Lage und Ziel am Anfang, am Ende, Sichtfeld]. Ist der Blick verstellt, wird gespiegelt oder näher gerückt ----------
  const p = (o, x, y, h) => [o[0] + x * w, Math.max(1.1 / m, o[1] + y * w), o[2] + h * w], L = A.liegt, I = A.sitzt, B = A.rumpf || I, Q = A.quer || 1, H = A.steht, R = A.schrei, auf = dr + 0.95;
  const T_ = [
    [0, a0 - 0.12, ...(A.erst || [p(L, 13.5, 8.4, 6.5), p(L, 0, 1, 2.8), p(L, 11.5, 7, 3.6), p(L, 0, 1, 1.6)]), 44, 40],                                          // Maske und gefaltete Hände
    [a0 - 0.12, dr - 0.75, ...(A.faellt || [[18 * w, 3.2 * w, 11 * w], [0, B[1] * 0.68, B[2] - 1 * w], [16.6 * w, 3 * w, 10.4 * w], [0, B[1] * 0.74, B[2] - 0.6 * w]]), 54, 50],   // starr hoch, Kamera steht
    [dr - 0.75, auf, p(I, 6.4 * Q, 0.2, 10.4), p(I, 0, 1.7, 0.6), p(I, 5.4 * Q, 0.5, 8.6), p(I, 0, 1.9, 0.6), 38, 34],                                     // der Kopf dreht sich zu uns
    [auf, st + 0.75, ...(A.waechst || [[9 * w, 1.5, 17 * w], [0, B[1] * 0.8, B[2] + 2], [7 * w, 1.5, 19 * w], [0, H[1] * 0.9, H[2]]]), 54, 62],                                // Aufstehen von unten
    [st + 0.75, be + 0.1, p(R, 3.4 * Q, -6.4, 14.5), p(R, 0, -0.4, 0), p(R, 1.8 * Q, -4.2, 11), p(R, 0, 0, 0), 54, 47],                                    // Schrei
  ];
  const welt = K.haken?.welt, ohne = K.haken?.ohne, gier = G.gier, cg = Math.cos(gier), sg = Math.sin(gier), inWelt = (v, q) => v.set(G.p.x + (q[0] * cg + q[2] * sg) * m, q[1] * m, G.p.z + (-q[0] * sg + q[2] * cg) * m);
  const frei = (von, nach) => { if (!welt) return true; inWelt(_a, nach); inWelt(_b, von); _n.subVectors(_b, _a); const l = _n.length(); return freieStrecke(welt, _a, _n.divideScalar(l), l, ohne) > l - 0.4; };
  const seite = (q, s) => [q[0] * s, q[1], q[2]], naeher = (q, z, f) => q.map((x, i) => z[i] + (x - z[i]) * f), bahn = [];
  for (const [t0, t1, a, za, b, zb, f0, f1] of T_) {
    let s = 1, f = 1; suche: for (const k of [1, 0.8, 0.62, 0.48]) for (const v of [1, -1]) if (frei(naeher(seite(a, v), za, k), za) && frei(naeher(seite(b, v), zb, k), zb)) { s = v; f = k; break suche; }
    const weiter = f0 => Math.min(75, 2 * Math.atan(Math.tan(f0 * Math.PI / 360) / f ** 0.7) * 180 / Math.PI);
    bahn.push([t0, naeher(seite(a, s), za, f), za, weiter(f0)], [t1 - 0.001, naeher(seite(b, s), zb, f), zb, weiter(f1)]);
  }
  // Es hat Hunger: gleich nach dem Schrei holt es sich den Ersten. Erst liegen wir neben ihm im Dreck, dann vor dem Maul
  const t1 = be + 0.1, tm = 1.12; let t9 = t1, biss9 = 1e9, mahl = null, bespritzt = false;
  if (M_) {
    const f = M_.c.opfer?.[0] || { greift: M_.c.fressen[0], biss: M_.c.fressen[2], faellt: M_.c.fressen[3] }, g = t1 + f.greift / tm, b = t1 + f.biss / tm, e = Math.max(b + 1.3, Math.min(b + 2.6, t1 + (f.faellt ?? f.biss + 1.2) / tm + 0.7)), h = M_.hand, u = M_.mund, dick = 1.25 * w, vorn = Math.atan2(h.x, h.z);
    // Platz suchen, von dem aus kein Arm und kein Baum davor ist. gern: gewünschter Winkel, alt: Winkel der Einstellung davor (gleiche Seite, aber deutlich anders)
    const platz = (z, L, gern, weit, hoch, alt = null) => {
      let best = null, wert = 1e9; for (let i = -10; i <= 10; i++) for (const d of weit) for (const y of hoch) {
        const v = i * 0.262, q = [z[0] + Math.sin(v) * d * w, Math.max(1 / m, z[1] + y * w), z[2] + Math.cos(v) * d * w]; let k = Math.abs(Math.atan2(Math.sin(v - gern), Math.cos(v - gern))) * 0.5 + Math.abs(d - weit[0]) * 0.06 + Math.abs(y - hoch[0]) * 0.08 + Math.max(0, Math.abs(v) - 1.4) * 2; if (alt != null) k += (v * alt < 0 ? 0.25 : 0) + (Math.abs(v - alt) < 0.45 ? 0.6 : 0);
        const ax = z[0] - q[0], ay = z[1] - q[1], az = z[2] - q[2], ll = ax * ax + ay * ay + az * az; for (const b of L) { const s = ((b.x - q[0]) * ax + (b.y - q[1]) * ay + (b.z - q[2]) * az) / ll; if (s > 0.8) continue; const c = klemm(s), r = Math.hypot(q[0] + ax * c - b.x, q[1] + ay * c - b.y, q[2] + az * c - b.z), nah = dick * (2.3 - 1.5 * c); if (r < nah) k += (nah - r) / nah * 0.22; }
        if (k < wert && (frei(q, z) || (k += 2) < wert)) { wert = k; best = { q, v }; }
      } return best;
    }, boden = [h.x, Math.min(h.y, 1.2), h.z], maul = [u.x, u.y, u.z];
    const a0_ = M_.maul, naht = b - 0.35 - (g + 0.35) > 0.55, tb = naht ? g + (M_.schnappt ? 0.22 : 0.35) : b - 0.35, fl = M_.aus && t1 + M_.c.fliesst[0] / tm, tc = b + (fl && fl - b < 1.4 ? 0.8 : 1.1), E = M_.aus, drueben = h.x > 0 ? -1 : 1;                 // von der anderen Seite als der Arm, sonst verdeckt er alles
    const A_ = platz(boden, U.griff, vorn, [6, 8, 10], [1.2, 2.6, 4]), B_ = platz([M_.dran.x, M_.dran.y, M_.dran.z], U.zug, M_.schnappt ? 0.75 : drueben * 0.8, M_.schnappt ? [7, 8.5, 5.5] : M_.lang ? [9, 11, 7.5] : [12, 14, 9.5], M_.schnappt ? [-1, 0.6, -2.4] : [-2, 0, 2]), C_ = platz(maul, U.biss, drueben * 0.45, [7.5, 9, 6], [-2.4, 0, 1.6], B_.v), D_ = platz([0, u.y * 0.62, h.z * 0.4], U.rest, C_.v, [19, 23, 16], [1.5 - u.y * 0.62, 4 - u.y * 0.62]);
    // Hand und Maul bewegen sich: der Blick geht ihnen nach
    const kn = f.knoten || M_.c.beute || 'Faust_R', mn = M_.c.mund || 'Mund', _k = new T.Vector3(), am = inWelt(new T.Vector3(), [h.x, 0.6, h.z]), ort = (n, v) => G.M.punkt(n, v) || G.M.punkt('Kopf', v);
    const greifend = v => ort(kn, v).lerp(am, mahl && mahl.opfer[0].da ? 0 : 0.7), zwischen = x => v => ort(mn, v).lerp(ort(kn, _k), x), ganz = v => { ort(mn, v); return v.lerp(_k.copy(G.p).setY(0), 0.3); }, unten = v => { ort('Ausfluss', v); v.y -= 2.6 * m; return v; };
    const L_ = [[t1, tb, A_.q, boden, 64, 54, greifend]]; if (naht) L_.push([tb, b - 0.35, B_.q, maul, 54, 46, zwischen(M_.schnappt ? 1 : 0.6)]); L_.push([b - 0.35, tc, C_.q, maul, 52, 47, zwischen(0.2)]);
    // Fließt es unten wieder heraus, gehört der letzte Blick dorthin, sonst dem, was aus der Hand fällt
    if (!fl || fl - tc > 0.7) { const bis = Math.max(fl ? fl + 0.4 : e, tc + 1.3); L_.push([tc, bis, D_.q, maul, 60, 56, ganz]); t9 = bis; } else t9 = tc;
    if (fl) { const F_ = platz([E.x, E.y - 1.5, E.z], U.lauf, 0.5, [15, 18, 12], [-5, -8, -2]), bis = Math.max(t9 + 2.4, Math.min(fl + 3.2, t1 + M_.c.fliesst[1] / tm)); L_.push([t9, bis, F_.q, [E.x, E.y, E.z], 54, 50, unten]); t9 = bis; }
    for (const [t0, t2, q, z, f0, f1, folgt] of L_) bahn.push([t0, naeher(q, z, 1.07), z, f0, folgt], [t2 - 0.001, q, z, f1]);
    biss9 = b;
  }
  const schluss = M_ ? t9 + 1.5 : ende;
  // Letzte Einstellung: hinter dem Spieler, endet genau in der Spielkamera
  { const s = schau(), n = klemm(s.nick, -0.5, 0.12), ab = K.kam.sollAbstand, si = Math.sin(s.gier), co = Math.cos(s.gier), cn = Math.cos(n), e = S.fuss, nah = [e.x + si * cn * ab + co * 0.55, Math.max(e.y + 0.5, e.y + 1.95 - Math.sin(n) * ab), e.z + co * cn * ab - si * 0.55], fern = [nah[0] - si * 40, nah[1] + 40 * Math.tan(s.nick), nah[2] - co * 40];
    const um = q => { const x = (q[0] - G.p.x) / m, h = (q[2] - G.p.z) / m; return [x * cg - h * sg, q[1] / m, x * sg + h * cg]; }, weg = [nah[0] + si * 3.2, nah[1] + 0.9, nah[2] + co * 3.2];
    bahn.push([t9, um(weg), um(fern), K.kam.grundSicht - 6], [schluss, um(nah), um(fern), K.kam.grundSicht]); }

  // ---------- Ton, Staub, Licht: jeder Eintrag einmal ----------
  const fx = K.fx, ort = n => G.M.punkt(n, _a), krumen = (n, zahl, r = 2, hoch = 0) => { const q = ort(n); if (!q) return; for (let i = 0; i < zahl; i++) fx.ballen(q.x + zuf(-r, r) * m, q.y + zuf(-0.5, 1) * m, q.z + zuf(-r, r) * m, zuf(-1.2, 1.2), zuf(-1, 1) + hoch, zuf(-1.2, 1.2), zuf(0.1, 0.26) * (0.5 + m * 0.5), zuf(1.1, 2.4), { a: 1.2, f: [F.erde, F.holz, F.laub][i % 3], wachs: 0.8, g: 9, zieh: 0.5 }); };
  const wolke = (n, zahl, st = 1) => { const q = ort(n); if (!q) return; for (let i = 0; i < zahl; i++) { const v = i / zahl * 6.283 + zuf(-0.2, 0.2); fx.ballen(q.x + Math.cos(v) * 2 * m, Math.max(0.4, q.y - 2 * m), q.z + Math.sin(v) * 2 * m, Math.cos(v) * zuf(3, 8) * st, zuf(0.4, 2), Math.sin(v) * zuf(3, 8) * st, zuf(0.9, 1.7) * m, zuf(1, 2), { a: 0.42, f: F.staub, wachs: 2.2 }); } };
  let titelDa = false; const titel = () => { titelDa = true; K.anzeige.titel(NAMEN[id], NAMEN[id + 'Unter']); }, ton = K.ton;
  const L_ = [
    [0.05, () => { G.M.kopflicht(0); ton.knarren(1.1, 0.42 * tief); }],
    [a0 * 0.44, () => { ton.knarren(0.3, 0.9 * tief); krumen('HandR', 6, 1); }],                   // die Finger lösen sich
    [a0, () => { ton.wucht(); ton.knarren(a1 - a0, 0.62 * tief); krumen('Brust', 14); wolke('Brust', 10, 0.7); }],
    [a0 + (a1 - a0) * 0.45, () => { krumen('Brust', 16, 3); krumen('Kopf', 10); }],
    [a1, () => { krumen('Brust', 12, 3); wolke('Becken', 12, 0.9); }],                               // Aufschlag kommt vom Clip selbst (tritte)
    [a1 + (dr - a1) * 0.35, () => ton.herz()], [a1 + (dr - a1) * 0.78, () => ton.herz()],
    [au, () => ton.bereit()], [dr - 0.12, () => { ton.knarren(0.4, 1.5 * tief); krumen('Kopf', 7, 1); }],
    [auf + 0.15, () => ton.knarren(Math.max(0.8, (st - auf) * 0.42), 0.5 * tief)],
    [auf + (st - auf) * 0.35, () => { krumen('Becken', 12, 3); wolke('Becken', 10, 0.8); }],
    [auf + (st - auf) * 0.55, () => { ton.knarren(Math.max(0.8, (st - auf) * 0.4), 0.66 * tief); krumen('Brust', 16, 3); }],
    [st - 0.2, () => { krumen('Brust', 14, 4); G.M.zielBlick(K.brust, 0.75); }],
    [br - 0.55, () => { G.M.zielBlick(null); ton.knarren(0.5, 0.8 * tief); }],
    [M_ ? br - 0.9 : br, titel], [be + 0.2, () => G.M.zielBlick(M_ ? null : K.brust, 0.75)], ...(M_ ? [[t1, () => { K.anzeige.titelAus(); G.M.zielBlick(null); mahl = K.fressen.vorfuehren(G, M_, tm); ton.knarren(0.9, 0.8 * tief); }], [t9, () => G.M.zielBlick(K.brust, 0.75)]] : []),
    ...(c.kokon ? [[z(c.kokon), () => K.teile?.platzen()]] : []),
  ].sort((a, b) => a[0] - b[0]);
  let i = 0;
  K.szeneAn(bahn, { dauer: schluss, m, bild: t => {
    while (i < L_.length && t >= L_[i][0]) L_[i++][1]();
    const u = (t - au) / 0.9;                                                                        // das Licht im Kopf springt an wie eine schlechte Lampe
    if (u >= 0) G.M.kopflicht(t > br && t < be ? 1.7 : u < 1 ? (Math.sin(u * 47) + Math.sin(u * 31) > 0.2 - u * 1.6 ? 1.5 * u + 0.5 : 0.1) : 1.15);
    if (mahl) { K.fressen.schritt(mahl, G.clipT); if (!bespritzt && t > biss9) { bespritzt = true; K.anzeige.spritzen(0.7); K.zeitlupe = { t: 0, halt: 0.05, f: 0.35, dauer: 0.5 }; } }
  }, ende: () => { if (!titelDa) titel(); G.M.kopflicht(1); if (i < L_.length) for (const g of K.trupp) g.neu(true); const noch = mahl && G.clip === M_.name && G.clipT < M_.c.dauer - 0.6; if (mahl && !noch) K.fressen.beenden(mahl); an(noch && G); if (noch) G.weiterfressen(M_, mahl); else if (mahl) G.mahlT = 11 + Math.random() * 4; } });     // übersprungen: es steht schon
}
